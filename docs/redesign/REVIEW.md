# 珍奇柜改版验收记录

日期：2026-12-23  
分支：`redesign/wunderkammer`  
基线：`origin/master` @ `0d65064`（尚未合入 master）

## 构建

- `pnpm build` 通过，约 5 秒（含 Pagefind）
- `pnpm audit:content` 退出码 0
- 期级亮点 64/74，回顾 47/74，推荐 74/74，卡片正文 699/699，未登记领域 0

## 已完成

- WS0 数据层、内容解析、审计脚本、`/debug/issues.json`
- WS1 视觉 token、自托管字体、页眉页脚、共享组件、`/styleguide/`
- WS2 文章页标本签、构建期锚点、亮点/回顾/推荐
- WS3 首页封面与 `/issues/`
- WS4 `/fields/` 与领域详情；网络图两次构建 SVG 哈希一致
- WS5 Pagefind 搜索、`/sparks/`、随机抽一枚
- WS6 关于页改版式，原文案保留
- WS7 RSS、sitemap、canonical / Open Graph

## 取舍

- 远程缩略图未走 `getImage()`：本机全量构建仍约 5 秒，但 190 张原图下载会把 Vercel 构建时间变得不可预期。当前回退为原图 + `loading="lazy"` + `decoding="async"` + 显式宽高。文章页大图保留原图，并用 `aspect-ratio` 限制布局偏移。
- `package.json` 仍在 build 前清理 `.astro` / `node_modules/.astro`。`fbecaed` 说明这是为了避免 content layer 缓存导致构建读到旧内容。
- `@astrojs/sitemap` 钉在 `3.2.1`，因为 `3.7.x` 与 Astro 4.16 不兼容。
- 默认分享图目前是 `public/og-default.svg`。

## 未做

- 未合入 `master`，等确认后再合并。合并需避开 04:00–05:30。
- Lighthouse 分数未在本机跑完。
- 未推送远程。
