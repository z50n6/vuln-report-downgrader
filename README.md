# vuln-report-downgrader

把漏扫设备新版 zip-html 报告降级成旧版 zip-html 报告的开源转换器。纯标准库、离线、不联网。

## 版本口径（先确认你手上是哪一版）

漏扫设备 V6.0R04 系列有两代 HTML 报告导出格式，本工具就是把 **F04+ 新格式** 换成 **F03 旧格式**：

| 口径 | 版本 | 报告形态 | 判别特征 |
|---|---|---|---|
| 旧版 | V6.0R04**F02/F03**（如 `V6.0R04F02.0005`） | 静态 zip html：`index.html` + `host/<ip>.html` + `vulnHtml/` + `reportfiles/`，表格已渲染成 HTML | 解压后 `index.html` 里**没有** `window.data`，主机页是纯标签 |
| 新版 | V6.0R04**F04 及之后**（如 `V6.0R04F04SP08`、`V6.0R04F05SP05`） | 单页 SPA：`index.html` + `host/` + `assets/`，数据压在 `window.data = {...}` JSON 里，页面由 JS 渲染 | `index.html` 里 **有** `window.data = {`

判断一句话：`grep -c "window.data" index.html` 为 0 是旧版、非 0 是新版。把旧版当输入喂给本脚本，
会得到 `[转换失败] …未找到内嵌 JSON，可能不是新版本报告`。

## 文件构成

- `convert.py` — 转换器（Python 3.9+，只用标准库，不需要第三方包）
- `verify.py` — 逐项比对器（拿转换产物跟同批旧报告对齐，出结论）
- `assets/` — 旧版固定静态资源（`reportfiles/css|js|images`、`host/media`、页面头尾模板），
  全部取自真实旧报告的字节，不重画、不改写

## 一、用法

```bash
# 单份转换（输出目录可任意指定；不写 --out 时落在 ./out）
python convert.py "新报告_html.zip" --out <输出目录>

# 输出 <输出目录>/<报告名>/ 目录树 + <输出目录>/<报告名>_html.zip，两者内容一致
# 自检（只解析、不写盘，用来确认新报告能被吃下去）
python convert.py "新报告_html.zip" --check

# 与同批旧报告逐项对齐（结论看最后一行：结构一致 / 仍有结构差异）
python verify.py "旧报告_html.zip" "<输出目录>/<报告名>_html.zip"
```

- 输入支持 `.zip` 或**已解压目录**（目录里根级要有 `index.html`）
- 原始报告只读，脚本不写、不改、不移动源文件
- 失败一律带定位：`[转换失败] <文件> @ <环节>: <原因>`，例如
  `[转换失败] <legacy-report>.zip:index.html @ 解析 window.data: 未找到内嵌 JSON，可能不是新版本报告`
  —— 把旧报告当输入喂进去，得到的就是这条提示

## 二、新旧格式差异（全部来自实际报告，不是推测）

验证用真实样本（含客户信息，不入库）：同目标的一次旧版报告与一次新版报告各一份。

| # | 维度 | 旧版（平台可上传） | 新版 | 证据位置 |
|---|---|---|---|---|
| 1 | zip 顶层 | `index.html` + `host/` + `vulnHtml/` + `reportfiles/` | `index.html` + `host/` + `assets/` | 两者 `namelist()` 顶层目录 |
| 2 | 静态资源 | `reportfiles/css`(16) `reportfiles/js`(17) `reportfiles/images`(50) `host/media`(75) | 单目录 `assets/` | 条目分布 |
| 3 | 漏洞详情页 | 每条漏洞一个 `vulnHtml/<scan_vuls_id>.html`（样本 62 个），每页 24 个标签 | **不存在**，详情内联在主机页 JSON 里 | `vulnHtml/*.html` 有无 |
| 4 | 数据承载方式 | 纯 HTML：所有数值渲染在 `td`/`th` 文本里 | `index.html` 与每个 `host/*.html` 各自内嵌一段 `window.data` JSON（函数式分块：`get_report_host_vuln_info_data`、`get_report_host_vuln_detail_data` …） | 新 `host/*.html` 里 `"func": "get_report_host_vuln_info_data"` |
| 5 | 页面导航 | `index.html` 一页到底：`1.x / 2.x / 3.x / 4.1 / 6`，`report_h report_h2/h3` 锚点 `#title00/#title01/...` | 同一套章节名，但只渲染「趋势/分布」图，明细靠 JS 请求 JSON 后填充 | `id="title00"` 后紧跟的 `window.data` |
| 6 | 编号行 | 2.2 明细、4.1 展开行都有 `CVE编号/BUGTRAQ/NSFOCUS/CNNVD编号/CNCVE编号/CVSS评分/CNVD编号` 七行，前五类带外链（CVE→`cve.mitre.org`、BUGTRAQ→`securityfocus.com/bid/`、NSFOCUS→`nsfocus.net/vulndb/`、CNNVD→`cnnvd.org.cn`、CNVD→`cnvd.org.cn/flaw/show/`），**CNCVE 与 CVSS 是纯文本** | 同名字段都在 `vul_msg` 里，但没有这些行 | 旧 2.2 `<tr class="odd"><th>CVE编号</th>` 段 |
| 7 | 行 class 规律 | 表格行 `odd`/`even` **连续交替**，跳过不渲染的行不占位；2.1 分组行首组 `even`、4.1 首行 `odd vuln_high` | 无（没有这些行） | 任意旧主机页 `tr` 序列 |
| 8 | 不可利用标记 | 2.1 每条漏洞 `<li id="vul_not_support_exp">`，整组不可利用时组行再加 `id="all_vul_not_support_exp"` | 数据里是 `vul_confirmed`（布尔）与组的 `all_vul_not_support_exp`（布尔） | 旧 host 页 `li#vul_not_support_exp`；新 JSON 同名字段 |
| 9 | 图片 | `reportfiles/images/<md5>.png`，索引/主机页引用 | `assets/` 下同名资源 + 图表是 canvas 渲染，没有静态图 | `1.2.1/1.2.2/1.3.1` 的 `<img src>` |
| 10 | 4 状态合规信息 | 12 台主机实测**恒为空** `<div class="report_content"></div>` | 新版有配置基线数据但旧版从不渲染 | 旧 host 页 `4.状态合规信息` 段 |
| 11 | 编码 | UTF-8 无 BOM，`\n` 换行，文件首字节即换行 | 同 | `read()[:3] != BOM` |
| 12 | zip 压缩 | 全部 `compress_type=8`（deflate） | 同（产出同样 deflate） | `ZipInfo.compress_type` |
| 13 | 页面内绝对引用 | 主机页有 `/media/js/ui.js`、`/media/stylesheet/nsfocus_2012/page.css` 这类**站内绝对路径**（本机打开是断链，平台侧同样存在） | 无 | 旧/新产物各 24 处，逐条一致 |

## 三、映射规则

| 旧版产物 | 来源 |
|---|---|
| `reportfiles/*`、`host/media/*` | 直接来自 `assets/`（旧报告原字节），不随报告变化 |
| `index.html` 1.1 概要、6 参考标准 | `index.html` 顶部 `window.data` 里的报告元信息（任务名、扫描起止时间、评分、引擎版本） |
| `index.html` 1.2.1 / 1.2.2 / 1.3.1 图 | 用报告数据重绘成 `<img>`：主机风险分布饼图、漏洞风险分布图、操作系统分布图；文件名为内容 MD5 + `.png`（与旧版命名规则一致，同内容同文件名） |
| `index.html` 2.x 风险统计、3.1 主机列表 | 新 `3.1 主机列表` 数据（`host_list`：`vuln_high/middle/low/total`、`total_point`） |
| `index.html` 4.1 漏洞分布 | `vuln_distribution.vuln_list`：按 `vul_id` 聚合 → 序号、等级、名称、影响主机（`target` 字段里可能是 `a;b`，按 `;`/`,` 拆成多台，一台一个 `<a>`）、百分比、出现次数；**每条漏洞再生成一行 `tr class="more hide odd" id="table_4_1_<序号>"`**，内含受影响主机链接 + `点击查看详情` → `vulnHtml/<id>.html`，以及 详细描述/解决办法/威胁分值/危险插件/发现日期 + 编号七行 |
| `host/<ip>.html` 1.1 概况 | `host-summary` 数据（IP、操作系统、风险等级、总分、扫描口/时间） |
| `host/<ip>.html` 2.1 漏洞列表 | `vul-summary` 的 `vul_items`：按端口/协议分组，组行 `even`/`odd` 交替，端口行 `td.vul_port`，每条漏洞一个 `li`（`ul>li>div.vul_summary>img+span.level_danger_*+div.detail`） |
| `host/<ip>.html` 2.2 漏洞详情 | 同组数据展开：每条漏洞一个 `tr.solution#table_2_<scan_vuls_id>`，行序 == 详细描述 → 解决办法 → 威胁分值 → 危险插件 → 发现日期 → CVE编号 → BUGTRAQ → NSFOCUS → CNNVD编号 → CNCVE编号 → CVSS评分 → CNVD编号 |
| `host/<ip>.html` 3.x / 5.x 其他信息 | `other-info` 数据，标题用原始 `info_name`（远程端口信息 / 开放服务 / 安装软件信息 / 操作系统类型 / 主机名 / MAC信息 / 端口Banner），序号按实际存在的块顺排 |
| `vulnHtml/<id>.html` | 由该漏洞的聚合数据单独生成：名称、等级、受影响主机（每台一个 `../host/<ip>.html` 链接）、详细描述、解决办法、编号 |

**字段缺失处理（不臆造取值）**

1. 编号行（CVE/BUGTRAQ/NSFOCUS/CNNVD/CNCVE/CVSS/CNVD）、发现日期、威胁分值：新版没有就不出这一行（旧版本来也是「有才出」，跳过不占行号，后续行奇偶顺延）。
2. `危险插件`：取 `vul_msg.is_dangerous`，缺失按 `否`（旧版该字段恒有值，二值只有 是/否）。
3. 影响主机百分比：`影响主机数 / 报告内主机总数`，分母取 3.1 主机列表条数，与旧版 `1/12` 口径一致。
4. 详细描述/解决办法：新版是多段数组，旧版每个元素一段 + `<br/>` 分隔，元素内的换行保留为文本换行（`white-space:pre-wrap`）。
5. `4.状态合规信息` 恒为空块（旧版自身就不渲染配置基线），不搬数据。
6. 描述/名称里的 `<` 与 `"` 按旧版同样规则转义，其余原样。

## 四、验证记录（2026-12-14）

```
python convert.py "<modern-report>.zip" --out out
  → 主机页 12 个，漏洞 43 条，产出文件 214 个

python verify.py "<legacy-report>.zip" "out/<modern-report>_html.zip"
```

- **文件清单**：顶层与各目录分布完全一致（`index.html` 1 / `host` 12 / `host/media` 75 /
  `reportfiles/css` 16 / `reportfiles/js` 17 / `reportfiles/images` 50）；`vulnHtml` 62 vs 43
  的差是两次扫描的漏洞条数不同。
- **链接完整性**：断链 24 vs 24，且**集合完全相同**（都是旧版自带的 `/media/...` 绝对引用）。
- **DOM 结构**（标签+class+id 的层级路径集合）：**14 个页面全部 0 差异**（`index.html`、
  12 个主机页、`vulnHtml/110438.html`），结论行是「结构一致」。比对器做了三类归一，都只抹掉
  「随数据变化」的部分，不掩盖标签/层级/class 差异：
  - id 里的数字归一（`table_4_1_7` → `table_4_1_N`、`title5_3` → `title5_N`），否则漏洞条数
    不同就整页假差异；
  - `tr.odd`/`tr.even` 归一：行奇偶随条数交替，旧 62 条漏洞 vs 新 43 条必然错位；
  - `level_danger` 系列归一（`level_danger_high`/`span.high.level_danger` 等）：等级类反映
    「这一组/这台主机有没有某一档等级的漏洞」，属数据；
  - 整块缺失（旧报告某主机有漏洞、新报告没有 → 旧页多出 `div#vul_detail` 整块，或反之）
    单独记为「块级差异」，不计入结构差异。12-11 这批里 19 号主机旧有漏洞新版无、251 号
    新版有旧无，块级差异分别是旧多 47 / 产物多 46，符合预期。
- **属性形态**：按 `tag:属性名集合` 多重集比对，`td style` 的取值集合（`padding:6px;`、
  `width:12px;`、`text-align:left;`）、`img align="absmiddle"` 的写法、`data-id`/`data-port`/
  `onclick`/`target` 的出现位置两侧一致，数量差只来自数据条数。
- **产物自检**（`convert.py` 内置，任一条命中即报错）：图片名双扩展名、多主机挤进一个
  `href`、引用不存在的 `vulnHtml/*.html`、4.1 展开行 id 不连续、有 `vuln_list` 却没有
  `vul_detail`。真实数据上 5 条全过。
- **编码/压缩**：UTF-8 无 BOM、deflate、顶层结构一致。

## 五、边界与风险

- 比对器的全 0 只在「同一批数据」上成立。同目标两次扫描的漏洞集合不同时，残差表现为
  块级差异（某主机曾/现有漏洞导致 `div#vul_detail` 整块增删）与等级类差异，结构路径集合
  本身仍是零差异——比对器把这两类单独归类，不会掩盖真正的结构错位。
- 与上游泄漏平台的兼容性：行结构按旧版逐字节对齐（4.1 汇总+展开行、2.1 主机清单、2.2 漏洞
  明细、编号行、页头页脚），但未与该平台做过对接联调，上传后如报错请按报错位置反馈。
- `/media/js/ui.js`、`/media/stylesheet/nsfocus_2012/page.css` 是旧版主机页自带的站内绝对
  引用，本机打开会 404，旧报告一样；若平台侧要求零外链，需要改这两处（会偏离旧版字节）。
- `host/media/*` 与 `reportfiles/*` 取自旧报告样本；若平台校验版本号/资源校验和，需换成
  平台侧认可的同一批资源。
- 图表（1.2/1.3）是按报告数据重绘的 PNG，像素不会与设备原图逐点相同，但文件名、路径、
  引用方式与旧版一致。

## 六、许可与免责

MIT。仅用于你自有/已授权范围内的报告格式适配；转换产物由使用者自行承担上传与使用后果。
`assets/` 下的静态资源取自已导出的旧版报告字节（含页面模板与产品标识），仅用于保持格式一致，
不含任何客户数据；仓库不附带、不接受真实报告样本。
