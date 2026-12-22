import rss from '@astrojs/rss';
import { getIssues } from '../lib/issues';

export async function GET(context: { site: URL }) {
  const issues = await getIssues();
  return rss({
    title: 'Wonderland',
    description: '跨域灵感期刊',
    site: context.site ?? 'https://wonderland.pbeta.dev',
    items: issues.map((issue) => ({
      title: `第 ${issue.no} 期 · ${issue.highlightShort || issue.date}`,
      description: [
        issue.highlight || '',
        ...issue.groups.map((group) => `${group.a.name} × ${group.b.name}：${group.constraint}`),
      ].filter(Boolean).join('\n'),
      link: `/days/${issue.slug}/`,
      pubDate: new Date(`${issue.date}T00:00:00Z`),
    })),
  });
}
