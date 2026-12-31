import { WorldTileKind, type TileCoord } from '../config/constants';

export function makeGrid(cols: number, rows: number, fill: WorldTileKind): WorldTileKind[][] {
  return Array.from({ length: rows }, () => Array<WorldTileKind>(cols).fill(fill));
}

export function carveRect(
  tiles: WorldTileKind[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: WorldTileKind,
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  for (let y = Math.max(0, y1); y <= Math.min(rows - 1, y2); y += 1) {
    for (let x = Math.max(0, x1); x <= Math.min(cols - 1, x2); x += 1) {
      tiles[y][x] = kind;
    }
  }
}

export function carveCircle(
  tiles: WorldTileKind[][],
  cx: number,
  cy: number,
  radius: number,
  kind: WorldTileKind,
  border: number,
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const r = Math.ceil(radius);
  const r2 = radius * radius;
  for (let y = Math.max(border, cy - r); y <= Math.min(rows - border - 1, cy + r); y += 1) {
    for (let x = Math.max(border, cx - r); x <= Math.min(cols - border - 1, cx + r); x += 1) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2) {
        tiles[y][x] = kind;
      }
    }
  }
}

export function carveLine(
  tiles: WorldTileKind[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfWidth: number,
  kind: WorldTileKind,
  border = 1,
): void {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const cx = Math.round(x1 + (x2 - x1) * t);
    const cy = Math.round(y1 + (y2 - y1) * t);
    for (let y = Math.max(border, cy - halfWidth); y <= Math.min(rows - border - 1, cy + halfWidth); y += 1) {
      for (let x = Math.max(border, cx - halfWidth); x <= Math.min(cols - border - 1, cx + halfWidth); x += 1) {
        tiles[y][x] = kind;
      }
    }
  }
}

export function buildSolidGrid(tiles: WorldTileKind[][]): boolean[][] {
  return tiles.map((row) =>
    row.map((t) => t === WorldTileKind.Tree || t === WorldTileKind.Wall || t === WorldTileKind.Pillar),
  );
}

export function collectPathCoords(tiles: WorldTileKind[][]): TileCoord[] {
  const out: TileCoord[] = [];
  for (let y = 0; y < tiles.length; y += 1) {
    for (let x = 0; x < tiles[0].length; x += 1) {
      if (tiles[y][x] === WorldTileKind.Dirt || tiles[y][x] === WorldTileKind.Stone) {
        out.push({ x, y });
      }
    }
  }
  return out;
}

export function isWalkableKind(k: WorldTileKind): boolean {
  return k !== WorldTileKind.Tree && k !== WorldTileKind.Wall && k !== WorldTileKind.Pillar;
}

export function ensureReachable(
  tiles: WorldTileKind[][],
  startX: number,
  startY: number,
  targets: readonly TileCoord[],
  border: number,
): Uint8Array {
  const rows = tiles.length;
  const cols = tiles[0].length;
  const runBfs = (): Uint8Array => {
    const visited = new Uint8Array(rows * cols);
    if (!isWalkableKind(tiles[startY][startX])) tiles[startY][startX] = WorldTileKind.Dirt;
    const qx: number[] = [startX];
    const qy: number[] = [startY];
    visited[startY * cols + startX] = 1;
    let head = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < qx.length) {
      const cx = qx[head];
      const cy = qy[head];
      head += 1;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const idx = ny * cols + nx;
        if (visited[idx] || !isWalkableKind(tiles[ny][nx])) continue;
        visited[idx] = 1;
        qx.push(nx);
        qy.push(ny);
      }
    }
    return visited;
  };

  let visited = runBfs();
  let carved = false;
  for (const tgt of targets) {
    const idx = tgt.y * cols + tgt.x;
    if (!visited[idx]) {
      carveLine(tiles, startX, startY, tgt.x, tgt.y, 1, WorldTileKind.Dirt, border);
      carved = true;
    }
  }
  if (carved) visited = runBfs();
  return visited;
}

export function pickWalkableGoblinTile(
  solidGrid?: readonly (readonly boolean[])[],
  pathCoords?: readonly TileCoord[],
): TileCoord {
  if (solidGrid && solidGrid.length > 0) {
    const rows = solidGrid.length;
    const cols = solidGrid[0]?.length ?? 0;
    const candidates: TileCoord[] = [];
    for (let y = Math.max(2, 30); y <= Math.min(rows - 3, 42); y += 1) {
      for (let x = Math.max(2, 32); x <= Math.min(cols - 3, 44); x += 1) {
        if (solidGrid[y]?.[x] === false) candidates.push({ x, y });
      }
    }
    if (candidates.length > 0) {
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
  }
  if (pathCoords && pathCoords.length > 0) {
    return pathCoords[Math.floor(pathCoords.length / 2)];
  }
  return { x: 38, y: 36 };
}
