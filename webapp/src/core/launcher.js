    // Inisialisasi Telegram WebApp
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor('#0B0D12');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#0B0D12');
      if (tg.BackButton) {
        try { tg.BackButton.hide(); } catch(e) {}
      }
      try {
        if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
          const u = tg.initDataUnsafe.user;
          const initial = (u.first_name || 'S').charAt(0).toUpperCase();
          const avatarEl = document.getElementById('header-avatar-initial');
          if (avatarEl) avatarEl.innerText = initial;
          const modalAvatar = document.getElementById('account-modal-avatar');
          if (modalAvatar) modalAvatar.innerText = initial;
          const modalUser = document.getElementById('account-modal-user');
          if (modalUser) modalUser.innerText = `${u.first_name} ${u.last_name || ''}`.trim();

          const homeAvatar = document.getElementById('home-avatar-initial');
          if (homeAvatar) homeAvatar.innerText = initial;
          const homeGreeting = document.getElementById('home-greeting');
          if (homeGreeting && u.first_name) homeGreeting.innerText = `Hai, ${u.first_name}`;
        }
      } catch (e) {}
      updateHomeInsight();
    }

    // ==================== 0. GLOBAL BESPOKE SOLID TOAST NOTIFICATION ENGINE ====================
    function getCustomToastIcon(formatKey, statusType, rawIcon) {
      if (formatKey === 'docx') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-blue-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="9" y1="14" x2="15" y2="14"></line>
              <line x1="9" y1="17" x2="13" y2="17"></line>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-blue-950 text-[8px] font-black tracking-tighter border border-blue-400/40 text-blue-200">DOCX</span>
          </div>`;
      }
      if (formatKey === 'pdf') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-rose-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-rose-950 text-[8px] font-black tracking-tighter border border-rose-400/40 text-rose-200">PDF</span>
          </div>`;
      }
      if (formatKey === 'srt') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="3"></rect>
              <path d="M7 15h3M7 11h5M7 7h10"></path>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-indigo-950 text-[8px] font-black tracking-tighter border border-indigo-400/40 text-indigo-200">SRT</span>
          </div>`;
      }
      if (formatKey === 'vtt') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-teal-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="3"></rect>
              <path d="M6 10l2 4 2-4"></path>
              <path d="M14 10v4"></path>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-teal-950 text-[8px] font-black tracking-tighter border border-teal-400/40 text-teal-200">VTT</span>
          </div>`;
      }
      if (formatKey === 'csv') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"></rect>
              <path d="M3 9h18M3 15h18M9 3v18M15 3v18"></path>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-emerald-950 text-[8px] font-black tracking-tighter border border-emerald-400/40 text-emerald-200">CSV</span>
          </div>`;
      }
      if (formatKey === 'json') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-600 to-amber-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <span class="font-mono font-black text-sm text-amber-100">{ ; }</span>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-amber-950 text-[8px] font-black tracking-tighter border border-amber-400/40 text-amber-200">JSON</span>
          </div>`;
      }
      if (formatKey === 'txt') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 flex flex-col items-center justify-center text-white shadow-sm shrink-0 relative">
            <svg class="w-5 h-5 text-white/95" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="8" y1="13" x2="16" y2="13"></line>
            </svg>
            <span class="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded bg-slate-950 text-[8px] font-black tracking-tighter border border-slate-400/40 text-slate-200">TXT</span>
          </div>`;
      }

      if (statusType === 'loading') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3"></circle>
              <path class="opacity-100" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          </div>`;
      }
      if (statusType === 'download') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
          </div>`;
      }
      if (statusType === 'success') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>`;
      }
      if (statusType === 'warning') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </div>`;
      }
      if (statusType === 'error') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </div>`;
      }
      if (statusType === 'copy') {
        return `
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center text-white shadow-sm shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect>
              <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path>
            </svg>
          </div>`;
      }

      return `
        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-sm shrink-0">
          <span class="text-base">${rawIcon || '⚡'}</span>
        </div>`;
    }

    const TOAST_ACCENT_GRADIENTS = {
      docx: 'linear-gradient(90deg, #2563EB, #1D4ED8)',
      pdf: 'linear-gradient(90deg, #E11D48, #BE123C)',
      srt: 'linear-gradient(90deg, #6366F1, #4F46E5)',
      vtt: 'linear-gradient(90deg, #0D9488, #0F766E)',
      csv: 'linear-gradient(90deg, #059669, #047857)',
      json: 'linear-gradient(90deg, #D97706, #B45309)',
      txt: 'linear-gradient(90deg, #64748B, #475569)',
      loading: 'linear-gradient(90deg, #6366F1, #818CF8)',
      download: 'linear-gradient(90deg, #0EA5E9, #2563EB)',
      success: 'linear-gradient(90deg, #10B981, #059669)',
      warning: 'linear-gradient(90deg, #F59E0B, #D97706)',
      error: 'linear-gradient(90deg, #EF4444, #DC2626)',
      default: 'linear-gradient(90deg, #6366F1, #0EA5E9)'
    };

    window.dismissGlobalToast = function () {
      const toast = document.getElementById('toast-container');
      if (!toast) return;
      toast.classList.remove('toast-visible');
      toast.classList.add('toast-hidden');
      clearTimeout(window._toastTimeout);
    };

    window.showToast = function (text, icon = '', duration = 3200, subtext = '', format = '') {
      const toast = document.getElementById('toast-container');
      const toastBody = document.getElementById('toast-body');
      const toastText = document.getElementById('toast-text');
      const toastSubtext = document.getElementById('toast-subtext');
      const toastIconTile = document.getElementById('toast-icon-tile');
      const toastProgress = document.getElementById('toast-progress');
      if (!toast || !toastText) return;

      let finalTitle = text || '';
      let finalSub = subtext || '';
      let statusType = 'default';

      // 1. Deteksi Format File (.docx, .pdf, .srt, .vtt, .json, .csv, .txt)
      const combinedSearch = `${format} ${finalTitle} ${finalSub}`.toLowerCase();
      let detectedFormat = '';
      const knownFormats = ['docx', 'pdf', 'srt', 'vtt', 'json', 'csv', 'txt'];
      for (const fmt of knownFormats) {
        if (combinedSearch.includes(fmt)) {
          detectedFormat = fmt;
          break;
        }
      }

      // 2. Deteksi Status Aksi
      const lowerText = finalTitle.toLowerCase();
      if (icon === '⏳' || lowerText.includes('menyiapkan') || lowerText.includes('memproses')) {
        statusType = 'loading';
        if (!finalSub && lowerText.includes('menyiapkan berkas')) {
          finalSub = finalTitle.replace(/menyiapkan berkas\s*/i, '').replace(/\.{2,}$/, '').trim();
          finalTitle = 'Menyiapkan Berkas';
        }
      } else if (icon === '💾' || icon === '📥' || icon === '⬇️' || lowerText.includes('mengunduh') || lowerText.includes('unduhan')) {
        statusType = 'download';
        if (!finalSub && lowerText.includes('mengunduh')) {
          finalSub = finalTitle.replace(/mengunduh\s*/i, '').replace(/\.{2,}$/, '').trim();
          finalTitle = 'Mengunduh Berkas';
        } else if (!finalSub && lowerText.includes('unduhan') && lowerText.includes('telegram')) {
          finalSub = finalTitle.replace(/unduhan\s*/i, '').replace(/diproses telegram\.{0,}/i, '').trim() + ' (Telegram)';
          finalTitle = 'Unduhan Diproses';
        }
      } else if (icon === '✅' || icon === '🎉' || lowerText.includes('berhasil') || lowerText.includes('tersimpan')) {
        statusType = 'success';
      } else if (icon === '⚠️' || lowerText.includes('peringatan') || lowerText.includes('belum didukung')) {
        statusType = 'warning';
      } else if (icon === '❌' || lowerText.includes('error') || lowerText.includes('gagal')) {
        statusType = 'error';
      } else if (icon === '📋' || lowerText.includes('disalin')) {
        statusType = 'copy';
        if (!finalSub && lowerText.includes('disalin')) finalSub = 'Siap ditempel ke aplikasi lain';
      }

      // 3. Set Text & Subtext
      toastText.innerText = finalTitle;
      if (toastSubtext) {
        if (finalSub) {
          toastSubtext.innerText = finalSub;
          toastSubtext.classList.remove('hidden');
        } else {
          toastSubtext.innerText = '';
          toastSubtext.classList.add('hidden');
        }
      }

      // 4. Adaptasi Tema Solid (Tanpa Transparansi)
      const isSpotify = document.body.classList.contains('spotify-mode');
      const isLightScreen = (typeof currentActiveApp !== 'undefined' && (currentActiveApp === 'transcribe' || currentActiveApp === 'converter' || currentActiveApp === 'qr' || currentActiveApp === 'pasfoto' || currentActiveApp === 'habit'));

      if (toastBody) {
        if (isLightScreen && !isSpotify) {
          toastBody.classList.remove('toast-theme-dark');
          toastBody.classList.add('toast-theme-light');
        } else {
          toastBody.classList.remove('toast-theme-light');
          toastBody.classList.add('toast-theme-dark');
        }
      }

      // 5. Render Bespoke Format Icon
      if (toastIconTile) {
        if (isSpotify) {
          toastIconTile.innerHTML = '';
          toastIconTile.style.display = 'none';
        } else {
          toastIconTile.style.display = 'flex';
          toastIconTile.innerHTML = getCustomToastIcon(detectedFormat, statusType, icon);
        }
      }

      // 6. Set Accent Gradient & Micro-Progress Bar
      if (toastProgress) {
        const accentBg = TOAST_ACCENT_GRADIENTS[detectedFormat] || TOAST_ACCENT_GRADIENTS[statusType] || TOAST_ACCENT_GRADIENTS.default;
        toastProgress.style.background = accentBg;
        toastProgress.style.transition = 'none';
        toastProgress.style.width = '100%';
        requestAnimationFrame(() => {
          toastProgress.style.transition = `width ${duration}ms linear`;
          toastProgress.style.width = '0%';
        });
      }

      // 7. Animasi Muncul
      toast.classList.remove('toast-hidden', 'opacity-0', '-translate-y-4', '-translate-y-6', 'scale-95');
      toast.classList.add('toast-visible');

      try {
        if (typeof hapticFeedback === 'function') hapticFeedback('light');
      } catch (e) {}

      clearTimeout(window._toastTimeout);
      window._toastTimeout = setTimeout(() => {
        window.dismissGlobalToast();
      }, duration);
    };

    // ==================== 1. SHARED CORE HELPERS & APP REGISTRY ====================
    function hapticFeedback(style) {
      if (window.Telegram?.WebApp?.HapticFeedback) {
        try {
          if (style === 'success' || style === 'error' || style === 'warning') {
            window.Telegram.WebApp.HapticFeedback.notificationOccurred(style);
            return;
          }
          if (style === 'light') window.Telegram.WebApp.HapticFeedback.impactOccurred('light');
          else if (style === 'medium') window.Telegram.WebApp.HapticFeedback.impactOccurred('medium');
          else if (style === 'heavy') window.Telegram.WebApp.HapticFeedback.impactOccurred('heavy');
          else if (style === 'rigid') window.Telegram.WebApp.HapticFeedback.impactOccurred('rigid');
          else if (style === 'soft') window.Telegram.WebApp.HapticFeedback.impactOccurred('soft');
          else if (style === 'selection') window.Telegram.WebApp.HapticFeedback.selectionChanged();
        } catch (e) {}
      } else if (navigator.vibrate) {
        try {
          if (style === 'success') navigator.vibrate([40, 60, 40]);
          else if (style === 'error') navigator.vibrate([120]);
          else if (style === 'heavy') navigator.vibrate(50);
          else if (style === 'medium') navigator.vibrate(30);
          else if (style === 'light' || style === 'selection') navigator.vibrate(15);
        } catch (e) {}
      }
    }

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    window.hapticFeedback = hapticFeedback;
    window.escapeHtml = escapeHtml;

    let currentActiveApp = 'home';
    let _navSeq = 0;
    const _appLoadPromises = {};
    const _loadedExternalScripts = {};

    const APP_REGISTRY = {
      music: {
        screenId: 'screen-music',
        bundle: 'music',
        title: 'Spotify - Pemutar Web: Musik untuk semua orang',
        spotifyMode: true,
        bg: '#121212',
        color: '#ffffff',
        onOpen: () => {
          if (typeof musicInitApp === 'function') musicInitApp();
          if (typeof switchMusicTab === 'function') switchMusicTab((typeof activeMusicTab !== 'undefined' && activeMusicTab) || 'home');
          if (typeof currentPlaylist !== 'undefined' && currentPlaylist.length === 0 && typeof loadCuratedCategory === 'function') {
            loadCuratedCategory('top_indo', false);
          }
        },
      },
      converter: {
        screenId: 'screen-converter',
        bundle: 'converter',
        title: 'Shedap Convert - Universal File Transcoder',
        bg: '#fafafa',
        color: '#09090b',
        onOpen: () => {
          if (typeof renderFormatChips === 'function') renderFormatChips();
          if (typeof updateFlowIndicator === 'function') updateFlowIndicator();
        },
      },
      kompress: {
        screenId: 'screen-kompress',
        bundle: 'compressor',
        title: 'Shedap Kompress - Smart Media Resizer & Compressor',
        bg: '#fafafa',
        color: '#09090b',
      },
      english: {
        screenId: 'screen-english',
        bundle: 'english',
        title: 'Shedap English - Duolingo 99% Edition',
        extraScripts: ['https://cdnjs.cloudflare.com/ajax/libs/bodymovin/5.12.2/lottie.min.js'],
        getTheme: () => {
          const isDuoDark = (typeof isDuoDarkModeActive === 'function') ? isDuoDarkModeActive() : (localStorage.getItem('duo_theme') === 'dark');
          return { bg: isDuoDark ? '#131F24' : '#FFFFFF', color: isDuoDark ? '#FFFFFF' : '#4B4B4B' };
        },
        onOpen: () => {
          if (typeof initEnglishApp === 'function') initEnglishApp();
        },
      },
      downloader: {
        screenId: 'screen-downloader',
        bundle: 'downloader',
        title: 'SHEDAPDOWNLOADER - Universal Media & Video Downloader',
        bg: '#06070A',
        color: '#F4F4F5',
        onOpen: () => {
          if (typeof initDownloaderApp === 'function') initDownloaderApp();
        },
      },
      transcribe: {
        screenId: 'screen-transcribe',
        bundle: 'transcribe',
        title: 'Shedap Transkrip — Editorial Audio Studio',
        bg: '#0E1015',
        color: '#FFFFFF',
        onOpen: () => {
          if (typeof trInitApp === 'function') trInitApp();
        },
      },
      shedapbackground: {
        screenId: 'screen-shedapbackground',
        bundle: 'shedapbackground',
        title: 'SHEDAPBACKGROUND — AI Background Remover Studio',
        bg: '#FFFFFF',
        color: '#111827',
        onOpen: () => {
          if (typeof sdbInitApp === 'function') sdbInitApp();
        },
      },
      dompet: {
        screenId: 'screen-dompet',
        bundle: 'dompet',
        title: 'ShedapDompet — Catatan Keuangan & Split Bill',
        bg: '#F5F6F8',
        color: '#0F172A',
        onOpen: () => {
          if (typeof dmInitApp === 'function') dmInitApp();
        },
      },
      qr: {
        screenId: 'screen-qr',
        bundle: 'qr',
        title: 'ShedapQR — Atelier & Pemindai Optik',
        bg: '#EFECE6',
        color: '#171614',
        onOpen: () => {
          if (typeof qrInitApp === 'function') qrInitApp();
        },
      },
      pdf: {
        screenId: 'screen-pdf',
        bundle: 'pdf',
        title: 'ShedapPDF — Bordeaux Atelier',
        bg: '#160C10',
        color: '#F9F2F4',
        onOpen: () => {
          if (typeof pdfInitApp === 'function') pdfInitApp();
        },
      },
      pasfoto: {
        screenId: 'screen-pasfoto',
        bundle: 'pasfoto',
        title: 'ShedapPasFoto — Atelier Optik 300 DPI',
        bg: '#E6E8EC',
        color: '#111317',
        onOpen: () => {
          if (typeof pasfotoInitApp === 'function') pasfotoInitApp();
        },
      },
      habit: {
        screenId: 'screen-habit',
        bundle: 'habit',
        title: 'ShedapHabit — Ritual Harian & Pengingat Telegram',
        bg: '#F9F6EE',
        color: '#26231C',
        onOpen: () => {
          if (typeof habitInitApp === 'function') habitInitApp();
        },
      },
    };
    window.APP_REGISTRY = APP_REGISTRY;

    function loadExternalScript(url) {
      if (_loadedExternalScripts[url]) return _loadedExternalScripts[url];
      _loadedExternalScripts[url] = new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.onload = () => resolve(true);
        s.onerror = () => resolve(false);
        document.head.appendChild(s);
      });
      return _loadedExternalScripts[url];
    }

    function ensureAppLoaded(appName) {
      const cfg = APP_REGISTRY[appName];
      if (!cfg) return Promise.reject(new Error(`Unknown app: ${appName}`));
      if (_appLoadPromises[appName]) return _appLoadPromises[appName];

      const ver = window.__SHEDAP_BUILD_VER__ || '1';
      const base = `/assets/apps/${cfg.bundle}`;

      _appLoadPromises[appName] = (async () => {
        if (!document.getElementById(cfg.screenId)) {
          const res = await fetch(`${base}/view.html?v=${encodeURIComponent(ver)}`);
          if (!res.ok) throw new Error(`HTTP ${res.status} loading ${cfg.bundle}/view.html`);
          const html = await res.text();
          const mountRoot = document.getElementById('app-mount-root') || document.body;
          mountRoot.insertAdjacentHTML('beforeend', html);
        }

        if (Array.isArray(cfg.extraScripts) && cfg.extraScripts.length > 0) {
          await Promise.all(cfg.extraScripts.map(loadExternalScript));
        }

        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = `${base}/app.js?v=${encodeURIComponent(ver)}`;
          s.onload = () => resolve();
          s.onerror = () => reject(new Error(`Failed to load ${cfg.bundle}/app.js`));
          document.head.appendChild(s);
        });
      })().catch((err) => {
        delete _appLoadPromises[appName];
        throw err;
      });

      return _appLoadPromises[appName];
    }

    function syncTelegramBackButton(show) {
      if (!tg?.BackButton) return;
      try {
        if (show) {
          tg.BackButton.show();
          tg.BackButton.offClick(goHome);
          tg.BackButton.onClick(goHome);
        } else {
          tg.BackButton.hide();
          tg.BackButton.offClick(goHome);
        }
      } catch (e) {
        console.warn('Telegram BackButton sync error:', e);
      }
    }

    function updateHomeInsight() {
      try {
        let streak = 3;
        let xp = 120;
        if (typeof DuoState !== 'undefined' && DuoState.data) {
          if (typeof DuoState.data.streak === 'number') streak = DuoState.data.streak;
          if (typeof DuoState.data.xp === 'number') xp = DuoState.data.xp;
        } else {
          const raw = localStorage.getItem('shedap_duo_state_v2');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (typeof parsed.streak === 'number') streak = parsed.streak;
            if (typeof parsed.xp === 'number') xp = parsed.xp;
          }
        }
        const streakEl = document.getElementById('home-insight-streak-text');
        const xpEl = document.getElementById('home-insight-xp-text');
        if (streakEl) streakEl.innerText = `${streak} Hari`;
        if (xpEl) xpEl.innerText = `${xp} XP`;
      } catch (e) {}
    }

    async function quickPlayMusic() {
      hapticFeedback('light');
      await openApp('music');
      setTimeout(() => {
        if (typeof audioPlayer !== 'undefined' && audioPlayer) {
          if (audioPlayer.paused) {
            if (!audioPlayer.src) {
              if (typeof currentPlaylist !== 'undefined' && currentPlaylist && currentPlaylist.length > 0) {
                playSong(currentIndex >= 0 ? currentIndex : 0);
              } else if (typeof SPOTIFY_DISCOVER_SONGS !== 'undefined' && SPOTIFY_DISCOVER_SONGS && SPOTIFY_DISCOVER_SONGS.length > 0) {
                currentPlaylist = [...SPOTIFY_DISCOVER_SONGS];
                playSong(0);
              }
            } else {
              audioPlayer.play().catch(e => console.warn('quickPlayMusic play error:', e));
              if (typeof updatePlayState === 'function') updatePlayState(true);
            }
            if (typeof updateHomeMiniBar === 'function') updateHomeMiniBar();
          }
        }
      }, 120);
    }

    async function quickStartEnglishLesson() {
      hapticFeedback('light');
      await openApp('english');
      setTimeout(() => {
        const activeWrapper = document.getElementById('duo-active-path-node');
        if (activeWrapper) {
          activeWrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const btn = activeWrapper.querySelector('button.duo-path-btn') || activeWrapper.querySelector('button');
          if (btn) btn.click();
        } else {
          const fallbackBtn = document.querySelector('.duo-path-btn-active');
          if (fallbackBtn) {
            fallbackBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
            fallbackBtn.click();
          }
        }
      }, 220);
    }

    async function quickConvertToPdf() {
      hapticFeedback('light');
      await openApp('converter');
      setTimeout(() => {
        if (typeof selectCategory === 'function') selectCategory('doc');
        if (typeof setTargetFormat === 'function') setTargetFormat('pdf', false);
        const dropzone = document.getElementById('converter-dropzone');
        if (dropzone) {
          dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);
    }

    window.quickPlayMusic = quickPlayMusic;
    window.quickStartEnglishLesson = quickStartEnglishLesson;
    window.quickConvertToPdf = quickConvertToPdf;
    window.updateHomeInsight = updateHomeInsight;
    window.syncTelegramBackButton = syncTelegramBackButton;
    window.openApp = openApp;
    window.goHome = goHome;

    function _applyTheme(bg, color, spotifyMode) {
      document.body.classList.toggle('spotify-mode', !!spotifyMode);
      document.body.style.backgroundColor = bg;
      document.body.style.color = color;
      if (tg) {
        if (tg.setHeaderColor) tg.setHeaderColor(bg);
        if (tg.setBackgroundColor) tg.setBackgroundColor(bg);
      }
    }

    function _hideAllScreens(exceptScreenId) {
      const screenHome = document.getElementById('screen-home');
      if (screenHome) screenHome.classList.toggle('hidden', exceptScreenId !== 'screen-home');
      Object.values(APP_REGISTRY).forEach((entry) => {
        const el = document.getElementById(entry.screenId);
        if (el) el.classList.toggle('hidden', entry.screenId !== exceptScreenId);
      });
    }

    async function openApp(appName) {
      window.scrollTo(0, 0);
      hapticFeedback('light');
      if (appName === 'home') {
        goHome();
        return;
      }

      const cfg = APP_REGISTRY[appName];
      if (!cfg) {
        goHome();
        return;
      }

      const mySeq = ++_navSeq;
      syncTelegramBackButton(true);

      if (appName !== 'qr' && window.ShedapQR && window.ShedapQR.stopCamera) {
        window.ShedapQR.stopCamera();
      }

      const slowTimer = setTimeout(() => {
        if (mySeq === _navSeq) {
          showToast('Memuat modul...', '⏳', 2000);
        }
      }, 300);

      try {
        await ensureAppLoaded(appName);
      } catch (err) {
        clearTimeout(slowTimer);
        console.error(`[Launcher] Gagal memuat ${appName}:`, err);
        showToast('Gagal memuat aplikasi. Coba lagi.', '❌', 3200);
        if (mySeq === _navSeq) goHome();
        return;
      }
      clearTimeout(slowTimer);

      if (mySeq !== _navSeq) return;

      currentActiveApp = appName;
      document.title = cfg.title;
      const theme = typeof cfg.getTheme === 'function' ? cfg.getTheme() : { bg: cfg.bg, color: cfg.color };
      _applyTheme(theme.bg, theme.color, cfg.spotifyMode);

      _hideAllScreens(cfg.screenId);
      if (typeof cfg.onOpen === 'function') {
        cfg.onOpen();
      }

      updateHomeMiniBar();
    }

    function goHome() {
      _navSeq++;
      window.scrollTo(0, 0);
      hapticFeedback('medium');
      currentActiveApp = 'home';
      document.title = 'ShedapBot — Universal Mini App';
      _applyTheme('#0B0D12', '#FFFFFF', false);
      syncTelegramBackButton(false);

      if (window.ShedapQR && window.ShedapQR.stopCamera) {
        window.ShedapQR.stopCamera();
      }
      if (typeof DuoLeaderboard !== 'undefined' && DuoLeaderboard.stopLiveSync) {
        DuoLeaderboard.stopLiveSync();
      }

      _hideAllScreens('screen-home');
      updateHomeMiniBar();
      updateHomeInsight();
    }

    function updateHomeMiniBar() {
      const miniBar = document.getElementById('home-mini-player');
      if (!miniBar) return;

      if (typeof audioPlayer === 'undefined' || typeof currentPlaylist === 'undefined' || typeof currentIndex === 'undefined') {
        miniBar.classList.add('hidden');
        return;
      }

      const isPlaying = audioPlayer && !audioPlayer.paused;
      const currentTrack = currentPlaylist[currentIndex];

      if (audioPlayer && audioPlayer.src && currentTrack) {
        const titleEl = document.getElementById('home-mini-title');
        const artistEl = document.getElementById('home-mini-artist');
        const iconEl = document.getElementById('home-mini-icon');
        const thumbEl = document.getElementById('home-mini-thumb');
        const fallbackIcon = document.getElementById('home-mini-fallback-icon');

        if (titleEl) titleEl.innerText = currentTrack.title || 'Lagu Aktif';
        if (artistEl) artistEl.innerText = currentTrack.artist || 'Spotify Music';
        if (iconEl) iconEl.innerText = isPlaying ? '⏸' : '▶';

        const thumb = currentTrack.thumbnail || (currentTrack.id ? `https://img.youtube.com/vi/${currentTrack.id}/hqdefault.jpg` : '');
        if (thumbEl) {
          if (thumb) {
            thumbEl.src = thumb;
            thumbEl.classList.remove('hidden');
            if (fallbackIcon) fallbackIcon.classList.add('hidden');
          } else {
            thumbEl.classList.add('hidden');
            if (fallbackIcon) fallbackIcon.classList.remove('hidden');
          }
        }

        miniBar.classList.remove('hidden');
      } else {
        miniBar.classList.add('hidden');
      }
    }
