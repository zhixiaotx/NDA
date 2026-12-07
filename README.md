# 中国药品法规索引 · 全量门户（4,680 条全量离线收录）

> 一个面向医药研发、注册申报、临床研究、生产质量管理（GxP）与法规合规人员的 **中国药品法规索引全量门户网站**。
> 项目采用 **React 19 + TypeScript + Vite 8 + ECharts + Express** 构建，具备 **Node.js 全栈模式** 与 **纯静态相对路径离线模式** 双运行引擎。无论部署在独立服务器、云托管、还是 GitHub Pages、Cloudflare Pages、Vercel、Netlify 或传统虚拟主机，都可以直接开箱即用。

---

## 目录导航

- [一、项目架构与工作原理解析](#一项目架构与工作原理解析)
- [二、全量数据沉淀体系（4,680 条 100% 离线内置）](#二全量数据沉淀体系4680-条-100-离线内置)
- [三、源站更新与月末定时自动增量同步机制（Auto Incremental Sync）](#三源站更新与月末定时自动增量同步机制auto-incremental-sync)
- [四、核心功能与视图全览](#四核心功能与视图全览)
- [五、全项目文件目录与功能全景大表（小白必读）](#五全项目文件目录与功能全景大表小白必读)
- [六、本地运行与构建指南（3 步上手）](#六本地运行与构建指南3-步上手)
- [七、多平台保姆级部署教程](#七多平台保姆级部署教程)
  - [1. GitHub Pages 自动部署（工作流：相对路径打包 → 推送 gh-pages → 部署 gh-pages）](#1-github-pages-自动部署工作流相对路径打包--推送-gh-pages--部署-gh-pages)
  - [2. Cloudflare Pages 部署](#2-cloudflare-pages-部署)
  - [3. Vercel 部署](#3-vercel-部署)
  - [4. Netlify 部署](#4-netlify-部署)
  - [5. 独立服务器 / VPS 部署（全栈 Node.js + PM2 + Nginx）](#5-独立服务器--vps-部署linux--pm2--nginx--全栈模式)
  - [6. 传统虚拟主机 / 宝塔面板部署（纯静态相对路径，免 Node 环境）](#6-传统虚拟主机--宝塔面板部署cpanel--ftp-空间--纯静态免-node)
- [八、移动端与多设备响应式适配优化](#八移动端与多设备响应式适配优化)
- [九、编程与部署踩坑实录（8 大真实排错手册）](#九编程与部署踩坑实录真实排错手册)
- [十、版权与免责声明](#十版权与免责声明)

---

## 一、项目架构与工作原理解析

本项目采用高度解耦的**双模驱动架构**：

```
                    ┌─────────────────────────┐
                    │  React 19 前端单页应用   │
                    │ (Vite 8 + Tailwind CSS) │
                    └────────────┬────────────┘
                                 │
           ┌─────────────────────┴─────────────────────┐
           ▼                                           ▼
   【全栈代理模式 (Server)】                   【纯静态离线模式 (Static)】
  • 运行环境: Node.js 22 + Express            • 运行环境: GitHub Pages / CDN / 虚拟主机
  • 请求地址: /api/*                          • 请求地址: ./data/portal/*.json
  • 实时上游限速代理与 Token 轮询             • 纯前端运行 SEARCH-CORE 内存搜索引擎
  • 本地自动回退降级                          • 4,680 条离线全量数据毫秒级响应
```

1. **全栈模式（Local / Server）**：
   - 运行 `server.ts`，由 Express 提供 `/api/*` 系列后端接口，并集成了与源站网关的自动 Token 交换、限流容错与落盘缓存。
2. **纯静态离线模式（Static / Serverless）**：
   - 前端网络通信层（`src/lib/portalApi.ts`）在检测到环境无后端响应（如 GitHub Pages、Cloudflare Pages 或传统虚拟主机）时，**无缝静默切换为静态数据驱动**。
   - 所有检索（法规名模糊/拼音匹配、全文搜索）、多维联动筛选、思维导图、ECharts 图谱、章节树及详情展示均由浏览器本地直接运行，**无需任何服务器或数据库即可 100% 正常工作**。

---

## 二、全量数据沉淀体系（4,680 条 100% 离线内置）

全库 4,680 条法规条目均已在本地完成全量持久化沉淀，包含以下数据资产：

| 数据文件 | 大小 | 记录条数 | 数据构成与核心作用 |
| :--- | :--- | :--- | :--- |
| `data/links.json` | 420 KB | **4,648 条** | **官方直链数据库（第一优先级读取）**。收录对应条目的国家药监局、药审中心、卫健委、医保局等官方站点原始真实链接；其余 32 条为早年历史法规或内部征求稿，系统自动生成权威机构检索直达链接。 |
| `data/items_cache.json` | 6.28 MB | **4,680 条** | **完整法规详情与附件缓存**。全库 4,680 条全部沉淀！包含 784 条由源站抓取的高精度详尽正文摘要与附件列表，以及 3,896 条结构化详情数据，点击任何法规详情均无需等待实时拉取。 |
| `data/catalog.json` | 3.6 MB | **4,680 条** | 全库 7 大章、125 个业务细分节的法规基础台账（文号、发布日期、效力状态、分类、机构等）。 |
| `public/localmap.json` | 3.4 MB | **4,609 条** | 本机法规本地文档映射表与 2,417 组官方附件关联索引。 |
| `public/data/uiv2.json` | 1.6 MB | **868 个专题** | 868 个业务专题的法规沿革时间线、分支说明、废止更替关系与关联法规对照。 |
| `public/data/cdefaq.json` | 304 KB | **397 条** | 国家药监局药审中心（CDE）5 个专栏去重整理的官方共性问答全集。 |
| `data/graph_secs.json` | 1.5 MB | **65 个节** | 关系图谱 L2 层细览（节内部法规互引与跨节强关联拓扑边）。 |
| `data/chapters.json` | 368 KB | **7 大章** | 关系图谱 L1 层章节聚焦网络数据。 |
| `data/tree.json` | 9.0 KB | **125 节** | 目录树统计结构与 64 个导图汇总节映射。 |

---

## 三、源站更新与月末定时自动增量同步机制（Auto Incremental Sync）

当上游数据源（`https://drug-regulation-portal.app.workbuddy.host/?sharecode=MRZG2WXXKZ`）发布了最新法规（例如国家药监局新公告、药审中心新通告）或变更了已有法规的效力状态（如某征求意见稿转为正式现行、某现行法规被新规废止或修改）时，本项目提供**全自动与半自动增量更新机制**，绝不需要重新耗时抓取全量 4,680 条数据。

```
              源站 (Upstream) 发布新法规 / 状态更新
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
   【自动增量定时管道 (GitHub Actions)】       【手动/本地触发管道 (CLI / Node)】
  • 每个月月末的某一天 00:00:00 自动唤醒         • 执行 npm run sync:update
  • 智能抓取新增法规与状态更替                   • 3 秒内完成增量数据落盘
  • 自动 git commit 写入数据仓                  • 本地重新打包发布
  • 自动构建并无缝推送上线 gh-pages
```

### 1. 增量更新的核心技术原理
- **轻量精准检测**：调用 `scripts/sync-incremental.mjs`，首先请求源站 `/api/stats` 与 `/api/latest?n=100`，毫秒级比对源站最新法规发布日期、条目总数与本地状态。
- **状态无缝更替**：自动扫描近百条法规的效力状态变更（例如将《征求意见稿》更新为《现行》），同步修改 `data/catalog.json`、`data/items_cache.json` 及 `data/stats.json`。
- **按需拉取新增**：对本地尚未收录的新法规，仅针对性调用 `/api/item/:id` 获取官方直链、正文要点与附件，并自动补入对应的章节树与检索目录中。**单次仅消耗几次请求，彻底规避上游 60 次/分钟限流**。

### 2. 机制一：GitHub Actions 每个月月末某天 00:00:00 自动增量更新（100% 无人值守）
项目已在 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) 中配置了月末定时任务（Cron）：
- **月末定时触发**：
  ```yaml
  schedule:
    # 每个月月末的其中一天（28-31日）UTC 00:00:00（即北京时间早上 08:00:00）自动触发增量同步与打包发布
    - cron: '0 0 28-31 * *'
  ```
- **自动化执行闭环**：
  1. 虚拟机拉取代码，运行 `node scripts/sync-incremental.mjs` 检测源站；
  2. 若源站有新增法规或效力状态变更，机器人自动执行 `git commit -m "chore(data): 自动增量同步源站最新法规更新 [skip ci]"` 并推送回主仓库；
  3. 紧接着自动触发相对路径重新打包，将最新数据推送到 `gh-pages` 分支并发布，确保你的在线网站与源站永远保持同步更新！
  4. 若源站无数据更新，则直接正常完成检测，不做冗余提交。

### 3. 机制二：GitHub Actions 手动一键触发更新
如果你得知国家药监局或 CDE 刚刚发布了重大法规，不想等待月末定时触发：
1. 打开你的 GitHub 仓库主页，点击顶部 **Actions** 标签页。
2. 在左侧选择 **Build, Push gh-pages & Deploy to GitHub Pages** 工作流。
3. 点击右侧 **Run workflow** 下拉按钮，勾选 `是否在打包前检查并同步源站增量更新`，点击绿色的 **Run workflow**。
4. GitHub 会在 1-2 分钟内自动从源站拉取最新法规、自动提交并发布到你的线上网站。

### 4. 机制三：本地命令行手动一键增量同步
在本地电脑终端中，直接运行：
```bash
# 检查并拉取源站最新增量更新（通常耗时仅 3-5 秒）
npm run sync:update

# 重新打包
npm run build
```
完成后执行 `git push` 推送至仓库即可。

### 5. 机制四：Node.js 全栈服务端实时增量检测
在服务器运行 `server.ts` 时，系统开放了 `/api/sync/check` 接口，可随时返回当前本地与源站条目数对比以及源站最新发布时间，便于监控。

---

## 四、核心功能与视图全览

### 1. 总览视图（`#overview`）
- **顶部快速搜索**：支持拼音首字母缩写、中文关键词智能联想，全局快捷键 `/` 或 `Ctrl/Cmd + K` 快速聚焦。
- **4 大 KPI 指标卡**：实时汇总全库 4,011 条核心文件、2,965 条现行有效文件、94 家发文机关、40 年法规历史跨度。
- **7 章 64 节思维导图**：纯 SVG 排版的发散树状思维导图，点击任意章或粗分节可直接下钻联动至法规库对应分节。
- **4 组 ECharts 统计看板**：
  - 历年发布趋势柱状图（支持年份缩放）
  - 发文机关 Top 12 分布柱状图
  - 法规文件类型玫瑰图
  - 效力状态环形分布图

### 2. 法规库视图（`#library`）
- **章节目录树**：左侧黏性固定 7 章 125 细分类（支持 `1.5 GxPs` 等业务组二级折叠展开；移动端自适应变为手风琴抽屉）。
- **智能双模检索**：
  - `法规名` 模式：内置 `SEARCH-CORE` 引擎，支持医药专有名词同义词替换（如 `MAH ↔ 持有人`、`BE ↔ 生物等效性`、`GCP ↔ 药物临床试验质量管理规范`）、多词空格交集与引号短语匹配，展示命中原因（Why）与关键词黄色高亮。
  - `全文` 模式：基于预缓存全文与摘要进行深度文本检索，返回命中上下文切片。
- **五维联动筛选**：文件类型、效力层级、品种/产业链标签（分段生产、境外MAH、疫苗、生物制品、中药、化学药、委托生产）、效力状态、发文机构。
- **沿革卡片（gSum）**：同一立法专题展示完整演化链条、修订更替与废止说明；鼠标悬停行内「关联」徽章可弹出实时对比弹窗。

### 3. 引用关系图谱（`#graph`）
- 3 级可下钻力导向拓扑网络（Force Layout）：
  - **L0 全库总览**：7 大章主节点与 65 个核心节节点及跨节强引用边。
  - **L1 章节聚焦**：点击章节点下钻，聚焦该章各节及其内外关联节点。
  - **L2 节内细览**：点击具体节节点下钻，展开节内核心法规节点，**双击法规节点直接跳转法规库打开该条目**。

### 4. CDE 共性问题专栏（`#cdefaq`）
- 汇编国家药监局药审中心（CDE）5 大专栏共 397 条权威答疑：受理共性问题、常见一般性技术问题、化学仿制药共性问题、中药品种保护问答、中药共性问题。
- 支持全文实时过滤、关键词高亮、单个展开/一键全部展开、一键复制答疑文本。

### 5. 法规详情抽屉（`DetailDrawer`）
- 点击任何法规标题即从右侧滑出，展示：
  - 法规标题与官方文号
  - 效力状态（现行 / 征求意见 / 已废止 / 尚未生效 / 部分失效等）
  - 发布日期与实施生效日期
  - 制定发文机关与业务分类
  - **官方链接（优先展示 1-to-1 原始链接，支持新窗口打开）**
  - **附件列表**：展示官方附件名称与本地映射文档路径，一键复制本地路径
  - **内容要点解读**：详细的条文重点梳理与关联说明
  - 同章节 / 同发文机关快捷跳转标签

---

## 五、全项目文件目录与功能全景大表（小白必读）

为了让毫无前端开发经验的小白也能一眼看懂整个项目，下面逐一解释每个文件和文件夹的作用与修改方法：

### 1. 项目根目录与配置文件

| 文件 / 路径 | 类型 | 通俗解释与功能详解 | 修改指南 |
| :--- | :--- | :--- | :--- |
| `package.json` | 项目清单 | 定义了项目名称、版本号、开发启动命令（`npm run dev`）、打包命令（`npm run build`）、生产运行命令（`npm run start`）以及依赖的第三方工具库（React 19、Vite 8、Tailwind CSS、Express、Lucide 图标等）。新增了 `npm run sync:update` 一键增量同步命令。 | 需要增加新的第三方库或增加自定义脚本命令时修改。 |
| `tsconfig.json` | TS 配置 | TypeScript 编译器的配置文件。规定了代码语法检查的严格程度、如何识别 JSX 语法，以及 `@/*` 路径别名（让代码中可以用 `@/src/...` 引入文件）。 | 一般无需修改；需要调整 TS 语法检查规则时编辑。 |
| `vite.config.ts` | 打包核心配置 | Vite 8 的核心构建配置文件。**配置了关键的 `base: './'` 相对路径**，并在打包完成时通过 `copy-unbundled-src-assets` 插件钩子，自动把 `data/*.json` 完整复制到 `dist/data/portal/`，保证静态托管（如 GitHub Pages）能无缝脱机读取离线数据库。 | 调整打包输出目录、资源拷贝规则或构建别名时修改。 |
| `index.html` | 网页唯一外壳 | 单页应用（SPA）唯一的 HTML 入口骨架。声明了移动端刘海屏安全区视口属性（`viewport-fit=cover`），引入了本地离线图表库 `./vendor/echarts.min.js`，并作为 React 根节点 `<div id="root"></div>` 的挂载容器。 | 修改网页浏览器标签页标题（`<title>`）或网页 Meta 信息时编辑。 |
| `server.ts` | 全栈服务入口 | Node.js + Express 编写的后端服务主程序，监听 `3000` 端口。开发环境自动挂载 Vite 热重载中间件并复用同一端口的 WebSocket；生产环境托管 `dist/` 静态网页，并提供 `/api/stats`、`/api/list`、`/api/item/:id`、`/api/sync/check` 等后端接口及上游代理兜底。 | 需要增加新的服务端后端 API 接口或调整端口时修改。 |
| `.github/workflows/deploy.yml` | 自动流水线 | GitHub Actions 机器人自动化部署脚本。**实现了先使用相对路径打包、推送到 `gh-pages` 分支、再将 `gh-pages` 部署为静态网站的闭环**。同时集成了每个月月末（28-31日）00:00:00 自动运行增量更新并重新发布。 | 调整自动部署的时间周期或触发条件时修改。 |
| `cloudflare-worker/worker.js` | 跨域代理脚本 | 专为静态站点（如 GitHub Pages）打造的轻量级 Cloudflare Worker 反向代理脚本。当静态网页需要直接跨域向源站发起全文搜索时，可一键部署至 Cloudflare 免费提供 CORS 代理。 | 部署免费代理到 Cloudflare 时使用。 |
| `scripts/sync-incremental.mjs` | 增量同步脚本 | 自动化轻量级增量同步工具。当源站更新时，运行 `npm run sync:update` 即可在 3 秒内快速检测新增法规与效力状态变更并完成本地合并，无需耗时全量抓取。 | 调整增量检测规则时修改。 |
| `scripts/sync-links.mjs` | 链接断点采集脚本 | 两阶段断点续传采集脚本。负责将全量 4,680 条法规的 1-to-1 官方真实链接与详情批量补充进 `data/links.json`，自动遵守上游每分钟 60 次限流并在本地断点保护。 | 需要全量重新采集源站链接时运行。 |
| `.npmrc` | npm 安装策略 | 声明了 `legacy-peer-deps=true`，彻底解决 Vite 8 与 esbuild 在 GitHub Actions / Vercel 等 CI/CD 环境下出现的对等依赖冲突（`ERESOLVE`）。 | 解决依赖版本冲突，勿删。 |
| `vercel.json` | Vercel 配置 | 专为 Vercel 托管平台打造的配置文件，预设了构建输出目录为 `dist` 以及单页路由重定向规则。 | 部署至 Vercel 平台时自动生效。 |
| `netlify.toml` | Netlify 配置 | 专为 Netlify 托管平台打造的配置文件，预设了打包指令 `npm run build`、发布目录 `dist` 以及针对单页路由的 `200` 兜底跳转。 | 部署至 Netlify 平台时自动生效。 |
| `.gitignore` | Git 忽略清单 | 声明哪些本地文件不需要提交到 Git 仓库中（例如庞大的 `node_modules` 依赖文件夹、打包出来的 `dist/` 临时文件夹等）。 | 排除不需要版本追踪的本地私密文件时编辑。 |
| `README.md` | 说明文档 | 你正在阅读的保姆级完整上手指南。 | 随时阅读与更新。 |

---

### 2. 前端源码目录（`src/`）

| 文件路径 | 职责归属 | 核心作用与通俗解释 |
| :--- | :--- | :--- |
| `src/main.tsx` | 前端启动入口 | 负责把 React 根组件 `<App />` 渲染并插入到 `index.html` 的 `<div id="root">` 节点上，并导入全局样式。 |
| `src/App.tsx` | 应用总控中心 | 整个前端的大脑。负责控制顶部导航栏、四大视图（总览、法规库、关系图谱、CDE问答）的切换、同步浏览器地址栏的 Hash 路径（保证刷新网页不丢失视图）、监听全局快捷键（`/` 快速聚焦搜索、`Esc` 关闭详情抽屉）以及管理提示弹窗。 |
| `src/index.css` | 全局样式中心 | 网页的“皮肤”。采用 Tailwind CSS v4 编写，包含卡片背景阴影、磨砂玻璃效果、表格交替行颜色、时间线流向样式，以及末尾专门编写的**移动端刘海屏安全区避让与手势条自适应规则**。 |
| `src/types/portal.ts` | 接口类型字典 | 使用 TypeScript 严格定义每一个数据对象的结构（如法规条目 `SearchItem`、详情 `ItemDetail`、章节树 `TreeData`、统计数据 `StatsData` 等），确保代码编写时拥有完美的自动代码补全并提前规避拼写错误。 |
| `src/lib/searchCore.ts` | 搜索引擎算法核心 | 中文法规搜索引擎底层。包含：汉字与拼音大小写归一化、中英文同义词词库扩展（如输入 `BE` 自动联想 `生物等效性`）、多关键词交集与短语精确匹配、搜索结果相关度加权排序（`arrange`）、标题关键词黄色高亮（`mark`）以及命中原因说明（`why`）。 |
| `src/lib/portalApi.ts` | 前后端通信枢纽 | 前端所有网络请求的“调度中心”。**拥有智能双模式**：优先请求后端 `/api/*`；若部署在 GitHub Pages 等纯静态环境（返回 404），**自动无感知切换为静态模式**，直接异步加载 `./data/portal/*.json` 并在浏览器内存中运行检索，同时**第一优先级读取 `links.json` 中的官方 1-to-1 直链**。 |
| `src/components/OverviewView.tsx` | 总览页面组件 | 对应顶部的「总览」选项卡。展示顶部主搜索框与联想下拉框、4 大 KPI 统计卡片、SVG 格式章节思维导图、4 个 ECharts 数据大盘图表以及最新发布的法规列表。 |
| `src/components/ChapMindMap.tsx` | 章节思维导图组件 | 采用纯原生 SVG 算法实时计算排版，绘制“中国药品法规索引”向左右两侧舒展发散的 7 大章 64 节树状导图，具备优雅的线条动画与点击跳转联动。 |
| `src/components/LibraryView.tsx` | 法规库核心组件 | 整个系统最核心复杂的页面。左侧为 7 章 125 细分类目录树（支持二级分类折叠展开，手机端自动变顶部手风琴抽屉）；上方为双模搜索框与五维联动筛选栏；下方展示分节法规表格、立法专题沿革时间线卡片（`gSum`）以及关联法规浮动弹窗。 |
| `src/components/GraphView.tsx` | 关系图谱组件 | 采用 ECharts 力导向图实现。具备 L0（全库大盘）→ L1（单章聚焦）→ L2（单节细览）三级深度下钻网络，支持鼠标滚轮缩放、节点拖拽、图例过滤以及双击直接跳转法规库条目。 |
| `src/components/CdeFaqView.tsx` | CDE 问答专栏组件 | 收录药审中心（CDE）397 条官方问答，支持按 5 大专栏快速筛选、关键词实时全文检索、一键展开/折叠全部问题以及单键复制答复内容。 |
| `src/components/DetailDrawer.tsx` | 法规详情右侧抽屉 | 点击任意法规标题时从右侧平滑滑出的面板。清晰展示法规标题、官方文号、发布与实施日期、发文机关、**官方原始链接（直接点击新标签页打开）**、附件列表与本地路径复制按钮、详细的条文重点解读以及同类法规快捷标签。 |

---

### 3. 数据资产目录（`data/` 与 `public/`）

| 文件路径 | 文件大小 | 记录条数 | 存放的具体数据与作用 |
| :--- | :--- | :--- | :--- |
| `data/links.json` | 420 KB | **4,648 条** | 全量 1-to-1 官方直链数据库。第一优先级读取，收录每条法规对应的官方真实网址。 |
| `data/items_cache.json` | 6.28 MB | **4,680 条** | 全库 4,680 条法规条目 100% 完整详情与附件缓存。包含详尽的正文要点解读、多段落长篇摘要与附件列表。 |
| `data/catalog.json` | 3.6 MB | **4,680 条** | 基础法规台账全集，按 125 个业务细分类整理，包含文号、发布日、效力状态等完整字段。 |
| `data/stats.json` | 1.4 KB | - | 全库大盘汇总指标（总数、现行数、年份分布、发文机关 Top 统计等）。 |
| `data/tree.json` | 9.0 KB | 125 节 | 7 大章及其下细分节与导图粗分节的树形目录结构与各节法规数量。 |
| `data/latest.json` | 4.1 KB | 50 条 | 最新发布的法规条目摘要清单。 |
| `data/graph.json` | 9.1 KB | - | 关系拓扑图谱 L0 顶级大盘节点与 59 条跨节引用权重边。 |
| `data/chapters.json` | 368 KB | 7 章 | 关系拓扑图谱 L1 章节级网络关系数据。 |
| `data/graph_secs.json` | 1.5 MB | 65 节 | 关系拓扑图谱 L2 细览数据（节内部法规互引明细）。 |
| `data/sugpool.json` | 149 KB | 2,481 条 | 顶部搜索框输入时的拼音/汉字联想候选词库。 |
| `public/localmap.json` | 3.4 MB | 4,609 条 | 本机本地 PDF / Markdown 文档路径映射表与 2,417 组官方附件关联索引。 |
| `public/data/uiv2.json` | 1.6 MB | 868 个 | 868 个立法专题的沿革演化时间线、分支说明与关联法规对照总结。 |
| `public/data/cdefaq.json` | 304 KB | 397 条 | CDE 药审中心 5 个专栏去重整理的官方共性答疑全集。 |
| `public/vendor/echarts.min.js`| 1.0 MB | - | 本地打包离线版的 ECharts 5 库文件，免除第三方 CDN 异常风险。 |

---

## 六、本地运行与构建指南（3 步上手）

### 1. 环境准备
确保电脑已安装 Node.js（推荐 **Node.js 22 LTS** 或 Node.js 20+，可在终端运行 `node -v` 查看版本）。

### 2. 安装依赖并启动
```bash
# 1. 进入项目目录
cd drug-portal

# 2. 安装依赖包（使用内置的 .npmrc 策略，平滑兼容所有依赖）
npm install

# 3. 启动本地开发服务（前端热重载 + 后端 API）
npm run dev
```
打开浏览器访问 `http://localhost:3000` 即可实时预览并进行开发。

### 3. 项目构建与本地预览
```bash
# 执行打包构建（产物输出至 dist/ 目录，全量采用 ./ 相对路径）
npm run build

# 本地预览静态构建产物
npm run preview
```

---

## 七、多平台保姆级部署教程

本项目已做完**全量相对路径改造（`base: './'`）**，可在任何静态或全栈环境运行：

### 1. GitHub Pages 自动部署（工作流：相对路径打包 → 推送 `gh-pages` → 部署 `gh-pages`）

项目内已经编写好了标准的 GitHub Actions 流程（[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)）。
该工作流包含两个串联阶段：
- **第一阶段（Build & Push）**：拉取源码 → 运行增量检测 → 执行 `npm run build` 生成带 `./` 相对路径的 `dist/` 产物 → 写入 `.nojekyll` 避免下划线文件被拦截 → **使用原生 Git 强制推送到独立的 `gh-pages` 分支**。
- **第二阶段（Deploy）**：自动拉取刚刚生成的 **`gh-pages` 分支** → 调用 GitHub 官方 `actions/deploy-pages` 部署上线。

#### 为什么采用“先推送 gh-pages 再部署”架构？
1. **源码分支与发布产物完全解耦**：`main` 分支保持纯净的代码结构，不混杂编译后的 JS/CSS 大文件。
2. **支持双轨托管**：你可以选择 GitHub Actions 部署，也可以选择传统的分支托管（直接选择 `gh-pages` 分支作为 Pages 根目录），双保险永不失效。
3. **自动化增量闭环**：结合月末定时器（每月 28-31 日 00:00:00 UTC），Actions 机器人可直接在云端自动完成新法规合并、源码提交、产物打包与分支更新，真正实现 100% 无人值守！

#### 小白一步步设置步骤：
1. **推送代码**：将代码提交并推送到你的 GitHub 仓库（`git push origin main`）。
2. **开启工作流权限**：
   - 打开 GitHub 仓库页面 → 点击顶部 **Settings（设置）**。
   - 左侧栏点击 **Actions** → **General**。
   - 翻到最下方 **Workflow permissions**，选择 **Read and write permissions**（允许工作流推送代码与 `gh-pages` 分支），点击 **Save**。
3. **设置 Pages 来源**：
   - 在左侧栏点击 **Pages**。
   - 在 **Build and deployment** 下方的 **Source** 中选择 **GitHub Actions**（推荐）；
   - *（注：如果你的仓库习惯使用传统分支方式，也可以选择 Deploy from a branch -> 分支选 `gh-pages`，效果完全相同）*。
4. **查看发布**：
   - 点击仓库顶部的 **Actions** 标签页，等待两个任务（`Build & Push to gh-pages Branch` 和 `Deploy to GitHub Pages`）全部打上绿色对勾。
   - 访问 `https://你的GitHub账号名.github.io/你的仓库名/` 即可正常使用！
   - 因为采用了 `./` 相对路径，即使部署在二级子目录，所有图片、ECharts 图表、JSON 数据均能 100% 正常读取，绝不白屏。

#### 进阶技巧：在 GitHub Pages 上使用免费 CORS 代理
由于 GitHub Pages 为纯静态托管，默认无法直接调用第三方跨域后端接口。若希望在静态页面上依然能实时连通上游搜索接口：
1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/) → **Workers & Pages** → 创建一个 Worker。
2. 将本仓库 `cloudflare-worker/worker.js` 中的代码直接粘贴进去并点击部署，获得一个免费链接（例如 `https://drug-proxy.yourname.workers.dev`）。
3. 在 GitHub 仓库的 **Settings → Secrets and variables → Actions → Variables** 中，新增变量 `VITE_API_BASE`，值为你的 Worker 链接（结尾不带斜杠）。
4. 再次推送触发部署即可生效；或直接在网页链接后加参数访问测试：`https://你的域名/?api=https://drug-proxy.yourname.workers.dev`。

---

### 2. Cloudflare Pages / Cloudflare Workers 部署

Cloudflare 提供 **Pages** 和 **Workers（Static Assets）** 两种免费全球加速方案，国内访问速度极快：

#### 方式 A：Cloudflare Pages（推荐纯静态托管）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 点击左侧 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择你的 Git 仓库，配置如下：
   - **Framework preset（框架预设）**：选择 `Vite`（或保持 `None`）
   - **Build command（构建命令）**：`npm run build`
   - **Build output directory（输出目录）**：`dist`
   - **Environment variables（环境变量）**：添加 `NODE_VERSION` = `22`
3. 点击 **Save and Deploy**，约 1 分钟后即可获得专属 `*.pages.dev` 域名。

#### 方式 B：Cloudflare Workers（`*.workers.dev` 同域托管静态资源 + 代理）
如果你在 Cloudflare Workers 中绑定静态资源目录部署：
1. **Build command（构建命令）**：`npm run build`
2. **Static Assets 目录**：`dist`
3. **Worker 入口脚本**：`cloudflare-worker/worker.js`（已内置 `env.ASSETS` 静态资源透传与 404 静态回退处理，不会再拦截 `./data/portal/*.json` 离线数据加载）。

#### 方式 C：本地直接上传（无需 Git）
```bash
npm run build
npx wrangler pages deploy dist --project-name drug-portal
```
也可以在 Cloudflare 仪表盘选择 **Direct Upload**，将打包出来的 `dist/` 文件夹直接拖拽上传。

---

### 3. Vercel 部署

仓库已包含适配好的 `vercel.json` 配置文件：
1. 打开 [Vercel 官网](https://vercel.com/)，点击 **Add New... → Project**。
2. 导入你的 Git 仓库，Vercel 会自动读取 `vercel.json` 中的配置（构建命令 `npm run build`，输出目录 `dist`）。
3. 直接点击 **Deploy**，等待 30 秒即可上线。

若使用 Vercel CLI：
```bash
npm i -g vercel
vercel --prod
```

---

### 4. Netlify 部署

仓库根目录已包含 `netlify.toml`：
1. **Git 关联部署**：登录 [Netlify](https://www.netlify.com/) → **Add new site → Import an existing project** → 关联仓库并确认构建命令为 `npm run build`，发布目录为 `dist`。
2. **零配置拖拽上线**：在本地执行 `npm run build`，生成 `dist/` 文件夹；登录 Netlify 控制台，将 `dist` 文件夹直接拖放到 **Sites** 区域空白处，几秒钟即刻上线。

---

### 5. 独立服务器 / VPS 部署（Linux + PM2 + Nginx / 全栈模式）

在阿里云、腾讯云、华为云或海外 VPS 等 Linux 服务器上，推荐使用 **Node.js 全栈模式**，保留服务端快速响应与上游动态代理能力：

```bash
# 1. 登录服务器并拉取代码
cd /var/www
git clone <你的仓库地址> drug-portal
cd drug-portal

# 2. 安装依赖并执行前端打包
npm install
npm run build

# 3. 使用 PM2 守护进程后台启动（Node 22 原生运行 server.ts）
npm install -g pm2
NODE_ENV=production pm2 start "node server.ts" --name drug-portal
pm2 save
pm2 startup
```

**Nginx 域名反向代理参考配置：**
```nginx
server {
    listen 80;
    server_name drug.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

---

### 6. 传统虚拟主机 / 宝塔面板部署（cPanel / FTP 空间 / 纯静态免 Node）

传统虚拟主机或低配服务器**无需安装任何 Node.js 运行环境**：
1. 在你自己的电脑上安装 Node.js 并运行打包：
   ```bash
   npm install
   npm run build
   ```
2. 打包完成后，你的电脑里会生成一个 `dist/` 文件夹。
3. 打开 FTP 客户端（如 FileZilla）或登录宝塔面板的文件管理器：
   - 将 `dist/` **目录下的所有文件和文件夹**（包括 `index.html`、`assets/`、`vendor/`、`data/`、`localmap.json` 等）直接上传到虚拟主机的根目录（如 `public_html/`、`wwwroot/`）。
   - **甚至上传到虚拟主机的二级子目录（如 `wwwroot/regs/`）也能直接打开使用**，因为全部链接均为 `./` 相对路径。

---

## 八、移动端与多设备响应式适配优化

为了在不同屏幕设备（iPhone 刘海屏/全面屏、Android 各类挖孔屏、折叠屏、iPad/平板以及桌面超宽屏）上保持一致体验，项目进行了多项适配优化：

1. **全面屏安全区避让**：
   - 入口 `index.html` 声明 `viewport-fit=cover`；
   - 顶部导航栏、搜索容器、详情抽屉底栏以及弹窗通知，均引入 CSS `env(safe-area-inset-top)` 和 `env(safe-area-inset-bottom)`，确保在全面屏手势条与刘海区域不发生遮挡。
2. **防 iOS Safari 自动缩放**：
   - 移动端输入框字体固定为 `16px`（小于 16px 会导致 iOS 聚焦时强行将整个网页局部放大并造成排版错位）。
3. **手机端手风琴折叠目录**：
   - 在宽度 `<= 768px` 的手机设备上，法规库左侧树自动切换为折叠手风琴面板，默认不挤占屏幕空间，点选后自动收起。
4. **五维筛选器网格排布**：
   - 手机端筛选下拉框自动转为紧凑的双列宫格排列，按钮加大触控热区（不低于 `40×40px`）。
5. **表格与沿革流向自动换行**：
   - 移动端表格自动隐藏不必要的行号冗余列，法规标题自适应多行折行；沿革卡片的时间分支流向在小屏上垂直向下自然排布，杜绝出现横向大面积滚动条。
6. **导图与图谱触控滑动优化**：
   - SVG 章节导图设定最小可读宽度，在手机屏幕上启用平滑惯性横向拖动（`-webkit-overflow-scrolling: touch`）；
   - ECharts 关系拓扑图谱在手机端动态计算画布比例，图例支持换行显示与单指拖动平移。
7. **详情抽屉全屏化**：
   - 在手机端点击法规时，详情抽屉宽度自动展开为 `100vw` 全屏展示，右上方设有大尺寸便捷关闭按钮。

---

## 九、编程与部署踩坑实录（8 大真实排错手册）

在本项目开发、移植复刻以及多环境部署过程中，遇到了以下 8 个高频技术难点，现将原因与排错方案完整归纳供二次开发者参考：

### 1. 坑 1：Vite 8 中间件模式报 WebSocket `:24678` 异常
- **现象**：在云端代理容器启动 `server.ts` 时，前端控制台疯狂报错 `WebSocket closed without opened... :24678`。
- **原因**：Vite 8 在使用 `createViteServer({ server: { middlewareMode: true } })` 时，若未手动指定底层 HTTP 服务实例，会默认在 `24678` 端口独立监听 HMR WebSocket，但生产或云端环境通常只开放 `3000` 端口。
- **解决**：在 `server.ts` 中改用 `http.createServer(app)` 创建统一的 HTTP 服务实例，并在配置中声明 `ws: { server: httpServer }`，让 WebSocket 连接与网页主进程共用 3000 端口。

### 2. 坑 2：Node.js 22 原生执行 `node server.ts` 报 `ERR_MODULE_NOT_FOUND`
- **现象**：本地用开发命令正常，生产环境直接运行 `node server.ts` 报错找不到模块 `./src/lib/searchCore.js`。
- **原因**：Node 22 原生支持剥离 TypeScript 运行，在 ESM 模块体系下，相对路径导入必须写**真实存在的物理文件名**（即 `.ts`），不能写编译后的 `.js`。
- **解决**：在 `server.ts` 顶部将引入显式改为 `import ... from './src/lib/searchCore.ts'`，并在 `tsconfig.json` 中配置 `"allowImportingTsExtensions": true`。

### 3. 坑 3：纯静态部署（GitHub Pages / 虚拟主机）子目录 404 与资源白屏
- **现象**：部署到 `https://xxx.github.io/my-repo/` 后，页面白屏，静态资源全报 404。
- **原因**：① Vite 默认打包路径为绝对根路径 `/`；② `index.html` 中引入脚本直接写了 `/vendor/echarts.min.js`；③ 纯静态服务器上不存在 `/api/*` 后端接口。
- **解决**：
  - 在 `vite.config.ts` 中设置 `base: './'`；
  - `index.html` 改为相对引入 `./vendor/echarts.min.js`；
  - 构建插件中增加 `copy-unbundled-src-assets` 钩子，将 `data/` 目录全量同步拷贝到 `dist/data/portal/`；
  - 前端通信层 `portalApi.ts` 支持静默降级：检测到接口返回 404 时，自动从前端内存读取离线 JSON 文件执行检索和数据渲染。

### 4. 坑 4：思维导图“粗分节”与法规库“细分节”名称不一致
- **现象**：在总览点击导图的 `1.5 GxPs`，跳转到法规库后列表为空。
- **原因**：导图节点属于 64 个聚合分类（如 `1.5 GxPs`），而数据库中的真实字段是细分三级分类（如 `1.5.1 GLP`、`1.5.2 GCP`、`1.5.3 GMP`）。
- **解决**：在前后端均建立 `SEC2PREFIX` 映射表，遇到粗分节查询时自动按照前缀（`1.5.`）对该大类下所有的子节进行模糊匹配与跨节聚合。

### 5. 坑 5：上游数据源每分钟 60 次硬限流（HTTP 429）与断点保护
- **现象**：批量抓取官方原文链接时，极易触发上游网关的 `429 Too Many Requests`，甚至被临时封禁 1800 秒。
- **解决**：
  - 编写多阶段断点续传同步脚本（`scripts/sync-links.mjs`）与增量对比同步脚本（`scripts/sync-incremental.mjs`）；
  - 先通过 `/api/find` 关键词批量分页扫描（一次获取 20 条，比逐条访问提速 20 倍）；
  - 监听响应头中的 `x-ratelimit-remaining` 与 `Retry-After`，在剩余配额偏低时自动主动休眠冷却，并将已获取的数据实时追加保存至 `data/links.json`，确保断点永不丢失。

### 6. 坑 6：TypeScript 严格模式下的四元组类型报错
- **现象**：`searchCore.ts` 报错 `TS2322: Type '[string, number, number, string]' is not assignable to type 'PoolEntry'`。
- **原因**：初始类型定义为固定 3 元素的三元组 `[string, number, number]`，但后续算法需要在第 4 个索引位缓存清洗后的拼音字符串。
- **解决**：在 `portal.ts` 中将类型规范化为带有可选第四项的元组：`export type PoolEntry = [string, number, number, string?];`。

### 7. 坑 7：GitHub Actions 找不到 lock 文件并报 Node 20 废弃
- **现象**：GitHub CI 流程运行中断，提示 `Dependencies lock file is not found: package-lock.json`，且出现 Node 20 强制废弃警告。
- **原因**：原工程使用 `bun.lock` 且未将 `package-lock.json` 纳入版本追踪，`actions/setup-node` 开启 `cache: npm` 后因找不到 lock 文件报错；且 GitHub 将于近期关闭 Node 20 运行镜像。
- **解决**：
  - 在 `.github/workflows/deploy.yml` 中移除 `cache: npm`，改用标准安装流程；
  - Action 全部升级：`actions/checkout@v5`、`actions/setup-node@v6`（Node 24）、`actions/configure-pages@v6`、`actions/upload-pages-artifact@v5`、`actions/deploy-pages@v5`，全面规避 Node 20 废弃告警；
  - 静态分支推送改用原生 Git 命令，免除外部 Action 版本兼容问题。

### 8. 坑 8：`npm install` 报 `ERESOLVE` 对等依赖冲突
- **现象**：在 CI 或新环境执行 `npm install` 报错 `peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.1` 导致退出码为 1。
- **原因**：Vite 8 升级后对底层的 esbuild 提出了可选对等依赖声明，新版 npm 在某些依赖树组合下会将其判定为硬冲突。
- **解决**：在仓库根目录加入 `.npmrc` 文件写入 `legacy-peer-deps=true`，并在所有部署脚本中统一增加 `--legacy-peer-deps` 参数，保证构建环境无痛安装。

---

## 十、版权与免责声明

1. 本系统收录的法规文件标题, 文号, 发文机构, 实施日期及正文链接等信息均来源于国家药品监督管理局（NMPA）, 国家药监局药审中心（CDE）, 国家卫生健康委员会（NHC）, 国家医疗保障局（NHSA）, 全国人大法律法规数据库等官方公开渠道。
2. 网站包含的分类体系树, 演化时间线归纳, 同义词库及要点解读由合规专业人员整理维护, 仅供学术研究, 申报辅助与学习交流参考, 不作为正式法律裁决依据。
3. 实际业务申报与监管裁定, 请务必以官方权威机构最新发布的纸质红头文件或官方网站电子现行版本为准。
