# 字体再生成

开发期执行一次，产物提交进仓库。不要把这些命令放进 `pnpm build`。

## 源文件

- Noto Serif SC Regular / Bold：Noto CJK Subset OTF SC
- Newsreader 可变字体（含 opsz）
- IBM Plex Mono Regular / Medium

## 命令

```bash
# 1. 安装开发依赖（仅本机生成时需要）
pnpm install

# 2. 切分中文宋体
pnpm exec cn-font-split run -i ./NotoSerifSC-Regular.otf -o public/fonts/noto-serif-sc/400 \
  --css.fontFamily "Noto Serif SC" --css.fontWeight 400 --css.fontDisplay swap --targetType woff2
pnpm exec cn-font-split run -i ./NotoSerifSC-Bold.otf -o public/fonts/noto-serif-sc/700 \
  --css.fontFamily "Noto Serif SC" --css.fontWeight 700 --css.fontDisplay swap --targetType woff2

# 3. 把 result.css 里的相对路径改成 /fonts/noto-serif-sc/<weight>/，写入 src/styles/fonts.css
#    同时保留 Newsreader 与 IBM Plex Mono 的 @font-face。

# 4. 拉丁字体转 woff2（fontTools）
python3 -c "from fontTools.ttLib import TTFont; f=TTFont('Newsreader.ttf'); f.flavor='woff2'; f.save('public/fonts/newsreader/Newsreader-Variable.woff2')"
```

`src/styles/fonts.css` 是站点实际引用的声明文件。`public/fonts/noto-serif-sc/*/result.css` 是切分器原始输出，便于对照。
