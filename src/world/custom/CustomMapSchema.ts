import { TILE_SIZE, WorldTileKind, type TileCoord } from '../../config/constants';
import type { BiomeId } from '../../config/environmentConfig';
import { WORLD_CONFIG, type CampConfig } from '../../config/worldConfig';
import { buildSolidGrid, collectPathCoords, makeGrid } from '../MapGridUtils';
import type { WorldMapData } from '../WorldMapGenerator';
import { EDITOR_ASSET_MAP } from './EditorAssetCatalog';

export interface PlacedProp {
  readonly uid: string;
  readonly assetId: string;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly flipX: boolean;
  readonly solid: boolean;
  readonly label?: string;
}

export interface CustomMapDocument {
  readonly version: 1;
  readonly id: string;
  readonly name: string;
  readonly author?: string;
  readonly cols: number;
  readonly rows: number;
  readonly biomeId: BiomeId;
  readonly tiles: WorldTileKind[][];
  readonly extraSolids: TileCoord[];
  readonly props: PlacedProp[];
}

export type MapSubmissionStatus = 'pending' | 'approved' | 'rejected';

export interface SubmittedMapEntry {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly submittedAt: string;
  readonly status: MapSubmissionStatus;
  readonly reviewedAt?: string;
  readonly assignedFloor?: number;
  readonly doc: CustomMapDocument;
}

export type VaultPublishResult =
  | { readonly ok: true; readonly floor: number }
  | { readonly ok: false; readonly error: string };

export type CustomMapParseResult =
  | { readonly ok: true; readonly doc: CustomMapDocument }
  | { readonly ok: false; readonly error: string };

const PLAYTEST_KEY = 'aether_spire_custom_playtest_v1';
const OVERWORLD_SLOT_PREFIX = 'aether_spire_custom_overworld_f';
const MAP_VAULT_KEY = 'aether_spire_map_vault_v1';

export function createBlankCustomMap(
  id = 'custom_map_1',
  name = 'Bản Đồ Fantasy Mới',
  author = '',
): CustomMapDocument {
  const cols = WORLD_CONFIG.field.cols;
  const rows = WORLD_CONFIG.field.rows;
  const tiles = makeGrid(cols, rows, WorldTileKind.Grass);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2) {
        tiles[r][c] = WorldTileKind.Tree;
      }
    }
  }
  // Carve default central road connecting South Gate <-> North Gate
  for (let r = 4; r < rows - 4; r += 1) {
    tiles[r][31] = WorldTileKind.Dirt;
    tiles[r][32] = WorldTileKind.Dirt;
    tiles[r][33] = WorldTileKind.Dirt;
  }
  return { version: 1, id, name, author, cols, rows, biomeId: 'emerald_forest', tiles, extraSolids: [], props: [] };
}

export function worldMapToCustomDocument(map: WorldMapData, name: string): CustomMapDocument {
  const tiles = map.tiles.map((row) => [...row]);
  const props: PlacedProp[] = [];
  let seq = 1;
  const pushPoi = (assetId: string, tx: number, ty: number, label?: string): void => {
    props.push({
      uid: `p_${seq++}`,
      assetId,
      x: Math.round((tx + 0.5) * TILE_SIZE),
      y: Math.round((ty + 0.5) * TILE_SIZE),
      scale: EDITOR_ASSET_MAP.get(assetId)?.defaultScale ?? 1,
      flipX: false,
      solid: false,
      label,
    });
  };
  for (const s of map.shrineSpots) pushPoi('poi_shrine', s.x, s.y);
  for (const c of map.camps) pushPoi(c.isEliteCamp ? 'poi_elite_camp' : 'poi_camp', c.tx, c.ty, c.label);
  for (const o of map.oreSpots) pushPoi('poi_ore', o.x, o.y);
  for (const h of map.herbSpots) pushPoi('poi_herb', h.x, h.y);
  for (const ch of map.chestSpots) pushPoi('poi_chest', ch.x, ch.y);
  return {
    version: 1,
    id: `custom_${Date.now().toString(36)}`,
    name,
    cols: map.cols,
    rows: map.rows,
    biomeId: map.biomeId,
    tiles,
    extraSolids: [],
    props,
  };
}

export function serializeCustomMap(doc: CustomMapDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseCustomMapJson(raw: string): CustomMapParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return { ok: false, error: `JSON không hợp lệ: ${err instanceof Error ? err.message : String(err)}` };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Dữ liệu bản đồ phải là đối tượng JSON.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1) return { ok: false, error: 'Chỉ hỗ trợ phiên bản bản đồ version=1.' };
  if (typeof obj.id !== 'string' || typeof obj.name !== 'string') {
    return { ok: false, error: 'Thiếu trường id hoặc name.' };
  }
  const cols = typeof obj.cols === 'number' ? Math.floor(obj.cols) : 0;
  const rows = typeof obj.rows === 'number' ? Math.floor(obj.rows) : 0;
  if (cols < 16 || cols > 96 || rows < 16 || rows > 96) {
    return { ok: false, error: 'Kích thước bản đồ phải trong khoảng 16..96.' };
  }
  if (!Array.isArray(obj.tiles) || obj.tiles.length !== rows) {
    return { ok: false, error: 'Mảng tiles không khớp số hàng.' };
  }
  const tiles: WorldTileKind[][] = [];
  for (let r = 0; r < rows; r += 1) {
    const row = obj.tiles[r];
    if (!Array.isArray(row) || row.length !== cols) {
      return { ok: false, error: `Hàng tiles[${r}] không khớp số cột.` };
    }
    tiles.push(row.map((v) => (typeof v === 'number' && v >= 0 && v <= 5 ? (v as WorldTileKind) : WorldTileKind.Grass)));
  }

  const extraSolids: TileCoord[] = [];
  if (Array.isArray(obj.extraSolids)) {
    for (const pt of obj.extraSolids) {
      if (pt && typeof pt === 'object') {
        const p = pt as Record<string, unknown>;
        if (typeof p.x === 'number' && typeof p.y === 'number') {
          extraSolids.push({ x: Math.floor(p.x), y: Math.floor(p.y) });
        }
      }
    }
  }

  const props: PlacedProp[] = [];
  if (Array.isArray(obj.props)) {
    for (const item of obj.props) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Record<string, unknown>;
      if (typeof p.uid !== 'string' || typeof p.assetId !== 'string') continue;
      if (typeof p.x !== 'number' || typeof p.y !== 'number') continue;
      props.push({
        uid: p.uid,
        assetId: p.assetId,
        x: Math.round(p.x),
        y: Math.round(p.y),
        scale: typeof p.scale === 'number' ? Math.max(0.25, Math.min(3, p.scale)) : 1,
        flipX: Boolean(p.flipX),
        solid: Boolean(p.solid),
        label: typeof p.label === 'string' ? p.label : undefined,
      });
    }
  }

  const biomeId: BiomeId =
    typeof obj.biomeId === 'string' ? (obj.biomeId as BiomeId) : 'emerald_forest';
  const author = typeof obj.author === 'string' ? obj.author.trim().slice(0, 48) : undefined;

  return {
    ok: true,
    doc: { version: 1, id: obj.id, name: obj.name, author, cols, rows, biomeId, tiles, extraSolids, props },
  };
}

export function customMapToWorldMapData(doc: CustomMapDocument, floor = 1): WorldMapData {
  const tiles = doc.tiles.map((row) => [...row]);
  const solidGrid = buildSolidGrid(tiles);
  for (const s of doc.extraSolids) {
    if (s.y >= 0 && s.y < doc.rows && s.x >= 0 && s.x < doc.cols) {
      solidGrid[s.y][s.x] = true;
    }
  }

  const camps: CampConfig[] = [];
  const shrineSpots: TileCoord[] = [];
  const oreSpots: TileCoord[] = [];
  const herbSpots: TileCoord[] = [];
  const chestSpots: TileCoord[] = [];

  let campIdx = 1;
  for (const prop of doc.props) {
    const def = EDITOR_ASSET_MAP.get(prop.assetId);
    const tx = Math.max(1, Math.min(doc.cols - 2, Math.floor(prop.x / TILE_SIZE)));
    const ty = Math.max(1, Math.min(doc.rows - 2, Math.floor(prop.y / TILE_SIZE)));

    if (def?.poiKind === 'shrine') {
      shrineSpots.push({ x: tx, y: ty });
      continue;
    }
    if (def?.poiKind === 'camp' || def?.poiKind === 'elite_camp') {
      const isElite = def.poiKind === 'elite_camp';
      camps.push({
        id: `custom_camp_${campIdx++}`,
        label: prop.label ?? (isElite ? 'Trại Tinh Anh' : 'Trại Quái'),
        tx,
        ty,
        isEliteCamp: isElite,
        members: isElite ? [{ kind: 'shield', isElite: true }, { kind: 'ranged' }] : [{ kind: 'melee' }, { kind: 'ranged' }],
      });
      continue;
    }
    if (def?.poiKind === 'ore') { oreSpots.push({ x: tx, y: ty }); continue; }
    if (def?.poiKind === 'herb') { herbSpots.push({ x: tx, y: ty }); continue; }
    if (def?.poiKind === 'chest') { chestSpots.push({ x: tx, y: ty }); continue; }

    if (prop.solid && def?.solidFootprint) {
      const halfW = Math.floor(def.solidFootprint.w / 2);
      const h = def.solidFootprint.h;
      for (let dy = -h + 1; dy <= 0; dy += 1) {
        for (let dx = -halfW; dx <= halfW; dx += 1) {
          const sx = tx + dx;
          const sy = ty + dy;
          if (sy >= 0 && sy < doc.rows && sx >= 0 && sx < doc.cols) {
            solidGrid[sy][sx] = true;
          }
        }
      }
    }
  }

  return {
    mapId: `custom_map_f${floor}_${doc.id}`,
    zone: 'FIELD',
    cols: doc.cols,
    rows: doc.rows,
    tiles,
    solidGrid,
    biomeIndex: 0,
    biomeId: doc.biomeId,
    pathCoords: collectPathCoords(tiles),
    camps,
    shrineSpots,
    oreSpots,
    herbSpots,
    chestSpots,
    customProps: doc.props,
  };
}

export class CustomMapHistory {
  private readonly undoStack: string[] = [];
  private readonly redoStack: string[] = [];
  private readonly maxEntries = 30;

  pushSnapshot(doc: CustomMapDocument): void {
    this.undoStack.push(JSON.stringify(doc));
    if (this.undoStack.length > this.maxEntries) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  undo(current: CustomMapDocument): CustomMapDocument | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(JSON.stringify(current));
    const res = parseCustomMapJson(prev);
    return res.ok ? res.doc : null;
  }

  redo(current: CustomMapDocument): CustomMapDocument | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(JSON.stringify(current));
    const res = parseCustomMapJson(next);
    return res.ok ? res.doc : null;
  }

  get canUndo(): boolean { return this.undoStack.length > 0; }
  get canRedo(): boolean { return this.redoStack.length > 0; }
}

function getStorage(override?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  if (override !== undefined) return override;
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch (err) {
    return err ? null : null;
  }
}

export function savePlaytestMap(doc: CustomMapDocument, storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): boolean {
  const s = getStorage(storage);
  if (!s) return false;
  try {
    s.setItem(PLAYTEST_KEY, JSON.stringify(doc));
    return true;
  } catch (err) {
    return Boolean(err && false);
  }
}

export function loadPlaytestMap(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): CustomMapDocument | null {
  const s = getStorage(storage);
  if (!s) return null;
  try {
    const raw = s.getItem(PLAYTEST_KEY);
    if (!raw) return null;
    const res = parseCustomMapJson(raw);
    return res.ok ? res.doc : null;
  } catch (err) {
    return err ? null : null;
  }
}

export function clearPlaytestMap(storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): void {
  const s = getStorage(storage);
  if (!s) return;
  try {
    s.removeItem(PLAYTEST_KEY);
  } catch (err) {
    if (err) return;
  }
}

export function assignMapToOverworldFloor(
  floor: number,
  doc: CustomMapDocument,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): boolean {
  const s = getStorage(storage);
  if (!s) return false;
  try {
    s.setItem(`${OVERWORLD_SLOT_PREFIX}${Math.floor(floor)}`, JSON.stringify(doc));
    return true;
  } catch (err) {
    return Boolean(err && false);
  }
}

export function loadAssignedOverworldMap(
  floor: number,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): CustomMapDocument | null {
  const s = getStorage(storage);
  if (!s) return null;
  try {
    const raw = s.getItem(`${OVERWORLD_SLOT_PREFIX}${Math.floor(floor)}`);
    if (!raw) return null;
    const res = parseCustomMapJson(raw);
    return res.ok ? res.doc : null;
  } catch (err) {
    return err ? null : null;
  }
}

export function clearAssignedOverworldMap(
  floor: number,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null,
): void {
  const s = getStorage(storage);
  if (!s) return;
  try {
    s.removeItem(`${OVERWORLD_SLOT_PREFIX}${Math.floor(floor)}`);
  } catch (err) {
    if (err) return;
  }
}

type VaultStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

function saveMapVault(entries: readonly SubmittedMapEntry[], storage?: VaultStorage): boolean {
  const s = getStorage(storage);
  if (!s) return false;
  try {
    s.setItem(MAP_VAULT_KEY, JSON.stringify(entries));
    return true;
  } catch (err) {
    return Boolean(err && false);
  }
}

export function loadMapVault(storage?: VaultStorage): SubmittedMapEntry[] {
  const s = getStorage(storage);
  if (!s) return [];
  try {
    const raw = s.getItem(MAP_VAULT_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: SubmittedMapEntry[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const o = item as Record<string, unknown>;
      if (typeof o.id !== 'string' || typeof o.name !== 'string' || typeof o.author !== 'string') continue;
      if (typeof o.submittedAt !== 'string') continue;
      const st = o.status;
      if (st !== 'pending' && st !== 'approved' && st !== 'rejected') continue;
      const docRes = parseCustomMapJson(JSON.stringify(o.doc));
      if (!docRes.ok) continue;
      out.push({
        id: o.id,
        name: o.name,
        author: o.author,
        submittedAt: o.submittedAt,
        status: st,
        reviewedAt: typeof o.reviewedAt === 'string' ? o.reviewedAt : undefined,
        assignedFloor: typeof o.assignedFloor === 'number' ? Math.floor(o.assignedFloor) : undefined,
        doc: docRes.doc,
      });
    }
    return out;
  } catch (err) {
    return err ? [] : [];
  }
}

export function submitMapToVault(
  doc: CustomMapDocument,
  authorInput: string,
  storage?: VaultStorage,
): SubmittedMapEntry | null {
  const author = authorInput.trim().slice(0, 48) || doc.author?.trim() || 'Ẩn danh';
  const cleanDoc: CustomMapDocument = { ...doc, author };
  const entry: SubmittedMapEntry = {
    id: `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanDoc.name.trim() || 'Bản Đồ Không Tên',
    author,
    submittedAt: new Date().toISOString(),
    status: 'pending',
    doc: cleanDoc,
  };
  const next = [entry, ...loadMapVault(storage)];
  return saveMapVault(next, storage) ? entry : null;
}

export function reviewVaultEntry(
  entryId: string,
  status: Extract<MapSubmissionStatus, 'approved' | 'rejected'>,
  storage?: VaultStorage,
): SubmittedMapEntry | null {
  const list = loadMapVault(storage);
  let updated: SubmittedMapEntry | null = null;
  const next = list.map((e) => {
    if (e.id !== entryId) return e;
    updated = { ...e, status, reviewedAt: new Date().toISOString() };
    return updated;
  });
  if (!updated) return null;
  return saveMapVault(next, storage) ? updated : null;
}

export function publishApprovedMapToFloor(
  entryId: string,
  floor: number,
  storage?: VaultStorage,
): VaultPublishResult {
  const list = loadMapVault(storage);
  const entry = list.find((e) => e.id === entryId);
  if (!entry) return { ok: false, error: 'Không tìm thấy bản đồ trong kho duyệt.' };
  if (entry.status !== 'approved') {
    return { ok: false, error: 'Bản đồ chưa được duyệt nên không thể bỏ vào game!' };
  }
  const f = Math.max(1, Math.min(7, Math.floor(floor)));
  if (!assignMapToOverworldFloor(f, entry.doc, storage)) {
    return { ok: false, error: 'Không thể ghi bản đồ vào tầng Overworld.' };
  }
  const next = list.map((e) => (e.id === entryId ? { ...e, assignedFloor: f } : e));
  saveMapVault(next, storage);
  return { ok: true, floor: f };
}

export function deleteVaultEntry(entryId: string, storage?: VaultStorage): boolean {
  const list = loadMapVault(storage);
  const next = list.filter((e) => e.id !== entryId);
  if (next.length === list.length) return false;
  return saveMapVault(next, storage);
}
