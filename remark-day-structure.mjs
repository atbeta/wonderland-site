// remark plugin: day-level structural cleanup of the archive body.
//
// 1) Opening 本期约束 blockquote: drop the constraint line and the following
//    组合清单 lines; keep remaining preface lines (highlight / review / 命中).
// 2) Drop the entire 速览 section — structured picks and brief items are
//    rendered from the data layer.
// 3) Drop empty "## 火花板" headings left over from the archive template.
// 4) Drop trailing issue-level 本期亮点 / 本期回顾 blockquotes that sit
//    outside a collision group; the data layer already captured them.
// 5) Truncate from the trailing "## 元数据" heading on.

function textOf(node) {
  if (!node) return '';
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  if (Array.isArray(node.children)) return node.children.map(textOf).join('');
  return '';
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function prefaceKind(text) {
  if (/本期亮点/.test(text)) return 'highlight';
  if (/本期回顾/.test(text)) return 'review';
  return '';
}

function isConstraintLine(text) {
  return /本期约束/.test(text);
}

function isGroupListLine(text) {
  return /^组合\s*[0-9A-Za-z]+\s*[:：]/.test(text.trim());
}

function blockquoteLines(node) {
  const lines = [];
  for (const child of node.children || []) {
    const raw = textOf(child).trim();
    if (!raw) continue;
    for (const line of raw.split(/\n+/)) {
      const trimmed = line.trim();
      if (trimmed) lines.push(trimmed);
    }
  }
  return lines;
}

function isGroupHeading(node) {
  return node?.type === 'heading' && node.depth === 2 && /^组合/.test(textOf(node).trim());
}

function isIssueLevelNote(nodes, index) {
  const node = nodes[index];
  if (node?.type !== 'blockquote') return false;
  const text = textOf(node);
  if (!/本期亮点|本期回顾/.test(text)) return false;
  for (let i = index - 1; i >= 0; i--) {
    const prev = nodes[i];
    if (prev.type === 'heading' && prev.depth <= 2) {
      return !isGroupHeading(prev);
    }
    if (prev.type === 'heading' && prev.depth === 3) return true;
  }
  return true;
}

export default function remarkDayStructure() {
  return (tree) => {
    if (!Array.isArray(tree.children)) return;

    const firstH2 = tree.children.findIndex((n) => n.type === 'heading' && n.depth === 2);
    const bq = tree.children.findIndex(
      (n, i) =>
        n.type === 'blockquote' &&
        (firstH2 === -1 || i < firstH2) &&
        (/本期约束|本期亮点|本期回顾|命中:/.test(textOf(n)))
    );
    if (bq !== -1) {
      const kept = blockquoteLines(tree.children[bq]).filter(
        (line) => !isConstraintLine(line) && !isGroupListLine(line)
      );
      if (kept.length === 0) {
        tree.children.splice(bq, 1);
      } else {
        const html = [
          '<div class="issue-preface">',
          ...kept.map((line) => {
            const kind = prefaceKind(line);
            const attr = kind ? ` data-kind="${kind}"` : '';
            return `<p${attr}>${escapeHtml(line)}</p>`;
          }),
          '</div>',
        ].join('');
        tree.children[bq] = { type: 'html', value: html };
      }
    }

    const briefIdx = tree.children.findIndex(
      (n) => n.type === 'heading' && n.depth === 2 && /速览/.test(textOf(n))
    );
    if (briefIdx !== -1) {
      let end = tree.children.length;
      for (let i = briefIdx + 1; i < tree.children.length; i++) {
        const n = tree.children[i];
        if (n.type === 'heading' && n.depth <= 2) {
          end = i;
          break;
        }
      }
      tree.children.splice(briefIdx, end - briefIdx);
    }

    for (let i = tree.children.length - 1; i >= 0; i--) {
      const n = tree.children[i];
      if (n.type !== 'heading' || n.depth !== 2 || textOf(n).trim() !== '火花板') continue;
      let empty = true;
      for (let j = i + 1; j < tree.children.length; j++) {
        const c = tree.children[j];
        if (c.type === 'heading' && c.depth <= 2) break;
        if (c.type === 'thematicBreak') continue;
        if (c.type === 'html' && !/\S/.test(String(c.value).replace(/<[^>]*>/g, ''))) continue;
        empty = false;
        break;
      }
      if (empty) tree.children.splice(i, 1);
    }

    for (let i = tree.children.length - 1; i >= 0; i--) {
      if (isIssueLevelNote(tree.children, i)) tree.children.splice(i, 1);
    }

    const metaIdx = tree.children.findIndex(
      (n) => n.type === 'heading' && n.depth === 2 && textOf(n).trim() === '元数据'
    );
    if (metaIdx !== -1) tree.children.length = metaIdx;
  };
}
