(function () {
  'use strict';

  const state = {
    initialized: false,
    userId: 'default',
    tab: 'decks', // 'decks' | 'study' | 'quiz'
    decks: [],
    starterPacks: [],
    stats: {
      total_decks: 0,
      total_cards: 0,
      due_today: 0,
      mastered_cards: 0,
      reviewed_today: 0,
      streak_days: 0,
    },
    // Deck modal
    editingDeckId: null,
    modalColor: '#5B46E8',
    // Deck manager bottom sheet
    activeDeckId: null,
    activeDeckCards: [],
    cardSearch: '',
    managerMode: 'single',
    // Study SM-2
    studyDeckId: null,
    studyQueue: [],
    studyTotal: 0,
    studyCompleted: 0,
    isFlipped: false,
    showHint: false,
    // Quiz
    quizDeckId: null,
    quizQuestions: [],
    quizIdx: 0,
    quizScore: 0,
    quizAnswered: false,
    // Delete confirm
    pendingDelete: null, // { kind: 'deck'|'card', id }
  };

  let tempDeckSeq = -1;
  let tempCardSeq = -1;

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
    const totalDecks = state.decks.length;
    const totalCards = state.decks.reduce((acc, d) => acc + Number(d.card_count || 0), 0);
    const dueToday = state.decks.reduce((acc, d) => acc + Number(d.due_count || 0), 0);
    const mastered = state.decks.reduce((acc, d) => acc + Number(d.mastered_count || 0), 0);
    state.stats.total_decks = totalDecks;
    state.stats.total_cards = totalCards;
    state.stats.due_today = dueToday;
    state.stats.mastered_cards = mastered;
  }

  function renderStatsBar() {
    setText('kt-stat-due', state.stats.due_today || 0);
    setText('kt-stat-mastered', state.stats.mastered_cards || 0);
    setText('kt-stat-total', state.stats.total_cards || 0);
    setText('kt-due-badge', state.stats.due_today || 0);
    setText('kt-streak-count', `${state.stats.streak_days || 0} hari`);
  }

  function populateDeckSelectors() {
    const optionsHtml = state.decks
      .map((d) => `<option value="${Number(d.id)}">${escHtml(d.title)} (${Number(d.card_count || 0)})</option>`)
      .join('');
    const studySel = document.getElementById('kt-study-deck-select');
    if (studySel) {
      const prev = studySel.value;
      studySel.innerHTML = `<option value="">Semua Dek Jatuh Tempo</option>${optionsHtml}`;
      if (prev && state.decks.some((d) => String(d.id) === prev)) studySel.value = prev;
    }
    const quizSel = document.getElementById('kt-quiz-deck-select');
    if (quizSel) {
      const prevQ = quizSel.value;
      quizSel.innerHTML = `<option value="">Semua Dek Saya</option>${optionsHtml}`;
      if (prevQ && state.decks.some((d) => String(d.id) === prevQ)) quizSel.value = prevQ;
    }
  }

  function renderDecksGrid() {
    const grid = document.getElementById('kt-decks-grid');
    const emptyEl = document.getElementById('kt-decks-empty');
    if (!grid || !emptyEl) return;

    if (!state.decks.length) {
      grid.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    grid.innerHTML = state.decks
      .map((deck) => {
        const pct = Math.max(0, Math.min(100, Number(deck.mastery_pct || 0)));
        const accent = deck.color || '#5B46E8';
        return `
          <article class="kt-card-surface rounded-2xl p-4 space-y-3" style="border-left: 5px solid ${escHtml(accent)}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md bg-[#F4F3FA] text-[10.5px] font-extrabold text-[#5B46E8]">${escHtml(deck.category || 'Umum')}</span>
                  <span class="text-[11px] font-bold text-[#656183]">${Number(deck.card_count || 0)} kartu</span>
                  <span class="text-[11px] font-extrabold text-[#D97706]">${Number(deck.due_count || 0)} siap ulas</span>
                </div>
                <h3 class="text-[14.5px] font-extrabold text-[#1E1B3A] truncate mt-1">${escHtml(deck.title)}</h3>
                ${deck.description ? `<p class="text-[11.5px] text-[#656183] truncate">${escHtml(deck.description)}</p>` : ''}
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="kartu.openEditDeckModal(${Number(deck.id)})" class="kt-press w-8 h-8 rounded-xl bg-[#F4F3FA] text-[#1E1B3A] flex items-center justify-center" aria-label="Edit dek">
                  <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 3.5a2.1 2.1 0 0 1 3 3L6.5 16.5l-4 1 1-4 10-10Z"/></svg>
                </button>
                <button type="button" onclick="kartu.openDeleteConfirm('deck', ${Number(deck.id)})" class="kt-press w-8 h-8 rounded-xl bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center" aria-label="Hapus dek">
                  <svg viewBox="0 0 20 20" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 5.5h13M8 3.5h4M5.5 5.5l.8 10.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4l.8-10.5"/></svg>
                </button>
              </div>
            </div>

            <div class="space-y-1">
              <div class="flex justify-between text-[11px] font-bold">
                <span class="text-[#656183]">Penguasaan</span>
                <span class="text-[#0F9D7A]">${pct}%</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-[#ECE9F8] overflow-hidden">
                <div class="h-full bg-[#0F9D7A] rounded-full" style="width: ${pct}%"></div>
              </div>
            </div>

            <div class="grid grid-cols-4 gap-1.5">
              <button type="button" onclick="kartu.startStudy(${Number(deck.id)}, true)" class="kt-press kt-primary-btn kt-hover-iris py-2 px-2 rounded-xl text-[11.5px] font-extrabold">Ulas</button>
              <button type="button" onclick="kartu.startQuiz(${Number(deck.id)})" class="kt-press kt-hover-surface py-2 px-2 rounded-xl bg-[#F4F3FA] border border-[#E2DFF2] text-[11.5px] font-bold text-[#1E1B3A]">Kuis</button>
              <button type="button" onclick="kartu.openDeckManager(${Number(deck.id)})" class="kt-press kt-hover-surface py-2 px-2 rounded-xl bg-white border border-[#E2DFF2] text-[11.5px] font-bold text-[#1E1B3A]">Kelola</button>
              <button type="button" onclick="kartu.sendTelegramSummary(${Number(deck.id)})" class="kt-press kt-hover-surface py-2 px-2 rounded-xl bg-white border border-[#E2DFF2] text-[11.5px] font-bold text-[#5B46E8]">Telegram</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderStarterPacks() {
    const grid = document.getElementById('kt-starters-grid');
    if (!grid) return;
    if (!state.starterPacks.length) {
      grid.innerHTML = '';
      return;
    }
    grid.innerHTML = state.starterPacks
      .map((pk) => {
        return `
          <div class="kt-card-surface rounded-2xl p-3.5 flex flex-col justify-between gap-2.5">
            <div>
              <div class="flex items-center justify-between gap-2">
                <span class="px-2 py-0.5 rounded-md bg-[#F4F3FA] text-[10px] font-extrabold" style="color: ${escHtml(pk.color || '#5B46E8')}">${escHtml(pk.category)}</span>
                <span class="text-[11px] font-bold text-[#656183]">${Number(pk.card_count || 8)} kartu</span>
              </div>
              <h3 class="text-[13px] font-extrabold text-[#1E1B3A] mt-1">${escHtml(pk.title)}</h3>
              <p class="text-[11px] text-[#656183] mt-0.5 leading-snug">${escHtml(pk.description)}</p>
            </div>
            <button type="button" onclick="kartu.installStarter('${escHtml(pk.id)}')" class="kt-press kt-hover-surface w-full py-2 px-3 rounded-xl bg-[#F4F3FA] border border-[#E2DFF2] text-[11.5px] font-extrabold text-[#5B46E8]">Pasang Paket Ini</button>
          </div>
        `;
      })
      .join('');
  }

  async function fetchOverview() {
    try {
      const res = await apiJson('/api/kartu/overview', { method: 'GET' });
      state.decks = Array.isArray(res.decks) ? res.decks : [];
      if (res.stats) state.stats = res.stats;
      if (Array.isArray(res.starter_packs)) state.starterPacks = res.starter_packs;
      renderStatsBar();
      populateDeckSelectors();
      renderDecksGrid();
      renderStarterPacks();
    } catch (e) {}
  }

  // ==================== STUDY CARD STAGE ====================
  function renderStudyStage() {
    const stageEl = document.getElementById('kt-study-stage');
    const doneEl = document.getElementById('kt-study-done');
    const barEl = document.getElementById('kt-study-progress-bar');

    const total = state.studyTotal || 0;
    const completed = state.studyCompleted || 0;
    const idx = Math.min(total, completed + (state.studyQueue.length ? 1 : 0));
    setText('kt-study-counter', `${idx} / ${total}`);
    if (barEl) {
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      barEl.style.width = `${pct}%`;
    }

    if (!state.studyQueue.length) {
      if (stageEl) stageEl.classList.add('hidden');
      if (doneEl) doneEl.classList.remove('hidden');
      setText(
        'kt-study-done-sub',
        completed > 0
          ? `Hebat! Anda menyelesaikan ${completed} kartu pada sesi ini.`
          : 'Tidak ada kartu jatuh tempo di cakupan dek ini.'
      );
      return;
    }

    if (doneEl) doneEl.classList.add('hidden');
    if (stageEl) stageEl.classList.remove('hidden');

    const card = state.studyQueue[0];
    setText('kt-card-deck-tag', card.deck_title || 'DEK');
    setText('kt-card-front', card.front || '-');
    setText('kt-card-back', card.back || '-');

    const hintBtn = document.getElementById('kt-hint-btn');
    const hintBox = document.getElementById('kt-card-hint');
    const backHint = document.getElementById('kt-card-back-hint');
    const hasHint = !!(card.hint && String(card.hint).trim());
    if (hintBtn) hintBtn.classList.toggle('hidden', !hasHint);
    if (hintBox) {
      hintBox.innerText = card.hint || '';
      hintBox.classList.toggle('hidden', !hasHint || !state.showHint);
    }
    if (backHint) {
      backHint.innerText = hasHint ? `Catatan: ${card.hint}` : '';
      backHint.classList.toggle('hidden', !hasHint);
    }

    const flipCardEl = document.getElementById('kt-flip-card');
    if (flipCardEl) flipCardEl.classList.toggle('is-flipped', !!state.isFlipped);

    const flipWrap = document.getElementById('kt-flip-btn-wrap');
    const rateBar = document.getElementById('kt-rating-bar');
    if (flipWrap) flipWrap.classList.toggle('hidden', !!state.isFlipped);
    if (rateBar) rateBar.classList.toggle('hidden', !state.isFlipped);

    const iv = card.interval_preview || {};
    setText('kt-iv-1', iv['1'] || '10 mnt');
    setText('kt-iv-3', iv['3'] || '1 hari');
    setText('kt-iv-4', iv['4'] || '1 hari');
    setText('kt-iv-5', iv['5'] || '4 hari');
  }

  // ==================== DECK MANAGER SHEET ====================
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('kt-open');
    requestAnimationFrame(() => el.classList.add('kt-visible'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('kt-visible');
    setTimeout(() => {
      el.classList.remove('kt-open');
      const panel = el.querySelector('.kt-sheet-panel');
      const backdrop = el.querySelector('.kt-sheet-backdrop');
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
    if (!handle || handle.dataset.ktSwipeBound) return;
    handle.dataset.ktSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.kt-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.kt-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.kt-sheet-backdrop') : null,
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

  function renderManagerCards() {
    const listEl = document.getElementById('kt-cards-list');
    if (!listEl) return;
    const q = state.cardSearch.trim().toLowerCase();
    const filtered = q
      ? state.activeDeckCards.filter((c) => `${c.front} ${c.back} ${c.hint || ''}`.toLowerCase().includes(q))
      : state.activeDeckCards;

    if (!filtered.length) {
      listEl.innerHTML = '<div class="rounded-xl bg-white border border-[#E2DFF2] p-4 text-center text-[12px] text-[#656183]">Belum ada kartu di dek ini.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((card) => {
        const badge = card.repetitions >= 2 && card.interval_days >= 6
          ? '<span class="px-1.5 py-0.5 rounded bg-[#ECFDF5] text-[#0F9D7A] text-[10px] font-extrabold">Dikuasai</span>'
          : (card.is_due ? '<span class="px-1.5 py-0.5 rounded bg-[#FFFBEB] text-[#D97706] text-[10px] font-extrabold">Siap Ulas</span>' : '');
        return `
          <div class="rounded-xl bg-white border border-[#E2DFF2] p-3 flex items-start justify-between gap-2">
            <div class="min-w-0 space-y-0.5">
              <div class="flex items-center gap-1.5">${badge}<span class="text-[10.5px] font-semibold text-[#656183]">Rep ${Number(card.repetitions || 0)}</span></div>
              <p class="text-[13px] font-extrabold text-[#1E1B3A] break-words">${escHtml(card.front)}</p>
              <p class="text-[12px] text-[#656183] break-words">${escHtml(card.back)}</p>
            </div>
            <button type="button" onclick="kartu.openDeleteConfirm('card', ${Number(card.id)})" class="kt-press w-7 h-7 rounded-lg bg-[#FFF1F2] text-[#E11D48] flex items-center justify-center shrink-0" aria-label="Hapus kartu">
              <svg viewBox="0 0 16 16" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m4 4 8 8M12 4l-8 8"/></svg>
            </button>
          </div>
        `;
      })
      .join('');
  }

  // ==================== QUIZ STAGE ====================
  function renderQuizQuestion() {
    const q = state.quizQuestions[state.quizIdx];
    if (!q) return;
    state.quizAnswered = false;

    const total = state.quizQuestions.length;
    setText('kt-quiz-counter', `Soal ${state.quizIdx + 1} / ${total}`);
    setText('kt-quiz-score-live', `Benar: ${state.quizScore}`);
    setText('kt-quiz-deck-tag', q.deck_title || 'KUIS');
    setText('kt-quiz-question', q.front || '-');

    const bar = document.getElementById('kt-quiz-progress-bar');
    if (bar) bar.style.width = `${Math.round(((state.quizIdx + 1) / Math.max(1, total)) * 100)}%`;

    const fb = document.getElementById('kt-quiz-feedback');
    const nextBtn = document.getElementById('kt-quiz-next-btn');
    if (fb) fb.classList.add('hidden');
    if (nextBtn) nextBtn.classList.add('hidden');

    const optWrap = document.getElementById('kt-quiz-options');
    if (optWrap) {
      optWrap.innerHTML = (q.choices || [])
        .map((choice, idx) => {
          return `<button id="kt-quiz-opt-${idx}" type="button" onclick="kartu.answerQuiz(${idx})" class="kt-press kt-hover-surface w-full text-left py-3 px-3.5 rounded-xl bg-[#F9F8FD] border border-[#E2DFF2] text-[13px] font-bold text-[#1E1B3A]">${escHtml(choice)}</button>`;
        })
        .join('');
    }
  }

  // ==================== PUBLIC CONTROLLER ====================
  const kartu = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        attachSwipeDismiss('kt-deck-drag-handle', () => kartu.closeDeckManager());
      }
      fetchOverview();
    },

    switchTab(tab) {
      if (!['decks', 'study', 'quiz'].includes(tab)) return;
      state.tab = tab;
      haptic('light');
      ['decks', 'study', 'quiz'].forEach((t) => {
        const view = document.getElementById(`kt-view-${t}`);
        const btn = document.getElementById(`kt-tab-btn-${t}`);
        const active = t === tab;
        if (view) view.classList.toggle('hidden', !active);
        if (btn) {
          btn.className = active
            ? 'kt-press py-2 px-2 rounded-xl bg-[#1E1B3A] text-white text-[12px] font-extrabold inline-flex items-center justify-center gap-1.5'
            : 'kt-press py-2 px-2 rounded-xl text-[#656183] text-[12px] font-bold inline-flex items-center justify-center gap-1.5';
        }
      });
    },

    // Create / Edit Deck Modal
    openCreateDeckModal() {
      state.editingDeckId = null;
      setText('kt-deck-modal-title', 'Buat Dek Baru');
      setVal('kt-dm-title', '');
      setVal('kt-dm-cat', 'Umum');
      setVal('kt-dm-desc', '');
      kartu.selectDeckColor('#5B46E8');
      const modal = document.getElementById('kt-deck-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    openEditDeckModal(deckId) {
      if (Number(deckId) < 0) {
        notify('Menunggu sinkronisasi dek dengan server...');
        return;
      }
      const deck = state.decks.find((d) => d.id === deckId);
      if (!deck) return;
      state.editingDeckId = deckId;
      setText('kt-deck-modal-title', 'Edit Dek');
      setVal('kt-dm-title', deck.title || '');
      setVal('kt-dm-cat', deck.category || 'Umum');
      setVal('kt-dm-desc', deck.description || '');
      kartu.selectDeckColor(deck.color || '#5B46E8');
      const modal = document.getElementById('kt-deck-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeckModal() {
      const modal = document.getElementById('kt-deck-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    selectDeckColor(hex) {
      state.modalColor = hex;
      const swatches = document.querySelectorAll('#screen-kartu .kt-color-swatch');
      if (swatches && swatches.forEach) {
        swatches.forEach((btn) => {
          const isMatch = btn.dataset && btn.dataset.ktColor === hex;
          btn.classList.toggle('ring-2', isMatch);
          btn.classList.toggle('ring-offset-2', isMatch);
          btn.classList.toggle('ring-[#1E1B3A]', isMatch);
        });
      }
    },

    saveDeck() {
      const title = getVal('kt-dm-title').trim();
      if (!title) {
        notify('Judul dek tidak boleh kosong');
        return;
      }
      const payload = {
        title,
        category: getVal('kt-dm-cat') || 'Umum',
        color: state.modalColor || '#5B46E8',
        description: getVal('kt-dm-desc').trim(),
      };
      kartu.closeDeckModal();
      haptic('medium');

      if (state.editingDeckId) {
        const targetId = state.editingDeckId;
        const idx = state.decks.findIndex((d) => d.id === targetId);
        const backup = idx >= 0 ? Object.assign({}, state.decks[idx]) : null;
        if (idx >= 0) {
          state.decks[idx] = Object.assign({}, state.decks[idx], payload);
          renderDecksGrid();
          populateDeckSelectors();
        }
        notify('Dek diperbarui');
        apiJson(`/api/kartu/decks/${targetId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.deck && idx >= 0) {
              state.decks[idx] = res.deck;
              renderDecksGrid();
              populateDeckSelectors();
            }
          })
          .catch((err) => {
            if (backup && idx >= 0) state.decks[idx] = backup;
            renderDecksGrid();
            notify(err.message || 'Gagal memperbarui dek');
          });
        return;
      }

      // 0ms optimistic create with negative temp ID guard
      const tempId = tempDeckSeq--;
      const optimisticDeck = Object.assign({}, payload, {
        id: tempId,
        card_count: 0,
        due_count: 0,
        mastered_count: 0,
        mastery_pct: 0,
      });
      state.decks.unshift(optimisticDeck);
      recomputeLocalStats();
      renderStatsBar();
      populateDeckSelectors();
      renderDecksGrid();
      notify('Dek baru dibuat');

      apiJson('/api/kartu/decks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (res && res.deck) {
            const idx = state.decks.findIndex((d) => d.id === tempId);
            if (idx >= 0) state.decks[idx] = res.deck;
            if (res.stats) state.stats = res.stats;
            renderStatsBar();
            populateDeckSelectors();
            renderDecksGrid();
          }
        })
        .catch((err) => {
          state.decks = state.decks.filter((d) => d.id !== tempId);
          recomputeLocalStats();
          renderStatsBar();
          populateDeckSelectors();
          renderDecksGrid();
          notify(err.message || 'Gagal menyimpan dek');
        });
    },

    async installStarter(packId) {
      try {
        notify('Memasang paket pemula...');
        const res = await apiJson(`/api/kartu/starter/${encodeURIComponent(packId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (res && res.deck) {
          state.decks.unshift(res.deck);
          if (res.stats) state.stats = res.stats;
          renderStatsBar();
          populateDeckSelectors();
          renderDecksGrid();
        }
        haptic('medium');
        notify('Paket pemula berhasil dipasang');
      } catch (err) {
        notify(err.message || 'Gagal memasang paket pemula');
      }
    },

    // Deck Manager Sheet
    async openDeckManager(deckId) {
      if (Number(deckId) < 0) {
        notify('Menunggu sinkronisasi dek dengan server...');
        return;
      }
      const deck = state.decks.find((d) => d.id === deckId);
      if (!deck) return;
      state.activeDeckId = deckId;
      state.cardSearch = '';
      setVal('kt-card-search', '');
      setText('kt-mgr-title', deck.title || 'Kelola Dek');
      setText('kt-mgr-sub', `${Number(deck.card_count || 0)} kartu - ${deck.category || 'Umum'}`);
      kartu.switchManagerMode('single');
      openSheet('kt-deck-sheet');
      haptic('light');

      try {
        const res = await apiJson(`/api/kartu/decks/${deckId}/cards`, { method: 'GET' });
        state.activeDeckCards = Array.isArray(res.cards) ? res.cards : [];
        renderManagerCards();
      } catch (err) {
        notify(err.message || 'Gagal memuat kartu dek');
      }
    },

    closeDeckManager() {
      closeSheet('kt-deck-sheet');
    },

    switchManagerMode(mode) {
      state.managerMode = mode === 'bulk' ? 'bulk' : 'single';
      const isSingle = state.managerMode === 'single';
      const singleBox = document.getElementById('kt-mgr-single-box');
      const bulkBox = document.getElementById('kt-mgr-bulk-box');
      const tabS = document.getElementById('kt-mgr-tab-single');
      const tabB = document.getElementById('kt-mgr-tab-bulk');
      if (singleBox) singleBox.classList.toggle('hidden', !isSingle);
      if (bulkBox) bulkBox.classList.toggle('hidden', isSingle);
      if (tabS) {
        tabS.className = isSingle
          ? 'kt-press py-1.5 rounded-lg bg-[#1E1B3A] text-white text-[11.5px] font-extrabold'
          : 'kt-press py-1.5 rounded-lg text-[#656183] text-[11.5px] font-bold';
      }
      if (tabB) {
        tabB.className = !isSingle
          ? 'kt-press py-1.5 rounded-lg bg-[#1E1B3A] text-white text-[11.5px] font-extrabold'
          : 'kt-press py-1.5 rounded-lg text-[#656183] text-[11.5px] font-bold';
      }
    },

    setCardSearch(q) {
      state.cardSearch = String(q || '');
      renderManagerCards();
    },

    createCard() {
      const deckId = state.activeDeckId;
      if (!deckId) return;
      const front = getVal('kt-cm-front').trim();
      const back = getVal('kt-cm-back').trim();
      const hint = getVal('kt-cm-hint').trim();
      if (!front || !back) {
        notify('Pertanyaan dan jawaban wajib diisi');
        return;
      }

      const tempId = tempCardSeq--;
      const optimisticCard = {
        id: tempId,
        deck_id: deckId,
        front,
        back,
        hint,
        repetitions: 0,
        interval_days: 0,
        is_due: true,
      };
      state.activeDeckCards.unshift(optimisticCard);
      const deckObj = state.decks.find((d) => d.id === deckId);
      if (deckObj) {
        deckObj.card_count = Number(deckObj.card_count || 0) + 1;
        deckObj.due_count = Number(deckObj.due_count || 0) + 1;
      }
      setVal('kt-cm-front', '');
      setVal('kt-cm-back', '');
      setVal('kt-cm-hint', '');
      renderManagerCards();
      recomputeLocalStats();
      renderStatsBar();
      renderDecksGrid();
      haptic('light');
      notify('Kartu ditambahkan');

      apiJson(`/api/kartu/decks/${deckId}/cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ front, back, hint }),
      })
        .then((res) => {
          if (res && res.card) {
            const idx = state.activeDeckCards.findIndex((c) => c.id === tempId);
            if (idx >= 0) state.activeDeckCards[idx] = res.card;
            if (res.stats) state.stats = res.stats;
            renderManagerCards();
            renderStatsBar();
          }
        })
        .catch((err) => {
          state.activeDeckCards = state.activeDeckCards.filter((c) => c.id !== tempId);
          if (deckObj) {
            deckObj.card_count = Math.max(0, Number(deckObj.card_count || 1) - 1);
            deckObj.due_count = Math.max(0, Number(deckObj.due_count || 1) - 1);
          }
          renderManagerCards();
          recomputeLocalStats();
          renderStatsBar();
          renderDecksGrid();
          notify(err.message || 'Gagal menambah kartu');
        });
    },

    async submitBulkImport() {
      const deckId = state.activeDeckId;
      if (!deckId) return;
      const rawText = getVal('kt-cm-bulk').trim();
      if (!rawText) {
        notify('Tempel daftar kartu terlebih dahulu');
        return;
      }
      try {
        notify('Mengimpor kartu...');
        const res = await apiJson(`/api/kartu/decks/${deckId}/cards/bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: rawText }),
        });
        setVal('kt-cm-bulk', '');
        const added = Array.isArray(res.cards) ? res.cards : [];
        state.activeDeckCards = [...added, ...state.activeDeckCards];
        renderManagerCards();
        fetchOverview();
        haptic('medium');
        notify(`${res.imported_count || added.length} kartu berhasil diimpor`);
      } catch (err) {
        notify(err.message || 'Gagal mengimpor baris kartu');
      }
    },

    // Delete Modal (Deck or Card)
    openDeleteConfirm(kind, id) {
      if (Number(id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      state.pendingDelete = { kind, id };
      let label = 'item ini';
      if (kind === 'deck') {
        const d = state.decks.find((x) => x.id === id);
        if (!d) return;
        label = `dek "${d.title}" beserta seluruh kartunya`;
      } else {
        const c = state.activeDeckCards.find((x) => x.id === id);
        if (!c) return;
        label = `kartu "${c.front}"`;
      }
      setText('kt-delete-desc', `Anda yakin ingin menghapus ${label} secara permanen?`);
      const modal = document.getElementById('kt-delete-modal');
      if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
      }
      haptic('light');
    },

    closeDeleteConfirm() {
      state.pendingDelete = null;
      const modal = document.getElementById('kt-delete-modal');
      if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
      }
    },

    async confirmDelete() {
      const target = state.pendingDelete;
      kartu.closeDeleteConfirm();
      if (!target) return;

      if (target.kind === 'deck') {
        const idx = state.decks.findIndex((d) => d.id === target.id);
        if (idx < 0) return;
        const removed = state.decks[idx];
        state.decks.splice(idx, 1);
        recomputeLocalStats();
        renderStatsBar();
        populateDeckSelectors();
        renderDecksGrid();
        haptic('medium');
        notify('Dek dihapus');
        try {
          const res = await apiJson(`/api/kartu/decks/${target.id}`, { method: 'DELETE' });
          if (res && res.stats) state.stats = res.stats;
          renderStatsBar();
        } catch (err) {
          state.decks.splice(idx, 0, removed);
          recomputeLocalStats();
          renderStatsBar();
          populateDeckSelectors();
          renderDecksGrid();
          notify(err.message || 'Gagal menghapus dek');
        }
        return;
      }

      const idx = state.activeDeckCards.findIndex((c) => c.id === target.id);
      if (idx < 0) return;
      const removedCard = state.activeDeckCards[idx];
      state.activeDeckCards.splice(idx, 1);
      renderManagerCards();
      haptic('medium');
      notify('Kartu dihapus');
      try {
        const res = await apiJson(`/api/kartu/cards/${target.id}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        fetchOverview();
      } catch (err) {
        state.activeDeckCards.splice(idx, 0, removedCard);
        renderManagerCards();
        notify(err.message || 'Gagal menghapus kartu');
      }
    },

    // Study SRS Flow
    async startStudy(deckId, includePractice) {
      kartu.switchTab('study');
      state.studyDeckId = deckId || null;
      if (deckId) setVal('kt-study-deck-select', String(deckId));
      const practiceParam = includePractice ? '&practice=1' : '';
      const deckParam = state.studyDeckId ? `&deck_id=${Number(state.studyDeckId)}` : '';
      try {
        const res = await apiJson(`/api/kartu/study/due?limit=30${deckParam}${practiceParam}`, { method: 'GET' });
        state.studyQueue = Array.isArray(res.cards) ? res.cards : [];
        state.studyTotal = state.studyQueue.length;
        state.studyCompleted = 0;
        state.isFlipped = false;
        state.showHint = false;
        renderStudyStage();
      } catch (err) {
        notify(err.message || 'Gagal memuat antrean belajar');
      }
    },

    onStudyDeckFilterChange() {
      const val = getVal('kt-study-deck-select');
      kartu.startStudy(val ? Number(val) : null, true);
    },

    flipCard() {
      if (!state.studyQueue.length) return;
      state.isFlipped = !state.isFlipped;
      haptic('light');
      renderStudyStage();
    },

    toggleHint() {
      state.showHint = !state.showHint;
      haptic('light');
      renderStudyStage();
    },

    rateCard(quality) {
      if (!state.studyQueue.length) return;
      const current = state.studyQueue.shift();
      state.studyCompleted += 1;
      state.isFlipped = false;
      state.showHint = false;
      haptic('medium');
      renderStudyStage();

      apiJson('/api/kartu/study/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card_id: current.id, quality }),
      })
        .then((res) => {
          if (res && res.stats) {
            state.stats = res.stats;
            renderStatsBar();
          }
          fetchOverview();
        })
        .catch((err) => {
          notify(err.message || 'Gagal mencatat ulasan kartu');
        });
    },

    // Quiz Flow
    async startQuiz(deckId) {
      kartu.switchTab('quiz');
      if (deckId) setVal('kt-quiz-deck-select', String(deckId));
      const selectedDeck = getVal('kt-quiz-deck-select');
      const count = Number(getVal('kt-quiz-count-select') || 10);
      const deckParam = selectedDeck ? `&deck_id=${Number(selectedDeck)}` : '';
      try {
        const res = await apiJson(`/api/kartu/quiz?count=${count}${deckParam}`, { method: 'GET' });
        state.quizDeckId = selectedDeck ? Number(selectedDeck) : null;
        state.quizQuestions = Array.isArray(res.questions) ? res.questions : [];
        state.quizIdx = 0;
        state.quizScore = 0;
        const setup = document.getElementById('kt-quiz-setup');
        const stage = document.getElementById('kt-quiz-stage');
        const result = document.getElementById('kt-quiz-result');
        if (setup) setup.classList.add('hidden');
        if (result) result.classList.add('hidden');
        if (stage) stage.classList.remove('hidden');
        renderQuizQuestion();
      } catch (err) {
        notify(err.message || 'Gagal memulai kuis');
      }
    },

    answerQuiz(choiceIdx) {
      if (state.quizAnswered) return;
      const q = state.quizQuestions[state.quizIdx];
      if (!q) return;
      state.quizAnswered = true;
      const isCorrect = Number(choiceIdx) === Number(q.correct_index);
      if (isCorrect) state.quizScore += 1;
      setText('kt-quiz-score-live', `Benar: ${state.quizScore}`);

      (q.choices || []).forEach((_, idx) => {
        const btn = document.getElementById(`kt-quiz-opt-${idx}`);
        if (!btn) return;
        btn.disabled = true;
        if (idx === q.correct_index) {
          btn.className = 'kt-press w-full text-left py-3 px-3.5 rounded-xl bg-[#ECFDF5] border-2 border-[#0F9D7A] text-[13px] font-extrabold text-[#0F9D7A]';
        } else if (idx === choiceIdx && !isCorrect) {
          btn.className = 'kt-press w-full text-left py-3 px-3.5 rounded-xl bg-[#FFF1F2] border-2 border-[#E11D48] text-[13px] font-extrabold text-[#E11D48]';
        }
      });

      const fb = document.getElementById('kt-quiz-feedback');
      const nextBtn = document.getElementById('kt-quiz-next-btn');
      if (fb) {
        fb.classList.remove('hidden');
        fb.className = isCorrect
          ? 'rounded-xl px-3 py-2 text-[12px] font-bold bg-[#ECFDF5] text-[#0F9D7A]'
          : 'rounded-xl px-3 py-2 text-[12px] font-bold bg-[#FFF1F2] text-[#E11D48]';
        fb.innerText = isCorrect ? 'Jawaban Anda tepat!' : `Jawaban benar: ${q.answer}`;
      }
      if (nextBtn) {
        nextBtn.classList.remove('hidden');
        nextBtn.innerText = state.quizIdx + 1 >= state.quizQuestions.length ? 'Lihat Skor Akhir' : 'Soal Berikutnya';
      }
      haptic(isCorrect ? 'light' : 'medium');
    },

    async nextQuizQuestion() {
      if (state.quizIdx + 1 < state.quizQuestions.length) {
        state.quizIdx += 1;
        renderQuizQuestion();
        return;
      }

      const stage = document.getElementById('kt-quiz-stage');
      const result = document.getElementById('kt-quiz-result');
      if (stage) stage.classList.add('hidden');
      if (result) result.classList.remove('hidden');

      const total = state.quizQuestions.length || 1;
      const pct = Math.round((state.quizScore / total) * 100);
      setText('kt-quiz-pct', `${pct}%`);
      setText('kt-quiz-summary', `${state.quizScore} dari ${total} soal dijawab benar`);
      haptic('medium');

      try {
        const res = await apiJson('/api/kartu/quiz/finish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deck_id: state.quizDeckId,
            total,
            correct: state.quizScore,
          }),
        });
        if (res && res.stats) {
          state.stats = res.stats;
          renderStatsBar();
        }
      } catch (e) {}
    },

    resetQuiz() {
      const setup = document.getElementById('kt-quiz-setup');
      const stage = document.getElementById('kt-quiz-stage');
      const result = document.getElementById('kt-quiz-result');
      if (stage) stage.classList.add('hidden');
      if (result) result.classList.add('hidden');
      if (setup) setup.classList.remove('hidden');
    },

    async sendTelegramSummary(deckId) {
      if (deckId && Number(deckId) < 0) {
        notify('Menunggu sinkronisasi dek...');
        return;
      }
      try {
        notify('Mengirim ringkasan ke Telegram...');
        await apiJson('/api/kartu/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deck_id: deckId || null }),
        });
        haptic('medium');
        notify('Ringkasan berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram');
      }
    },
  };

  window.kartu = kartu;
  window.ShedapKartu = kartu;
  window.kartuInitApp = function () {
    kartu.init();
  };
})();
