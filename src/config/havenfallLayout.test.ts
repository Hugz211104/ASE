import { describe, expect, it } from 'vitest';
import {
  HAVENFALL_BUILDINGS,
  HAVENFALL_DISTRICTS,
  HAVENFALL_STALLS,
  collectHavenfallSolidTiles,
} from './havenfallLayout';
import { WORLD_CONFIG } from './worldConfig';
import { generateWorldMap } from '../world/WorldMapGenerator';

function bfsReachable(solidGrid: boolean[][], startX: number, startY: number): Set<string> {
  const rows = solidGrid.length;
  const cols = solidGrid[0].length;
  const visited = new Set<string>();
  const queue: Array<[number, number]> = [[startX, startY]];
  visited.add(`${startX},${startY}`);

  const dirs: ReadonlyArray<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (solidGrid[ny][nx]) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push([nx, ny]);
    }
  }
  return visited;
}

describe('AS-005 Havenfall 7-District Layout & Reachability', () => {
  it('defines all 7 required Havenfall districts', () => {
    const ids = HAVENFALL_DISTRICTS.map((d) => d.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids)).toEqual(
      new Set([
        'central_plaza',
        'adventurer_guild',
        'blacksmith_district',
        'market_street',
        'residential_district',
        'adventurer_inn',
        'town_gate',
      ]),
    );
  });

  it('has non-overlapping solid footprints inside Town interior bounds', () => {
    const { cols, rows } = WORLD_CONFIG.town;
    const seen = new Set<string>();
    const solids = collectHavenfallSolidTiles();
    expect(solids.length).toBeGreaterThan(0);

    for (const t of solids) {
      expect(t.x).toBeGreaterThanOrEqual(1);
      expect(t.x).toBeLessThan(cols - 1);
      expect(t.y).toBeGreaterThanOrEqual(1);
      expect(t.y).toBeLessThan(rows - 1);
      const key = `${t.x},${t.y}`;
      expect(seen.has(key), `Duplicate solid tile at ${key}`).toBe(false);
      seen.add(key);
    }

    expect(HAVENFALL_BUILDINGS.length).toBeGreaterThanOrEqual(5);
    expect(HAVENFALL_STALLS.length).toBeGreaterThanOrEqual(4);
  });

  it('stamps solid footprints into Town map and keeps all critical interactions & 7 districts BFS-reachable', () => {
    const map = generateWorldMap('TOWN', 1);
    const cfg = WORLD_CONFIG.town;

    for (const t of collectHavenfallSolidTiles()) {
      expect(map.solidGrid[t.y][t.x], `Expected solid tile at (${t.x},${t.y})`).toBe(true);
    }

    const start = cfg.spawnCenter;
    expect(map.solidGrid[start.ty][start.tx]).toBe(false);
    const reachable = bfsReachable(map.solidGrid, start.tx, start.ty);

    const criticalPoints: Array<[string, number, number]> = [
      ['spawnCenter', cfg.spawnCenter.tx, cfg.spawnCenter.ty],
      ['spawnFromNorth', cfg.spawnFromNorth.tx, cfg.spawnFromNorth.ty],
      ['fountain', cfg.fountain.tx, cfg.fountain.ty],
      ['blacksmith', cfg.blacksmith.tx, cfg.blacksmith.ty],
      ['anvilSpot', cfg.blacksmith.tx + 1, cfg.blacksmith.ty],
      ['teleportGate', cfg.teleportGate.tx, cfg.teleportGate.ty],
      ['northExitCenter', Math.floor((cfg.northExit.x1 + cfg.northExit.x2) / 2), 1],
    ];

    for (const [name, tx, ty] of criticalPoints) {
      expect(map.solidGrid[ty][tx], `${name} (${tx},${ty}) must be walkable`).toBe(false);
      expect(reachable.has(`${tx},${ty}`), `${name} (${tx},${ty}) must be BFS-reachable`).toBe(true);
    }

    for (const district of HAVENFALL_DISTRICTS) {
      const { x, y } = district.accessTile;
      expect(map.solidGrid[y][x], `${district.name} access (${x},${y}) must be walkable`).toBe(false);
      expect(reachable.has(`${x},${y}`), `${district.name} access (${x},${y}) must be BFS-reachable`).toBe(true);
    }
  });
});
