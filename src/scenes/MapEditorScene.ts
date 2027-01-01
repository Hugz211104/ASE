import Phaser from 'phaser';
import { DEPTH, SCENE_KEYS, TILE_SIZE, WorldTileKind } from '../config/constants';
import { InventorySystem } from '../items/InventorySystem';
import { MapEditorOverlay, type EditorTool } from '../ui/MapEditorOverlay';
import { WorldManager } from '../world/WorldManager';
import { generateEmeraldDeepwoodMap } from '../world/EmeraldDeepwoodGenerator';
import { generateScenicOverworldMap } from '../world/OverworldScenicGenerator';
import { renderWorld, type RenderedWorld } from '../world/WorldRenderer';
import { renderPlacedProp } from '../world/custom/CustomMapRenderer';
import {
  CustomMapHistory,
  createBlankCustomMap,
  customMapToWorldMapData,
  deleteVaultEntry,
  loadMapVault,
  loadPlaytestMap,
  parseCustomMapJson,
  publishApprovedMapToFloor,
  reviewVaultEntry,
  savePlaytestMap,
  serializeCustomMap,
  submitMapToVault,
  worldMapToCustomDocument,
  type CustomMapDocument,
  type PlacedProp,
} from '../world/custom/CustomMapSchema';
import { EDITOR_ASSET_MAP } from '../world/custom/EditorAssetCatalog';

export class MapEditorScene extends Phaser.Scene {
  private doc!: CustomMapDocument;
  private readonly history = new CustomMapHistory();
  private rendered?: RenderedWorld;
  private readonly propVisuals: Phaser.GameObjects.GameObject[] = [];
  private gridG?: Phaser.GameObjects.Graphics;
  private solidG?: Phaser.GameObjects.Graphics;
  private selectG?: Phaser.GameObjects.Graphics;
  private ghostImg?: Phaser.GameObjects.Image;
  private overlay?: MapEditorOverlay;
  private readonly thumbCache = new Map<string, string>();

  private tool: EditorTool = 'place';
  private activeAssetId = 'blue_castle';
  private activeTile: WorldTileKind = WorldTileKind.Dirt;
  private brushSize: 1 | 3 | 5 = 3;
  private snapEnabled = true;
  private showGrid = true;
  private showSolids = false;
  private selectedUid: string | null = null;
  private draggingUid: string | null = null;
  private panning = false;
  private panStartX = 0;
  private panStartY = 0;
  private camStartX = 0;
  private camStartY = 0;
  private isPainting = false;
  private spaceHeld = false;
  private uidSeq = 1;

  private readonly onCanvasDragOver = (e: DragEvent): void => { e.preventDefault(); };
  private readonly onCanvasDrop = (e: DragEvent): void => {
    e.preventDefault();
    const assetId = e.dataTransfer?.getData('text/plain');
    if (!assetId || !EDITOR_ASSET_MAP.has(assetId)) return;
    const rect = this.game.canvas.getBoundingClientRect();
    const worldPt = this.cameras.main.getWorldPoint(
      ((e.clientX - rect.left) / rect.width) * this.scale.width,
      ((e.clientY - rect.top) / rect.height) * this.scale.height,
    );
    this.activeAssetId = assetId;
    this.tool = 'place';
    this.placeAssetAt(worldPt.x, worldPt.y, assetId);
    this.overlay?.syncState();
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    if (document.activeElement?.tagName === 'INPUT') return;
    if (e.code === 'Space') { this.spaceHeld = true; return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); this.redo(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { this.deleteSelected(); return; }
    if (e.key.toLowerCase() === 'f') { this.flipSelected(); return; }
    if (e.key === '[') { this.nudgeSelectedScale(-0.1); return; }
    if (e.key === ']') { this.nudgeSelectedScale(0.1); }
  };
  private readonly onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') this.spaceHeld = false;
  };

  constructor() { super('MapEditorScene'); }

  create(): void {
    this.cameras.main.setBackgroundColor(0x0b0714);
    this.doc = loadPlaytestMap() ?? createBlankCustomMap();
    this.uidSeq = this.doc.props.length + 10;

    this.gridG = this.add.graphics().setDepth(DEPTH.floor + 4);
    this.solidG = this.add.graphics().setDepth(DEPTH.floor + 4.5);
    this.selectG = this.add.graphics().setDepth(DEPTH.popup + 2);
    this.rebuildWorld();

    const cam = this.cameras.main;
    cam.setZoom(1);
    cam.centerOn((this.doc.cols * TILE_SIZE) / 2, (this.doc.rows * TILE_SIZE) / 2);

    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _o: unknown[], _dx: number, dy: number) => {
      const next = Phaser.Math.Clamp(cam.zoom * (dy > 0 ? 0.9 : 1.11), 0.38, 2.4);
      cam.setZoom(next);
    });

    this.game.canvas.addEventListener('dragover', this.onCanvasDragOver);
    this.game.canvas.addEventListener('drop', this.onCanvasDrop);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.overlay = new MapEditorOverlay(this, {
      getState: () => ({
        doc: this.doc,
        tool: this.tool,
        activeAssetId: this.activeAssetId,
        activeTile: this.activeTile,
        brushSize: this.brushSize,
        snapEnabled: this.snapEnabled,
        showGrid: this.showGrid,
        showSolids: this.showSolids,
        selectedProp: this.doc.props.find((p) => p.uid === this.selectedUid) ?? null,
        canUndo: this.history.canUndo,
        canRedo: this.history.canRedo,
      }),
      getThumb: (id) => this.getAssetThumb(id),
      setTool: (t) => { this.tool = t; this.updateGhost(null); },
      setAsset: (id) => { this.activeAssetId = id; this.tool = 'place'; },
      setTile: (t) => { this.activeTile = t; this.tool = 'terrain'; },
      setBrushSize: (s) => { this.brushSize = s; },
      setMapName: (name) => { this.doc = { ...this.doc, name }; },
      setAuthorName: (author) => { this.doc = { ...this.doc, author }; },
      toggleGrid: () => { this.showGrid = !this.showGrid; this.redrawOverlays(); },
      toggleSolids: () => { this.showSolids = !this.showSolids; this.redrawOverlays(); },
      toggleSnap: () => { this.snapEnabled = !this.snapEnabled; },
      undo: () => this.undo(),
      redo: () => this.redo(),
      updateSelected: (patch) => this.updateSelectedProp(patch),
      deleteSelected: () => this.deleteSelected(),
      duplicateSelected: () => this.duplicateSelected(),
      loadPreset: (preset) => this.loadPreset(preset),
      exportJson: () => serializeCustomMap(this.doc),
      importJson: (raw) => this.importJson(raw),
      getVaultEntries: () => loadMapVault(),
      submitToVault: (author) => submitMapToVault(this.doc, author),
      reviewVaultEntry: (id, status) => reviewVaultEntry(id, status),
      publishVaultEntry: (id, floor) => publishApprovedMapToFloor(id, floor),
      deleteVaultEntry: (id) => deleteVaultEntry(id),
      loadDocFromVault: (doc) => {
        this.history.pushSnapshot(this.doc);
        this.doc = doc;
        this.selectedUid = null;
        this.rebuildWorld();
        this.overlay?.syncState();
      },
      playtest: () => this.launchPlaytest(),
      exitToTitle: () => { this.scene.start(SCENE_KEYS.title); },
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private getAssetThumb(assetId: string): string {
    const cached = this.thumbCache.get(assetId);
    if (cached) return cached;
    const def = EDITOR_ASSET_MAP.get(assetId);
    if (!def || !this.textures.exists(def.textureKey)) return '';
    const tex = this.textures.get(def.textureKey);
    const frame = def.frame && tex.has(def.frame) ? tex.get(def.frame) : tex.get('__BASE');
    const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
    if (!src || !frame) return '';
    const c = document.createElement('canvas');
    c.width = 44;
    c.height = 44;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.imageSmoothingEnabled = false;
    const scale = Math.min(40 / Math.max(1, frame.cutWidth), 40 / Math.max(1, frame.cutHeight));
    const dw = Math.round(frame.cutWidth * scale);
    const dh = Math.round(frame.cutHeight * scale);
    ctx.drawImage(
      src,
      frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight,
      Math.round((44 - dw) / 2), Math.round((44 - dh) / 2), dw, dh,
    );
    const url = c.toDataURL('image/png');
    this.thumbCache.set(assetId, url);
    return url;
  }

  private snapCoord(v: number): number {
    return this.snapEnabled ? Math.round(v / 16) * 16 : Math.round(v);
  }

  private destroyRenderedWorld(): void {
    if (!this.rendered) return;
    this.rendered.renderTexture.destroy();
    this.rendered.wallGroup.clear(true, true);
    for (const o of this.rendered.overlayProps) o.destroy();
    this.rendered = undefined;
  }

  private rebuildWorld(): void {
    this.destroyRenderedWorld();
    const mapData = customMapToWorldMapData(this.doc, 2);
    this.rendered = renderWorld(this, mapData);
    this.rebuildProps();
    this.redrawOverlays();
  }

  private rebuildProps(): void {
    for (const o of this.propVisuals) o.destroy();
    this.propVisuals.length = 0;
    const worldH = this.doc.rows * TILE_SIZE;
    for (const prop of this.doc.props) {
      renderPlacedProp(this, prop, worldH, this.propVisuals, true);
    }
    this.redrawSelection();
  }

  private redrawOverlays(): void {
    if (this.gridG) {
      this.gridG.clear();
      if (this.showGrid) {
        this.gridG.lineStyle(1, 0x94a3b8, 0.16);
        const w = this.doc.cols * TILE_SIZE;
        const h = this.doc.rows * TILE_SIZE;
        for (let x = 0; x <= w; x += TILE_SIZE) this.gridG.lineBetween(x, 0, x, h);
        for (let y = 0; y <= h; y += TILE_SIZE) this.gridG.lineBetween(0, y, w, y);
      }
    }
    if (this.solidG) {
      this.solidG.clear();
      if (this.showSolids || this.tool === 'collision') {
        const wm = customMapToWorldMapData(this.doc, 2);
        this.solidG.fillStyle(0xef4444, 0.32);
        for (let r = 0; r < wm.rows; r += 1) {
          for (let c = 0; c < wm.cols; c += 1) {
            if (wm.solidGrid[r][c]) {
              this.solidG.fillRect(c * TILE_SIZE + 2, r * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            }
          }
        }
      }
    }
    this.redrawSelection();
  }

  private redrawSelection(): void {
    if (!this.selectG) return;
    this.selectG.clear();
    const sel = this.doc.props.find((p) => p.uid === this.selectedUid);
    if (!sel) return;
    this.selectG.lineStyle(2, 0x38bdf8, 0.95);
    this.selectG.strokeRect(sel.x - 24, sel.y - 36, 48, 44);
    this.selectG.fillStyle(0xfacc15, 1).fillCircle(sel.x, sel.y, 4);
  }

  private updateGhost(pointer: Phaser.Input.Pointer | null): void {
    if (!pointer || this.tool !== 'place' || this.panning || this.spaceHeld) {
      this.ghostImg?.setVisible(false);
      return;
    }
    const def = EDITOR_ASSET_MAP.get(this.activeAssetId);
    if (!def || !this.textures.exists(def.textureKey)) {
      this.ghostImg?.setVisible(false);
      return;
    }
    if (!this.ghostImg) {
      this.ghostImg = this.add.image(0, 0, def.textureKey, def.frame).setAlpha(0.55).setDepth(DEPTH.popup + 1);
    } else {
      this.ghostImg.setTexture(def.textureKey, def.frame);
    }
    this.ghostImg
      .setOrigin(0.5, def.originY)
      .setScale(def.defaultScale)
      .setPosition(this.snapCoord(pointer.worldX), this.snapCoord(pointer.worldY))
      .setVisible(true);
  }

  private handlePointerDown(p: Phaser.Input.Pointer): void {
    if (p.middleButtonDown() || p.rightButtonDown() || this.spaceHeld) {
      this.panning = true;
      this.panStartX = p.x;
      this.panStartY = p.y;
      this.camStartX = this.cameras.main.scrollX;
      this.camStartY = this.cameras.main.scrollY;
      return;
    }
    if (this.tool === 'place') {
      this.placeAssetAt(p.worldX, p.worldY, this.activeAssetId);
    } else if (this.tool === 'select') {
      const hit = this.pickPropAt(p.worldX, p.worldY);
      this.selectedUid = hit?.uid ?? null;
      this.draggingUid = hit?.uid ?? null;
      if (hit) this.history.pushSnapshot(this.doc);
      this.redrawSelection();
      this.overlay?.syncState();
    } else if (this.tool === 'terrain') {
      this.history.pushSnapshot(this.doc);
      this.isPainting = true;
      this.paintTerrainAt(p.worldX, p.worldY);
    } else if (this.tool === 'collision') {
      this.history.pushSnapshot(this.doc);
      this.isPainting = true;
      this.toggleExtraSolidAt(p.worldX, p.worldY);
    }
  }

  private handlePointerMove(p: Phaser.Input.Pointer): void {
    if (this.panning) {
      const cam = this.cameras.main;
      cam.scrollX = this.camStartX - (p.x - this.panStartX) / cam.zoom;
      cam.scrollY = this.camStartY - (p.y - this.panStartY) / cam.zoom;
      return;
    }
    if (this.draggingUid && p.isDown) {
      const x = this.snapCoord(p.worldX);
      const y = this.snapCoord(p.worldY);
      this.doc = {
        ...this.doc,
        props: this.doc.props.map((pr) => (pr.uid === this.draggingUid ? { ...pr, x, y } : pr)),
      };
      this.rebuildProps();
      this.redrawOverlays();
      this.overlay?.syncState();
      return;
    }
    if (this.isPainting && p.isDown) {
      if (this.tool === 'terrain') this.paintTerrainAt(p.worldX, p.worldY);
      else if (this.tool === 'collision') this.toggleExtraSolidAt(p.worldX, p.worldY, true);
      return;
    }
    this.updateGhost(p);
  }

  private handlePointerUp(): void {
    this.panning = false;
    this.draggingUid = null;
    if (this.isPainting) {
      this.isPainting = false;
      this.rebuildWorld();
      this.overlay?.syncState();
    }
  }

  private placeAssetAt(worldX: number, worldY: number, assetId: string): void {
    const def = EDITOR_ASSET_MAP.get(assetId);
    if (!def) return;
    this.history.pushSnapshot(this.doc);
    const prop: PlacedProp = {
      uid: `p_${this.uidSeq++}_${Date.now().toString(36)}`,
      assetId,
      x: this.snapCoord(worldX),
      y: this.snapCoord(worldY),
      scale: def.defaultScale,
      flipX: false,
      solid: Boolean(def.solidFootprint),
    };
    this.doc = { ...this.doc, props: [...this.doc.props, prop] };
    this.selectedUid = prop.uid;
    this.rebuildProps();
    this.redrawOverlays();
    this.overlay?.syncState();
  }

  private pickPropAt(wx: number, wy: number): PlacedProp | null {
    for (let i = this.doc.props.length - 1; i >= 0; i -= 1) {
      const pr = this.doc.props[i];
      if (Math.hypot(wx - pr.x, wy - (pr.y - 16)) <= 36) return pr;
    }
    return null;
  }

  private paintTerrainAt(wx: number, wy: number): void {
    const cx = Math.floor(wx / TILE_SIZE);
    const cy = Math.floor(wy / TILE_SIZE);
    const r = Math.floor(this.brushSize / 2);
    let changed = false;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (tx <= 0 || tx >= this.doc.cols - 1 || ty <= 0 || ty >= this.doc.rows - 1) continue;
        if (this.doc.tiles[ty][tx] !== this.activeTile) {
          this.doc.tiles[ty][tx] = this.activeTile;
          changed = true;
        }
      }
    }
    if (changed) this.rebuildWorld();
  }

  private toggleExtraSolidAt(wx: number, wy: number, addOnly = false): void {
    const tx = Math.floor(wx / TILE_SIZE);
    const ty = Math.floor(wy / TILE_SIZE);
    if (tx <= 0 || tx >= this.doc.cols - 1 || ty <= 0 || ty >= this.doc.rows - 1) return;
    const exists = this.doc.extraSolids.some((s) => s.x === tx && s.y === ty);
    if (exists && !addOnly) {
      this.doc = { ...this.doc, extraSolids: this.doc.extraSolids.filter((s) => !(s.x === tx && s.y === ty)) };
    } else if (!exists) {
      this.doc = { ...this.doc, extraSolids: [...this.doc.extraSolids, { x: tx, y: ty }] };
    }
    this.redrawOverlays();
  }

  private updateSelectedProp(patch: Partial<PlacedProp>): void {
    if (!this.selectedUid) return;
    this.history.pushSnapshot(this.doc);
    this.doc = {
      ...this.doc,
      props: this.doc.props.map((p) => (p.uid === this.selectedUid ? { ...p, ...patch } : p)),
    };
    this.rebuildProps();
    this.redrawOverlays();
    this.overlay?.syncState();
  }

  private deleteSelected(): void {
    if (!this.selectedUid) return;
    this.history.pushSnapshot(this.doc);
    this.doc = { ...this.doc, props: this.doc.props.filter((p) => p.uid !== this.selectedUid) };
    this.selectedUid = null;
    this.rebuildProps();
    this.redrawOverlays();
    this.overlay?.syncState();
  }

  private duplicateSelected(): void {
    const sel = this.doc.props.find((p) => p.uid === this.selectedUid);
    if (!sel) return;
    this.history.pushSnapshot(this.doc);
    const copy: PlacedProp = { ...sel, uid: `p_${this.uidSeq++}`, x: sel.x + 32, y: sel.y + 16 };
    this.doc = { ...this.doc, props: [...this.doc.props, copy] };
    this.selectedUid = copy.uid;
    this.rebuildProps();
    this.redrawOverlays();
    this.overlay?.syncState();
  }

  private flipSelected(): void {
    const sel = this.doc.props.find((p) => p.uid === this.selectedUid);
    if (sel) this.updateSelectedProp({ flipX: !sel.flipX });
  }

  private nudgeSelectedScale(delta: number): void {
    const sel = this.doc.props.find((p) => p.uid === this.selectedUid);
    if (sel) this.updateSelectedProp({ scale: Math.round(Phaser.Math.Clamp(sel.scale + delta, 0.35, 2.2) * 100) / 100 });
  }

  private undo(): void {
    const prev = this.history.undo(this.doc);
    if (!prev) return;
    this.doc = prev;
    this.selectedUid = null;
    this.rebuildWorld();
    this.overlay?.syncState();
  }

  private redo(): void {
    const next = this.history.redo(this.doc);
    if (!next) return;
    this.doc = next;
    this.selectedUid = null;
    this.rebuildWorld();
    this.overlay?.syncState();
  }

  private loadPreset(preset: 'blank' | 'overworld2' | 'deepwood'): void {
    this.history.pushSnapshot(this.doc);
    if (preset === 'blank') this.doc = createBlankCustomMap();
    else if (preset === 'deepwood') this.doc = worldMapToCustomDocument(generateEmeraldDeepwoodMap(1, 6001), 'Mẫu Rừng Lục Bảo');
    else this.doc = worldMapToCustomDocument(generateScenicOverworldMap(2, 'emerald_forest'), 'Mẫu Overworld Fantasy');
    this.selectedUid = null;
    this.rebuildWorld();
    this.overlay?.syncState();
  }

  private importJson(raw: string): string | null {
    const res = parseCustomMapJson(raw);
    if (!res.ok) return res.error;
    this.history.pushSnapshot(this.doc);
    this.doc = res.doc;
    this.selectedUid = null;
    this.rebuildWorld();
    this.overlay?.syncState();
    return null;
  }

  private launchPlaytest(): void {
    savePlaytestMap(this.doc);
    if (!InventorySystem.equipped.mainHand) {
      InventorySystem.initNewGame('longsword');
      WorldManager.initializeNewWorld();
    }
    this.scene.start(SCENE_KEYS.game, { playtestCustomMap: true });
    this.scene.launch(SCENE_KEYS.ui);
    this.scene.bringToTop(SCENE_KEYS.ui);
  }

  private cleanup(): void {
    this.game.canvas.removeEventListener('dragover', this.onCanvasDragOver);
    this.game.canvas.removeEventListener('drop', this.onCanvasDrop);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    for (const o of this.propVisuals) o.destroy();
    this.propVisuals.length = 0;
    this.destroyRenderedWorld();
    this.gridG?.destroy();
    this.solidG?.destroy();
    this.selectG?.destroy();
    this.ghostImg?.destroy();
    this.overlay?.destroy();
  }
}
