/**
 * SHEDAPDOMPET — Flagship Finance Tracker & Split Bill Studio
 * Porcelain Light Theme · Strict Semantic Colors · Bespoke Vector Icons · Isolated IIFE
 */
(function () {
  'use strict';

  const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const DEFAULT_CATEGORIES = {
    expense: [
      { id: 'makan', label: 'Makan & Minum', color: '#F97316', keywords: ['makan', 'nasi', 'ayam', 'bakso', 'mie', 'warteg', 'soto', 'sate', 'geprek', 'gofood', 'grabfood'] },
      { id: 'kopi', label: 'Kopi & Jajan', color: '#D97706', keywords: ['kopi', 'coffee', 'cafe', 'boba', 'teh', 'jajan', 'snack', 'roti', 'indomaret', 'alfamart', 'kenangan', 'fore'] },
      { id: 'transport', label: 'Transportasi', color: '#2563EB', keywords: ['bensin', 'pertalite', 'pertamax', 'ojol', 'gojek', 'grab', 'maxim', 'parkir', 'tol', 'krl', 'mrt', 'bus'] },
      { id: 'belanja', label: 'Belanja', color: '#DB2777', keywords: ['belanja', 'shopee', 'tokped', 'tokopedia', 'lazada', 'baju', 'sepatu', 'skincare', 'supermarket', 'pasar'] },
      { id: 'tagihan', label: 'Tagihan & Pulsa', color: '#7C3AED', keywords: ['listrik', 'pln', 'token', 'wifi', 'internet', 'pulsa', 'kuota', 'air', 'pdam', 'kos', 'bpjs', 'tagihan'] },
      { id: 'hiburan', label: 'Hiburan', color: '#0891B2', keywords: ['nonton', 'bioskop', 'game', 'topup', 'steam', 'karaoke', 'nongkrong', 'liburan', 'tiket'] },
      { id: 'kesehatan', label: 'Kesehatan', color: '#DC2626', keywords: ['obat', 'apotek', 'dokter', 'klinik', 'rs', 'vitamin', 'gym', 'olahraga'] },
      { id: 'lainnya', label: 'Lainnya', color: '#475569', keywords: [] }
    ],
    income: [
      { id: 'gaji', label: 'Gaji', color: '#059669', keywords: ['gaji', 'salary', 'upah', 'bulanan'] },
      { id: 'freelance', label: 'Freelance / Proyek', color: '#0D9488', keywords: ['freelance', 'proyek', 'project', 'jasa', 'klien', 'desain', 'coding', 'jualan'] },
      { id: 'bonus', label: 'Bonus / THR', color: '#16A34A', keywords: ['bonus', 'thr', 'komisi', 'insentif', 'cashback'] },
      { id: 'hadiah', label: 'Transfer / Hadiah', color: '#10B981', keywords: ['hadiah', 'dikasih', 'transfer', 'kiriman', 'ortu', 'refund', 'patungan'] },
      { id: 'lainnya_masuk', label: 'Pemasukan Lain', color: '#047857', keywords: [] }
    ]
  };

  const DEFAULT_QUICK_NOTES = {
    expense: ['Makan siang', 'Kopi', 'Bensin', 'Parkir', 'Belanja'],
    income: ['Gaji bulanan', 'Freelance', 'Bonus', 'Transfer masuk']
  };

  // Bespoke 24x24 Duotone Vector Icons (soft translucent fill + crisp 1.9px strokes)
  const CATEGORY_ICON_PATHS = {
    makan: '<path d="M18 2c-1.7 0-3 1.5-3 4v6h3v10h2V2h-2Z" fill="currentColor" fill-opacity="0.18"/><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3v7"/>',
    kopi: '<path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8Z" fill="currentColor" fill-opacity="0.18"/><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
    transport: '<circle cx="6.5" cy="17.5" r="3" fill="currentColor" fill-opacity="0.18"/><circle cx="18.5" cy="17.5" r="3" fill="currentColor" fill-opacity="0.18"/><circle cx="6.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M9.5 17.5h4.5l2.5-7H13l-2-4H7"/><path d="M16 6h3.5"/>',
    belanja: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Z" fill="currentColor" fill-opacity="0.16"/><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    tagihan: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" fill-opacity="0.18"/><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    hiburan: '<rect x="2" y="6" width="20" height="12" rx="4" fill="currentColor" fill-opacity="0.18"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="15" y1="13" x2="15.01" y2="13"/><line x1="18" y1="11" x2="18.01" y2="11"/><rect x="2" y="6" width="20" height="12" rx="4"/>',
    kesehatan: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" fill="currentColor" fill-opacity="0.18"/><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 8v5"/><path d="M9.5 10.5h5"/>',
    lainnya: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" fill="currentColor" fill-opacity="0.16"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    gaji: '<rect x="2" y="7" width="20" height="14" rx="2" fill="currentColor" fill-opacity="0.18"/><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    freelance: '<rect x="3" y="4" width="18" height="12" rx="2" fill="currentColor" fill-opacity="0.18"/><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/><path d="m9 9-2 2 2 2"/><path d="m15 9 2 2-2 2"/>',
    bonus: '<rect x="3" y="8" width="18" height="4" rx="1" fill="currentColor" fill-opacity="0.18"/><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    hadiah: '<circle cx="12" cy="12" r="8" fill="currentColor" fill-opacity="0.12"/><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    lainnya_masuk: '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.18"/><circle cx="12" cy="12" r="9"/><path d="M12 8v8"/><path d="M8 12h8"/>'
  };

  const AVATAR_PALETTES = [
    { bg: '#DBEAFE', text: '#1D4ED8' },
    { bg: '#E0E7FF', text: '#4338CA' },
    { bg: '#FEF3C7', text: '#B45309' },
    { bg: '#FCE7F3', text: '#BE185D' },
    { bg: '#EDE9FE', text: '#6D28D9' },
    { bg: '#CFFAFE', text: '#0E7490' },
  ];

  const SPLIT_STORAGE_KEY = 'shedap_dompet_split_v1';
  const PRIVACY_STORAGE_KEY = 'shedap_dompet_privacy';

  function getCategoryIconSvg(catId, cls = 'w-5 h-5') {
    const inner = CATEGORY_ICON_PATHS[catId] || CATEGORY_ICON_PATHS.lainnya;
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  }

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

  function formatPlainThousands(amount) {
    const val = Math.abs(Math.round(Number(amount) || 0));
    return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatCompactRupiah(amount) {
    const val = Math.abs(Math.round(Number(amount) || 0));
    if (val >= 1_000_000_000) {
      return `Rp ${(val / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
    }
    if (val >= 1_000_000) {
      const jt = (val / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return `Rp ${jt} jt`;
    }
    if (val >= 100_000) {
      const rb = Math.round(val / 1_000);
      return `Rp ${rb} rb`;
    }
    return formatRupiah(amount);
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

  function notify(msg, icon = '', format = '') {
    if (typeof showToast === 'function') {
      showToast(msg, icon, 3000, '', format);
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
    privacyMode: localStorage.getItem(PRIVACY_STORAGE_KEY) === '1',
    categories: DEFAULT_CATEGORIES,
    summary: null,
    transactions: [],
    filterType: 'all',
    filterCategory: 'all',
    searchQuery: '',
    searchTimer: null,
    quickNotesList: [],
    monthTransactions: [],
    monthTransactionsMonth: '',
    refreshSeq: 0,
    weeklyDays: [],
    weeklySelectedIdx: 6,
    txModalCloseTimer: null,
    budgetModalCloseTimer: null,
    deleteConfirmCloseTimer: null,
    form: {
      editId: null,
      type: 'expense',
      category: 'makan',
      manualCategory: false,
      confirmDelete: false,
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

  function displayRupiah(amount, opts = {}) {
    if (state.privacyMode) {
      return 'Rp ••••••';
    }
    if (opts.compact) {
      return formatCompactRupiah(amount);
    }
    return formatRupiah(amount);
  }

  function updatePrivacyButtonUI() {
    const btn = document.getElementById('dm-privacy-btn');
    if (!btn) return;
    if (state.privacyMode) {
      btn.className = 'dm-press w-6 h-6 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center';
      btn.innerHTML = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;
    } else {
      btn.className = 'dm-press w-6 h-6 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-500 flex items-center justify-center';
      btn.innerHTML = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`;
    }
  }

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
    const method = (options.method || 'GET').toUpperCase();
    const cacheBust = method === 'GET' ? `&_t=${Date.now()}` : '';
    const url = `${path}${sep}user_id=${encodeURIComponent(uid)}${cacheBust}`;
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const fetchOpts = Object.assign({}, options, { headers });
    if (method === 'GET') {
      fetchOpts.cache = 'no-store';
    }
    const resp = await fetch(url, fetchOpts);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.status === 'error') {
      throw new Error(data.error || `HTTP ${resp.status}`);
    }
    return data;
  }

  function getMonthCacheKey(month) {
    return `shedap_dompet_cache_v1_${getUserId()}_${month}`;
  }

  function saveMonthCache(month, summary, monthTxs) {
    try {
      localStorage.setItem(getMonthCacheKey(month), JSON.stringify({
        summary,
        transactions: monthTxs,
        ts: Date.now(),
      }));
    } catch (e) {}
  }

  function loadMonthCache(month) {
    try {
      const raw = localStorage.getItem(getMonthCacheKey(month));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.summary && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    } catch (e) {}
    return null;
  }

  function findCategoryMetaClient(catId, type) {
    const list = getCategoryList(type);
    const found = list.find(c => c.id === catId);
    if (found) return found;
    return list[list.length - 1] || { id: catId || 'lainnya', label: 'Lainnya', color: '#475569' };
  }

  function applyLocalFilters() {
    const q = (state.searchQuery || '').trim().toLowerCase();
    const list = (state.monthTransactions || []).filter(tx => {
      if (state.filterType !== 'all' && tx.type !== state.filterType) return false;
      if (state.filterCategory !== 'all' && tx.category !== state.filterCategory) return false;
      if (q) {
        const hay = `${tx.note || ''} ${tx.category || ''} ${tx.category_label || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      if (a.tx_date !== b.tx_date) return a.tx_date < b.tx_date ? 1 : -1;
      return Number(b.id) - Number(a.id);
    });
    state.transactions = list;
  }

  function recomputeLocalSummary() {
    const month = state.currentMonth;
    const todayStr = getLocalTodayStr();
    const curMonthStr = getLocalMonthStr();
    const txs = [...(state.monthTransactions || [])].sort((a, b) => {
      if (a.tx_date !== b.tx_date) return a.tx_date < b.tx_date ? 1 : -1;
      return Number(b.id) - Number(a.id);
    });

    let totalExpense = 0;
    let totalIncome = 0;
    let todayExpense = 0;
    let todayIncome = 0;
    const catTotals = {};

    for (const tx of txs) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'expense') {
        totalExpense += amt;
        if (tx.tx_date === todayStr) todayExpense += amt;
        const cid = tx.category || 'lainnya';
        if (!catTotals[cid]) {
          const meta = findCategoryMetaClient(cid, 'expense');
          catTotals[cid] = {
            id: cid,
            label: tx.category_label || meta.label,
            color: tx.category_color || meta.color,
            total: 0,
            count: 0,
          };
        }
        catTotals[cid].total += amt;
        catTotals[cid].count += 1;
      } else {
        totalIncome += amt;
        if (tx.tx_date === todayStr) todayIncome += amt;
      }
    }

    let elapsedDays = 1;
    if (month === curMonthStr) {
      elapsedDays = Math.max(1, new Date().getDate());
    } else {
      const parts = month.split('-').map(Number);
      elapsedDays = Math.max(1, new Date(parts[0], parts[1], 0).getDate());
    }
    const avgDailyExpense = totalExpense > 0 ? Math.round(totalExpense / elapsedDays) : 0;

    const monthlyBudget = Number(state.summary?.monthly_budget || 0);
    const budgetUsedPct = monthlyBudget > 0 ? Math.round((totalExpense / monthlyBudget) * 1000) / 10 : 0;
    const budgetRemaining = monthlyBudget > 0 ? (monthlyBudget - totalExpense) : 0;

    const breakdown = Object.values(catTotals).sort((a, b) => b.total - a.total);
    for (const item of breakdown) {
      item.pct = totalExpense > 0 ? Math.round((item.total / totalExpense) * 1000) / 10 : 0;
    }

    state.summary = {
      month,
      today: todayStr,
      total_expense: totalExpense,
      total_income: totalIncome,
      net_balance: totalIncome - totalExpense,
      today_expense: todayExpense,
      today_income: todayIncome,
      avg_daily_expense: avgDailyExpense,
      tx_count: txs.length,
      monthly_budget: monthlyBudget,
      budget_used_pct: budgetUsedPct,
      budget_remaining: budgetRemaining,
      categories_breakdown: breakdown,
      recent_transactions: txs.slice(0, 5),
    };
  }

  function renderAllViews() {
    applyLocalFilters();
    renderSummaryView();
    renderWeeklyChart();
    renderHistoryList();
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

  function updateMonthHeaderUI() {
    const labelEl = document.getElementById('dm-month-label');
    const dotEl = document.getElementById('dm-month-dot');
    if (labelEl) labelEl.innerText = formatMonthLabel(state.currentMonth);
    if (dotEl) {
      dotEl.classList.toggle('hidden', state.currentMonth === getLocalMonthStr());
    }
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

    centerEl.innerText = displayRupiah(totalExpense, { compact: true });

    const cx = 80;
    const cy = 80;
    const r = 58;
    const circumference = 2 * Math.PI * r;
    const gap = breakdown.length > 1 ? 6 : 0;

    let circlesHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EEF2F6" stroke-width="17"></circle>`;
    let offset = 0;

    for (const item of breakdown) {
      const ratio = item.total / totalExpense;
      const segLen = Math.max(0, ratio * circumference - gap);
      circlesHtml += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${escapeHtml(item.color)}" stroke-width="17" stroke-linecap="round" stroke-dasharray="${segLen.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"></circle>`;
      offset += ratio * circumference;
    }
    svg.innerHTML = circlesHtml;

    legend.innerHTML = breakdown.map(item => {
      const pct = Math.min(100, Math.max(0, Number(item.pct || 0)));
      return `
        <button type="button" onclick="dm.filterByCategoryFromSummary('${escapeHtml(item.id)}')" class="dm-press w-full hover:bg-slate-50 rounded-xl px-2 py-1.5 text-left space-y-1">
          <div class="flex items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <span class="dm-icon-tile w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style="background:${escapeHtml(item.color)}1A;color:${escapeHtml(item.color)};border:1px solid ${escapeHtml(item.color)}28">
                ${getCategoryIconSvg(item.id, 'w-3.5 h-3.5')}
              </span>
              <span class="text-slate-700 font-bold truncate">${escapeHtml(item.label)}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0 dm-num">
              <span class="text-[11px] font-semibold text-slate-400">${pct.toFixed(0)}%</span>
              <span class="font-extrabold text-slate-900">${displayRupiah(item.total)}</span>
            </div>
          </div>
          <div class="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width:${pct.toFixed(1)}%;background:${escapeHtml(item.color)}"></div>
          </div>
        </button>
      `;
    }).join('');
  }

  function renderTxRowHtml(tx, showDate = false) {
    const isIncome = tx.type === 'income';
    const amtColor = isIncome ? 'text-emerald-600' : 'text-rose-600';
    const amtPrefix = isIncome ? '+' : '-';
    const catColor = tx.category_color || '#475569';
    const subText = showDate
      ? `${escapeHtml(tx.category_label)} · ${escapeHtml(formatDateHeading(tx.tx_date))}`
      : escapeHtml(tx.category_label);

    return `
      <button type="button" onclick="dm.openEditTx(${Number(tx.id)})" class="dm-tx-row w-full py-3 px-1.5 flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3 min-w-0">
          <div class="dm-icon-tile w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style="background:${escapeHtml(catColor)}16;color:${escapeHtml(catColor)};border:1px solid ${escapeHtml(catColor)}2C">
            ${getCategoryIconSvg(tx.category, 'w-5 h-5')}
          </div>
          <div class="min-w-0">
            <div class="text-xs sm:text-sm font-bold text-slate-900 truncate">${escapeHtml(tx.note || tx.category_label)}</div>
            <div class="text-[11px] font-medium text-slate-500 truncate mt-0.5">${subText}</div>
          </div>
        </div>
        <div class="text-xs sm:text-sm font-extrabold dm-num shrink-0 ${amtColor}">
          ${state.privacyMode ? 'Rp ••••••' : `${amtPrefix}${formatRupiah(tx.amount)}`}
        </div>
      </button>
    `;
  }

  function renderSummaryView() {
    const s = state.summary;
    if (!s) return;

    updatePrivacyButtonUI();

    const expEl = document.getElementById('dm-hero-expense');
    const incEl = document.getElementById('dm-hero-income');
    const netEl = document.getElementById('dm-hero-net');
    const badgeEl = document.getElementById('dm-hero-status-badge');
    const incRatioEl = document.getElementById('dm-cashflow-ratio-income');
    const expRatioEl = document.getElementById('dm-cashflow-ratio-expense');
    const todayEl = document.getElementById('dm-stat-today');
    const avgEl = document.getElementById('dm-stat-avg');
    const countEl = document.getElementById('dm-chart-count');

    const totalExp = Number(s.total_expense || 0);
    const totalInc = Number(s.total_income || 0);
    const net = Number(s.net_balance || 0);

    if (expEl) expEl.innerText = displayRupiah(totalExp);
    if (incEl) incEl.innerText = displayRupiah(totalInc);

    if (netEl) {
      if (state.privacyMode) {
        netEl.innerHTML = `<span class="text-lg font-bold opacity-55 mr-1">Rp</span><span>••••••</span>`;
        netEl.className = 'text-[28px] sm:text-[32px] font-black mt-1 dm-num tracking-tight leading-none text-slate-900';
      } else {
        const sign = net > 0 ? '+' : (net < 0 ? '-' : '');
        netEl.innerHTML = `<span class="text-lg font-bold opacity-55 mr-1">${sign}Rp</span><span>${formatPlainThousands(net)}</span>`;
        if (net > 0) {
          netEl.className = 'text-[28px] sm:text-[32px] font-black mt-1 dm-num tracking-tight leading-none text-emerald-600';
        } else if (net < 0) {
          netEl.className = 'text-[28px] sm:text-[32px] font-black mt-1 dm-num tracking-tight leading-none text-rose-600';
        } else {
          netEl.className = 'text-[28px] sm:text-[32px] font-black mt-1 dm-num tracking-tight leading-none text-slate-900';
        }
      }
      if (badgeEl) {
        if (net > 0) {
          badgeEl.innerText = 'Surplus';
          badgeEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold border bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0';
        } else if (net < 0) {
          badgeEl.innerText = 'Defisit';
          badgeEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold border bg-rose-50 text-rose-700 border-rose-200 shrink-0';
        } else {
          badgeEl.innerText = 'Seimbang';
          badgeEl.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold border bg-slate-100 text-slate-600 border-slate-200 shrink-0';
        }
      }
    }

    // Cashflow ratio bar & percentage labels
    const ratioLblEl = document.getElementById('dm-cashflow-ratio-labels');
    if (incRatioEl && expRatioEl) {
      const flowSum = totalInc + totalExp;
      if (flowSum > 0) {
        const incPct = (totalInc / flowSum) * 100;
        const expPct = 100 - incPct;
        incRatioEl.style.width = `${incPct.toFixed(1)}%`;
        expRatioEl.style.width = `${expPct.toFixed(1)}%`;
        if (ratioLblEl) {
          ratioLblEl.innerHTML = `<span class="text-emerald-700">Masuk ${Math.round(incPct)}%</span><span class="text-rose-600">Keluar ${Math.round(expPct)}%</span>`;
          ratioLblEl.classList.remove('hidden');
        }
      } else {
        incRatioEl.style.width = '0%';
        expRatioEl.style.width = '0%';
        if (ratioLblEl) ratioLblEl.classList.add('hidden');
      }
    }

    if (todayEl) todayEl.innerText = displayRupiah(s.today_expense);
    if (avgEl) avgEl.innerText = displayRupiah(s.avg_daily_expense);
    if (countEl) countEl.innerText = `${s.tx_count || 0} transaksi`;

    // Budget bar + smart daily safe allowance
    const bSub = document.getElementById('dm-budget-subtitle');
    const bBar = document.getElementById('dm-budget-bar');
    const bPct = document.getElementById('dm-budget-pct');
    const bRem = document.getElementById('dm-budget-remaining');
    const bTip = document.getElementById('dm-budget-daily-tip');
    const limit = Number(s.monthly_budget || 0);

    if (limit > 0) {
      const pct = Number(s.budget_used_pct || 0);
      const rem = Number(s.budget_remaining || 0);
      const clampedW = Math.min(100, Math.max(0, pct));
      let barColor = 'bg-emerald-500';
      let pctColor = 'text-emerald-600';
      if (pct > 100) {
        barColor = 'bg-rose-500';
        pctColor = 'text-rose-600';
      } else if (pct >= 75) {
        barColor = 'bg-amber-500';
        pctColor = 'text-amber-600';
      }
      if (bSub) bSub.innerText = `Limit ${displayRupiah(limit)}`;
      if (bBar) {
        bBar.style.width = `${clampedW}%`;
        bBar.className = `h-full rounded-full transition-[width] duration-500 ${barColor}`;
      }
      if (bPct) {
        bPct.innerText = `${pct.toFixed(1)}% terpakai`;
        bPct.className = `font-extrabold ${pctColor}`;
      }
      if (bRem) {
        bRem.innerText = rem >= 0 ? `Sisa ${displayRupiah(rem)}` : `Melebihi ${displayRupiah(Math.abs(rem))}`;
        bRem.className = rem >= 0 ? 'font-semibold text-slate-600' : 'font-extrabold text-rose-600';
      }

      if (bTip) {
        const isCurrentMonth = state.currentMonth === getLocalMonthStr();
        if (isCurrentMonth && rem > 0) {
          const now = new Date();
          const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
          const remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
          const safeDaily = Math.floor(rem / remainingDays);
          bTip.innerText = `Aman belanja ~${displayRupiah(safeDaily)}/hari untuk ${remainingDays} hari tersisa`;
          bTip.className = 'px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-200/70 text-[11px] font-bold text-blue-800 dm-num';
          bTip.classList.remove('hidden');
        } else if (rem < 0) {
          bTip.innerText = `Pengeluaran bulan ini melebihi target sebesar ${displayRupiah(Math.abs(rem))}`;
          bTip.className = 'px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700 dm-num';
          bTip.classList.remove('hidden');
        } else {
          bTip.classList.add('hidden');
        }
      }
    } else {
      if (bSub) bSub.innerText = 'Belum diatur';
      if (bBar) {
        bBar.style.width = '0%';
        bBar.className = 'h-full rounded-full transition-[width] duration-500 bg-emerald-500';
      }
      if (bPct) {
        bPct.innerText = '0% terpakai';
        bPct.className = 'text-slate-500';
      }
      if (bRem) {
        bRem.innerText = 'Ketuk Atur untuk pasang limit';
        bRem.className = 'text-slate-500';
      }
      if (bTip) bTip.classList.add('hidden');
    }

    renderDonutChart(s.categories_breakdown || [], totalExp);

    const recentList = document.getElementById('dm-recent-list');
    if (recentList) {
      const recents = s.recent_transactions || [];
      if (recents.length === 0) {
        recentList.innerHTML = `<div class="py-6 text-center text-xs font-medium text-slate-400">Belum ada transaksi tercatat bulan ini.</div>`;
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
      `<button type="button" onclick="dm.setFilterCategory('all')" class="dm-chip ${state.filterCategory === 'all' ? 'dm-chip-active' : ''} px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0">Semua Kategori</button>`
    ];
    for (const c of cats) {
      const active = state.filterCategory === c.id ? 'dm-chip-active' : '';
      chips.push(`
        <button type="button" onclick="dm.setFilterCategory('${escapeHtml(c.id)}')" class="dm-chip ${active} px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 inline-flex items-center gap-1.5">
          <span style="color:${escapeHtml(c.color || '#475569')}">${getCategoryIconSvg(c.id, 'w-3.5 h-3.5')}</span>
          <span>${escapeHtml(c.label)}</span>
        </button>
      `);
    }
    el.innerHTML = chips.join('');
  }

  function renderHistoryList() {
    const el = document.getElementById('dm-history-list');
    const metaEl = document.getElementById('dm-history-meta');
    if (!el) return;
    const txs = state.transactions || [];

    if (metaEl) {
      if (txs.length > 0) {
        let sumExp = 0;
        let sumInc = 0;
        for (const t of txs) {
          if (t.type === 'income') sumInc += Number(t.amount || 0);
          else sumExp += Number(t.amount || 0);
        }
        const parts = [];
        if (sumExp > 0) parts.push(`<span class="text-rose-600">-${displayRupiah(sumExp)}</span>`);
        if (sumInc > 0) parts.push(`<span class="text-emerald-600">+${displayRupiah(sumInc)}</span>`);
        metaEl.innerHTML = `<span>Menampilkan ${txs.length} transaksi</span><div class="flex items-center gap-2">${parts.join(' · ')}</div>`;
        metaEl.classList.remove('hidden');
      } else {
        metaEl.classList.add('hidden');
      }
    }

    if (txs.length === 0) {
      el.innerHTML = `
        <div class="dm-card p-8 text-center">
          <div class="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 2v20l3-2 2.5 2L12 20l2.5 2L17 20l3 2V2l-3 2-2.5-2L12 4 9.5 2 7 4 4 2z"/>
              <path d="M8 9h8"/><path d="M8 13h6"/>
            </svg>
          </div>
          <div class="text-sm font-extrabold text-slate-800">Tidak ada transaksi</div>
          <p class="text-xs text-slate-500 mt-1">Coba ubah filter atau tekan + Catat di bawah.</p>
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
      if (dayExpense > 0) subBadges.push(`<span class="text-rose-600">-${displayRupiah(dayExpense)}</span>`);
      if (dayIncome > 0) subBadges.push(`<span class="text-emerald-600">+${displayRupiah(dayIncome)}</span>`);

      htmlParts.push(`
        <div class="dm-card p-4">
          <div class="flex items-center justify-between pb-2 mb-1 border-b border-slate-100">
            <span class="text-xs font-extrabold text-slate-800">${escapeHtml(formatDateHeading(dateStr))}</span>
            <div class="flex items-center gap-2 text-[11px] font-bold dm-num">${subBadges.join(' · ')}</div>
          </div>
          <div class="divide-y divide-slate-100">
            ${items.map(tx => renderTxRowHtml(tx, false)).join('')}
          </div>
        </div>
      `);
    });

    el.innerHTML = htmlParts.join('');
  }

  function buildWeeklyDays() {
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const todayStr = getLocalTodayStr();
    const curMonthStr = getLocalMonthStr();

    let anchorDate;
    if (state.currentMonth === curMonthStr) {
      const parts = todayStr.split('-').map(Number);
      anchorDate = new Date(parts[0], parts[1] - 1, parts[2]);
    } else {
      const mParts = state.currentMonth.split('-').map(Number);
      anchorDate = new Date(mParts[0], mParts[1], 0);
    }

    const dailyMap = {};
    for (const tx of (state.monthTransactions || [])) {
      if (tx.type === 'expense') {
        const d = tx.tx_date;
        dailyMap[d] = (dailyMap[d] || 0) + Number(tx.amount || 0);
      }
    }

    const days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - offset);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${day}`;
      days.push({
        iso,
        shortDay: dayNames[d.getDay()],
        labelDate: `${d.getDate()} ${MONTHS_ID[d.getMonth()]}`,
        amount: dailyMap[iso] || 0,
        isToday: iso === todayStr,
      });
    }
    state.weeklyDays = days;
    if (state.weeklySelectedIdx < 0 || state.weeklySelectedIdx > 6) {
      state.weeklySelectedIdx = 6;
    }
  }

  function renderWeeklyChart() {
    const barsEl = document.getElementById('dm-weekly-bars');
    const totalEl = document.getElementById('dm-weekly-total');
    const selectedEl = document.getElementById('dm-weekly-selected');
    if (!barsEl) return;

    buildWeeklyDays();
    const days = state.weeklyDays;
    const weekSum = days.reduce((acc, d) => acc + d.amount, 0);
    const maxAmt = Math.max(1, ...days.map(d => d.amount));

    if (totalEl) totalEl.innerText = displayRupiah(weekSum);

    barsEl.innerHTML = days.map((d, idx) => {
      const isSelected = idx === state.weeklySelectedIdx;
      const pct = d.amount > 0 ? Math.max(14, Math.round((d.amount / maxAmt) * 100)) : 8;
      let barStyle = 'background:#E2E8F0;';
      if (d.amount > 0) {
        barStyle = isSelected || d.isToday
          ? 'background:linear-gradient(180deg, #F43F5E 0%, #E11D48 100%);box-shadow:0 4px 10px -2px rgba(225,29,72,0.35);'
          : 'background:#FECDD3;';
      } else if (isSelected) {
        barStyle = 'background:#CBD5E1;';
      }
      const labelCls = isSelected ? 'text-slate-900 font-extrabold' : 'text-slate-400 font-semibold';
      return `
        <button type="button" onclick="dm.selectWeeklyDay(${idx})" class="dm-press flex flex-col items-center gap-1.5 py-1 rounded-xl ${isSelected ? 'bg-slate-100/80' : ''}">
          <div class="w-full h-16 flex items-end justify-center px-1.5">
            <div class="w-full max-w-[18px] rounded-full transition-[height] duration-300" style="height:${pct}%;${barStyle}"></div>
          </div>
          <span class="text-[10px] ${labelCls}">${escapeHtml(d.shortDay)}</span>
        </button>
      `;
    }).join('');

    if (selectedEl) {
      const sel = days[state.weeklySelectedIdx] || days[days.length - 1];
      if (sel) {
        const dayPrefix = sel.isToday ? 'Hari ini' : `${sel.shortDay}, ${sel.labelDate}`;
        selectedEl.innerHTML = `<span>${escapeHtml(dayPrefix)}</span><span class="font-extrabold text-rose-600">${displayRupiah(sel.amount)}</span>`;
      }
    }
  }

  function renderInitialShimmer() {
    const recentList = document.getElementById('dm-recent-list');
    if (!recentList) return;
    recentList.innerHTML = [1, 2, 3].map(() => `
      <div class="py-3 px-1.5 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 flex-1">
          <div class="dm-shimmer w-10 h-10 rounded-xl shrink-0"></div>
          <div class="space-y-1.5 flex-1 max-w-[160px]">
            <div class="dm-shimmer h-3 rounded-full w-3/4"></div>
            <div class="dm-shimmer h-2.5 rounded-full w-1/2"></div>
          </div>
        </div>
        <div class="dm-shimmer h-3.5 rounded-full w-20"></div>
      </div>
    `).join('');
  }

  async function refreshData(opts = {}) {
    updateMonthHeaderUI();
    const seq = ++state.refreshSeq;
    const targetMonth = state.currentMonth;
    const mainEl = document.getElementById('dm-main-content');

    // Render cached month snapshot immediately if switching to a cached month
    let hasWarmView = state.monthTransactionsMonth === targetMonth && state.summary?.month === targetMonth;
    if (!hasWarmView) {
      const cached = loadMonthCache(targetMonth);
      if (cached) {
        state.summary = cached.summary;
        state.monthTransactions = cached.transactions;
        state.monthTransactionsMonth = targetMonth;
        renderAllViews();
        hasWarmView = true;
      }
    }

    if (!opts.silent && !hasWarmView && mainEl) {
      mainEl.classList.add('opacity-70');
    }

    try {
      const [sumRes, txRes] = await Promise.all([
        apiFetch(`/api/dompet/summary?month=${encodeURIComponent(targetMonth)}`),
        apiFetch(`/api/dompet/transactions?month=${encodeURIComponent(targetMonth)}`),
      ]);

      // Ignore stale responses if user changed month or triggered a newer mutation
      if (seq !== state.refreshSeq || state.currentMonth !== targetMonth) {
        return;
      }

      state.summary = sumRes.summary;
      state.monthTransactions = txRes.transactions || [];
      state.monthTransactionsMonth = targetMonth;
      saveMonthCache(targetMonth, state.summary, state.monthTransactions);
      renderAllViews();
    } catch (err) {
      console.error('[ShedapDompet] refresh error:', err);
      if (!hasWarmView) {
        notify('Gagal memuat data dompet', 'error');
      }
    } finally {
      if (mainEl) mainEl.classList.remove('opacity-70');
    }
  }

  function renderQuickNoteChips() {
    const container = document.getElementById('dm-quick-notes');
    if (!container) return;

    const type = state.form.type;
    const seen = new Set();
    const suggestions = [];

    for (const tx of (state.transactions || [])) {
      if (tx.type === type && tx.note && tx.note.trim()) {
        const n = tx.note.trim();
        const key = n.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          suggestions.push(n);
          if (suggestions.length >= 4) break;
        }
      }
    }

    for (const def of (DEFAULT_QUICK_NOTES[type] || [])) {
      const key = def.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        suggestions.push(def);
        if (suggestions.length >= 5) break;
      }
    }

    state.quickNotesList = suggestions;
    container.innerHTML = suggestions.map((txt, idx) => `
      <button type="button" onclick="dm.applyQuickNote(${idx})" class="dm-chip px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0">
        ${escapeHtml(txt)}
      </button>
    `).join('');
  }

  function renderFormCategoryGrid() {
    const grid = document.getElementById('dm-tx-category-grid');
    if (!grid) return;
    const cats = getCategoryList(state.form.type);
    if (!cats.some(c => c.id === state.form.category)) {
      state.form.category = cats[0]?.id || 'lainnya';
    }
    grid.innerHTML = cats.map(c => {
      const isSelected = state.form.category === c.id;
      const catColor = c.color || '#475569';
      const activeCls = isSelected ? 'dm-cat-item-active' : '';
      const activeStyle = isSelected
        ? `style="border-color:${escapeHtml(catColor)};background:${escapeHtml(catColor)}0D;box-shadow:0 6px 14px -5px ${escapeHtml(catColor)}40"`
        : '';
      return `
        <button type="button" onclick="dm.selectFormCategory('${escapeHtml(c.id)}')" ${activeStyle} class="dm-cat-item ${activeCls} relative p-2.5 flex flex-col items-center justify-center gap-1.5 text-center">
          ${isSelected ? `
            <span class="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full flex items-center justify-center text-white" style="background:${escapeHtml(catColor)}">
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            </span>` : ''}
          <span class="dm-icon-tile w-8 h-8 rounded-xl flex items-center justify-center" style="background:${escapeHtml(catColor)}18;color:${escapeHtml(catColor)};border:1px solid ${escapeHtml(catColor)}26">
            ${getCategoryIconSvg(c.id, 'w-4 h-4')}
          </span>
          <span class="text-[10px] font-bold text-slate-700 leading-tight line-clamp-1">${escapeHtml(c.label.split(' ')[0])}</span>
        </button>
      `;
    }).join('');
  }

  function syncTypeFilterButtons(activeType) {
    document.querySelectorAll('[data-dm-type]').forEach(btn => {
      const t = btn.getAttribute('data-dm-type');
      btn.classList.remove('dm-chip-active', 'dm-chip-expense-active', 'dm-chip-income-active');
      if (t === activeType) {
        if (t === 'expense') btn.classList.add('dm-chip-expense-active');
        else if (t === 'income') btn.classList.add('dm-chip-income-active');
        else btn.classList.add('dm-chip-active');
      }
    });
  }

  function updateFormTypeButtons() {
    const expBtn = document.getElementById('dm-type-expense-btn');
    const incBtn = document.getElementById('dm-type-income-btn');
    const saveBtn = document.getElementById('dm-tx-save-btn');
    const amtInput = document.getElementById('dm-tx-amount');
    const amtPrefix = document.getElementById('dm-tx-amount-prefix');
    if (!expBtn || !incBtn) return;

    const isEdit = Boolean(state.form.editId);

    if (state.form.type === 'expense') {
      expBtn.className = 'dm-btn-expense py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5';
      incBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 text-slate-500';
      if (amtInput) amtInput.className = 'w-full max-w-[230px] bg-transparent border-0 text-center text-3xl sm:text-4xl font-black dm-num text-rose-600 focus:outline-none placeholder:text-slate-300';
      if (amtPrefix) amtPrefix.className = 'text-lg font-extrabold text-rose-500';
      if (saveBtn) {
        saveBtn.className = 'dm-btn-expense flex-1 py-3 rounded-xl text-sm font-extrabold';
        saveBtn.innerText = isEdit ? 'Simpan Perubahan' : 'Simpan Pengeluaran';
      }
    } else {
      incBtn.className = 'dm-btn-income py-2 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1.5';
      expBtn.className = 'py-2 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 text-slate-500';
      if (amtInput) amtInput.className = 'w-full max-w-[230px] bg-transparent border-0 text-center text-3xl sm:text-4xl font-black dm-num text-emerald-600 focus:outline-none placeholder:text-slate-300';
      if (amtPrefix) amtPrefix.className = 'text-lg font-extrabold text-emerald-500';
      if (saveBtn) {
        saveBtn.className = 'dm-btn-income flex-1 py-3 rounded-xl text-sm font-extrabold';
        saveBtn.innerText = isEdit ? 'Simpan Perubahan' : 'Simpan Pemasukan';
      }
    }
  }

  function resetDeleteConfirmationUI() {
    state.form.confirmDelete = false;
    const delBtn = document.getElementById('dm-tx-delete-btn');
    const delLbl = document.getElementById('dm-tx-delete-label');
    if (delLbl) delLbl.innerText = 'Hapus';
    if (delBtn) {
      delBtn.className = 'dm-press px-4 py-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-extrabold flex items-center gap-1.5';
      if (!state.form.editId) delBtn.classList.add('hidden');
    }
  }

  function openSheetModal(modalId, timerKey) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (state[timerKey]) {
      clearTimeout(state[timerKey]);
      state[timerKey] = null;
    }
    const panel = modal.querySelector('.dm-sheet-panel');
    const backdrop = modal.querySelector('.dm-sheet-backdrop');
    if (panel) {
      panel.style.transition = '';
      panel.style.transform = '';
    }
    if (backdrop) {
      backdrop.style.transition = '';
      backdrop.style.opacity = '';
    }
    modal.classList.remove('hidden');
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn => setTimeout(fn, 0));
    raf(() => modal.classList.add('dm-open'));
  }

  function closeSheetModal(modalId, timerKey, onClosed) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('dm-open');
    if (state[timerKey]) clearTimeout(state[timerKey]);
    state[timerKey] = setTimeout(() => {
      modal.classList.add('hidden');
      state[timerKey] = null;
      const panel = modal.querySelector('.dm-sheet-panel');
      const backdrop = modal.querySelector('.dm-sheet-backdrop');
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
    if (!handle || handle.dataset.dmSwipeBound) return;
    handle.dataset.dmSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.dm-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.dm-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.dm-sheet-backdrop') : null,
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

    const exactList = state.split.members.map((name, idx) => {
      const base = subtotals[name] || 0;
      const ratio = itemsTotal > 0 ? base / itemsTotal : 0;
      const extraTax = taxTotal * ratio;
      const extraSvc = serviceTotal * ratio;
      const cutDisc = discount * ratio;
      const rawTotal = Math.max(0, base + extraTax + extraSvc - cutDisc);
      const floored = Math.floor(rawTotal);
      return {
        idx,
        name,
        subtotal: Math.round(base),
        taxAndService: Math.round(extraTax + extraSvc),
        discountShare: Math.round(cutDisc),
        floored,
        remainder: rawTotal - floored,
        total: floored,
      };
    });

    if (grandTotal > 0 && exactList.length > 0) {
      const floorSum = exactList.reduce((acc, p) => acc + p.floored, 0);
      const diff = grandTotal - floorSum;
      if (diff > 0) {
        const sortedByRem = [...exactList]
          .filter(p => p.subtotal > 0 || p.remainder > 0)
          .sort((a, b) => b.remainder - a.remainder);
        const pool = sortedByRem.length > 0 ? sortedByRem : exactList;
        for (let i = 0; i < diff; i++) {
          pool[i % pool.length].total += 1;
        }
      }
    }

    return { itemsTotal, taxTotal, serviceTotal, discount, grandTotal, perPerson: exactList };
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
      membersListEl.innerHTML = state.split.members.map((name, idx) => {
        const pal = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
        const initial = escapeHtml((name.trim().charAt(0) || '?').toUpperCase());
        return `
          <span class="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
            <span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold shrink-0" style="background:${pal.bg};color:${pal.text}">${initial}</span>
            <span>${escapeHtml(name)}</span>
            ${state.split.members.length > 1 ? `
              <button type="button" onclick="dm.removeSplitMember(${idx})" aria-label="Hapus peserta" class="text-slate-400 hover:text-rose-600 ml-0.5 flex items-center justify-center">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>` : ''}
          </span>
        `;
      }).join('');
    }

    state.split.selectedAssignees = state.split.selectedAssignees.filter(m => state.split.members.includes(m));
    if (state.split.selectedAssignees.length === 0 && state.split.members.length > 0) {
      state.split.selectedAssignees = [...state.split.members];
    }

    if (assigneesEl) {
      assigneesEl.innerHTML = state.split.members.map((name, idx) => {
        const active = state.split.selectedAssignees.includes(name) ? 'dm-chip-active' : '';
        return `<button type="button" onclick="dm.toggleSplitAssignee(${idx})" class="dm-chip ${active} px-3 py-1 rounded-full text-[11px] font-bold">${escapeHtml(name)}</button>`;
      }).join('');
    }

    if (itemsListEl) {
      if (state.split.items.length === 0) {
        itemsListEl.innerHTML = `<div class="py-4 text-center text-xs font-medium text-slate-400">Belum ada pesanan yang dimasukkan.</div>`;
      } else {
        itemsListEl.innerHTML = state.split.items.map((item, idx) => `
          <div class="py-2.5 flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="text-xs font-bold text-slate-900 truncate">${escapeHtml(item.name)}</div>
              <div class="text-[11px] text-slate-500 truncate mt-0.5">Untuk: ${escapeHtml((item.assignees || []).join(', '))}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-xs font-extrabold text-slate-900 dm-num">${formatRupiah(item.price)}</span>
              <button type="button" onclick="dm.removeSplitItem(${idx})" aria-label="Hapus item" class="dm-press w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 flex items-center justify-center">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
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
        resultsEl.innerHTML = calc.perPerson.map((p, idx) => `
          <div class="flex items-center justify-between gap-2 bg-white/95 rounded-xl px-3.5 py-2.5 shadow-sm">
            <div class="min-w-0">
              <div class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(p.name)}</div>
              <div class="text-[10px] font-medium text-slate-500 dm-num truncate">Subtotal ${formatRupiah(p.subtotal)}${p.taxAndService > 0 ? ` + Pajak/Svc ${formatRupiah(p.taxAndService)}` : ''}${p.discountShare > 0 ? ` - Diskon ${formatRupiah(p.discountShare)}` : ''}</div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <div class="text-sm font-black text-blue-700 dm-num">${formatRupiah(p.total)}</div>
              ${p.total > 0 ? `
                <button type="button" onclick="dm.recordSplitShare(${idx})" title="Catat porsi ${escapeHtml(p.name)} sebagai Pengeluaran" class="dm-press w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 flex items-center justify-center">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 5v14M5 12h14"/>
                  </svg>
                </button>` : ''}
            </div>
          </div>
        `).join('');
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const screen = document.getElementById('screen-dompet');
    if (!screen || screen.classList.contains('hidden')) return;
    const delModal = document.getElementById('dm-confirm-delete-modal');
    if (delModal && !delModal.classList.contains('hidden')) {
      dm.closeDeleteConfirm();
      return;
    }
    const txModal = document.getElementById('dm-tx-modal');
    if (txModal && !txModal.classList.contains('hidden')) {
      dm.closeTxModal();
      return;
    }
    const budModal = document.getElementById('dm-budget-modal');
    if (budModal && !budModal.classList.contains('hidden')) {
      dm.closeBudgetModal();
    }
  });

  // ==================== PUBLIC CONTROLLER (window.dm) ====================
  const dm = {
    async init() {
      if (!state.initialized) {
        state.initialized = true;
        loadSplitFromStorage();
        updatePrivacyButtonUI();
        renderInitialShimmer();
        attachSheetSwipeDismiss('dm-tx-drag-handle', () => dm.closeTxModal());
        attachSheetSwipeDismiss('dm-budget-drag-handle', () => dm.closeBudgetModal());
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

    togglePrivacy() {
      haptic('light');
      state.privacyMode = !state.privacyMode;
      localStorage.setItem(PRIVACY_STORAGE_KEY, state.privacyMode ? '1' : '0');
      renderSummaryView();
      renderWeeklyChart();
      renderHistoryList();
    },

    selectWeeklyDay(idx) {
      haptic('light');
      state.weeklySelectedIdx = idx;
      renderWeeklyChart();
    },

    switchTab(tab) {
      haptic('light');
      state.activeTab = tab;
      const tabs = ['summary', 'history', 'split'];
      for (const t of tabs) {
        const btn = document.getElementById(`dm-tab-${t}`);
        const view = document.getElementById(`dm-view-${t}`);
        if (btn) btn.classList.toggle('dm-dock-active', t === tab);
        if (view) {
          if (t === tab) {
            view.classList.remove('hidden', 'dm-view-enter');
            void view.offsetWidth;
            view.classList.add('dm-view-enter');
          } else {
            view.classList.add('hidden');
            view.classList.remove('dm-view-enter');
          }
        }
      }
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

    jumpToCurrentMonth() {
      const cur = getLocalMonthStr();
      if (state.currentMonth === cur) return;
      haptic('light');
      state.currentMonth = cur;
      refreshData();
    },

    filterByCategoryFromSummary(catId) {
      haptic('light');
      state.filterType = 'expense';
      state.filterCategory = catId || 'all';
      syncTypeFilterButtons('expense');
      renderHistoryCategoryChips();
      dm.switchTab('history');
      if (state.monthTransactionsMonth === state.currentMonth) {
        applyLocalFilters();
        renderHistoryList();
      } else {
        refreshData();
      }
    },

    setFilterType(t) {
      haptic('light');
      state.filterType = t;
      state.filterCategory = 'all';
      syncTypeFilterButtons(t);
      renderHistoryCategoryChips();
      if (state.monthTransactionsMonth === state.currentMonth) {
        applyLocalFilters();
        renderHistoryList();
      } else {
        refreshData();
      }
    },

    setFilterCategory(catId) {
      haptic('light');
      state.filterCategory = catId;
      renderHistoryCategoryChips();
      if (state.monthTransactionsMonth === state.currentMonth) {
        applyLocalFilters();
        renderHistoryList();
      } else {
        refreshData();
      }
    },

    onSearchChange(val) {
      state.searchQuery = val || '';
      const clr = document.getElementById('dm-search-clear');
      if (clr) clr.classList.toggle('hidden', !state.searchQuery.trim());
      clearTimeout(state.searchTimer);
      if (state.monthTransactionsMonth === state.currentMonth) {
        applyLocalFilters();
        renderHistoryList();
      } else {
        state.searchTimer = setTimeout(() => refreshData(), 180);
      }
    },

    clearSearch() {
      haptic('light');
      state.searchQuery = '';
      const inp = document.getElementById('dm-search-input');
      const clr = document.getElementById('dm-search-clear');
      if (inp) inp.value = '';
      if (clr) clr.classList.add('hidden');
      if (state.monthTransactionsMonth === state.currentMonth) {
        applyLocalFilters();
        renderHistoryList();
      } else {
        refreshData();
      }
    },

    formatInputRupiah(inputEl) {
      if (!inputEl) return;
      const num = parseNumericInput(inputEl.value);
      inputEl.value = num > 0 ? formatThousands(num) : '';
    },

    openTxModal(defaultType = 'expense', prefill = null) {
      haptic('light');
      state.form.editId = null;
      state.form.type = defaultType;
      state.form.manualCategory = Boolean(prefill?.category);
      state.form.category = prefill?.category || (defaultType === 'income' ? 'gaji' : 'makan');

      const titleEl = document.getElementById('dm-tx-modal-title');
      const amtEl = document.getElementById('dm-tx-amount');
      const noteEl = document.getElementById('dm-tx-note');
      const dateEl = document.getElementById('dm-tx-date');

      if (titleEl) titleEl.innerText = defaultType === 'income' ? 'Catat Pemasukan' : 'Catat Pengeluaran';
      if (amtEl) amtEl.value = prefill?.amount ? formatThousands(prefill.amount) : '';
      if (noteEl) noteEl.value = prefill?.note || '';
      if (dateEl) dateEl.value = prefill?.txDate || getLocalTodayStr();

      resetDeleteConfirmationUI();
      updateFormTypeButtons();
      renderQuickNoteChips();
      renderFormCategoryGrid();
      openSheetModal('dm-tx-modal', 'txModalCloseTimer');

      setTimeout(() => {
        if (prefill?.amount && noteEl) noteEl.focus();
        else if (amtEl) amtEl.focus();
      }, 90);
    },

    openEditTx(txId) {
      if (Number(txId) < 0) {
        notify('Peringatan: Transaksi sedang disinkronkan...');
        return;
      }
      const tx = (state.monthTransactions || []).find(t => Number(t.id) === Number(txId))
        || (state.transactions || []).find(t => Number(t.id) === Number(txId))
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

      if (titleEl) titleEl.innerText = 'Edit Transaksi';
      if (amtEl) amtEl.value = formatThousands(tx.amount);
      if (noteEl) noteEl.value = tx.note || '';
      if (dateEl) dateEl.value = tx.tx_date || getLocalTodayStr();

      resetDeleteConfirmationUI();
      if (delBtn) delBtn.classList.remove('hidden');

      updateFormTypeButtons();
      renderQuickNoteChips();
      renderFormCategoryGrid();
      openSheetModal('dm-tx-modal', 'txModalCloseTimer');
    },

    closeTxModal() {
      closeSheetModal('dm-tx-modal', 'txModalCloseTimer', () => resetDeleteConfirmationUI());
    },

    setFormType(type) {
      haptic('light');
      state.form.type = type;
      state.form.manualCategory = false;
      const noteVal = (document.getElementById('dm-tx-note')?.value || '').trim();
      if (noteVal) {
        state.form.category = detectCategoryClient(noteVal, type);
      } else {
        state.form.category = type === 'income' ? 'gaji' : 'makan';
      }
      if (!state.form.editId) {
        const titleEl = document.getElementById('dm-tx-modal-title');
        if (titleEl) titleEl.innerText = type === 'income' ? 'Catat Pemasukan' : 'Catat Pengeluaran';
      }
      updateFormTypeButtons();
      renderQuickNoteChips();
      renderFormCategoryGrid();
    },

    applyQuickNote(idx) {
      const noteText = state.quickNotesList[idx];
      if (!noteText) return;
      haptic('light');
      const noteEl = document.getElementById('dm-tx-note');
      if (noteEl) noteEl.value = noteText;
      state.form.manualCategory = false;
      state.form.category = detectCategoryClient(noteText, state.form.type);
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
      const detected = (val || '').trim()
        ? detectCategoryClient(val, state.form.type)
        : (state.form.type === 'income' ? 'gaji' : 'makan');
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
        notify('Peringatan: Masukkan nominal lebih dari Rp 0');
        return;
      }

      const txDate = dateEl?.value || getLocalTodayStr();
      const txMonth = txDate.slice(0, 7);
      const isEdit = Boolean(state.form.editId);
      const editId = state.form.editId;
      const catMeta = findCategoryMetaClient(state.form.category, state.form.type);
      const payload = {
        type: state.form.type,
        amount,
        category: state.form.category,
        note: (noteEl?.value || '').trim(),
        tx_date: txDate,
      };

      // Snapshot untuk rollback jika jaringan gagal
      const prevMonth = state.currentMonth;
      const prevMonthTxs = [...(state.monthTransactions || [])];
      const prevMonthKey = state.monthTransactionsMonth;
      const prevSummary = state.summary ? JSON.parse(JSON.stringify(state.summary)) : null;

      // 0ms Optimistic UI update
      const tempId = isEdit ? Number(editId) : -Date.now();
      const optTx = {
        id: tempId,
        type: payload.type,
        amount: payload.amount,
        category: payload.category,
        category_label: catMeta.label,
        category_color: catMeta.color,
        note: payload.note,
        tx_date: payload.tx_date,
      };

      haptic('medium');
      dm.closeTxModal();
      notify(isEdit ? 'Transaksi berhasil diperbarui' : 'Transaksi berhasil dicatat');

      state.refreshSeq += 1;
      const sameMonth = txMonth === prevMonth;
      if (sameMonth) {
        if (isEdit) {
          state.monthTransactions = prevMonthTxs.map(t => (Number(t.id) === Number(editId) ? optTx : t));
        } else {
          state.monthTransactions = [optTx, ...prevMonthTxs];
        }
        state.monthTransactionsMonth = prevMonth;
        recomputeLocalSummary();
        renderAllViews();
      } else {
        state.currentMonth = txMonth;
        updateMonthHeaderUI();
        const cachedOther = loadMonthCache(txMonth);
        state.monthTransactions = cachedOther
          ? (isEdit
              ? [optTx, ...cachedOther.transactions.filter(t => Number(t.id) !== Number(editId))]
              : [optTx, ...cachedOther.transactions])
          : [optTx];
        state.monthTransactionsMonth = txMonth;
        if (cachedOther?.summary) {
          state.summary = Object.assign({}, state.summary || {}, { monthly_budget: cachedOther.summary.monthly_budget || 0 });
        }
        recomputeLocalSummary();
        renderAllViews();
      }

      if (saveBtn) saveBtn.disabled = true;
      try {
        const res = isEdit
          ? await apiFetch(`/api/dompet/transactions/${editId}`, { method: 'PUT', body: JSON.stringify(payload) })
          : await apiFetch('/api/dompet/transactions', { method: 'POST', body: JSON.stringify(payload) });

        const savedTx = res.transaction || optTx;
        if (state.currentMonth === txMonth) {
          const exists = state.monthTransactions.some(t => Number(t.id) === tempId || Number(t.id) === Number(savedTx.id));
          state.monthTransactions = exists
            ? state.monthTransactions.map(t => (Number(t.id) === tempId || Number(t.id) === Number(savedTx.id) ? savedTx : t))
            : [savedTx, ...state.monthTransactions];
          if (res.summary) {
            state.summary = res.summary;
          } else {
            recomputeLocalSummary();
          }
          saveMonthCache(txMonth, state.summary, state.monthTransactions);
          renderAllViews();
          if (!sameMonth) {
            refreshData({ silent: true });
          }
        }
      } catch (err) {
        // Rollback ke kondisi sebelum mutasi
        state.currentMonth = prevMonth;
        state.monthTransactions = prevMonthTxs;
        state.monthTransactionsMonth = prevMonthKey;
        state.summary = prevSummary;
        updateMonthHeaderUI();
        renderAllViews();
        notify(`Gagal menyimpan: ${err.message}`);
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    },

    async deleteCurrentTx() {
      if (!state.form.editId) return;
      if (!state.form.confirmDelete) {
        haptic('light');
        state.form.confirmDelete = true;
        const delBtn = document.getElementById('dm-tx-delete-btn');
        const delLbl = document.getElementById('dm-tx-delete-label');
        if (delLbl) delLbl.innerText = 'Yakin Hapus?';
        if (delBtn) {
          delBtn.className = 'dm-btn-expense px-4 py-3 rounded-xl text-xs font-extrabold flex items-center gap-1.5';
        }
        return;
      }

      haptic('light');
      const descEl = document.getElementById('dm-confirm-delete-desc');
      if (descEl) {
        const noteText = (document.getElementById('dm-tx-note')?.value || '').trim();
        const amtVal = parseNumericInput(document.getElementById('dm-tx-amount')?.value);
        const amtStr = amtVal > 0 ? displayRupiah(amtVal) : '';
        if (noteText && amtStr) {
          descEl.innerText = `Transaksi "${noteText}" senilai ${amtStr} akan dihapus permanen dan tidak dapat dikembalikan.`;
        } else if (amtStr) {
          descEl.innerText = `Transaksi senilai ${amtStr} akan dihapus permanen dan tidak dapat dikembalikan.`;
        } else {
          descEl.innerText = 'Transaksi ini akan dihapus permanen dan tidak dapat dikembalikan.';
        }
      }
      openSheetModal('dm-confirm-delete-modal', 'deleteConfirmCloseTimer');
    },

    closeDeleteConfirm() {
      haptic('light');
      closeSheetModal('dm-confirm-delete-modal', 'deleteConfirmCloseTimer', () => {
        resetDeleteConfirmationUI();
      });
    },

    async confirmDeleteTx() {
      if (!state.form.editId) return;
      const targetId = Number(state.form.editId);
      const targetMonth = state.currentMonth;
      const yesBtn = document.getElementById('dm-confirm-delete-yes-btn');
      if (yesBtn) yesBtn.disabled = true;

      const prevMonthTxs = [...(state.monthTransactions || [])];
      const prevSummary = state.summary ? JSON.parse(JSON.stringify(state.summary)) : null;

      // 0ms Optimistic UI removal
      haptic('medium');
      closeSheetModal('dm-confirm-delete-modal', 'deleteConfirmCloseTimer');
      dm.closeTxModal();
      notify('Transaksi berhasil dihapus');

      state.refreshSeq += 1;
      state.monthTransactions = prevMonthTxs.filter(t => Number(t.id) !== targetId);
      recomputeLocalSummary();
      renderAllViews();

      try {
        const res = await apiFetch(`/api/dompet/transactions/${targetId}?month=${encodeURIComponent(targetMonth)}`, {
          method: 'DELETE',
        });
        if (state.currentMonth === targetMonth) {
          if (res.summary) state.summary = res.summary;
          saveMonthCache(targetMonth, state.summary, state.monthTransactions);
          renderAllViews();
        }
      } catch (err) {
        if (state.currentMonth === targetMonth) {
          state.monthTransactions = prevMonthTxs;
          state.summary = prevSummary;
          renderAllViews();
        }
        notify(`Gagal menghapus: ${err.message}`);
      } finally {
        if (yesBtn) yesBtn.disabled = false;
      }
    },

    openBudgetModal() {
      haptic('light');
      const input = document.getElementById('dm-budget-input');
      const curLimit = Number(state.summary?.monthly_budget || 0);
      if (input) input.value = curLimit > 0 ? formatThousands(curLimit) : '';
      openSheetModal('dm-budget-modal', 'budgetModalCloseTimer');
    },

    closeBudgetModal() {
      closeSheetModal('dm-budget-modal', 'budgetModalCloseTimer');
    },

    setBudgetPreset(val) {
      haptic('light');
      const input = document.getElementById('dm-budget-input');
      if (input) input.value = val > 0 ? formatThousands(val) : '';
    },

    async saveBudget() {
      const input = document.getElementById('dm-budget-input');
      const limitVal = parseNumericInput(input?.value);
      const targetMonth = state.currentMonth;
      const prevSummary = state.summary ? JSON.parse(JSON.stringify(state.summary)) : null;

      // 0ms Optimistic budget update
      haptic('medium');
      dm.closeBudgetModal();
      notify(limitVal > 0 ? `Budget berhasil diset ${formatRupiah(limitVal)}` : 'Budget berhasil dinonaktifkan');
      if (!state.summary) recomputeLocalSummary();
      state.summary.monthly_budget = limitVal;
      recomputeLocalSummary();
      renderSummaryView();

      try {
        const res = await apiFetch('/api/dompet/budget', {
          method: 'POST',
          body: JSON.stringify({ month: targetMonth, monthly_limit: limitVal }),
        });
        if (state.currentMonth === targetMonth && res.summary) {
          state.summary = res.summary;
          saveMonthCache(targetMonth, state.summary, state.monthTransactions);
          renderSummaryView();
        }
      } catch (err) {
        if (state.currentMonth === targetMonth) {
          state.summary = prevSummary;
          renderSummaryView();
        }
        notify(`Gagal menyimpan budget: ${err.message}`);
      }
    },

    exportCsv() {
      haptic('light');
      const uid = encodeURIComponent(getUserId());
      const month = encodeURIComponent(state.currentMonth);
      const url = `/api/dompet/export?user_id=${uid}&month=${month}`;
      window.open(url, '_blank');
      notify('Mengunduh laporan CSV...', '', 'csv');
    },

    async exportToTelegram() {
      haptic('light');
      try {
        await apiFetch('/api/dompet/export-telegram', {
          method: 'POST',
          body: JSON.stringify({ month: state.currentMonth }),
        });
        haptic('medium');
        notify('Laporan CSV berhasil dikirim ke Telegram', '', 'csv');
      } catch (err) {
        notify(err.message || 'Gagal mengirim ke Telegram');
      }
    },

    // ---- SPLIT BILL ACTIONS ----
    addSplitMember() {
      const inp = document.getElementById('dm-split-member-input');
      const name = (inp?.value || '').trim();
      if (!name) return;
      if (state.split.members.includes(name)) {
        notify('Peringatan: Nama peserta sudah ada');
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

    toggleSplitAssignee(idx) {
      const name = state.split.members[idx];
      if (!name) return;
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
        notify('Peringatan: Isi nama menu atau item dulu');
        return;
      }
      if (price <= 0) {
        notify('Peringatan: Isi harga item lebih dari Rp 0');
        return;
      }
      const assignees = state.split.selectedAssignees.length > 0
        ? [...state.split.selectedAssignees]
        : [...state.split.members];

      state.split.items.push({ name, price, assignees });
      if (nameEl) {
        nameEl.value = '';
        nameEl.focus();
      }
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

    applySplitTaxPreset(taxPct, servicePct) {
      haptic('light');
      state.split.taxPct = Number(taxPct) || 0;
      state.split.servicePct = Number(servicePct) || 0;
      const taxInput = document.getElementById('dm-split-tax');
      const svcInput = document.getElementById('dm-split-service');
      if (taxInput) taxInput.value = state.split.taxPct;
      if (svcInput) svcInput.value = state.split.servicePct;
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

    recordSplitShare(idx) {
      const calc = calculateSplitTotals();
      const person = calc.perPerson[idx];
      if (!person || person.total <= 0) return;
      dm.openTxModal('expense', {
        amount: person.total,
        category: 'makan',
        note: `Patungan (${person.name})`,
        txDate: getLocalTodayStr(),
      });
    },

    resetSplitBill() {
      haptic('medium');
      state.split.items = [];
      state.split.taxPct = 0;
      state.split.servicePct = 0;
      state.split.discount = 0;
      saveSplitToStorage();
      renderSplitBill();
      notify('Daftar split bill berhasil direset');
    },

    async copySplitSummary() {
      const calc = calculateSplitTotals();
      if (state.split.items.length === 0) {
        notify('Peringatan: Tambahkan minimal 1 item dulu');
        return;
      }
      const lines = ['RINCIAN SPLIT BILL', '━━━━━━━━━━━━━━━━━━'];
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
      lines.push('*Patungan Per Orang:*');
      for (const p of calc.perPerson) {
        lines.push(`• ${p.name}: *${formatRupiah(p.total)}*`);
      }
      if (state.split.paymentInfo) {
        lines.push('', `Transfer ke: ${state.split.paymentInfo}`);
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
      notify('Rincian patungan disalin');
    }
  };

  window.dm = dm;
  window.dmInitApp = function () {
    dm.init();
  };
})();
