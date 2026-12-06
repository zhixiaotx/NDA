# 中国药品法规索引 · 全量门户（4,011 条）

一个面向医药研发、注册申报、质量管理（GxP）与法规研究人员的 **中国药品法规索引全量门户网站**。项目采用 **React 19 + TypeScript + Vite 8 + ECharts + Express** 构建，同时支持 **Node.js 全栈模式** 与 **纯静态相对路径模式**——无论是部署在独立服务器、云函数，还是 GitHub Pages / Cloudflare Pages / Vercel / Netlify / 传统虚拟主机，都可以开箱即用。

---

## 一、功能亮点（四大核心视图 + 详情抽屉）

1. **总览视图（`#overview`）**
   - 顶部主搜索框支持拼音首字母/关键词联想补全，回车直达法规库；快捷按钮 `/` 或 `Ctrl/Cmd + K` 快速聚焦。
   - 4 个渐变指标卡实时展示：**4,011 条法规文件**、**2,965 条现行有效**、**94 家发文机关**、**40 年时间跨度**。
   - **7 章 64 节交互式思维导图（SVG 树状导图）**：点击任意章或二级节直接跳转筛选。
   - **4 组 ECharts 数据看板**：历年发布趋势柱状图、发文机关前 12 分布、法规类型玫瑰图、效力状态环形图。
   - 最新发布（近 20 条）列表与全量离线包下载横幅。

2. **法规库视图（`#library`）**
   - 左侧黏性章节目录树（7 章 125 细分类，支持二级分组如 `1.5 GxPs` 折叠/展开；手机端自动变为顶部手风琴面板）。
   - **双模式搜索**：
     - `法规名` 模式：基于内置 `SEARCH-CORE` 引擎，支持中英文同义词替换（如 `MAH ↔ 持有人`、`BE ↔ 生物等效性`、`GCP ↔ 药物临床试验质量管理规范`）、多词空格与引号短语匹配、命中原因提示与关键词高亮。
     - `全文` 模式：支持全库检索并返回上下文高亮片段（全栈模式下可代理上游 8,165 份文档索引，静态模式下自动切换本地全文引擎）。
   - **五维联动筛选**：文件类型、效力层级、品种/供应链标签（分段生产、境外MAH、疫苗、生物制品、中药、化学药、委托生产）、效力状态、发文机关。
   - **法规沿革卡片（`gSum`）**：同一专题自动展示时间演化时间线、分支流向、废止/修订提示、关联法规列表，鼠标悬停行内「关联」徽章可弹出浮动对照说明。

3. **引用关系图谱视图（`#graph`）**
   - 深色专业画布中的 **3 级可下钻力导向网络图谱**：
     - **L0 全库总览**：7 大章 + 65 个重要节 + 跨节引用连线。
     - **L1 章节聚焦**：点击章节点，查看本章内部各节、高频外部关联节与冷门外围节点。
     - **L2 节内细览**：点击节节点，查看本节核心法规（内圈/外圈）及跨节引用法规，**双击节点直接跳转到法规库对应条目**。

4. **CDE 共性问题视图（`#cdefaq`）**
   - 收录国家药监局药审中心（CDE）5 个专栏去重后的 **397 条官方问答**：受理共性问题（98）、常见一般性技术问题（279）、化学仿制药共性问题（45）、中药品种保护常见问题与解答（48）、中药共性问题（25）。
   - 支持分栏切换、实时关键词高亮检索、单条展开/全部展开与一键复制问答。

5. **法规详情抽屉（`DetailDrawer`）**
   - 右侧滑出式详情面板：展示文号、效力状态、发文机关、章节路径、原文链接、附件列表（官方链接 + 本机映射路径）、内容说明，以及「同章节法规 / 同机关法规」快捷跳转标签。

---

## 二、项目文件目录与作用全解析（小白必看）

> 下面列出项目里**每一个文件与文件夹**是干什么的，想改哪里直接按表索骥即可。

### 1. 根目录文件

| 文件 / 路径 | 类型 | 通俗解释与核心作用 |
| :--- | :--- | :--- |
| `package.json` | 项目清单 | 记录项目名称、依赖包（React、Vite、Express、Lucide 图标等）以及常用命令：`dev`（开发启动）、`build`（打包）、`start`（生产运行）、`lint`（代码检查）。 |
| `tsconfig.json` | TS 配置 | 告诉 TypeScript 编译器如何检查代码语法、路径别名 `@/*` 以及 JSX 写法。 |
| `vite.config.ts` | 打包配置 | Vite 构建核心配置。**已配置 `base: './'` 相对路径**，并在打包结束时自动把 `data/*.json` 复制到 `dist/data/portal/`，保证纯静态托管也能读取全量数据。 |
| `index.html` | 网页入口 | 整个单页应用的唯一 HTML 外壳。包含页面标题、`viewport-fit=cover` 移动端刘海屏适配，并引入 `./vendor/echarts.min.js` 和 `/src/main.tsx`。 |
| `server.ts` | 后端服务 | Node.js + Express 全栈入口，监听 `3000` 端口。开发环境通过 Vite 中间件托管前端并挂载 WebSocket；生产环境托管 `dist/` 静态文件，并提供 `/api/*` 数据接口与上游代理兜底。 |
| `metadata.json` | 平台元数据 | AI Studio 平台记录应用名称、描述与权限声明的配置文件。 |
| `.env.example` | 环境变量模板 | 示例配置文件，说明可配置的环境变量（注意不要把真实密钥提交到公开仓库）。 |
| `.gitignore` | Git 忽略清单 | 告诉 Git 哪些目录不用提交（如 `node_modules`、`dist`、临时日志文件）。 |
| `.npmrc` | npm 安装配置 | 开启 `legacy-peer-deps=true`，避免 CI/CD 环境下因 `vite@8` 与 `esbuild@^0.25.0` 的可选对等依赖冲突引发安装失败。 |
| `vercel.json` | Vercel 配置 | 部署到 Vercel 时的构建命令、输出目录（`dist`）和缓存策略配置。 |
| `netlify.toml` | Netlify 配置 | 部署到 Netlify 时的构建命令、发布目录（`dist`）和前端路由兜底规则。 |
| `.github/workflows/deploy.yml` | GitHub 工作流 | 自动化机器人脚本：代码推送到 `main` / `master` 后，自动打包并推送到 `gh-pages` 分支，再将 `gh-pages` 分支发布为 GitHub Pages 网站。 |
| `README.md` | 说明文档 | 就是你正在阅读的这份手把手使用与部署指南。 |

### 2. 前端源码目录（`src/`）

| 文件路径 | 职责归属 | 核心作用详解 |
| :--- | :--- | :--- |
| `src/main.tsx` | 启动入口 | 把 React 根组件 `<App />` 挂载到 `index.html` 里的 `<div id="root">`，并加载全局样式。 |
| `src/App.tsx` | 总控中心 | 管理顶部导航栏、4 大视图切换、全局筛选状态、URL Hash 同步（刷新不丢页面状态）、键盘快捷键（`/`、`Ctrl+K`、`Esc`）、提示条与详情抽屉开关。 |
| `src/index.css` | 全局样式 | 全站视觉样式表（Tailwind v4 + 卡片/表格/时间线/图谱/CDE 问答全部样式），末尾附带**手机 / 平板 / 折叠屏 / 全面屏安全区**专项适配规则。 |
| `src/types/portal.ts` | 类型定义 | 用 TypeScript 严格定义法规条目、章节树、统计指标、图谱节点、沿革总结（`GSumEntry`）、CDE 问答、详情数据等接口格式，防止写错字段名。 |
| `src/lib/searchCore.ts` | 搜索引擎核心 | 1:1 移植的中文法规检索引擎：实现大小写/全半角归一化、同义词扩展（`SYN_RAW`）、多关键词评分排序（`arrange`）、标题高亮（`mark`）、命中原因说明（`why`）与联想补全（`suggest`）。 |
| `src/lib/portalApi.ts` | 数据通信层 | 前端所有请求统一走这里。**内置智能双模式**：优先请求 `./api/*`（全栈模式）；若检测到部署在无后端的纯静态平台（返回 404 或 HTML），**自动切换为静默静态模式**，改读 `./data/portal/*.json` 并在浏览器端直接运行检索与筛选！ |
| `src/components/OverviewView.tsx` | 总览页面 | 渲染主搜索框与联想下拉、网盘下载横幅、4 个统计 KPI 卡片、4 个 ECharts 统计图表、最新 20 条法规以及内嵌章节导图。 |
| `src/components/ChapMindMap.tsx` | 章节思维导图 | 使用纯 SVG 算法动态排版并绘制「中国药品法规索引」7 大章向左右发散的 64 节导图树，自带渐显/连线动画及节点击跳转。 |
| `src/components/LibraryView.tsx` | 法规库页面 | 最复杂的核心视图：左侧 7 章 125 节目录树（含二级折叠组与手机手风琴）、双模搜索框、5 维筛选器、分节分专题表格、沿革时间线卡片（`gSumHTML`）、跨节成员展示、浮动关联弹窗（`#relpop`）、全文命中卡片与分页器。 |
| `src/components/GraphView.tsx` | 关系图谱页面 | 使用 ECharts 力导向图（Force Layout）实现 L0/L1/L2 三级下钻网络图、面包屑导航、径向展开与轻微呼吸浮动动画、点击下钻/空白返回/双击跳转法规库。 |
| `src/components/CdeFaqView.tsx` | CDE 共性问题页 | 渲染 5 个官方专栏统计、分类筛选胶囊按钮、实时高亮搜索栏、单条展开/全部展开控制与问题解答列表。 |
| `src/components/DetailDrawer.tsx` | 详情侧边抽屉 | 点击任意法规标题弹出的滑出面板：显示结构化元信息、本机文档打开/路径复制按钮、附件下载列表、全文内容说明以及「同章节/同机关」快捷跳转。 |

### 3. 数据与静态资源目录（`data/` 与 `public/`）

> 💡 **为什么有两个数据目录？**
> - `public/` 里的文件会在开发与构建时原封不动暴露在网站根路径（如 `./vendor/echarts.min.js`）。
> - `data/` 里的文件平时由 `server.ts` 后端读取；在执行 `npm run build` 打包时，会通过 `vite.config.ts` 自动拷贝进 `dist/data/portal/`，让纯静态托管平台也能 100% 离线/无后端运行！

| 文件路径 | 大小约 | 存放的数据内容 |
| :--- | :--- | :--- |
| `public/vendor/echarts.min.js` | 1.0 MB | 本地离线版 ECharts 5 图表库，免受第三方 CDN 抽风或断网影响。 |
| `public/localmap.json` | 3.4 MB | 本机 PDF/Markdown 文档路径映射表与附件名称索引（共 4,609 条主文件 + 2,417 组附件）。 |
| `public/data/uiv2.json` | 1.6 MB | 868 个法规专题的演化时间线、分支说明与关联法规总结（`gsum`）及状态补充信息（`dstat`）。 |
| `public/data/cdefaq.json` | 304 KB | CDE 共性问题去重全集（397 条问答 + 5 个专栏元数据）。 |
| `data/stats.json` | 1.4 KB | 全库汇总指标（总条数 4,011、现行数、机关分布、年份分布、类型与效力等级分布）。 |
| `data/tree.json` | 9.0 KB | 7 大章及其下 125 个细分节（`secs`）与 64 个导图粗分节（`secs2`）的目录计数树。 |
| `data/catalog.json` | 3.6 MB | 全库按节分组的 4,680 行法规明细（包含标题、文号、发布日、状态、类型、机关、品种链等完整字段）。 |
| `data/sugpool.json` | 149 KB | 搜索框输入联想词候选池。 |
| `data/latest.json` | 4.1 KB | 最新发布的前 20 条法规摘要。 |
| `data/graph.json` | 9.1 KB | 关系图谱 L0 层全库节点与 59 条跨节引用权重边。 |
| `data/chapters.json` | 368 KB | 关系图谱 L1 层（7 个章的详细节点与关联关系）。 |
| `data/graph_secs.json` | 1.5 MB | 关系图谱 L2 层（65 个节内部法规与跨节引用明细）。 |
| `data/items_cache.json` | 59 KB | 预缓存的热门法规完整详情（含正文摘要与官方附件链接）。 |

---

## 三、本地运行与打包（3 步上手）

### 前置准备
- 安装 **Node.js 20 或 22+**（推荐 22 LTS，官网：[nodejs.org](https://nodejs.org/)）

### 启动步骤
```bash
# 1. 安装项目依赖
npm install

# 2. 启动本地开发环境（自带前端热重载 + 后端 /api 接口，访问 http://localhost:3000）
npm run dev

# 3. 检查 TypeScript 类型是否有错
npm run lint

# 4. 打包生产版本（产物输出在 dist/ 目录，采用 ./ 相对路径）
npm run build

# 5. 以纯 Node.js 生产模式运行（使用打包后的 dist/ + Express API）
NODE_ENV=production npm start
```

> ⚠️ 注意：不要直接用浏览器双击 `dist/index.html`（`file://` 协议会被浏览器拦截 JSON 请求）。本地预览打包结果可以运行：
> ```bash
> npx serve dist
> # 或
> npm run preview
> ```

---

## 四、多平台部署保姆级教程

本项目已完成**全量相对路径改造（`base: './'` + `./data/` 静态兜底）**，支持以下任意平台部署：

### 1. GitHub Pages 自动部署（工作流：相对路径打包 → 推送 `gh-pages` → 部署 `gh-pages`）

仓库已内置 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)，包含两个串联步骤：
1. **`build-and-push-gh-pages`**：自动运行 `npm run build` 生成带 `./` 相对路径的 `dist/` 产物，写入 `.nojekyll` 文件，并将静态产物强制推送到 **`gh-pages` 分支**。
2. **`deploy-gh-pages`**：等待推送完成后，检出 **`gh-pages` 分支** 并调用官方 `actions/deploy-pages` 发布上线。

**小白操作步骤：**
1. 把代码推送到你的 GitHub 仓库（`main` 或 `master` 分支）。
2. 打开仓库页面 → 点击顶部 **Settings（设置）** → 左侧点击 **Pages**：
   - **Source** 选择 **GitHub Actions**（推荐，对应工作流第二阶段自动部署 `gh-pages` 分支）；
   - 如果习惯传统分支托管，也可以选 **Deploy from a branch** → 分支选 **`gh-pages`** → 目录选 `/ (root)`。
3. 再进入 **Settings → Actions → General → Workflow permissions**，勾选 **Read and write permissions**（允许工作流推送 `gh-pages` 分支），点击 **Save**。
4. 在 **Actions** 页面查看运行状态，绿勾后访问 `https://你的用户名.github.io/仓库名/` 即可正常使用！即使挂在二级子路径下，所有 JS、CSS、图表和数据依然全部正常加载。

---

### 2. Cloudflare Pages 部署

**方式 A：连接 GitHub 自动部署（推荐）**
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → 左侧菜单 **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
2. 选择你的仓库，填写构建配置：
   - **Framework preset（框架预设）**：`Vite`（或 `None`）
   - **Build command（构建命令）**：`npm run build`
   - **Build output directory（输出目录）**：`dist`
   - **环境变量**：添加 `NODE_VERSION = 22`
3. 点击 **Save and Deploy**，约 1 分钟生成全球 CDN 加速的 `*.pages.dev` 域名。

**方式 B：本地直接上传（免 Git）**
```bash
npm run build
npx wrangler pages deploy dist --project-name drug-regulation-portal
```
或在 Cloudflare 后台选择 **Upload assets**，直接把打包生成的 `dist` 文件夹拖进去即可。

---

### 3. Vercel 部署

仓库根目录已提供 [`vercel.json`](vercel.json)，无需复杂配置：
1. 打开 [vercel.com](https://vercel.com/) → **Add New... → Project** → 导入你的 Git 仓库。
2. Vercel 会自动识别 `vercel.json`（构建命令 `npm run build`，输出目录 `dist`），直接点击 **Deploy**。
3. 若习惯命令行部署：
   ```bash
   npm i -g vercel
   vercel --prod
   ```

---

### 4. Netlify 部署

仓库根目录已提供 [`netlify.toml`](netlify.toml)，已预设打包目录与缓存规则：
1. **Git 关联自动部署**：登录 [app.netlify.com](https://app.netlify.com/) → **Add new site → Import an existing project** → 选择仓库 → 直接点 **Deploy site**。
2. **零配置拖拽部署（最简单）**：本地运行 `npm run build`，然后直接把电脑上的 `dist` 文件夹拖拽到 Netlify 控制台的 **Sites** 页面空白区域，几秒钟即刻上线！

---

### 5. 独立服务器 / VPS 部署（Linux + Nginx + PM2 / 全栈模式）

如果你有自己的云服务器（阿里云、腾讯云、AWS、Ubuntu/Debian），推荐运行 **Node.js 全栈模式**，可保留 `/api/*` 服务端检索与实时上游代理能力：

```bash
# 1. 上传或拉取代码到服务器，例如 /opt/drug-portal
cd /opt/drug-portal

# 2. 安装依赖并打包前端
npm install
npm run build

# 3. 使用 PM2 后台常驻启动（Node 22+ 原生运行 server.ts）
npm i -g pm2
NODE_ENV=production pm2 start "node server.ts" --name drug-portal
pm2 save
pm2 startup
```

**Nginx 反向代理示例（绑定域名与 HTTPS）：**
```nginx
server {
    listen 80;
    server_name regs.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```
> 🐳 如果服务器只使用纯静态 Nginx（不跑 Node 进程），也可以直接把 `npm run build` 生成的 `dist/` 内容拷进 `/var/www/html/regs/`，通过 `root` 或子目录 `alias` 直接访问。

---

### 6. 传统虚拟主机部署（宝塔面板 / cPanel / FTP 空间）

传统虚拟主机（PHP 空间、静态空间）**不需要安装 Node.js**，因为打包产物是纯静态网页：
1. 在自己电脑上安装 Node.js 后执行：
   ```bash
   npm install
   npm run build
   ```
2. 打开生成好的 `dist/` 文件夹，里面包含 `index.html`、`assets/`、`vendor/`、`data/`、`localmap.json`。
3. 通过 FTP 工具（如 FileZilla）或宝塔面板文件管理器，把 `dist/` **里面的所有文件**上传到虚拟主机的网站根目录（例如 `wwwroot/` 或 `public_html/`），**甚至上传到二级子目录（如 `wwwroot/yaopin/`）都可以直接访问**（因为项目已全面改用 `./` 相对路径）。
4. 在虚拟主机后台确认开启 `.json` MIME 支持（绝大多数虚拟主机默认已支持）。

---

## 五、移动端与多设备适配说明

为保证在手机（iPhone / Android 全面屏、小屏 375px）、折叠屏、平板（iPad）与桌面宽屏上均有良好体验，项目已做好以下适配：
- **全面屏安全区**：`index.html` 启用 `viewport-fit=cover`，头部、主容器、详情抽屉与顶部提示条均使用 `env(safe-area-inset-*)` 避开刘海与底部手势条。
- **防 iOS 自动放大**：移动端（`<= 760px`）搜索框与输入框自动使用 `16px` 字号，避免 Safari 点击输入时页面强行放大错位。
- **手机端手风琴目录**：法规库左侧长目录在手机端自动折叠为「7 大章常驻手风琴」，点击章再展开节，不压盖正文表格。
- **筛选与列表自适应**：640px 以下 5 维筛选自动排成整齐的两列网格；表格自动隐藏冗余序号列，标题支持自然换行；演化分支标签自动折行不溢出。
- **导图与图谱触摸优化**：章节思维导图在窄屏下保留最小可读宽度（`min-width: 680px`）并启用惯性横向滑动（`-webkit-overflow-scrolling: touch`）；关系图谱自动调整画布高度与图例折行。
- **详情抽屉全屏化**：手机端点击法规后，详情抽屉自动占满 `100vw` 并优化关闭按钮触控热区（`38×38px`）。

---

## 六、编程与部署踩坑实录（真实排错手册）

> 记录了本项目从复刻、调试到多平台部署过程中真实遇到过的问题和解决方案，后续二次开发可以直接避坑：

1. **坑 1：Vite 8 中间件模式导致浏览器控制台报 WebSocket `:24678` 错误**
   - **现象**：在云端或反向代理（如 Cloud Run）下运行 `server.ts` 时，页面出现报错 `createWebSocketModuleRunnerTransport/connect... WebSocket closed without opened`。
   - **原因**：`server.ts` 调用 `createViteServer({ server: { middlewareMode: true } })` 时若不把 Express 的 HTTP Server 传给 Vite，Vite 默认会尝试监听独立端口 `24678`，但云端入口仅代理 `3000` 端口；且 Vite 8 在 `hmrPort = 24678` 时会直接 `throw e` 抛未捕获异常。
   - **解法**：使用 `const httpServer = http.createServer(app)`，并将 `ws: { server: httpServer }` 传入 `createViteServer`，最后通过 `httpServer.listen(3000)` 启动。这样 WebSocket 复用 `3000` 端口，不会再去连 `24678`。

2. **坑 2：Node 22 原生执行 `node server.ts` 报 `ERR_MODULE_NOT_FOUND`**
   - **现象**：用 `tsx server.ts` 运行正常，但生产环境运行 `node server.ts` 启动时报错找不到 `./src/lib/searchCore.js`。
   - **原因**：Node.js 22 原生剥离 TypeScript 类型运行 `.ts` 时，ESM 相对导入路径必须写**真实文件后缀 `.ts`**，而不能按传统习惯写 `.js`。
   - **解法**：在 `server.ts` 顶部改为 `import { ... } from './src/lib/searchCore.ts'`（同时配合 `tsconfig.json` 中的 `"allowImportingTsExtensions": true`）。

3. **坑 3：GitHub Pages / 虚拟主机子目录访问白屏或数据 404**
   - **现象**：本地 `localhost:3000` 一切正常，部署到 `https://xxx.github.io/repo-name/` 或服务器子目录后，资源和 `/api/stats` 全报 404。
   - **原因**：① Vite 默认 `base: '/'`，生成的资源链接会指向域名根目录；② 静态托管平台上根本没有跑 `server.ts`，请求 `/api/*` 会返回 404；③ `index.html` 中写死 `/vendor/echarts.min.js` 会请求到根域名。
   - **解法**：① `vite.config.ts` 显式配置 `base: './'`；② `index.html` 改为 `./vendor/echarts.min.js`；③ `vite build` 时将 `data/*.json` 拷贝进 `dist/data/portal/`；④ `src/lib/portalApi.ts` 全部改用 `./` 相对路径请求，并在接口不可用时自动降级为前端本地读取 JSON + 内存检索。

4. **坑 4：总览导图的“粗分节”与法规库的“细分节”对不上**
   - **现象**：点击总览思维导图里的 `1.5 GxPs`，跳转到法规库却显示 0 条记录。
   - **原因**：总览导图使用的是 `tree.chapters[].secs2`（64 个二级汇总节，如 `1.5 GxPs`），而数据库记录的 `sec` 字段是细分三级节（如 `1.5.1 GLP`、`1.5.2 GCP` 等 125 个细类）。
   - **解法**：在服务端 `server.ts` 与前端静态兜底 `portalApi.ts` 中维护 `SEC2PREFIX` 映射表，遇到二级汇总节名称时自动按前缀（如 `1.5.`）聚合同组全部子节。

5. **坑 5：上游并发采集触发 HTTP 429 限流与 `X-Api-Token` 过期**
   - **现象**：短时间批量请求上游详情接口触发 `429 Too Many Requests`（60 次/周期限制），或页面放置一段时间后返回 `403`。
   - **解法**：核心全量目录、图谱、统计、FAQ 与沿革数据全部固化在仓库内；仅在按需查看长文详情/全文检索时才请求上游并落盘缓存到 `data/items_cache.json`，同时前端与后端均实现 403 自动刷新 Token 重试与本地降级构造兜底。

6. **坑 6：TypeScript 严格元组长度检查报错（`TS2322` / `TS2493`）**
   - **现象**：`searchCore.ts` 中将候选词条 `PoolEntry` 定义为三元组 `[string, number, number]`，但内部缓存归一化字符串写入第 4 个下标 `c[3]` 时编译报错。
   - **解法**：将 `PoolEntry` 明确定义为四元可选元组 `[string, number, number, string?]`。

7. **坑 7：GitHub Actions 报错找不到 `package-lock.json` 与 Node.js 20 废弃警告**
   - **现象**：工作流日志报错 `Dependencies lock file is not found... Supported file patterns: package-lock.json`，且 `actions/checkout@v4`、`actions/setup-node@v4` 触发 Node.js 20 废弃警告。
   - **原因**：仓库默认使用 `bun.lock` 而未提交 `package-lock.json`，若 `setup-node` 开启了 `cache: npm` 会直接失败；同时 GitHub Actions 已将运行环境迁移至 Node 24。
   - **解法**：① 在 `.github/workflows/deploy.yml` 中移除 `cache: npm` 并改用 `npm install --legacy-peer-deps --no-audit --no-fund`；② 将 `actions/checkout` 升级为 `@v5`、`actions/setup-node` 升级为 `@v6`（Node 24），并设置 `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: "true"`；③ 推送 `gh-pages` 分支改用原生 `git` 命令代替第三方 Node 20 Action。

8. **坑 8：CI/CD 执行 `npm install` 时报 `ERESOLVE` 对等依赖冲突（exit code 1）**
   - **现象**：本地使用 Bun 环境正常，但推到 GitHub Actions / Vercel / Netlify 执行 `npm install` 时直接退出并返回 `exit code 1`，日志显示 `peerOptional esbuild@"^0.27.0 || ^0.28.0" from vite@8.4.1` 与 `esbuild@"^0.25.0"` 冲突。
   - **原因**：Bun 对 `peerOptional` 版本宽松处理，而新版 `npm` 默认将其视为严格冲突阻断安装。
   - **解法**：在仓库根目录添加 `.npmrc` 并写入 `legacy-peer-deps=true`，同时在 GitHub 工作流安装命令中显式携带 `--legacy-peer-deps`，确保在任意托管平台执行 `npm install` 都能稳定通过。

---

## 七、免责与版权说明

本项目的章节分类体系、法规沿革归组与解读说明均为人工整理成果，仅供学习交流与合规检索辅助使用；正式业务引用与监管依据请以国家药品监督管理局（NMPA）、国家药监局药审中心（CDE）等官方发布文本为准。
