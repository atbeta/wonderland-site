# Wonderland 改版实施计划：珍奇柜（Wunderkammer）

> 分支：`redesign/wunderkammer`（集成分支）· 基线：`origin/master` @ `0d65064`（2026-12-21，74 期）
> 本文是给执行 Agent 的唯一依据。遇到本文没覆盖的取舍，按「§1 设计原则」判断；仍拿不准就在 PR 描述里写清楚假设，不要停工。

---

## 0. 背景与目标

现站是「思维碰撞观测站」：暗色 + 荧光黄绿 + 等宽坐标的仪器 HUD 风格。改版目标：

1. **换气质**：从“科技产品落地页”换成“跨域博物志期刊”。Wonderland ↔ Wunderkammer（珍奇柜），每期是一只抽屉，每枚火花是一张**标本签**。
2. **首页是本期封面**，不是营销 hero：首屏就要看到本期内容。
3. **把被藏掉的内容放出来**：本期亮点 / 本期回顾 / 速览中的编辑推荐 / 「画面」描述 / 具体度评分。
4. **新增按领域浏览**：领域索引、领域详情页、全部火花列表、站内搜索、火花级随机抽取。
5. **修掉已知问题**：评分小数被截断、首页同图出现两次、标题结构依赖客户端 JS 改写、缩略图加载 1.5 MB 原图、Google Fonts 在国内不可用。

### 0.1 内容现状（数据来自 `days/` 全量统计，执行时请用 §4.4 审计脚本复核）

| 指标 | 数值 |
|---|---|
| 期数 | 74（2026-07-30 起，约隔天一期） |
| 火花卡片 | ~690，其中有图 ~190（≈27%） |
| 碰撞组 | ~215；组 id 有 `A/B/C` 与 `1/2/3` 两种写法，另有 1 个 `null` |
| 领域（规范化前） | 66 个名字，含别名/简称（见 §4.2） |
| 族 | 同构 265 · 文化隐喻 151 · 方法论 138 · 装置/原型 122 · 声化 12 |
| 意外度 | 7.0–9.0，92% ≥ 8.0（进度条无区分度） |
| 图片 | 全部在 `imghost.pbeta.me`，PNG 1536×1024，约 1.5 MB/张，不支持尺寸参数 |

### 0.2 当前被丢失/隐藏的内容（必须在改版后可见）

| 内容 | 现状 | 原因 |
|---|---|---|
| 本期亮点 | 不可见 | 在开头「本期约束」引用块中的被整块删除；多数旧期在 `## 元数据` 中，整节被截断 |
| 本期回顾 | 不可见 | 同上 |
| 可动手候选 / 值得写长文 | 折叠在「速览」里 | `remark-day-structure.mjs` 折叠 |
| 「画面」描述 | 完全隐藏 | CSS `.spark-fold:not(:has(.spark-refs)) { display:none }` |
| 具体度 | 隐藏 | 文章页脚本过滤 `具体` |
| 评分小数 | 8.5 显示为 8 | `remark-spark-meta.mjs` 正则 `(\d+)` |

### 0.3 亮点/回顾在源文件中的位置（解析必须全部兼容）

逐期分类统计（74 期）：

- 只在 `## 元数据` 列表里：`- 本期亮点: …`（约 30 期）；有时写成 `- 本期亮点 / 本期回顾: …` 合并一条
- 元数据 + 各组各有一段组级 `> 本期亮点: …` 引用（约 21 期）
- 只有组级引用（约 9 期）
- 在开头引用块里，和「本期约束」同块（约 3 期，最新格式）
- 完全没有（10 期，2026-07-30 ~ 2026-08-21 的早期格式）
- 亮点长度：中位 128 字，P90 约 620 字，最长约 1000 字。**不能直接当标题用**，见 §4.1 `highlightShort` 规则。

---

## 1. 设计原则（冲突时按顺序取舍）

1. **内容零丢失**：除下列明确删除项外，源文件中每一段读者内容都必须在站上可见（允许折叠，不允许 `display:none`）。
   - 明确删除：卡片的「碰撞」字段（与组标题重复）、「状态」字段（全站恒为“火花”）、`## 元数据` 中的「搜索查询」和「族分布」文字（族分布改为由 frontmatter 计算的图形）、`## 火花板` 空标题、开头引用块中的「本期约束」行（与组标题重复）。
2. **每条信息在一页里只出现一次**：同一张图、同一条约束句不在同一页重复。
3. **先内容后装饰**：去掉一切没有数据含义的装饰（假坐标、旋转轨道、网格噪点背景、渐显动画）。
4. **不依赖客户端 JS 完成排版**：标题结构、编号、锚点 id 全部在构建期生成；JS 只用于增强（放大图、目录高亮、阅读进度、搜索、随机抽取、筛选）。
5. **向后兼容**：`/days/<date>/`、`#spark-N`、`#collision-N` 链接保持不变；不新增 frontmatter 必填字段（每晚的归档不会因为改版而构建失败）。

---

## 2. 视觉系统规格

### 2.1 色彩 Token

默认**浅色**；无本地存储偏好时跟随 `prefers-color-scheme`。localStorage 键沿用 `wonderland-theme`。

| Token | 浅色（纸） | 深色（夜间馆） | 用途 |
|---|---|---|---|
| `--paper` | `#F3EFE6` | `#14130F` | 页面底 |
| `--paper-2` | `#EAE4D6` | `#1C1A15` | 内嵌底、待显影图版 |
| `--card` | `#FBF8F1` | `#1A1814` | 标本签底 |
| `--ink` | `#1C1B18` | `#ECE6D8` | 正文 |
| `--ink-2` | `#4A463F` | `#B5AD9C` | 次要文字 |
| `--ink-3` | `#6B655A` | `#8F8878` | 元信息（必须 ≥ 4.5:1，实施时用工具验证，不达标就加深） |
| `--rule` | `#D8D0BF` | `#2E2A22` | 细线 |
| `--rule-strong` | `#B5AA94` | `#4A4436` | 强线、图版双线框 |
| `--seal` | `#B8321F` | `#E0563C` | 朱砂：碰撞印、编号、当前位置。**全站唯一强调色** |
| `--seal-soft` | `rgb(184 50 31 / .08)` | `rgb(224 86 60 / .12)` | 强调底 |

族色（只用于族标签的圆点/细条和族分布图，不用于大面积）：

| 族 | 浅色 | 深色 |
|---|---|---|
| 同构 | `#2F4A7A` 靛 | `#7F9BD1` |
| 方法论 | `#3E5E45` 墨绿 | `#8DB596` |
| 文化隐喻 | `#9A6A2F` 赭 | `#D3A766` |
| 装置/原型 | `#6B4A7A` 茄紫 | `#B395C4` |
| 声化 | `#2F6F6F` 青 | `#7FC2C2` |
| 未知/其他 | `--ink-3` | `--ink-3` |

族名到颜色的映射放在 `src/data/families.ts`，未知族名一律走「其他」，不要报错。

### 2.2 字体

| 角色 | 字体 | 字重 | 说明 |
|---|---|---|---|
| 中文标题 / 连接点正文 | Noto Serif SC（思源宋体） | 400、700 | **自托管**，用 `cn-font-split` 切成 unicode-range 分片 |
| 「画面」描述 | 楷体栈：`"Kaiti SC","STKaiti","KaiTi","Noto Serif SC",serif` | 400 | 系统字体，不下载 |
| 拉丁文 / 数字 | Newsreader（可变字体，含 opsz） | 400–700 | 自托管 woff2；正文里用 `oldstyle-nums`，表格和统计用 `lining-nums tabular-nums` |
| UI 文字 | 系统无衬线：`-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif` | 400、500、600 | 不下载 |
| 馆藏编号 | IBM Plex Mono | 400、500 | 自托管，只用于编号和 DOI 等标识符 |

- 移除 `fonts.googleapis.com` 的全部引用。
- 字体文件放在 `public/fonts/`，在 `src/styles/fonts.css` 声明 `@font-face`，统一用 `font-display: swap`。
- `cn-font-split` 只在开发期运行一次，产物提交进仓库；不要放进 `pnpm build`。在 `scripts/fonts/README.md` 写明重新生成的命令。

### 2.3 字号与版式

| 角色 | 规格 |
|---|---|
| 封面大标题（本期亮点短句） | 宋 700，`clamp(1.9rem, 4.2vw, 3.4rem)`，行高 1.35，最多 3 行 |
| 期号日期大字 | Newsreader 400，`clamp(3rem, 8vw, 6rem)`，行高 1 |
| 章标题（组合） | 宋 700，`clamp(1.5rem, 2.6vw, 2rem)` |
| 火花标题 | 宋 700，`clamp(1.3rem, 2vw, 1.65rem)`，行高 1.5 |
| 连接点正文 | 宋 400，`1.0625rem`，行高 1.95 |
| 普通正文 | 无衬线 `1rem`，行高 1.85 |
| 元信息 | `0.8125rem` |
| 编号 | Plex Mono `0.75rem`，字距 `0.06em` |
| 最小字号 | 12px，不得更小 |

- 中文阅读宽度 36–40 字（约 `38em` 以内）。
- 容器最大宽度 1200px，左右留白 `clamp(1rem, 4vw, 2.5rem)`。
- 间距只用 4 的倍数：4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96。
- 圆角：标本签 2px，其余 0。不用阴影，层级靠细线和底色区分。

### 2.4 动效

- 删除：轨道旋转、`site-field` 网格/光晕/噪点、`data-reveal` 渐显及其脚本、主题切换时的全局过渡。
- 保留：hover 色彩/位移过渡（≤ 200ms）、图片放大对话框、阅读进度条（2px，`--seal`）。
- 全部动效遵循 `prefers-reduced-motion`。

---

## 3. 组件规格

所有共享组件放在 `src/components/`，**归属 WS1**。页面 Agent 需要新组件时放 `src/components/<页面名>/`，不要改共享组件，有需要就在 PR 里提出来。

### 3.1 `CollisionSeal.astro`（碰撞印，全站唯一标志元素）

- Props：`a: Field`、`b: Field`、`groupId?: string`、`size: 'xs'|'sm'|'md'|'lg'`（24 / 40 / 72 / 120 px）、`href?: string`。
- 外形：正方形，1.5px `--seal` 边框（`lg` 用 2px），透明底，文字为 `--seal` 色宋体 700。
- 内容：上半是 A 的简称，下半是 B 的简称，中间一条 0.5px 横线，横线中点叠一个小号 `×`；`groupId` 放在右上角外侧（Plex Mono，`--ink-3`）。
- 简称取自 `fields.ts` 的 `short` 字段（2–4 字）。`xs`/`sm` 尺寸只显示每个领域的首字（例如「活 / 进」）。
- 无障碍：`role="img"`，`aria-label="活字印刷与金属活字 × 进化生物学与遗传学"`；有 `href` 时外层是 `<a>`。
- 不使用图片或噪点纹理；可选 `rotate(-1.5deg)`，仅 `lg` 尺寸使用。
- 在 `/styleguide/` 展示 4 个尺寸 × 3 组真实数据，以及最长领域名的情况。

### 3.2 标本签（文章页 `.spark-card`）

DOM 由 Markdown 管道生成（见 WS2），样式写在文章页全局样式里。从上到下：

1. **签头条**：左边馆藏编号 `WL-20261219-01`（Plex Mono，`--seal`）；中间族标签（族色圆点 + 族名）；右边评分文字 `意外 8.5 · 具体 9 · 可行 8`（`--ink-3`，`tabular-nums`）。**不用进度条。**
2. **标题**：宋 700。右侧 hover 时出现 `#` 锚点链接。
3. **采集地**：`采自 活字印刷与金属活字 × 进化生物学与遗传学`（`0.8125rem`，`--ink-2`）。
4. **图版**：
   - 有图：原图，`aspect-ratio: 3/2`、`object-fit: contain`、`--paper-2` 底，点击放大；图下用楷体显示「画面」描述，前缀 `图版 ·`。
   - **无图（约 73% 的卡）：「待显影图版」**，3:2 比例、最大高度 240px（手机 200px），`--paper-2` 底加双线框（外框 1px `--rule-strong`，内缩 6px 再画 0.5px 框）；居中用楷体排「画面」描述（最多 5 行，溢出渐隐，点击展开全文）；左上角小标签 `图版 · 待显影`。
   - 没有「画面」字段：不渲染图版。
5. **连接点**：宋 400 正文。
6. **如果要做**：左侧 2px `--seal` 竖线，`--seal-soft` 底，标签「如果要做」。
7. **出处（锚点）**：
   - 视口 ≥ 1200px：放在右侧边注栏，与卡片顶部对齐，编号 `01 02 03`，`0.8125rem`。
   - < 1200px：放在卡片底部，标题「出处」，**默认展开**；超过 4 条时只显示前 3 条，加「展开全部 N 条」。
   - DOI / arXiv / PMID 等标识符保持现有可点击 chip 的逻辑。

### 3.3 `IssueCover.astro`（往期封面卡）

- 内容：期号（`第 73 期`，按日期升序编号）；日期（Newsreader 大数字 `12.19` + 小号 `2026`）；`highlightShort`（宋 700，最多 3 行），没有亮点时退回意外度最高的火花标题；三枚 `sm` 碰撞印并排；底部一行 `10 火花 · 3 图版`。
- 可选缩略图：用该期第一张图的 480w 版本（见 WS7），放在卡片右侧 96×64；手机上隐藏。
- 整卡可点击，hover 时边框变 `--rule-strong`、期号变 `--seal`。

### 3.4 `SparkRow.astro`（火花行）

- 一行：`xs` 碰撞印 · 编号 `#05` · 标题（宋）· 族标签 · 意外度数字 · 可选徽标「可动手」「值得长文」。
- 用于首页本期目录、领域详情页、`/sparks/` 列表。

### 3.5 其它

- `FamilyBar.astro`：横向堆叠条，按族计数分段着色，下面是图例；用于文章页头和领域详情页。
- `SiteHeader` / `SiteFooter`：页眉只放文字标志 `Wonderland` + 小字「跨域灵感期刊」，导航为 `本期 · 往期 · 领域 · 火花 · 关于`，右侧依次是搜索（⌘K）、随机抽一枚、主题切换。页脚放全站统计（`74 期 · 690 火花 · 60+ 领域`）、RSS、源码链接。手机上导航收进一个 `<details>` 菜单，不引入 JS 框架。

---

## 4. 数据层（WS0，所有页面的契约）

### 4.1 `src/lib/issues.ts`

页面**只能**通过这个模块取数据，不要在页面里直接解析 `entry.body`。

```ts
export interface Field { name: string; slug: string; short: string; count: number }
export interface Group {
  id: string;            // 'A' | 'B' | '1' …；null 归一成 '?'
  index: number;         // 1-based，对应 #collision-N
  a: Field; b: Field;
  constraint: string;
  notes: string[];       // 组级引用：连接点分析 / 锚点网络 / 组级本期亮点（原文，保留 Markdown）
}
export interface Spark {
  n: number;             // 对应 #spark-N
  catalog: string;       // 'WL-20261219-01'
  title: string;
  groupId: string | null;
  family: string | null;
  scores: { surprise?: number; concreteness?: number; actionability?: number };
  image: string | null;
  lede?: string;         // 连接点
  todo?: string;         // 如果要做
  refs: string[];        // 锚点，已按现有 splitRefs 规则切分
  visual?: string;       // 画面描述（不含图片 Markdown）
  picks: ('hands-on' | 'longform')[];
}
export interface Issue {
  slug: string;          // '2026-12-19'
  date: string;
  no: number;            // 期号，按日期升序从 1 开始
  groups: Group[];
  sparks: Spark[];
  highlight?: string;    // 全文
  highlightShort?: string;
  review?: string;
  picks: { handsOn: PickRef[]; longform: PickRef[] };  // PickRef = { n: number; text: string }
  extraBrief: string[];  // 速览里没识别出的条目，原样保留
  familyCounts: Record<string, number>;
  imageCount: number;
}
export function getIssues(): Promise<Issue[]>;   // 按日期倒序，带进程内缓存
export function getIssue(slug: string): Promise<Issue | undefined>;
export function getFields(): Promise<FieldDetail[]>;   // 带碰撞对象和出现记录
export function getSiteStats(): Promise<{ issues: number; sparks: number; fields: number; images: number }>;
```

解析规则：

- **结构化字段一律以 frontmatter 为准**（`groups`、`cards`、`title`、`family`、`surprise`、`image`），正文只用来补充 frontmatter 没有的内容（lede / todo / refs / visual / 具体度 / 可行动度 / 亮点 / 回顾 / 推荐）。
- **亮点 `highlight`**，按顺序取第一个命中的：① 开头引用块里的 `本期亮点:`；② `## 元数据` 或 `## 速览` 列表里的 `- 本期亮点:`；③ 合并写法 `- 本期亮点 / 本期回顾:`，按 `。` 切分，前半归亮点、后半归回顾；④ 都没有就留空。组级 `> 本期亮点:` **不算**本期亮点，归入对应 `Group.notes`。
- **`highlightShort`**：在 `highlight` 中取第一个 `。！？；——` 之前的句子；超过 60 字时在 60 字内最后一个 `，、：` 处截断，再加 `…`；短于 12 字时再接下一句。
- **回顾 `review`**：同上，关键词为 `本期回顾`。
- **推荐 `picks`**：解析 `- 可动手候选:` 和 `- 值得写长文:`，按 ` / ` 切分，每项用 `#(\d+)` 取编号，`text` 保留原文（原文可能和卡片标题不同，例如「#2 给你的项目写一份「原件失效程序」」）。同时把标记回填到对应 `Spark.picks`。
- **卡片正文**：按 `### 💥 #N — 标题` 切块，复用 `remark-spark-meta.mjs` 里的字段键和 `splitRefs`。**把纯函数抽到 `src/lib/spark-fields.mjs`，remark 插件和 lib 共用同一份实现**，不要复制粘贴。
- **评分**：`(\d+(?:\.\d+)?)`，保留一位小数。
- 解析失败不能抛异常导致构建失败：缺字段就留空，并在审计脚本里报告。

### 4.2 `src/data/fields.ts`（领域规范化）

- 列出全部规范领域：`{ name, slug, short, aliases: string[] }`。
- 已知别名（审计脚本会找出其余的）：`编译器`→`编译器与编程语言设计`；`分子自组装与 DNA 纳米计算`→`分子自组装与DNA纳米计算`；`纯数学`、`纯数学（代数/拓扑/范畴论）`→合并为一个；`进化生物学`→`进化生物学与遗传学`；`海洋学`→`海洋学与洋流动力学`；`城市规划`→`城市规划与交通流`；`古生物学`→`古生物学与化石记录`；`量子场论`→`量子场论与基础物理`；`音乐理论`→`音乐理论与声音设计`；`形式化方法`→`形式化方法与定理证明`；`保险精算`→`保险精算与尾部风险定价`；`行星地质学`→`行星地质学与天体化学`；`叙事学`→`叙事学与文学结构`。
- **`slug` 直接用规范中文名**（URL 由 Astro 编码），不要用拼音。
- `short`：2–4 字，人工可读，例如 `编译器`、`密码学`、`活字`、`种子库`。由 Agent 先生成，PR 里列出全表供人审阅。
- 未登记的新领域（以后每晚的新期可能出现）：`slug = name`，`short = name 中 '与' 之前的部分，截到 4 字`，构建不能失败；审计脚本输出警告。

### 4.3 `src/data/families.ts`

族名 → `{ label, color 浅/深, order }`，未知族名走 `other`。

### 4.4 `scripts/audit-content.mjs`（`pnpm audit:content`）

不依赖 Astro 运行时，直接读 `days/*.md`，输出：

- 每期：组数、卡数、frontmatter 卡数与正文卡块是否一一对应、有 lede/todo/refs/visual 的卡数、亮点/回顾/推荐有没有解析到。
- 汇总：期级亮点覆盖（基线约 55/74；只有组级亮点的期不计入）、回顾覆盖（基线约 45/74）、推荐覆盖（预期 74/74）、卡片正文匹配（预期 100%）、未登记领域列表、未知族列表。
- 退出码：卡片正文匹配率 < 100% 或出现未知字段键时返回 1（供 CI/人工检查用，**不接入 `pnpm build`**，免得每晚构建因为一期格式漂移而挂掉）。

---

## 5. 工作流拆分

### 5.0 协作规则（所有 Agent 必读）

- **不要编辑 `days/*.md`**：它们每晚由 `scripts/sync-archive.sh` 整目录覆盖，改了会丢。
- **不要升级 Astro**（停在 4.16.x），不要引入 React/Vue/Svelte。允许新增的依赖：`pagefind`、`@astrojs/rss`、`@astrojs/sitemap`、`d3-force`（仅构建期使用）、`cn-font-split`（仅开发期使用）。其他依赖要在 PR 里说明理由。
- **分支**：集成分支 `redesign/wunderkammer`；每个工作流开 `redesign/ws<N>-<name>`，从集成分支切出，用 `git worktree` 各自独立工作，完成后提 PR 合回集成分支。
- **文件归属**（避免冲突）：

  | 文件 | 归属 |
  |---|---|
  | `src/styles/*`、`src/layouts/*`、`src/components/*.astro`（顶层共享组件）、`public/fonts/*` | WS1 |
  | `src/lib/*`、`src/data/*`、`scripts/audit-content.mjs`、`remark-*.mjs` | WS0 |
  | `rehype-*.mjs`、`src/pages/days/*` | WS2 |
  | `src/pages/index.astro`、`src/pages/issues/*` | WS3 |
  | `src/pages/fields/*` | WS4 |
  | `src/pages/sparks/*`、`src/pages/sparks.json.ts`、搜索与随机抽取脚本 | WS5 |
  | `src/pages/about.astro` | WS6 |
  | `astro.config.mjs`、`package.json` | 谁需要谁改，PR 里单独列出改动；合并冲突由后合并的一方解决 |

- **每晚自动推送**：另一台机器的 cron 约在 04:30（UTC+8）往 `master` 推送 `days/` 的新文件。集成分支合回 `master` 前要先 rebase 到最新 `master`（预期只有 `days/` 变动，没有冲突），并**避开 04:00–05:30** 合并。
- **远程仓库**：本仓库继续用 GitHub `atbeta/wonderland-site`（Vercel Git 集成和 nightly cron 都依赖它），本次改版不迁移到 Forgejo。推送分支会自动生成 Vercel Preview，评审都用 Preview URL。
- **每个 PR 必须附**：`pnpm build` 通过的截图或日志；§6.2 列表中与本工作流相关页面的 1440×900 与 390×844 截图（浅色 + 深色）；自查本工作流的验收清单。

### 5.1 阶段与依赖

```
阶段 A（并行）  WS0 数据层 ─────┐
               WS1 设计系统 ───┤
                              ▼
阶段 B（并行）  WS2 文章页   WS3 首页/往期   WS4 领域   WS6 关于
                  │
                  ▼
阶段 C（并行）  WS5 搜索/火花/随机     WS7 性能/SEO/RSS
                              ▼
阶段 D         WS8 集成验收与上线（单 Agent）
```

建议投入：阶段 A 2 个 Agent，阶段 B 4 个，阶段 C 2 个，阶段 D 1 个。规模：S ≈ 半天，M ≈ 1 天，L ≈ 2 天（按 Agent 工作量估）。

---

### WS0 数据层与内容修复（M，阶段 A，阻塞 B/C）

1. 新建 `src/lib/spark-fields.mjs`：从 `remark-spark-meta.mjs` 中抽出 `META_KEYS`、`splitRefs`、`renderRef`、字段切分等纯函数；remark 插件改为 import 它。**行为不变**（除第 2 条）。
2. 评分修复：正则改为 `(\d+(?:\.\d+)?)`；`spark-scores` 输出改成结构化 HTML（`<span class="score" data-key="surprise"><span class="score-label">意外</span><strong>8.5</strong></span>`），从而删掉文章页里的客户端评分改写脚本（交给 WS2 删）。
3. 「画面」：输出改为 `<div class="spark-visual" data-has-image="true|false"><p>…</p></div>`，**不再放进 `spark-fold`**；图片仍输出为 `p.spark-figure`。
4. 锚点：`details.spark-fold` 改为 `<div class="spark-refs-block"><h4>出处</h4><ol class="spark-refs">…</ol></div>`（展开/折叠交给 WS2 的 CSS/JS 处理）。
5. `remark-day-structure.mjs`：
   - 开头引用块：只删除「本期约束」所在行和紧随的组合清单行（`> 组合 1: …`），其余行保留并包进 `<div class="issue-preface">`；亮点/回顾行加 `data-kind="highlight|review"`，页面可据此隐藏重复（因为页头已经从 lib 渲染了亮点）。**注意：隐藏的前提是 lib 已经在页头渲染了同一段内容，否则不能隐藏。**
   - `## 速览`：整节删除（亮点/回顾/推荐/组合/Top3 已由 lib 结构化渲染；无法识别的条目进 `Issue.extraBrief`，由页面渲染）。
   - `## 元数据`：仍然截断。
6. 实现 `src/lib/issues.ts`、`src/data/fields.ts`、`src/data/families.ts`（按 §4）。
7. 实现 `scripts/audit-content.mjs`，在 `package.json` 加 `"audit:content"`；结果贴进 PR。
8. 在 `src/pages/debug/issues.json.ts` 输出 `getIssues()` 的完整 JSON，方便其他 Agent 查看数据（注意 Astro 会忽略 `_` 开头的页面目录，所以不能叫 `_debug`）。生产构建中也会生成，但不链接，并从 sitemap 排除。

**验收**：`pnpm build` 通过；审计脚本显示卡片正文 100% 匹配、期级亮点 ≥ 55 期、回顾 ≥ 45 期、推荐 74/74、未登记领域 0 个；用 2026-07-30、2026-08-13、2026-10-17、2026-10-23、2026-11-19、2026-12-19 六期抽查 JSON 与源文件一致。

### WS1 设计系统与骨架（M，阶段 A，阻塞 B）

1. 重写 `src/styles/global.css`：§2.1 token、reset、基础排版、`.container`、焦点样式、选区色、滚动条。删除 `site-field`、轨道、`data-reveal` 等全部旧样式。
2. 字体：按 §2.2 生成分片并自托管，新建 `src/styles/fonts.css`，删除 Google Fonts。记录字体总体积（预期首屏实际下载 < 400 KB）。
3. 改写 `BaseLayout.astro`：主题初始化脚本（存储值 → 系统偏好 → 浅色）、`theme-color` 两套值、新的页眉/页脚、skip link；删除 reveal 和 site-field。加上 `<link rel="alternate" type="application/rss+xml">` 占位（WS7 补实现）。
4. 共享组件：`CollisionSeal`、`IssueCover`、`SparkRow`、`FamilyBar`、`SiteHeader`、`SiteFooter`、`ThemeToggle`。
5. `/styleguide/` 页（`noindex`，不出现在导航里）：色板（两种主题）、字号阶梯、全部组件的真实数据示例。数据层没合并前用写死的示例数据，合并后改成 `getIssues()`。

**验收**：`/styleguide/` 两种主题截图；所有文字 token 对比度 ≥ 4.5:1（附检查结果）；页眉在 390px 宽下不换行、不溢出；无 Google Fonts 请求（看 Network 面板）；禁用 JS 后主题为浅色且排版完整。

### WS2 文章页 `/days/[id]/`（L，阶段 B）

1. 新建 `rehype-day-headings.mjs`，**构建期**完成现有客户端脚本做的事：
   - `h2` 组合标题 → `<header class="chapter" id="collision-N">`：组 id、A × B（从 frontmatter `groups[N-1]` 取，经 `fields.ts` 规范化）、约束句（只在这里出现一次）。兼容 `组合 A：`、`组合1：`、`组合 1:` 等写法。插件通过 `file.data.astro.frontmatter` 读 frontmatter，日期取不到时用文件名。
   - `h3 💥 #N — 标题` → 签头条（馆藏编号、族、评分）+ 标题 + 锚点 + 采集地；`section.spark-card` 加 `id="spark-N"`。
   - 删除 `[id].astro` 里改写 h2、h3、评分的三段客户端脚本。
2. 页头：面包屑 `往期 / 2026.12.19`；`第 N 期` + 日期大字；`highlight` 全文（超过 200 字时折叠，显示「展开」）；统计（火花 / 碰撞 / 图版）；`FamilyBar`。
3. 推荐区：两栏「可以动手」「值得写长文」，每项链接到 `#spark-N`，文字用 `PickRef.text`；`extraBrief` 不为空时，在下方用小号列表显示。
4. 章节：每章开头放 `lg` 碰撞印 + 章标题；组级引用（`Group.notes`）样式为「按语」框：`--paper-2` 底、宋体、左侧 `--rule-strong` 竖线。
5. 标本签：按 §3.2 完整实现，包括待显影图版、边注栏（≥ 1200px 时布局为 `160px 目录 | 680px 正文 | 260px 边注`）、出处在窄屏下的展开逻辑。
6. 左侧目录（≥ 1200px 时 sticky）：每组一个 `sm` 碰撞印 + 组 id，下面是该组火花的编号圆点，当前位置高亮为 `--seal`。**不放约束句。** < 1200px 时目录变成正文上方一条横向滚动的印章条。
7. 页尾：`review` 作为「编后记」（宋体，上下细线）；前后期导航用 `IssueCover`。
8. 保留：图片放大对话框（加上焦点管理和 Esc 关闭）、阅读进度条。
9. 每张卡片标注 `data-pagefind-*` 属性（约定见 WS5，先加 `data-pagefind-body` 在正文容器上）。

**验收**：§6.2 中 6 个文章页样本在两种视口、两种主题下截图；禁用 JS 时章节、编号、锚点完整；`/days/2026-12-19/#spark-5` 能直接定位；卡片字段逐项对照源文件无缺失（每个样本至少抽 2 张卡，一张有图一张无图）；原有的 `#collision-N` / `#spark-N` 链接全部可用。

### WS3 首页与往期（M，阶段 B）

1. 首页 `/`，按顺序：
   - **封面**：小字刊名行「Wonderland · 跨域灵感期刊」；`第 N 期 · 2026.12.19 周六`；`highlightShort` 作为大标题（没有时用意外度最高的火花标题）；`review` 或口号作为副标题（1–2 行）；三列碰撞：`md` 碰撞印 + A × B 全名 + 约束句（3 行截断，「约束」小标签）；一个主按钮「读本期 10 枚火花 →」。
   - **本期目录**：按组分段的 `SparkRow`，带推荐徽标；旁边放一张主图（意外度最高的有图火花）。
   - **往期**：最近 8 期 `IssueCover`（桌面两列，手机一列），下面链接「全部 N 期 →」到 `/issues/`。
   - **领域入口**：出现次数前 12 的领域，每个是 `sm` 碰撞风格的领域 chip + 次数，链接到 `/fields/`。
   - 页脚统计由 Footer 负责，首页不再放统计条。
2. `/issues/`：全部往期，按月分组；提供「封面 / 紧凑列表」两种视图切换（紧凑列表：日期 · highlightShort · 三个碰撞印 · 火花数），用 URL 参数 `?view=list` 记住选择，默认封面视图。
3. **同一张图在首页只能出现一次**（写一个简单的去重逻辑，按图片 URL）。

**验收**：390×844 视口首屏能看到期号、亮点大标题，以及至少第一组碰撞的印章和领域名；首页不出现重复图片；没有亮点的早期期数（如 2026-08-01）作为最新一期时首页依然完整（写一个临时测试：mock 最新一期为早期格式并截图，测完移除）。

### WS4 领域索引（M，阶段 B）

1. `/fields/`：
   - 碰撞网络图：**构建期**用 `d3-force` 计算布局（固定随机种子、固定迭代次数，保证每次构建结果一致），输出静态内联 SVG。节点大小对应出现次数，边表示两个领域碰撞过，边粗细对应次数。只有极小的 JS：hover 或聚焦节点时高亮邻居。
   - 网络图下方（手机上只显示这一部分）：全部领域按次数排序的列表，每项显示简称印、全名、次数、最常碰撞的 3 个领域。
2. `/fields/[slug]/`：领域名、出现次数、首次和最近出现日期；「撞过的领域」列表（带次数，链接到对应领域页）；时间线：每次出现时的日期、对方领域、约束句，以及该组的火花（`SparkRow`）；该领域相关火花的 `FamilyBar`。
3. 文章页章节标题和标本签采集地中的领域名链接到对应领域页（与 WS2 协调：WS2 输出 `<a class="field-link" href="/fields/<slug>/">`，slug 统一由 `fields.ts` 提供）。

**验收**：所有领域页都能生成，且未登记领域不会让构建失败；网络图连续两次构建产出完全一致（比较 SVG 哈希）；Lighthouse 无障碍 ≥ 95；手机端没有横向滚动。

### WS5 搜索、全部火花、随机抽取（M，阶段 C，依赖 WS2）

1. **Pagefind**：`package.json` 中 `build` 改为 `… && astro build && pagefind --site dist`；文章页正文容器加 `data-pagefind-body`；每张卡片标题作为子结果锚点（Pagefind 会根据带 id 的标题自动生成子结果，确认卡片标题元素有 id 或位于带 id 的 section 内）；`<html lang="zh-CN">` 以启用中文分词。在页眉加搜索按钮和 ⌘K / Ctrl+K 快捷键，打开一个 `<dialog>`，用 Pagefind JS API 自己渲染结果（不用 Default UI 的样式），按 §2 token 设计。
2. **`/sparks/`**：全部火花列表（`SparkRow`），支持按族、领域筛选，按日期或意外度排序；数据以 JSON island 内联（只放 `n / slug / title / family / surprise / fields / picks`，预期 < 100 KB），纯原生 JS 实现筛选，筛选条件写入 URL 参数。
3. **`/sparks.json`**（静态端点）：每张火花的 `catalog / title / issue / n / family / fields / lede 前 140 字 / image`。
4. **随机抽一枚**：页眉按钮。点击后懒加载 `/sparks.json`，用 `<dialog>` 弹出一张缩略标本签（编号、印章、标题、lede 摘要、有图则显示图），提供「再抽一枚」和「去原文 →」。代替首页现有的「随机打捞」按钮。

**验收**：搜索「字冲」「Nix」「鸟」能返回正确的期数和卡片锚点；搜索弹窗可以完全用键盘操作；`/sparks/?family=方法论&field=密码学与信息安全` 能直接打开对应筛选结果；随机弹窗在 390px 宽下完整显示；`pnpm build` 总耗时增加 < 60s。

### WS6 关于页（S，阶段 B）

- 文案**一字不改**（§1 的内容零丢失同样适用于这一页），只改版式。
- 公式「领域 A × 领域 B + 一个约束 = 思想火花」改成一张标本签的结构图解：用真实的 2026-12-19 #1 作为示例，用引线标出 采集地 / 图版 / 连接点 / 如果要做 / 出处 / 评分 各是什么。
- 方法四步改为编号列表 + 对应的小号图形（碰撞印、约束引文框、出处边注、图版），复用共享组件。
- 删除旋转符号。

### WS7 性能、SEO、订阅（M，阶段 C）

1. **图片**：
   - 首页、往期、领域、随机弹窗中的缩略图：用 Astro `getImage()` 远程处理（`image.domains: ['imghost.pbeta.me']`），生成 480w / 960w 的 webp。
   - **先测构建耗时**：约 190 张 × 1.5 MB。如果 Vercel 上构建总时间超过 4 分钟，或者每晚构建明显变慢，就回退为原图 + `loading="lazy"` + `decoding="async"` + 显式 `width/height`，并在 PR 中记录数据。注意 `package.json` 中 `build` 脚本会 `rm -rf node_modules/.astro`，这会清掉图片缓存，需要评估是否保留这一步（它最初是为了解决 content layer 缓存问题，改动前先查 git log 弄清原因）。
   - 文章页大图保留原图，加 `aspect-ratio` 防止布局偏移（CLS）。
2. **RSS**：`/rss.xml`（`@astrojs/rss`），每期一条：标题 `第 N 期 · highlightShort`（没有亮点时用日期），描述为亮点全文 + 三组碰撞，链接到文章页。
3. **Sitemap**：`@astrojs/sitemap`，排除 `/styleguide/` 和 `/debug/`。
4. **Meta**：每页 `og:title / og:description / og:image`（文章页用该期第一张图，没有图时用站点默认图；默认图由 WS1 提供一张 1200×630 的静态 PNG：碰撞印 + 刊名）；canonical 链接。
5. **预算**（Lighthouse 移动端，首页和 2026-12-19 文章页）：性能 ≥ 85，无障碍 ≥ 95，最佳实践 ≥ 95，SEO = 100，CLS < 0.05；首页传输体积 < 1.2 MB（不含文章页大图）。

### WS8 集成验收与上线（S，阶段 D，单 Agent）

1. 把集成分支 rebase 到最新 `master`，跑 `pnpm install && pnpm build && pnpm audit:content`。
2. 按 §6 全量验收，产出一份对比报告 `docs/redesign/REVIEW.md`（新旧截图对照，截图放到 drop.pbeta.me 或 PR 附件，**不提交 PNG 进仓库**）。
3. 更新 `README.md` 的「设计系统」一节，描述新的 token / 组件 / 数据层契约，以及“页面只能通过 `src/lib/issues.ts` 取数据”的规则；更新「渲染管道」一节，说明 remark/rehype 插件的新职责。
4. 推送集成分支，在 Vercel Preview 上让用户验收。**由用户确认后**再合并进 `master`，合并时间避开 04:00–05:30。
5. 上线后第二天早上检查当晚 nightly：新的一期能正常构建，审计脚本无新告警，首页封面已切换到新一期。

---

## 6. 全局验收

### 6.1 内容零丢失检查

对 §6.2 的每个样本期，逐项确认在页面上可见：

- [ ] 每张卡：标题、族、三项评分（保留小数）、连接点、如果要做、全部出处条目、画面描述、图片（如果有）
- [ ] 本期亮点、本期回顾（源文件中有的话）
- [ ] 可动手候选、值得写长文
- [ ] 组级引用（连接点分析 / 锚点网络 / 组级亮点）
- [ ] 速览中未识别的条目（`extraBrief`）
- [ ] 只删除了 §1 列出的内容

### 6.2 页面样本

| 页面 | 为什么选它 |
|---|---|
| `/` | 首页 |
| `/issues/` | 往期 |
| `/days/2026-12-19/` | 最新格式；亮点在开头引用块 |
| `/days/2026-07-30/` | 最早一期，旧格式，无亮点 |
| `/days/2026-08-13/` | 开头没有「本期约束」引用块 |
| `/days/2026-10-17/` | 超长组级亮点 |
| `/days/2026-10-23/` | 组级亮点 + 元数据亮点并存 |
| `/days/2026-11-19/` | 组 id 为数字 |
| `/fields/`、`/fields/编译器与编程语言设计/` | 领域 |
| `/sparks/`、`/about/`、`/styleguide/` | 其余页面 |

每个页面截 1440×900 和 390×844，浅色和深色各一张。

### 6.3 技术检查

- [ ] `pnpm build` 0 错误；`pnpm astro check` 0 错误
- [ ] `pnpm audit:content` 退出码为 0
- [ ] 全站无 `fonts.googleapis.com` / `fonts.gstatic.com` 请求
- [ ] 禁用 JS 后所有页面排版完整、链接可用
- [ ] `prefers-reduced-motion` 下没有动画
- [ ] 键盘可以完成：导航、搜索、随机抽取、目录跳转、图片放大与关闭
- [ ] 旧链接 `/days/<date>/`、`#spark-N`、`#collision-N` 全部可用
- [ ] Lighthouse 达到 WS7 的预算

---

## 7. 已定决策（如需改动，由用户在开工前提出）

1. 默认浅色主题，跟随系统；深色作为「夜间馆」保留。
2. 唯一强调色为朱砂 `#B8321F`，不再使用荧光黄绿与青色。
3. 「元数据」中的搜索查询不在站上展示（属于生成流程信息）。
4. 字体自托管并提交进仓库（预计增加 10–20 MB 的分片文件）；如果不希望仓库变大，可以改为托管到自有对象存储，由 WS1 在 PR 中给出两种方案的体积对比。
5. 仓库与部署链路维持 GitHub + Vercel 不变。
6. 本次改版不修改上游归档格式；未来如果上游把亮点、回顾、推荐写进 frontmatter，`src/lib/issues.ts` 应优先读取 frontmatter（预留 `highlight?` / `review?` / `picks?` 可选字段，schema 中设为 optional）。

## 8. 不在范围内

- Astro 大版本升级
- 上游归档生成流程（nightly）的任何修改
- imghost 的服务端缩图能力（如果以后支持，WS7 的图片方案可以简化）
- 评论、账号、统计分析
