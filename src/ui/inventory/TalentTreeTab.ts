import { TALENT_BY_ID, TALENT_NODES } from '../../config/arpgConfig';
import {
  computeClassTalentBonus,
  formatClassTalentBonusSummary,
  getClassTalentProfile,
} from '../../config/classTalentTrees';
import { getHeroClass } from '../../config/heroClasses';
import { I18n } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import type { TalentId } from '../../items/ItemTypes';
import { escHtml } from '../UiDom';

export function renderTalentsTabHtml(selectedTalentId: TalentId): string {
  const isVi = I18n.getLang() === 'vi';
  const tp = InventorySystem.talentPoints;
  const heroCls = getHeroClass(InventorySystem.heroClass);
  const clsTree = getClassTalentProfile(heroCls.id);
  const clsBonus = computeClassTalentBonus(heroCls.id, InventorySystem.talents);
  const clsSummary = formatClassTalentBonusSummary(clsBonus);

  const lines: string[] = [];
  for (const node of TALENT_NODES) {
    const childRk = InventorySystem.talents[node.id] ?? 0;
    const unlocked = InventorySystem.isTalentUnlocked(node.id);
    for (const pid of node.requires) {
      const parent = TALENT_BY_ID[pid];
      if (!parent) continue;
      const parentRk = InventorySystem.talents[pid] ?? 0;
      const active = parentRk > 0 && childRk > 0;
      const ready = parentRk > 0 && unlocked && childRk === 0;
      const stroke = active ? node.color : ready ? '#f4b41b' : '#3a2d5c';
      const sw = active ? 3.5 : ready ? 2.6 : 2;
      const dash = ready ? ' stroke-dasharray="6 4"' : '';
      lines.push(`<line x1="${parent.x}" y1="${parent.y}" x2="${node.x}" y2="${node.y}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${active ? 0.95 : ready ? 0.78 : 0.55}"${dash} />`);
    }
  }

  const nodeBtns = TALENT_NODES.map((n) => {
    const cur = InventorySystem.talents[n.id] ?? 0;
    const maxed = cur >= n.maxRank;
    const unlocked = InventorySystem.isTalentUnlocked(n.id);
    const canSpend = InventorySystem.canSpendTalent(n.id);
    const isSel = selectedTalentId === n.id;
    const leftPct = ((n.x / 900) * 100).toFixed(2);
    const topPct = ((n.y / 410) * 100).toFixed(2);
    const cls = [
      'as-tree-node',
      n.isKeystone ? 'keystone' : '',
      n.id === 'origin_core' ? 'origin' : '',
      maxed ? 'maxed' : cur > 0 ? 'invested' : canSpend ? 'available' : !unlocked ? 'locked' : '',
      isSel ? 'selected' : '',
    ].filter(Boolean).join(' ');

    return `
      <button class="${cls}" style="left:${leftPct}%;top:${topPct}%;border-color:${cur > 0 || isSel ? n.color : canSpend ? '#f4b41b' : '#4a3a6e'}" data-tree-select="${n.id}" type="button" title="${escHtml(isVi ? n.nameVi : n.nameEn)}">
        <img src="${n.iconUrl}" alt="" />
        <span class="node-rk" style="color:${maxed ? '#fde047' : cur > 0 ? '#ffffff' : '#94a3b8'}">${cur}/${n.maxRank}</span>
      </button>`;
  }).join('');

  const sel = TALENT_BY_ID[selectedTalentId] ?? TALENT_NODES[0];
  const selCur = InventorySystem.talents[sel.id] ?? 0;
  const selMaxed = selCur >= sel.maxRank;
  const selUnlocked = InventorySystem.isTalentUnlocked(sel.id);
  const selCanAdd = InventorySystem.canSpendTalent(sel.id);
  const reqNames = sel.requires
    .map((pid) => {
      const p = TALENT_BY_ID[pid];
      return p ? (isVi ? p.nameVi : p.nameEn) : pid;
    })
    .join(sel.requireAll ? ' + ' : (isVi ? ' hoặc ' : ' or '));

  const allocBtnLabel = selMaxed
    ? (isVi ? 'ĐÃ TỐI ĐA' : 'MAXED')
    : !selUnlocked
      ? (isVi ? 'CHƯA MỞ KHÓA' : 'LOCKED')
      : tp > 0
        ? (isVi ? '+1 ĐIỂM KỸ NĂNG' : '+1 SKILL POINT')
        : (isVi ? 'CẦN ĐIỂM THIÊN PHÚ' : 'NEED POINTS');

  return `
    <div class="as-tree-wrap">
      <div class="as-tree-hdr">
        <div style="font-size:13.5px;font-weight:800;color:${heroCls.accentCss}">
          ${isVi ? 'CÂY THIÊN PHÚ POE2 (22 Ô)' : 'CLASS TREE (22 NODES)'}: ${escHtml(isVi ? heroCls.nameVi : heroCls.nameEn)} • LV.${InventorySystem.level} &nbsp;•&nbsp;
          ${isVi ? 'ĐIỂM CHƯA CỘNG' : 'POINTS'}: <span style="font-size:16px;color:#ffffff">${tp}</span>
        </div>
        <div style="font-size:11px;color:#cbb9e0">${escHtml(clsTree.summaryVi)}</div>
        <button class="as-btn orange" style="font-size:11.5px" data-act="reset-talents">${isVi ? 'TẨY ĐIỂM MIỄN PHÍ' : 'FREE RESPEC'}</button>
      </div>
      <div class="as-scroll-strip" style="border-color:${heroCls.accentCss};padding:4px 8px;margin-bottom:4px;font-size:11px">
        <img src="${heroCls.portraitUrl}" alt="" style="width:24px;height:24px;object-fit:contain;image-rendering:pixelated" />
        <b style="color:${heroCls.accentCss}">✦ BUFF ĐẶC THÙ (${clsBonus.spentPoints} điểm):</b>
        <span style="color:#fef08a">${escHtml(clsSummary)}</span>
      </div>
      <div class="as-tree-stage">
        <svg class="as-tree-svg" viewBox="0 0 900 410" preserveAspectRatio="none">${lines.join('')}</svg>
        <div class="as-tree-branch-lbl" style="left:16%;top:4%;color:#fb923c">${escHtml(isVi ? clsTree.branches.leftVi : clsTree.branches.leftEn)}</div>
        <div class="as-tree-branch-lbl" style="right:14%;top:4%;color:#38bdf8">${escHtml(isVi ? clsTree.branches.rightVi : clsTree.branches.rightEn)}</div>
        <div class="as-tree-branch-lbl" style="left:50%;top:62%;transform:translateX(-50%);color:#4ade80">${escHtml(isVi ? clsTree.branches.bottomVi : clsTree.branches.bottomEn)}</div>
        ${nodeBtns}
      </div>
      <div class="as-tree-inspector" style="border-color:${sel.color}">
        <div class="as-skill-icon-box lg" style="border-color:${sel.color}"><img src="${sel.iconUrl}" alt="" /></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;font-weight:800;color:${sel.color}">
            ${escHtml(isVi ? sel.nameVi : sel.nameEn)}
            <span style="color:#fef08a;font-size:12px;margin-left:6px">(${selCur} / ${sel.maxRank})</span>
          </div>
          <div style="font-size:12px;color:#e2d9f3;margin-top:2px">${escHtml(isVi ? sel.descVi : sel.descEn)}</div>
          ${!selUnlocked && reqNames ? `<div style="font-size:11px;color:#fda4af;margin-top:2px">${isVi ? 'Yêu cầu mở trước' : 'Requires'}: ${escHtml(reqNames)}</div>` : ''}
        </div>
        <button class="as-btn ${selCanAdd ? 'gold' : 'disabled'}" data-talent="${sel.id}" style="min-width:140px">${allocBtnLabel}</button>
      </div>
    </div>`;
}
