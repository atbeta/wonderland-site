import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function layoutFieldGraph(fields) {
  const nodes = fields.map((field) => ({
    id: field.slug,
    name: field.name,
    short: field.short,
    count: field.count,
  }));
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const edgeMap = new Map();
  for (const field of fields) {
    for (const partner of field.partners) {
      const a = field.slug < partner.field.slug ? field.slug : partner.field.slug;
      const b = field.slug < partner.field.slug ? partner.field.slug : field.slug;
      const key = `${a}||${b}`;
      if (!edgeMap.has(key)) edgeMap.set(key, { source: a, target: b, count: partner.count });
    }
  }
  const links = [...edgeMap.values()].filter((link) => index.has(link.source) && index.has(link.target));
  const rand = mulberry32(20261221);
  const simulation = forceSimulation(nodes)
    .randomSource(rand)
    .force('link', forceLink(links).id((d) => d.id).distance(80).strength(0.2))
    .force('charge', forceManyBody().strength(-120))
    .force('center', forceCenter(360, 280))
    .force('collide', forceCollide().radius((d) => 10 + Math.sqrt(d.count) * 4))
    .stop();
  for (let i = 0; i < 300; i++) simulation.tick();
  return { nodes, links };
}
