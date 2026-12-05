/**
 * SHEDAPQR — Flagship QR Code Studio & Smart Scanner
 * Porcelain Light Theme · Zero Emojis · Hybrid 0ms Engine · Isolated IIFE
 */
(function () {
  'use strict';

  const QR_TYPES = [
    { id: 'url', label: 'Tautan', shortLabel: 'Tautan' },
    { id: 'wifi', label: 'Wi-Fi', shortLabel: 'Wi-Fi' },
    { id: 'whatsapp', label: 'WhatsApp', shortLabel: 'WhatsApp' },
    { id: 'vcard', label: 'Kontak', shortLabel: 'Kontak' },
    { id: 'text', label: 'Teks', shortLabel: 'Teks' },
    { id: 'email', label: 'Email', shortLabel: 'Email' },
    { id: 'phone', label: 'Telepon', shortLabel: 'Telepon' },
    { id: 'location', label: 'Lokasi', shortLabel: 'Lokasi' },
  ];

  const TYPE_LABELS = {
    url: 'Tautan Web',
    wifi: 'Jaringan Wi-Fi',
    whatsapp: 'Chat WhatsApp',
    vcard: 'Kartu Kontak',
    email: 'Alamat Email',
    phone: 'Nomor Telepon',
    location: 'Titik Lokasi',
    qris: 'QRIS Pembayaran',
    text: 'Teks Bebas',
  };

  const STYLE_PRESETS = [
    { id: 'obsidian', name: 'Obsidian', fg: '#0F172A', bg: '#FFFFFF', dot: 'rounded', eye: 'rounded' },
    { id: 'royal', name: 'Royal Navy', fg: '#1E3A8A', bg: '#FFFFFF', dot: 'rounded', eye: 'rounded' },
    { id: 'emerald', name: 'Emerald', fg: '#047857', bg: '#FFFFFF', dot: 'classy', eye: 'rounded' },
    { id: 'crimson', name: 'Crimson', fg: '#BE123C', bg: '#FFFFFF', dot: 'dots', eye: 'circle' },
    { id: 'indigo', name: 'Indigo', fg: '#4338CA', bg: '#F8FAFC', dot: 'classy', eye: 'circle' },
    { id: 'gold', name: 'Midnight Gold', fg: '#FACC15', bg: '#0F172A', dot: 'rounded', eye: 'rounded' },
  ];

  const DOT_STYLES = [
    { id: 'square', label: 'Klasik' },
    { id: 'rounded', label: 'Halus' },
    { id: 'dots', label: 'Titik' },
    { id: 'classy', label: 'Kapsul' },
  ];

  const EYE_STYLES = [
    { id: 'square', label: 'Kotak' },
    { id: 'rounded', label: 'Membulat' },
    { id: 'circle', label: 'Bulat' },
  ];

  const ECC_LEVELS = [
    { id: 'L', label: 'L · 7%' },
    { id: 'M', label: 'M · 15%' },
    { id: 'Q', label: 'Q · 25%' },
    { id: 'H', label: 'H · 30%' },
  ];

  const FRAME_STYLES = [
    { id: 'none', label: 'Polos' },
    { id: 'card', label: 'Kartu' },
    { id: 'pill_bottom', label: 'Label Bawah' },
    { id: 'badge_top', label: 'Banner Atas' },
  ];

  const TYPE_ICON_PATHS = {
    url: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" fill="currentColor" fill-opacity="0.16"/><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    vcard: '<rect x="3" y="4" width="18" height="16" rx="3" fill="currentColor" fill-opacity="0.14"/><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M6 16c.6-1.5 1.8-2.2 3-2.2s2.4.7 3 2.2"/><line x1="15" y1="10" x2="18" y2="10"/><line x1="15" y1="14" x2="18" y2="14"/>',
    text: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="currentColor" fill-opacity="0.14"/><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    email: '<rect x="2" y="4" width="20" height="16" rx="3" fill="currentColor" fill-opacity="0.14"/><rect x="2" y="4" width="20" height="16" rx="3"/><polyline points="22,6 12,13 2,6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" fill="currentColor" fill-opacity="0.16"/><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    location: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" fill="currentColor" fill-opacity="0.16"/><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    qris: '<rect x="3" y="5" width="18" height="14" rx="3" fill="currentColor" fill-opacity="0.16"/><rect x="3" y="5" width="18" height="14" rx="3"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/>',
    business: '<rect x="3" y="7" width="18" height="14" rx="2" fill="currentColor" fill-opacity="0.16"/><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  };

  const LOGO_PRESETS = [
    { id: 'none', label: 'Tanpa Logo', color: '#64748B' },
    { id: 'wifi', label: 'Wi-Fi', color: '#2563EB' },
    { id: 'whatsapp', label: 'WhatsApp', color: '#059669' },
    { id: 'url', label: 'Tautan', color: '#4F46E5' },
    { id: 'vcard', label: 'Kontak', color: '#7C3AED' },
    { id: 'location', label: 'Lokasi', color: '#E11D48' },
    { id: 'email', label: 'Email', color: '#0284C7' },
    { id: 'business', label: 'Bisnis', color: '#0F172A' },
  ];

  // Raw single-path / multi-path specs in 24x24 viewBox for Canvas & SVG center logos
  const LOGO_SVG_PATHS = {
    wifi: [
      { d: 'M5 12.55a11 11 0 0 1 14.08 0', stroke: true },
      { d: 'M2.2 8.8a15.5 15.5 0 0 1 19.6 0', stroke: true },
      { d: 'M8.53 16.11a6 6 0 0 1 6.95 0', stroke: true },
      { cx: 12, cy: 19.8, r: 1.5, fill: true },
    ],
    whatsapp: [
      { d: 'M20.5 11.5a8.5 8.5 0 0 1-12.3 7.6L3 20.8l1.7-5A8.5 8.5 0 1 1 20.5 11.5z', stroke: true, fillSoft: true },
      { d: 'M9.3 8.8c.2-.4.4-.4.7-.4h.6c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .5-.1.6l-.5.6c-.1.2-.2.3 0 .6.4.8 1.2 1.5 2 1.9.3.1.4.1.6-.1l.6-.6c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5v.6c0 .5-.5 1-1.2 1.1-1.4.2-3.4-.5-5.1-2.2-1.7-1.7-2.4-3.7-2.1-5.1.1-.4.3-.8.6-1z', fill: true },
    ],
    url: [
      { d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', stroke: true },
      { d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71', stroke: true },
    ],
    vcard: [
      { d: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', fill: true },
      { d: 'M4.5 20.5c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5', stroke: true },
    ],
    location: [
      { d: 'M20 10c0 6.5-8 12-8 12s-8-5.5-8-12a8 8 0 0 1 16 0z', stroke: true, fillSoft: true },
      { cx: 12, cy: 10, r: 2.7, fill: true },
    ],
    email: [
      { d: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', stroke: true, fillSoft: true },
      { d: 'M22 7l-10 6.5L2 7', stroke: true },
    ],
    business: [
      { d: 'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z', stroke: true, fillSoft: true },
      { d: 'M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2', stroke: true },
      { d: 'M2 12h20', stroke: true },
    ],
  };

  function defaultStyle() {
    return {
      fgColor: '#0F172A',
      bgColor: '#FFFFFF',
      dotStyle: 'rounded',
      eyeStyle: 'rounded',
      ecc: 'M',
      logoPreset: 'none',
      frameStyle: 'none',
      frameText: 'SCAN ME',
    };
  }

  const state = {
    initialized: false,
    userId: 'default',
    activeTab: 'studio',
    subTab: 'content',
    activeType: 'url',
    customLabel: '',
    style: defaultStyle(),
    customLogoDataUrl: '',
    customLogoImg: null,
    currentMatrix: null,
    matrixCache: new Map(),
    items: [],
    stats: { total: 0, created_count: 0, scanned_count: 0, pinned_count: 0 },
    historyFilter: 'all',
    historySearch: '',
    lastScan: null,
    fullscreenItem: null,
    pendingDeleteId: null,
    camStream: null,
    camRafId: null,
    camTorchOn: false,
    camLastTick: 0,
    isSaving: false,
    isLoadingItems: false,
  };

  let matrixDebounceTimer = null;
  let qrGenLoadPromise = null;
  let jsQrLoadPromise = null;
  let tempIdSeq = -1;

  // ==================== HELPERS ====================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getIconSvg(typeId, cls = 'w-5 h-5') {
    const inner = TYPE_ICON_PATHS[typeId] || TYPE_ICON_PATHS.text;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }

  function haptic(level) {
    try {
      if (typeof hapticFeedback === 'function') hapticFeedback(level || 'light');
    } catch (e) {}
  }

  function notify(msg, statusHint, duration, subtext) {
    try {
      if (typeof showToast === 'function') {
        showToast(msg, statusHint || '', duration || 2600, subtext || '');
      }
    } catch (e) {}
  }

  function resolveUserId() {
    try {
      const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (u && u.id) return String(u.id);
    } catch (e) {}
    return 'default';
  }

  function withUserId(url) {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}user_id=${encodeURIComponent(state.userId || 'default')}`;
  }

  async function apiFetch(url, options) {
    const opts = Object.assign({ headers: {} }, options || {});
    const method = (opts.method || 'GET').toUpperCase();
    let finalUrl = withUserId(url);
    if (method === 'GET') {
      finalUrl += `&_t=${Date.now()}`;
      opts.cache = 'no-store';
    }
    const resp = await fetch(finalUrl, opts);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || `Request gagal (${resp.status})`);
    }
    return data;
  }

  function parseHexRgb(hex) {
    let h = String(hex || '').trim().replace(/^#/, '');
    if (h.length === 3) {
      h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return { r: 15, g: 23, b: 42 };
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  function relativeLuminance(hex) {
    const { r, g, b } = parseHexRgb(hex);
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  }

  function getContrastRatio(fgHex, bgHex) {
    const l1 = relativeLuminance(fgHex);
    const l2 = relativeLuminance(bgHex);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function updateContrastIndicator() {
    const badge = document.getElementById('qr-contrast-badge');
    const dot = document.getElementById('qr-contrast-dot');
    const txt = document.getElementById('qr-contrast-text');
    if (!badge || !dot || !txt) return;

    const ratio = getContrastRatio(state.style.fgColor, state.style.bgColor);
    const ratioStr = ratio.toFixed(1);
    if (ratio >= 4.5) {
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold';
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400';
      txt.innerText = `Siap Dipindai · ${ratioStr}x`;
    } else if (ratio >= 2.8) {
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold';
      dot.className = 'w-2 h-2 rounded-full bg-amber-400';
      txt.innerText = `Kontras Sedang · ${ratioStr}x`;
    } else {
      badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-300 text-[11px] font-bold';
      dot.className = 'w-2 h-2 rounded-full bg-rose-400';
      txt.innerText = `Kontras Rendah · ${ratioStr}x`;
    }
  }

  function hasActiveLogo() {
    return Boolean(state.customLogoDataUrl || (state.style.logoPreset && state.style.logoPreset !== 'none'));
  }

  function getEffectiveEcc() {
    if (hasActiveLogo()) return 'H';
    return ['L', 'M', 'Q', 'H'].includes(state.style.ecc) ? state.style.ecc : 'M';
  }

  // ==================== PAYLOAD BUILDER & PARSER ====================
  function escapeWifiField(val) {
    return String(val || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/:/g, '\\:')
      .replace(/,/g, '\\,')
      .replace(/"/g, '\\"');
  }

  function normalizeWaPhone(raw) {
    let digits = String(raw || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.startsWith('0')) {
      digits = '62' + digits.slice(1);
    }
    return digits;
  }

  function getVal(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? '' : String(val);
  }

  function buildPayloadFromFields() {
    const t = state.activeType;
    if (t === 'url') {
      const raw = getVal('qr-val-url');
      if (!raw) return '';
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw)) return raw;
      return `https://${raw}`;
    }

    if (t === 'wifi') {
      const ssid = getVal('qr-val-wifi-ssid');
      if (!ssid) return '';
      const sec = getVal('qr-val-wifi-sec') || 'WPA';
      const pass = sec === 'nopass' ? '' : getVal('qr-val-wifi-pass');
      const hiddenEl = document.getElementById('qr-val-wifi-hidden');
      const hidden = hiddenEl && hiddenEl.checked ? 'true' : 'false';
      return `WIFI:T:${sec};S:${escapeWifiField(ssid)};P:${escapeWifiField(pass)};H:${hidden};;`;
    }

    if (t === 'whatsapp') {
      const phone = normalizeWaPhone(getVal('qr-val-wa-phone'));
      if (!phone) return '';
      const msg = getVal('qr-val-wa-msg');
      return msg ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/${phone}`;
    }

    if (t === 'vcard') {
      const name = getVal('qr-val-vc-name');
      const phone = getVal('qr-val-vc-phone');
      const org = getVal('qr-val-vc-org');
      const email = getVal('qr-val-vc-email');
      const url = getVal('qr-val-vc-url');
      if (!name && !phone && !email && !org && !url) return '';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      if (name) {
        lines.push(`FN:${name}`);
        lines.push(`N:${name};;;;`);
      }
      if (org) lines.push(`ORG:${org}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${phone}`);
      if (email) lines.push(`EMAIL:${email}`);
      if (url) lines.push(`URL:${/^https?:\/\//i.test(url) ? url : 'https://' + url}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }

    if (t === 'text') {
      return getVal('qr-val-text');
    }

    if (t === 'email') {
      const addr = getVal('qr-val-em-addr');
      if (!addr) return '';
      const subj = getVal('qr-val-em-subj');
      const body = getVal('qr-val-em-body');
      const params = [];
      if (subj) params.push(`subject=${encodeURIComponent(subj)}`);
      if (body) params.push(`body=${encodeURIComponent(body)}`);
      return params.length ? `mailto:${addr}?${params.join('&')}` : `mailto:${addr}`;
    }

    if (t === 'phone') {
      const p = getVal('qr-val-phone').replace(/\s+/g, '');
      if (!p) return '';
      return p.startsWith('tel:') ? p : `tel:${p}`;
    }

    if (t === 'location') {
      let lat = getVal('qr-val-loc-lat');
      let lng = getVal('qr-val-loc-lng');
      if (lat.includes(',') && !lng) {
        const parts = lat.split(',');
        lat = (parts[0] || '').trim();
        lng = (parts[1] || '').trim();
      }
      if (!lat || !lng) return '';
      return `geo:${lat},${lng}`;
    }

    return '';
  }

  function unescapeWifiField(val) {
    return String(val || '')
      .replace(/\\\\/g, '\\')
      .replace(/\\;/g, ';')
      .replace(/\\:/g, ':')
      .replace(/\\,/g, ',')
      .replace(/\\"/g, '"');
  }

  function parseQrisTlv(raw) {
    const tags = {};
    let idx = 0;
    while (idx + 4 <= raw.length) {
      const tag = raw.slice(idx, idx + 2);
      const lenStr = raw.slice(idx + 2, idx + 4);
      if (!/^\d{2}$/.test(lenStr)) break;
      const len = parseInt(lenStr, 10);
      const valStart = idx + 4;
      const valEnd = valStart + len;
      if (valEnd > raw.length) break;
      tags[tag] = raw.slice(valStart, valEnd);
      idx = valEnd;
    }
    return tags;
  }

  function parsePayload(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) {
      return { type: 'text', type_label: TYPE_LABELS.text, raw: '', fields: {}, suggested_title: 'QR Kosong' };
    }
    const upper = raw.toUpperCase();
    const lower = raw.toLowerCase();

    // 1. Wi-Fi
    if (upper.startsWith('WIFI:')) {
      const body = raw.slice(5);
      const wf = {};
      let buf = '';
      let escaped = false;
      for (let i = 0; i < body.length; i++) {
        const ch = body[i];
        if (escaped) {
          buf += '\\' + ch;
          escaped = false;
          continue;
        }
        if (ch === '\\') {
          escaped = true;
          continue;
        }
        if (ch === ';') {
          const sep = buf.indexOf(':');
          if (sep > 0) wf[buf.slice(0, sep).toUpperCase()] = unescapeWifiField(buf.slice(sep + 1));
          buf = '';
        } else {
          buf += ch;
        }
      }
      if (buf) {
        const sep = buf.indexOf(':');
        if (sep > 0) wf[buf.slice(0, sep).toUpperCase()] = unescapeWifiField(buf.slice(sep + 1));
      }
      const ssid = wf.S || '';
      const password = wf.P || '';
      const security = wf.T || 'nopass';
      const hidden = String(wf.H || '').toLowerCase() === 'true';
      return {
        type: 'wifi',
        type_label: TYPE_LABELS.wifi,
        raw,
        fields: { ssid, password, security, hidden },
        suggested_title: ssid ? `Wi-Fi ${ssid}` : 'Jaringan Wi-Fi',
      };
    }

    // 2. vCard
    if (upper.includes('BEGIN:VCARD')) {
      const fields = {};
      raw.split(/\r?\n/).forEach((line) => {
        const idx = line.indexOf(':');
        if (idx < 0) return;
        const k = line.slice(0, idx).split(';')[0].trim().toUpperCase();
        const v = line.slice(idx + 1).trim();
        if (k === 'FN' && !fields.name) fields.name = v;
        else if (k === 'N' && !fields.name) {
          const parts = v.split(';').map((s) => s.trim()).filter(Boolean);
          if (parts.length) fields.name = parts.length >= 2 ? `${parts[1]} ${parts[0]}`.trim() : parts[0];
        } else if (k === 'TEL' && !fields.phone) fields.phone = v;
        else if (k === 'EMAIL' && !fields.email) fields.email = v;
        else if (k === 'ORG' && !fields.org) fields.org = v.replace(/;/g, ' ').trim();
        else if (k === 'URL' && !fields.url) fields.url = v;
      });
      const labelName = fields.name || fields.org || 'Kontak';
      return {
        type: 'vcard',
        type_label: TYPE_LABELS.vcard,
        raw,
        fields,
        suggested_title: `Kontak ${labelName}`,
      };
    }

    // 3. QRIS EMVCo
    if (raw.startsWith('000201') && (upper.includes('QRIS') || upper.includes('5802ID'))) {
      const tags = parseQrisTlv(raw);
      const merchant = (tags['59'] || '').trim();
      const city = (tags['60'] || '').trim();
      return {
        type: 'qris',
        type_label: TYPE_LABELS.qris,
        raw,
        fields: { merchant, city },
        suggested_title: merchant ? `QRIS ${merchant}` : 'QRIS Pembayaran',
      };
    }

    // 4. WhatsApp
    if (lower.startsWith('https://wa.me/') || lower.startsWith('http://wa.me/') || lower.includes('api.whatsapp.com/send') || lower.startsWith('whatsapp://')) {
      let phone = '';
      let message = '';
      try {
        const u = new URL(raw);
        if (u.hostname.includes('wa.me')) phone = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
        else phone = u.searchParams.get('phone') || '';
        message = u.searchParams.get('text') || '';
      } catch (e) {}
      return {
        type: 'whatsapp',
        type_label: TYPE_LABELS.whatsapp,
        raw,
        fields: { phone, message },
        suggested_title: phone ? `WhatsApp +${phone}` : 'Chat WhatsApp',
      };
    }

    // 5. Location
    if (lower.startsWith('geo:')) {
      const coord = raw.slice(4).split('?')[0];
      const parts = coord.split(',');
      const lat = (parts[0] || '').trim();
      const lng = (parts[1] || '').trim();
      return {
        type: 'location',
        type_label: TYPE_LABELS.location,
        raw,
        fields: { lat, lng },
        suggested_title: lat && lng ? `Lokasi ${lat}, ${lng}` : 'Titik Lokasi',
      };
    }

    if (lower.includes('maps.google.') || lower.includes('google.com/maps') || lower.includes('maps.app.goo.gl')) {
      const m = raw.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      return {
        type: 'location',
        type_label: TYPE_LABELS.location,
        raw,
        fields: { lat: m ? m[1] : '', lng: m ? m[2] : '', url: raw },
        suggested_title: m ? `Lokasi ${m[1]}, ${m[2]}` : 'Google Maps',
      };
    }

    // 6. Email
    if (lower.startsWith('mailto:')) {
      let email = '';
      let subject = '';
      let body = '';
      try {
        const qIdx = raw.indexOf('?');
        email = qIdx >= 0 ? raw.slice(7, qIdx) : raw.slice(7);
        if (qIdx >= 0) {
          const sp = new URLSearchParams(raw.slice(qIdx + 1));
          subject = sp.get('subject') || '';
          body = sp.get('body') || '';
        }
      } catch (e) {}
      return {
        type: 'email',
        type_label: TYPE_LABELS.email,
        raw,
        fields: { email, subject, body },
        suggested_title: email ? `Email ${email}` : 'Email',
      };
    }

    if (/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(raw)) {
      return {
        type: 'email',
        type_label: TYPE_LABELS.email,
        raw,
        fields: { email: raw, subject: '', body: '' },
        suggested_title: `Email ${raw}`,
      };
    }

    // 7. Phone
    if (lower.startsWith('tel:')) {
      const p = raw.slice(4).trim();
      return {
        type: 'phone',
        type_label: TYPE_LABELS.phone,
        raw,
        fields: { phone: p },
        suggested_title: `Telepon ${p}`,
      };
    }

    if (/^\+?[0-9][0-9\s\-]{6,18}$/.test(raw)) {
      return {
        type: 'phone',
        type_label: TYPE_LABELS.phone,
        raw,
        fields: { phone: raw },
        suggested_title: `Telepon ${raw}`,
      };
    }

    // 8. URL
    if (/^https?:\/\//i.test(raw) || /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(raw)) {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      let host = raw;
      try {
        host = new URL(normalized).hostname.replace(/^www\./, '');
      } catch (e) {}
      return {
        type: 'url',
        type_label: TYPE_LABELS.url,
        raw,
        fields: { url: normalized, host },
        suggested_title: host || 'Tautan Web',
      };
    }

    // 9. Text
    const cleanSnippet = raw.replace(/\s+/g, ' ');
    return {
      type: 'text',
      type_label: TYPE_LABELS.text,
      raw,
      fields: { text: raw },
      suggested_title: cleanSnippet.length > 36 ? cleanSnippet.slice(0, 33) + '...' : cleanSnippet,
    };
  }

  // ==================== LAZY SCRIPTS & HYBRID MATRIX ENGINE ====================
  function loadExternalScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[data-qr-lib="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === '1') return resolve();
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Script load failed')), { once: true });
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.dataset.qrLib = src;
      s.onload = () => {
        s.dataset.loaded = '1';
        resolve();
      };
      s.onerror = () => reject(new Error('Script load failed'));
      document.head.appendChild(s);
    });
  }

  function ensureQrGeneratorLib() {
    if (typeof window.qrcode === 'function') return Promise.resolve(true);
    if (!qrGenLoadPromise) {
      qrGenLoadPromise = loadExternalScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js')
        .then(() => typeof window.qrcode === 'function')
        .catch(() => false);
    }
    return qrGenLoadPromise;
  }

  function ensureJsQrLib() {
    if (typeof window.jsQR === 'function') return Promise.resolve(true);
    if (!jsQrLoadPromise) {
      jsQrLoadPromise = loadExternalScript('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js')
        .then(() => typeof window.jsQR === 'function')
        .catch(() => false);
    }
    return jsQrLoadPromise;
  }

  function buildClientMatrix(payload, ecc) {
    if (typeof window.qrcode !== 'function') return null;
    try {
      if (window.qrcode.stringToBytesFuncs && window.qrcode.stringToBytesFuncs['UTF-8']) {
        window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
      }
      const q = window.qrcode(0, ecc || 'M');
      q.addData(payload, 'Byte');
      q.make();
      const count = q.getModuleCount();
      const matrix = [];
      for (let r = 0; r < count; r++) {
        const row = [];
        for (let c = 0; c < count; c++) {
          row.push(Boolean(q.isDark(r, c)));
        }
        matrix.push(row);
      }
      return { matrix, size: count, ecc };
    } catch (e) {
      return null;
    }
  }

  async function resolveMatrix(payload, ecc) {
    if (!payload) return null;
    const key = `${ecc}::${payload}`;
    if (state.matrixCache.has(key)) {
      return state.matrixCache.get(key);
    }

    const clientMat = buildClientMatrix(payload, ecc);
    if (clientMat) {
      if (state.matrixCache.size > 40) state.matrixCache.clear();
      state.matrixCache.set(key, clientMat);
      return clientMat;
    }

    // Backend fallback
    const res = await fetch('/api/qr/matrix', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, ecc }),
    });
    const data = await res.json();
    if (!res.ok || !data.matrix) {
      throw new Error(data.error || 'Gagal membuat matrix QR');
    }
    const serverMat = { matrix: data.matrix, size: data.size || data.matrix.length, ecc };
    if (state.matrixCache.size > 40) state.matrixCache.clear();
    state.matrixCache.set(key, serverMat);
    return serverMat;
  }

  // ==================== CANVAS & SVG RENDERER ====================
  function isInFinder(r, c, n) {
    if (r < 7 && c < 7) return true;
    if (r < 7 && c >= n - 7) return true;
    if (r >= n - 7 && c < 7) return true;
    return false;
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  function drawFinderEyeCanvas(ctx, x0, y0, mod, eyeStyle, fg, bg) {
    const s7 = mod * 7;
    if (eyeStyle === 'circle') {
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x0 + s7 / 2, y0 + s7 / 2, s7 / 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x0 + s7 / 2, y0 + s7 / 2, mod * 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x0 + s7 / 2, y0 + s7 / 2, mod * 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (eyeStyle === 'rounded') {
      ctx.fillStyle = fg;
      roundedRectPath(ctx, x0, y0, s7, s7, mod * 1.9);
      ctx.fill();

      ctx.fillStyle = bg;
      roundedRectPath(ctx, x0 + mod, y0 + mod, mod * 5, mod * 5, mod * 1.35);
      ctx.fill();

      ctx.fillStyle = fg;
      roundedRectPath(ctx, x0 + mod * 2, y0 + mod * 2, mod * 3, mod * 3, mod * 0.9);
      ctx.fill();
    } else {
      ctx.fillStyle = fg;
      ctx.fillRect(x0, y0, s7, s7);
      ctx.fillStyle = bg;
      ctx.fillRect(x0 + mod, y0 + mod, mod * 5, mod * 5);
      ctx.fillStyle = fg;
      ctx.fillRect(x0 + mod * 2, y0 + mod * 2, mod * 3, mod * 3);
    }
  }

  function drawPresetLogoOnCanvas(ctx, presetId, cx, cy, boxSize, fgColor) {
    const specs = LOGO_SVG_PATHS[presetId];
    if (!specs || typeof Path2D === 'undefined') return;
    const presetMeta = LOGO_PRESETS.find((p) => p.id === presetId);
    const iconColor = fgColor || (presetMeta ? presetMeta.color : '#4F46E5');
    const scale = boxSize / 24;

    ctx.save();
    ctx.translate(cx - boxSize / 2, cy - boxSize / 2);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    specs.forEach((sp) => {
      if (sp.d) {
        const p = new Path2D(sp.d);
        if (sp.fillSoft) {
          ctx.fillStyle = iconColor;
          ctx.globalAlpha = 0.14;
          ctx.fill(p);
          ctx.globalAlpha = 1;
        }
        if (sp.fill) {
          ctx.fillStyle = iconColor;
          ctx.fill(p);
        }
        if (sp.stroke) {
          ctx.strokeStyle = iconColor;
          ctx.lineWidth = 2.1;
          ctx.stroke(p);
        }
      } else if (typeof sp.cx === 'number') {
        ctx.beginPath();
        ctx.arc(sp.cx, sp.cy, sp.r || 1.5, 0, Math.PI * 2);
        ctx.fillStyle = iconColor;
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function computeLayoutMetrics(widthPx, style) {
    const frame = style.frameStyle || 'none';
    const outerPad = frame === 'none' ? 0 : Math.round(widthPx * 0.05);
    const topExtra = frame === 'badge_top' ? Math.round(widthPx * 0.14) : 0;
    const bottomExtra = frame === 'pill_bottom' ? Math.round(widthPx * 0.14) : 0;
    const heightPx = widthPx + topExtra + bottomExtra;
    return { frame, outerPad, topExtra, bottomExtra, widthPx, heightPx };
  }

  function renderQrToCanvas(canvas, matrixObj, style, customLogoImg, targetWidthPx) {
    if (!canvas || !matrixObj || !matrixObj.matrix) return;
    const matrix = matrixObj.matrix;
    const n = matrix.length;
    const w = targetWidthPx || 640;
    const layout = computeLayoutMetrics(w, style);

    canvas.width = layout.widthPx;
    canvas.height = layout.heightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const fg = style.fgColor || '#0F172A';
    const bg = style.bgColor || '#FFFFFF';
    const dot = style.dotStyle || 'rounded';
    const eye = style.eyeStyle || 'rounded';
    const frame = layout.frame;
    const labelTxt = String(style.frameText || 'SCAN ME').trim().slice(0, 24) || 'SCAN ME';

    // Base background
    ctx.fillStyle = frame === 'none' ? bg : '#F1F5F9';
    ctx.fillRect(0, 0, layout.widthPx, layout.heightPx);

    if (frame !== 'none') {
      const m = Math.round(layout.outerPad * 0.45);
      ctx.fillStyle = bg;
      roundedRectPath(ctx, m, m, layout.widthPx - m * 2, layout.heightPx - m * 2, Math.round(w * 0.06));
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
      ctx.lineWidth = Math.max(2, Math.round(w / 320));
      ctx.stroke();
    }

    const qrBox = layout.widthPx - layout.outerPad * 2;
    const qrX0 = layout.outerPad;
    const qrY0 = layout.outerPad + layout.topExtra;
    const quiet = 4;
    const mod = qrBox / (n + quiet * 2);
    const originX = qrX0 + quiet * mod;
    const originY = qrY0 + quiet * mod;

    // Clear logo exclusion zone in center if logo active
    const logoActive = Boolean(customLogoImg || (style.logoPreset && style.logoPreset !== 'none'));
    const centerX = originX + (n * mod) / 2;
    const centerY = originY + (n * mod) / 2;
    const logoOuterSize = n * mod * 0.24;
    const logoHalfClear = logoOuterSize / 2 + mod * 0.55;

    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!matrix[r][c] || isInFinder(r, c, n)) continue;
        const x0 = originX + c * mod;
        const y0 = originY + r * mod;
        if (logoActive) {
          const mx = x0 + mod / 2;
          const my = y0 + mod / 2;
          if (Math.abs(mx - centerX) < logoHalfClear && Math.abs(my - centerY) < logoHalfClear) {
            continue;
          }
        }

        if (dot === 'dots') {
          ctx.beginPath();
          ctx.arc(x0 + mod / 2, y0 + mod / 2, mod * 0.39, 0, Math.PI * 2);
          ctx.fill();
        } else if (dot === 'rounded') {
          const pad = mod * 0.06;
          roundedRectPath(ctx, x0 + pad, y0 + pad, mod - pad * 2, mod - pad * 2, mod * 0.34);
          ctx.fill();
        } else if (dot === 'classy') {
          const pad = mod * 0.05;
          const hasLeft = c > 0 && matrix[r][c - 1] && !isInFinder(r, c - 1, n);
          const hasRight = c + 1 < n && matrix[r][c + 1] && !isInFinder(r, c + 1, n);
          const lx = hasLeft ? x0 - 0.3 : x0 + pad;
          const rx = hasRight ? x0 + mod + 0.3 : x0 + mod - pad;
          if (!hasLeft || !hasRight) {
            roundedRectPath(ctx, lx, y0 + pad, rx - lx, mod - pad * 2, mod * 0.38);
            ctx.fill();
          } else {
            ctx.fillRect(lx, y0 + pad, rx - lx, mod - pad * 2);
          }
        } else {
          ctx.fillRect(x0, y0, mod + 0.35, mod + 0.35);
        }
      }
    }

    // Finder eyes
    drawFinderEyeCanvas(ctx, originX, originY, mod, eye, fg, bg);
    drawFinderEyeCanvas(ctx, originX + (n - 7) * mod, originY, mod, eye, fg, bg);
    drawFinderEyeCanvas(ctx, originX, originY + (n - 7) * mod, mod, eye, fg, bg);

    // Center Logo
    if (logoActive) {
      const badgePad = logoOuterSize * 0.08;
      ctx.fillStyle = bg;
      roundedRectPath(
        ctx,
        centerX - logoOuterSize / 2,
        centerY - logoOuterSize / 2,
        logoOuterSize,
        logoOuterSize,
        logoOuterSize * 0.24
      );
      ctx.fill();
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = Math.max(1.5, w * 0.004);
      ctx.stroke();
      ctx.globalAlpha = 1;

      const innerSz = logoOuterSize - badgePad * 4;
      if (customLogoImg) {
        ctx.save();
        roundedRectPath(
          ctx,
          centerX - innerSz / 2,
          centerY - innerSz / 2,
          innerSz,
          innerSz,
          innerSz * 0.18
        );
        ctx.clip();
        ctx.drawImage(customLogoImg, centerX - innerSz / 2, centerY - innerSz / 2, innerSz, innerSz);
        ctx.restore();
      } else if (style.logoPreset && style.logoPreset !== 'none') {
        drawPresetLogoOnCanvas(ctx, style.logoPreset, centerX, centerY, innerSz * 0.9, fg);
      }
    }

    // Frame Banner Text
    if (frame === 'pill_bottom' || frame === 'badge_top') {
      const fontPx = Math.max(16, Math.round(w * 0.044));
      ctx.font = `800 ${fontPx}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(labelTxt).width;

      if (frame === 'pill_bottom') {
        const pillW = Math.min(w - layout.outerPad * 2, Math.max(Math.round(w * 0.44), tw + Math.round(w * 0.12)));
        const pillH = Math.round(layout.bottomExtra * 0.68);
        const px0 = (w - pillW) / 2;
        const py0 = qrY0 + qrBox + (layout.bottomExtra - pillH) / 2 - Math.round(layout.outerPad * 0.18);
        ctx.fillStyle = fg;
        roundedRectPath(ctx, px0, py0, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.fillText(labelTxt, w / 2, py0 + pillH / 2 + 1);
      } else {
        const bandH = Math.round(layout.topExtra * 0.72);
        const bx0 = layout.outerPad;
        const by0 = layout.outerPad + (layout.topExtra - bandH) / 2 - Math.round(layout.outerPad * 0.18);
        const bw = w - layout.outerPad * 2;
        ctx.fillStyle = fg;
        roundedRectPath(ctx, bx0, by0, bw, bandH, Math.round(w * 0.03));
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.fillText(labelTxt, w / 2, by0 + bandH / 2 + 1);
      }
    }
  }

  function buildSvgString(matrixObj, style, customLogoDataUrl) {
    const matrix = matrixObj.matrix;
    const n = matrix.length;
    const w = 1000;
    const layout = computeLayoutMetrics(w, style);
    const fg = style.fgColor || '#0F172A';
    const bg = style.bgColor || '#FFFFFF';
    const dot = style.dotStyle || 'rounded';
    const eye = style.eyeStyle || 'rounded';
    const frame = layout.frame;
    const labelTxt = escapeHtml(String(style.frameText || 'SCAN ME').trim().slice(0, 24) || 'SCAN ME');

    const qrBox = layout.widthPx - layout.outerPad * 2;
    const qrX0 = layout.outerPad;
    const qrY0 = layout.outerPad + layout.topExtra;
    const quiet = 4;
    const mod = qrBox / (n + quiet * 2);
    const originX = qrX0 + quiet * mod;
    const originY = qrY0 + quiet * mod;

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${layout.widthPx} ${layout.heightPx}" width="${layout.widthPx}" height="${layout.heightPx}">`);
    parts.push(`<rect width="${layout.widthPx}" height="${layout.heightPx}" fill="${frame === 'none' ? bg : '#F1F5F9'}"/>`);

    if (frame !== 'none') {
      const m = Math.round(layout.outerPad * 0.45);
      const rad = Math.round(w * 0.06);
      parts.push(`<rect x="${m}" y="${m}" width="${layout.widthPx - m * 2}" height="${layout.heightPx - m * 2}" rx="${rad}" fill="${bg}" stroke="#E2E8F0" stroke-width="3"/>`);
    }

    const logoActive = Boolean(customLogoDataUrl || (style.logoPreset && style.logoPreset !== 'none'));
    const centerX = originX + (n * mod) / 2;
    const centerY = originY + (n * mod) / 2;
    const logoOuterSize = n * mod * 0.24;
    const logoHalfClear = logoOuterSize / 2 + mod * 0.55;

    parts.push(`<g fill="${fg}">`);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!matrix[r][c] || isInFinder(r, c, n)) continue;
        const x0 = originX + c * mod;
        const y0 = originY + r * mod;
        if (logoActive) {
          const mx = x0 + mod / 2;
          const my = y0 + mod / 2;
          if (Math.abs(mx - centerX) < logoHalfClear && Math.abs(my - centerY) < logoHalfClear) continue;
        }
        if (dot === 'dots') {
          parts.push(`<circle cx="${(x0 + mod / 2).toFixed(2)}" cy="${(y0 + mod / 2).toFixed(2)}" r="${(mod * 0.39).toFixed(2)}"/>`);
        } else if (dot === 'rounded') {
          const pad = mod * 0.06;
          parts.push(`<rect x="${(x0 + pad).toFixed(2)}" y="${(y0 + pad).toFixed(2)}" width="${(mod - pad * 2).toFixed(2)}" height="${(mod - pad * 2).toFixed(2)}" rx="${(mod * 0.34).toFixed(2)}"/>`);
        } else if (dot === 'classy') {
          const pad = mod * 0.05;
          const hasLeft = c > 0 && matrix[r][c - 1] && !isInFinder(r, c - 1, n);
          const hasRight = c + 1 < n && matrix[r][c + 1] && !isInFinder(r, c + 1, n);
          const lx = hasLeft ? x0 - 0.3 : x0 + pad;
          const rx = hasRight ? x0 + mod + 0.3 : x0 + mod - pad;
          const rxRad = !hasLeft || !hasRight ? mod * 0.38 : 0;
          parts.push(`<rect x="${lx.toFixed(2)}" y="${(y0 + pad).toFixed(2)}" width="${(rx - lx).toFixed(2)}" height="${(mod - pad * 2).toFixed(2)}" rx="${rxRad.toFixed(2)}"/>`);
        } else {
          parts.push(`<rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${(mod + 0.35).toFixed(2)}" height="${(mod + 0.35).toFixed(2)}"/>`);
        }
      }
    }
    parts.push('</g>');

    // Finders
    [[0, 0], [0, n - 7], [n - 7, 0]].forEach(([fr, fc]) => {
      const x0 = originX + fc * mod;
      const y0 = originY + fr * mod;
      const s7 = mod * 7;
      if (eye === 'circle') {
        const cx = (x0 + s7 / 2).toFixed(2);
        const cy = (y0 + s7 / 2).toFixed(2);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${(s7 / 2).toFixed(2)}" fill="${fg}"/>`);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${(mod * 2.5).toFixed(2)}" fill="${bg}"/>`);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${(mod * 1.5).toFixed(2)}" fill="${fg}"/>`);
      } else if (eye === 'rounded') {
        parts.push(`<rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${s7.toFixed(2)}" height="${s7.toFixed(2)}" rx="${(mod * 1.9).toFixed(2)}" fill="${fg}"/>`);
        parts.push(`<rect x="${(x0 + mod).toFixed(2)}" y="${(y0 + mod).toFixed(2)}" width="${(mod * 5).toFixed(2)}" height="${(mod * 5).toFixed(2)}" rx="${(mod * 1.35).toFixed(2)}" fill="${bg}"/>`);
        parts.push(`<rect x="${(x0 + mod * 2).toFixed(2)}" y="${(y0 + mod * 2).toFixed(2)}" width="${(mod * 3).toFixed(2)}" height="${(mod * 3).toFixed(2)}" rx="${(mod * 0.9).toFixed(2)}" fill="${fg}"/>`);
      } else {
        parts.push(`<rect x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${s7.toFixed(2)}" height="${s7.toFixed(2)}" fill="${fg}"/>`);
        parts.push(`<rect x="${(x0 + mod).toFixed(2)}" y="${(y0 + mod).toFixed(2)}" width="${(mod * 5).toFixed(2)}" height="${(mod * 5).toFixed(2)}" fill="${bg}"/>`);
        parts.push(`<rect x="${(x0 + mod * 2).toFixed(2)}" y="${(y0 + mod * 2).toFixed(2)}" width="${(mod * 3).toFixed(2)}" height="${(mod * 3).toFixed(2)}" fill="${fg}"/>`);
      }
    });

    // Center logo
    if (logoActive) {
      const lx = centerX - logoOuterSize / 2;
      const ly = centerY - logoOuterSize / 2;
      const innerSz = logoOuterSize * 0.72;
      parts.push(`<rect x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" width="${logoOuterSize.toFixed(2)}" height="${logoOuterSize.toFixed(2)}" rx="${(logoOuterSize * 0.24).toFixed(2)}" fill="${bg}"/>`);
      if (customLogoDataUrl) {
        const ix = centerX - innerSz / 2;
        const iy = centerY - innerSz / 2;
        parts.push(`<image href="${escapeHtml(customLogoDataUrl)}" x="${ix.toFixed(2)}" y="${iy.toFixed(2)}" width="${innerSz.toFixed(2)}" height="${innerSz.toFixed(2)}" preserveAspectRatio="xMidYMid slice"/>`);
      } else if (LOGO_SVG_PATHS[style.logoPreset]) {
        const sc = (innerSz * 0.9) / 24;
        const tx = centerX - (innerSz * 0.9) / 2;
        const ty = centerY - (innerSz * 0.9) / 2;
        parts.push(`<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${sc.toFixed(4)})" stroke-linecap="round" stroke-linejoin="round" fill="none">`);
        LOGO_SVG_PATHS[style.logoPreset].forEach((sp) => {
          if (sp.d) {
            if (sp.fillSoft) parts.push(`<path d="${sp.d}" fill="${fg}" fill-opacity="0.14"/>`);
            if (sp.fill) parts.push(`<path d="${sp.d}" fill="${fg}"/>`);
            if (sp.stroke) parts.push(`<path d="${sp.d}" stroke="${fg}" stroke-width="2.1"/>`);
          } else if (typeof sp.cx === 'number') {
            parts.push(`<circle cx="${sp.cx}" cy="${sp.cy}" r="${sp.r || 1.5}" fill="${fg}"/>`);
          }
        });
        parts.push('</g>');
      }
    }

    if (frame === 'pill_bottom') {
      const pillW = Math.round(w * 0.56);
      const pillH = Math.round(layout.bottomExtra * 0.68);
      const px0 = (w - pillW) / 2;
      const py0 = qrY0 + qrBox + (layout.bottomExtra - pillH) / 2 - Math.round(layout.outerPad * 0.18);
      parts.push(`<rect x="${px0}" y="${py0}" width="${pillW}" height="${pillH}" rx="${pillH / 2}" fill="${fg}"/>`);
      parts.push(`<text x="${w / 2}" y="${py0 + pillH / 2 + 15}" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="44" fill="${bg}">${labelTxt}</text>`);
    } else if (frame === 'badge_top') {
      const bandH = Math.round(layout.topExtra * 0.72);
      const bx0 = layout.outerPad;
      const by0 = layout.outerPad + (layout.topExtra - bandH) / 2 - Math.round(layout.outerPad * 0.18);
      const bw = w - layout.outerPad * 2;
      parts.push(`<rect x="${bx0}" y="${by0}" width="${bw}" height="${bandH}" rx="${Math.round(w * 0.03)}" fill="${fg}"/>`);
      parts.push(`<text x="${w / 2}" y="${by0 + bandH / 2 + 15}" text-anchor="middle" font-family="Plus Jakarta Sans, Arial, sans-serif" font-weight="800" font-size="44" fill="${bg}">${labelTxt}</text>`);
    }

    parts.push('</svg>');
    return parts.join('');
  }

  // ==================== UI RENDERERS ====================
  function renderTypeGrid() {
    const grid = document.getElementById('qr-type-grid');
    if (!grid) return;
    grid.innerHTML = QR_TYPES.map((t) => {
      const active = state.activeType === t.id;
      return `
        <button
          type="button"
          onclick="qr.selectType('${t.id}')"
          class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} min-w-[74px] shrink-0 py-2.5 px-2.5 flex flex-col items-center justify-center gap-1">
          <span class="${active ? 'text-[#E2C584]' : 'text-stone-600'}">${getIconSvg(t.id, 'w-4 h-4')}</span>
          <span class="text-[10.5px] font-extrabold leading-tight truncate max-w-full">${t.label}</span>
        </button>`;
    }).join('');

    const pill = document.getElementById('qr-active-type-pill');
    const cur = QR_TYPES.find((t) => t.id === state.activeType);
    if (pill && cur) pill.innerText = cur.label;
  }

  function renderStyleControls() {
    // 1. Enamel Ink Discs Presets
    const presetGrid = document.getElementById('qr-preset-grid');
    if (presetGrid) {
      presetGrid.innerHTML = STYLE_PRESETS.map((p) => {
        const active =
          state.style.fgColor.toUpperCase() === p.fg.toUpperCase() &&
          state.style.bgColor.toUpperCase() === p.bg.toUpperCase();
        return `
          <button
            type="button"
            onclick="qr.applyPreset('${p.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} p-2 flex items-center gap-2 text-left">
            <span class="w-6 h-6 rounded-full border border-stone-300/80 shrink-0 flex items-center justify-center shadow-inner" style="background:${p.bg};">
              <span class="w-3 h-3 rounded-full" style="background:${p.fg};"></span>
            </span>
            <span class="text-[11px] font-extrabold truncate">${p.name}</span>
          </button>`;
      }).join('');
    }

    // Color inputs
    const fgInput = document.getElementById('qr-fg-color');
    const bgInput = document.getElementById('qr-bg-color');
    const fgHex = document.getElementById('qr-fg-hex');
    const bgHex = document.getElementById('qr-bg-hex');
    if (fgInput) fgInput.value = state.style.fgColor;
    if (bgInput) bgInput.value = state.style.bgColor;
    if (fgHex) fgHex.innerText = state.style.fgColor.toUpperCase();
    if (bgHex) bgHex.innerText = state.style.bgColor.toUpperCase();

    // 2. Dot styles
    const dotGrid = document.getElementById('qr-dot-grid');
    if (dotGrid) {
      const dotSvg = {
        square: '<rect x="3" y="3" width="8" height="8" fill="currentColor"/><rect x="13" y="3" width="8" height="8" fill="currentColor"/><rect x="3" y="13" width="8" height="8" fill="currentColor"/><rect x="13" y="13" width="8" height="8" fill="currentColor"/>',
        rounded: '<rect x="3" y="3" width="8" height="8" rx="2.5" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2.5" fill="currentColor"/><rect x="3" y="13" width="8" height="8" rx="2.5" fill="currentColor"/><rect x="13" y="13" width="8" height="8" rx="2.5" fill="currentColor"/>',
        dots: '<circle cx="7" cy="7" r="3.8" fill="currentColor"/><circle cx="17" cy="7" r="3.8" fill="currentColor"/><circle cx="7" cy="17" r="3.8" fill="currentColor"/><circle cx="17" cy="17" r="3.8" fill="currentColor"/>',
        classy: '<rect x="3" y="3" width="18" height="8" rx="4" fill="currentColor"/><rect x="3" y="13" width="8" height="8" rx="4" fill="currentColor"/><rect x="13" y="13" width="8" height="8" rx="4" fill="currentColor"/>',
      };
      dotGrid.innerHTML = DOT_STYLES.map((d) => {
        const active = state.style.dotStyle === d.id;
        return `
          <button
            type="button"
            onclick="qr.setDotStyle('${d.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} py-2.5 px-1.5 flex flex-col items-center gap-1.5">
            <svg class="w-5 h-5 ${active ? 'text-[#E2C584]' : 'text-stone-700'}" viewBox="0 0 24 24" fill="none">${dotSvg[d.id]}</svg>
            <span class="text-[10.5px] font-extrabold">${d.label}</span>
          </button>`;
      }).join('');
    }

    // 3. Eye styles
    const eyeGrid = document.getElementById('qr-eye-grid');
    if (eyeGrid) {
      const eyeSvg = {
        square: '<rect x="3" y="3" width="18" height="18" stroke="currentColor" stroke-width="3"/><rect x="8.5" y="8.5" width="7" height="7" fill="currentColor"/>',
        rounded: '<rect x="3" y="3" width="18" height="18" rx="4.5" stroke="currentColor" stroke-width="3"/><rect x="8.5" y="8.5" width="7" height="7" rx="2" fill="currentColor"/>',
        circle: '<circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="3"/><circle cx="12" cy="12" r="3.8" fill="currentColor"/>',
      };
      eyeGrid.innerHTML = EYE_STYLES.map((e) => {
        const active = state.style.eyeStyle === e.id;
        return `
          <button
            type="button"
            onclick="qr.setEyeStyle('${e.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} py-2.5 px-2 flex flex-col items-center gap-1.5">
            <svg class="w-5 h-5 ${active ? 'text-[#E2C584]' : 'text-stone-700'}" viewBox="0 0 24 24" fill="none">${eyeSvg[e.id]}</svg>
            <span class="text-[10.5px] font-extrabold">${e.label}</span>
          </button>`;
      }).join('');
    }

    // 4. ECC levels
    const eccGrid = document.getElementById('qr-ecc-grid');
    const effEcc = getEffectiveEcc();
    const logoNote = document.getElementById('qr-ecc-logo-note');
    if (logoNote) logoNote.classList.toggle('hidden', !hasActiveLogo());

    if (eccGrid) {
      eccGrid.innerHTML = ECC_LEVELS.map((l) => {
        const active = effEcc === l.id;
        return `
          <button
            type="button"
            onclick="qr.setEcc('${l.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} py-2 px-1 text-[11px] font-extrabold qr-num">
            ${l.label}
          </button>`;
      }).join('');
    }

    // 5. Brand panel controls
    const logoGrid = document.getElementById('qr-logo-preset-grid');
    if (logoGrid) {
      logoGrid.innerHTML = LOGO_PRESETS.map((lp) => {
        const active = !state.customLogoDataUrl && state.style.logoPreset === lp.id;
        const iconHtml =
          lp.id === 'none'
            ? '<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg>'
            : getIconSvg(lp.id, 'w-4 h-4');
        return `
          <button
            type="button"
            onclick="qr.setLogoPreset('${lp.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} py-2.5 px-1.5 flex flex-col items-center gap-1">
            <span class="${active ? 'text-[#E2C584]' : 'text-stone-600'}">${iconHtml}</span>
            <span class="text-[10px] font-extrabold truncate max-w-full">${lp.label}</span>
          </button>`;
      }).join('');
    }

    const customBar = document.getElementById('qr-logo-custom-bar');
    const customThumb = document.getElementById('qr-logo-custom-thumb');
    if (customBar && customThumb) {
      if (state.customLogoDataUrl) {
        customThumb.src = state.customLogoDataUrl;
        customBar.classList.remove('hidden');
      } else {
        customBar.classList.add('hidden');
      }
    }

    const frameGrid = document.getElementById('qr-frame-grid');
    if (frameGrid) {
      frameGrid.innerHTML = FRAME_STYLES.map((f) => {
        const active = state.style.frameStyle === f.id;
        return `
          <button
            type="button"
            onclick="qr.setFrameStyle('${f.id}')"
            class="qr-tile-option ${active ? 'qr-tile-option-active' : ''} py-2.5 px-2 text-[11px] font-extrabold">
            ${f.label}
          </button>`;
      }).join('');
    }

    const frameTextWrap = document.getElementById('qr-frame-text-wrap');
    if (frameTextWrap) {
      const needsLabel = state.style.frameStyle === 'pill_bottom' || state.style.frameStyle === 'badge_top';
      frameTextWrap.classList.toggle('hidden', !needsLabel);
    }

    updateContrastIndicator();
  }

  function showActiveTypeForm() {
    QR_TYPES.forEach((t) => {
      const formEl = document.getElementById(`qr-form-${t.id}`);
      if (formEl) formEl.classList.toggle('hidden', t.id !== state.activeType);
    });
    renderTypeGrid();
  }

  async function refreshPreview() {
    const payload = buildPayloadFromFields();
    const canvas = document.getElementById('qr-preview-canvas');
    const emptyEl = document.getElementById('qr-preview-empty');
    const metaEl = document.getElementById('qr-preview-meta');

    if (state.activeType === 'text') {
      const countEl = document.getElementById('qr-text-count');
      if (countEl) countEl.innerText = `${payload.length} karakter`;
    }

    if (!payload) {
      state.currentMatrix = null;
      if (canvas) canvas.classList.add('hidden');
      if (emptyEl) emptyEl.classList.remove('hidden');
      if (metaEl) metaEl.innerText = 'Masukkan konten untuk melihat pratinjau QR';
      return;
    }

    const effEcc = getEffectiveEcc();
    try {
      const matObj = await resolveMatrix(payload, effEcc);
      state.currentMatrix = matObj;
      if (emptyEl) emptyEl.classList.add('hidden');
      if (canvas) {
        canvas.classList.remove('hidden');
        renderQrToCanvas(canvas, matObj, state.style, state.customLogoImg, 640);
      }
      const typeInfo = QR_TYPES.find((t) => t.id === state.activeType);
      if (metaEl) {
        metaEl.innerText = `${typeInfo ? typeInfo.label : 'QR'} · ECC ${effEcc} · ${matObj.size}x${matObj.size} modul`;
      }
    } catch (err) {
      if (metaEl) metaEl.innerText = err.message || 'Konten terlalu panjang untuk QR';
    }
  }

  function schedulePreviewRefresh() {
    const payload = buildPayloadFromFields();
    if (!payload || typeof window.qrcode === 'function' || state.matrixCache.has(`${getEffectiveEcc()}::${payload}`)) {
      clearTimeout(matrixDebounceTimer);
      refreshPreview();
      return;
    }
    clearTimeout(matrixDebounceTimer);
    matrixDebounceTimer = setTimeout(() => {
      refreshPreview();
    }, 120);
  }

  // ==================== HISTORY & CRUD (0ms OPTIMISTIC) ====================
  function updateStatsUi() {
    const createdEl = document.getElementById('qr-stat-created');
    const scannedEl = document.getElementById('qr-stat-scanned');
    const pinnedEl = document.getElementById('qr-stat-pinned');
    const items = state.items || [];
    const created = state.stats.created_count != null ? state.stats.created_count : items.filter((i) => i.mode === 'created').length;
    const scanned = state.stats.scanned_count != null ? state.stats.scanned_count : items.filter((i) => i.mode === 'scanned').length;
    const pinned = state.stats.pinned_count != null ? state.stats.pinned_count : items.filter((i) => i.is_pinned).length;

    if (createdEl) createdEl.innerText = String(created);
    if (scannedEl) scannedEl.innerText = String(scanned);
    if (pinnedEl) pinnedEl.innerText = String(pinned);
  }

  function recomputeLocalStats() {
    state.stats = {
      total: state.items.length,
      created_count: state.items.filter((i) => i.mode === 'created').length,
      scanned_count: state.items.filter((i) => i.mode === 'scanned').length,
      pinned_count: state.items.filter((i) => i.is_pinned).length,
    };
    updateStatsUi();
  }

  function renderHistory() {
    const listEl = document.getElementById('qr-history-list');
    const emptyEl = document.getElementById('qr-history-empty');
    if (!listEl || !emptyEl) return;

    updateStatsUi();

    const q = (state.historySearch || '').trim().toLowerCase();
    const filtered = state.items.filter((item) => {
      if (state.historyFilter === 'created' && item.mode !== 'created') return false;
      if (state.historyFilter === 'scanned' && item.mode !== 'scanned') return false;
      if (state.historyFilter === 'pinned' && !item.is_pinned) return false;
      if (q) {
        const hay = `${item.title || ''} ${item.payload || ''} ${item.qr_type || ''} ${item.type_label || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Keep pinned on top
    filtered.sort((a, b) => {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) return a.is_pinned ? -1 : 1;
      return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
    });

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = filtered.map((item) => {
      const modeBadge =
        item.mode === 'scanned'
          ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#0D7A6F]/10 text-[#0D7A6F] border border-[#0D7A6F]/25">Dipindai</span>'
          : '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#171614] text-[#E2C584]">Dibuat</span>';
      const pinColor = item.is_pinned ? 'text-[#9A7126] bg-[#C69C4B]/15 border-[#C69C4B]/40' : 'text-stone-400 bg-[#F4F1EA] border-[#D5CEC2]';
      const typeLabel = TYPE_LABELS[item.qr_type] || item.type_label || 'QR';
      const snippet = String(item.payload || '').replace(/\s+/g, ' ');
      const shortDate = String(item.updated_at || '').slice(0, 16);
      const itemFg = (item.style && item.style.fgColor) || '#171614';
      const itemBg = (item.style && item.style.bgColor) || '#FFFFFF';

      return `
        <div class="qr-atelier-card p-3.5 space-y-3">
          <div class="flex items-start gap-3">
            <div class="relative qr-icon-tile w-10 h-10 rounded-xl text-stone-800 flex items-center justify-center shrink-0">
              ${getIconSvg(item.qr_type, 'w-5 h-5')}
              <span class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border border-stone-300 flex items-center justify-center" style="background:${escapeHtml(itemBg)};">
                <span class="w-1.5 h-1.5 rounded-full" style="background:${escapeHtml(itemFg)};"></span>
              </span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-xs sm:text-sm font-extrabold text-stone-900 truncate">${escapeHtml(item.title || typeLabel)}</h4>
                <div class="flex items-center gap-1 shrink-0">
                  ${modeBadge}
                </div>
              </div>
              <p class="text-[11px] font-mono text-stone-500 truncate mt-0.5">${escapeHtml(snippet)}</p>
              <div class="flex items-center gap-2 mt-1 text-[10px] font-bold text-stone-400">
                <span>${escapeHtml(typeLabel)}</span>
                <span>·</span>
                <span class="qr-num">${escapeHtml(shortDate)}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-1.5 pt-2 border-t border-stone-200/75">
            <button type="button" onclick="qr.openItemFullscreen(${item.id})" class="qr-btn-gold flex-1 py-2 px-2.5 rounded-xl text-[11px] font-extrabold">
              Tampilkan
            </button>
            <button type="button" onclick="qr.loadItemIntoStudio(${item.id})" class="qr-btn-ivory flex-1 py-2 px-2.5 rounded-xl text-[11px] font-extrabold">
              Edit Studio
            </button>
            <button type="button" onclick="qr.togglePin(${item.id})" aria-label="Sematkan" class="qr-press w-8 h-8 rounded-xl border ${pinColor} flex items-center justify-center shrink-0">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="${item.is_pinned ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </button>
            <button type="button" onclick="qr.openDeleteConfirm(${item.id})" aria-label="Hapus" class="qr-press w-8 h-8 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </div>`;
    }).join('');
  }

  async function fetchItems() {
    if (state.isLoadingItems) return;
    state.isLoadingItems = true;
    try {
      const data = await apiFetch('/api/qr/items', { method: 'GET' });
      const serverItems = Array.isArray(data.items) ? data.items : [];
      const pendingTemps = state.items.filter((i) => Number(i.id) < 0);
      state.items = [...pendingTemps, ...serverItems];
      if (data.stats && pendingTemps.length === 0) {
        state.stats = data.stats;
      } else {
        recomputeLocalStats();
      }
      renderHistory();
    } catch (e) {
      // Keep local items visible if offline
    } finally {
      state.isLoadingItems = false;
    }
  }

  function createOptimisticItem(payload, mode, qrType, title, styleObj) {
    const tempId = tempIdSeq--;
    const parsed = parsePayload(payload);
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const item = {
      id: tempId,
      mode: mode || 'created',
      qr_type: qrType || parsed.type,
      type_label: TYPE_LABELS[qrType || parsed.type] || parsed.type_label,
      title: (title || '').trim() || parsed.suggested_title,
      payload,
      style: Object.assign({}, styleObj || {}),
      is_pinned: false,
      created_at: nowStr,
      updated_at: nowStr,
    };

    state.items.unshift(item);
    recomputeLocalStats();
    renderHistory();

    apiFetch('/api/qr/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: item.payload,
        mode: item.mode,
        qr_type: item.qr_type,
        title: item.title,
        style: item.style,
      }),
    })
      .then((res) => {
        if (res && res.item) {
          const idx = state.items.findIndex((x) => x.id === tempId);
          if (idx >= 0) {
            state.items[idx] = res.item;
          }
          if (res.stats) state.stats = res.stats;
          else recomputeLocalStats();
          renderHistory();
        }
      })
      .catch(() => {
        // Revert temp item on failure
        state.items = state.items.filter((x) => x.id !== tempId);
        recomputeLocalStats();
        renderHistory();
      });

    return item;
  }

  // ==================== MODAL & 1:1 SWIPE HELPERS ====================
  function openSheetModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.remove('hidden');
    requestAnimationFrame(() => {
      el.classList.add('qr-open');
    });
  }

  function closeSheetModal(modalId, onClosed) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.classList.remove('qr-open');
    setTimeout(() => {
      el.classList.add('hidden');
      const panel = el.querySelector('.qr-sheet-panel');
      const backdrop = el.querySelector('.qr-sheet-backdrop');
      if (panel) {
        panel.style.transition = '';
        panel.style.transform = '';
      }
      if (backdrop) {
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }
      if (typeof onClosed === 'function') onClosed();
    }, 220);
  }

  function attachSheetSwipeDismiss(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.qrSwipeBound) return;
    handle.dataset.qrSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.qr-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.qr-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.qr-sheet-backdrop') : null,
      };
    };

    handle.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      startTime = Date.now();
      lastDy = 0;
      tracking = true;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = 'none';
      if (backdrop) backdrop.style.transition = 'none';
    }, { passive: true });

    handle.addEventListener('touchmove', (e) => {
      if (!tracking || e.touches.length !== 1) return;
      const dy = Math.max(0, e.touches[0].clientY - startY);
      lastDy = dy;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transform = `translateY(${dy}px)`;
      if (backdrop) backdrop.style.opacity = String(Math.max(0.15, 1 - dy / 280));
    }, { passive: true });

    const finishDrag = () => {
      if (!tracking) return;
      tracking = false;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = '';
      if (backdrop) backdrop.style.transition = '';
      const elapsed = Math.max(16, Date.now() - startTime);
      const velocity = lastDy / elapsed;
      if (lastDy > 75 || (lastDy > 20 && velocity > 0.45)) {
        if (panel) panel.style.transform = 'translateY(100%)';
        if (backdrop) backdrop.style.opacity = '0';
        haptic('light');
        closeFn();
      } else {
        if (panel) panel.style.transform = '';
        if (backdrop) backdrop.style.opacity = '';
      }
    };

    handle.addEventListener('touchend', finishDrag, { passive: true });
    handle.addEventListener('touchcancel', finishDrag, { passive: true });
  }

  // ==================== SCANNER ENGINE ====================
  async function decodeCanvasQr(canvas) {
    if (!canvas) return null;
    // 1. Native BarcodeDetector
    if ('BarcodeDetector' in window) {
      try {
        const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
        const codes = await detector.detect(canvas);
        if (codes && codes.length > 0 && codes[0].rawValue) {
          return String(codes[0].rawValue);
        }
      } catch (e) {}
    }

    // 2. jsQR fallback
    const ok = await ensureJsQrLib();
    if (ok && typeof window.jsQR === 'function') {
      try {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = window.jsQR(imgData.data, canvas.width, canvas.height, { inversionAttempts: 'attemptBoth' });
        if (code && code.data) return String(code.data);
      } catch (e) {}
    }
    return null;
  }

  function renderScanResult(rawText) {
    const parsed = parsePayload(rawText);
    state.lastScan = parsed;

    const card = document.getElementById('qr-scan-result-card');
    const iconEl = document.getElementById('qr-scan-type-icon');
    const badgeEl = document.getElementById('qr-scan-type-badge');
    const titleEl = document.getElementById('qr-scan-title');
    const structEl = document.getElementById('qr-scan-structured');
    const rawEl = document.getElementById('qr-scan-raw');
    const actBtn = document.getElementById('qr-scan-primary-action');
    const actLbl = document.getElementById('qr-scan-primary-label');

    if (iconEl) iconEl.innerHTML = getIconSvg(parsed.type, 'w-5 h-5');
    if (badgeEl) badgeEl.innerText = parsed.type_label;
    if (titleEl) titleEl.innerText = parsed.suggested_title;
    if (rawEl) rawEl.innerText = parsed.raw;

    // Structured details
    if (structEl) {
      const f = parsed.fields || {};
      const rows = [];
      if (parsed.type === 'wifi') {
        rows.push({ k: 'Nama Wi-Fi (SSID)', v: f.ssid || '-' });
        rows.push({ k: 'Keamanan', v: f.security || 'WPA' });
        rows.push({
          k: 'Kata Sandi',
          v: f.password || '(Tanpa sandi)',
          copyVal: f.password || '',
        });
      } else if (parsed.type === 'vcard') {
        if (f.name) rows.push({ k: 'Nama', v: f.name });
        if (f.org) rows.push({ k: 'Instansi', v: f.org });
        if (f.phone) rows.push({ k: 'Telepon', v: f.phone, copyVal: f.phone });
        if (f.email) rows.push({ k: 'Email', v: f.email, copyVal: f.email });
        if (f.url) rows.push({ k: 'Website', v: f.url });
      } else if (parsed.type === 'whatsapp') {
        if (f.phone) rows.push({ k: 'Nomor WA', v: `+${f.phone}`, copyVal: f.phone });
        if (f.message) rows.push({ k: 'Pesan Pembuka', v: f.message });
      } else if (parsed.type === 'qris') {
        if (f.merchant) rows.push({ k: 'Nama Merchant', v: f.merchant });
        if (f.city) rows.push({ k: 'Kota', v: f.city });
      } else if (parsed.type === 'location') {
        if (f.lat && f.lng) rows.push({ k: 'Koordinat', v: `${f.lat}, ${f.lng}`, copyVal: `${f.lat}, ${f.lng}` });
      } else if (parsed.type === 'email') {
        if (f.email) rows.push({ k: 'Email', v: f.email, copyVal: f.email });
        if (f.subject) rows.push({ k: 'Subjek', v: f.subject });
      } else if (parsed.type === 'phone') {
        if (f.phone) rows.push({ k: 'Nomor', v: f.phone, copyVal: f.phone });
      } else if (parsed.type === 'url') {
        if (f.host) rows.push({ k: 'Domain', v: f.host });
      }

      if (rows.length > 0) {
        structEl.innerHTML = rows.map((r) => `
          <div class="flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <div class="text-[10px] font-bold text-stone-500">${escapeHtml(r.k)}</div>
              <div class="font-extrabold text-stone-900 break-all">${escapeHtml(r.v)}</div>
            </div>
            ${
              r.copyVal
                ? `<button type="button" onclick="qr.copyText(${JSON.stringify(r.copyVal)}, 'Disalin ke clipboard')" class="qr-btn-ivory px-2.5 py-1 rounded-lg text-[10px] font-extrabold text-[#9A7126] shrink-0">Salin</button>`
                : ''
            }
          </div>
        `).join('');
        structEl.classList.remove('hidden');
      } else {
        structEl.innerHTML = '';
        structEl.classList.add('hidden');
      }
    }

    // Contextual primary action
    if (actBtn && actLbl) {
      const actionMap = {
        url: 'Buka Tautan',
        whatsapp: 'Buka WhatsApp',
        email: 'Kirim Email',
        phone: 'Hubungi Nomor',
        location: 'Buka di Peta',
      };
      if (actionMap[parsed.type]) {
        actLbl.innerText = actionMap[parsed.type];
        actBtn.classList.remove('hidden');
      } else {
        actBtn.classList.add('hidden');
      }
    }

    if (card) card.classList.remove('hidden');
  }

  function handleDecodedQr(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return;
    qr.stopCamera();
    haptic('medium');
    renderScanResult(clean);
    createOptimisticItem(clean, 'scanned', null, null, null);
    notify('QR Code berhasil dipindai');
  }

  function populateStudioFromPayload(rawText, styleOverride, customTitle) {
    const parsed = parsePayload(rawText);
    const f = parsed.fields || {};
    state.activeType = QR_TYPES.some((t) => t.id === parsed.type) ? parsed.type : 'text';

    if (state.activeType === 'url') {
      setVal('qr-val-url', f.url || parsed.raw);
    } else if (state.activeType === 'wifi') {
      setVal('qr-val-wifi-ssid', f.ssid || '');
      setVal('qr-val-wifi-pass', f.password || '');
      setVal('qr-val-wifi-sec', f.security || 'WPA');
      const hid = document.getElementById('qr-val-wifi-hidden');
      if (hid) hid.checked = Boolean(f.hidden);
      qr.onWifiSecChange();
    } else if (state.activeType === 'whatsapp') {
      setVal('qr-val-wa-phone', f.phone || '');
      setVal('qr-val-wa-msg', f.message || '');
    } else if (state.activeType === 'vcard') {
      setVal('qr-val-vc-name', f.name || '');
      setVal('qr-val-vc-phone', f.phone || '');
      setVal('qr-val-vc-org', f.org || '');
      setVal('qr-val-vc-email', f.email || '');
      setVal('qr-val-vc-url', f.url || '');
    } else if (state.activeType === 'email') {
      setVal('qr-val-em-addr', f.email || '');
      setVal('qr-val-em-subj', f.subject || '');
      setVal('qr-val-em-body', f.body || '');
    } else if (state.activeType === 'phone') {
      setVal('qr-val-phone', f.phone || parsed.raw);
    } else if (state.activeType === 'location') {
      setVal('qr-val-loc-lat', f.lat || '');
      setVal('qr-val-loc-lng', f.lng || '');
    } else {
      setVal('qr-val-text', parsed.raw);
    }

    if (styleOverride && typeof styleOverride === 'object') {
      state.style = Object.assign(defaultStyle(), styleOverride);
      const frameInput = document.getElementById('qr-frame-text');
      if (frameInput) frameInput.value = state.style.frameText || 'SCAN ME';
    }

    state.customLabel = customTitle || '';
    setVal('qr-input-label', state.customLabel);

    showActiveTypeForm();
    renderStyleControls();
    qr.switchTab('studio');
    qr.switchSubTab('content');
    schedulePreviewRefresh();
  }

  async function copyToClipboard(text, message) {
    const val = String(text || '');
    if (!val) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(val);
      } else {
        throw new Error('Fallback copy');
      }
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); } catch (err) {}
      document.body.removeChild(ta);
    }
    haptic('light');
    notify(message || 'Disalin ke clipboard');
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function buildFileSlug(title) {
    const base = String(title || 'shedapqr').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 36);
    return base || 'shedapqr';
  }

  // ==================== PUBLIC CONTROLLER ====================
  const qr = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        setVal('qr-val-url', 'https://github.com/DikyAriS/komplit-bot');
        renderTypeGrid();
        renderStyleControls();
        showActiveTypeForm();
        attachSheetSwipeDismiss('qr-fullscreen-drag-handle', () => qr.closeFullscreenSheet());
        ensureQrGeneratorLib().then((ok) => {
          if (ok) refreshPreview();
        });
      }
      refreshPreview();
      fetchItems();
    },

    switchTab(tab) {
      if (!['studio', 'scan', 'history'].includes(tab)) return;
      if (tab !== 'scan') qr.stopCamera();
      state.activeTab = tab;
      haptic('light');

      ['studio', 'scan', 'history'].forEach((t) => {
        const panel = document.getElementById(`qr-tab-${t}`);
        const dock = document.getElementById(`qr-dock-${t}`);
        if (panel) panel.classList.toggle('hidden', t !== tab);
        if (dock) dock.classList.toggle('qr-dock-active', t === tab);
      });

      if (tab === 'history') {
        renderHistory();
        fetchItems();
      }
    },

    switchSubTab(sub) {
      if (!['content', 'style', 'brand'].includes(sub)) return;
      state.subTab = sub;
      haptic('light');
      const order = ['content', 'style', 'brand'];
      const idx = order.indexOf(sub);
      const thumb = document.getElementById('qr-subtab-thumb');
      if (thumb) {
        thumb.style.transform = `translateX(${idx * 100}%)`;
      }
      const map = { content: 'qr-panel-content', style: 'qr-panel-style', brand: 'qr-panel-brand' };
      order.forEach((s) => {
        const panel = document.getElementById(map[s]);
        const btn = document.getElementById(`qr-subtab-btn-${s}`);
        const active = s === sub;
        if (panel) panel.classList.toggle('hidden', !active);
        if (btn) {
          btn.className = active
            ? 'qr-press relative z-10 py-2.5 px-2 rounded-xl text-xs font-extrabold text-stone-900 flex items-center justify-center gap-1.5'
            : 'qr-press relative z-10 py-2.5 px-2 rounded-xl text-xs font-bold text-stone-600 flex items-center justify-center gap-1.5';
        }
      });
    },

    selectType(typeId) {
      if (!QR_TYPES.some((t) => t.id === typeId)) return;
      state.activeType = typeId;
      haptic('light');
      showActiveTypeForm();
      schedulePreviewRefresh();
    },

    applyUrlPrefix(prefix) {
      const inp = document.getElementById('qr-val-url');
      if (!inp) return;
      const cur = inp.value.trim();
      if (!cur || /^https?:\/\/$/i.test(cur)) {
        inp.value = prefix;
      } else if (!cur.startsWith('http')) {
        inp.value = prefix + cur;
      }
      inp.focus();
      schedulePreviewRefresh();
    },

    onWifiSecChange() {
      const sec = getVal('qr-val-wifi-sec');
      const wrap = document.getElementById('qr-wifi-pass-wrap');
      if (wrap) wrap.classList.toggle('hidden', sec === 'nopass');
    },

    toggleWifiPassword() {
      const inp = document.getElementById('qr-val-wifi-pass');
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
    },

    onFieldChange() {
      schedulePreviewRefresh();
    },

    onLabelChange(val) {
      state.customLabel = String(val || '');
    },

    applyPreset(presetId) {
      const p = STYLE_PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      haptic('light');
      state.style.fgColor = p.fg;
      state.style.bgColor = p.bg;
      state.style.dotStyle = p.dot;
      state.style.eyeStyle = p.eye;
      renderStyleControls();
      refreshPreview();
    },

    setColor(key, hexVal) {
      if (!/^#[0-9a-fA-F]{6}$/.test(String(hexVal || ''))) return;
      state.style[key] = hexVal.toUpperCase();
      renderStyleControls();
      refreshPreview();
    },

    swapColors() {
      haptic('light');
      const oldFg = state.style.fgColor;
      state.style.fgColor = state.style.bgColor;
      state.style.bgColor = oldFg;
      renderStyleControls();
      refreshPreview();
    },

    setDotStyle(dotId) {
      haptic('light');
      state.style.dotStyle = dotId;
      renderStyleControls();
      refreshPreview();
    },

    setEyeStyle(eyeId) {
      haptic('light');
      state.style.eyeStyle = eyeId;
      renderStyleControls();
      refreshPreview();
    },

    setEcc(eccLevel) {
      haptic('light');
      state.style.ecc = eccLevel;
      renderStyleControls();
      schedulePreviewRefresh();
    },

    setLogoPreset(presetId) {
      haptic('light');
      state.customLogoDataUrl = '';
      state.customLogoImg = null;
      state.style.logoPreset = presetId;
      renderStyleControls();
      schedulePreviewRefresh();
    },

    handleLogoUpload(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        notify('Peringatan: Ukuran logo maksimal 4MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          // Resize uploaded logo safely to <= 256px square PNG dataUrl
          const maxDim = 256;
          const c = document.createElement('canvas');
          c.width = maxDim;
          c.height = maxDim;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, maxDim, maxDim);
          const compactUrl = c.toDataURL('image/png');
          const finalImg = new Image();
          finalImg.onload = () => {
            state.customLogoDataUrl = compactUrl;
            state.customLogoImg = finalImg;
            state.style.logoPreset = 'custom';
            renderStyleControls();
            schedulePreviewRefresh();
            notify('Logo kustom berhasil dipasang');
          };
          finalImg.src = compactUrl;
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
      inputEl.value = '';
    },

    clearCustomLogo() {
      haptic('light');
      state.customLogoDataUrl = '';
      state.customLogoImg = null;
      state.style.logoPreset = 'none';
      renderStyleControls();
      schedulePreviewRefresh();
    },

    setFrameStyle(frameId) {
      haptic('light');
      state.style.frameStyle = frameId;
      renderStyleControls();
      refreshPreview();
    },

    setFrameText(val) {
      state.style.frameText = String(val || '');
      refreshPreview();
    },

    resetStudio() {
      haptic('light');
      state.style = defaultStyle();
      state.customLogoDataUrl = '';
      state.customLogoImg = null;
      const frameInput = document.getElementById('qr-frame-text');
      if (frameInput) frameInput.value = 'SCAN ME';
      renderStyleControls();
      schedulePreviewRefresh();
      notify('Desain QR berhasil dikembalikan ke standar');
    },

    async downloadPng() {
      const payload = buildPayloadFromFields();
      if (!payload) {
        notify('Peringatan: Isi konten QR terlebih dahulu');
        return;
      }
      const matObj = await resolveMatrix(payload, getEffectiveEcc());
      const off = document.createElement('canvas');
      renderQrToCanvas(off, matObj, state.style, state.customLogoImg, 1200);
      const parsed = parsePayload(payload);
      const fname = `${buildFileSlug(state.customLabel || parsed.suggested_title)}.png`;
      off.toBlob((blob) => {
        if (blob) {
          triggerBlobDownload(blob, fname);
          notify('PNG resolusi tinggi berhasil diunduh');
        }
      }, 'image/png');
    },

    async downloadSvg() {
      const payload = buildPayloadFromFields();
      if (!payload) {
        notify('Peringatan: Isi konten QR terlebih dahulu');
        return;
      }
      const matObj = await resolveMatrix(payload, getEffectiveEcc());
      const svgStr = buildSvgString(matObj, state.style, state.customLogoDataUrl);
      const parsed = parsePayload(payload);
      const fname = `${buildFileSlug(state.customLabel || parsed.suggested_title)}.svg`;
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      triggerBlobDownload(blob, fname);
      notify('File vektor SVG berhasil diunduh');
    },

    async sendToTelegram() {
      const payload = buildPayloadFromFields();
      if (!payload) {
        notify('Peringatan: Isi konten QR terlebih dahulu');
        return;
      }
      try {
        notify('Memproses pengiriman QR ke Telegram...', '', 2200);
        const matObj = await resolveMatrix(payload, getEffectiveEcc());
        const off = document.createElement('canvas');
        renderQrToCanvas(off, matObj, state.style, state.customLogoImg, 1080);
        const dataUrl = off.toDataURL('image/png');
        const parsed = parsePayload(payload);
        await apiFetch('/api/qr/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payload,
            title: state.customLabel || parsed.suggested_title,
            image_base64: dataUrl,
            style: state.style,
          }),
        });
        notify('QR Code berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim ke Telegram: ${err.message || ''}`);
      }
    },

    saveCurrentQr() {
      const payload = buildPayloadFromFields();
      if (!payload) {
        notify('Peringatan: Isi konten QR terlebih dahulu');
        return;
      }
      const parsed = parsePayload(payload);
      const title = state.customLabel || parsed.suggested_title;
      const savedStyle = Object.assign({}, state.style);
      // Do not store multi-KB base64 inside SQLite style JSON
      if (savedStyle.logoPreset === 'custom') savedStyle.logoPreset = 'none';
      haptic('medium');
      createOptimisticItem(payload, 'created', state.activeType, title, savedStyle);
      notify('QR berhasil tersimpan ke Riwayat');
    },

    // ==================== FULLSCREEN QR SHEET ====================
    async openFullscreenSheet() {
      const payload = buildPayloadFromFields();
      if (!payload) {
        notify('Peringatan: Isi konten QR terlebih dahulu');
        return;
      }
      const parsed = parsePayload(payload);
      await qr.showPayloadFullscreen({
        title: state.customLabel || parsed.suggested_title,
        subtitle: parsed.type_label,
        payload,
        style: state.style,
        customLogoImg: state.customLogoImg,
      });
    },

    async openItemFullscreen(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      const mergedStyle = Object.assign(defaultStyle(), item.style || {});
      await qr.showPayloadFullscreen({
        title: item.title || item.type_label || 'ShedapQR',
        subtitle: item.type_label || TYPE_LABELS[item.qr_type] || 'QR Code',
        payload: item.payload,
        style: mergedStyle,
        customLogoImg: null,
      });
    },

    async showPayloadFullscreen(opts) {
      state.fullscreenItem = opts;
      const titleEl = document.getElementById('qr-fullscreen-title');
      const subEl = document.getElementById('qr-fullscreen-subtitle');
      const payloadEl = document.getElementById('qr-fullscreen-payload');
      const canvas = document.getElementById('qr-fullscreen-canvas');

      if (titleEl) titleEl.innerText = opts.title || 'ShedapQR';
      if (subEl) subEl.innerText = opts.subtitle || 'Arahkan kamera pemindai ke kode di bawah';
      if (payloadEl) payloadEl.innerText = opts.payload || '';

      openSheetModal('qr-fullscreen-sheet');
      const effEcc = opts.customLogoImg || (opts.style.logoPreset && opts.style.logoPreset !== 'none') ? 'H' : (opts.style.ecc || 'M');
      const matObj = await resolveMatrix(opts.payload, effEcc);
      if (canvas) {
        renderQrToCanvas(canvas, matObj, opts.style, opts.customLogoImg || null, 900);
      }
    },

    closeFullscreenSheet() {
      closeSheetModal('qr-fullscreen-sheet');
    },

    downloadFullscreenPng() {
      const canvas = document.getElementById('qr-fullscreen-canvas');
      if (!canvas || !state.fullscreenItem) return;
      const fname = `${buildFileSlug(state.fullscreenItem.title)}.png`;
      canvas.toBlob((blob) => {
        if (blob) {
          triggerBlobDownload(blob, fname);
          notify('PNG berhasil diunduh');
        }
      }, 'image/png');
    },

    async sendFullscreenToTelegram() {
      const canvas = document.getElementById('qr-fullscreen-canvas');
      if (!canvas || !state.fullscreenItem) return;
      try {
        notify('Memproses pengiriman QR ke Telegram...', '', 2000);
        await apiFetch('/api/qr/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            payload: state.fullscreenItem.payload,
            title: state.fullscreenItem.title,
            image_base64: canvas.toDataURL('image/png'),
            style: state.fullscreenItem.style,
          }),
        });
        notify('Berhasil terkirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim ke Telegram: ${err.message || ''}`);
      }
    },

    editFullscreenInStudio() {
      if (!state.fullscreenItem) return;
      const f = state.fullscreenItem;
      qr.closeFullscreenSheet();
      populateStudioFromPayload(f.payload, f.style, f.title);
    },

    copyFullscreenPayload() {
      if (!state.fullscreenItem) return;
      copyToClipboard(state.fullscreenItem.payload, 'Konten QR disalin');
    },

    // ==================== SCANNER ACTIONS ====================
    startSmartScan() {
      const tg = window.Telegram?.WebApp;
      if (tg && typeof tg.showScanQrPopup === 'function' && tg.platform && tg.platform !== 'unknown') {
        try {
          tg.showScanQrPopup({ text: 'Arahkan kamera ke kode QR' }, (text) => {
            if (text) {
              try { tg.closeScanQrPopup(); } catch (e) {}
              handleDecodedQr(text);
              return true;
            }
            return false;
          });
          return;
        } catch (e) {}
      }
      qr.startWebCamera();
    },

    async startWebCamera() {
      qr.stopCamera();
      const box = document.getElementById('qr-cam-box');
      const video = document.getElementById('qr-cam-video');
      const statusEl = document.getElementById('qr-cam-status');
      const torchBtn = document.getElementById('qr-cam-torch-btn');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        notify('Peringatan: Kamera web tidak didukung di browser ini, gunakan Pilih Gambar');
        return;
      }

      try {
        if (box) box.classList.remove('hidden');
        if (statusEl) statusEl.innerText = 'Menghubungkan kamera...';
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
        state.camStream = stream;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }
        if (statusEl) statusEl.innerText = 'Arahkan kamera ke kode QR...';

        // Torch check
        const track = stream.getVideoTracks()[0];
        if (torchBtn && track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities();
          torchBtn.classList.toggle('hidden', !(caps && caps.torch));
        }

        // Preload jsQR if BarcodeDetector is absent
        if (!('BarcodeDetector' in window)) {
          ensureJsQrLib();
        }

        const off = document.createElement('canvas');
        const loop = async () => {
          if (!state.camStream) return;
          const now = Date.now();
          if (video && video.readyState >= 2 && now - state.camLastTick > 110) {
            state.camLastTick = now;
            const vw = video.videoWidth || 640;
            const vh = video.videoHeight || 640;
            const targetW = Math.min(vw, 720);
            const scale = targetW / vw;
            off.width = targetW;
            off.height = Math.round(vh * scale);
            const ctx = off.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(video, 0, 0, off.width, off.height);
            const text = await decodeCanvasQr(off);
            if (text) {
              handleDecodedQr(text);
              return;
            }
          }
          state.camRafId = requestAnimationFrame(loop);
        };
        state.camRafId = requestAnimationFrame(loop);
      } catch (err) {
        qr.stopCamera();
        notify('Peringatan: Izin kamera ditolak atau tidak tersedia');
      }
    },

    async toggleTorch() {
      if (!state.camStream) return;
      const track = state.camStream.getVideoTracks()[0];
      if (!track || typeof track.applyConstraints !== 'function') return;
      try {
        state.camTorchOn = !state.camTorchOn;
        await track.applyConstraints({ advanced: [{ torch: state.camTorchOn }] });
      } catch (e) {
        notify('Peringatan: Lampu senter belum didukung pada perangkat ini');
      }
    },

    stopCamera() {
      if (state.camRafId) {
        cancelAnimationFrame(state.camRafId);
        state.camRafId = null;
      }
      if (state.camStream) {
        state.camStream.getTracks().forEach((tr) => {
          try { tr.stop(); } catch (e) {}
        });
        state.camStream = null;
      }
      state.camTorchOn = false;
      const video = document.getElementById('qr-cam-video');
      if (video) video.srcObject = null;
      const box = document.getElementById('qr-cam-box');
      if (box) box.classList.add('hidden');
      const torchBtn = document.getElementById('qr-cam-torch-btn');
      if (torchBtn) torchBtn.classList.add('hidden');
    },

    scanFromFile(inputEl) {
      const file = inputEl && inputEl.files && inputEl.files[0];
      if (!file) return;
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        try {
          const passes = [1400, 900, 560];
          let decoded = null;
          for (const maxDim of passes) {
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(img.width * scale));
            c.height = Math.max(1, Math.round(img.height * scale));
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.drawImage(img, 0, 0, c.width, c.height);
            decoded = await decodeCanvasQr(c);
            if (decoded) break;
          }
          if (decoded) {
            handleDecodedQr(decoded);
          } else {
            notify('Peringatan: Tidak ditemukan kode QR yang terbaca pada gambar');
          }
        } finally {
          URL.revokeObjectURL(objUrl);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        notify('Gagal membaca berkas gambar');
      };
      img.src = objUrl;
      inputEl.value = '';
    },

    executeScanAction() {
      const scan = state.lastScan;
      if (!scan) return;
      let targetUrl = '';
      if (scan.type === 'url') targetUrl = (scan.fields && scan.fields.url) || scan.raw;
      else if (scan.type === 'whatsapp') targetUrl = scan.raw;
      else if (scan.type === 'email') targetUrl = scan.raw;
      else if (scan.type === 'phone') targetUrl = scan.raw.startsWith('tel:') ? scan.raw : `tel:${scan.raw}`;
      else if (scan.type === 'location') {
        const f = scan.fields || {};
        targetUrl = f.url || (f.lat && f.lng ? `https://maps.google.com/?q=${f.lat},${f.lng}` : '');
      }
      if (!targetUrl) return;
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    },

    copyScanResult() {
      if (!state.lastScan) return;
      copyToClipboard(state.lastScan.raw, 'Isi QR disalin');
    },

    copyText(txt, msg) {
      copyToClipboard(txt, msg);
    },

    loadScanIntoStudio() {
      if (!state.lastScan) return;
      populateStudioFromPayload(state.lastScan.raw, null, state.lastScan.suggested_title);
    },

    // ==================== HISTORY ACTIONS ====================
    setHistoryFilter(filter) {
      state.historyFilter = filter || 'all';
      haptic('light');
      ['all', 'created', 'scanned', 'pinned'].forEach((f) => {
        const btn = document.getElementById(`qr-filter-${f}`);
        if (btn) btn.classList.toggle('qr-chip-active', f === state.historyFilter);
      });
      renderHistory();
    },

    setHistorySearch(q) {
      state.historySearch = String(q || '');
      renderHistory();
    },

    loadItemIntoStudio(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      haptic('light');
      populateStudioFromPayload(item.payload, item.style, item.title);
    },

    async togglePin(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      if (Number(item.id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      const nextPin = !item.is_pinned;
      item.is_pinned = nextPin;
      haptic('light');
      recomputeLocalStats();
      renderHistory();

      try {
        const res = await apiFetch(`/api/qr/items/${itemId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_pinned: nextPin }),
        });
        if (res.stats) state.stats = res.stats;
        updateStatsUi();
      } catch (err) {
        item.is_pinned = !nextPin;
        recomputeLocalStats();
        renderHistory();
        notify('Gagal memperbarui pin');
      }
    },

    openDeleteConfirm(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      if (Number(item.id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      state.pendingDeleteId = itemId;
      const descEl = document.getElementById('qr-delete-confirm-desc');
      if (descEl) {
        descEl.innerText = `QR "${item.title || item.type_label || 'Tanpa Judul'}" akan dihapus secara permanen dan tidak bisa dikembalikan.`;
      }
      haptic('light');
      openSheetModal('qr-delete-confirm-modal');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      closeSheetModal('qr-delete-confirm-modal');
    },

    async confirmDeleteItem() {
      const targetId = state.pendingDeleteId;
      qr.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.items[idx];

      // 0ms optimistic removal
      state.items.splice(idx, 1);
      haptic('medium');
      recomputeLocalStats();
      renderHistory();
      notify('QR berhasil dihapus dari riwayat');

      try {
        const res = await apiFetch(`/api/qr/items/${targetId}`, { method: 'DELETE' });
        if (res.stats) {
          state.stats = res.stats;
          updateStatsUi();
        }
      } catch (err) {
        state.items.splice(idx, 0, removed);
        recomputeLocalStats();
        renderHistory();
        notify(`Gagal menghapus QR: ${err.message || ''}`);
      }
    },
  };

  window.qr = qr;
  window.ShedapQR = qr;
  window.qrInitApp = function () {
    qr.init();
  };
})();
