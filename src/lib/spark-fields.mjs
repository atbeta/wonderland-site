// Shared spark-card field parsing and HTML rendering.
// Used by remark-spark-meta.mjs and the issue data layer.

export const META_KEYS = new Set([
  '碰撞', '连接点', '锚点', '族', '状态', '如果要做', '画面',
  '惊讶度', '具体度', '可行动度',
]);

export const KEY_ALIASES = {
  锚ac: '锚点',
};

export const DROP_KEYS = new Set(['碰撞', '状态']);

export const SCORE_ORDER = ['惊讶度', '具体度', '可行动度'];
export const SCORE_LABELS = { 惊讶度: '意外', 具体度: '具体', 可行动度: '可行' };
export const SCORE_DATA_KEYS = {
  惊讶度: 'surprise',
  具体度: 'concreteness',
  可行动度: 'actionability',
};

export function canonicalMetaKey(key) {
  const trimmed = String(key || '').trim();
  return KEY_ALIASES[trimmed] || trimmed;
}

export function isMetaKey(key) {
  return META_KEYS.has(canonicalMetaKey(key));
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function isStrong(node) {
  return node && node.type === 'strong';
}

export function strongText(node) {
  if (!node || !Array.isArray(node.children)) return '';
  return node.children
    .map((c) => (c.type === 'text' ? c.value : ''))
    .join('');
}

export function inlineToPlain(children) {
  if (!Array.isArray(children)) return '';
  return children
    .map((c) => {
      if (c.type === 'text') return c.value;
      if (c.type === 'strong') return `**${inlineToPlain(c.children)}**`;
      if (c.type === 'emphasis') return `*${inlineToPlain(c.children)}*`;
      if (c.type === 'inlineCode') return `\`${c.value}\``;
      if (c.type === 'link') return `[${inlineToPlain(c.children)}](${c.url || ''})`;
      if (c.type === 'image') return `![${c.alt || ''}](${c.url || ''})`;
      if (c.type === 'break') return '\n';
      return '';
    })
    .join('');
}

export const cleanValue = (v) => String(v || '').replace(/^[\s]*[:：]\s*/, '').trim();

// 锚点 entries are separated by " / " or " | ". Whitespace around the slash
// is required so "Zymergen/Ginkgo" and "top/heart/base" survive intact.
export function splitRefs(refs) {
  return String(refs || '')
    .split(/\s*\|\s*|\s+\/\s*|\s\/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const REF_ID_PATTERNS = [
  [/^(arXiv:)([a-z-]+(?:\.[a-z]{2})?\/\d{7}|\d{4}\.\d{4,5})(v\d+)?/i, (m) => `https://arxiv.org/abs/${m[2]}`],
  [/^(PMC)(\d{5,})\b/i, (m) => `https://pmc.ncbi.nlm.nih.gov/articles/PMC${m[2]}/`],
  [/^(PMID:?)\s*(\d{6,})\b/i, (m) => `https://pubmed.ncbi.nlm.nih.gov/${m[2]}/`],
  [/^(DOI:?\s*)(10\.\d{4,9}\/\S+)/i, (m) => `https://doi.org/${m[2]}`],
  [/^(IEEE\s*)(\d{5,})\b/, (m) => `https://ieeexplore.ieee.org/document/${m[2]}`],
];

export function renderRef(entry) {
  for (const [re, toUrl] of REF_ID_PATTERNS) {
    const m = entry.match(re);
    if (!m) continue;
    const id = m[0];
    const rest = entry.slice(id.length).trim();
    return (
      `<a class="ref-id" href="${toUrl(m)}" target="_blank" rel="noopener">${escapeHtml(id)}</a>` +
      (rest ? escapeHtml(rest) : '')
    );
  }
  return escapeHtml(entry);
}

export function parseScore(value) {
  if (value == null) return undefined;
  const m = String(value).match(/(\d+(?:\.\d+)?)/);
  if (!m) return undefined;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : undefined;
}

export function formatScore(value) {
  const m = String(value ?? '').match(/(\d+(?:\.\d+)?)/);
  return m ? m[1] : String(value ?? '');
}

export function parseVisual(visual) {
  const raw = String(visual || '');
  const imgMatch = raw.match(/!\[([^\]]*)\]\(([^)]+)\)/);
  const text = raw.replace(imgMatch ? imgMatch[0] : '', '').trim();
  return {
    text: text || '',
    image: imgMatch ? imgMatch[2] : null,
    alt: imgMatch ? imgMatch[1] : '',
  };
}

export function collectMetaItems(children) {
  const items = [];
  let current = null;
  const flush = () => {
    if (current) {
      items.push({ key: current.key, value: current.value });
      current = null;
    }
  };
  for (let i = 0; i < children.length; i++) {
    const c = children[i];
    if (isStrong(c)) {
      const rawKey = strongText(c).trim();
      if (isMetaKey(rawKey)) {
        flush();
        current = { key: canonicalMetaKey(rawKey), value: '' };
        continue;
      }
      if (current) current.value += inlineToPlain(c.children);
      continue;
    }
    if (current) current.value += inlineToPlain([c]);
  }
  flush();
  return items;
}

export function itemsToMap(items) {
  const byKey = new Map();
  for (const it of items) {
    const key = canonicalMetaKey(it.key);
    if (!byKey.has(key)) byKey.set(key, it.value);
  }
  return byKey;
}

export function buildMeta(items) {
  const byKey = itemsToMap(items);
  const get = (k) => (byKey.has(k) ? cleanValue(byKey.get(k)) : null);

  const frag = [];

  const tags = [];
  const family = get('族');
  if (family) tags.push(`<span class="chip spark-family">${escapeHtml(family)}</span>`);
  const scores = [];
  for (const k of SCORE_ORDER) {
    const v = get(k);
    if (v === null) continue;
    const dataKey = SCORE_DATA_KEYS[k];
    scores.push(
      `<span class="score" data-key="${dataKey}"><span class="score-label">${SCORE_LABELS[k]}</span><strong>${escapeHtml(formatScore(v))}</strong></span>`
    );
  }
  if (scores.length) {
    tags.push(`<span class="spark-scores">${scores.join('')}</span>`);
  }
  if (tags.length) frag.push(`<p class="spark-tags">${tags.join('')}</p>`);

  const lede = get('连接点');
  if (lede) frag.push(`<p class="spark-lede">${escapeHtml(lede)}</p>`);

  const todo = get('如果要做');
  if (todo) {
    frag.push(
      `<p class="spark-todo"><span class="todo-label">如果要做</span>${escapeHtml(todo)}</p>`
    );
  }

  const visual = get('画面');
  let figure = '';
  if (visual) {
    const parsed = parseVisual(visual);
    if (parsed.text) {
      frag.push(
        `<div class="spark-visual" data-has-image="${parsed.image ? 'true' : 'false'}"><p>${escapeHtml(parsed.text)}</p></div>`
      );
    }
    if (parsed.image) {
      figure =
        `<p class="spark-figure"><img src="${escapeHtml(parsed.image)}" alt="${escapeHtml(parsed.alt)}" loading="lazy" /></p>`;
    }
  }

  const refs = get('锚点');
  if (refs) {
    const entries = splitRefs(refs);
    const lis = entries.map((e) => `<li>${renderRef(e)}</li>`).join('');
    frag.push(
      `<div class="spark-refs-block"><h4>出处</h4><ol class="spark-refs">${lis}</ol></div>`
    );
  }

  return { html: frag.join(''), figure };
}

export function parseSparkMarkdown(chunk) {
  const fields = {};
  const unknownKeys = [];
  const text = String(chunk || '');
  const re = /\*\*([^*]+)\*\*:\s*/g;
  const matches = [...text.matchAll(re)];
  for (let i = 0; i < matches.length; i++) {
    const rawKey = matches[i][1].trim();
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    let value = text.slice(start, end).trim();
    value = value.replace(/\n### [\s\S]*$/, '').replace(/\n## [\s\S]*$/, '').trim();
    value = value.replace(/(?:\n|^)---+\s*$/g, '').trim();
    value = value.replace(/\s*\|\s*$/, '').trim();
    if (!isMetaKey(rawKey)) {
      unknownKeys.push(rawKey);
      continue;
    }
    const key = canonicalMetaKey(rawKey);
    if (!(key in fields)) fields[key] = value;
  }
  const visual = fields['画面'] ? parseVisual(fields['画面']) : { text: '', image: null, alt: '' };
  return {
    fields,
    unknownKeys,
    lede: fields['连接点'] ? cleanValue(fields['连接点']) : '',
    todo: fields['如果要做'] ? cleanValue(fields['如果要做']) : '',
    refs: fields['锚点'] ? splitRefs(cleanValue(fields['锚点'])) : [],
    visual: visual.text,
    imageInVisual: visual.image,
    family: fields['族'] ? cleanValue(fields['族']) : null,
    scores: {
      surprise: parseScore(fields['惊讶度']),
      concreteness: parseScore(fields['具体度']),
      actionability: parseScore(fields['可行动度']),
    },
  };
}

export function splitSparkBlocks(body) {
  const text = String(body || '');
  const re = /^### 💥 #(\d+)\s*[—–-]\s*(.+)$/gm;
  const matches = [...text.matchAll(re)];
  return matches.map((match, i) => {
    const start = match.index + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
    return {
      n: Number(match[1]),
      title: match[2].trim(),
      body: text.slice(start, end),
    };
  });
}
