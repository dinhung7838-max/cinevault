import { APP_CONFIG, DEMO_MOVIES, LEGAL_DOCS } from './config.js';
import { StorageService } from './storage.js';
import { SubtitleRenderer, readSubtitleFile } from './subtitles.js';
import { AuthManager } from './auth.js';
import { CinemaPlayer, analyzeVideoUrl, extractTitleFromUrl, formatTime, isSafeMediaUrl } from './player.js';

// ================= APPLICATION STATE =================
const state = {
  savedMovies: [],       // Movies saved in IndexedDB for current user
  stagedSubtitles: [],   // Subtitle files staged in Paste form before playing
  currentMovie: null,    // Currently playing movie object
  primarySubId: null,
  secondarySubId: null,
  dualSubSwapped: false,
  subStyle: { ...APP_CONFIG.DEFAULT_SUB_STYLE },
  activeView: 'watch',   // 'watch' | 'library' | 'favorites' | 'history'
  activeFilter: 'all',   // 'all' | 'has-sub' | 'favorites' | 'hls' | 'demos'
  searchQuery: '',
  categoryFilter: 'all',
  sortBy: 'recent',
  localBlobUrl: null,
};

// ================= DOM REFERENCES =================
const els = {
  // Header & Auth
  navLinks: document.querySelectorAll('.nav-link'),
  navLibraryCount: document.getElementById('nav-library-count'),
  btnOpenQuickPaste: document.getElementById('btn-open-quick-paste'),
  btnShortcutsHelp: document.getElementById('btn-shortcuts-help'),
  btnGoogleSignin: document.getElementById('btn-google-signin'),
  userMenu: document.getElementById('user-menu'),
  btnUserDropdown: document.getElementById('btn-user-dropdown'),
  userDropdown: document.getElementById('user-dropdown'),
  userAvatar: document.getElementById('user-avatar'),
  userName: document.getElementById('user-name'),
  userModeBadge: document.getElementById('user-mode-badge'),
  dropdownUserName: document.getElementById('dropdown-user-name'),
  dropdownUserEmail: document.getElementById('dropdown-user-email'),
  btnExportBackup: document.getElementById('btn-export-backup'),
  btnImportBackup: document.getElementById('btn-import-backup'),
  inputImportBackup: document.getElementById('input-import-backup'),
  btnOauthSettings: document.getElementById('btn-oauth-settings'),
  btnSignout: document.getElementById('btn-signout'),

  // Player & Info Bar
  playerShell: document.getElementById('player-shell'),
  dropOverlay: document.getElementById('drop-overlay'),
  btnEmptyPaste: document.getElementById('btn-empty-paste'),
  btnPlayDemo: document.getElementById('btn-play-demo'),
  inputLocalVideo: document.getElementById('input-local-video'),
  btnOpenCorsHelp: document.getElementById('btn-open-cors-help'),
  btnSubSettings: document.getElementById('btn-sub-settings'),

  currentMovieTitle: document.getElementById('current-movie-title'),
  currentMovieCategory: document.getElementById('current-movie-category'),
  currentMovieSavedBadge: document.getElementById('current-movie-saved-badge'),
  currentMovieUrl: document.getElementById('current-movie-url'),
  btnSaveCurrent: document.getElementById('btn-save-current'),
  btnSaveCurrentText: document.getElementById('btn-save-current-text'),
  btnFavCurrent: document.getElementById('btn-fav-current'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  btnOpenOriginalUrl: document.getElementById('btn-open-original-url'),

  // Player Dual Subtitle Popover Controls
  chkDualEnabled: document.getElementById('chk-dual-enabled'),
  selectPlayerSub1: document.getElementById('select-player-sub-1'),
  selectPlayerSub2: document.getElementById('select-player-sub-2'),
  btnSwapDualSub: document.getElementById('btn-swap-dual-sub'),
  dualPillPrimary: document.getElementById('dual-pill-primary'),
  dualPillSecondary: document.getElementById('dual-pill-secondary'),
  btnPanelSwapDual: document.getElementById('btn-panel-swap-dual'),

  // Studio Panel
  panelTabs: document.querySelectorAll('.panel-tab'),
  panelPaste: document.getElementById('panel-paste'),
  panelSubtitles: document.getElementById('panel-subtitles'),
  panelQueue: document.getElementById('panel-queue'),
  subCountTab: document.getElementById('sub-count-tab'),

  pasteForm: document.getElementById('paste-movie-form'),
  inputMovieUrl: document.getElementById('input-movie-url'),
  urlDetectedType: document.getElementById('url-detected-type'),
  inputMovieTitle: document.getElementById('input-movie-title'),
  inputMovieCategory: document.getElementById('input-movie-category'),
  inputMoviePoster: document.getElementById('input-movie-poster'),
  subUploadZone: document.getElementById('sub-upload-zone'),
  inputSubFiles: document.getElementById('input-sub-files'),
  inputSubFile1: document.getElementById('input-sub-file-1'),
  inputSubFile2: document.getElementById('input-sub-file-2'),
  subSlot1Label: document.getElementById('sub-slot-1-label'),
  subSlot2Label: document.getElementById('sub-slot-2-label'),
  stagedSubList: document.getElementById('staged-sub-list'),
  chkAutoSave: document.getElementById('chk-auto-save'),

  syncBanner: document.getElementById('sync-banner'),
  syncBannerTitle: document.getElementById('sync-banner-title'),
  syncBannerDesc: document.getElementById('sync-banner-desc'),
  btnBannerSignin: document.getElementById('btn-banner-signin'),

  // Subtitles Manager Tab
  inputSubAddLive: document.getElementById('input-sub-add-live'),
  subDelayValue: document.getElementById('sub-delay-value'),
  activeSubList: document.getElementById('active-sub-list'),
  btnOpenSubStyle: document.getElementById('btn-open-sub-style'),

  // Queue Tab
  chkAutoplayNext: document.getElementById('chk-autoplay-next'),
  queueList: document.getElementById('queue-list'),

  // Library & Continue Watching
  sectionContinue: document.getElementById('section-continue'),
  continueGrid: document.getElementById('continue-grid'),
  sectionLibrary: document.getElementById('section-library'),
  libraryHeading: document.getElementById('library-heading'),
  librarySubtitle: document.getElementById('library-subtitle'),
  inputSearchLibrary: document.getElementById('input-search-library'),
  selectFilterCategory: document.getElementById('select-filter-category'),
  selectSortLibrary: document.getElementById('select-sort-library'),
  filterPills: document.querySelectorAll('#filter-pills .pill'),
  movieGrid: document.getElementById('movie-grid'),

  // Modals
  dialogAuth: document.getElementById('dialog-auth'),
  gisButtonMount: document.getElementById('gis-button-mount'),
  gisStatusPill: document.getElementById('gis-status-pill'),
  currentOriginCode: document.getElementById('current-origin-code'),
  inputGoogleClientId: document.getElementById('input-google-client-id'),
  btnSaveClientId: document.getElementById('btn-save-client-id'),
  formLocalGoogle: document.getElementById('form-local-google'),
  inputDemoName: document.getElementById('input-demo-name'),
  inputDemoEmail: document.getElementById('input-demo-email'),

  dialogSubSettings: document.getElementById('dialog-sub-settings'),
  subPreviewText: document.getElementById('sub-preview-text'),
  subOptSize: document.getElementById('sub-opt-size'),
  subSizeVal: document.getElementById('sub-size-val'),
  subOptBottom: document.getElementById('sub-opt-bottom'),
  subBottomVal: document.getElementById('sub-bottom-val'),
  subOptColor: document.getElementById('sub-opt-color'),
  subOptBg: document.getElementById('sub-opt-bg'),
  btnResetSubStyle: document.getElementById('btn-reset-sub-style'),

  dialogShortcuts: document.getElementById('dialog-shortcuts'),
  dialogLegal: document.getElementById('dialog-legal'),
  legalModalTitle: document.getElementById('legal-modal-title'),
  legalModalBody: document.getElementById('legal-modal-body'),

  dialogEditMovie: document.getElementById('dialog-edit-movie'),
  formEditMovie: document.getElementById('form-edit-movie'),
  editMovieId: document.getElementById('edit-movie-id'),
  editMovieTitle: document.getElementById('edit-movie-title'),
  editMovieUrl: document.getElementById('edit-movie-url'),
  editMovieCategory: document.getElementById('edit-movie-category'),
  editMoviePoster: document.getElementById('edit-movie-poster'),

  toastRegion: document.getElementById('toast-region'),
};

// ================= CORE INSTANCES =================
const subtitleRenderer = new SubtitleRenderer(
  document.getElementById('subtitle-primary'),
  document.getElementById('subtitle-secondary')
);

const player = new CinemaPlayer(subtitleRenderer, {
  onToast: (msg, type) => showToast(msg, type),
  onProgress: (cur, dur) => handlePlaybackProgress(cur, dur),
  onEnded: () => handlePlaybackEnded(),
  onOpenShortcuts: () => openModal(els.dialogShortcuts),
  onSubDelayDelta: (delta) => adjustSubtitleDelay(delta),
  onSubEnabledChange: (enabled) => {
    if (els.chkDualEnabled) els.chkDualEnabled.checked = enabled;
  },
});

const auth = new AuthManager(async (user) => {
  updateAuthUI(user);
  await loadUserData();
  if (user) {
    closeModal(els.dialogAuth);
    showToast(`Đã đăng nhập với ${user.email}`, 'success');
  }
});

// ================= TOAST & MODAL HELPERS =================
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  els.toastRegion.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s';
    setTimeout(() => toast.remove(), 260);
  }, 3600);
}

function openModal(dialog) {
  if (!dialog.open) dialog.showModal();
}

function closeModal(dialog) {
  if (dialog.open) dialog.close();
}

function setupModals() {
  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(dialog));
    });
    // Light dismiss on backdrop click
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeModal(dialog);
    });
  });
}

function openLegalModal(docKey) {
  const doc = LEGAL_DOCS[docKey];
  if (!doc) return;
  els.legalModalTitle.textContent = doc.title;
  els.legalModalBody.innerHTML = doc.html; // static trusted docs from config.js
  openModal(els.dialogLegal);
}

// ================= AUTH UI & OAUTH =================
function updateAuthUI(user) {
  if (user) {
    els.btnGoogleSignin.classList.add('hidden');
    els.userMenu.classList.remove('hidden');
    els.userAvatar.src = user.picture || '';
    els.userAvatar.alt = user.name || 'Avatar';
    els.userName.textContent = user.name || user.email;
    els.userModeBadge.textContent = user.mode === 'google-oauth' ? 'Google OAuth' : 'Google (Local)';
    els.dropdownUserName.textContent = user.name;
    els.dropdownUserEmail.textContent = user.email;

    els.syncBanner.classList.add('is-signed-in');
    els.syncBannerTitle.textContent = `Đang đồng bộ: ${user.email}`;
    els.syncBannerDesc.textContent = 'Mọi link phim, tệp phụ đề và tiến độ xem được tự động lưu vào tài khoản này.';
    els.btnBannerSignin.classList.add('hidden');
  } else {
    els.btnGoogleSignin.classList.remove('hidden');
    els.userMenu.classList.add('hidden');
    els.userDropdown.classList.add('hidden');

    els.syncBanner.classList.remove('is-signed-in');
    els.syncBannerTitle.textContent = 'Lưu vĩnh viễn kho phim & phụ đề';
    els.syncBannerDesc.textContent = 'Đăng nhập Google để tự động lưu mọi link phim, tệp phụ đề và tiến độ xem.';
    els.btnBannerSignin.classList.remove('hidden');
  }
}

function openAuthDialog(expandOauthSetup = false) {
  els.currentOriginCode.textContent = window.location.origin;
  els.inputGoogleClientId.value = auth.getClientId();
  auth.renderGoogleButton(els.gisButtonMount, els.gisStatusPill);
  const details = document.getElementById('oauth-setup-details');
  if (details) details.open = expandOauthSetup || !auth.getClientId();
  openModal(els.dialogAuth);
}

// ================= DATA LOADING & PERSISTENCE =================
async function loadUserData() {
  const userId = auth.getActiveUserId();
  try {
    state.savedMovies = await StorageService.getMoviesByUser(userId);
    const savedSettings = await StorageService.getSettings(userId);
    if (savedSettings?.subStyle) {
      state.subStyle = { ...APP_CONFIG.DEFAULT_SUB_STYLE, ...savedSettings.subStyle };
    } else {
      state.subStyle = { ...APP_CONFIG.DEFAULT_SUB_STYLE };
    }
    applySubStyleUI();
  } catch (err) {
    console.error('Load IndexedDB error:', err);
    state.savedMovies = [];
  }

  // Refresh saved status of currently playing movie
  if (state.currentMovie && !state.currentMovie.isLocalFile) {
    const match = state.savedMovies.find((m) => m.url === state.currentMovie.url);
    if (match) {
      state.currentMovie = { ...match };
    } else {
      state.currentMovie.savedInAccount = false;
    }
    updateNowPlayingBar();
  }

  renderAllCollections();
}

async function persistCurrentMovie(silent = false) {
  const movie = state.currentMovie;
  if (!movie) return null;

  if (movie.isLocalFile) {
    if (!silent) {
      showToast('Video mở từ máy tính không có link cố định để lưu lâu dài — hãy dán URL trực tuyến để lưu.', 'info');
    }
    return null;
  }

  if (!auth.isSignedIn()) {
    if (!silent) {
      showToast('Vui lòng đăng nhập Google để lưu phim và phụ đề vào tài khoản của bạn.', 'info');
      openAuthDialog(false);
    }
    return null;
  }

  const userId = auth.getActiveUserId();
  const existing = state.savedMovies.find((m) => m.id === movie.id || m.url === movie.url);
  const record = await StorageService.saveMovie(userId, {
    ...movie,
    id: existing ? existing.id : StorageService.generateId('mv'),
    isDemo: false,
    subDelay: subtitleRenderer.delay,
    progress: player.video.currentTime || movie.progress || 0,
    duration: Number.isFinite(player.video.duration) ? player.video.duration : movie.duration || 0,
  });

  state.currentMovie = { ...record, savedInAccount: true };
  state.savedMovies = await StorageService.getMoviesByUser(userId);
  updateNowPlayingBar();
  renderAllCollections();

  if (!silent) {
    showToast(`Đã lưu "${record.title}" (${record.subtitles.length} phụ đề) vào tài khoản!`, 'success');
  }
  return record;
}

async function handlePlaybackProgress(cur, dur) {
  if (!state.currentMovie || !auth.isSignedIn()) return;
  const saved = state.savedMovies.find((m) => m.id === state.currentMovie.id);
  if (!saved) return;

  const updated = await StorageService.updateMovieProgress(auth.getActiveUserId(), saved.id, cur, dur);
  if (updated) {
    const idx = state.savedMovies.findIndex((m) => m.id === saved.id);
    if (idx !== -1) state.savedMovies[idx] = updated;
    renderContinueWatching();
  }
}

function handlePlaybackEnded() {
  if (!els.chkAutoplayNext.checked) return;
  const queue = getCombinedQueue();
  if (!state.currentMovie || queue.length < 2) return;
  const idx = queue.findIndex((m) => m.url === state.currentMovie.url);
  const next = queue[(idx + 1) % queue.length];
  if (next && next.url !== state.currentMovie.url) {
    showToast(`Tự động chuyển sang: ${next.title}`, 'info');
    playMovieObject(next);
  }
}

// ================= PLAYBACK & SUBTITLE FLOW =================
function playMovieObject(movieObj, autoSaveRequested = false) {
  if (!movieObj?.url) return;

  // Check if this movie already exists in user's saved library (merge subtitles!)
  const existingSaved = !movieObj.isLocalFile
    ? state.savedMovies.find((m) => m.url === movieObj.url)
    : null;

  const mergedSubs = mergeSubtitles(existingSaved?.subtitles || [], movieObj.subtitles || []);
  const activeMovie = {
    ...(existingSaved || {}),
    ...movieObj,
    id: existingSaved ? existingSaved.id : movieObj.id || StorageService.generateId('tmp'),
    subtitles: mergedSubs,
    subDelay: typeof movieObj.subDelay === 'number' ? movieObj.subDelay : existingSaved?.subDelay || 0,
    savedInAccount: Boolean(existingSaved),
  };

  state.currentMovie = activeMovie;

  const info = player.loadSource(activeMovie.url, {
    title: activeMovie.title,
    startAt: activeMovie.progress || 0,
  });
  if (!info) return;

  activeMovie.format = info.badge || activeMovie.format || 'MP4';

  // Auto-enable Dual Subtitles whenever 2+ subtitle tracks exist!
  // Prefer Vietnamese as Primary (Dòng 1) and another language (e.g. English) as Secondary (Dòng 2).
  if (mergedSubs.length >= 2) {
    const viTrack = mergedSubs.find((s) => s.lang === 'vi' || /việt|vie|vn/i.test(`${s.label} ${s.name}`));
    const primary = viTrack || mergedSubs[0];
    const secondary = mergedSubs.find((s) => s.id !== primary.id) || null;
    state.primarySubId = primary.id;
    state.secondarySubId = secondary ? secondary.id : null;
  } else {
    state.primarySubId = mergedSubs[0]?.id || null;
    state.secondarySubId = null;
  }

  subtitleRenderer.setDelay(activeMovie.subDelay || 0);
  subtitleRenderer.setSwapped(state.dualSubSwapped);
  syncActiveSubtitleTracks();
  updateSubDelayUI();
  updateNowPlayingBar();
  renderActiveSubtitlesList();
  renderQueue();

  // Auto-save if signed in and requested (or already saved & new subs were attached)
  if (!activeMovie.isLocalFile && auth.isSignedIn() && (autoSaveRequested || existingSaved)) {
    persistCurrentMovie(true);
  }

  // Smooth scroll player into view on smaller screens
  els.playerShell.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function mergeSubtitles(existingSubs, newSubs) {
  const result = [...existingSubs];
  for (const s of newSubs) {
    const dupIdx = result.findIndex((item) => item.name === s.name && item.content === s.content);
    if (dupIdx === -1) result.push(s);
  }
  return result;
}

function syncActiveSubtitleTracks() {
  const subs = state.currentMovie?.subtitles || [];
  const primary = subs.find((s) => s.id === state.primarySubId) || null;
  const secondary = subs.find((s) => s.id === state.secondarySubId) || null;
  subtitleRenderer.setTracks(primary, secondary);
  const shouldEnable = Boolean(primary || secondary);
  subtitleRenderer.setEnabled(shouldEnable);
  if (els.chkDualEnabled) els.chkDualEnabled.checked = shouldEnable;
  player.updateSubIndicator();
  if (player.video.currentTime) {
    subtitleRenderer.renderAt(player.video.currentTime);
  }
  els.subCountTab.textContent = String(subs.length);
  renderDualSubControls(subs, primary, secondary);
}

function renderDualSubControls(subs, primary, secondary) {
  if (els.dualPillPrimary) {
    els.dualPillPrimary.textContent = `Dòng 1 (Trắng): ${primary ? (primary.label || primary.name) : 'Tắt'}`;
  }
  if (els.dualPillSecondary) {
    els.dualPillSecondary.textContent = `Dòng 2 (Vàng): ${secondary ? (secondary.label || secondary.name) : 'Tắt'}`;
  }

  const populateSelect = (selectEl, selectedId) => {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    const offOpt = document.createElement('option');
    offOpt.value = '';
    offOpt.textContent = '— Tắt —';
    selectEl.appendChild(offOpt);

    subs.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.label || s.name} (${(s.format || 'srt').toUpperCase()})`;
      if (s.id === selectedId) opt.selected = true;
      selectEl.appendChild(opt);
    });
  };

  populateSelect(els.selectPlayerSub1, state.primarySubId);
  populateSelect(els.selectPlayerSub2, state.secondarySubId);
}

function toggleDualSwap() {
  state.dualSubSwapped = !state.dualSubSwapped;
  subtitleRenderer.setSwapped(state.dualSubSwapped);
  player.showHud(state.dualSubSwapped ? '⇅ Đã đảo vị trí Song ngữ' : '⇅ Vị trí Song ngữ mặc định');
}

function adjustSubtitleDelay(deltaOrReset) {
  const next = deltaOrReset === 'reset' ? 0 : subtitleRenderer.delay + deltaOrReset;
  subtitleRenderer.setDelay(next);
  if (state.currentMovie) {
    state.currentMovie.subDelay = subtitleRenderer.delay;
    if (state.currentMovie.savedInAccount && auth.isSignedIn()) {
      persistCurrentMovie(true);
    }
  }
  updateSubDelayUI();
  subtitleRenderer.renderAt(player.video.currentTime);
  player.showHud(`Độ trễ phụ đề: ${formatDelay(subtitleRenderer.delay)}`);
}

function formatDelay(val) {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}s`;
}

function updateSubDelayUI() {
  els.subDelayValue.textContent = formatDelay(subtitleRenderer.delay);
}

async function attachSubtitlesToCurrentMovie(fileList) {
  const files = Array.from(fileList || []).filter((f) => /\.(srt|vtt|ass|ssa)$/i.test(f.name));
  if (!files.length) {
    showToast('Vui lòng chọn tệp phụ đề định dạng .srt, .vtt hoặc .ass.', 'error');
    return;
  }

  const parsedTracks = [];
  for (const f of files) {
    try {
      const track = await readSubtitleFile(f);
      if (track.cueCount === 0) {
        showToast(`Tệp "${f.name}" không chứa dòng phụ đề hợp lệ.`, 'error');
        continue;
      }
      parsedTracks.push(track);
    } catch {
      showToast(`Không thể đọc tệp "${f.name}".`, 'error');
    }
  }
  if (!parsedTracks.length) return;

  if (!state.currentMovie) {
    // Stage them in the paste form if no movie is playing yet
    state.stagedSubtitles.push(...parsedTracks);
    renderStagedSubtitles();
    showToast(`Đã chuẩn bị ${parsedTracks.length} tệp phụ đề. Hãy dán link phim để phát!`, 'success');
    return;
  }

  state.currentMovie.subtitles = mergeSubtitles(state.currentMovie.subtitles || [], parsedTracks);
  if (!state.primarySubId) {
    state.primarySubId = parsedTracks[0].id;
  } else if (!state.secondarySubId && parsedTracks[0].id !== state.primarySubId) {
    state.secondarySubId = parsedTracks[0].id;
  }

  syncActiveSubtitleTracks();
  renderActiveSubtitlesList();

  if (auth.isSignedIn() && !state.currentMovie.isLocalFile) {
    await persistCurrentMovie(true);
    showToast(`Đã nạp & lưu ${parsedTracks.length} phụ đề vào tài khoản Google!`, 'success');
  } else {
    showToast(`Đã nạp ${parsedTracks.length} phụ đề (${parsedTracks[0].cueCount} câu thoại).`, 'success');
  }
}

function openLocalVideoFile(file) {
  if (!file) return;
  if (state.localBlobUrl) URL.revokeObjectURL(state.localBlobUrl);
  state.localBlobUrl = URL.createObjectURL(file);

  const cleanTitle = file.name.replace(/\.[^.]+$/, '');
  playMovieObject({
    id: `local_${Date.now()}`,
    isLocalFile: true,
    title: cleanTitle,
    url: state.localBlobUrl,
    category: 'Tệp cục bộ',
    format: 'LOCAL',
    subtitles: [...state.stagedSubtitles],
  });
  state.stagedSubtitles = [];
  renderStagedSubtitles();
  showToast(`Đang phát tệp cục bộ: ${file.name}`, 'success');
}

// ================= RENDERERS =================
function updateNowPlayingBar() {
  const m = state.currentMovie;
  if (!m) {
    els.currentMovieTitle.textContent = 'Sẵn sàng phát phim';
    els.currentMovieCategory.classList.add('hidden');
    els.currentMovieSavedBadge.classList.add('hidden');
    els.currentMovieUrl.textContent = 'Dán link video ở bảng bên cạnh hoặc chọn một phim từ thư viện của bạn.';
    els.btnSaveCurrent.disabled = true;
    els.btnFavCurrent.disabled = true;
    els.btnCopyLink.disabled = true;
    return;
  }

  els.currentMovieTitle.textContent = m.title;
  els.currentMovieCategory.textContent = m.category || 'Phim lẻ';
  els.currentMovieCategory.classList.remove('hidden');

  const isSaved = Boolean(m.savedInAccount);
  els.currentMovieSavedBadge.classList.toggle('hidden', !isSaved);
  els.currentMovieUrl.textContent = m.isLocalFile ? 'Phát trực tiếp từ tệp trên máy tính của bạn' : m.url;

  els.btnSaveCurrent.disabled = Boolean(m.isLocalFile);
  els.btnSaveCurrentText.textContent = isSaved ? 'Cập nhật lưu' : 'Lưu phim & Sub';
  els.btnFavCurrent.disabled = Boolean(m.isLocalFile);
  els.btnFavCurrent.classList.toggle('btn-primary', Boolean(m.favorite));
  els.btnCopyLink.disabled = Boolean(m.isLocalFile);

  if (els.btnOpenOriginalUrl) {
    const canOpen = !m.isLocalFile && (m.url.startsWith('http://') || m.url.startsWith('https://'));
    els.btnOpenOriginalUrl.href = canOpen ? m.url : '#';
    els.btnOpenOriginalUrl.classList.toggle('hidden', !canOpen);
  }
}

function renderStagedSubtitles() {
  els.stagedSubList.innerHTML = '';
  if (els.subSlot1Label) {
    els.subSlot1Label.textContent = state.stagedSubtitles[0]
      ? `✓ ${state.stagedSubtitles[0].name}`
      : 'Chọn file .srt/.vtt/.ass';
  }
  if (els.subSlot2Label) {
    els.subSlot2Label.textContent = state.stagedSubtitles[1]
      ? `✓ ${state.stagedSubtitles[1].name}`
      : 'Chọn thêm ngôn ngữ 2';
  }
  state.stagedSubtitles.forEach((sub, idx) => {
    const li = document.createElement('li');
    li.className = 'staged-sub-item';
    const role = idx === 0 ? '[Dòng 1] ' : idx === 1 ? '[Song ngữ] ' : '';
    const span = document.createElement('span');
    span.textContent = `${role}${sub.name} (${sub.cueCount} câu • ${sub.format.toUpperCase()})`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '✕';
    btn.title = 'Gỡ phụ đề này';
    btn.addEventListener('click', () => {
      state.stagedSubtitles.splice(idx, 1);
      renderStagedSubtitles();
    });
    li.append(span, btn);
    els.stagedSubList.appendChild(li);
  });
}

function renderActiveSubtitlesList() {
  const subs = state.currentMovie?.subtitles || [];
  els.subCountTab.textContent = String(subs.length);
  els.activeSubList.innerHTML = '';

  if (!subs.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-mini';
    empty.textContent = 'Chưa có phụ đề nào cho phim này. Kéo thả hoặc bấm "+ Thêm Sub" để tải tệp .srt / .vtt / .ass lên.';
    els.activeSubList.appendChild(empty);
    return;
  }

  subs.forEach((sub) => {
    const isPrimary = sub.id === state.primarySubId;
    const isSecondary = sub.id === state.secondarySubId;

    const item = document.createElement('div');
    item.className = 'sub-track-item';
    if (isPrimary) item.classList.add('is-primary');
    if (isSecondary) item.classList.add('is-secondary');

    const top = document.createElement('div');
    top.className = 'sub-track-top';

    const name = document.createElement('span');
    name.className = 'sub-track-name';
    name.textContent = sub.label || sub.name;
    name.title = sub.name;

    const meta = document.createElement('span');
    meta.className = 'sub-track-meta';
    meta.textContent = `${(sub.format || 'srt').toUpperCase()} • ${sub.cueCount || '?'} dòng`;

    top.append(name, meta);

    const actions = document.createElement('div');
    actions.className = 'sub-track-actions';

    const btnP = document.createElement('button');
    btnP.type = 'button';
    btnP.className = `btn btn-xs ${isPrimary ? 'btn-primary' : 'btn-ghost'}`;
    btnP.textContent = isPrimary ? '✓ Phụ đề chính' : 'Đặt làm chính';
    btnP.addEventListener('click', () => {
      state.primarySubId = isPrimary ? null : sub.id;
      if (state.secondarySubId === state.primarySubId) state.secondarySubId = null;
      syncActiveSubtitleTracks();
      renderActiveSubtitlesList();
    });

    const btnS = document.createElement('button');
    btnS.type = 'button';
    btnS.className = `btn btn-xs ${isSecondary ? 'btn-secondary' : 'btn-ghost'}`;
    btnS.textContent = isSecondary ? '✓ Song ngữ (Phụ 2)' : 'Bật song ngữ';
    btnS.addEventListener('click', () => {
      state.secondarySubId = isSecondary ? null : sub.id;
      if (state.primarySubId === state.secondarySubId) state.primarySubId = null;
      syncActiveSubtitleTracks();
      renderActiveSubtitlesList();
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-xs btn-ghost';
    btnDel.textContent = 'Xoá';
    btnDel.addEventListener('click', async () => {
      state.currentMovie.subtitles = state.currentMovie.subtitles.filter((s) => s.id !== sub.id);
      if (state.primarySubId === sub.id) state.primarySubId = state.currentMovie.subtitles[0]?.id || null;
      if (state.secondarySubId === sub.id) state.secondarySubId = null;
      syncActiveSubtitleTracks();
      renderActiveSubtitlesList();
      if (state.currentMovie.savedInAccount && auth.isSignedIn()) {
        await persistCurrentMovie(true);
      }
    });

    actions.append(btnP, btnS, btnDel);
    item.append(top, actions);
    els.activeSubList.appendChild(item);
  });
}

function getCombinedQueue() {
  return [...state.savedMovies, ...DEMO_MOVIES.filter((d) => !state.savedMovies.some((s) => s.url === d.url))];
}

function renderQueue() {
  const queue = getCombinedQueue();
  els.queueList.innerHTML = '';

  queue.forEach((m) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'queue-item';
    if (state.currentMovie?.url === m.url) btn.classList.add('is-playing');

    const thumb = document.createElement('div');
    thumb.className = 'queue-thumb';
    if (m.poster && isSafeMediaUrl(m.poster)) {
      const img = document.createElement('img');
      img.src = m.poster;
      img.alt = '';
      img.className = 'queue-thumb';
      thumb.replaceWith(img);
      btn.appendChild(img);
    } else {
      thumb.textContent = m.format || 'HD';
      btn.appendChild(thumb);
    }

    const info = document.createElement('div');
    info.className = 'queue-info';
    const title = document.createElement('strong');
    title.textContent = m.title;
    const sub = document.createElement('small');
    const subCount = m.subtitles?.length || 0;
    sub.textContent = `${m.category || 'Phim lẻ'} • ${subCount > 0 ? `${subCount} phụ đề` : 'Chưa có sub'}${m.isDemo ? ' • Mẫu' : ''}`;
    info.append(title, sub);

    btn.appendChild(info);
    btn.addEventListener('click', () => playMovieObject(m));
    els.queueList.appendChild(btn);
  });
}

function renderContinueWatching() {
  const inProgress = state.savedMovies.filter(
    (m) => m.progress > 5 && (!m.duration || m.progress / m.duration < 0.96)
  );
  els.sectionContinue.classList.toggle('hidden', inProgress.length === 0);
  els.continueGrid.innerHTML = '';

  inProgress.slice(0, 4).forEach((m) => {
    els.continueGrid.appendChild(createMovieCard(m, true));
  });
}

function renderLibraryGrid() {
  els.navLibraryCount.textContent = String(state.savedMovies.length);

  // Merge user saved movies + demo movies (avoid duplicate URLs)
  let list = [];
  if (state.activeView === 'favorites' || state.activeFilter === 'favorites') {
    list = state.savedMovies.filter((m) => m.favorite);
  } else if (state.activeView === 'history') {
    list = state.savedMovies.filter((m) => m.lastWatchedAt);
  } else if (state.activeFilter === 'demos') {
    list = [...DEMO_MOVIES];
  } else {
    list = [...state.savedMovies, ...DEMO_MOVIES.filter((d) => !state.savedMovies.some((s) => s.url === d.url))];
  }

  // Secondary filters
  if (state.activeFilter === 'has-sub') {
    list = list.filter((m) => (m.subtitles?.length || 0) > 0);
  } else if (state.activeFilter === 'hls') {
    list = list.filter((m) => m.format === 'HLS' || /\.m3u8/i.test(m.url));
  }

  if (state.categoryFilter !== 'all') {
    list = list.filter((m) => m.category === state.categoryFilter);
  }

  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    list = list.filter((m) => {
      const subText = (m.subtitles || []).map((s) => `${s.name} ${s.label}`).join(' ').toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        subText.includes(q)
      );
    });
  }

  // Sort
  if (state.sortBy === 'newest') {
    list.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
  } else if (state.sortBy === 'title') {
    list.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
  } else if (state.sortBy === 'subs') {
    list.sort((a, b) => (b.subtitles?.length || 0) - (a.subtitles?.length || 0));
  } else {
    list.sort((a, b) => (b.lastWatchedAt || b.addedAt || 0) - (a.lastWatchedAt || a.addedAt || 0));
  }

  els.movieGrid.innerHTML = '';

  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-library';
    const h3 = document.createElement('h3');
    h3.textContent = 'Chưa tìm thấy phim phù hợp';
    const p = document.createElement('p');
    p.textContent = auth.isSignedIn()
      ? 'Hãy dán link phim ở bảng phía trên hoặc đổi bộ lọc tìm kiếm.'
      : 'Đăng nhập Google để lưu các link phim và phụ đề của riêng bạn vào thư viện.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary btn-sm';
    btn.textContent = 'Dán Link Phim Mới';
    btn.addEventListener('click', focusPasteInput);
    empty.append(h3, p, btn);
    els.movieGrid.appendChild(empty);
    return;
  }

  list.forEach((m) => els.movieGrid.appendChild(createMovieCard(m, false)));
}

function createMovieCard(movie, showResumeLabel) {
  const card = document.createElement('article');
  card.className = 'movie-card';

  const posterWrap = document.createElement('div');
  posterWrap.className = 'movie-poster-wrap';
  posterWrap.addEventListener('click', () => playMovieObject(movie));

  if (movie.poster && isSafeMediaUrl(movie.poster)) {
    const img = document.createElement('img');
    img.className = 'movie-poster-img';
    img.src = movie.poster;
    img.alt = movie.title;
    img.loading = 'lazy';
    img.onerror = () => {
      img.remove();
      posterWrap.prepend(makeFallbackPoster(movie.title));
    };
    posterWrap.appendChild(img);
  } else {
    posterWrap.appendChild(makeFallbackPoster(movie.title));
  }

  // Badges
  const badges = document.createElement('div');
  badges.className = 'poster-badges';

  const leftBadge = document.createElement('span');
  leftBadge.className = movie.isDemo ? 'p-badge demo' : 'p-badge';
  leftBadge.textContent = movie.isDemo ? `MẪU • ${movie.format || 'HD'}` : movie.format || 'VIDEO';
  badges.appendChild(leftBadge);

  if (movie.subtitles?.length) {
    const subBadge = document.createElement('span');
    subBadge.className = 'p-badge sub';
    subBadge.textContent = `CC (${movie.subtitles.length})`;
    badges.appendChild(subBadge);
  }
  posterWrap.appendChild(badges);

  // Hover Play Icon
  const hoverPlay = document.createElement('div');
  hoverPlay.className = 'poster-play-hover';
  hoverPlay.innerHTML = `<div class="poster-play-circle"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M7 4l13 8-13 8V4z"/></svg></div>`;
  posterWrap.appendChild(hoverPlay);

  // Progress bar if watched
  if (movie.progress > 3 && movie.duration > 0) {
    const pct = Math.min(100, Math.round((movie.progress / movie.duration) * 100));
    const bar = document.createElement('div');
    bar.className = 'card-progress-bar';
    const fill = document.createElement('div');
    fill.className = 'card-progress-fill';
    fill.style.width = `${pct}%`;
    bar.appendChild(fill);
    posterWrap.appendChild(bar);
  }

  // Body
  const body = document.createElement('div');
  body.className = 'movie-card-body';

  const title = document.createElement('h3');
  title.className = 'movie-card-title';
  title.textContent = movie.title;
  title.title = movie.title;

  const meta = document.createElement('div');
  meta.className = 'movie-card-meta';
  const catSpan = document.createElement('span');
  catSpan.textContent = movie.category || 'Phim lẻ';
  meta.appendChild(catSpan);

  if (showResumeLabel && movie.progress > 3) {
    const progSpan = document.createElement('span');
    progSpan.textContent = `• Đang xem ${formatTime(movie.progress)}${movie.duration ? ` / ${formatTime(movie.duration)}` : ''}`;
    meta.appendChild(progSpan);
  } else if (movie.subtitles?.length) {
    const subSpan = document.createElement('span');
    subSpan.textContent = `• ${movie.subtitles.map((s) => s.label || s.name).slice(0, 2).join(', ')}`;
    meta.appendChild(subSpan);
  }

  const actions = document.createElement('div');
  actions.className = 'movie-card-actions';

  const btnWatch = document.createElement('button');
  btnWatch.type = 'button';
  btnWatch.className = 'btn btn-secondary btn-xs';
  btnWatch.textContent = showResumeLabel ? 'Xem tiếp' : 'Phát ngay';
  btnWatch.addEventListener('click', () => playMovieObject(movie));

  const iconGroup = document.createElement('div');
  iconGroup.className = 'card-icon-group';

  if (!movie.isDemo) {
    // Favorite toggle
    const btnFav = document.createElement('button');
    btnFav.type = 'button';
    btnFav.className = `card-icon-btn ${movie.favorite ? 'is-fav' : ''}`;
    btnFav.title = movie.favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích';
    btnFav.textContent = movie.favorite ? '♥' : '♡';
    btnFav.addEventListener('click', async () => {
      await toggleMovieFavorite(movie);
    });

    // Edit
    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'card-icon-btn';
    btnEdit.title = 'Chỉnh sửa phim';
    btnEdit.textContent = '✎';
    btnEdit.addEventListener('click', () => openEditMovieModal(movie));

    // Delete
    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'card-icon-btn danger';
    btnDel.title = 'Xoá khỏi thư viện';
    btnDel.textContent = '🗑';
    btnDel.addEventListener('click', async () => {
      if (!confirm(`Xoá "${movie.title}" và các phụ đề đi kèm khỏi thư viện?`)) return;
      await StorageService.deleteMovie(movie.id);
      if (state.currentMovie?.id === movie.id) {
        state.currentMovie.savedInAccount = false;
        updateNowPlayingBar();
      }
      await loadUserData();
      showToast('Đã xoá phim khỏi thư viện.', 'info');
    });

    iconGroup.append(btnFav, btnEdit, btnDel);
  } else {
    const btnSaveDemo = document.createElement('button');
    btnSaveDemo.type = 'button';
    btnSaveDemo.className = 'btn btn-ghost btn-xs';
    btnSaveDemo.textContent = '+ Lưu';
    btnSaveDemo.title = 'Lưu phim mẫu này vào tài khoản của bạn';
    btnSaveDemo.addEventListener('click', async () => {
      state.currentMovie = { ...movie };
      await persistCurrentMovie(false);
    });
    iconGroup.appendChild(btnSaveDemo);
  }

  actions.append(btnWatch, iconGroup);
  body.append(title, meta, actions);
  card.append(posterWrap, body);
  return card;
}

function makeFallbackPoster(titleText) {
  const div = document.createElement('div');
  div.className = 'movie-poster-fallback';
  const span = document.createElement('span');
  span.textContent = titleText;
  div.appendChild(span);
  return div;
}

function renderAllCollections() {
  renderContinueWatching();
  renderLibraryGrid();
  renderQueue();
}

async function toggleMovieFavorite(movie) {
  if (!auth.isSignedIn()) {
    openAuthDialog(false);
    return;
  }
  const updated = await StorageService.saveMovie(auth.getActiveUserId(), {
    ...movie,
    favorite: !movie.favorite,
  });
  if (state.currentMovie?.id === updated.id) {
    state.currentMovie.favorite = updated.favorite;
    updateNowPlayingBar();
  }
  await loadUserData();
  showToast(updated.favorite ? 'Đã thêm vào Yêu thích.' : 'Đã bỏ khỏi Yêu thích.', 'info');
}

function openEditMovieModal(movie) {
  els.editMovieId.value = movie.id;
  els.editMovieTitle.value = movie.title;
  els.editMovieUrl.value = movie.url;
  els.editMovieCategory.value = movie.category || 'Phim lẻ';
  els.editMoviePoster.value = movie.poster || '';
  openModal(els.dialogEditMovie);
}

// ================= SUBTITLE STYLE SETTINGS =================
function applySubStyleUI() {
  subtitleRenderer.applyStyle(state.subStyle);
  els.subOptSize.value = String(state.subStyle.size);
  els.subSizeVal.textContent = `${state.subStyle.size}px`;
  els.subOptBottom.value = String(state.subStyle.bottom);
  els.subBottomVal.textContent = `${state.subStyle.bottom}%`;
  els.subOptColor.value = state.subStyle.color;
  els.subOptBg.value = String(state.subStyle.bgAlpha);

  els.subPreviewText.style.fontSize = `${Math.min(state.subStyle.size, 28)}px`;
  els.subPreviewText.style.color = state.subStyle.color;
  els.subPreviewText.style.background = `rgba(0, 0, 0, ${state.subStyle.bgAlpha})`;
}

async function saveSubStyleSetting() {
  applySubStyleUI();
  await StorageService.saveSettings(auth.getActiveUserId(), { subStyle: state.subStyle });
}

// ================= PANEL & NAVIGATION HELPERS =================
function switchStudioTab(panelName) {
  els.panelTabs.forEach((t) => {
    const active = t.dataset.panel === panelName;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', String(active));
  });
  els.panelPaste.classList.toggle('hidden', panelName !== 'paste');
  els.panelSubtitles.classList.toggle('hidden', panelName !== 'subtitles');
  els.panelQueue.classList.toggle('hidden', panelName !== 'queue');
}

function focusPasteInput() {
  switchStudioTab('paste');
  els.inputMovieUrl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  els.inputMovieUrl.focus();
}

// ================= EVENT WIRING =================
function bindUIEvents() {
  setupModals();

  // Top nav views
  els.navLinks.forEach((btn) => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      state.activeView = view;
      els.navLinks.forEach((n) => n.classList.toggle('is-active', n === btn));

      if (view === 'watch') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        els.libraryHeading.textContent = 'Thư viện phim của tôi';
      } else {
        if (view === 'favorites') els.libraryHeading.textContent = 'Phim Yêu thích';
        else if (view === 'history') els.libraryHeading.textContent = 'Lịch sử đã xem';
        else els.libraryHeading.textContent = 'Thư viện phim của tôi';
        els.sectionLibrary.scrollIntoView({ behavior: 'smooth' });
      }
      renderLibraryGrid();
    });
  });

  els.btnOpenQuickPaste.addEventListener('click', focusPasteInput);
  els.btnEmptyPaste.addEventListener('click', focusPasteInput);
  els.btnPlayDemo.addEventListener('click', () => playMovieObject(DEMO_MOVIES[0]));

  els.inputLocalVideo.addEventListener('change', (e) => {
    if (e.target.files?.[0]) openLocalVideoFile(e.target.files[0]);
    e.target.value = '';
  });

  // Auth buttons
  els.btnGoogleSignin.addEventListener('click', () => openAuthDialog(false));
  els.btnBannerSignin.addEventListener('click', () => openAuthDialog(false));
  els.btnOauthSettings.addEventListener('click', () => {
    els.userDropdown.classList.add('hidden');
    openAuthDialog(true);
  });
  document.getElementById('footer-btn-oauth')?.addEventListener('click', () => openAuthDialog(true));

  els.btnUserDropdown.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = els.userDropdown.classList.toggle('hidden');
    els.btnUserDropdown.setAttribute('aria-expanded', String(!isHidden));
  });
  document.addEventListener('click', () => {
    els.userDropdown.classList.add('hidden');
    els.btnUserDropdown.setAttribute('aria-expanded', 'false');
  });

  els.btnSignout.addEventListener('click', () => {
    auth.signOut();
    showToast('Đã đăng xuất khỏi tài khoản.', 'info');
  });

  els.btnSaveClientId.addEventListener('click', () => {
    const cid = els.inputGoogleClientId.value.trim();
    auth.setClientId(cid);
    auth.renderGoogleButton(els.gisButtonMount, els.gisStatusPill);
    showToast(cid ? 'Đã lưu Google Client ID!' : 'Đã xoá Google Client ID.', 'success');
  });

  els.formLocalGoogle.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.inputDemoName.value.trim();
    const email = els.inputDemoEmail.value.trim();
    if (!email || !email.includes('@')) {
      showToast('Vui lòng nhập địa chỉ email hợp lệ.', 'error');
      return;
    }
    auth.signInLocalGoogle(name, email);
  });

  // Backup Export / Import
  els.btnExportBackup.addEventListener('click', async () => {
    els.userDropdown.classList.add('hidden');
    const data = await StorageService.exportUserBackup(auth.getActiveUserId(), auth.user);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinevault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Đã xuất sao lưu ${data.movies.length} phim & phụ đề.`, 'success');
  });

  els.btnImportBackup.addEventListener('click', () => {
    els.userDropdown.classList.add('hidden');
    els.inputImportBackup.click();
  });

  els.inputImportBackup.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const count = await StorageService.importUserBackup(auth.getActiveUserId(), parsed);
      await loadUserData();
      showToast(`Đã nhập thành công ${count} phim và phụ đề từ bản sao lưu!`, 'success');
    } catch (err) {
      showToast(err.message || 'Tệp sao lưu bị lỗi.', 'error');
    }
  });

  // Studio Panel Tabs
  els.panelTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchStudioTab(tab.dataset.panel));
  });

  // Paste URL detection
  els.inputMovieUrl.addEventListener('input', () => {
    const val = els.inputMovieUrl.value.trim();
    if (!val) {
      els.urlDetectedType.classList.add('hidden');
      return;
    }
    const info = analyzeVideoUrl(val);
    els.urlDetectedType.textContent = info.badge || 'LINK';
    els.urlDetectedType.classList.remove('hidden');
    if (!els.inputMovieTitle.value.trim() && isSafeMediaUrl(val)) {
      els.inputMovieTitle.placeholder = extractTitleFromUrl(val);
    }
  });

  // Subtitle file pickers in Paste Form (Slot 1, Slot 2, and Multi-file)
  const stageSlotFile = async (file, slotIndex) => {
    if (!file) return;
    try {
      const sub = await readSubtitleFile(file);
      if (sub.cueCount > 0) {
        if (slotIndex === 0) state.stagedSubtitles[0] = sub;
        else if (slotIndex === 1) {
          if (!state.stagedSubtitles[0]) state.stagedSubtitles.push(sub);
          else state.stagedSubtitles[1] = sub;
        }
        renderStagedSubtitles();
      } else {
        showToast(`Không tìm thấy dòng thoại trong "${file.name}".`, 'error');
      }
    } catch {
      showToast(`Lỗi đọc tệp phụ đề "${file.name}".`, 'error');
    }
  };

  els.inputSubFile1?.addEventListener('change', async (e) => {
    await stageSlotFile(e.target.files?.[0], 0);
    e.target.value = '';
  });
  els.inputSubFile2?.addEventListener('change', async (e) => {
    await stageSlotFile(e.target.files?.[0], 1);
    e.target.value = '';
  });

  els.inputSubFiles.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const f of files) {
      try {
        const sub = await readSubtitleFile(f);
        if (sub.cueCount > 0) state.stagedSubtitles.push(sub);
        else showToast(`Không tìm thấy dòng thoại trong "${f.name}".`, 'error');
      } catch {
        showToast(`Lỗi đọc tệp phụ đề "${f.name}".`, 'error');
      }
    }
    e.target.value = '';
    renderStagedSubtitles();
  });

  // Player Dual Subtitle Popover & Swap buttons
  els.chkDualEnabled?.addEventListener('change', () => {
    subtitleRenderer.setEnabled(els.chkDualEnabled.checked);
    player.updateSubIndicator();
    if (els.chkDualEnabled.checked) subtitleRenderer.renderAt(player.video.currentTime);
  });
  els.selectPlayerSub1?.addEventListener('change', () => {
    state.primarySubId = els.selectPlayerSub1.value || null;
    if (state.primarySubId && state.secondarySubId === state.primarySubId) state.secondarySubId = null;
    syncActiveSubtitleTracks();
    renderActiveSubtitlesList();
  });
  els.selectPlayerSub2?.addEventListener('change', () => {
    state.secondarySubId = els.selectPlayerSub2.value || null;
    if (state.secondarySubId && state.primarySubId === state.secondarySubId) state.primarySubId = null;
    syncActiveSubtitleTracks();
    renderActiveSubtitlesList();
  });
  els.btnSwapDualSub?.addEventListener('click', toggleDualSwap);
  els.btnPanelSwapDual?.addEventListener('click', toggleDualSwap);

  // Drag & Drop on Upload Zone
  ['dragenter', 'dragover'].forEach((evt) => {
    els.subUploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.subUploadZone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    els.subUploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      els.subUploadZone.classList.remove('is-dragover');
    });
  });
  els.subUploadZone.addEventListener('drop', async (e) => {
    const files = Array.from(e.dataTransfer?.files || []).filter((f) => /\.(srt|vtt|ass|ssa)$/i.test(f.name));
    for (const f of files) {
      const sub = await readSubtitleFile(f);
      if (sub.cueCount > 0) state.stagedSubtitles.push(sub);
    }
    renderStagedSubtitles();
  });

  // Drag & Drop directly on Video Player (subtitles OR local video!)
  let dragDepth = 0;
  els.playerShell.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    els.dropOverlay.classList.remove('hidden');
  });
  els.playerShell.addEventListener('dragover', (e) => e.preventDefault());
  els.playerShell.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) els.dropOverlay.classList.add('hidden');
  });
  els.playerShell.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    els.dropOverlay.classList.add('hidden');
    const files = Array.from(e.dataTransfer?.files || []);
    const videoFile = files.find((f) => f.type.startsWith('video/') || /\.(mp4|webm|mkv|mov)$/i.test(f.name));
    const subFiles = files.filter((f) => /\.(srt|vtt|ass|ssa)$/i.test(f.name));
    if (videoFile) openLocalVideoFile(videoFile);
    if (subFiles.length) await attachSubtitlesToCurrentMovie(subFiles);
  });

  // Paste Movie Form Submit
  els.pasteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = els.inputMovieUrl.value.trim();
    if (!isSafeMediaUrl(url)) {
      showToast('Vui lòng dán đường dẫn phim hợp lệ (bắt đầu bằng http:// hoặc https://).', 'error');
      els.inputMovieUrl.focus();
      return;
    }

    const title = els.inputMovieTitle.value.trim() || extractTitleFromUrl(url);
    const category = els.inputMovieCategory.value;
    const poster = els.inputMoviePoster.value.trim();
    const autoSave = els.chkAutoSave.checked;

    playMovieObject(
      {
        title,
        url,
        category,
        poster: isSafeMediaUrl(poster) ? poster : '',
        subtitles: [...state.stagedSubtitles],
      },
      autoSave
    );

    if (autoSave && !auth.isSignedIn()) {
      showToast('Mẹo: Đăng nhập Google ở góc trên để tự động lưu phim và phụ đề này!', 'info');
    }

    state.stagedSubtitles = [];
    renderStagedSubtitles();
    els.inputMovieUrl.value = '';
    els.inputMovieTitle.value = '';
    els.inputMoviePoster.value = '';
    els.urlDetectedType.classList.add('hidden');
  });

  // Now Playing Actions
  els.btnSaveCurrent.addEventListener('click', () => persistCurrentMovie(false));
  els.btnFavCurrent.addEventListener('click', async () => {
    if (!state.currentMovie) return;
    if (!auth.isSignedIn()) {
      openAuthDialog(false);
      return;
    }
    if (!state.currentMovie.savedInAccount) {
      await persistCurrentMovie(true);
    }
    await toggleMovieFavorite(state.currentMovie);
  });
  els.btnCopyLink.addEventListener('click', async () => {
    if (!state.currentMovie?.url) return;
    try {
      await navigator.clipboard.writeText(state.currentMovie.url);
      showToast('Đã sao chép đường dẫn phim!', 'success');
    } catch {
      showToast('Không thể truy cập clipboard.', 'error');
    }
  });

  // Live Subtitles Tab Controls
  els.inputSubAddLive.addEventListener('change', async (e) => {
    await attachSubtitlesToCurrentMovie(e.target.files);
    e.target.value = '';
  });

  document.querySelectorAll('[data-delay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.delay;
      adjustSubtitleDelay(val === 'reset' ? 'reset' : Number(val));
    });
  });

  els.btnSubSettings.addEventListener('click', () => openModal(els.dialogSubSettings));
  els.btnOpenSubStyle.addEventListener('click', () => openModal(els.dialogSubSettings));

  // Subtitle Style Modal Controls
  els.subOptSize.addEventListener('input', () => {
    state.subStyle.size = Number(els.subOptSize.value);
    saveSubStyleSetting();
  });
  els.subOptBottom.addEventListener('input', () => {
    state.subStyle.bottom = Number(els.subOptBottom.value);
    saveSubStyleSetting();
  });
  els.subOptColor.addEventListener('change', () => {
    state.subStyle.color = els.subOptColor.value;
    saveSubStyleSetting();
  });
  els.subOptBg.addEventListener('change', () => {
    state.subStyle.bgAlpha = Number(els.subOptBg.value);
    saveSubStyleSetting();
  });
  els.btnResetSubStyle.addEventListener('click', () => {
    state.subStyle = { ...APP_CONFIG.DEFAULT_SUB_STYLE };
    saveSubStyleSetting();
  });

  // Library Search, Filter, Sort
  els.inputSearchLibrary.addEventListener('input', () => {
    state.searchQuery = els.inputSearchLibrary.value;
    renderLibraryGrid();
  });
  els.selectFilterCategory.addEventListener('change', () => {
    state.categoryFilter = els.selectFilterCategory.value;
    renderLibraryGrid();
  });
  els.selectSortLibrary.addEventListener('change', () => {
    state.sortBy = els.selectSortLibrary.value;
    renderLibraryGrid();
  });
  els.filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      state.activeFilter = pill.dataset.filter;
      state.activeView = 'library';
      els.filterPills.forEach((p) => p.classList.toggle('is-active', p === pill));
      renderLibraryGrid();
    });
  });

  // Edit Saved Movie Submit
  els.formEditMovie.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = els.editMovieId.value;
    const movie = state.savedMovies.find((m) => m.id === id);
    if (!movie) return;

    const url = els.editMovieUrl.value.trim();
    if (!isSafeMediaUrl(url)) {
      showToast('Link phim không hợp lệ.', 'error');
      return;
    }

    await StorageService.saveMovie(auth.getActiveUserId(), {
      ...movie,
      title: els.editMovieTitle.value.trim() || movie.title,
      url,
      category: els.editMovieCategory.value,
      poster: els.editMoviePoster.value.trim(),
      format: analyzeVideoUrl(url).badge || movie.format,
    });
    closeModal(els.dialogEditMovie);
    await loadUserData();
    showToast('Đã cập nhật thông tin phim!', 'success');
  });

  // Shortcuts & Legal Modals
  els.btnShortcutsHelp.addEventListener('click', () => openModal(els.dialogShortcuts));
  document.getElementById('footer-btn-shortcuts')?.addEventListener('click', () => openModal(els.dialogShortcuts));
  els.btnOpenCorsHelp.addEventListener('click', () => openLegalModal('cors'));
  document.querySelectorAll('[data-legal]').forEach((btn) => {
    btn.addEventListener('click', () => openLegalModal(btn.dataset.legal));
  });
}

// ================= BOOTSTRAP =================
async function init() {
  bindUIEvents();
  updateAuthUI(auth.user);
  applySubStyleUI();
  await loadUserData();
}

init();
