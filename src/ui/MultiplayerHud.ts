import { I18n } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { MultiplayerClient } from '../net/MultiplayerClient';
import { MAX_PARTY_SIZE, PartySystem } from '../net/PartySystem';
import { bindClick, escHtml, getUiLayer } from './UiDom';

function formatPeerZone(zone: string, floor: number, vi: boolean): string {
  if (zone === 'TOWN') {
    if (floor === 99) return vi ? 'Hội quán' : 'Guild Hall';
    return vi ? 'Thị trấn' : 'Town';
  }
  if (zone === 'BOSS_ARENA') return vi ? `Đấu trường T${floor}` : `Arena F${floor}`;
  return vi ? `Đồng cỏ T${floor}` : `Field F${floor}`;
}

/** Lightweight in-game multiplayer badge, Party (Tổ Đội) panel, invite banner & mini chat. */
export class MultiplayerHud {
  private root?: HTMLDivElement;
  private chatOpen = false;
  private partyOpen = false;
  private lastSig = '';
  private draftText = '';
  private unsubState?: () => void;
  private unsubChat?: () => void;
  private unsubParty?: () => void;

  constructor() {
    this.unsubState = MultiplayerClient.onStateChange(() => this.syncIfChanged());
    this.unsubChat = MultiplayerClient.onChat(() => this.render());
    this.unsubParty = PartySystem.onChange(() => this.render());
    this.render();
  }

  private peerZoneSig(): string {
    return MultiplayerClient.getPeers()
      .map((p) => `${p.peerId}:${p.displayName}:${p.zone}:${p.floor}:${p.level}`)
      .sort()
      .join(',');
  }

  private buildSig(): string {
    const memberSig = PartySystem.getMemberPeerIds().join(',');
    const invSig = PartySystem.getPendingInvites().map((i) => i.partyId).join(',');
    const detail = this.chatOpen || this.partyOpen ? this.peerZoneSig() : '';
    return `${MultiplayerClient.isConnected()}|${MultiplayerClient.getRoomCode()}|${MultiplayerClient.getPlayerCount()}|${memberSig}|${invSig}|${detail}`;
  }

  private syncIfChanged(): void {
    const sig = this.buildSig();
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    this.render();
  }

  private render(): void {
    if (!MultiplayerClient.isConnected()) {
      this.lastSig = 'off';
      this.chatOpen = false;
      this.partyOpen = false;
      this.root?.remove();
      this.root = undefined;
      return;
    }
    this.lastSig = this.buildSig();
    const prevInput = this.root?.querySelector<HTMLInputElement>('[data-mph="input"]');
    const hadFocus = Boolean(prevInput && document.activeElement === prevInput);
    if (prevInput) this.draftText = prevInput.value;
    if (!this.root) {
      this.root = document.createElement('div');
      this.root.id = 'as-mp-hud';
      this.root.style.cssText =
        'position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:7200;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:auto;';
      getUiLayer().appendChild(this.root);
    }

    const vi = I18n.getLang() === 'vi';
    const roomCode = MultiplayerClient.getRoomCode();
    const count = MultiplayerClient.getPlayerCount();
    const icon = MultiplayerClient.getTransportMode() === 'supabase' ? '☁' : '💻';
    const selfId = MultiplayerClient.getPeerId();
    const peers = MultiplayerClient.getPeers();
    const peersById = new Map(peers.map((p) => [p.peerId, p]));
    const peerTooltip = peers.map((p) => `${p.displayName} (${formatPeerZone(p.zone, p.floor, vi)})`).join(' • ');
    const msgs = MultiplayerClient.getChatLog().slice(-10);

    const invites = PartySystem.getPendingInvites();
    const memberIds = PartySystem.getMemberPeerIds();
    const inParty = PartySystem.isInParty();
    const isLeader = PartySystem.isLeader();
    const leaderId = PartySystem.getLeaderPeerId();
    const nonPartyPeers = peers.filter((p) => !PartySystem.isPartyMember(p.peerId));
    const partyLabel = inParty
      ? `👥 ${memberIds.length}/${MAX_PARTY_SIZE}`
      : (invites.length > 0 ? `👥 ${vi ? 'TỔ ĐỘI' : 'PARTY'} (${invites.length})` : `👥 ${vi ? 'TỔ ĐỘI' : 'PARTY'}`);
    const partyBtnBorder = invites.length > 0 ? '#facc15' : (inParty ? '#4ade80' : '#475569');
    const partyBtnColor = invites.length > 0 ? '#fef08a' : (inParty ? '#86efac' : '#e2e8f0');

    this.root.innerHTML = `
      <div title="${escHtml(peerTooltip)}" style="display:flex;align-items:center;gap:5px;padding:3px 8px;background:rgba(10,16,32,0.92);border:1px solid #38bdf8;font-family:monospace;font-size:11px;color:#e0f2fe;flex-wrap:wrap;justify-content:center;max-width:94vw;">
        <span>${icon} <strong style="color:#fde68a">${escHtml(roomCode)}</strong> · ${count} ${vi ? 'người' : 'players'}</span>
        <button type="button" data-mph="party" style="background:#1e293b;color:${partyBtnColor};border:1px solid ${partyBtnBorder};padding:1px 6px;font-size:10px;cursor:pointer;">${partyLabel}</button>
        <button type="button" data-mph="copy" title="Copy mã phòng" style="background:#1e293b;color:#fde68a;border:1px solid #475569;padding:1px 5px;font-size:10px;cursor:pointer;">📋</button>
        <button type="button" data-mph="chat" style="background:#1e293b;color:#7dd3fc;border:1px solid #475569;padding:1px 6px;font-size:10px;cursor:pointer;">💬 ${this.chatOpen ? (vi ? 'ẨN' : 'HIDE') : 'CHAT'}</button>
        <button type="button" data-mph="leave" style="background:#450a0a;color:#fecaca;border:1px solid #f87171;padding:1px 6px;font-size:10px;cursor:pointer;">✕ ${vi ? 'RỜI' : 'LEAVE'}</button>
      </div>
      ${invites.map((inv) => `
        <div style="display:flex;align-items:center;gap:6px;padding:5px 9px;background:rgba(30,27,12,0.96);border:1px solid #facc15;font-family:monospace;font-size:11px;color:#fef3c7;flex-wrap:wrap;justify-content:center;max-width:92vw;">
          <span>⚔ <strong>${escHtml(inv.fromName)}</strong> ${vi ? 'mời bạn vào Tổ Đội!' : 'invited you to a Party!'}</span>
          <button type="button" data-mph="accept-party" data-party-id="${escHtml(inv.partyId)}" style="background:#14532d;color:#bbf7d0;border:1px solid #4ade80;padding:2px 7px;font-size:10px;cursor:pointer;">✓ ${vi ? 'ĐỒNG Ý' : 'ACCEPT'}</button>
          <button type="button" data-mph="decline-party" data-party-id="${escHtml(inv.partyId)}" style="background:#450a0a;color:#fecaca;border:1px solid #f87171;padding:2px 7px;font-size:10px;cursor:pointer;">✕ ${vi ? 'TỪ CHỐI' : 'DECLINE'}</button>
        </div>`).join('')}
      ${this.partyOpen ? `
        <div style="width:min(300px,90vw);background:rgba(9,15,24,0.95);border:1px solid #4ade80;padding:7px;font-family:monospace;font-size:11px;color:#f8fafc;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;color:#86efac;font-weight:800;">
            <span>👥 ${vi ? 'TỔ ĐỘI' : 'PARTY'} (${inParty ? `${memberIds.length}/${MAX_PARTY_SIZE}` : '0'})</span>
            ${inParty ? `<button type="button" data-mph="leave-party" style="background:#450a0a;color:#fecaca;border:1px solid #f87171;padding:1px 6px;font-size:10px;cursor:pointer;">${vi ? 'RỜI ĐỘI' : 'LEAVE'}</button>` : ''}
          </div>
          <div style="font-size:9.5px;color:#93c5fd;margin-bottom:6px;line-height:1.35;">
            ✨ ${vi ? 'Share XP: 85% cùng map · 35% khác map (+10%/đồng đội cùng map)' : 'XP Share: 85% same map · 35% cross map (+10%/ally)'}
          </div>
          ${inParty ? `
            <div style="display:flex;flex-direction:column;gap:3px;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid #334155;">
              ${memberIds.map((mid) => {
                const isSelf = mid === selfId;
                const peer = isSelf ? undefined : peersById.get(mid);
                const name = isSelf ? `${MultiplayerClient.getLocalDisplayName()} (${vi ? 'Bạn' : 'You'})` : (peer?.displayName ?? mid);
                const lvl = isSelf ? InventorySystem.level : (peer?.level ?? 1);
                const loc = isSelf ? (vi ? 'Vị trí của bạn' : 'Your zone') : (peer ? formatPeerZone(peer.zone, peer.floor, vi) : '...');
                const crown = mid === leaderId ? '👑 ' : '★ ';
                const canKick = isLeader && !isSelf;
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 5px;background:rgba(20,83,45,0.35);border:1px solid rgba(74,222,128,0.4);">
                    <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                      <strong style="color:#fde68a">${crown}Lv.${lvl} ${escHtml(name)}</strong>
                      <div style="font-size:9.5px;color:#bbf7d0">${escHtml(loc)}</div>
                    </div>
                    ${canKick ? `<button type="button" data-mph-kick="${escHtml(mid)}" style="background:#450a0a;color:#fecaca;border:1px solid #f87171;padding:1px 5px;font-size:9.5px;cursor:pointer;flex-shrink:0;">${vi ? 'ĐUỔI' : 'KICK'}</button>` : ''}
                  </div>`;
              }).join('')}
            </div>` : ''}
          <div style="font-size:10px;color:#cbd5e1;margin-bottom:4px;">${vi ? 'Người chơi trong phòng:' : 'Peers in room:'}</div>
          ${nonPartyPeers.length === 0
            ? `<div style="font-size:10px;color:#64748b">${vi ? 'Chưa có người khác để mời.' : 'No other peers to invite.'}</div>`
            : `<div style="display:flex;flex-direction:column;gap:3px;">
                ${nonPartyPeers.map((p) => {
                  const canInvite = (!inParty || isLeader) && memberIds.length < MAX_PARTY_SIZE;
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:3px 5px;background:rgba(30,41,59,0.7);border:1px solid #475569;">
                      <div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                        <span style="color:#e2e8f0">Lv.${p.level} ${escHtml(p.displayName)}</span>
                        <div style="font-size:9.5px;color:#93c5fd">${escHtml(formatPeerZone(p.zone, p.floor, vi))}</div>
                      </div>
                      ${canInvite ? `<button type="button" data-mph-invite="${escHtml(p.peerId)}" style="background:#0369a1;color:#e0f2fe;border:1px solid #38bdf8;padding:2px 6px;font-size:10px;cursor:pointer;flex-shrink:0;">+ ${vi ? 'MỜI' : 'INVITE'}</button>` : ''}
                    </div>`;
                }).join('')}
              </div>`}
        </div>` : ''}
      ${this.chatOpen ? `
        <div style="width:min(280px,88vw);background:rgba(9,13,26,0.94);border:1px solid #38bdf8;padding:6px;font-family:monospace;font-size:11px;color:#f8fafc;">
          ${peers.length > 0 ? `
            <div style="padding-bottom:4px;margin-bottom:5px;border-bottom:1px solid #334155;font-size:10px;color:#93c5fd;display:flex;flex-wrap:wrap;gap:4px 8px;">
              ${peers.map((p) => `<span>• <strong style="color:#fde68a">${escHtml(p.displayName)}</strong>: ${escHtml(formatPeerZone(p.zone, p.floor, vi))}</span>`).join('')}
            </div>` : ''}
          <div style="max-height:110px;overflow-y:auto;margin-bottom:5px;display:flex;flex-direction:column;gap:2px;">
            ${msgs.length === 0
              ? `<span style="color:#64748b">${vi ? 'Chưa có tin nhắn...' : 'No messages yet...'}</span>`
              : msgs.map((m) => `<div><strong style="color:#fde68a">${escHtml(m.displayName)}:</strong> ${escHtml(m.text)}</div>`).join('')}
          </div>
          <form data-mph="form" style="display:flex;gap:4px;">
            <input data-mph="input" type="text" maxlength="140" placeholder="${vi ? 'Nhắn tin...' : 'Type message...'}"
              style="flex:1;padding:3px 6px;background:#0f172a;border:1px solid #475569;color:#f8fafc;font-size:11px;" />
            <button type="submit" style="background:#0369a1;color:#fff;border:1px solid #38bdf8;padding:2px 8px;font-size:10.5px;cursor:pointer;">↵</button>
          </form>
        </div>` : ''}`;

    bindClick(this.root.querySelector('[data-mph="party"]'), () => {
      this.partyOpen = !this.partyOpen;
      if (this.partyOpen) this.chatOpen = false;
      this.render();
    });
    bindClick(this.root.querySelector('[data-mph="copy"]'), () => {
      try { void navigator.clipboard.writeText(roomCode); } catch { /* ignore */ }
    });
    bindClick(this.root.querySelector('[data-mph="chat"]'), () => {
      this.chatOpen = !this.chatOpen;
      if (this.chatOpen) this.partyOpen = false;
      this.render();
      if (this.chatOpen) this.root?.querySelector<HTMLInputElement>('[data-mph="input"]')?.focus();
    });
    bindClick(this.root.querySelector('[data-mph="leave"]'), () => {
      PartySystem.leaveParty();
      MultiplayerClient.disconnect();
    });
    bindClick(this.root.querySelector('[data-mph="leave-party"]'), () => PartySystem.leaveParty());
    this.root.querySelectorAll<HTMLElement>('[data-mph="accept-party"]').forEach((el) => {
      bindClick(el, () => {
        const pid = el.dataset.partyId ?? '';
        if (pid) PartySystem.acceptInvite(pid);
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-mph="decline-party"]').forEach((el) => {
      bindClick(el, () => {
        const pid = el.dataset.partyId ?? '';
        if (pid) PartySystem.declineInvite(pid);
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-mph-invite]').forEach((el) => {
      bindClick(el, () => {
        const peerId = el.dataset.mphInvite ?? '';
        if (peerId) PartySystem.invitePeer(peerId);
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-mph-kick]').forEach((el) => {
      bindClick(el, () => {
        const peerId = el.dataset.mphKick ?? '';
        if (peerId) PartySystem.kickMember(peerId);
      });
    });
    const input = this.root.querySelector<HTMLInputElement>('[data-mph="input"]');
    if (input) {
      input.value = this.draftText;
      input.addEventListener('input', () => { this.draftText = input.value; });
      if (hadFocus) input.focus();
    }
    input?.addEventListener('keydown', (ev) => ev.stopPropagation());
    input?.addEventListener('keyup', (ev) => ev.stopPropagation());
    const form = this.root.querySelector<HTMLFormElement>('[data-mph="form"]');
    form?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const val = input?.value ?? '';
      if (val.trim()) MultiplayerClient.sendChat(val);
      this.draftText = '';
      if (input) input.value = '';
    });
  }

  destroy(): void {
    this.unsubState?.();
    this.unsubChat?.();
    this.unsubParty?.();
    this.root?.remove();
    this.root = undefined;
  }
}
