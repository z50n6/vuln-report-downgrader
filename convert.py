#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
漏扫报告格式降级器：新版(SPA + 内嵌 window.data) -> 旧版(静态 zip html 目录)

用法:
    python convert.py <新报告.zip | 新报告目录> --out <输出目录> [--name 输出名]
    python convert.py <新报告.zip> --out out/ --check          # 只做自检，不写盘

输出:
    <输出目录>/<名字>/            解包后的目录树（与旧版报告目录一一对应）
    <输出目录>/<名字>_html.zip    可直接上传漏洞碰撞平台的 zip

失败时抛出 ConvertError，消息里带 <文件> + <环节>。
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import math
import os
import posixpath
import re
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
STATIC_DIR = HERE / "assets" / "static"
ASSETS_REPORTFILES = HERE / "assets" / "reportfiles"
ASSETS_HOST_MEDIA = HERE / "assets" / "host_media"


class ConvertError(Exception):
    """带定位信息的转换错误：<文件> @ <环节>: <原因>"""


def fail(where: str, stage: str, msg: str) -> "ConvertError":
    return ConvertError(f"{where} @ {stage}: {msg}")


# --------------------------------------------------------------------------
# 基础工具
# --------------------------------------------------------------------------

def esc(value) -> str:
    """旧版报告的转义口径：只把 `<` 转成 &lt;、`"` 转成 &#34;。

    旧版全页没有 &gt; / &amp;，说明原生成器只处理了这两个字符；这里照抄同样的口径，
    否则文本字段会和旧版逐字节对不上。
    """
    if value is None:
        return ""
    return str(value).replace("<", "&lt;").replace('"', "&#34;")


def load_page_data(html_text: str, where: str) -> dict:
    """取出 SPA 页面内嵌的 window.data JSON"""
    m = re.search(r"window\.data\s*=\s*(\{.*?\});\s*</script>", html_text, re.S)
    if not m:
        raise fail(where, "解析 window.data", "未找到内嵌 JSON，可能不是新版本报告")
    try:
        return json.loads(m.group(1))
    except json.JSONDecodeError as exc:
        raise fail(where, "解析 window.data", f"JSON 语法错误 {exc}") from exc


def find_mark(nodes, mark: str):
    for node in nodes or []:
        if node.get("mark") == mark:
            return node
        found = find_mark(node.get("children"), mark)
        if found:
            return found
    return None


def require(container, path: str, where: str, stage: str):
    cur = container
    for key in path.split("."):
        if isinstance(cur, dict) and key in cur:
            cur = cur[key]
        elif isinstance(cur, list) and key.isdigit() and int(key) < len(cur):
            cur = cur[int(key)]
        else:
            raise fail(where, stage, f"缺少字段 {path}")
    return cur


def split_hosts(value) -> list:
    """新版有时把多台主机塞进一个字段（"a;b"），旧版每台主机一个 <a>。"""
    return [x.strip() for x in re.split(r"[;,]", str(value or "")) if x.strip()]


def md5_name(payload: bytes) -> str:
    return hashlib.md5(payload).hexdigest() + ".png"


# --------------------------------------------------------------------------
# 报告源（zip 或目录）
# --------------------------------------------------------------------------

class Report:
    def __init__(self, path: Path):
        self.path = path
        self._zip = None
        if path.is_dir():
            self.kind = "dir"
        elif path.suffix.lower() == ".zip":
            self.kind = "zip"
            try:
                self._zip = zipfile.ZipFile(path)
            except zipfile.BadZipFile as exc:
                raise fail(str(path), "打开 zip", str(exc)) from exc
        else:
            raise fail(str(path), "打开报告", "只接受 .zip 或已解压目录")

    def names(self) -> list:
        if self.kind == "dir":
            return sorted(p.relative_to(self.path).as_posix()
                          for p in self.path.rglob("*") if p.is_file())
        return [i.filename for i in self._zip.infolist() if not i.is_dir()]

    def read_bytes(self, name: str) -> bytes:
        if self.kind == "dir":
            target = self.path / name
            if not target.is_file():
                raise fail(str(self.path), "读取文件", f"缺少 {name}")
            return target.read_bytes()
        try:
            return self._zip.read(name)
        except KeyError:
            raise fail(str(self.path), "读取文件", f"zip 内缺少 {name}")

    def read_text(self, name: str) -> str:
        raw = self.read_bytes(name)
        try:
            return raw.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise fail(f"{self.path}:{name}", "解码", f"不是合法 UTF-8：{exc}") from exc

    def host_pages(self) -> dict:
        """{ip: 'host/<ip>.html'}"""
        out = {}
        for name in self.names():
            m = re.fullmatch(r"host/([^/]+)\.html", name)
            if m:
                out[m.group(1)] = name
        return out


# --------------------------------------------------------------------------
# 图表（旧版报告里是设备端出图：1.2 / 1.3 为 400x300 饼图，2.1 为 500x400
# 竖向堆叠柱图。新报告只有数据、没有对应的图，这里按旧版样本的样式重绘）
# --------------------------------------------------------------------------

CHART_RED = (255, 82, 82)
CHART_YELLOW = (252, 203, 44)
CHART_GREEN = (165, 215, 112)
CHART_BLUE = (151, 213, 255)
CHART_PALE = (241, 235, 107)
CHART_GRID = (192, 192, 192)


def _pillow():
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError as exc:
        raise ConvertError(
            "图表生成 @ 加载 Pillow: 重绘旧版 PNG 图表需要 Pillow（pip install pillow）"
        ) from exc
    return Image, ImageDraw, ImageFont


def _chart_font(font_mod, size: int, bold: bool = False):
    """图表字体：Windows 用 simhei/simsun 对齐旧版出图；别的系统退回本机常见 CJK 字体。"""
    win = Path(os.environ.get("WINDIR", r"C:\Windows")) / "Fonts"
    candidates = [win / ("simhei.ttf" if bold else "simsun.ttc")]
    candidates += [Path(p) for p in (
        "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
        "/System/Library/Fonts/PingFang.ttc",
        "/System/Library/Fonts/Hiragino Sans GB.ttc",
    )]
    for font_path in candidates:
        try:
            return font_mod.truetype(str(font_path), size)
        except OSError:
            continue
    raise ConvertError(
        "图表生成 @ 加载字体: 找不到可用中文字体（Windows 的 simhei.ttf/simsun.ttc，"
        "或 Linux/macOS 的常见 CJK 字体）")


def _png_bytes(img) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _pct_text(part: int, whole: int) -> str:
    return f"{part * 100.0 / whole:.1f}%"


def pie_chart(title: str, rows, total: int, unit: str,
              cx=None, legend_x=None, legend_top: int = 140) -> bytes:
    """旧版 1.2 / 1.3 的 400x300 饼图：标题 + 扇区 + 百分比 + 右侧图例。

    rows: [(label, count, (r,g,b))]，label 即旧版文案（非常危险 / 高 / windows …）
    unit: 合计行后缀（个主机 / 个漏洞 / 个）
    """
    Image, ImageDraw, ImageFont = _pillow()
    W, H = 400, 300
    img = Image.new("RGB", (W, H), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    title_font = _chart_font(ImageFont, 15, bold=True)
    text_font = _chart_font(ImageFont, 12)

    draw.text((W // 2, 10), title, font=title_font, fill=(0, 0, 0), anchor="ma")

    total = int(total) or 1
    legend_texts = [f"{label}[{int(cnt)}个]" for label, cnt, _ in rows]
    total_text = f"合计 {total}{unit}"
    if legend_x is None:
        text_w = int(max(draw.textlength(t, font=text_font) for t in legend_texts + [total_text]))
        legend_x = W - 6 - (8 + 7 + text_w)
    radius = 80
    if cx is None:
        cx = legend_x - 31 - radius
    cy = 151

    # 扇区：12 点方向开始，顺时针
    start = -90.0
    for _, cnt, color in rows:
        cnt = int(cnt or 0)
        if cnt <= 0:
            continue
        span = cnt * 360.0 / total
        draw.pieslice([cx - radius, cy - radius, cx + radius, cy + radius],
                      start, start + span, fill=color)
        start += span
    # 扇区之间的白色分隔线（旧版约 2px）
    acc = 0.0
    for _, cnt, _ in rows:
        cnt = int(cnt or 0)
        if cnt <= 0:
            continue
        if acc > 0:
            ang = math.radians(-90 + acc * 360.0 / total)
            draw.line([cx, cy, cx + radius * math.cos(ang), cy + radius * math.sin(ang)],
                      fill=(255, 255, 255), width=2)
        acc += cnt

    # 百分比：大扇区画在内部，很小的扇区用引线标到外面
    acc = 0.0
    for _, cnt, color in rows:
        cnt = int(cnt or 0)
        if cnt <= 0:
            continue
        frac = cnt / total
        mid = math.radians(-90 + (acc + cnt / 2.0) * 360.0 / total)
        if frac >= 0.08:
            rr = radius * 0.745
            draw.text((cx + rr * math.cos(mid), cy + rr * math.sin(mid)),
                      _pct_text(cnt, total), font=text_font, fill=(0, 0, 0), anchor="mm")
        else:
            p0 = (cx + radius * 0.92 * math.cos(mid), cy + radius * 0.92 * math.sin(mid))
            p1 = (cx + (radius + 18) * math.cos(mid), cy + (radius + 18) * math.sin(mid))
            draw.line([p0, p1], fill=color, width=1)
            draw.text((cx + radius * 1.34 * math.cos(mid),
                       cy + radius * 1.34 * math.sin(mid)),
                      _pct_text(cnt, total), font=text_font, fill=(0, 0, 0), anchor="mm")
        acc += cnt

    # 图例：8x8 色块 + 文案；最后一行是合计
    line_h = 17
    top = legend_top
    for i, (_, _, color) in enumerate(rows):
        y = top + i * line_h
        draw.rectangle([legend_x, y + 3, legend_x + 7, y + 10], fill=color)
        draw.text((legend_x + 15, y), legend_texts[i], font=text_font, fill=(0, 0, 0))
    draw.text((legend_x + 1, top + len(rows) * line_h), total_text, font=text_font, fill=(0, 0, 0))
    return _png_bytes(img)


def _bar_step(peak: int) -> int:
    """纵轴刻度步长：旧版样本里 26->2、35->5、20->2、12->1，刻度数不超过 15。"""
    step = 1
    for exp in range(0, 7):
        for base in (1, 2, 5):
            step = base * 10 ** exp
            if (peak + step - 1) // step <= 15:
                return step
    return step


def stacked_bar_chart(title: str, rows) -> bytes:
    """旧版 2.1.x 的 500x400 竖向堆叠柱图。

    rows: [(name, high, middle, low)]，与表格行同序。
    """
    Image, ImageDraw, ImageFont = _pillow()
    W, H = 500, 400
    left, right, top, bottom = 75, 425, 40, 320
    img = Image.new("RGB", (W, H), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    title_font = _chart_font(ImageFont, 15, bold=True)
    font = _chart_font(ImageFont, 12)

    draw.text((W // 2, 0), title, font=title_font, fill=(0, 0, 0), anchor="ma")

    if not rows:  # 空类别：只出标题的空白图，避免除零
        return _png_bytes(img)

    peaks = [sum(int(v or 0) for v in row[1:4]) for row in rows]
    peak = max(peaks) if peaks and max(peaks) > 0 else 1
    step = _bar_step(peak)
    top_val = ((peak + step - 1) // step) * step or step
    scale = (bottom - top) / top_val

    # 网格线（在柱体下层）与纵轴刻度
    for i in range(0, top_val + 1, step):
        y = round(bottom - i * scale)
        draw.line([71, y, right, y], fill=CHART_GRID)
    draw.line([left, top, left, bottom], fill=CHART_GRID)
    for i in range(0, top_val + 1, step):
        y = round(bottom - i * scale)
        draw.text((70, y), str(i), font=font, fill=(0, 0, 0), anchor="rm")

    # 柱体：低在底，中居中，高在顶；有空间就在段内写数值
    n = len(rows)
    pitch = (right - left) / n
    bar_w = max(2, int(round(pitch * 0.6)))
    for i, row in enumerate(rows):
        name = row[0]
        centre = left + pitch * (i + 0.5)
        x0 = int(round(centre - bar_w / 2))
        y = float(bottom)
        for val, color in ((row[3], CHART_GREEN), (row[2], CHART_YELLOW), (row[1], CHART_RED)):
            val = int(val or 0)
            if val <= 0:
                continue
            h = val * scale
            y2 = y - h
            draw.rectangle([x0, round(y2), x0 + bar_w - 1, round(y) - 1], fill=color)
            if h >= 12:
                draw.text((centre, round((y + y2) / 2)), str(val), font=font,
                          fill=(0, 0, 0), anchor="mm")
            y = y2

    # 纵轴标题（竖排）
    lab = Image.new("RGBA", (140, 24), (0, 0, 0, 0))
    ImageDraw.Draw(lab).text((0, 0), "风险数(个)", font=font, fill=(0, 0, 0))
    lab = lab.crop(lab.getbbox()).rotate(90, expand=True)
    img.paste(lab, (24 - lab.width // 2, (top + bottom) // 2 - lab.height // 2), lab)

    # 横轴分类名：顺时针斜 45 度，起点在柱中心下方
    for i, row in enumerate(rows):
        name = str(row[0])
        centre = left + pitch * (i + 0.5)
        tmp = Image.new("RGBA", (int(draw.textlength(name, font=font)) + 4, 18), (0, 0, 0, 0))
        ImageDraw.Draw(tmp).text((2, 1), name, font=font, fill=(0, 0, 0))
        tmp = tmp.crop(tmp.getbbox())
        rot = tmp.rotate(-45, expand=True, resample=Image.BICUBIC)
        img.paste(rot, (int(centre - 8), 326), rot)

    # 图例
    leg_font = _chart_font(ImageFont, 14)
    for i, (lab_text, col) in enumerate((("高", CHART_RED), ("中", CHART_YELLOW), ("低", CHART_GREEN))):
        y = 167 + i * 20
        draw.rectangle([443, y, 452, y + 9], fill=col)
        draw.text((461, y + 5), lab_text, font=leg_font, fill=(0, 0, 0), anchor="lm")

    return _png_bytes(img)

# --------------------------------------------------------------------------
# 文字/图标映射
# --------------------------------------------------------------------------

LEVEL_ZH = {"high": "非常危险", "middle": "比较危险", "low": "比较安全", "safe": "非常安全"}
NET_COLOR = {"high": "#A60000", "middle": "#AF6100", "low": "#737373", "safe": "#2E9204"}
VUL_COLOR = {"high": "#E42B00", "middle": "#AF6100", "low": "#737373"}
VUL_ICON = {"high": "vuln_high.gif", "middle": "vuln_middle.gif", "low": "vuln_low.gif"}
VUL_ICON_LONG = {"high": "vuln_highlight.gif", "middle": "vuln_middlelight.gif",
                 "low": "vuln_lowlight.gif"}
RANK = {"high": 0, "middle": 1, "low": 2}


def norm_level(value) -> str:
    text = str(value or "").strip().lower()
    if text in RANK:
        return text
    if text in ("medium", "mid"):
        return "middle"
    if text in ("safe", "info", "none"):
        return "safe"
    return "low"


def score_text(value) -> str:
    """分数文本：0 显示 0，其余保留一位小数（对齐旧版 10.0 / 8.4 的写法）"""
    if value is None or value == "":
        return "0"
    try:
        num = float(value)
    except (TypeError, ValueError):
        return esc(value)
    if num == 0:
        return "0"
    return f"{num:.1f}"


def ratio(part: int, total: int) -> str:
    if not total:
        return "0%"
    return f"{int(round(part * 100.0 / total))}%"


# --------------------------------------------------------------------------
# index.html
# --------------------------------------------------------------------------

def build_index(idx: dict, where: str):
    cats = require(idx, "categories", where, "读取章节树")
    task = require(find_mark(cats, "task-info") or {}, "data", where, "读取 1.1 任务信息")
    risk = require(find_mark(cats, "risk-distr") or {}, "data", where, "读取 1.2 风险分布")
    assets = require(find_mark(cats, "assets-summary") or {}, "data", where, "读取 1.3 资产综述")
    vulrisk = require(find_mark(cats, "vul-risk-type") or {}, "data", where, "读取 2.1 漏洞风险类别")
    hostlist = require(find_mark(cats, "host-risk-list") or {}, "data", where, "读取 3.1 主机列表")
    vuldist = require(find_mark(cats, "vul-distr") or {}, "data", where, "读取 4.1 漏洞分布")

    host_list = (((hostlist.get("hosts_info") or {}).get("hosts_info_list") or {})
                 .get("host_list") or [])
    if not host_list:
        raise fail(where, "读取 3.1 主机列表", "host_list 为空，报告没有主机数据")
    total_hosts = len(host_list)

    images = {}   # {zip 内相对路径: bytes}

    # ---------------- 1.1 任务信息 ----------------
    point = task.get("point")
    net_level = norm_level(task.get("risk"))
    if net_level == "safe":
        # 旧版 safe 分支不带 align 属性
        risk_img = f"<img src='reportfiles/images/b_safe.gif' title='非常安全'></img>"
    else:
        risk_img = (f"<img align='absmiddle' src='reportfiles/images/b_{net_level}.gif' "
                    f"title='{LEVEL_ZH[net_level]}'></img>")
    time_stat = task.get("timeStat") or {}
    host_stat = task.get("hostStat") or {}
    sec11 = TPL_INDEX_11.format(
        risk_img=risk_img,
        risk_color=NET_COLOR.get(net_level, "#A60000"),
        risk_zh=LEVEL_ZH.get(net_level, "非常危险"),
        point=score_text(point),
        task_name=esc(task.get("taskName", "")),
        task_type=esc(task.get("taskTypeName", "")),
        task_status=esc(task.get("task_status", "")),
        vuln_tpl=esc(task.get("vulnTemplate", "")),
        admin=esc(task.get("admin", "")),
        task_from=esc(task.get("task_from", "")),
        task_desc=esc(task.get("task_description", "")),
        t_start=esc(time_stat.get("startTime", "")),
        t_end=esc(time_stat.get("endTime", "")),
        lived=esc(host_stat.get("livedCount", 0)),
        ok=esc(host_stat.get("scannedSuccessCount", 0)),
        failcnt=esc(host_stat.get("scannedFailedCount", 0)),
        unscan=esc(host_stat.get("unscannedCount", 0)),
        sysver=esc(task.get("sysVersion", "")),
    )

    # ---------------- 1.2 风险分布 ----------------
    by_host = risk.get("riskDistributionByHost") or {}
    by_vuln = risk.get("riskDistributionByVuln") or {}
    host_items = [("非常危险", by_host.get("high", 0), CHART_RED),
                  ("比较危险", by_host.get("middle", 0), CHART_YELLOW),
                  ("比较安全", by_host.get("low", 0), CHART_BLUE),
                  ("非常安全", by_host.get("safe", 0), CHART_GREEN)]
    host_chart = pie_chart("主机风险等级分布", host_items,
                           sum(int(c or 0) for _, c, _ in host_items), "个主机")
    vuln_items = [("高", by_vuln.get("high", 0), CHART_RED),
                  ("中", by_vuln.get("middle", 0), CHART_YELLOW),
                  ("低", by_vuln.get("low", 0), CHART_GREEN)]
    vuln_chart = pie_chart("漏洞高中低风险分布", vuln_items,
                           sum(int(c or 0) for _, c, _ in vuln_items), "个漏洞")
    name_host_chart, name_vuln_chart = md5_name(host_chart), md5_name(vuln_chart)
    images[f"reportfiles/images/{name_host_chart}"] = host_chart
    images[f"reportfiles/images/{name_vuln_chart}"] = vuln_chart
    sec12 = TPL_INDEX_12.format(png_host=name_host_chart, png_vuln=name_vuln_chart)

    # ---------------- 1.3.1 操作系统 ----------------
    asset_cats = assets.get("categories") or []
    os_rows = []
    if asset_cats:
        os_rows = asset_cats[0].get("data") or []
    os_total = sum(int(r.get("count") or 0) for r in os_rows) or total_hosts
    os_palette = (CHART_RED, CHART_YELLOW, CHART_PALE, CHART_BLUE, CHART_GREEN)
    os_items = [(str(r.get("title", "")), int(r.get("count") or 0),
                 os_palette[i % len(os_palette)]) for i, r in enumerate(os_rows)]
    pie = pie_chart("操作系统分布", os_items, os_total, "个",
                    cx=150, legend_x=280, legend_top=130)
    name_pie = md5_name(pie)
    images[f"reportfiles/images/{name_pie}"] = pie
    body = []
    for idx_row, row in enumerate(os_rows):
        cls = "odd" if idx_row % 2 == 0 else "even"
        body.append(f'<tr class="{cls}">\n'
                    f'                <td>{esc(row.get("title", ""))}</td>\n'
                    f'                <td>{esc(row.get("count", 0))}</td>\n'
                    f'                <td>{ratio(int(row.get("count") or 0), os_total)}</td>\n'
                    f'            </tr>')
    sec13 = TPL_INDEX_13.format(png=name_pie, rows="".join(body), total=os_total)

    # ---------------- 2.1.x 漏洞风险类别 ----------------
    chunks = []
    for idx_cat, cat in enumerate(vulrisk.get("riskCategories") or []):
        rows = cat.get("data") or []
        chart = stacked_bar_chart(
            f'高中低风险分布（{cat.get("name", "")}）',
            [(r.get("name", ""), r.get("high", 0), r.get("middle", 0), r.get("low", 0))
             for r in rows])
        cname = md5_name(chart)
        images[f"reportfiles/images/{cname}"] = chart
        body = []
        for idx_row, row in enumerate(rows):
            cls = "even" if idx_row % 2 == 0 else "odd"
            body.append(
                f'<tr class="{cls}">\n'
                f'            <td>{esc(row.get("name", ""))}</td>\n'
                f'            <td>{esc(row.get("high", 0))}</td>\n'
                f'            <td>{esc(row.get("middle", 0))}</td>\n'
                f'            <td>{esc(row.get("low", 0))}</td>\n'
                f'            <td>{esc(row.get("total", 0))}</td>\n'
                f'            </tr>')
        sum_high = sum(int(r.get("high") or 0) for r in rows)
        sum_mid = sum(int(r.get("middle") or 0) for r in rows)
        sum_low = sum(int(r.get("low") or 0) for r in rows)
        sum_all = sum(int(r.get("total") or 0) for r in rows)
        chunks.append(
            f'<div class="report_h report_h3">2.1.{idx_cat + 1}{esc(cat.get("name", ""))}</div>\n'
            f'    <table  width="100%">\n'
            f'      <tr>\n'
            f'        <td width="50%" ><div class="center"><img src="reportfiles/images/{cname}"/></div></td>\n'
            f'        <td width="50%" ><table class="report_table ">\n'
            f'            <thead>\n'
            f'            <tr class="second_title">\n'
            f'                <th>{esc(cat.get("name", ""))}</th>\n'
            f'                <th width="40px">高风险</th>\n'
            f'                <th width="40px">中风险</th>\n'
            f'                <th width="40px">低风险</th>\n'
            f'                <th width="40px">总计</th>\n'
            f'            </tr>\n'
            f'            </thead>\n'
            f'            <tbody>\n'
            f'            {chr(10).join(body).lstrip()}\n'
            f'            </tbody>\n'
            f'            <tfoot>\n'
            f'            <tr class="second_title" >\n'
            f'                <td>合计</td>\n'
            f'                <td width="40px">{sum_high}</td>\n'
            f'                <td width="40px">{sum_mid}</td>\n'
            f'                <td width="40px">{sum_low}</td>\n'
            f'                <td width="40px">{sum_all}</td>\n'
            f'            </tr>\n'
            f'            </tfoot>\n'
            f'          </table></td>\n'
            f'      </tr>\n'
            f'    </table>')
    sec21 = "".join(chunks)

    # ---------------- 3.1 主机风险等级列表 ----------------
    rows = []
    for idx_row, host in enumerate(host_list):
        cls = "odd" if idx_row % 2 == 0 else "even"
        ip = str(host.get("target_ip") or host.get("target_ip_long") or "").strip()
        level = norm_level(host.get("risk_level"))
        rows.append(
            f'\n      <tr style="cursor:pointer;" class="{cls}" onclick="no_toggle(\'3_1_{idx_row + 1}\',\'3_1_{idx_row + 1}_1\')" >\n'
            f'        <td><img align=\'absmiddle\' src=\'reportfiles/images/d_{level}.gif\' title=\'{LEVEL_ZH[level]}\'></img>'
            f'<a href="host/{esc(ip)}.html" target="_blank">{esc(ip)}</a></td>\n'
            f'        <td>{esc(host.get("hostname", ""))}</td>\n'
            f'        <td>{esc(host.get("os", ""))}</td><td><span class="font_high">{esc(host.get("vuln_high", 0))}</span></td>\n'
            f'        <td>{esc(host.get("vuln_middle", 0))}</td>\n'
            f'        <td>{esc(host.get("vuln_low", 0))}</td>\n'
            f'        <td>{esc(host.get("vuln_total", 0))}</td>\n'
            f'        <td><span class="font_bold">{score_text(host.get("total_point"))}</span></td>\n'
            f'      </tr>\n      ')
    sum_high = sum(int(h.get("vuln_high") or 0) for h in host_list)
    sum_mid = sum(int(h.get("vuln_middle") or 0) for h in host_list)
    sum_low = sum(int(h.get("vuln_low") or 0) for h in host_list)
    sum_all = sum(int(h.get("vuln_total") or 0) for h in host_list)
    max_point = max([float(h.get("total_point") or 0) for h in host_list] or [0])
    sec31 = TPL_INDEX_22_TAIL_31_HEAD.format(
        rows="".join(rows),
        sum_high=sum_high, sum_mid=sum_mid, sum_low=sum_low, sum_all=sum_all,
        max_point=score_text(max_point),
    )

    # ---------------- 4.1 漏洞分布 ----------------
    vuln_rows = (((vuldist.get("vulns_info") or {}).get("vuln_distribution") or {})
                 .get("vuln_list") or [])
    agg = {}
    for item in vuln_rows:
        key = str(item.get("vul_id") or "")
        if not key:
            continue
        rec = agg.get(key)
        if rec is None:
            rec = agg[key] = {
                "vul_id": key,
                "name": item.get("i18n_name") or item.get("name") or "",
                "level": norm_level(item.get("vuln_level") or item.get("threat_level")),
                "hosts": [],
                "desc": item.get("i18n_description") or [],
                "solution": item.get("i18n_solution") or [],
                "points": item.get("severity_points"),
                "dangerous": item.get("is_dangerous"),
                "date": item.get("date_found") or item.get("date_recorded") or "",
                "cve": item.get("cve_id") or "",
                "cnnvd": item.get("cnnvd") or item.get("cnvd") or "",
                "cncve": item.get("cncve") or "",
                "cvss": item.get("cvss") or "",
                "count": 0,
            }
        for host_ip in split_hosts(item.get("target")):
            if host_ip not in rec["hosts"]:
                rec["hosts"].append(host_ip)
        rec["count"] = int(item.get("vuln_count") or rec["count"] + 1)

    ordered = sorted(agg.values(), key=lambda r: (RANK.get(r["level"], 3), r["name"]))
    outline = []
    for idx_row, rec in enumerate(ordered):
        cls = "odd" if idx_row % 2 == 0 else "even"
        level = rec["level"]
        host_links = "".join(
            f'<a href="host/{esc(ip)}.html" target="_blank">{esc(ip)}</a>;&nbsp'
            for ip in rec["hosts"])
        host_links += (f'<a href="vulnHtml/{esc(rec["vul_id"])}.html" target="_blank">'
                       f'点击查看详情</a>;&nbsp')
        detail_rows = [
            ('even', '详细描述', esc("\n\n".join(rec["desc"]) if isinstance(rec["desc"], list)
                                    else rec["desc"])),
            ('odd', '解决办法', esc("\n".join(rec["solution"]) if isinstance(rec["solution"], list)
                                   else rec["solution"])),
            ('even', '威胁分值', esc(rec["points"] if rec["points"] is not None else "")),
            ('odd', '危险插件', "是" if str(rec["dangerous"]).lower() in ("1", "true", "yes") else "否"),
            ('even', '发现日期', esc(rec["date"])),
        ]
        if rec["cve"]:
            detail_rows.append(('odd', 'CVE编号',
                                f'<a target="_blank" href="http://cve.mitre.org/cgi-bin/cvename.cgi?name={esc(rec["cve"])}">{esc(rec["cve"])}</a></a>'))
        if rec["cnnvd"]:
            detail_rows.append(('even', 'CNNVD编号',
                                f'<a target="_blank" href="https://www.cnnvd.org.cn/home/globalSearch?keyword={esc(rec["cnnvd"])}">{esc(rec["cnnvd"])}</a>'))
        if rec["cncve"]:
            detail_rows.append(('odd', 'CNCVE编号', esc(rec["cncve"])))
        if rec["cvss"]:
            detail_rows.append(('even', 'CVSS评分', esc(rec["cvss"])))
        detail_html = "".join(
            f'\n    <tr class="{cls2}">\n'
            f'        <th>{label}</th>\n'
            f'        <td>{value}</td>\n'
            f'    </tr>\n    ' for cls2, label, value in detail_rows)
        outline.append(TPL_INDEX_41_ROW.format(
            cls=cls, seq=idx_row + 1, idx=idx_row + 1, level=level,
            icon=VUL_ICON[level], color=VUL_COLOR[level],
            name=esc(rec["name"]),
            hosts_count=len(rec["hosts"]),
            total_hosts=total_hosts,
            percent=ratio(len(rec["hosts"]), total_hosts),
            count=rec["count"],
            host_links=host_links,
            detail=detail_html,
        ))
    sum_high_v = sum(1 for r in ordered if r["level"] == "high")
    sum_mid_v = sum(1 for r in ordered if r["level"] == "middle")
    sum_low_v = sum(1 for r in ordered if r["level"] == "low")
    sec41 = TPL_INDEX_41_HEAD.format(
        high=sum_high_v, middle=sum_mid_v, low=sum_low_v,
        rows="".join(outline), total=len(ordered))

    # ---------------- 组装 ----------------
    head = (STATIC_DIR / "index_head.html").read_text(encoding="utf-8")
    tail = (STATIC_DIR / "index_tail.html").read_text(encoding="utf-8")
    html = (head + sec11 + sec12 + sec13
            + TPL_INDEX_21_HEAD + sec21 + sec31
            + TPL_INDEX_31_TAIL_41_HEAD.format(
                high=sum_high_v, middle=sum_mid_v, low=sum_low_v)
            + sec41 + "</div></div>" + tail)
    return html, images, ordered, total_hosts


# --------------------------------------------------------------------------
# host/<ip>.html
# --------------------------------------------------------------------------

OTHER_ORDER = ["远程端口信息", "安装软件信息", "操作系统类型", "端口Banner"]


def vul_text(vul: dict, key: str, raw: bool = False):
    """新版把漏洞名/描述/解决方案放在 vul_msg 下（vul_msg.i18n_*），旧版模板从顶层取。

    顶层存在同名键时优先顶层，便于字段位置再变时少改代码；都取不到返回空串/空列表。
    """
    msg = vul.get("vul_msg") if isinstance(vul.get("vul_msg"), dict) else {}
    value = vul.get(key)
    if value in (None, "", []):
        value = msg.get(key)
    if raw:
        return value if isinstance(value, list) else ([value] if value else [])
    return "" if value is None else str(value)


def build_host(data: dict, where: str) -> tuple:
    cats = require(data, "categories", where, "读取章节树")
    summary = require(find_mark(cats, "host-summary") or {}, "data", where, "读取主机概况")
    # 无漏洞主机上 vul-info 没有 data，真正的数据在同级子节点 vul-summary / vul-detail
    vul_node = find_mark(cats, "vul-summary") or find_mark(cats, "vul-info") or {}
    vuls = vul_node.get("data") or {}
    other_node = find_mark(cats, "other-info")

    images = {}
    ip = str(summary.get("target") or "").strip()
    level = norm_level(summary.get("risk"))
    point = score_text(summary.get("point"))
    os_text = str(summary.get("osType") or "").strip()

    def row_even(label, value, even=True):
        return TPL_HOST_ROW.format(cls="even" if even else "odd", label=label, value=value)

    # 1.1 表行：旧版模板的行序与 class 规律由四台真实主机反推得到——
    #   左表计数从 even 起递增，仅"主机名"行不推进计数（旧模板把主机名与操作系统放进
    #   同一条件块、共用 odd），所以缺主机名/操作系统时后续行奇偶随之左移。
    left_rows = []
    counter = 0

    def row(label, value, advance=True, width=""):
        nonlocal counter
        cls = "even" if counter % 2 == 0 else "odd"
        if advance:
            counter += 1
        return (f'\n\t\t\t\t\t<tr class="{cls}">'
                f'\n\t\t\t\t\t\t<th{width}>{label}</th>'
                f'\n\t\t\t\t\t\t<td>{value}</td>'
                f'\n\t\t\t\t\t</tr>\n\t\t\t\t\t')

    left_rows.append(row("IP地址", esc(ip), width=' width="120"'))
    hostname = str(summary.get("hostname") or "").strip()
    if hostname:
        left_rows.append(row("主机名", esc(hostname), advance=False))
    if os_text:
        left_rows.append(row("操作系统", esc(os_text), width=' width="120"'))
    left_rows.append(row("系统版本", esc(summary.get("sysVersion", ""))))
    left_rows.append(row("插件版本", esc(summary.get("pluginVersion", ""))))
    left_rows.append(row("配置核查模板版本", esc(summary.get("configTemplateList", "") or "")))
    left_rows.append(row("扫描起始时间", esc(summary.get("timeStart", ""))))
    left_rows.append(row("扫描结束时间", esc(summary.get("timeEnd", ""))))

    right_rows = [
        TPL_HOST_ROW_TPL.format(value=esc(summary.get("vulnTemplate", ""))),
        TPL_HOST_ROW_SCORE1.format(value=score_text(summary.get("vulScore"))),
        TPL_HOST_ROW_SCORE2.format(value=score_text(summary.get("hostScore"))),
    ]
    vendor = str(summary.get("deviceVendor") or "").strip()
    if vendor:
        right_rows.append(
            '\n\t\t\t\t\t<tr class="odd">'
            '\n\t\t\t\t\t\t<th>厂商</th>'
            f'\n\t\t\t\t\t\t<td>{esc(vendor)}</td>'
            '\n\t\t\t\t\t</tr>\n\t\t\t\t\t')
    right_rows.append("\n\t\t\t\t\t\n\t\t\t\t\t\n")

    sec1 = TPL_HOST_1.format(
        level=level, level_zh=LEVEL_ZH[level], point=point,
        left="".join(left_rows), right="".join(right_rows))

    # ---------------- 2.1 漏洞概况 ----------------
    vul_info = vuls.get("vul_info") or {}
    groups = vul_info.get("vul_items") or []
    group_html = []
    for idx_group, group in enumerate(groups):
        cls = "even" if idx_group % 2 == 0 else "odd"
        vuls = group.get("vuls") or []
        if not vuls:
            continue
        not_support = group.get("all_vul_not_support_exp")
        if not_support is None:  # 旧版报文缺该字段时才回退推算
            not_support = all(not v.get("vul_confirmed") for v in vuls)
        attr = " id='all_vul_not_support_exp'" if not_support else ""
        port = str(group.get("port") or "--").strip() or "--"
        proto = str(group.get("protocol") or "").strip()
        svc = str(group.get("service") or "--").strip() or "--"
        items = []
        guard = []
        for vul in vuls:
            lvl = norm_level(vul.get("vul_level") or vul.get("threat_level"))
            # 旧版 onclick 里的 2_<n> 取的是漏洞记录 id（新版对应 id，不是 scan_vuls_id）
            sid = str(vul.get("id") or vul.get("scan_vuls_id") or "")
            msg = vul.get("mess_string") or []
            if not isinstance(msg, list):
                msg = [msg]
            # 旧版把每条 mess_string 各自成段，段间一个 <br/>
            detail = ""
            for i, piece in enumerate(msg):
                detail += ("\n                                    \n"
                           f"                                        {esc(piece)}\n"
                           "                                        \n")
                if i < len(msg) - 1:
                    detail += ("                                        <br/>\n"
                               "                                        \n")
            detail += "\n                                    \n                                "
            li_attr = (' id="vul_not_support_exp"' if not vul.get("vul_confirmed") else " ")
            items.append(TPL_HOST_VUL_LI.format(
                li_attr=li_attr, vul_id=esc(vul.get("vul_id", "")), port=esc(port),
                icon=VUL_ICON[lvl], level=lvl, sid=esc(sid),
                name=esc(vul_text(vul, "i18n_name")), detail=detail))
            guard.append(TPL_HOST_GUARD_LI if not vul.get("vul_confirmed") else TPL_HOST_GUARD_LI_PLAIN)
        group_html.append(TPL_HOST_21_ROW.format(
            cls=cls, attr=attr, port=esc(port), proto=esc(proto), svc=esc(svc),
            items="".join(items), guard="".join(guard)))
    sec21 = TPL_HOST_21_HEAD + "".join(group_html) + TPL_HOST_21_TAIL

    # ---------------- 2.2 漏洞详情 ----------------
    def block(items) -> str:
        """旧版 2.2 的单元格排版：每条一段，段间一个 <br/>"""
        out = "\n                            "
        for i, piece in enumerate(items):
            out += (f"\n                                {esc(piece)}\n"
                    "                                \n")
            if i < len(items) - 1:
                out += ("                                <br/>\n"
                        "                            \n                        ")
        return out + "\n                            \n                        "

    detail = []
    idx_item = 0
    for group in groups:
        for vul in group.get("vuls") or []:
            lvl = norm_level(vul.get("vul_level") or vul.get("threat_level"))
            sid = str(vul.get("id") or vul.get("scan_vuls_id") or "")
            rows = []
            rows.append(TPL_HOST_DESC.format(
                value=block(vul_text(vul, "i18n_description", raw=True))))
            rows.append(TPL_HOST_SOL.format(
                value=block(vul_text(vul, "i18n_solution", raw=True))))
            rows.append(TPL_HOST_PLAIN.format(
                cls="odd", label="威胁分值", tdattr="",
                value=esc(vul_text(vul, "severity_points") or
                          (vul.get("vul_msg") or {}).get("severity_points", ""))))
            dangerous = (vul.get("vul_msg") or {}).get("is_dangerous")
            rows.append(TPL_HOST_PLAIN.format(
                cls="even", label="危险插件", tdattr=' style="text-align:left;"',
                value="是" if str(dangerous).lower() in ("1", "true", "yes") else "否"))
            rows.append(TPL_HOST_PLAIN.format(
                cls="odd", label="发现日期", tdattr="",
                value=esc((vul.get("vul_msg") or {}).get("date_found", ""))))
            # 编号类行：旧版对 CVE/BUGTRAQ/NSFOCUS/CNNVD/CNVD 加外链，CNCVE/CVSS 纯文本
            vm = vul.get("vul_msg") or {}
            for n, (label, raw, url) in enumerate(ID_ROWS):
                val = str(raw(vm) or "").strip()
                if not val:
                    continue
                cls = "even" if n % 2 == 0 else "odd"
                if url:
                    rows.append(TPL_HOST_LINK.format(
                        cls=cls, label=label, href=url.format(val), value=esc(val)))
                else:
                    rows.append(TPL_HOST_PLAIN.format(
                        cls=cls, label=label, tdattr="", value=esc(val)))
            detail.append(TPL_HOST_22_ITEM.format(
                cls="even" if idx_item % 2 == 0 else "odd",
                vul_id=esc(vul.get("vul_id", "")),
                port=esc(str(group.get("port") or "--")),
                sid=esc(sid), icon=VUL_ICON[lvl], level=lvl,
                name=esc(vul_text(vul, "i18n_name")), rows="".join(rows)))
            idx_item += 1
    sec22 = TPL_HOST_22_HEAD + "".join(detail) + TPL_HOST_22_TAIL

    # ---------------- 5.x 其他信息 ----------------
    blocks = []
    if other_node:
        raw = (other_node.get("data") or {}).get("other_info_data") or []
        if isinstance(raw, dict):
            raw = list(raw.values())
        by_name = {str(b.get("info_name", "")).strip(): b for b in raw if isinstance(b, dict)}
        ordered = [by_name[n] for n in OTHER_ORDER if n in by_name]
        ordered += [b for n, b in by_name.items() if n not in OTHER_ORDER]
        for idx_block, block in enumerate(ordered):
            cols = block.get("column_names") or []
            content = block.get("content") or []
            if not cols:
                continue
            head_cells = "".join(f'\n\t\t\t\t\t\n\t\t\t\t\t<th>{esc(c)}</th>\n\t\t\t\t\t' for c in cols)
            body = []
            for idx_row, row in enumerate(content):
                cls = "even" if idx_row % 2 == 0 else "odd"
                cells = "".join(
                    f'\n\t\t\t\t\t\n\t\t\t\t\t<td>\n                        \n'
                    f'                        {esc(v)}\n                        \n                    </td>\n\t\t\t\t\t'
                    for v in row)
                body.append(f'\n\t\t\t\t\n\t\t\t\t<tr class="{cls}">\n\t\t\t\t\t{cells}\n\t\t\t\t</tr>\n')
            blocks.append(TPL_HOST_OTHER.format(
                idx=idx_block + 1, name=esc(block.get("info_name", "")),
                head=head_cells, rows="".join(body)))
    sec_other = "".join(blocks) if blocks else "\n\t\n\t\n"

    head = (STATIC_DIR / "host_head.html").read_text(encoding="utf-8")
    mid = (STATIC_DIR / "host_mid.html").read_text(encoding="utf-8")
    tail = (STATIC_DIR / "host_tail.html").read_text(encoding="utf-8")
    # 旧版：无任何漏洞的主机不输出 2.1/2.2，只留空的 report_content
    if groups:
        sep, body = TPL_HOST_VULNINFO_SEP, sec21 + sec22
    else:
        sep, body = TPL_HOST_VULNINFO_SEP_EMPTY, ""
    html = head + sec1 + sep + body + mid + sec_other + TPL_AFTER_OTHER + tail
    return html, images, ip


# --------------------------------------------------------------------------
# vulnHtml/<vul_id>.html
# --------------------------------------------------------------------------

def build_vuln_page(vul_id: str, hosts: list) -> str:
    rows = "".join(
        f'\n        <tr class="odd  first_title" style="cursor:pointer;" onclick="no_toggle(\'_{i}_1\',\'table__{i}_1\')">\n'
        f'            <td>{i}</td>\n'
        f'            <td><a href="../host/{esc(ip)}.html" target="_blank">{esc(ip)}</a></td>\n'
        f'        </tr>\n        ' for i, ip in enumerate(hosts, start=1))
    return TPL_VULNHOST.format(rows=rows, count=len(hosts))


# --------------------------------------------------------------------------
# 模板（逐字符对齐旧版报告输出）
# --------------------------------------------------------------------------

# 5.其他信息 收尾 → 6.参考标准 之间的空行与注释（逐字节取自旧版报告）
TPL_AFTER_OTHER = (
    "\t\n</div>\n        \n    \n    \n\n    \n        <!-- standards info -->\n\n\n\n\n\n"
)

TPL_INDEX_11 = '''<div class="report_h report_h2" id="title00">1.1任务信息</div>
  <div>
    <table class="report_table plumb">
      <tbody>
        <tr class="odd" >
          <th width="120" style="vertical-align:middle">网络风险</th>
          <td style="padding:6px;">{risk_img}<span class="level_danger middle" style='color:{risk_color}'>{risk_zh}（{point}分）</span></td>
        </tr>
      </tbody>
    </table>
    <table width="100%">
      <tr>
        <td width="50%" valign='top'>
        <table class="report_table plumb">
            <tbody><tr class="odd" >
                <th width="120">任务名称</th>
                <td>{task_name}</td>
              </tr>
              <tr class="even" >
                <th>任务类型</th>
                <td>{task_type}</td>
              </tr>
              <tr class="odd" >
                <th width="120">任务状态</th>
                <td>{task_status}</td>
              </tr><tr class="even">
                  <th>漏洞扫描模板</th>
                  <td>{vuln_tpl}</td>
              </tr><tr class="odd" >
                <th>下达任务用户</th>
                <td>{admin}</td>
              </tr>
              <tr class="even" >
                <th>任务数据来源</th>
                <td>{task_from}</td>
              </tr>
              <tr class="odd" >
                <th>任务说明</th>
                <td>{task_desc}</td>
              </tr>
            </tbody>
          </table>
          </td>
        <td width="20px"></td>
        <td width="50%" valign='top'>
        <table class="report_table plumb">
            <tbody><tr class="odd">
                <th width="120px" >时间统计</th>
                <td>
                    开始：{t_start}<br />
                    结束：{t_end}</td>
              </tr>
              <tr class="even">
                  <th>主机统计</th>
                  <td>
                  存活主机：{lived}<br />
                  成功扫描主机：{ok}<br />
                  失败扫描主机：{failcnt}<br />
                  未扫描主机：{unscan}</td>
              </tr>
              <tr class="odd">
                  <th>系统版本信息</th>
                  <td>{sysver}</td>
              </tr>
            </tbody>
          </table>
          </td>
      </tr>
    </table>
  </div>
'''

TPL_INDEX_12 = '''<div class="report_h report_h2" id="title01">1.2风险分布</div>
  <div>
    <div class="report_h report_h3">1.2.1主机风险分布</div>
    <div class="center"><img  src="reportfiles/images/{png_host}"></img></div>
    <div class="report_h report_h3">1.2.2详细风险分布</div>
    <div class="center"><img  src="reportfiles/images/{png_vuln}"></img>-</div>
  </div>'''

TPL_INDEX_13 = '''<div class="report_h report_h2" id="title02">1.3资产综述</div>
  <div><div class="report_h report_h3">1.3.1操作系统</div>
    <table  width="100%">
      <tr>
        <td width="50%" ><div class="center"><img  src="reportfiles/images/{png}"></img></div></td>
        <td width="50%"><table class="report_table ">
            <thead>
              <tr>
                <th>操作系统</th>
                <th>主机数量</th>
                <th>比率</th>
              </tr>
            </thead>
            <tbody>{rows}</tbody>
            <tfoot>
            <tr>
                <th>合计</th>
                <th>{total}</th>
                <th>100%</th>
            </tr>
            </tfoot>
          </table>
        </td>
      </tr>
    </table></div></div>'''

TPL_INDEX_21_HEAD = '''<div class="report_h report_h1">2.风险类别</div>
<div class="report_content"><div class="report_h report_h2" id="vuln_risk_category">2.1漏洞风险类别</div>
  <div>'''

TPL_INDEX_22_TAIL_31_HEAD = '''</div><div class="report_h report_h2" id="configs_risk_category">2.2配置风险类别</div>
  <div></div></div><div class="report_h report_h1">3.主机信息</div>
<div class="report_content">
  <div class="report_h report_h2" id="title00">3.1主机风险等级列表</div>
  <div>
    <table class="report_table">
      <thead>
      <tr class="first_title">
        <td width="130px" rowspan="2">IP地址</td>
        <td rowspan="2">主机名</td>
        <td rowspan="2">操作系统</td><td colspan="4" width="40px">漏洞风险（个）</td>
        <th rowspan='2' width="40px" style="white-space:pre-wrap;">主机
风险值</th>
      </tr><tr class="second_title">
        <td width="40px">高</td>
        <td width="40px">中</td>
        <td width="40px">低</td>
        <td width="40px">总计</td>
        
      </tr></thead>
      <tbody>
      {rows}
      </tbody>
      <tfoot>
      <tr class="second_title">
        <td colspan="3">合计</td><td><span class="font_high">{sum_high}</span></td>
        <td>{sum_mid}</td>
        <td>{sum_low}</td>
        <td>{sum_all}</td>
        <td>{max_point}</td>
      </tr>
      </tfoot>
    </table>
  </div>
'''

# 3.1 与 4.1 之间的固定段落（旧版此处仅为换行收尾 + 第 4 章开头）
TPL_INDEX_31_TAIL_41_HEAD = '''
  </div>

<div class="report_h report_h1">4.漏洞信息</div>
<div class="report_content"><div class="report_h report_h2" id="title00">4.1漏洞分布</div>
  <div>
    <div style="text-align:right; vertical-align:middle;">漏洞类别：<img align="absbottom" src="reportfiles/images/vuln_high.gif">高风险[{high}]&nbsp;&nbsp;<img align="absbottom" src="reportfiles/images/vuln_middle.gif">中危险[{middle}]&nbsp;&nbsp;<img align="absbottom" src="reportfiles/images/vuln_low.gif">低风险[{low}]&nbsp;&nbsp;

    </div>
    <table id="vuln_distribution" class="report_table">
    <thead>
    <tr class="second_title">
        <th style='width:40px'>序号</th>
        <th >漏洞名称</th>
        <th style='width:60px'>影响主机个数</th>
        <th style='width:40px'>影响主机百分比</th>
        <th style='width:30px'>出现次数</th>
    </tr>
    </thead>
    <tbody>
    '''

TPL_INDEX_31 = '''{rows}'''

TPL_INDEX_41_HEAD = '''{rows}
    </tbody>
    <tfoot>
    <tr class="first_title">
        <td colspan="4">合计</td>
        <td>{total}</td>
    </tr>
    </tfoot>
    </table>
  '''

TPL_INDEX_41_ROW = '''<tr class="{cls} vuln_{level}" style="cursor:pointer;" onclick="no_toggle('4_1_{idx}','table_4_1_{idx}')">
        <td>{seq}</td>
        <td>
        <img id="4_1_{idx}" class="ico plus" src="reportfiles/images/blank.gif">
        <img align='absmiddle' src='reportfiles/images/{icon}' ></img>
        <span style='color:{color}'>
            {name} 
        </span>
        <!--<span class="level_danger_{level}">{name}</span></td>-->
        </td>
        <td>{hosts_count}/{total_hosts}</td>
        <td>{percent}</td>
        <td>{count}</td>
    </tr>
    <tr class="more hide {cls}" id="table_4_1_{idx}">
        <th></th>
        <td style="padding-left:20px" class="extend" colspan='4'>
            <table style="white-space:pre-wrap;" class="report_table" width="100%"><tr class="odd">
                <th width="20%">受影响主机</th>
                <td width="80%">{host_links}
                </td>
            </tr>{detail}
            </table>
        </td>
    </tr>'''

# ---------------- 主机页 ----------------

TPL_HOST_1 = '''<div class="report_h report_h1">1.主机概况</div>
<div class="report_content"><table class="report_table plumb">
\t\t<tbody>
\t\t\t<tr class="odd"">
\t\t\t\t<th width="120" style="vertical-align:middle">主机风险</th>
\t\t\t\t<td style="padding:6px;">  <img align="absmiddle" src="media/report/images/b_{level}.gif"/><span class="level_danger {level}"> {level_zh}（{point}分） </span>  </td>
\t\t\t</tr>
\t\t</tbody>
\t</table>
\t<table>
\t\t<tr>
\t\t\t<td valign="top" style="width:50%;">
\t\t\t<table class="report_table plumb">
\t\t\t\t<tbody>{left}
\t\t\t\t</tbody>
\t\t\t</table></td>
\t\t\t<td style="width:12px;"></td>
\t\t\t<td valign="top" style="width:50%;">
\t\t\t<table class="report_table plumb">
\t\t\t\t<tbody>{right}
\t\t\t\t</tbody>
\t\t\t</table></td>
\t\t</tr>
\t</table></div>'''

TPL_HOST_IP = '''
\t\t\t\t\t<tr class="even">
\t\t\t\t\t\t<th width="120">IP地址</th>
\t\t\t\t\t\t<td>{ip}</td>
\t\t\t\t\t</tr>
\t\t\t\t\t'''

TPL_HOST_OS = '''
\t\t\t\t\t<tr class="odd">
\t\t\t\t\t\t<th width="120">操作系统</th>
\t\t\t\t\t\t<td>{os}</td>
\t\t\t\t\t</tr>
\t\t\t\t\t'''

TPL_HOST_ROW = '''
\t\t\t\t\t<tr class="{cls}">
\t\t\t\t\t\t<th>{label}</th>
\t\t\t\t\t\t<td>{value}</td>
\t\t\t\t\t</tr>
\t\t\t\t\t'''

TPL_HOST_ROW_CFG = '''
                    \n\t\t\t\t\t<tr class="even">
\t\t\t\t\t\t<th>配置核查模板版本</th>
\t\t\t\t\t\t<td>{value}</td>
\t\t\t\t\t</tr>
\t\t\t\t\t\n'''

TPL_HOST_ROW_TPL = '''
\t\t\t\t\t<tr class="even">
\t\t\t\t\t\t<th width="190">漏洞扫描检查模板</th>
\t\t\t\t\t\t<td>{value}</td>
\t\t\t\t\t</tr>
\t\t\t\t\t\n\t\t\t\t\t\n\t\t\t\t\t\n\t\t\t\t\t'''

TPL_HOST_ROW_SCORE1 = '''
\t\t\t\t\t<tr class="odd">
\t\t\t\t\t\t<th width="190">漏洞风险评估分</th>
\t\t\t\t\t\t<td> {value}分 </td>
\t\t\t\t\t</tr>
\t\t\t\t\t\n\t\t\t\t\t\n\t\t\t\t\t\n\t\t\t\t\t'''

TPL_HOST_ROW_SCORE2 = '''
\t\t\t\t\t<tr class="even">
\t\t\t\t\t\t<th>主机风险评估分</th>
\t\t\t\t\t\t<td>{value}分</td>
\t\t\t\t\t</tr>
\t\t\t\t\t'''

TPL_HOST_VULNINFO_SEP = "\n        \n    \n\n     \n    \n        <!-- vuln info -->\n\n\n\n\n\n<div class=\"report_h report_h1\">2.漏洞信息</div>\n<div class=\"report_content\">\n\n    \n    \n    "


TPL_HOST_21_HEAD = '''<div class="report_h report_h2" id="title2_1">2.1 漏洞概况</div>
    <div>
        <div style="text-align:right; vertical-align:middle;">
            漏洞类别：
            <img align="absbottom" src="media/report/images/vuln_high.gif"/>高危险[<span id='level_high_span'>0</span>]&nbsp;&nbsp;
            <img align="absbottom" src="media/report/images/vuln_middle.gif"/>中危险[<span id='level_middle_span'>0</span>]&nbsp;&nbsp;
            <img align="absbottom" src="media/report/images/vuln_low.gif"/>低风险[<span id='level_low_span'>0</span>]


            

        </div>
        <script type="text/javascript">
              function exp_vulns_filter(){
                  var support_exp = document.getElementById('support_exp');
                  var checked = support_exp.checked;
                  if(checked  == true){
                      jQuery("li#vul_not_support_exp").hide()
                      jQuery("tr#all_vul_not_support_exp").hide()
                  }else{
                      jQuery("li#vul_not_support_exp").show()
                      jQuery("tr#all_vul_not_support_exp").show()
                  }
              }
        </script>

        <table id="vuln_list" class="report_table">
            <thead>
                <tr class="first_title" class="even">
                    <th width="10%" style="border:none">远程扫描</th>
                    <th width="15%" style="border:none"></th>
                    <th width="15%" style="border:none"></th>
                    <th width="35%" style="border:none"></th>
                    <th width='25%' style="border:none"></th>
               </tr>
           </thead>
                <tbody>
                    <tr class="second_title">
                        <th>端口</th>
                        <th>协议</th>
                        <th>服务</th>
                        <th>漏洞</th>
                        <th>NF已防护</th>
                    </tr>
                '''

TPL_HOST_21_ROW = '''
                <tr class="{cls} "{attr}>
                    <td class="vul_port">{port}</td>
                    <td>{proto}</td>
                    <td>{svc}</td>
                    <td>
                        <ul>
                        {items}
                        </ul>
                    </td>
                    <td>
                        <ul>
                            {guard}
                        </ul>
                    </td>
                </tr>
                '''

TPL_HOST_VUL_LI = '''
                            <li{li_attr}>
                                <div class="vul_summary" data-id="{vul_id}" data-port="{port}">
                                
                                <img align="absmiddle" src="media/report/images/{icon}" />
                                <span class="level_danger_{level}" onclick="show_vul('2_{sid}','table_2_{sid}');" style="cursor:pointer">
                                    {name}
                                </span>
                                
                                
                                <img align="absmiddle" src="media/report/images/response_msg.gif" onclick="jQuery(this).siblings('div.detail').toggle();jQuery(this).siblings('div.cmn_warning').toggle();" style="cursor:pointer"/>
                                
                                
                                
                                <div class="detail" style="word-wrap:break-word;">{detail}
                                </div>
                                
                                </div>
                            </li>\t
                            
                            '''
TPL_HOST_GUARD_LI = '''
                            <li id="vul_not_support_exp">-</li>
                            '''
TPL_HOST_GUARD_LI_PLAIN = '''
                            <li >-</li>
                            '''

TPL_HOST_21_TAIL = '''
                </tbody>
        </table>
             
        <script type="text/javascript">

            //static vuln num
            var $level_high_span = jQuery('#level_high_span');
            var $level_middle_span = jQuery('#level_middle_span');
            var $level_low_span = jQuery('#level_low_span');
            var $vuln_list = jQuery('#vuln_list');
            var $vuln_list_login = jQuery('#vuln_list_login');
            var $vuln_list = jQuery('#vuln_list');
            var low_num = 0;
            var middle_num = 0;
            var high_num = 0;
            $vuln_list.find('ul').each(function() {
                jQuery(this).find('li > div > span').each(function() {
                    if (jQuery(this).hasClass('level_danger_low')) {
                        low_num++;
                    } else if (jQuery(this).hasClass('level_danger_middle')) {
                        middle_num++;
                    } else if (jQuery(this).hasClass('level_danger_high')){
                        high_num++;
                    }
                })
            });
            
            $vuln_list_login.find('tr').each(function() {
                jQuery(this).find('div > span').each(function() {
                    if (jQuery(this).hasClass('level_danger_low')) {
                        low_num++;
                    } else if (jQuery(this).hasClass('level_danger_middle')) {
                        middle_num++;
                    } else if (jQuery(this).hasClass('level_danger_high')){
                        high_num++;
                    }
                })
            });
            
            $level_high_span.html(high_num);
            $level_middle_span.html(middle_num);
            $level_low_span.html(low_num);

        </script>
    </div>
    
    
    
    '''

TPL_HOST_22_HEAD = '''<div class="report_h report_h2" id="title2_2">2.2 漏洞详情</div>
    <div id="vul_detail">
        <table class="report_table">
            '''

TPL_HOST_22_ITEM = '''
            
            <tr class="{cls}" data-id="{vul_id}" data-port="{port}" >
                <td onclick="no_toggle('2_{sid}','table_2_{sid}')" >
                    <img id="2_{sid}" class="ico plus" src="media/report/images/blank.gif" /> 
                     
                    <img align="absmiddle" src="media/report/images/{icon}" />
                        <span class="level_danger_{level}" style="cursor:pointer">
                            {name}
                            
                        </span>
                    
                </td>
            </tr>
            <tr class="solution" id="table_2_{sid}" style="display:none;">
                <td>
                    <table class="report_table plumb" width="100%">{rows}
                    </table>
                </td>
            </tr>
            '''
TPL_HOST_DESC = '''
                    <tr class="odd">
                        <th width="100">详细描述</th>
                        <td>
                            {value}
                        </td>
                    </tr>
                    
                    '''

TPL_HOST_SOL = '''
                    <tr class="even">
                        <th width="100">解决办法</th>
                        <td>
                            {value}
                        </td>
                    </tr>
                    

                    '''

TPL_HOST_PLAIN = '''
                    <tr class="{cls}">
                        <th width="100">{label}</th>
                        <td{tdattr}>{value}</td>
                    </tr>
                    '''
# 2.漏洞信息 收尾：漏洞验证脚本 + 关闭 report_content（新旧两态共用，逐字节取自旧版）
TPL_HOST_VULN_SCRIPT = '\n\n\n\n<script type="text/javascript" src="/media/js/ui.js"></script>\n<link type="text/css" rel="stylesheet" href="/media/stylesheet/nsfocus_2012/page.css"/>\n<script type="text/javascript">\nvar dialog = new UI.Dialog({\n    name:\'dialog\',\n    close:true\n});\nfunction create_sysatk_task(task_id, scan_vuls_id){\n    dialog.show({\n        title:\'漏洞验证\',\n        url:"/report/host/getSysatk/"+task_id+"/"+scan_vuls_id,\n        width:532,\n        height:480\n    })\n}\n</script></div>\n        \n    \n    \n\n     \n    \n        <!-- config info -->\n\n\n\n\n\n'

# 无漏洞主机：2.漏洞信息 只有一个空的 report_content（旧版实测）
TPL_HOST_VULNINFO_SEP_EMPTY = TPL_HOST_VULNINFO_SEP.rsplit("\n\n    \n    \n    ", 1)[0] + TPL_HOST_VULN_SCRIPT

TPL_HOST_22_TAIL = '''
        </table>
    </div>
    ''' + TPL_HOST_VULN_SCRIPT

TPL_HOST_LINK = """                    <tr class="{cls}">
                        <th width="100">{label}</th>
                        <td><a target="_blank" href="{href}">{value}</a></td>
                    </tr>
                    """

# 2.2 明细的编号行：(标签, 取值函数, 外链模板/None)，顺序对齐旧版报告
ID_ROWS = [
    ("CVE编号", lambda m: m.get("cve_id"), "http://cve.mitre.org/cgi-bin/cvename.cgi?name={}"),
    ("BUGTRAQ", lambda m: m.get("bugtraq_id"), "http://www.securityfocus.com/bid/{}"),
    ("NSFOCUS", lambda m: m.get("nsfocus_id"), "http://www.nsfocus.net/vulndb/{}"),
    ("CNNVD编号", lambda m: m.get("cnnvd"), "https://www.cnnvd.org.cn/home/globalSearch?keyword={}"),
    ("CNCVE编号", lambda m: m.get("cncve"), None),
    ("CVSS评分", lambda m: m.get("cvss"), None),
    ("CNVD编号", lambda m: m.get("cnvd"), "http://www.cnvd.org.cn/flaw/show/{}"),
]

TPL_HOST_OTHER = '''
    <div class="report_h report_h2" id="title5_{idx}">5.{idx} {name}</div>
\t<div>
        
\t\t<table class="report_table" style="word-wrap:break-word;">
\t\t\t<thead>
\t\t\t\t<tr>{head}
\t\t\t\t</tr>
\t\t\t</thead>
            
\t\t\t<tbody>{rows}
\t\t\t</tbody>
            
\t\t</table>
        
\t</div>
\t
    '''

TPL_VULNHOST = '''
<!DOCTYPE html>
<html>
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
<title>受影响主机</title>
<link rel="stylesheet" href="../reportfiles/css/ns_report.css" />
<link rel="stylesheet" href="../reportfiles/css/ns_report_rsas.css" />
<link rel="stylesheet" href="../reportfiles/js/datepicker/skin/WdatePicker.css" />
<script src="../reportfiles/js/jquery.js"></script>
<script src="../reportfiles/js/common.js"></script>
<script src="../reportfiles/js/datepicker/WdatePicker.js"></script>
</head>
<body class="dialog">
<div id="report" class="wrapper_w800">
    <div class="report_tip"></div>
    <div  id="head"  class="report_title">
        <h1>受影响主机</h1>
        <span class="note">&nbsp;</span>
    </div>
<!--head end,catalog start-->

<div class="content">
<div style="margin:8px">
\t<table class="report_table">
        <thead>
            <tr class="first_title">
                <th style='width:40px'>序号</th>
                <td>IP地址</td>
            </tr>
        </thead>
        <tbody>{rows}

        </tbody>
        <tfoot>
        <tr class="first_title">
            <td colspan="2">合计{count}个</td>
        </tr>
        </tfoot>
\t</table>
</div>
</div>
</div>
</body>
</html>
'''


# --------------------------------------------------------------------------
# 组装 & 写出
# --------------------------------------------------------------------------

def collect_assets() -> dict:
    out = {}
    for base, prefix in ((ASSETS_REPORTFILES, "reportfiles"),
                         (ASSETS_HOST_MEDIA, "host/media")):
        if not base.is_dir():
            raise fail(str(base), "读取内置资源", "资源目录缺失，工具包不完整")
        for path in base.rglob("*"):
            if path.is_file():
                out[f"{prefix}/{path.relative_to(base).as_posix()}"] = path.read_bytes()
    return out


def convert(source: Path) -> tuple:
    """返回 (文件字典, 统计信息)"""
    where = str(source)
    report = Report(source)
    if "index.html" not in report.names():
        raise fail(where, "检查报告", "zip 根目录没有 index.html")

    files = collect_assets()

    idx = load_page_data(report.read_text("index.html"), f"{where}:index.html")
    index_html, images, vulns, total_hosts = build_index(idx, f"{where}:index.html")
    files["index.html"] = index_html.encode("utf-8")
    files.update(images)

    hosts = report.host_pages()
    if not hosts:
        raise fail(where, "检查报告", "没有 host/*.html，无法生成主机报表")

    for ip, name in hosts.items():
        data = load_page_data(report.read_text(name), f"{where}:{name}")
        html, imgs, host_ip = build_host(data, f"{where}:{name}")
        files[f"host/{host_ip or ip}.html"] = html.encode("utf-8")
        files.update(imgs)

    for rec in vulns:
        files[f"vulnHtml/{rec['vul_id']}.html"] = build_vuln_page(
            rec["vul_id"], rec["hosts"]).encode("utf-8")

    stats = {
        "hosts": len(hosts),
        "vulns": len(vulns),
        "files": len(files),
        "total_hosts": total_hosts,
    }
    return files, stats


def write_output(files: dict, out_dir: Path, name: str) -> tuple:
    tree = out_dir / name
    tree.mkdir(parents=True, exist_ok=True)
    for rel, payload in files.items():
        target = tree / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(payload)
    zip_path = out_dir / f"{name}_html.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for rel in ("index.html",):
            if rel in files:
                zf.writestr(rel, files[rel])
        for rel in sorted(files):
            if rel == "index.html":
                continue
            zf.writestr(rel, files[rel])
    return tree, zip_path


def selftest(files: dict) -> None:
    """产物自检：几条最容易被改坏的不变式，出错就 raise ConvertError。"""
    html = {n: files[n].decode("utf-8") for n in files if n.endswith(".html")}
    for name, text in html.items():
        if ".png.png" in text:
            raise ConvertError(f"{name} @ 自检: 图片名出现双扩展名 .png.png")
        for m in re.finditer(r'href="(?:../)?host/([^"]+)"', text):
            if ";" in m.group(1) or "," in m.group(1):
                raise ConvertError(f"{name} @ 自检: 主机链接把多台主机拼成了一个 href")
        for m in re.finditer(r'href="(?:\.\./)?vulnHtml/([^"]+\.html)"', text):
            if f"vulnHtml/{m.group(1)}" not in files:
                raise ConvertError(f"{name} @ 自检: 引用了不存在的漏洞页 {m.group(1)}")
    index = html["index.html"]
    ids = [int(x) for x in re.findall(r'id="table_4_1_(\d+)"', index)]
    if ids and ids != list(range(1, len(ids) + 1)):
        raise ConvertError("index.html @ 自检: 4.1 展开行的 id 不连续")
    for name, text in html.items():
        if name.startswith("host/") and 'id="vuln_list"' in text and 'id="vul_detail"' not in text:
            raise ConvertError(f"{name} @ 自检: 有漏洞列表却没有漏洞明细表")
    for name, text in html.items():
        base = name.rsplit("/", 1)[0] if "/" in name else ""
        for m in re.finditer(r'''(?:src|href)\s*=\s*["']([^"']+)["']''', text):
            url = m.group(1).split("#")[0].split("?")[0]
            if not url or url.startswith(("/", "http", "javascript", "mailto")):
                continue
            rel = posixpath.normpath(posixpath.join(base, url) if base else url)
            if rel not in files:
                raise ConvertError(f"{name} @ 自检: 引用了不存在的资源 {url}")
    print("自检通过")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="漏扫报告降级器：把新版 zip-html 报告转换成旧版 zip-html 格式")
    parser.add_argument("source", help="新版本报告 .zip 或已解压目录")
    parser.add_argument("--out", default=str(HERE / "vulnreports"), help="输出目录（默认 <脚本目录>/vulnreports）")
    parser.add_argument("--name", default=None,
                        help="输出名（默认取源文件名去掉 _html.zip）")
    parser.add_argument("--check", action="store_true",
                        help="只转换不写盘，用于自检")
    args = parser.parse_args(argv)

    source = Path(args.source).expanduser()
    if not source.exists():
        print(f"[错误] 输入不存在: {source}", file=sys.stderr)
        return 2
    name = args.name or re.sub(r"(_html)?\.zip$", "", source.name)
    try:
        files, stats = convert(source)
        selftest(files)
    except ConvertError as exc:
        print(f"[转换失败] {exc}", file=sys.stderr)
        return 2

    print(f"主机页 {stats['hosts']} 个，漏洞 {stats['vulns']} 条，"
          f"产出文件 {stats['files']} 个")
    if args.check:
        print("自检模式：未写盘")
        return 0
    tree, zip_path = write_output(files, Path(args.out), name)
    print(f"目录: {tree}")
    print(f"zip : {zip_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
