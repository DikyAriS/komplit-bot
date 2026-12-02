/**
 * SHEDAPDOMPET — Catatan Keuangan Harian, Budget & Split Bill Studio
 * Fully isolated inside IIFE; exposes only window.dm and window.dmInitApp.
 */
(function () {
  'use strict';

  const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MONTHS_FULL_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  const DEFAULT_CATEGORIES = {
    expense: [
      { id: 'makan', label: 'Makan & Minum', emoji: '🍜', color: '#F97316', keywords: ['makan', 'nasi', 'ayam', 'bakso', 'mie', 'warteg', 'soto', 'sate', 'geprek', 'gofood', 'grabfood'] },
      { id: 'kopi', label: 'Kopi & Jajan', emoji: '☕', color: '#EAB308', keywords: ['kopi', 'coffee', 'cafe', 'boba', 'teh', 'jajan', 'snack', 'roti', 'indomaret', 'alfamart', 'kenangan', 'fore'] },
      { id: 'transport', label: 'Transportasi', emoji: '🛵', color: '#3B82F6', keywords: ['bensin', 'pertalite', 'pertamax', 'ojol', 'gojek', 'grab', 'maxim', 'parkir', 'tol', 'krl', 'mrt', 'bus'] },
      { id: 'belanja', label: 'Belanja', emoji: '🛍️', color: '#EC4899', keywords: ['belanja', 'shopee', 'tokped', 'tokopedia', 'lazada', 'baju', 'sepatu', 'skincare', 'supermarket', 'pasar'] },
      { id: 'tagihan', label: 'Tagihan & Pulsa', emoji: '⚡', color: '#8B5CF6', keywords: ['listrik', 'pln', 'token', 'wifi', 'internet', 'pulsa', 'kuota', 'air', 'pdam', 'kos', 'bpjs', 'tagihan'] },
      { id: 'hiburan', label: 'Hiburan', emoji: '🎮', color: '#06B6D4', keywords: ['nonton', 'bioskop', 'game', 'topup', 'steam', 'karaoke', 'nongkrong', 'liburan', 'tiket'] },
      { id: 'kesehatan', label: 'Kesehatan', emoji: '💊', color: '#EF4444', keywords: ['obat', 'apotek', 'dokter', 'klinik', 'rs', 'vitamin', 'gym', 'olahraga'] },
      { id: 'lainnya', label: 'Lainnya', emoji: '📦', color: '#64748B', keywords: [] }
    ],
    income: [
      { id: 'gaji', label: 'Gaji', emoji: '💼', color: '#10B981', keywords: ['gaji', 'salary', 'upah', 'bulanan'] },
      { id: 'freelance', label: 'Freelance / Proyek', emoji: '💻', color: '#14B8A6', keywords: ['freelance', 'proyek', 'project', 'jasa', 'klien', 'desain', 'coding', 'jualan'] },
      { id: 'bonus', label: 'Bonus / THR', emoji: '🎁', color: '#22C55E', keywords: ['bonus', 'thr', 'komisi', 'insentif', 'cashback'] },
      { id: 'hadiah', label: 'Transfer / Hadiah', emoji: '🤝', color: '#34D399', keywords: ['hadiah', 'dikasih', 'transfer', 'kiriman', 'ortu', 'refund', 'patungan'] },
      { id: 'lainnya_masuk', label: 'Pemasukan Lain', emoji: '💰', color: '#059669', keywords: [] }
    ]
  };

  const SPLIT_STORAGE_KEY = 'shedap_dompet_split_v1';

  function getLocalTodayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getLocalMonthStr() {
    return getLocalTodayStr().slice(0, 7);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatRupiah(amount) {
    const val = Math.round(Number(amount) || 0);
    const sign = val < 0 ? '-' : '';
    const absStr = Math.abs(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${sign}Rp ${absStr}`;
  }

  function formatThousands(amount) {
    const val = Math.max(0, Math.round(Number(amount) || 0));
    if (val === 0) return '';
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function parseNumericInput(val) {
    const digits = String(val || '').replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function notify(msg, icon = '💸') {
    if (typeof showToast === 'function') {
      showToast(msg, icon);
    }
  }

  function haptic(level = 'light') {
    if (typeof hapticFeedback === 'function') {
      hapticFeedback(level);
    }
  }

  const state = {
    initialized: false,
    activeTab: 'summary',
    currentMonth: getLocalMonthStr(),
    categories: DEFAULT_CATEGORIES,
    summary: null,
    transactions: [],
    filterType: 'all',
    filterCategory: 'all',
    searchQuery: '',
    searchTimer: null,
    form: {
      editId: null,
      type: 'expense',
      category: 'makan',
      manualCategory: false,
    },
    split: {
      members: ['Aku', 'Teman 1'],
      selectedAssignees: ['Aku', 'Teman 1'],
      items: [],
      taxPct: 0,
      servicePct: 0,
      discount: 0,
      paymentInfo: '',
    }
  };

  function getUserId() {
    try {
      const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
      if (tgUser && tgUser.id) {
        return String(tgUser.id);
      }
    } catch (e) {}
    let localUid = localStorage.getItem('shedap_dompet_uid');
    if (!localUid) {
      localUid = 'web_' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('shedap_dompet_uid', localUid);
    }
    return localUid;
  }

  async function apiFetch(path, options = {}) {
    const uid = getUserId();
    const sep = path.includes('?') ? '&' : '?';
    const url = `${path}${sep}user_id=${encodeURIComponent(uid)}`;
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const resp = await fetch(url, Object.assign({}, options, { headers }));
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.status === 'error') {
      throw new Error(data.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  function formatMonthLabel(ym) {
    const parts = String(ym || '').split('-');
    if (parts.length !== 2) return ym;
    const yr = parts[0];
    const mo = parseInt(parts[1], 10) - 1;
    const mName = MONTHS_ID[mo] || parts[1];
    return `${mName} ${yr}`;
  }

  function formatDateHeading(dateStr) {
    const today = getLocalTodayStr();
    const dToday = new Date();
    dToday.setDate(dToday.getDate() - 1);
    const y = dToday.getFullYear();
    const m = String(dToday.getMonth() + 1).padStart(2, '0');
    const day = String(dToday.getDate()).padStart(2, '0');
    const yesterday = `${y}-${m}-${day}`;

    if (dateStr === today) return 'Hari Ini';
    if (dateStr === yesterday) return 'Kemarin';

    const parts = String(dateStr || '').split('-');
    if (parts.length === 3) {
      const moIdx = parseInt(parts[1], 10) - 1;
      return `${parseInt(parts[2], 10)} ${MONTHS_ID[moIdx] || parts[1]} ${parts[0]}`;
    }
    return dateStr;
  }

  function getCategoryList(type) {
    return type === 'income' ? (state.categories.income || DEFAULT_CATEGORIES.income) : (state.categories.expense || DEFAULT_CATEGORIES.expense);
  }

  function detectCategoryClient(note, type) {
    const text = (note || '').toLowerCase().trim();
    const list = getCategoryList(type);
    const fallback = type === 'income' ? 'lainnya_masuk' : 'lainnya';
    if (!text) return fallback;
    for (const cat of list) {
      const kws = cat.keywords || [];
      for (const kw of kws) {
        if (text.includes(kw)) return cat.id;
      }
    }
    return fallback;
  }

  function renderDonutChart(breakdown, totalExpense) {
    const svg = document.getElementById('dm-donut-svg');
    const legend = document.getElementById('dm-chart-legend');
    const centerEl = document.getElementById('dm-donut-center');
    const contentEl = document.getElementById('dm-chart-content');
    const emptyEl = document.getElementById('dm-chart-empty');
    if (!svg || !legend || !centerEl) return;

    if (!breakdown || breakdown.length === 0 || totalExpense <= 0) {
      if (contentEl) contentEl.classList.add('hidden');
      if (emptyEl) emptyEl.classList.remove('hidden');
      return;
    }

    if (contentEl) contentEl.classList.remove('hidden');
    if (emptyEl) emptyEl.classList.add('hidden');

    centerEl.innerText = formatRupiah(totalExpense);

    const cx = 80;
    const cy = 80;
    const r = 58;
    const circumference = 2 * Math.PI * r;
    const gap = breakdown.length > 1 ? 3 : 0;

    let circlesHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="18"></circle>`;
    let offset = 0;

    for (const item of breakdown) {
      const ratio = item.total / totalExpense;
      const segLen = Math.max(0, ratio * circumference - gap);
      circlesHtml += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${escapeHtml(item.color)}" stroke-width="18" stroke-linecap="butt" stroke-dasharray="${segLen.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"></circle>`;
      offset += ratio * circumference;
    }
    svg.innerHTML = circlesHtml;

    legend.innerHTML = breakdown.map(item => `
      <div class="flex items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${escapeHtml(item.color)}"></span>
          <span class="shrink-0">${escapeHtml(item.emoji)}</span>
          <span class="text-slate-200 font-semibold truncate">${escapeHtml(item.label)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0 dm-num">
          <span class="text-[11px] text-slate-400">${Number(item.pct || 0).toFixed(0)}%</span>
          <span class="font-bold text-white">${formatRupiah(item.total)}</span>
        </div>
      </div>
    `).join('');
  }

  function renderTxRowHtml(tx, showDate = false) {
    const isIncome = tx.type === 'income';
    const amtColor = isIncome ? 'text-emerald-400' : 'text-rose-400';
    const amtPrefix = isIncome ? '+' : '-';
    const subText = showDate
      ? `${escapeHtml(tx.category_label)} · ${escapeHtml(formatDateHeading(tx.tx_date))}`
      : escapeHtml(tx.category_label);

    return `
      <button type="button" onclick="dm.openEditTx(${Number(tx.id)})" class="dm-tx-row w-full py-3 px-1 flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border border-white/[0.06]" style="background:${escapeHtml(tx.category_color || '#334155')}22">
            ${escapeHtml(tx.category_emoji || '📦')}
          </div>
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold text-slate-100 truncate">${escapeHtml(tx.note || tx.category_label)}</div>
            <div class="text-[11px] text-slate-400 truncate mt-0.5">${subText}</div>
          </div>
        </div>
        <div class="text-xs sm:text-sm font-extrabold dm-num shrink-0 ${amtColor}">
          ${amtPrefix}${formatRupiah(tx.amount)}
        </div>
      </button>
    `;
  }

  function renderSummaryView() {
    const s = state.summary;
    if (!s) return;

    const expEl = document.getElementById('dm-hero-expense');
    const incEl = document.getElementById('dm-hero-income');
    const netEl = document.getElementById('dm-hero-net');
    const todayEl = document.getElementById('dm-stat-today');
    const avgEl = document.getElementById('dm-stat-avg');
    const countEl = document.getElementById('dm-chart-count');

    if (expEl) expEl.innerText = formatRupiah(s.total_expense);
    if (incEl) incEl.innerText = formatRupiah(s.total_income);
    if (netEl) {
      const net = Number(s.net_balance || 0);
      netEl.innerText = (net > 0 ? '+' : '') + formatRupiah(net);
      netEl.className = `text-sm sm:text-base font-extrabold mt-1 dm-num ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    if (todayEl) todayEl.innerText = formatRupiah(s.today_expense);
    if (avgEl) avgEl.innerText = formatRupiah(s.avg_daily_expense);
    if (countEl) countEl.innerText = `${s.tx_count || 0} transaksi`;

    // Budget bar
    const bSub = document.getElementById('dm-budget-subtitle');
    const bBar = document.getElementById('dm-budget-bar');
    const bPct = document.getElementById('dm-budget-pct');
    const bRem = document.getElementById('dm-budget-remaining');
    const limit = Number(s.monthly_budget || 0);
    if (limit > 0) {
      const pct = Number(s.budget_used_pct || 0);
      const rem = Number(s.budget_remaining || 0);
      const clampedW = Math.min(100, Math.max(0, pct));
      let barColor = 'bg-emerald-500';
      let pctColor = 'text-emerald-400';
      if (pct > 100) {
        barColor = 'bg-rose-500';
        pctColor = 'text-rose-400';
      } else if (pct >= 75) {
        barColor = 'bg-amber-400';
        pctColor = 'text-amber-300';
      }
      if (bSub) bSub.innerText = `Limit ${formatRupiah(limit)}`;
      if (bBar) {
        bBar.style.width = `${clampedW}%`;
        bBar.className = `h-full rounded-full transition-all duration-500 ${barColor}`;
      }
      if (bPct) {
        bPct.innerText = `${pct.toFixed(1)}% terpakai`;
        bPct.className = `font-bold ${pctColor}`;
      }
      if (bRem) {
        bRem.innerText = rem >= 0 ? `Sisa ${formatRupiah(rem)}` : `Melebihi ${formatRupiah(Math.abs(rem))}`;
      }
    } else {
      if (bSub) bSub.innerText = 'Belum diatur';
      if (bBar) {
        bBar.style.width = '0%';
        bBar.className = 'h-full rounded-full transition-all duration-500 bg-emerald-500';
      }
      if (bPct) {
        bPct.innerText = '0% terpakai';
        bPct.className = 'text-slate-400';
      }
      if (bRem) bRem.innerText = 'Ketuk Atur untuk pasang limit';
    }

    renderDonutChart(s.categories_breakdown || [], Number(s.total_expense || 0));

    const recentList = document.getElementById('dm-recent-list');
    if (recentList) {
      const recents = s.recent_transactions || [];
      if (recents.length === 0) {
        recentList.innerHTML = `<div class="py-6 text-center text-xs text-slate-400">Belum ada transaksi tercatat bulan ini.</div>`;
      } else {
        recentList.innerHTML = recents.map(tx => renderTxRowHtml(tx, true)).join('');
      }
    }
  }

  function renderHistoryCategoryChips() {
    const el = document.getElementById('dm-history-cat-chips');
    if (!el) return;
    let cats = [];
    if (state.filterType === 'income') {
      cats = state.categories.income || [];
    } else if (state.filterType === 'expense') {
      cats = state.categories.expense || [];
    } else {
      cats = [...(state.categories.expense || []), ...(state.categories.income || [])];
    }

    const chips = [
      `<button type="button" onclick="dm.setFilterCategory('all')" class="dm-chip ${state.filterCategory === 'all' ? 'dm-chip-active' : ''} px-3 py-1 rounded-full text-[11px] font-bold shrink-0">Semua Kategori</button>`
    ];
    for (const c of cats) {
      const active = state.filterCategory === c.id ? 'dm-chip-active' : '';
      chips.push(`<button type="button" onclick="dm.setFilterCategory('${escapeHtml(c.id)}')" class="dm-chip ${active} px-3 py-1 rounded-full text-[11px] font-bold shrink-0">${escapeHtml(c.emoji)} ${escapeHtml(c.label)}</button>`);
    }
    el.innerHTML = chips.join('');
  }

  function renderHistoryList() {
    const el = document.getElementById('dm-history-list');
    if (!el) return;
    const txs = state.transactions || [];
    if (txs.length === 0) {
      el.innerHTML = `
        <div class="dm-card p-8 text-center">
          <div class="text-3xl mb-2">🧾</div>
          <div class="text-sm font-bold text-slate-200">Tidak ada transaksi</div>
          <p class="text-xs text-slate-400 mt-1">Coba ubah filter atau tekan + Catat untuk menambah transaksi baru.</p>
        </div>
      `;
      return;
    }

    const groups = new Map();
    for (const tx of txs) {
      const d = tx.tx_date || 'Lainnya';
      if (!groups.has(d)) groups.set(d, []);
      groups.get(d).push(tx);
    }

    const htmlParts = [];
    groups.forEach((items, dateStr) => {
      let dayExpense = 0;
      let dayIncome = 0;
      for (const it of items) {
        if (it.type === 'income') dayIncome += Number(it.amount || 0);
        else dayExpense += Number(it.amount || 0);
      }
      const subBadges = [];
      if (dayExpense > 0) subBadges.push(`<span class="text-rose-400">-${formatRupiah(dayExpense)}</span>`);
      if (dayIncome > 0) subBadges.push(`<span class="text-emerald-400">+${formatRupiah(dayIncome)}</span>`);

      htmlParts.push(`
        <div class="dm-card p-4">
          <div class="flex items-center justify-between pb-2 mb-1 border-b border-white/[0.06]">
            <span class="text-xs font-extrabold text-slate-200">${escapeHtml(formatDateHeading(dateStr))}</span>
            <div class="flex items-center gap-2 text-[11px] font-bold dm-num">${subBadges.join(' · ')}</div>
          </div>
          <div class="divide-y divide-white/[0.05]">
            ${items.map(tx => renderTxRowHtml(tx, false)).join('')}
          </div>
        </div>
      `);
    });

    el.innerHTML = htmlParts.join('');
  }

  async function refreshData() {
    const labelEl = document.getElementById('dm-month-label');
    if (labelEl) labelEl.innerText = formatMonthLabel(state.currentMonth);

    try {
      const params = new URLSearchParams({ month: state.currentMonth });
      if (state.filterType !== 'all') params.set('type', state.filterType);
      if (state.filterCategory !== 'all') params.set('category', state.filterCategory);
      if (state.searchQuery.trim()) params.set('q', state.searchQuery.trim());

      const [sumRes, txRes] = await Promise.all([
        apiFetch(`/api/dompet/summary?month=${encodeURIComponent(state.currentMonth)}`),
        apiFetch(`/api/dompet/transactions?${params.toString()}`),
      ]);

      state.summary = sumRes.summary;
      state.transactions = txRes.transactions || [];
      renderSummaryView();
      renderHistoryList();
    } catch (err) {
      console.error('[ShedapDompet] refresh error:', err);
      notify('Gagal memuat data dompet', '⚠️');
    }
  }

  function renderFormCategoryGrid() {
    const grid = document.getElementById('dm-tx-category-grid');
    if (!grid) return;
    const cats = getCategoryList(state.form.type);
    if (!cats.some(c => c.id === state.form.category)) {
      state.form.category = cats[0]?.id || 'lainnya';
    }
    grid.innerHTML = cats.map(c => {
      const active = state.form.category === c.id ? 'dm-cat-item-active' : '';
      return `
        <button type="button" onclick="dm.selectFormCategory('${escapeHtml(c.id)}')" class="dm-cat-item ${active} p-2 flex flex-col items-center justify-center gap-1 text-center">
          <span class="text-lg leading-none">${escapeHtml(c.emoji)}</span>
          <span class="text-[10px] font-bold text-slate-200 leading-tight line-clamp-1">${escapeHtml(c.label.split(' ')[0])}</span>
        </button>
      `;
    }).join('');
  }

  function updateFormTypeButtons() {
    const expBtn = document.getElementById('dm-type-expense-btn');
    const incBtn = document.getElementById('dm-type-income-btn');
    if (!expBtn || !incBtn) return;

    if (state.form.type === 'expense') {
      expBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition bg-rose-500/20 text-rose-300 border border-rose-500/40';
      incBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition text-slate-400 border border-transparent';
    } else {
      incBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
      expBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition text-slate-400 border border-transparent';
    }
  }

  // ==================== SPLIT BILL ENGINE ====================
  function loadSplitFromStorage() {
    try {
      const raw = localStorage.getItem(SPLIT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.members) && parsed.members.length > 0) {
        state.split.members = parsed.members;
      }
      if (Array.isArray(parsed.items)) {
        state.split.items = parsed.items;
      }
      state.split.taxPct = Number(parsed.taxPct || 0);
      state.split.servicePct = Number(parsed.servicePct || 0);
      state.split.discount = Number(parsed.discount || 0);
      state.split.paymentInfo = String(parsed.paymentInfo || '');
      state.split.selectedAssignees = [...state.split.members];
    } catch (e) {}
  }

  function saveSplitToStorage() {
    try {
      localStorage.setItem(SPLIT_STORAGE_KEY, JSON.stringify({
        members: state.split.members,
        items: state.split.items,
        taxPct: state.split.taxPct,
        servicePct: state.split.servicePct,
        discount: state.split.discount,
        paymentInfo: state.split.paymentInfo,
      }));
    } catch (e) {}
  }

  function calculateSplitTotals() {
    const subtotals = {};
    for (const m of state.split.members) subtotals[m] = 0;

    let itemsTotal = 0;
    for (const item of state.split.items) {
      const price = Math.max(0, Number(item.price) || 0);
      const validAssignees = (item.assignees || []).filter(m => state.split.members.includes(m));
      const targets = validAssignees.length > 0 ? validAssignees : state.split.members;
      if (targets.length === 0) continue;
      itemsTotal += price;
      const share = price / targets.length;
      for (const m of targets) {
        subtotals[m] = (subtotals[m] || 0) + share;
      }
    }

    const taxPct = Math.max(0, Number(state.split.taxPct) || 0);
    const servicePct = Math.max(0, Number(state.split.servicePct) || 0);
    const discount = Math.max(0, Number(state.split.discount) || 0);

    const taxTotal = itemsTotal * (taxPct / 100);
    const serviceTotal = itemsTotal * (servicePct / 100);
    const grandTotal = Math.max(0, Math.round(itemsTotal + taxTotal + serviceTotal - discount));

    const perPerson = state.split.members.map(name => {
      const base = subtotals[name] || 0;
      const ratio = itemsTotal > 0 ? base / itemsTotal : 0;
      const extraTax = taxTotal * ratio;
      const extraSvc = serviceTotal * ratio;
      const cutDisc = discount * ratio;
      const finalAmt = Math.max(0, Math.round(base + extraTax + extraSvc - cutDisc));
      return {
        name,
        subtotal: Math.round(base),
        taxAndService: Math.round(extraTax + extraSvc),
        discountShare: Math.round(cutDisc),
        total: finalAmt,
      };
    });

    return { itemsTotal, taxTotal, serviceTotal, discount, grandTotal, perPerson };
  }

  function renderSplitBill() {
    const memberCountEl = document.getElementById('dm-split-member-count');
    const membersListEl = document.getElementById('dm-split-members-list');
    const assigneesEl = document.getElementById('dm-split-item-assignees');
    const itemsListEl = document.getElementById('dm-split-items-list');
    const grandTotalEl = document.getElementById('dm-split-grand-total');
    const resultsEl = document.getElementById('dm-split-results');

    const taxInput = document.getElementById('dm-split-tax');
    const svcInput = document.getElementById('dm-split-service');
    const discInput = document.getElementById('dm-split-discount');
    const payInput = document.getElementById('dm-split-payment-info');

    if (taxInput && document.activeElement !== taxInput) taxInput.value = state.split.taxPct;
    if (svcInput && document.activeElement !== svcInput) svcInput.value = state.split.servicePct;
    if (discInput && document.activeElement !== discInput) discInput.value = state.split.discount > 0 ? formatThousands(state.split.discount) : '0';
    if (payInput && document.activeElement !== payInput) payInput.value = state.split.paymentInfo || '';

    if (memberCountEl) memberCountEl.innerText = `${state.split.members.length} orang`;

    if (membersListEl) {
      membersListEl.innerHTML = state.split.members.map((name, idx) => `
        <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.1] text-xs font-bold text-slate-100">
          <span>👤 ${escapeHtml(name)}</span>
          ${state.split.members.length > 1 ? `<button type="button" onclick="dm.removeSplitMember(${idx})" class="text-slate-400 hover:text-rose-400 ml-0.5 leading-none">✕</button>` : ''}
        </span>
      `).join('');
    }

    // Keep selectedAssignees valid
    state.split.selectedAssignees = state.split.selectedAssignees.filter(m => state.split.members.includes(m));
    if (state.split.selectedAssignees.length === 0 && state.split.members.length > 0) {
      state.split.selectedAssignees = [...state.split.members];
    }

    if (assigneesEl) {
      assigneesEl.innerHTML = state.split.members.map(name => {
        const active = state.split.selectedAssignees.includes(name) ? 'dm-chip-active' : '';
        return `<button type="button" onclick="dm.toggleSplitAssignee('${escapeHtml(name)}')" class="dm-chip ${active} px-3 py-1 rounded-full text-[11px] font-bold">${escapeHtml(name)}</button>`;
      }).join('');
    }

    if (itemsListEl) {
      if (state.split.items.length === 0) {
        itemsListEl.innerHTML = `<div class="py-4 text-center text-xs text-slate-500">Belum ada pesanan yang dimasukkan.</div>`;
      } else {
        itemsListEl.innerHTML = state.split.items.map((item, idx) => `
          <div class="py-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-bold text-slate-100 truncate">${escapeHtml(item.name)}</div>
              <div class="text-[11px] text-slate-400 truncate mt-0.5">Untuk: ${escapeHtml((item.assignees || []).join(', '))}</div>
            </div>
            <div class="flex items-center gap-2.5 shrink-0">
              <span class="text-xs font-extrabold text-emerald-300 dm-num">${formatRupiah(item.price)}</span>
              <button type="button" onclick="dm.removeSplitItem(${idx})" class="w-6 h-6 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-[11px] font-bold">✕</button>
            </div>
          </div>
        `).join('');
      }
    }

    const calc = calculateSplitTotals();
    if (grandTotalEl) grandTotalEl.innerText = formatRupiah(calc.grandTotal);
    if (resultsEl) {
      if (calc.perPerson.length === 0) {
        resultsEl.innerHTML = '';
      } else {
        resultsEl.innerHTML = calc.perPerson.map(p => `
          <div class="flex items-center justify-between bg-white/[0.04] border border-white/[0.06] rounded-xl px-3.5 py-2.5">
            <div>
              <div class="text-xs font-extrabold text-white">${escapeHtml(p.name)}</div>
              <div class="text-[10px] text-slate-400 dm-num">Subtotal ${formatRupiah(p.subtotal)}${p.taxAndService > 0 ? ` + Pajak/Svc ${formatRupiah(p.taxAndService)}` : ''}${p.discountShare > 0 ? ` - Diskon ${formatRupiah(p.discountShare)}` : ''}</div>
            </div>
            <div class="text-sm font-black text-emerald-400 dm-num">${formatRupiah(p.total)}</div>
          </div>
        `).join('');
      }
    }
  }

  // ==================== PUBLIC CONTROLLER (window.dm) ====================
  const dm = {
    async init() {
      if (!state.initialized) {
        state.initialized = true;
        loadSplitFromStorage();
        try {
          const catRes = await apiFetch('/api/dompet/categories');
          if (catRes.expense && catRes.income) {
            state.categories = { expense: catRes.expense, income: catRes.income };
          }
        } catch (e) {}
        renderHistoryCategoryChips();
        renderSplitBill();
      }
      await refreshData();
    },

    switchTab(tab) {
      haptic('light');
      state.activeTab = tab;
      const tabs = ['summary', 'history', 'split'];
      for (const t of tabs) {
        const btn = document.getElementById(`dm-tab-${t}`);
        const view = document.getElementById(`dm-view-${t}`);
        if (btn) btn.classList.toggle('dm-tab-active', t === tab);
        if (view) view.classList.toggle('hidden', t !== tab);
      }
      const fab = document.getElementById('dm-fab-add');
      if (fab) fab.classList.toggle('hidden', tab === 'split');
    },

    shiftMonth(delta) {
      haptic('light');
      const parts = state.currentMonth.split('-').map(Number);
      const d = new Date(parts[0], parts[1] - 1 + delta, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      state.currentMonth = `${y}-${m}`;
      refreshData();
    },

    setFilterType(t) {
      haptic('light');
      state.filterType = t;
      state.filterCategory = 'all';
      document.querySelectorAll('[data-dm-type]').forEach(btn => {
        btn.classList.toggle('dm-chip-active', btn.getAttribute('data-dm-type') === t);
      });
      renderHistoryCategoryChips();
      refreshData();
    },

    setFilterCategory(catId) {
      haptic('light');
      state.filterCategory = catId;
      renderHistoryCategoryChips();
      refreshData();
    },

    onSearchChange(val) {
      state.searchQuery = val || '';
      clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(() => refreshData(), 220);
    },

    formatInputRupiah(inputEl) {
      if (!inputEl) return;
      const num = parseNumericInput(inputEl.value);
      inputEl.value = num > 0 ? formatThousands(num) : '';
    },

    openTxModal(defaultType = 'expense') {
      haptic('light');
      state.form.editId = null;
      state.form.type = defaultType;
      state.form.manualCategory = false;
      state.form.category = defaultType === 'income' ? 'gaji' : 'makan';

      const titleEl = document.getElementById('dm-tx-modal-title');
      const amtEl = document.getElementById('dm-tx-amount');
      const noteEl = document.getElementById('dm-tx-note');
      const dateEl = document.getElementById('dm-tx-date');
      const delBtn = document.getElementById('dm-tx-delete-btn');
      const modal = document.getElementById('dm-tx-modal');

      if (titleEl) titleEl.innerText = 'Catat Transaksi';
      if (amtEl) amtEl.value = '';
      if (noteEl) noteEl.value = '';
      if (dateEl) dateEl.value = getLocalTodayStr();
      if (delBtn) delBtn.classList.add('hidden');

      updateFormTypeButtons();
      renderFormCategoryGrid();

      if (modal) modal.classList.remove('hidden');
      setTimeout(() => { if (amtEl) amtEl.focus(); }, 80);
    },

    openEditTx(txId) {
      const tx = (state.transactions || []).find(t => Number(t.id) === Number(txId))
        || (state.summary?.recent_transactions || []).find(t => Number(t.id) === Number(txId));
      if (!tx) return;

      haptic('light');
      state.form.editId = Number(tx.id);
      state.form.type = tx.type || 'expense';
      state.form.category = tx.category || 'lainnya';
      state.form.manualCategory = true;

      const titleEl = document.getElementById('dm-tx-modal-title');
      const amtEl = document.getElementById('dm-tx-amount');
      const noteEl = document.getElementById('dm-tx-note');
      const dateEl = document.getElementById('dm-tx-date');
      const delBtn = document.getElementById('dm-tx-delete-btn');
      const modal = document.getElementById('dm-tx-modal');

      if (titleEl) titleEl.innerText = 'Edit Transaksi';
      if (amtEl) amtEl.value = formatThousands(tx.amount);
      if (noteEl) noteEl.value = tx.note || '';
      if (dateEl) dateEl.value = tx.tx_date || getLocalTodayStr();
      if (delBtn) delBtn.classList.remove('hidden');

      updateFormTypeButtons();
      renderFormCategoryGrid();
      if (modal) modal.classList.remove('hidden');
    },

    closeTxModal() {
      const modal = document.getElementById('dm-tx-modal');
      if (modal) modal.classList.add('hidden');
    },

    setFormType(type) {
      haptic('light');
      state.form.type = type;
      state.form.manualCategory = false;
      const noteVal = document.getElementById('dm-tx-note')?.value || '';
      state.form.category = detectCategoryClient(noteVal, type);
      updateFormTypeButtons();
      renderFormCategoryGrid();
    },

    selectFormCategory(catId) {
      haptic('light');
      state.form.category = catId;
      state.form.manualCategory = true;
      renderFormCategoryGrid();
    },

    onNoteInput(val) {
      if (state.form.manualCategory) return;
      const detected = detectCategoryClient(val, state.form.type);
      if (detected !== state.form.category) {
        state.form.category = detected;
        renderFormCategoryGrid();
      }
    },

    addQuickAmount(delta) {
      haptic('light');
      const amtEl = document.getElementById('dm-tx-amount');
      if (!amtEl) return;
      const cur = parseNumericInput(amtEl.value);
      amtEl.value = formatThousands(cur + delta);
    },

    clearQuickAmount() {
      haptic('light');
      const amtEl = document.getElementById('dm-tx-amount');
      if (amtEl) amtEl.value = '';
    },

    async saveTx() {
      const amtEl = document.getElementById('dm-tx-amount');
      const noteEl = document.getElementById('dm-tx-note');
      const dateEl = document.getElementById('dm-tx-date');
      const saveBtn = document.getElementById('dm-tx-save-btn');

      const amount = parseNumericInput(amtEl?.value);
      if (amount <= 0) {
        notify('Masukkan nominal lebih dari Rp 0', '⚠️');
        return;
      }

      const txDate = dateEl?.value || getLocalTodayStr();
      const payload = {
        type: state.form.type,
        amount,
        category: state.form.category,
        note: (noteEl?.value || '').trim(),
        tx_date: txDate,
      };

      if (saveBtn) saveBtn.disabled = true;
      try {
        if (state.form.editId) {
          await apiFetch(`/api/dompet/transactions/${state.form.editId}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
          });
          notify('Transaksi diperbarui', '✅');
        } else {
          await apiFetch('/api/dompet/transactions', {
            method: 'POST',
            body: JSON.stringify(payload),
          });
          notify('Transaksi berhasil dicatat!', '💸');
        }
        haptic('medium');
        dm.closeTxModal();
        // Jika tanggal yang diinput berada di bulan berbeda, tetap pindah bulan agar langsung terlihat
        if (txDate.slice(0, 7) !== state.currentMonth) {
          state.currentMonth = txDate.slice(0, 7);
        }
        await refreshData();
      } catch (err) {
        notify(`Gagal menyimpan: ${err.message}`, '❌');
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    },

    async deleteCurrentTx() {
      if (!state.form.editId) return;
      try {
        await apiFetch(`/api/dompet/transactions/${state.form.editId}`, { method: 'DELETE' });
        haptic('medium');
        notify('Transaksi dihapus', '🗑️');
        dm.closeTxModal();
        await refreshData();
      } catch (err) {
        notify(`Gagal menghapus: ${err.message}`, '❌');
      }
    },

    openBudgetModal() {
      haptic('light');
      const input = document.getElementById('dm-budget-input');
      const modal = document.getElementById('dm-budget-modal');
      const curLimit = Number(state.summary?.monthly_budget || 0);
      if (input) input.value = curLimit > 0 ? formatThousands(curLimit) : '';
      if (modal) modal.classList.remove('hidden');
    },

    closeBudgetModal() {
      const modal = document.getElementById('dm-budget-modal');
      if (modal) modal.classList.add('hidden');
    },

    setBudgetPreset(val) {
      haptic('light');
      const input = document.getElementById('dm-budget-input');
      if (input) input.value = val > 0 ? formatThousands(val) : '';
    },

    async saveBudget() {
      const input = document.getElementById('dm-budget-input');
      const limitVal = parseNumericInput(input?.value);
      try {
        await apiFetch('/api/dompet/budget', {
          method: 'POST',
          body: JSON.stringify({ month: state.currentMonth, monthly_limit: limitVal }),
        });
        haptic('medium');
        notify(limitVal > 0 ? `Budget diset ${formatRupiah(limitVal)}` : 'Budget dinonaktifkan', '🎯');
        dm.closeBudgetModal();
        await refreshData();
      } catch (err) {
        notify(`Gagal simpan budget: ${err.message}`, '❌');
      }
    },

    exportCsv() {
      haptic('light');
      const uid = encodeURIComponent(getUserId());
      const month = encodeURIComponent(state.currentMonth);
      const url = `/api/dompet/export?user_id=${uid}&month=${month}`;
      window.open(url, '_blank');
      notify('Mengunduh laporan CSV...', '📥');
    },

    async exportToTelegram() {
      haptic('light');
      try {
        await apiFetch('/api/dompet/export-telegram', {
          method: 'POST',
          body: JSON.stringify({ month: state.currentMonth }),
        });
        haptic('medium');
        notify('Laporan CSV dikirim ke chat Telegram!', '✈️');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram', '⚠️');
      }
    },

    // ---- SPLIT BILL ACTIONS ----
    addSplitMember() {
      const inp = document.getElementById('dm-split-member-input');
      const name = (inp?.value || '').trim();
      if (!name) return;
      if (state.split.members.includes(name)) {
        notify('Nama peserta sudah ada', '⚠️');
        return;
      }
      state.split.members.push(name);
      state.split.selectedAssignees.push(name);
      if (inp) inp.value = '';
      haptic('light');
      saveSplitToStorage();
      renderSplitBill();
    },

    removeSplitMember(idx) {
      if (state.split.members.length <= 1) return;
      const removed = state.split.members[idx];
      state.split.members.splice(idx, 1);
      state.split.selectedAssignees = state.split.selectedAssignees.filter(m => m !== removed);
      for (const item of state.split.items) {
        item.assignees = (item.assignees || []).filter(m => m !== removed);
        if (item.assignees.length === 0) item.assignees = [...state.split.members];
      }
      haptic('light');
      saveSplitToStorage();
      renderSplitBill();
    },

    toggleSplitAssignee(name) {
      haptic('light');
      const exists = state.split.selectedAssignees.includes(name);
      if (exists) {
        if (state.split.selectedAssignees.length > 1) {
          state.split.selectedAssignees = state.split.selectedAssignees.filter(m => m !== name);
        }
      } else {
        state.split.selectedAssignees.push(name);
      }
      renderSplitBill();
    },

    toggleAllSplitAssignees() {
      haptic('light');
      state.split.selectedAssignees = [...state.split.members];
      renderSplitBill();
    },

    addSplitItem() {
      const nameEl = document.getElementById('dm-split-item-name');
      const priceEl = document.getElementById('dm-split-item-price');
      const name = (nameEl?.value || '').trim();
      const price = parseNumericInput(priceEl?.value);
      if (!name) {
        notify('Isi nama menu atau item dulu', '⚠️');
        return;
      }
      if (price <= 0) {
        notify('Isi harga item lebih dari Rp 0', '⚠️');
        return;
      }
      const assignees = state.split.selectedAssignees.length > 0
        ? [...state.split.selectedAssignees]
        : [...state.split.members];

      state.split.items.push({ name, price, assignees });
      if (nameEl) nameEl.value = '';
      if (priceEl) priceEl.value = '';
      haptic('medium');
      saveSplitToStorage();
      renderSplitBill();
    },

    removeSplitItem(idx) {
      state.split.items.splice(idx, 1);
      haptic('light');
      saveSplitToStorage();
      renderSplitBill();
    },

    updateSplitMeta() {
      state.split.taxPct = parseFloat(document.getElementById('dm-split-tax')?.value || '0') || 0;
      state.split.servicePct = parseFloat(document.getElementById('dm-split-service')?.value || '0') || 0;
      state.split.discount = parseNumericInput(document.getElementById('dm-split-discount')?.value || '0');
      state.split.paymentInfo = (document.getElementById('dm-split-payment-info')?.value || '').trim();
      saveSplitToStorage();
      renderSplitBill();
    },

    resetSplitBill() {
      haptic('medium');
      state.split.items = [];
      state.split.taxPct = 0;
      state.split.servicePct = 0;
      state.split.discount = 0;
      saveSplitToStorage();
      renderSplitBill();
      notify('Daftar split bill direset', '🔄');
    },

    async copySplitSummary() {
      const calc = calculateSplitTotals();
      if (state.split.items.length === 0) {
        notify('Tambahkan minimal 1 item dulu', '⚠️');
        return;
      }
      const lines = ['🧾 *RINCIAN SPLIT BILL*', '━━━━━━━━━━━━━━━━━━'];
      for (const it of state.split.items) {
        lines.push(`• ${it.name}: ${formatRupiah(it.price)} (${it.assignees.join(', ')})`);
      }
      if (calc.taxTotal > 0 || calc.serviceTotal > 0 || calc.discount > 0) {
        lines.push('──────────────────');
        if (calc.taxTotal > 0) lines.push(`Pajak (${state.split.taxPct}%): ${formatRupiah(calc.taxTotal)}`);
        if (calc.serviceTotal > 0) lines.push(`Service (${state.split.servicePct}%): ${formatRupiah(calc.serviceTotal)}`);
        if (calc.discount > 0) lines.push(`Diskon: -${formatRupiah(calc.discount)}`);
      }
      lines.push(`*Total Tagihan: ${formatRupiah(calc.grandTotal)}*`, '');
      lines.push('💸 *Patungan Per Orang:*');
      for (const p of calc.perPerson) {
        lines.push(`• ${p.name}: *${formatRupiah(p.total)}*`);
      }
      if (state.split.paymentInfo) {
        lines.push('', `🏦 Transfer ke: ${state.split.paymentInfo}`);
      }
      const text = lines.join('\n');

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          throw new Error('Clipboard unavailable');
        }
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta);
      }

      haptic('medium');
      notify('Rincian patungan disalin!', '📋');
    }
  };

  window.dm = dm;
  window.dmInitApp = function () {
    dm.init();
  };
})();
