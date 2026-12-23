import { resolveField } from '../data/fields.ts';
import { isKnownFamily } from '../data/families.ts';
import {
  parseSparkMarkdown,
  splitSparkBlocks,
} from './spark-fields.mjs';

const HIGHLIGHT_RE = /本期亮点\s*[:：]\s*([\s\S]+)$/;
const REVIEW_RE = /本期回顾\s*[:：]\s*([\s\S]+)$/;
const COMBO_RE = /本期亮点\s*\/\s*本期回顾\s*[:：]\s*([\s\S]+)$/;

function catalogId(date, n) {
  return `WL-${String(date).replace(/-/g, '')}-${String(n).padStart(2, '0')}`;
}

function stripMd(text) {
  return String(text || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

function firstDelimiterIndex(text) {
  const m = String(text).match(/。|！|？|；|——/);
  return m ? m.index : -1;
}

function takeSentence(text) {
  const src = String(text || '').trim();
  const idx = firstDelimiterIndex(src);
  if (idx === -1) return { sentence: src, rest: '' };
  const delim = src.slice(idx).startsWith('——') ? 2 : 1;
  return {
    sentence: src.slice(0, idx).trim(),
    rest: src.slice(idx + delim).trim(),
  };
}

function takeClause(text) {
  const src = String(text || '').trim();
  const m = src.match(/。|！|？|；/);
  if (!m) return { sentence: src, rest: '' };
  return {
    sentence: src.slice(0, m.index).trim(),
    rest: src.slice(m.index + 1).trim(),
  };
}

const FRAME_LEAD_RE =
  /^(?:三组|三条约束|三个约束|本期|这一期|这一夜|组合\s*[0-9A-Ca-c]|补跑\b)/;

function clipTitle(text, max = 60) {
  const chars = [...String(text || '').trim()];
  if (chars.length <= max) return chars.join('');
  const window = chars.slice(0, max).join('');
  const cut = Math.max(
    window.lastIndexOf('，'),
    window.lastIndexOf('、'),
    window.lastIndexOf('：'),
    window.lastIndexOf('；'),
  );
  return `${(cut >= 16 ? window.slice(0, cut) : window).trim()}…`;
}

function stripOpsLead(text) {
  return String(text || '')
    .replace(/^补跑\s*\d{4}-\d{2}-\d{2}（[^）]*）[。.\s]*/, '')
    .trim();
}

export function makeHighlightShort(highlight) {
  if (!highlight) return undefined;
  let text = stripOpsLead(highlight);
  const dash = text.indexOf('——');
  if (dash > 0) {
    const lead = text.slice(0, dash).trim();
    const rest = text.slice(dash + 2).trim();
    const leadIsFrame = FRAME_LEAD_RE.test(lead) && !/[。！？；]/.test(lead) && [...lead].length <= 28;
    if (rest && leadIsFrame) text = rest;
  }

  let { sentence, rest } = takeClause(text);
  if (FRAME_LEAD_RE.test(sentence) && rest) {
    const next = takeClause(rest);
    if (next.sentence) sentence = next.sentence;
  }

  sentence = sentence.replace(/[。！？；]+$/g, '').trim();
  return clipTitle(sentence, 60) || undefined;
}

function extractLabeled(text, kind) {
  const src = stripMd(text).replace(/^[^\u4e00-\u9fffA-Za-z0-9]+/, '');
  if (kind === 'combo') {
    const m = src.match(COMBO_RE);
    return m ? m[1].trim() : '';
  }
  if (kind === 'highlight') {
    if (COMBO_RE.test(src)) return '';
    const m = src.match(HIGHLIGHT_RE);
    return m ? m[1].trim() : '';
  }
  const m = src.match(REVIEW_RE);
  return m ? m[1].trim() : '';
}

function splitCombo(text) {
  const src = String(text || '').trim();
  const idx = src.indexOf('。');
  if (idx === -1) return { highlight: src, review: '' };
  return {
    highlight: src.slice(0, idx + 1).trim(),
    review: src.slice(idx + 1).trim(),
  };
}

function section(body, headingRe) {
  const re = new RegExp(`^## ${headingRe}[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm');
  const m = String(body).match(re);
  return m ? m[1] : '';
}

function openingRegion(body) {
  const text = String(body || '');
  const idx = text.search(/^## /m);
  return idx === -1 ? text : text.slice(0, idx);
}

function listItems(block) {
  return String(block || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('- '))
    .map((line) => line.slice(2).trim());
}

function blockquoteLines(block) {
  return String(block || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('>'))
    .map((line) => line.replace(/^>\s?/, '').trim())
    .filter(Boolean);
}

function findIssueHighlight(body) {
  const opening = openingRegion(body);
  for (const line of [...blockquoteLines(opening), ...opening.split('\n')]) {
    const value = extractLabeled(line, 'highlight');
    if (value) return value;
  }

  const brief = section(body, '速览');
  const meta = section(body, '元数据');
  for (const item of [...listItems(brief), ...listItems(meta), ...blockquoteLines(meta)]) {
    const value = extractLabeled(item, 'highlight');
    if (value) return value;
  }

  for (const item of [...listItems(brief), ...listItems(meta)]) {
    const combo = extractLabeled(item, 'combo');
    if (combo) return splitCombo(combo).highlight;
  }

  // Early issues put an issue-level highlight after 元数据 or after the last card.
  const leftover = [];
  const lines = String(body).split('\n');
  let inGroup = false;
  let seenSpark = false;
  for (const line of lines) {
    if (/^## 组合/.test(line)) {
      inGroup = true;
      seenSpark = false;
      continue;
    }
    if (/^## /.test(line)) {
      inGroup = false;
      seenSpark = false;
      continue;
    }
    if (/^### 💥/.test(line)) seenSpark = true;
    if (line.trim().startsWith('>') && /本期亮点/.test(line) && (!inGroup || seenSpark)) {
      leftover.push(line);
    }
  }
  for (const line of leftover) {
    const value = extractLabeled(line, 'highlight');
    if (value) return value;
  }
  return '';
}

function findIssueReview(body) {
  const opening = openingRegion(body);
  for (const line of [...blockquoteLines(opening), ...opening.split('\n')]) {
    const value = extractLabeled(line, 'review');
    if (value) return value;
  }

  const brief = section(body, '速览');
  const meta = section(body, '元数据');
  for (const item of [...listItems(brief), ...listItems(meta), ...blockquoteLines(meta)]) {
    const value = extractLabeled(item, 'review');
    if (value) return value;
  }

  for (const item of [...listItems(brief), ...listItems(meta)]) {
    const combo = extractLabeled(item, 'combo');
    if (combo) return splitCombo(combo).review;
  }

  const leftover = [];
  const lines = String(body).split('\n');
  let inGroup = false;
  let seenSpark = false;
  for (const line of lines) {
    if (/^## 组合/.test(line)) {
      inGroup = true;
      seenSpark = false;
      continue;
    }
    if (/^## /.test(line)) {
      inGroup = false;
      seenSpark = false;
      continue;
    }
    if (/^### 💥/.test(line)) seenSpark = true;
    if (line.trim().startsWith('>') && /本期回顾/.test(line) && (!inGroup || seenSpark)) {
      leftover.push(line);
    }
  }
  for (const line of leftover) {
    const value = extractLabeled(line, 'review');
    if (value) return value;
  }
  return '';
}

function parsePicks(line) {
  const text = stripMd(line.replace(/^[^:：]+[:：]\s*/, ''));
  if (!text) return [];
  const parts = text.split(/(?=#\d+)/).map((s) => s.trim()).filter(Boolean);
  const picks = [];
  for (const part of parts) {
    const m = part.match(/#(\d+)/);
    if (!m) continue;
    picks.push({
      n: Number(m[1]),
      text: part.replace(/^[\/、，,]\s*/, '').replace(/[\/、，,]\s*$/, '').trim(),
    });
  }
  return picks;
}

function parseBrief(body) {
  const brief = section(body, '速览');
  const items = listItems(brief);
  const picks = { handsOn: [], longform: [] };
  const extraBrief = [];
  const recognized = /^(组合|今日火花 Top 3|本期火花 Top 3|可动手候选|值得写长文|本期亮点|本期回顾|本期亮点 \/ 本期回顾)\s*[:：]/;
  for (const item of items) {
    if (/^可动手候选\s*[:：]/.test(item)) {
      picks.handsOn = parsePicks(item);
      continue;
    }
    if (/^值得写长文\s*[:：]/.test(item)) {
      picks.longform = parsePicks(item);
      continue;
    }
    if (recognized.test(item)) continue;
    extraBrief.push(item);
  }
  return { picks, extraBrief };
}

function recoverGroupFields(group) {
  let a = String(group?.a || '').trim();
  let b = String(group?.b || '').trim();
  if ((!b || !a) && a.includes('×')) {
    const [left, right] = a.split(/\s*×\s*/);
    a = (left || '').trim();
    b = (right || b).trim();
  } else if ((!a || !b) && b.includes('×')) {
    const [left, right] = b.split(/\s*×\s*/);
    a = (a || left || '').trim();
    b = (right || '').trim();
  }
  return { ...group, a, b };
}

function parseGroups(body, dataGroups) {
  const text = String(body || '');
  const headingRe = /^## 组合\s*([0-9A-Za-z]+)?\s*[:：]?\s*(.*)$/gm;
  const headings = [...text.matchAll(headingRe)];
  return (dataGroups || []).map((rawGroup, index) => {
    const group = recoverGroupFields(rawGroup);
    const heading = headings[index];
    let notes = [];
    if (heading) {
      const start = heading.index + heading[0].length;
      const nextHeading = headings[index + 1]?.index ?? text.length;
      const slice = text.slice(start, nextHeading);
      const sparkAt = slice.search(/^### 💥/m);
      const noteRegion = sparkAt === -1 ? slice : slice.slice(0, sparkAt);
      notes = blockquoteLines(noteRegion);
    }
    const id = group?.id == null || group.id === '' ? '?' : String(group.id);
    const a = resolveField(group?.a);
    const b = resolveField(group?.b);
    return {
      id,
      index: index + 1,
      a: { name: a.name, slug: a.slug, short: a.short, count: 0 },
      b: { name: b.name, slug: b.slug, short: b.short, count: 0 },
      constraint: group?.constraint || '',
      notes,
      _rawA: group?.a || '',
      _rawB: group?.b || '',
      _registeredA: a.registered,
      _registeredB: b.registered,
    };
  });
}

export function parseIssue({ slug, data, body, no }) {
  const date = data?.date || slug;
  const groups = parseGroups(body, data?.groups || []);
  const blocks = splitSparkBlocks(body);
  const blockByN = new Map(blocks.map((block) => [block.n, block]));
  const { picks, extraBrief } = parseBrief(body);
  const highlight = data?.highlight || findIssueHighlight(body) || undefined;
  const review = data?.review || findIssueReview(body) || undefined;
  const highlightShort = makeHighlightShort(highlight);

  const pickMap = new Map();
  for (const item of picks.handsOn) {
    if (!pickMap.has(item.n)) pickMap.set(item.n, []);
    pickMap.get(item.n).push('hands-on');
  }
  for (const item of picks.longform) {
    if (!pickMap.has(item.n)) pickMap.set(item.n, []);
    pickMap.get(item.n).push('longform');
  }

  const unknownKeys = [];
  const unknownFamilies = [];
  const sparks = (data?.cards || []).map((card) => {
    const block = blockByN.get(card.n);
    const parsed = block ? parseSparkMarkdown(block.body) : parseSparkMarkdown('');
    unknownKeys.push(...parsed.unknownKeys.map((key) => ({ n: card.n, key })));
    const family = card.family ?? parsed.family ?? null;
    if (family && !isKnownFamily(family)) unknownFamilies.push(family);
    const surprise = card.surprise ?? parsed.scores.surprise;
    return {
      n: card.n,
      catalog: catalogId(date, card.n),
      title: card.title || block?.title || '',
      groupId: card.group == null || card.group === '' ? null : String(card.group),
      family,
      scores: {
        surprise: surprise == null ? undefined : Number(surprise),
        concreteness: parsed.scores.concreteness,
        actionability: parsed.scores.actionability,
      },
      image: card.image || parsed.imageInVisual || null,
      lede: parsed.lede || undefined,
      todo: parsed.todo || undefined,
      refs: parsed.refs,
      visual: parsed.visual || undefined,
      picks: pickMap.get(card.n) || [],
      _matched: !!block,
    };
  });

  const familyCounts = {};
  for (const spark of sparks) {
    const key = spark.family && isKnownFamily(spark.family) ? spark.family : 'other';
    familyCounts[key] = (familyCounts[key] || 0) + 1;
  }

  return {
    slug,
    date,
    no: no ?? 0,
    groups: groups.map(({ _rawA, _rawB, _registeredA, _registeredB, ...group }) => group),
    sparks: sparks.map(({ _matched, ...spark }) => spark),
    highlight,
    highlightShort,
    review,
    picks: data?.picks || picks,
    extraBrief,
    familyCounts,
    imageCount: sparks.filter((spark) => !!spark.image).length,
    _audit: {
      bodyCards: blocks.map((block) => block.n),
      frontmatterCards: (data?.cards || []).map((card) => card.n),
      matched: sparks.filter((spark) => spark._matched).length,
      unknownKeys,
      unknownFamilies: [...new Set(unknownFamilies)],
      unregisteredFields: groups.flatMap((group) => {
        const missing = [];
        if (!group._registeredA) missing.push(group._rawA);
        if (!group._registeredB) missing.push(group._rawB);
        return missing;
      }),
      ledeCount: sparks.filter((spark) => spark.lede).length,
      todoCount: sparks.filter((spark) => spark.todo).length,
      refsCount: sparks.filter((spark) => spark.refs.length).length,
      visualCount: sparks.filter((spark) => spark.visual).length,
    },
  };
}

export function assignIssueNumbers(issues) {
  const chronological = [...issues].sort((a, b) => a.date.localeCompare(b.date));
  const noBySlug = new Map(chronological.map((issue, i) => [issue.slug, i + 1]));
  return issues.map((issue) => ({ ...issue, no: noBySlug.get(issue.slug) || issue.no }));
}
