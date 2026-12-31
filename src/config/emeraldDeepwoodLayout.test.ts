import { describe, expect, it } from 'vitest';
import {
  DEEPWOOD_AREAS,
  DEEPWOOD_CREEK_BOUNDS,
  DEEPWOOD_LANDMARK_SOLIDS,
  DEEPWOOD_ROUTES,
  collectDeepwoodWaterSolidTiles,
} from './emeraldDeepwoodLayout';
import { WORLD_CONFIG } from './worldConfig';
import { generateWorldMap } from '../world/WorldMapGenerator';

function bfsReachable(solidGrid: boolean[][], startX: number, startY: number): Set<string> {
  const rows = solidGrid.length;
  const cols = solidGrid[0].length;
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[startX, startY]];
  visited.add(`${startX},${startY}`);
  const dirs: ReadonlyArray<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || solidGrid[ny][nx]) continue;
      const k = `${nx},${ny}`;
      if (visited.has(k)) continue;
      visited.add(k);
      queue.push([nx, ny]);
    }
  }
  return visited;
}

describe('AS-006 Emerald Deepwood 6-Area Open World Layout & Connectivity', () => {
  it('defines all 6 handcrafted areas and 3 exploration routes', () => {
    expect(DEEPWOOD_AREAS).toHaveLength(6);
    expect(new Set(DEEPWOOD_AREAS.map((a) => a.id))).toEqual(
      new Set([
        'forest_entrance',
        'green_meadow',
        'ancient_woods',
        'crystal_creek',
        'abandoned_camp',
        'ancient_ruins',
      ]),
    );
    expect(DEEPWOOD_ROUTES).toHaveLength(3);
  });

  it('generates handcrafted 64x64 Emerald Deepwood for Floor 1 and preserves FieldMazeGenerator for Floor 2+', () => {
    const f1 = generateWorldMap('FIELD', 1, 'emerald_forest', 6001);
    expect(f1.cols).toBe(64);
    expect(f1.rows).toBe(64);
    expect(f1.mapId.startsWith('emerald_deepwood_')).toBe(true);

    const f2 = generateWorldMap('FIELD', 2, 'emerald_forest', 9999);
    expect(f2.mapId.startsWith('emerald_deepwood_')).toBe(false);
  });

  it('keeps Crystal Creek bridge traversable and all 6 areas, 3 routes, 5 camps & Boss Gate BFS-reachable from South Gate', () => {
    const map = generateWorldMap('FIELD', 1, 'emerald_forest', 6001);
    const sg = WORLD_CONFIG.field.southGate;
    const ng = WORLD_CONFIG.field.northBossGate;

    // Water channel is solid except the explicitly traversable bridge
    for (const w of collectDeepwoodWaterSolidTiles()) {
      expect(map.solidGrid[w.y][w.x]).toBe(true);
    }
    const ck = DEEPWOOD_CREEK_BOUNDS;
    for (let x = ck.x1; x <= ck.x2; x += 1) {
      expect(map.solidGrid[ck.bridgeY1 + 1][x], `Bridge tile (${x},${ck.bridgeY1 + 1}) must be walkable`).toBe(false);
    }
    for (const s of DEEPWOOD_LANDMARK_SOLIDS) {
      expect(map.solidGrid[s.y][s.x]).toBe(true);
    }

    const reachable = bfsReachable(map.solidGrid, sg.tx, sg.ty);
    expect(reachable.has(`${ng.tx},${ng.ty}`), 'North Boss Gate must be reachable').toBe(true);

    for (const area of DEEPWOOD_AREAS) {
      const { x, y } = area.accessTile;
      expect(map.solidGrid[y][x], `${area.name} access (${x},${y}) must be walkable`).toBe(false);
      expect(reachable.has(`${x},${y}`), `${area.name} access (${x},${y}) must be BFS-reachable`).toBe(true);
    }

    for (const route of DEEPWOOD_ROUTES) {
      for (const wp of route.waypoints) {
        expect(reachable.has(`${wp.x},${wp.y}`), `${route.name} waypoint (${wp.x},${wp.y}) must be reachable`).toBe(true);
      }
    }

    expect(map.camps).toHaveLength(5);
    for (const camp of map.camps) {
      expect(reachable.has(`${camp.tx},${camp.ty}`), `Camp ${camp.id} (${camp.tx},${camp.ty}) must be reachable`).toBe(true);
    }
  });
});
