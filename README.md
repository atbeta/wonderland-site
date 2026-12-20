# Wonderland Site

[wonderland.pbeta.dev](https://wonderland.pbeta.dev) —— 跨域灵感日志的发布站。每天把两个陌生的领域撞在一起，引入一项约束命题，记录碰撞出的「火花卡片」。

Astro 4 静态站，部署于 Vercel。

## 命令

```bash
pnpm install
pnpm dev            # 本地开发（默认 4321）
pnpm build          # 生产构建 → dist/
pnpm preview        # 预览构建产物
pnpm sync:archive   # 从 wonderland workspace 同步最新日志到 days/
```

## 内容协议

内容不在本仓库编辑。`days/YYYY-MM-DD.md` 由 `scripts/sync-archive.sh` 从 `~/.openclaw/workspace/wonderland/archive/` 同步而来——那边是唯一事实源。同步会全量覆盖 `days/` 并删除已下架的期数。

每篇日志是无 frontmatter 的 Markdown，结构约定：

- `# Wonderland — YYYY-MM-DD` —— 期标题（可带 `(run N)`）
- `## 组合 N：领域A × 领域B + 约束` —— 碰撞分组
- `### 💥 #N — 标题` —— 火花卡片，后跟 `**碰撞** / **连接点** / **锚点** / **族** / **惊讶度|具体度|可行动度** / **如果要做** / **状态** / **画面**` 字段段落

渲染管道（`astro.config.mjs` 挂载，解析逻辑不要动）：

- `remark-spark-meta.mjs` —— 字段段落 → `<dl class="spark-meta">`，评分 → 进度条
- `rehype-spark-card.mjs` —— `h3 💥` + 相邻 dl → `<section class="spark-card">`

这两个插件输出的 DOM class 是样式锚点，视觉层可以随意重设计。

## 部署

`scripts/deploy.sh`（cron 调用）：sync archive → install → build → `vercel deploy --prod`。需要 `VERCEL_TOKEN`。也可以 push 到 main 让 Vercel 自动构建。

## 设计系统：思维碰撞观测站 / Collision Observatory

dark-first 双主题（`data-theme` + localStorage `wonderland-theme`，默认暗色）。全局 token、导航、背景与页脚样式位于 `src/styles/global.css`：

- 暗色基底 `#080B0A`，以荧光黄绿 `#CEFA67` 表示火花信号，以青色 `#77E4D0` 标记连接与证据；亮色为纸白与深墨绿
- 字体：英文与数字 Space Grotesk，正文 Noto Sans SC，标题 Noto Serif SC，坐标与元数据 IBM Plex Mono
- 视觉语言来自观测仪器：坐标网格、交叉轨道、信号刻度和实验编号；最新一期的真实领域与约束直接进入首页轨道图
- 首页按「最新观测 → 碰撞坐标 → 视觉显影 → 时间索引」组织；文章页使用粘性碰撞目录，评分只保留意外与可行动度
- 滚动显现用 `data-reveal` + `--rd` 阶梯延迟；轨道动画与显现均遵循 `prefers-reduced-motion`
