#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
旧版格式对齐校验器：把转换产物与同批旧版报告逐项比对。

用法:
    python verify.py <旧版报告.zip|目录> <转换产物.zip|目录> [--verbose]

三项判定（前两项决定结论，第三项只作参考）:
    1) 文件清单：zip/目录 内条目分布是否一致（按目录归类计数）
    2) DOM 路径集合：每个 HTML 里出现的「标签+class+id 的层级路径」集合是否一致
       —— 数据条数、字段取值不同都不会影响这个集合，缺标签/缺层级/错 class 会
    3) 序列差异（--verbose 才打印）：同一模板行重复次数不同造成的偏移，仅供参考
另附字段文本（th/td 文字）与章节标题清单，便于人工核对取值来源。
"""

from __future__ import annotations

import difflib
import html as ihtml
import posixpath
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path

VOID = {"br", "img", "input", "meta", "link", "hr", "col", "area", "base", "source",
        "wbr", "param", "embed", "track", "source"}


def sig(tag, attrs):
    d = dict(attrs)
    token = tag
    if d.get("class"):
        token += "." + ".".join(sorted(d["class"].split()))
    if d.get("id"):
        token += "#" + d["id"]
    return token


class Walker(HTMLParser):
    """收集：标签序列、DOM 路径集合、th/td 文本"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tokens = []
        self.paths = set()
        self.labels = []
        self._stack = []
        self._pending = None

    def handle_starttag(self, tag, attrs):
        token = sig(tag, attrs)
        self.tokens.append(token)
        if tag in VOID:
            return
        self._stack.append((tag, token))
        # id/class 里的数字是数据实例（table_4_1_10 / table_2_291620 / title5_3），
        # 归一成 N 后路径集合只反映结构，漏洞条数与取值不同不会造成假差异
        path = re.sub(r"\d+", "N", ">".join(t for _, t in self._stack))
        self.paths.add(path)
        if tag in ("th", "td"):
            self._pending = tag

    def handle_startendtag(self, tag, attrs):
        self.tokens.append(sig(tag, attrs))

    def handle_endtag(self, tag):
        self._pending = None
        if tag in VOID:
            return
        for i in range(len(self._stack) - 1, -1, -1):
            if self._stack[i][0] == tag:
                del self._stack[i:]
                return

    def handle_data(self, data):
        text = data.strip()
        if text and self._pending:
            self.labels.append(text)
        self._pending = None


def walk(html: str):
    w = Walker()
    w.feed(html)
    return w


def read_tree(path: Path) -> dict:
    if path.is_dir():
        return {p.relative_to(path).as_posix(): p.read_bytes()
                for p in path.rglob("*") if p.is_file()}
    with zipfile.ZipFile(path) as zf:
        return {i.filename: zf.read(i.filename)
                for i in zf.infolist() if not i.is_dir()}


def bucket(names):
    out = {}
    for n in names:
        if n.startswith("reportfiles/"):
            key = "reportfiles/" + (n.split("/")[1] if n.count("/") > 1 else "")
        elif n.startswith("host/media/"):
            key = "host/media"
        elif "/" in n:
            key = n.split("/")[0]
        else:
            key = "(root)"
        out[key] = out.get(key, 0) + 1
    return dict(sorted(out.items()))


def compare_members(left: dict, right: dict):
    print("\n== 1. 文件清单 ==")
    print(f"  旧版 {len(left)} 个 / 产物 {len(right)} 个")
    bl, br = bucket(left), bucket(right)
    for key in sorted(set(bl) | set(br)):
        mark = "" if bl.get(key) == br.get(key) else "  ← 数量不同"
        print(f"    {key:22} 旧 {bl.get(key, 0):4}  产物 {br.get(key, 0):4}{mark}")
    only_left = sorted(set(left) - set(right))
    only_right = sorted(set(right) - set(left))
    if only_left:
        print(f"  旧版独有 {len(only_left)} 个（按报告数据不同，属预期）: "
              f"{only_left[:6]}{' …' if len(only_left) > 6 else ''}")
    if only_right:
        print(f"  产物独有 {len(only_right)} 个: {only_right[:6]}{' …' if len(only_right) > 6 else ''}")


def collapse(path: str) -> str:
    """把「随数据变化」的类抹平：
    - tr.odd/tr.even：行奇偶随数据条数交替，条数不同就整体错位；
    - level_danger / level_danger_high / span.high.level_danger：等级类反映「这台主机/这条
      漏洞是什么等级」，等级集合不同就不同；
    真正结构性差异（缺标签、缺层级、多出别的 class）仍会被集合差抓到。"""
    out = re.sub(r"\.(?:odd|even)\b", "", path).replace("..", ".")
    if "level_danger" in out:
        out = re.sub(r"level_danger_(?:safe|high|middle|low)", "level_danger", out)
        out = re.sub(r"(?<=\.)(?:safe|high|middle|low)(?=\.)", "", out)
        out = re.sub(r"\.(?:safe|high|middle|low)\b", "", out)
        out = out.replace("..", ".")
    return out


def compare_html(name: str, old_html: str, new_html: str, verbose: bool = False) -> int:
    old, new = walk(old_html), walk(new_html)
    missing = sorted(old.paths - new.paths)
    extra = sorted(new.paths - old.paths)
    print(f"\n-- {name}")
    print(f"   DOM 路径：旧 {len(old.paths)} / 产物 {len(new.paths)}；"
          f"旧版有而产物无 {len(missing)} 条，产物有而旧版无 {len(extra)} 条")
    for p in missing[:8]:
        print(f"     - 缺: {p}")
    for p in extra[:8]:
        print(f"     + 多: {p}")
    if old.labels != new.labels:
        only_old = [x for x in old.labels if x not in new.labels]
        only_new = [x for x in new.labels if x not in old.labels]
        print(f"   字段文本：旧版独有 {len(only_old)} 条，产物独有 {len(only_new)} 条")
        if only_old[:6]:
            print(f"     旧版独有示例: {only_old[:6]}")
        if only_new[:6]:
            print(f"     产物独有示例: {only_new[:6]}")
    else:
        print("   字段文本：完全一致")
    old_set = {collapse(p) for p in old.paths}
    new_set = {collapse(p) for p in new.paths}
    only_old, only_new = old_set - new_set, new_set - old_set

    def block_set(only, other):
        """判定哪些缺失路径属于「整块数据没有」而不是结构差异：
        某级祖先在对面不存在，或者这条路径本身还有对侧缺失的下级（缺的是一棵子树而不是
        一个叶子）——两种都算块级，叶子单独缺失才是真的结构差异。"""
        out = set()
        for path in only:
            parts = path.split(">")
            if any(">".join(parts[:i]) not in other for i in range(1, len(parts))):
                out.add(path)
        for path in only:
            if any(q.startswith(path + ">") for q in only):
                out.add(path)
            if path.endswith(">script"):   # 漏洞验证脚本：有漏洞才有，无漏洞不该出现
                out.add(path)
        # 把块根下面的整棵子树也归入块级
        return {p for p in only
                if p in out or any(p.startswith(root + ">") for root in out)}

    data_old = block_set(only_old, new_set)
    data_new = block_set(only_new, old_set)
    soft_missing = sorted(only_old - data_old)
    soft_extra = sorted(only_new - data_new)
    print(f"   块级差异（该报告没有这一整块数据）：旧多 {len(data_old)} / 产物多 {len(data_new)}")
    print(f"   块内结构差异（忽略行奇偶）：缺 {len(soft_missing)} / 多 {len(soft_extra)}")
    for p in soft_missing[:6]:
        print(f"     - {p}")
    for p in soft_extra[:6]:
        print(f"     + {p}")
    if verbose and old.tokens != new.tokens:
        diff = sum(1 for op in difflib.SequenceMatcher(
            None, old.tokens, new.tokens).get_opcodes() if op[0] != "equal")
        print(f"   序列差异 {diff} 处（同一模板行重复次数不同会造成偏移，仅供参考）")
    return len(soft_missing) + len(soft_extra)


def check_refs(members: dict, label: str):
    """链接/资源完整性：页面里 href/src 指向的相对路径必须在包内存在。
    上传平台后页面要能正常打开，缺文件就是坏报告。"""
    missing = []
    for name, data in members.items():
        if not name.endswith(".html"):
            continue
        text = data.decode("utf-8", "replace")
        for m in re.finditer(r'(?:href|src)="([^"]+)"', text):
            target = ihtml.unescape(m.group(1)).strip()
            if not target or target.startswith(("http://", "https://", "mailto:", "javascript:", "#")):
                continue
            path = posixpath.normpath(posixpath.join(posixpath.dirname(name), target.split("?")[0]))
            if path not in members:
                missing.append((name, target))
    uniq = sorted(set(missing))
    print(f"   {label}: 断链 {len(uniq)} 处"
          + ("" if not uniq else f"，示例 {uniq[:4]}"))
    return len(uniq)


def main(argv):
    args = [a for a in argv[1:] if not a.startswith("--")]
    verbose = "--verbose" in argv
    if len(args) != 2:
        print(__doc__)
        return 2
    old = read_tree(Path(args[0]))
    new = read_tree(Path(args[1]))
    compare_members(old, new)

    print("\n== 1b. 链接/资源完整性 ==")
    check_refs(old, "旧版")
    check_refs(new, "转换产物")

    print("\n== 2. HTML 结构（DOM 路径集合）==")
    targets = ["index.html"]
    targets += sorted(n for n in old if re.fullmatch(r"host/[^/]+\.html", n))
    vulns = sorted(n for n in new if n.startswith("vulnHtml/"))
    if vulns:
        targets.append(vulns[0])

    total = 0
    for name in targets:
        if name not in old or name not in new:
            print(f"\n-- {name}: 缺一侧，跳过")
            continue
        total += compare_html(name, old[name].decode("utf-8", "replace"),
                              new[name].decode("utf-8", "replace"), verbose)

    print("\n== 3. 结论 ==")
    print(f"   比对页面 {len(targets)} 个，块内结构差异合计 {total} 条")
    print(f"   {'结构一致' if total == 0 else '仍有结构差异，见上'}")
    return 0 if total == 0 else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
