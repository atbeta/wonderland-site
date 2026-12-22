#!/usr/bin/env node
// Content audit for Wonderland archives. Does not use the Astro runtime.

import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitFrontmatter } from '../src/lib/frontmatter.mjs';
import { assignIssueNumbers, parseIssue } from '../src/lib/parse-issue.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const daysDir = join(root, 'days');

function pad(value, width) {
  return String(value).padEnd(width, ' ');
}

const files = (await readdir(daysDir)).filter((name) => name.endsWith('.md')).sort();
const issues = [];

for (const file of files) {
  const raw = await readFile(join(daysDir, file), 'utf8');
  const { data, body } = splitFrontmatter(raw);
  const slug = file.replace(/\.md$/, '');
  issues.push(parseIssue({ slug, data, body, no: 0 }));
}

const numbered = assignIssueNumbers(issues);
let cardMatchOk = 0;
let cardTotal = 0;
let highlightCount = 0;
let reviewCount = 0;
let picksCount = 0;
const unregistered = new Set();
const unknownFamilies = new Set();
const unknownKeys = [];
let matchFail = false;

console.log('slug        groups cards fm/body  lede todo refs vis  hl rv picks');
for (const issue of numbered.sort((a, b) => a.date.localeCompare(b.date))) {
  const audit = issue._audit;
  const fm = audit.frontmatterCards;
  const body = audit.bodyCards;
  const same = fm.length === body.length && fm.every((n, i) => n === body[i] || body.includes(n)) && fm.every((n) => body.includes(n));
  cardTotal += fm.length;
  cardMatchOk += audit.matched;
  if (!same || audit.matched !== fm.length) matchFail = true;
  if (issue.highlight) highlightCount++;
  if (issue.review) reviewCount++;
  if (issue.picks.handsOn.length && issue.picks.longform.length) picksCount++;
  for (const name of audit.unregisteredFields) unregistered.add(name);
  for (const family of audit.unknownFamilies) unknownFamilies.add(family);
  for (const item of audit.unknownKeys) unknownKeys.push({ slug: issue.slug, ...item });

  console.log(
    [
      pad(issue.slug, 12),
      pad(issue.groups.length, 6),
      pad(issue.sparks.length, 5),
      pad(`${fm.length}/${body.length}${same ? '' : '!'}`, 8),
      pad(audit.ledeCount, 4),
      pad(audit.todoCount, 4),
      pad(audit.refsCount, 4),
      pad(audit.visualCount, 3),
      pad(issue.highlight ? 'Y' : '-', 2),
      pad(issue.review ? 'Y' : '-', 2),
      `${issue.picks.handsOn.length}/${issue.picks.longform.length}`,
    ].join(' ')
  );
}

const matchRate = cardTotal ? cardMatchOk / cardTotal : 0;
console.log('');
console.log(`期数 ${numbered.length}`);
console.log(`期级亮点 ${highlightCount}/${numbered.length}`);
console.log(`回顾 ${reviewCount}/${numbered.length}`);
console.log(`推荐 ${picksCount}/${numbered.length}`);
console.log(`卡片正文匹配 ${cardMatchOk}/${cardTotal} (${(matchRate * 100).toFixed(1)}%)`);
console.log(`未登记领域 ${unregistered.size ? [...unregistered].join('、') : '0'}`);
console.log(`未知族 ${unknownFamilies.size ? [...unknownFamilies].join('、') : '0'}`);
if (unknownKeys.length) {
  console.log('未知字段键:');
  for (const item of unknownKeys) console.log(`  ${item.slug} #${item.n} ${item.key}`);
}

const highlightOk = highlightCount >= 55;
const reviewOk = reviewCount >= 45;
const picksOk = picksCount === numbered.length;
const fieldsOk = unregistered.size === 0;
const keysOk = unknownKeys.length === 0;
const cardsOk = matchRate === 1 && !matchFail;

if (!highlightOk) console.error(`验收失败: 期级亮点 ${highlightCount} < 55`);
if (!reviewOk) console.error(`验收失败: 回顾 ${reviewCount} < 45`);
if (!picksOk) console.error(`验收失败: 推荐覆盖 ${picksCount}/${numbered.length}`);
if (!fieldsOk) console.error('验收失败: 存在未登记领域');
if (!cardsOk) {
  console.error('验收失败: 卡片正文匹配率 < 100%');
  process.exitCode = 1;
}
if (!keysOk) {
  console.error('验收失败: 出现未知字段键');
  process.exitCode = 1;
}
if (!highlightOk || !reviewOk || !picksOk || !fieldsOk) process.exitCode = 1;
