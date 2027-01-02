import Phaser from 'phaser';
import { THEMED_MAPS } from '../config/themedMapsConfig';
import { I18n } from '../core/I18n';
import { bindClick, escHtml, getUiLayer } from './UiDom';
import { startLazyScene, type LazySceneKey } from '../scenes/LazySceneLoader';

interface ReviewEntry {
  readonly id: string;
  readonly nameVi: string;
  readonly nameEn: string;
  readonly descVi: string;
  readonly descEn: string;
  readonly accent: string;
  readonly launch: () => void;
}

/**
 * Dragon Regalia Map Review modal launched from the Title Screen.
 * Opens any settlement, forest, or themed VFX map directly inside Phaser (no reload, no save changes).
 */
export class MapReviewOverlay {
  private readonly backdrop: HTMLDivElement;
  private open = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onRequestClose: () => void,
  ) {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'as-backdrop';
    this.backdrop.style.display = 'none';
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.onRequestClose();
    });
    getUiLayer().appendChild(this.backdrop);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.open = true;
    this.backdrop.style.display = 'flex';
    this.render();
  }

  hide(): void {
    this.open = false;
    this.backdrop.style.display = 'none';
  }

  refreshIfOpen(): void {
    if (this.open) this.render();
  }

  private buildGroups(): ReadonlyArray<{ titleVi: string; titleEn: string; items: readonly ReviewEntry[] }> {
    const start = (key: LazySceneKey, data?: Record<string, unknown>): void => {
      this.hide();
      void startLazyScene(this.scene, key, data);
    };

    return [
      {
        titleVi: 'LÀNG & THÀNH PHỐ (OVERWORLD)',
        titleEn: 'SETTLEMENTS (OVERWORLD)',
        items: [
          {
            id: 'havenfall',
            nameVi: 'Havenfall',
            nameEn: 'Havenfall',
            descVi: 'Thị trấn đá khởi đầu • Quảng trường, hồ sen & thợ rèn',
            descEn: 'Starting stone town • Plaza medallion, pond & forge',
            accent: '#4ade80',
            launch: () => start('HavenfallV2PreviewScene', { floor: 1 }),
          },
          {
            id: 'timberbrook',
            nameVi: 'Timberbrook',
            nameEn: 'Timberbrook',
            descVi: 'Làng gỗ rào nhọn • Nhà rơm, ruộng lúa & lửa trại',
            descEn: 'Timber palisade village • Cottages, farms & campfire',
            accent: '#facc15',
            launch: () => start('HavenfallV2PreviewScene', { floor: 4 }),
          },
          {
            id: 'ironhaven',
            nameVi: 'Ironhaven Citadel',
            nameEn: 'Ironhaven Citadel',
            descVi: 'Đại đô thị hoàng gia • Thành trì, thảm xanh & phố chợ',
            descEn: 'Royal stone citadel • Keep, boulevard & market wing',
            accent: '#60a5fa',
            launch: () => start('HavenfallV2PreviewScene', { floor: 8 }),
          },
          {
            id: 'guild_hall',
            nameVi: 'Hội Mạo Hiểm Giả',
            nameEn: "Adventurer's Guild Hall",
            descVi: 'Nội thất hầm ngục đá ấm • Quầy lễ tân, bảng nhiệm vụ & cổng tháp',
            descEn: 'Torchlit stone hall • Reception, quest board & spire portal',
            accent: '#dc2626',
            launch: () => start('GuildHallPreviewScene'),
          },
        ],
      },
      {
        titleVi: 'KHU VỰC CHÍNH',
        titleEn: 'CORE BIOME MAP',
        items: [
          {
            id: 'emerald_deepwood',
            nameVi: 'Emerald Deepwood',
            nameEn: 'Emerald Deepwood',
            descVi: 'Rừng sâu cổ đại • Suối Crystal Creek, cầu gỗ & phế tích',
            descEn: 'Ancient forest • Crystal Creek, bridge & ruins',
            accent: '#34d399',
            launch: () => start('EmeraldDeepwoodPreviewScene'),
          },
        ],
      },
      {
        titleVi: 'AS-ART-006 — 6 VÙNG CẢNH QUAN ĐẸP (DIORAMA)',
        titleEn: 'AS-ART-006 — 6 SCENIC REGIONS (DIORAMA)',
        items: [
          {
            id: 'scenic_sakura',
            nameVi: 'Sakura Valley',
            nameEn: 'Sakura Valley',
            descVi: 'Đền trà 2 tầng, cổng Torii son, cầu nguyệt & hoa anh đào rơi',
            descEn: 'Pagoda tea house, torii gate, moon bridge & petals',
            accent: '#f472b6',
            launch: () => start('ScenicRegionsPreviewScene', { regionId: 'sakura_valley' }),
          },
          {
            id: 'scenic_frostveil',
            nameVi: 'Frostveil Highlands',
            nameEn: 'Frostveil Highlands',
            descVi: 'Cực quang, nhà gỗ lò sưởi ấm, hồ băng gương & tuyết rơi',
            descEn: 'Aurora borealis, warm cabin, frozen lake & snow',
            accent: '#7dd3fc',
            launch: () => start('ScenicRegionsPreviewScene', { regionId: 'frostveil_highlands' }),
          },
          {
            id: 'scenic_goldenwind',
            nameVi: 'Goldenwind Plains',
            nameEn: 'Goldenwind Plains',
            descVi: 'Cối xay gió quay, ruộng lúa mì vàng, trang trại đá & hoàng hôn',
            descEn: 'Turning windmill, wheat terraces, farmhouse & sunset',
            accent: '#eab308',
            launch: () => start('ScenicRegionsPreviewScene', { regionId: 'goldenwind_plains' }),
          },
          {
            id: 'scenic_luminara',
            nameVi: 'Luminara Grove',
            nameEn: 'Luminara Grove',
            descVi: 'Nấm khổng lồ phát quang, hồ gương linh khí & đom đóm đêm',
            descEn: 'Bioluminescent mushrooms, mirror lake & fireflies',
            accent: '#2dd4bf',
            launch: () => start('ScenicRegionsPreviewScene', { regionId: 'luminara_grove' }),
          },
          {
            id: 'scenic_aetherfall',
            nameVi: 'Aetherfall',
            nameEn: 'Aetherfall',
            descVi: 'Đảo bay lơ lửng, thác mây đôi, đền trời mái vàng & biển mây',
            descEn: 'Floating sky islands, waterfalls, white citadel & clouds',
            accent: '#bae6fd',
            launch: () => start('ScenicRegionsPreviewScene', { regionId: 'aetherfall' }),
          },
        ],
      },
      {
        titleVi: '6 MAP CHỦ ĐỀ CŨ (TILE PREVIEW)',
        titleEn: '6 LEGACY THEMED MAPS',
        items: THEMED_MAPS.map((m) => ({
          id: m.id,
          nameVi: m.nameVi,
          nameEn: m.nameEn,
          descVi: m.subtitleVi,
          descEn: `${m.nameEn} • ${m.primaryVfx}`,
          accent: m.palette.groundBase,
          launch: () => start('ThemedMapsPreviewScene', { mapId: m.id }),
        })),
      },
    ];
  }

  private render(): void {
    const isVi = I18n.getLang() === 'vi';
    const title = isVi ? 'REVIEW MAP — XEM TRƯỚC BẢN ĐỒ' : 'MAP REVIEW GALLERY';
    const groups = this.buildGroups();
    const lookup = new Map<string, () => void>();

    const sectionsHtml = groups
      .map((g) => {
        const cards = g.items
          .map((item) => {
            lookup.set(item.id, item.launch);
            return `
              <button type="button" class="as-btn" data-review-map="${item.id}" style="display:flex;align-items:center;gap:8px;text-align:left;padding:7px 10px;width:100%;justify-content:flex-start">
                <span style="width:12px;height:12px;border:1px solid #fef08a;background:${item.accent};flex-shrink:0;display:inline-block"></span>
                <span style="display:flex;flex-direction:column;min-width:0">
                  <span style="font-size:12px;font-weight:800;color:#fef08a">${escHtml(isVi ? item.nameVi : item.nameEn)}</span>
                  <span style="font-size:10px;color:#e2e8f0;font-weight:400">${escHtml(isVi ? item.descVi : item.descEn)}</span>
                </span>
              </button>
            `;
          })
          .join('');
        return `
          <div style="margin-top:10px">
            <div style="font-size:10.5px;font-weight:800;color:#fde68a;margin-bottom:5px;letter-spacing:0.6px">${escHtml(isVi ? g.titleVi : g.titleEn)}</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(230px, 1fr));gap:6px">${cards}</div>
          </div>
        `;
      })
      .join('');

    this.backdrop.innerHTML = `
      <div class="as-modal gold as-guide-modal" role="dialog" aria-label="${escHtml(title)}" style="width:min(760px, 94vw);max-height:86vh;overflow-y:auto">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(title)}</div>
          <button class="as-close-x" data-act="close" title="ESC" aria-label="Close"></button>
        </div>
        <div style="padding:4px 6px 8px">
          ${sectionsHtml}
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
            <button type="button" class="as-btn" data-act="editor">🛠 ${isVi ? 'MỞ TRÌNH TẠO MAP' : 'OPEN MAP EDITOR'}</button>
            <button type="button" class="as-btn gold" data-act="close">${isVi ? 'ĐÓNG [ESC]' : 'CLOSE [ESC]'}</button>
          </div>
        </div>
      </div>
    `;

    this.backdrop.querySelectorAll<HTMLElement>('[data-review-map]').forEach((el) => {
      const id = el.dataset.reviewMap ?? '';
      const fn = lookup.get(id);
      if (fn) bindClick(el, fn);
    });
    this.backdrop.querySelectorAll<HTMLElement>('[data-act="close"]').forEach((el) => {
      bindClick(el, () => this.onRequestClose());
    });
    bindClick(this.backdrop.querySelector('[data-act="editor"]'), () => {
      this.hide();
      void startLazyScene(this.scene, 'MapEditorScene');
    });
  }

  destroy(): void {
    this.backdrop.remove();
  }
}
