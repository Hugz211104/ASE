export type ElementType = 'physical' | 'fire' | 'ice' | 'lightning' | 'shadow' | 'holy';
export type DamageCategory = 'slash' | 'pierce' | 'blunt' | 'magic';
export type MonsterTag =
  | 'beast_melee'
  | 'armored_shield'
  | 'agile_ranged'
  | 'boss_iron_fang'
  | 'boss_abyssal';

export const ALL_ELEMENTS: readonly ElementType[] = [
  'physical',
  'fire',
  'ice',
  'lightning',
  'shadow',
  'holy',
];

export const ELEMENT_META: Record<
  ElementType,
  {
    readonly color: string;
    readonly tint: number;
    readonly nameVi: string;
    readonly nameEn: string;
    readonly shortVi: string;
    readonly shortEn: string;
  }
> = {
  physical: { color: '#e2e8f0', tint: 0xe2e8f0, nameVi: 'Vật Lý', nameEn: 'Physical', shortVi: 'V.Lý', shortEn: 'Phys' },
  fire: { color: '#fb923c', tint: 0xf97316, nameVi: 'Hỏa', nameEn: 'Fire', shortVi: 'Hỏa', shortEn: 'Fire' },
  ice: { color: '#67e8f9', tint: 0x38bdf8, nameVi: 'Băng', nameEn: 'Ice', shortVi: 'Băng', shortEn: 'Ice' },
  lightning: { color: '#fde047', tint: 0xfacc15, nameVi: 'Lôi', nameEn: 'Lightning', shortVi: 'Lôi', shortEn: 'Volt' },
  shadow: { color: '#c084fc', tint: 0xa855f7, nameVi: 'Ám', nameEn: 'Shadow', shortVi: 'Ám', shortEn: 'Dark' },
  holy: { color: '#fef08a', tint: 0xfef08a, nameVi: 'Quang', nameEn: 'Holy', shortVi: 'Quang', shortEn: 'Holy' },
};

export const DAMAGE_CATEGORY_META: Record<
  DamageCategory,
  {
    readonly color: string;
    readonly nameVi: string;
    readonly nameEn: string;
  }
> = {
  slash: { color: '#f87171', nameVi: 'Chém', nameEn: 'Slash' },
  pierce: { color: '#34d399', nameVi: 'Đâm/Xuyên', nameEn: 'Pierce' },
  blunt: { color: '#fbbf24', nameVi: 'Đập/Phá Giáp', nameEn: 'Blunt' },
  magic: { color: '#c084fc', nameVi: 'Phép Thuật', nameEn: 'Magic' },
};

export interface MonsterAffinity {
  readonly nameVi: string;
  readonly nameEn: string;
  readonly weakElements: readonly ElementType[];
  readonly resistElements: readonly ElementType[];
  readonly weakCategories: readonly DamageCategory[];
  readonly resistCategories: readonly DamageCategory[];
}

export const MONSTER_AFFINITIES: Record<MonsterTag, MonsterAffinity> = {
  beast_melee: {
    nameVi: 'Quái Thú Cận Chiến',
    nameEn: 'Feral Beast',
    weakElements: ['fire', 'holy'],
    resistElements: ['shadow'],
    weakCategories: ['slash'],
    resistCategories: [],
  },
  armored_shield: {
    nameVi: 'Chiến Binh Giáp Khiên',
    nameEn: 'Armored Guard',
    weakElements: ['lightning', 'fire'],
    resistElements: ['ice'],
    weakCategories: ['blunt', 'magic'],
    resistCategories: ['slash'],
  },
  agile_ranged: {
    nameVi: 'Xạ Thủ Ma Pháp',
    nameEn: 'Arcane Archer',
    weakElements: ['ice', 'shadow'],
    resistElements: ['lightning'],
    weakCategories: ['pierce'],
    resistCategories: ['blunt'],
  },
  boss_iron_fang: {
    nameVi: 'Thủ Lĩnh Giáp Sắt',
    nameEn: 'Iron Vanguard',
    weakElements: ['ice', 'lightning'],
    resistElements: ['fire'],
    weakCategories: ['blunt', 'magic'],
    resistCategories: ['slash'],
  },
  boss_abyssal: {
    nameVi: 'Chúa Tể Hư Không',
    nameEn: 'Abyssal Lord',
    weakElements: ['holy', 'fire'],
    resistElements: ['shadow'],
    weakCategories: ['pierce', 'magic'],
    resistCategories: [],
  },
};

export interface CounterResult {
  readonly mult: number;
  readonly verdict: 'super' | 'resist' | 'neutral';
  readonly matchedReasons: number;
}

/**
 * Computes combined Elemental + Weapon Damage Category counter multiplier.
 * Super Effective rewards counter builds with +25%..+45% damage (before the anti-oneshot cap).
 */
export function computeCounterMultiplier(
  attackElement: ElementType,
  attackCategory: DamageCategory,
  monsterTag: MonsterTag,
  bonusCounterPct = 0,
): CounterResult {
  const aff = MONSTER_AFFINITIES[monsterTag];
  let score = 0;

  if (attackElement !== 'physical') {
    if (aff.weakElements.includes(attackElement)) score += 1;
    else if (aff.resistElements.includes(attackElement)) score -= 1;
  }

  if (aff.weakCategories.includes(attackCategory)) score += 1;
  else if (aff.resistCategories.includes(attackCategory)) score -= 1;

  if (score >= 2) {
    return { mult: Number((1.45 + bonusCounterPct).toFixed(2)), verdict: 'super', matchedReasons: 2 };
  }
  if (score === 1) {
    return { mult: Number((1.28 + bonusCounterPct).toFixed(2)), verdict: 'super', matchedReasons: 1 };
  }
  if (score <= -1) {
    return { mult: 0.76, verdict: 'resist', matchedReasons: 0 };
  }
  return { mult: 1.0, verdict: 'neutral', matchedReasons: 0 };
}

export function formatWeaknessHint(tag: MonsterTag, lang: 'vi' | 'en'): string {
  const aff = MONSTER_AFFINITIES[tag];
  const elems = aff.weakElements
    .map((e) => (lang === 'vi' ? ELEMENT_META[e].shortVi : ELEMENT_META[e].shortEn))
    .join('/');
  const cats = aff.weakCategories
    .map((c) => (lang === 'vi' ? DAMAGE_CATEGORY_META[c].nameVi : DAMAGE_CATEGORY_META[c].nameEn))
    .join('/');
  return lang === 'vi' ? `Yếu: ${elems} • ${cats}` : `Weak: ${elems} • ${cats}`;
}
