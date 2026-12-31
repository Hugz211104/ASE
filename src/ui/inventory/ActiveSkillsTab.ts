import { getHeroClass, isSkillAllowedForClass } from '../../config/heroClasses';
import {
  ALL_ACTIVE_SKILLS,
  MAX_SKILL_RANK,
  SKILLS_BY_ID,
  getSkillRankCdMult,
  getSkillRankDamageMult,
  type ActiveSkillId,
  type SkillSlotKey,
} from '../../config/skillsConfig';
import { I18n } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import { escHtml } from '../UiDom';

export function renderSkillsTabHtml(): string {
  const isVi = I18n.getLang() === 'vi';
  const heroCls = getHeroClass(InventorySystem.heroClass);
  const cdrMult = 1 - Math.max(0, Math.min(0.55, InventorySystem.getComputedStats().cdr));
  const classBannerHtml = `
    <div class="as-scroll-strip" style="border-color:${heroCls.accentCss};background:rgba(15,12,32,0.92)">
      <img src="${heroCls.portraitUrl}" alt="" style="width:32px;height:32px;object-fit:contain;image-rendering:pixelated;border:1px solid ${heroCls.accentCss};background:#120d22" />
      <div style="flex:1;min-width:0">
        <div style="font-size:12px;font-weight:800;color:${heroCls.accentCss}">CÂY KỸ NĂNG: ${escHtml(isVi ? heroCls.nameVi : heroCls.nameEn)} • KHÓA VŨ KHÍ [${escHtml(heroCls.weaponLabelVi)}]</div>
        <div style="font-size:10.5px;color:#e2d9f3">${escHtml(heroCls.masteryVi)}</div>
      </div>
    </div>`;
  const slots: Array<{ key: SkillSlotKey; title: string; accent: string }> = [
    { key: 'q', title: isVi ? 'Ô [Q] — ĐỘT KÍCH / CƠ ĐỘNG' : 'SLOT [Q] — MOBILITY / STRIKE', accent: '#38bdf8' },
    { key: 'e', title: isVi ? 'Ô [E] — DIỆN RỘNG / KHỐNG CHẾ' : 'SLOT [E] — AOE / CONTROL', accent: '#f97316' },
    { key: 'r', title: isVi ? 'Ô [R] — TUYỆT KỸ TỐI THƯỢNG' : 'SLOT [R] — ULTIMATE', accent: '#facc15' },
  ];

  const loadoutHtml = slots.map(({ key }) => {
    const sid = InventorySystem.equippedSkills[key];
    const cfg = SKILLS_BY_ID[sid];
    const rank = InventorySystem.getSkillRank(sid);
    const cdSec = ((cfg.cooldownMs * getSkillRankCdMult(rank) * cdrMult) / 1000).toFixed(1);
    return `
      <div class="as-loadout-chip" style="border-color:${cfg.color}">
        <div class="as-skill-icon-box lg" style="border-color:${cfg.color}"><img src="${cfg.iconUrl}" alt="" /></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:10.5px;font-weight:800;color:#94a3b8">${isVi ? `ĐANG GẮN Ô [${key.toUpperCase()}]` : `ACTIVE [${key.toUpperCase()}]`} • CD ${cdSec}s</div>
          <div style="font-size:13px;font-weight:800;color:${cfg.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(isVi ? cfg.nameVi : cfg.nameEn)} <span style="color:#fef08a">★${rank}/${MAX_SKILL_RANK}</span>
          </div>
        </div>
      </div>`;
  }).join('');

  const ownedScrollEntries = (Object.entries(InventorySystem.skillScrolls) as Array<[ActiveSkillId, number]>)
    .filter(([, qty]) => (qty ?? 0) > 0);
  const scrollStripHtml = ownedScrollEntries.length > 0
    ? `<div class="as-scroll-strip">
         <img class="as-inline-px" src="assets/icons/raven/scroll.png" alt="" />
         <b style="color:#f3e8ff">${isVi ? 'CUỘN SÁCH ĐANG CÓ:' : 'OWNED SCROLLS:'}</b>
         ${ownedScrollEntries.map(([sid, qty]) => {
           const cfg = SKILLS_BY_ID[sid];
           const learned = InventorySystem.learnedSkills.has(sid);
           const rank = InventorySystem.getSkillRank(sid);
           const maxed = learned && rank >= MAX_SKILL_RANK;
           const btnLbl = !learned
             ? (isVi ? 'HỌC NGAY' : 'LEARN')
             : maxed
               ? (isVi ? 'TỐI ĐA' : 'MAXED')
               : (isVi ? `CẤP ${rank + 1}` : `LV.${rank + 1}`);
           return `<button class="as-btn ${maxed ? 'disabled' : 'purple'}" style="font-size:12px" data-learn-skill="${sid}">
             <img class="as-scroll-icon-sm" src="${cfg.iconUrl}" alt="" />${escHtml(isVi ? cfg.nameVi : cfg.nameEn)} (x${qty}) — ${btnLbl}
           </button>`;
         }).join('')}
       </div>`
    : `<div class="as-scroll-strip" style="color:#e2d9f3">
         <img class="as-inline-px" src="assets/icons/raven/scroll.png" alt="" />
         <span>${isVi
           ? 'Hạ <b>Boss Tầng</b> (chắc chắn rơi Cuộn Sách), <b>Tinh Anh</b> hoặc <b>Yêu Tinh Kho Báu</b> để học Tuyệt Kỹ mới & nâng cấp tới Cấp 5!'
           : 'Defeat <b>Floor Bosses</b> (guaranteed Skill Scroll), <b>Elites</b>, or <b>Treasure Goblins</b> to unlock & rank up skills to Lv.5!'}</span>
       </div>`;

  const colsHtml = slots.map(({ key, title, accent }) => {
    const cards = ALL_ACTIVE_SKILLS.filter((s) => s.slot === key && isSkillAllowedForClass(heroCls.id, s.id)).map((s) => {
      const learned = InventorySystem.learnedSkills.has(s.id);
      const equipped = InventorySystem.equippedSkills[key] === s.id;
      const rank = InventorySystem.getSkillRank(s.id);
      const scrolls = InventorySystem.skillScrolls[s.id] ?? 0;
      const canUpgrade = learned && scrolls > 0 && rank < MAX_SKILL_RANK;
      const canLearn = !learned && scrolls > 0;
      const dmgBonusPct = Math.round((getSkillRankDamageMult(Math.max(1, rank)) - 1) * 100);
      const cdSec = ((s.cooldownMs * getSkillRankCdMult(Math.max(1, rank)) * cdrMult) / 1000).toFixed(1);

      const cls = `as-skill-card${equipped ? ' equipped' : canLearn ? ' learnable' : !learned ? ' locked' : ''}`;
      const statusBadge = equipped
        ? `<span class="as-evo-badge" style="color:#facc15">LV.${rank}/${MAX_SKILL_RANK}</span>`
        : learned
          ? `<span class="as-evo-badge" style="color:#7dd3fc">LV.${rank}/${MAX_SKILL_RANK}</span>`
          : scrolls > 0
            ? `<span class="as-evo-badge" style="color:#c084fc">x${scrolls}</span>`
            : `<span class="as-evo-badge" style="color:#8c85a6">${isVi ? 'CHƯA HỌC' : 'LOCKED'}</span>`;

      let actionHtml = '';
      if (!learned) {
        actionHtml = canLearn
          ? `<button class="as-btn purple" style="font-size:11.5px;flex:1" data-learn-skill="${s.id}">${isVi ? `DÙNG CUỘN SÁCH (x${scrolls})` : `LEARN SCROLL (x${scrolls})`}</button>`
          : `<button class="as-btn disabled" style="font-size:11px;flex:1" disabled>${isVi ? 'HẠ BOSS RƠI CUỘN SÁCH' : 'DROP FROM BOSSES'}</button>`;
      } else {
        const eqBtn = equipped
          ? `<button class="as-btn gold active" style="font-size:11.5px;flex:1" disabled>${isVi ? `ĐANG GẮN [${key.toUpperCase()}]` : `EQUIPPED [${key.toUpperCase()}]`}</button>`
          : `<button class="as-btn" style="font-size:11.5px;flex:1" data-equip-skill="${s.id}">${isVi ? `TRANG BỊ Ô [${key.toUpperCase()}]` : `EQUIP [${key.toUpperCase()}]`}</button>`;
        const upBtn = canUpgrade
          ? `<button class="as-btn purple" style="font-size:11.5px" data-learn-skill="${s.id}">+1 (x${scrolls})</button>`
          : '';
        actionHtml = `${eqBtn}${upBtn}`;
      }

      return `
        <div class="${cls}" style="border-color:${learned ? `${s.color}99` : '#334155'}">
          <div class="as-skill-hdr">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
              <div class="as-skill-icon-box" style="border-color:${learned ? s.color : '#475569'}">
                <img src="${s.iconUrl}" alt="" style="${learned ? '' : 'filter:grayscale(0.55) brightness(0.82)'}" />
              </div>
              <div style="font-weight:800;font-size:12.5px;color:${s.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                ${escHtml(isVi ? s.nameVi : s.nameEn)}
              </div>
            </div>
            ${statusBadge}
          </div>
          <div class="as-skill-desc">${escHtml(isVi ? s.descVi : s.descEn)}</div>
          <div class="as-skill-meta">
            <span>⏱ CD: <b style="color:#e2e8f0">${cdSec}s</b></span>
            <span>${dmgBonusPct > 0 ? `<b style="color:#fde047">+${dmgBonusPct}% ST</b>` : s.starter ? (isVi ? 'Kỹ năng khởi đầu' : 'Starter') : (isVi ? 'Bí kíp Boss' : 'Boss Scroll')}</span>
          </div>
          <div class="as-skill-actions">${actionHtml}</div>
        </div>`;
    }).join('');

    return `<div class="as-skill-col" style="border-color:${accent}66"><div class="as-sub" style="color:${accent};font-size:12px">${title}</div>${cards}</div>`;
  }).join('');

  return `
    <div class="as-skill-shell">
      ${classBannerHtml}
      <div class="as-skill-loadout">${loadoutHtml}</div>
      ${scrollStripHtml}
      <div class="as-skill-grid">${colsHtml}</div>
    </div>`;
}
