export interface FieldRecord {
  name: string;
  slug: string;
  short: string;
  aliases: string[];
}

export interface ResolvedField {
  name: string;
  slug: string;
  short: string;
  registered: boolean;
}

// Canonical field table. slug is the Chinese canonical name; Astro encodes URLs.
export const FIELDS: FieldRecord[] = [
  { name: '编译器与编程语言设计', slug: '编译器与编程语言设计', short: '编译器', aliases: ['编译器'] },
  { name: '密码学与信息安全', slug: '密码学与信息安全', short: '密码学', aliases: [] },
  { name: '分布式系统与网络协议', slug: '分布式系统与网络协议', short: '分布式', aliases: [] },
  { name: '音乐理论与声音设计', slug: '音乐理论与声音设计', short: '音乐', aliases: ['音乐理论'] },
  { name: '博弈论与机制设计', slug: '博弈论与机制设计', short: '博弈论', aliases: [] },
  { name: '城市规划与交通流', slug: '城市规划与交通流', short: '城市规划', aliases: ['城市规划'] },
  { name: '天文学与宇宙学', slug: '天文学与宇宙学', short: '天文', aliases: [] },
  { name: '量子场论与基础物理', slug: '量子场论与基础物理', short: '量子场论', aliases: ['量子场论'] },
  { name: '免疫学与疫苗学', slug: '免疫学与疫苗学', short: '免疫学', aliases: [] },
  { name: '古文字学与文字起源', slug: '古文字学与文字起源', short: '古文字', aliases: [] },
  { name: '形式化方法与定理证明', slug: '形式化方法与定理证明', short: '形式化', aliases: ['形式化方法'] },
  { name: '认知科学与决策偏误', slug: '认知科学与决策偏误', short: '认知科学', aliases: [] },
  { name: '法律解释学与判例推理', slug: '法律解释学与判例推理', short: '法律', aliases: [] },
  { name: '生态学与复杂系统', slug: '生态学与复杂系统', short: '生态学', aliases: [] },
  { name: '翻译学与不可译性理论', slug: '翻译学与不可译性理论', short: '翻译学', aliases: [] },
  { name: '逆向工程与协议分析', slug: '逆向工程与协议分析', short: '逆向', aliases: [] },
  { name: '保险精算与尾部风险定价', slug: '保险精算与尾部风险定价', short: '精算', aliases: ['保险精算'] },
  { name: '分子自组装与DNA纳米计算', slug: '分子自组装与DNA纳米计算', short: 'DNA计算', aliases: ['分子自组装与 DNA 纳米计算'] },
  { name: '晶体学与矿物学', slug: '晶体学与矿物学', short: '晶体学', aliases: [] },
  { name: '神经科学与意识研究', slug: '神经科学与意识研究', short: '神经科学', aliases: [] },
  { name: '进化生物学与遗传学', slug: '进化生物学与遗传学', short: '进化', aliases: ['进化生物学'] },
  { name: '钟表学与精密计时史', slug: '钟表学与精密计时史', short: '钟表', aliases: [] },
  { name: '半导体工艺与芯片架构', slug: '半导体工艺与芯片架构', short: '半导体', aliases: [] },
  { name: '古典音乐与对位法', slug: '古典音乐与对位法', short: '对位法', aliases: [] },
  { name: '古生物学与化石记录', slug: '古生物学与化石记录', short: '古生物', aliases: ['古生物学'] },
  { name: '建筑与空间设计', slug: '建筑与空间设计', short: '建筑', aliases: [] },
  { name: '海洋学与洋流动力学', slug: '海洋学与洋流动力学', short: '海洋学', aliases: ['海洋学'] },
  { name: '调香与嗅觉感知设计', slug: '调香与嗅觉感知设计', short: '调香', aliases: [] },
  { name: '制图学与地图投影', slug: '制图学与地图投影', short: '制图学', aliases: [] },
  { name: '叙事学与文学结构', slug: '叙事学与文学结构', short: '叙事学', aliases: ['叙事学'] },
  { name: '文本考古与文献校勘学', slug: '文本考古与文献校勘学', short: '文献学', aliases: [] },
  { name: '气象学与气候动力学', slug: '气象学与气候动力学', short: '气象', aliases: [] },
  { name: '疲劳与断裂力学', slug: '疲劳与断裂力学', short: '断裂力学', aliases: [] },
  { name: '历史与文明演化', slug: '历史与文明演化', short: '文明史', aliases: [] },
  { name: '摄影化学与暗房工艺', slug: '摄影化学与暗房工艺', short: '暗房', aliases: [] },
  { name: '理论物理与量子信息', slug: '理论物理与量子信息', short: '量子信息', aliases: [] },
  { name: '仪式与表演人类学', slug: '仪式与表演人类学', short: '仪式', aliases: [] },
  { name: '动物导航与地磁罗盘', slug: '动物导航与地磁罗盘', short: '动物导航', aliases: [] },
  { name: '发酵科学与酿造', slug: '发酵科学与酿造', short: '发酵', aliases: [] },
  { name: '急救医学与创伤分诊', slug: '急救医学与创伤分诊', short: '急救', aliases: [] },
  { name: '手语学与身体语言', slug: '手语学与身体语言', short: '手语', aliases: [] },
  { name: '活字印刷与金属活字', slug: '活字印刷与金属活字', short: '活字', aliases: [] },
  { name: '电网运行与电力系统', slug: '电网运行与电力系统', short: '电网', aliases: [] },
  { name: '纯数学', slug: '纯数学', short: '纯数学', aliases: ['纯数学（代数/拓扑/范畴论）'] },
  { name: '统计推断与可复现性危机', slug: '统计推断与可复现性危机', short: '统计推断', aliases: [] },
  { name: '声景学与听觉生态', slug: '声景学与听觉生态', short: '声景', aliases: [] },
  { name: '微机电系统与微流控', slug: '微机电系统与微流控', short: '微流控', aliases: [] },
  { name: '折纸与多面体折叠', slug: '折纸与多面体折叠', short: '折纸', aliases: [] },
  { name: '昼夜节律与生物钟', slug: '昼夜节律与生物钟', short: '生物钟', aliases: [] },
  { name: '电化学与电池', slug: '电化学与电池', short: '电池', aliases: [] },
  { name: '种子库与作物多样性保藏', slug: '种子库与作物多样性保藏', short: '种子库', aliases: [] },
  { name: '音系学与语音演变', slug: '音系学与语音演变', short: '音系学', aliases: [] },
  { name: '灯塔与航海信号', slug: '灯塔与航海信号', short: '灯塔', aliases: [] },
  { name: '行星地质学与天体化学', slug: '行星地质学与天体化学', short: '行星地质', aliases: ['行星地质学'] },
];

const BY_NAME = new Map<string, FieldRecord>();
for (const field of FIELDS) {
  BY_NAME.set(field.name, field);
  for (const alias of field.aliases) BY_NAME.set(alias, field);
}

function fallbackShort(name: string): string {
  const head = name.split('与')[0] || name;
  return [...head].slice(0, 4).join('');
}

export function resolveField(raw: string | null | undefined): ResolvedField {
  const name = String(raw || '').trim();
  const found = BY_NAME.get(name);
  if (found) {
    return { name: found.name, slug: found.slug, short: found.short, registered: true };
  }
  return {
    name: name || '未知领域',
    slug: name || '未知领域',
    short: fallbackShort(name || '未知'),
    registered: false,
  };
}

export function listRegisteredNames(): string[] {
  return FIELDS.map((field) => field.name);
}
