import type { APIRoute } from 'astro';
import { getIssues } from '../lib/issues';

export const GET: APIRoute = async () => {
  const issues = await getIssues();
  const sparks = issues.flatMap((issue) =>
    issue.sparks.map((spark) => {
      const group = issue.groups.find((item) => item.id === spark.groupId) || issue.groups[0];
      return {
        catalog: spark.catalog,
        title: spark.title,
        issue: issue.slug,
        n: spark.n,
        family: spark.family,
        fields: [group?.a.name, group?.b.name].filter(Boolean),
        shorts: [group?.a.short, group?.b.short].filter(Boolean),
        lede: (spark.lede || '').slice(0, 140),
        image: spark.image,
      };
    })
  );
  return new Response(JSON.stringify(sparks), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
