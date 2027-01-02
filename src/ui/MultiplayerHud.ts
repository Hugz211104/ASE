import { I18n } from '../core/I18n';
import { MultiplayerClient } from '../net/MultiplayerClient';
import { bindClick, escHtml, getUiLayer } from './UiDom';

function formatPeerZone(zone: string, floor: number, vi: boolean): string {
  if (zone === 'TOWN') {
    if (floor === 99) return vi ? 'Hội quán' : 'Guild Hall';
    return vi ? 'Thị trấn' : 'Town';
  }
  if (zone === 'BOSS_ARENA') return vi ? `Đấu trường T${floor}` : `Arena F${floor}`;
  return vi ? `Đồng cỏ T${floor}` : `Field F${floor}`;
}

/** Lightweight in-game multiplayer badge & mini chat panel shown only when connected to a room. */
export class MultiplayerHud {
  private root?: HTMLDivElement;
  private chatOpen = false;
  private lastSig = '';
  private draftText = '';
  private unsubState?: () => void;
  private unsubChat?: () => void;

  constructor() {
    this.unsubState = MultiplayerClient.onStateChange(() => this.syncIfChanged());
    this.unsubChat = MultiplayerClient.onChat(() => this.render());
    this.render();
  }

  private peerZoneSig(): string {
    return MultiplayerClient.getPeers()
      .map((p) => `${p.peerId}:${p.displayName}:${p.zone}:${p.floor}`)
      .sort()
      .join(',');
  }

  private syncIfChanged(): void {
    const zonePart = this.chatOpen ? this.peerZoneSig() : '';
    const sig = `${MultiplayerClient.isConnected()}|${MultiplayerClient.getRoomCode()}|${MultiplayerClient.getPlayerCount()}|${zonePart}`;
    if (sig === this.lastSig) return;
    this.lastSig = sig;
    this.render();
  }

  private render(): void {
    if (!MultiplayerClient.isConnected()) {
      this.lastSig = 'off';
      this.root?.remove();
      this.root = undefined;
      return;
    }
    const zonePart = this.chatOpen ? this.peerZoneSig() : '';
    this.lastSig = `true|${MultiplayerClient.getRoomCode()}|${MultiplayerClient.getPlayerCount()}|${zonePart}`;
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
    const peers = MultiplayerClient.getPeers();
    const peerTooltip = peers.map((p) => `${p.displayName} (${formatPeerZone(p.zone, p.floor, vi)})`).join(' • ');
    const msgs = MultiplayerClient.getChatLog().slice(-10);

    this.root.innerHTML = `
      <div title="${escHtml(peerTooltip)}" style="display:flex;align-items:center;gap:5px;padding:3px 8px;background:rgba(10,16,32,0.92);border:1px solid #38bdf8;font-family:monospace;font-size:11px;color:#e0f2fe;flex-wrap:wrap;justify-content:center;max-width:94vw;">
        <span>${icon} <strong style="color:#fde68a">${escHtml(roomCode)}</strong> · ${count} ${vi ? 'người' : 'players'}</span>
        <button type="button" data-mph="copy" title="Copy mã phòng" style="background:#1e293b;color:#fde68a;border:1px solid #475569;padding:1px 5px;font-size:10px;cursor:pointer;">📋</button>
        <button type="button" data-mph="chat" style="background:#1e293b;color:#7dd3fc;border:1px solid #475569;padding:1px 6px;font-size:10px;cursor:pointer;">💬 ${this.chatOpen ? (vi ? 'ẨN' : 'HIDE') : 'CHAT'}</button>
        <button type="button" data-mph="leave" style="background:#450a0a;color:#fecaca;border:1px solid #f87171;padding:1px 6px;font-size:10px;cursor:pointer;">✕ ${vi ? 'RỜI' : 'LEAVE'}</button>
      </div>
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

    bindClick(this.root.querySelector('[data-mph="copy"]'), () => {
      try { void navigator.clipboard.writeText(roomCode); } catch { /* ignore */ }
    });
    bindClick(this.root.querySelector('[data-mph="chat"]'), () => {
      this.chatOpen = !this.chatOpen;
      this.render();
      if (this.chatOpen) {
        this.root?.querySelector<HTMLInputElement>('[data-mph="input"]')?.focus();
      }
    });
    bindClick(this.root.querySelector('[data-mph="leave"]'), () => {
      MultiplayerClient.disconnect();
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
    this.root?.remove();
    this.root = undefined;
  }
}
