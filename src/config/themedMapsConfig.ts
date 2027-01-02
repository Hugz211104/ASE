import type { VfxSpriteKey } from '../combat/VfxSprites';

export type ThemedMapId =
  | 'sakura_shrine'
  | 'amber_canyon'
  | 'celestial_glacier'
  | 'magma_caldera'
  | 'emerald_marsh'
  | 'tempest_citadel';

export type ThemedMapLayoutKind =
  | 'bridge_shrine'
  | 'sunken_oasis'
  | 'frozen_lake'
  | 'crater_moat'
  | 'boardwalk_marsh'
  | 'storm_island';

export interface ThemedMapSpec {
  readonly id: ThemedMapId;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly subtitleVi: string;
  readonly layout: ThemedMapLayoutKind;
  readonly cols: number;
  readonly rows: number;
  readonly palette: {
    readonly groundBase: string;
    readonly groundAlt: string;
    readonly groundDetail: string;
    readonly pathBase: string;
    readonly pathEdge: string;
    readonly liquidDeep: string;
    readonly liquidMid: string;
    readonly liquidEdge: string;
    readonly liquidFoam: string;
    readonly treePrimary: string;
    readonly treeHighlight: string;
    readonly treeShadow: string;
    readonly trunk: string;
    readonly stoneBase: string;
    readonly stoneTop: string;
    readonly accentGlow: number;
    readonly sunbeamColor: number;
    readonly particleColor: number;
    readonly nightTint: number;
    readonly nightAlpha: number;
  };
  readonly sigilKey: string;
  readonly sigilTint: number;
  readonly primaryVfx: VfxSpriteKey;
  readonly secondaryVfx: VfxSpriteKey;
  readonly landmarkLabelVi: string;
  readonly featureLabels: ReadonlyArray<{ readonly label: string; readonly tx: number; readonly ty: number }>;
}

export const THEMED_MAPS: readonly ThemedMapSpec[] = [
  {
    id: 'sakura_shrine',
    nameVi: 'Đảo Anh Đào Hoàng Hôn',
    nameEn: 'Sunset Sakura Shrine',
    subtitleVi: 'Đền cổ dưới tán hoa anh đào & cầu son soi bóng hồ sen',
    layout: 'bridge_shrine',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#3c7548',
      groundAlt: '#468552',
      groundDetail: '#f9a8d4',
      pathBase: '#d4c3a3',
      pathEdge: '#a99471',
      liquidDeep: '#1d4f6e',
      liquidMid: '#2d7fa3',
      liquidEdge: '#5cb5d6',
      liquidFoam: '#fce7f3',
      treePrimary: '#f472b6',
      treeHighlight: '#fbcfe8',
      treeShadow: '#9d174d',
      trunk: '#5c3a24',
      stoneBase: '#7f1d1d',
      stoneTop: '#dc2626',
      accentGlow: 0xf9a8d4,
      sunbeamColor: 0xfde68a,
      particleColor: 0xfbcfe8,
      nightTint: 0x1e1136,
      nightAlpha: 0.44,
    },
    sigilKey: 'genshin_healing_seal',
    sigilTint: 0xf9a8d4,
    primaryVfx: 'vfx_heal_lotus',
    secondaryVfx: 'vfx_magic_heal',
    landmarkLabelVi: 'ĐỀN HOA ANH ĐÀO',
    featureLabels: [
      { label: 'CẦU SON HỒ SEN', tx: 20, ty: 15 },
      { label: 'ĐỀN CHÍNH', tx: 20, ty: 6 },
      { label: 'VƯỜN HOA TÂY', tx: 8, ty: 15 },
      { label: 'AM TRÀ ĐÔNG', tx: 32, ty: 15 },
    ],
  },
  {
    id: 'amber_canyon',
    nameVi: 'Hẻm Núi Hổ Phách',
    nameEn: 'Amber Desert Canyon',
    subtitleVi: 'Ốc đảo ngọc lam giữa sa mạc đá đỏ & phế tích cổ đại',
    layout: 'sunken_oasis',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#c79250',
      groundAlt: '#d4a160',
      groundDetail: '#a67236',
      pathBase: '#e3c89c',
      pathEdge: '#b89462',
      liquidDeep: '#155e75',
      liquidMid: '#0e7490',
      liquidEdge: '#22d3ee',
      liquidFoam: '#cffafe',
      treePrimary: '#2f855a',
      treeHighlight: '#68d391',
      treeShadow: '#1e4d36',
      trunk: '#784824',
      stoneBase: '#8f5f32',
      stoneTop: '#d9a773',
      accentGlow: 0xfbbf24,
      sunbeamColor: 0xfef08a,
      particleColor: 0xfde68a,
      nightTint: 0x161229,
      nightAlpha: 0.46,
    },
    sigilKey: 'genshin_sigil_6',
    sigilTint: 0xfbbf24,
    primaryVfx: 'vfx_sun_pillar',
    secondaryVfx: 'vfx_golden_quake',
    landmarkLabelVi: 'ỐC ĐẢO HỔ PHÁCH',
    featureLabels: [
      { label: 'ĐÀI MẶT TRỜI', tx: 20, ty: 6 },
      { label: 'HỒ ỐC ĐẢO', tx: 20, ty: 16 },
      { label: 'PHẾ TÍCH TÂY', tx: 8, ty: 12 },
      { label: 'TRẠM ĐOÀN BUÔN', tx: 32, ty: 19 },
    ],
  },
  {
    id: 'celestial_glacier',
    nameVi: 'Đỉnh Băng Tinh Vân',
    nameEn: 'Celestial Glacier Sanctum',
    subtitleVi: 'Hồ gương băng giá phản chiếu tinh vân & cổ trận tuyết trắng',
    layout: 'frozen_lake',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#cad9e8',
      groundAlt: '#dce8f5',
      groundDetail: '#9fb6cc',
      pathBase: '#5d738d',
      pathEdge: '#3e526b',
      liquidDeep: '#132d52',
      liquidMid: '#1e4d80',
      liquidEdge: '#67e8f9',
      liquidFoam: '#e0f2fe',
      treePrimary: '#2a5f78',
      treeHighlight: '#bae6fd',
      treeShadow: '#163547',
      trunk: '#475569',
      stoneBase: '#334155',
      stoneTop: '#94a3b8',
      accentGlow: 0x67e8f9,
      sunbeamColor: 0xe0f2fe,
      particleColor: 0xa5f3fc,
      nightTint: 0x0b1630,
      nightAlpha: 0.42,
    },
    sigilKey: 'genshin_sigil_2',
    sigilTint: 0x67e8f9,
    primaryVfx: 'vfx_frost_vortex',
    secondaryVfx: 'vfx_constellation',
    landmarkLabelVi: 'THÁNH ĐÀI TINH VÂN',
    featureLabels: [
      { label: 'HỒ GƯƠNG BĂNG', tx: 20, ty: 15 },
      { label: 'ĐÀI TINH VÂN', tx: 20, ty: 7 },
      { label: 'RỪNG THÔNG TUYẾT', tx: 7, ty: 16 },
      { label: 'TRỤ BĂNG CỔ', tx: 33, ty: 16 },
    ],
  },
  {
    id: 'magma_caldera',
    nameVi: 'Miệng Núi Lửa Tro Tàn',
    nameEn: 'Obsidian Magma Caldera',
    subtitleVi: 'Lò rèn hắc diện thạch bao quanh bởi dòng dung nham rực lửa',
    layout: 'crater_moat',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#33282a',
      groundAlt: '#3f3033',
      groundDetail: '#5c4138',
      pathBase: '#574642',
      pathEdge: '#271c1e',
      liquidDeep: '#7c2d12',
      liquidMid: '#ea580c',
      liquidEdge: '#f97316',
      liquidFoam: '#fef08a',
      treePrimary: '#4a3533',
      treeHighlight: '#f97316',
      treeShadow: '#1f1415',
      trunk: '#291d1d',
      stoneBase: '#27272a',
      stoneTop: '#71717a',
      accentGlow: 0xf97316,
      sunbeamColor: 0xfb923c,
      particleColor: 0xfde047,
      nightTint: 0x1a0b0b,
      nightAlpha: 0.36,
    },
    sigilKey: 'genshin_sigil_1',
    sigilTint: 0xf97316,
    primaryVfx: 'vfx_lava_pillar',
    secondaryVfx: 'vfx_pixel_fire',
    landmarkLabelVi: 'TẾ ĐÀN HẮC DIỆN',
    featureLabels: [
      { label: 'DÒNG DUNG NHAM', tx: 10, ty: 15 },
      { label: 'TẾ ĐÀN LỬA', tx: 20, ty: 15 },
      { label: 'CẦU BAZAN BẮC', tx: 20, ty: 7 },
      { label: 'CẦU BAZAN NAM', tx: 20, ty: 23 },
    ],
  },
  {
    id: 'emerald_marsh',
    nameVi: 'Đầm Lầy Linh Mộc',
    nameEn: 'Bioluminescent Spirit Marsh',
    subtitleVi: 'Cầu gỗ uốn lượn qua vùng nước phát quang & rễ cây cổ thụ',
    layout: 'boardwalk_marsh',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#234535',
      groundAlt: '#2c5441',
      groundDetail: '#2dd4bf',
      pathBase: '#7c5534',
      pathEdge: '#472d18',
      liquidDeep: '#103332',
      liquidMid: '#184f4a',
      liquidEdge: '#2dd4bf',
      liquidFoam: '#99f6e4',
      treePrimary: '#1f6148',
      treeHighlight: '#5eead4',
      treeShadow: '#123326',
      trunk: '#453122',
      stoneBase: '#334e47',
      stoneTop: '#6b9080',
      accentGlow: 0x2dd4bf,
      sunbeamColor: 0x99f6e4,
      particleColor: 0x5eead4,
      nightTint: 0x061f1e,
      nightAlpha: 0.4,
    },
    sigilKey: 'genshin_healing_seal',
    sigilTint: 0x2dd4bf,
    primaryVfx: 'vfx_magic_roots',
    secondaryVfx: 'vfx_mist_wisp',
    landmarkLabelVi: 'ĐÀI RỄ LINH MỘC',
    featureLabels: [
      { label: 'CẦU VÁN GỖ', tx: 20, ty: 15 },
      { label: 'AO PHÁT QUANG', tx: 10, ty: 11 },
      { label: 'GỐC LINH MỘC', tx: 20, ty: 7 },
      { label: 'BÃI SƯƠNG ĐÔNG', tx: 30, ty: 19 },
    ],
  },
  {
    id: 'tempest_citadel',
    nameVi: 'Đền Sấm Vực Không',
    nameEn: 'Tempest Sky Citadel',
    subtitleVi: 'Thành cổ lơ lửng giữa vực mây sấm sét & cột thu lôi cổ',
    layout: 'storm_island',
    cols: 40,
    rows: 30,
    palette: {
      groundBase: '#364559',
      groundAlt: '#43556d',
      groundDetail: '#38bdf8',
      pathBase: '#cbd5e1',
      pathEdge: '#64748b',
      liquidDeep: '#090f1d',
      liquidMid: '#131f3a',
      liquidEdge: '#1e3a5f',
      liquidFoam: '#38bdf8',
      treePrimary: '#3b526b',
      treeHighlight: '#7dd3fc',
      treeShadow: '#1e293b',
      trunk: '#475569',
      stoneBase: '#475569',
      stoneTop: '#e2e8f0',
      accentGlow: 0x38bdf8,
      sunbeamColor: 0xbae6fd,
      particleColor: 0x7dd3fc,
      nightTint: 0x050914,
      nightAlpha: 0.48,
    },
    sigilKey: 'genshin_sigil_2',
    sigilTint: 0x38bdf8,
    primaryVfx: 'vfx_sky_lightning',
    secondaryVfx: 'vfx_wind_gust',
    landmarkLabelVi: 'THÁP LÔI CỔ ĐẠI',
    featureLabels: [
      { label: 'VỰC MÂY SẤM', tx: 7, ty: 15 },
      { label: 'ĐÀI LÔI ĐÌNH', tx: 20, ty: 15 },
      { label: 'TRỤ BẮC', tx: 20, ty: 6 },
      { label: 'TRỤ NAM', tx: 20, ty: 24 },
    ],
  },
];

export function getThemedMapSpec(id: string): ThemedMapSpec {
  return THEMED_MAPS.find((m) => m.id === id) ?? THEMED_MAPS[0];
}
