(function () {
  'use strict';

  const SIZE_META = {
    '2x3': { label: '2x3 cm', wPx: 255, hPx: 330, boxW: 158, boxH: 204 },
    '3x4': { label: '3x4 cm', wPx: 330, hPx: 450, boxW: 176, boxH: 240 },
    '4x6': { label: '4x6 cm', wPx: 450, hPx: 660, boxW: 164, boxH: 240 },
    '35x45': { label: '3.5x4.5 cm', wPx: 413, hPx: 531, boxW: 186, boxH: 240 },
    '5x5': { label: '5x5 cm', wPx: 600, hPx: 600, boxW: 210, boxH: 210 },
  };

  const BG_HEX = {
    keep: '#142536',
    red: '#CC1B2B',
    blue: '#0B4EA2',
    white: '#FFFFFF',
    gray: '#E5E7EB',
  };

  const state = {
    initialized: false,
    userId: 'default',
    busy: false,
    sourceFile: null,
    previewObjectUrl: '',
    sizeKey: '3x4',
    bgKey: 'red',
    customBgHex: '#CC1B2B',
    showGuide: true,
    resultVariant: 'single',
    currentResult: null,
    items: [],
    stats: { total_count: 0, total_size_label: '0 B' },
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

  function setText(id, txt) {
    const el = document.getElementById(id);
    if (el) el.innerText = String(txt == null ? '' : txt);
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

  function fileUrl(itemId, variant, asDownload) {
    const dlParam = asDownload ? '&download=1' : '';
    return `${withUserId(`/api/pasfoto/items/${itemId}/file/${variant}`)}${dlParam}&_t=${Date.now()}`;
  }

  function updateViewfinderVisuals() {
    const meta = SIZE_META[state.sizeKey] || SIZE_META['3x4'];
    setText('pf-viewfinder-spec', `${meta.label} (${meta.wPx}x${meta.hPx} px - 300 DPI)`);

    const box = document.getElementById('pf-frame-box');
    if (box) {
      box.style.width = `${meta.boxW}px`;
      box.style.height = `${meta.boxH}px`;
      const hex = state.bgKey === 'custom' ? state.customBgHex : (BG_HEX[state.bgKey] || '#CC1B2B');
      box.style.backgroundColor = hex;
    }

    const zoom = Number(getVal('pf-zoom') || 1.0);
    const ox = Number(getVal('pf-offset-x') || 0);
    const oy = Number(getVal('pf-offset-y') || 0);
    const bright = Number(getVal('pf-brightness') || 1.0);
    const cont = Number(getVal('pf-contrast') || 1.0);

    setText('pf-val-zoom', `${zoom.toFixed(2)}x`);
    setText('pf-val-x', `${Math.round(ox * 100)}%`);
    setText('pf-val-y', `${Math.round(oy * 100)}%`);
    setText('pf-val-bright', `${Math.round(bright * 100)}%`);
    setText('pf-val-contrast', `${Math.round(cont * 100)}%`);

    const img = document.getElementById('pf-preview-img');
    if (img) {
      const txPct = Math.round(-ox * 45);
      const tyPct = Math.round(-oy * 45);
      img.style.transform = `translate(${txPct}%, ${tyPct}%) scale(${zoom})`;
      img.style.filter = `brightness(${bright}) contrast(${cont})`;
    }
  }

  function renderResultCard() {
    const card = document.getElementById('pf-result-card');
    if (!card) return;
    if (!state.currentResult) {
      card.classList.add('hidden');
      return;
    }
    const item = state.currentResult;
    card.classList.remove('hidden');
    setText('pf-result-title', item.title || `Pas Foto ${item.size_label}`);
    setText(
      'pf-result-meta',
      `${item.size_label} (${item.width_px}x${item.height_px} px) - ${item.sheet_label} (${item.copies} foto) - Latar ${item.bg_label}`
    );

    const singleBtn = document.getElementById('pf-res-tab-single');
    const sheetBtn = document.getElementById('pf-res-tab-sheet');
    const isSingle = state.resultVariant !== 'sheet';
    if (singleBtn) {
      singleBtn.className = isSingle
        ? 'pf-press px-2.5 py-1 rounded-lg bg-[#0F1D2B] text-white text-[11px] font-extrabold'
        : 'pf-press px-2.5 py-1 rounded-lg text-[#526577] text-[11px] font-bold';
    }
    if (sheetBtn) {
      sheetBtn.className = !isSingle
        ? 'pf-press px-2.5 py-1 rounded-lg bg-[#0F1D2B] text-white text-[11px] font-extrabold'
        : 'pf-press px-2.5 py-1 rounded-lg text-[#526577] text-[11px] font-bold';
    }

    const resImg = document.getElementById('pf-result-img');
    if (resImg && item.id) {
      resImg.src = fileUrl(item.id, isSingle ? 'single' : 'sheet', false);
    }
  }

  function updateGalleryBadges() {
    setText('pf-gallery-badge', String(state.items.length));
    setText('pf-stat-count', `${state.items.length} proyek tersimpan lokal (${state.stats.total_size_label || '0 B'})`);
  }

  function renderGalleryList() {
    const listEl = document.getElementById('pf-gallery-list');
    const emptyEl = document.getElementById('pf-gallery-empty');
    if (!listEl || !emptyEl) return;

    if (!state.items.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = state.items
      .map((item) => {
        const thumbSrc = fileUrl(item.id, 'single', false);
        return `
          <article class="rounded-2xl bg-white border border-[#D8E2EA] p-3.5 space-y-2.5">
            <div class="flex items-start gap-3">
              <img src="${escHtml(thumbSrc)}" alt="${escHtml(item.title)}" class="w-12 h-16 rounded-lg object-cover border border-[#D8E2EA] shrink-0"/>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md bg-[#EFF3F6] text-[10px] font-extrabold text-[#0B7A8A]">${escHtml(item.size_label || item.size_key)}</span>
                  <span class="text-[11px] font-semibold text-[#526577]">${Number(item.copies || 0)}x (${escHtml(item.sheet_key || '4r').toUpperCase()})</span>
                </div>
                <h4 class="text-[13.5px] font-extrabold text-[#0F1D2B] truncate mt-1">${escHtml(item.title)}</h4>
                <p class="text-[11px] text-[#526577]">Latar ${escHtml(item.bg_label || '-')} - ${escHtml(item.sheet_size_label || '-')}</p>
              </div>
              <button type="button" onclick="pasfoto.openDeleteConfirm(${Number(item.id)})" class="pf-press w-8 h-8 rounded-xl bg-[#FFF1EE] text-[#E04F33] flex items-center justify-center shrink-0" aria-label="Hapus item">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
              </button>
            </div>
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" onclick="pasfoto.downloadItem(${Number(item.id)}, 'single')" class="pf-press py-2 px-2 rounded-xl bg-[#0F1D2B] text-white text-[11px] font-bold">Satuan</button>
              <button type="button" onclick="pasfoto.downloadItem(${Number(item.id)}, 'pdf')" class="pf-press pf-hover-surface py-2 px-2 rounded-xl bg-[#EFF3F6] border border-[#D8E2EA] text-[#E04F33] text-[11px] font-extrabold">PDF Cetak</button>
              <button type="button" onclick="pasfoto.sendTelegram(${Number(item.id)}, 'sheet')" class="pf-press pf-hover-surface py-2 px-2 rounded-xl bg-white border border-[#D8E2EA] text-[#0B7A8A] text-[11px] font-extrabold">Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function fetchItems() {
    try {
      const res = await apiJson('/api/pasfoto/items?limit=40', { method: 'GET' });
      state.items = Array.isArray(res.items) ? res.items : [];
      if (res.stats) state.stats = res.stats;
      updateGalleryBadges();
      renderGalleryList();
    } catch (e) {}
  }

  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('pf-open');
    requestAnimationFrame(() => el.classList.add('pf-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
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
    }, 220);
  }

  function attachSwipeDismiss(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.pfSwipeBound) return;
    handle.dataset.pfSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.pf-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.pf-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.pf-sheet-backdrop') : null,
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

  // ==================== PUBLIC CONTROLLER ====================
  const pasfoto = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        updateViewfinderVisuals();
        attachSwipeDismiss('pf-gallery-drag-handle', () => pasfoto.closeGallerySheet());
      }
      fetchItems();
    },

    onFilePicked(fileList) {
      const f = fileList && fileList[0];
      if (!f) return;
      state.sourceFile = f;
      if (state.previewObjectUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        try { URL.revokeObjectURL(state.previewObjectUrl); } catch (e) {}
        state.previewObjectUrl = '';
      }
      try {
        if (typeof URL !== 'undefined' && URL.createObjectURL) {
          state.previewObjectUrl = URL.createObjectURL(f);
        }
      } catch (e) {}

      const img = document.getElementById('pf-preview-img');
      const emptyBox = document.getElementById('pf-empty-viewfinder');
      if (img) {
        img.src = state.previewObjectUrl;
        img.classList.remove('hidden');
      }
      if (emptyBox) emptyBox.classList.add('hidden');
      setText('pf-source-name', f.name || 'Foto Terpilih');
      haptic('light');
      updateViewfinderVisuals();
    },

    selectSize(sizeKey) {
      if (!SIZE_META[sizeKey]) return;
      state.sizeKey = sizeKey;
      haptic('light');
      const btns = document.querySelectorAll('#screen-pasfoto .pf-size-btn');
      if (btns && btns.forEach) {
        btns.forEach((btn) => {
          const active = btn.dataset && btn.dataset.pfSize === sizeKey;
          btn.className = active
            ? 'pf-press pf-size-btn py-2 px-2 rounded-xl border border-[#0B7A8A] bg-[#0F1D2B] text-white text-center'
            : 'pf-press pf-size-btn py-2 px-2 rounded-xl border border-[#D8E2EA] bg-[#F6F9FB] text-center';
        });
      }
      updateViewfinderVisuals();
    },

    selectBg(bgKey) {
      state.bgKey = bgKey;
      haptic('light');
      const btns = document.querySelectorAll('#screen-pasfoto .pf-bg-btn');
      if (btns && btns.forEach) {
        btns.forEach((btn) => {
          const active = btn.dataset && btn.dataset.pfBg === bgKey;
          btn.classList.toggle('border-2', active);
          btn.classList.toggle('border-[#0F1D2B]', active);
        });
      }
      updateViewfinderVisuals();
    },

    onCustomBgChange(hex) {
      state.customBgHex = String(hex || '#CC1B2B');
      pasfoto.selectBg('custom');
    },

    toggleGuide() {
      state.showGuide = !state.showGuide;
      const g = document.getElementById('pf-guide-overlay');
      if (g) g.classList.toggle('hidden', !state.showGuide);
      haptic('light');
    },

    resetFraming() {
      setVal('pf-zoom', '1.0');
      setVal('pf-offset-x', '0');
      setVal('pf-offset-y', '0');
      setVal('pf-brightness', '1.0');
      setVal('pf-contrast', '1.0');
      haptic('light');
      updateViewfinderVisuals();
    },

    updateFraming() {
      updateViewfinderVisuals();
    },

    async generate() {
      if (state.busy) return;
      if (!state.sourceFile) {
        notify('Pilih foto potret terlebih dahulu');
        return;
      }

      const btn = document.getElementById('pf-btn-generate');
      const btnSpan = btn ? btn.querySelector('span') : null;
      state.busy = true;
      if (btn) {
        btn.disabled = true;
        btn.style.opacity = '0.7';
      }
      if (btnSpan) btnSpan.innerText = 'Memproses AI & 300 DPI...';

      try {
        const fd = new FormData();
        fd.append('file', state.sourceFile);
        fd.append('size_key', state.sizeKey);
        fd.append('bg_key', state.bgKey);
        if (state.bgKey === 'custom') fd.append('custom_bg_hex', state.customBgHex);
        fd.append('zoom', getVal('pf-zoom') || '1.0');
        fd.append('offset_x', getVal('pf-offset-x') || '0');
        fd.append('offset_y', getVal('pf-offset-y') || '0');
        fd.append('brightness', getVal('pf-brightness') || '1.0');
        fd.append('contrast', getVal('pf-contrast') || '1.0');
        fd.append('sheet_key', getVal('pf-sheet-key') || '4r');
        fd.append('copies', getVal('pf-copies') || '0');
        const cutEl = document.getElementById('pf-cut-lines');
        fd.append('add_cut_lines', cutEl && cutEl.checked ? '1' : '0');
        if (getVal('pf-title').trim()) fd.append('title', getVal('pf-title').trim());

        const res = await apiJson('/api/pasfoto/generate', { method: 'POST', body: fd });
        if (res && res.item) {
          state.currentResult = res.item;
          state.resultVariant = 'single';
          // 0ms update: prepend item langsung ke riwayat tanpa fetch GET ulang
          state.items = [res.item, ...state.items.filter((x) => x.id !== res.item.id)];
          if (res.stats) state.stats = res.stats;
          updateGalleryBadges();
          renderGalleryList();
          renderResultCard();
        }
        haptic('medium');
        notify('Pas foto 300 DPI siap diunduh');
      } catch (err) {
        notify(err.message || 'Gagal memproses pas foto');
      } finally {
        state.busy = false;
        if (btn) {
          btn.disabled = false;
          btn.style.opacity = '1';
        }
        if (btnSpan) btnSpan.innerText = 'Proses Pas Foto 300 DPI';
      }
    },

    switchResultPreview(variant) {
      state.resultVariant = variant === 'sheet' ? 'sheet' : 'single';
      haptic('light');
      renderResultCard();
    },

    async downloadItem(itemId, variant) {
      const varKey = variant || 'single';
      try {
        notify('Menyiapkan unduhan 300 DPI...');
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
        notify(err.message || 'Gagal mengunduh berkas');
      }
    },

    downloadResult(variant) {
      if (!state.currentResult || !state.currentResult.id) return;
      pasfoto.downloadItem(state.currentResult.id, variant);
    },

    async sendTelegram(itemId, variant) {
      const targetId = itemId || (state.currentResult && state.currentResult.id);
      if (!targetId) return;
      try {
        notify('Mengirim ke Telegram tanpa kompresi...');
        await apiJson('/api/pasfoto/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: targetId, variant: variant || 'sheet' }),
        });
        haptic('medium');
        notify('Pas foto berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram');
      }
    },

    openGallerySheet() {
      haptic('light');
      updateGalleryBadges();
      renderGalleryList();
      openSheet('pf-gallery-sheet');
      fetchItems();
    },

    closeGallerySheet() {
      closeSheet('pf-gallery-sheet');
    },

    openDeleteConfirm(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.pendingDeleteId = itemId;
      setText('pf-delete-desc', `Proyek "${item.title}" akan dihapus permanen.`);
      const modal = document.getElementById('pf-delete-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      const modal = document.getElementById('pf-delete-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    async confirmDeleteItem() {
      const targetId = state.pendingDeleteId;
      pasfoto.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.items[idx];

      // 0ms optimistic removal
      state.items.splice(idx, 1);
      if (state.currentResult && state.currentResult.id === targetId) {
        state.currentResult = null;
        renderResultCard();
      }
      updateGalleryBadges();
      renderGalleryList();
      haptic('medium');
      notify('Proyek pas foto dihapus');

      try {
        const res = await apiJson(`/api/pasfoto/items/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        updateGalleryBadges();
      } catch (err) {
        state.items.splice(idx, 0, removed);
        updateGalleryBadges();
        renderGalleryList();
        notify(err.message || 'Gagal menghapus item');
      }
    },
  };

  window.pasfoto = pasfoto;
  window.ShedapPasFoto = pasfoto;
  window.pasfotoInitApp = function () {
    pasfoto.init();
  };
})();
