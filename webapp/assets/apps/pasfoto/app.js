(function () {
  'use strict';

  const DEFAULT_SIZES = {
    '2x3': { id: '2x3', label: '2x3 cm', disp: '2×3 cm', desc: 'Kartu Anggota & Pelajar', w_px: 255, h_px: 330 },
    '3x4': { id: '3x4', label: '3x4 cm', disp: '3×4 cm', desc: 'KTP, Ijazah, CPNS & SKCK', w_px: 330, h_px: 450 },
    '4x6': { id: '4x6', label: '4x6 cm', disp: '4×6 cm', desc: 'Lamaran Kerja & Buku Nikah', w_px: 450, h_px: 660 },
    '35x45': { id: '35x45', label: '3.5x4.5 cm', disp: '3.5×4.5 cm', desc: 'Paspor & Visa Schengen', w_px: 413, h_px: 531 },
    '5x5': { id: '5x5', label: '5x5 cm', disp: '5×5 cm', desc: 'Visa AS & Internasional', w_px: 600, h_px: 600 },
  };

  const DEFAULT_BGS = {
    keep: { id: 'keep', label: 'Asli', hex: '' },
    red: { id: 'red', label: 'Merah Resmi', hex: '#CC1B2B' },
    blue: { id: 'blue', label: 'Biru Resmi', hex: '#0B4EA2' },
    white: { id: 'white', label: 'Putih Visa', hex: '#FFFFFF' },
    gray: { id: 'gray', label: 'Abu Studio', hex: '#E5E7EB' },
  };

  const DEFAULT_SHEETS = {
    '4r': { id: '4r', label: 'Kertas 4R (10x15 cm)', shortLabel: '4R (10×15 cm)', w_px: 1205, h_px: 1795 },
    a4: { id: 'a4', label: 'Kertas A4 (21x29.7 cm)', shortLabel: 'A4 (21×29.7 cm)', w_px: 2480, h_px: 3508 },
  };

  const TAB_INDEX = { format: 0, frame: 1, print: 2 };

  const state = {
    initialized: false,
    userId: 'default',
    busy: false,
    activeTab: 'format',
    sourceFile: null,
    previewObjectUrl: '',
    sizes: Object.assign({}, DEFAULT_SIZES),
    backgrounds: Object.assign({}, DEFAULT_BGS),
    sheets: Object.assign({}, DEFAULT_SHEETS),
    sizeKey: '3x4',
    bgKey: 'red',
    customBgHex: '#CC1B2B',
    sheetKey: '4r',
    copies: 0,
    cutLines: true,
    zoom: 1.0,
    offsetX: 0.0,
    offsetY: 0.0,
    brightness: 1.0,
    contrast: 1.0,
    showGuide: true,
    resultVariant: 'single',
    activeResult: null,
    items: [],
    stats: { total_count: 0, total_size_label: '0 B' },
    archiveStatus: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
    archiveError: '',
    archiveAbort: null,
    pendingDeleteId: null,
  };

  function resolveUserId() {
    try {
      const tgUser =
        window.Telegram &&
        window.Telegram.WebApp &&
        window.Telegram.WebApp.initDataUnsafe &&
        window.Telegram.WebApp.initDataUnsafe.user;
      if (tgUser && tgUser.id) return String(tgUser.id);
    } catch (e) {}
    return 'default';
  }

  function withUserId(url) {
    const uid = encodeURIComponent(state.userId || 'default');
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}user_id=${uid}`;
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function middleTruncate(text, maxLen) {
    const s = String(text || '');
    const limit = maxLen || 28;
    if (s.length <= limit) return s;
    const head = Math.ceil((limit - 1) * 0.58);
    const tail = Math.floor((limit - 1) * 0.42);
    return `${s.slice(0, head)}…${s.slice(s.length - tail)}`;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function haptic(level) {
    try {
      const hf = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback;
      if (hf && hf.impactOccurred) hf.impactOccurred(level || 'light');
    } catch (e) {}
  }

  function notify(msg) {
    if (typeof window.showToast === 'function') {
      window.showToast(msg);
    }
  }

  function setText(id, txt) {
    const el = document.getElementById(id);
    if (el) el.innerText = String(txt == null ? '' : txt);
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = String(val == null ? '' : val);
  }

  function getVal(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '') : '';
  }

  async function apiJson(url, opts) {
    const options = Object.assign({ cache: 'no-store' }, opts || {});
    let finalUrl = withUserId(url);
    if (!options.method || options.method.toUpperCase() === 'GET') {
      finalUrl += `&_t=${Date.now()}`;
    }
    const resp = await fetch(finalUrl, options);
    const rawText = await resp.text();
    let data = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (e) {
      data = {};
    }
    if (!resp.ok || data.status === 'error') {
      throw new Error(data.error || `Gagal terhubung ke server (${resp.status}).`);
    }
    return data;
  }

  function fileUrl(itemId, variant, asDownload) {
    const dlParam = asDownload ? '&download=1' : '';
    return `${withUserId(`/api/pasfoto/items/${itemId}/file/${variant}`)}${dlParam}&_t=${Date.now()}`;
  }

  function getActiveBgInfo() {
    if (state.bgKey === 'custom') {
      const hex = String(state.customBgHex || '#CC1B2B').toUpperCase();
      return { id: 'custom', label: 'Kustom', shortLabel: 'Kustom', hex };
    }
    const base = state.backgrounds[state.bgKey] || DEFAULT_BGS.red;
    const shortMap = {
      keep: 'Asli',
      red: 'Merah',
      blue: 'Biru',
      white: 'Putih',
      gray: 'Abu',
    };
    return {
      id: base.id,
      label: base.label,
      shortLabel: shortMap[base.id] || base.label,
      hex: base.hex || '#191D24',
    };
  }

  function computeSheetLayout(photoW, photoH, sheetKey, copies) {
    const sheet = state.sheets[sheetKey] || DEFAULT_SHEETS['4r'];
    const sheetW = Number(sheet.w_px || 1205);
    const sheetH = Number(sheet.h_px || 1795);
    const gap = 24;
    const margin = 44;
    const footerReserved = 54;

    const usableW = Math.max(photoW, sheetW - 2 * margin);
    const usableH = Math.max(photoH, sheetH - 2 * margin - footerReserved);
    const cols = Math.max(1, Math.floor((usableW + gap) / (photoW + gap)));
    const rows = Math.max(1, Math.floor((usableH + gap) / (photoH + gap)));
    const maxCopies = cols * rows;

    const req = Number(copies || 0);
    const count = req <= 0 ? maxCopies : Math.min(maxCopies, req);

    const gridW = cols * photoW + (cols - 1) * gap;
    const usedRows = Math.max(1, Math.ceil(count / cols));
    const gridH = usedRows * photoH + (usedRows - 1) * gap;
    const startX = Math.max(margin, Math.floor((sheetW - gridW) / 2));
    const availTop = sheetH - footerReserved;
    const startY = Math.max(margin, Math.floor((availTop - gridH) / 2));

    const positions = [];
    for (let i = 0; i < count; i += 1) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      positions.push({
        x: startX + c * (photoW + gap),
        y: startY + r * (photoH + gap),
      });
    }

    return {
      sheetW,
      sheetH,
      cols,
      rows,
      maxCopies,
      count,
      positions,
      shortLabel: sheet.shortLabel || (sheetKey === 'a4' ? 'A4 (21×29.7 cm)' : '4R (10×15 cm)'),
    };
  }

  function syncSlidersFromState() {
    setVal('pf-zoom', state.zoom.toFixed(2));
    setVal('pf-offset-x', state.offsetX.toFixed(2));
    setVal('pf-offset-y', state.offsetY.toFixed(2));
    setVal('pf-brightness', state.brightness.toFixed(2));
    setVal('pf-contrast', state.contrast.toFixed(2));

    setText('pf-zoom-val', `${state.zoom.toFixed(2)}×`);
    setText('pf-ox-val', `${Math.round(state.offsetX * 100)}%`);
    setText('pf-oy-val', `${Math.round(state.offsetY * 100)}%`);
    setText('pf-bright-val', `${Math.round(state.brightness * 100)}%`);
    setText('pf-contrast-val', `${Math.round(state.contrast * 100)}%`);
  }

  function renderBlueprintPreview() {
    const size = state.sizes[state.sizeKey] || DEFAULT_SIZES['3x4'];
    const bg = getActiveBgInfo();
    const layout = computeSheetLayout(size.w_px, size.h_px, state.sheetKey, state.copies);

    const bp = document.getElementById('pf-sheet-blueprint');
    if (bp) {
      const targetH = state.sheetKey === 'a4' ? 124 : 122;
      const targetW = Math.round((targetH * layout.sheetW) / layout.sheetH);
      bp.style.width = `${targetW}px`;
      bp.style.height = `${targetH}px`;

      const scale = targetW / layout.sheetW;
      const cellW = Math.max(4, size.w_px * scale);
      const cellH = Math.max(4, size.h_px * scale);

      const slotsHtml = layout.positions
        .map((pos) => {
          const left = (pos.x * scale).toFixed(2);
          const top = (pos.y * scale).toFixed(2);
          const borderStyle = state.cutLines
            ? '1px solid rgba(100,116,139,0.55)'
            : '1px solid rgba(17,20,26,0.12)';
          const fillColor = state.bgKey === 'keep' ? '#252B36' : bg.hex;
          const imgHtml = state.previewObjectUrl
            ? `<img src="${escHtml(state.previewObjectUrl)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;opacity:0.92;" />`
            : `<span style="display:block;width:44%;height:44%;border-radius:999px;background:rgba(255,255,255,0.45);margin:auto;"></span>`;
          return `<div style="position:absolute;left:${left}px;top:${top}px;width:${cellW.toFixed(2)}px;height:${cellH.toFixed(2)}px;background:${escHtml(fillColor)};border:${borderStyle};display:flex;align-items:center;overflow:hidden;box-sizing:border-box;">${imgHtml}</div>`;
        })
        .join('');

      bp.innerHTML = `
        ${slotsHtml}
        <div style="position:absolute;left:5px;right:5px;bottom:2px;height:2px;border-radius:2px;background:#CBD5E1;"></div>
      `;
    }

    const sheetUpper = state.sheetKey.toUpperCase();
    setText(
      'pf-blueprint-summary',
      `${sheetUpper} · ${layout.cols}×${layout.rows} (${layout.count} foto${state.copies === 0 ? ' penuh' : ''})`
    );
    setText(
      'pf-copies-caption',
      state.copies === 0 ? `Penuh ${layout.maxCopies}×` : `${layout.count} dari maks ${layout.maxCopies}×`
    );

    const sizeDisp = size.disp || size.label;
    setText('pf-dock-summary', `${sizeDisp} · ${bg.label}`);
    setText('pf-dock-sub', `${sheetUpper} · ${layout.count} foto · 300 DPI`);
  }

  function updateViewfinder() {
    const size = state.sizes[state.sizeKey] || DEFAULT_SIZES['3x4'];
    const bg = getActiveBgInfo();
    const sizeDisp = size.disp || size.label;

    setText('pf-top-spec', `${sizeDisp} · 300 DPI`);
    setText('pf-hud-spec', `${size.w_px}×${size.h_px} px · 300 DPI`);
    setText('pf-hud-zoom', `${state.zoom.toFixed(2)}×`);
    setText('pf-hud-bg', bg.shortLabel);
    setText('pf-size-desc-label', size.desc || '');

    const codeText =
      state.bgKey === 'keep' ? 'Latar Asli Foto' : `${bg.label} · ${String(bg.hex).toUpperCase()}`;
    setText('pf-bg-code-label', codeText);

    const bgDot = document.getElementById('pf-bg-dot');
    if (bgDot) {
      bgDot.style.background =
        state.bgKey === 'keep'
          ? 'linear-gradient(135deg, #374151, #111827)'
          : bg.hex;
    }

    const customDot = document.getElementById('pf-custom-dot');
    if (customDot && state.bgKey === 'custom') {
      customDot.style.background = state.customBgHex;
    }

    setText(
      'pf-bg-note-text',
      state.bgKey === 'keep'
        ? 'Latar asli foto dipertahankan tanpa segmentasi AI.'
        : `Latar ${bg.label} (${bg.hex}) diganti otomatis AI U2NET saat proses 300 DPI.`
    );

    const frame = document.getElementById('pf-stage-frame');
    if (frame) {
      const scale = Math.min(204 / size.w_px, 232 / size.h_px);
      frame.style.width = `${Math.round(size.w_px * scale)}px`;
      frame.style.height = `${Math.round(size.h_px * scale)}px`;
      frame.style.backgroundColor = state.bgKey === 'keep' ? '#191D24' : bg.hex;
    }

    const img = document.getElementById('pf-preview-img');
    const empty = document.getElementById('pf-empty-stage');
    const guide = document.getElementById('pf-guide-overlay');
    const hint = document.getElementById('pf-gesture-hint');
    const hasPhoto = Boolean(state.previewObjectUrl);

    if (img) {
      img.classList.toggle('hidden', !hasPhoto);
      const txPct = (-state.offsetX * 45).toFixed(2);
      const tyPct = (-state.offsetY * 45).toFixed(2);
      img.style.transform = `translate(${txPct}%, ${tyPct}%) scale(${state.zoom.toFixed(3)})`;
      img.style.filter = `brightness(${state.brightness.toFixed(2)}) contrast(${state.contrast.toFixed(2)})`;
    }
    if (empty) empty.classList.toggle('hidden', hasPhoto);
    if (guide) guide.classList.toggle('hidden', !(hasPhoto && state.showGuide));
    if (hint) hint.classList.toggle('hidden', !hasPhoto);

    const guideBtn = document.getElementById('pf-guide-btn');
    if (guideBtn) {
      guideBtn.className = state.showGuide
        ? 'pf-btn pf-hover-chamber h-8 px-2.5 rounded-lg bg-white/18 border border-white/25 text-[11.5px] font-semibold text-white'
        : 'pf-btn pf-hover-chamber h-8 px-2.5 rounded-lg bg-white/[0.06] border border-white/10 text-[11.5px] font-semibold text-[#9CA3AF]';
    }

    const isModified =
      Math.abs(state.zoom - 1.0) > 0.01 ||
      Math.abs(state.offsetX) > 0.005 ||
      Math.abs(state.offsetY) > 0.005 ||
      Math.abs(state.brightness - 1.0) > 0.01 ||
      Math.abs(state.contrast - 1.0) > 0.01;
    const resetChip = document.getElementById('pf-reset-chip');
    if (resetChip) resetChip.classList.toggle('hidden', !isModified);

    syncSlidersFromState();
    renderBlueprintPreview();
  }

  function updateArchiveMeta() {
    const total = Number(state.items.length || 0);
    setText('pf-archive-count', String(total));
    const sizeLabel = (state.stats && state.stats.total_size_label) || '0 B';
    if (state.archiveStatus === 'loading' && !total) {
      setText('pf-archive-stats', 'Memuat arsip dari server…');
    } else {
      setText('pf-archive-stats', `${total} proyek tersimpan · ${sizeLabel}`);
    }
  }

  function renderArchive() {
    updateArchiveMeta();
    const loadingEl = document.getElementById('pf-archive-loading');
    const errorEl = document.getElementById('pf-archive-error');
    const emptyEl = document.getElementById('pf-archive-empty');
    const gridEl = document.getElementById('pf-archive-grid');
    if (!gridEl) return;

    const showLoading = state.archiveStatus === 'loading' && !state.items.length;
    const showError = state.archiveStatus === 'error' && !state.items.length;
    const showEmpty = !showLoading && !showError && !state.items.length;

    if (loadingEl) loadingEl.classList.toggle('hidden', !showLoading);
    if (errorEl) {
      errorEl.classList.toggle('hidden', !showError);
      if (showError) setText('pf-archive-error-msg', state.archiveError || 'Gagal memuat arsip pas foto.');
    }
    if (emptyEl) emptyEl.classList.toggle('hidden', !showEmpty);

    if (showLoading || showError || showEmpty) {
      gridEl.innerHTML = '';
      return;
    }

    gridEl.innerHTML = state.items
      .map((item) => {
        const thumbUrl = fileUrl(item.id, 'single', false);
        const sizeLabel = item.size_label || item.size_key || '3x4 cm';
        const sheetKey = String(item.sheet_key || '4r').toUpperCase();
        const title = middleTruncate(item.title || `Pas Foto ${sizeLabel}`, 34);
        return `
          <article class="rounded-2xl bg-white border border-[var(--pf-border)] p-2.5 flex flex-col gap-2 shadow-sm">
            <button type="button" onclick="pasfoto.openArchiveItem(${Number(item.id)})" class="pf-btn relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-[#111317] border border-[var(--pf-border)] block text-left">
              <img src="${escHtml(thumbUrl)}" alt="${escHtml(title)}" loading="lazy" class="w-full h-full object-cover" />
              <span class="pf-mono absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#111317]/80 text-white text-[10px] font-semibold">
                ${escHtml(sizeLabel)}
              </span>
              <span class="pf-mono absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-white/90 text-[#111317] text-[10px] font-semibold">
                ${Number(item.copies || 1)}× ${escHtml(sheetKey)}
              </span>
            </button>

            <div class="min-w-0 px-0.5">
              <h4 class="text-[12.5px] font-bold text-[#111317] truncate">${escHtml(title)}</h4>
              <p class="pf-mono text-[10.5px] text-[#5A616E] truncate mt-0.5">Latar ${escHtml(item.bg_label || '-')}</p>
            </div>

            <div class="flex items-center gap-1.5 pt-0.5">
              <button type="button" onclick="pasfoto.openArchiveItem(${Number(item.id)})" class="pf-btn pf-hover-ink flex-1 py-1.5 px-2 rounded-lg bg-[#111317] text-white text-[11px] font-semibold">
                Buka
              </button>
              <button type="button" onclick="pasfoto.openDeleteConfirm(${Number(item.id)})" class="pf-btn w-8 h-7 rounded-lg bg-[#FDECE8] text-[#E5431F] flex items-center justify-center shrink-0" aria-label="Hapus item">
                <svg viewBox="0 0 20 20" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderLastProofBanner() {
    const btn = document.getElementById('pf-last-proof-btn');
    if (!btn) return;
    if (!state.activeResult || !state.activeResult.id) {
      btn.classList.add('hidden');
      return;
    }
    const item = state.activeResult;
    btn.classList.remove('hidden');
    const thumb = document.getElementById('pf-last-proof-thumb');
    if (thumb) thumb.src = fileUrl(item.id, 'single', false);
    setText('pf-last-proof-title', middleTruncate(item.title || `Pas Foto ${item.size_label}`, 36));
    setText(
      'pf-last-proof-sub',
      `${item.size_label} · ${Number(item.copies || 1)}× ${String(item.sheet_key || '4r').toUpperCase()} · 300 DPI`
    );
  }

  function renderResultSheetContent() {
    const item = state.activeResult;
    if (!item) return;

    setText('pf-res-title', middleTruncate(item.title || `Pas Foto ${item.size_label}`, 40));
    setText(
      'pf-res-meta',
      `${item.size_label} (${item.width_px}×${item.height_px} px) · ${Number(item.copies || 1)} foto · Latar ${item.bg_label || '-'}`
    );
    setText('pf-res-single-size', item.single_size_label || '300 DPI');
    setText('pf-res-sheet-size', item.sheet_size_label || String(item.sheet_key || '4r').toUpperCase());

    const isSingle = state.resultVariant !== 'sheet';
    const tabSingle = document.getElementById('pf-proof-tab-single');
    const tabSheet = document.getElementById('pf-proof-tab-sheet');
    if (tabSingle) {
      tabSingle.className = isSingle
        ? 'pf-btn py-1.5 px-2 rounded-lg text-[12px] font-bold bg-white text-[#111317] shadow-sm'
        : 'pf-btn py-1.5 px-2 rounded-lg text-[12px] font-semibold text-[#5A616E]';
    }
    if (tabSheet) {
      tabSheet.className = !isSingle
        ? 'pf-btn py-1.5 px-2 rounded-lg text-[12px] font-bold bg-white text-[#111317] shadow-sm'
        : 'pf-btn py-1.5 px-2 rounded-lg text-[12px] font-semibold text-[#5A616E]';
    }

    const img = document.getElementById('pf-proof-img');
    const loader = document.getElementById('pf-proof-loading');
    if (img && item.id) {
      if (loader) loader.classList.remove('hidden');
      img.onload = () => {
        if (loader) loader.classList.add('hidden');
      };
      img.onerror = () => {
        if (loader) loader.classList.add('hidden');
      };
      img.src = fileUrl(item.id, isSingle ? 'single' : 'sheet', false);
    }
  }

  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('aria-hidden', 'false');
    el.classList.add('pf-open');
    requestAnimationFrame(() => el.classList.add('pf-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute('aria-hidden', 'true');
    el.classList.remove('pf-visible');
    setTimeout(() => {
      el.classList.remove('pf-open');
      const panel = el.querySelector('.pf-sheet-panel');
      const backdrop = el.querySelector('.pf-sheet-backdrop');
      if (panel) {
        panel.style.transition = '';
        panel.style.transform = '';
      }
      if (backdrop) {
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }
    }, 240);
  }

  function bindSheetDrag(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.pfDragBound) return;
    handle.dataset.pfDragBound = '1';

    let pointerId = null;
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;

    const getLayers = () => {
      const modal = handle.closest('.pf-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.pf-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.pf-sheet-backdrop') : null,
      };
    };

    handle.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      pointerId = e.pointerId;
      startY = e.clientY;
      startTime = Date.now();
      lastDy = 0;
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(pointerId); } catch (err) {}
      }
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = 'none';
      if (backdrop) backdrop.style.transition = 'none';
    });

    handle.addEventListener('pointermove', (e) => {
      if (pointerId !== e.pointerId) return;
      const dy = Math.max(0, e.clientY - startY);
      lastDy = dy;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transform = `translateY(${dy}px)`;
      if (backdrop) backdrop.style.opacity = String(Math.max(0.15, 1 - dy / 300));
    });

    const finish = (e) => {
      if (pointerId !== e.pointerId) return;
      pointerId = null;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = '';
      if (backdrop) backdrop.style.transition = '';
      const vel = lastDy / Math.max(16, Date.now() - startTime);
      if (lastDy > 85 || (lastDy > 24 && vel > 0.45)) {
        if (panel) panel.style.transform = 'translateY(100%)';
        if (backdrop) backdrop.style.opacity = '0';
        haptic('light');
        closeFn();
      } else {
        if (panel) panel.style.transform = '';
        if (backdrop) backdrop.style.opacity = '';
      }
    };

    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  }

  function bindViewfinderGestures() {
    const frame = document.getElementById('pf-stage-frame');
    if (!frame || frame.dataset.pfGestureBound) return;
    frame.dataset.pfGestureBound = '1';

    const activePointers = new Map();
    let mode = 'idle'; // 'pan' | 'pinch'
    let startPanX = 0;
    let startPanY = 0;
    let startOx = 0;
    let startOy = 0;
    let startPinchDist = 0;
    let startZoom = 1.0;
    let lastTapAt = 0;

    function getPairDist() {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      return Math.hypot(dx, dy);
    }

    frame.addEventListener('pointerdown', (e) => {
      if (!state.previewObjectUrl) return;
      if (e.button && e.button !== 0) return;

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (frame.setPointerCapture) {
        try { frame.setPointerCapture(e.pointerId); } catch (err) {}
      }

      if (activePointers.size === 1) {
        mode = 'pan';
        startPanX = e.clientX;
        startPanY = e.clientY;
        startOx = state.offsetX;
        startOy = state.offsetY;
        frame.classList.add('pf-is-panning');
      } else if (activePointers.size === 2) {
        mode = 'pinch';
        startPinchDist = Math.max(10, getPairDist());
        startZoom = state.zoom;
      }
    });

    frame.addEventListener('pointermove', (e) => {
      if (!activePointers.has(e.pointerId) || !state.previewObjectUrl) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (mode === 'pinch' && activePointers.size >= 2) {
        const dist = getPairDist();
        if (dist > 0 && startPinchDist > 0) {
          state.zoom = clamp(startZoom * (dist / startPinchDist), 1.0, 2.4);
          updateViewfinder();
        }
      } else if (mode === 'pan' && activePointers.size === 1) {
        const rect = frame.getBoundingClientRect();
        const fw = Math.max(120, rect.width || 170);
        const fh = Math.max(140, rect.height || 232);
        const dx = e.clientX - startPanX;
        const dy = e.clientY - startPanY;
        // Drag kanan -> foto bergeser ke kanan -> offsetX mengecil agar backend crop konsisten
        const factor = 0.45 * Math.max(1.0, state.zoom);
        state.offsetX = clamp(startOx - dx / (fw * factor), -0.40, 0.40);
        state.offsetY = clamp(startOy - dy / (fh * factor), -0.40, 0.40);
        updateViewfinder();
      }
    });

    const endPointer = (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);

      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        mode = 'pan';
        startPanX = remaining.x;
        startPanY = remaining.y;
        startOx = state.offsetX;
        startOy = state.offsetY;
      } else if (activePointers.size === 0) {
        if (mode === 'pan' && state.previewObjectUrl) {
          const moved = Math.hypot(e.clientX - startPanX, e.clientY - startPanY);
          if (moved < 6) {
            const now = Date.now();
            if (now - lastTapAt < 280) {
              pasfoto.resetFraming();
              lastTapAt = 0;
            } else {
              lastTapAt = now;
            }
          }
        }
        mode = 'idle';
        frame.classList.remove('pf-is-panning');
      }
    };

    frame.addEventListener('pointerup', endPointer);
    frame.addEventListener('pointercancel', endPointer);

    frame.addEventListener(
      'wheel',
      (e) => {
        if (!state.previewObjectUrl) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.06 : -0.06;
        state.zoom = clamp(state.zoom + delta, 1.0, 2.4);
        updateViewfinder();
      },
      { passive: false }
    );
  }

  async function fetchItems() {
    if (state.archiveAbort) {
      try { state.archiveAbort.abort(); } catch (e) {}
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.archiveAbort = ctrl;
    state.archiveStatus = 'loading';
    state.archiveError = '';
    renderArchive();

    try {
      const res = await apiJson('/api/pasfoto/items?limit=40', {
        method: 'GET',
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (res.sizes && typeof res.sizes === 'object') {
        Object.keys(res.sizes).forEach((k) => {
          state.sizes[k] = Object.assign({}, DEFAULT_SIZES[k] || {}, res.sizes[k]);
        });
      }
      if (res.backgrounds && typeof res.backgrounds === 'object') {
        state.backgrounds = Object.assign({}, DEFAULT_BGS, res.backgrounds);
      }
      if (res.sheets && typeof res.sheets === 'object') {
        Object.keys(res.sheets).forEach((k) => {
          state.sheets[k] = Object.assign({}, DEFAULT_SHEETS[k] || {}, res.sheets[k]);
        });
      }
      state.items = Array.isArray(res.items) ? res.items : [];
      if (res.stats) state.stats = res.stats;
      state.archiveStatus = 'ready';
      renderArchive();
      updateViewfinder();
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      state.archiveStatus = 'error';
      state.archiveError = (err && err.message) || 'Gagal memuat arsip.';
      renderArchive();
    }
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

  const pasfoto = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        bindViewfinderGestures();
        bindSheetDrag('pf-result-drag', () => pasfoto.closeResultSheet());
        bindSheetDrag('pf-archive-drag', () => pasfoto.closeArchive());
        updateViewfinder();
      }
      fetchItems();
    },

    triggerUpload() {
      const input = document.getElementById('pf-file-input');
      if (input) input.click();
    },

    onFilePicked(fileList) {
      const file = fileList && fileList[0];
      if (!file) return;
      if (file.type && !file.type.startsWith('image/')) {
        notify('Pilih berkas gambar JPG, PNG, atau WebP');
        return;
      }

      state.sourceFile = file;
      if (state.previewObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        try { URL.revokeObjectURL(state.previewObjectUrl); } catch (e) {}
        state.previewObjectUrl = '';
      }
      try {
        if (typeof URL !== 'undefined' && URL.createObjectURL) {
          state.previewObjectUrl = URL.createObjectURL(file);
        }
      } catch (e) {}

      const img = document.getElementById('pf-preview-img');
      if (img) img.src = state.previewObjectUrl;

      setText('pf-upload-btn-label', 'Ganti Foto');
      const mb = file.size ? ` · ${(file.size / (1024 * 1024)).toFixed(file.size >= 1024 * 1024 ? 1 : 2)} MB` : '';
      setText('pf-file-meta', `${middleTruncate(file.name || 'foto.jpg', 24)}${mb}`);
      haptic('light');
      updateViewfinder();
    },

    switchTab(tabKey) {
      if (!Object.prototype.hasOwnProperty.call(TAB_INDEX, tabKey)) return;
      state.activeTab = tabKey;
      haptic('light');

      const ind = document.getElementById('pf-tab-indicator');
      if (ind) ind.style.transform = `translateX(${TAB_INDEX[tabKey] * 100}%)`;

      const tabBtns = document.querySelectorAll('#screen-pasfoto .pf-tab-btn');
      tabBtns.forEach((btn) => {
        const active = btn.dataset && btn.dataset.pfTab === tabKey;
        btn.classList.toggle('font-bold', active);
        btn.classList.toggle('font-semibold', !active);
        btn.classList.toggle('text-[#111317]', active);
        btn.classList.toggle('text-[#5A616E]', !active);
      });

      ['format', 'frame', 'print'].forEach((k) => {
        const panel = document.getElementById(`pf-panel-${k}`);
        if (panel) panel.classList.toggle('hidden', k !== tabKey);
      });
    },

    selectSize(sizeKey) {
      if (!state.sizes[sizeKey]) return;
      state.sizeKey = sizeKey;
      haptic('light');
      document.querySelectorAll('#screen-pasfoto .pf-size-card').forEach((btn) => {
        const active = btn.dataset && btn.dataset.pfSize === sizeKey;
        btn.classList.toggle('pf-active', active);
      });
      updateViewfinder();
    },

    selectBg(bgKey) {
      state.bgKey = bgKey;
      haptic('light');
      document.querySelectorAll('#screen-pasfoto .pf-swatch-btn').forEach((btn) => {
        const active = btn.dataset && btn.dataset.pfBg === bgKey;
        btn.classList.toggle('pf-active', active);
      });
      updateViewfinder();
    },

    onCustomBgChange(hex) {
      state.customBgHex = String(hex || '#CC1B2B').toUpperCase();
      pasfoto.selectBg('custom');
    },

    selectSheet(sheetKey) {
      if (!state.sheets[sheetKey]) return;
      state.sheetKey = sheetKey;
      haptic('light');
      document.querySelectorAll('#screen-pasfoto [data-pf-sheet]').forEach((btn) => {
        btn.classList.toggle('pf-active', btn.dataset.pfSheet === sheetKey);
      });
      renderBlueprintPreview();
    },

    selectCopies(count) {
      state.copies = Number(count || 0);
      haptic('light');
      document.querySelectorAll('#screen-pasfoto [data-pf-copies]').forEach((btn) => {
        btn.classList.toggle('pf-active', Number(btn.dataset.pfCopies) === state.copies);
      });
      renderBlueprintPreview();
    },

    onCutLinesChange() {
      const el = document.getElementById('pf-cut-lines');
      state.cutLines = Boolean(el && el.checked);
      haptic('light');
      renderBlueprintPreview();
    },

    onControlChange() {
      state.zoom = clamp(Number(getVal('pf-zoom') || 1.0), 1.0, 2.4);
      state.offsetX = clamp(Number(getVal('pf-offset-x') || 0), -0.40, 0.40);
      state.offsetY = clamp(Number(getVal('pf-offset-y') || 0), -0.40, 0.40);
      state.brightness = clamp(Number(getVal('pf-brightness') || 1.0), 0.80, 1.25);
      state.contrast = clamp(Number(getVal('pf-contrast') || 1.0), 0.85, 1.25);
      updateViewfinder();
    },

    nudgeZoom(delta) {
      state.zoom = clamp(Number((state.zoom + delta).toFixed(2)), 1.0, 2.4);
      haptic('light');
      updateViewfinder();
    },

    toggleGuide() {
      state.showGuide = !state.showGuide;
      haptic('light');
      updateViewfinder();
    },

    resetFraming() {
      state.zoom = 1.0;
      state.offsetX = 0.0;
      state.offsetY = 0.0;
      state.brightness = 1.0;
      state.contrast = 1.0;
      haptic('light');
      updateViewfinder();
    },

    async generate() {
      if (state.busy) return;
      if (!state.sourceFile) {
        notify('Pilih foto potret terlebih dahulu');
        pasfoto.triggerUpload();
        return;
      }

      const btn = document.getElementById('pf-generate-btn');
      const labelEl = document.getElementById('pf-generate-label');
      state.busy = true;
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.72';
      }
      if (labelEl) labelEl.innerText = 'Memproses AI…';
      haptic('medium');

      try {
        const fd = new FormData();
        fd.append('file', state.sourceFile);
        fd.append('size_key', state.sizeKey);
        fd.append('bg_key', state.bgKey);
        if (state.bgKey === 'custom') fd.append('custom_bg_hex', state.customBgHex);
        fd.append('zoom', state.zoom.toFixed(2));
        fd.append('offset_x', state.offsetX.toFixed(3));
        fd.append('offset_y', state.offsetY.toFixed(3));
        fd.append('brightness', state.brightness.toFixed(2));
        fd.append('contrast', state.contrast.toFixed(2));
        fd.append('sheet_key', state.sheetKey);
        fd.append('copies', String(state.copies || 0));
        fd.append('add_cut_lines', state.cutLines ? '1' : '0');

        const titleVal = getVal('pf-title-input').trim();
        if (titleVal) fd.append('title', titleVal);

        const res = await apiJson('/api/pasfoto/generate', { method: 'POST', body: fd });
        if (res && res.item) {
          state.activeResult = res.item;
          state.resultVariant = 'single';
          state.items = [res.item, ...state.items.filter((x) => x.id !== res.item.id)];
          if (res.stats) state.stats = res.stats;
          state.archiveStatus = 'ready';
          renderArchive();
          renderLastProofBanner();
          pasfoto.openCurrentResult();
        }
        haptic('medium');
        notify('Pas foto 300 DPI siap');
      } catch (err) {
        notify((err && err.message) || 'Gagal memproses pas foto');
      } finally {
        state.busy = false;
        if (btn) {
          btn.disabled = false;
          btn.style.opacity = '1';
        }
        if (labelEl) labelEl.innerText = 'Proses 300 DPI';
      }
    },

    openCurrentResult() {
      if (!state.activeResult) return;
      renderResultSheetContent();
      openSheet('pf-result-sheet');
      haptic('light');
    },

    openArchiveItem(itemId) {
      const found = state.items.find((x) => Number(x.id) === Number(itemId));
      if (!found) return;
      state.activeResult = found;
      state.resultVariant = 'single';
      renderLastProofBanner();
      closeSheet('pf-archive-sheet');
      setTimeout(() => pasfoto.openCurrentResult(), 120);
    },

    closeResultSheet() {
      closeSheet('pf-result-sheet');
    },

    switchResultVariant(variant) {
      state.resultVariant = variant === 'sheet' ? 'sheet' : 'single';
      haptic('light');
      renderResultSheetContent();
    },

    async downloadItem(itemId, variant) {
      const varKey = variant || 'single';
      try {
        notify('Menyiapkan unduhan 300 DPI…');
        const resp = await fetch(fileUrl(itemId, varKey, true), { method: 'GET', cache: 'no-store' });
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          throw new Error(err.error || 'Gagal mengunduh berkas');
        }
        const blob = await resp.blob();
        const ext = varKey === 'pdf' ? 'pdf' : 'jpg';
        const fname = varKey === 'single' ? `PasFoto_${itemId}.jpg` : `LembarCetak_${itemId}.${ext}`;
        triggerBlobDownload(blob, fname);
        notify('Berkas berhasil diunduh');
      } catch (err) {
        notify((err && err.message) || 'Gagal mengunduh berkas');
      }
    },

    downloadActive(variant) {
      if (!state.activeResult || !state.activeResult.id) return;
      pasfoto.downloadItem(state.activeResult.id, variant);
    },

    async sendTelegram(itemId, variant) {
      const targetId = itemId || (state.activeResult && state.activeResult.id);
      if (!targetId) return;
      try {
        notify('Mengirim ke Telegram tanpa kompresi…');
        await apiJson('/api/pasfoto/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: targetId, variant: variant || 'sheet' }),
        });
        haptic('medium');
        notify('Pas foto terkirim ke chat Telegram');
      } catch (err) {
        notify((err && err.message) || 'Gagal mengirim ke Telegram');
      }
    },

    sendActive(variant) {
      if (!state.activeResult || !state.activeResult.id) return;
      pasfoto.sendTelegram(state.activeResult.id, variant);
    },

    openArchive() {
      haptic('light');
      renderArchive();
      openSheet('pf-archive-sheet');
      fetchItems();
    },

    reloadArchive() {
      haptic('light');
      fetchItems();
    },

    closeArchive() {
      closeSheet('pf-archive-sheet');
    },

    openDeleteConfirm(itemId) {
      const item = state.items.find((x) => Number(x.id) === Number(itemId));
      if (!item) return;
      state.pendingDeleteId = Number(itemId);
      setText('pf-confirm-desc', `Proyek "${middleTruncate(item.title, 34)}" akan dihapus permanen.`);
      const modal = document.getElementById('pf-confirm-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        requestAnimationFrame(() => modal.classList.add('pf-visible'));
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      const modal = document.getElementById('pf-confirm-modal');
      if (modal) {
        modal.classList.remove('pf-visible');
        setTimeout(() => {
          modal.classList.add('hidden');
          modal.classList.remove('flex');
        }, 180);
      }
    },

    async confirmDelete() {
      const targetId = state.pendingDeleteId;
      pasfoto.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => Number(x.id) === Number(targetId));
      if (idx < 0) return;
      const removed = state.items[idx];

      state.items.splice(idx, 1);
      if (state.activeResult && Number(state.activeResult.id) === Number(targetId)) {
        state.activeResult = null;
        renderLastProofBanner();
        closeSheet('pf-result-sheet');
      }
      renderArchive();
      haptic('medium');
      notify('Proyek pas foto dihapus');

      try {
        const res = await apiJson(`/api/pasfoto/items/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        updateArchiveMeta();
      } catch (err) {
        state.items.splice(idx, 0, removed);
        renderArchive();
        notify((err && err.message) || 'Gagal menghapus item');
      }
    },
  };

  window.pasfoto = pasfoto;
  window.ShedapPasFoto = pasfoto;
  window.pasfotoInitApp = function () {
    pasfoto.init();
  };
})();
