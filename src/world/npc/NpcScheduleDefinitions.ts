import { REGION_IDS } from '../RegionTypes';
import type { NpcScheduleDefinition } from './NpcScheduleTypes';

const HF = REGION_IDS.havenfall;

/**
 * Authored, collision-free Havenfall 56x42 NPC schedules spread across distinct city districts.
 * Every destination and waypoint lies on verified walkable Town tiles (tested against solidGrid).
 */
export const HAVENFALL_NPC_SCHEDULES: readonly NpcScheduleDefinition[] = [
  {
    npcId: 'npc_blacksmith',
    displayName: 'Thợ Rèn Brom',
    role: 'blacksmith',
    regionId: HF,
    homeLocation: { x: 13, y: 34 },
    workplaceLocation: { x: 13, y: 20 },
    tint: 0xffffff,
    moveSpeedPxPerSec: 64,
    schedule: [
      { id: 'bs_sleep', startMinute: 0, endMinute: 330, activity: 'sleep', regionId: HF, destination: { x: 13, y: 34 }, isShopOpen: false, statusText: 'Nghỉ ngơi' },
      { id: 'bs_wake', startMinute: 330, endMinute: 390, activity: 'wake', regionId: HF, destination: { x: 13, y: 34 }, isShopOpen: false, statusText: 'Chuẩn bị mở lò' },
      { id: 'bs_travel_work', startMinute: 390, endMinute: 420, activity: 'travel', regionId: HF, destination: { x: 13, y: 20 }, waypoints: [{ x: 13, y: 28 }, { x: 13, y: 20 }], isShopOpen: false, statusText: 'Đang đến lò rèn' },
      { id: 'bs_work_am', startMinute: 420, endMinute: 720, activity: 'work', regionId: HF, destination: { x: 13, y: 20 }, isShopOpen: true, statusText: 'Đang rèn vũ khí' },
      { id: 'bs_lunch', startMinute: 720, endMinute: 780, activity: 'rest', regionId: HF, destination: { x: 25, y: 22 }, waypoints: [{ x: 20, y: 21 }, { x: 25, y: 22 }], isShopOpen: true, statusText: 'Nghỉ trưa tại quảng trường' },
      { id: 'bs_work_pm', startMinute: 780, endMinute: 1080, activity: 'work', regionId: HF, destination: { x: 13, y: 20 }, waypoints: [{ x: 20, y: 21 }, { x: 13, y: 20 }], isShopOpen: true, statusText: 'Đang rèn vũ khí' },
      { id: 'bs_evening', startMinute: 1080, endMinute: 1140, activity: 'socialize', regionId: HF, destination: { x: 10, y: 34 }, waypoints: [{ x: 13, y: 28 }, { x: 10, y: 34 }], isShopOpen: false, statusText: 'Trò chuyện trước quán trọ' },
      { id: 'bs_return', startMinute: 1140, endMinute: 1320, activity: 'return_home', regionId: HF, destination: { x: 13, y: 34 }, isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
      { id: 'bs_night_sleep', startMinute: 1320, endMinute: 1440, activity: 'sleep', regionId: HF, destination: { x: 13, y: 34 }, isShopOpen: false, statusText: 'Đang ngủ' },
    ],
  },
  {
    npcId: 'npc_guild_receptionist',
    displayName: 'Lễ Tân Hội Aria',
    role: 'guild_receptionist',
    regionId: HF,
    homeLocation: { x: 41, y: 36 },
    workplaceLocation: { x: 43, y: 10 },
    tint: 0x93c5fd,
    moveSpeedPxPerSec: 68,
    schedule: [
      { id: 'gr_sleep', startMinute: 0, endMinute: 390, activity: 'sleep', regionId: HF, destination: { x: 41, y: 36 }, isShopOpen: false, statusText: 'Nghỉ đêm' },
      { id: 'gr_travel', startMinute: 390, endMinute: 450, activity: 'travel', regionId: HF, destination: { x: 43, y: 10 }, waypoints: [{ x: 28, y: 36 }, { x: 28, y: 10 }, { x: 43, y: 10 }], isShopOpen: false, statusText: 'Đến Hội Mạo Hiểm' },
      { id: 'gr_work_am', startMinute: 450, endMinute: 750, activity: 'work', regionId: HF, destination: { x: 43, y: 10 }, isShopOpen: true, statusText: 'Trực quầy Hội Mạo Hiểm' },
      { id: 'gr_lunch', startMinute: 750, endMinute: 810, activity: 'rest', regionId: HF, destination: { x: 31, y: 21 }, waypoints: [{ x: 28, y: 10 }, { x: 31, y: 21 }], isShopOpen: false, statusText: 'Nghỉ trưa gần đài nước' },
      { id: 'gr_work_pm', startMinute: 810, endMinute: 1110, activity: 'work', regionId: HF, destination: { x: 43, y: 10 }, waypoints: [{ x: 28, y: 10 }, { x: 43, y: 10 }], isShopOpen: true, statusText: 'Cập nhật bảng nhiệm vụ' },
      { id: 'gr_social', startMinute: 1110, endMinute: 1230, activity: 'socialize', regionId: HF, destination: { x: 28, y: 24 }, waypoints: [{ x: 28, y: 10 }, { x: 28, y: 24 }], isShopOpen: false, statusText: 'Dạo quảng trường tối' },
      { id: 'gr_home', startMinute: 1230, endMinute: 1440, activity: 'return_home', regionId: HF, destination: { x: 41, y: 36 }, waypoints: [{ x: 28, y: 36 }, { x: 41, y: 36 }], isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
    ],
  },
  {
    npcId: 'npc_innkeeper',
    displayName: 'Chủ Quán Trọ Mira',
    role: 'innkeeper',
    regionId: HF,
    homeLocation: { x: 9, y: 34 },
    workplaceLocation: { x: 9, y: 34 },
    tint: 0xfde68a,
    moveSpeedPxPerSec: 62,
    schedule: [
      { id: 'inn_sleep', startMinute: 0, endMinute: 360, activity: 'sleep', regionId: HF, destination: { x: 9, y: 34 }, isShopOpen: true, statusText: 'Trực đêm quán trọ' },
      { id: 'inn_market', startMinute: 360, endMinute: 480, activity: 'travel', regionId: HF, destination: { x: 28, y: 33 }, waypoints: [{ x: 20, y: 34 }, { x: 28, y: 33 }], isShopOpen: true, statusText: 'Mua nguyên liệu tại phố chợ' },
      { id: 'inn_work_day', startMinute: 480, endMinute: 1020, activity: 'work', regionId: HF, destination: { x: 9, y: 34 }, waypoints: [{ x: 20, y: 34 }, { x: 9, y: 34 }], isShopOpen: true, statusText: 'Đón khách tại Adventurer Inn' },
      { id: 'inn_evening_host', startMinute: 1020, endMinute: 1320, activity: 'socialize', regionId: HF, destination: { x: 11, y: 34 }, isShopOpen: true, statusText: 'Thắp đèn đón lữ khách' },
      { id: 'inn_night', startMinute: 1320, endMinute: 1440, activity: 'rest', regionId: HF, destination: { x: 9, y: 34 }, isShopOpen: true, statusText: 'Đóng sổ cuối ngày' },
    ],
  },
  {
    npcId: 'npc_town_guard',
    displayName: 'Đội Trưởng Vance',
    role: 'town_guard',
    regionId: HF,
    homeLocation: { x: 28, y: 4 },
    workplaceLocation: { x: 28, y: 5 },
    tint: 0x86efac,
    moveSpeedPxPerSec: 72,
    schedule: [
      { id: 'gd_night_gate', startMinute: 0, endMinute: 360, activity: 'patrol', regionId: HF, destination: { x: 28, y: 4 }, isShopOpen: false, statusText: 'Canh gác cổng Bắc' },
      { id: 'gd_morning_plaza', startMinute: 360, endMinute: 720, activity: 'patrol', regionId: HF, destination: { x: 28, y: 16 }, waypoints: [{ x: 28, y: 10 }, { x: 28, y: 16 }], isShopOpen: false, statusText: 'Tuần tra quảng trường' },
      { id: 'gd_noon_market', startMinute: 720, endMinute: 1020, activity: 'patrol', regionId: HF, destination: { x: 28, y: 33 }, waypoints: [{ x: 28, y: 24 }, { x: 28, y: 33 }], isShopOpen: false, statusText: 'Tuần tra đại lộ phố chợ' },
      { id: 'gd_dusk_gate', startMinute: 1020, endMinute: 1440, activity: 'patrol', regionId: HF, destination: { x: 28, y: 5 }, waypoints: [{ x: 28, y: 24 }, { x: 28, y: 10 }, { x: 28, y: 5 }], isShopOpen: false, statusText: 'Gác cổng hoàng hôn' },
    ],
  },
  {
    npcId: 'npc_river_angler',
    displayName: 'Lão Câu Cá Torin',
    role: 'angler',
    regionId: HF,
    homeLocation: { x: 45, y: 36 },
    workplaceLocation: { x: 46, y: 26 },
    tint: 0x67e8f9,
    moveSpeedPxPerSec: 54,
    schedule: [
      { id: 'ag_sleep', startMinute: 0, endMinute: 360, activity: 'sleep', regionId: HF, destination: { x: 45, y: 36 }, isShopOpen: false, statusText: 'Ngủ sớm chờ bình minh' },
      { id: 'ag_pond_am', startMinute: 360, endMinute: 720, activity: 'work', regionId: HF, destination: { x: 46, y: 26 }, waypoints: [{ x: 45, y: 30 }, { x: 46, y: 26 }], isShopOpen: true, statusText: 'Câu cá bên bờ ao Havenfall' },
      { id: 'ag_pond_pm', startMinute: 720, endMinute: 1080, activity: 'work', regionId: HF, destination: { x: 46, y: 26 }, isShopOpen: true, statusText: 'Thả cần buổi chiều yên bình' },
      { id: 'ag_plaza_eve', startMinute: 1080, endMinute: 1260, activity: 'socialize', regionId: HF, destination: { x: 32, y: 21 }, waypoints: [{ x: 45, y: 21 }, { x: 32, y: 21 }], isShopOpen: false, statusText: 'Kể chuyện cá lớn ở quảng trường' },
      { id: 'ag_home', startMinute: 1260, endMinute: 1440, activity: 'return_home', regionId: HF, destination: { x: 45, y: 36 }, waypoints: [{ x: 45, y: 26 }, { x: 45, y: 36 }], isShopOpen: false, statusText: 'Về nhà nghỉ ngơi' },
    ],
  },
  {
    npcId: 'npc_event_bard',
    displayName: 'Nhạc Sĩ Lyra',
    role: 'bard',
    regionId: HF,
    homeLocation: { x: 28, y: 23 },
    workplaceLocation: { x: 28, y: 23 },
    tint: 0xd8b4fe,
    moveSpeedPxPerSec: 64,
    eventOnly: true,
    schedule: [
      { id: 'bd_event_day', startMinute: 0, endMinute: 1440, activity: 'socialize', regionId: HF, destination: { x: 28, y: 23 }, isShopOpen: true, statusText: 'Hát khúc ca về thành phố thiên đường xưa' },
    ],
  },
];
