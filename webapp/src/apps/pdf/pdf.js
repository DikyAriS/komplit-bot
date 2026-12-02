(function () {
  'use strict';

  const TOOL_KEYS = ['merge', 'split', 'reorder', 'img2pdf', 'watermark', 'protect'];

  const state = {
    initialized: false,
    userId: 'default',
    tool: 'merge',
    busy: false,
    mergeFiles: [], // [{ file, name, size }]
    images: [], // [{ file, name, size, previewUrl }]
    singleFiles: {
      split: null, // { file, info }
      reorder: null,
      watermark: null,
      protect: null,
    },
    reorderPages: [], // [{ page, width_pt, height_pt, orientation, rotate }]
    reorderOriginalPages: [],
    wmColor: '#C8232C',
    protectMode: 'lock',
    currentResult: null,
    history: [],
    stats: { total_docs: 0, total_pages: 0, total_size_label: '0 B' },
    historySearch: '',
    pendingDeleteId: null,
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

  function setBusy(btnId, busy, busyLabel, normalLabel) {
    state.busy = busy;
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = !!busy;
    btn.style.opacity = busy ? '0.68' : '1';
    const span = btn.querySelector('span');
    if (span) span.innerText = busy ? busyLabel : normalLabel;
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
    try {
      const res = await apiJson('/api/pdf/history?limit=50', { method: 'GET' });
      state.history = Array.isArray(res.items) ? res.items : [];
      if (res.stats) state.stats = res.stats;
      updateHistoryBadge();
      renderHistoryList();
    } catch (e) {}
  }

  function applyResultSuccess(res, successMsg) {
    if (res && res.item) {
      state.currentResult = res.item;
      // 0ms update: prepend item langsung ke riwayat tanpa menunggu fetch GET
      state.history = [res.item, ...state.history.filter((x) => x.id !== res.item.id)];
      if (res.stats) {
        state.stats = res.stats;
      } else {
        state.stats.total_docs = state.history.length;
        state.stats.total_pages = Number(state.stats.total_pages || 0) + Number(res.item.page_count || 0);
      }
      updateHistoryBadge();
      renderHistoryList();
      renderResultCard();
    }
    haptic('medium');
    notify(successMsg);
  }

  function renderResultCard() {
    const card = document.getElementById('pdf-result-card');
    if (!card) return;
    if (!state.currentResult) {
      card.classList.add('hidden');
      return;
    }
    const item = state.currentResult;
    card.classList.remove('hidden');
    const nameEl = document.getElementById('pdf-result-filename');
    const metaEl = document.getElementById('pdf-result-meta');
    if (nameEl) nameEl.innerText = item.filename || item.title || 'ShedapPDF_Result.pdf';
    if (metaEl) {
      metaEl.innerText = `${item.page_count || 0} halaman - ${item.file_size_label || formatBytes(item.file_size)} - ${item.summary || item.tool_label}`;
    }
  }

  // ==================== MERGE LIST ====================
  function renderMergeList() {
    const el = document.getElementById('pdf-merge-list');
    if (!el) return;
    if (!state.mergeFiles.length) {
      el.innerHTML = '<div class="rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-3 text-[12px] text-[#64615A] text-center">Belum ada berkas PDF dipilih. Tambahkan minimal 2 berkas.</div>';
      return;
    }
    el.innerHTML = state.mergeFiles
      .map((entry, idx) => {
        const upDisabled = idx === 0 ? 'opacity-30 pointer-events-none' : '';
        const downDisabled = idx === state.mergeFiles.length - 1 ? 'opacity-30 pointer-events-none' : '';
        return `
          <div class="flex items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] bg-white px-3 py-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-6 h-6 rounded-lg bg-[#18181B] text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
              <div class="min-w-0">
                <p class="text-[12.5px] font-bold text-[#18181B] truncate">${escHtml(entry.name)}</p>
                <p class="text-[11px] text-[#64615A]">${formatBytes(entry.size)}</p>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" onclick="pdfStudio.moveMergeFile(${idx}, -1)" class="pdf-press pdf-hover-surface w-7 h-7 rounded-lg border border-[#E5E1D8] bg-[#FAF9F6] flex items-center justify-center ${upDisabled}" aria-label="Naik">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 10 4-4 4 4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.moveMergeFile(${idx}, 1)" class="pdf-press pdf-hover-surface w-7 h-7 rounded-lg border border-[#E5E1D8] bg-[#FAF9F6] flex items-center justify-center ${downDisabled}" aria-label="Turun">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 6 4 4 4-4"/></svg>
              </button>
              <button type="button" onclick="pdfStudio.removeMergeFile(${idx})" class="pdf-press w-7 h-7 rounded-lg border border-[#F5D0D2] bg-[#FEF2F2] text-[#C8232C] flex items-center justify-center" aria-label="Hapus">
                <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== REORDER DECK ====================
  function renderReorderDeck() {
    const el = document.getElementById('pdf-reorder-deck');
    if (!el) return;
    if (!state.reorderPages.length) {
      el.innerHTML = '<div class="col-span-full rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-4 text-[12px] text-[#64615A] text-center">Unggah PDF terlebih dahulu untuk mengatur halaman.</div>';
      return;
    }
    el.innerHTML = state.reorderPages
      .map((pg, idx) => {
        const leftDisabled = idx === 0 ? 'opacity-30 pointer-events-none' : '';
        const rightDisabled = idx === state.reorderPages.length - 1 ? 'opacity-30 pointer-events-none' : '';
        const orientTxt = pg.orientation === 'landscape' ? 'Lanskap' : 'Potret';
        const rotBadge = pg.rotate ? `<span class="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#B45309] text-[10px] font-extrabold">+${pg.rotate} deg</span>` : '';
        return `
          <div class="rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] p-2.5 flex flex-col justify-between gap-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="px-2 py-0.5 rounded-md bg-[#18181B] text-white text-[11px] font-extrabold">#${idx + 1}</span>
                <span class="text-[12px] font-bold text-[#18181B] truncate">Hal Asli ${pg.page}</span>
              </div>
              <div class="flex items-center gap-1">
                ${rotBadge}
                <span class="text-[10.5px] font-semibold text-[#64615A]">${orientTxt}</span>
              </div>
            </div>
            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" onclick="pdfStudio.movePage(${idx}, -1)" class="pdf-press pdf-hover-surface py-1.5 rounded-lg bg-white border border-[#E5E1D8] text-[11px] font-bold text-[#18181B] ${leftDisabled}">Naik</button>
              <button type="button" onclick="pdfStudio.movePage(${idx}, 1)" class="pdf-press pdf-hover-surface py-1.5 rounded-lg bg-white border border-[#E5E1D8] text-[11px] font-bold text-[#18181B] ${rightDisabled}">Turun</button>
              <button type="button" onclick="pdfStudio.rotatePage(${idx})" class="pdf-press pdf-hover-surface py-1.5 rounded-lg bg-white border border-[#E5E1D8] text-[11px] font-bold text-[#18181B]">Putar 90</button>
              <button type="button" onclick="pdfStudio.removePage(${idx})" class="pdf-press py-1.5 rounded-lg bg-[#FEF2F2] border border-[#F5D0D2] text-[11px] font-bold text-[#C8232C]">Hapus</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== IMAGES TO PDF GRID ====================
  function renderImageGrid() {
    const el = document.getElementById('pdf-img-grid');
    if (!el) return;
    if (!state.images.length) {
      el.innerHTML = '<div class="col-span-full rounded-xl border border-[#E5E1D8] bg-[#FAF9F6] px-3 py-4 text-[12px] text-[#64615A] text-center">Belum ada foto dipilih.</div>';
      return;
    }
    el.innerHTML = state.images
      .map((img, idx) => {
        const leftDisabled = idx === 0 ? 'opacity-30 pointer-events-none' : '';
        const rightDisabled = idx === state.images.length - 1 ? 'opacity-30 pointer-events-none' : '';
        const thumbHtml = img.previewUrl
          ? `<img src="${escHtml(img.previewUrl)}" alt="${escHtml(img.name)}" class="w-full h-24 object-cover rounded-lg border border-[#E5E1D8]"/>`
          : `<div class="w-full h-24 rounded-lg bg-[#EFECE5] flex items-center justify-center text-[11px] font-bold text-[#64615A]">FOTO ${idx + 1}</div>`;
        return `
          <div class="rounded-xl border border-[#E5E1D8] bg-white p-2 space-y-1.5">
            <div class="relative">
              ${thumbHtml}
              <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#18181B]/85 text-white text-[10px] font-extrabold">${idx + 1}</span>
            </div>
            <p class="text-[11px] font-bold text-[#18181B] truncate">${escHtml(img.name)}</p>
            <div class="grid grid-cols-3 gap-1">
              <button type="button" onclick="pdfStudio.moveImage(${idx}, -1)" class="pdf-press pdf-hover-surface py-1 rounded-md border border-[#E5E1D8] text-[10.5px] font-bold ${leftDisabled}">Kiri</button>
              <button type="button" onclick="pdfStudio.moveImage(${idx}, 1)" class="pdf-press pdf-hover-surface py-1 rounded-md border border-[#E5E1D8] text-[10.5px] font-bold ${rightDisabled}">Kanan</button>
              <button type="button" onclick="pdfStudio.removeImage(${idx})" class="pdf-press py-1 rounded-md bg-[#FEF2F2] text-[#C8232C] text-[10.5px] font-bold">Hapus</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ==================== WATERMARK LIVE PREVIEW ====================
  function renderWatermarkPreview() {
    const text = getVal('pdf-wm-text').trim() || 'CONFIDENTIAL';
    const pos = getVal('pdf-wm-pos') || 'diagonal';
    const opacityPct = Math.max(10, Math.min(70, Number(getVal('pdf-wm-opacity') || 22)));
    const fsize = Math.max(18, Math.min(72, Number(getVal('pdf-wm-size') || 40)));

    const opLabel = document.getElementById('pdf-wm-opacity-val');
    const szLabel = document.getElementById('pdf-wm-size-val');
    if (opLabel) opLabel.innerText = `${opacityPct}%`;
    if (szLabel) szLabel.innerText = `${fsize} pt`;

    const box = document.getElementById('pdf-wm-preview');
    if (!box) return;

    box.style.color = state.wmColor;
    box.style.opacity = String(opacityPct / 100);
    const previewPx = Math.round(Math.max(12, Math.min(28, fsize * 0.52)));
    box.style.fontSize = `${previewPx}px`;

    if (pos === 'center') {
      box.style.transform = 'rotate(0deg)';
      box.innerText = text;
    } else if (pos === 'tile') {
      box.style.transform = 'rotate(-18deg)';
      box.style.fontSize = `${Math.max(11, Math.round(previewPx * 0.68))}px`;
      box.innerText = `${text}   ${text}   ${text}`;
    } else {
      box.style.transform = 'rotate(-24deg)';
      box.innerText = text;
    }
  }

  // ==================== HISTORY SHEET & MODAL ====================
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
    }, 220);
  }

  function attachSwipeDismiss(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.pdfSwipeBound) return;
    handle.dataset.pdfSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.pdf-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.pdf-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.pdf-sheet-backdrop') : null,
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

    const finish = () => {
      if (!tracking) return;
      tracking = false;
      const { panel, backdrop } = getLayers();
      if (panel) panel.style.transition = '';
      if (backdrop) backdrop.style.transition = '';
      const vel = lastDy / Math.max(16, Date.now() - startTime);
      if (lastDy > 75 || (lastDy > 20 && vel > 0.45)) {
        if (panel) panel.style.transform = 'translateY(100%)';
        if (backdrop) backdrop.style.opacity = '0';
        haptic('light');
        closeFn();
      } else {
        if (panel) panel.style.transform = '';
        if (backdrop) backdrop.style.opacity = '';
      }
    };
    handle.addEventListener('touchend', finish, { passive: true });
    handle.addEventListener('touchcancel', finish, { passive: true });
  }

  function renderHistoryList() {
    const listEl = document.getElementById('pdf-history-list');
    const emptyEl = document.getElementById('pdf-history-empty');
    if (!listEl || !emptyEl) return;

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
        return `
          <article class="rounded-2xl bg-white border border-[#E5E1D8] p-3.5 space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="px-2 py-0.5 rounded-md bg-[#F7F5F0] border border-[#E5E1D8] text-[10px] font-extrabold text-[#C8232C]">${escHtml(item.tool_label || item.tool)}</span>
                  <span class="text-[11px] font-semibold text-[#64615A]">${item.page_count || 0} hal - ${escHtml(item.file_size_label || formatBytes(item.file_size))}</span>
                </div>
                <h4 class="text-[13.5px] font-extrabold text-[#18181B] truncate mt-1">${escHtml(item.filename || item.title)}</h4>
                <p class="text-[11.5px] text-[#64615A] truncate">${escHtml(item.summary || '-')}</p>
              </div>
              <button type="button" onclick="pdfStudio.openDeleteConfirm(${Number(item.id)})" class="pdf-press w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#C8232C] flex items-center justify-center shrink-0" aria-label="Hapus riwayat">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/>
                </svg>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="pdfStudio.downloadItem(${Number(item.id)})" class="pdf-press pdf-hover-ink py-2 px-3 rounded-xl bg-[#18181B] text-white text-[12px] font-bold">Unduh PDF</button>
              <button type="button" onclick="pdfStudio.sendItemTelegram(${Number(item.id)})" class="pdf-press pdf-hover-surface py-2 px-3 rounded-xl bg-[#F7F5F0] border border-[#E5E1D8] text-[#18181B] text-[12px] font-bold">Kirim Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function inspectSinglePdf(tool, file, password) {
    const metaEl = document.getElementById(`pdf-${tool}-meta`);
    const nameEl = document.getElementById(`pdf-${tool}-filename`);
    if (nameEl) nameEl.innerText = file.name || 'Dokumen.pdf';
    if (metaEl) metaEl.innerText = 'Memeriksa struktur halaman PDF...';

    try {
      const fd = new FormData();
      fd.append('file', file);
      if (password) fd.append('password', password);
      const res = await apiJson('/api/pdf/inspect', { method: 'POST', body: fd });
      const info = res.info || {};
      state.singleFiles[tool] = { file, info };

      if (info.is_encrypted && !info.unlocked) {
        if (metaEl) metaEl.innerText = `${info.file_size_label} - PDF Terkunci Password`;
        if (tool === 'reorder') {
          state.reorderPages = [];
          renderReorderDeck();
        }
        return;
      }

      const lockTxt = info.is_encrypted ? 'Terbuka dengan Password' : 'Tidak Terkunci';
      if (metaEl) metaEl.innerText = `${info.page_count} halaman - ${info.file_size_label} - ${lockTxt}`;

      if (tool === 'reorder') {
        state.reorderOriginalPages = (info.pages || []).map((p) => Object.assign({}, p, { rotate: 0 }));
        state.reorderPages = state.reorderOriginalPages.map((p) => Object.assign({}, p));
        renderReorderDeck();
      } else if (tool === 'split') {
        const curSpec = getVal('pdf-split-spec').trim();
        if (!curSpec || curSpec === '1') {
          setVal('pdf-split-spec', info.page_count > 1 ? `1-${Math.min(3, info.page_count)}` : '1');
        }
      }
    } catch (err) {
      state.singleFiles[tool] = { file, info: null };
      if (metaEl) metaEl.innerText = err.message || 'Gagal memeriksa PDF';
      notify(err.message || 'Gagal memeriksa berkas PDF');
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

  // ==================== PUBLIC CONTROLLER ====================
  const pdfStudio = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        renderMergeList();
        renderReorderDeck();
        renderImageGrid();
        renderWatermarkPreview();
        attachSwipeDismiss('pdf-history-drag-handle', () => pdfStudio.closeHistorySheet());
      }
      fetchHistory();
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
        if (rail) rail.classList.toggle('is-active', active);
      });
    },

    // Merge actions
    onMergeFilesPicked(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      files.forEach((f) => {
        if (state.mergeFiles.length < 20) {
          state.mergeFiles.push({ file: f, name: f.name, size: f.size });
        }
      });
      haptic('light');
      renderMergeList();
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
    },

    async submitMerge() {
      if (state.busy) return;
      if (state.mergeFiles.length < 2) {
        notify('Pilih minimal 2 file PDF untuk digabungkan');
        return;
      }
      setBusy('pdf-btn-merge', true, 'Menggabungkan PDF...', 'Gabung PDF Sekarang');
      try {
        const fd = new FormData();
        state.mergeFiles.forEach((entry) => fd.append('files', entry.file));
        fd.append('output_name', getVal('pdf-merge-outname') || 'Gabungan_Dokumen.pdf');
        const res = await apiJson('/api/pdf/merge', { method: 'POST', body: fd });
        applyResultSuccess(res, 'PDF berhasil digabungkan');
      } catch (err) {
        notify(err.message || 'Gagal menggabungkan PDF');
      } finally {
        setBusy('pdf-btn-merge', false, 'Menggabungkan PDF...', 'Gabung PDF Sekarang');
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

    // Split actions
    setSplitPreset(spec) {
      setVal('pdf-split-spec', spec);
      haptic('light');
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
        notify('Masukkan rentang halaman yang ingin diambil');
        return;
      }
      setBusy('pdf-btn-split', true, 'Memisahkan Halaman...', 'Pisah Halaman PDF');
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
        setBusy('pdf-btn-split', false, 'Memisahkan Halaman...', 'Pisah Halaman PDF');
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
    },

    rotatePage(idx) {
      const pg = state.reorderPages[idx];
      if (!pg) return;
      pg.rotate = (Number(pg.rotate || 0) + 90) % 360;
      haptic('light');
      renderReorderDeck();
    },

    removePage(idx) {
      if (state.reorderPages.length <= 1) {
        notify('Minimal harus tersisa 1 halaman PDF');
        return;
      }
      state.reorderPages.splice(idx, 1);
      haptic('light');
      renderReorderDeck();
    },

    resetPages() {
      if (!state.reorderOriginalPages.length) return;
      state.reorderPages = state.reorderOriginalPages.map((p) => Object.assign({}, p, { rotate: 0 }));
      haptic('light');
      renderReorderDeck();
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
      setBusy('pdf-btn-reorder', true, 'Menyusun Halaman...', 'Simpan Susunan Halaman');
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
        setBusy('pdf-btn-reorder', false, 'Menyusun Halaman...', 'Simpan Susunan Halaman');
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
    },

    async submitImg2Pdf() {
      if (state.busy) return;
      if (!state.images.length) {
        notify('Pilih minimal 1 foto terlebih dahulu');
        return;
      }
      setBusy('pdf-btn-img2pdf', true, 'Membuat PDF...', 'Buat PDF dari Foto');
      try {
        const fd = new FormData();
        state.images.forEach((img) => fd.append('files', img.file));
        fd.append('page_size', getVal('pdf-img-size') || 'a4');
        fd.append('orientation', getVal('pdf-img-orient') || 'auto');
        fd.append('margin_mm', getVal('pdf-img-margin') || '10');
        fd.append('output_name', getVal('pdf-img-outname') || 'Scan_Foto.pdf');
        const res = await apiJson('/api/pdf/img2pdf', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Foto berhasil diubah menjadi PDF');
      } catch (err) {
        notify(err.message || 'Gagal membuat PDF dari foto');
      } finally {
        setBusy('pdf-btn-img2pdf', false, 'Membuat PDF...', 'Buat PDF dari Foto');
      }
    },

    // Watermark actions
    setWatermarkColor(hex) {
      state.wmColor = hex;
      haptic('light');
      const swatches = document.querySelectorAll('#screen-pdf .pdf-wm-swatch');
      if (swatches && swatches.forEach) {
        swatches.forEach((btn) => {
          const isMatch = btn.dataset && btn.dataset.wmColor === hex;
          btn.classList.toggle('ring-2', isMatch);
          btn.classList.toggle('ring-offset-2', isMatch);
          btn.classList.toggle('ring-[#18181B]', isMatch);
        });
      }
      renderWatermarkPreview();
    },

    updateWatermarkPreview() {
      renderWatermarkPreview();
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
        notify('Isi teks watermark terlebih dahulu');
        return;
      }
      setBusy('pdf-btn-watermark', true, 'Menempel Watermark...', 'Tempel Watermark ke PDF');
      try {
        const opacityFloat = Math.max(10, Math.min(70, Number(getVal('pdf-wm-opacity') || 22))) / 100.0;
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('text', text);
        fd.append('position', getVal('pdf-wm-pos') || 'diagonal');
        fd.append('color', state.wmColor);
        fd.append('opacity', String(opacityFloat.toFixed(2)));
        fd.append('font_size', getVal('pdf-wm-size') || '40');
        fd.append('password', getVal('pdf-watermark-password'));
        if (getVal('pdf-wm-outname').trim()) fd.append('output_name', getVal('pdf-wm-outname').trim());
        const res = await apiJson('/api/pdf/watermark', { method: 'POST', body: fd });
        applyResultSuccess(res, 'Watermark berhasil ditempel ke PDF');
      } catch (err) {
        notify(err.message || 'Gagal memberi watermark PDF');
      } finally {
        setBusy('pdf-btn-watermark', false, 'Menempel Watermark...', 'Tempel Watermark ke PDF');
      }
    },

    // Protect / Unlock actions
    setProtectMode(mode) {
      state.protectMode = mode === 'unlock' ? 'unlock' : 'lock';
      haptic('light');
      const isLock = state.protectMode === 'lock';
      const lockBtn = document.getElementById('pdf-protect-mode-lock');
      const unlockBtn = document.getElementById('pdf-protect-mode-unlock');
      if (lockBtn) {
        lockBtn.className = isLock
          ? 'pdf-press px-3 py-1.5 rounded-lg text-[11.5px] font-extrabold bg-[#18181B] text-white'
          : 'pdf-press px-3 py-1.5 rounded-lg text-[11.5px] font-bold text-[#64615A]';
      }
      if (unlockBtn) {
        unlockBtn.className = !isLock
          ? 'pdf-press px-3 py-1.5 rounded-lg text-[11.5px] font-extrabold bg-[#18181B] text-white'
          : 'pdf-press px-3 py-1.5 rounded-lg text-[11.5px] font-bold text-[#64615A]';
      }
      const curWrap = document.getElementById('pdf-protect-current-wrap');
      const pwdLabel = document.getElementById('pdf-protect-pwd-label');
      const btnLabel = document.getElementById('pdf-protect-btn-label');
      if (curWrap) curWrap.classList.toggle('hidden', !isLock);
      if (pwdLabel) pwdLabel.innerText = isLock ? 'Password Baru' : 'Password Dokumen Ini';
      if (btnLabel) btnLabel.innerText = isLock ? 'Kunci PDF dengan Password' : 'Buka Kunci Password PDF';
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
        notify('Masukkan password terlebih dahulu');
        return;
      }
      const isLock = state.protectMode === 'lock';
      const normalLbl = isLock ? 'Kunci PDF dengan Password' : 'Buka Kunci Password PDF';
      const busyLbl = isLock ? 'Mengunci PDF...' : 'Membuka Kunci...';
      setBusy('pdf-btn-protect', true, busyLbl, normalLbl);
      try {
        const fd = new FormData();
        fd.append('file', entry.file);
        fd.append('mode', state.protectMode);
        fd.append('password', pwd);
        if (isLock) fd.append('current_password', getVal('pdf-protect-current'));
        if (getVal('pdf-protect-outname').trim()) fd.append('output_name', getVal('pdf-protect-outname').trim());
        const res = await apiJson('/api/pdf/protect', { method: 'POST', body: fd });
        applyResultSuccess(res, isLock ? 'PDF berhasil dikunci password' : 'Kunci PDF berhasil dibuka');
      } catch (err) {
        notify(err.message || 'Gagal memproses proteksi PDF');
      } finally {
        setBusy('pdf-btn-protect', false, busyLbl, normalLbl);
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

    // History sheet & delete confirmation
    openHistorySheet() {
      haptic('light');
      renderHistoryList();
      updateHistoryBadge();
      openSheet('pdf-history-sheet');
      fetchHistory();
    },

    closeHistorySheet() {
      closeSheet('pdf-history-sheet');
    },

    setHistorySearch(q) {
      state.historySearch = String(q || '');
      renderHistoryList();
    },

    openDeleteConfirm(itemId) {
      const item = state.history.find((x) => x.id === itemId);
      if (!item) return;
      state.pendingDeleteId = itemId;
      const desc = document.getElementById('pdf-delete-desc');
      if (desc) {
        desc.innerText = `Berkas "${item.filename || item.title}" akan dihapus permanen dari riwayat Anda.`;
      }
      const modal = document.getElementById('pdf-delete-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      const modal = document.getElementById('pdf-delete-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    async confirmDeleteItem() {
      const targetId = state.pendingDeleteId;
      pdfStudio.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.history.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.history[idx];

      // 0ms optimistic removal
      state.history.splice(idx, 1);
      if (state.currentResult && state.currentResult.id === targetId) {
        state.currentResult = null;
        renderResultCard();
      }
      updateHistoryBadge();
      renderHistoryList();
      haptic('medium');
      notify('Dokumen dihapus dari riwayat');

      try {
        const res = await apiJson(`/api/pdf/history/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        updateHistoryBadge();
      } catch (err) {
        // Rollback jika server gagal
        state.history.splice(idx, 0, removed);
        updateHistoryBadge();
        renderHistoryList();
        notify(err.message || 'Gagal menghapus dokumen');
      }
    },
  };

  window.pdfStudio = pdfStudio;
  window.ShedapPDF = pdfStudio;
  window.pdfInitApp = function () {
    pdfStudio.init();
  };
})();
