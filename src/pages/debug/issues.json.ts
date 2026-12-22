import type { APIRoute } from 'astro';
import { getIssues } from '../../lib/issues';

export const GET: APIRoute = async () => {
  const issues = await getIssues();
  return new Response(JSON.stringify(issues, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
