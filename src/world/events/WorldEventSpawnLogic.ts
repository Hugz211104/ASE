export interface EventSpawnMapLike {
  readonly cols: number;
  readonly rows: number;
  readonly camps: ReadonlyArray<{ readonly id: string; readonly tx: number; readonly ty: number }>;
}

export function resolveEventSpawnTile(
  map: EventSpawnMapLike,
  eliteCampId?: string,
): { tx: number; ty: number } {
  const matched = eliteCampId ? map.camps.find((c) => c.id === eliteCampId) : undefined;
  const fallback = map.camps[map.camps.length - 1];
  if (matched) return { tx: matched.tx, ty: matched.ty };
  if (fallback) return { tx: fallback.tx, ty: fallback.ty };
  return { tx: Math.floor(map.cols / 2), ty: Math.floor(map.rows / 2) };
}

/** Rare Treasure Goblin spawn chance per Overworld visit (reduced from 100% to 20%). */
export const GOBLIN_SPAWN_CHANCE = 0.2;

export function shouldSpawnTreasureGoblin(rng: () => number = Math.random): boolean {
  return rng() < GOBLIN_SPAWN_CHANCE;
}
