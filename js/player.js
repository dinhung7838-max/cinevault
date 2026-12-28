// Trình phát video chuẩn rạp chiếu:
// Hỗ trợ MP4/WebM/Local file, HLS (.m3u8) chọn độ phân giải, YouTube embed,
// tua mượt, tốc độ phát, PiP, chế độ rạp chiếu, toàn màn hình, chụp khung hình & phím tắt.

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function isSafeMediaUrl(url) {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' || u.protocol === 'blob:';
  } catch {
    return false;
  }
}

export function analyzeVideoUrl(rawUrl) {
  const url = (rawUrl || '').trim();
  if (!url) return { type: 'unknown', badge: '', normalizedUrl: '' };

  if (url.startsWith('blob:')) {
    return { type: 'direct', badge: 'LOCAL', normalizedUrl: url };
  }

  // YouTube detection
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    return {
      type: 'youtube',
      badge: 'YOUTUBE',
      videoId: ytMatch[1],
      normalizedUrl: `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`,
    };
  }

  // Google Drive share link detection
  const gdMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (gdMatch) {
    return {
      type: 'embed',
      badge: 'G-DRIVE',
      normalizedUrl: `https://drive.google.com/file/d/${gdMatch[1]}/preview`,
    };
  }

  // HLS .m3u8
  if (/\.m3u8(\?|#|$)/i.test(url)) {
    return { type: 'hls', badge: 'HLS', normalizedUrl: url };
  }

  // WebM / OGG / MKV / MP4 / MOV
  if (/\.webm(\?|#|$)/i.test(url)) return { type: 'direct', badge: 'WEBM', normalizedUrl: url };
  if (/\.mkv(\?|#|$)/i.test(url)) return { type: 'direct', badge: 'MKV', normalizedUrl: url };
  if (/\.mov(\?|#|$)/i.test(url)) return { type: 'direct', badge: 'MOV', normalizedUrl: url };
  if (/\.mp4(\?|#|$)/i.test(url)) return { type: 'direct', badge: 'MP4', normalizedUrl: url };

  return { type: 'direct', badge: 'STREAM', normalizedUrl: url };
}

export function extractTitleFromUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
      return 'Video YouTube';
    }
    const segs = u.pathname.split('/').filter(Boolean);
    const last = segs[segs.length - 1] || u.hostname;
    const decoded = decodeURIComponent(last).replace(/\.(mp4|m3u8|webm|mkv|mov|ogg)$/i, '');
    return decoded.replace(/[._-]+/g, ' ').trim() || 'Phim chưa đặt tên';
  } catch {
    return 'Phim chưa đặt tên';
  }
}

const ASPECT_MODES = [
  { id: 'default', label: 'Mặc định', cls: '' },
  { id: 'fill', label: 'Lấp đầy', cls: 'ratio-fill' },
  { id: '16-9', label: '16:9', cls: 'ratio-16-9' },
  { id: '21-9', label: '21:9 Rạp', cls: 'ratio-21-9' },
];

export class CinemaPlayer {
  constructor(subtitleRenderer, callbacks = {}) {
    this.subRenderer = subtitleRenderer;
    this.callbacks = callbacks;

    this.shell = document.getElementById('player-shell');
    this.video = document.getElementById('video-el');
    this.embedContainer = document.getElementById('embed-container');
    this.embedIframe = document.getElementById('embed-iframe');
    this.emptyOverlay = document.getElementById('player-empty');
    this.loader = document.getElementById('player-loader');
    this.loaderText = document.getElementById('player-loader-text');
    this.errorOverlay = document.getElementById('player-error');
    this.errorTitle = document.getElementById('player-error-title');
    this.errorMsg = document.getElementById('player-error-msg');
    this.hud = document.getElementById('player-hud');

    this.formatPill = document.getElementById('player-format-pill');
    this.titleOverlay = document.getElementById('player-title-overlay');
    this.timelineWrap = document.getElementById('timeline-wrap');
    this.timelineTooltip = document.getElementById('timeline-tooltip');
    this.timelineBuffered = document.getElementById('timeline-buffered');
    this.timelineProgress = document.getElementById('timeline-progress');
    this.timelineThumb = document.getElementById('timeline-thumb');

    this.btnPlayPause = document.getElementById('btn-play-pause');
    this.btnSkipBack = document.getElementById('btn-skip-back');
    this.btnSkipFwd = document.getElementById('btn-skip-fwd');
    this.btnMute = document.getElementById('btn-mute');
    this.volumeSlider = document.getElementById('volume-slider');
    this.timeCurrent = document.getElementById('time-current');
    this.timeDuration = document.getElementById('time-duration');

    this.btnDualSubMenu = document.getElementById('btn-dual-sub-menu');
    this.dualSubBtnLabel = document.getElementById('dual-sub-btn-label');
    this.menuDualSub = document.getElementById('menu-dual-sub');
    this.subActiveDot = document.getElementById('sub-active-dot');
    this.btnSpeed = document.getElementById('btn-speed');
    this.speedLabel = document.getElementById('speed-label');
    this.menuSpeed = document.getElementById('menu-speed');
    this.qualityWrap = document.getElementById('quality-wrap');
    this.btnQuality = document.getElementById('btn-quality');
    this.qualityLabel = document.getElementById('quality-label');
    this.menuQuality = document.getElementById('menu-quality');
    this.qualityOptions = document.getElementById('quality-options');

    this.btnPip = document.getElementById('btn-pip');
    this.btnTheater = document.getElementById('btn-theater');
    this.btnFullscreen = document.getElementById('btn-fullscreen');
    this.btnScreenshot = document.getElementById('btn-screenshot');
    this.btnAspectRatio = document.getElementById('btn-aspect-ratio');
    this.aspectRatioLabel = document.getElementById('aspect-ratio-label');
    this.btnRetryDirect = document.getElementById('btn-retry-direct');
    this.btnOpenRawLink = document.getElementById('btn-open-raw-link');

    this.hls = null;
    this.currentUrl = '';
    this.currentMode = 'none'; // 'direct' | 'hls' | 'embed'
    this.pendingSeek = 0;
    this.aspectIdx = 0;
    this.isSeeking = false;
    this.hudTimer = null;
    this.idleTimer = null;
    this.loaderTimer = null;
    this.subTickTimer = null;
    this.lastProgressSave = 0;

    this.bindEvents();
  }

  bindEvents() {
    // Video events
    this.video.addEventListener('play', () => {
      this.updatePlayButton();
      this.shell.classList.remove('controls-visible');
      this.startSubTick();
    });
    this.video.addEventListener('pause', () => {
      this.updatePlayButton();
      this.shell.classList.add('controls-visible');
      this.stopSubTick();
      this.emitProgress(true);
    });
    this.video.addEventListener('waiting', () => this.showLoaderDelayed('Đang nạp bộ đệm từ link gốc...'));
    this.video.addEventListener('canplay', () => this.hideLoader());
    this.video.addEventListener('playing', () => this.hideLoader());
    this.video.addEventListener('seeked', () => {
      this.hideLoader();
      this.subRenderer.renderAt(this.video.currentTime);
    });

    this.video.addEventListener('loadedmetadata', () => {
      this.timeDuration.textContent = formatTime(this.video.duration);
      if (this.pendingSeek > 2 && this.pendingSeek < (this.video.duration || Infinity) - 5) {
        this.video.currentTime = this.pendingSeek;
        this.showHud(`Tiếp tục từ ${formatTime(this.pendingSeek)}`);
      }
      this.pendingSeek = 0;
    });

    this.video.addEventListener('timeupdate', () => {
      const cur = this.video.currentTime;
      const dur = this.video.duration || 0;
      if (!this.isSeeking && dur > 0) {
        const pct = (cur / dur) * 100;
        this.timelineProgress.style.width = `${pct}%`;
        this.timelineThumb.style.left = `${pct}%`;
        this.timelineWrap.setAttribute('aria-valuenow', String(Math.round(pct)));
      }
      this.timeCurrent.textContent = formatTime(cur);
      this.subRenderer.renderAt(cur);
      this.emitProgress(false);
    });

    this.video.addEventListener('progress', () => {
      const dur = this.video.duration;
      if (!dur || !this.video.buffered.length) return;
      const end = this.video.buffered.end(this.video.buffered.length - 1);
      this.timelineBuffered.style.width = `${Math.min(100, (end / dur) * 100)}%`;
    });

    this.video.addEventListener('ended', () => {
      this.updatePlayButton();
      this.stopSubTick();
      this.emitProgress(true);
      this.callbacks.onEnded?.();
    });

    this.video.addEventListener('error', () => {
      if (this.currentMode === 'embed' || !this.currentUrl) return;
      this.hideLoader();
      const err = this.video.error;
      let msg = 'Không thể tải video từ liên kết này. Máy chủ có thể chặn CORS hoặc link đã hết hạn.';
      if (err?.code === 3) msg = 'Lỗi giải mã khung hình (trình duyệt có thể chưa hỗ trợ codec của tệp này).';
      if (err?.code === 4) msg = 'Định dạng video không được hỗ trợ hoặc nguồn bị chặn truy cập (CORS/Referer).';
      this.showError('Không thể phát nguồn video', msg);
    });

    // Click video to toggle play; double-click to toggle fullscreen
    this.video.addEventListener('click', () => this.togglePlay());
    this.video.addEventListener('dblclick', () => this.toggleFullscreen());

    // Control bar buttons
    this.btnPlayPause.addEventListener('click', () => this.togglePlay());
    this.btnSkipBack.addEventListener('click', () => this.seekBy(-10));
    this.btnSkipFwd.addEventListener('click', () => this.seekBy(10));
    this.btnMute.addEventListener('click', () => this.toggleMute());

    this.volumeSlider.addEventListener('input', () => {
      const v = Number(this.volumeSlider.value);
      this.video.volume = v;
      this.video.muted = v === 0;
      this.updateVolumeUI();
    });

    // Timeline scrubbing
    const seekFromPointer = (clientX) => {
      const rect = this.timelineWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const dur = this.video.duration || 0;
      if (dur > 0) {
        this.video.currentTime = ratio * dur;
        const pct = ratio * 100;
        this.timelineProgress.style.width = `${pct}%`;
        this.timelineThumb.style.left = `${pct}%`;
        this.subRenderer.renderAt(this.video.currentTime);
      }
    };

    this.timelineWrap.addEventListener('pointerdown', (e) => {
      this.isSeeking = true;
      this.timelineWrap.setPointerCapture(e.pointerId);
      seekFromPointer(e.clientX);
    });
    this.timelineWrap.addEventListener('pointermove', (e) => {
      const rect = this.timelineWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const dur = this.video.duration || 0;
      if (dur > 0) {
        this.timelineTooltip.textContent = formatTime(ratio * dur);
        this.timelineTooltip.style.left = `${ratio * 100}%`;
        this.timelineTooltip.classList.remove('hidden');
      }
      if (this.isSeeking) seekFromPointer(e.clientX);
    });
    this.timelineWrap.addEventListener('pointerup', () => {
      this.isSeeking = false;
    });
    this.timelineWrap.addEventListener('pointerleave', () => {
      this.timelineTooltip.classList.add('hidden');
    });

    // Dual Subtitle menu inside player bar
    this.btnDualSubMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      this.menuSpeed.classList.add('hidden');
      this.menuQuality.classList.add('hidden');
      this.menuDualSub.classList.toggle('hidden');
    });
    this.menuDualSub.addEventListener('click', (e) => e.stopPropagation());

    // Speed menu
    this.btnSpeed.addEventListener('click', (e) => {
      e.stopPropagation();
      this.menuQuality.classList.add('hidden');
      this.menuDualSub.classList.add('hidden');
      this.menuSpeed.classList.toggle('hidden');
    });
    this.menuSpeed.querySelectorAll('button[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sp = Number(btn.dataset.speed);
        this.video.playbackRate = sp;
        this.speedLabel.textContent = `${sp}x`;
        this.menuSpeed.querySelectorAll('button').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.menuSpeed.classList.add('hidden');
        this.showHud(`Tốc độ ${sp}x`);
      });
    });

    // Quality menu (HLS)
    this.btnQuality.addEventListener('click', (e) => {
      e.stopPropagation();
      this.menuSpeed.classList.add('hidden');
      this.menuDualSub.classList.add('hidden');
      this.menuQuality.classList.toggle('hidden');
    });

    document.addEventListener('click', () => {
      this.menuSpeed.classList.add('hidden');
      this.menuQuality.classList.add('hidden');
      this.menuDualSub.classList.add('hidden');
    });

    // PiP, Theater, Fullscreen, Aspect Ratio, Screenshot
    this.btnPip.addEventListener('click', () => this.togglePiP());
    this.btnTheater.addEventListener('click', () => this.toggleTheater());
    this.btnFullscreen.addEventListener('click', () => this.toggleFullscreen());
    this.btnAspectRatio.addEventListener('click', () => this.cycleAspectRatio());
    this.btnScreenshot.addEventListener('click', () => this.captureScreenshot());

    this.btnRetryDirect.addEventListener('click', () => {
      if (!this.currentUrl) return;
      this.loadSource(this.currentUrl, {
        title: this.titleOverlay.textContent,
        startAt: this.video.currentTime || 0,
      });
    });

    // Fullscreen change UI & idle cursor hide
    document.addEventListener('fullscreenchange', () => this.updateFullscreenUI());
    this.shell.addEventListener('mousemove', () => this.bumpActivity());
    this.shell.addEventListener('mouseleave', () => {
      this.shell.classList.remove('is-idle-fullscreen');
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => this.handleKeydown(e));
  }

  destroyHls() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
    this.qualityWrap.classList.add('hidden');
    this.qualityOptions.innerHTML = '';
    this.qualityLabel.textContent = 'Auto';
  }

  loadSource(rawUrl, options = {}) {
    const { title = '', startAt = 0 } = options;
    if (!isSafeMediaUrl(rawUrl)) {
      this.showError('Liên kết không hợp lệ', 'Vui lòng dán liên kết bắt đầu bằng http:// hoặc https://.');
      return null;
    }

    const info = analyzeVideoUrl(rawUrl);
    this.currentUrl = rawUrl;
    this.pendingSeek = startAt || 0;
    this.destroyHls();
    this.stopSubTick();
    this.hideError();
    this.emptyOverlay.classList.add('hidden');

    if (this.btnOpenRawLink) {
      const isWebUrl = rawUrl.startsWith('http://') || rawUrl.startsWith('https://');
      this.btnOpenRawLink.href = isWebUrl ? rawUrl : '#';
      this.btnOpenRawLink.classList.toggle('hidden', !isWebUrl);
    }

    this.titleOverlay.textContent = title || extractTitleFromUrl(rawUrl);
    this.formatPill.textContent = info.badge ? `${info.badge} • TRỰC TIẾP` : 'TRỰC TIẾP';
    this.formatPill.classList.remove('hidden');

    // Embed fallback (YouTube / Google Drive preview)
    if (info.type === 'youtube' || info.type === 'embed') {
      this.currentMode = 'embed';
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
      this.hideLoader();
      this.embedIframe.src = info.normalizedUrl;
      this.embedContainer.classList.remove('hidden');
      this.callbacks.onToast?.(
        info.type === 'youtube'
          ? 'Đang phát trực tiếp qua YouTube (phụ đề ngoài chỉ áp dụng cho link MP4/HLS/Video máy).'
          : 'Đang phát trực tiếp qua Google Drive.',
        'info'
      );
      return info;
    }

    // Standard HTML5 Direct Stream from Original URL (NO crossorigin attribute => fastest native HTTP Range streaming!)
    this.embedContainer.classList.add('hidden');
    this.embedIframe.src = '';
    this.video.removeAttribute('crossorigin');
    this.video.preload = 'auto';
    this.showLoaderDelayed('Đang kết nối trực tiếp tới link gốc...');

    if (info.type === 'hls') {
      this.currentMode = 'hls';
      if (window.Hls && window.Hls.isSupported()) {
        this.hls = new window.Hls({
          enableWorker: true,
          lowLatencyMode: false,
          startLevel: -1,
          capLevelToPlayerSize: true,
          startFragPrefetch: true,
          maxBufferLength: 30,
          maxMaxBufferLength: 60,
          backBufferLength: 20,
          fragLoadingMaxRetry: 4,
        });
        this.hls.loadSource(info.normalizedUrl);
        this.hls.attachMedia(this.video);

        this.hls.on(window.Hls.Events.MANIFEST_PARSED, (_evt, data) => {
          this.buildQualityMenu(data.levels || []);
          this.video.play().catch(() => {
            this.hideLoader();
            this.shell.classList.add('controls-visible');
          });
        });

        this.hls.on(window.Hls.Events.ERROR, (_evt, data) => {
          if (data.fatal) {
            this.hideLoader();
            if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR) {
              this.showError(
                'Lỗi kết nối luồng HLS (.m3u8)',
                'Không tải được danh sách phân đoạn .m3u8 từ link gốc. Link có thể bị chặn miền hoặc đã hết hạn.'
              );
            } else {
              this.showError('Lỗi giải mã luồng HLS', 'Trình duyệt không thể giải mã luồng phát này.');
            }
          }
        });
      } else if (this.video.canPlayType('application/vnd.apple.mpegurl')) {
        this.video.src = info.normalizedUrl;
        this.video.play().catch(() => {});
      } else {
        this.hideLoader();
        this.showError('Thiếu thư viện HLS', 'Trình duyệt chưa tải được hls.js để phát định dạng .m3u8.');
      }
      return info;
    }

    // Direct MP4/WebM/MKV/MOV: assign original URL directly without extra load() reset
    this.currentMode = 'direct';
    this.video.src = info.normalizedUrl;
    this.video.play().catch(() => {
      this.hideLoader();
      this.shell.classList.add('controls-visible');
    });
    return info;
  }

  buildQualityMenu(levels) {
    if (!levels.length || !this.hls) {
      this.qualityWrap.classList.add('hidden');
      return;
    }
    this.qualityWrap.classList.remove('hidden');
    this.qualityOptions.innerHTML = '';

    const addOption = (label, levelIdx, selected) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      if (selected) btn.classList.add('is-selected');
      btn.addEventListener('click', () => {
        if (!this.hls) return;
        this.hls.currentLevel = levelIdx;
        this.qualityLabel.textContent = levelIdx === -1 ? 'Auto' : label;
        this.qualityOptions.querySelectorAll('button').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.menuQuality.classList.add('hidden');
        this.showHud(`Chất lượng: ${label}`);
      });
      this.qualityOptions.appendChild(btn);
    };

    addOption('Tự động (Auto)', -1, true);
    levels
      .map((lvl, idx) => ({ height: lvl.height || 0, bitrate: lvl.bitrate || 0, idx }))
      .sort((a, b) => b.height - a.height)
      .forEach((item) => {
        const label = item.height ? `${item.height}p` : `${Math.round(item.bitrate / 1000)} kbps`;
        addOption(label, item.idx, false);
      });
  }

  togglePlay() {
    if (this.currentMode === 'embed' || !this.currentUrl) return;
    if (this.video.paused) {
      this.video.play().catch(() => {});
      this.showHud('▶ Phát');
    } else {
      this.video.pause();
      this.showHud('⏸ Tạm dừng');
    }
  }

  seekBy(delta) {
    if (this.currentMode === 'embed' || !Number.isFinite(this.video.duration)) return;
    const target = Math.max(0, Math.min(this.video.duration, this.video.currentTime + delta));
    this.video.currentTime = target;
    this.subRenderer.renderAt(target);
    this.showHud(delta > 0 ? `+${delta}s` : `${delta}s`);
  }

  toggleMute() {
    this.video.muted = !this.video.muted;
    this.updateVolumeUI();
    this.showHud(this.video.muted ? '🔇 Đã tắt tiếng' : `🔊 ${Math.round(this.video.volume * 100)}%`);
  }

  adjustVolume(delta) {
    const next = Math.max(0, Math.min(1, (this.video.muted ? 0 : this.video.volume) + delta));
    this.video.volume = next;
    this.video.muted = next === 0;
    this.volumeSlider.value = String(next);
    this.updateVolumeUI();
    this.showHud(`🔊 ${Math.round(next * 100)}%`);
  }

  updateVolumeUI() {
    const muted = this.video.muted || this.video.volume === 0;
    this.btnMute.querySelector('.icon-vol').classList.toggle('hidden', muted);
    this.btnMute.querySelector('.icon-muted').classList.toggle('hidden', !muted);
    this.volumeSlider.value = muted ? '0' : String(this.video.volume);
  }

  updatePlayButton() {
    const playing = !this.video.paused;
    this.btnPlayPause.querySelector('.icon-play').classList.toggle('hidden', playing);
    this.btnPlayPause.querySelector('.icon-pause').classList.toggle('hidden', !playing);
  }

  toggleSubtitles() {
    const next = !this.subRenderer.enabled;
    this.subRenderer.setEnabled(next);
    this.updateSubIndicator();
    this.callbacks.onSubEnabledChange?.(next);
    if (next) this.subRenderer.renderAt(this.video.currentTime);
    this.showHud(next ? 'CC: Bật phụ đề' : 'CC: Tắt phụ đề');
  }

  updateSubIndicator() {
    const hasPrimary = this.subRenderer.primaryCues.length > 0;
    const hasSecondary = this.subRenderer.secondaryCues.length > 0;
    const active = (hasPrimary || hasSecondary) && this.subRenderer.enabled;
    const isDual = hasPrimary && hasSecondary && this.subRenderer.enabled;

    this.subActiveDot.classList.toggle('hidden', !active);
    this.btnDualSubMenu?.classList.toggle('is-dual-active', isDual);
    if (this.dualSubBtnLabel) {
      this.dualSubBtnLabel.textContent = isDual ? 'Song ngữ ✓' : active ? 'Phụ đề' : 'Song ngữ';
    }
  }

  startSubTick() {
    this.stopSubTick();
    this.subTickTimer = setInterval(() => {
      if (!this.video.paused) {
        this.subRenderer.renderAt(this.video.currentTime);
      }
    }, 120);
  }

  stopSubTick() {
    if (this.subTickTimer) {
      clearInterval(this.subTickTimer);
      this.subTickTimer = null;
    }
  }

  async togglePiP() {
    if (this.currentMode === 'embed' || !document.pictureInPictureEnabled) {
      this.callbacks.onToast?.('Trình duyệt hoặc nguồn video này không hỗ trợ Picture-in-Picture.', 'info');
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await this.video.requestPictureInPicture();
      }
    } catch {
      this.callbacks.onToast?.('Hãy phát video trước khi bật cửa sổ nổi PiP.', 'info');
    }
  }

  toggleTheater() {
    document.body.classList.toggle('theater-mode');
    const isTheater = document.body.classList.contains('theater-mode');
    this.showHud(isTheater ? 'Chế độ Rạp chiếu' : 'Chế độ Mặc định');
  }

  async toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await this.shell.requestFullscreen();
      }
    } catch {
      // fallback
    }
  }

  updateFullscreenUI() {
    const isFs = Boolean(document.fullscreenElement);
    this.btnFullscreen.querySelector('.icon-fs-enter').classList.toggle('hidden', isFs);
    this.btnFullscreen.querySelector('.icon-fs-exit').classList.toggle('hidden', !isFs);
    if (!isFs) this.shell.classList.remove('is-idle-fullscreen');
  }

  cycleAspectRatio() {
    this.aspectIdx = (this.aspectIdx + 1) % ASPECT_MODES.length;
    const mode = ASPECT_MODES[this.aspectIdx];
    this.video.classList.remove('ratio-fill', 'ratio-16-9', 'ratio-21-9');
    if (mode.cls) this.video.classList.add(mode.cls);
    this.aspectRatioLabel.textContent = mode.label;
    this.showHud(`Tỷ lệ: ${mode.label}`);
  }

  captureScreenshot() {
    if (this.currentMode === 'embed' || !this.video.videoWidth) {
      this.callbacks.onToast?.('Chỉ chụp ảnh được khi đang phát video trực tiếp.', 'info');
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = this.video.videoWidth;
      canvas.height = this.video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(this.video, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `cinevault-${formatTime(this.video.currentTime).replace(/:/g, '-')}.png`;
      a.click();
      this.showHud('📸 Đã lưu ảnh khung hình');
    } catch {
      this.callbacks.onToast?.('Không thể chụp ảnh do máy chủ nguồn video không bật CORS.', 'error');
    }
  }

  bumpActivity() {
    this.shell.classList.remove('is-idle-fullscreen');
    clearTimeout(this.idleTimer);
    if (document.fullscreenElement && !this.video.paused) {
      this.idleTimer = setTimeout(() => {
        this.shell.classList.add('is-idle-fullscreen');
      }, 2800);
    }
  }

  showHud(text) {
    this.hud.textContent = text;
    this.hud.classList.remove('hidden');
    clearTimeout(this.hudTimer);
    this.hudTimer = setTimeout(() => this.hud.classList.add('hidden'), 950);
  }

  showLoader(text = 'Đang tải...') {
    clearTimeout(this.loaderTimer);
    this.loaderText.textContent = text;
    this.loader.classList.remove('hidden');
  }

  showLoaderDelayed(text = 'Đang nạp bộ đệm...') {
    clearTimeout(this.loaderTimer);
    this.loaderTimer = setTimeout(() => {
      if (this.video.readyState < 3 && this.currentMode !== 'embed') {
        this.loaderText.textContent = text;
        this.loader.classList.remove('hidden');
      }
    }, 420);
  }

  hideLoader() {
    clearTimeout(this.loaderTimer);
    this.loader.classList.add('hidden');
  }

  showError(title, msg) {
    this.errorTitle.textContent = title;
    this.errorMsg.textContent = msg;
    this.errorOverlay.classList.remove('hidden');
  }

  hideError() {
    this.errorOverlay.classList.add('hidden');
  }

  emitProgress(force) {
    if (this.currentMode === 'embed' || !this.video.duration) return;
    const now = Date.now();
    if (!force && now - this.lastProgressSave < 5000) return;
    this.lastProgressSave = now;
    this.callbacks.onProgress?.(this.video.currentTime, this.video.duration);
  }

  handleKeydown(e) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable) {
      return;
    }
    if (document.querySelector('dialog[open]')) return;

    const key = e.key;
    if (key === '?') {
      e.preventDefault();
      this.callbacks.onOpenShortcuts?.();
      return;
    }

    if (!this.currentUrl || this.currentMode === 'embed') return;

    switch (key.toLowerCase()) {
      case ' ':
      case 'k':
        e.preventDefault();
        this.togglePlay();
        break;
      case 'arrowleft':
        e.preventDefault();
        this.seekBy(-5);
        break;
      case 'arrowright':
        e.preventDefault();
        this.seekBy(5);
        break;
      case 'j':
        e.preventDefault();
        this.seekBy(-10);
        break;
      case 'l':
        e.preventDefault();
        this.seekBy(10);
        break;
      case 'arrowup':
        e.preventDefault();
        this.adjustVolume(0.1);
        break;
      case 'arrowdown':
        e.preventDefault();
        this.adjustVolume(-0.1);
        break;
      case 'm':
        this.toggleMute();
        break;
      case 'f':
        this.toggleFullscreen();
        break;
      case 't':
        this.toggleTheater();
        break;
      case 'p':
        this.togglePiP();
        break;
      case 'c':
        this.toggleSubtitles();
        break;
      case '[':
        this.callbacks.onSubDelayDelta?.(-0.2);
        break;
      case ']':
        this.callbacks.onSubDelayDelta?.(0.2);
        break;
      default:
        if (/^[0-9]$/.test(key) && Number.isFinite(this.video.duration)) {
          const pct = Number(key) * 0.1;
          this.video.currentTime = this.video.duration * pct;
          this.showHud(`Nhảy tới ${Number(key) * 10}%`);
        }
    }
  }
}
