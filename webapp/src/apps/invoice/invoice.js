/**
 * SHEDAPINVOICE — Swiss Executive Stationery & Pine-Ink Ledger
 * Zero Emojis · Terbilang Otomatis · Signature Pad · 0ms Optimistic UI · Isolated IIFE
 */
(function () {
  'use strict';

  const DOC_TYPES = {
    invoice: { id: 'invoice', label: 'Invoice', titleUpper: 'INVOICE', clientHeading: 'Ditagihkan Kepada' },
    kwitansi: { id: 'kwitansi', label: 'Kwitansi', titleUpper: 'KWITANSI', clientHeading: 'Telah Diterima Dari' },
    nota: { id: 'nota', label: 'Nota Penjualan', titleUpper: 'NOTA PENJUALAN', clientHeading: 'Kepada Yth.' },
  };

  const DOC_STATUSES = {
    unpaid: { id: 'unpaid', label: 'Belum Lunas', stamp: 'BELUM LUNAS', badgeCls: 'bg-amber-50 text-amber-800 border-amber-300', color: '#C25E3A' },
    dp: { id: 'dp', label: 'DP / Sebagian', stamp: 'PEMBAYARAN DP', badgeCls: 'bg-sky-50 text-sky-800 border-sky-300', color: '#0369A1' },
    paid: { id: 'paid', label: 'Lunas', stamp: 'LUNAS', badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-300', color: '#15803D' },
    overdue: { id: 'overdue', label: 'Jatuh Tempo', stamp: 'JATUH TEMPO', badgeCls: 'bg-rose-50 text-rose-800 border-rose-300', color: '#BE123C' },
  };

  const THEME_HEX = {
    forest: '#0D3B2E',
    navy: '#1E3A5F',
    charcoal: '#18181B',
    terracotta: '#9A3412',
  };

  const ANGKA_KATA = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

  function terbilangCore(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return '';
    if (n < 12) return ANGKA_KATA[n];
    if (n < 20) return `${terbilangCore(n - 10)} Belas`;
    if (n < 100) return `${terbilangCore(Math.floor(n / 10))} Puluh ${terbilangCore(n % 10)}`.trim();
    if (n < 200) return `Seratus ${terbilangCore(n - 100)}`.trim();
    if (n < 1000) return `${terbilangCore(Math.floor(n / 100))} Ratus ${terbilangCore(n % 100)}`.trim();
    if (n < 2000) return `Seribu ${terbilangCore(n - 1000)}`.trim();
    if (n < 1_000_000) return `${terbilangCore(Math.floor(n / 1000))} Ribu ${terbilangCore(n % 1000)}`.trim();
    if (n < 1_000_000_000) return `${terbilangCore(Math.floor(n / 1_000_000))} Juta ${terbilangCore(n % 1_000_000)}`.trim();
    if (n < 1_000_000_000_000) return `${terbilangCore(Math.floor(n / 1_000_000_000))} Miliar ${terbilangCore(n % 1_000_000_000)}`.trim();
    return `${terbilangCore(Math.floor(n / 1_000_000_000_000))} Triliun ${terbilangCore(n % 1_000_000_000_000)}`.trim();
  }

  function terbilangId(amount) {
    const val = Math.round(Number(amount) || 0);
    if (val === 0) return 'Nol Rupiah';
    const prefix = val < 0 ? 'Minus ' : '';
    const words = terbilangCore(Math.abs(val)).replace(/\s+/g, ' ').trim();
    return `${prefix}${words} Rupiah`;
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

  function parseNumeric(val) {
    const digits = String(val || '').replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function getTodayStr(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function haptic(level) {
    try {
      if (typeof hapticFeedback === 'function') hapticFeedback(level || 'light');
    } catch (e) {}
  }

  function notify(msg, statusHint) {
    try {
      if (typeof showToast === 'function') showToast(msg, statusHint || '', 2800, '');
    } catch (e) {}
  }

  const state = {
    initialized: false,
    userId: 'default',
    activeTab: 'create',
    profile: {
      business_name: '',
      tagline: '',
      address: '',
      phone: '',
      email: '',
      payment_info: '',
      default_notes: 'Terima kasih atas kepercayaan dan kerja samanya.',
      logo_data_url: '',
      signature_data_url: '',
      signer_name: '',
      signer_role: '',
      doc_prefix: 'INV',
      default_theme: 'forest',
    },
    form: {
      editId: null,
      doc_type: 'invoice',
      status: 'unpaid',
      theme: 'forest',
      doc_number: 'INV-001',
      issue_date: getTodayStr(0),
      due_date: getTodayStr(7),
      client_name: '',
      client_phone: '',
      client_email: '',
      client_address: '',
      items: [{ name: '', qty: 1, unit: 'pcs', unit_price: 0 }],
      discount_type: 'nominal',
      discount_val: 0,
      tax_pct: 0,
      dp_amount: 0,
      payment_info: '',
      notes: '',
      signature_data_url: '',
      signer_name: '',
      signer_role: '',
    },
    items: [],
    summary: { total_count: 0, paid_count: 0, pending_count: 0, paid_total: 0, pending_total: 0 },
    filterStatus: 'all',
    searchQuery: '',
    pendingDeleteId: null,
    previewTargetDoc: null,
    sigTarget: 'doc',
    sigColor: '#111827',
    sigHasStroke: false,
    sigInitialized: false,
  };

  let tempIdSeq = -1;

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
      throw new Error(data.error || `Permintaan gagal (${resp.status})`);
    }
    return data;
  }

  function getVal(id) {
    const el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = val == null ? '' : String(val);
  }

  // ==================== CALCULATION ENGINE ====================
  function computeFormTotals() {
    let subtotal = 0;
    const normItems = [];
    for (const row of state.form.items) {
      const qty = Math.max(0, Number(row.qty) || 0);
      const unitPrice = Math.max(0, Math.round(Number(row.unit_price) || 0));
      const lineTotal = Math.round(qty * unitPrice);
      subtotal += lineTotal;
      normItems.push({
        name: String(row.name || '').trim() || 'Item / Jasa',
        qty,
        unit: String(row.unit || 'pcs').trim() || 'pcs',
        unit_price: unitPrice,
        line_total: lineTotal,
      });
    }

    const dType = state.form.discount_type === 'percent' ? 'percent' : 'nominal';
    let dVal = Math.max(0, Number(state.form.discount_val) || 0);
    let discountAmount = 0;
    if (dType === 'percent') {
      dVal = Math.min(100, dVal);
      discountAmount = Math.round(subtotal * (dVal / 100));
    } else {
      discountAmount = Math.min(subtotal, Math.round(dVal));
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const taxPct = Math.max(0, Math.min(100, Number(state.form.tax_pct) || 0));
    const taxAmount = Math.round(afterDiscount * (taxPct / 100));
    const grandTotal = afterDiscount + taxAmount;

    let dpAmount = Math.max(0, Math.min(grandTotal, Math.round(Number(state.form.dp_amount) || 0)));
    if (state.form.status === 'paid') {
      dpAmount = grandTotal;
    }
    const balanceDue = Math.max(0, grandTotal - dpAmount);

    return {
      items: normItems,
      subtotal,
      discount_type: dType,
      discount_val: dVal,
      discount_amount: discountAmount,
      tax_pct: taxPct,
      tax_amount: taxAmount,
      grand_total: grandTotal,
      dp_amount: dpAmount,
      balance_due: balanceDue,
      terbilang: terbilangId(grandTotal),
    };
  }

  function syncRibbonAndBreakdown() {
    const calc = computeFormTotals();
    const typeMeta = DOC_TYPES[state.form.doc_type] || DOC_TYPES.invoice;
    const statusMeta = DOC_STATUSES[state.form.status] || DOC_STATUSES.unpaid;

    const badgeEl = document.getElementById('inv-live-type-badge');
    const docNumEl = document.getElementById('inv-live-docnum');
    const totalEl = document.getElementById('inv-live-total');
    const balRow = document.getElementById('inv-live-balance-row');
    const balEl = document.getElementById('inv-live-balance');
    const stampEl = document.getElementById('inv-live-status-stamp');
    const terbEl = document.getElementById('inv-live-terbilang');

    if (badgeEl) badgeEl.innerText = typeMeta.titleUpper;
    if (docNumEl) docNumEl.innerText = state.form.doc_number || 'INV-001';
    if (totalEl) totalEl.innerText = formatRupiah(calc.grand_total);
    if (terbEl) terbEl.innerText = calc.terbilang;

    if (balRow && balEl) {
      if (calc.dp_amount > 0 && state.form.status !== 'paid') {
        balEl.innerText = formatRupiah(calc.balance_due);
        balRow.classList.remove('hidden');
      } else {
        balRow.classList.add('hidden');
      }
    }

    if (stampEl) {
      stampEl.innerText = statusMeta.stamp;
      if (state.form.status === 'paid') {
        stampEl.className = 'px-2.5 py-1 rounded-lg border border-emerald-300/50 bg-emerald-500/25 text-emerald-100 text-[10.5px] font-extrabold shrink-0';
      } else if (state.form.status === 'overdue') {
        stampEl.className = 'px-2.5 py-1 rounded-lg border border-rose-300/50 bg-rose-500/25 text-rose-100 text-[10.5px] font-extrabold shrink-0';
      } else {
        stampEl.className = 'px-2.5 py-1 rounded-lg border border-amber-300/40 bg-amber-500/20 text-amber-100 text-[10.5px] font-extrabold shrink-0';
      }
    }

    const subEl = document.getElementById('inv-calc-subtotal');
    const discRow = document.getElementById('inv-calc-disc-row');
    const discEl = document.getElementById('inv-calc-disc');
    const taxRow = document.getElementById('inv-calc-tax-row');
    const taxLbl = document.getElementById('inv-calc-tax-label');
    const taxEl = document.getElementById('inv-calc-tax');
    const grandEl = document.getElementById('inv-calc-grand');

    if (subEl) subEl.innerText = formatRupiah(calc.subtotal);
    if (discRow && discEl) {
      discRow.classList.toggle('hidden', calc.discount_amount <= 0);
      discEl.innerText = `-${formatRupiah(calc.discount_amount)}`;
    }
    if (taxRow && taxEl && taxLbl) {
      taxRow.classList.toggle('hidden', calc.tax_amount <= 0);
      taxLbl.innerText = `PPN (${calc.tax_pct}%)`;
      taxEl.innerText = formatRupiah(calc.tax_amount);
    }
    if (grandEl) grandEl.innerText = formatRupiah(calc.grand_total);
    return calc;
  }

  // ==================== LINE ITEMS RENDERER ====================
  function renderItemRows() {
    const container = document.getElementById('inv-items-container');
    const countBadge = document.getElementById('inv-item-count-badge');
    if (!container) return;

    if (countBadge) countBadge.innerText = `${state.form.items.length} baris`;

    container.innerHTML = state.form.items.map((item, idx) => {
      const lineTotal = Math.round((Number(item.qty) || 0) * (Number(item.unit_price) || 0));
      const priceVal = item.unit_price ? formatThousands(item.unit_price) : '';
      return `
        <div class="bg-[#F6F9F7] border border-[#D4DFD8] rounded-2xl p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10.5px] font-extrabold text-[#0D3B2E] inv-num">Item #${idx + 1}</span>
            <div class="flex items-center gap-2">
              <span id="inv-row-sub-${idx}" class="text-xs font-extrabold text-stone-800 inv-num">${formatRupiah(lineTotal)}</span>
              ${
                state.form.items.length > 1
                  ? `<button type="button" onclick="inv.removeItemRow(${idx})" aria-label="Hapus baris" class="w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                    </button>`
                  : ''
              }
            </div>
          </div>

          <input
            type="text"
            value="${escapeHtml(item.name)}"
            oninput="inv.onItemChange(${idx}, 'name', this.value)"
            placeholder="Nama produk atau jasa (mis. Desain Logo / Kopi)"
            class="inv-input w-full px-3 py-2 text-xs font-semibold bg-white"
          />

          <div class="grid grid-cols-12 gap-2">
            <div class="col-span-3 space-y-0.5">
              <label class="block text-[9.5px] font-bold text-stone-500">Qty</label>
              <input
                type="text"
                inputmode="decimal"
                value="${escapeHtml(item.qty)}"
                oninput="inv.onItemChange(${idx}, 'qty', this.value)"
                class="inv-input w-full px-2.5 py-2 text-xs font-bold text-center inv-num bg-white"
              />
            </div>
            <div class="col-span-3 space-y-0.5">
              <label class="block text-[9.5px] font-bold text-stone-500">Satuan</label>
              <input
                type="text"
                value="${escapeHtml(item.unit)}"
                oninput="inv.onItemChange(${idx}, 'unit', this.value)"
                placeholder="pcs"
                class="inv-input w-full px-2.5 py-2 text-xs font-semibold text-center bg-white"
              />
            </div>
            <div class="col-span-6 space-y-0.5">
              <label class="block text-[9.5px] font-bold text-stone-500">Harga Satuan (Rp)</label>
              <input
                type="text"
                inputmode="numeric"
                value="${escapeHtml(priceVal)}"
                oninput="inv.formatRupiahInput(this); inv.onItemChange(${idx}, 'unit_price', this.value)"
                placeholder="0"
                class="inv-input w-full px-3 py-2 text-xs font-bold text-right inv-num bg-white"
              />
            </div>
          </div>
        </div>`;
    }).join('');
  }

  function syncFormChips() {
    ['invoice', 'kwitansi', 'nota'].forEach((t) => {
      const btn = document.getElementById(`inv-type-${t}`);
      if (btn) btn.classList.toggle('inv-chip-active', state.form.doc_type === t);
    });
    ['unpaid', 'dp', 'paid', 'overdue'].forEach((s) => {
      const btn = document.getElementById(`inv-status-${s}`);
      if (btn) btn.classList.toggle('inv-chip-active', state.form.status === s);
    });
    ['forest', 'navy', 'charcoal', 'terracotta'].forEach((th) => {
      const btn = document.getElementById(`inv-theme-${th}`);
      if (btn) btn.classList.toggle('inv-chip-active', state.form.theme === th);
    });
    const nomBtn = document.getElementById('inv-disc-type-nominal');
    const pctBtn = document.getElementById('inv-disc-type-percent');
    if (nomBtn) nomBtn.classList.toggle('inv-chip-active', state.form.discount_type !== 'percent');
    if (pctBtn) pctBtn.classList.toggle('inv-chip-active', state.form.discount_type === 'percent');

    const editBanner = document.getElementById('inv-editing-banner');
    const editLbl = document.getElementById('inv-editing-label');
    const saveText = document.getElementById('inv-save-btn-text');
    if (editBanner && editLbl) {
      if (state.form.editId) {
        editLbl.innerText = `${state.form.doc_number} (${state.form.client_name || 'Klien'})`;
        editBanner.classList.remove('hidden');
      } else {
        editBanner.classList.add('hidden');
      }
    }
    if (saveText) {
      saveText.innerText = state.form.editId ? 'Perbarui Dokumen' : 'Simpan Dokumen';
    }

    // Doc Signature Preview
    const sigImg = document.getElementById('inv-doc-sig-img');
    const sigEmpty = document.getElementById('inv-doc-sig-empty');
    const sigClear = document.getElementById('inv-doc-sig-clear-btn');
    const sigData = state.form.signature_data_url || '';
    if (sigImg && sigEmpty && sigClear) {
      if (sigData) {
        sigImg.src = sigData;
        sigImg.classList.remove('hidden');
        sigEmpty.classList.add('hidden');
        sigClear.classList.remove('hidden');
      } else {
        sigImg.src = '';
        sigImg.classList.add('hidden');
        sigEmpty.classList.remove('hidden');
        sigClear.classList.add('hidden');
      }
    }
  }

  function populateFormInputs() {
    setVal('inv-f-number', state.form.doc_number);
    setVal('inv-f-issue-date', state.form.issue_date);
    setVal('inv-f-due-date', state.form.due_date);
    setVal('inv-f-client-name', state.form.client_name);
    setVal('inv-f-client-phone', state.form.client_phone);
    setVal('inv-f-client-email', state.form.client_email);
    setVal('inv-f-client-address', state.form.client_address);
    setVal('inv-f-discount', state.form.discount_val || '');
    setVal('inv-f-tax', state.form.tax_pct || '');
    setVal('inv-f-dp', state.form.dp_amount ? formatThousands(state.form.dp_amount) : '');
    setVal('inv-f-payment', state.form.payment_info);
    setVal('inv-f-notes', state.form.notes);
    setVal('inv-f-signer-name', state.form.signer_name);
    setVal('inv-f-signer-role', state.form.signer_role);
    syncFormChips();
    renderItemRows();
    syncRibbonAndBreakdown();
  }

  function syncProfileUi() {
    const p = state.profile;
    setVal('inv-prof-name', p.business_name);
    setVal('inv-prof-tagline', p.tagline);
    setVal('inv-prof-phone', p.phone);
    setVal('inv-prof-email', p.email);
    setVal('inv-prof-address', p.address);
    setVal('inv-prof-payment', p.payment_info);
    setVal('inv-prof-notes', p.default_notes);
    setVal('inv-prof-prefix', p.doc_prefix || 'INV');
    setVal('inv-prof-signer-name', p.signer_name);
    setVal('inv-prof-signer-role', p.signer_role);

    const logoImg = document.getElementById('inv-prof-logo-img');
    const logoPh = document.getElementById('inv-prof-logo-placeholder');
    const logoClr = document.getElementById('inv-prof-logo-clear');
    if (logoImg && logoPh && logoClr) {
      if (p.logo_data_url) {
        logoImg.src = p.logo_data_url;
        logoImg.classList.remove('hidden');
        logoPh.classList.add('hidden');
        logoClr.classList.remove('hidden');
      } else {
        logoImg.src = '';
        logoImg.classList.add('hidden');
        logoPh.classList.remove('hidden');
        logoClr.classList.add('hidden');
      }
    }

    const sigImg = document.getElementById('inv-prof-sig-img');
    const sigEmpty = document.getElementById('inv-prof-sig-empty');
    const sigClr = document.getElementById('inv-prof-sig-clear');
    if (sigImg && sigEmpty && sigClr) {
      if (p.signature_data_url) {
        sigImg.src = p.signature_data_url;
        sigImg.classList.remove('hidden');
        sigEmpty.classList.add('hidden');
        sigClr.classList.remove('hidden');
      } else {
        sigImg.src = '';
        sigImg.classList.add('hidden');
        sigEmpty.classList.remove('hidden');
        sigClr.classList.add('hidden');
      }
    }
  }

  // ==================== LEDGER LIST RENDERER & 0ms OPTIMISTIC CRUD ====================
  function recomputeSummary() {
    const items = state.items || [];
    let paidTotal = 0;
    let pendingTotal = 0;
    let paidCount = 0;
    let pendingCount = 0;
    for (const it of items) {
      if (it.status === 'paid') {
        paidTotal += Number(it.grand_total) || 0;
        paidCount++;
      } else {
        paidTotal += Number(it.dp_amount) || 0;
        pendingTotal += Number(it.balance_due) || 0;
        pendingCount++;
      }
    }
    state.summary = {
      total_count: items.length,
      paid_count: paidCount,
      pending_count: pendingCount,
      paid_total: paidTotal,
      pending_total: pendingTotal,
    };
  }

  function updateSummaryUi() {
    const pEl = document.getElementById('inv-sum-paid');
    const pCntEl = document.getElementById('inv-sum-paid-cnt');
    const uEl = document.getElementById('inv-sum-pending');
    const uCntEl = document.getElementById('inv-sum-pending-cnt');
    if (pEl) pEl.innerText = formatRupiah(state.summary.paid_total || 0);
    if (pCntEl) pCntEl.innerText = `${state.summary.paid_count || 0} dokumen`;
    if (uEl) uEl.innerText = formatRupiah(state.summary.pending_total || 0);
    if (uCntEl) uCntEl.innerText = `${state.summary.pending_count || 0} tagihan`;
  }

  function renderList() {
    const container = document.getElementById('inv-list-container');
    const emptyEl = document.getElementById('inv-list-empty');
    if (!container || !emptyEl) return;

    updateSummaryUi();

    const q = (state.searchQuery || '').trim().toLowerCase();
    const filtered = state.items.filter((it) => {
      if (state.filterStatus !== 'all' && it.status !== state.filterStatus) return false;
      if (q) {
        const hay = `${it.doc_number || ''} ${it.client_name || ''} ${it.doc_type || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    container.innerHTML = filtered.map((item) => {
      const st = DOC_STATUSES[item.status] || DOC_STATUSES.unpaid;
      const tp = DOC_TYPES[item.doc_type] || DOC_TYPES.invoice;
      const showBal = item.status !== 'paid' && Number(item.dp_amount) > 0;
      const isPaid = item.status === 'paid';

      return `
        <div class="inv-paper-card p-3.5 space-y-3">
          <div class="flex items-start justify-between gap-2.5">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#EEF3F0] text-[#0D3B2E]">${escapeHtml(tp.label)}</span>
                <span class="text-xs font-extrabold text-stone-700 inv-num">${escapeHtml(item.doc_number)}</span>
              </div>
              <h4 class="text-sm font-extrabold text-emerald-950 truncate mt-1">${escapeHtml(item.client_name)}</h4>
              <div class="text-[11px] font-semibold text-stone-500 inv-num mt-0.5">
                ${escapeHtml(item.issue_date || '-')}${item.due_date ? ` · Tempo ${escapeHtml(item.due_date)}` : ''}
              </div>
            </div>

            <div class="text-right shrink-0">
              <span class="inline-block px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${st.badgeCls}">${escapeHtml(st.label)}</span>
              <div class="text-sm font-black text-emerald-950 inv-num mt-1">${formatRupiah(item.grand_total)}</div>
              ${showBal ? `<div class="text-[10px] font-bold text-[#C25E3A] inv-num">Sisa ${formatRupiah(item.balance_due)}</div>` : ''}
            </div>
          </div>

          <div class="flex items-center gap-1.5 pt-2 border-t border-stone-200/75">
            <button type="button" onclick="inv.openItemPreview(${item.id})" class="inv-btn-forest flex-1 py-2 px-2 rounded-xl text-[11px] font-extrabold">
              Lihat / PDF
            </button>
            <button type="button" onclick="inv.editItem(${item.id})" class="inv-btn-paper flex-1 py-2 px-2 rounded-xl text-[11px] font-extrabold">
              Edit
            </button>
            ${
              !isPaid
                ? `<button type="button" onclick="inv.markPaid(${item.id})" class="inv-btn-copper px-2.5 py-2 rounded-xl text-[11px] font-extrabold shrink-0">Lunas</button>`
                : ''
            }
            <button type="button" onclick="inv.openDeleteConfirm(${item.id})" aria-label="Hapus" class="inv-press w-8 h-8 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </div>`;
    }).join('');
  }

  async function fetchAllData() {
    try {
      const data = await apiFetch('/api/invoice/items', { method: 'GET' });
      const serverItems = Array.isArray(data.items) ? data.items : [];
      const pendingTemps = state.items.filter((x) => Number(x.id) < 0);
      state.items = [...pendingTemps, ...serverItems];
      if (data.summary && pendingTemps.length === 0) {
        state.summary = data.summary;
      } else {
        recomputeSummary();
      }
      if (data.profile) {
        state.profile = Object.assign({}, state.profile, data.profile);
        syncProfileUi();
        if (!state.form.editId) {
          if (!state.form.payment_info && state.profile.payment_info) {
            state.form.payment_info = state.profile.payment_info;
            setVal('inv-f-payment', state.form.payment_info);
          }
          if (!state.form.notes && state.profile.default_notes) {
            state.form.notes = state.profile.default_notes;
            setVal('inv-f-notes', state.form.notes);
          }
          if (!state.form.signer_name && state.profile.signer_name) {
            state.form.signer_name = state.profile.signer_name;
            setVal('inv-f-signer-name', state.form.signer_name);
          }
          if (!state.form.signer_role && state.profile.signer_role) {
            state.form.signer_role = state.profile.signer_role;
            setVal('inv-f-signer-role', state.form.signer_role);
          }
          if (!state.form.signature_data_url && state.profile.signature_data_url) {
            state.form.signature_data_url = state.profile.signature_data_url;
            syncFormChips();
          }
        }
      }
      renderList();
    } catch (e) {}
  }

  // ==================== PAPER PREVIEW RENDERER ====================
  function renderHtmlPaperPreview(doc) {
    const paper = document.getElementById('inv-preview-paper');
    if (!paper) return;
    const prof = state.profile || {};
    const accent = THEME_HEX[doc.theme] || THEME_HEX.forest;
    const tp = DOC_TYPES[doc.doc_type] || DOC_TYPES.invoice;
    const st = DOC_STATUSES[doc.status] || DOC_STATUSES.unpaid;
    const bizName = prof.business_name || 'Shedap Studio';
    const sigUrl = doc.signature_data_url || prof.signature_data_url || '';
    const signerName = doc.signer_name || prof.signer_name || bizName;
    const signerRole = doc.signer_role || prof.signer_role || '';
    const payInfo = doc.payment_info || prof.payment_info || '';
    const notesTxt = doc.notes || prof.default_notes || '';

    const itemsHtml = (doc.items || []).map((it, i) => `
      <tr class="${i % 2 === 0 ? 'bg-white' : 'bg-stone-50'}">
        <td class="py-1.5 px-2 text-stone-800 font-semibold">${escapeHtml(it.name)}</td>
        <td class="py-1.5 px-2 text-center text-stone-600 inv-num">${escapeHtml(it.qty)} ${escapeHtml(it.unit)}</td>
        <td class="py-1.5 px-2 text-right font-bold text-stone-900 inv-num">${formatRupiah(it.line_total)}</td>
      </tr>
    `).join('');

    paper.innerHTML = `
      <div style="border-top: 6px solid ${accent};" class="p-4 space-y-3 text-[11px]">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-start gap-2.5 min-w-0">
            ${prof.logo_data_url ? `<img src="${escapeHtml(prof.logo_data_url)}" alt="Logo" class="w-10 h-10 object-contain rounded border border-stone-200 p-0.5 shrink-0"/>` : ''}
            <div class="min-w-0">
              <div class="font-extrabold text-sm text-stone-900 truncate">${escapeHtml(bizName)}</div>
              ${prof.tagline ? `<div class="text-[10px] text-stone-500">${escapeHtml(prof.tagline)}</div>` : ''}
              ${prof.phone ? `<div class="text-[10px] text-stone-500 inv-num">${escapeHtml(prof.phone)}</div>` : ''}
            </div>
          </div>
          <div class="text-right shrink-0">
            <div class="font-black text-base tracking-tight" style="color:${accent};">${escapeHtml(tp.titleUpper)}</div>
            <div class="font-bold text-stone-800 inv-num">${escapeHtml(doc.doc_number)}</div>
            <div class="text-[10px] text-stone-500 inv-num">${escapeHtml(doc.issue_date)}</div>
            <span class="inline-block mt-1 px-2 py-0.5 rounded border text-[9.5px] font-extrabold" style="color:${st.color};border-color:${st.color};">${escapeHtml(st.stamp)}</span>
          </div>
        </div>

        <div class="border-t border-stone-200 pt-2.5">
          <div class="text-[9.5px] font-extrabold uppercase tracking-wider" style="color:${accent};">${escapeHtml(tp.clientHeading)}</div>
          <div class="font-extrabold text-xs text-stone-900">${escapeHtml(doc.client_name || 'Pelanggan')}</div>
          ${doc.client_phone ? `<div class="text-[10px] text-stone-600 inv-num">${escapeHtml(doc.client_phone)}</div>` : ''}
        </div>

        <div class="rounded-lg px-2.5 py-2 border text-[10px]" style="border-color:${accent};background:#F6F9F7;">
          <span class="font-extrabold" style="color:${accent};">Terbilang:</span>
          <span class="font-bold text-stone-800">${escapeHtml(doc.terbilang || terbilangId(doc.grand_total))}</span>
        </div>

        <table class="w-full border-collapse text-[10.5px]">
          <thead>
            <tr style="background:${accent};color:#FFFFFF;">
              <th class="py-1.5 px-2 text-left font-bold rounded-tl-md">Item</th>
              <th class="py-1.5 px-2 text-center font-bold">Qty</th>
              <th class="py-1.5 px-2 text-right font-bold rounded-tr-md">Jumlah</th>
            </tr>
          </thead>
          <tbody>${itemsHtml}</tbody>
        </table>

        <div class="flex flex-col items-end space-y-1 pt-1 border-t border-stone-200">
          <div class="flex justify-between w-44 text-[10.5px]"><span class="text-stone-500">Subtotal</span><span class="font-bold inv-num">${formatRupiah(doc.subtotal)}</span></div>
          ${doc.discount_amount > 0 ? `<div class="flex justify-between w-44 text-[10.5px] text-rose-700"><span>Diskon</span><span class="font-bold inv-num">-${formatRupiah(doc.discount_amount)}</span></div>` : ''}
          ${doc.tax_amount > 0 ? `<div class="flex justify-between w-44 text-[10.5px]"><span class="text-stone-500">PPN (${doc.tax_pct}%)</span><span class="font-bold inv-num">${formatRupiah(doc.tax_amount)}</span></div>` : ''}
          <div class="flex justify-between w-44 px-2 py-1 rounded text-white font-extrabold text-xs" style="background:${accent};">
            <span>TOTAL</span><span class="inv-num">${formatRupiah(doc.grand_total)}</span>
          </div>
          ${doc.dp_amount > 0 ? `<div class="flex justify-between w-44 text-[10px]"><span class="text-stone-500">DP / Terbayar</span><span class="font-bold inv-num">${formatRupiah(doc.dp_amount)}</span></div>` : ''}
          ${doc.dp_amount > 0 ? `<div class="flex justify-between w-44 text-[10.5px] font-extrabold text-stone-900"><span>Sisa Tagihan</span><span class="inv-num">${formatRupiah(doc.balance_due)}</span></div>` : ''}
        </div>

        <div class="grid grid-cols-2 gap-3 pt-2 border-t border-stone-200 items-end">
          <div class="space-y-1 text-[9.5px] text-stone-600">
            ${payInfo ? `<div><span class="font-extrabold text-stone-800 block">Pembayaran:</span>${escapeHtml(payInfo)}</div>` : ''}
            ${notesTxt ? `<div><span class="font-extrabold text-stone-800 block">Catatan:</span>${escapeHtml(notesTxt)}</div>` : ''}
          </div>
          <div class="text-center">
            <div class="text-[9.5px] text-stone-500">Hormat kami,</div>
            ${sigUrl ? `<img src="${escapeHtml(sigUrl)}" alt="TTD" class="h-10 mx-auto object-contain my-1"/>` : '<div class="h-8"></div>'}
            <div class="border-t border-stone-300 pt-0.5 font-extrabold text-[10px] text-stone-900">${escapeHtml(signerName)}</div>
            ${signerRole ? `<div class="text-[9px] text-stone-500">${escapeHtml(signerRole)}</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== SIGNATURE PAD ENGINE ====================
  function setupSigCanvas() {
    const canvas = document.getElementById('inv-sig-canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 2;
    const w = Math.max(280, Math.round(rect.width || 340));
    const h = Math.max(160, Math.round(rect.height || 192));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = state.sigColor;
    }

    if (state.sigInitialized) return;
    state.sigInitialized = true;

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      drawing = true;
      state.sigHasStroke = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      const pos = getPos(e);
      lastX = pos.x;
      lastY = pos.y;
      const c2 = canvas.getContext('2d');
      if (c2) {
        c2.fillStyle = state.sigColor;
        c2.beginPath();
        c2.arc(pos.x, pos.y, 1.4, 0, Math.PI * 2);
        c2.fill();
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pos = getPos(e);
      const c2 = canvas.getContext('2d');
      if (c2) {
        c2.strokeStyle = state.sigColor;
        c2.lineWidth = 2.8;
        c2.beginPath();
        c2.moveTo(lastX, lastY);
        c2.lineTo(pos.x, pos.y);
        c2.stroke();
      }
      lastX = pos.x;
      lastY = pos.y;
    });

    const stopDraw = () => { drawing = false; };
    canvas.addEventListener('pointerup', stopDraw);
    canvas.addEventListener('pointercancel', stopDraw);
  }

  // ==================== SHEETS & 1:1 SWIPE ====================
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('inv-open'));
  }

  function closeSheet(id, cb) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('inv-open');
    setTimeout(() => {
      el.classList.add('hidden');
      const panel = el.querySelector('.inv-sheet-panel');
      const backdrop = el.querySelector('.inv-sheet-backdrop');
      if (panel) {
        panel.style.transition = '';
        panel.style.transform = '';
      }
      if (backdrop) {
        backdrop.style.transition = '';
        backdrop.style.opacity = '';
      }
      if (typeof cb === 'function') cb();
    }, 220);
  }

  function attachSwipeDismiss(handleId, closeFn) {
    const handle = document.getElementById(handleId);
    if (!handle || handle.dataset.invSwipeBound) return;
    handle.dataset.invSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.inv-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.inv-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.inv-sheet-backdrop') : null,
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

  function buildDraftPayload() {
    const calc = computeFormTotals();
    return {
      doc_type: state.form.doc_type,
      doc_number: state.form.doc_number,
      status: state.form.status,
      theme: state.form.theme,
      issue_date: state.form.issue_date,
      due_date: state.form.due_date,
      client_name: state.form.client_name,
      client_phone: state.form.client_phone,
      client_email: state.form.client_email,
      client_address: state.form.client_address,
      items: calc.items,
      discount_type: calc.discount_type,
      discount_val: calc.discount_val,
      tax_pct: calc.tax_pct,
      dp_amount: calc.dp_amount,
      subtotal: calc.subtotal,
      discount_amount: calc.discount_amount,
      tax_amount: calc.tax_amount,
      grand_total: calc.grand_total,
      balance_due: calc.balance_due,
      terbilang: calc.terbilang,
      payment_info: state.form.payment_info,
      notes: state.form.notes,
      signature_data_url: state.form.signature_data_url,
      signer_name: state.form.signer_name,
      signer_role: state.form.signer_role,
    };
  }

  async function downloadEndpointFile(url, opts, filename) {
    const resp = await fetch(withUserId(url), opts || { method: 'GET', cache: 'no-store' });
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      throw new Error(errData.error || 'Gagal mengunduh berkas');
    }
    const blob = await resp.blob();
    triggerBlobDownload(blob, filename);
  }

  // ==================== PUBLIC CONTROLLER ====================
  const inv = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        populateFormInputs();
        attachSwipeDismiss('inv-preview-drag-handle', () => inv.closePreviewSheet());
        inv.fetchNextNumber();
      }
      fetchAllData();
    },

    switchTab(tab) {
      if (!['create', 'list', 'profile'].includes(tab)) return;
      state.activeTab = tab;
      haptic('light');
      ['create', 'list', 'profile'].forEach((t) => {
        const panel = document.getElementById(`inv-tab-${t}`);
        const nav = document.getElementById(`inv-nav-${t}`);
        if (panel) panel.classList.toggle('hidden', t !== tab);
        if (nav) nav.classList.toggle('inv-nav-active', t === tab);
      });
      if (tab === 'list') {
        renderList();
        fetchAllData();
      }
    },

    setDocType(t) {
      if (!DOC_TYPES[t]) return;
      state.form.doc_type = t;
      haptic('light');
      syncFormChips();
      syncRibbonAndBreakdown();
      if (!state.form.editId) inv.fetchNextNumber();
    },

    setStatus(s) {
      if (!DOC_STATUSES[s]) return;
      state.form.status = s;
      haptic('light');
      syncFormChips();
      syncRibbonAndBreakdown();
    },

    setTheme(th) {
      if (!THEME_HEX[th]) return;
      state.form.theme = th;
      haptic('light');
      syncFormChips();
    },

    setDiscountType(dt) {
      state.form.discount_type = dt === 'percent' ? 'percent' : 'nominal';
      haptic('light');
      syncFormChips();
      syncRibbonAndBreakdown();
    },

    setTaxPreset(pct) {
      state.form.tax_pct = pct;
      setVal('inv-f-tax', pct || '');
      haptic('light');
      syncRibbonAndBreakdown();
    },

    formatRupiahInput(el) {
      if (!el) return;
      const num = parseNumeric(el.value);
      el.value = num > 0 ? formatThousands(num) : '';
    },

    onFormChange() {
      state.form.doc_number = getVal('inv-f-number');
      state.form.issue_date = getVal('inv-f-issue-date') || getTodayStr(0);
      state.form.due_date = getVal('inv-f-due-date');
      state.form.client_name = getVal('inv-f-client-name');
      state.form.client_phone = getVal('inv-f-client-phone');
      state.form.client_email = getVal('inv-f-client-email');
      state.form.client_address = getVal('inv-f-client-address');

      const discRaw = getVal('inv-f-discount').replace(/,/g, '.');
      state.form.discount_val = state.form.discount_type === 'percent' ? (parseFloat(discRaw) || 0) : parseNumeric(discRaw);
      state.form.tax_pct = parseFloat(getVal('inv-f-tax').replace(/,/g, '.')) || 0;
      state.form.dp_amount = parseNumeric(getVal('inv-f-dp'));

      state.form.payment_info = getVal('inv-f-payment');
      state.form.notes = getVal('inv-f-notes');
      state.form.signer_name = getVal('inv-f-signer-name');
      state.form.signer_role = getVal('inv-f-signer-role');

      syncRibbonAndBreakdown();
    },

    onItemChange(idx, field, val) {
      const row = state.form.items[idx];
      if (!row) return;
      if (field === 'unit_price') {
        row.unit_price = parseNumeric(val);
      } else if (field === 'qty') {
        const cleaned = String(val || '').replace(/,/g, '.');
        row.qty = parseFloat(cleaned) || 0;
      } else {
        row[field] = String(val || '');
      }
      // Update row subtotal span in place without resetting focus!
      const subSpan = document.getElementById(`inv-row-sub-${idx}`);
      if (subSpan) {
        const lineTotal = Math.round((Number(row.qty) || 0) * (Number(row.unit_price) || 0));
        subSpan.innerText = formatRupiah(lineTotal);
      }
      syncRibbonAndBreakdown();
    },

    addItemRow() {
      haptic('light');
      state.form.items.push({ name: '', qty: 1, unit: 'pcs', unit_price: 0 });
      renderItemRows();
      syncRibbonAndBreakdown();
    },

    removeItemRow(idx) {
      if (state.form.items.length <= 1) return;
      haptic('light');
      state.form.items.splice(idx, 1);
      renderItemRows();
      syncRibbonAndBreakdown();
    },

    async fetchNextNumber() {
      try {
        const res = await apiFetch(`/api/invoice/next-number?doc_type=${encodeURIComponent(state.form.doc_type)}`, { method: 'GET' });
        if (res && res.doc_number) {
          state.form.doc_number = res.doc_number;
          setVal('inv-f-number', res.doc_number);
          syncRibbonAndBreakdown();
        }
      } catch (e) {}
    },

    resetDraft() {
      state.form = {
        editId: null,
        doc_type: 'invoice',
        status: 'unpaid',
        theme: state.profile.default_theme || 'forest',
        doc_number: `${state.profile.doc_prefix || 'INV'}-001`,
        issue_date: getTodayStr(0),
        due_date: getTodayStr(7),
        client_name: '',
        client_phone: '',
        client_email: '',
        client_address: '',
        items: [{ name: '', qty: 1, unit: 'pcs', unit_price: 0 }],
        discount_type: 'nominal',
        discount_val: 0,
        tax_pct: 0,
        dp_amount: 0,
        payment_info: state.profile.payment_info || '',
        notes: state.profile.default_notes || '',
        signature_data_url: state.profile.signature_data_url || '',
        signer_name: state.profile.signer_name || '',
        signer_role: state.profile.signer_role || '',
      };
      populateFormInputs();
      inv.fetchNextNumber();
    },

    // ==================== SAVE / EDIT / DELETE (0ms OPTIMISTIC) ====================
    saveInvoice() {
      inv.onFormChange();
      if (!state.form.client_name) {
        notify('Peringatan: Nama klien wajib diisi');
        return;
      }
      const hasValidItem = state.form.items.some((it) => (it.name && it.name.trim()) || Number(it.unit_price) > 0);
      if (!hasValidItem) {
        notify('Peringatan: Tambahkan minimal 1 item / jasa');
        return;
      }

      const payload = buildDraftPayload();
      const isEdit = Boolean(state.form.editId);
      haptic('medium');

      if (isEdit) {
        const targetId = state.form.editId;
        if (Number(targetId) < 0) {
          notify('Memproses sinkronisasi server, coba sesaat lagi');
          return;
        }
        const idx = state.items.findIndex((x) => x.id === targetId);
        const prevBackup = idx >= 0 ? Object.assign({}, state.items[idx]) : null;
        if (idx >= 0) {
          state.items[idx] = Object.assign({}, state.items[idx], payload, {
            id: targetId,
            doc_type_label: DOC_TYPES[payload.doc_type].label,
            status_label: DOC_STATUSES[payload.status].label,
          });
          recomputeSummary();
          renderList();
        }
        notify('Dokumen berhasil diperbarui');

        apiFetch(`/api/invoice/items/${targetId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.item) {
              const i2 = state.items.findIndex((x) => x.id === targetId);
              if (i2 >= 0) state.items[i2] = res.item;
              if (res.summary) state.summary = res.summary;
              renderList();
            }
          })
          .catch((err) => {
            if (prevBackup && idx >= 0) state.items[idx] = prevBackup;
            recomputeSummary();
            renderList();
            notify(`Gagal memperbarui: ${err.message || ''}`);
          });
      } else {
        const tempId = tempIdSeq--;
        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const optimisticItem = Object.assign({}, payload, {
          id: tempId,
          doc_type_label: DOC_TYPES[payload.doc_type].label,
          status_label: DOC_STATUSES[payload.status].label,
          created_at: nowStr,
          updated_at: nowStr,
        });
        state.items.unshift(optimisticItem);
        recomputeSummary();
        renderList();
        notify('Dokumen berhasil disimpan');
        inv.switchTab('list');

        apiFetch('/api/invoice/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.item) {
              const idx = state.items.findIndex((x) => x.id === tempId);
              if (idx >= 0) state.items[idx] = res.item;
              if (res.summary) state.summary = res.summary;
              renderList();
            }
          })
          .catch((err) => {
            state.items = state.items.filter((x) => x.id !== tempId);
            recomputeSummary();
            renderList();
            notify(`Gagal menyimpan: ${err.message || ''}`);
          });
      }
    },

    editItem(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      haptic('light');
      state.form = {
        editId: item.id,
        doc_type: item.doc_type || 'invoice',
        status: item.status || 'unpaid',
        theme: item.theme || 'forest',
        doc_number: item.doc_number || '',
        issue_date: item.issue_date || getTodayStr(0),
        due_date: item.due_date || '',
        client_name: item.client_name || '',
        client_phone: item.client_phone || '',
        client_email: item.client_email || '',
        client_address: item.client_address || '',
        items: (item.items && item.items.length) ? item.items.map((x) => Object.assign({}, x)) : [{ name: '', qty: 1, unit: 'pcs', unit_price: 0 }],
        discount_type: item.discount_type || 'nominal',
        discount_val: item.discount_val || 0,
        tax_pct: item.tax_pct || 0,
        dp_amount: item.dp_amount || 0,
        payment_info: item.payment_info || '',
        notes: item.notes || '',
        signature_data_url: item.signature_data_url || '',
        signer_name: item.signer_name || '',
        signer_role: item.signer_role || '',
      };
      populateFormInputs();
      inv.switchTab('create');
    },

    async markPaid(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      if (Number(item.id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      const prevStatus = item.status;
      const prevDp = item.dp_amount;
      const prevBal = item.balance_due;
      item.status = 'paid';
      item.dp_amount = item.grand_total;
      item.balance_due = 0;
      haptic('medium');
      recomputeSummary();
      renderList();
      notify('Status berhasil ditandai Lunas');

      try {
        const res = await apiFetch(`/api/invoice/items/${itemId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'paid' }),
        });
        if (res && res.item) {
          const idx = state.items.findIndex((x) => x.id === itemId);
          if (idx >= 0) state.items[idx] = res.item;
        }
        if (res && res.summary) state.summary = res.summary;
        renderList();
      } catch (err) {
        item.status = prevStatus;
        item.dp_amount = prevDp;
        item.balance_due = prevBal;
        recomputeSummary();
        renderList();
        notify('Gagal memperbarui status');
      }
    },

    setStatusFilter(status) {
      state.filterStatus = status || 'all';
      haptic('light');
      ['all', 'unpaid', 'dp', 'paid', 'overdue'].forEach((s) => {
        const btn = document.getElementById(`inv-filter-${s}`);
        if (btn) btn.classList.toggle('inv-chip-active', s === state.filterStatus);
      });
      renderList();
    },

    setSearch(q) {
      state.searchQuery = String(q || '');
      renderList();
    },

    openDeleteConfirm(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      if (Number(item.id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      state.pendingDeleteId = itemId;
      const desc = document.getElementById('inv-delete-desc');
      if (desc) {
        desc.innerText = `Dokumen ${item.doc_number} (${item.client_name}) akan dihapus permanen dan tidak bisa dikembalikan.`;
      }
      haptic('light');
      openSheet('inv-delete-modal');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      closeSheet('inv-delete-modal');
    },

    async confirmDeleteInvoice() {
      const targetId = state.pendingDeleteId;
      inv.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.items[idx];

      state.items.splice(idx, 1);
      haptic('medium');
      recomputeSummary();
      renderList();
      notify('Dokumen berhasil dihapus');

      try {
        const res = await apiFetch(`/api/invoice/items/${targetId}`, { method: 'DELETE' });
        if (res && res.summary) state.summary = res.summary;
        updateSummaryUi();
      } catch (err) {
        state.items.splice(idx, 0, removed);
        recomputeSummary();
        renderList();
        notify(`Gagal menghapus: ${err.message || ''}`);
      }
    },

    // ==================== PREVIEW & EXPORT (PDF A4, PNG HD, TELEGRAM) ====================
    openPreviewSheet() {
      inv.onFormChange();
      const draft = buildDraftPayload();
      state.previewTargetDoc = { id: state.form.editId > 0 ? state.form.editId : null, doc: draft };
      renderHtmlPaperPreview(draft);
      haptic('light');
      openSheet('inv-preview-sheet');
    },

    openItemPreview(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.previewTargetDoc = { id: item.id > 0 ? item.id : null, doc: item };
      renderHtmlPaperPreview(item);
      haptic('light');
      openSheet('inv-preview-sheet');
    },

    closePreviewSheet() {
      closeSheet('inv-preview-sheet');
    },

    async downloadDraftPdf() {
      inv.onFormChange();
      const draft = buildDraftPayload();
      try {
        notify('Menyiapkan berkas PDF...');
        await downloadEndpointFile(
          '/api/invoice/preview-pdf',
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) },
          `${(draft.doc_number || 'invoice').replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`
        );
        notify('PDF berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PDF: ${err.message || ''}`);
      }
    },

    async downloadDraftPng() {
      inv.onFormChange();
      const draft = buildDraftPayload();
      try {
        notify('Menyiapkan gambar PNG...');
        await downloadEndpointFile(
          '/api/invoice/preview-png',
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft) },
          `${(draft.doc_number || 'invoice').replace(/[^a-zA-Z0-9_-]+/g, '_')}.png`
        );
        notify('Gambar PNG berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PNG: ${err.message || ''}`);
      }
    },

    async sendDraftToTelegram(fmt) {
      inv.onFormChange();
      const draft = buildDraftPayload();
      try {
        notify('Memproses pengiriman ke Telegram...');
        await apiFetch('/api/invoice/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoice: draft, format: fmt || 'pdf' }),
        });
        notify('Dokumen berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim: ${err.message || ''}`);
      }
    },

    async downloadPreviewPdf() {
      const target = state.previewTargetDoc;
      if (!target) return;
      const slug = `${(target.doc.doc_number || 'invoice').replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
      try {
        notify('Menyiapkan berkas PDF...');
        if (target.id) {
          await downloadEndpointFile(`/api/invoice/items/${target.id}/pdf`, { method: 'GET', cache: 'no-store' }, slug);
        } else {
          await downloadEndpointFile('/api/invoice/preview-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(target.doc) }, slug);
        }
        notify('PDF berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PDF: ${err.message || ''}`);
      }
    },

    async downloadPreviewPng() {
      const target = state.previewTargetDoc;
      if (!target) return;
      const slug = `${(target.doc.doc_number || 'invoice').replace(/[^a-zA-Z0-9_-]+/g, '_')}.png`;
      try {
        notify('Menyiapkan gambar PNG...');
        if (target.id) {
          await downloadEndpointFile(`/api/invoice/items/${target.id}/png`, { method: 'GET', cache: 'no-store' }, slug);
        } else {
          await downloadEndpointFile('/api/invoice/preview-png', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(target.doc) }, slug);
        }
        notify('Gambar PNG berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PNG: ${err.message || ''}`);
      }
    },

    async sendPreviewTelegram() {
      const target = state.previewTargetDoc;
      if (!target) return;
      try {
        notify('Memproses pengiriman ke Telegram...');
        const body = target.id ? { item_id: target.id, format: 'pdf' } : { invoice: target.doc, format: 'pdf' };
        await apiFetch('/api/invoice/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        notify('Berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim: ${err.message || ''}`);
      }
    },

    // ==================== SIGNATURE PAD & PROFILE ====================
    openSignaturePad(target) {
      state.sigTarget = target === 'profile' ? 'profile' : 'doc';
      state.sigHasStroke = false;
      haptic('light');
      openSheet('inv-sig-sheet');
      setTimeout(setupSigCanvas, 60);
    },

    closeSignaturePad() {
      closeSheet('inv-sig-sheet');
    },

    setSigColor(hex) {
      state.sigColor = hex || '#111827';
      haptic('light');
    },

    clearSigCanvas() {
      const canvas = document.getElementById('inv-sig-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      state.sigHasStroke = false;
      haptic('light');
    },

    applySignature() {
      if (!state.sigHasStroke) {
        notify('Peringatan: Silakan gambar tanda tangan dulu');
        return;
      }
      const canvas = document.getElementById('inv-sig-canvas');
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      if (state.sigTarget === 'profile') {
        state.profile.signature_data_url = dataUrl;
        syncProfileUi();
      } else {
        state.form.signature_data_url = dataUrl;
        syncFormChips();
      }
      inv.closeSignaturePad();
      notify('Tanda tangan berhasil dipasang');
    },

    clearDocSignature() {
      state.form.signature_data_url = '';
      syncFormChips();
    },

    clearProfileSignature() {
      state.profile.signature_data_url = '';
      syncProfileUi();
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
        const img = new Image();
        img.onload = () => {
          const maxDim = 220;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * scale));
          c.height = Math.max(1, Math.round(img.height * scale));
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, c.width, c.height);
          state.profile.logo_data_url = c.toDataURL('image/png');
          syncProfileUi();
          notify('Logo bisnis berhasil dipilih');
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
      inputEl.value = '';
    },

    clearProfileLogo() {
      state.profile.logo_data_url = '';
      syncProfileUi();
    },

    async saveProfile() {
      const payload = {
        business_name: getVal('inv-prof-name'),
        tagline: getVal('inv-prof-tagline'),
        phone: getVal('inv-prof-phone'),
        email: getVal('inv-prof-email'),
        address: getVal('inv-prof-address'),
        payment_info: getVal('inv-prof-payment'),
        default_notes: getVal('inv-prof-notes'),
        doc_prefix: getVal('inv-prof-prefix') || 'INV',
        signer_name: getVal('inv-prof-signer-name'),
        signer_role: getVal('inv-prof-signer-role'),
        logo_data_url: state.profile.logo_data_url || '',
        signature_data_url: state.profile.signature_data_url || '',
      };
      haptic('medium');
      state.profile = Object.assign({}, state.profile, payload);
      notify('Profil usaha berhasil disimpan');

      try {
        const res = await apiFetch('/api/invoice/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res && res.profile) {
          state.profile = res.profile;
          syncProfileUi();
        }
      } catch (err) {
        notify(`Gagal menyimpan profil: ${err.message || ''}`);
      }
    },
  };

  window.inv = inv;
  window.ShedapInvoice = inv;
  window.invInitApp = function () {
    inv.init();
  };
})();
