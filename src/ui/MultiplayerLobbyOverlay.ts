import { AudioManager } from '../audio/AudioManager';
import { CloudAuthService } from '../core/CloudAuthService';
import { I18n } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { MultiplayerClient } from '../net/MultiplayerClient';
import {
  generateRoomCode,
  getDefaultMpWsUrl,
  normalizeRoomCode,
  type ActiveRoomRecord,
} from '../net/MultiplayerProtocol';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class MultiplayerLobbyOverlay {
  private root?: HTMLDivElement;
  private hostUrl = '';
  private roomName = '';
  private roomCode = '';
  private joinCode = '';
  private rooms: ActiveRoomRecord[] = [];
  private busy = false;
  private errorMsg = '';
  private infoMsg = '';

  constructor(
    private readonly getSelectedClass: () => string,
    private readonly onEnterGame: () => void,
    private readonly onClose: () => void,
  ) {}

  get isOpen(): boolean {
    return Boolean(this.root);
  }

  show(): void {
    this.hostUrl = this.hostUrl || getDefaultMpWsUrl();
    this.roomCode = this.roomCode || generateRoomCode();
    const u = CloudAuthService.getUser();
    this.roomName = this.roomName || (u ? `Phòng của ${u.displayName}` : 'Havenfall Co-op');
    this.errorMsg = '';
    this.infoMsg = '';
    if (!this.root) {
      this.root = document.createElement('div');
      this.root.style.cssText =
        'position:fixed;inset:0;z-index:8600;display:flex;align-items:center;justify-content:center;background:rgba(5,8,18,0.8);pointer-events:auto;';
      getUiLayer().appendChild(this.root);
    }
    this.render();
    void this.refreshRooms();
  }

  hide(): void {
    this.root?.remove();
    this.root = undefined;
    this.busy = false;
    this.onClose();
  }

  refreshIfOpen(): void {
    if (this.root) this.render();
  }

  destroy(): void {
    this.root?.remove();
    this.root = undefined;
  }

  private async refreshRooms(): Promise<void> {
    this.rooms = await MultiplayerClient.listActiveRooms();
    if (this.root) this.render();
  }

  private buildIdentity() {
    const u = CloudAuthService.getUser();
    return {
      userId: u?.id ?? '',
      displayName: u?.displayName ?? 'Guest',
      heroClass: this.getSelectedClass() || InventorySystem.heroClass || 'longsword',
      level: Math.max(1, InventorySystem.level || 1),
    };
  }

  private async handleConnect(code: string, isHost: boolean, roomName?: string, targetUrl?: string): Promise<void> {
    const vi = I18n.getLang() === 'vi';
    const wsUrl = (targetUrl ?? this.hostUrl).trim();
    const cleanCode = normalizeRoomCode(code);
    this.busy = true;
    this.errorMsg = '';
    this.infoMsg = vi ? `Đang kết nối ${wsUrl}...` : `Connecting to ${wsUrl}...`;
    this.render();

    const res = await MultiplayerClient.connect(wsUrl, cleanCode, this.buildIdentity(), {
      isHost,
      roomName,
    });
    this.busy = false;
    if (!res.ok) {
      this.infoMsg = '';
      this.errorMsg = res.error ?? (vi ? 'Kết nối thất bại.' : 'Connection failed.');
      this.render();
      return;
    }
    AudioManager.playUiClick();
    this.root?.remove();
    this.root = undefined;
    this.onEnterGame();
  }

  private render(): void {
    if (!this.root) return;
    const vi = I18n.getLang() === 'vi';
    const u = CloudAuthService.getUser();

    this.root.innerHTML = `
      <div class="as-card" style="width:min(540px,94vw);max-height:88vh;overflow-y:auto;padding:18px 20px;background:rgba(12,16,32,0.97);border:2px solid #38bdf8;box-shadow:0 16px 48px rgba(0,0,0,0.68);color:#f8fafc;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <div style="font-size:15px;font-weight:800;color:#7dd3fc;">🌐 ${vi ? 'MULTIPLAYER (HOST TRÊN LAPTOP)' : 'MULTIPLAYER (LAPTOP HOST)'}</div>
          <button type="button" class="as-btn" data-mp="close" style="padding:2px 8px;font-size:12px;">✕</button>
        </div>
        <div style="font-size:11px;color:#cbd5e1;line-height:1.45;margin-bottom:10px;">
          ${vi
            ? 'Chạy host trên laptop: <code style="color:#fde68a">npm run host:mp</code> (cổng 3001). Dùng LAN (<code style="color:#93c5fd">ws://192.168.1.3:3001</code>) hoặc Tailscale (<code style="color:#93c5fd">ws://100.88.126.65:3001</code>) để bạn bè cùng vào!'
            : 'Start laptop host with <code style="color:#fde68a">npm run host:mp</code> (port 3001). Share your LAN or Tailscale <code style="color:#93c5fd">ws://IP:3001</code> URL.'}
        </div>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:11px;color:#fde68a;margin-bottom:10px;">
          ${vi ? 'Địa chỉ Host WebSocket (Laptop Server)' : 'Host WebSocket URL'}
          <input data-mp-in="url" type="text" value="${escHtml(this.hostUrl)}" placeholder="ws://127.0.0.1:3001"
            style="padding:7px 9px;background:#090d1a;border:1px solid #475569;color:#f8fafc;font-family:monospace;font-size:12.5px;" />
        </label>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <div style="padding:10px;background:rgba(15,23,42,0.85);border:1px solid #475569;">
            <div style="font-size:11.5px;font-weight:800;color:#fde68a;margin-bottom:6px;">${vi ? '🏠 TẠO PHÒNG (HOST)' : '🏠 HOST ROOM'}</div>
            <input data-mp-in="rname" type="text" maxlength="48" value="${escHtml(this.roomName)}" placeholder="${vi ? 'Tên phòng' : 'Room name'}"
              style="width:100%;box-sizing:border-box;padding:5px 7px;margin-bottom:6px;background:#090d1a;border:1px solid #475569;color:#f8fafc;font-size:12px;" />
            <input data-mp-in="rcode" type="text" maxlength="24" value="${escHtml(this.roomCode)}" placeholder="SPIRE-XXXX"
              style="width:100%;box-sizing:border-box;padding:5px 7px;margin-bottom:8px;background:#090d1a;border:1px solid #475569;color:#7dd3fc;font-family:monospace;font-size:12px;" />
            <button type="button" class="as-btn gold" data-mp="host" ${this.busy ? 'disabled' : ''} style="width:100%;font-size:12px;">${vi ? 'MỞ PHÒNG & VÀO GAME' : 'CREATE & ENTER'}</button>
          </div>

          <div style="padding:10px;background:rgba(15,23,42,0.85);border:1px solid #475569;">
            <div style="font-size:11.5px;font-weight:800;color:#7dd3fc;margin-bottom:6px;">${vi ? '🚪 THAM GIA BẰNG MÃ' : '🚪 JOIN BY CODE'}</div>
            <input data-mp-in="jcode" type="text" maxlength="24" value="${escHtml(this.joinCode)}" placeholder="SPIRE-XXXX"
              style="width:100%;box-sizing:border-box;padding:5px 7px;margin-bottom:8px;background:#090d1a;border:1px solid #475569;color:#7dd3fc;font-family:monospace;font-size:12px;" />
            <button type="button" class="as-btn" data-mp="join" ${this.busy ? 'disabled' : ''} style="width:100%;font-size:12px;">${vi ? 'VÀO PHÒNG NGAY' : 'JOIN ROOM'}</button>
            <div style="font-size:10px;color:#94a3b8;margin-top:6px;">${u ? `☁ ${escHtml(u.displayName)}` : (vi ? 'Chơi khách vẫn vào phòng LAN được' : 'Guests can join LAN rooms')}</div>
          </div>
        </div>

        ${this.errorMsg ? `<div style="padding:6px 8px;margin-bottom:8px;background:rgba(127,29,29,0.55);border:1px solid #f87171;color:#fecaca;font-size:11.5px;">${escHtml(this.errorMsg)}</div>` : ''}
        ${this.infoMsg ? `<div style="padding:6px 8px;margin-bottom:8px;background:rgba(14,116,144,0.45);border:1px solid #38bdf8;color:#e0f2fe;font-size:11.5px;">${escHtml(this.infoMsg)}</div>` : ''}

        <div style="border-top:1px solid #334155;padding-top:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:11.5px;font-weight:800;color:#cbd5e1;">${vi ? '📡 PHÒNG ĐANG MỞ (SUPABASE)' : '📡 ACTIVE ROOMS (SUPABASE)'}</span>
            <button type="button" class="as-btn" data-mp="refresh" style="font-size:10.5px;padding:2px 7px;">↻ ${vi ? 'LÀM MỚI' : 'REFRESH'}</button>
          </div>
          ${!u
            ? `<div style="font-size:11px;color:#94a3b8;">${vi ? 'Đăng nhập để xem & đăng phòng lên danh sách Supabase.' : 'Sign in to list and publish rooms on Supabase.'}</div>`
            : this.rooms.length === 0
              ? `<div style="font-size:11px;color:#94a3b8;">${vi ? 'Chưa có phòng nào đang hoạt động.' : 'No active rooms right now.'}</div>`
              : this.rooms.map((r) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;margin-bottom:4px;background:rgba(30,41,59,0.7);border:1px solid #475569;font-size:11.5px;">
                  <div>
                    <strong style="color:#fde68a">${escHtml(r.room_name)}</strong>
                    <span style="color:#7dd3fc;font-family:monospace"> (${escHtml(r.room_code)})</span>
                    <div style="font-size:10px;color:#94a3b8">${escHtml(r.host_name)} · ${r.player_count}/${r.max_players} · ${escHtml(r.ws_url)}</div>
                  </div>
                  <button type="button" class="as-btn gold" data-mp-join-url="${escHtml(r.ws_url)}" data-mp-join-code="${escHtml(r.room_code)}" style="font-size:11px;padding:3px 8px;">${vi ? 'VÀO' : 'JOIN'}</button>
                </div>`).join('')}
        </div>
      </div>`;

    const syncInputs = (): void => {
      this.hostUrl = this.root?.querySelector<HTMLInputElement>('[data-mp-in="url"]')?.value ?? this.hostUrl;
      this.roomName = this.root?.querySelector<HTMLInputElement>('[data-mp-in="rname"]')?.value ?? this.roomName;
      this.roomCode = this.root?.querySelector<HTMLInputElement>('[data-mp-in="rcode"]')?.value ?? this.roomCode;
      this.joinCode = this.root?.querySelector<HTMLInputElement>('[data-mp-in="jcode"]')?.value ?? this.joinCode;
    };

    this.root.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', syncInputs));
    bindClick(this.root.querySelector('[data-mp="close"]'), () => this.hide());
    bindClick(this.root.querySelector('[data-mp="refresh"]'), () => { void this.refreshRooms(); });
    bindClick(this.root.querySelector('[data-mp="host"]'), () => {
      syncInputs();
      void this.handleConnect(this.roomCode, true, this.roomName);
    });
    bindClick(this.root.querySelector('[data-mp="join"]'), () => {
      syncInputs();
      void this.handleConnect(this.joinCode, false);
    });
    this.root.querySelectorAll<HTMLElement>('[data-mp-join-code]').forEach((el) => {
      bindClick(el, () => {
        const c = el.dataset.mpJoinCode ?? '';
        const uUrl = el.dataset.mpJoinUrl ?? this.hostUrl;
        void this.handleConnect(c, false, undefined, uUrl);
      });
    });
  }
}
