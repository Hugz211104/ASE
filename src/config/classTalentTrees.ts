import type { TalentRanks } from '../items/ItemTypes';
import type { HeroClassId } from './heroClasses';

export interface ClassTalentBranchLabels {
  readonly leftVi: string;
  readonly rightVi: string;
  readonly bottomVi: string;
  readonly leftEn: string;
  readonly rightEn: string;
  readonly bottomEn: string;
}

export interface ClassTalentPerPointBuff {
  readonly atkPct?: number;
  readonly maxHp?: number;
  readonly maxGuard?: number;
  readonly critChance?: number;
  readonly critDamageMult?: number;
  readonly attackSpeedPct?: number;
  readonly moveSpeedPct?: number;
  readonly cdr?: number;
  readonly lifesteal?: number;
  readonly parryBonusMs?: number;
  readonly thorns?: number;
  readonly counterBonusPct?: number;
}

export interface ClassTalentProfile {
  readonly classId: HeroClassId;
  readonly branches: ClassTalentBranchLabels;
  readonly summaryVi: string;
  readonly perPoint: ClassTalentPerPointBuff;
}

export interface ComputedClassTalentBonus {
  readonly spentPoints: number;
  readonly atkPct: number;
  readonly maxHp: number;
  readonly maxGuard: number;
  readonly critChance: number;
  readonly critDamageMult: number;
  readonly attackSpeedPct: number;
  readonly moveSpeedPct: number;
  readonly cdr: number;
  readonly lifesteal: number;
  readonly parryBonusMs: number;
  readonly thorns: number;
  readonly counterBonusPct: number;
}

export const CLASS_TALENT_PROFILES: Readonly<Record<HeroClassId, ClassTalentProfile>> = {
  longsword: {
    classId: 'longsword',
    branches: { leftVi: 'KIẾM KHÍ', rightVi: 'LIÊN TRẢM', bottomVi: 'HỘ THÂN', leftEn: 'SWORD AURA', rightEn: 'BLADE FLOW', bottomEn: 'AEGIS' },
    summaryVi: '+2% CÔNG • +6 HP • +1% Chí Mạng • +6ms Deflect / mỗi điểm Thiên Phú',
    perPoint: { atkPct: 0.02, maxHp: 6, critChance: 0.01, parryBonusMs: 6 },
  },
  greatsword: {
    classId: 'greatsword',
    branches: { leftVi: 'TRỌNG KÍCH', rightVi: 'PHÁ GIÁP', bottomVi: 'THÀNH LŨY', leftEn: 'HEAVY CLEAVE', rightEn: 'SHATTER', bottomEn: 'BASTION' },
    summaryVi: '+3.5% CÔNG • +10 HP • +4% Phản Đòn / mỗi điểm Thiên Phú',
    perPoint: { atkPct: 0.035, maxHp: 10, thorns: 0.04 },
  },
  katana: {
    classId: 'katana',
    branches: { leftVi: 'CƯ HỢP', rightVi: 'TỐC TRẢM', bottomVi: 'PHẢN KIẾM', leftEn: 'IAIDO', rightEn: 'FLASH CUT', bottomEn: 'COUNTER' },
    summaryVi: '+2% Chí Mạng • +5% ST Chí Mạng • +10ms Deflect / mỗi điểm Thiên Phú',
    perPoint: { critChance: 0.02, critDamageMult: 0.05, parryBonusMs: 10 },
  },
  battleaxe: {
    classId: 'battleaxe',
    branches: { leftVi: 'CUỒNG NỘ', rightVi: 'HUYẾT CHIẾN', bottomVi: 'BẤT KHUẤT', leftEn: 'RAGE', rightEn: 'BLOODLUST', bottomEn: 'UNYIELDING' },
    summaryVi: '+3% CÔNG • +0.8% Hút Máu • +2% Tốc Đánh / mỗi điểm Thiên Phú',
    perPoint: { atkPct: 0.03, lifesteal: 0.008, attackSpeedPct: 0.02 },
  },
  spear: {
    classId: 'spear',
    branches: { leftVi: 'XUYÊN THẤU', rightVi: 'LONG THƯƠNG', bottomVi: 'TRẬN PHÁP', leftEn: 'PIERCE', rightEn: 'DRAGON LANCE', bottomEn: 'PHALANX' },
    summaryVi: '+2.5% CÔNG • +1.5% Chí Mạng • +8ms Deflect / mỗi điểm Thiên Phú',
    perPoint: { atkPct: 0.025, critChance: 0.015, parryBonusMs: 8 },
  },
  twin_daggers: {
    classId: 'twin_daggers',
    branches: { leftVi: 'ÁM SÁT', rightVi: 'BÓNG ĐÊM', bottomVi: 'THÂN PHÁP', leftEn: 'ASSASSIN', rightEn: 'NIGHTBLADE', bottomEn: 'EVASION' },
    summaryVi: '+3% Tốc Đánh • +2.5% Tốc Chạy • +1.8% Chí Mạng / mỗi điểm Thiên Phú',
    perPoint: { attackSpeedPct: 0.03, moveSpeedPct: 0.025, critChance: 0.018 },
  },
  warhammer: {
    classId: 'warhammer',
    branches: { leftVi: 'CHẤN ĐỊA', rightVi: 'THÁNH CHÙY', bottomVi: 'THIẾT BÍCH', leftEn: 'QUAKE', rightEn: 'PALADIN', bottomEn: 'FORTRESS' },
    summaryVi: '+14 HP • +8 Guard • +5% Phản Đòn / mỗi điểm Thiên Phú',
    perPoint: { maxHp: 14, maxGuard: 8, thorns: 0.05 },
  },
  scythe: {
    classId: 'scythe',
    branches: { leftVi: 'THU HOẠCH', rightVi: 'TỬ KHÍ', bottomVi: 'BẤT TỬ', leftEn: 'REAP', rightEn: 'SOUL REND', bottomEn: 'UNDYING' },
    summaryVi: '+1.2% Hút Máu • +2.5% CÔNG • +1.5% Giảm Hồi Chiêu / mỗi điểm Thiên Phú',
    perPoint: { lifesteal: 0.012, atkPct: 0.025, cdr: 0.015 },
  },
  rapier: {
    classId: 'rapier',
    branches: { leftVi: 'XUYÊN TÂM', rightVi: 'KIẾM VŨ', bottomVi: 'PHẢN ĐÒN', leftEn: 'HEARTSEEKER', rightEn: 'FENCING', bottomEn: 'RIPOSTE' },
    summaryVi: '+14ms Deflect • +2% Chí Mạng • +2.5% Tốc Đánh / mỗi điểm Thiên Phú',
    perPoint: { parryBonusMs: 14, critChance: 0.02, attackSpeedPct: 0.025 },
  },
  bow: {
    classId: 'bow',
    branches: { leftVi: 'XẠ THỦ TỤ LỰC', rightVi: 'PHONG TIỄN', bottomVi: 'SINH TỒN', leftEn: 'MARKSMAN', rightEn: 'GALE SHOT', bottomEn: 'RANGER' },
    summaryVi: '+2% Chí Mạng • +2.5% Tốc Đánh (tụ cung nhanh) • +2% Tốc Chạy / mỗi điểm Thiên Phú',
    perPoint: { critChance: 0.02, attackSpeedPct: 0.025, moveSpeedPct: 0.02, critDamageMult: 0.03 },
  },
  staff: {
    classId: 'staff',
    branches: { leftVi: 'MA PHÁP NỔ', rightVi: 'HƯ KHÔNG', bottomVi: 'MA LỰC', leftEn: 'CATACLYSM', rightEn: 'VOID ARCANE', bottomEn: 'MANA SHIELD' },
    summaryVi: '+2.2% Giảm Hồi Chiêu • +2.5% CÔNG Phép • +4% Khắc Hệ / mỗi điểm Thiên Phú',
    perPoint: { cdr: 0.022, atkPct: 0.025, counterBonusPct: 0.04 },
  },
  gauntlets: {
    classId: 'gauntlets',
    branches: { leftVi: 'BẠO QUYỀN', rightVi: 'LIÊN HOÀN', bottomVi: 'CƯƠNG THỂ', leftEn: 'IRON FIST', rightEn: 'FLURRY', bottomEn: 'BODY GUARD' },
    summaryVi: '+3.5% Tốc Đánh • +2% Tốc Chạy • +7 Guard / mỗi điểm Thiên Phú',
    perPoint: { attackSpeedPct: 0.035, moveSpeedPct: 0.02, maxGuard: 7 },
  },
};

export function getClassTalentProfile(classId: HeroClassId | undefined): ClassTalentProfile {
  return (classId && CLASS_TALENT_PROFILES[classId]) || CLASS_TALENT_PROFILES.longsword;
}

export function countSpentTalentPoints(talents: TalentRanks): number {
  let total = 0;
  for (const val of Object.values(talents)) {
    total += Math.max(0, Math.floor(val ?? 0));
  }
  return total;
}

export function computeClassTalentBonus(classId: HeroClassId, talents: TalentRanks): ComputedClassTalentBonus {
  const spentPoints = countSpentTalentPoints(talents);
  const p = getClassTalentProfile(classId).perPoint;
  return {
    spentPoints,
    atkPct: (p.atkPct ?? 0) * spentPoints,
    maxHp: Math.round((p.maxHp ?? 0) * spentPoints),
    maxGuard: Math.round((p.maxGuard ?? 0) * spentPoints),
    critChance: (p.critChance ?? 0) * spentPoints,
    critDamageMult: (p.critDamageMult ?? 0) * spentPoints,
    attackSpeedPct: (p.attackSpeedPct ?? 0) * spentPoints,
    moveSpeedPct: (p.moveSpeedPct ?? 0) * spentPoints,
    cdr: (p.cdr ?? 0) * spentPoints,
    lifesteal: (p.lifesteal ?? 0) * spentPoints,
    parryBonusMs: Math.round((p.parryBonusMs ?? 0) * spentPoints),
    thorns: (p.thorns ?? 0) * spentPoints,
    counterBonusPct: (p.counterBonusPct ?? 0) * spentPoints,
  };
}

export function formatClassTalentBonusSummary(bonus: ComputedClassTalentBonus): string {
  if (bonus.spentPoints <= 0) return 'Chưa cộng điểm — cộng điểm Thiên Phú để kích hoạt buff đặc thù Class!';
  const parts: string[] = [];
  if (bonus.atkPct > 0) parts.push(`CÔNG +${Math.round(bonus.atkPct * 100)}%`);
  if (bonus.maxHp > 0) parts.push(`HP +${bonus.maxHp}`);
  if (bonus.maxGuard > 0) parts.push(`GRD +${bonus.maxGuard}`);
  if (bonus.critChance > 0) parts.push(`CM +${Math.round(bonus.critChance * 100)}%`);
  if (bonus.critDamageMult > 0) parts.push(`STCM +${Math.round(bonus.critDamageMult * 100)}%`);
  if (bonus.attackSpeedPct > 0) parts.push(`TĐĐ +${Math.round(bonus.attackSpeedPct * 100)}%`);
  if (bonus.moveSpeedPct > 0) parts.push(`TĐC +${Math.round(bonus.moveSpeedPct * 100)}%`);
  if (bonus.cdr > 0) parts.push(`CDR +${Math.round(bonus.cdr * 100)}%`);
  if (bonus.lifesteal > 0) parts.push(`HÚT +${(bonus.lifesteal * 100).toFixed(1)}%`);
  if (bonus.parryBonusMs > 0) parts.push(`DEFLECT +${bonus.parryBonusMs}ms`);
  if (bonus.thorns > 0) parts.push(`PHẢN +${Math.round(bonus.thorns * 100)}%`);
  if (bonus.counterBonusPct > 0) parts.push(`KHẮC HỆ +${Math.round(bonus.counterBonusPct * 100)}%`);
  return parts.join(' • ');
}
