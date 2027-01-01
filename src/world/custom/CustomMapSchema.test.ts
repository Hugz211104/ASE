import { describe, expect, it } from 'vitest';
import { TILE_SIZE, WorldTileKind } from '../../config/constants';
import {
  CustomMapHistory,
  assignMapToOverworldFloor,
  clearAssignedOverworldMap,
  createBlankCustomMap,
  customMapToWorldMapData,
  deleteVaultEntry,
  loadAssignedOverworldMap,
  loadMapVault,
  parseCustomMapJson,
  publishApprovedMapToFloor,
  reviewVaultEntry,
  serializeCustomMap,
  submitMapToVault,
} from './CustomMapSchema';

describe('CustomMapSchema', () => {
  it('round-trips JSON serialization and rejects malformed payloads safely', () => {
    const doc = createBlankCustomMap('test_village', 'Làng Pha Lê');
    doc.props.push({
      uid: 'p1',
      assetId: 'blue_castle',
      x: 20 * TILE_SIZE,
      y: 20 * TILE_SIZE,
      scale: 0.75,
      flipX: true,
      solid: true,
    });
    const parsed = parseCustomMapJson(serializeCustomMap(doc));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.doc.name).toBe('Làng Pha Lê');
      expect(parsed.doc.props).toHaveLength(1);
      expect(parsed.doc.props[0].flipX).toBe(true);
    }

    expect(parseCustomMapJson('{invalid').ok).toBe(false);
    expect(parseCustomMapJson(JSON.stringify({ version: 2 })).ok).toBe(false);
  });

  it('stamps solid building footprints and extracts gameplay POIs into WorldMapData', () => {
    const doc = createBlankCustomMap('poi_test', 'POI Test');
    doc.props.push(
      { uid: 'b1', assetId: 'blue_tower', x: 25 * TILE_SIZE + 16, y: 25 * TILE_SIZE + 16, scale: 0.66, flipX: false, solid: true },
      { uid: 's1', assetId: 'poi_shrine', x: 18 * TILE_SIZE + 16, y: 30 * TILE_SIZE + 16, scale: 1, flipX: false, solid: false },
      { uid: 'c1', assetId: 'poi_elite_camp', x: 40 * TILE_SIZE + 16, y: 22 * TILE_SIZE + 16, scale: 1, flipX: false, solid: false },
    );
    const wm = customMapToWorldMapData(doc, 2);
    expect(wm.mapId).toBe('custom_map_f2_poi_test');
    expect(wm.solidGrid[25][25]).toBe(true);
    expect(wm.shrineSpots).toEqual([{ x: 18, y: 30 }]);
    expect(wm.camps).toHaveLength(1);
    expect(wm.camps[0].isEliteCamp).toBe(true);
  });

  it('supports undo/redo snapshots and overworld floor slot assignment', () => {
    const history = new CustomMapHistory();
    const doc1 = createBlankCustomMap('h1', 'Step 1');
    history.pushSnapshot(doc1);
    const doc2 = createBlankCustomMap('h1', 'Step 2');
    doc2.tiles[10][10] = WorldTileKind.Stone;

    const undone = history.undo(doc2);
    expect(undone?.name).toBe('Step 1');
    expect(undone?.tiles[10][10]).toBe(WorldTileKind.Grass);
    const redone = history.redo(undone!);
    expect(redone?.name).toBe('Step 2');
    expect(redone?.tiles[10][10]).toBe(WorldTileKind.Stone);

    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => { mem.set(k, v); },
      removeItem: (k: string) => { mem.delete(k); },
    };
    expect(assignMapToOverworldFloor(2, doc2, store)).toBe(true);
    expect(loadAssignedOverworldMap(2, store)?.name).toBe('Step 2');
    clearAssignedOverworldMap(2, store);
    expect(loadAssignedOverworldMap(2, store)).toBeNull();
  });

  it('stores creator maps in the review vault and blocks publishing until approved', () => {
    const mem = new Map<string, string>();
    const store = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => { mem.set(k, v); },
      removeItem: (k: string) => { mem.delete(k); },
    };
    const doc = createBlankCustomMap('v_map', 'Lâu Đài Mây', 'Hung');
    const submitted = submitMapToVault(doc, 'Hung', store);
    expect(submitted).not.toBeNull();
    expect(submitted?.author).toBe('Hung');
    expect(submitted?.status).toBe('pending');
    expect(loadMapVault(store)).toHaveLength(1);

    // Pending map MUST NOT publish to an Overworld floor
    const blocked = publishApprovedMapToFloor(submitted!.id, 3, store);
    expect(blocked.ok).toBe(false);
    expect(loadAssignedOverworldMap(3, store)).toBeNull();

    // Approve -> now publishing succeeds
    expect(reviewVaultEntry(submitted!.id, 'approved', store)?.status).toBe('approved');
    const published = publishApprovedMapToFloor(submitted!.id, 3, store);
    expect(published).toEqual({ ok: true, floor: 3 });
    expect(loadAssignedOverworldMap(3, store)?.author).toBe('Hung');

    // Delete cleanly
    expect(deleteVaultEntry(submitted!.id, store)).toBe(true);
    expect(loadMapVault(store)).toHaveLength(0);
  });
});
