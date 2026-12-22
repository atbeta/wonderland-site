// Minimal YAML reader for Wonderland archive frontmatter.
// The nightly files use a stable subset: scalars, string arrays, and flow maps.

function stripQuotes(value) {
  const s = String(value).trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return s;
}

function parseScalar(raw) {
  const s = String(raw).trim();
  if (s === 'null' || s === '~' || s === '') return null;
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if (s.startsWith('[') && s.endsWith(']')) return parseFlowArray(s);
  if (s.startsWith('{') && s.endsWith('}')) return parseFlowMap(s);
  return stripQuotes(s);
}

function splitTop(input, sep) {
  const out = [];
  let buf = '';
  let quote = null;
  let depth = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      buf += ch;
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
      continue;
    }
    if (ch === '{' || ch === '[') depth++;
    if (ch === '}' || ch === ']') depth--;
    if (ch === sep && depth === 0) {
      out.push(buf.trim());
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function parseFlowArray(raw) {
  const inner = raw.slice(1, -1).trim();
  if (!inner) return [];
  return splitTop(inner, ',').map(parseScalar);
}

function parseFlowMap(raw) {
  const inner = raw.slice(1, -1).trim();
  const obj = {};
  if (!inner) return obj;
  for (const part of splitTop(inner, ',')) {
    const idx = part.indexOf(':');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    obj[key] = parseScalar(part.slice(idx + 1));
  }
  return obj;
}

export function splitFrontmatter(text) {
  const src = String(text || '');
  if (!src.startsWith('---\n')) return { data: {}, body: src };
  const end = src.indexOf('\n---\n', 4);
  if (end === -1) return { data: {}, body: src };
  return {
    data: parseFrontmatter(src.slice(4, end)),
    body: src.slice(end + 5),
  };
}

export function parseFrontmatter(yaml) {
  const data = {};
  const lines = String(yaml || '').split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) {
      i++;
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!match) {
      i++;
      continue;
    }
    const key = match[1];
    const rest = match[2];
    if (rest === '' || rest === '|' || rest === '>') {
      const items = [];
      i++;
      while (i < lines.length && /^\s+- /.test(lines[i])) {
        items.push(parseScalar(lines[i].replace(/^\s+- /, '')));
        i++;
      }
      data[key] = items;
      continue;
    }
    data[key] = parseScalar(rest);
    i++;
  }
  return data;
}
