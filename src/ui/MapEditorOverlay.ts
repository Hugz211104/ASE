import type Phaser from 'phaser';
import { WorldTileKind } from '../config/constants';
import type {
  CustomMapDocument,
  MapSubmissionStatus,
  PlacedProp,
  SubmittedMapEntry,
  VaultPublishResult,
} from '../world/custom/CustomMapSchema';
import {
  EDITOR_ASSET_CATALOG,
  EDITOR_ASSET_CATEGORIES,
  EDITOR_ASSET_MAP,
  type EditorAssetCategory,
} from '../world/custom/EditorAssetCatalog';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export type EditorTool = 'place' | 'select' | 'terrain' | 'collision';

export interface EditorStateSnapshot {
  readonly doc: CustomMapDocument;
  readonly tool: EditorTool;
  readonly activeAssetId: string;
  readonly activeTile: WorldTileKind;
  readonly brushSize: 1 | 3 | 5;
  readonly snapEnabled: boolean;
  readonly showGrid: boolean;
  readonly showSolids: boolean;
  readonly selectedProp: PlacedProp | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

export interface MapEditorCallbacks {
  getState: () => EditorStateSnapshot;
  getThumb: (assetId: string) => string;
  setTool: (tool: EditorTool) => void;
  setAsset: (assetId: string) => void;
  setTile: (tile: WorldTileKind) => void;
  setBrushSize: (size: 1 | 3 | 5) => void;
  setMapName: (name: string) => void;
  setAuthorName: (author: string) => void;
  toggleGrid: () => void;
  toggleSolids: () => void;
  toggleSnap: () => void;
  undo: () => void;
  redo: () => void;
  updateSelected: (patch: Partial<PlacedProp>) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  loadPreset: (preset: 'blank' | 'overworld2' | 'deepwood') => void;
  exportJson: () => string;
  importJson: (raw: string) => string | null;
  getVaultEntries: () => SubmittedMapEntry[];
  submitToVault: (author: string) => SubmittedMapEntry | null;
  reviewVaultEntry: (id: string, status: Extract<MapSubmissionStatus, 'approved' | 'rejected'>) => SubmittedMapEntry | null;
  publishVaultEntry: (id: string, floor: number) => VaultPublishResult;
  deleteVaultEntry: (id: string) => boolean;
  loadDocFromVault: (doc: CustomMapDocument) => void;
  playtest: () => void;
  exitToTitle: () => void;
}

const TERRAIN_BRUSHES: ReadonlyArray<{ readonly tile: WorldTileKind; readonly label: string; readonly color: string }> = [
  { tile: WorldTileKind.Grass, label: 'Cỏ', color: '#22c55e' },
  { tile: WorldTileKind.Dirt, label: 'Đường Đất', color: '#b45309' },
  { tile: WorldTileKind.Stone, label: 'Sân Đá', color: '#64748b' },
  { tile: WorldTileKind.Tree, label: 'Cây Rừng', color: '#15803d' },
  { tile: WorldTileKind.Pillar, label: 'Cột Đá', color: '#94a3b8' },
];

export class MapEditorOverlay {
  private readonly root: HTMLDivElement;
  private readonly fileInput: HTMLInputElement;
  private activeCategory: EditorAssetCategory = 'buildings';
  private searchQuery = '';
  private assignFloor = 2;
  private vaultOpen = false;
  private statusMsg = 'Ghi tên người tạo → gửi vào Kho Duyệt → sau khi được duyệt mới bỏ vào map game!';

  constructor(
    _scene: Phaser.Scene,
    private readonly cb: MapEditorCallbacks,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'as-ed-root';
    getUiLayer().appendChild(this.root);

    this.fileInput = document.createElement('input');
    this.fileInput.type = 'file';
    this.fileInput.accept = '.json,application/json';
    this.fileInput.style.display = 'none';
    this.fileInput.addEventListener('change', () => {
      const f = this.fileInput.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const err = this.cb.importJson(String(reader.result ?? ''));
        this.setStatus(err ? `⚠ ${err}` : `✓ Đã nạp bản đồ từ ${f.name}`);
      };
      reader.readAsText(f);
      this.fileInput.value = '';
    });
    this.root.appendChild(this.fileInput);
    this.render();
  }

  syncState(): void {
    this.render();
  }

  private setStatus(msg: string): void {
    this.statusMsg = msg;
    this.render();
  }

  private render(): void {
    const st = this.cb.getState();
    const q = this.searchQuery.trim().toLowerCase();
    const filteredAssets = EDITOR_ASSET_CATALOG.filter(
      (a) => (q ? a.nameVi.toLowerCase().includes(q) || a.id.includes(q) : a.category === this.activeCategory),
    );

    const terrainBar =
      st.tool === 'terrain'
        ? `<div class="as-ed-subbar">
            ${TERRAIN_BRUSHES.map(
              (b) => `<button class="as-ed-chip${st.activeTile === b.tile ? ' active' : ''}" data-tile="${b.tile}">
                <span class="as-ed-swatch" style="background:${b.color}"></span>${b.label}
              </button>`,
            ).join('')}
            <span class="as-ed-sep">|</span>
            ${([1, 3, 5] as const).map(
              (sz) => `<button class="as-ed-chip${st.brushSize === sz ? ' active' : ''}" data-bsz="${sz}">${sz}×${sz}</button>`,
            ).join('')}
          </div>`
        : '';

    const sel = st.selectedProp;
    const selDef = sel ? EDITOR_ASSET_MAP.get(sel.assetId) : null;
    const inspectorHtml = sel
      ? `<aside class="as-ed-inspector">
          <div class="as-ed-sec-title">THUỘC TÍNH VẬT THỂ</div>
          <div class="as-ed-prop-name">${escHtml(selDef?.nameVi ?? sel.assetId)}</div>
          <div class="as-ed-kv">Tọa độ: <b>${sel.x}, ${sel.y}</b></div>
          <label class="as-ed-field">
            <span>Tỉ lệ: <b>${sel.scale.toFixed(2)}×</b></span>
            <input type="range" min="0.35" max="2.2" step="0.05" value="${sel.scale}" data-insp="scale" />
          </label>
          <div class="as-ed-row">
            <button class="as-ed-chip${sel.flipX ? ' active' : ''}" data-insp="flip">⇄ Lật ngang [F]</button>
            <button class="as-ed-chip${sel.solid ? ' active' : ''}" data-insp="solid">🧱 Chặn đi: ${sel.solid ? 'BẬT' : 'TẮT'}</button>
          </div>
          <div class="as-ed-row">
            <button class="as-ed-chip" data-insp="dup">⧉ Nhân bản</button>
            <button class="as-ed-chip danger" data-insp="del">🗑 Xóa [Del]</button>
          </div>
        </aside>`
      : '';

    const vaultEntries = this.cb.getVaultEntries();
    const pendingCount = vaultEntries.filter((e) => e.status === 'pending').length;
    const vaultHtml = this.vaultOpen
      ? `<div class="as-ed-vault-backdrop" data-vault-close="bg">
          <div class="as-ed-vault-modal" role="dialog" aria-label="Kho lưu và duyệt bản đồ">
            <div class="as-ed-vault-hdr">
              <span>📦 KHO LƯU & DUYỆT BẢN ĐỒ (${vaultEntries.length})</span>
              <button class="as-ed-chip danger" data-act="close-vault">✕ Đóng</button>
            </div>
            <div class="as-ed-vault-list">
              ${
                vaultEntries.length === 0
                  ? `<div class="as-ed-vault-empty">Chưa có bản đồ nào được gửi. Hãy ghi tên người tạo và bấm "📤 Gửi Kho Duyệt"!</div>`
                  : vaultEntries
                      .map((e) => {
                        const badge =
                          e.status === 'approved'
                            ? '<span class="as-v-badge ok">✅ Đã duyệt</span>'
                            : e.status === 'rejected'
                              ? '<span class="as-v-badge bad">❌ Từ chối</span>'
                              : '<span class="as-v-badge wait">⏳ Chờ duyệt</span>';
                        const dt = e.submittedAt.slice(0, 16).replace('T', ' ');
                        const floorTag = e.assignedFloor ? `<span class="as-v-floor">T${e.assignedFloor}</span>` : '';
                        return `<div class="as-ed-vault-row">
                          <div class="as-ed-vault-meta">
                            <div class="as-ed-vault-name">${escHtml(e.name)} ${badge} ${floorTag}</div>
                            <div class="as-ed-vault-sub">Người tạo: <b>${escHtml(e.author)}</b> • ${e.doc.props.length} vật thể • ${escHtml(dt)}</div>
                          </div>
                          <div class="as-ed-vault-acts">
                            <button class="as-ed-chip" data-v-load="${e.id}">✏ Sửa</button>
                            ${e.status !== 'approved' ? `<button class="as-ed-chip play" data-v-approve="${e.id}">✅ Duyệt</button>` : ''}
                            ${e.status !== 'rejected' ? `<button class="as-ed-chip danger" data-v-reject="${e.id}">❌ Từ chối</button>` : ''}
                            ${
                              e.status === 'approved'
                                ? `<select class="as-ed-select" data-v-floor="${e.id}">${[1, 2, 3, 4, 5, 6, 7]
                                    .map((f) => `<option value="${f}" ${f === (e.assignedFloor ?? this.assignFloor) ? 'selected' : ''}>T${f}</option>`)
                                    .join('')}</select>
                                   <button class="as-ed-chip active" data-v-pub="${e.id}">🗺 Bỏ vào Map</button>`
                                : ''
                            }
                            <button class="as-ed-chip danger" data-v-del="${e.id}">🗑</button>
                          </div>
                        </div>`;
                      })
                      .join('')
              }
            </div>
          </div>
        </div>`
      : '';

    this.root.innerHTML = `
      <header class="as-ed-topbar">
        <div class="as-ed-brand">🛠 MAP EDITOR</div>
        <input class="as-ed-name" type="text" value="${escHtml(st.doc.name)}" data-ed="name" placeholder="Tên bản đồ..." />
        <input class="as-ed-author" type="text" value="${escHtml(st.doc.author ?? '')}" data-ed="author" placeholder="Tên người tạo..." />
        <div class="as-ed-group">
          <button class="as-ed-chip${st.tool === 'place' ? ' active' : ''}" data-tool="place">🏗 Kéo-Thả</button>
          <button class="as-ed-chip${st.tool === 'select' ? ' active' : ''}" data-tool="select">✋ Chọn/Dời</button>
          <button class="as-ed-chip${st.tool === 'terrain' ? ' active' : ''}" data-tool="terrain">🖌 Vẽ Nền</button>
          <button class="as-ed-chip${st.tool === 'collision' ? ' active' : ''}" data-tool="collision">🧱 Va Chạm</button>
        </div>
        <div class="as-ed-group">
          <button class="as-ed-chip${st.showGrid ? ' active' : ''}" data-act="grid">Lưới</button>
          <button class="as-ed-chip${st.showSolids ? ' active' : ''}" data-act="solids">Hiện Chặn</button>
          <button class="as-ed-chip${st.snapEnabled ? ' active' : ''}" data-act="snap">Snap</button>
          <button class="as-ed-chip" data-act="undo" ${st.canUndo ? '' : 'disabled'}>↶</button>
          <button class="as-ed-chip" data-act="redo" ${st.canRedo ? '' : 'disabled'}>↷</button>
        </div>
        <div class="as-ed-group">
          <select class="as-ed-select" data-ed="preset">
            <option value="">Mẫu map...</option>
            <option value="blank">Nền trống 64×64</option>
            <option value="overworld2">Mẫu Overworld Fantasy</option>
            <option value="deepwood">Mẫu Rừng Lục Bảo</option>
          </select>
          <button class="as-ed-chip active" data-act="submit">📤 Gửi Kho Duyệt</button>
          <button class="as-ed-chip" data-act="vault">📦 Kho (${vaultEntries.length}${pendingCount > 0 ? ` • ${pendingCount} chờ` : ''})</button>
          <button class="as-ed-chip" data-act="export">⬇ JSON</button>
          <button class="as-ed-chip" data-act="import">⬆ Nhập</button>
          <button class="as-ed-chip play" data-act="playtest">▶ CHƠI THỬ</button>
          <button class="as-ed-chip danger" data-act="exit">✕ Thoát</button>
        </div>
      </header>
      ${terrainBar}
      <aside class="as-ed-palette">
        <div class="as-ed-sec-title">KHO ASSETS (${st.doc.props.length} vật thể)</div>
        <input class="as-ed-search" type="search" value="${escHtml(this.searchQuery)}" data-ed="search" placeholder="Tìm công trình, cây, kỳ quan..." />
        <div class="as-ed-cats">
          ${EDITOR_ASSET_CATEGORIES.map(
            (c) => `<button class="as-ed-cat${this.activeCategory === c.id && !q ? ' active' : ''}" data-cat="${c.id}">${c.labelVi}</button>`,
          ).join('')}
        </div>
        <div class="as-ed-grid">
          ${filteredAssets
            .map((a) => {
              const thumb = this.cb.getThumb(a.id);
              const isAct = st.tool === 'place' && st.activeAssetId === a.id;
              return `<div class="as-ed-card${isAct ? ' active' : ''}" draggable="true" data-asset="${a.id}" title="Kéo thả hoặc bấm để đặt">
                ${thumb ? `<img src="${thumb}" alt="" draggable="false" />` : '<div class="as-ed-noimg">✦</div>'}
                <span>${escHtml(a.nameVi)}</span>
              </div>`;
            })
            .join('')}
        </div>
      </aside>
      ${inspectorHtml}
      ${vaultHtml}
      <footer class="as-ed-status">${escHtml(this.statusMsg)}</footer>
    `;
    this.root.appendChild(this.fileInput);
    this.bindEvents();
  }

  private bindEvents(): void {
    const nameInput = this.root.querySelector<HTMLInputElement>('[data-ed="name"]');
    nameInput?.addEventListener('change', () => this.cb.setMapName(nameInput.value.trim() || 'Bản Đồ Tùy Chỉnh'));
    const authorInput = this.root.querySelector<HTMLInputElement>('[data-ed="author"]');
    authorInput?.addEventListener('input', () => this.cb.setAuthorName(authorInput.value));

    const searchInput = this.root.querySelector<HTMLInputElement>('[data-ed="search"]');
    searchInput?.addEventListener('input', () => {
      this.searchQuery = searchInput.value;
      this.render();
      const restored = this.root.querySelector<HTMLInputElement>('[data-ed="search"]');
      if (restored) { restored.focus(); restored.setSelectionRange(restored.value.length, restored.value.length); }
    });

    const presetSel = this.root.querySelector<HTMLSelectElement>('[data-ed="preset"]');
    presetSel?.addEventListener('change', () => {
      const v = presetSel.value as 'blank' | 'overworld2' | 'deepwood' | '';
      if (!v) return;
      this.cb.loadPreset(v);
      this.setStatus('✓ Đã nạp mẫu bản đồ mới.');
    });

    const slotSel = this.root.querySelector<HTMLSelectElement>('[data-ed="slot"]');
    slotSel?.addEventListener('change', () => {
      this.assignFloor = Number(slotSel.value) || 2;
      this.render();
    });

    this.root.querySelectorAll<HTMLElement>('[data-tool]').forEach((el) => {
      bindClick(el, () => { this.cb.setTool(el.dataset.tool as EditorTool); this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-tile]').forEach((el) => {
      bindClick(el, () => { this.cb.setTile(Number(el.dataset.tile) as WorldTileKind); this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-bsz]').forEach((el) => {
      bindClick(el, () => { this.cb.setBrushSize(Number(el.dataset.bsz) as 1 | 3 | 5); this.render(); });
    });
    this.root.querySelectorAll<HTMLElement>('[data-cat]').forEach((el) => {
      bindClick(el, () => { this.activeCategory = el.dataset.cat as EditorAssetCategory; this.searchQuery = ''; this.render(); });
    });

    this.root.querySelectorAll<HTMLElement>('[data-asset]').forEach((card) => {
      const id = card.dataset.asset!;
      bindClick(card, () => { this.cb.setAsset(id); this.setStatus(`Đang chọn: ${EDITOR_ASSET_MAP.get(id)?.nameVi ?? id} — Click lên map để đặt.`); });
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer?.setData('text/plain', id);
        if (e.dataTransfer) e.dataTransfer.effectAllowed = 'copy';
      });
    });

    bindClick(this.root.querySelector('[data-act="grid"]'), () => { this.cb.toggleGrid(); this.render(); });
    bindClick(this.root.querySelector('[data-act="solids"]'), () => { this.cb.toggleSolids(); this.render(); });
    bindClick(this.root.querySelector('[data-act="snap"]'), () => { this.cb.toggleSnap(); this.render(); });
    bindClick(this.root.querySelector('[data-act="undo"]'), () => this.cb.undo());
    bindClick(this.root.querySelector('[data-act="redo"]'), () => this.cb.redo());
    bindClick(this.root.querySelector('[data-act="submit"]'), () => {
      const authorVal = this.root.querySelector<HTMLInputElement>('[data-ed="author"]')?.value ?? '';
      const entry = this.cb.submitToVault(authorVal);
      if (entry) {
        this.vaultOpen = true;
        this.setStatus(`📤 Đã gửi "${entry.name}" của ${entry.author} vào Kho Chờ Duyệt!`);
      } else {
        this.setStatus('⚠ Không thể gửi bản đồ vào kho.');
      }
    });
    bindClick(this.root.querySelector('[data-act="vault"]'), () => { this.vaultOpen = !this.vaultOpen; this.render(); });
    bindClick(this.root.querySelector('[data-act="close-vault"]'), () => { this.vaultOpen = false; this.render(); });
    const vBg = this.root.querySelector<HTMLElement>('[data-vault-close="bg"]');
    vBg?.addEventListener('click', (e) => { if (e.target === vBg) { this.vaultOpen = false; this.render(); } });

    this.root.querySelectorAll<HTMLElement>('[data-v-load]').forEach((btn) => {
      bindClick(btn, () => {
        const e = this.cb.getVaultEntries().find((x) => x.id === btn.dataset.vLoad);
        if (!e) return;
        this.vaultOpen = false;
        this.cb.loadDocFromVault(e.doc);
        this.setStatus(`✏ Đang sửa "${e.name}" (Người tạo: ${e.author})`);
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-v-approve]').forEach((btn) => {
      bindClick(btn, () => {
        const u = this.cb.reviewVaultEntry(btn.dataset.vApprove!, 'approved');
        this.setStatus(u ? `✅ Đã duyệt "${u.name}" của ${u.author}!` : '⚠ Không tìm thấy bản đồ.');
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-v-reject]').forEach((btn) => {
      bindClick(btn, () => {
        const u = this.cb.reviewVaultEntry(btn.dataset.vReject!, 'rejected');
        this.setStatus(u ? `❌ Đã từ chối "${u.name}".` : '⚠ Không tìm thấy bản đồ.');
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-v-pub]').forEach((btn) => {
      bindClick(btn, () => {
        const id = btn.dataset.vPub!;
        const sel = this.root.querySelector<HTMLSelectElement>(`[data-v-floor="${id}"]`);
        const f = Number(sel?.value) || this.assignFloor;
        const res = this.cb.publishVaultEntry(id, f);
        this.setStatus(res.ok ? `★ Đã bỏ bản đồ đã duyệt vào Overworld Tầng T${res.floor}!` : `⚠ ${res.error}`);
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-v-del]').forEach((btn) => {
      bindClick(btn, () => {
        this.cb.deleteVaultEntry(btn.dataset.vDel!);
        this.setStatus('🗑 Đã xóa bản đồ khỏi kho lưu.');
      });
    });
    bindClick(this.root.querySelector('[data-act="export"]'), () => {
      const json = this.cb.exportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.cb.getState().doc.id || 'custom_map'}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.setStatus('✓ Đã tải xuống file bản đồ .json!');
    });
    bindClick(this.root.querySelector('[data-act="import"]'), () => this.fileInput.click());
    bindClick(this.root.querySelector('[data-act="playtest"]'), () => this.cb.playtest());
    bindClick(this.root.querySelector('[data-act="exit"]'), () => this.cb.exitToTitle());

    const scaleInput = this.root.querySelector<HTMLInputElement>('[data-insp="scale"]');
    scaleInput?.addEventListener('input', () => this.cb.updateSelected({ scale: Number(scaleInput.value) }));
    bindClick(this.root.querySelector('[data-insp="flip"]'), () => {
      const sel = this.cb.getState().selectedProp;
      if (sel) this.cb.updateSelected({ flipX: !sel.flipX });
    });
    bindClick(this.root.querySelector('[data-insp="solid"]'), () => {
      const sel = this.cb.getState().selectedProp;
      if (sel) this.cb.updateSelected({ solid: !sel.solid });
    });
    bindClick(this.root.querySelector('[data-insp="dup"]'), () => this.cb.duplicateSelected());
    bindClick(this.root.querySelector('[data-insp="del"]'), () => this.cb.deleteSelected());
  }

  destroy(): void {
    this.root.remove();
  }
}
