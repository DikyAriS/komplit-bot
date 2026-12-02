/**
 * SHEDAPCV — Oxford Editorial Press & Midnight Cobalt Atelier
 * ATS-Friendly CV & Cover Letter Studio · Zero Emojis · 0ms Optimistic UI · Isolated IIFE
 */
(function () {
  'use strict';

  const CV_TEMPLATES = {
    harvard: { id: 'harvard', label: 'Harvard Classic', accent: '#111827', serif: true },
    executive: { id: 'executive', label: 'Executive Cobalt', accent: '#152447', serif: false },
    minimal: { id: 'minimal', label: 'Modern Minimal', accent: '#334155', serif: false },
  };

  const SECTION_LABELS = {
    id: {
      summary: 'RINGKASAN PROFESIONAL',
      experience: 'PENGALAMAN KERJA & MAGANG',
      education: 'PENDIDIKAN',
      skills: 'KEAHLIAN',
      projects: 'PROYEK & SERTIFIKASI',
    },
    en: {
      summary: 'PROFESSIONAL SUMMARY',
      experience: 'WORK EXPERIENCE',
      education: 'EDUCATION',
      skills: 'SKILLS',
      projects: 'PROJECTS & CERTIFICATIONS',
    },
  };

  const SUMMARY_SAMPLES = {
    freshgrad: {
      id: 'Lulusan baru yang berorientasi pada detail dengan fondasi kuat dalam analisis masalah, komunikasi lintas tim, dan eksekusi proyek berbasis target. Berpengalaman dalam kegiatan magang dan organisasi kampus untuk menyelesaikan pekerjaan tepat waktu.',
      en: 'Detail-oriented recent graduate with strong foundations in analytical problem-solving, cross-functional communication, and deadline-driven project execution.',
    },
    pro: {
      id: 'Profesional berpengalaman lebih dari 3 tahun dalam mengelola operasional, meningkatkan efisiensi proses kerja hingga 25%, serta membangun hubungan solid dengan klien dan pemangku kepentingan.',
      en: 'Results-driven professional with 3+ years of experience optimizing operational workflows by 25% and delivering measurable business growth across client accounts.',
    },
    tech: {
      id: 'Pengembang produk digital yang terbiasa merancang antarmuka responsif dan sistem efisien dengan fokus pada kecepatan, keandalan, dan pengalaman pengguna yang intuitif.',
      en: 'Product-focused builder experienced in designing responsive interfaces and reliable architectures with strong emphasis on speed, usability, and clean engineering.',
    },
  };

  function defaultDraft() {
    return {
      editId: null,
      title: 'CV Utama',
      language: 'id',
      template: 'harvard',
      full_name: '',
      target_role: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      portfolio: '',
      summary: '',
      experience: [{ role: '', company: '', period: '', location: '', bullets: '' }],
      education: [{ school: '', degree: '', period: '', gpa: '' }],
      skills: [],
      projects: [],
      cover_letter: {
        company: '',
        role: '',
        hr_name: '',
        source: '',
        lang: 'id',
        tone: 'formal',
        body: '',
      },
    };
  }

  const state = {
    initialized: false,
    userId: 'default',
    mode: 'builder',
    form: defaultDraft(),
    items: [],
    stats: { total_count: 0, best_ats: 0 },
    searchQuery: '',
    pendingDeleteId: null,
    previewTarget: null,
    openSections: { contact: true, summary: true, exp: true, edu: true, skills: true, proj: false },
  };

  let tempIdSeq = -1;

  // ==================== HELPERS ====================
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

  // ==================== LIVE ATS SCORE ENGINE ====================
  function computeAtsScore(cvData) {
    let score = 0;
    const tips = [];

    const fullName = String(cvData.full_name || '').trim();
    const role = String(cvData.target_role || '').trim();
    const email = String(cvData.email || '').trim();
    const phone = String(cvData.phone || '').trim();
    const loc = String(cvData.location || '').trim();
    const li = String(cvData.linkedin || '').trim();
    const summary = String(cvData.summary || '').trim();
    const exps = Array.isArray(cvData.experience) ? cvData.experience : [];
    const edus = Array.isArray(cvData.education) ? cvData.education : [];
    const skills = Array.isArray(cvData.skills) ? cvData.skills.filter((s) => String(s || '').trim()) : [];
    const projs = Array.isArray(cvData.projects) ? cvData.projects : [];

    if (fullName) score += 6;
    else tips.push('Isi nama lengkap Anda.');

    if (email && phone) score += 8;
    else tips.push('Lengkapi email aktif dan nomor telepon/WhatsApp.');

    if (role) score += 4;
    else tips.push('Cantumkan posisi target agar kata kunci sesuai.');

    if (loc || li) score += 2;

    const wordCount = summary ? summary.split(/\s+/).length : 0;
    if (wordCount >= 20) score += 15;
    else if (wordCount >= 8) {
      score += 9;
      tips.push('Perkaya ringkasan profesional (ideal 20-45 kata).');
    } else {
      tips.push('Tambahkan ringkasan profesional singkat di atas CV.');
    }

    const validExp = exps.filter((e) => (e.role || '').trim() || (e.company || '').trim());
    if (validExp.length > 0) {
      score += 18;
      const joined = validExp.map((e) => String(e.bullets || '')).join(' ');
      if ((/\d+%|\d+\+?|\brp\b/i.test(joined)) && joined.trim().length >= 30) score += 12;
      else {
        score += 5;
        tips.push('Sertakan angka pencapaian terukur di poin pengalaman (mis. +25%, 50 klien).');
      }
    } else {
      tips.push('Tambahkan minimal 1 pengalaman kerja, magang, atau organisasi.');
    }

    const validEdu = edus.filter((e) => (e.school || '').trim() || (e.degree || '').trim());
    if (validEdu.length > 0) score += 15;
    else tips.push('Isi riwayat pendidikan terakhir Anda.');

    if (skills.length >= 6) score += 12;
    else if (skills.length >= 3) {
      score += 8;
      tips.push('Tambahkan minimal 6 keahlian agar lolos filter ATS.');
    } else {
      tips.push('Tambahkan daftar keahlian (hard skill & soft skill).');
    }

    const validProj = projs.filter((p) => (p.name || '').trim());
    if (validProj.length > 0) score += 8;
    else tips.push('Sertakan 1 proyek unggulan atau sertifikasi.');

    score = Math.max(0, Math.min(100, score));
    const statusLabel = score >= 85 ? 'Sangat Siap ATS' : score >= 65 ? 'Cukup Baik' : 'Perlu Dilengkapi';
    return { score, statusLabel, tips };
  }

  function updateAtsGauge() {
    const res = computeAtsScore(state.form);
    const ring = document.getElementById('cv-ats-ring');
    const scoreEl = document.getElementById('cv-ats-score');
    const lblEl = document.getElementById('cv-ats-label');
    const tipEl = document.getElementById('cv-ats-tip');

    const circumference = 163.36;
    const offset = circumference - (circumference * res.score) / 100;
    if (ring) {
      ring.style.strokeDashoffset = String(offset.toFixed(2));
      ring.style.stroke = res.score >= 85 ? '#34D399' : res.score >= 65 ? '#FBBF24' : '#FB7185';
    }
    if (scoreEl) scoreEl.innerText = String(res.score);
    if (lblEl) {
      lblEl.innerText = res.statusLabel;
      if (res.score >= 85) {
        lblEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400/20 text-emerald-200 border border-emerald-300/30';
      } else if (res.score >= 65) {
        lblEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400/20 text-amber-200 border border-amber-300/30';
      } else {
        lblEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-400/20 text-rose-200 border border-rose-300/30';
      }
    }
    if (tipEl) {
      tipEl.innerText = res.tips[0] || 'Profil CV Anda sudah sangat lengkap dan ramah mesin ATS!';
    }
    return res;
  }

  // ==================== DYNAMIC LIST RENDERERS ====================
  function renderExperienceList() {
    const box = document.getElementById('cv-exp-list');
    if (!box) return;
    box.innerHTML = state.form.experience.map((exp, idx) => `
      <div class="bg-[#F7F8FC] border border-[#D8DCE8] rounded-2xl p-3 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold text-[#152447] cv-num">Pengalaman #${idx + 1}</span>
          ${
            state.form.experience.length > 1
              ? `<button type="button" onclick="cv.removeExperience(${idx})" aria-label="Hapus pengalaman" class="w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>`
              : ''
          }
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input type="text" value="${escapeHtml(exp.role)}" oninput="cv.onExpChange(${idx}, 'role', this.value)" placeholder="Jabatan / Posisi" class="cv-input w-full px-3 py-2 text-xs font-semibold bg-white" />
          <input type="text" value="${escapeHtml(exp.company)}" oninput="cv.onExpChange(${idx}, 'company', this.value)" placeholder="Nama Perusahaan / Organisasi" class="cv-input w-full px-3 py-2 text-xs font-semibold bg-white" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <input type="text" value="${escapeHtml(exp.period)}" oninput="cv.onExpChange(${idx}, 'period', this.value)" placeholder="Jan 2023 - Sekarang" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white" />
          <input type="text" value="${escapeHtml(exp.location)}" oninput="cv.onExpChange(${idx}, 'location', this.value)" placeholder="Jakarta (Opsional)" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white" />
        </div>
        <textarea rows="3" oninput="cv.onExpChange(${idx}, 'bullets', this.value)" placeholder="Tulis poin pencapaian per baris, misal:&#10;• Mengelola 40+ klien B2B&#10;• Meningkatkan konversi penjualan 30%" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white resize-none">${escapeHtml(exp.bullets)}</textarea>
      </div>
    `).join('');
  }

  function renderEducationList() {
    const box = document.getElementById('cv-edu-list');
    if (!box) return;
    box.innerHTML = state.form.education.map((ed, idx) => `
      <div class="bg-[#F7F8FC] border border-[#D8DCE8] rounded-2xl p-3 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold text-[#152447] cv-num">Pendidikan #${idx + 1}</span>
          ${
            state.form.education.length > 1
              ? `<button type="button" onclick="cv.removeEducation(${idx})" aria-label="Hapus pendidikan" class="w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>`
              : ''
          }
        </div>
        <input type="text" value="${escapeHtml(ed.school)}" oninput="cv.onEduChange(${idx}, 'school', this.value)" placeholder="Universitas Indonesia / SMA N 1" class="cv-input w-full px-3 py-2 text-xs font-semibold bg-white" />
        <input type="text" value="${escapeHtml(ed.degree)}" oninput="cv.onEduChange(${idx}, 'degree', this.value)" placeholder="S1 Teknik Informatika / IPS" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white" />
        <div class="grid grid-cols-2 gap-2">
          <input type="text" value="${escapeHtml(ed.period)}" oninput="cv.onEduChange(${idx}, 'period', this.value)" placeholder="2020 - 2024" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white" />
          <input type="text" value="${escapeHtml(ed.gpa)}" oninput="cv.onEduChange(${idx}, 'gpa', this.value)" placeholder="IPK 3.75 (Opsional)" class="cv-input w-full px-3 py-2 text-xs font-medium bg-white" />
        </div>
      </div>
    `).join('');
  }

  function renderProjectList() {
    const box = document.getElementById('cv-proj-list');
    if (!box) return;
    if (state.form.projects.length === 0) {
      box.innerHTML = '<p class="text-[11px] text-slate-400">Belum ada proyek atau sertifikasi ditambahkan.</p>';
      return;
    }
    box.innerHTML = state.form.projects.map((pr, idx) => `
      <div class="bg-[#F7F8FC] border border-[#D8DCE8] rounded-2xl p-3 space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-extrabold text-[#152447] cv-num">Proyek / Sertifikat #${idx + 1}</span>
          <button type="button" onclick="cv.removeProject(${idx})" aria-label="Hapus proyek" class="w-6 h-6 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <input type="text" value="${escapeHtml(pr.name)}" oninput="cv.onProjChange(${idx}, 'name', this.value)" placeholder="Nama Proyek atau Sertifikasi (mis. Google Analytics Certified)" class="cv-input w-full px-3 py-2 text-xs font-semibold bg-white" />
        <textarea rows="2" oninput="cv.onProjChange(${idx}, 'detail', this.value)" placeholder="Deskripsi singkat hasil atau teknologi yang digunakan..." class="cv-input w-full px-3 py-2 text-xs font-medium bg-white resize-none">${escapeHtml(pr.detail)}</textarea>
      </div>
    `).join('');
  }

  function renderSkillsChips() {
    const box = document.getElementById('cv-skills-chips');
    if (!box) return;
    box.innerHTML = state.form.skills.map((sk, idx) => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#152447] text-white text-[11px] font-bold">
        <span>${escapeHtml(sk)}</span>
        <button type="button" onclick="cv.removeSkill(${idx})" aria-label="Hapus skill" class="text-slate-300 hover:text-white leading-none font-black">x</button>
      </span>
    `).join('');
  }

  function syncTopOptions() {
    const lId = document.getElementById('cv-lang-id');
    const lEn = document.getElementById('cv-lang-en');
    if (lId && lEn) {
      const isId = state.form.language !== 'en';
      lId.className = isId
        ? 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-white text-[#152447]'
        : 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-slate-300';
      lEn.className = !isId
        ? 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-white text-[#152447]'
        : 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-slate-300';
    }

    ['harvard', 'executive', 'minimal'].forEach((t) => {
      const btn = document.getElementById(`cv-tpl-${t}`);
      if (!btn) return;
      const active = state.form.template === t;
      btn.className = active
        ? 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-white text-[#152447]'
        : 'cv-press px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-slate-200 bg-white/10';
    });

    const banner = document.getElementById('cv-editing-banner');
    const editLbl = document.getElementById('cv-editing-label');
    const saveLbl = document.getElementById('cv-save-btn-label');
    if (banner && editLbl) {
      if (state.form.editId) {
        editLbl.innerText = state.form.title || state.form.full_name || 'CV';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }
    if (saveLbl) saveLbl.innerText = state.form.editId ? 'Perbarui CV' : 'Simpan CV';
  }

  function populateBuilderInputs() {
    setVal('cv-f-title', state.form.title);
    setVal('cv-f-name', state.form.full_name);
    setVal('cv-f-role', state.form.target_role);
    setVal('cv-f-email', state.form.email);
    setVal('cv-f-phone', state.form.phone);
    setVal('cv-f-location', state.form.location);
    setVal('cv-f-linkedin', state.form.linkedin);
    setVal('cv-f-portfolio', state.form.portfolio);
    setVal('cv-f-summary', state.form.summary);

    const cl = state.form.cover_letter || {};
    setVal('cv-cl-company', cl.company || '');
    setVal('cv-cl-role', cl.role || '');
    setVal('cv-cl-hr', cl.hr_name || '');
    setVal('cv-cl-source', cl.source || '');
    setVal('cv-cl-lang', cl.lang || 'id');
    setVal('cv-cl-tone', cl.tone || 'formal');
    setVal('cv-cl-body', cl.body || '');

    syncTopOptions();
    renderExperienceList();
    renderEducationList();
    renderProjectList();
    renderSkillsChips();
    updateAtsGauge();
  }

  // ==================== COVER LETTER COMPOSER ====================
  function composeLetterText() {
    const f = state.form;
    const cl = f.cover_letter || {};
    const lang = cl.lang === 'en' ? 'en' : 'id';
    const tone = cl.tone || 'formal';
    const name = (f.full_name || '').trim() || 'Pelamar';
    const role = (cl.role || f.target_role || '').trim() || (lang === 'en' ? 'the Open Position' : 'Posisi Terkait');
    const company = (cl.company || '').trim() || (lang === 'en' ? 'Hiring Company' : 'Perusahaan Tujuan');
    const hr = (cl.hr_name || '').trim();
    const src = (cl.source || '').trim();
    const skillsTxt = f.skills.slice(0, 5).join(', ') || (lang === 'en' ? 'problem-solving, communication, and execution' : 'komunikasi, kerja tim, dan eksekusi target');
    const firstExp = (f.experience || [])[0] || {};
    const lastRole = (firstExp.role || '').trim();
    const lastComp = (firstExp.company || '').trim();

    if (lang === 'en') {
      const greeting = hr ? `Dear ${hr},` : 'Dear Hiring Manager,';
      const via = src ? ` that I discovered via ${src}` : '';
      let p1 = `With this letter, I would like to submit my application for the ${role} position at ${company}${via}. My background aligns closely with the qualifications required for this role.`;
      if (tone === 'freshgrad') {
        p1 = `I am writing to express my enthusiastic interest in the ${role} position at ${company}${via}. As a motivated graduate eager to contribute from day one, I bring strong foundations in ${skillsTxt}.`;
      } else if (tone === 'modern') {
        p1 = `I am excited to apply for the ${role} role at ${company}${via}. With hands-on capabilities in ${skillsTxt}, I thrive in collaborative teams focused on measurable impact.`;
      }
      const p2 = lastRole && lastComp
        ? `In my role as ${lastRole} at ${lastComp}, I sharpened my skills in ${skillsTxt} while delivering consistent results on schedule.`
        : `Through my projects and continuous learning, I have developed solid proficiency in ${skillsTxt}, enabling me to adapt quickly and deliver reliable outcomes.`;
      const p3 = `I welcome the opportunity to discuss how my skills and dedication can add value to ${company}. Thank you for your time and consideration.`;
      return `${greeting}\n\n${p1}\n\n${p2}\n\n${p3}\n\nSincerely,\n${name}`;
    }

    const header = hr ? `Kepada Yth.\n${hr}\n${company}` : `Kepada Yth.\nTim Rekrutmen / HRD\n${company}`;
    const viaId = src ? ` yang saya ketahui melalui ${src}` : '';
    let p1 = `Dengan hormat,\n\nSehubungan dengan informasi lowongan pekerjaan${viaId}, saya bermaksud mengajukan lamaran untuk posisi ${role} di ${company}.`;
    if (tone === 'freshgrad') {
      p1 = `Dengan hormat,\n\nSaya bermaksud mengajukan lamaran kerja untuk posisi ${role} di ${company}${viaId}. Sebagai lulusan yang antusias dan cepat beradaptasi, saya memiliki bekal kuat di bidang ${skillsTxt} serta siap berkontribusi optimal sejak hari pertama.`;
    } else if (tone === 'modern') {
      p1 = `Dengan hormat,\n\nSaya sangat antusias melamar posisi ${role} di ${company}${viaId}. Berbekal keahlian inti di bidang ${skillsTxt}, saya terbiasa bekerja kolaboratif dan berorientasi pada hasil yang terukur.`;
    }
    const p2 = lastRole && lastComp
      ? `Pada pengalaman sebelumnya sebagai ${lastRole} di ${lastComp}, saya terbiasa menangani tanggung jawab secara profesional serta mengasah kemampuan ${skillsTxt} untuk mendukung target tim.`
      : `Melalui berbagai proyek dan pengembangan diri, saya telah melatih kompetensi ${skillsTxt} dengan ketelitian tinggi, kedisiplinan, dan komunikasi yang efektif.`;
    const p3 = `Besar harapan saya untuk dapat berdiskusi lebih lanjut pada tahap wawancara mengenai kontribusi yang dapat saya berikan bagi ${company}. Atas perhatian Bapak/Ibu, saya ucapkan terima kasih.\n\nHormat saya,\n${name}`;
    return `${header}\n\nPerihal: Lamaran Kerja — ${role}\n\n${p1}\n\n${p2}\n\n${p3}`;
  }

  // ==================== ARCHIVE RENDERER & 0ms OPTIMISTIC CRUD ====================
  function updateArchiveStatsUi() {
    const totEl = document.getElementById('cv-stat-total');
    const bestEl = document.getElementById('cv-stat-best');
    if (totEl) totEl.innerText = String(state.stats.total_count || 0);
    if (bestEl) bestEl.innerText = `${state.stats.best_ats || 0}/100`;
  }

  function recomputeStats() {
    const items = state.items || [];
    const best = items.reduce((mx, x) => Math.max(mx, Number(x.ats_score) || 0), 0);
    state.stats = { total_count: items.length, best_ats: best };
  }

  function renderArchiveList() {
    const box = document.getElementById('cv-archive-list');
    const emptyEl = document.getElementById('cv-archive-empty');
    if (!box || !emptyEl) return;

    updateArchiveStatsUi();

    const q = (state.searchQuery || '').trim().toLowerCase();
    const filtered = state.items.filter((it) => {
      if (!q) return true;
      const hay = `${it.title || ''} ${it.full_name || ''} ${it.target_role || ''}`.toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      box.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    box.innerHTML = filtered.map((item) => {
      const score = Number(item.ats_score) || 0;
      const scoreCls = score >= 85
        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
        : score >= 65
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-rose-50 text-rose-700 border-rose-200';
      const tpl = CV_TEMPLATES[item.template] || CV_TEMPLATES.harvard;

      return `
        <div class="cv-card p-3.5 space-y-3">
          <div class="flex items-start justify-between gap-2.5">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#152447]/10 text-[#152447]">${escapeHtml(tpl.label)}</span>
                <span class="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-100 text-slate-600 uppercase">${escapeHtml(item.language || 'id')}</span>
              </div>
              <h4 class="text-sm font-extrabold text-[#152447] truncate mt-1">${escapeHtml(item.title || item.full_name)}</h4>
              <p class="text-xs font-semibold text-slate-600 truncate">${escapeHtml(item.full_name)}${item.target_role ? ` · ${escapeHtml(item.target_role)}` : ''}</p>
            </div>
            <div class="text-right shrink-0">
              <span class="inline-block px-2.5 py-1 rounded-full border text-[10.5px] font-extrabold cv-num ${scoreCls}">ATS ${score}/100</span>
            </div>
          </div>

          <div class="flex items-center gap-1.5 pt-2 border-t border-slate-100">
            <button type="button" onclick="cv.openItemPreview(${item.id})" class="cv-btn-cobalt flex-1 py-2 px-2 rounded-xl text-[11px] font-extrabold">Pratinjau / Ekspor</button>
            <button type="button" onclick="cv.editCv(${item.id})" class="cv-btn-vellum flex-1 py-2 px-2 rounded-xl text-[11px] font-extrabold">Edit</button>
            <button type="button" onclick="cv.duplicateCv(${item.id})" class="cv-btn-vellum px-2.5 py-2 rounded-xl text-[11px] font-extrabold shrink-0">Duplikat</button>
            <button type="button" onclick="cv.openDeleteConfirm(${item.id})" aria-label="Hapus" class="cv-press w-8 h-8 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
              </svg>
            </button>
          </div>
        </div>`;
    }).join('');
  }

  async function fetchItems() {
    try {
      const data = await apiFetch('/api/cv/items', { method: 'GET' });
      const serverItems = Array.isArray(data.items) ? data.items : [];
      const pendingTemps = state.items.filter((x) => Number(x.id) < 0);
      state.items = [...pendingTemps, ...serverItems];
      if (data.stats && pendingTemps.length === 0) state.stats = data.stats;
      else recomputeStats();
      renderArchiveList();
    } catch (e) {}
  }

  // ==================== HTML A4 PREVIEW RENDERER ====================
  function renderHtmlCvPreview(cvData) {
    const paper = document.getElementById('cv-preview-paper');
    if (!paper) return;
    const tpl = CV_TEMPLATES[cvData.template] || CV_TEMPLATES.harvard;
    const lang = cvData.language === 'en' ? 'en' : 'id';
    const labels = SECTION_LABELS[lang];
    const alignCls = tpl.id === 'harvard' ? 'text-center' : 'text-left';
    const fontFamily = tpl.serif ? 'Georgia, Cambria, "Times New Roman", serif' : '"Plus Jakarta Sans", sans-serif';

    const contacts = [cvData.location, cvData.phone, cvData.email, cvData.linkedin, cvData.portfolio]
      .filter((x) => String(x || '').trim())
      .map((x) => escapeHtml(x));

    const expHtml = (cvData.experience || [])
      .filter((e) => (e.role || '').trim() || (e.company || '').trim() || (e.bullets || '').trim())
      .map((e) => {
        const bullets = String(e.bullets || '').split(/\r?\n/).map((b) => b.trim().replace(/^[•\-*]\s*/, '')).filter(Boolean);
        return `
          <div class="space-y-0.5">
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-bold text-slate-900">${escapeHtml([e.role, e.company].filter(Boolean).join(' - '))}</span>
              <span class="text-[9.5px] text-slate-500 shrink-0">${escapeHtml(e.period)}</span>
            </div>
            ${bullets.length ? `<ul class="list-disc pl-4 space-y-0.5 text-slate-700">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
          </div>`;
      }).join('');

    const eduHtml = (cvData.education || [])
      .filter((ed) => (ed.school || '').trim() || (ed.degree || '').trim())
      .map((ed) => `
        <div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-bold text-slate-900">${escapeHtml(ed.school)}</span>
            <span class="text-[9.5px] text-slate-500 shrink-0">${escapeHtml(ed.period)}</span>
          </div>
          <div class="text-slate-600">${escapeHtml([ed.degree, ed.gpa ? `IPK ${ed.gpa}` : ''].filter(Boolean).join(' | '))}</div>
        </div>
      `).join('');

    const skills = (cvData.skills || []).filter((s) => String(s || '').trim());
    const projs = (cvData.projects || []).filter((p) => (p.name || '').trim());

    paper.innerHTML = `
      <div style="font-family:${fontFamily};" class="space-y-3 text-[10.5px] leading-snug">
        <div class="${alignCls} pb-2" style="${tpl.id === 'executive' ? `border-bottom:2px solid ${tpl.accent};` : ''}">
          <div class="text-base font-black tracking-tight" style="color:${tpl.accent};">${escapeHtml(cvData.full_name || 'Nama Lengkap')}</div>
          ${cvData.target_role ? `<div class="text-[11px] font-bold text-slate-600">${escapeHtml(cvData.target_role)}</div>` : ''}
          ${contacts.length ? `<div class="text-[9.5px] text-slate-500 mt-1">${contacts.join(' | ')}</div>` : ''}
        </div>

        ${cvData.summary ? `
          <div class="space-y-1">
            <div class="text-[10px] font-extrabold border-b border-slate-300 pb-0.5" style="color:${tpl.accent};">${labels.summary}</div>
            <p class="text-slate-700">${escapeHtml(cvData.summary)}</p>
          </div>` : ''}

        ${expHtml ? `
          <div class="space-y-1.5">
            <div class="text-[10px] font-extrabold border-b border-slate-300 pb-0.5" style="color:${tpl.accent};">${labels.experience}</div>
            ${expHtml}
          </div>` : ''}

        ${eduHtml ? `
          <div class="space-y-1.5">
            <div class="text-[10px] font-extrabold border-b border-slate-300 pb-0.5" style="color:${tpl.accent};">${labels.education}</div>
            ${eduHtml}
          </div>` : ''}

        ${skills.length ? `
          <div class="space-y-1">
            <div class="text-[10px] font-extrabold border-b border-slate-300 pb-0.5" style="color:${tpl.accent};">${labels.skills}</div>
            <p class="text-slate-700">${skills.map((s) => escapeHtml(s)).join(' · ')}</p>
          </div>` : ''}

        ${projs.length ? `
          <div class="space-y-1.5">
            <div class="text-[10px] font-extrabold border-b border-slate-300 pb-0.5" style="color:${tpl.accent};">${labels.projects}</div>
            ${projs.map((p) => `<div><div class="font-bold text-slate-900">${escapeHtml(p.name)}</div>${p.detail ? `<div class="text-slate-600">${escapeHtml(p.detail)}</div>` : ''}</div>`).join('')}
          </div>` : ''}
      </div>
    `;
  }

  // ==================== SHEETS & 1:1 SWIPE ====================
  function openSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('cv-open'));
  }

  function closeSheet(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('cv-open');
    setTimeout(() => {
      el.classList.add('hidden');
      const panel = el.querySelector('.cv-sheet-panel');
      const backdrop = el.querySelector('.cv-sheet-backdrop');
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
    if (!handle || handle.dataset.cvSwipeBound) return;
    handle.dataset.cvSwipeBound = '1';
    let startY = 0;
    let startTime = 0;
    let lastDy = 0;
    let tracking = false;

    const getLayers = () => {
      const modal = handle.closest('.cv-sheet-modal');
      return {
        panel: modal ? modal.querySelector('.cv-sheet-panel') : null,
        backdrop: modal ? modal.querySelector('.cv-sheet-backdrop') : null,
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

  async function downloadEndpointFile(url, opts, filename) {
    const resp = await fetch(withUserId(url), opts || { method: 'GET', cache: 'no-store' });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error || 'Gagal mengunduh berkas');
    }
    const blob = await resp.blob();
    triggerBlobDownload(blob, filename);
  }

  // ==================== PUBLIC CONTROLLER ====================
  const cv = {
    init() {
      state.userId = resolveUserId();
      if (!state.initialized) {
        state.initialized = true;
        populateBuilderInputs();
        attachSwipeDismiss('cv-preview-drag-handle', () => cv.closePreviewSheet());
      }
      fetchItems();
    },

    switchMode(mode) {
      const modes = ['builder', 'letter', 'archive'];
      const idx = modes.indexOf(mode);
      if (idx < 0) return;
      state.mode = mode;
      haptic('light');

      const thumb = document.getElementById('cv-mode-thumb');
      if (thumb) thumb.style.transform = `translateX(${idx * 100}%)`;

      modes.forEach((m) => {
        const panel = document.getElementById(`cv-tab-${m}`);
        const btn = document.getElementById(`cv-mode-${m}`);
        const active = m === mode;
        if (panel) panel.classList.toggle('hidden', !active);
        if (btn) {
          btn.className = active
            ? 'cv-press relative z-10 py-2 px-2 rounded-xl text-xs font-extrabold text-white'
            : 'cv-press relative z-10 py-2 px-2 rounded-xl text-xs font-bold text-slate-600';
        }
      });

      const bar = document.getElementById('cv-floating-bar');
      if (bar) bar.classList.toggle('hidden', mode !== 'builder');

      if (mode === 'archive') {
        renderArchiveList();
        fetchItems();
      }
    },

    toggleSection(secKey) {
      const secEl = document.getElementById(`cv-sec-${secKey}`);
      const chevEl = document.getElementById(`cv-chev-${secKey}`);
      if (!secEl) return;
      const willOpen = secEl.classList.contains('hidden');
      secEl.classList.toggle('hidden', !willOpen);
      state.openSections[secKey] = willOpen;
      if (chevEl) chevEl.style.transform = willOpen ? 'rotate(180deg)' : 'rotate(0deg)';
    },

    setLanguage(lang) {
      state.form.language = lang === 'en' ? 'en' : 'id';
      haptic('light');
      syncTopOptions();
    },

    setTemplate(tpl) {
      if (!CV_TEMPLATES[tpl]) return;
      state.form.template = tpl;
      haptic('light');
      syncTopOptions();
    },

    onFieldChange() {
      state.form.title = getVal('cv-f-title') || 'CV Utama';
      state.form.full_name = getVal('cv-f-name');
      state.form.target_role = getVal('cv-f-role');
      state.form.email = getVal('cv-f-email');
      state.form.phone = getVal('cv-f-phone');
      state.form.location = getVal('cv-f-location');
      state.form.linkedin = getVal('cv-f-linkedin');
      state.form.portfolio = getVal('cv-f-portfolio');
      state.form.summary = getVal('cv-f-summary');
      updateAtsGauge();
    },

    applySummarySample(kind) {
      const lang = state.form.language === 'en' ? 'en' : 'id';
      const txt = (SUMMARY_SAMPLES[kind] && SUMMARY_SAMPLES[kind][lang]) || SUMMARY_SAMPLES.freshgrad[lang];
      state.form.summary = txt;
      setVal('cv-f-summary', txt);
      haptic('light');
      updateAtsGauge();
    },

    onExpChange(idx, field, val) {
      if (!state.form.experience[idx]) return;
      state.form.experience[idx][field] = String(val || '');
      updateAtsGauge();
    },

    addExperience() {
      haptic('light');
      state.form.experience.push({ role: '', company: '', period: '', location: '', bullets: '' });
      renderExperienceList();
      updateAtsGauge();
    },

    removeExperience(idx) {
      if (state.form.experience.length <= 1) return;
      haptic('light');
      state.form.experience.splice(idx, 1);
      renderExperienceList();
      updateAtsGauge();
    },

    onEduChange(idx, field, val) {
      if (!state.form.education[idx]) return;
      state.form.education[idx][field] = String(val || '');
      updateAtsGauge();
    },

    addEducation() {
      haptic('light');
      state.form.education.push({ school: '', degree: '', period: '', gpa: '' });
      renderEducationList();
      updateAtsGauge();
    },

    removeEducation(idx) {
      if (state.form.education.length <= 1) return;
      haptic('light');
      state.form.education.splice(idx, 1);
      renderEducationList();
      updateAtsGauge();
    },

    onProjChange(idx, field, val) {
      if (!state.form.projects[idx]) return;
      state.form.projects[idx][field] = String(val || '');
      updateAtsGauge();
    },

    addProject() {
      haptic('light');
      state.form.projects.push({ name: '', detail: '' });
      renderProjectList();
      updateAtsGauge();
    },

    removeProject(idx) {
      haptic('light');
      state.form.projects.splice(idx, 1);
      renderProjectList();
      updateAtsGauge();
    },

    addSkillFromInput() {
      const inp = document.getElementById('cv-skill-input');
      if (!inp) return;
      const parts = String(inp.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (parts.length === 0) return;
      parts.forEach((p) => {
        if (!state.form.skills.some((x) => x.toLowerCase() === p.toLowerCase())) {
          state.form.skills.push(p);
        }
      });
      inp.value = '';
      haptic('light');
      renderSkillsChips();
      updateAtsGauge();
    },

    quickAddSkill(skillName) {
      if (!skillName) return;
      if (!state.form.skills.some((x) => x.toLowerCase() === skillName.toLowerCase())) {
        state.form.skills.push(skillName);
        haptic('light');
        renderSkillsChips();
        updateAtsGauge();
      }
    },

    removeSkill(idx) {
      haptic('light');
      state.form.skills.splice(idx, 1);
      renderSkillsChips();
      updateAtsGauge();
    },

    onLetterChange() {
      state.form.cover_letter = {
        company: getVal('cv-cl-company'),
        role: getVal('cv-cl-role'),
        hr_name: getVal('cv-cl-hr'),
        source: getVal('cv-cl-source'),
        lang: getVal('cv-cl-lang') || 'id',
        tone: getVal('cv-cl-tone') || 'formal',
        body: getVal('cv-cl-body'),
      };
    },

    composeLetterFromCv() {
      cv.onFieldChange();
      cv.onLetterChange();
      const txt = composeLetterText();
      state.form.cover_letter.body = txt;
      setVal('cv-cl-body', txt);
      haptic('medium');
      notify('Surat lamaran berhasil disusun');
    },

    async copyLetter() {
      cv.onLetterChange();
      const txt = state.form.cover_letter.body || '';
      if (!txt.trim()) {
        notify('Peringatan: Isi surat lamaran masih kosong');
        return;
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
        } else {
          throw new Error('fallback');
        }
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta);
      }
      haptic('light');
      notify('Surat lamaran disalin ke clipboard');
    },

    resetDraft() {
      state.form = defaultDraft();
      populateBuilderInputs();
    },

    // ==================== SAVE / EDIT / DUPLICATE / DELETE (0ms OPTIMISTIC) ====================
    saveCv() {
      cv.onFieldChange();
      cv.onLetterChange();
      if (!state.form.full_name) {
        notify('Peringatan: Nama lengkap wajib diisi');
        return;
      }

      const ats = computeAtsScore(state.form);
      const payload = Object.assign({}, state.form, { ats_score: ats.score });
      delete payload.editId;

      haptic('medium');
      if (state.form.editId) {
        const targetId = state.form.editId;
        if (Number(targetId) < 0) {
          notify('Memproses sinkronisasi server, coba sesaat lagi');
          return;
        }
        const idx = state.items.findIndex((x) => x.id === targetId);
        const backup = idx >= 0 ? Object.assign({}, state.items[idx]) : null;
        if (idx >= 0) {
          state.items[idx] = Object.assign({}, state.items[idx], payload, { id: targetId });
          recomputeStats();
          renderArchiveList();
        }
        notify('CV berhasil diperbarui');

        apiFetch(`/api/cv/items/${targetId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.item) {
              const i2 = state.items.findIndex((x) => x.id === targetId);
              if (i2 >= 0) state.items[i2] = res.item;
              if (res.stats) state.stats = res.stats;
              renderArchiveList();
            }
          })
          .catch((err) => {
            if (backup && idx >= 0) state.items[idx] = backup;
            recomputeStats();
            renderArchiveList();
            notify(`Gagal memperbarui CV: ${err.message || ''}`);
          });
      } else {
        const tempId = tempIdSeq--;
        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        const optimisticItem = Object.assign({}, payload, {
          id: tempId,
          created_at: nowStr,
          updated_at: nowStr,
        });
        state.items.unshift(optimisticItem);
        recomputeStats();
        renderArchiveList();
        notify('CV berhasil disimpan ke Arsip');

        apiFetch('/api/cv/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
          .then((res) => {
            if (res && res.item) {
              const idx = state.items.findIndex((x) => x.id === tempId);
              if (idx >= 0) state.items[idx] = res.item;
              if (res.stats) state.stats = res.stats;
              renderArchiveList();
            }
          })
          .catch((err) => {
            state.items = state.items.filter((x) => x.id !== tempId);
            recomputeStats();
            renderArchiveList();
            notify(`Gagal menyimpan CV: ${err.message || ''}`);
          });
      }
    },

    editCv(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      haptic('light');
      state.form = Object.assign(defaultDraft(), item, {
        editId: item.id,
        experience: (item.experience && item.experience.length) ? item.experience.map((x) => Object.assign({}, x)) : [{ role: '', company: '', period: '', location: '', bullets: '' }],
        education: (item.education && item.education.length) ? item.education.map((x) => Object.assign({}, x)) : [{ school: '', degree: '', period: '', gpa: '' }],
        skills: Array.isArray(item.skills) ? [...item.skills] : [],
        projects: (item.projects && item.projects.length) ? item.projects.map((x) => Object.assign({}, x)) : [],
        cover_letter: Object.assign(defaultDraft().cover_letter, item.cover_letter || {}),
      });
      populateBuilderInputs();
      cv.switchMode('builder');
    },

    duplicateCv(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      haptic('light');
      state.form = Object.assign(defaultDraft(), item, {
        editId: null,
        title: `${item.title || 'CV'} (Salinan)`,
        experience: (item.experience || []).map((x) => Object.assign({}, x)),
        education: (item.education || []).map((x) => Object.assign({}, x)),
        skills: [...(item.skills || [])],
        projects: (item.projects || []).map((x) => Object.assign({}, x)),
        cover_letter: Object.assign(defaultDraft().cover_letter, item.cover_letter || {}),
      });
      populateBuilderInputs();
      cv.switchMode('builder');
      notify('Versi CV diduplikasi ke Editor');
    },

    setSearch(q) {
      state.searchQuery = String(q || '');
      renderArchiveList();
    },

    openDeleteConfirm(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      if (Number(item.id) < 0) {
        notify('Memproses sinkronisasi server, coba sesaat lagi');
        return;
      }
      state.pendingDeleteId = itemId;
      const desc = document.getElementById('cv-delete-desc');
      if (desc) {
        desc.innerText = `CV "${item.title || item.full_name}" akan dihapus permanen dan tidak bisa dikembalikan.`;
      }
      haptic('light');
      openSheet('cv-delete-modal');
    },

    closeDeleteConfirm() {
      state.pendingDeleteId = null;
      closeSheet('cv-delete-modal');
    },

    async confirmDeleteCv() {
      const targetId = state.pendingDeleteId;
      cv.closeDeleteConfirm();
      if (!targetId) return;

      const idx = state.items.findIndex((x) => x.id === targetId);
      if (idx < 0) return;
      const removed = state.items[idx];

      state.items.splice(idx, 1);
      haptic('medium');
      recomputeStats();
      renderArchiveList();
      notify('CV berhasil dihapus dari arsip');

      try {
        const res = await apiFetch(`/api/cv/items/${targetId}`, { method: 'DELETE' });
        if (res && res.stats) state.stats = res.stats;
        updateArchiveStatsUi();
      } catch (err) {
        state.items.splice(idx, 0, removed);
        recomputeStats();
        renderArchiveList();
        notify(`Gagal menghapus CV: ${err.message || ''}`);
      }
    },

    // ==================== PREVIEW & EXPORTS ====================
    openPreviewSheet() {
      cv.onFieldChange();
      state.previewTarget = { id: state.form.editId > 0 ? state.form.editId : null, cv: Object.assign({}, state.form) };
      renderHtmlCvPreview(state.form);
      haptic('light');
      openSheet('cv-preview-sheet');
    },

    openItemPreview(itemId) {
      const item = state.items.find((x) => x.id === itemId);
      if (!item) return;
      state.previewTarget = { id: item.id > 0 ? item.id : null, cv: item };
      renderHtmlCvPreview(item);
      haptic('light');
      openSheet('cv-preview-sheet');
    },

    closePreviewSheet() {
      closeSheet('cv-preview-sheet');
    },

    async downloadDraftPdf() {
      cv.onFieldChange();
      if (!state.form.full_name) {
        notify('Peringatan: Isi nama lengkap Anda terlebih dahulu');
        return;
      }
      try {
        notify('Menyiapkan berkas PDF CV...');
        const slug = (state.form.full_name || 'CV_ATS').replace(/[^a-zA-Z0-9_-]+/g, '_');
        await downloadEndpointFile('/api/cv/preview-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state.form),
        }, `CV_${slug}.pdf`);
        notify('PDF CV ATS berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PDF: ${err.message || ''}`);
      }
    },

    async downloadDraftDocx() {
      cv.onFieldChange();
      if (!state.form.full_name) {
        notify('Peringatan: Isi nama lengkap Anda terlebih dahulu');
        return;
      }
      try {
        notify('Menyiapkan berkas DOCX...');
        const slug = (state.form.full_name || 'CV_ATS').replace(/[^a-zA-Z0-9_-]+/g, '_');
        await downloadEndpointFile('/api/cv/preview-docx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(state.form),
        }, `CV_${slug}.docx`);
        notify('Word DOCX CV ATS berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh DOCX: ${err.message || ''}`);
      }
    },

    async downloadPreviewPdf() {
      const t = state.previewTarget;
      if (!t) return;
      try {
        notify('Menyiapkan berkas PDF...');
        const slug = (t.cv.full_name || 'CV_ATS').replace(/[^a-zA-Z0-9_-]+/g, '_');
        if (t.id) {
          await downloadEndpointFile(`/api/cv/items/${t.id}/pdf`, { method: 'GET', cache: 'no-store' }, `CV_${slug}.pdf`);
        } else {
          await downloadEndpointFile('/api/cv/preview-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t.cv) }, `CV_${slug}.pdf`);
        }
        notify('PDF berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PDF: ${err.message || ''}`);
      }
    },

    async downloadPreviewDocx() {
      const t = state.previewTarget;
      if (!t) return;
      try {
        notify('Menyiapkan berkas DOCX...');
        const slug = (t.cv.full_name || 'CV_ATS').replace(/[^a-zA-Z0-9_-]+/g, '_');
        if (t.id) {
          await downloadEndpointFile(`/api/cv/items/${t.id}/docx`, { method: 'GET', cache: 'no-store' }, `CV_${slug}.docx`);
        } else {
          await downloadEndpointFile('/api/cv/preview-docx', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(t.cv) }, `CV_${slug}.docx`);
        }
        notify('Word DOCX berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh DOCX: ${err.message || ''}`);
      }
    },

    async downloadLetterPdf() {
      cv.onFieldChange();
      cv.onLetterChange();
      const body = state.form.cover_letter.body || '';
      if (!body.trim()) {
        notify('Peringatan: Susun atau tulis isi surat lamaran terlebih dahulu');
        return;
      }
      try {
        notify('Menyiapkan PDF Surat Lamaran...');
        const slug = (state.form.cover_letter.company || 'Lamaran').replace(/[^a-zA-Z0-9_-]+/g, '_');
        await downloadEndpointFile('/api/cv/cover-letter/pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: state.form.full_name || 'Pelamar',
            location: state.form.location,
            phone: state.form.phone,
            email: state.form.email,
            company: state.form.cover_letter.company,
            body,
          }),
        }, `Surat_Lamaran_${slug}.pdf`);
        notify('PDF Surat Lamaran berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh PDF: ${err.message || ''}`);
      }
    },

    async downloadLetterDocx() {
      cv.onFieldChange();
      cv.onLetterChange();
      const body = state.form.cover_letter.body || '';
      if (!body.trim()) {
        notify('Peringatan: Susun atau tulis isi surat lamaran terlebih dahulu');
        return;
      }
      try {
        notify('Menyiapkan DOCX Surat Lamaran...');
        const slug = (state.form.cover_letter.company || 'Lamaran').replace(/[^a-zA-Z0-9_-]+/g, '_');
        await downloadEndpointFile('/api/cv/cover-letter/docx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            full_name: state.form.full_name || 'Pelamar',
            location: state.form.location,
            phone: state.form.phone,
            email: state.form.email,
            company: state.form.cover_letter.company,
            body,
          }),
        }, `Surat_Lamaran_${slug}.docx`);
        notify('DOCX Surat Lamaran berhasil diunduh');
      } catch (err) {
        notify(`Gagal mengunduh DOCX: ${err.message || ''}`);
      }
    },

    async sendDraftTelegram(kind, fmt) {
      cv.onFieldChange();
      cv.onLetterChange();
      try {
        notify('Memproses pengiriman ke Telegram...');
        if (kind === 'cover_letter') {
          await apiFetch('/api/cv/send-telegram', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              kind: 'cover_letter',
              format: fmt || 'pdf',
              letter: {
                full_name: state.form.full_name || 'Pelamar',
                location: state.form.location,
                phone: state.form.phone,
                email: state.form.email,
                company: state.form.cover_letter.company,
                body: state.form.cover_letter.body,
              },
            }),
          });
        } else {
          if (!state.form.full_name) {
            notify('Peringatan: Isi nama lengkap Anda terlebih dahulu');
            return;
          }
          await apiFetch('/api/cv/send-telegram', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind: 'cv', format: fmt || 'pdf', cv: state.form }),
          });
        }
        notify('Dokumen berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim: ${err.message || ''}`);
      }
    },

    async sendPreviewTelegram() {
      const t = state.previewTarget;
      if (!t) return;
      try {
        notify('Memproses pengiriman ke Telegram...');
        const body = t.id ? { kind: 'cv', format: 'pdf', item_id: t.id } : { kind: 'cv', format: 'pdf', cv: t.cv };
        await apiFetch('/api/cv/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        notify('CV berhasil dikirim ke chat Telegram');
      } catch (err) {
        notify(`Gagal mengirim: ${err.message || ''}`);
      }
    },
  };

  window.cv = cv;
  window.ShedapCV = cv;
  window.cvInitApp = function () {
    cv.init();
  };
})();
