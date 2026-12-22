import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkWonderlandSparkMeta from './remark-spark-meta.mjs';
import remarkDayStructure from './remark-day-structure.mjs';
import rehypeSparkCard from './rehype-spark-card.mjs';
import rehypeDayHeadings from './rehype-day-headings.mjs';

export default defineConfig({
  site: 'https://wonderland.pbeta.dev',
  output: 'static',
  trailingSlash: 'ignore',
  experimental: { contentLayer: true },
  image: { domains: ['imghost.pbeta.me'] },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/styleguide') && !page.includes('/debug'),
    }),
  ],
  markdown: {
    remarkPlugins: [remarkDayStructure, remarkWonderlandSparkMeta],
    rehypePlugins: [rehypeSparkCard, rehypeDayHeadings],
  },
});
