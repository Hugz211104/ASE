import { WorldTileKind, type TileCoord } from '../config/constants';
import { buildSolidGrid, carveRect, makeGrid } from './MapGridUtils';
import type { WorldMapData } from './WorldMapGenerator';

export const GUILD_HALL_FLOOR = 99;
export const GUILD_INTERIOR_COLS = 32;
export const GUILD_INTERIOR_ROWS = 22;

export function isGuildHallFloor(floor: number): boolean {
  return floor === GUILD_HALL_FLOOR;
}

export function isGuildHallMapId(mapId?: string): boolean {
  return mapId === 'guild_hall_interior';
}

export interface ApexBountyEntry {
  readonly id: string;
  readonly rank: string;
  readonly name: string;
  readonly known: boolean;
  readonly speciesLabel: string;
  readonly bountyCol: string;
  readonly imagePath?: string;
  readonly loreNote: string;
}

/**
 * Thất Chủng Quái Đặc Biệt treo thưởng trên Sân Khấu Lớn Hội Mạo Hiểm Giả.
 * Chỉ duy nhất Lycaron (dạng sói) có thông tin sơ bộ; 6 chủng còn lại chỉ biết tên gọi.
 */
export const SEVEN_APEX_BOUNTIES: readonly ApexBountyEntry[] = [
  {
    id: 'apex_lycaron',
    rank: 'S+',
    name: 'LYCARON',
    known: true,
    speciesLabel: 'Dạng Sói • Ma Sói Nguyệt Thực',
    bountyCol: '50.000 COL',
    imagePath: 'assets/wave4/combat/boss_alpha_wolf.png',
    loreNote: 'Sinh vật dạng sói khổng lồ mang ánh mắt lam lạnh, lần đầu xuất hiện sau đêm Havenfall rơi xuống mặt đất. Để lại dấu vuốt cháy xém quanh rừng sâu.',
  },
  {
    id: 'apex_valdris',
    rank: 'S+',
    name: 'VALDRIS',
    known: false,
    speciesLabel: '??? (Chưa rõ chủng loại)',
    bountyCol: '??? COL',
    loreNote: 'Chỉ còn ghi chép đúng tên gọi trong tàng thư đổ nát. Ngoại hình, năng lực và lãnh địa hoàn toàn là ẩn số.',
  },
  {
    id: 'apex_seraphina',
    rank: 'S+',
    name: 'SERAPHINA',
    known: false,
    speciesLabel: '??? (Chưa rõ chủng loại)',
    bountyCol: '??? COL',
    loreNote: 'Cái tên xuất hiện trong lời cảnh báo cổ trước sự kiện Havenfall. Không có bất kỳ bản phác họa nào còn sót lại.',
  },
  {
    id: 'apex_morvath',
    rank: 'S+',
    name: 'MORVATH',
    known: false,
    speciesLabel: '??? (Chưa rõ chủng loại)',
    bountyCol: '??? COL',
    loreNote: 'Hồ sơ niêm phong tuyệt mật. Mọi thợ săn từng lần theo dấu vết đều mất tích không dấu vết.',
  },
  {
    id: 'apex_ignivore',
    rank: 'S+',
    name: 'IGNIVORE',
    known: false,
    speciesLabel: '??? (Chưa rõ chủng loại)',
    bountyCol: '??? COL',
    loreNote: 'Chỉ biết danh xưng khắc trên tấm bia cháy đen. Chưa ai tận mắt chứng kiến hình dáng thật.',
  },
  {
    id: 'apex_nyxara',
    rank: 'S+',
    name: 'NYXARA',
    known: false,
    speciesLabel: '??? (Chưa rõ chủng loại)',
    bountyCol: '??? COL',
    loreNote: 'Hồ sơ trống hoàn toàn ngoài tên gọi cổ ngữ. Các học giả Hội Mạo Hiểm vẫn đang giải mã.',
  },
  {
    id: 'apex_aetherion',
    rank: 'SSS',
    name: 'AETHERION',
    known: false,
    speciesLabel: '??? (Đứng đầu Thất Chủng)',
    bountyCol: 'VÔ GIÁ',
    loreNote: 'Cái tên cuối cùng trên sân khấu treo thưởng — mọi ghi chép về nó đều bị xóa sạch sau đêm Bầu Trời Vỡ Nát.',
  },
];

export interface GuildQuestSpec {
  readonly id: string;
  readonly title: string;
  readonly rank: string;
  readonly issuer: string;
  readonly reward: string;
  readonly description: string;
  readonly isSpecial?: boolean;
}

export const GUILD_QUEST_LIST: readonly GuildQuestSpec[] = [
  {
    id: 'q_lycaron_tracks',
    title: 'Điều Tra Dấu Vết Lycaron',
    rank: 'ĐẶC BIỆT • A',
    issuer: 'Lễ Tân Hội Aria',
    reward: '+500 EXP • Huy Hiệu Săn Sói',
    description: 'Khám phá Rừng Sâu Lục Bảo và các vùng nhánh Tây để thu thập manh mối về ma sói Lycaron.',
    isSpecial: true,
  },
  {
    id: 'q_havenfall_lore',
    title: 'Bí Ẩn Đêm Havenfall Sụp Đổ',
    rank: 'ĐẶC BIỆT • S',
    issuer: 'Lễ Tân Hội Aria',
    reward: '+800 EXP • Mảnh Ký Ức Thiên Đường',
    description: 'Đọc Bia Đá Cổ tại Thánh Đường Đổ Nát Tây Bắc Havenfall và tìm hiểu nguyên nhân thành phố rơi khỏi tầng mây.',
    isSpecial: true,
  },
  {
    id: 'q_sakura_lanterns',
    title: 'Thắp Sáng 3 Đèn Lồng Anh Đào',
    rank: 'ỦY THÁC • B',
    issuer: 'Bảng Nhiệm Vụ Hội',
    reward: '+250 EXP • Rương Kho Báu',
    description: 'Đi qua cổng nhánh Tây Havenfall tới Thung Lũng Anh Đào và thắp sáng cả 3 Đèn Lồng Cổ.',
  },
  {
    id: 'q_frostveil_crystals',
    title: 'Đồng Vang Băng Tinh Frostveil',
    rank: 'ỦY THÁC • B',
    issuer: 'Bảng Nhiệm Vụ Hội',
    reward: '+300 EXP • Rương Băng Giá',
    description: 'Tiến vào Cao Nguyên Frostveil và kích hoạt 3 Trụ Băng Tinh để mở khóa rương cổ vật.',
  },
];

export const GUILD_TAVERN_TABLES: readonly TileCoord[] = [
  { x: 5, y: 12 },
  { x: 10, y: 12 },
  { x: 5, y: 16 },
  { x: 10, y: 16 },
  { x: 22, y: 13 },
  { x: 26, y: 13 },
];

export function buildGuildHallWorldMap(): WorldMapData {
  const cols = GUILD_INTERIOR_COLS;
  const rows = GUILD_INTERIOR_ROWS;
  const tiles = makeGrid(cols, rows, WorldTileKind.Stone);

  // Outer perimeter stone walls (top 3 rows are tall interior wall face)
  carveRect(tiles, 0, 0, cols - 1, 2, WorldTileKind.Wall);
  carveRect(tiles, 0, rows - 1, cols - 1, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, 0, 0, 0, rows - 1, WorldTileKind.Wall);
  carveRect(tiles, cols - 1, 0, cols - 1, rows - 1, WorldTileKind.Wall);

  // Grand Bounty Stage raised dais footprint (north-center: x=10..21, y=3..5)
  carveRect(tiles, 10, 3, 21, 5, WorldTileKind.Wall);
  // East Reception Counter (x=24..28, y=7..8)
  carveRect(tiles, 24, 7, 28, 8, WorldTileKind.Wall);
  // West Quest Board stand (x=3..5, y=4..5)
  carveRect(tiles, 3, 4, 5, 5, WorldTileKind.Wall);

  // Tavern drinking tables (2x1 solid footprint each)
  for (const tb of GUILD_TAVERN_TABLES) {
    tiles[tb.y][tb.x] = WorldTileKind.Wall;
    tiles[tb.y][tb.x + 1] = WorldTileKind.Wall;
  }

  // Structural hall pillars
  for (const [px, py] of [[13, 10], [18, 10], [13, 16], [18, 16]]) {
    tiles[py][px] = WorldTileKind.Pillar;
  }

  const solidGrid = buildSolidGrid(tiles);
  // Prevent player walking through seated tavern NPCs while keeping floor tiles underneath
  for (const [nx, ny] of [[5, 11], [10, 11], [5, 15], [22, 12]]) {
    solidGrid[ny][nx] = true;
  }
  return {
    mapId: 'guild_hall_interior',
    zone: 'TOWN',
    cols,
    rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId: 'emerald_forest',
    pathCoords: [],
    camps: [],
    shrineSpots: [],
    oreSpots: [],
    herbSpots: [],
    chestSpots: [],
  };
}
