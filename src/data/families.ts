export interface FamilyStyle {
  label: string;
  color: { light: string; dark: string };
  order: number;
}

export const FAMILIES: Record<string, FamilyStyle> = {
  同构: { label: '同构', color: { light: '#2F4A7A', dark: '#7F9BD1' }, order: 1 },
  方法论: { label: '方法论', color: { light: '#3E5E45', dark: '#8DB596' }, order: 2 },
  文化隐喻: { label: '文化隐喻', color: { light: '#9A6A2F', dark: '#D3A766' }, order: 3 },
  '装置/原型': { label: '装置/原型', color: { light: '#6B4A7A', dark: '#B395C4' }, order: 4 },
  声化: { label: '声化', color: { light: '#2F6F6F', dark: '#7FC2C2' }, order: 5 },
  other: { label: '其他', color: { light: 'var(--ink-3)', dark: 'var(--ink-3)' }, order: 99 },
};

export function resolveFamily(name: string | null | undefined): FamilyStyle {
  if (!name) return FAMILIES.other;
  return FAMILIES[name] ?? FAMILIES.other;
}

export function isKnownFamily(name: string | null | undefined): boolean {
  return !!name && name in FAMILIES && name !== 'other';
}
