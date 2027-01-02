import { REGION_IDS } from '../RegionTypes';
import type { NpcScheduleDefinition } from './NpcScheduleTypes';

const HF = REGION_IDS.havenfall;

/**
 * Authored, collision-free Havenfall NPC schedules covering 24 in-game hours (0..1440).
 * Every destination and waypoint lies on verified walkable Town tiles (tested against solidGrid).
 */
export const HAVENFALL_NPC_SCHEDULES: readonly NpcScheduleDefinition[] = [
  {
    npcId: 'npc_blacksmith',
    displayName: 'Thợ Rèn Brom',
    role: 'blacksmith',
    regionId: HF,
    homeLocation: { x: 8, y: 17 },
    workplaceLocation: { x: 8, y: 10 },
    tint: 0xffffff,
    moveSpeedPxPerSec: 64,
    schedule: [
      { id: 'bs_sleep', startMinute: 0, endMinute: 330, activity: 'sleep', regionId: HF, destination: { x: 8, y: 17 }, isShopOpen: false, statusText: 'Nghỉ ngơi' },
      { id: 'bs_wake', startMinute: 330, endMinute: 390, activity: 'wake', regionId: HF, destination: { x: 8, y: 17 }, isShopOpen: false, statusText: 'Chuẩn bị mở lò' },
      { id: 'bs_travel_work', startMinute: 390, endMinute: 420, activity: 'travel', regionId: HF, destination: { x: 8, y: 10 }, waypoints: [{ x: 10, y: 16 }, { x: 10, y: 10 }], isShopOpen: false, statusText: 'Đang đến lò rèn' },
      { id: 'bs_work_am', startMinute: 420, endMinute: 720, activity: 'work', regionId: HF, destination: { x: 8, y: 10 }, isShopOpen: true, statusText: 'Đang rèn vũ khí' },
      { id: 'bs_lunch', startMinute: 720, endMinute: 780, activity: 'rest', regionId: HF, destination: { x: 12, y: 14 }, waypoints: [{ x: 10, y: 10 }, { x: 12, y: 14 }], isShopOpen: true, statusText: 'Nghỉ trưa tại quảng trường' },
      { id: 'bs_work_pm', startMinute: 780, endMinute: 1080, activity: 'work', regionId: HF, destination: { x: 8, y: 10 }, waypoints: [{ x: 10, y: 12 }, { x: 8, y: 10 }], isShopOpen: true, statusText: 'Đang rèn vũ khí' },
      { id: 'bs_evening', startMinute: 1080, endMinute: 1140, activity: 'socialize', regionId: HF, destination: { x: 8, y: 6 }, waypoints: [{ x: 10, y: 10 }, { x: 10, y: 6 }, { x: 8, y: 6 }], isShopOpen: false, statusText: 'Trò chuyện trước quán trọ' },
      { id: 'bs_return', startMinute: 1140, endMinute: 1320, activity: 'return_home', regionId: HF, destination: { x: 8, y: 17 }, waypoints: [{ x: 10, y: 8 }, { x: 10, y: 16 }, { x: 8, y: 17 }], isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
      { id: 'bs_night_sleep', startMinute: 1320, endMinute: 1440, activity: 'sleep', regionId: HF, destination: { x: 8, y: 17 }, isShopOpen: false, statusText: 'Đang ngủ' },
    ],
  },
  {
    npcId: 'npc_guild_receptionist',
    displayName: 'Lễ Tân Hội Aria',
    role: 'guild_receptionist',
    regionId: HF,
    homeLocation: { x: 22, y: 17 },
    workplaceLocation: { x: 23, y: 6 },
    tint: 0x93c5fd,
    moveSpeedPxPerSec: 68,
    schedule: [
      { id: 'gr_sleep', startMinute: 0, endMinute: 390, activity: 'sleep', regionId: HF, destination: { x: 22, y: 17 }, isShopOpen: false, statusText: 'Nghỉ đêm' },
      { id: 'gr_travel', startMinute: 390, endMinute: 450, activity: 'travel', regionId: HF, destination: { x: 23, y: 6 }, waypoints: [{ x: 20, y: 16 }, { x: 20, y: 8 }, { x: 23, y: 6 }], isShopOpen: false, statusText: 'Đến Hội Mạo Hiểm' },
      { id: 'gr_work_am', startMinute: 450, endMinute: 750, activity: 'work', regionId: HF, destination: { x: 23, y: 6 }, isShopOpen: true, statusText: 'Trực quầy Hội Mạo Hiểm' },
      { id: 'gr_lunch', startMinute: 750, endMinute: 810, activity: 'rest', regionId: HF, destination: { x: 18, y: 12 }, waypoints: [{ x: 20, y: 8 }, { x: 18, y: 12 }], isShopOpen: false, statusText: 'Nghỉ trưa gần đài nước' },
      { id: 'gr_work_pm', startMinute: 810, endMinute: 1110, activity: 'work', regionId: HF, destination: { x: 23, y: 6 }, waypoints: [{ x: 20, y: 8 }, { x: 23, y: 6 }], isShopOpen: true, statusText: 'Cập nhật bảng nhiệm vụ' },
      { id: 'gr_social', startMinute: 1110, endMinute: 1230, activity: 'socialize', regionId: HF, destination: { x: 15, y: 14 }, waypoints: [{ x: 19, y: 8 }, { x: 15, y: 14 }], isShopOpen: false, statusText: 'Dạo quảng trường tối' },
      { id: 'gr_home', startMinute: 1230, endMinute: 1440, activity: 'return_home', regionId: HF, destination: { x: 22, y: 17 }, waypoints: [{ x: 20, y: 16 }, { x: 22, y: 17 }], isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
    ],
  },
  {
    npcId: 'npc_innkeeper',
    displayName: 'Chủ Quán Trọ Mira',
    role: 'innkeeper',
    regionId: HF,
    homeLocation: { x: 5, y: 6 },
    workplaceLocation: { x: 5, y: 6 },
    tint: 0xfde68a,
    moveSpeedPxPerSec: 62,
    schedule: [
      { id: 'inn_sleep', startMinute: 0, endMinute: 360, activity: 'sleep', regionId: HF, destination: { x: 5, y: 6 }, isShopOpen: true, statusText: 'Trực đêm quán trọ' },
      { id: 'inn_market', startMinute: 360, endMinute: 480, activity: 'travel', regionId: HF, destination: { x: 15, y: 19 }, waypoints: [{ x: 14, y: 6 }, { x: 14, y: 16 }, { x: 15, y: 19 }], isShopOpen: true, statusText: 'Mua nguyên liệu tại phố chợ' },
      { id: 'inn_work_day', startMinute: 480, endMinute: 1020, activity: 'work', regionId: HF, destination: { x: 5, y: 6 }, waypoints: [{ x: 14, y: 16 }, { x: 14, y: 6 }, { x: 5, y: 6 }], isShopOpen: true, statusText: 'Đón khách tại Adventurer Inn' },
      { id: 'inn_evening_host', startMinute: 1020, endMinute: 1320, activity: 'socialize', regionId: HF, destination: { x: 7, y: 6 }, isShopOpen: true, statusText: 'Thắp đèn đón lữ khách' },
      { id: 'inn_night', startMinute: 1320, endMinute: 1440, activity: 'rest', regionId: HF, destination: { x: 5, y: 6 }, isShopOpen: true, statusText: 'Đóng sổ cuối ngày' },
    ],
  },
  {
    npcId: 'npc_town_guard',
    displayName: 'Đội Trưởng Vance',
    role: 'town_guard',
    regionId: HF,
    homeLocation: { x: 15, y: 3 },
    workplaceLocation: { x: 15, y: 4 },
    tint: 0x86efac,
    moveSpeedPxPerSec: 72,
    schedule: [
      { id: 'gd_night_gate', startMinute: 0, endMinute: 360, activity: 'patrol', regionId: HF, destination: { x: 15, y: 3 }, isShopOpen: false, statusText: 'Canh gác cổng Bắc' },
      { id: 'gd_morning_plaza', startMinute: 360, endMinute: 720, activity: 'patrol', regionId: HF, destination: { x: 15, y: 9 }, waypoints: [{ x: 15, y: 6 }, { x: 15, y: 9 }], isShopOpen: false, statusText: 'Tuần tra quảng trường' },
      { id: 'gd_noon_market', startMinute: 720, endMinute: 1020, activity: 'patrol', regionId: HF, destination: { x: 15, y: 19 }, waypoints: [{ x: 13, y: 12 }, { x: 15, y: 16 }, { x: 15, y: 19 }], isShopOpen: false, statusText: 'Tuần tra phố chợ' },
      { id: 'gd_dusk_gate', startMinute: 1020, endMinute: 1440, activity: 'patrol', regionId: HF, destination: { x: 15, y: 4 }, waypoints: [{ x: 15, y: 16 }, { x: 17, y: 12 }, { x: 15, y: 4 }], isShopOpen: false, statusText: 'Gác cổng hoàng hôn' },
    ],
  },
  {
    npcId: 'npc_river_angler',
    displayName: 'Lão Câu Cá Torin',
    role: 'angler',
    regionId: HF,
    homeLocation: { x: 22, y: 18 },
    workplaceLocation: { x: 23, y: 15 },
    tint: 0x67e8f9,
    moveSpeedPxPerSec: 54,
    schedule: [
      { id: 'ag_sleep', startMinute: 0, endMinute: 360, activity: 'sleep', regionId: HF, destination: { x: 22, y: 18 }, isShopOpen: false, statusText: 'Ngủ sớm chờ bình minh' },
      { id: 'ag_pond_am', startMinute: 360, endMinute: 720, activity: 'work', regionId: HF, destination: { x: 23, y: 15 }, waypoints: [{ x: 22, y: 16 }, { x: 23, y: 15 }], isShopOpen: true, statusText: 'Câu cá bên bờ ao Havenfall' },
      { id: 'ag_pond_pm', startMinute: 720, endMinute: 1080, activity: 'work', regionId: HF, destination: { x: 23, y: 15 }, isShopOpen: true, statusText: 'Thả cần buổi chiều yên bình' },
      { id: 'ag_plaza_eve', startMinute: 1080, endMinute: 1260, activity: 'socialize', regionId: HF, destination: { x: 18, y: 12 }, waypoints: [{ x: 21, y: 14 }, { x: 18, y: 12 }], isShopOpen: false, statusText: 'Kể chuyện cá lớn ở quảng trường' },
      { id: 'ag_home', startMinute: 1260, endMinute: 1440, activity: 'return_home', regionId: HF, destination: { x: 22, y: 18 }, waypoints: [{ x: 21, y: 16 }, { x: 22, y: 18 }], isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
    ],
  },
  {
    npcId: 'npc_event_bard',
    displayName: 'Nhạc Sĩ Lyra',
    role: 'bard',
    regionId: HF,
    homeLocation: { x: 15, y: 13 },
    workplaceLocation: { x: 15, y: 13 },
    tint: 0xd8b4fe,
    moveSpeedPxPerSec: 64,
    eventOnly: true,
    schedule: [
      { id: 'bd_event_day', startMinute: 0, endMinute: 1440, activity: 'socialize', regionId: HF, destination: { x: 15, y: 13 }, isShopOpen: true, statusText: 'Biểu diễn nhân dịp lễ hội & sự kiện' },
    ],
  },
];
