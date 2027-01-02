import type Phaser from 'phaser';
import { BIOME_CONFIGS, type BiomeId } from '../config/environmentConfig';
import { EventBus } from '../core/EventBus';
import { InventorySystem } from '../items/InventorySystem';
import { RegionRegistry } from '../world/RegionRegistry';
import { WorldManager } from '../world/WorldManager';
import { getUiLayer } from './UiDom';
import './worldmap/worldmap.css';
import {
  buildClusterGraph,
  buildWorldMapNodes,
  buildWorldMapTeleports,
  clampMapTransform,
  type MapTransform,
  type WorldMapNodeView,
} from './worldmap/WorldMapModel';

const ASSET_BASE = 'assets/worldmap';

export class WorldMapOverlay {
  private root: HTMLDivElement | null = null;
  private stageEl: HTMLDivElement | null = null;
  private sidebarEl: HTMLDivElement | null = null;
  private clockPillEl: HTMLSpanElement | null = null;
  private currentRegionLabelEl: HTMLSpanElement | null = null;
  private unsubClock?: () => void;

  private nodes: WorldMapNodeView[] = [];
  private selectedRegionId = '';
  private selectedSubLabel = '';
  private transform: MapTransform = { zoom: 1, panX: 0, panY: 0 };
  private dragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private panStartX = 0;
  private panStartY = 0;

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (!this.isOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.stepSelection(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.stepSelection(-1);
    } else if (e.key === 'Enter') {
      const sel = this.nodes.find((n) => n.id === this.selectedRegionId);
      if (sel?.canTravel) {
        e.preventDefault();
        this.travelTo(sel);
      }
    }
  };

  constructor(
    _scene: Phaser.Scene,
    private readonly onClose: () => void,
  ) {}

  get isOpen(): boolean {
    return this.root !== null;
  }

  show(): void {
    if (this.root) return;
    this.transform = { zoom: 1, panX: 0, panY: 0 };
    this.refreshData();
    this.selectedRegionId = this.nodes.find((n) => n.isCurrent)?.id ?? this.nodes[0]?.id ?? '';

    const root = document.createElement('div');
    root.className = 'as-wmap-backdrop';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'World Map');

    // HEADER
    const header = document.createElement('div');
    header.className = 'as-wmap-header';
    const titleGroup = document.createElement('div');
    titleGroup.className = 'as-wmap-title-group';
    const title = document.createElement('h2');
    title.className = 'as-wmap-title';
    title.textContent = 'BẢN ĐỒ THẾ GIỚI';
    this.currentRegionLabelEl = document.createElement('span');
    this.currentRegionLabelEl.className = 'as-wmap-subtitle';
    titleGroup.append(title, this.currentRegionLabelEl);

    const meta = document.createElement('div');
    meta.className = 'as-wmap-meta';
    this.clockPillEl = document.createElement('span');
    this.clockPillEl.className = 'as-wmap-pill';
    const levelPill = document.createElement('span');
    levelPill.className = 'as-wmap-pill';
    levelPill.textContent = `LV. ${InventorySystem.level}`;
    const closeBtn = document.createElement('button');
    closeBtn.className = 'as-wmap-close';
    closeBtn.textContent = '×';
    closeBtn.title = 'Đóng (Esc / N)';
    closeBtn.addEventListener('click', () => this.onClose());
    meta.append(this.clockPillEl, levelPill, closeBtn);
    header.append(titleGroup, meta);

    // BODY (MAP + SIDEBAR)
    const body = document.createElement('div');
    body.className = 'as-wmap-body';

    const viewport = document.createElement('div');
    viewport.className = 'as-wmap-viewport';
    const stage = document.createElement('div');
    stage.className = 'as-wmap-stage';
    this.stageEl = stage;
    viewport.append(stage);
    this.bindPanZoom(viewport);

    const sidebar = document.createElement('div');
    sidebar.className = 'as-wmap-sidebar';
    this.sidebarEl = sidebar;
    body.append(viewport, sidebar);

    // FOOTER (LEGEND + CONTROLS)
    const footer = document.createElement('div');
    footer.className = 'as-wmap-footer';
    const legend = document.createElement('div');
    legend.className = 'as-wmap-legend';
    const legendItems: ReadonlyArray<[string, string]> = [
      ['marker_region.png', 'Vùng đất'],
      ['marker_player.png', 'Vị trí bạn'],
      ['marker_teleport.png', 'Cổng dịch chuyển'],
      ['marker_camp.png', 'Trại quái'],
      ['marker_event.png', 'Sự kiện'],
      ['marker_dungeon.png', 'Phế tích'],
    ];
    for (const [icon, label] of legendItems) {
      const item = document.createElement('span');
      item.className = 'as-wmap-legend-item';
      const img = document.createElement('img');
      img.src = `${ASSET_BASE}/${icon}`;
      img.alt = label;
      const txt = document.createElement('span');
      txt.textContent = label;
      item.append(img, txt);
      legend.append(item);
    }

    const controls = document.createElement('div');
    controls.className = 'as-wmap-controls';
    const zoomOutBtn = this.makeBtn('−', () => this.adjustZoom(-0.2));
    const zoomInBtn = this.makeBtn('+', () => this.adjustZoom(0.2));
    const resetBtn = this.makeBtn('Đặt lại', () => {
      this.transform = { zoom: 1, panX: 0, panY: 0 };
      this.applyTransform();
    });
    const backBtn = this.makeBtn('Đóng [Esc]', () => this.onClose());
    controls.append(zoomOutBtn, zoomInBtn, resetBtn, backBtn);
    footer.append(legend, controls);

    root.append(header, body, footer);
    getUiLayer().append(root);
    this.root = root;

    this.unsubClock = WorldManager.clock.onMinuteTick(() => this.refreshClock());
    window.addEventListener('keydown', this.onKeyDown);
    this.refreshClock();
    this.renderStage();
    this.renderSidebar();
    this.applyTransform();
  }

  hide(): void {
    if (!this.root) return;
    window.removeEventListener('keydown', this.onKeyDown);
    this.unsubClock?.();
    this.unsubClock = undefined;
    this.root.remove();
    this.root = null;
    this.stageEl = null;
    this.sidebarEl = null;
    this.clockPillEl = null;
    this.currentRegionLabelEl = null;
  }

  refreshIfOpen(): void {
    if (!this.isOpen) return;
    this.refreshData();
    this.refreshClock();
    this.renderStage();
    this.renderSidebar();
  }

  destroy(): void {
    this.hide();
  }

  private refreshData(): void {
    const zoneInfo = EventBus.getLastZone();
    const curId = zoneInfo
      ? RegionRegistry.resolveZoneToRegionId(zoneInfo.zone, zoneInfo.floor) ?? 'havenfall'
      : 'havenfall';
    const activeEvents = WorldManager.events.getActiveEvents();
    this.nodes = buildWorldMapNodes(
      curId,
      { getRegion: (id) => WorldManager.store.getRegionState(id) },
      activeEvents,
    );
    const curNode = this.nodes.find((n) => n.isCurrent);
    if (this.currentRegionLabelEl) {
      this.currentRegionLabelEl.textContent = curNode ? `• Đang ở: ${curNode.name}` : '';
    }
  }

  private refreshClock(): void {
    if (this.clockPillEl) {
      this.clockPillEl.textContent = WorldManager.clock.getHudLabel();
    }
  }

  private makeBtn(text: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'as-wmap-btn';
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  private stepSelection(dir: 1 | -1): void {
    if (this.nodes.length === 0) return;
    const idx = this.nodes.findIndex((n) => n.id === this.selectedRegionId);
    const next = (idx + dir + this.nodes.length) % this.nodes.length;
    this.selectedRegionId = this.nodes[next].id;
    this.renderStage();
    this.renderSidebar();
  }

  private adjustZoom(delta: number): void {
    this.transform = clampMapTransform(this.transform.zoom + delta, this.transform.panX, this.transform.panY);
    this.applyTransform();
  }

  private applyTransform(): void {
    if (!this.stageEl) return;
    this.stageEl.style.transform = `translate(calc(-50% + ${this.transform.panX}px), calc(-50% + ${this.transform.panY}px)) scale(${this.transform.zoom})`;
  }

  private bindPanZoom(viewport: HTMLDivElement): void {
    viewport.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.as-wmap-marker, .as-wmap-subdot, .as-wmap-teleport')) return;
      this.dragging = true;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.panStartX = this.transform.panX;
      this.panStartY = this.transform.panY;
      viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.transform = clampMapTransform(
        this.transform.zoom,
        this.panStartX + (e.clientX - this.dragStartX),
        this.panStartY + (e.clientY - this.dragStartY),
      );
      this.applyTransform();
    });
    const endDrag = (): void => { this.dragging = false; };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.adjustZoom(e.deltaY < 0 ? 0.14 : -0.14);
    }, { passive: false });
  }

  private renderStage(): void {
    const stage = this.stageEl;
    if (!stage) return;
    stage.innerHTML = '';

    const bg = document.createElement('img');
    bg.className = 'as-wmap-bg';
    bg.src = `${ASSET_BASE}/world_map_background.png`;
    bg.alt = 'Aether Spire World Map';
    stage.append(bg);

    // SVG cluster halos + color-coded sub-map chain lines (Ninja School style!)
    const { dots, edges } = buildClusterGraph(this.nodes);
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'as-wmap-edges');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');

    // Soft translucent cluster territory halos
    for (const node of this.nodes) {
      const halo = document.createElementNS(svgNS, 'ellipse');
      halo.setAttribute('cx', String(node.xPct));
      halo.setAttribute('cy', String(node.yPct));
      halo.setAttribute('rx', node.id === 'emerald_deepwood' ? '15' : '11');
      halo.setAttribute('ry', node.id === 'emerald_deepwood' ? '18' : '12');
      halo.setAttribute('fill', node.clusterColor);
      halo.setAttribute('fill-opacity', node.id === this.selectedRegionId ? '0.18' : '0.09');
      halo.setAttribute('stroke', node.clusterColor);
      halo.setAttribute('stroke-width', '0.35');
      halo.setAttribute('stroke-dasharray', '1.4 1.2');
      halo.setAttribute('stroke-opacity', '0.55');
      svg.append(halo);
    }

    for (const edge of edges) {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', String(edge.x1));
      line.setAttribute('y1', String(edge.y1));
      line.setAttribute('x2', String(edge.x2));
      line.setAttribute('y2', String(edge.y2));
      line.setAttribute('stroke', edge.color);
      line.setAttribute('stroke-width', edge.unlocked ? '0.45' : '0.35');
      line.setAttribute('stroke-dasharray', '1.4 1.4');
      line.setAttribute('stroke-opacity', edge.unlocked ? '0.72' : '0.45');
      svg.append(line);
    }
    stage.append(svg);

    // Color-coded sub-map nodes inside every cluster (✕ / ● / ★ style like Ninja School)
    for (const dot of dots) {
      const el = document.createElement('button');
      el.className = `as-wmap-subdot is-${dot.kind}${dot.discovered ? '' : ' is-locked'}`;
      el.style.left = `${dot.xPct}%`;
      el.style.top = `${dot.yPct}%`;
      el.style.setProperty('--dot-color', dot.color);
      el.title = `${dot.label}${dot.discovered ? '' : ' (Chưa mở)'}`;
      el.textContent = dot.kind === 'hub' ? '★' : dot.kind === 'camp' ? '✕' : '•';
      el.addEventListener('click', () => {
        this.selectedRegionId = dot.regionId;
        this.selectedSubLabel = dot.label;
        this.renderStage();
        this.renderSidebar();
      });
      stage.append(el);
    }

    // Only render the clean region markers, route nodes, and real stone waystones
    // (removed duplicate scattered POI icons that overlapped the route & rivers!)

    // All Teleport Waypoints (both unlocked cyan crystals & locked/unopened stone waystones)
    for (const tp of buildWorldMapTeleports(this.nodes)) {
      const wrap = document.createElement('div');
      wrap.className = `as-wmap-teleport ${tp.unlocked ? 'is-unlocked' : 'is-locked'}`;
      wrap.style.left = `${tp.xPct}%`;
      wrap.style.top = `${tp.yPct}%`;
      wrap.title = tp.label;
      wrap.addEventListener('click', () => {
        this.selectedRegionId = tp.regionId;
        this.renderStage();
        this.renderSidebar();
      });
      const img = document.createElement('img');
      img.src = `${ASSET_BASE}/marker_teleport.png`;
      img.alt = tp.label;
      wrap.append(img);
      stage.append(wrap);
    }

    // Region markers
    for (const node of this.nodes) {
      const btn = document.createElement('button');
      btn.className = `as-wmap-marker${node.id === this.selectedRegionId ? ' is-selected' : ''}${node.isCurrent ? ' is-current' : ''}${!node.discovered && !node.canTravel ? ' is-locked' : ''}`;
      btn.style.left = `${node.xPct}%`;
      btn.style.top = `${node.yPct}%`;
      btn.addEventListener('click', () => {
        this.selectedRegionId = node.id;
        this.renderStage();
        this.renderSidebar();
      });

      const icon = document.createElement('img');
      icon.className = 'as-wmap-marker-icon';
      icon.src = `${ASSET_BASE}/${node.zone === 'TOWN' ? 'marker_region.png' : 'marker_camp.png'}`;
      icon.alt = node.name;
      btn.append(icon);

      if (node.activeEvents.length > 0) {
        const badge = document.createElement('img');
        badge.className = 'as-wmap-event-badge';
        badge.src = `${ASSET_BASE}/marker_event.png`;
        badge.alt = 'Active Event';
        btn.append(badge);
      }

      const label = document.createElement('span');
      label.className = 'as-wmap-marker-label';
      label.textContent = node.discovered || node.canTravel ? node.name : '???';
      btn.append(label);
      stage.append(btn);

      if (node.isCurrent) {
        const pulse = document.createElement('div');
        pulse.className = 'as-wmap-player-pulse';
        pulse.style.left = `${node.xPct}%`;
        pulse.style.top = `${node.yPct - 4.5}%`;
        const pImg = document.createElement('img');
        pImg.src = `${ASSET_BASE}/marker_player.png`;
        pImg.alt = 'You are here';
        pulse.append(pImg);
        stage.append(pulse);
      }
    }
  }

  private renderSidebar(): void {
    const sb = this.sidebarEl;
    if (!sb) return;
    sb.innerHTML = '';
    const node = this.nodes.find((n) => n.id === this.selectedRegionId) ?? this.nodes[0];
    if (!node) return;

    const badge = document.createElement('span');
    badge.className = 'as-wmap-cluster-badge';
    badge.style.borderColor = node.clusterColor;
    badge.style.color = node.clusterColor;
    badge.textContent = node.clusterLabel;
    sb.append(badge);

    const title = document.createElement('h3');
    title.className = 'as-wmap-side-title';
    title.textContent = node.discovered || node.canTravel ? node.name : 'Vùng đất chưa rõ';
    sb.append(title);

    if (this.selectedSubLabel) {
      const sub = document.createElement('div');
      sub.className = 'as-wmap-sub-selected';
      sub.textContent = `Map con: ${this.selectedSubLabel}`;
      sb.append(sub);
    }

    const desc = document.createElement('p');
    desc.className = 'as-wmap-side-desc';
    desc.textContent = node.discovered || node.canTravel ? node.description : 'Khu vực này đang nằm trong màn sương chưa khám phá.';
    sb.append(desc);

    const addStat = (k: string, v: string): void => {
      const row = document.createElement('div');
      row.className = 'as-wmap-stat-row';
      const sk = document.createElement('span');
      sk.textContent = k;
      const sv = document.createElement('span');
      sv.textContent = v;
      row.append(sk, sv);
      sb.append(row);
    };
    const biomeCfg = BIOME_CONFIGS[node.biome as BiomeId];
    addStat('Quần xã', biomeCfg ? biomeCfg.nameVi : node.biome.replaceAll('_', ' '));
    addStat('Cấp khuyến nghị', `Lv. ${node.recommendedLevel}`);
    addStat('Tiến độ khám phá', `${node.discoveryPct}%`);

    if (node.activeEvents.length > 0) {
      const evtTitle = document.createElement('div');
      evtTitle.className = 'as-wmap-section-title';
      evtTitle.textContent = 'Sự kiện đang diễn ra';
      sb.append(evtTitle);
      for (const evt of node.activeEvents) {
        const card = document.createElement('div');
        card.className = 'as-wmap-event-card';
        card.textContent = `• ${evt.type.replaceAll('_', ' ')}`;
        sb.append(card);
      }
    }

    const poiTitle = document.createElement('div');
    poiTitle.className = 'as-wmap-section-title';
    poiTitle.textContent = `Địa danh (${node.pois.filter((p) => p.discovered).length}/${node.pois.length})`;
    const list = document.createElement('ul');
    list.className = 'as-wmap-poi-list';
    for (const poi of node.pois) {
      const li = document.createElement('li');
      if (!poi.discovered) li.className = 'is-hidden';
      li.textContent = poi.discovered ? `◆ ${poi.name}` : '◇ Chưa khám phá';
      list.append(li);
    }
    sb.append(poiTitle, list);

    const travelBtn = document.createElement('button');
    travelBtn.className = 'as-wmap-travel-btn';
    travelBtn.disabled = !node.canTravel;
    travelBtn.textContent = node.isCurrent
      ? 'ĐANG Ở ĐÂY'
      : node.canTravel
        ? `DI CHUYỂN TỚI ${node.name.toUpperCase()}`
        : node.travelReason;
    travelBtn.addEventListener('click', () => this.travelTo(node));
    sb.append(travelBtn);
  }

  private travelTo(node: WorldMapNodeView): void {
    if (!node.canTravel) return;
    EventBus.emit('world:travel', {
      zone: node.zone,
      floor: node.floor,
      spawnKey: node.zone === 'TOWN' ? 'center' : 'south',
      layer: 'overworld',
    });
    this.onClose();
  }
}
