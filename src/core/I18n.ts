import { EventBus } from './EventBus';

export type Lang = 'vi' | 'en';

const LANG_KEY = 'aether_spire_lang_v1';

const DICT: Record<string, { vi: string; en: string }> = {
  // Title
  'title.subtitle': { vi: 'GAME NHẬP VAI HÀNH ĐỘNG THẾ GIỚI MỞ PIXEL', en: 'SEMI-OPEN WORLD PIXEL ACTION RPG' },
  'title.start': { vi: 'VÀO THÁP', en: 'ENTER SPIRE' },
  'title.new': { vi: 'CHƠI MỚI', en: 'NEW GAME' },
  'title.confirm_reset': { vi: 'XÁC NHẬN XÓA?', en: 'CONFIRM RESET?' },
  'title.records': { vi: 'TẦNG CAO NHẤT: T{floor}  •  QUÁI ĐÃ HẠ: {kills}', en: 'BEST FLOOR: F{floor}  •  TOTAL KILLS: {kills}' },
  'title.hint_save': { vi: 'Có dữ liệu cũ — Bấm VÀO THÁP để chơi tiếp', en: 'Save found — Click ENTER SPIRE to continue' },
  'title.hint_new': { vi: 'Nhấn ENTER hoặc bấm VÀO THÁP', en: 'Press ENTER or Click ENTER SPIRE' },

  // HUD & Zones
  'zone.TOWN': { vi: 'THỊ TRẤN', en: 'TOWN' },
  'zone.FIELD': { vi: 'CÁNH ĐỒNG', en: 'FIELD' },
  'zone.BOSS_ARENA': { vi: 'ĐẤU TRƯỜNG BOSS', en: 'BOSS ARENA' },
  'biome.safe': { vi: 'KHU AN TOÀN', en: 'SAFE ZONE' },
  'biome.0': { vi: 'ĐỒNG CỎ LỤC BẢO', en: 'EMERALD MEADOW' },
  'biome.1': { vi: 'RỪNG RÊU TRẦM', en: 'MOSSWOOD GROVE' },
  'biome.2': { vi: 'CAO NGUYÊN TRO TÀN', en: 'ASHEN HIGHLAND' },
  'biome.boss': { vi: 'BOSS TẦNG {floor}', en: 'FLOOR {floor} BOSS' },
  'hud.atk': { vi: 'CÔNG', en: 'ATK' },
  'hud.crit': { vi: 'CM', en: 'CRIT' },
  'hud.break': { vi: 'VỠ THỦ!', en: 'BREAK!' },
  'hud.dual': { vi: '[SONG KIẾM]', en: '[DUAL]' },
  'hud.sfx': { vi: 'ÂM', en: 'SFX' },
  'hud.mute': { vi: 'TẮT', en: 'MUTE' },
  'hud.q': { vi: 'Q:LƯỚT', en: 'Q:GALE' },
  'hud.e': { vi: 'E:TỨ CHÉM', en: 'E:NOVA' },
  'hud.r_single': { vi: 'R:XUYÊN', en: 'R:PIERCE' },
  'hud.r_dual': { vi: 'R:LIÊN TRẢM', en: 'R:FLURRY' },
  'hud.pot': { vi: '1:MÁU({n})', en: '1:POT({n})' },
  'hud.controls': {
    vi: 'WASD:Đi | LMB/J:Đánh | RMB:Phản đòn | M4/C:Đỡ | Q/E/R:Chiêu | 1:Máu | Space:Lướt | F:Dùng | I:Túi | K:Kỹ Năng | T:Làng | ESC',
    en: 'WASD:Move | LMB/J:Atk | RMB:Parry | M4/C:Block | Q/E/R:Skills | 1:Pot | Space:Dash | F:Use | I:Bag | K:Skills | T:Town | ESC',
  },
  'minimap.town': { vi: 'THỊ TRẤN', en: 'TOWN' },
  'minimap.field': { vi: 'CÁNH ĐỒNG 64x64', en: 'FIELD 64x64' },
  'minimap.boss': { vi: 'ĐẤU TRƯỜNG BOSS', en: 'BOSS ARENA' },

  // NPCs & Interactables
  'npc.blacksmith': { vi: 'THỢ RÈN', en: 'BLACKSMITH' },
  'npc.blacksmith_prompt': { vi: '[F] Thợ Rèn', en: '[F] Blacksmith' },
  'npc.fountain': { vi: 'ĐÀI HỒI PHỤC', en: 'HEALING FOUNTAIN' },
  'portal.floor_select': { vi: 'Chọn Tầng', en: 'Floor Select' },
  'portal.to_field': { vi: 'Ra Cánh Đồng T{floor}', en: 'To Field F{floor}' },
  'portal.to_town': { vi: 'Về Thị Trấn', en: 'Return to Town' },
  'portal.boss_gate': { vi: 'Cổng Boss T{floor}', en: 'Boss Gate F{floor}' },
  'portal.leave_arena': { vi: 'Rời Đấu Trường', en: 'Leave Arena' },
  'portal.advance': { vi: 'Lên Tầng {floor}', en: 'Advance to F{floor}' },
  'harvest.herb': { vi: '[F] Hái Thảo Dược', en: '[F] Gather Herb' },
  'harvest.chest': { vi: '[F] Mở Rương', en: '[F] Open Chest' },
  'loot.pickup': { vi: '[F] Nhặt Trang Bị', en: '[F] Pick Up' },
  'loot.picked': { vi: 'Đã nhặt {name}', en: 'Picked {name}' },
  'loot.bag_full': { vi: 'Túi đầy (24/24)! Hãy phân rã đồ dư.', en: 'Bag Full (24/24)! Salvage gear first.' },

  // Combat & Boss
  'combat.parry': { vi: 'PHẢN ĐÒN!', en: 'PARRY!' },
  'combat.stagger': { vi: 'CHOÁNG!', en: 'STAGGER!' },
  'combat.blocked': { vi: 'CHẶN', en: 'BLOCKED' },
  'combat.shield_break': { vi: 'PHÁ KHIÊN!', en: 'SHIELD BREAK!' },
  'combat.guard_break': { vi: 'VỠ THỦ!', en: 'GUARD BREAK!' },
  'combat.crit_tag': { vi: 'CHÍ MẠNG!', en: 'CRIT!' },
  'combat.pierce': { vi: 'XUYÊN PHÁ ĐỎ!', en: 'CRIMSON PIERCE!' },
  'combat.flurry': { vi: 'LIÊN TRẢM BÃO TỐ!', en: 'TEMPEST FLURRY!' },
  'boss.congrats': { vi: 'CHÚC MỪNG CHIẾN THẮNG', en: 'CONGRATULATIONS' },
  'boss.cleared': { vi: 'ĐÃ VƯỢT TẦNG {floor}  •  VÀO CỔNG [F]', en: 'FLOOR {floor} CLEARED  •  ENTER PORTAL [F]' },
  'boss.phase2': { vi: '[GIAI ĐOẠN 2]', en: '[PHASE 2]' },
  'boss.enraged': { vi: '{name} CUỒNG NỘ — GIAI ĐOẠN 2!', en: '{name} ENRAGED — PHASE 2!' },

  // Toasts
  'toast.dual_unlocked': { vi: 'MỞ KHÓA Ô SONG KIẾM!', en: 'DUAL BLADES SLOT UNLOCKED!' },
  'toast.elite_down': { vi: 'ĐÃ HẠ QUÁI TINH ANH!', en: 'ELITE MONSTER DEFEATED!' },
  'toast.stashed': { vi: 'Đã cất nguyên liệu vào kho an toàn!', en: 'Trip materials stashed safely!' },
  'toast.tp_field_only': { vi: 'Pha Lê Dịch Chuyển chỉ dùng ở Cánh Đồng!', en: 'Teleport Crystal only works in FIELD!' },
  'toast.tp_channel': { vi: 'Đang tụ lực về Thị Trấn (1.5s)...', en: 'Channeling Teleport Crystal (1.5s)...' },
  'toast.tp_cancel': { vi: 'Dịch chuyển bị gián đoạn!', en: 'Teleport Interrupted!' },
  'toast.corrupt_clean': { vi: 'Đã dọn vật phẩm lỗi trong file lưu.', en: 'Corrupt items removed from save.' },
  'toast.corrupt_reset': { vi: 'File lưu hỏng — đã tạo mới!', en: 'Save corrupted — started fresh!' },

  // Menu, Settings, Game Over
  'menu.title': { vi: 'MENU HỆ THỐNG', en: 'SYSTEM MENU' },
  'menu.resume': { vi: 'TIẾP TỤC', en: 'RESUME' },
  'menu.inventory': { vi: 'TÚI ĐỒ [I]', en: 'INVENTORY [I]' },
  'menu.status': { vi: 'CHỈ SỐ', en: 'STATUS' },
  'menu.settings': { vi: 'CÀI ĐẶT', en: 'SETTINGS' },
  'menu.save_title': { vi: 'LƯU & VỀ MÀN HÌNH', en: 'SAVE & TITLE' },
  'settings.title': { vi: 'CÀI ĐẶT HỆ THỐNG', en: 'SETTINGS' },
  'settings.sfx': { vi: 'HIỆU ỨNG {pct}%', en: 'SFX {pct}%' },
  'settings.bgm': { vi: 'NHẠC NỀN {pct}%', en: 'BGM {pct}%' },
  'settings.fs': { vi: 'TOÀN MÀN HÌNH: {state}', en: 'FULLSCREEN: {state}' },
  'settings.touch': { vi: 'CẢM ỨNG MOBILE: {state}', en: 'TOUCH CONTROLS: {state}' },
  'settings.lang': { vi: 'NGÔN NGỮ: TIẾNG VIỆT', en: 'LANGUAGE: ENGLISH' },
  'mob.rotate': { vi: 'Xoay ngang màn hình để chơi rộng & mượt nhất!', en: 'Rotate to landscape for the best experience!' },
  'settings.on': { vi: 'BẬT', en: 'ON' },
  'settings.off': { vi: 'TẮT', en: 'OFF' },
  'gameover.title': { vi: 'BẠN ĐÃ TỬ TRẬN', en: 'YOU ARE DEAD' },
  'gameover.respawn': { vi: 'HỒI SINH TẠI LÀNG', en: 'RESPAWN IN TOWN' },
  'gameover.safe': { vi: 'Trang bị & kho an toàn được giữ nguyên!', en: 'Gear & Stash are safe!' },

  // Materials & Rarities
  'mat.iron_ore': { vi: 'Quặng Sắt', en: 'Iron Ore' },
  'mat.monster_fang': { vi: 'Nanh Quái', en: 'Monster Fang' },
  'mat.healing_herb': { vi: 'Thảo Dược', en: 'Healing Herb' },
  'mat.crystal_shard': { vi: 'Mảnh Pha Lê', en: 'Crystal Shard' },
  'mat.boss_core': { vi: 'Lõi Boss', en: 'Boss Core' },
  'rarity.common': { vi: 'THƯỜNG', en: 'COMMON' },
  'rarity.rare': { vi: 'HIẾM', en: 'RARE' },
  'rarity.epic': { vi: 'SỬ THI', en: 'EPIC' },
  'rarity.legendary': { vi: 'HUYỀN THOẠI', en: 'LEGENDARY' },
  'slot.mainHand': { vi: 'TAY CHÍNH', en: 'MAIN HAND' },
  'slot.offHand': { vi: 'TAY PHỤ', en: 'OFF HAND' },
  'slot.armor': { vi: 'GIÁP', en: 'ARMOR' },
  'slot.helm': { vi: 'MŨ', en: 'HELM' },
  'slot.boots': { vi: 'GIÀY', en: 'BOOTS' },
  'slot.ring': { vi: 'NHẪN', en: 'RING' },
  'slot.amulet': { vi: 'VÒNG CỔ', en: 'AMULET' },

  // Inventory & Blacksmith & Floor Select
  'inv.title': { vi: 'TÚI ĐỒ & TRANG BỊ', en: 'INVENTORY & EQUIPMENT' },
  'inv.close': { vi: 'ĐÓNG', en: 'CLOSE' },
  'inv.tab_gear': { vi: 'TRANG BỊ', en: 'GEAR' },
  'inv.tab_skills': { vi: 'KỸ NĂNG [K]', en: 'SKILLS [K]' },
  'inv.tab_talents': { vi: 'THIÊN PHÚ', en: 'TALENTS' },
  'inv.tab_mat': { vi: 'NGỌC & NGUYÊN LIỆU', en: 'RUNES & MATS' },
  'inv.filter_all': { vi: 'Tất Cả', en: 'All' },
  'inv.filter_weapon': { vi: 'Vũ Khí', en: 'Weapons' },
  'inv.filter_armor': { vi: 'Giáp', en: 'Armor' },
  'inv.filter_helm': { vi: 'Mũ', en: 'Helm' },
  'inv.filter_boots': { vi: 'Giày', en: 'Boots' },
  'inv.filter_jewel': { vi: 'Nhẫn/Cổ', en: 'Jewelry' },
  'inv.swap_hands': { vi: '⇄ ĐỔI TAY', en: '⇄ SWAP HANDS' },
  'inv.unequip': { vi: 'THÁO VỀ TÚI', en: 'UNEQUIP' },
  'inv.equip_main': { vi: 'MẶC TAY CHÍNH', en: 'EQUIP MAIN' },
  'inv.equip_off': { vi: 'MẶC TAY PHỤ', en: 'EQUIP OFF' },
  'inv.salvage_common': { vi: 'RÃ HẾT ĐỒ THƯỜNG', en: 'SALVAGE COMMONS' },
  'smith.tab_orbs': { vi: 'CHẾ TÁC NGỌC CẦU', en: 'POE2 ORBS' },
  'inv.locked': { vi: '[KHÓA] Hạ Boss T1 hoặc Rèn', en: '[LOCKED] Clear F1 or Forge' },
  'inv.empty': { vi: '(Trống)', en: '(Empty)' },
  'inv.total_stats': { vi: 'TỔNG CHỈ SỐ', en: 'TOTAL STATS' },
  'inv.mat_header': { vi: 'NGUYÊN LIỆU (KHO AN TOÀN / ĐANG MANG)', en: 'MATERIALS (STASHED / CARRIED)' },
  'inv.stash': { vi: 'KHO', en: 'STASH' },
  'inv.trip': { vi: 'MANG', en: 'TRIP' },
  'inv.bag_header': { vi: 'TÚI TRANG BỊ ({cur}/{max})', en: 'GEAR BAG ({cur}/{max})' },
  'inv.pick_hint': { vi: 'Bấm vào một món đồ trong túi để xem\nchỉ số, Mặc hoặc Phân rã lấy nguyên liệu.', en: 'Click any item in the bag to inspect,\nEquip, or Salvage into materials.' },
  'inv.equip': { vi: 'MẶC NGAY', en: 'EQUIP' },
  'inv.salvage': { vi: 'PHÂN RÃ (+{ore}Q +{cry}P)', en: 'SALVAGE (+{ore}O +{cry}C)' },
  'smith.title': { vi: 'LÒ RÈN & PHA CHẾ ELARA', en: 'ELARA FORGE & ALCHEMY' },
  'smith.tab_up': { vi: 'CƯỜNG HÓA', en: 'UPGRADE' },
  'smith.tab_forge': { vi: 'RÈN ĐẶC BIỆT', en: 'FORGE SPECIAL' },
  'smith.tab_alch': { vi: 'PHA CHẾ', en: 'ALCHEMY' },
  'smith.need_equip': { vi: 'Hãy mặc trang bị ở ô này trước.', en: 'Equip an item in this slot first.' },
  'smith.max_lvl': { vi: 'ĐÃ ĐẠT CẤP TỐI ĐA (+10)', en: 'MAX UPGRADE LEVEL (+10)' },
  'smith.before': { vi: 'HIỆN TẠI', en: 'BEFORE' },
  'smith.after': { vi: 'SAU KHI LÊN', en: 'AFTER' },
  'smith.req': { vi: 'NGUYÊN LIỆU (THÀNH CÔNG 100%):', en: 'REQUIRED (100% SUCCESS):' },
  'smith.vfx_hint': { vi: 'Đạt +3, +6 và +9 sẽ TIẾN HÓA HÌNH DẠNG vũ khí + tăng hào quang chiến đấu!', en: '+3, +6 & +9 EVOLVE weapon silhouette + boost combat aura VFX!' },
  'smith.evo_next': { vi: '✦ TIẾN HÓA HÌNH DẠNG VŨ KHÍ! ({from} → {to})', en: '✦ WEAPON SHAPE EVOLUTION! ({from} → {to})' },
  'smith.evo_same': { vi: 'Hình dạng tiến hóa kế tiếp ở mốc +{next}', en: 'Next shape evolution at +{next}' },
  'smith.evo_done': { vi: '✦ ĐÃ TIẾN HÓA: {stage}!', en: '✦ EVOLVED TO {stage}!' },
  'smith.forge_basic_hdr': { vi: 'RÈN VŨ KHÍ CƠ BẢN (12 DÒNG VŨ KHÍ — CHỈ 3 QUẶNG SẮT)', en: 'FORGE BASIC WEAPONS (12 ARCHETYPES — ONLY 3 IRON ORE)' },
  'smith.forge_epic_hdr': { vi: 'RÈN THẦN BINH SỬ THI (HIỆU ỨNG ĐẶC BIỆT)', en: 'FORGE EPIC LEGENDARIES (UNIQUE AURAS)' },
  'smith.btn_up': { vi: 'CƯỜNG HÓA (+1)', en: 'UPGRADE (+1)' },
  'smith.btn_need': { vi: 'THIẾU NGUYÊN LIỆU', en: 'NEED MATERIALS' },
  'smith.btn_forge': { vi: 'RÈN NGAY', en: 'FORGE' },
  'smith.btn_lock': { vi: 'THIẾU ĐỒ', en: 'LOCKED' },
  'weapon.longsword': { vi: 'Trường Kiếm', en: 'Longsword' },
  'weapon.greatsword': { vi: 'Đại Kiếm', en: 'Greatsword' },
  'weapon.katana': { vi: 'Thái Đao', en: 'Katana' },
  'weapon.battleaxe': { vi: 'Chiến Rìu', en: 'Battleaxe' },
  'weapon.spear': { vi: 'Trường Thương', en: 'Spear' },
  'weapon.twin_daggers': { vi: 'Đoản Đao', en: 'Daggers' },
  'weapon.warhammer': { vi: 'Chiến Chùy', en: 'Warhammer' },
  'weapon.scythe': { vi: 'Lưỡi Hái', en: 'Scythe' },
  'weapon.rapier': { vi: 'Kiếm Đâm', en: 'Rapier' },
  'weapon.bow': { vi: 'Cung Tên', en: 'Bow' },
  'weapon.staff': { vi: 'Pháp Trượng', en: 'Staff' },
  'weapon.gauntlets': { vi: 'Quyền Vuốt', en: 'Gauntlets' },
  'weapon.trait.longsword': { vi: 'Chém • Cân bằng • Quét chuẩn xác', en: 'Slash • Balanced sweeping arcs' },
  'weapon.trait.greatsword': { vi: 'Chém • Nặng • Nứt Đất & Phá Khiên', en: 'Slash • Heavy Ground Slam & Shield Break' },
  'weapon.trait.katana': { vi: 'Chém • Nhanh • +10% CM • Ảo Trảm', en: 'Slash • Fast • +10% Crit • Phantom Slash' },
  'weapon.trait.battleaxe': { vi: 'Chém • Bạo lực • Xoáy 360° & Phá Khiên', en: 'Slash • 360° Cyclone & Shield Break' },
  'weapon.trait.spear': { vi: 'Đâm • Tầm xa • Đâm Xuyên Khiên', en: 'Pierce • Long Reach • Shield-Piercing' },
  'weapon.trait.twin_daggers': { vi: 'Đâm • Siêu tốc • +14% CM • 4 Đòn X-Chém', en: 'Pierce • Ultra-Fast • +14% Crit • 4-Hit' },
  'weapon.trait.warhammer': { vi: 'Đập • Khắc giáp khiên • Chấn Động Phá Khiên', en: 'Blunt • Armor Crusher • Shockwave Slam' },
  'weapon.trait.scythe': { vi: 'Chém • Vòng cung rộng • +5% Hút Máu', en: 'Slash • Wide Reaping Arc • +5% Lifesteal' },
  'weapon.trait.rapier': { vi: 'Đâm • +16% CM • 4 Nhát Xuyên Khiên Cực Nhanh', en: 'Pierce • +16% Crit • 4-Hit Rapid Thrusts' },
  'weapon.trait.bow': { vi: 'Đâm • Tầm xa • Bắn Tên Xuyên & Quạt 3 Mũi', en: 'Pierce • Ranged • Piercing Arrows & 3-Shot Fan' },
  'weapon.trait.staff': { vi: 'Phép • +14% CDR • Cầu Phép Nổ Diện Rộng', en: 'Magic • +14% CDR • Exploding Arcane Orbs' },
  'weapon.trait.gauntlets': { vi: 'Đập • Tốc đánh cực đại • 4 Đòn Liên Quyền Phá Khiên', en: 'Blunt • Blazing Speed • 4-Hit Shield-Break Flurry' },
  'evo.0': { vi: 'Bậc 1: Sơ Cấp', en: 'Tier 1: Forged' },
  'evo.1': { vi: 'Bậc 2: Tinh Luyện', en: 'Tier 2: Tempered' },
  'evo.2': { vi: 'Bậc 3: Thức Tỉnh', en: 'Tier 3: Runic' },
  'evo.3': { vi: 'Bậc 4: Thần Binh', en: 'Tier 4: Mythic' },
  'combo.rank.1': { vi: 'LIÊN KÍCH!', en: 'COMBO!' },
  'combo.rank.2': { vi: 'CUỒNG BẠO!', en: 'BRUTAL!' },
  'combo.rank.3': { vi: 'HỦY DIỆT!', en: 'SAVAGE!' },
  'combo.rank.4': { vi: 'THẦN CHIẾN!', en: 'GODLIKE!' },
  'smith.alch_title': { vi: 'PHA CHẾ BÌNH MÁU', en: 'HP POTION BREWING' },
  'smith.alch_stock': { vi: 'Đang có: {cur}/{max}  (Phím [1]: +45% Máu, hồi 3s)', en: 'Stock: {cur}/{max}  (Key [1]: +45% Max HP, 3s CD)' },
  'smith.alch_btn': { vi: 'PHA +1 BÌNH MÁU', en: 'BREW +1 POTION' },
  'smith.alch_unavail': { vi: 'KHÔNG ĐỦ / ĐẦY', en: 'UNAVAILABLE' },
  'floor.title': { vi: 'CỔNG DỊCH CHUYỂN — CHỌN TẦNG', en: 'TELEPORT GATE — SELECT FLOOR' },
  'floor.row': { vi: 'TẦNG {floor}  •  {biome}  •  {boss}', en: 'FLOOR {floor}  •  {biome}  •  {boss}' },
};

class I18nStore {
  private lang: Lang = 'vi';

  constructor() {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(LANG_KEY) : null;
      if (saved === 'en' || saved === 'vi') this.lang = saved;
    } catch { /* ignore */ }
  }

  getLang(): Lang { return this.lang; }

  setLang(next: Lang): void {
    if (this.lang === next) return;
    this.lang = next;
    try { if (typeof window !== 'undefined') window.localStorage.setItem(LANG_KEY, next); } catch { /* ignore */ }
    EventBus.emit('lang:changed', { lang: next });
  }

  toggleLang(): Lang {
    const next: Lang = this.lang === 'vi' ? 'en' : 'vi';
    this.setLang(next);
    return next;
  }

  t(key: string, params?: Record<string, string | number>): string {
    const entry = DICT[key];
    let out = entry ? entry[this.lang] : key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        out = out.replaceAll(`{${k}}`, String(v));
      }
    }
    return out;
  }
}

export const I18n = new I18nStore();
export const t = (key: string, params?: Record<string, string | number>): string => I18n.t(key, params);
