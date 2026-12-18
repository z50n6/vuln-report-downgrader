# vuln-report-downgrader

将绿盟科技 RSAS（远程安全评估系统）V6.0R04 系列**新版**（F04 及之后）导出的 zip-html 报告，降级为**旧版**（F03）
zip-html 报告格式。转换产物可上传至仅接受旧格式的漏洞碰撞平台。

纯 Python 实现（图表 PNG 用 Pillow 重绘），离线运行，不写入、不修改源报告。

## 1. 支持的格式版本

绿盟 RSAS 在 V6.0R04 系列中更换过 HTML 报告的导出方式，形成两代格式：

| | 版本 | 报告形态 | 判别特征 |
|---|---|---|---|
| 旧版（F03） | V6.0R04F02/F03，如 `V6.0R04F02.0005` | 静态 zip-html：`index.html` + `host/<ip>.html` + `vulnHtml/` + `reportfiles/`，所有表格已渲染为 HTML | `index.html` 中无 `window.data` |
| 新版（F04+） | V6.0R04F04 及之后，如 `V6.0R04F04SP08`、`V6.0R04F05SP05` | 单页 SPA：`index.html` + `host/` + `assets/`，数据以内嵌 `window.data = {...}` JSON 承载，页面由 JS 渲染 | `index.html` 中存在 `window.data = {` |

判别命令：

```bash
unzip -p report.zip index.html | grep -c "window.data"   # 0 = 旧版，非 0 = 新版
```

输入为旧版报告时，脚本返回 `[转换失败] ... @ 解析 window.data: 未找到内嵌 JSON，可能不是新版本报告`。

## 2. 环境要求

- Python 3.9 及以上
- Pillow（`pip install pillow`），仅图表 PNG 重绘用
- Windows / Linux / macOS 均可（图表字体：Windows 用 SimHei/SimSun；其他系统自动回退常见 CJK 字体）

## 3. 使用

### 3.1 命令行

```bash
python convert.py <新版报告.zip|目录> [--out 输出目录] [--name 输出名] [--check]
python verify.py  <旧版报告.zip> <转换产物.zip>
python verify_data.py <新版报告.zip> <转换产物.zip> [--verbose]
```

| 参数 | 说明 |
|---|---|
| `source` | 新版报告 `.zip`，或已解压目录（根目录须含 `index.html`） |
| `--out` | 输出目录，默认 `<脚本目录>/vulnreports` |
| `--name` | 输出名，默认取源文件名去掉 `_html.zip` |
| `--check` | 仅解析并自检，不写盘 |

示例：

```bash
# 转换
python convert.py report.zip

# 转换前校验输入可解析
python convert.py report.zip --check

# 与同批旧版报告逐项比对
python verify.py legacy.zip vulnreports/report_html.zip
```

### 3.2 退出码

| 脚本 | 0 | 非 0 |
|---|---|---|
| `convert.py` | 转换成功 / 自检通过 | `2`：输入不存在、解析失败、自检不通过 |
| `verify.py` | 结构与文件清单一致 | `1`：存在结构差异 |
| `verify_data.py` | 漏洞数量、顺序与字段取值一致 | `1`：有数据差异（逐条打印位置） |

### 3.3 输出布局

同时产出目录树与同名 zip，二者内容一致：

```
vulnreports/
├── <name>/                 # 目录树
│   ├── index.html
│   ├── host/
│   │   ├── <ip>.html
│   │   └── media/          # 75 项
│   ├── vulnHtml/           # 每漏洞一页
│   └── reportfiles/
│       ├── css/            # 16 项
│       ├── js/             # 17 项
│       └── images/         # 50 项
└── <name>_html.zip         # 同内容 zip（deflate、UTF-8 无 BOM）
```

### 3.4 错误定位

失败输出统一为 `[转换失败] <文件> @ <环节>: <原因>`。环节取值为：`打开 zip`、`打开报告`、
`读取文件`、`读取 3.1 主机列表`、`读取内置资源`、`检查报告`、`解码`、`解析 window.data`、`自检`。
`<文件>` 为输入报告或具体条目，如 `report.zip:host/10.0.0.1.html @ 解码: 不是合法 UTF-8`。

### 3.5 产物自检

`convert.py` 在写盘前对产物做六项校验，任一不通过即报错退出，避免输出残缺报告：

1. 图片引用不存在双扩展名（`*.png.png`）
2. 4.1 漏洞行出现多主机拼进单个 `href`
3. 引用了产物中不存在的 `vulnHtml/*.html`
4. 4.1 展开行 `id="table_4_1_<n>"` 不连续
5. 存在 `id="vuln_list"` 却缺少 `id="vul_detail"`
6. HTML 里相对 `src`/`href` 引用的资源（图片、样式、脚本）在产物中不存在

## 4. 工作原理

```
新版 zip ──► 解析 window.data ──► 按旧版模板渲染 ──► 组装目录树 + zip
```

1. **解析**：从 `index.html` 与每个 `host/*.html` 提取内嵌 JSON。新版按功能分块存储
   （`get_report_host_vuln_info_data`、`get_report_host_vuln_detail_data` 等），按块合并为
   报告元信息、主机列表、漏洞分布、主机漏洞、其他信息五类。
2. **渲染**：以旧版报告的实际字节为模板（`assets/static/` 的页头、页中、页尾），逐段填入
   数据。行 class（`odd`/`even`）、章节编号、锚点、缩进与旧版一致。
3. **组装**：静态资源从 `assets/` 复制，图表用 Pillow 按旧版样式重绘为 PNG，最终以
   `compress_type=8` 打包，条目顺序与旧版对齐。

### 4.1 字段映射

| 旧版产物 | 数据来源 |
|---|---|
| `reportfiles/*`、`host/media/*` | 固定资源（`assets/`，旧版原字节） |
| `index.html` 1.1 概要、6 参考标准 | 报告元信息（任务名、扫描起止时间、评分、引擎版本） |
| `index.html` 1.2.1 / 1.2.2 / 1.3.1 图 | 报告数据重绘：主机风险分布、漏洞风险分布、操作系统分布；文件名为内容 MD5 + `.png` |
| `index.html` 2.x 风险统计、3.1 主机列表 | `host_list`（`vuln_high/middle/low/total`、`total_point`） |
| `index.html` 4.1 漏洞分布 | `vuln_distribution.vuln_list`，按 `vul_id` 聚合；每条漏洞附一行展开行，含受影响主机链接、详情链接、详细描述、解决办法、编号七行 |
| `host/<ip>.html` 1.1 概况 | 主机概况（IP、操作系统、风险等级、总分、扫描端口/时间） |
| `host/<ip>.html` 2.1 漏洞列表 | 按端口/协议分组的漏洞条目；组行与漏洞行重建 `odd`/`even` 交替 |
| `host/<ip>.html` 2.2 漏洞详情 | 同组数据展开：详细描述 → 解决办法 → 威胁分值 → 危险插件 → 发现日期 → 编号七行 |
| `host/<ip>.html` 3.x/5.x 其他信息 | 标题取原始 `info_name`（远程端口信息、开放服务、安装软件信息、操作系统类型、主机名、MAC 信息、端口 Banner），序号按实际存在块顺排 |
| `vulnHtml/<id>.html` | 由单条漏洞聚合数据生成：名称、等级、受影响主机（`../host/<ip>.html`）、详细描述、解决办法、编号 |

### 4.2 字段缺失处理

新增字段不臆造取值，缺失时按旧版既有行为处理：

1. **编号行**（CVE / BUGTRAQ / NSFOCUS / CNNVD / CNCVE / CVSS / CNVD）、发现日期、威胁分值：
   新版无值则不出该行。旧版本身即"有值才渲染"，跳过不占行号，后续行奇偶顺延。
2. **危险插件**：取 `is_dangerous`，缺失按 `否`。
3. **影响主机百分比**：`影响主机数 / 3.1 主机列表条数`，与旧版口径一致。
4. **详细描述 / 解决办法**：新版为多段数组，旧版每元素一段并以 `<br/>` 分隔，元素内换行保留
   （`white-space:pre-wrap`）。
5. **4.状态合规信息**：旧版恒为空块，不搬配置基线数据。
6. **转义**：描述与名称中的 `<`、`"` 按旧版规则转义，其余原样。

## 5. 新旧格式差异

以下结论来自同目标的新、旧两份真实报告的实测比对。

| # | 维度 | 旧版（F03） | 新版（F04+） |
|---|---|---|---|
| 1 | zip 顶层 | `index.html` + `host/` + `vulnHtml/` + `reportfiles/` | `index.html` + `host/` + `assets/` |
| 2 | 静态资源 | `reportfiles/css`(16)、`reportfiles/js`(17)、`reportfiles/images`(50)、`host/media`(75) | 单一 `assets/` 目录 |
| 3 | 漏洞详情页 | 每漏洞一页 `vulnHtml/<id>.html` | 不存在，详情内联于主机页 JSON |
| 4 | 数据承载 | 纯 HTML，数值渲染在 `td`/`th` 文本中 | 内嵌 `window.data`，按功能分块 |
| 5 | 页面导航 | `1.x / 2.x / 3.x / 4.1 / 6`，锚点 `#title00`… | 章节名相同，明细由 JS 填充 |
| 6 | 编号行 | 2.2 与 4.1 展开行均含七行编号，前五类带外链（CVE / BUGTRAQ / NSFOCUS / CNNVD / CNVD），CNCVE 与 CVSS 为纯文本 | 字段存在，但不渲染这些行 |
| 7 | 行 class | `odd`/`even` 连续交替，跳过行不占位 | 无 |
| 8 | 不可利用标记 | 2.1 漏洞行 `id="vul_not_support_exp"`，整组不可利用时组行加 `id="all_vul_not_support_exp"` | JSON 字段 `vul_confirmed`、`all_vul_not_support_exp` |
| 9 | 图片 | `reportfiles/images/<md5>.png` | 静态资源 + canvas 渲染图表，无静态图 |
| 10 | 4.状态合规信息 | 恒为空块 | 有配置基线数据，旧版不渲染 |
| 11 | 编码 | UTF-8 无 BOM | 相同 |
| 12 | zip 压缩 | deflate | 相同 |
| 13 | 页面内绝对引用 | 主机页含 `/media/js/ui.js`、`/media/stylesheet/.../page.css` 等站内绝对路径 | 无 |

## 6. 校验方法

`verify.py` 对两份报告做三层比对，并给出最终判定：

1. **文件清单**：按目录分桶比对条目数与条目集合。
2. **引用完整性**：扫描 `href`/`src`，比对断链集合（旧版自带的站内绝对引用两侧一致）。
3. **DOM 结构**：用 `HTMLParser` 提取"标签 + class + id"的层级路径集合，做集合差比对。

为保证比对只反映结构差异，做了四项归一，均不掩盖标签、层级或 class 差异：

- id 中的数字归一（`table_4_1_7` → `table_4_1_N`），消除漏洞条数不同带来的实例差异；
- `odd`/`even` 归一，消除行奇偶随条数交替的错位；
- `level_danger` 系列归一，等级类反映数据集中是否存在该等级；
- 整块增删（某主机有/无漏洞导致 `div#vul_detail` 整块出现/消失）单列为「块级差异」，
  不计入结构差异。

实测结果（同目标新旧报告各一份，14 个页面）：文件清单分布一致；断链 24 处两侧集合相同；
DOM 结构差异 0 条，判定"结构一致"。

用另一批 46 台主机的报告复验（新报告 327 个文件 / 122 条漏洞，对照同批旧报告 48 个页面）：
块内结构差异 0 条，文件集合、漏洞条数、等级与扫描时间差异来自两次扫描的数据不同（旧报告
中部分主机无漏洞、两次扫描的主机集合与漏洞集合也有增删），按块级差异列出。该次复验修正了
一处对齐规则：2.1 "NF已防护"列的 `<li>` 占位仅在漏洞 `vul_confirmed` 为 false 时带
`id="vul_not_support_exp"`，已确认的漏洞是 `<li >-</li>`，与旧版一致。

### 6.1 数据校验（verify_data.py）

`verify.py` 只比对结构与文件清单，数量与字段取值由 `verify_data.py` 独立重算后逐条断言。
它不 import `convert.py` 的取值代码，而是直接读新版 `window.data` 与产物的 DOM 文本对照：

- 主机页 2.1 漏洞概况：条数、等级/名称、`onclick` 里的漏洞 id、`vul_confirmed`；
- 主机页 2.2 漏洞详情：逐字段文本（详细描述、解决办法、威胁分值、危险插件、发现日期、编号七行）；
- `index.html` 3.1 主机列表：每台主机的 IP、主机名、操作系统、高/中/低/总计、风险值、等级图标与链接，以及合计行；
- `index.html` 4.1 漏洞分布：漏洞顺序、名称、受影响主机数与清单、占比、出现次数、展开行全部字段；
- `index.html` 2.1.x 六张风险类别统计表（每行取值与合计行）、1.3.1 操作系统分布表（数量与占比）；
- 交叉对账：`4.1` 各漏洞出现次数合计 == `3.1` 总计列合计，各等级列合计也一致。

用法：`python verify_data.py <新版报告.zip> <转换产物.zip>`。实测 46 台主机 / 751 条漏洞记录 /
122 条漏洞分布 / 327 个文件，15246 项断言全部通过，退出码 0。

## 7. 已知限制

- 比对结论的全零只在同批数据上成立。不同次扫描的漏洞集合不同时，残差表现为块级差异与等级
  差异，属数据差异。
- 行结构按旧版逐字节对齐（4.1 汇总与展开行、2.1 清单、2.2 明细、编号行、页头页脚），但未与
  目标碰撞平台联调；若平台报错，按报错位置定位。
- `/media/js/ui.js`、`/media/stylesheet/nsfocus_2012/page.css` 为旧版自带的站内绝对引用，
  本机打开为 404，与旧报告一致。若要求零外链需改动这两处，改动后偏离旧版字节。
- `host/media/*`、`reportfiles/*` 取自旧版报告样本。若平台校验资源版本号或校验和，需替换为
  平台认可的同批资源。
- 图表（1.2 / 1.3 / 2.1）按旧版实测样式用 Pillow 重绘（饼图的标题、调色板、百分比标签、图例；堆叠柱图的坐标轴、刻度步长、图例、45° 分类名）。像素不会与设备原图逐点相同（新报告没有对应图片，旧版原图的绝对坐标只来自样本），但尺寸、配色、文案与布局对齐；文件名、路径、引用方式与旧版一致。

## 8. 许可

MIT，见 [LICENSE](LICENSE)。

`assets/` 内容为旧版报告的页面模板与静态资源（含产品标识），仅用于保持格式一致，不含客户
数据；仓库不附带、不接受真实报告样本。
