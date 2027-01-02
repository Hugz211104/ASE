import { AudioManager } from '../audio/AudioManager';
import { CloudAuthService } from '../core/CloudAuthService';
import { I18n } from '../core/I18n';
import { getRememberLogin, getSavedEmail, setRememberLogin, setSavedEmail } from '../core/SupabaseClient';
import { bindClick, escHtml, getUiLayer } from './UiDom';

type AuthTab = 'signin' | 'signup';

export class AuthModalOverlay {
  private root?: HTMLDivElement;
  private tab: AuthTab = 'signin';
  private busy = false;
  private errorMsg = '';
  private infoMsg = '';
  private emailVal = '';
  private nameVal = '';
  private rememberMe = true;

  constructor(private readonly onClose: () => void) {}

  get isOpen(): boolean {
    return Boolean(this.root);
  }

  show(initialTab: AuthTab = 'signin'): void {
    this.tab = initialTab;
    this.errorMsg = '';
    this.infoMsg = '';
    this.busy = false;
    this.rememberMe = getRememberLogin();
    if (!this.emailVal) this.emailVal = getSavedEmail();
    if (!this.root) {
      this.root = document.createElement('div');
      this.root.style.cssText =
        'position:fixed;inset:0;z-index:8500;display:flex;align-items:center;justify-content:center;background:rgba(5,8,18,0.78);pointer-events:auto;';
      getUiLayer().appendChild(this.root);
    }
    this.render();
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

  private render(): void {
    if (!this.root) return;
    const vi = I18n.getLang() === 'vi';
    const isSignUp = this.tab === 'signup';
    const title = vi ? 'TÀI KHOẢN AETHER SPIRE (CLOUD)' : 'AETHER SPIRE ACCOUNT (CLOUD)';
    const tabIn = vi ? 'ĐĂNG NHẬP' : 'SIGN IN';
    const tabUp = vi ? 'ĐĂNG KÝ' : 'SIGN UP';
    const lblEmail = vi ? 'Email' : 'Email';
    const lblPass = vi ? 'Mật khẩu (tối thiểu 6 ký tự)' : 'Password (min 6 chars)';
    const lblName = vi ? 'Tên hiển thị trong game' : 'In-game Display Name';
    const submitLabel = this.busy
      ? (vi ? 'ĐANG XỬ LÝ...' : 'PROCESSING...')
      : (isSignUp ? tabUp : tabIn);
    const guestLabel = vi ? 'CHƠI KHÁCH (LOCAL)' : 'CONTINUE AS GUEST';
    const desc = vi
      ? 'Đăng nhập để đồng bộ nhân vật, trang bị và tiến trình tầng lên Supabase.'
      : 'Sign in to sync your hero, gear, and tower progress to Supabase.';

    this.root.innerHTML = `
      <div class="as-card" style="width:min(400px,92vw);padding:18px 20px;background:rgba(14,10,28,0.97);border:2px solid #d4a64a;box-shadow:0 16px 48px rgba(0,0,0,0.65);color:#f8eed8;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <div style="font-size:14px;font-weight:800;color:#fde68a;letter-spacing:0.6px;">☁ ${escHtml(title)}</div>
          <button type="button" class="as-btn" data-auth="close" style="padding:2px 8px;font-size:12px;">✕</button>
        </div>
        <div style="font-size:11.5px;color:#cbd5e1;margin-bottom:12px;line-height:1.4;">${escHtml(desc)}</div>
        <div style="display:flex;gap:6px;margin-bottom:12px;">
          <button type="button" class="as-btn ${!isSignUp ? 'gold' : ''}" data-auth="tab-in" style="flex:1;font-size:12px;">${escHtml(tabIn)}</button>
          <button type="button" class="as-btn ${isSignUp ? 'gold' : ''}" data-auth="tab-up" style="flex:1;font-size:12px;">${escHtml(tabUp)}</button>
        </div>
        <form data-auth="form" style="display:flex;flex-direction:column;gap:9px;">
          ${isSignUp ? `
            <label style="display:flex;flex-direction:column;gap:4px;font-size:11px;color:#fde68a;">
              ${escHtml(lblName)}
              <input name="displayName" type="text" maxlength="40" value="${escHtml(this.nameVal)}" placeholder="Kirito / Lyra"
                style="padding:7px 9px;background:#0b0f1e;border:1px solid #64748b;color:#f8fafc;font-family:inherit;font-size:13px;" />
            </label>` : ''}
          <label style="display:flex;flex-direction:column;gap:4px;font-size:11px;color:#fde68a;">
            ${escHtml(lblEmail)}
            <input name="email" type="email" required autocomplete="email" value="${escHtml(this.emailVal)}" placeholder="you@example.com"
              style="padding:7px 9px;background:#0b0f1e;border:1px solid #64748b;color:#f8fafc;font-family:inherit;font-size:13px;" />
          </label>
          <label style="display:flex;flex-direction:column;gap:4px;font-size:11px;color:#fde68a;">
            ${escHtml(lblPass)}
            <input name="password" type="password" required minlength="6" autocomplete="${isSignUp ? 'new-password' : 'current-password'}" placeholder="••••••"
              style="padding:7px 9px;background:#0b0f1e;border:1px solid #64748b;color:#f8fafc;font-family:inherit;font-size:13px;" />
          </label>
          <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:#cbd5e1;cursor:pointer;margin-top:2px;">
            <input name="rememberMe" type="checkbox" ${this.rememberMe ? 'checked' : ''} style="accent-color:#facc15;cursor:pointer;" />
            <span>${vi ? 'Ghi nhớ đăng nhập trên thiết bị này' : 'Remember login on this device'}</span>
          </label>
          ${this.errorMsg ? `<div style="padding:6px 8px;background:rgba(127,29,29,0.55);border:1px solid #f87171;color:#fecaca;font-size:11.5px;">${escHtml(this.errorMsg)}</div>` : ''}
          ${this.infoMsg ? `<div style="padding:6px 8px;background:rgba(6,78,59,0.55);border:1px solid #34d399;color:#a7f3d0;font-size:11.5px;">${escHtml(this.infoMsg)}</div>` : ''}
          <button type="submit" class="as-btn gold" ${this.busy ? 'disabled' : ''} style="margin-top:4px;font-size:13px;padding:8px;">${escHtml(submitLabel)}</button>
          <button type="button" class="as-btn" data-auth="guest" style="font-size:11.5px;">${escHtml(guestLabel)}</button>
        </form>
      </div>`;

    bindClick(this.root.querySelector('[data-auth="close"]'), () => this.hide());
    bindClick(this.root.querySelector('[data-auth="guest"]'), () => this.hide());
    bindClick(this.root.querySelector('[data-auth="tab-in"]'), () => {
      AudioManager.playUiClick();
      this.tab = 'signin';
      this.errorMsg = '';
      this.infoMsg = '';
      this.render();
    });
    bindClick(this.root.querySelector('[data-auth="tab-up"]'), () => {
      AudioManager.playUiClick();
      this.tab = 'signup';
      this.errorMsg = '';
      this.infoMsg = '';
      this.render();
    });

    const form = this.root.querySelector<HTMLFormElement>('[data-auth="form"]');
    form?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (this.busy) return;
      const fd = new FormData(form);
      const email = String(fd.get('email') ?? '').trim();
      const password = String(fd.get('password') ?? '');
      const displayName = String(fd.get('displayName') ?? '').trim();
      const remember = fd.get('rememberMe') !== null;
      this.emailVal = email;
      this.nameVal = displayName;
      this.rememberMe = remember;
      setRememberLogin(remember);
      void this.handleSubmit(email, password, displayName);
    });
  }

  private async handleSubmit(email: string, password: string, displayName: string): Promise<void> {
    const vi = I18n.getLang() === 'vi';
    this.busy = true;
    this.errorMsg = '';
    this.infoMsg = '';
    this.render();

    const res = this.tab === 'signin'
      ? await CloudAuthService.signIn(email, password)
      : await CloudAuthService.signUp(email, password, displayName);

    this.busy = false;
    if (!res.ok) {
      this.errorMsg = res.error ?? (vi ? 'Thao tác thất bại.' : 'Action failed.');
      this.render();
      return;
    }
    if (res.needsEmailConfirmation) {
      setSavedEmail(email);
      this.infoMsg = vi
        ? 'Đăng ký thành công! Vui lòng mở email để xác nhận tài khoản rồi đăng nhập.'
        : 'Account created! Please check your email to confirm, then sign in.';
      this.render();
      return;
    }
    setSavedEmail(email);
    AudioManager.playUiClick();
    this.hide();
  }
}
