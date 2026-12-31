export type GuideTab = 'tutorial' | 'keyboard';

export interface TutorialStep {
  readonly id: string;
  readonly badgeVi: string;
  readonly badgeEn: string;
  readonly titleVi: string;
  readonly titleEn: string;
  readonly summaryVi: string;
  readonly summaryEn: string;
  readonly bulletsVi: readonly string[];
  readonly bulletsEn: readonly string[];
  readonly tipVi: string;
  readonly tipEn: string;
  readonly icon: string;
}

export interface KeybindRow {
  readonly keys: readonly string[];
  readonly actionVi: string;
  readonly actionEn: string;
  readonly detailVi?: string;
  readonly detailEn?: string;
}

export interface KeybindGroup {
  readonly id: 'movement' | 'combat' | 'menus';
  readonly titleVi: string;
  readonly titleEn: string;
  readonly accent: string;
  readonly rows: readonly KeybindRow[];
}

export const TUTORIAL_STORAGE_KEY = 'aether_spire_tutorial_seen_v1';

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: 'world-layers',
    badgeVi: 'BƯỚC 1 / 5 • THẾ GIỚI',
    badgeEn: 'STEP 1 / 5 • WORLD',
    titleVi: 'Hai Tầng Thế Giới: Overworld & Tháp Hầm Ngục',
    titleEn: 'Two World Layers: Overworld & 100-Floor Spire',
    summaryVi:
      'Aether Spire tách biệt hoàn toàn vùng khám phá thư giãn ngoài trời với 100 tầng Hầm Ngục săn đồ.',
    summaryEn:
      'Aether Spire separates peaceful Overworld exploration from the 100-floor Dungeon Spire.',
    bulletsVi: [
      'Overworld: Đi qua các làng (Havenfall, Ironhaven, Dawnwatch...), đường mòn ven sông, săn Boss Sự Kiện và thu thập quặng/thảo dược.',
      'Tháp Hầm Ngục (100 Tầng): Vào Cổng Tháp tại thị trấn để cày trang bị hiếm, né bẫy ngầm và đánh Boss theo từng chủ đề tầng.',
      'Nhấn [N] hoặc nút Bản Đồ ở góc Minimap để xem cụm bản đồ và dịch chuyển nhanh giữa các điểm đã mở.',
    ],
    bulletsEn: [
      'Overworld: Explore villages, scenic trails, World Event bosses, shrines, ores, and herbs.',
      'Dungeon Spire (100 Floors): Enter the Spire Gate in town to farm rare loot, dodge traps, and fight themed bosses.',
      'Press [N] or click the Map button on the minimap to view regions and fast-travel.',
    ],
    tipVi: 'Mẹo: Mọi Sự Kiện Thế Giới đều diễn ra ở Overworld — Hầm Ngục dùng để cày cấp và săn đồ xịn!',
    tipEn: 'Tip: World Events happen in the Overworld — Dungeons are for farming high-tier gear!',
    icon: '🗺',
  },
  {
    id: 'combat-deflect',
    badgeVi: 'BƯỚC 2 / 5 • ĐỠ ĐÒN & DEFLECT',
    badgeEn: 'STEP 2 / 5 • BLOCK & DEFLECT',
    titleVi: 'Cơ Chế Đỡ Đòn (Block) vs Phản Đòn (Deflect)',
    titleEn: 'Block (Hold) vs Priority Deflect (Timed)',
    summaryVi:
      'Cùng dùng phím Chuột Phải / [C], nhưng GIỮ phím là Đỡ Đòn an toàn còn BẤM ĐÚNG NHỊP là Phản Đòn (Deflect) cực mạnh!',
    summaryEn:
      'Both use Right Click / [C]: HOLD to Block safely, or TAP on impact for a high-reward Deflect!',
    bulletsVi: [
      '🛡 ĐỠ ĐÒN (BLOCK — Giữ Chuột Phải / [C]): Giảm 70% sát thương cận chiến & đạn bay, nhưng tốn Thanh Thủ (Guard xanh dương). Nếu cạn Guard sẽ bị Phá Giáp (choáng 0.8s, khóa đỡ 2.5s) — thả nút đỡ để tự hồi Guard.',
      '⚡ PHẢN ĐÒN (DEFLECT — Bấm đúng nhịp Chuột Phải / [C], cửa sổ 0.22s, hồi 0.2s): Lệnh ưu tiên CAO NHẤT, cắt ngang mọi đòn đánh hay kỹ năng Q/E/R! Thành công sẽ nhận 0 sát thương, không tốn Guard, phản ngược đạn, làm choáng Boss 1.2s và tăng ×1.5 sát thương lên mục tiêu.',
      '⚠ CHIÊU VÀNG (PERILOUS): Đòn báo hiệu màu vàng XUYÊN PHÁ cả Đỡ lẫn Deflect — tuyệt đối không đỡ, hãy nhấn [Space] hoặc [Shift] lướt né ngay!',
      '🏹 Đánh thường (Chuột Trái / [J]): Riêng Cung & Gậy Phép hãy GIỮ chuột để tụ lực 3 tầng (Cung tầng 3 bắn 3 mũi xuyên thấu + nổ).',
    ],
    bulletsEn: [
      '🛡 BLOCK (Hold Right Click / [C]): Reduces melee & projectile damage by 70% at the cost of blue Guard stamina. Draining Guard triggers Guard Break (0.8s stun, 2.5s lock) — release to regenerate.',
      '⚡ DEFLECT (Tap Right Click / [C], 0.22s window, 0.2s CD): Top-priority cancel out of any attack or Q/E/R skill! Negates 100% damage, costs 0 Guard, reflects projectiles, staggers enemies for 1.2s, and grants ×1.5 bonus damage.',
      '⚠ GOLD PERILOUS ATTACKS: Bypass both Block and Deflect — press [Space] or [Shift] to dash away immediately!',
      '🏹 Basic Attack (Left Click / [J]): Hold with Bow or Staff to charge up to 3 tiers (Tier 3 Bow fires 3 piercing explosive arrows).',
    ],
    tipVi: 'Mẹo luyện Deflect: Đừng spam liên tục (CD 0.2s) — hãy nhìn vũ khí quái/Boss vung xuống rồi mới nhấp Chuột Phải / [C]!',
    tipEn: 'Deflect Tip: Avoid spamming (0.2s CD) — watch the enemy swing and tap Right Click / [C] right before impact!',
    icon: '🛡',
  },
  {
    id: 'classes-skills',
    badgeVi: 'BƯỚC 3 / 5 • HỆ PHÁI',
    badgeEn: 'STEP 3 / 5 • CLASSES',
    titleVi: '12 Hệ Vũ Khí, Kỹ Năng & Cây Thiên Phú',
    titleEn: '12 Weapon Classes, Skills & Talent Trees',
    summaryVi:
      'Mỗi Class gắn liền với ngoại hình anh hùng, bộ hoạt ảnh riêng, 3 kỹ năng Q/E/R và cây Thiên Phú đặc thù.',
    summaryEn:
      'Each class locks a unique hero sprite, combat animations, 3 active skills (Q/E/R), and a dedicated Talent Tree.',
    bulletsVi: [
      'Nhấn [Q], [E], [R] để tung 3 kỹ năng chủ động đặc trưng của hệ vũ khí (Cung dùng mưa tên & bắn xuyên, Kiếm dùng trảm liên kích...).',
      'Nhấn [K] để mở nhanh bảng Kỹ Năng hoặc [I] để mở Túi Đồ, trang bị vũ khí/giáp và cộng điểm Cây Thiên Phú.',
      'Muốn thử Class khác? Về Thị Trấn Havenfall, mở [I] → tab "⚔ CLASS" để chuyển hệ phái miễn phí.',
    ],
    bulletsEn: [
      'Press [Q], [E], [R] to cast your class active skills.',
      'Press [K] for Skills or [I] for Inventory, Equipment, and your Class Talent Tree.',
      'Want to try another class? Return to Havenfall, press [I] → "⚔ CLASS" tab to switch freely.',
    ],
    tipVi: 'Mẹo: Tẩy điểm Cây Thiên Phú hoàn toàn miễn phí — thoải mái thử nhiều lối build!',
    tipEn: 'Tip: Talent Tree respec is free — experiment with different builds anytime!',
    icon: '✦',
  },
  {
    id: 'forge-dualwield',
    badgeVi: 'BƯỚC 4 / 5 • RÈN ĐỒ',
    badgeEn: 'STEP 4 / 5 • FORGING',
    titleVi: 'Thợ Rèn, Cường Hóa & Mở Khóa Song Kiếm',
    titleEn: 'Blacksmith, Upgrades & Dual-Wielding',
    summaryVi:
      'Trang bị rơi ra có nhiều phẩm chất, nguyên tố và có thể cường hóa, tiến hóa hoặc tha hóa tại Thợ Rèn.',
    summaryEn:
      'Upgrade weapons, evolve tiers, roll affixes with Orbs, and brew potions at the Blacksmith.',
    bulletsVi: [
      'Lại gần Thợ Rèn ở thị trấn và nhấn [F] để Cường Hóa (+1 → +10), dùng Ngọc Tẩy Dòng / Lên Phẩm / Tha Hóa và pha thêm Bình Máu.',
      'Hạ Boss Tầng 1 để mở khóa ô Tay Phụ (Song Kiếm): cầm 2 vũ khí cùng lúc để tăng mạnh sát thương và combo.',
      'Cuộn con lăn chuột (Scroll) để đổi nhanh vũ khí Tay Chính ↔ Tay Phụ ngay trong trận.',
    ],
    bulletsEn: [
      'Approach the Blacksmith in town and press [F] to Upgrade, craft with Orbs, or brew potions.',
      'Defeat the Floor 1 Boss to unlock your Off-Hand slot (Dual-Wielding).',
      'Use Mouse Wheel Scroll to swap Main-Hand ↔ Off-Hand weapons on the fly.',
    ],
    tipVi: 'Mẹo: Đừng quên đứng gần Đài Hồi Phục ở quảng trường thị trấn để hồi đầy HP miễn phí!',
    tipEn: 'Tip: Stand near the Town Healing Fountain to restore full HP for free!',
    icon: '🔨',
  },
  {
    id: 'events-survival',
    badgeVi: 'BƯỚC 5 / 5 • SINH TỒN',
    badgeEn: 'STEP 5 / 5 • SURVIVAL',
    titleVi: 'Sự Kiện Thế Giới, Đền Thờ & Phím Nhanh',
    titleEn: 'World Events, Shrines & Quick Survival',
    summaryVi:
      'Tận dụng thông báo sự kiện, đền buff ven đường và phím hồi thành để đi xa hơn mà không mất tiến độ.',
    summaryEn:
      'Track live World Events, activate roadside Shrines, and recall safely whenever needed.',
    bulletsVi: [
      'Nhấp biểu tượng Chuông [🔔] cạnh đồng hồ trên cùng để xem các Sự Kiện Thế Giới đang diễn ra (Săn Tinh Anh Cổ Thụ, Bầy Sói Đêm...).',
      'Gặp Đền Cuồng Nộ / Đền Thánh Khiên / Đền Thiên Lôi ngoài bãi cỏ? Nhấn [F] để nhận buff chiến đấu cực mạnh.',
      'Nhấn [1] uống Bình Máu khi HP thấp, nhấn [T] để hồi thành về Havenfall ngay lập tức, và nhấn [H] bất cứ lúc nào để xem lại bảng phím tắt.',
    ],
    bulletsEn: [
      'Click the Bell [🔔] icon at the top to view active Overworld Events and hunt Event Bosses.',
      'Press [F] at roadside Shrines (Frenzy / Aegis / Conduit) for powerful combat buffs.',
      'Press [1] to drink a Health Potion, [T] for Town Recall, and [H] anytime to reopen this guide.',
    ],
    tipVi: 'Chúc bạn có chuyến phiêu lưu thật đã tay tại Aether Spire!',
    tipEn: 'Have an awesome adventure in Aether Spire!',
    icon: '🔔',
  },
];

export const KEYBOARD_GROUPS: readonly KeybindGroup[] = [
  {
    id: 'movement',
    titleVi: 'DI CHUYỂN & KHÁM PHÁ',
    titleEn: 'MOVEMENT & EXPLORATION',
    accent: '#38bdf8',
    rows: [
      { keys: ['W', 'A', 'S', 'D'], actionVi: 'Di chuyển nhân vật', actionEn: 'Move character' },
      {
        keys: ['Space', 'Shift'],
        actionVi: 'Lướt né (Dash)',
        actionEn: 'Dash / Dodge',
        detailVi: 'Né Chiêu Vàng của Boss',
        detailEn: 'Dodge Gold Perilous hits',
      },
      {
        keys: ['F'],
        actionVi: 'Tương tác',
        actionEn: 'Interact',
        detailVi: 'Thợ Rèn, Cổng, Đền Thờ, Đài Hồi Phục',
        detailEn: 'NPC, Portals, Shrines, Fountain',
      },
      { keys: ['T'], actionVi: 'Hồi thành nhanh', actionEn: 'Town Recall' },
      { keys: ['N'], actionVi: 'Bản Đồ Thế Giới', actionEn: 'World Map' },
    ],
  },
  {
    id: 'combat',
    titleVi: 'CHIẾN ĐẤU & VŨ KHÍ',
    titleEn: 'COMBAT & WEAPONS',
    accent: '#facc15',
    rows: [
      {
        keys: ['Chuột Trái', 'J'],
        actionVi: 'Đánh thường / Tụ lực',
        actionEn: 'Attack / Hold Charge',
        detailVi: 'Giữ chuột với Cung & Gậy để tụ 3 tầng',
        detailEn: 'Hold with Bow & Staff for 3 tiers',
      },
      {
        keys: ['Chuột Phải', 'C'],
        actionVi: 'Đỡ Đòn / Phản Đòn',
        actionEn: 'Block (Hold) / Deflect (Tap)',
        detailVi: 'Giữ: Đỡ (-70% dmg) • Nhấp 0.22s: Deflect (0 dmg, phản đạn, CD 0.2s)',
        detailEn: 'Hold: Block (-70% dmg) • Tap 0.22s: Deflect (0 dmg, reflect, 0.2s CD)',
      },
      { keys: ['Q', 'E', 'R'], actionVi: '3 Kỹ năng Class', actionEn: '3 Class Skills' },
      {
        keys: ['Cuộn Chuột'],
        actionVi: 'Đổi tay vũ khí',
        actionEn: 'Swap Weapon Hands',
        detailVi: 'Tay Chính ↔ Tay Phụ',
        detailEn: 'Main-Hand ↔ Off-Hand',
      },
      { keys: ['1'], actionVi: 'Uống Bình Máu', actionEn: 'Use Health Potion' },
    ],
  },
  {
    id: 'menus',
    titleVi: 'GIAO DIỆN & HỆ THỐNG',
    titleEn: 'MENUS & SYSTEM',
    accent: '#c084fc',
    rows: [
      {
        keys: ['I'],
        actionVi: 'Túi Đồ & Nhân Vật',
        actionEn: 'Inventory & Character',
        detailVi: 'Trang bị, Thiên Phú, Đổi Class',
        detailEn: 'Gear, Talents, Switch Class',
      },
      { keys: ['K'], actionVi: 'Bảng Kỹ Năng', actionEn: 'Active Skills Menu' },
      {
        keys: ['H', '?'],
        actionVi: 'Hướng Dẫn & Phím Tắt',
        actionEn: 'Tutorial & Controls',
      },
      { keys: ['M'], actionVi: 'Bật / Tắt Âm Thanh', actionEn: 'Toggle Mute Audio' },
      { keys: ['ESC'], actionVi: 'Đóng Cửa Sổ / Tạm Dừng', actionEn: 'Close Modal / Pause' },
    ],
  },
];

export function clampTutorialStep(index: number): number {
  if (index < 0) return 0;
  if (index >= TUTORIAL_STEPS.length) return TUTORIAL_STEPS.length - 1;
  return Math.floor(index);
}

export function hasSeenTutorial(storage?: Pick<Storage, 'getItem'> | null): boolean {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return false;
  try {
    return store.getItem(TUTORIAL_STORAGE_KEY) === '1';
  } catch (err) {
    return Boolean(err && false);
  }
}

export function markTutorialSeen(storage?: Pick<Storage, 'setItem'> | null): boolean {
  const store = storage === undefined ? getDefaultStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(TUTORIAL_STORAGE_KEY, '1');
    return true;
  } catch (err) {
    return Boolean(err && false);
  }
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch (err) {
    return err ? null : null;
  }
}
