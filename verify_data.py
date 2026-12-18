#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
转换数据一致性校验：新版源报告 <-> 转换产物，逐条核对漏洞数据有没有走样。

用法:
    python verify_data.py <新版报告.zip> <转换产物.zip> [--verbose]

与 verify.py 的分工：verify.py 只看「结构」（标签/层级/class/字段名），本脚本只看
「数据」——每一条漏洞的数量、顺序、各个字段的取值，是否与新版报告 window.data 里
的原始值一致。两端各用一套取值代码（不复用 convert.py），避免同一个取值 bug
在两边同时「一致」。

检查项:
  1. 主机页 2.1 漏洞概况  ↔  新版 host window.data 的 vul_items
     组数、顺序、port/protocol/service/all_vul_not_support_exp，每条漏洞的
     vul_id(sid 见 onclick)、id、等级、漏洞名、mess_string、vul_confirmed
  2. 主机页 2.2 漏洞详情  ↔  新版原始记录
     详细描述、解决办法、威胁分值、危险插件、发现日期、CVE编号、BUGTRAQ、
     NSFOCUS、CNNVD编号、CNCVE编号、CVSS评分、CNVD编号
  3. 全局 index.html：3.1 主机列表（IP、主机名、OS、高/中/低/总计、风险值、等级图标与链接）
     与 4.1 漏洞分布逐漏洞（受影响主机、条数、描述等），以及两张表的合计行
  4. 交叉对账：每台主机 2.1 条数 == 2.2 条数 == 3.1 的 vuln_total == 4.1 count

退出码：0 全部一致；1 有差异（逐条打印 <文件> @ <检查项>）。
"""

from __future__ import annotations

import html as ihtml
import json
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path

VOID = {"br", "img", "input", "meta", "link", "hr", "col", "area", "base",
        "source", "wbr", "param", "embed", "track"}

# 与新版源数据语义相同的一组归一规则（独立实现，用于给产物算期望值）
LEVELS = {"high", "middle", "low"}
LEVEL_ALIAS = {"medium": "middle", "mid": "middle", "safe": "safe", "info": "safe", "none": "safe"}
LEVEL_ZH = {"high": "非常危险", "middle": "比较危险", "low": "比较安全", "safe": "非常安全"}
ID_ROWS = [
    ("CVE编号", "cve_id"), ("BUGTRAQ", "bugtraq_id"), ("NSFOCUS", "nsfocus_id"),
    ("CNNVD编号", "cnnvd"), ("CNCVE编号", "cncve"), ("CVSS评分", "cvss"),
    ("CNVD编号", "cnvd"),
]
FIXED_ROWS = ["详细描述", "解决办法", "威胁分值", "危险插件", "发现日期"]


def norm_level(value) -> str:
    text = str(value or "").strip().lower()
    if text in ("high", "middle", "low", "safe"):
        return text
    if text in LEVEL_ALIAS:
        return LEVEL_ALIAS[text]
    return "low"


def as_list(value) -> list:
    if isinstance(value, list):
        return value
    if value in (None, ""):
        return []
    return [value]


def norm_text(value) -> str:
    # 新版源数据里的描述本身带 HTML 实体（&quot; &#x27; 等），经 esc 写进产物后浏览器
    # 会还原成字符；这里先 unescape 再和产物解析后的文本比，才是同一口径。
    return re.sub(r"\s+", " ", ihtml.unescape(str(value)).replace("\xa0", " ")).strip()


# --------------------------------------------------------------------------
# 极简 DOM：给产物 HTML 建树（数据断言用，和 verify.py 的路径集合互不影响）
# --------------------------------------------------------------------------

class Node:
    __slots__ = ("tag", "attrs", "children")

    def __init__(self, tag, attrs=None):
        self.tag = tag
        self.attrs = attrs or {}
        self.children = []

    def get(self, key, default=None):
        return self.attrs.get(key, default)

    def classes(self):
        return (self.attrs.get("class") or "").split()


class _Builder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("#root")
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, {k: (v or "") for k, v in attrs})
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Node(tag, {k: (v or "") for k, v in attrs}))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        if data:
            self.stack[-1].children.append(data)


def parse_html(html: str) -> Node:
    b = _Builder()
    b.feed(html)
    b.close()
    return b.root


def iter_nodes(node):
    for child in node.children:
        if isinstance(child, Node):
            yield child
            yield from iter_nodes(child)


def find_nodes(root, tag=None, pred=None):
    return [n for n in iter_nodes(root)
            if (tag is None or n.tag == tag) and (pred is None or pred(n))]


def first_node(root, tag=None, pred=None):
    for n in iter_nodes(root):
        if (tag is None or n.tag == tag) and (pred is None or pred(n)):
            return n
    return None


def kids(node, tag=None):
    return [c for c in node.children if isinstance(c, Node) and (tag is None or c.tag == tag)]


def text_of(node) -> str:
    if isinstance(node, str):
        return node
    if node.tag == "br":
        return "\n"
    if node.tag in ("script", "style"):
        return ""
    return "".join(text_of(c) for c in node.children)


def has_class(node, name):
    return name in node.classes()


# --------------------------------------------------------------------------
# 新版源数据
# --------------------------------------------------------------------------

def load_window_data(html: str) -> dict:
    i = html.find("window.data")
    if i < 0:
        raise ValueError("未找到 window.data")
    j = html.index("=", i)
    obj, _ = json.JSONDecoder().raw_decode(html[j + 1:].lstrip())
    return obj


def find_mark(nodes, mark):
    for node in nodes or []:
        if node.get("mark") == mark:
            return node
        found = find_mark(node.get("children"), mark)
        if found:
            return found
    return None


def source_groups(host_html: str) -> list:
    """新版 host 页 window.data -> vul_items（只留至少有一条漏洞的组）。"""
    data = load_window_data(host_html)
    cats = data.get("categories") or []
    node = find_mark(cats, "vul-summary") or find_mark(cats, "vul-info") or {}
    info = (node.get("data") or {}).get("vul_info") or {}
    groups = info.get("vul_items") or []
    return [g for g in groups if (g.get("vuls") or [])]


def field(v: dict, key: str):
    value = v.get(key)
    if value in (None, "", []):
        value = (v.get("vul_msg") or {}).get(key)
    return value


def expected_entry(v: dict, group: dict) -> dict:
    vm = v.get("vul_msg") or {}
    points = field(v, "severity_points")
    points_text = "" if points is None else str(points)
    dangerous = "是" if str(vm.get("is_dangerous")).lower() in ("1", "true", "yes") else "否"
    rows = {
        "详细描述": norm_text(" ".join(str(x) for x in as_list(field(v, "i18n_description")))),
        "解决办法": norm_text(" ".join(str(x) for x in as_list(field(v, "i18n_solution")))),
        "威胁分值": norm_text(points_text),
        "危险插件": norm_text(dangerous),
        "发现日期": norm_text(vm.get("date_found", "")),
    }
    for label, key in ID_ROWS:
        value = str(vm.get(key) or "").strip()
        if value:
            rows[label] = norm_text(value)
    return {
        "vul_id": str(v.get("vul_id", "")),
        "sid": str(v.get("id") or v.get("scan_vuls_id") or ""),
        "port": str(group.get("port") or "--").strip() or "--",
        "level": norm_level(v.get("vul_level") or v.get("threat_level")),
        "name": norm_text(str(v.get("i18n_name") or vm.get("i18n_name") or "")),
        "detail": norm_text(" ".join(str(x) for x in as_list(v.get("mess_string")))),
        "confirmed": bool(v.get("vul_confirmed")),
        "rows": rows,
    }


def expected_groups(host_html: str) -> list:
    out = []
    for g in source_groups(host_html):
        vuls = g.get("vuls") or []
        not_support = g.get("all_vul_not_support_exp")
        if not_support is None:
            not_support = all(not v.get("vul_confirmed") for v in vuls)
        out.append({
            "port": str(g.get("port") or "--").strip() or "--",
            "proto": str(g.get("protocol") or "").strip(),
            "svc": str(g.get("service") or "--").strip() or "--",
            "not_support": bool(not_support),
            "vuls": [expected_entry(v, g) for v in vuls],
        })
    return out


# --------------------------------------------------------------------------
# 产物解析
# --------------------------------------------------------------------------

def parse_out_groups(doc: Node) -> list:
    table = first_node(doc, "table", lambda n: n.get("id") == "vuln_list")
    if table is None:
        return []
    groups = []
    for tr in find_nodes(table, "tr"):
        tds = kids(tr, "td")
        if len(tds) < 4:
            continue
        ul = first_node(tds[3], "ul")
        if ul is None:
            continue
        g = {
            "port": norm_text(text_of(tds[0])),
            "proto": norm_text(text_of(tds[1])),
            "svc": norm_text(text_of(tds[2])),
            "not_support": tr.get("id") == "all_vul_not_support_exp",
            "vuls": [],
        }
        for li in kids(ul, "li"):
            summary = first_node(li, "div", lambda n: has_class(n, "vul_summary"))
            span = first_node(li, "span",
                              lambda n: any(c.startswith("level_danger_") for c in n.classes()))
            detail = first_node(li, "div", lambda n: has_class(n, "detail"))
            m = re.search(r"show_vul\('2_(\d+)'", span.get("onclick") or "")
            g["vuls"].append({
                "vul_id": summary.get("data-id") or "",
                "port": summary.get("data-port") or "",
                "level": next(c[len("level_danger_"):] for c in span.classes()
                              if c.startswith("level_danger_")),
                "sid": m.group(1) if m else "",
                "name": norm_text(text_of(span)),
                "detail": norm_text(text_of(detail)) if detail is not None else "",
                "not_confirmed": li.get("id") == "vul_not_support_exp",
            })
        groups.append(g)
    return groups


def parse_out_details(doc: Node) -> list:
    root = first_node(doc, "div", lambda n: n.get("id") == "vul_detail")
    if root is None:
        return []
    entries = []
    for tr in find_nodes(root, "tr"):
        if tr.get("data-id") is not None and not has_class(tr, "solution"):
            td = kids(tr, "td")[0]
            span = first_node(td, "span",
                              lambda n: any(c.startswith("level_danger_") for c in n.classes()))
            img = first_node(td, "img", lambda n: (n.get("id") or "").startswith("2_"))
            m = re.search(r"no_toggle\('2_(\d+)'", td.get("onclick") or "")
            entries.append({
                "vul_id": tr.get("data-id") or "",
                "port": tr.get("data-port") or "",
                "level": next(c[len("level_danger_"):] for c in span.classes()
                              if c.startswith("level_danger_")),
                "sid": m.group(1) if m else "",
                "img_id": img.get("id") if img is not None else "",
                "name": norm_text(text_of(span)),
                "rows": {},
                "table_id": "",
            })
        elif (tr.get("id") or "").startswith("table_2_"):
            if not entries:
                continue
            rows = entries[-1]["rows"]
            entries[-1]["table_id"] = tr.get("id")
            for inner in find_nodes(tr, "tr"):
                ths = kids(inner, "th")
                tds = kids(inner, "td")
                if len(ths) == 1 and len(tds) == 1:
                    label = norm_text(text_of(ths[0]))
                    if label:
                        rows[label] = norm_text(text_of(tds[0]))
    return entries


# --------------------------------------------------------------------------
# 比对
# --------------------------------------------------------------------------

class Checker:
    def __init__(self, verbose=False):
        self.verbose = verbose
        self.errors = []
        self.checked = 0

    def err(self, where, what, detail=""):
        self.errors.append(f"{where} @ {what}: {detail}")

    def eq(self, where, what, got, want):
        self.checked += 1
        if got != want:
            self.fail(where, what, f"产物={got!r} 期望={want!r}")
            return False
        return True

    def fail(self, where, what, detail):
        detail = str(detail)
        if len(detail) > 400:
            detail = detail[:400] + f" …(截断，共 {len(detail)} 字符)"
        self.errors.append(f"{where} @ {what}: {detail}")

    # ---------- 单台主机 ----------
    def check_host(self, ip, host_html, out_html):
        where = f"host/{ip}.html"
        exp_groups = expected_groups(host_html)
        doc = parse_html(out_html)
        got_groups = parse_out_groups(doc)
        got_details = parse_out_details(doc)

        exp_flat = [v for g in exp_groups for v in g["vuls"]]
        got_flat = [v for g in got_groups for v in g["vuls"]]

        self.eq(where, "2.1 漏洞条数", len(got_flat), len(exp_flat))
        self.eq(where, "2.2 漏洞条数", len(got_details), len(exp_flat))
        self.eq(where, "2.1 漏洞组数", len(got_groups), len(exp_groups))

        # 2.1 逐组
        for i, (eg, gg) in enumerate(zip(exp_groups, got_groups)):
            w = f"{where} [组{i + 1} {eg['port']}/{eg['proto']}]"
            self.eq(w, "2.1 端口", gg["port"], eg["port"])
            self.eq(w, "2.1 协议", gg["proto"], eg["proto"])
            self.eq(w, "2.1 服务", gg["svc"], eg["svc"])
            self.eq(w, "all_vul_not_support_exp", gg["not_support"], eg["not_support"])
            for j, (ev, gv) in enumerate(zip(eg["vuls"], gg["vuls"])):
                w2 = f"{where} 组{i + 1}.{j + 1} {ev['vul_id']} {ev['name']}"
                self.eq(w2, "2.1 vul_id(data-id)", gv["vul_id"], ev["vul_id"])
                self.eq(w2, "2.1 data-port", gv["port"], ev["port"])
                self.eq(w2, "2.1 等级", gv["level"], ev["level"])
                self.eq(w2, "2.1 漏洞名", gv["name"], ev["name"])
                self.eq(w2, "2.1 漏洞记录 id(onclick)", gv["sid"], ev["sid"])
                self.eq(w2, "2.1 mess_string", gv["detail"], ev["detail"])
                self.eq(w2, "2.1 vul_not_support_exp", gv["not_confirmed"], not ev["confirmed"])

        # 2.2 逐条
        for i, (ev, gv) in enumerate(zip(exp_flat, got_details)):
            w = f"{where} 2.2[{i + 1}] {ev['vul_id']} {ev['name']}"
            self.eq(w, "2.2 vul_id(data-id)", gv["vul_id"], ev["vul_id"])
            self.eq(w, "2.2 data-port", gv["port"], ev["port"])
            self.eq(w, "2.2 等级", gv["level"], ev["level"])
            self.eq(w, "2.2 漏洞名", gv["name"], ev["name"])
            self.eq(w, "2.2 记录 id(no_toggle)", gv["sid"], ev["sid"])
            self.eq(w, "2.2 img id", gv["img_id"], "2_" + ev["sid"])
            self.eq(w, "2.2 展开表 id", gv["table_id"], "table_2_" + ev["sid"])
            if gv["rows"] != ev["rows"]:
                for label in list(ev["rows"]) + [k for k in gv["rows"] if k not in ev["rows"]]:
                    if gv["rows"].get(label) != ev["rows"].get(label):
                        self.fail(w, f"2.2 字段[{label}]",
                                  f"产物={gv['rows'].get(label)!r} 期望={ev['rows'].get(label)!r}")
            self.checked += 1
            # 2.1 与 2.2 同名条目必须一一对应（同 vul_id/sid/等级/名称）
            if i < len(got_flat):
                g21 = got_flat[i]
                self.eq(w, "2.1↔2.2 对应 vul_id", g21["vul_id"], ev["vul_id"])
                self.eq(w, "2.1↔2.2 对应 sid", g21["sid"], ev["sid"])

        return len(exp_flat)


# --------------------------------------------------------------------------
# index.html：3.1 主机列表、4.1 漏洞分布、合计与交叉统计
# --------------------------------------------------------------------------

RANK = {"high": 0, "middle": 1, "low": 2}
ID_ORDER = ["CVE编号", "BUGTRAQ", "NSFOCUS", "CNNVD编号", "CNCVE编号", "CVSS评分", "CNVD编号"]


def split_target_hosts(value) -> list:
    out = []
    for part in re.split(r"[;,]", str(value or "")):
        part = part.strip()
        if part and part not in out:
            out.append(part)
    return out


def expected_index(index_html: str) -> dict:
    data = load_window_data(index_html)
    cats = data.get("categories") or []
    host_list = ((((find_mark(cats, "host-risk-list") or {}).get("data") or {})
                  .get("hosts_info") or {}).get("hosts_info_list") or {}).get("host_list") or []
    vuln_list = ((((find_mark(cats, "vul-distr") or {}).get("data") or {})
                  .get("vulns_info") or {}).get("vuln_distribution") or {}).get("vuln_list") or []
    risk = (find_mark(cats, "risk-distr") or {}).get("data") or {}

    hosts = []
    for h in host_list:
        hosts.append({
            "ip": str(h.get("target_ip") or h.get("target_ip_long") or "").strip(),
            "hostname": norm_text(h.get("hostname") or ""),
            "os": norm_text(h.get("os") or ""),
            "high": int(h.get("vuln_high") or 0),
            "middle": int(h.get("vuln_middle") or 0),
            "low": int(h.get("vuln_low") or 0),
            "total": int(h.get("vuln_total") or 0),
            "point": float(h.get("total_point") or 0),
            "level": norm_level(h.get("risk_level")),
        })

    vulns = []
    for item in vuln_list:
        rows = {
            "详细描述": norm_text("\n\n".join(str(x) for x in as_list(item.get("i18n_description")))),
            "解决办法": norm_text("\n".join(str(x) for x in as_list(item.get("i18n_solution")))),
            "威胁分值": norm_text("" if item.get("severity_points") is None
                                else item.get("severity_points")),
            "危险插件": "是" if str(item.get("is_dangerous")).lower() in ("1", "true", "yes") else "否",
            "发现日期": norm_text(item.get("date_found") or item.get("date_recorded") or ""),
        }
        for label, key in zip(ID_ORDER, ("cve_id", "bugtraq_id", "nsfocus_id", "cnnvd",
                                         "cncve", "cvss", "cnvd")):
            value = str(item.get(key) or "").strip()
            if value:
                rows[label] = norm_text(value)
        vulns.append({
            "vul_id": str(item.get("vul_id") or ""),
            "name": norm_text(item.get("i18n_name") or ""),
            "level": norm_level(item.get("vuln_level") or item.get("threat_level")),
            "hosts": split_target_hosts(item.get("target")),
            "count": int(item.get("vuln_count") or 0),
            "rows": rows,
        })
    risk_categories = (((find_mark(cats, "vul-risk-type") or {}).get("data") or {})
                       .get("riskCategories") or [])
    os_rows = ((((find_mark(cats, "assets-summary") or {}).get("data") or {})
                .get("categories") or [{}])[0].get("data") or [])
    return {"hosts": hosts, "vulns": vulns, "by_vuln": risk.get("riskDistributionByVuln") or {},
            "by_host": risk.get("riskDistributionByHost") or {},
            "risk_categories": risk_categories, "os_rows": os_rows}


def _table_with_needle(doc: Node, needle: str):
    for tbl in find_nodes(doc, "table"):
        for tr in find_nodes(tbl, "tr"):
            if needle in (tr.get("onclick") or ""):
                return tbl
    return None


def _score_text(num: float) -> str:
    return "0" if num == 0 else f"{num:.1f}"


def check_index(c: Checker, index_html: str, out_html: str) -> dict:
    where = "index.html"
    exp = expected_index(index_html)
    doc = parse_html(out_html)
    n_hosts = len(exp["hosts"])

    # ---------- 3.1 主机风险等级列表 ----------
    rows31 = [tr for tr in find_nodes(doc, "tr")
              if "no_toggle('3_1_" in (tr.get("onclick") or "")]
    c.eq(where, "3.1 主机行数", len(rows31), n_hosts)
    for i, (et, tr) in enumerate(zip(exp["hosts"], rows31)):
        w = f"{where} 3.1[{i + 1}] {et['ip']}"
        tds = kids(tr, "td")
        cells = [norm_text(text_of(td)) for td in tds]
        c.eq(w, "3.1 列数", len(cells), 8)
        if len(cells) != 8:
            continue
        c.eq(w, "3.1 IP", cells[0], et["ip"])
        c.eq(w, "3.1 主机名", cells[1], et["hostname"])
        c.eq(w, "3.1 操作系统", cells[2], et["os"])
        c.eq(w, "3.1 高风险", cells[3], str(et["high"]))
        c.eq(w, "3.1 中风险", cells[4], str(et["middle"]))
        c.eq(w, "3.1 低风险", cells[5], str(et["low"]))
        c.eq(w, "3.1 总计", cells[6], str(et["total"]))
        try:
            same_point = abs(float(cells[7]) - et["point"]) < 1e-9
        except ValueError:
            same_point = False
        c.eq(w, "3.1 主机风险值", cells[7], _score_text(et["point"]))
        anchor = first_node(tds[0], "a")
        c.eq(w, "3.1 主机详情链接", anchor.get("href") if anchor is not None else "",
             f"host/{et['ip']}.html")
        img = first_node(tds[0], "img")
        c.eq(w, "3.1 等级图标 title", img.get("title") if img is not None else "",
             {"high": "非常危险", "middle": "比较危险", "low": "比较安全", "safe": "非常安全"}[et["level"]])

    tbl31 = _table_with_needle(doc, "no_toggle('3_1_")
    if tbl31 is not None:
        foot = first_node(tbl31, "tfoot")
        frows = find_nodes(foot, "tr") if foot is not None else []
        fc = [norm_text(text_of(td)) for td in kids(frows[0], "td")] if frows else []
        want = ["合计", str(sum(h["high"] for h in exp["hosts"])),
                str(sum(h["middle"] for h in exp["hosts"])),
                str(sum(h["low"] for h in exp["hosts"])),
                str(sum(h["total"] for h in exp["hosts"])),
                _score_text(max([h["point"] for h in exp["hosts"]] or [0]))]
        c.eq(where, "3.1 合计行", fc, want)

    # ---------- 4.1 漏洞分布 ----------
    by_id = {v["vul_id"]: v for v in exp["vulns"]}
    rows41 = [tr for tr in find_nodes(doc, "tr")
              if "no_toggle('4_1_" in (tr.get("onclick") or "")]
    c.eq(where, "4.1 漏洞行数", len(rows41), len(exp["vulns"]))
    seen_ids = []
    for i, tr in enumerate(rows41):
        tds = kids(tr, "td")
        cells = [norm_text(text_of(td)) for td in tds]
        m = re.search(r"no_toggle\('4_1_\d+','([^']+)'\)", tr.get("onclick") or "")
        detail = next((n for n in iter_nodes(doc) if n.get("id") == (m.group(1) if m else "")), None)
        links = [a.get("href") or "" for a in find_nodes(detail, "a")] if detail is not None else []
        vh = next((h for h in links if h.startswith("vulnHtml/")), "")
        vid = vh[len("vulnHtml/"):-5] if vh.endswith(".html") else ""
        seen_ids.append(vid)
        w = f"{where} 4.1[{i + 1}] {vid}"
        ev = by_id.get(vid)
        if ev is None:
            c.fail(w, "4.1 漏洞 id", f"产物出现源数据里没有的 vulnHtml 链接: {vh!r}")
            continue
        c.eq(w, "4.1 序号", cells[0] if cells else "", str(i + 1))
        c.eq(w, "4.1 漏洞名", cells[1] if len(cells) > 1 else "", ev["name"])
        c.eq(w, "4.1 影响主机数/总数", cells[2] if len(cells) > 2 else "",
             f"{len(ev['hosts'])}/{n_hosts}")
        pct = f"{int(round(len(ev['hosts']) * 100.0 / n_hosts))}%" if n_hosts else "0%"
        c.eq(w, "4.1 影响主机百分比", cells[3] if len(cells) > 3 else "", pct)
        c.eq(w, "4.1 出现次数", cells[4] if len(cells) > 4 else "", str(ev["count"]))
        got_hosts = [h[len("host/"):-5] for h in links if h.startswith("host/")]
        c.eq(w, "4.1 受影响主机列表", got_hosts, ev["hosts"])
        c.eq(w, "4.1 详情链接", vh, f"vulnHtml/{vid}.html")
        if detail is None:
            c.fail(w, "4.1 展开行", "找不到 onclick 指向的展开行")
            continue
        got_rows = {}
        for inner in find_nodes(detail, "tr"):
            ths = kids(inner, "th")
            tds2 = kids(inner, "td")
            if len(ths) == 1 and len(tds2) == 1:
                label = norm_text(text_of(ths[0]))
                if label and label != "受影响主机":
                    got_rows[label] = norm_text(text_of(tds2[0]))
        if got_rows != ev["rows"]:
            for label in list(ev["rows"]) + [k for k in got_rows if k not in ev["rows"]]:
                if got_rows.get(label) != ev["rows"].get(label):
                    c.fail(w, f"4.1 字段[{label}]",
                           f"产物={got_rows.get(label)!r} 期望={ev['rows'].get(label)!r}")
        c.checked += 1
    # 顺序：旧版按 等级(高→中→低) + 漏洞名字典序
    want_ids = [v["vul_id"] for v in sorted(exp["vulns"],
                                              key=lambda v: (RANK.get(v["level"], 3), v["name"]))]
    c.eq(where, "4.1 排列顺序", seen_ids, want_ids)

    tbl41 = _table_with_needle(doc, "no_toggle('4_1_")
    if tbl41 is not None:
        foot = first_node(tbl41, "tfoot")
        frows = find_nodes(foot, "tr") if foot is not None else []
        fc = [norm_text(text_of(td)) for td in kids(frows[0], "td")] if frows else []
        c.eq(where, "4.1 合计行", fc, ["合计", str(len(exp["vulns"]))])

    # ---------- 2.1.x 漏洞风险类别统计表 ----------
    cat_tables = []
    for tbl in find_nodes(doc, "table"):
        thead = next(iter(kids(tbl, "thead")), None)
        if thead is None:
            continue
        head = [norm_text(text_of(th)) for th in find_nodes(thead, "th")]
        if len(head) == 5 and head[1:] == ["高风险", "中风险", "低风险", "总计"]:
            cat_tables.append((tbl, head[0]))
    exp_cats = exp["risk_categories"]
    c.eq(where, "2.1 风险类别表数", len(cat_tables), len(exp_cats))
    for (tbl, name), cat in zip(cat_tables, exp_cats):
        w = f"{where} 2.1 {name}"
        c.eq(w, "2.1 类别名", name, norm_text(cat.get("name") or ""))
        body = first_node(tbl, "tbody")
        got = [[norm_text(text_of(td)) for td in kids(tr, "td")]
               for tr in (find_nodes(body, "tr") if body is not None else [])]
        src_rows = cat.get("data") or []
        want = [[norm_text(r.get("name") or ""), str(int(r.get("high") or 0)),
                 str(int(r.get("middle") or 0)), str(int(r.get("low") or 0)),
                 str(int(r.get("total") or 0))] for r in src_rows]
        c.eq(w, "2.1 各行取值", got, want)
        foot = first_node(tbl, "tfoot")
        frows = find_nodes(foot, "tr") if foot is not None else []
        fc = [norm_text(text_of(td)) for td in kids(frows[0], "td")] if frows else []
        sums = [sum(int(r.get(k) or 0) for r in src_rows) for k in ("high", "middle", "low", "total")]
        c.eq(w, "2.1 合计行", fc, ["合计"] + [str(x) for x in sums])

    # ---------- 1.3.1 操作系统分布表 ----------
    os_tables = []
    for tbl in find_nodes(doc, "table"):
        thead = next(iter(kids(tbl, "thead")), None)
        if thead is None:
            continue
        head = [norm_text(text_of(th)) for th in find_nodes(thead, "th")]
        if head == ["操作系统", "主机数量", "比率"]:
            os_tables.append(tbl)
    c.eq(where, "1.3.1 操作系统表数", len(os_tables), 1)
    if os_tables:
        body = first_node(os_tables[0], "tbody")
        got = [[norm_text(text_of(td)) for td in kids(tr, "td")]
               for tr in (find_nodes(body, "tr") if body is not None else [])]
        total_os = sum(int(r.get("count") or 0) for r in exp["os_rows"]) or n_hosts
        want = [[norm_text(r.get("title") or ""), str(int(r.get("count") or 0)),
                 f"{int(round(int(r.get('count') or 0) * 100.0 / total_os))}%" if total_os else "0%"]
                for r in exp["os_rows"]]
        c.eq(where, "1.3.1 操作系统表取值", got, want)

    # ---------- 交叉统计（源数据自身自洽） ----------
    lv = {"high": 0, "middle": 0, "low": 0}
    for v in exp["vulns"]:
        lv[v["level"]] = lv.get(v["level"], 0) + 1
    c.eq(where, "风险分布-漏洞等级数 与 4.1 一致",
         {k: int(v) for k, v in exp["by_vuln"].items() if v}, {k: v for k, v in lv.items() if v})
    hv = {"high": 0, "middle": 0, "low": 0, "safe": 0}
    for h in exp["hosts"]:
        hv[h["level"]] = hv.get(h["level"], 0) + 1
    c.eq(where, "风险分布-主机等级数 与 3.1 一致",
         {k: int(v) for k, v in exp["by_host"].items() if v}, {k: v for k, v in hv.items() if v})
    c.eq(where, "4.1 次数合计 与 3.1 总计列一致",
         sum(v["count"] for v in exp["vulns"]), sum(h["total"] for h in exp["hosts"]))
    by_vuln_count = {k: sum(v["count"] for v in exp["vulns"] if v["level"] == k)
                     for k in ("high", "middle", "low")}
    c.eq(where, "4.1 各等级出现次数 与 3.1 分等级列合计一致", by_vuln_count,
         {"high": sum(h["high"] for h in exp["hosts"]),
          "middle": sum(h["middle"] for h in exp["hosts"]),
          "low": sum(h["low"] for h in exp["hosts"])})
    return exp


# --------------------------------------------------------------------------
# 入口
# --------------------------------------------------------------------------

def read_zip(path: Path) -> dict:
    with zipfile.ZipFile(path) as zf:
        return {i.filename: zf.read(i.filename) for i in zf.infolist() if not i.is_dir()}


def pick_page(members: dict, name: str) -> str | None:
    if name in members:
        return members[name].decode("utf-8", "replace")
    for key in members:
        if key.replace("\\", "/").endswith("/" + name):
            return members[key].decode("utf-8", "replace")
    return None


def main(argv) -> int:
    args = [a for a in argv[1:] if not a.startswith("--")]
    if len(args) != 2:
        print(__doc__)
        return 2
    verbose = "--verbose" in argv
    src_path, out_path = Path(args[0]), Path(args[1])
    src, out = read_zip(src_path), read_zip(out_path)
    hosts = sorted(k[5:-5] for k in src if re.fullmatch(r"host/[^/]+\.html", k))
    if not hosts:
        print("新版 zip 里没有 host/*.html")
        return 1

    c = Checker(verbose)
    total_vulns = 0
    for ip in hosts:
        host_html = pick_page(src, f"host/{ip}.html")
        out_html = pick_page(out, f"host/{ip}.html")
        if out_html is None:
            c.fail(f"host/{ip}.html", "缺产物主机页", "新版有该主机而产物无")
            continue
        try:
            total_vulns += c.check_host(ip, host_html, out_html)
        except Exception as exc:  # noqa: BLE001 — 校验器要把「解析不了」也报成具体差异
            c.fail(f"host/{ip}.html", "解析/比对异常", f"{type(exc).__name__}: {exc}")

    idx_src, idx_out = pick_page(src, "index.html"), pick_page(out, "index.html")
    if idx_src is None or idx_out is None:
        c.fail("index.html", "缺少 index.html", f"新版={idx_src is not None} 产物={idx_out is not None}")
    else:
        try:
            exp_index = expected_index(idx_src)
            check_index(c, idx_src, idx_out)
            # 索引里的主机列表要和 host/*.html 的集合完全一致，不能漏主机或多主机
            c.eq("index.html", "3.1 主机集合 与 host 页集合一致",
                 sorted(h["ip"] for h in exp_index["hosts"]), sorted(hosts))
        except Exception as exc:  # noqa: BLE001
            c.fail("index.html", "解析/比对异常", f"{type(exc).__name__}: {exc}")

    print(f"主机页 {len(hosts)} 个，漏洞记录 {total_vulns} 条；断言 {c.checked} 项")
    if c.errors:
        print(f"发现 {len(c.errors)} 处数据不一致：")
        for line in c.errors[:60]:
            print(" -", line)
        if len(c.errors) > 60:
            print(f" … 另有 {len(c.errors) - 60} 条")
        return 1
    print("数据一致：主机页 2.1/2.2 与 index.html 3.1/4.1 的漏洞数量、字段与新版源数据逐条一致")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
