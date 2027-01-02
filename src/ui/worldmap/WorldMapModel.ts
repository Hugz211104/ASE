import type { ZoneId } from '../../config/constants';
import type { BiomeId } from '../../config/environmentConfig';
import { RegionRegistry, type RegionRegistryStore } from '../../world/RegionRegistry';
import { REGION_IDS, type RegionDefinition, type RegionPersistentState } from '../../world/RegionTypes';
import type { WorldEventInstance } from '../../world/events/WorldEventTypes';

export interface WorldMapPoiView {
  readonly id: string;
  readonly name: string;
  readonly discovered: boolean;
  readonly kind: 'camp' | 'teleport' | 'dungeon' | 'treasure' | 'landmark';
  readonly xPct: number;
  readonly yPct: number;
}

export interface WorldMapTeleportView {
  readonly id: string;
  readonly label: string;
  readonly regionId: string;
  readonly unlocked: boolean;
  readonly xPct: number;
  readonly yPct: number;
}

export interface WorldMapClusterNode {
  readonly id: string;
  readonly regionId: string;
  readonly label: string;
  readonly kind: 'hub' | 'submap' | 'camp';
  readonly color: string;
  readonly xPct: number;
  readonly yPct: number;
  readonly discovered: boolean;
}

export interface WorldMapClusterEdge {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly color: string;
  readonly unlocked: boolean;
}

export interface WorldMapNodeView {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly clusterColor: string;
  readonly clusterLabel: string;
  readonly zone: ZoneId;
  readonly floor: number;
  readonly biome: BiomeId;
  readonly recommendedLevel: number;
  readonly discovered: boolean;
  readonly discoveryPct: number;
  readonly isCurrent: boolean;
  readonly canTravel: boolean;
  readonly travelReason: string;
  readonly xPct: number;
  readonly yPct: number;
  readonly neighborIds: readonly string[];
  readonly pois: readonly WorldMapPoiView[];
  readonly activeEvents: readonly WorldEventInstance[];
}

export interface WorldMapEdgeView {
  readonly fromId: string;
  readonly toId: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly unlocked: boolean;
}

export interface MapTransform {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

export interface RegionStateReader {
  getRegion(regionId: string): RegionPersistentState | undefined;
}

const REGION_LAYOUT_PCT: Readonly<Record<string, { x: number; y: number; color: string; cluster: string; desc: string }>> = {
  [REGION_IDS.havenfall]: {
    x: 20,
    y: 66,
    color: '#facc15',
    cluster: 'Làng 1 • Thành Đá',
    desc: 'Làng khởi đầu nằm trong tường thành đá kiên cố ven biển, có đài hồi phục và đền đá vào Tháp 100 Tầng.',
  },
  [REGION_IDS.emeraldDeepwood]: {
    x: 42,
    y: 52,
    color: '#4ade80',
    cluster: 'Tuyến Làng 1–2 (1/3)',
    desc: 'Rừng cổ thụ xanh thẳm với dòng suối pha lê, phế tích cổ và Slime/Goblin.',
  },
  [REGION_IDS.whisperingGlade]: {
    x: 50,
    y: 34,
    color: '#4ade80',
    cluster: 'Tuyến Làng 1–2 (2/3)',
    desc: 'Thung lũng thông sương sớm, nơi bầy Sói Hoang và Rắn Độc rình rập.',
  },
  [REGION_IDS.brambleRidge]: {
    x: 58,
    y: 22,
    color: '#84cc16',
    cluster: 'Tuyến Làng 1–2 (3/3)',
    desc: 'Đồi gai cổ thụ có trạm gác gỗ dẫn thẳng tới Làng Timberbrook.',
  },
  [REGION_IDS.timberbrook]: {
    x: 72,
    y: 20,
    color: '#fbbf24',
    cluster: 'Làng 2 • Hàng Rào Gỗ',
    desc: 'Ngôi làng nông thôn bao quanh bởi hàng rào cọc gỗ, nhà mái vàng, ruộng vườn và quảng trường lửa trại.',
  },
  [REGION_IDS.amberMeadows]: {
    x: 76,
    y: 35,
    color: '#f59e0b',
    cluster: 'Tuyến Làng 2–TP (1/4)',
    desc: 'Đồng cỏ hổ phách ấm áp với nông trại gỗ và bầy sói săn mồi.',
  },
  [REGION_IDS.stonebrookCrossing]: {
    x: 68,
    y: 49,
    color: '#38bdf8',
    cluster: 'Tuyến Làng 2–TP (2/4)',
    desc: 'Bến đá sông xanh có tháp canh đôi và tàn tích ven bờ.',
  },
  [REGION_IDS.ironFoothills]: {
    x: 79,
    y: 59,
    color: '#f97316',
    cluster: 'Tuyến Làng 2–TP (3/4)',
    desc: 'Chân đồi sắt hiểm trở với tiền đồn doanh trại đỏ của chiến binh Orc.',
  },
  [REGION_IDS.kingsCauseway]: {
    x: 70,
    y: 72,
    color: '#eab308',
    cluster: 'Tuyến Làng 2–TP (4/4)',
    desc: 'Đại lộ đá hoàng gia có 4 tháp canh xanh dẫn thẳng tới Thành Phố Ironhaven.',
  },
  [REGION_IDS.ironhaven]: {
    x: 84,
    y: 78,
    color: '#c084fc',
    cluster: 'Thành Phố Hoàng Gia',
    desc: 'Thành phố pháo đài quy mô lớn (38×30) gồm Lâu Đài Hoàng Gia, Đại Thánh Đường và Doanh Trại Kỵ Sĩ.',
  },
  [REGION_IDS.sakuraValley]: {
    x: 13,
    y: 54,
    color: '#f472b6',
    cluster: 'Nhánh Tây Cảnh Quan (1/5)',
    desc: 'Thung lũng hoa anh đào thanh bình với suối cá chép, cầu đỏ, bậc thang lên trà quán bảo tháp và đèn lồng giấy.',
  },
  [REGION_IDS.frostveilHighlands]: {
    x: 14,
    y: 36,
    color: '#7dd3fc',
    cluster: 'Nhánh Tây Cảnh Quan (2/5)',
    desc: 'Cao nguyên tuyết trắng phủ thông xanh, căn nhà gỗ lò sưởi ấm áp, hồ băng trong vắt và cực quang trên nền trời.',
  },
  [REGION_IDS.goldenwindPlains]: {
    x: 16,
    y: 17,
    color: '#eab308',
    cluster: 'Nhánh Tây Cảnh Quan (3/5)',
    desc: 'Đồng cỏ mùa thu vàng rực với đồi cối xay gió, nông trại yên bình, đồng lúa mì và dòng suối nhỏ uốn lượn.',
  },
  [REGION_IDS.luminaraGrove]: {
    x: 32,
    y: 16,
    color: '#2dd4bf',
    cluster: 'Nhánh Tây Cảnh Quan (4/5)',
    desc: 'Khu rừng linh mộc huyền ảo với cổ thụ phát sáng trên đảo trung tâm, đầm nước xanh ngọc, nấm khổng lồ và đom đóm.',
  },
  [REGION_IDS.aetherfall]: {
    x: 34,
    y: 34,
    color: '#38bdf8',
    cluster: 'Nhánh Tây Cảnh Quan (5/5)',
    desc: 'Quần đảo bay lơ lửng giữa biển mây với thánh điện cổ kính, cầu đá nối đảo phụ và thác nước đổ xuống tầng mây.',
  },
};

function classifyPoiKind(poiId: string, name: string): WorldMapPoiView['kind'] {
  const s = `${poiId} ${name}`.toLowerCase();
  if (s.includes('gate') || s.includes('portal') || s.includes('teleport')) return 'teleport';
  if (s.includes('camp') || s.includes('den') || s.includes('nest')) return 'camp';
  if (s.includes('ruin') || s.includes('dungeon')) return 'dungeon';
  if (s.includes('chest') || s.includes('treasure') || s.includes('market')) return 'treasure';
  return 'landmark';
}

function getFallbackCoords(index: number): { x: number; y: number } {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: 25 + col * 24, y: 30 + row * 28 };
}

function computePoiCoords(def: RegionDefinition, base: { x: number; y: number }, poiIdx: number, total: number): { x: number; y: number } {
  if (def.id === REGION_IDS.emeraldDeepwood) {
    const spread = [
      { dx: -10, dy: 9 },
      { dx: -3, dy: 3 },
      { dx: -11, dy: -8 },
      { dx: 11, dy: -1 },
      { dx: -6, dy: 12 },
      { dx: 4, dy: -11 },
    ];
    const off = spread[poiIdx % spread.length];
    return { x: base.x + off.dx, y: base.y + off.dy };
  }
  const angle = (Math.PI * 2 * poiIdx) / Math.max(1, total);
  return {
    x: Math.max(8, Math.min(92, base.x + Math.cos(angle) * 5.5)),
    y: Math.max(10, Math.min(90, base.y + Math.sin(angle) * 5.5)),
  };
}

export function buildWorldMapNodes(
  currentRegionId: string,
  stateReader: RegionStateReader,
  activeEvents: readonly WorldEventInstance[],
  registry: RegionRegistryStore = RegionRegistry,
): WorldMapNodeView[] {
  const allDefs = registry.getAll();
  const currentDef = registry.get(currentRegionId);
  const currentNeighbors = new Set<string>(currentDef?.neighborRegionIds ?? []);

  return allDefs.map((def, idx) => {
    const layout = REGION_LAYOUT_PCT[def.id];
    const base = layout ? { x: layout.x, y: layout.y } : getFallbackCoords(idx);
    const pState = stateReader.getRegion(def.id);
    const isScenicBranch = def.floor >= 11 && def.floor <= 15;
    const discovered =
      def.id === currentRegionId ||
      Boolean(pState?.discovered) ||
      def.id === REGION_IDS.havenfall ||
      isScenicBranch;
    const discoveredSet = new Set<string>(pState?.discoveredPOIs ?? []);
    const pois: WorldMapPoiView[] = def.pois.map((poi, pIdx) => {
      const coords = computePoiCoords(def, base, pIdx, def.pois.length);
      return {
        id: poi.id,
        name: poi.name,
        discovered: discoveredSet.has(poi.id),
        kind: classifyPoiKind(poi.id, poi.name),
        xPct: coords.x,
        yPct: coords.y,
      };
    });

    const discoveryPct =
      pois.length === 0 ? (discovered ? 100 : 0) : Math.round((pois.filter((p) => p.discovered).length / pois.length) * 100);
    const isCurrent = def.id === currentRegionId;
    const isAdjacent = currentNeighbors.has(def.id);
    const canTravel = !isCurrent && (isAdjacent || discovered);

    let travelReason = '';
    if (isCurrent) travelReason = 'Bạn đang ở khu vực này';
    else if (canTravel) travelReason = 'Sẵn sàng di chuyển';
    else travelReason = 'Chưa khám phá hoặc chưa nối tuyến';

    const regionEvents = activeEvents.filter((e) => e.regionId === def.id && e.state === 'ACTIVE');

    return {
      id: def.id,
      name: def.name,
      description: layout?.desc ?? `Vùng đất ${def.name} (cấp khuyến nghị ${def.recommendedLevel}).`,
      clusterColor: layout?.color ?? '#94a3b8',
      clusterLabel: layout?.cluster ?? 'Khu vực biên giới',
      zone: def.zone,
      floor: def.floor,
      biome: def.biome,
      recommendedLevel: def.recommendedLevel,
      discovered,
      discoveryPct,
      isCurrent,
      canTravel,
      travelReason,
      xPct: base.x,
      yPct: base.y,
      neighborIds: def.neighborRegionIds,
      pois,
      activeEvents: regionEvents,
    };
  });
}

/** Clean, uncluttered route connecting all 10 Overworld regions strictly via RegionRegistry neighbors. */
export function buildClusterGraph(nodes: readonly WorldMapNodeView[]): {
  dots: WorldMapClusterNode[];
  edges: WorldMapClusterEdge[];
} {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const edges: WorldMapClusterEdge[] = [];
  for (const node of nodes) {
    for (const nId of node.neighborIds) {
      const target = byId.get(nId);
      if (!target) continue;
      const key = node.id < nId ? `${node.id}::${nId}` : `${nId}::${node.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({
        x1: node.xPct,
        y1: node.yPct,
        x2: target.xPct,
        y2: target.yPct,
        color: target.clusterColor,
        unlocked: node.discovered || target.discovered,
      });
    }
  }
  return { dots: [], edges };
}

export function buildWorldMapTeleports(nodes: readonly WorldMapNodeView[]): WorldMapTeleportView[] {
  // 1 clean stone waystone beside each of the 3 distinct settlements (Havenfall, Timberbrook, Ironhaven Citadel)
  const spots: ReadonlyArray<{ regionId: string; id: string; label: string; x: number; y: number }> = [
    { regionId: REGION_IDS.havenfall, id: 'tp_havenfall_east', label: 'Đền Đá Havenfall', x: 33, y: 60 },
    { regionId: REGION_IDS.timberbrook, id: 'tp_timberbrook', label: 'Trụ Đá Làng Timberbrook', x: 78, y: 15 },
    { regionId: REGION_IDS.ironhaven, id: 'tp_ironhaven', label: 'Cổng Thành Ironhaven', x: 91, y: 74 },
  ];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return spots
    .filter((s) => byId.has(s.regionId))
    .map((s) => {
      const node = byId.get(s.regionId)!;
      const unlocked =
        node.isCurrent ||
        node.discovered ||
        s.id === 'tp_havenfall_east';
      return {
        id: s.id,
        label: unlocked ? `${s.label} (Đã mở)` : `${s.label} (Chưa mở)`,
        regionId: s.regionId,
        unlocked,
        xPct: s.x,
        yPct: s.y,
      };
    });
}

export function buildWorldMapEdges(nodes: readonly WorldMapNodeView[]): WorldMapEdgeView[] {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const edges: WorldMapEdgeView[] = [];

  for (const node of nodes) {
    for (const targetId of node.neighborIds) {
      const target = byId.get(targetId);
      if (!target) continue;
      const key = node.id < targetId ? `${node.id}::${targetId}` : `${targetId}::${node.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({
        fromId: node.id,
        toId: targetId,
        x1: node.xPct,
        y1: node.yPct,
        x2: target.xPct,
        y2: target.yPct,
        unlocked: node.discovered || target.discovered,
      });
    }
  }
  return edges;
}

export function clampMapTransform(zoom: number, panX: number, panY: number): MapTransform {
  const safeZoom = Math.max(0.85, Math.min(2.4, Number.isFinite(zoom) ? zoom : 1));
  const maxPan = Math.max(60, (safeZoom - 0.75) * 420);
  return {
    zoom: Number(safeZoom.toFixed(2)),
    panX: Math.max(-maxPan, Math.min(maxPan, Number.isFinite(panX) ? panX : 0)),
    panY: Math.max(-maxPan, Math.min(maxPan, Number.isFinite(panY) ? panY : 0)),
  };
}
