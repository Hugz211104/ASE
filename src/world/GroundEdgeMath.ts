import { WorldTileKind } from '../config/constants';
import type { WorldMapData } from './WorldMapGenerator';

export interface EdgeMask {
  readonly n: boolean;
  readonly s: boolean;
  readonly w: boolean;
  readonly e: boolean;
  readonly nw: boolean;
  readonly ne: boolean;
  readonly sw: boolean;
  readonly se: boolean;
}

/** Pure deterministic hash in [0, 1) for pixel-art edge variation without RNG drift. */
export function tileHash(x: number, y: number, salt = 0): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Pure neighbor predicate mask for organic auto-tiling transitions. */
export function computeEdgeMask(
  map: Pick<WorldMapData, 'rows' | 'cols' | 'tiles'>,
  row: number,
  col: number,
  match: (kind: WorldTileKind) => boolean,
): EdgeMask {
  const is = (r: number, c: number): boolean =>
    r >= 0 && r < map.rows && c >= 0 && c < map.cols && match(map.tiles[r][c]);
  return {
    n: is(row - 1, col),
    s: is(row + 1, col),
    w: is(row, col - 1),
    e: is(row, col + 1),
    nw: is(row - 1, col - 1),
    ne: is(row - 1, col + 1),
    sw: is(row + 1, col - 1),
    se: is(row + 1, col + 1),
  };
}
