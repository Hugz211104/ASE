import type { MaterialId } from '../../items/ItemTypes';
import { REGION_IDS } from '../RegionTypes';
import type { DayPhase } from '../WorldClock';
import { WorldManager } from '../WorldManager';

export type RelationshipTier = 'stranger' | 'acquaintance' | 'close' | 'trusted';

export interface SeasonInfo {
  readonly seasonIndex: 0 | 1 | 2 | 3;
  readonly seasonName: string;
  readonly dayInSeason: number;
  readonly festivalName: string | null;
}

export interface NpcPersonalQuest {
  readonly titleVi: string;
  readonly material: MaterialId;
  readonly qty: number;
  readonly rewardCrystals: number;
  readonly rewardXp: number;
  readonly rewardPoints: number;
}

export interface NpcSocialProfile {
  readonly npcId: string;
  readonly name: string;
  readonly roleVi: string;
  readonly birthday: { readonly seasonIndex: 0 | 1 | 2 | 3; readonly day: number };
  readonly favoriteMaterial: MaterialId;
  readonly favoriteLabelVi: string;
  readonly dialogues: Readonly<Record<DayPhase, string>>;
  readonly festivalLineVi: string;
  readonly personalQuest: NpcPersonalQuest;
  readonly closePerkVi: string;
  readonly trustedSecretVi: string;
}

export interface NpcRelationshipRecord {
  points: number;
  lastTalkDay: number;
  lastGiftDay: number;
  questDone: boolean;
  perkClaimed: boolean;
  secretUnlocked: boolean;
}

export const SEASON_NAMES = ['Xuân', 'Hạ', 'Thu', 'Đông'] as const;
export const DAYS_PER_SEASON = 28;
const FESTIVAL_BY_SEASON: readonly string[] = [
  'Lễ Hội Hoa Xuân',
  'Hội Đèn Hạ',
  'Hội Trăng Thu',
  'Lễ Băng Đông',
];

export const TIER_LABELS_VI: Readonly<Record<RelationshipTier, string>> = {
  stranger: 'Người lạ',
  acquaintance: 'Quen biết',
  close: 'Thân thiết',
  trusted: 'Tin tưởng',
};

export const MATERIAL_LABELS_VI: Readonly<Record<MaterialId, string>> = {
  iron_ore: 'Quặng Sắt',
  crystal_shard: 'Mảnh Pha Lê',
  healing_herb: 'Thảo Dược',
  monster_fang: 'Nanh Quái Vật',
  boss_core: 'Lõi Boss',
};

export const NPC_SOCIAL_PROFILES: Readonly<Record<string, NpcSocialProfile>> = {
  npc_blacksmith: {
    npcId: 'npc_blacksmith',
    name: 'Thợ Rèn Brom',
    roleVi: 'Chủ Lò Rèn (07:00 – 18:00)',
    birthday: { seasonIndex: 1, day: 5 },
    favoriteMaterial: 'iron_ore',
    favoriteLabelVi: 'Quặng Sắt',
    dialogues: {
      dawn: 'Lửa lò vừa nhen, chờ 07:00 ta sẽ mở cửa rèn!',
      day: 'Hôm nay sắt tốt lắm! Cứ mang nguyên liệu lại đây.',
      sunset: 'Sắp tắt lửa lò rồi, còn đồ gì cần đập thì nhanh tay nhé.',
      night: 'Đêm xuống ta nghỉ tay. Thân thiết rồi ta sẽ rèn xuyên đêm cho ngươi!',
    },
    festivalLineVi: 'Lễ hội mà không rèn một thanh kiếm mới thì phí lắm!',
    personalQuest: {
      titleVi: 'Thử Thép Lò Mới',
      material: 'iron_ore',
      qty: 3,
      rewardCrystals: 2,
      rewardXp: 90,
      rewardPoints: 25,
    },
    closePerkVi: 'Công thức Rèn Đêm: Mở lò rèn cả ban đêm (18:00–07:00)!',
    trustedSecretVi: 'Bí mật Tổ Rèn: Nhận ngay 1 trang bị Sử Thi rèn riêng + 2 Mảnh Pha Lê!',
  },
  npc_guild_receptionist: {
    npcId: 'npc_guild_receptionist',
    name: 'Lễ Tân Hội Aria',
    roleVi: 'Điều Phối Hội Mạo Hiểm',
    birthday: { seasonIndex: 0, day: 12 },
    favoriteMaterial: 'crystal_shard',
    favoriteLabelVi: 'Mảnh Pha Lê',
    dialogues: {
      dawn: 'Chào buổi sáng! Bảng nhiệm vụ hôm nay vừa cập nhật xong.',
      day: 'Chúc ngươi thám hiểm an toàn ở Rừng Sâu và Hầm Ngục!',
      sunset: 'Chiều rồi, nhớ kiểm tra bình máu trước khi về nhé.',
      night: 'Quầy Hội đóng cửa rồi, hẹn sáng mai gặp lại!',
    },
    festivalLineVi: 'Hội Mạo Hiểm cũng nghỉ phép một chút để mừng lễ hội đấy!',
    personalQuest: {
      titleVi: 'Mẫu Pha Lê Khảo Sát',
      material: 'crystal_shard',
      qty: 2,
      rewardCrystals: 3,
      rewardXp: 110,
      rewardPoints: 25,
    },
    closePerkVi: 'Công thức Bùa May Mắn: +3 Thảo Dược & +2 Mảnh Pha Lê hỗ trợ!',
    trustedSecretVi: 'Mật thư Hội Trưởng: Nhận ngay trang bị Sử Thi & chìa khóa bí mật tầng sâu!',
  },
  npc_innkeeper: {
    npcId: 'npc_innkeeper',
    name: 'Chủ Quán Trọ Mira',
    roleVi: 'Quản Lý Quán Trọ & Chợ Sáng',
    birthday: { seasonIndex: 2, day: 9 },
    favoriteMaterial: 'healing_herb',
    favoriteLabelVi: 'Thảo Dược',
    dialogues: {
      dawn: 'Ta đang đi chợ sớm chọn thảo dược tươi cho bữa sáng!',
      day: 'Ghé quán nghỉ chân bất cứ lúc nào nhé lữ khách.',
      sunset: 'Quán sắp lên đèn, hương súp nóng thơm lừng cả góc phố!',
      night: 'Trời khuya gió lạnh, nghỉ lại chút cho lại sức đi.',
    },
    festivalLineVi: 'Tối nay quán giảm giá súp mật ong cho cả thị trấn!',
    personalQuest: {
      titleVi: 'Nồi Súp Hồi Phục',
      material: 'healing_herb',
      qty: 3,
      rewardCrystals: 2,
      rewardXp: 85,
      rewardPoints: 25,
    },
    closePerkVi: 'Công thức Trà Thảo Mộc: Hồi đầy HP & +3 Thảo Dược quý!',
    trustedSecretVi: 'Bí kíp Quán Trọ Cổ: Nhận 1 trang bị Sử Thi + 2 Mảnh Pha Lê!',
  },
  npc_town_guard: {
    npcId: 'npc_town_guard',
    name: 'Đội Trưởng Vance',
    roleVi: 'Tuần Tra Cổng Thành',
    birthday: { seasonIndex: 3, day: 4 },
    favoriteMaterial: 'monster_fang',
    favoriteLabelVi: 'Nanh Quái Vật',
    dialogues: {
      dawn: 'Bình minh lên rồi, cả thị trấn vẫn an toàn.',
      day: 'Nhớ giữ vững thế đỡ và canh phản đòn (Deflect) khi gặp Boss!',
      sunset: 'Hoàng hôn là lúc quái vật rục rịch ngoài rừng sâu.',
      night: 'Cổng Bắc luôn có ta canh gác, ngươi cứ yên tâm.',
    },
    festivalLineVi: 'Dù là lễ hội, đội gác vẫn không lơi lỏng đâu!',
    personalQuest: {
      titleVi: 'Chứng Tích Tuần Biên',
      material: 'monster_fang',
      qty: 3,
      rewardCrystals: 2,
      rewardXp: 100,
      rewardPoints: 25,
    },
    closePerkVi: 'Chiến kỹ Vệ Binh: Tặng +4 Quặng Sắt & +3 Nanh Quái!',
    trustedSecretVi: 'Huy hiệu Đội Trưởng: Nhận vũ khí/giáp Sử Thi bảo hộ cổng thành!',
  },
  npc_river_angler: {
    npcId: 'npc_river_angler',
    name: 'Lão Câu Cá Torin',
    roleVi: 'Ngư Ông Bên Bờ Ao Havenfall',
    birthday: { seasonIndex: 0, day: 18 },
    favoriteMaterial: 'healing_herb',
    favoriteLabelVi: 'Thảo Dược',
    dialogues: {
      dawn: 'Sương sớm trên mặt ao là lúc cá lớn hay cắn câu nhất!',
      day: 'Ngồi câu bên bờ ao ngắm mây trôi, còn gì yên bình hơn.',
      sunset: 'Mặt nước ánh vàng đẹp quá phải không cháu?',
      night: 'Lão về quảng trường kể chuyện con cá khổng lồ đây.',
    },
    festivalLineVi: 'Năm nào lễ hội lão cũng câu được một viên pha lê dưới đáy ao!',
    personalQuest: {
      titleVi: 'Mồi Câu Hương Thảo',
      material: 'healing_herb',
      qty: 2,
      rewardCrystals: 2,
      rewardXp: 80,
      rewardPoints: 25,
    },
    closePerkVi: 'Bí quyết Dò Pha Lê: Câu tặng ngay +2 Mảnh Pha Lê sáng lấp lánh!',
    trustedSecretVi: 'Bí mật Đáy Ao: Tiết lộ kho báu dưới nước (nhận trang bị Sử Thi + 3 Pha Lê)!',
  },
  npc_event_bard: {
    npcId: 'npc_event_bard',
    name: 'Nhạc Sĩ Lyra',
    roleVi: 'Khách Đặc Biệt (Sự Kiện & Lễ Hội)',
    birthday: { seasonIndex: 2, day: 21 },
    favoriteMaterial: 'crystal_shard',
    favoriteLabelVi: 'Mảnh Pha Lê',
    dialogues: {
      dawn: 'Giai điệu bình minh đang gọi thức những vùng đất bí ẩn!',
      day: 'Ta chỉ ghé Havenfall khi có Sự Kiện Thế Giới hoặc Lễ Hội Mùa!',
      sunset: 'Ánh hoàng hôn hòa tiếng đàn thật giống một bản anh hùng ca.',
      night: 'Dưới ánh sao, tiếng đàn này dành tặng riêng những lữ khách dũng cảm.',
    },
    festivalLineVi: 'Chúc mừng Lễ Hội Mùa! Cùng hòa nhịp với khúc ca Aether nào!',
    personalQuest: {
      titleVi: 'Dây Đàn Pha Lê',
      material: 'crystal_shard',
      qty: 1,
      rewardCrystals: 3,
      rewardXp: 120,
      rewardPoints: 30,
    },
    closePerkVi: 'Khúc Ca Cổ Vũ: Nhận +2 Mảnh Pha Lê & +3 Thảo Dược!',
    trustedSecretVi: 'Bản Nhạc Thất Truyền: Nhận trang bị Sử Thi huyền thoại của người du ca!',
  },
};

export function getSeasonInfo(dayIndex: number): SeasonInfo {
  const safeDay = Math.max(1, Math.floor(dayIndex));
  const zero = safeDay - 1;
  const seasonIndex = (Math.floor(zero / DAYS_PER_SEASON) % 4) as 0 | 1 | 2 | 3;
  const dayInSeason = (zero % DAYS_PER_SEASON) + 1;
  const festivalName = dayInSeason === 7 ? FESTIVAL_BY_SEASON[seasonIndex] : null;
  return {
    seasonIndex,
    seasonName: SEASON_NAMES[seasonIndex],
    dayInSeason,
    festivalName,
  };
}

export function getRelationshipTier(points: number): RelationshipTier {
  if (points >= 100) return 'trusted';
  if (points >= 60) return 'close';
  if (points >= 25) return 'acquaintance';
  return 'stranger';
}

export function isNpcBirthday(profile: NpcSocialProfile, dayIndex: number): boolean {
  const info = getSeasonInfo(dayIndex);
  return info.seasonIndex === profile.birthday.seasonIndex && info.dayInSeason === profile.birthday.day;
}

export function canEventNpcAppear(hasActiveWorldEvents: boolean, dayIndex: number): boolean {
  return hasActiveWorldEvents || getSeasonInfo(dayIndex).festivalName !== null;
}

const FLAG_PREFIX = 'npc_rel:';

function defaultRecord(): NpcRelationshipRecord {
  return { points: 0, lastTalkDay: 0, lastGiftDay: 0, questDone: false, perkClaimed: false, secretUnlocked: false };
}

function maxFlagNumber(flags: Readonly<Record<string, boolean>>, prefix: string): number {
  let max = 0;
  for (const [k, v] of Object.entries(flags)) {
    if (!v || !k.startsWith(prefix)) continue;
    const n = Number(k.slice(prefix.length));
    if (Number.isFinite(n) && n > max) max = Math.floor(n);
  }
  return max;
}

export function getNpcRelationship(npcId: string): NpcRelationshipRecord {
  if (!WorldManager.store.isInitialized) return defaultRecord();
  const flags = WorldManager.store.getRegionState(REGION_IDS.havenfall).worldFlags;
  const base = `${FLAG_PREFIX}${npcId}:`;
  return {
    points: maxFlagNumber(flags, `${base}pt:`),
    lastTalkDay: maxFlagNumber(flags, `${base}talk:`),
    lastGiftDay: maxFlagNumber(flags, `${base}gift:`),
    questDone: Boolean(flags[`${base}q`]),
    perkClaimed: Boolean(flags[`${base}p`]),
    secretUnlocked: Boolean(flags[`${base}s`]),
  };
}

export function saveNpcRelationship(npcId: string, rec: NpcRelationshipRecord): void {
  if (!WorldManager.store.isInitialized) return;
  const base = `${FLAG_PREFIX}${npcId}:`;
  const patch: Record<string, boolean> = {
    [`${base}pt:${Math.max(0, Math.floor(rec.points))}`]: true,
  };
  if (rec.lastTalkDay > 0) patch[`${base}talk:${Math.floor(rec.lastTalkDay)}`] = true;
  if (rec.lastGiftDay > 0) patch[`${base}gift:${Math.floor(rec.lastGiftDay)}`] = true;
  if (rec.questDone) patch[`${base}q`] = true;
  if (rec.perkClaimed) patch[`${base}p`] = true;
  if (rec.secretUnlocked) patch[`${base}s`] = true;
  WorldManager.store.updateRegionState(REGION_IDS.havenfall, { worldFlags: patch });
}

export function getNpcTier(npcId: string): RelationshipTier {
  return getRelationshipTier(getNpcRelationship(npcId).points);
}

export function talkWithNpc(npcId: string, dayIndex: number): { record: NpcRelationshipRecord; gained: number } {
  const rec = getNpcRelationship(npcId);
  let gained = 0;
  if (rec.lastTalkDay !== dayIndex) {
    gained = 5;
    rec.points += gained;
    rec.lastTalkDay = dayIndex;
    saveNpcRelationship(npcId, rec);
  }
  return { record: rec, gained };
}

export function giftFavoriteToNpc(
  npcId: string,
  dayIndex: number,
  availableQty: number,
): { ok: boolean; record: NpcRelationshipRecord; gained: number; birthdayBonus: boolean; error?: string } {
  const profile = NPC_SOCIAL_PROFILES[npcId];
  const rec = getNpcRelationship(npcId);
  if (!profile) return { ok: false, record: rec, gained: 0, birthdayBonus: false, error: 'Không tìm thấy NPC.' };
  if (rec.lastGiftDay === dayIndex) {
    return { ok: false, record: rec, gained: 0, birthdayBonus: false, error: 'Hôm nay bạn đã tặng quà rồi!' };
  }
  if (availableQty < 1) {
    return { ok: false, record: rec, gained: 0, birthdayBonus: false, error: `Cần 1 ${profile.favoriteLabelVi}.` };
  }
  const birthdayBonus = isNpcBirthday(profile, dayIndex);
  const gained = birthdayBonus ? 45 : 15;
  rec.points += gained;
  rec.lastGiftDay = dayIndex;
  saveNpcRelationship(npcId, rec);
  return { ok: true, record: rec, gained, birthdayBonus };
}
