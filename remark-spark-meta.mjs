// remark plugin: turn spark-card metadata lines into <div class="spark-meta">
//
// Walks each paragraph's inline children. A paragraph qualifies as a spark
// metadata block when its first inline child is a `<strong>` whose text
// matches one of the known metadata keys (碰撞 / 连接点 / 锚点 / 族 / 状态 /
// 如果要做 / 画面 / 惊讶度 / 具体度 / 可行动度). Subsequent values are
// collected until the next <strong>**K**: marker.
//
// Shared parsing lives in src/lib/spark-fields.mjs so the data layer and the
// markdown pipeline stay on one implementation.

import { visit, SKIP } from 'unist-util-visit';
import {
  DROP_KEYS,
  buildMeta,
  canonicalMetaKey,
  collectMetaItems,
  isMetaKey,
  isStrong,
  strongText,
} from './src/lib/spark-fields.mjs';

export default function remarkWonderlandSparkMeta() {
  return (tree) => {
    visit(tree, ['paragraph', 'heading'], (node, index, parent) => {
      if (!parent || index == null) return;
      if (node.type === 'heading' && node.depth !== 2) return;
      const children = node.children;
      if (!Array.isArray(children) || children.length === 0) return;

      const first = children[0];
      if (!isStrong(first)) return;
      const firstKey = strongText(first).trim();
      if (!isMetaKey(firstKey)) return;

      const items = collectMetaItems(children).map((item) => ({
        key: canonicalMetaKey(item.key),
        value: item.value,
      }));

      const kept = items.filter(({ key }) => !DROP_KEYS.has(key));
      if (kept.length === 0) {
        parent.children.splice(index, 1);
        return [SKIP, index];
      }

      const { html, figure } = buildMeta(kept);
      const metaNode = { type: 'html', value: `<div class="spark-meta">${html}</div>` };
      if (figure) {
        parent.children.splice(index, 1, metaNode, { type: 'html', value: figure });
        return [SKIP, index + 2];
      }
      parent.children[index] = metaNode;
      return [SKIP, index + 1];
    });
  };
}
