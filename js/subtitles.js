// Bộ máy phân tích và hiển thị phụ đề (.SRT, .VTT, .ASS/.SSA)
// Hỗ trợ tự nhận bảng mã tiếng Việt (UTF-8 / UTF-16 / Windows-1258),
// đồng bộ độ trễ (offset) và chế độ phụ đề song ngữ (Dual Subtitles).

function parseTimestamp(str) {
  if (!str) return NaN;
  const clean = str.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return NaN;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return NaN;
}

function cleanCueText(raw) {
  if (!raw) return '';
  return raw
    .replace(/\{\\[^}]*\}/g, '') // Strip ASS override tags {\an8}, {\i1}, ...
    .replace(/\\N|\\n/g, '\n')   // ASS line breaks
    .replace(/<[^>]+>/g, '')     // Strip HTML tags safely (plain text output)
    .replace(/\r/g, '')
    .trim();
}

export function parseSRT(content) {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const cues = [];

  for (const block of blocks) {
    const lines = block.trim().split('\n');
    if (lines.length < 2) continue;

    let timeLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIdx === -1) continue;

    const timeParts = lines[timeLineIdx].split('-->');
    if (timeParts.length < 2) continue;

    const start = parseTimestamp(timeParts[0]);
    const end = parseTimestamp(timeParts[1].trim().split(/\s+/)[0]);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;

    const text = cleanCueText(lines.slice(timeLineIdx + 1).join('\n'));
    if (text) cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function parseVTT(content) {
  const withoutHeader = content
    .replace(/^\uFEFF/, '')
    .replace(/^WEBVTT[^\n]*\n?/i, '')
    .replace(/^NOTE[\s\S]*?(?=\n{2,}|$)/gm, '');
  return parseSRT(withoutHeader);
}

export function parseASS(content) {
  const lines = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const cues = [];

  for (const line of lines) {
    if (!line.startsWith('Dialogue:')) continue;
    // Format: Dialogue: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
    const body = line.slice('Dialogue:'.length).trim();
    const fields = body.split(',');
    if (fields.length < 10) continue;

    const start = parseTimestamp(fields[1]);
    const end = parseTimestamp(fields[2]);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;

    const rawText = fields.slice(9).join(',');
    const text = cleanCueText(rawText);
    if (text) cues.push({ start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function detectFormat(filename = '', content = '') {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.vtt') || /^\uFEFF?WEBVTT/i.test(content.trim())) return 'vtt';
  if (lower.endsWith('.ass') || lower.endsWith('.ssa') || content.includes('[Events]')) return 'ass';
  return 'srt';
}

export function parseSubtitleContent(content, filename = '') {
  const format = detectFormat(filename, content);
  if (format === 'vtt') return { format, cues: parseVTT(content) };
  if (format === 'ass') return { format, cues: parseASS(content) };
  return { format: 'srt', cues: parseSRT(content) };
}

export function detectLanguageLabel(filename = '') {
  const lower = filename.toLowerCase();
  if (/(^|[._\-\s])(vi|vie|vn|viet|vietnamese)([._\-\s]|$)/.test(lower)) return 'Tiếng Việt';
  if (/(^|[._\-\s])(en|eng|english)([._\-\s]|$)/.test(lower)) return 'English';
  if (/(^|[._\-\s])(ja|jp|jpn|japanese)([._\-\s]|$)/.test(lower)) return '日本語';
  if (/(^|[._\-\s])(ko|kor|korean)([._\-\s]|$)/.test(lower)) return '한국어';
  if (/(^|[._\-\s])(zh|chi|chs|cht|chinese)([._\-\s]|$)/.test(lower)) return '中文';
  return filename.replace(/\.(srt|vtt|ass|ssa)$/i, '').slice(0, 28) || 'Phụ đề';
}

// Đọc file phụ đề có tự động phát hiện UTF-8 / UTF-16 / Windows-1258 (cho sub tiếng Việt cũ)
export async function readSubtitleFile(file) {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let text = '';
  // Check UTF-16 BOM
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    text = new TextDecoder('utf-16le').decode(bytes);
  } else if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    text = new TextDecoder('utf-16be').decode(bytes);
  } else {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      try {
        text = new TextDecoder('windows-1258').decode(bytes);
      } catch {
        text = new TextDecoder('utf-8').decode(bytes);
      }
    }
  }

  const parsed = parseSubtitleContent(text, file.name);
  return {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    label: detectLanguageLabel(file.name),
    format: parsed.format,
    cueCount: parsed.cues.length,
    content: text,
  };
}

export class SubtitleRenderer {
  constructor(primaryEl, secondaryEl) {
    this.primaryEl = primaryEl;
    this.secondaryEl = secondaryEl;
    this.enabled = true;
    this.delay = 0; // seconds (+ means subtitles appear later)
    this.primaryCues = [];
    this.secondaryCues = [];
    this._lastPrimary = '';
    this._lastSecondary = '';
  }

  setTracks(primaryTrack, secondaryTrack) {
    this.primaryCues = primaryTrack ? parseSubtitleContent(primaryTrack.content, primaryTrack.name).cues : [];
    this.secondaryCues = secondaryTrack ? parseSubtitleContent(secondaryTrack.content, secondaryTrack.name).cues : [];
    this.clearDisplay();
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) this.clearDisplay();
  }

  setSwapped(swapped) {
    const stage = this.primaryEl.parentElement;
    if (stage) stage.classList.toggle('is-swapped', Boolean(swapped));
  }

  setDelay(seconds) {
    this.delay = Math.round(seconds * 10) / 10;
  }

  clearDisplay() {
    this._lastPrimary = '';
    this._lastSecondary = '';
    this.primaryEl.textContent = '';
    this.primaryEl.classList.add('hidden');
    this.secondaryEl.textContent = '';
    this.secondaryEl.classList.add('hidden');
  }

  findActiveText(cues, adjustedTime) {
    if (!cues.length) return '';
    // Binary search for efficiency even on long 3-hour movie subs
    let lo = 0;
    let hi = cues.length - 1;
    let matchIdx = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (cues[mid].start <= adjustedTime) {
        matchIdx = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    if (matchIdx === -1) return '';

    const active = [];
    // Collect any overlapping cues around matchIdx
    for (let i = Math.max(0, matchIdx - 3); i <= Math.min(cues.length - 1, matchIdx + 1); i++) {
      const c = cues[i];
      if (adjustedTime >= c.start && adjustedTime <= c.end) {
        active.push(c.text);
      }
    }
    return active.join('\n');
  }

  renderAt(videoCurrentTime) {
    if (!this.enabled) return;
    const t = videoCurrentTime - this.delay;

    const pText = this.findActiveText(this.primaryCues, t);
    if (pText !== this._lastPrimary) {
      this._lastPrimary = pText;
      this.primaryEl.textContent = pText;
      this.primaryEl.classList.toggle('hidden', !pText);
    }

    const sText = this.findActiveText(this.secondaryCues, t);
    if (sText !== this._lastSecondary) {
      this._lastSecondary = sText;
      this.secondaryEl.textContent = sText;
      this.secondaryEl.classList.toggle('hidden', !sText);
    }
  }

  applyStyle(style) {
    const root = document.documentElement;
    root.style.setProperty('--sub-size', `${style.size || 26}px`);
    root.style.setProperty('--sub-bottom', `${style.bottom ?? 8}%`);
    root.style.setProperty('--sub-color', style.color || '#ffffff');
    root.style.setProperty('--sub-bg-alpha', String(style.bgAlpha ?? 0.72));
  }
}
