import { AudioManager } from '../audio/AudioManager';
import { EventBus } from '../core/EventBus';
import { InventorySystem } from '../items/InventorySystem';
import { rollGearItem } from '../items/ItemGenerator';
import {
  getNpcRelationship,
  getRelationshipTier,
  getSeasonInfo,
  giftFavoriteToNpc,
  isNpcBirthday,
  MATERIAL_LABELS_VI,
  NPC_SOCIAL_PROFILES,
  saveNpcRelationship,
  talkWithNpc,
  TIER_LABELS_VI,
} from '../world/npc/NpcRelationshipSystem';
import { WorldManager } from '../world/WorldManager';
import { getUiLayer } from './UiDom';

const TIER_ORDER = ['stranger', 'acquaintance', 'close', 'trusted'] as const;

function hasTier(current: string, required: (typeof TIER_ORDER)[number]): boolean {
  return TIER_ORDER.indexOf(current as (typeof TIER_ORDER)[number]) >= TIER_ORDER.indexOf(required);
}

/**
 * Lightweight Living World & NPC Relationship modal (Stardew-inspired):
 * daily schedule status, seasonal festival/birthday cues, gifting, personal quests,
 * crafting perks, and trusted secrets — built with pure DOM textContent (XSS-safe).
 */
export class NpcRelationshipModal {
  private readonly root: HTMLDivElement;
  private activeNpcId: string | null = null;
  private dialogLine = '';

  constructor(private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.style.cssText =
      'position:fixed;inset:0;z-index:1200;display:none;align-items:center;justify-content:center;background:rgba(4,7,18,0.68);padding:16px;pointer-events:auto;touch-action:manipulation;';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.onClose();
    });
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.activeNpcId !== null;
  }

  show(npcId: string): void {
    const profile = NPC_SOCIAL_PROFILES[npcId];
    if (!profile) return;
    this.activeNpcId = npcId;
    WorldManager.npcSchedules.pauseNpcForInteraction(npcId);
    const phase = WorldManager.clock.getCurrentPhase();
    const day = WorldManager.clock.getDayIndex();
    const season = getSeasonInfo(day);
    this.dialogLine = season.festivalName ? profile.festivalLineVi : profile.dialogues[phase];
    this.root.style.display = 'flex';
    this.render();
  }

  hide(): void {
    if (this.activeNpcId) {
      WorldManager.npcSchedules.resumeNpcAfterInteraction(this.activeNpcId);
    }
    this.activeNpcId = null;
    this.root.style.display = 'none';
  }

  destroy(): void {
    this.hide();
    this.root.remove();
  }

  private render(): void {
    const npcId = this.activeNpcId;
    if (!npcId) return;
    const profile = NPC_SOCIAL_PROFILES[npcId];
    if (!profile) return;

    const day = WorldManager.clock.getDayIndex();
    const season = getSeasonInfo(day);
    const rec = getNpcRelationship(npcId);
    const tier = getRelationshipTier(rec.points);
    const st = WorldManager.npcSchedules.getState(npcId);
    const birthdayToday = isNpcBirthday(profile, day);
    const favQty = InventorySystem.stashedMaterials[profile.favoriteMaterial];
    const quest = profile.personalQuest;
    const questQty = InventorySystem.stashedMaterials[quest.material];
    const canForge = npcId === 'npc_blacksmith' && (Boolean(st?.isShopOpen) || hasTier(tier, 'close'));

    this.root.replaceChildren();
    const card = document.createElement('div');
    card.style.cssText =
      'width:min(440px,96vw);background:linear-gradient(180deg,#111827,#0b1020);border:2px solid #d4a438;border-radius:10px;padding:14px 16px;color:#f1f5f9;font-family:monospace;box-shadow:0 18px 50px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:9px;';

    const mkText = (tag: string, txt: string, css: string): HTMLElement => {
      const el = document.createElement(tag);
      el.textContent = txt;
      el.style.cssText = css;
      return el;
    };
    const mkBtn = (label: string, enabled: boolean, css: string, onClick: () => void): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.disabled = !enabled;
      b.style.cssText = `padding:7px 10px;border-radius:6px;border:1px solid #d4a438;font-family:monospace;font-size:12px;font-weight:bold;cursor:${enabled ? 'pointer' : 'not-allowed'};opacity:${enabled ? '1' : '0.45'};${css}`;
      if (enabled) b.addEventListener('click', onClick);
      return b;
    };

    card.appendChild(mkText('div', `${profile.name} — ${TIER_LABELS_VI[tier]} (${rec.points} điểm)`, 'font-size:14px;font-weight:bold;color:#fde047;'));
    card.appendChild(
      mkText(
        'div',
        `${profile.roleVi} • Mùa ${season.seasonName} ngày ${season.dayInSeason}${season.festivalName ? ` • 🎉 ${season.festivalName}` : ''}`,
        'font-size:11px;color:#93c5fd;',
      ),
    );
    card.appendChild(
      mkText(
        'div',
        `Lịch hiện tại: ${st?.statusText ?? 'Tại Havenfall'} • Sinh nhật: Mùa ${['Xuân', 'Hạ', 'Thu', 'Đông'][profile.birthday.seasonIndex]} ngày ${profile.birthday.day}${birthdayToday ? ' ★ HÔM NAY (×3 Quà!)' : ''}`,
        'font-size:11px;color:#cbd5e1;',
      ),
    );

    const barWrap = document.createElement('div');
    barWrap.style.cssText = 'height:8px;background:#1e293b;border-radius:99px;overflow:hidden;border:1px solid #334155;';
    const barFill = document.createElement('div');
    barFill.style.cssText = `height:100%;width:${Math.min(100, rec.points)}%;background:linear-gradient(90deg,#f59e0b,#fde047);`;
    barWrap.appendChild(barFill);
    card.appendChild(barWrap);

    card.appendChild(
      mkText('div', `"${this.dialogLine}"`, 'padding:8px 10px;background:#0f172a;border-left:3px solid #f59e0b;border-radius:4px;font-size:12px;color:#fef3c7;line-height:1.4;'),
    );

    const row1 = document.createElement('div');
    row1.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;';
    row1.appendChild(
      mkBtn(
        rec.lastTalkDay === day ? '💬 Đã trò chuyện hôm nay' : '💬 Trò chuyện (+5)',
        rec.lastTalkDay !== day,
        'background:#1e293b;color:#f8fafc;',
        () => {
          const res = talkWithNpc(npcId, day);
          if (res.gained > 0) {
            AudioManager.playUiClick();
            EventBus.emit('ui:toast', { message: `♥ ${profile.name}: +${res.gained} điểm quan hệ!`, color: '#fde047' });
          }
          this.render();
        },
      ),
    );
    row1.appendChild(
      mkBtn(
        `🎁 Tặng 1 ${profile.favoriteLabelVi} (${favQty})`,
        rec.lastGiftDay !== day && favQty >= 1,
        'background:#3f2e12;color:#fef08a;',
        () => {
          const res = giftFavoriteToNpc(npcId, day, favQty);
          if (!res.ok) {
            EventBus.emit('ui:toast', { message: res.error ?? 'Không thể tặng quà.', color: '#fca5a5' });
            return;
          }
          InventorySystem.stashedMaterials[profile.favoriteMaterial] -= 1;
          InventorySystem.commitChange(true);
          AudioManager.playCoinPickup();
          this.dialogLine = res.birthdayBonus
            ? `Ôi, đúng sinh nhật ta! Cảm ơn rất nhiều!`
            : `Đúng thứ ta thích nhất! Cảm ơn ngươi nhé.`;
          EventBus.emit('ui:toast', {
            message: `🎁 ${profile.name}: +${res.gained} điểm${res.birthdayBonus ? ' (SINH NHẬT ×3!)' : ''}!`,
            color: '#fde047',
          });
          this.render();
        },
      ),
    );
    card.appendChild(row1);

    // Tier 2: Personal Quest (Quen biết 25+)
    const qReady = hasTier(tier, 'acquaintance') && !rec.questDone;
    card.appendChild(
      mkBtn(
        rec.questDone
          ? `✅ Đã xong nhiệm vụ: ${quest.titleVi}`
          : hasTier(tier, 'acquaintance')
            ? `📜 NV: ${quest.titleVi} — Giao ${quest.qty} ${MATERIAL_LABELS_VI[quest.material]} (${questQty}/${quest.qty})`
            : `🔒 Nhiệm vụ cá nhân (Mở ở: Quen biết — 25đ)`,
        qReady && questQty >= quest.qty,
        'background:#172554;color:#bae6fd;text-align:left;',
        () => {
          InventorySystem.stashedMaterials[quest.material] -= quest.qty;
          InventorySystem.stashedMaterials.crystal_shard += quest.rewardCrystals;
          InventorySystem.addXp(quest.rewardXp);
          InventorySystem.commitChange(true);
          rec.questDone = true;
          rec.points += quest.rewardPoints;
          saveNpcRelationship(npcId, rec);
          AudioManager.playShrineActivate();
          EventBus.emit('ui:toast', {
            message: `✦ Hoàn thành ${quest.titleVi}: +${quest.rewardCrystals} Pha Lê, +${quest.rewardXp}XP, +${quest.rewardPoints}đ!`,
            color: '#7dd3fc',
          });
          this.render();
        },
      ),
    );

    // Tier 3: Close Perk / Recipe (Thân thiết 60+)
    card.appendChild(
      mkBtn(
        rec.perkClaimed
          ? `✅ Đã mở: ${profile.closePerkVi}`
          : hasTier(tier, 'close')
            ? `⚒ Nhận phúc lợi: ${profile.closePerkVi}`
            : `🔒 Công thức / Phúc lợi (Mở ở: Thân thiết — 60đ)`,
        hasTier(tier, 'close') && !rec.perkClaimed,
        'background:#14532d;color:#bbf7d0;text-align:left;',
        () => {
          rec.perkClaimed = true;
          saveNpcRelationship(npcId, rec);
          if (npcId === 'npc_river_angler' || npcId === 'npc_guild_receptionist' || npcId === 'npc_event_bard') {
            InventorySystem.stashedMaterials.crystal_shard += 2;
          }
          if (npcId === 'npc_guild_receptionist' || npcId === 'npc_innkeeper' || npcId === 'npc_event_bard') {
            InventorySystem.stashedMaterials.healing_herb += 3;
          }
          if (npcId === 'npc_town_guard') {
            InventorySystem.stashedMaterials.iron_ore += 4;
            InventorySystem.stashedMaterials.monster_fang += 3;
          }
          InventorySystem.commitChange(true);
          AudioManager.playForgeHammer(true);
          EventBus.emit('ui:toast', { message: `✦ Đã mở khóa: ${profile.closePerkVi}`, color: '#86efac' });
          this.render();
        },
      ),
    );

    // Tier 4: Trusted Secret (Tin tưởng 100+)
    card.appendChild(
      mkBtn(
        rec.secretUnlocked
          ? `✅ Đã khám phá: ${profile.trustedSecretVi}`
          : hasTier(tier, 'trusted')
            ? `🗝 Mở Bí Mật: ${profile.trustedSecretVi}`
            : `🔒 Bí mật đặc biệt (Mở ở: Tin tưởng — 100đ)`,
        hasTier(tier, 'trusted') && !rec.secretUnlocked,
        'background:#3b0764;color:#e9d5ff;text-align:left;',
        () => {
          rec.secretUnlocked = true;
          saveNpcRelationship(npcId, rec);
          const reward = rollGearItem(Math.max(1, InventorySystem.level), 'epic', undefined, undefined, InventorySystem.getComputedStats().magicFindPct);
          InventorySystem.addGearToBag(reward);
          InventorySystem.stashedMaterials.crystal_shard += 2;
          InventorySystem.commitChange(true);
          AudioManager.playLegendaryDrop();
          EventBus.emit('ui:toast', { message: `★ BÍ MẬT ${profile.name.toUpperCase()}: Nhận ${reward.name} + 2 Pha Lê!`, color: '#e9d5ff' });
          this.render();
        },
      ),
    );

    const footer = document.createElement('div');
    footer.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;margin-top:4px;';
    if (npcId === 'npc_blacksmith') {
      if (canForge) {
        footer.appendChild(
          mkBtn('🔨 Mở Lò Rèn', true, 'background:#7c2d12;color:#fed7aa;', () => {
            this.onClose();
            EventBus.emit('ui:open_blacksmith', {});
          }),
        );
      } else {
        footer.appendChild(
          mkBtn('⏩ Tua tới 08:00 & Mở Lò Rèn', true, 'background:#7c2d12;color:#fde047;', () => {
            WorldManager.clock.skipToHour(8);
            WorldManager.npcSchedules.reconcileAllForClock(WorldManager.clock.getMinuteOfDay(), true);
            AudioManager.playUiClick();
            EventBus.emit('ui:toast', { message: '⏩ Đã tua tới 08:00 — Lò rèn Brom đã mở cửa!', color: '#fde047' });
            this.onClose();
            EventBus.emit('ui:open_blacksmith', {});
          }),
        );
      }
    }
    footer.appendChild(mkBtn('Đóng [ESC]', true, 'background:#1e293b;color:#f8fafc;', () => this.onClose()));
    card.appendChild(footer);

    this.root.appendChild(card);
  }
}
