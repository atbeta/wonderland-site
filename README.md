# Wonderland Site

[wonderland.pbeta.dev](https://wonderland.pbeta.dev) —— 跨域灵感期刊的发布站。每天把两个陌生的领域撞在一起，引入一项约束命题，记录碰撞出的「火花卡片」。

Astro 4 静态站，部署于 Vercel。

## 命令

```bash
pnpm install
pnpm dev            # 本地开发（默认 4321）
pnpm build          # 生产构建 → dist/，随后跑 Pagefind
pnpm preview        # 预览构建产物
pnpm audit:content  # 内容审计，不接入 build
pnpm sync:archive   # 从 wonderland workspace 同步最新日志到 days/
```

## 内容协议

内容不在本仓库编辑。`days/YYYY-MM-DD.md` 由 `scripts/sync-archive.sh` 从 `~/.openclaw/workspace/wonderland/archive/` 同步而来——那边是唯一事实源。同步会全量覆盖 `days/` 并删除已下架的期数。

每篇日志带 `wonderland-archive/v1` frontmatter。结构化字段以 frontmatter 为准；正文用来补充连接点、出处、画面、亮点、回顾和推荐。

页面只能通过 `src/lib/issues.ts` 取数据，不要在页面里直接解析 `entry.body`。

## 渲染管道

`astro.config.mjs` 挂载：

- `remark-day-structure.mjs` —— 去掉重复的本期约束和速览，保留前言里的亮点/回顾，截断元数据
- `remark-spark-meta.mjs` —— 字段段落 → 标本签元数据；评分保留小数；画面和出处不再折叠隐藏
- `rehype-spark-card.mjs` —— 把卡片包进 `<section class="spark-card">`
- `rehype-day-headings.mjs` —— 构建期生成章节锚点、馆藏编号、采集地和领域链接

共享解析在 `src/lib/spark-fields.mjs`。

## 部署

`scripts/deploy.sh`（cron 调用）：sync archive → install → build → `vercel deploy --prod`。需要 `VERCEL_TOKEN`。也可以 push 到 main 让 Vercel 自动构建。

## 设计系统：珍奇柜 / Wunderkammer

默认浅色，跟随系统；深色是「夜间馆」。localStorage 键仍是 `wonderland-theme`。全局 token 在 `src/styles/global.css`：

- 纸色 `#F3EFE6` / 夜间 `#14130F`，唯一强调色是朱砂 `--seal`
- 字体自托管：Noto Serif SC 分片、Newsreader、IBM Plex Mono；UI 用系统无衬线
- 共享组件：`CollisionSeal`、`IssueCover`、`SparkRow`、`FamilyBar`、`SiteHeader`、`SiteFooter`
- 领域规范化在 `src/data/fields.ts`，族色在 `src/data/families.ts`
