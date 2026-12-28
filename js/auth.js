import { APP_CONFIG } from './config.js';

// Quản lý đăng nhập Google:
// 1. Hỗ trợ Google Identity Services (OAuth 2.0 chính thức) khi có GOOGLE_CLIENT_ID.
// 2. Hỗ trợ Chế độ Hồ sơ Google cục bộ ngay lập tức (không cần cấu hình Google Cloud)
//    để người dùng thử nghiệm lưu thư viện phim + phụ đề theo tài khoản Gmail.

function decodeJwtPayload(token) {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  return JSON.parse(jsonPayload);
}

function makeInitialAvatar(name = 'G') {
  const letter = (name.trim()[0] || 'G').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5b942"/><stop offset="100%" stop-color="#e85d3f"/></linearGradient></defs><rect width="64" height="64" rx="32" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="#090b10">${letter}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export class AuthManager {
  constructor(onAuthChange) {
    this.onAuthChange = onAuthChange;
    this.user = this.loadSession();
    this.gisInitialized = false;
  }

  getClientId() {
    return (
      localStorage.getItem(APP_CONFIG.STORAGE_CLIENT_ID_KEY) ||
      APP_CONFIG.GOOGLE_CLIENT_ID ||
      ''
    ).trim();
  }

  setClientId(clientId) {
    const clean = (clientId || '').trim();
    if (clean) {
      localStorage.setItem(APP_CONFIG.STORAGE_CLIENT_ID_KEY, clean);
    } else {
      localStorage.removeItem(APP_CONFIG.STORAGE_CLIENT_ID_KEY);
    }
    this.gisInitialized = false;
  }

  loadSession() {
    try {
      const raw = localStorage.getItem(APP_CONFIG.STORAGE_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.id ? parsed : null;
    } catch {
      return null;
    }
  }

  saveSession(user) {
    this.user = user;
    if (user) {
      localStorage.setItem(APP_CONFIG.STORAGE_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(APP_CONFIG.STORAGE_SESSION_KEY);
    }
    this.onAuthChange?.(this.user);
  }

  getActiveUserId() {
    return this.user ? this.user.id : 'guest';
  }

  isSignedIn() {
    return Boolean(this.user);
  }

  signInLocalGoogle(name, email) {
    const normalizedEmail = email.trim().toLowerCase();
    const displayName = name.trim() || normalizedEmail.split('@')[0];
    const user = {
      id: `local_google_${normalizedEmail}`,
      name: displayName,
      email: normalizedEmail,
      picture: makeInitialAvatar(displayName),
      mode: 'local',
      signedInAt: Date.now(),
    };
    this.saveSession(user);
    return user;
  }

  handleGoogleCredentialResponse(response) {
    try {
      const payload = decodeJwtPayload(response.credential);
      const user = {
        id: `google_${payload.sub}`,
        name: payload.name || payload.email,
        email: payload.email,
        picture: payload.picture || makeInitialAvatar(payload.name),
        mode: 'google-oauth',
        signedInAt: Date.now(),
      };
      this.saveSession(user);
    } catch (err) {
      console.error('Google JWT decode failed:', err);
    }
  }

  renderGoogleButton(mountEl, statusPillEl) {
    const clientId = this.getClientId();
    mountEl.innerHTML = '';

    if (!clientId) {
      statusPillEl.textContent = 'Chưa gắn Client ID';
      statusPillEl.classList.remove('ok');
      return false;
    }

    if (!window.google?.accounts?.id) {
      statusPillEl.textContent = 'Đang tải Google SDK...';
      statusPillEl.classList.remove('ok');
      setTimeout(() => this.renderGoogleButton(mountEl, statusPillEl), 600);
      return false;
    }

    try {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (res) => this.handleGoogleCredentialResponse(res),
        auto_select: false,
      });
      window.google.accounts.id.renderButton(mountEl, {
        theme: 'filled_black',
        size: 'large',
        shape: 'rectangular',
        text: 'signin_with',
        locale: 'vi',
        width: 320,
      });
      this.gisInitialized = true;
      statusPillEl.textContent = 'OAuth 2.0 đã sẵn sàng';
      statusPillEl.classList.add('ok');
      return true;
    } catch (err) {
      console.error('GIS init error:', err);
      statusPillEl.textContent = 'Lỗi Client ID';
      statusPillEl.classList.remove('ok');
      return false;
    }
  }

  signOut() {
    if (window.google?.accounts?.id && this.user?.mode === 'google-oauth') {
      try {
        window.google.accounts.id.disableAutoSelect();
      } catch {
        // ignore
      }
    }
    this.saveSession(null);
  }
}
