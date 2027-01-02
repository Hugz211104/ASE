import type { ScenicRegionKey } from './ScenicTilemapLayout';

export interface BakePalette {
  readonly grassBase: string;
  readonly grassDark: string;
  readonly grassLight: string;
  readonly grassLip: string;
  readonly grassTintRgba: string;
  readonly petalSpots?: readonly string[];
  readonly dirtBase: string;
  readonly dirtMid: string;
  readonly dirtDark: string;
  readonly dirtEdge: string;
  readonly stoneMortar: string;
  readonly stoneBase: string;
  readonly stoneLight: string;
  readonly stoneEdge: string;
  readonly waterDeep: string;
  readonly waterMid: string;
  readonly waterShallow: string;
  readonly waterFoam: string;
  readonly bankShadow: string;
  readonly cliffTop: string;
  readonly cliffMid: string;
  readonly cliffDark: string;
  readonly cliffCrack: string;
  readonly isSnow?: boolean;
  readonly isIce?: boolean;
  readonly isFloating?: boolean;
  readonly isBiolum?: boolean;
}

export const SCENIC_BAKE_PALETTES: Readonly<Record<ScenicRegionKey, BakePalette>> = {
  sakura_valley: {
    grassBase: '#5da658',
    grassDark: '#478649',
    grassLight: '#7ac46a',
    grassLip: '#6eb85f',
    grassTintRgba: 'rgba(105, 190, 110, 0.28)',
    petalSpots: ['#f9a8d4', '#fbcfe8', '#fde7f3'],
    dirtBase: '#cfb089',
    dirtMid: '#c19f76',
    dirtDark: '#a5825b',
    dirtEdge: '#6e583f',
    stoneMortar: '#8b7e76',
    stoneBase: '#cfc3b8',
    stoneLight: '#e5dcd2',
    stoneEdge: '#7b6d65',
    waterDeep: '#2274a5',
    waterMid: '#3697c8',
    waterShallow: '#63c5e2',
    waterFoam: '#e4f8ff',
    bankShadow: 'rgba(20, 52, 68, 0.42)',
    cliffTop: '#9c9298',
    cliffMid: '#766d78',
    cliffDark: '#524b56',
    cliffCrack: '#3a343e',
  },
  frostveil_highlands: {
    grassBase: '#dcebfa',
    grassDark: '#bdd7f0',
    grassLight: '#f3f9ff',
    grassLip: '#edf6ff',
    grassTintRgba: 'rgba(218, 236, 255, 0.72)',
    dirtBase: '#99aec4',
    dirtMid: '#869db5',
    dirtDark: '#6b829a',
    dirtEdge: '#52657b',
    stoneMortar: '#6a8096',
    stoneBase: '#b8cbe0',
    stoneLight: '#d8e7f6',
    stoneEdge: '#586d84',
    waterDeep: '#5e9fd4',
    waterMid: '#82bfed',
    waterShallow: '#b4ddfa',
    waterFoam: '#eef7ff',
    bankShadow: 'rgba(56, 92, 130, 0.36)',
    cliffTop: '#9ab0c7',
    cliffMid: '#687f96',
    cliffDark: '#44586d',
    cliffCrack: '#2d3c4c',
    isSnow: true,
    isIce: true,
  },
  goldenwind_plains: {
    grassBase: '#8fb444',
    grassDark: '#6f9235',
    grassLight: '#b3cf5a',
    grassLip: '#a6c44e',
    grassTintRgba: 'rgba(224, 196, 78, 0.24)',
    petalSpots: ['#fde047', '#fef08a', '#facc15'],
    dirtBase: '#d4ae79',
    dirtMid: '#c49961',
    dirtDark: '#a57c48',
    dirtEdge: '#6f5332',
    stoneMortar: '#8b7a62',
    stoneBase: '#d5c1a1',
    stoneLight: '#ead8bc',
    stoneEdge: '#73624b',
    waterDeep: '#287ab0',
    waterMid: '#3ca3d4',
    waterShallow: '#71d2ea',
    waterFoam: '#e9fbff',
    bankShadow: 'rgba(24, 58, 72, 0.42)',
    cliffTop: '#b09a7a',
    cliffMid: '#867054',
    cliffDark: '#5f4d37',
    cliffCrack: '#423525',
  },
  luminara_grove: {
    grassBase: '#205b52',
    grassDark: '#16433e',
    grassLight: '#2e7b6a',
    grassLip: '#2e8772',
    grassTintRgba: 'rgba(18, 92, 86, 0.56)',
    petalSpots: ['#5eead4', '#a7f3d0', '#c4b5fd'],
    dirtBase: '#456b6c',
    dirtMid: '#395b5d',
    dirtDark: '#2b474b',
    dirtEdge: '#1b3035',
    stoneMortar: '#2c4f54',
    stoneBase: '#638f8f',
    stoneLight: '#85b8b4',
    stoneEdge: '#27464b',
    waterDeep: '#0c3648',
    waterMid: '#12596e',
    waterShallow: '#2ac4b4',
    waterFoam: '#a7f7ed',
    bankShadow: 'rgba(6, 22, 32, 0.55)',
    cliffTop: '#4e7975',
    cliffMid: '#315456',
    cliffDark: '#1d363a',
    cliffCrack: '#112226',
    isBiolum: true,
  },
  aetherfall: {
    grassBase: '#53ae6a',
    grassDark: '#3f8c58',
    grassLight: '#73cc7c',
    grassLip: '#62bc71',
    grassTintRgba: 'rgba(92, 200, 128, 0.24)',
    petalSpots: ['#e0f2fe', '#fef08a', '#bae6fd'],
    dirtBase: '#cbd5e1',
    dirtMid: '#b5c2d1',
    dirtDark: '#96a6b8',
    dirtEdge: '#64748b',
    stoneMortar: '#76899e',
    stoneBase: '#dce6f0',
    stoneLight: '#f1f6fb',
    stoneEdge: '#627488',
    waterDeep: '#0e74b8',
    waterMid: '#2aa6e4',
    waterShallow: '#77d7f7',
    waterFoam: '#f0faff',
    bankShadow: 'rgba(14, 52, 92, 0.42)',
    cliffTop: '#9aaaba',
    cliffMid: '#68798e',
    cliffDark: '#415063',
    cliffCrack: '#293444',
    isFloating: true,
  },
};
