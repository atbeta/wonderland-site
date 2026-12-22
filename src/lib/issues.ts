import { getCollection } from 'astro:content';
import { resolveField, type ResolvedField } from '../data/fields';
import { assignIssueNumbers, parseIssue } from './parse-issue.mjs';

export interface Field {
  name: string;
  slug: string;
  short: string;
  count: number;
}

export interface Group {
  id: string;
  index: number;
  a: Field;
  b: Field;
  constraint: string;
  notes: string[];
}

export interface Spark {
  n: number;
  catalog: string;
  title: string;
  groupId: string | null;
  family: string | null;
  scores: { surprise?: number; concreteness?: number; actionability?: number };
  image: string | null;
  lede?: string;
  todo?: string;
  refs: string[];
  visual?: string;
  picks: ('hands-on' | 'longform')[];
}

export interface PickRef {
  n: number;
  text: string;
}

export interface Issue {
  slug: string;
  date: string;
  no: number;
  groups: Group[];
  sparks: Spark[];
  highlight?: string;
  highlightShort?: string;
  review?: string;
  picks: { handsOn: PickRef[]; longform: PickRef[] };
  extraBrief: string[];
  familyCounts: Record<string, number>;
  imageCount: number;
}

export interface FieldOccurrence {
  issue: string;
  date: string;
  groupId: string;
  groupIndex: number;
  other: Field;
  constraint: string;
  sparkNs: number[];
}

export interface FieldDetail extends Field {
  firstDate: string;
  lastDate: string;
  partners: { field: Field; count: number }[];
  occurrences: FieldOccurrence[];
}

let cache: Issue[] | null = null;

function stripAudit(issue: ReturnType<typeof parseIssue>): Issue {
  const { _audit, ...rest } = issue;
  return rest as Issue;
}

export async function getIssues(): Promise<Issue[]> {
  if (cache) return cache;
  const entries = await getCollection('days');
  const parsed = entries.map((entry) =>
    parseIssue({
      slug: entry.id.replace(/\.md$/, ''),
      data: entry.data,
      body: entry.body ?? '',
      no: 0,
    })
  );
  const numbered = assignIssueNumbers(parsed).map(stripAudit);
  const counts = new Map<string, number>();
  for (const issue of numbered) {
    for (const group of issue.groups) {
      counts.set(group.a.slug, (counts.get(group.a.slug) || 0) + 1);
      counts.set(group.b.slug, (counts.get(group.b.slug) || 0) + 1);
    }
  }
  for (const issue of numbered) {
    for (const group of issue.groups) {
      group.a.count = counts.get(group.a.slug) || 0;
      group.b.count = counts.get(group.b.slug) || 0;
    }
  }
  cache = numbered.sort((a, b) => b.date.localeCompare(a.date));
  return cache;
}

export async function getIssue(slug: string): Promise<Issue | undefined> {
  const issues = await getIssues();
  return issues.find((issue) => issue.slug === slug);
}

function fieldKey(field: ResolvedField | Field) {
  return field.slug;
}

export async function getFields(): Promise<FieldDetail[]> {
  const issues = await getIssues();
  const counts = new Map<string, number>();
  const details = new Map<string, FieldDetail>();

  const ensure = (rawName: string): FieldDetail => {
    const resolved = resolveField(rawName);
    const key = fieldKey(resolved);
    if (!details.has(key)) {
      details.set(key, {
        name: resolved.name,
        slug: resolved.slug,
        short: resolved.short,
        count: 0,
        firstDate: '',
        lastDate: '',
        partners: [],
        occurrences: [],
      });
    }
    return details.get(key)!;
  };

  for (const issue of [...issues].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const group of issue.groups) {
      const left = ensure(group.a.name);
      const right = ensure(group.b.name);
      counts.set(left.slug, (counts.get(left.slug) || 0) + 1);
      counts.set(right.slug, (counts.get(right.slug) || 0) + 1);
      const sparkNs = issue.sparks.filter((spark) => spark.groupId === group.id).map((spark) => spark.n);
      left.occurrences.push({
        issue: issue.slug,
        date: issue.date,
        groupId: group.id,
        groupIndex: group.index,
        other: { ...right, count: 0 },
        constraint: group.constraint,
        sparkNs,
      });
      right.occurrences.push({
        issue: issue.slug,
        date: issue.date,
        groupId: group.id,
        groupIndex: group.index,
        other: { ...left, count: 0 },
        constraint: group.constraint,
        sparkNs,
      });
    }
  }

  for (const detail of details.values()) {
    detail.count = counts.get(detail.slug) || 0;
    const dates = detail.occurrences.map((item) => item.date).sort();
    detail.firstDate = dates[0] || '';
    detail.lastDate = dates[dates.length - 1] || '';
    const partnerCounts = new Map<string, { field: Field; count: number }>();
    for (const occurrence of detail.occurrences) {
      const current = partnerCounts.get(occurrence.other.slug);
      if (current) current.count += 1;
      else partnerCounts.set(occurrence.other.slug, { field: { ...occurrence.other, count: 0 }, count: 1 });
    }
    detail.partners = [...partnerCounts.values()]
      .map((item) => ({ field: { ...item.field, count: counts.get(item.field.slug) || 0 }, count: item.count }))
      .sort((a, b) => b.count - a.count || a.field.name.localeCompare(b.field.name, 'zh'));
    detail.occurrences = detail.occurrences.map((occurrence) => ({
      ...occurrence,
      other: { ...occurrence.other, count: counts.get(occurrence.other.slug) || 0 },
    }));
  }

  const withCounts = [...details.values()].map((detail) => ({
    ...detail,
    count: counts.get(detail.slug) || 0,
  }));

  // Fill group field counts now that the corpus totals are known.
  for (const issue of issues) {
    for (const group of issue.groups) {
      group.a.count = counts.get(group.a.slug) || 0;
      group.b.count = counts.get(group.b.slug) || 0;
    }
  }

  return withCounts.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh'));
}

export async function getSiteStats(): Promise<{ issues: number; sparks: number; fields: number; images: number }> {
  const issues = await getIssues();
  const fields = await getFields();
  return {
    issues: issues.length,
    sparks: issues.reduce((sum, issue) => sum + issue.sparks.length, 0),
    fields: fields.length,
    images: issues.reduce((sum, issue) => sum + issue.imageCount, 0),
  };
}
