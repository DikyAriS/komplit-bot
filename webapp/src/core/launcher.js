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
      const isLightScreen = (typeof currentActiveApp !== 'undefined' && (currentActiveApp === 'transcribe' || currentActiveApp === 'converter' || currentActiveApp === 'qr' || currentActiveApp === 'invoice' || currentActiveApp === 'cv' || currentActiveApp === 'pdf' || currentActiveApp === 'kartu' || currentActiveApp === 'pasfoto' || currentActiveApp === 'habit' || currentActiveApp === 'brankas'));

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

    // ==================== 1. OS LAUNCHER STATE MANAGEMENT ====================
    let currentActiveApp = 'home';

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
      } catch(e) {}
    }

    function quickPlayMusic() {
      hapticFeedback('light');
      openApp('music');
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

    function quickStartEnglishLesson() {
      hapticFeedback('light');
      openApp('english');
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

    function quickConvertToPdf() {
      hapticFeedback('light');
      openApp('converter');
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

    function openApp(appName) {
      window.scrollTo(0, 0);
      hapticFeedback('light');
      if (appName === 'home') {
        goHome();
        return;
      }
      syncTelegramBackButton(true);

      const screenHome = document.getElementById('screen-home');
      const screenMusic = document.getElementById('screen-music');
      const screenConv = document.getElementById('screen-converter');
      const screenEng = document.getElementById('screen-english');
      const screenKomp = document.getElementById('screen-kompress');
      const screenDown = document.getElementById('screen-downloader');
      const screenTrans = document.getElementById('screen-transcribe');
      const screenSdb = document.getElementById('screen-shedapbackground');
      const screenDompet = document.getElementById('screen-dompet');
      const screenQr = document.getElementById('screen-qr');
      const screenInvoice = document.getElementById('screen-invoice');
      const screenCv = document.getElementById('screen-cv');
      const screenPdf = document.getElementById('screen-pdf');
      const screenKartu = document.getElementById('screen-kartu');
      const screenPasfoto = document.getElementById('screen-pasfoto');
      const screenHabit = document.getElementById('screen-habit');
      const screenBrankas = document.getElementById('screen-brankas');

      if (appName !== 'qr' && window.ShedapQR && window.ShedapQR.stopCamera) {
        window.ShedapQR.stopCamera();
      }

      if (appName === 'music') {
        currentActiveApp = 'music';
        document.title = 'Spotify - Pemutar Web: Musik untuk semua orang';
        document.body.classList.add('spotify-mode');
        document.body.style.backgroundColor = '#121212';
        document.body.style.color = '#ffffff';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#121212');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#121212');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (screenMusic) screenMusic.classList.remove('hidden');

        switchMusicTab(activeMusicTab || 'home');

        if (currentPlaylist.length === 0) {
          loadCuratedCategory('top_indo', false);
        }
      } else if (appName === 'converter') {
        currentActiveApp = 'converter';
        document.title = 'Shedap Convert - Universal File Transcoder';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#fafafa';
        document.body.style.color = '#09090b';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#fafafa');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#fafafa');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (screenConv) screenConv.classList.remove('hidden');
        renderFormatChips();
        if (typeof updateFlowIndicator === 'function') updateFlowIndicator();
      } else if (appName === 'kompress') {
        currentActiveApp = 'kompress';
        document.title = 'Shedap Kompress - Smart Media Resizer & Compressor';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#fafafa';
        document.body.style.color = '#09090b';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#fafafa');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#fafafa');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (screenKomp) screenKomp.classList.remove('hidden');
      } else if (appName === 'english') {
        currentActiveApp = 'english';
        document.title = 'Shedap English - Duolingo 99% Edition';
        document.body.classList.remove('spotify-mode');
        const isDuoDark = (typeof isDuoDarkModeActive === 'function') ? isDuoDarkModeActive() : (localStorage.getItem('duo_theme') === 'dark');
        const duoBg = isDuoDark ? '#131F24' : '#FFFFFF';
        const duoText = isDuoDark ? '#FFFFFF' : '#4B4B4B';
        document.body.style.backgroundColor = duoBg;
        document.body.style.color = duoText;
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor(duoBg);
          if (tg.setBackgroundColor) tg.setBackgroundColor(duoBg);
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (screenEng) screenEng.classList.remove('hidden');
        if (typeof initEnglishApp === 'function') initEnglishApp();
      } else if (appName === 'downloader') {
        currentActiveApp = 'downloader';
        document.title = 'SHEDAPDOWNLOADER - Universal Media & Video Downloader';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#06070A';
        document.body.style.color = '#F4F4F5';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#06070A');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#06070A');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (screenDown) screenDown.classList.remove('hidden');
        if (typeof initDownloaderApp === 'function') initDownloaderApp();
      } else if (appName === 'transcribe') {
        currentActiveApp = 'transcribe';
        document.title = 'Shedap Transkrip — Editorial Audio Studio';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#0E1015';
        document.body.style.color = '#FFFFFF';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#0E1015');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#0E1015');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.remove('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof trInitApp === 'function') trInitApp();
      } else if (appName === 'shedapbackground') {
        currentActiveApp = 'shedapbackground';
        document.title = 'SHEDAPBACKGROUND — AI Background Remover Studio';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#FFFFFF';
        document.body.style.color = '#111827';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#FFFFFF');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#FFFFFF');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.remove('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof sdbInitApp === 'function') sdbInitApp();
      } else if (appName === 'dompet') {
        currentActiveApp = 'dompet';
        document.title = 'ShedapDompet — Catatan Keuangan & Split Bill';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F5F6F8';
        document.body.style.color = '#0F172A';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F5F6F8');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F5F6F8');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.remove('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof dmInitApp === 'function') dmInitApp();
      } else if (appName === 'qr') {
        currentActiveApp = 'qr';
        document.title = 'ShedapQR — Atelier & Pemindai Optik';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#EFECE6';
        document.body.style.color = '#171614';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#EFECE6');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#EFECE6');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.remove('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof qrInitApp === 'function') qrInitApp();
      } else if (appName === 'invoice') {
        currentActiveApp = 'invoice';
        document.title = 'ShedapInvoice — Nota, Invoice & Kwitansi Digital';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F2F5F3';
        document.body.style.color = '#0D3B2E';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F2F5F3');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F2F5F3');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.remove('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof invInitApp === 'function') invInitApp();
      } else if (appName === 'cv') {
        currentActiveApp = 'cv';
        document.title = 'ShedapCV — ATS-Friendly CV & Cover Letter Studio';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F3F4F8';
        document.body.style.color = '#152447';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F3F4F8');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F3F4F8');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.remove('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof cvInitApp === 'function') cvInitApp();
      } else if (appName === 'pdf') {
        currentActiveApp = 'pdf';
        document.title = 'ShedapPDF — Studio Dokumen & Bindery';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F7F5F0';
        document.body.style.color = '#18181B';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F7F5F0');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F7F5F0');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.remove('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof pdfInitApp === 'function') pdfInitApp();
      } else if (appName === 'kartu') {
        currentActiveApp = 'kartu';
        document.title = 'ShedapKartu — Flashcard & Kuis Pintar SRS';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F4F3FA';
        document.body.style.color = '#1E1B3A';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F4F3FA');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F4F3FA');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.remove('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof kartuInitApp === 'function') kartuInitApp();
      } else if (appName === 'pasfoto') {
        currentActiveApp = 'pasfoto';
        document.title = 'ShedapPasFoto — Studio Pas Foto 300 DPI';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#EFF3F6';
        document.body.style.color = '#0F1D2B';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#EFF3F6');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#EFF3F6');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.remove('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof pasfotoInitApp === 'function') pasfotoInitApp();
      } else if (appName === 'habit') {
        currentActiveApp = 'habit';
        document.title = 'ShedapHabit — Ritual Harian & Pengingat Telegram';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#F9F6EE';
        document.body.style.color = '#26231C';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#F9F6EE');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#F9F6EE');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.remove('hidden');
        if (screenBrankas) screenBrankas.classList.add('hidden');
        if (typeof habitInitApp === 'function') habitInitApp();
      } else if (appName === 'brankas') {
        currentActiveApp = 'brankas';
        document.title = 'ShedapBrankas — Second Brain & Arsip Cepat';
        document.body.classList.remove('spotify-mode');
        document.body.style.backgroundColor = '#ECEFF3';
        document.body.style.color = '#1B2330';
        if (tg) {
          if (tg.setHeaderColor) tg.setHeaderColor('#ECEFF3');
          if (tg.setBackgroundColor) tg.setBackgroundColor('#ECEFF3');
        }
        if (screenHome) screenHome.classList.add('hidden');
        if (screenMusic) screenMusic.classList.add('hidden');
        if (screenConv) screenConv.classList.add('hidden');
        if (screenEng) screenEng.classList.add('hidden');
        if (screenKomp) screenKomp.classList.add('hidden');
        if (screenDown) screenDown.classList.add('hidden');
        if (screenTrans) screenTrans.classList.add('hidden');
        if (screenSdb) screenSdb.classList.add('hidden');
        if (screenDompet) screenDompet.classList.add('hidden');
        if (screenQr) screenQr.classList.add('hidden');
        if (screenInvoice) screenInvoice.classList.add('hidden');
        if (screenCv) screenCv.classList.add('hidden');
        if (screenPdf) screenPdf.classList.add('hidden');
        if (screenKartu) screenKartu.classList.add('hidden');
        if (screenPasfoto) screenPasfoto.classList.add('hidden');
        if (screenHabit) screenHabit.classList.add('hidden');
        if (screenBrankas) screenBrankas.classList.remove('hidden');
        if (typeof brankasInitApp === 'function') brankasInitApp();
      }

      updateHomeMiniBar();
    }

    function goHome() {
      window.scrollTo(0, 0);
      hapticFeedback('medium');
      currentActiveApp = 'home';
      document.title = 'ShedapBot — Universal Mini App';
      document.body.classList.remove('spotify-mode');
      document.body.style.backgroundColor = '#0B0D12';
      document.body.style.color = '#FFFFFF';
      if (tg) {
        if (tg.setHeaderColor) tg.setHeaderColor('#0B0D12');
        if (tg.setBackgroundColor) tg.setBackgroundColor('#0B0D12');
      }
      syncTelegramBackButton(false);

      const screenHome = document.getElementById('screen-home');
      const screenMusic = document.getElementById('screen-music');
      const screenConv = document.getElementById('screen-converter');
      const screenKomp = document.getElementById('screen-kompress');
      const screenEng = document.getElementById('screen-english');
      const screenDown = document.getElementById('screen-downloader');
      const screenTrans = document.getElementById('screen-transcribe');
      const screenSdb = document.getElementById('screen-shedapbackground');
      const screenDompet = document.getElementById('screen-dompet');
      const screenQr = document.getElementById('screen-qr');
      const screenInvoice = document.getElementById('screen-invoice');
      const screenCv = document.getElementById('screen-cv');
      const screenPdf = document.getElementById('screen-pdf');
      const screenKartu = document.getElementById('screen-kartu');
      const screenPasfoto = document.getElementById('screen-pasfoto');
      const screenHabit = document.getElementById('screen-habit');
      const screenBrankas = document.getElementById('screen-brankas');

      if (window.ShedapQR && window.ShedapQR.stopCamera) {
        window.ShedapQR.stopCamera();
      }

      if (screenMusic) screenMusic.classList.add('hidden');
      if (screenConv) screenConv.classList.add('hidden');
      if (screenKomp) screenKomp.classList.add('hidden');
      if (screenEng) screenEng.classList.add('hidden');
      if (screenDown) screenDown.classList.add('hidden');
      if (screenTrans) screenTrans.classList.add('hidden');
      if (screenSdb) screenSdb.classList.add('hidden');
      if (screenDompet) screenDompet.classList.add('hidden');
      if (screenQr) screenQr.classList.add('hidden');
      if (screenInvoice) screenInvoice.classList.add('hidden');
      if (screenCv) screenCv.classList.add('hidden');
      if (screenPdf) screenPdf.classList.add('hidden');
      if (screenKartu) screenKartu.classList.add('hidden');
      if (screenPasfoto) screenPasfoto.classList.add('hidden');
      if (screenHabit) screenHabit.classList.add('hidden');
      if (screenBrankas) screenBrankas.classList.add('hidden');
      if (typeof DuoLeaderboard !== 'undefined' && DuoLeaderboard.stopLiveSync) {
        DuoLeaderboard.stopLiveSync();
      }
      if (screenHome) screenHome.classList.remove('hidden');

      updateHomeMiniBar();
      updateHomeInsight();
    }

    function updateHomeMiniBar() {
      const miniBar = document.getElementById('home-mini-player');
      if (!miniBar) return;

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
