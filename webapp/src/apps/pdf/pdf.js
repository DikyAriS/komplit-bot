(function () {
  'use strict';

  const TOOL_KEYS = ['merge', 'split', 'reorder', 'img2pdf', 'watermark', 'protect'];

  const state = {
    initialized: false,
    userId: 'default',
    tool: 'merge',
    busy: false,
    mergeFiles: [], // [{ uid, file, name, size, pageCount, thumb, encrypted, inspecting }]
    images: [], // [{ file, name, size, previewUrl }]
    imgOptions: {
      size: 'a4',
      orient: 'auto',
      margin: '10',
    },
    singleFiles: {
      split: null, // { file, info }
      reorder: null,
      watermark: null,
      protect: null,
    },
    splitSelected: [], // ordered array of 1-based page numbers
    reorderPages: [], // [{ page, width_pt, height_pt, orientation, rotate, thumb }]
    reorderOriginalPages: [],
    wmColor: '#B91C1C',
    wmPos: 'diagonal',
    protectMode: 'lock',
    currentResult: null,
    history: [],
    historyLoading: false,
    historyError: '',
    stats: { total_docs: 0, total_pages: 0, total_size_label: '0 B' },
    historySearch: '',
    pendingDeleteId: null,
    nextMergeUid: 1,
  };

  function resolveUserId() {
    try {
      const tgUser = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
      if (tgUser && tgUser.id) return String(tgUser.id);
    } catch (e) {}
    return 'default';
  }

  function withUserId(url) {
    const uid = encodeURIComponent(state.userId || 'default');
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}user_id=${uid}`;
  }

  function formatBytes(bytes) {
    const val = Math.max(0, Number(bytes) || 0);
    if (val < 1024) return `${val} B`;
    if (val < 1024 * 1024) return `${(val / 1024).toFixed(1)} KB`;
    return `${(val / (1024 * 1024)).toFixed(2)} MB`;
  }

  function middleTruncate(text, maxLen) {
    const s = String(text || '');
    const limit = Math.max(12, Number(maxLen) || 28);
    if (s.length <= limit) return s;
    const keepEnd = Math.min(11, Math.floor(limit * 0.38));
    const keepStart = limit - keepEnd - 1;
    return `${s.slice(0, keepStart)}…${s.slice(-keepEnd)}`;
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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

  function getVal(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '') : '';
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = String(val == null ? '' : val);
  }

  async function apiJson(url, opts) {
    const options = Object.assign({ cache: 'no-store' }, opts || {});
    let finalUrl = withUserId(url);
    if (!options.method || options.method.toUpperCase() === 'GET') {
      finalUrl += `&_t=${Date.now()}`;
    }
    const resp = await fetch(finalUrl, options);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.status === 'error') {
      throw new Error(data.error || 'Terjadi kesalahan pada server.');
    }
    return data;
  }

  // ==================== RAIL INDICATOR & ACTION DOCK ====================
  function updateRailIndicator(scrollActiveIntoView) {
    const activeBtn = document.getElementById(`pdf-rail-${state.tool}`);
    const indicator = document.getElementById('pdf-rail-indicator');
    const rail = document.getElementById('pdf-tool-rail');
    if (!activeBtn || !indicator || !rail) return;

    const w = activeBtn.offsetWidth;
    const x = activeBtn.offsetLeft;
    if (w > 0) {
      indicator.style.width = `${w}px`;
      indicator.style.transform = `translateX(${x}px)`;
    }
    if (scrollActiveIntoView && activeBtn.scrollIntoView) {
      try {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } catch (e) {}
    }
  }

  function updateActionDock() {
    const titleEl = document.getElementById('pdf-dock-title');
    const subEl = document.getElementById('pdf-dock-sub');
    const ctaBtn = document.getElementById('pdf-dock-cta');
    const ctaLbl = document.getElementById('pdf-dock-cta-label');
    const spinner = document.getElementById('pdf-dock-spinner');
    if (!titleEl || !subEl || !ctaBtn || !ctaLbl) return;

    if (spinner) spinner.classList.toggle('hidden', !state.busy);

    let ready = false;
    let title = '';
    let sub = '';
    let label = '';

    if (state.tool === 'merge') {
      const n = state.mergeFiles.length;
      const totalPages = state.mergeFiles.reduce((acc, f) => acc + (Number(f.pageCount) || 0), 0);
      ready = n >= 2;
      title = n === 0 ? 'Siap menyatukan' : n === 1 ? 'Butuh 1 berkas lagi' : `${n} berkas siap dijilid`;
      sub = totalPages > 0 ? `${totalPages} halaman total` : n === 0 ? 'Pilih minimal 2 berkas PDF' : 'Tambahkan berkas kedua';
      label = state.busy ? 'Menggabungkan...' : 'Gabung PDF';
    } else if (state.tool === 'split') {
      const entry = state.singleFiles.split;
      const info = entry && entry.info;
      const total = info && info.unlocked ? Number(info.page_count || 0) : 0;
      const spec = getVal('pdf-split-spec').trim();
      ready = !!(entry && entry.file && info && info.unlocked && spec);
      title = !entry ? 'Belum ada berkas' : info && !info.unlocked ? 'Berkas terkunci' : `${state.splitSelected.length} halaman dipilih`;
      sub = total > 0 ? `Dari ${total} halaman sumber` : entry ? 'Masukkan kata sandi untuk melihat halaman' : 'Pilih 1 dokumen PDF';
      label = state.busy ? 'Memisahkan...' : 'Pisah halaman';
    } else if (state.tool === 'reorder') {
      const entry = state.singleFiles.reorder;
      const info = entry && entry.info;
      ready = !!(entry && entry.file && info && info.unlocked && state.reorderPages.length > 0);
      const rotCount = state.reorderPages.filter((p) => Number(p.rotate || 0) !== 0).length;
      title = !entry ? 'Belum ada berkas' : info && !info.unlocked ? 'Berkas terkunci' : `${state.reorderPages.length} halaman disusun`;
      sub = rotCount > 0 ? `${rotCount} halaman diputar` : entry ? 'Ketuk tombol putar atau geser kartu' : 'Pilih 1 dokumen PDF';
      label = state.busy ? 'Menyimpan...' : 'Simpan susunan';
    } else if (state.tool === 'img2pdf') {
      const n = state.images.length;
      ready = n >= 1;
      const sizeTxt = state.imgOptions.size === 'fit' ? 'Pas gambar' : state.imgOptions.size.toUpperCase();
      title = n === 0 ? 'Meja foto kosong' : `${n} foto siap disusun`;
      sub = n === 0 ? 'Pilih minimal 1 foto JPG/PNG' : `${sizeTxt}, margin ${state.imgOptions.margin} mm`;
      label = state.busy ? 'Membuat PDF...' : 'Buat PDF';
    } else if (state.tool === 'watermark') {
      const entry = state.singleFiles.watermark;
      const txt = getVal('pdf-wm-text').trim();
      ready = !!(entry && entry.file && txt);
      title = !entry ? 'Belum ada berkas' : txt ? `Cap "${middleTruncate(txt, 18)}"` : 'Isi teks cap';
      sub = entry ? middleTruncate(entry.file.name, 30) : 'Pilih dokumen PDF yang akan dicap';
      label = state.busy ? 'Menempel cap...' : 'Tempel cap';
    } else if (state.tool === 'protect') {
      const entry = state.singleFiles.protect;
      const pwd = getVal('pdf-protect-pwd');
      const isLock = state.protectMode === 'lock';
      ready = !!(entry && entry.file && pwd.trim().length > 0);
      title = isLock ? 'Mode kunci sandi' : 'Mode buka sandi';
      sub = !entry ? 'Pilih berkas PDF terlebih dahulu' : pwd.trim() ? middleTruncate(entry.file.name, 28) : 'Masukkan kata sandi';
      label = state.busy ? 'Memproses...' : isLock ? 'Kunci PDF' : 'Buka kunci';
    }

    titleEl.innerText = title;
    subEl.innerText = sub;
    ctaLbl.innerText = label;
    ctaBtn.disabled = state.busy || !ready;
  }

  // ==================== HISTORY & RESULT ====================
  function updateHistoryBadge() {
    const badge = document.getElementById('pdf-history-badge');
    if (badge) badge.innerText = String(state.history.length);
    const docs = document.getElementById('pdf-stat-docs');
    const pages = document.getElementById('pdf-stat-pages');
    const sizeEl = document.getElementById('pdf-stat-size');
    if (docs) docs.innerText = String(state.stats.total_docs ?? state.history.length);
    if (pages) pages.innerText = String(state.stats.total_pages ?? 0);
    if (sizeEl) sizeEl.innerText = String(state.stats.total_size_label || '0 B');
  }

  async function fetchHistory() {
    state.historyLoading = true;
    state.historyError = '';
    renderHistoryState();
    try {
      const res = await apiJson('/api/pdf/history?limit=50', { method: 'GET' });
      state.history = Array.isArray(res.items) ? res.items : [];
      if (res.stats) state.stats = res.stats;
      state.historyLoading = false;
      updateHistoryBadge();
      renderHistoryState();
    } catch (err) {
      state.historyLoading = false;
      state.historyError = err.message || 'Gagal memuat arsip dokumen.';
      renderHistoryState();
    }
  }

  function applyResultSuccess(res, successMsg) {
    if (res && res.item) {
      state.currentResult = res.item;
      state.history = [res.item, ...state.history.filter((x) => x.id !== res.item.id)];
      if (res.stats) {
        state.stats = res.stats;
      } else {
        state.stats.total_docs = state.history.length;
        state.stats.total_pages = Number(state.stats.total_pages || 0) + Number(res.item.page_count || 0);
      }
      updateHistoryBadge();
      renderHistoryState();
      openResultSheet(res.item);
    }
    haptic('medium');
    notify(successMsg);
  }

  function buildCoverThumbMarkup(itemId, altText) {
    const src = `${withUserId(`/api/pdf/history/${Number(itemId)}/thumb`)}&_t=${Date.now()}`;
    return `<img src="${escHtml(src)}" alt="${escHtml(altText)}" loading="lazy" class="w-full h-full object-cover object-top" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';"/>`
      + `<div style="display:none;" class="w-full h-full flex-col items-center justify-center bg-[#FAF8F5] text-[#181316] p-1.5"><span class="text-[9px] font-bold tracking-tight">PDF</span></div>`;
  }

  function openResultSheet(item) {
    const coverEl = document.getElementById('pdf-result-cover');
    const nameEl = document.getElementById('pdf-result-filename');
    const metaEl = document.getElementById('pdf-result-meta');
    const sumEl = document.getElementById('pdf-result-summary');
    if (coverEl) {
      coverEl.innerHTML = buildCoverThumbMarkup(item.id, item.filename || 'PDF');
    }
    if (nameEl) {
      const fullName = item.filename || item.title || 'ShedapPDF_Result.pdf';
      nameEl.innerText = middleTruncate(fullName, 34);
      nameEl.title = fullName;
    }
    if (metaEl) {
      metaEl.innerText = `${item.page_count || 0} halaman, ${item.file_size_label || formatBytes(item.file_size)}`;
    }
    if (sumEl) {
      sumEl.innerText = item.summary || item.tool_label || '';
    }
    openSheet('pdf-result-sheet');
  }

  // ==================== MERGE LIST ====================
  async function inspectMergeEntry(uidKey, file) {
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('include_thumbs', '1');
      fd.append('max_thumbs', '1');
      fd.append('scale_px', '180');
      const res = await apiJson('/api/pdf/inspect', { method: 'POST', body: fd });
      const info = res.info || {};
      const entry = state.mergeFiles.find((x) => x.uid === uidKey);
      if (!entry) return;
      entry.inspecting = false;
      entry.encrypted = !!info.is_encrypted && !info.unlocked;
      entry.pageCount = Number(info.page_count || 0);
      entry.thumb = (info.pages && info.pages[0] && info.pages[0].thumb) || '';
      renderMergeList();
      updateActionDock();
    } catch (e) {
      const entry = state.mergeFiles.find((x) => x.uid === uidKey);
      if (!entry) return;
      entry.inspecting = false;
      renderMergeList();
    }
  }

  function renderMergeList() {
    const emptyEl = document.getElementById('pdf-merge-empty');
    const wsEl = document.getElementById('pdf-merge-workspace');
    const listEl = document.getElementById('pdf-merge-list');
    if (!emptyEl || !wsEl || !listEl) return;

    const hasFiles = state.mergeFiles.length > 0;
    emptyEl.classList.toggle('hidden', hasFiles);
    wsEl.classList.toggle('hidden', !hasFiles);
    if (!hasFiles) {
      listEl.innerHTML = '';
      return;
    }

    listEl.innerHTML = state.mergeFiles
      .map((entry, idx) => {
        const upDisabled = idx === 0 ? 'opacity-25 pointer-events-none' : '';
        const downDisabled = idx === state.mergeFiles.length - 1 ? 'opacity-25 pointer-events-none' : '';
        const numLabel = String(idx + 1).padStart(2, '0');
        const cover = entry.thumb
          ? `<img src="${entry.thumb}" alt="${escHtml(entry.name)}" class="w-full h-full object-cover object-top"/>`
          : `<span class="text-[9px] font-bold text-[#181316]/75">${entry.encrypted ? 'LOCK' : 'PDF'}</span>`;
        const metaTxt = entry.inspecting
          ? `${formatBytes(entry.size)}, memeriksa...`
          : entry.encrypted
            ? `${formatBytes(entry.size)}, terkunci`
            : entry.pageCount > 0
              ? `${entry.pageCount} halaman, ${formatBytes(entry.size)}`
              : formatBytes(entry.size);

        return `
          <div class="pdf-desk-panel p-3 flex items-center gap-3">
            <span class="pdf-num text-[12px] font-bold text-[#F4A3AE] w-5 text-center shrink-0">${numLabel}</span>
            <div class="w-10 h-14 rounded-md bg-[#FAF8F5] border border-[#E4DDD8] overflow-hidden shrink-0 flex items-center justify-center shadow-md">
              ${cover}
            </div>
            <div class="min-w-0 flex-1">
              <p class="text-[13.5px] font-semibold text-[#F9F2F4] truncate" title="${escHtml(entry.name)}">${escHtml(middleTruncate(entry.name, 28))}</p>
              <p class="pdf-num text-[12px] text-[#AD959D] truncate mt-0.5">${escHtml(metaTxt)}</p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" onclick="pdfStudio.moveMergeFile(${idx}, -1)" class="pdf-press pdf-hover-surface w-9 h-9 rounded-xl border border-[rgba(255,232,238,0.09)] bg-[#12090D] flex items-center justify-center text-[#F9F2F4] ${upDisabled}" aria-label="Naik">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 10 4-4 4 4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.moveMergeFile(${idx}, 1)" class="pdf-press pdf-hover-surface w-9 h-9 rounded-xl border border-[rgba(255,232,238,0.09)] bg-[#12090D] flex items-center justify-center text-[#F9F2F4] ${downDisabled}" aria-label="Turun">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 6 4 4 4-4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.removeMergeFile(${idx})" class="pdf-press w-9 h-9 rounded-xl border border-[#F06A6A]/25 bg-[#F06A6A]/10 text-[#F06A6A] flex items-center justify-center" aria-label="Hapus">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== SPLIT LIGHT TABLE ====================
  function pagesToSpec(pages) {
    if (!pages.length) return '';
    const out = [];
    let i = 0;
    while (i < pages.length) {
      const start = pages[i];
      let end = start;
      while (i + 1 < pages.length && pages[i + 1] === end + 1) {
        end = pages[i + 1];
        i += 1;
      }
      out.push(start === end ? `${start}` : `${start}-${end}`);
      i += 1;
    }
    return out.join(', ');
  }

  function parseSpecToPages(spec, totalPages) {
    const s = String(spec || '').trim().toLowerCase();
    if (!s || totalPages <= 0) return [];
    if (s === 'ganjil' || s === 'odd') {
      return Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p % 2 === 1);
    }
    if (s === 'genap' || s === 'even') {
      return Array.from({ length: totalPages }, (_, i) => i + 1).filter((p) => p % 2 === 0);
    }
    if (s === 'balik' || s === 'reverse') {
      return Array.from({ length: totalPages }, (_, i) => totalPages - i);
    }
    const picked = [];
    const seen = new Set();
    const tokens = s.replace(/;/g, ',').split(',');
    for (const tokRaw of tokens) {
      const tok = tokRaw.trim();
      if (!tok) continue;
      if (tok.includes('-')) {
        const parts = tok.split('-');
        const a = parseInt(parts[0], 10);
        const b = parseInt(parts[1], 10);
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        const step = a <= b ? 1 : -1;
        for (let p = a; step > 0 ? p <= b : p >= b; p += step) {
          if (p >= 1 && p <= totalPages && !seen.has(p)) {
            seen.add(p);
            picked.push(p);
          }
        }
      } else {
        const p = parseInt(tok, 10);
        if (Number.isFinite(p) && p >= 1 && p <= totalPages && !seen.has(p)) {
          seen.add(p);
          picked.push(p);
        }
      }
    }
    return picked;
  }

  function renderSplitLightTable() {
    const emptyEl = document.getElementById('pdf-split-empty');
    const wsEl = document.getElementById('pdf-split-workspace');
    const gridEl = document.getElementById('pdf-split-grid');
    const unlockBar = document.getElementById('pdf-split-unlock-bar');
    const coverEl = document.getElementById('pdf-split-cover');
    if (!emptyEl || !wsEl || !gridEl) return;

    const entry = state.singleFiles.split;
    emptyEl.classList.toggle('hidden', !!entry);
    wsEl.classList.toggle('hidden', !entry);
    if (!entry) {
      gridEl.innerHTML = '';
      return;
    }

    const info = entry.info || {};
    const locked = !!info.is_encrypted && !info.unlocked;
    if (unlockBar) unlockBar.classList.toggle('hidden', !locked);

    const pages = Array.isArray(info.pages) ? info.pages : [];
    const total = Number(info.page_count || pages.length || 0);
    if (coverEl) {
      const thumb0 = pages[0] && pages[0].thumb;
      coverEl.innerHTML = thumb0
        ? `<img src="${thumb0}" alt="Halaman 1" class="w-full h-full object-cover object-top"/>`
        : `<span>${locked ? 'LOCK' : 'PDF'}</span>`;
    }

    if (locked || total === 0) {
      gridEl.innerHTML = '';
      return;
    }

    const orderMap = new Map();
    state.splitSelected.forEach((p, idx) => orderMap.set(p, idx + 1));

    const renderCount = Math.min(total, 60);
    const cards = [];
    for (let i = 0; i < renderCount; i += 1) {
      const pgInfo = pages[i] || { page: i + 1, orientation: 'portrait', thumb: '' };
      const pgNum = Number(pgInfo.page || i + 1);
      const selOrder = orderMap.get(pgNum);
      const isSelected = selOrder != null;
      const thumbHtml = pgInfo.thumb
        ? `<img src="${pgInfo.thumb}" alt="Hal ${pgNum}" class="w-full h-full object-contain bg-[#FAF8F5]"/>`
        : `<div class="w-full h-full flex flex-col items-center justify-center bg-[#FAF8F5] text-[#181316]/60"><span class="pdf-serif text-[20px]">${pgNum}</span></div>`;

      cards.push(`
        <button type="button" onclick="pdfStudio.toggleSplitPage(${pgNum})" class="pdf-press pdf-page-tile text-left ${isSelected ? 'is-selected' : ''}">
          <div class="relative w-full aspect-[210/297] rounded-lg overflow-hidden bg-[#FAF8F5] border border-[#E4DDD8]">
            ${thumbHtml}
            ${isSelected ? `<span class="pdf-num absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-[#D83A4C] text-white text-[10.5px] font-bold flex items-center justify-center shadow">${selOrder}</span>` : ''}
          </div>
          <div class="mt-1.5 flex items-center justify-between px-0.5">
            <span class="pdf-num text-[11.5px] font-semibold ${isSelected ? 'text-[#F4A3AE]' : 'text-[#F9F2F4]'}">Hal ${pgNum}</span>
            <span class="text-[10.5px] text-[#AD959D]">${isSelected ? 'Ambil' : 'Lewati'}</span>
          </div>
        </button>
      `);
    }
    if (total > renderCount) {
      cards.push(`
        <div class="col-span-full rounded-xl bg-[#211218] border border-[rgba(255,232,238,0.09)] px-3 py-2.5 text-[12px] text-[#AD959D] text-center">
          Menampilkan ${renderCount} dari ${total} halaman. Gunakan kolom rentang halaman di atas untuk memilih halaman hingga ${total}.
        </div>
      `);
    }
    gridEl.innerHTML = cards.join('');
  }

  // ==================== REORDER DECK ====================
  function renderReorderDeck() {
    const emptyEl = document.getElementById('pdf-reorder-empty');
    const wsEl = document.getElementById('pdf-reorder-workspace');
    const deckEl = document.getElementById('pdf-reorder-deck');
    const resetBtn = document.getElementById('pdf-reorder-reset-btn');
    const unlockBar = document.getElementById('pdf-reorder-unlock-bar');
    const coverEl = document.getElementById('pdf-reorder-cover');
    if (!emptyEl || !wsEl || !deckEl) return;

    const entry = state.singleFiles.reorder;
    emptyEl.classList.toggle('hidden', !!entry);
    wsEl.classList.toggle('hidden', !entry);
    if (resetBtn) resetBtn.classList.toggle('hidden', !entry || !state.reorderOriginalPages.length);
    if (!entry) {
      deckEl.innerHTML = '';
      return;
    }

    const info = entry.info || {};
    const locked = !!info.is_encrypted && !info.unlocked;
    if (unlockBar) unlockBar.classList.toggle('hidden', !locked);

    if (coverEl) {
      const thumb0 = state.reorderOriginalPages[0] && state.reorderOriginalPages[0].thumb;
      coverEl.innerHTML = thumb0
        ? `<img src="${thumb0}" alt="Halaman 1" class="w-full h-full object-cover object-top"/>`
        : `<span>${locked ? 'LOCK' : 'PDF'}</span>`;
    }

    if (locked || !state.reorderPages.length) {
      deckEl.innerHTML = '';
      return;
    }

    deckEl.innerHTML = state.reorderPages
      .map((pg, idx) => {
        const leftDisabled = idx === 0 ? 'opacity-25 pointer-events-none' : '';
        const rightDisabled = idx === state.reorderPages.length - 1 ? 'opacity-25 pointer-events-none' : '';
        const rot = Number(pg.rotate || 0);
        const rotBadge = rot ? `<span class="pdf-num px-1.5 py-0.5 rounded bg-[#D83A4C]/20 text-[#F4A3AE] text-[10px] font-bold">+${rot}°</span>` : '';
        const thumbVisual = pg.thumb
          ? `<img src="${pg.thumb}" alt="Hal ${pg.page}" class="max-w-full max-h-full object-contain transition-transform duration-200" style="transform: rotate(${rot}deg);"/>`
          : `<div class="flex items-center justify-center w-full h-full text-[#181316]/70 transition-transform duration-200" style="transform: rotate(${rot}deg);"><span class="pdf-serif text-[22px]">${pg.page}</span></div>`;

        return `
          <div class="pdf-desk-panel p-2.5 flex flex-col gap-2">
            <div class="relative w-full aspect-[210/297] rounded-lg bg-[#FAF8F5] border border-[#E4DDD8] overflow-hidden flex items-center justify-center p-1">
              ${thumbVisual}
              <span class="pdf-num absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#160C10]/85 text-[#F9F2F4] text-[10px] font-bold">#${idx + 1}</span>
            </div>
            <div class="flex items-center justify-between gap-1 px-0.5">
              <span class="pdf-num text-[11.5px] font-medium text-[#AD959D] truncate">Asli ${pg.page}</span>
              ${rotBadge}
            </div>
            <div class="grid grid-cols-4 gap-1">
              <button type="button" onclick="pdfStudio.movePage(${idx}, -1)" class="pdf-press pdf-hover-surface h-8 rounded-lg bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F9F2F4] flex items-center justify-center ${leftDisabled}" aria-label="Geser kiri">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 4 6 8l4 4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.movePage(${idx}, 1)" class="pdf-press pdf-hover-surface h-8 rounded-lg bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F9F2F4] flex items-center justify-center ${rightDisabled}" aria-label="Geser kanan">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 4 4 4-4 4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.rotatePage(${idx})" class="pdf-press pdf-hover-surface h-8 rounded-lg bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F4A3AE] flex items-center justify-center" aria-label="Putar 90 derajat">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.5"/><path d="M13 2.5V6H9.5"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.removePage(${idx})" class="pdf-press h-8 rounded-lg bg-[#F06A6A]/12 border border-[#F06A6A]/25 text-[#F06A6A] flex items-center justify-center" aria-label="Hapus halaman">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== IMAGES TO PDF LIVE CONTACT SHEET ====================
  function renderImageGrid() {
    const emptyEl = document.getElementById('pdf-img-empty');
    const wsEl = document.getElementById('pdf-img-workspace');
    const gridEl = document.getElementById('pdf-img-grid');
    if (!emptyEl || !wsEl || !gridEl) return;

    const hasImgs = state.images.length > 0;
    emptyEl.classList.toggle('hidden', hasImgs);
    wsEl.classList.toggle('hidden', !hasImgs);
    if (!hasImgs) {
      gridEl.innerHTML = '';
      return;
    }

    const size = state.imgOptions.size;
    const orient = state.imgOptions.orient;
    const margin = Number(state.imgOptions.margin || 10);
    const padPx = margin === 0 ? 0 : margin === 10 ? 10 : 18;
    let ratio = '210 / 297';
    if (size === 'letter') ratio = orient === 'landscape' ? '11 / 8.5' : '8.5 / 11';
    else if (size === 'a4') ratio = orient === 'landscape' ? '297 / 210' : '210 / 297';
    else ratio = orient === 'landscape' ? '4 / 3' : '3 / 4';

    const cards = state.images.map((img, idx) => {
      const leftDisabled = idx === 0 ? 'opacity-25 pointer-events-none' : '';
      const rightDisabled = idx === state.images.length - 1 ? 'opacity-25 pointer-events-none' : '';
      const thumbHtml = img.previewUrl
        ? `<img src="${escHtml(img.previewUrl)}" alt="${escHtml(img.name)}" class="w-full h-full object-contain"/>`
        : `<span class="text-[11px] font-semibold text-[#181316]/70">FOTO ${idx + 1}</span>`;

      return `
        <div class="pdf-desk-panel p-2.5 flex flex-col gap-2">
          <div class="w-full h-36 flex items-center justify-center">
            <div class="pdf-paper-sheet max-h-full max-w-full h-full rounded-[4px] overflow-hidden flex items-center justify-center relative transition-all duration-200" style="aspect-ratio: ${ratio}; padding: ${padPx}px;">
              ${thumbHtml}
              <span class="pdf-num absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#160C10]/85 text-[#F9F2F4] text-[9.5px] font-bold">${idx + 1}</span>
            </div>
          </div>
          <p class="text-[11.5px] font-medium text-[#F9F2F4] truncate px-0.5" title="${escHtml(img.name)}">${escHtml(middleTruncate(img.name, 20))}</p>
          <div class="grid grid-cols-3 gap-1">
            <button type="button" onclick="pdfStudio.moveImage(${idx}, -1)" class="pdf-press pdf-hover-surface h-7 rounded-lg bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F9F2F4] flex items-center justify-center ${leftDisabled}" aria-label="Geser kiri">
              <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 4 6 8l4 4"/></svg>
            </button>
            <button type="button" onclick="pdfStudio.moveImage(${idx}, 1)" class="pdf-press pdf-hover-surface h-7 rounded-lg bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F9F2F4] flex items-center justify-center ${rightDisabled}" aria-label="Geser kanan">
              <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 4 4 4-4 4"/></svg>
            </button>
            <button type="button" onclick="pdfStudio.removeImage(${idx})" class="pdf-press h-7 rounded-lg bg-[#F06A6A]/12 border border-[#F06A6A]/25 text-[#F06A6A] flex items-center justify-center" aria-label="Hapus foto">
              <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
            </button>
          </div>
        </div>
      `;
    });

    if (state.images.length < 20) {
      cards.push(`
        <button type="button" data-pdf-drop="img2pdf" onclick="document.getElementById('pdf-img-input').click()" class="pdf-press pdf-drop-stage min-h-[188px] flex flex-col items-center justify-center gap-2 text-center p-3">
          <div class="w-9 h-9 rounded-full bg-[#211218] border border-[rgba(255,232,238,0.12)] flex items-center justify-center text-[#F4A3AE]">
            <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 4v12M4 10h12"/></svg>
          </div>
          <span class="text-[12.5px] font-semibold text-[#F9F2F4]">Tambah foto</span>
        </button>
      `);
    }

    gridEl.innerHTML = cards.join('');
  }

  // ==================== WATERMARK LIVE PRESS PROOF ====================
  function renderWatermarkPreview() {
    const text = getVal('pdf-wm-text').trim() || 'RAHASIA';
    const pos = state.wmPos || 'diagonal';
    const opacityPct = Math.max(10, Math.min(70, Number(getVal('pdf-wm-opacity') || 24)));
    const fsize = Math.max(18, Math.min(72, Number(getVal('pdf-wm-size') || 42)));

    const opLabel = document.getElementById('pdf-wm-opacity-val');
    const szLabel = document.getElementById('pdf-wm-size-val');
    if (opLabel) opLabel.innerText = `${opacityPct}%`;
    if (szLabel) szLabel.innerText = `${fsize} pt`;

    const bgImg = document.getElementById('pdf-wm-bg-img');
    const specimen = document.getElementById('pdf-wm-specimen');
    const entry = state.singleFiles.watermark;
    const thumb = entry && entry.info && entry.info.pages && entry.info.pages[0] && entry.info.pages[0].thumb;
    if (bgImg && specimen) {
      if (thumb) {
        bgImg.src = thumb;
        bgImg.classList.remove('hidden');
        specimen.classList.add('hidden');
      } else {
        bgImg.classList.add('hidden');
        specimen.classList.remove('hidden');
      }
    }

    const overlay = document.getElementById('pdf-wm-overlay');
    if (!overlay) return;

    const op = (opacityPct / 100).toFixed(2);
    const previewPx = Math.round(Math.max(10, Math.min(26, fsize * 0.42)));

    if (pos === 'tile') {
      const tilePx = Math.max(9, Math.round(previewPx * 0.56));
      const cells = Array.from({ length: 9 }, () =>
        `<span style="color:${state.wmColor}; opacity:${op}; font-size:${tilePx}px; transform:rotate(-28deg);" class="font-extrabold tracking-widest text-center whitespace-nowrap">${escHtml(middleTruncate(text, 14))}</span>`
      ).join('');
      overlay.innerHTML = `<div class="w-full h-full grid grid-cols-3 grid-rows-3 place-items-center p-2">${cells}</div>`;
    } else {
      const rot = pos === 'center' ? 0 : -34;
      overlay.innerHTML = `<span style="color:${state.wmColor}; opacity:${op}; font-size:${previewPx}px; transform:rotate(${rot}deg);" class="px-3 text-center font-extrabold tracking-widest uppercase break-words">${escHtml(text)}</span>`;
    }
  }

  // ==================== PROTECT COVER & STRENGTH ====================
  function renderProtectCover() {
    const coverEl = document.getElementById('pdf-protect-cover');
    if (!coverEl) return;
    const entry = state.singleFiles.protect;
    const info = entry && entry.info;
    const locked = !!(info && info.is_encrypted && !info.unlocked);
    const thumb0 = info && info.pages && info.pages[0] && info.pages[0].thumb;

    if (thumb0) {
      coverEl.innerHTML = `<img src="${thumb0}" alt="Sampul PDF" class="w-full h-full object-cover object-top"/>`
        + (locked ? `<span class="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#D83A4C] text-white flex items-center justify-center shadow"><svg viewBox="0 0 16 16" class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="7.5" width="9" height="6" rx="1.2"/><path d="M5.5 7.5V5.5a2.5 2.5 0 0 1 5 0v2"/></svg></span>` : '');
    } else {
      coverEl.innerHTML = locked
        ? `<div class="w-full h-full bg-[#2F141D] flex flex-col items-center justify-center text-[#F4A3AE]"><svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg></div>`
        : `<svg viewBox="0 0 24 24" class="w-5 h-5 text-[#181316]/75" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`;
    }
  }

  // ==================== SHEETS & SWIPE-TO-DISMISS ====================
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('pdf-open');
    requestAnimationFrame(() => el.classList.add('pdf-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('pdf-visible');
    setTimeout(() => {
      el.classList.remove('pdf-open');
      const panel = el.querySelector('.pdf-sheet-panel');
      const backdrop = el.querySelector('.pdf-sheet-backdrop');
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

  function attachSwipeDismiss(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.pdfSwipeBound) return;
    handle.dataset.pdfSwipeBound = '1';

    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let activePointerId = null;

    const getLayers = () => {
      const modal = handle.closest('.pdf-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.pdf-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.pdf-sheet-backdrop') : null,
      };
    };

    const onStart = (y, pid) => {
      if (activePointerId !== null) return;
      activePointerId = pid;
      startY = y;
      startTime = Date.now();
      lastDy = 0;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = 'none';
      if (backdrop) backdrop.style.transition = 'none';
    };

    const onMove = (y) => {
      if (activePointerId === null) return;
      const rawDy = y - startY;
      // Rubber-band resistance when pulling upward past top boundary
      const dy = rawDy < 0 ? rawDy * 0.16 : rawDy;
      lastDy = dy;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transform = `translateY(${dy}px)`;
      if (backdrop && dy >= 0) backdrop.style.opacity = String(Math.max(0.1, 1 - dy / 300));
    };

    const onEnd = () => {
      if (activePointerId === null) return;
      activePointerId = null;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = '';
      if (backdrop) backdrop.style.transition = '';
      const elapsed = Math.max(16, Date.now() - startTime);
      const velocity = Math.max(0, lastDy) / elapsed;
      if (lastDy > 90 || (lastDy > 24 && velocity > 0.11)) {
        if (panel) panel.style.transform = 'translateY(100%)';
        if (backdrop) backdrop.style.opacity = '0';
        haptic('light');
        closeFn();
      } else {
        if (panel) panel.style.transform = '';
        if (backdrop) backdrop.style.opacity = '';
      }
    };

    handle.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest('button, input')) return;
      onStart(e.clientY, e.pointerId);
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });
    handle.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      onMove(e.clientY);
    });
    handle.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activePointerId) return;
      onEnd();
    });
    handle.addEventListener('pointercancel', (e) => {
      if (e.pointerId !== activePointerId) return;
      onEnd();
    });
  }

  function renderHistoryState() {
    const loadEl = document.getElementById('pdf-history-loading');
    const errEl = document.getElementById('pdf-history-error');
    const errMsgEl = document.getElementById('pdf-history-error-msg');
    const listEl = document.getElementById('pdf-history-list');
    const emptyEl = document.getElementById('pdf-history-empty');
    if (!listEl || !emptyEl) return;

    if (loadEl) loadEl.classList.toggle('hidden', !state.historyLoading || state.history.length > 0);
    if (errEl) {
      const showErr = !!state.historyError && state.history.length === 0 && !state.historyLoading;
      errEl.classList.toggle('hidden', !showErr);
      if (errMsgEl && state.historyError) errMsgEl.innerText = state.historyError;
    }

    if (state.historyLoading && state.history.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.add('hidden');
      return;
    }
    if (state.historyError && state.history.length === 0) {
      listEl.innerHTML = '';
      emptyEl.classList.add('hidden');
      return;
    }

    const q = state.historySearch.trim().toLowerCase();
    const filtered = q
      ? state.history.filter((it) => {
          const hay = `${it.title || ''} ${it.filename || ''} ${it.summary || ''} ${it.tool_label || ''}`.toLowerCase();
          return hay.includes(q);
        })
      : state.history;

    if (!filtered.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = filtered
      .map((item) => {
        const fname = item.filename || item.title || 'ShedapPDF.pdf';
        return `
          <article class="rounded-2xl bg-[#25151C] border border-[rgba(255,232,238,0.09)] p-3.5 space-y-3">
            <div class="flex items-start gap-3">
              <div class="w-11 h-15 aspect-[210/297] rounded-md bg-[#FAF8F5] border border-[#E4DDD8] overflow-hidden shrink-0 flex items-center justify-center shadow">
                ${buildCoverThumbMarkup(item.id, fname)}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-md bg-[#D83A4C]/20 text-[#F4A3AE] text-[10.5px] font-bold">${escHtml(item.tool_label || item.tool)}</span>
                  <span class="pdf-num text-[11.5px] text-[#AD959D]">${item.page_count || 0} hal, ${escHtml(item.file_size_label || formatBytes(item.file_size))}</span>
                </div>
                <h4 class="text-[14px] font-semibold text-[#F9F2F4] truncate mt-1" title="${escHtml(fname)}">${escHtml(middleTruncate(fname, 30))}</h4>
                <p class="text-[12px] text-[#AD959D] truncate">${escHtml(item.summary || '-')}</p>
              </div>
              <button type="button" onclick="pdfStudio.openDeleteConfirm(${Number(item.id)})" class="pdf-press w-9 h-9 rounded-xl bg-[#F06A6A]/12 text-[#F06A6A] flex items-center justify-center shrink-0" aria-label="Hapus berkas">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/>
                </svg>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="pdfStudio.downloadItem(${Number(item.id)})" class="pdf-press pdf-carmine-btn pdf-hover-carmine h-9 px-3 rounded-xl text-[12.5px]">Unduh PDF</button>
              <button type="button" onclick="pdfStudio.sendItemTelegram(${Number(item.id)})" class="pdf-press pdf-hover-surface h-9 px-3 rounded-xl bg-[#12090D] border border-[rgba(255,232,238,0.09)] text-[#F9F2F4] text-[12.5px] font-semibold">Kirim Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // ==================== SINGLE PDF INSPECT ====================
  async function inspectSinglePdf(tool, file, password) {
    const metaEl = document.getElementById(`pdf-${tool}-meta`);
    const nameEl = document.getElementById(`pdf-${tool}-filename`);
    if (nameEl) {
      nameEl.innerText = middleTruncate(file.name || 'Dokumen.pdf', 32);
      nameEl.title = file.name || 'Dokumen.pdf';
    }
    if (metaEl) metaEl.innerText = 'Memeriksa halaman...';

    // Show workspace immediately with loading feedback
    state.singleFiles[tool] = { file, info: null };
    if (tool === 'split') renderSplitLightTable();
    if (tool === 'reorder') renderReorderDeck();
    if (tool === 'protect') renderProtectCover();
    updateActionDock();

    try {
      const fd = new FormData();
      fd.append('file', file);
      if (password) fd.append('password', password);
      fd.append('include_thumbs', '1');
      fd.append('max_thumbs', tool === 'watermark' || tool === 'protect' ? '1' : '24');
      fd.append('scale_px', tool === 'split' || tool === 'reorder' ? '220' : '260');

      const res = await apiJson('/api/pdf/inspect', { method: 'POST', body: fd });
      const info = res.info || {};
      state.singleFiles[tool] = { file, info };

      if (info.is_encrypted && !info.unlocked) {
        if (metaEl) metaEl.innerText = `${info.file_size_label}, terkunci kata sandi`;
        if (tool === 'reorder') {
          state.reorderPages = [];
          state.reorderOriginalPages = [];
          renderReorderDeck();
        } else if (tool === 'split') {
          state.splitSelected = [];
          renderSplitLightTable();
        } else if (tool === 'watermark') {
          renderWatermarkPreview();
        } else if (tool === 'protect') {
          renderProtectCover();
        }
        updateActionDock();
        return;
      }

      const lockTxt = info.is_encrypted ? 'terbuka' : 'tanpa kunci';
      if (metaEl) metaEl.innerText = `${info.page_count} halaman, ${info.file_size_label}, ${lockTxt}`;

      if (tool === 'reorder') {
        state.reorderOriginalPages = (info.pages || []).map((p) => Object.assign({}, p, { rotate: 0 }));
        state.reorderPages = state.reorderOriginalPages.map((p) => Object.assign({}, p));
        renderReorderDeck();
      } else if (tool === 'split') {
        const initCount = Math.min(3, Number(info.page_count || 1));
        state.splitSelected = Array.from({ length: initCount }, (_, i) => i + 1);
        setVal('pdf-split-spec', pagesToSpec(state.splitSelected));
        renderSplitLightTable();
      } else if (tool === 'watermark') {
        renderWatermarkPreview();
      } else if (tool === 'protect') {
        renderProtectCover();
      }
      updateActionDock();
    } catch (err) {
      state.singleFiles[tool] = { file, info: null };
      if (metaEl) metaEl.innerText = err.message || 'Gagal memeriksa berkas';
      notify(err.message || 'Gagal memeriksa berkas PDF');
      updateActionDock();
    }
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'ShedapPDF_Result.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function bindGlobalListenersOnce() {
    if (state.initialized) return;
    window.addEventListener('resize', () => updateRailIndicator(false));
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const delModal = document.getElementById('pdf-delete-modal');
      if (delModal && delModal.classList.contains('pdf-open')) {
        pdfStudio.closeDeleteConfirm();
        return;
      }
      const histSheet = document.getElementById('pdf-history-sheet');
      if (histSheet && histSheet.classList.contains('pdf-open')) {
        pdfStudio.closeHistorySheet();
        return;
      }
      const resSheet = document.getElementById('pdf-result-sheet');
      if (resSheet && resSheet.classList.contains('pdf-open')) {
        pdfStudio.closeResultSheet();
      }
    });

    // Drag & drop support for dropzones
    document.querySelectorAll('#screen-pdf [data-pdf-drop]').forEach((el) => {
      const targetTool = el.dataset.pdfDrop;
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.classList.add('is-dragover');
      });
      el.addEventListener('dragleave', () => {
        el.classList.remove('is-dragover');
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('is-dragover');
        const files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        if (targetTool === 'merge') pdfStudio.onMergeFilesPicked(files);
        else if (targetTool === 'img2pdf') pdfStudio.onImagesPicked(files);
        else pdfStudio.onSingleFilePicked(targetTool, files);
      });
    });
  }

  // ==================== PUBLIC CONTROLLER ====================
  const pdfStudio = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        bindGlobalListenersOnce();
        state.initialized = true;
        renderMergeList();
        renderSplitLightTable();
        renderReorderDeck();
        renderImageGrid();
        renderWatermarkPreview();
        renderProtectCover();
        attachSwipeDismiss('pdf-history-drag-handle', () => pdfStudio.closeHistorySheet());
        attachSwipeDismiss('pdf-result-drag-handle', () => pdfStudio.closeResultSheet());
      }
      updateActionDock();
      requestAnimationFrame(() => updateRailIndicator(false));
      fetchHistory();
    },

    fetchHistory() {
      return fetchHistory();
    },

    switchTool(tool) {
      if (!TOOL_KEYS.includes(tool)) return;
      state.tool = tool;
      haptic('light');
      TOOL_KEYS.forEach((key) => {
        const panel = document.getElementById(`pdf-panel-${key}`);
        const rail = document.getElementById(`pdf-rail-${key}`);
        const active = key === tool;
        if (panel) panel.classList.toggle('hidden', !active);
        if (rail) {
          rail.classList.toggle('is-active', active);
          rail.setAttribute('aria-selected', active ? 'true' : 'false');
        }
      });
      requestAnimationFrame(() => updateRailIndicator(true));
      updateActionDock();
    },

    submitActiveTool() {
      if (state.tool === 'merge') return pdfStudio.submitMerge();
      if (state.tool === 'split') return pdfStudio.submitSplit();
      if (state.tool === 'reorder') return pdfStudio.submitReorder();
      if (state.tool === 'img2pdf') return pdfStudio.submitImg2Pdf();
      if (state.tool === 'watermark') return pdfStudio.submitWatermark();
      if (state.tool === 'protect') return pdfStudio.submitProtect();
    },

    // Merge actions
    onMergeFilesPicked(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      const added = [];
      files.forEach((f) => {
        if (state.mergeFiles.length < 20) {
          const uidKey = state.nextMergeUid++;
          const entry = {
            uid: uidKey,
            file: f,
            name: f.name,
            size: f.size,
            pageCount: 0,
            thumb: '',
            encrypted: false,
            inspecting: true,
          };
          state.mergeFiles.push(entry);
          added.push(entry);
        }
      });
      haptic('light');
      renderMergeList();
      updateActionDock();
      added.forEach((e) => inspectMergeEntry(e.uid, e.file));
    },

    moveMergeFile(idx, delta) {
      const next = idx + delta;
      if (next < 0 || next >= state.mergeFiles.length) return;
      const tmp = state.mergeFiles[idx];
      state.mergeFiles[idx] = state.mergeFiles[next];
      state.mergeFiles[next] = tmp;
      haptic('light');
      renderMergeList();
    },

    removeMergeFile(idx) {
      state.mergeFiles.splice(idx, 1);
      haptic('light');
      renderMergeList();
      updateActionDock();
    },

    async submitMerge() {
      if (state.busy) return;
      if (state.mergeFiles.length < 2) {
        notify('Pilih minimal 2 file PDF untuk digabungkan');
        return;
      }
      state.busy = true;
      updateActionDock();
      try {
        const fd = new FormData();
        state.mergeFiles.forEach((entry) => fd.append('files', entry.file));
        fd.append('output_name', getVal('pdf-merge-outname') || 'Gabungan_Dokumen.pdf');
        const res = await apiJson('/api/pdf/merge', { method: 'POST', body: fd });
        applyResultSuccess(res, 'PDF berhasil digabungkan');
      } catch (err) {
        notify(err.message || 'Gagal menggabungkan PDF');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Single PDF inspect
    onSingleFilePicked(tool, fileList) {
      const f = fileList && fileList[0];
      if (!f) return;
      haptic('light');
      inspectSinglePdf(tool, f, '');
    },

    reInspectWithPassword(tool, pwd) {
      const entry = state.singleFiles[tool];
      if (!entry || !entry.file) return;
      inspectSinglePdf(tool, entry.file, pwd || '');
    },

    // Split visual selection actions
    toggleSplitPage(pgNum) {
      const idx = state.splitSelected.indexOf(pgNum);
      if (idx >= 0) {
        state.splitSelected.splice(idx, 1);
      } else {
        state.splitSelected.push(pgNum);
      }
      setVal('pdf-split-spec', pagesToSpec(state.splitSelected));
      haptic('light');
      renderSplitLightTable();
      updateActionDock();
    },

    onSplitSpecTyped(val) {
      const entry = state.singleFiles.split;
      const total = Number((entry && entry.info && entry.info.page_count) || 0);
      if (total > 0) {
        state.splitSelected = parseSpecToPages(val, total);
        renderSplitLightTable();
      }
      updateActionDock();
    },

    setSplitPreset(preset) {
      const entry = state.singleFiles.split;
      const total = Number((entry && entry.info && entry.info.page_count) || 0);
      if (preset === 'clear') {
        state.splitSelected = [];
        setVal('pdf-split-spec', '');
      } else if (preset === 'all' && total > 0) {
        state.splitSelected = Array.from({ length: total }, (_, i) => i + 1);
        setVal('pdf-split-spec', total > 1 ? `1-${total}` : '1');
      } else if (total > 0) {
        state.splitSelected = parseSpecToPages(preset, total);
        setVal('pdf-split-spec', preset);
      } else {
        setVal('pdf-split-spec', preset);
      }
      haptic('light');
      renderSplitLightTable();
      updateActionDock();
    },

    async submitSplit() {
      if (state.busy) return;
      const entry = state.singleFiles.split;
      if (!entry || !entry.file) {
        notify('Pilih file PDF terlebih dahulu');
        return;
      }
      const spec = getVal('pdf-split-spec').trim();
      if (!spec) {
        notify('Pilih minimal 1 halaman atau isi rentang halaman');
        return;
      }
      state.busy = true;
      updateActionDock();
      try {
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('page_spec', spec);
        fd.append('password', getVal('pdf-split-password'));
        if (getVal('pdf-split-outname').trim()) fd.append('output_name', getVal('pdf-split-outname').trim());
        const res = await apiJson('/api/pdf/split', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Halaman PDF berhasil dipisahkan');
      } catch (err) {
        notify(err.message || 'Gagal memisahkan halaman PDF');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Reorder / rotate actions
    movePage(idx, delta) {
      const next = idx + delta;
      if (next < 0 || next >= state.reorderPages.length) return;
      const tmp = state.reorderPages[idx];
      state.reorderPages[idx] = state.reorderPages[next];
      state.reorderPages[next] = tmp;
      haptic('light');
      renderReorderDeck();
      updateActionDock();
    },

    rotatePage(idx) {
      const pg = state.reorderPages[idx];
      if (!pg) return;
      pg.rotate = (Number(pg.rotate || 0) + 90) % 360;
      haptic('light');
      renderReorderDeck();
      updateActionDock();
    },

    removePage(idx) {
      if (state.reorderPages.length <= 1) {
        notify('Minimal harus tersisa 1 halaman PDF');
        return;
      }
      state.reorderPages.splice(idx, 1);
      haptic('light');
      renderReorderDeck();
      updateActionDock();
    },

    resetPages() {
      if (!state.reorderOriginalPages.length) return;
      state.reorderPages = state.reorderOriginalPages.map((p) => Object.assign({}, p, { rotate: 0 }));
      haptic('light');
      renderReorderDeck();
      updateActionDock();
    },

    async submitReorder() {
      if (state.busy) return;
      const entry = state.singleFiles.reorder;
      if (!entry || !entry.file) {
        notify('Pilih file PDF terlebih dahulu');
        return;
      }
      if (!state.reorderPages.length) {
        notify('Minimal 1 halaman diperlukan');
        return;
      }
      state.busy = true;
      updateActionDock();
      try {
        const plan = state.reorderPages.map((p) => ({ page: p.page, rotate: p.rotate || 0 }));
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('plan', JSON.stringify(plan));
        fd.append('password', getVal('pdf-reorder-password'));
        if (getVal('pdf-reorder-outname').trim()) fd.append('output_name', getVal('pdf-reorder-outname').trim());
        const res = await apiJson('/api/pdf/reorder', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Susunan halaman PDF disimpan');
      } catch (err) {
        notify(err.message || 'Gagal menyusun ulang PDF');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Images to PDF actions
    onImagesPicked(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      files.forEach((f) => {
        if (state.images.length >= 20) return;
        let previewUrl = '';
        try {
          if (typeof URL !== 'undefined' && URL.createObjectURL) {
            previewUrl = URL.createObjectURL(f);
          }
        } catch (e) {}
        state.images.push({ file: f, name: f.name, size: f.size, previewUrl });
      });
      haptic('light');
      renderImageGrid();
      updateActionDock();
    },

    setImgOption(key, val) {
      state.imgOptions[key] = String(val);
      haptic('light');
      const attr = key === 'size' ? 'data-img-size' : key === 'orient' ? 'data-img-orient' : 'data-img-margin';
      document.querySelectorAll(`#screen-pdf [${attr}]`).forEach((btn) => {
        const targetVal = btn.getAttribute(attr);
        btn.classList.toggle('is-active', targetVal === String(val));
      });
      renderImageGrid();
      updateActionDock();
    },

    moveImage(idx, delta) {
      const next = idx + delta;
      if (next < 0 || next >= state.images.length) return;
      const tmp = state.images[idx];
      state.images[idx] = state.images[next];
      state.images[next] = tmp;
      haptic('light');
      renderImageGrid();
    },

    removeImage(idx) {
      const removed = state.images.splice(idx, 1)[0];
      if (removed && removed.previewUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        try { URL.revokeObjectURL(removed.previewUrl); } catch (e) {}
      }
      haptic('light');
      renderImageGrid();
      updateActionDock();
    },

    async submitImg2Pdf() {
      if (state.busy) return;
      if (!state.images.length) {
        notify('Pilih minimal 1 foto terlebih dahulu');
        return;
      }
      state.busy = true;
      updateActionDock();
      try {
        const fd = new FormData();
        state.images.forEach((img) => fd.append('files', img.file));
        fd.append('page_size', state.imgOptions.size || 'a4');
        fd.append('orientation', state.imgOptions.orient || 'auto');
        fd.append('margin_mm', state.imgOptions.margin || '10');
        fd.append('output_name', getVal('pdf-img-outname') || 'Scan_Foto.pdf');
        const res = await apiJson('/api/pdf/img2pdf', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Foto berhasil diubah menjadi PDF');
      } catch (err) {
        notify(err.message || 'Gagal membuat PDF dari foto');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Watermark actions
    setWatermarkPreset(text) {
      setVal('pdf-wm-text', text);
      haptic('light');
      renderWatermarkPreview();
      updateActionDock();
    },

    setWatermarkPos(pos) {
      state.wmPos = pos;
      haptic('light');
      document.querySelectorAll('#screen-pdf [data-wm-pos]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.wmPos === pos);
      });
      renderWatermarkPreview();
    },

    setWatermarkColor(hex) {
      state.wmColor = hex;
      haptic('light');
      document.querySelectorAll('#screen-pdf .pdf-wm-swatch').forEach((btn) => {
        const isMatch = btn.dataset && btn.dataset.wmColor === hex;
        btn.classList.toggle('ring-2', isMatch);
        btn.classList.toggle('ring-offset-2', isMatch);
        btn.classList.toggle('ring-offset-[#211218]', isMatch);
        btn.classList.toggle('ring-[#F4A3AE]', isMatch);
      });
      renderWatermarkPreview();
    },

    updateWatermarkPreview() {
      renderWatermarkPreview();
      updateActionDock();
    },

    async submitWatermark() {
      if (state.busy) return;
      const entry = state.singleFiles.watermark;
      if (!entry || !entry.file) {
        notify('Pilih file PDF terlebih dahulu');
        return;
      }
      const text = getVal('pdf-wm-text').trim();
      if (!text) {
        notify('Isi teks cap terlebih dahulu');
        return;
      }
      state.busy = true;
      updateActionDock();
      try {
        const opacityFloat = Math.max(10, Math.min(70, Number(getVal('pdf-wm-opacity') || 24))) / 100.0;
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('text', text);
        fd.append('position', state.wmPos || 'diagonal');
        fd.append('color', state.wmColor);
        fd.append('opacity', String(opacityFloat.toFixed(2)));
        fd.append('font_size', getVal('pdf-wm-size') || '42');
        fd.append('password', getVal('pdf-watermark-password'));
        if (getVal('pdf-wm-outname').trim()) fd.append('output_name', getVal('pdf-wm-outname').trim());
        const res = await apiJson('/api/pdf/watermark', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Cap watermark berhasil ditempel');
      } catch (err) {
        notify(err.message || 'Gagal memberi watermark PDF');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Protect / Unlock actions
    setProtectMode(mode) {
      state.protectMode = mode === 'unlock' ? 'unlock' : 'lock';
      haptic('light');
      const isLock = state.protectMode === 'lock';
      const lockBtn = document.getElementById('pdf-protect-mode-lock');
      const unlockBtn = document.getElementById('pdf-protect-mode-unlock');
      if (lockBtn) lockBtn.classList.toggle('is-active', isLock);
      if (unlockBtn) unlockBtn.classList.toggle('is-active', !isLock);

      const curWrap = document.getElementById('pdf-protect-current-wrap');
      const strWrap = document.getElementById('pdf-protect-strength-wrap');
      const pwdLabel = document.getElementById('pdf-protect-pwd-label');
      if (curWrap) curWrap.classList.toggle('hidden', !isLock);
      if (strWrap) strWrap.classList.toggle('hidden', !isLock);
      if (pwdLabel) pwdLabel.innerText = isLock ? 'Kata sandi baru' : 'Kata sandi dokumen';
      updateActionDock();
    },

    updatePasswordStrength() {
      const val = getVal('pdf-protect-pwd');
      let score = 0;
      if (val.length >= 4) score += 1;
      if (val.length >= 8) score += 1;
      if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 1;
      if (/\d/.test(val) || /[^a-zA-Z0-9]/.test(val)) score += 1;

      const colors = ['bg-[#F06A6A]', 'bg-[#F4A3AE]', 'bg-[#F4A3AE]', 'bg-[#4BC18B]'];
      const labels = [
        'Minimal 6 karakter untuk perlindungan kuat',
        'Sandi lemah — tambahkan angka atau huruf besar',
        'Sandi cukup baik',
        'Sandi kuat',
        'Sandi sangat kuat',
      ];
      for (let i = 1; i <= 4; i += 1) {
        const bar = document.getElementById(`pdf-str-${i}`);
        if (!bar) continue;
        bar.className = `h-1 rounded-full transition-colors ${i <= score ? colors[Math.max(0, score - 1)] : 'bg-white/[0.08]'}`;
      }
      const lbl = document.getElementById('pdf-str-label');
      if (lbl) lbl.innerText = val.length === 0 ? labels[0] : labels[score];
      updateActionDock();
    },

    togglePasswordVisibility() {
      const inp = document.getElementById('pdf-protect-pwd');
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
    },

    async submitProtect() {
      if (state.busy) return;
      const entry = state.singleFiles.protect;
      if (!entry || !entry.file) {
        notify('Pilih file PDF terlebih dahulu');
        return;
      }
      const pwd = getVal('pdf-protect-pwd');
      if (!pwd.trim()) {
        notify('Masukkan kata sandi terlebih dahulu');
        return;
      }
      const isLock = state.protectMode === 'lock';
      state.busy = true;
      updateActionDock();
      try {
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('mode', state.protectMode);
        fd.append('password', pwd);
        if (isLock) fd.append('current_password', getVal('pdf-protect-current'));
        if (getVal('pdf-protect-outname').trim()) fd.append('output_name', getVal('pdf-protect-outname').trim());
        const res = await apiJson('/api/pdf/protect', { method: 'POST', body: fd });
        applyResultSuccess(res, isLock ? 'PDF berhasil dikunci kata sandi' : 'Kunci PDF berhasil dibuka');
      } catch (err) {
        notify(err.message || 'Gagal memproses proteksi PDF');
      } finally {
        state.busy = false;
        updateActionDock();
      }
    },

    // Download & Telegram
    async downloadItem(itemId) {
      const target = state.history.find((x) => x.id === itemId) || state.currentResult;
      const filename = (target && target.filename) || 'ShedapPDF_Result.pdf';
      try {
        notify('Menyiapkan unduhan PDF...');
        const url = `${withUserId(`/api/pdf/history/${itemId}/download`)}&_t=${Date.now()}`;
        const resp = await fetch(url, { method: 'GET', cache: 'no-store' });
        if (!resp.ok) {
          const err = await resp.json().catch(() => ({}));
          throw new Error(err.error || 'Gagal mengunduh PDF');
        }
        const blob = await resp.blob();
        triggerBlobDownload(blob, filename);
        notify('Berkas PDF berhasil diunduh');
      } catch (err) {
        notify(err.message || 'Gagal mengunduh PDF');
      }
    },

    downloadCurrentResult() {
      if (!state.currentResult || !state.currentResult.id) return;
      pdfStudio.downloadItem(state.currentResult.id);
    },

    async sendItemTelegram(itemId) {
      try {
        notify('Mengirim PDF ke Telegram...');
        await apiJson('/api/pdf/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: itemId }),
        });
        haptic('medium');
        notify('PDF berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram');
      }
    },

    sendCurrentTelegram() {
      if (!state.currentResult || !state.currentResult.id) return;
      pdfStudio.sendItemTelegram(state.currentResult.id);
    },

    // Result sheet, history sheet & delete modal
    closeResultSheet() {
      closeSheet('pdf-result-sheet');
    },

    openHistorySheet() {
      haptic('light');
      updateHistoryBadge();
      renderHistoryState();
      openSheet('pdf-history-sheet');
      fetchHistory();
    },

    closeHistorySheet() {
      closeSheet('pdf-history-sheet');
    },

    setHistorySearch(q) {
      state.historySearch = String(q || '');
      renderHistoryState();
    },

    openDeleteConfirm(itemId) {
      const item = state.history.find((x) => x.id === itemId);
      if (!item) return;
      state.pendingDeleteId = itemId;
      const desc = document.getElementById('pdf-delete-desc');
      if (desc) {
        desc.innerText = `Berkas "${middleTruncate(item.filename || item.title, 36)}" akan dihapus permanen dari arsip Anda.`;
      }
      const modal = document.getElementById('pdf-delete-modal');
      if (modal) {
        modal.classList.add('pdf-open');
        requestAnimationFrame(() => modal.classList.add('pdf-visible'));
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      const modal = document.getElementById('pdf-delete-modal');
      if (modal) {
        modal.classList.remove('pdf-visible');
        setTimeout(() => modal.classList.remove('pdf-open'), 200);
      }
    },

    async confirmDeleteItem() {
      const targetId = state.pendingDeleteId;
      pdfStudio.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.history.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.history[idx];

      // Optimistic removal
      state.history.splice(idx, 1);
      if (state.currentResult && state.currentResult.id === targetId) {
        state.currentResult = null;
      }
      updateHistoryBadge();
      renderHistoryState();
      haptic('medium');
      notify('Berkas dihapus dari arsip');

      try {
        const res = await apiJson(`/api/pdf/history/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        updateHistoryBadge();
      } catch (err) {
        state.history.splice(idx, 0, removed);
        updateHistoryBadge();
        renderHistoryState();
        notify(err.message || 'Gagal menghapus berkas');
      }
    },
  };

  window.pdfStudio = pdfStudio;
  window.ShedapPDF = pdfStudio;
  window.pdfInitApp = function () {
    pdfStudio.init();
  };
})();
