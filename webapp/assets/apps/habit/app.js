(function () {
  'use strict';

  const todayIso = () => new Date().toISOString().slice(0, 10);

  const state = {
    initialized: false,
    userId: 'default',
    tab: 'habits', // 'habits' | 'reminders'
    targetDate: todayIso(),
    habits: [],
    reminders: [],
    presets: [],
    weekStrip: [],
    heatmap28d: [],
    stats: { completed_count: 0, total_habits: 0, pct: 0, best_streak: 0, active_reminders: 0 },
    editingHabitId: null,
    modalColor: '#4D6B2A',
    pendingDelete: null, // { kind: 'habit'|'reminder', id }
  };

  let tempHabitSeq = -1;
  let tempRemSeq = -1;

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

  function recomputeLocalProgress() {
    const total = state.habits.length;
    const completed = state.habits.filter((h) => !!h.done_on_date).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const best = state.habits.reduce((mx, h) => Math.max(mx, Number(h.streak || 0)), 0);
    const activeRem = state.reminders.filter((r) => !!r.is_active).length;
    state.stats = {
      completed_count: completed,
      total_habits: total,
      pct,
      best_streak: best,
      active_reminders: activeRem,
    };
  }

  function applyOverview(ov) {
    if (!ov) return;
    if (ov.target_date) state.targetDate = ov.target_date;
    if (Array.isArray(ov.habits)) state.habits = ov.habits;
    if (Array.isArray(ov.reminders)) state.reminders = ov.reminders;
    if (Array.isArray(ov.presets)) state.presets = ov.presets;
    if (Array.isArray(ov.week_strip)) state.weekStrip = ov.week_strip;
    if (Array.isArray(ov.heatmap_28d)) state.heatmap28d = ov.heatmap_28d;
    if (ov.stats) state.stats = ov.stats;
    renderAll();
  }

  function renderWeekStrip() {
    const el = document.getElementById('hb-week-strip');
    if (!el) return;
    if (!state.weekStrip.length) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = state.weekStrip
      .map((d) => {
        const selected = d.date === state.targetDate;
        const hasDone = Number(d.completed || 0) > 0;
        const cls = selected
          ? 'hb-press rounded-xl py-1.5 px-1 bg-[#26231C] text-white flex flex-col items-center gap-0.5'
          : 'hb-press hb-hover-surface rounded-xl py-1.5 px-1 bg-white border border-[#E8E1CF] text-[#26231C] flex flex-col items-center gap-0.5';
        const dotColor = selected ? (hasDone ? '#D98218' : 'rgba(255,255,255,0.35)') : (hasDone ? '#4D6B2A' : '#E8E1CF');
        return `
          <button type="button" onclick="habit.selectDate('${escHtml(d.date)}')" class="${cls}">
            <span class="text-[9.5px] font-bold opacity-75">${escHtml(d.day_short)}</span>
            <span class="text-[12.5px] font-extrabold">${Number(d.day_num)}</span>
            <span class="w-1.5 h-1.5 rounded-full" style="background-color: ${dotColor}"></span>
          </button>
        `;
      })
      .join('');
  }

  function renderHeroStats() {
    const st = state.stats || {};
    const pct = Math.max(0, Math.min(100, Number(st.pct || 0)));
    const circ = 163.36;
    const offset = circ * (1 - pct / 100);
    const ring = document.getElementById('hb-ring-progress');
    if (ring) ring.style.strokeDashoffset = String(offset.toFixed(2));

    setText('hb-ring-pct', `${pct}%`);
    setText('hb-ring-ratio', `${Number(st.completed_count || 0)} dari ${Number(st.total_habits || 0)} kebiasaan`);
    setText('hb-best-streak', `Streak terbaik: ${Number(st.best_streak || 0)} hari`);
    setText('hb-date-label', state.targetDate === todayIso() ? 'Hari Ini' : state.targetDate);
    setText('hb-rem-badge', String(Number(st.active_reminders || 0)));
  }

  function renderPresets() {
    const bar = document.getElementById('hb-presets-bar');
    if (!bar) return;
    if (!state.presets.length) {
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML = state.presets
      .map((p) => {
        return `<button type="button" onclick="habit.installPreset('${escHtml(p.id)}')" class="hb-press hb-hover-surface shrink-0 px-3 py-1.5 rounded-full bg-white border border-[#E8E1CF] text-[11px] font-bold text-[#26231C]">+ ${escHtml(p.title)}</button>`;
      })
      .join('');
  }

  function renderHabitsList() {
    const listEl = document.getElementById('hb-habits-list');
    const emptyEl = document.getElementById('hb-habits-empty');
    if (!listEl || !emptyEl) return;

    if (!state.habits.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.innerHTML = state.habits
      .map((h) => {
        const done = !!h.done_on_date;
        const accent = h.color || '#4D6B2A';
        const dots = (Array.isArray(h.week_dots) ? h.week_dots : [false, false, false, false, false, false, done])
          .map((on) => `<span class="w-2 h-2 rounded-full" style="background-color: ${on ? escHtml(accent) : '#E8E1CF'}"></span>`)
          .join('');
        const remTag = h.reminder_enabled && h.reminder_time
          ? `<span class="px-1.5 py-0.5 rounded bg-[#FFF7E6] text-[#D98218] text-[10px] font-extrabold">${escHtml(h.reminder_time)}</span>`
          : '';
        return `
          <article class="hb-journal-card rounded-2xl p-3.5 flex items-center justify-between gap-3" style="border-left: 5px solid ${escHtml(accent)}">
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <button type="button" onclick="habit.toggleHabit(${Number(h.id)})" aria-label="Tandai ${escHtml(h.title)}" class="hb-press w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2" style="background-color: ${done ? escHtml(accent) : '#FFFFFF'}; border-color: ${escHtml(accent)}; color: ${done ? '#FFFFFF' : escHtml(accent)}">
                ${done ? '<svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5 8.2 14.2 15.5 6.5"/></svg>' : ''}
              </button>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[10.5px] font-extrabold text-[#6C6556]">${escHtml(h.category || 'Kesehatan')}</span>
                  ${remTag}
                  <span class="text-[10.5px] font-extrabold text-[#4D6B2A]">${Number(h.streak || 0)}h streak</span>
                </div>
                <h4 class="text-[14px] font-extrabold text-[#26231C] truncate ${done ? 'line-through opacity-65' : ''}">${escHtml(h.title)}</h4>
                <div class="flex items-center gap-1 mt-1">${dots}</div>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" onclick="habit.openEditHabitSheet(${Number(h.id)})" class="hb-press w-8 h-8 rounded-xl bg-[#F9F6EE] text-[#26231C] flex items-center justify-center" aria-label="Edit kebiasaan">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 3.5a2.1 2.1 0 0 1 3 3L6.5 16.5l-4 1 1-4 10-10Z"/></svg>
              </button>
              <button type="button" onclick="habit.openDeleteConfirm('habit', ${Number(h.id)})" class="hb-press w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#C2412D] flex items-center justify-center" aria-label="Hapus kebiasaan">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderHeatmap() {
    const grid = document.getElementById('hb-heatmap-grid');
    if (!grid) return;
    if (!state.heatmap28d.length) {
      grid.innerHTML = '';
      return;
    }
    grid.innerHTML = state.heatmap28d
      .map((cell) => {
        const lvl = Math.max(0, Math.min(4, Number(cell.level || 0)));
        return `<div title="${escHtml(cell.date)}: ${Number(cell.count || 0)} selesai" class="h-6 rounded-md hb-heat-${lvl}"></div>`;
      })
      .join('');
  }

  function renderRemindersList() {
    const listEl = document.getElementById('hb-reminders-list');
    const emptyEl = document.getElementById('hb-reminders-empty');
    if (!listEl || !emptyEl) return;

    if (!state.reminders.length) {
      listEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    const repMap = { once: 'Sekali', daily: 'Tiap Hari', weekdays: 'Hari Kerja' };
    listEl.innerHTML = state.reminders
      .map((r) => {
        const active = !!r.is_active;
        return `
          <article class="hb-journal-card rounded-2xl p-3.5 space-y-2.5 ${active ? '' : 'opacity-65'}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md bg-[#F9F6EE] border border-[#E8E1CF] text-[10.5px] font-extrabold text-[#4D6B2A]">${escHtml(r.remind_time)}</span>
                  <span class="text-[11px] font-bold text-[#6C6556]">${escHtml(r.remind_date)} - ${escHtml(repMap[r.repeat_mode] || r.repeat_mode)}</span>
                </div>
                <h4 class="text-[14px] font-extrabold text-[#26231C] truncate mt-1">${escHtml(r.title)}</h4>
                ${r.note ? `<p class="text-[11.5px] text-[#6C6556] truncate">${escHtml(r.note)}</p>` : ''}
              </div>
              <button type="button" onclick="habit.openDeleteConfirm('reminder', ${Number(r.id)})" class="hb-press w-8 h-8 rounded-xl bg-[#FEF2F2] text-[#C2412D] flex items-center justify-center shrink-0" aria-label="Hapus pengingat">
                <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
              </button>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button type="button" onclick="habit.toggleReminderActive(${Number(r.id)})" class="hb-press hb-hover-surface py-2 px-3 rounded-xl border border-[#E8E1CF] text-[11.5px] font-extrabold ${active ? 'bg-[#ECFCCB] text-[#384F1E]' : 'bg-[#F9F6EE] text-[#6C6556]'}">${active ? 'Aktif (Ketuk untuk Jeda)' : 'Dijeda (Ketuk untuk Aktifkan)'}</button>
              <button type="button" onclick="habit.testReminderTelegram(${Number(r.id)})" class="hb-press hb-hover-surface py-2 px-3 rounded-xl bg-white border border-[#E8E1CF] text-[11.5px] font-bold text-[#26231C]">Tes ke Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAll() {
    renderWeekStrip();
    renderHeroStats();
    renderPresets();
    renderHabitsList();
    renderHeatmap();
    renderRemindersList();
  }

  async function fetchOverview() {
    try {
      const ov = await apiJson(`/api/habit/overview?date=${encodeURIComponent(state.targetDate)}`, { method: 'GET' });
      applyOverview(ov);
    } catch (e) {}
  }

  // ==================== SHEET & SWIPE ====================
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hb-open');
    requestAnimationFrame(() => el.classList.add('hb-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hb-visible');
    setTimeout(() => {
      el.classList.remove('hb-open');
      const panel = el.querySelector('.hb-sheet-panel');
      const backdrop = el.querySelector('.hb-sheet-backdrop');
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
    if (!handle || handle.dataset.hbSwipeBound) return;
    handle.dataset.hbSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.hb-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.hb-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.hb-sheet-backdrop') : null,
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

  // ==================== PUBLIC CONTROLLER ====================
  const habit = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        setVal('hb-rem-date', todayIso());
        attachSwipeDismiss('hb-habit-drag-handle', () => habit.closeHabitSheet());
      }
      fetchOverview();
    },

    switchTab(tab) {
      if (!['habits', 'reminders'].includes(tab)) return;
      state.tab = tab;
      haptic('light');
      const isHabits = tab === 'habits';
      const vH = document.getElementById('hb-view-habits');
      const vR = document.getElementById('hb-view-reminders');
      const bH = document.getElementById('hb-tab-habits');
      const bR = document.getElementById('hb-tab-reminders');
      if (vH) vH.classList.toggle('hidden', !isHabits);
      if (vR) vR.classList.toggle('hidden', isHabits);
      if (bH) {
        bH.className = isHabits
          ? 'hb-press py-2 px-3 rounded-lg bg-[#26231C] text-white text-[12px] font-extrabold'
          : 'hb-press py-2 px-3 rounded-lg text-[#6C6556] text-[12px] font-bold';
      }
      if (bR) {
        bR.className = !isHabits
          ? 'hb-press py-2 px-3 rounded-lg bg-[#26231C] text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5'
          : 'hb-press py-2 px-3 rounded-lg text-[#6C6556] text-[12px] font-bold inline-flex items-center justify-center gap-1.5';
      }
    },

    selectDate(dateStr) {
      state.targetDate = dateStr || todayIso();
      haptic('light');
      renderWeekStrip();
      renderHeroStats();
      fetchOverview();
    },

    // 0ms Optimistic Habit Check/Uncheck
    toggleHabit(habitId) {
      if (Number(habitId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      const idx = state.habits.findIndex((h) => h.id === habitId);
      if (idx < 0) return;
      const item = state.habits[idx];
      const prevDone = !!item.done_on_date;
      const prevStreak = Number(item.streak || 0);

      item.done_on_date = !prevDone;
      item.streak = !prevDone ? prevStreak + 1 : Math.max(0, prevStreak - 1);
      recomputeLocalProgress();
      renderHeroStats();
      renderHabitsList();
      haptic('medium');

      apiJson(`/api/habit/habits/${habitId}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: state.targetDate }),
      })
        .then((res) => {
          if (res && res.overview) applyOverview(res.overview);
        })
        .catch((err) => {
          item.done_on_date = prevDone;
          item.streak = prevStreak;
          recomputeLocalProgress();
          renderHeroStats();
          renderHabitsList();
          notify(err.message || 'Gagal mencatat kebiasaan');
        });
    },

    openCreateHabitSheet() {
      state.editingHabitId = null;
      setText('hb-hm-sheet-title', 'Kebiasaan Baru');
      setVal('hb-hm-title', '');
      setVal('hb-hm-cat', 'Kesehatan');
      habit.selectHabitColor('#4D6B2A');
      const remCb = document.getElementById('hb-hm-rem-enabled');
      if (remCb) remCb.checked = false;
      setVal('hb-hm-rem-time', '08:00');
      openSheet('hb-habit-sheet');
      haptic('light');
    },

    openEditHabitSheet(habitId) {
      if (Number(habitId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      const item = state.habits.find((h) => h.id === habitId);
      if (!item) return;
      state.editingHabitId = habitId;
      setText('hb-hm-sheet-title', 'Edit Kebiasaan');
      setVal('hb-hm-title', item.title || '');
      setVal('hb-hm-cat', item.category || 'Kesehatan');
      habit.selectHabitColor(item.color || '#4D6B2A');
      const remCb = document.getElementById('hb-hm-rem-enabled');
      if (remCb) remCb.checked = !!item.reminder_enabled;
      setVal('hb-hm-rem-time', item.reminder_time || '08:00');
      openSheet('hb-habit-sheet');
      haptic('light');
    },

    closeHabitSheet() {
      closeSheet('hb-habit-sheet');
    },

    selectHabitColor(hex) {
      state.modalColor = hex;
      const swatches = document.querySelectorAll('#screen-habit .hb-color-swatch');
      if (swatches && swatches.forEach) {
        swatches.forEach((btn) => {
          const isMatch = btn.dataset && btn.dataset.hbColor === hex;
          btn.classList.toggle('ring-2', isMatch);
          btn.classList.toggle('ring-offset-2', isMatch);
          btn.classList.toggle('ring-[#26231C]', isMatch);
        });
      }
    },

    saveHabit() {
      const title = getVal('hb-hm-title').trim();
      if (!title) {
        notify('Nama kebiasaan wajib diisi');
        return;
      }
      const remCb = document.getElementById('hb-hm-rem-enabled');
      const payload = {
        title,
        category: getVal('hb-hm-cat') || 'Kesehatan',
        color: state.modalColor || '#4D6B2A',
        reminder_enabled: !!(remCb && remCb.checked),
        reminder_time: getVal('hb-hm-rem-time') || '08:00',
        target_date: state.targetDate,
      };
      habit.closeHabitSheet();
      haptic('medium');

      if (state.editingHabitId) {
        const targetId = state.editingHabitId;
        const idx = state.habits.findIndex((h) => h.id === targetId);
        const backup = idx >= 0 ? Object.assign({}, state.habits[idx]) : null;
        if (idx >= 0) {
          state.habits[idx] = Object.assign({}, state.habits[idx], payload);
          renderHabitsList();
        }
        notify('Kebiasaan diperbarui');
        apiJson(`/api/habit/habits/${targetId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.overview) applyOverview(res.overview);
          })
          .catch((err) => {
            if (backup && idx >= 0) state.habits[idx] = backup;
            renderHabitsList();
            notify(err.message || 'Gagal memperbarui kebiasaan');
          });
        return;
      }

      // 0ms Optimistic Create with negative temp ID guard
      const tempId = tempHabitSeq--;
      const optimisticHabit = Object.assign({}, payload, {
        id: tempId,
        done_on_date: false,
        streak: 0,
        week_dots: [false, false, false, false, false, false, false],
      });
      state.habits.unshift(optimisticHabit);
      recomputeLocalProgress();
      renderHeroStats();
      renderHabitsList();
      notify('Kebiasaan ditambahkan');

      apiJson('/api/habit/habits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (res && res.overview) {
            applyOverview(res.overview);
          } else if (res && res.habit) {
            const idx = state.habits.findIndex((h) => h.id === tempId);
            if (idx >= 0) state.habits[idx] = Object.assign({}, res.habit, { done_on_date: false, streak: 0 });
            renderHabitsList();
          }
        })
        .catch((err) => {
          state.habits = state.habits.filter((h) => h.id !== tempId);
          recomputeLocalProgress();
          renderHeroStats();
          renderHabitsList();
          notify(err.message || 'Gagal menambahkan kebiasaan');
        });
    },

    installPreset(presetId) {
      const preset = state.presets.find((p) => p.id === presetId);
      if (!preset) return;
      state.editingHabitId = null;
      setVal('hb-hm-title', preset.title);
      setVal('hb-hm-cat', preset.category);
      state.modalColor = preset.color || '#4D6B2A';
      const remCb = document.getElementById('hb-hm-rem-enabled');
      if (remCb) remCb.checked = true;
      setVal('hb-hm-rem-time', preset.reminder_time || '08:00');
      habit.saveHabit();
    },

    // Reminders
    createReminder() {
      const title = getVal('hb-rem-title').trim();
      if (!title) {
        notify('Judul pengingat wajib diisi');
        return;
      }
      const payload = {
        title,
        remind_date: getVal('hb-rem-date') || todayIso(),
        remind_time: getVal('hb-rem-time') || '08:00',
        repeat_mode: getVal('hb-rem-repeat') || 'once',
        note: getVal('hb-rem-note').trim(),
      };

      const tempId = tempRemSeq--;
      const optimisticRem = Object.assign({}, payload, { id: tempId, is_active: true });
      state.reminders.unshift(optimisticRem);
      setVal('hb-rem-title', '');
      setVal('hb-rem-note', '');
      recomputeLocalProgress();
      renderHeroStats();
      renderRemindersList();
      haptic('medium');
      notify('Pengingat dijadwalkan');

      apiJson('/api/habit/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (res && res.overview) applyOverview(res.overview);
        })
        .catch((err) => {
          state.reminders = state.reminders.filter((r) => r.id !== tempId);
          recomputeLocalProgress();
          renderHeroStats();
          renderRemindersList();
          notify(err.message || 'Gagal menyimpan pengingat');
        });
    },

    toggleReminderActive(remId) {
      if (Number(remId) < 0) {
        notify('Menunggu sinkronisasi server...');
        return;
      }
      const idx = state.reminders.findIndex((r) => r.id === remId);
      if (idx < 0) return;
      const item = state.reminders[idx];
      const prev = !!item.is_active;
      item.is_active = !prev;
      recomputeLocalProgress();
      renderHeroStats();
      renderRemindersList();
      haptic('light');

      apiJson(`/api/habit/reminders/${remId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !prev }),
      })
        .then((res) => {
          if (res && res.overview) applyOverview(res.overview);
        })
        .catch((err) => {
          item.is_active = prev;
          recomputeLocalProgress();
          renderHeroStats();
          renderRemindersList();
          notify(err.message || 'Gagal mengubah status pengingat');
        });
    },

    async testReminderTelegram(remId) {
      if (Number(remId) < 0) return;
      try {
        notify('Mengirim notifikasi tes...');
        await apiJson(`/api/habit/reminders/${remId}/test-telegram`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        haptic('medium');
        notify('Pesan tes berhasil dikirim ke Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim pesan tes');
      }
    },

    // Delete Modal (Habit or Reminder)
    openDeleteConfirm(kind, id) {
      if (Number(id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      state.pendingDelete = { kind, id };
      let label = 'item ini';
      if (kind === 'habit') {
        const h = state.habits.find((x) => x.id === id);
        if (!h) return;
        label = `kebiasaan "${h.title}"`;
      } else {
        const r = state.reminders.find((x) => x.id === id);
        if (!r) return;
        label = `pengingat "${r.title}"`;
      }
      setText('hb-delete-desc', `Anda yakin ingin menghapus ${label} secara permanen?`);
      const modal = document.getElementById('hb-delete-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDelete = null;
      const modal = document.getElementById('hb-delete-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    async confirmDelete() {
      const target = state.pendingDelete;
      habit.closeDeleteConfirm();
      if (!target) return;

      if (target.kind === 'habit') {
        const idx = state.habits.findIndex((h) => h.id === target.id);
        if (idx < 0) return;
        const removed = state.habits[idx];
        state.habits.splice(idx, 1);
        recomputeLocalProgress();
        renderHeroStats();
        renderHabitsList();
        haptic('medium');
        notify('Kebiasaan dihapus');

        try {
          const res = await apiJson(`/api/habit/habits/${target.id}?date=${encodeURIComponent(state.targetDate)}`, { method: 'DELETE' });
          if (res && res.overview) applyOverview(res.overview);
        } catch (err) {
          state.habits.splice(idx, 0, removed);
          recomputeLocalProgress();
          renderHeroStats();
          renderHabitsList();
          notify(err.message || 'Gagal menghapus kebiasaan');
        }
        return;
      }

      const idx = state.reminders.findIndex((r) => r.id === target.id);
      if (idx < 0) return;
      const removedRem = state.reminders[idx];
      state.reminders.splice(idx, 1);
      recomputeLocalProgress();
      renderHeroStats();
      renderRemindersList();
      haptic('medium');
      notify('Pengingat dihapus');

      try {
        const res = await apiJson(`/api/habit/reminders/${target.id}`, { method: 'DELETE' });
        if (res && res.overview) applyOverview(res.overview);
      } catch (err) {
        state.reminders.splice(idx, 0, removedRem);
        recomputeLocalProgress();
        renderHeroStats();
        renderRemindersList();
        notify(err.message || 'Gagal menghapus pengingat');
      }
    },

    async sendSummaryTelegram() {
      try {
        notify('Mengirim rekap ritual ke Telegram...');
        await apiJson('/api/habit/send-summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: state.targetDate }),
        });
        haptic('medium');
        notify('Rekap harian berhasil dikirim ke Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim rekap ke Telegram');
      }
    },
  };

  window.habit = habit;
  window.ShedapHabit = habit;
  window.habitInitApp = function () {
    habit.init();
  };
})();
