(function () {
  'use strict';

  const state = {
    initialized: false,
    userId: 'default',
    busy: false,
    items: [],
    tags: [],
    stats: {
      total_count: 0,
      note_count: 0,
      link_count: 0,
      file_count: 0,
      pinned_count: 0,
      total_size_label: '0 B',
    },
    kindFilter: 'all',
    tagFilter: '',
    searchQuery: '',
    editorMode: 'note', // 'note' | 'link' | 'file'
    editingItemId: null,
    readerItemId: null,
    pendingDeleteId: null,
  };

  let tempItemSeq = -1;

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

  function recomputeLocalStats() {
    state.stats.total_count = state.items.length;
    state.stats.note_count = state.items.filter((x) => x.kind === 'note').length;
    state.stats.link_count = state.items.filter((x) => x.kind === 'link').length;
    state.stats.file_count = state.items.filter((x) => x.kind === 'file').length;
    state.stats.pinned_count = state.items.filter((x) => !!x.pinned).length;
  }

  function renderFilterCounts() {
    const st = state.stats || {};
    setText('br-storage-badge', `${Number(st.total_count || 0)} item - ${st.total_size_label || '0 B'}`);

    const defs = [
      ['all', `Semua (${Number(st.total_count || 0)})`],
      ['pinned', `Disematkan (${Number(st.pinned_count || 0)})`],
      ['note', `Catatan (${Number(st.note_count || 0)})`],
      ['link', `Link (${Number(st.link_count || 0)})`],
      ['file', `Dokumen (${Number(st.file_count || 0)})`],
    ];
    defs.forEach(([key, lbl]) => {
      const btn = document.getElementById(`br-filter-${key}`);
      if (!btn) return;
      btn.innerText = lbl;
      const active = state.kindFilter === key;
      btn.className = active
        ? 'br-press shrink-0 px-3 py-1.5 rounded-xl bg-[#1B2330] text-white text-[11.5px] font-extrabold'
        : 'br-press br-hover-surface shrink-0 px-3 py-1.5 rounded-xl bg-white border border-[#D5DCE4] text-[#1B2330] text-[11.5px] font-bold';
    });
  }

  function renderTagsStrip() {
    const strip = document.getElementById('br-tags-strip');
    if (!strip) return;
    if (!state.tags.length) {
      strip.innerHTML = '';
      return;
    }
    strip.innerHTML = state.tags
      .slice(0, 12)
      .map((t) => {
        const active = state.tagFilter === t.tag;
        const cls = active
          ? 'br-press shrink-0 px-2.5 py-1 rounded-lg bg-[#A17228] text-white text-[10.5px] font-extrabold'
          : 'br-press br-hover-surface shrink-0 px-2.5 py-1 rounded-lg bg-white border border-[#D5DCE4] text-[#5A6778] text-[10.5px] font-bold';
        return `<button type="button" onclick="brankas.setTagFilter('${escHtml(t.tag)}')" class="${cls}">#${escHtml(t.tag)} (${Number(t.count || 0)})</button>`;
      })
      .join('');
  }

  function filteredItems() {
    const k = state.kindFilter;
    const tag = state.tagFilter;
    const q = state.searchQuery.trim().toLowerCase();
    return state.items
      .filter((it) => {
        if (k === 'pinned' && !it.pinned) return false;
        if (k !== 'all' && k !== 'pinned' && it.kind !== k) return false;
        if (tag && !(Array.isArray(it.tags_list) && it.tags_list.includes(tag))) return false;
        if (q) {
          const hay = `${it.title || ''} ${it.content || ''} ${it.url || ''} ${it.domain || ''} ${it.tags || ''} ${it.filename || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }

  function renderItemsList() {
    const listEl = document.getElementById('br-items-list');
    const emptyEl = document.getElementById('br-items-empty');
    if (!listEl || !emptyEl) return;

    const rows = filteredItems();
    if (!rows.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = rows
      .map((item) => {
        const isPin = !!item.pinned;
        const kindBadge = item.kind === 'link'
          ? '<span class="px-2 py-0.5 rounded-md bg-[#EFF6FF] text-[#2563EB] text-[10px] font-extrabold">LINK</span>'
          : item.kind === 'file'
            ? '<span class="px-2 py-0.5 rounded-md bg-[#ECEFF3] text-[#1B2330] text-[10px] font-extrabold">DOKUMEN</span>'
            : '<span class="px-2 py-0.5 rounded-md bg-[#FDF6E9] text-[#A17228] text-[10px] font-extrabold">CATATAN</span>';
        const pinBadge = isPin ? '<span class="px-1.5 py-0.5 rounded-md bg-[#FEF3C7] text-[#A17228] text-[10px] font-extrabold">DISMATKAN</span>' : '';
        const tagsHtml = (item.tags_list || [])
          .map((t) => `<span class="px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#5A6778] text-[10px] font-bold">#${escHtml(t)}</span>`)
          .join('');

        const metaLine = item.kind === 'link'
          ? `<p class="text-[11.5px] font-bold text-[#2563EB] truncate">${escHtml(item.domain || item.url)}</p>`
          : item.kind === 'file'
            ? `<p class="text-[11.5px] font-semibold text-[#5A6778] truncate">${escHtml(item.filename)} (${escHtml(item.file_size_label || '0 B')})</p>`
            : '';

        const primaryAction = item.kind === 'link'
          ? `<button type="button" onclick="brankas.openExternalLink('${escHtml(item.url)}')" class="br-press py-1.5 px-2.5 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold">Buka Link</button>`
          : item.kind === 'file'
            ? `<button type="button" onclick="brankas.downloadItem(${Number(item.id)})" class="br-press py-1.5 px-2.5 rounded-lg bg-[#1B2330] text-white text-[11px] font-bold">Unduh</button>`
            : `<button type="button" onclick="brankas.openReader(${Number(item.id)})" class="br-press br-hover-surface py-1.5 px-2.5 rounded-lg bg-[#ECEFF3] border border-[#D5DCE4] text-[#1B2330] text-[11px] font-bold">Baca</button>`;

        return `
          <article class="br-cabinet-card rounded-2xl p-3.5 space-y-2.5" style="border-left: 4px solid ${isPin ? '#A17228' : '#1B2330'}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0 flex-1 space-y-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${kindBadge}
                  ${pinBadge}
                  <span class="text-[10.5px] text-[#5A6778]">${escHtml(String(item.updated_at || '').slice(0, 16))}</span>
                </div>
                <h3 class="text-[14px] font-extrabold text-[#1B2330] truncate">${escHtml(item.title)}</h3>
                ${metaLine}
                ${item.content ? `<p class="text-[12px] text-[#5A6778] line-clamp-2 break-words">${escHtml(item.content)}</p>` : ''}
                ${tagsHtml ? `<div class="flex flex-wrap gap-1 pt-0.5">${tagsHtml}</div>` : ''}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="brankas.togglePin(${Number(item.id)})" class="br-press w-7 h-7 rounded-lg flex items-center justify-center ${isPin ? 'bg-[#FDF6E9] text-[#A17228]' : 'bg-[#ECEFF3] text-[#5A6778]'}" aria-label="Sematkan item">
                  <svg viewBox="0 0 20 20" class="w-3.5 h-3.5" fill="currentColor"><path d="M12.5 3.5 16.5 7.5l-3.2 3.2.7 3.8-3.8-.7-3.2 3.2-1.2-1.2 3.2-3.2-3.8-.7.7-3.8 3.8.7 3-3Z"/></svg>
                </button>
                <button type="button" onclick="brankas.openEditSheet(${Number(item.id)})" class="br-press w-7 h-7 rounded-lg bg-[#ECEFF3] text-[#1B2330] flex items-center justify-center" aria-label="Edit item">
                  <svg viewBox="0 0 20 20" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M13.5 3.5a2.1 2.1 0 0 1 3 3L6.5 16.5l-4 1 1-4 10-10Z"/></svg>
                </button>
                <button type="button" onclick="brankas.openDeleteConfirm(${Number(item.id)})" class="br-press w-7 h-7 rounded-lg bg-[#FFF1F2] text-[#C81E3A] flex items-center justify-center" aria-label="Hapus item">
                  <svg viewBox="0 0 20 20" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
                </button>
              </div>
            </div>

            <div class="flex items-center gap-2 pt-0.5">
              ${primaryAction}
              ${item.kind !== 'file' ? `<button type="button" onclick="brankas.copyText(${Number(item.id)})" class="br-press br-hover-surface py-1.5 px-2.5 rounded-lg bg-white border border-[#D5DCE4] text-[#1B2330] text-[11px] font-bold">Salin</button>` : ''}
              <button type="button" onclick="brankas.sendTelegram(${Number(item.id)})" class="br-press br-hover-surface py-1.5 px-2.5 rounded-lg bg-white border border-[#D5DCE4] text-[#A17228] text-[11px] font-extrabold">Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function fetchItems() {
    try {
      const res = await apiJson('/api/brankas/items?limit=150', { method: 'GET' });
      state.items = Array.isArray(res.items) ? res.items : [];
      if (res.stats) state.stats = res.stats;
      if (Array.isArray(res.tags)) state.tags = res.tags;
      renderFilterCounts();
      renderTagsStrip();
      renderItemsList();
    } catch (e) {}
  }

  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('br-open');
    requestAnimationFrame(() => el.classList.add('br-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('br-visible');
    setTimeout(() => {
      el.classList.remove('br-open');
      const panel = el.querySelector('.br-sheet-panel');
      const backdrop = el.querySelector('.br-sheet-backdrop');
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
    if (!handle || handle.dataset.brSwipeBound) return;
    handle.dataset.brSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.br-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.br-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.br-sheet-backdrop') : null,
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

  function copyWithFallback(txt) {
    try {
      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt);
        notify('Disalin ke clipboard');
        return;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      notify('Disalin ke clipboard');
    } catch (err) {
      notify('Gagal menyalin teks');
    }
  }

  // ==================== PUBLIC CONTROLLER ====================
  const brankas = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        attachSwipeDismiss('br-editor-drag-handle', () => brankas.closeEditorSheet());
      }
      fetchItems();
    },

    setSearch(q) {
      state.searchQuery = String(q || '');
      renderItemsList();
    },

    setKindFilter(kind) {
      state.kindFilter = kind || 'all';
      haptic('light');
      renderFilterCounts();
      renderItemsList();
    },

    setTagFilter(tag) {
      state.tagFilter = state.tagFilter === tag ? '' : tag;
      haptic('light');
      renderTagsStrip();
      renderItemsList();
    },

    openCreateSheet(kind) {
      state.editingItemId = null;
      setText('br-ed-heading', 'Simpan ke Brankas');
      const kBar = document.getElementById('br-ed-kind-bar');
      if (kBar) kBar.classList.remove('hidden');
      setVal('br-ed-title', '');
      setVal('br-ed-url', '');
      setVal('br-ed-content', '');
      setVal('br-ed-tags', '');
      setVal('br-ed-file', '');
      const pinCb = document.getElementById('br-ed-pinned');
      if (pinCb) pinCb.checked = false;
      brankas.switchEditorKind(kind || 'note');
      openSheet('br-editor-sheet');
      haptic('light');
    },

    openEditSheet(itemId) {
      if (Number(itemId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.editingItemId = itemId;
      setText('br-ed-heading', 'Edit Item Brankas');
      const kBar = document.getElementById('br-ed-kind-bar');
      if (kBar) kBar.classList.add('hidden');
      brankas.switchEditorKind(item.kind);
      setVal('br-ed-title', item.title || '');
      setVal('br-ed-url', item.url || '');
      setVal('br-ed-content', item.content || '');
      setVal('br-ed-tags', item.tags || '');
      const pinCb = document.getElementById('br-ed-pinned');
      if (pinCb) pinCb.checked = !!item.pinned;
      openSheet('br-editor-sheet');
      haptic('light');
    },

    closeEditorSheet() {
      closeSheet('br-editor-sheet');
    },

    switchEditorKind(kind) {
      const k = ['note', 'link', 'file'].includes(kind) ? kind : 'note';
      state.editorMode = k;
      ['note', 'link', 'file'].forEach((key) => {
        const btn = document.getElementById(`br-ed-k-${key}`);
        if (!btn) return;
        const active = key === k;
        btn.className = active
          ? 'br-press py-1.5 rounded-lg bg-[#1B2330] text-white text-[11.5px] font-extrabold'
          : 'br-press py-1.5 rounded-lg text-[#5A6778] text-[11.5px] font-bold';
      });
      const urlWrap = document.getElementById('br-ed-url-wrap');
      const fileWrap = document.getElementById('br-ed-file-wrap');
      if (urlWrap) urlWrap.classList.toggle('hidden', k !== 'link');
      if (fileWrap) fileWrap.classList.toggle('hidden', k !== 'file' || !!state.editingItemId);
    },

    async saveItem() {
      if (state.busy) return;
      const title = getVal('br-ed-title').trim();
      const url = getVal('br-ed-url').trim();
      const content = getVal('br-ed-content').trim();
      const tags = getVal('br-ed-tags').trim();
      const pinCb = document.getElementById('br-ed-pinned');
      const pinned = !!(pinCb && pinCb.checked);

      // Update mode
      if (state.editingItemId) {
        const targetId = state.editingItemId;
        brankas.closeEditorSheet();
        const idx = state.items.findIndex((x) => x.id === targetId);
        const backup = idx >= 0 ? Object.assign({}, state.items[idx]) : null;
        if (idx >= 0) {
          state.items[idx] = Object.assign({}, state.items[idx], { title: title || state.items[idx].title, content, url: url || state.items[idx].url, tags, pinned });
          renderFilterCounts();
          renderItemsList();
        }
        notify('Item diperbarui');
        try {
          const res = await apiJson(`/api/brankas/items/${targetId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, url, content, tags, pinned }),
          });
          if (res && res.item && idx >= 0) state.items[idx] = res.item;
          if (res.stats) state.stats = res.stats;
          if (Array.isArray(res.tags)) state.tags = res.tags;
          renderFilterCounts();
          renderTagsStrip();
          renderItemsList();
        } catch (err) {
          if (backup && idx >= 0) state.items[idx] = backup;
          renderFilterCounts();
          renderItemsList();
          notify(err.message || 'Gagal memperbarui item');
        }
        return;
      }

      // File upload mode
      if (state.editorMode === 'file') {
        const fileEl = document.getElementById('br-ed-file');
        const f = fileEl && fileEl.files && fileEl.files[0];
        if (!f) {
          notify('Pilih dokumen terlebih dahulu');
          return;
        }
        state.busy = true;
        try {
          notify('Mengunggah dokumen ke Brankas...');
          const fd = new FormData();
          fd.append('file', f);
          if (title) fd.append('title', title);
          if (content) fd.append('content', content);
          if (tags) fd.append('tags', tags);
          fd.append('pinned', pinned ? '1' : '0');
          const res = await apiJson('/api/brankas/items', { method: 'POST', body: fd });
          brankas.closeEditorSheet();
          if (res && res.item) {
            state.items.unshift(res.item);
            if (res.stats) state.stats = res.stats;
            if (Array.isArray(res.tags)) state.tags = res.tags;
            renderFilterCounts();
            renderTagsStrip();
            renderItemsList();
          }
          haptic('medium');
          notify('Dokumen disimpan ke Brankas');
        } catch (err) {
          notify(err.message || 'Gagal mengunggah dokumen');
        } finally {
          state.busy = false;
        }
        return;
      }

      // Note or Link 0ms optimistic create with negative temp ID guard
      if (state.editorMode === 'link' && !url) {
        notify('Masukkan URL tautan web terlebih dahulu');
        return;
      }
      if (state.editorMode === 'note' && !title && !content) {
        notify('Isi judul atau catatan terlebih dahulu');
        return;
      }

      brankas.closeEditorSheet();
      const tempId = tempItemSeq--;
      const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const tagsList = tags
        .split(/[,;\s]+/)
        .map((s) => s.replace(/^#/, '').trim().toLowerCase())
        .filter(Boolean);
      const optimisticItem = {
        id: tempId,
        kind: state.editorMode,
        title: title || (state.editorMode === 'link' ? url : content.slice(0, 50)),
        content,
        url: state.editorMode === 'link' ? url : '',
        domain: state.editorMode === 'link' ? url.replace(/^https?:\/\//i, '').split('/')[0] : '',
        tags: tagsList.join(','),
        tags_list: tagsList,
        pinned,
        updated_at: nowStr,
      };
      state.items.unshift(optimisticItem);
      recomputeLocalStats();
      renderFilterCounts();
      renderItemsList();
      haptic('medium');
      notify('Tersimpan ke Brankas');

      apiJson('/api/brankas/items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: state.editorMode,
          title,
          url,
          content,
          tags,
          pinned,
        }),
      })
        .then((res) => {
          if (res && res.item) {
            const idx = state.items.findIndex((x) => x.id === tempId);
            if (idx >= 0) state.items[idx] = res.item;
          }
          if (res.stats) state.stats = res.stats;
          if (Array.isArray(res.tags)) state.tags = res.tags;
          renderFilterCounts();
          renderTagsStrip();
          renderItemsList();
        })
        .catch((err) => {
          state.items = state.items.filter((x) => x.id !== tempId);
          recomputeLocalStats();
          renderFilterCounts();
          renderItemsList();
          notify(err.message || 'Gagal menyimpan item');
        });
    },

    togglePin(itemId) {
      if (Number(itemId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      const prev = !!item.pinned;
      item.pinned = !prev;
      recomputeLocalStats();
      renderFilterCounts();
      renderItemsList();
      haptic('light');

      apiJson(`/api/brankas/items/${itemId}/pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
        .then((res) => {
          if (res && res.item) Object.assign(item, res.item);
          if (res.stats) state.stats = res.stats;
          renderFilterCounts();
          renderItemsList();
        })
        .catch((err) => {
          item.pinned = prev;
          recomputeLocalStats();
          renderFilterCounts();
          renderItemsList();
          notify(err.message || 'Gagal mengubah sematan');
        });
    },

    copyText(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      const txt = item.kind === 'link' ? (item.url || item.content) : (item.content || item.title);
      haptic('light');
      copyWithFallback(txt);
    },

    openExternalLink(url) {
      const clean = String(url || '').trim();
      if (!/^https?:\/\//i.test(clean)) {
        notify('Tautan tidak valid');
        return;
      }
      try {
        if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.openLink) {
          window.Telegram.WebApp.openLink(clean);
        } else if (window.open) {
          window.open(clean, '_blank', 'noopener,noreferrer');
        }
      } catch (e) {
        notify('Gagal membuka tautan');
      }
    },

    async downloadItem(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      const filename = (item && item.filename) || 'dokumen_brankas';
      try {
        notify('Mengunduh berkas...');
        const resp = await fetch(`${withUserId(`/api/brankas/items/${itemId}/download`)}&_t=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
        });
        if (!resp.ok) throw new Error('Gagal mengunduh berkas');
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        notify('Berkas berhasil diunduh');
      } catch (err) {
        notify(err.message || 'Gagal mengunduh berkas');
      }
    },

    async sendTelegram(itemId) {
      if (Number(itemId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      try {
        notify('Mengirim ke Telegram...');
        await apiJson('/api/brankas/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ item_id: itemId }),
        });
        haptic('medium');
        notify('Item berhasil dikirim ke Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram');
      }
    },

    openReader(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.readerItemId = itemId;
      setText('br-rd-title', item.title || 'Catatan');
      setText('br-rd-meta', item.updated_at || '');
      setText('br-rd-body', item.content || '-');
      const modal = document.getElementById('br-reader-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeReader() {
      state.readerItemId = null;
      const modal = document.getElementById('br-reader-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    copyReaderBody() {
      if (!state.readerItemId) return;
      brankas.copyText(state.readerItemId);
    },

    sendReaderTelegram() {
      if (!state.readerItemId) return;
      brankas.sendTelegram(state.readerItemId);
    },

    openDeleteConfirm(itemId) {
      if (Number(itemId) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.pendingDeleteId = itemId;
      setText('br-delete-desc', `Item "${item.title}" akan dihapus permanen dari ShedapBrankas.`);
      const modal = document.getElementById('br-delete-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      const modal = document.getElementById('br-delete-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    async confirmDeleteItem() {
      const targetId = state.pendingDeleteId;
      brankas.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.items[idx];

      // 0ms optimistic removal
      state.items.splice(idx, 1);
      recomputeLocalStats();
      renderFilterCounts();
      renderItemsList();
      haptic('medium');
      notify('Item dihapus dari Brankas');

      try {
        const res = await apiJson(`/api/brankas/items/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        if (Array.isArray(res.tags)) state.tags = res.tags;
        renderFilterCounts();
        renderTagsStrip();
      } catch (err) {
        state.items.splice(idx, 0, removed);
        recomputeLocalStats();
        renderFilterCounts();
        renderItemsList();
        notify(err.message || 'Gagal menghapus item');
      }
    },
  };

  window.brankas = brankas;
  window.ShedapBrankas = brankas;
  window.brankasInitApp = function () {
    brankas.init();
  };
})();
