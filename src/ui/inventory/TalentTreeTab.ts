import { getHeroClass } from '../../config/heroClasses';
import {
  POE_TREE_HEIGHT,
  POE_TREE_WIDTH,
  buildClassTalentTree,
  computePoeTreeTotals,
  formatPoeStatList,
  getPoeNode,
  getPoeTreeBranchMeta,
} from '../../config/poeTalentTree';
import { I18n } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import { escHtml } from '../UiDom';

export interface TalentViewState {
  selectedId: string;
  panX: number;
  panY: number;
  zoom: number;
}

export function renderTalentsTabHtml(view: TalentViewState): string {
  const isVi = I18n.getLang() === 'vi';
  const tp = InventorySystem.talentPoints;
  const heroCls = getHeroClass(InventorySystem.heroClass);
  const nodes = buildClassTalentTree(heroCls.id);
  const branchMeta = getPoeTreeBranchMeta(heroCls.id);
  const totals = computePoeTreeTotals(heroCls.id, InventorySystem.talents);
  const statLines = formatPoeStatList(totals);
  const rankMap = InventorySystem.talents as Record<string, number | undefined>;
  const spentTotal = nodes.reduce((sum, n) => sum + (rankMap[n.id] ?? 0), 0);

  const lines: string[] = [];
  for (const node of nodes) {
    const childRk = rankMap[node.id] ?? 0;
    const unlocked = InventorySystem.isTalentUnlocked(node.id);
    for (const pid of node.requires) {
      const parent = getPoeNode(heroCls.id, pid);
      if (!parent) continue;
      const parentRk = rankMap[pid] ?? 0;
      const active = parentRk > 0 && childRk > 0;
      const ready = parentRk > 0 && unlocked && childRk === 0;
      const stroke = active ? node.color : ready ? '#f4b41b' : '#3a2d5c';
      const sw = active ? 3.5 : ready ? 2.4 : 1.7;
      const dash = ready ? ' stroke-dasharray="6 4"' : '';
      lines.push(
        `<line x1="${parent.x}" y1="${parent.y}" x2="${node.x}" y2="${node.y}" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${active ? 0.95 : ready ? 0.78 : 0.45}"${dash} />`,
      );
    }
  }

  const branchLabels = branchMeta
    .map(
      (b) =>
        `<div class="as-tree-branch-lbl" style="left:${b.x}px;top:${b.y}px;color:${b.color};transform:translate(-50%,-50%)">${escHtml(b.name)}</div>`,
    )
    .join('');

  const nodeBtns = nodes
    .map((n) => {
      const cur = rankMap[n.id] ?? 0;
      const maxed = cur >= n.maxRank;
      const unlocked = InventorySystem.isTalentUnlocked(n.id);
      const canSpend = InventorySystem.canSpendTalent(n.id);
      const isSel = view.selectedId === n.id;
      const cls = [
        'as-tree-node',
        n.isKeystone ? 'keystone' : '',
        n.isOrigin ? 'origin' : '',
        maxed ? 'maxed' : cur > 0 ? 'invested' : canSpend ? 'available' : !unlocked ? 'locked' : '',
        isSel ? 'selected' : '',
      ]
        .filter(Boolean)
        .join(' ');
      return `
        <button class="${cls}" style="left:${n.x}px;top:${n.y}px;border-color:${cur > 0 || isSel ? n.color : canSpend ? '#f4b41b' : '#4a3a6e'}" data-tree-select="${n.id}" type="button" title="${escHtml(n.nameVi)}">
          <img src="${n.iconUrl}" alt="" />
          <span class="node-rk" style="color:${maxed ? '#fde047' : cur > 0 ? '#ffffff' : '#94a3b8'}">${cur}/${n.maxRank}</span>
        </button>`;
    })
    .join('');

  const sel = getPoeNode(heroCls.id, view.selectedId) ?? nodes[0];
  const selCur = rankMap[sel.id] ?? 0;
  const selMaxed = selCur >= sel.maxRank;
  const selUnlocked = InventorySystem.isTalentUnlocked(sel.id);
  const selCanAdd = InventorySystem.canSpendTalent(sel.id);
  const reqNames = sel.requires
    .map((pid) => getPoeNode(heroCls.id, pid)?.nameVi ?? pid)
    .join(isVi ? ' hoặc ' : ' or ');

  const allocBtnLabel = selMaxed
    ? 'ĐÃ TỐI ĐA'
    : !selUnlocked
      ? 'CHƯA MỞ KHÓA'
      : tp > 0
        ? '+1 ĐIỂM KỸ NĂNG'
        : 'CẦN ĐIỂM THIÊN PHÚ';

  return `
    <div class="as-tree-wrap as-poe-wrap">
      <div class="as-tree-hdr">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <img src="${heroCls.portraitUrl}" alt="" style="width:26px;height:26px;object-fit:contain;image-rendering:pixelated" />
          <span style="font-size:13.5px;font-weight:800;color:${heroCls.accentCss}">
            CÂY THIÊN PHÚ ${escHtml(heroCls.nameVi.toUpperCase())} (${nodes.length} Ô) • LV.${InventorySystem.level} • ${spentTotal} đã cộng
          </span>
          <span style="font-size:12.5px;color:#fef08a;font-weight:800">• CÒN: ${tp} ĐIỂM</span>
        </div>
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
          <button class="as-btn" style="font-size:11px;padding:2px 7px" data-tree-zoom="out" title="Thu nhỏ">−</button>
          <span style="font-size:11px;color:#cbd5e1;min-width:38px;text-align:center">${Math.round(view.zoom * 100)}%</span>
          <button class="as-btn" style="font-size:11px;padding:2px 7px" data-tree-zoom="in" title="Phóng to">+</button>
          <button class="as-btn" style="font-size:11px;padding:2px 7px" data-tree-zoom="center" title="Về tâm">◎ Tâm</button>
          <button class="as-btn orange" style="font-size:11px" data-act="reset-talents">TẨY MIỄN PHÍ</button>
        </div>
      </div>

      <div class="as-poe-layout">
        <div class="as-poe-viewport" data-poe-viewport="1">
          <div class="as-poe-world" data-poe-world="1" style="width:${POE_TREE_WIDTH}px;height:${POE_TREE_HEIGHT}px;transform:translate(${Math.round(view.panX)}px, ${Math.round(view.panY)}px) scale(${view.zoom.toFixed(3)})">
            <svg class="as-tree-svg" viewBox="0 0 ${POE_TREE_WIDTH} ${POE_TREE_HEIGHT}" width="${POE_TREE_WIDTH}" height="${POE_TREE_HEIGHT}">${lines.join('')}</svg>
            ${branchLabels}
            ${nodeBtns}
          </div>
          <div class="as-poe-hint">Kéo chuột để di chuyển cây • Cuộn chuột để zoom</div>
        </div>

        <aside class="as-poe-stats">
          <div class="as-poe-stats-hdr">CHỈ SỐ CHI TIẾT (${escHtml(heroCls.nameVi)})</div>
          <div class="as-poe-stats-list">
            ${statLines.map((ln) => `<div class="as-poe-stat-row">${escHtml(ln)}</div>`).join('')}
          </div>
        </aside>
      </div>

      <div class="as-tree-inspector" style="border-color:${sel.color}">
        <div class="as-skill-icon-box lg" style="border-color:${sel.color}"><img src="${sel.iconUrl}" alt="" /></div>
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;font-weight:800;color:${sel.color}">
            ${escHtml(sel.nameVi)}
            <span style="color:#fef08a;font-size:12px;margin-left:6px">(${selCur} / ${sel.maxRank})</span>
          </div>
          <div style="font-size:12px;color:#e2d9f3;margin-top:2px">${escHtml(sel.descVi)}</div>
          ${!selUnlocked && reqNames ? `<div style="font-size:11px;color:#fda4af;margin-top:2px">Yêu cầu mở trước: ${escHtml(reqNames)}</div>` : ''}
        </div>
        <button class="as-btn ${selCanAdd ? 'gold' : 'disabled'}" data-talent="${sel.id}" style="min-width:144px">${allocBtnLabel}</button>
      </div>
    </div>`;
}
