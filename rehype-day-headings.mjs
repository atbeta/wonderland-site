import { resolveField } from './src/data/fields.ts';
import { resolveFamily } from './src/data/families.ts';

function textOf(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value || '';
  if (Array.isArray(node.children)) return node.children.map(textOf).join('');
  if (node.type === 'raw') return String(node.value || '').replace(/<[^>]+>/g, '');
  return '';
}

function raw(html) {
  return { type: 'raw', value: html };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function firstChar(text) {
  return [...String(text || '')][0] || '';
}

function pairHtml(a, b, variant = 'inline') {
  const field = (item) =>
    `<a class="pair-field field-link" href="/fields/${encodeURI(item.slug)}/">${escapeHtml(item.name)}</a>`;
  const join =
    variant === 'stack'
      ? `<span class="pair-join"><span class="visually-hidden">碰撞</span><i aria-hidden="true"></i><b aria-hidden="true">×</b><i aria-hidden="true"></i></span>`
      : `<span class="pair-join"><span class="visually-hidden">碰撞</span><b aria-hidden="true">×</b></span>`;
  return `<span class="pair pair-${variant}">${field(a)}${join}${field(b)}</span>`;
}

function sealHtml(a, b, size, groupId) {
  const compact = size === 'xs' || size === 'sm';
  const labelA = compact ? firstChar(a.short) : a.short;
  const labelB = compact ? firstChar(b.short) : b.short;
  const px = { xs: 24, sm: 40, md: 72, lg: 120 }[size];
  const fontSize = { xs: 9, sm: 11, md: 14, lg: 20 }[size];
  return (
    `<span class="seal seal-${size}" style="width:${px}px;height:${px}px;font-size:${fontSize}px" role="img" aria-label="${escapeHtml(a.name)} × ${escapeHtml(b.name)}">` +
    (groupId ? `<span class="seal-id">${escapeHtml(groupId)}</span>` : '') +
    `<span class="seal-a">${escapeHtml(labelA)}</span>` +
    `<span class="seal-rule" aria-hidden="true"></span>` +
    `<span class="seal-x" aria-hidden="true">×</span>` +
    `<span class="seal-b">${escapeHtml(labelB)}</span>` +
    `</span>`
  );
}

function dateFromFile(file) {
  const fm = file?.data?.astro?.frontmatter || {};
  if (fm.date) return String(fm.date);
  const name = file?.history?.[0] || file?.path || '';
  const m = String(name).match(/(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : '';
}

function catalog(date, n) {
  return `WL-${String(date).replace(/-/g, '')}-${String(n).padStart(2, '0')}`;
}

function extract(html, re) {
  const m = String(html).match(re);
  return m ? m[1] : '';
}

export default function rehypeDayHeadings() {
  return (tree, file) => {
    const fm = file?.data?.astro?.frontmatter || {};
    const groups = Array.isArray(fm.groups) ? fm.groups : [];
    const cards = Array.isArray(fm.cards) ? fm.cards : [];
    const date = dateFromFile(file);
    let groupIndex = 0;

    const walk = (node) => {
      if (!node || !Array.isArray(node.children)) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];

        if (child.type === 'element' && child.tagName === 'h2' && /^组合/.test(textOf(child).trim())) {
          const group = groups[groupIndex] || {};
          const a = resolveField(group.a);
          const b = resolveField(group.b);
          const id = group.id == null || group.id === '' ? '?' : String(group.id);
          const constraint = group.constraint || '';
          const n = groupIndex + 1;
          groupIndex += 1;
          node.children[i] = raw(
            `<header class="chapter" id="collision-${n}">` +
              sealHtml(a, b, 'lg', id) +
              `<div><p class="chapter-kicker">组合 ${escapeHtml(id)}</p>` +
              `<h2>${pairHtml(a, b, 'stack')}</h2>` +
              (constraint ? `<p class="chapter-constraint">${escapeHtml(constraint)}</p>` : '') +
              `</div></header>`
          );
          continue;
        }

        if (
          child.type === 'element' &&
          child.tagName === 'section' &&
          Array.isArray(child.properties?.className) &&
          child.properties.className.includes('spark-card')
        ) {
          const heading = child.children.find((n) => n.tagName === 'h3');
          const headingText = textOf(heading);
          const match = headingText.match(/#(\d+)\s*[—–-]\s*([\s\S]+)$/);
          const n = match ? Number(match[1]) : 0;
          const title = match ? match[2].trim() : headingText;
          const card = cards.find((item) => item.n === n) || {};
          const group = groups.find((item) => String(item.id) === String(card.group)) || groups[0] || {};
          const a = resolveField(group.a);
          const b = resolveField(group.b);
          const family = resolveFamily(card.family);
          const metaRaw = child.children
            .filter((n) => n.type === 'raw' && String(n.value).includes('spark-meta'))
            .map((n) => n.value)
            .join('');
          const figureRaw = child.children
            .filter((n) => n.type === 'raw' && String(n.value).includes('spark-figure'))
            .map((n) => n.value)
            .join('');
          const scores = [...metaRaw.matchAll(/data-key="([^"]+)"[\s\S]*?<strong>([^<]+)<\/strong>/g)]
            .map((m) => {
              const labels = { surprise: '意外', concreteness: '具体', actionability: '可行' };
              return `${labels[m[1]] || m[1]} ${m[2]}`;
            })
            .join(' · ');
          const visual = extract(metaRaw, /<div class="spark-visual"[^>]*>([\s\S]*?)<\/div>/);
          const visualText = visual.replace(/<[^>]+>/g, '').trim();
          const hasImage = !!figureRaw || !!card.image;
          const refs = extract(metaRaw, /<div class="spark-refs-block">([\s\S]*?)<\/div>/);
          const lede = extract(metaRaw, /<p class="spark-lede">([\s\S]*?)<\/p>/);
          const todo = extract(metaRaw, /<p class="spark-todo">([\s\S]*?)<\/p>/);

          let plate = '';
          if (hasImage) {
            plate =
              (figureRaw || '').replace('<img ', '<img width="1536" height="1024" decoding="async" ') +
              (visualText ? `<p class="plate-caption">图版 · ${escapeHtml(visualText)}</p>` : '');
          } else if (visualText) {
            plate =
              `<div class="spark-plate pending"><p class="plate-label">图版 · 待显影</p><div class="spark-visual" data-has-image="false"><p>${escapeHtml(visualText)}</p></div></div>`;
          }

          child.properties = { ...(child.properties || {}), id: `spark-${n}`, className: ['spark-card'] };
          child.children = [
            raw(
              `<header class="spark-head">` +
                `<span class="spark-catalog">${catalog(date, n)}</span>` +
                `<span class="family-tag"><i style="background:${family.color.light}"></i>${escapeHtml(family.label)}</span>` +
                `<span class="spark-scores">${escapeHtml(scores)}</span>` +
                `</header>`
            ),
            raw(
              `<h3 class="spark-title" id="spark-title-${n}">${escapeHtml(title)}<a class="spark-anchor" href="#spark-${n}" aria-label="链接到火花 ${n}">#</a></h3>`
            ),
            raw(`<p class="spark-origin">采自 ${pairHtml(a, b, 'inline')}</p>`),
            raw(plate),
            lede ? raw(`<p class="spark-lede">${lede}</p>`) : null,
            todo ? raw(`<p class="spark-todo">${todo}</p>`) : null,
            refs ? raw(`<div class="spark-refs-block">${refs}</div>`) : null,
          ].filter(Boolean);
          continue;
        }

        walk(child);
      }
    };

    walk(tree);
  };
}
