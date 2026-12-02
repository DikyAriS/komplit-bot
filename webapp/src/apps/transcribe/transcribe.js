/**
 * SHEDAP TRANSKRIP - Modern AI Speech-to-Text Studio
 * Desain & Fungsionalitas 100% Mengikuti Standar Referensi (transkrip-0.png & transkrip-1.png)
 */

(function () {
  let trSelectedFile = null;
  let trActiveTab = 'file'; // 'file' | 'url'
  let trResultData = null;
  let trActiveResultView = 'clean'; // 'clean' | 'timecode'
  let trIsProcessing = false;
  let trProgressInterval = null;
  let trActiveSegmentIdx = -1;
  let trCurrentPlaybackRate = 1.0;
  let trSelectedMode = 'cepat'; // 'cepat' | 'seimbang' | 'tepat'
  let trAdvancedOpen = true;
  let trIsScrubbing = false;
  let trSelectedPlatform = 'youtube';

  const TR_SUPPORTED_EXTS = [
    'MP3', 'WAV', 'M4A', 'OGG', 'FLAC', 'AAC', 'OPUS', 'WEBM', 'WMA', 'M4B', 'OGA',
    'MP4', 'MKV', 'MOV', 'AVI', 'FLV', '3GP', 'M4V', 'TS', 'MPEG', 'MPG'
  ];

  // Helper Haptic Aman
  function trHaptic(style = 'light') {
    try {
      if (typeof hapticFeedback === 'function') {
        hapticFeedback(style);
      } else if (window.Telegram?.WebApp?.HapticFeedback) {
        if (style === 'selection') {
          window.Telegram.WebApp.HapticFeedback.selectionChanged();
        } else {
          window.Telegram.WebApp.HapticFeedback.impactOccurred(style);
        }
      }
    } catch (e) {}
  }
  window.trHaptic = trHaptic;

  // Helper Notifikasi Toast
  function trShowToast(message, icon = '🎙️', duration = 3000, subtext = '', format = '') {
    if (typeof window.showToast === 'function') {
      try {
        window.showToast(message, icon, duration, subtext, format);
        return;
      } catch (e) {}
    }
    if (typeof showToast === 'function') {
      try {
        showToast(message, icon, duration, subtext, format);
        return;
      } catch (e) {}
    }
    const container = document.getElementById('toast-container');
    const toastText = document.getElementById('toast-text');
    const toastSubtext = document.getElementById('toast-subtext');
    const toastIcon = document.getElementById('toast-icon');
    if (container && toastText) {
      toastText.innerText = message;
      if (toastSubtext) {
        if (subtext) {
          toastSubtext.innerText = subtext;
          toastSubtext.classList.remove('hidden');
        } else {
          toastSubtext.innerText = '';
          toastSubtext.classList.add('hidden');
        }
      }
      if (toastIcon) toastIcon.innerText = icon;
      container.classList.remove('toast-hidden', 'hidden');
      container.classList.add('toast-visible');
      clearTimeout(container._trToastTimeout);
      container._trToastTimeout = setTimeout(() => {
        container.classList.remove('toast-visible');
        container.classList.add('toast-hidden');
      }, duration);
    }
  }

  // Format detik ke timecode MM:SS atau HH:MM:SS
  function trFormatSeconds(sec) {
    if (isNaN(sec) || sec < 0) return '00:00';
    const totalSec = Math.floor(sec);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function trSecondsToSrt(sec) {
    if (isNaN(sec) || sec < 0) return '00:00:00,000';
    const totalMs = Math.floor(sec * 1000);
    const hrs = Math.floor(totalMs / 3600000);
    const mins = Math.floor((totalMs % 3600000) / 60000);
    const s = Math.floor((totalMs % 60000) / 1000);
    const ms = totalMs % 1000;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  }

  function trSecondsToVtt(sec) {
    if (isNaN(sec) || sec < 0) return '00:00:00.000';
    const totalMs = Math.floor(sec * 1000);
    const hrs = Math.floor(totalMs / 3600000);
    const mins = Math.floor((totalMs % 3600000) / 60000);
    const s = Math.floor((totalMs % 60000) / 1000);
    const ms = totalMs % 1000;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
  }

  // Inisialisasi Aplikasi Transkrip
  window.trInitApp = function () {
    const dropzone = document.getElementById('tr-dropzone');
    if (dropzone && !dropzone._trInitialized) {
      dropzone._trInitialized = true;

      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('tr-dropzone-active');
      });

      dropzone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('tr-dropzone-active');
      });

      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('tr-dropzone-active');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          trProcessSelectedFile(e.dataTransfer.files[0]);
        }
      });
    }

    const screenTranscribe = document.getElementById('screen-transcribe');
    if (screenTranscribe && !screenTranscribe._trDragInit) {
      screenTranscribe._trDragInit = true;
      screenTranscribe.addEventListener('dragover', (e) => {
        if (trActiveTab !== 'file' && e.dataTransfer?.types?.includes('Files')) {
          trSwitchTab('file');
        }
      });
    }

    // Pasang listener pada pemutar audio
    const audioEl = document.getElementById('tr-audio-player');
    const progressEl = document.getElementById('tr-player-progress');

    if (progressEl && !progressEl._trScrubListeners) {
      progressEl._trScrubListeners = true;
      progressEl.addEventListener('input', () => {
        trIsScrubbing = true;
        trOnScrub(progressEl.value);
      });
      progressEl.addEventListener('change', () => {
        trIsScrubbing = false;
        trOnScrub(progressEl.value);
      });
    }

    if (audioEl && !audioEl._trListenersSet) {
      audioEl._trListenersSet = true;

      audioEl.addEventListener('timeupdate', () => {
        const curTime = audioEl.currentTime || 0;
        const dur = audioEl.duration || trResultData?.duration || 0;

        const curTimeEl = document.getElementById('tr-current-time');

        if (curTimeEl) curTimeEl.innerText = trFormatSeconds(curTime);
        if (progressEl && dur > 0 && !trIsScrubbing) {
          progressEl.value = String((curTime / dur) * 100);
        }

        trSyncActiveSegment(curTime);
      });

      audioEl.addEventListener('play', () => {
        trUpdatePlayPauseUI(true);
      });

      audioEl.addEventListener('pause', () => {
        trUpdatePlayPauseUI(false);
      });

      audioEl.addEventListener('ended', () => {
        trUpdatePlayPauseUI(false);
        trActiveSegmentIdx = -1;
        document.querySelectorAll('.tr-segment-item').forEach(el => el.classList.remove('tr-segment-active'));
      });

      audioEl.addEventListener('loadedmetadata', () => {
        const durEl = document.getElementById('tr-total-duration');
        if (durEl && audioEl.duration && !isNaN(audioEl.duration)) {
          durEl.innerText = trFormatSeconds(audioEl.duration);
        }
      });
    }

    trCheckCanSubmit();
  };

  // Toggle Opsi Lanjutan Accordion matching transkrip-0.png
  window.trToggleAdvancedOptions = function () {
    trAdvancedOpen = !trAdvancedOpen;
    const container = document.getElementById('tr-advanced-container');
    const chevron = document.getElementById('tr-advanced-chevron');
    if (container) {
      if (trAdvancedOpen) {
        container.classList.remove('hidden');
        if (chevron) chevron.style.transform = 'rotate(0deg)';
      } else {
        container.classList.add('hidden');
        if (chevron) chevron.style.transform = 'rotate(180deg)';
      }
    }
    trHaptic('light');
  };

  // Pilih Mode Transkripsi: Cepat, Seimbang, Tepat
  window.trSelectMode = function (mode) {
    trSelectedMode = mode;
    const fastCard = document.getElementById('tr-mode-fast');
    const balCard = document.getElementById('tr-mode-balanced');
    const accCard = document.getElementById('tr-mode-accurate');

    const cards = [
      { id: 'tr-mode-fast', el: fastCard, name: 'cepat' },
      { id: 'tr-mode-balanced', el: balCard, name: 'seimbang' },
      { id: 'tr-mode-accurate', el: accCard, name: 'tepat' },
    ];

    cards.forEach(c => {
      if (!c.el) return;
      const titleSpan = c.el.querySelector('span:first-of-type');
      const iconDiv = c.el.querySelector('div');

      if (c.name === mode) {
        c.el.classList.add('tr-mode-card-active');
        if (titleSpan) {
          titleSpan.classList.remove('text-slate-700');
          titleSpan.classList.add('text-indigo-600');
        }
        if (iconDiv) {
          iconDiv.className = 'w-7 h-7 rounded-full bg-indigo-500/15 text-indigo-600 flex items-center justify-center mb-1.5';
        }
      } else {
        c.el.classList.remove('tr-mode-card-active');
        if (titleSpan) {
          titleSpan.classList.remove('text-indigo-600');
          titleSpan.classList.add('text-slate-700');
        }
        if (iconDiv) {
          iconDiv.className = 'w-7 h-7 rounded-full bg-slate-200/70 text-slate-600 flex items-center justify-center mb-1.5';
        }
      }
    });

    const modeLabels = {
      cepat: 'Mode Cepat: Model Whisper Tiny (39M parameter) super kilat ⚡',
      seimbang: 'Mode Seimbang: Model Whisper Base (74M parameter) akurasi & waktu ideal ⚖️',
      tepat: 'Mode Tepat: Model Whisper Medium (769M parameter) akurasi & kosakata tertinggi 🎯'
    };
    trShowToast(modeLabels[mode] || `Mode: ${mode}`, '⚙️', 2500);

    trHaptic('selection');
  };

  // Periksa apakah tombol submit (Menuliskan) siap diaktifkan
  window.trCheckCanSubmit = function () {
    const startBtn = document.getElementById('tr-start-btn');
    if (!startBtn) return;

    let canSubmit = false;
    if (trActiveTab === 'file') {
      canSubmit = Boolean(trSelectedFile);
    } else {
      const urlInput = document.getElementById('tr-url-input');
      canSubmit = Boolean((urlInput?.value || '').trim());
    }

    if (canSubmit && !trIsProcessing) {
      startBtn.className = 'w-full py-3 px-6 rounded-xl font-medium text-sm text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer transition-all duration-200 flex items-center justify-center gap-2 shadow-sm shadow-indigo-500/20 active:scale-[0.99]';
      startBtn.disabled = false;
    } else if (!trIsProcessing) {
      startBtn.className = 'w-full py-3 px-6 rounded-xl font-medium text-sm text-slate-400 bg-slate-200/80 cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2';
      startBtn.disabled = true;
    }
  };

  // Beralih Tab Input (File lokal vs Berkas daring)
  window.trSwitchTab = function (tab) {
    trActiveTab = tab;
    const fileBtn = document.getElementById('tr-tab-file-btn');
    const urlBtn = document.getElementById('tr-tab-url-btn');
    const fileContent = document.getElementById('tr-tab-file-content');
    const urlContent = document.getElementById('tr-tab-url-content');

    const activeTabClass = 'flex items-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold transition-all duration-200 bg-white text-indigo-600 shadow-sm border border-slate-200/80';
    const inactiveTabClass = 'flex items-center gap-2 py-2 px-4 rounded-lg text-xs font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900';

    if (tab === 'file') {
      if (fileBtn) fileBtn.className = activeTabClass;
      if (urlBtn) urlBtn.className = inactiveTabClass;
      if (fileContent) fileContent.classList.remove('hidden');
      if (urlContent) urlContent.classList.add('hidden');
    } else {
      if (urlBtn) urlBtn.className = activeTabClass;
      if (fileBtn) fileBtn.className = inactiveTabClass;
      if (urlContent) urlContent.classList.remove('hidden');
      if (fileContent) fileContent.classList.add('hidden');
    }

    trCheckCanSubmit();
  };

  // Menangani input file dari picker
  window.trHandleFileSelect = function (event) {
    const file = event.target.files?.[0];
    if (file) {
      trProcessSelectedFile(file);
    }
  };

  function trProcessSelectedFile(file) {
    const ext = file.name.split('.').pop()?.toUpperCase() || '';
    if (!TR_SUPPORTED_EXTS.includes(ext)) {
      trShowToast(`Format .${ext || 'unknown'} belum didukung untuk transkrip.`, '⚠️');
      const input = document.getElementById('tr-file-input');
      if (input) input.value = '';
      trCheckCanSubmit();
      return;
    }

    if (file.size > 150 * 1024 * 1024) {
      trShowToast('Ukuran berkas melebihi batas 150 MB.', '⚠️');
      const input = document.getElementById('tr-file-input');
      if (input) input.value = '';
      trCheckCanSubmit();
      return;
    }

    trSelectedFile = file;
    const dropzone = document.getElementById('tr-dropzone');
    const fileCard = document.getElementById('tr-selected-file-card');
    const fileNameEl = document.getElementById('tr-file-name');
    const fileSizeEl = document.getElementById('tr-file-size');
    const extBadge = document.getElementById('tr-file-ext-badge');

    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);

    if (fileNameEl) fileNameEl.innerText = file.name;
    if (fileSizeEl) fileSizeEl.innerText = `${sizeMb} MB • Format ${ext} • Siap Transkrip`;
    if (extBadge) extBadge.innerText = ext.slice(0, 4);

    if (dropzone) dropzone.classList.add('hidden');
    if (fileCard) fileCard.classList.remove('hidden');
    trHaptic('light');
    trCheckCanSubmit();
  }

  // Menghapus berkas yang dipilih
  window.trRemoveSelectedFile = function () {
    trSelectedFile = null;
    const input = document.getElementById('tr-file-input');
    if (input) input.value = '';

    const dropzone = document.getElementById('tr-dropzone');
    const fileCard = document.getElementById('tr-selected-file-card');

    if (fileCard) fileCard.classList.add('hidden');
    if (dropzone) dropzone.classList.remove('hidden');
    trHaptic('light');
    trCheckCanSubmit();
  };

  // Sorot tombol ikon platform yang cocok
  function trHighlightPlatformIcon(platformKey) {
    trSelectedPlatform = platformKey;
    const platforms = ['youtube', 'dropbox', 'drive', 'facebook', 'vimeo', 'x', 'direct'];
    platforms.forEach(p => {
      const btn = document.getElementById(`tr-plat-${p}`);
      if (!btn) return;
      if (p === platformKey) {
        btn.classList.add('ring-2', 'ring-indigo-500', 'bg-indigo-50/90', 'shadow-xs');
      } else {
        btn.classList.remove('ring-2', 'ring-indigo-500', 'bg-indigo-50/90', 'shadow-xs');
      }
    });
  }
  window.trHighlightPlatformIcon = trHighlightPlatformIcon;

  // Memilih Preset Platform saat Ikon Diklik
  window.trSelectPlatformPreset = function (platformKey) {
    trHighlightPlatformIcon(platformKey);
    trHaptic('selection');

    const input = document.getElementById('tr-url-input');
    if (!input) return;

    const presets = {
      youtube: 'https://www.youtube.com/watch?v=...',
      dropbox: 'https://www.dropbox.com/s/...',
      drive: 'https://drive.google.com/file/d/...',
      facebook: 'https://www.facebook.com/watch/?v=...',
      vimeo: 'https://vimeo.com/...',
      x: 'https://x.com/.../status/...',
      direct: 'https://domain.com/audio.mp3'
    };

    input.placeholder = presets[platformKey] || 'Tempel URL rekaman di sini...';
    input.focus();
  };

  // Deteksi ikon platform URL otomatis
  window.trDetectUrlPlatform = function (rawUrl) {
    const iconContainer = document.getElementById('tr-url-icon');
    const clearBtn = document.getElementById('tr-url-clear-btn');
    const url = (rawUrl || '').toLowerCase().trim();

    // Tampilkan / sembunyikan tombol clear (X)
    if (clearBtn) {
      if ((rawUrl || '').trim().length > 0) {
        clearBtn.classList.remove('hidden');
      } else {
        clearBtn.classList.add('hidden');
      }
    }

    // Universal Link Icon sebagai ikon dasar / default
    const linkSvg = `
      <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
      </svg>
    `;

    if (!url) {
      if (iconContainer) iconContainer.innerHTML = linkSvg;
      trHighlightPlatformIcon(null);
      return;
    }

    let detectedKey = 'direct';

    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      detectedKey = 'youtube';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814z"/>
            <polygon fill="#FFFFFF" points="9.545,15.568 15.818,12 9.545,8.432"/>
          </svg>
        `;
      }
    } else if (url.includes('dropbox.com')) {
      detectedKey = 'dropbox';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-4 h-4 text-blue-600 fill-current shrink-0" viewBox="0 0 24 24">
            <path d="M6 2L0 6l6 4-6 4 6 4 6-4-6-4 6-4zm12 0l-6 4 6 4-6 4 6 4 6-4-6-4 6-4zM6 18l6 4 6-4-6-4z"/>
          </svg>
        `;
      }
    } else if (url.includes('drive.google.com')) {
      detectedKey = 'drive';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-4 h-4 text-emerald-500 fill-current shrink-0" viewBox="0 0 24 24">
            <path d="M7.71 3.5L1.15 15l3.43 6 6.55-11.5M9.73 15L13.16 21h10.28l-3.43-6M22.29 13.5L15.73 2H8.86l6.56 11.5"/>
          </svg>
        `;
      }
    } else if (url.includes('facebook.com') || url.includes('fb.watch')) {
      detectedKey = 'facebook';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-4 h-4 text-blue-600 fill-current shrink-0" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        `;
      }
    } else if (url.includes('vimeo.com')) {
      detectedKey = 'vimeo';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-4 h-4 text-sky-500 fill-current shrink-0" viewBox="0 0 24 24">
            <path d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L4.85 9.94C4.168 7.37 3.393 6.085 2.525 6.085c-.179 0-.814.375-1.905 1.127L0 6.136c1.173-1.035 2.337-2.07 3.49-3.104 1.583-1.378 2.763-2.11 3.542-2.195 1.834-.18 2.964.99 3.39 3.513l1.831 10.825c.42 2.012.98 3.018 1.678 3.018.544 0 1.343-.755 2.396-2.266 1.053-1.51 1.62-2.673 1.7-3.489.176-1.503-.435-2.256-1.834-2.256-.653 0-1.32.148-2.001.444.887-2.905 2.639-4.322 5.257-4.25 1.953.056 2.873 1.285 2.759 3.687z"/>
          </svg>
        `;
      }
    } else if (url.includes('twitter.com') || url.includes('x.com')) {
      detectedKey = 'x';
      if (iconContainer) {
        iconContainer.innerHTML = `
          <svg class="w-3.5 h-3.5 text-slate-800 fill-current shrink-0" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        `;
      }
    } else {
      detectedKey = 'direct';
      if (iconContainer) iconContainer.innerHTML = linkSvg;
    }

    trHighlightPlatformIcon(detectedKey);
  };

  // Hapus tautan URL input
  window.trClearUrlInput = function () {
    const input = document.getElementById('tr-url-input');
    if (input) {
      input.value = '';
      input.focus();
    }
    const clearBtn = document.getElementById('tr-url-clear-btn');
    if (clearBtn) clearBtn.classList.add('hidden');
    trDetectUrlPlatform('');
    trCheckCanSubmit();
    trHaptic('light');
  };

  // Smart Handler tombol "Impor"
  window.trHandleImportClick = function (event) {
    const input = document.getElementById('tr-url-input');
    const url = (input?.value || '').trim();
    if (url) {
      trHaptic('medium');
      window.trStartTranscription();
      return;
    }

    // Input kosong -> Lakukan penempelan langsung 1x klik tanpa pop-up konfirmasi ganda
    window.trPasteFromClipboard();
  };

  // Menerapkan URL yang ditempel ke kolom input secara instan
  function trApplyPastedUrl(rawText) {
    const input = document.getElementById('tr-url-input');
    if (!input || !rawText) return;
    const raw = String(rawText).trim();
    if (!raw) return;

    const match = raw.match(/https?:\/\/[^\s]+/i);
    const cleanUrl = match ? match[0].replace(/[).,\]>"']+$/, '') : raw;
    input.value = cleanUrl;
    trDetectUrlPlatform(cleanUrl);
    trCheckCanSubmit();

    const box = input.closest('.border') || input.parentElement;
    if (box) {
      box.classList.add('ring-2', 'ring-indigo-400');
      setTimeout(() => box.classList.remove('ring-2', 'ring-indigo-400'), 500);
    }
    trShowToast('Tautan berhasil ditempel!', '📋');
    trHaptic('light');
  }

  // Tempel tautan langsung sekali klik tanpa dialog konfirmasi izin berulang jika didukung
  window.trPasteFromClipboard = function () {
    const input = document.getElementById('tr-url-input');
    if (!input) return;

    // 1. Fokuskan window & input seketika dalam user gesture murni agar browser tidak memblokir akses clipboard
    try {
      window.focus();
      input.focus();
    } catch (_) {}

    // 2. Coba cara langsung execCommand('paste') jika didukung oleh lingkungan browser
    try {
      const prevVal = input.value;
      input.select();
      const execSuccess = document.execCommand('paste');
      if (execSuccess && input.value && input.value !== prevVal) {
        trApplyPastedUrl(input.value);
        return;
      }
    } catch (_) {}

    // 3. Prioritas Utama: Standard navigator.clipboard.readText() langsung di bawah event klik asli
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      navigator.clipboard.readText()
        .then((text) => {
          if (text && String(text).trim()) {
            trApplyPastedUrl(text);
          } else {
            input.focus();
          }
        })
        .catch((err) => {
          console.warn('Direct navigator.clipboard read error or restricted:', err);
          // Fallback ke Telegram WebApp Native Clipboard jika webview membatasi navigator.clipboard
          trFallbackTelegramClipboard(input);
        });
      return;
    }

    // 4. Fallback jika navigator.clipboard tidak tersedia
    trFallbackTelegramClipboard(input);
  };

  function trFallbackTelegramClipboard(input) {
    const tg = window.Telegram?.WebApp;
    if (tg && typeof tg.readTextFromClipboard === 'function') {
      try {
        tg.readTextFromClipboard((clipText) => {
          if (clipText && String(clipText).trim()) {
            trApplyPastedUrl(clipText);
          } else if (input) {
            input.focus();
          }
        });
        return;
      } catch (tgErr) {
        console.warn('Telegram clipboard read error:', tgErr);
      }
    }

    if (input) {
      input.focus();
    }
  }

  // Sinkronisasi Active Segment saat Audio Diputar
  function trSyncActiveSegment(currentTime) {
    if (!trResultData?.segments || trResultData.segments.length === 0) return;

    let foundIdx = -1;
    for (let i = 0; i < trResultData.segments.length; i++) {
      const seg = trResultData.segments[i];
      if (currentTime >= seg.start && currentTime <= (seg.end + 0.3)) {
        foundIdx = i;
        break;
      }
    }

    if (foundIdx !== trActiveSegmentIdx) {
      trActiveSegmentIdx = foundIdx;
      const allRows = document.querySelectorAll('.tr-segment-item');
      allRows.forEach((row, idx) => {
        if (idx === foundIdx) {
          row.classList.add('tr-segment-active');
          if (trActiveResultView === 'timecode') {
            row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        } else {
          row.classList.remove('tr-segment-active');
        }
      });
    }
  }

  // Update UI Play/Pause Icon
  function trUpdatePlayPauseUI(isPlaying) {
    const playIcon = document.getElementById('tr-play-icon');
    const pauseIcon = document.getElementById('tr-pause-icon');
    if (playIcon && pauseIcon) {
      if (isPlaying) {
        playIcon.classList.add('hidden');
        pauseIcon.classList.remove('hidden');
      } else {
        pauseIcon.classList.add('hidden');
        playIcon.classList.remove('hidden');
      }
    }
  }

  // Kontrol Audio: Play / Pause
  window.trToggleAudioPlay = function () {
    const audioEl = document.getElementById('tr-audio-player');
    if (!audioEl || !audioEl.src) return;
    trHaptic('selection');
    if (audioEl.paused) {
      audioEl.play().catch(e => console.warn('Audio play error:', e));
    } else {
      audioEl.pause();
    }
  };

  // Kontrol Audio: Seek Relatif (+/- detik)
  window.trSeekRelative = function (seconds) {
    const audioEl = document.getElementById('tr-audio-player');
    if (!audioEl || !audioEl.src) return;
    trHaptic('light');
    audioEl.currentTime = Math.max(0, Math.min(audioEl.duration || 99999, audioEl.currentTime + seconds));
  };

  // Kontrol Audio: Seek Langsung ke Detik Spesifik
  window.trSeekAudio = function (targetSeconds) {
    const audioEl = document.getElementById('tr-audio-player');
    if (!audioEl || !audioEl.src) return;
    trHaptic('selection');
    audioEl.currentTime = Math.max(0, parseFloat(targetSeconds) || 0);
    audioEl.play().catch(e => console.warn('Audio play error:', e));
  };

  // Kontrol Audio: Ganti Kecepatan Pemutaran
  window.trCyclePlaybackSpeed = function () {
    const audioEl = document.getElementById('tr-audio-player');
    const speedBtn = document.getElementById('tr-speed-btn');
    const speeds = [1.0, 1.25, 1.5, 2.0, 0.75];
    const curIdx = speeds.indexOf(trCurrentPlaybackRate);
    const nextIdx = (curIdx + 1) % speeds.length;
    trCurrentPlaybackRate = speeds[nextIdx];

    if (audioEl) audioEl.playbackRate = trCurrentPlaybackRate;
    if (speedBtn) speedBtn.innerText = `${trCurrentPlaybackRate}x`;
    trHaptic('selection');
    trShowToast(`Kecepatan: ${trCurrentPlaybackRate}x`, '⚡');
  };

  // Kontrol Audio: Scrubbing Range Slider
  window.trOnScrub = function (percent) {
    const audioEl = document.getElementById('tr-audio-player');
    if (!audioEl || !audioEl.duration) return;
    const targetTime = (parseFloat(percent) / 100) * audioEl.duration;
    audioEl.currentTime = targetTime;
  };

  // Salin Timecode spesifik saat diklik & Putar Audio dari Waktu Tersebut
  window.trCopyTimecode = function (timecode, startSec) {
    if (!timecode) return;
    const tcFormatted = `[${timecode}]`;
    try {
      navigator.clipboard.writeText(tcFormatted);
      trShowToast(`Timecode ${tcFormatted} disalin!`, '⏱️');
      trHaptic('selection');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = tcFormatted;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      trShowToast(`Timecode ${tcFormatted} disalin!`, '⏱️');
      trHaptic('selection');
    }

    if (startSec !== undefined) {
      trSeekAudio(startSec);
    }
  };

  // Salin Satu Baris Segmen Dialog Utuh (Timecode + Teks)
  window.trCopySegmentText = function (idx) {
    if (!trResultData?.segments?.[idx]) return;
    const seg = trResultData.segments[idx];
    const lineText = `[${seg.timecode}] ${seg.text}`;
    try {
      navigator.clipboard.writeText(lineText);
      trShowToast(`Segmen [${seg.timecode}] disalin!`, '📋');
      trHaptic('selection');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = lineText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      trShowToast(`Segmen [${seg.timecode}] disalin!`, '📋');
      trHaptic('selection');
    }
  };

  // Safe entity-free highlight helper
  function trHighlightText(plainText, query) {
    if (!plainText) return '';
    if (!query) return trEscapeHtml(plainText);

    const regex = new RegExp(`(${trEscapeRegex(query)})`, 'gi');
    const parts = plainText.split(regex);
    return parts.map((part) => {
      if (part.toLowerCase() === query.toLowerCase()) {
        return `<mark class="tr-highlight">${trEscapeHtml(part)}</mark>`;
      }
      return trEscapeHtml(part);
    }).join('');
  }

  // Memulai proses transkripsi
  window.trStartTranscription = async function () {
    if (trIsProcessing) return;

    const langSelect = document.getElementById('tr-lang-select');
    const selectedLang = langSelect ? langSelect.value : 'auto';

    // Opsi lanjutan yang terhubung secara riil
    const diarizeToggle = document.getElementById('tr-opt-diarize')?.checked ?? true;
    const translateToggle = document.getElementById('tr-opt-translate')?.checked ?? false;
    const enhanceToggle = document.getElementById('tr-opt-enhance')?.checked ?? false;
    const timecodeToggle = document.getElementById('tr-timecode-toggle')?.checked ?? true;

    if (!timecodeToggle) {
      trActiveResultView = 'clean';
    }

    let isLink = false;
    let urlValue = '';

    if (trActiveTab === 'file') {
      if (!trSelectedFile) {
        trShowToast('Pilih berkas audio/video terlebih dahulu', '📁');
        return;
      }
    } else {
      const input = document.getElementById('tr-url-input');
      urlValue = (input?.value || '').trim();
      if (!urlValue) {
        trShowToast('Tempel tautan video/audio terlebih dahulu', '🔗');
        return;
      }
      const match = urlValue.match(/https?:\/\/[^\s]+/i);
      if (match) {
        urlValue = match[0].replace(/[).,\]>"']+$/, '');
        if (input) input.value = urlValue;
      } else if (!urlValue.startsWith('http://') && !urlValue.startsWith('https://')) {
        urlValue = 'https://' + urlValue;
        if (input) input.value = urlValue;
      }
      isLink = true;
    }

    // Aktifkan Tampilan Proses
    trIsProcessing = true;
    const progressCard = document.getElementById('tr-progress-card');
    const resultCard = document.getElementById('tr-result-card');
    const startBtn = document.getElementById('tr-start-btn');
    const startBtnText = document.getElementById('tr-start-btn-text');
    const progressStatus = document.getElementById('tr-progress-status');
    const progressSubstatus = document.getElementById('tr-progress-substatus');
    const progressBar = document.getElementById('tr-progress-bar');

    if (resultCard) resultCard.classList.add('hidden');
    if (progressCard) {
      progressCard.classList.remove('hidden');
      progressCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.className = 'w-full py-3 px-6 rounded-xl font-medium text-sm text-slate-400 bg-slate-200/80 cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2';
      if (startBtnText) startBtnText.innerText = 'Sedang Menuliskan...';
    }

    if (progressStatus) {
      progressStatus.innerText = isLink ? 'Mengunduh audio dari tautan...' : 'Mengekstrak audio berkas...';
    }
    if (progressSubstatus) {
      progressSubstatus.innerText = enhanceToggle 
        ? 'Menyaring kebisingan & menyiapkan stream audio 16kHz...' 
        : 'Menyiapkan stream audio 16kHz mono...';
    }
    let currentPct = 25;
    if (progressBar) progressBar.style.width = `${currentPct}%`;

    clearInterval(trProgressInterval);
    trProgressInterval = setInterval(() => {
      if (!trIsProcessing) {
        clearInterval(trProgressInterval);
        return;
      }
      if (currentPct < 90) {
        currentPct += (currentPct < 60 ? 3 : 1);
        if (progressBar) progressBar.style.width = `${currentPct}%`;
      }
      if (currentPct > 45 && progressStatus && progressStatus.innerText.includes('Mengunduh')) {
        progressStatus.innerText = 'Menganalisis gelombang suara...';
        if (progressSubstatus) {
          progressSubstatus.innerText = translateToggle 
            ? 'Whisper int8 sedang menerjemahkan ucapan...' 
            : 'Whisper int8 sedang memproses ucapan...';
        }
      }
    }, 400);

    try {
      let response;
      if (!isLink) {
        const formData = new FormData();
        formData.append('file', trSelectedFile);
        formData.append('language', selectedLang);
        formData.append('timecode', timecodeToggle ? 'true' : 'false');
        formData.append('mode', trSelectedMode);
        formData.append('diarize', diarizeToggle ? 'true' : 'false');
        formData.append('translate', translateToggle ? 'true' : 'false');
        formData.append('enhance', enhanceToggle ? 'true' : 'false');
        formData.append('async', 'true');

        response = await fetch('/api/transcribe/upload', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/transcribe/link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: urlValue,
            language: selectedLang,
            timecode: timecodeToggle,
            mode: trSelectedMode,
            diarize: diarizeToggle,
            translate: translateToggle,
            enhance: enhanceToggle,
            async: true,
          }),
        });
      }

      let data;
      try {
        data = await response.json();
      } catch (jsonErr) {
        throw new Error(`Respon server tidak valid (${response.status} ${response.statusText || 'Error'}).`);
      }

      if (!response.ok || (data.status !== 'success' && data.status !== 'processing')) {
        throw new Error(data.error || 'Gagal memulai transkripsi audio.');
      }

      // Hentikan simulasi timer karena polling akan memperbarui status secara riil
      clearInterval(trProgressInterval);

      // Jika response adalah background job async (mencegah timeout proxy HTTP 524)
      if (data.status === 'processing' && data.job_id) {
        const jobId = data.job_id;
        let jobFinished = false;
        let consecutiveErrors = 0;

        while (!jobFinished && trIsProcessing) {
          await new Promise((resolve) => setTimeout(resolve, 1100));
          if (!trIsProcessing) break;

          try {
            const pollRes = await fetch(`/api/transcribe/job/${jobId}?t=${Date.now()}`);
            if (!pollRes.ok) {
              consecutiveErrors++;
              if (consecutiveErrors >= 10) {
                throw new Error(`Koneksi server terputus saat memeriksa status transkripsi (${pollRes.status}).`);
              }
              continue;
            }

            consecutiveErrors = 0;
            const jobData = await pollRes.json();

            if (jobData.status === 'processing') {
              const pct = typeof jobData.progress === 'number' ? Math.max(10, Math.min(96, jobData.progress)) : 35;
              if (progressBar) progressBar.style.width = `${pct}%`;
              if (progressStatus && jobData.stage) progressStatus.innerText = jobData.stage;
              if (progressSubstatus && jobData.substage) progressSubstatus.innerText = jobData.substage;
            } else if (jobData.status === 'success') {
              jobFinished = true;
              data = jobData.result || {};
            } else if (jobData.status === 'error') {
              throw new Error(jobData.error || 'Terjadi kesalahan saat memproses transkripsi.');
            }
          } catch (pollErr) {
            if (consecutiveErrors >= 10 || !pollErr.message.includes('fetch')) {
              throw pollErr;
            }
          }
        }

        if (!trIsProcessing && !jobFinished) {
          return;
        }
      }

      if (progressBar) progressBar.style.width = '100%';
      if (progressStatus) progressStatus.innerText = 'Transkripsi selesai!';
      if (progressSubstatus) progressSubstatus.innerText = 'Menyiapkan pemutar audio & naskah...';

      trResultData = data;
      setTimeout(() => {
        if (progressCard) progressCard.classList.add('hidden');
        trRenderResult();
        trShowToast('Transkripsi berhasil diselesaikan! 🎉', '✅');
      }, 350);

    } catch (err) {
      clearInterval(trProgressInterval);
      console.error('Transkrip error:', err);
      if (progressCard) progressCard.classList.add('hidden');
      if (progressBar) progressBar.style.width = '25%';
      trShowToast(`Error: ${err.message}`, '❌', 5000);
    } finally {
      trIsProcessing = false;
      if (startBtnText) startBtnText.innerText = 'Menuliskan';
      trCheckCanSubmit();
    }
  };

  // Render hasil transkrip & Inisialisasi Pemutar Audio Sinkron
  function trRenderResult() {
    if (!trResultData) return;

    const resultCard = document.getElementById('tr-result-card');
    const mediaTitleEl = document.getElementById('tr-res-media-title');
    const modeBadge = document.getElementById('tr-res-mode-badge');
    const langBadge = document.getElementById('tr-res-lang-badge');
    const durBadge = document.getElementById('tr-res-duration-badge');
    const wordsBadge = document.getElementById('tr-res-words-badge');
    const cleanContainer = document.getElementById('tr-result-clean-text');
    const segContainer = document.getElementById('tr-result-segments-container');
    const searchInput = document.getElementById('tr-search-input');
    const searchClearBtn = document.getElementById('tr-search-clear-btn');
    const searchCount = document.getElementById('tr-search-count');

    if (searchInput) searchInput.value = '';
    if (searchClearBtn) searchClearBtn.classList.add('hidden');
    if (searchCount) searchCount.classList.add('hidden');

    const rawTitle = trSelectedFile 
      ? trSelectedFile.name 
      : (trResultData.media_title || 'Audio Transkrip');
    if (mediaTitleEl) mediaTitleEl.innerText = rawTitle;

    const langName = trResultData.language_label || trResultData.language || 'Auto';
    const prob = Math.round((trResultData.language_prob || 1) * 100);

    if (modeBadge) {
      modeBadge.innerText = trResultData.mode_badge || (trResultData.mode ? trResultData.mode.toUpperCase() : '⚡ CEPAT');
    }

    if (langBadge) {
      if (trResultData.is_translated) {
        langBadge.innerText = `${langName.slice(0, 10)} ➔ EN (${prob}%)`;
      } else {
        langBadge.innerText = `${langName.slice(0, 14)} (${prob}%)`;
      }
    }
    if (durBadge) durBadge.innerText = `⏱️ ${trResultData.duration_formatted || '00:00'}`;
    if (wordsBadge) wordsBadge.innerText = `📝 ${trResultData.word_count || 0} Kata`;

    // 1. Setup Pemutar Audio Sinkron (Prioritaskan audio_url MP3 backend agar kompatibel 100% dengan semua browser)
    const audioEl = document.getElementById('tr-audio-player');
    const totalDurEl = document.getElementById('tr-total-duration');
    const curTimeEl = document.getElementById('tr-current-time');
    const progressEl = document.getElementById('tr-player-progress');

    if (audioEl) {
      audioEl.pause();
      if (trResultData.audio_url) {
        audioEl.src = trResultData.audio_url;
      } else if (trSelectedFile) {
        audioEl.src = URL.createObjectURL(trSelectedFile);
      }
      audioEl.playbackRate = trCurrentPlaybackRate;
      if (totalDurEl) totalDurEl.innerText = trResultData.duration_formatted || '00:00';
      if (curTimeEl) curTimeEl.innerText = '00:00';
      if (progressEl) progressEl.value = '0';
      trUpdatePlayPauseUI(false);
    }

    // 2. Render Paragraf Bersih (Bisa Diedit Langsung)
    if (cleanContainer) {
      if (trResultData.clean_text && trResultData.clean_text.trim()) {
        cleanContainer.innerText = trResultData.clean_text;
      } else {
        cleanContainer.innerText = '(Tidak ada ucapan atau vokal yang terdeteksi dalam rekaman ini. Pastikan audio memiliki suara percakapan yang jelas.)';
      }
    }

    // 3. Render Segmen Dialog Interaktif
    if (segContainer) {
      segContainer.innerHTML = '';
      const segments = trResultData.segments || [];
      if (segments.length === 0) {
        segContainer.innerHTML = '<p class="text-xs text-slate-400 italic py-4 text-center font-mono">Tidak ada segmen ucapan terdeteksi.</p>';
      } else {
        segments.forEach((seg, idx) => {
          const row = document.createElement('div');
          row.className = 'tr-segment-item group flex items-start gap-2 text-xs p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-indigo-400 transition-all';
          row.dataset.segIndex = String(idx);
          row.dataset.segStart = String(seg.start);
          row.dataset.segEnd = String(seg.end);

          const speakerBadgeHtml = seg.speaker ? `
            <span class="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md ${seg.speaker.includes('1') ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'} shrink-0 select-none">
              ${trEscapeHtml(seg.speaker)}
            </span>
          ` : '';

          row.innerHTML = `
            <button 
              type="button"
              onclick="trCopyTimecode('${seg.timecode}', ${seg.start})"
              class="font-mono text-indigo-600 hover:text-indigo-800 text-[11px] font-semibold bg-indigo-50 hover:bg-indigo-100 px-2 py-1 rounded-md shrink-0 select-none cursor-pointer active:scale-95 transition-all border border-indigo-200 flex items-center gap-1 group/tc" 
              title="Klik untuk dengarkan dari ${seg.timecode} & salin">
              <svg class="w-3 h-3 text-indigo-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span>${seg.timecode}</span>
            </button>
            ${speakerBadgeHtml}
            <span 
              contenteditable="true"
              spellcheck="false"
              oninput="trOnEditSegmentText(${idx}, this.innerText)"
              class="tr-seg-text text-slate-700 leading-relaxed min-w-0 flex-1 select-text text-xs sm:text-[13px] pt-0.5 focus:outline-none focus:bg-indigo-50/60 rounded px-1 transition-all" 
              title="Klik teks untuk mengedit atau dengarkan">
              ${trEscapeHtml(seg.text)}
            </span>
            <button 
              type="button"
              onclick="trCopySegmentText(${idx})"
              class="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 active:scale-90 transition-all shrink-0 ml-1"
              title="Salin baris ini">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </button>
          `;
          segContainer.appendChild(row);
        });
      }
    }

    if (resultCard) {
      resultCard.classList.remove('hidden');
      resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    trSwitchResultView(trActiveResultView || 'clean');
  }

  // Beralih antara Tampilan Paragraf Bersih vs Segmen Ber-Timecode
  window.trSwitchResultView = function (mode) {
    trActiveResultView = mode;
    const cleanBtn = document.getElementById('tr-view-clean-btn');
    const tcBtn = document.getElementById('tr-view-timecode-btn');
    const cleanContainer = document.getElementById('tr-result-clean-text');
    const segContainer = document.getElementById('tr-result-segments-container');
    const copyBtnText = document.getElementById('tr-copy-btn-text');

    const activeViewClass = 'py-1.5 px-3.5 rounded-lg bg-white text-indigo-600 shadow-xs transition-all font-semibold';
    const inactiveViewClass = 'py-1.5 px-3.5 rounded-lg text-slate-600 hover:text-slate-900 transition-all font-medium';

    if (mode === 'clean') {
      if (cleanBtn) cleanBtn.className = activeViewClass;
      if (tcBtn) tcBtn.className = inactiveViewClass;
      if (cleanContainer) cleanContainer.classList.remove('hidden');
      if (segContainer) segContainer.classList.add('hidden');
      if (copyBtnText) copyBtnText.innerText = 'Salin Teks Paragraf';
    } else {
      if (tcBtn) tcBtn.className = activeViewClass;
      if (cleanBtn) cleanBtn.className = inactiveViewClass;
      if (segContainer) segContainer.classList.remove('hidden');
      if (cleanContainer) cleanContainer.classList.add('hidden');
      if (copyBtnText) copyBtnText.innerText = 'Salin Teks Ber-Timecode';
    }

    const searchInput = document.getElementById('tr-search-input');
    if (searchInput && searchInput.value) {
      trFilterTranscript(searchInput.value);
    }
  };

  // Filter & Sorot Kata di dalam Transkrip
  window.trFilterTranscript = function (query) {
    if (!trResultData) return;
    const q = (query || '').trim();
    const searchClearBtn = document.getElementById('tr-search-clear-btn');
    const searchCount = document.getElementById('tr-search-count');
    const cleanContainer = document.getElementById('tr-result-clean-text');
    const segContainer = document.getElementById('tr-result-segments-container');
    const segItems = document.querySelectorAll('.tr-segment-item');

    const existingEmpty = document.getElementById('tr-seg-empty-search');
    if (existingEmpty) existingEmpty.remove();

    if (searchClearBtn) {
      if (q) searchClearBtn.classList.remove('hidden');
      else searchClearBtn.classList.add('hidden');
    }

    if (!q) {
      if (searchCount) searchCount.classList.add('hidden');
      if (cleanContainer) cleanContainer.innerText = trResultData.clean_text || '';
      segItems.forEach((item, idx) => {
        item.style.display = 'flex';
        const textSpan = item.querySelector('.tr-seg-text');
        const segData = trResultData.segments?.[idx];
        if (textSpan && segData) {
          textSpan.innerHTML = trEscapeHtml(segData.text);
        }
      });
      return;
    }

    const qLower = q.toLowerCase();
    let totalMatches = 0;
    let visibleSegments = 0;

    // 1. Highlight di Paragraf Bersih
    if (cleanContainer) {
      const original = trResultData.clean_text || '';
      let pos = 0;
      while ((pos = original.toLowerCase().indexOf(qLower, pos)) !== -1) {
        totalMatches++;
        pos += qLower.length;
      }
      cleanContainer.innerHTML = trHighlightText(original, q);
    }

    // 2. Filter di Segmen Timecode
    segItems.forEach((item, idx) => {
      const textSpan = item.querySelector('.tr-seg-text');
      const segData = trResultData.segments?.[idx];
      if (!textSpan || !segData) return;

      const segText = segData.text || '';
      if (segText.toLowerCase().includes(qLower)) {
        item.style.display = 'flex';
        textSpan.innerHTML = trHighlightText(segText, q);
        visibleSegments++;
      } else {
        item.style.display = 'none';
      }
    });

    if (segContainer && visibleSegments === 0 && segItems.length > 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.id = 'tr-seg-empty-search';
      emptyDiv.className = 'text-xs text-slate-500 italic py-4 text-center font-mono';
      emptyDiv.innerText = `Tidak ada segmen yang cocok dengan "${q}".`;
      segContainer.appendChild(emptyDiv);
    }

    if (searchCount) {
      searchCount.innerText = `${totalMatches} cocok`;
      searchCount.classList.remove('hidden');
    }
  };

  // Hapus pencarian dan pulihkan teks
  window.trClearSearch = function () {
    const searchInput = document.getElementById('tr-search-input');
    if (searchInput) {
      searchInput.value = '';
      trFilterTranscript('');
    }
    trHaptic('light');
  };

  // Edit Teks Paragraf Bersih Secara Langsung
  window.trOnEditCleanText = function (newText) {
    if (!trResultData) return;
    trResultData.clean_text = newText;
  };

  // Edit Segmen Dialog Secara Langsung & Perbarui Format Ekspor
  window.trOnEditSegmentText = function (idx, newText) {
    if (!trResultData?.segments?.[idx]) return;
    trResultData.segments[idx].text = newText;

    const segments = trResultData.segments;
    trResultData.clean_text = segments.map(s => s.speaker ? `${s.speaker}: ${s.text}` : s.text).join(' ');
    trResultData.timecoded_text = segments.map(s => `[${s.timecode}] ${s.speaker ? s.speaker + ': ' : ''}${s.text}`).join('\n');
    trResultData.srt = segments.map((s, i) => `${i + 1}\n${trSecondsToSrt(s.start)} --> ${trSecondsToSrt(s.end)}\n${s.speaker ? s.speaker + ': ' : ''}${s.text}\n`).join('\n');
    trResultData.vtt = 'WEBVTT\n\n' + segments.map((s, i) => `${i + 1}\n${trSecondsToVtt(s.start)} --> ${trSecondsToVtt(s.end)}\n${s.speaker ? s.speaker + ': ' : ''}${s.text}\n`).join('\n');
  };

  // Menampilkan Modal Informasi Navbar ("Bagaimana cara kerjanya", "Harga", "FAQ")
  window.trShowInfoModal = function (type) {
    const modal = document.getElementById('tr-info-modal');
    const titleEl = document.getElementById('tr-modal-title');
    const bodyEl = document.getElementById('tr-modal-body');
    if (!modal || !titleEl || !bodyEl) return;

    trHaptic('light');

    if (type === 'how') {
      titleEl.innerText = 'Bagaimana Cara Kerjanya?';
      bodyEl.innerHTML = `
        <div class="space-y-3">
          <div class="flex gap-2.5 items-start">
            <span class="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-xs">1</span>
            <p><b>Unggah atau Tempel Link:</b> Masukkan berkas audio/video dari perangkat Anda (hingga 150MB) atau tempel tautan dari YouTube, TikTok, Facebook, Drive, dll.</p>
          </div>
          <div class="flex gap-2.5 items-start">
            <span class="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-xs">2</span>
            <div>
              <p><b>Pilih Mode AI Whisper:</b></p>
              <ul class="text-xs text-slate-600 mt-1 space-y-1 list-disc pl-4">
                <li><b>⚡ Cepat:</b> Menggunakan model neural <i>Whisper Tiny int8</i> (~39M parameter) dengan greedy decoding 1-pass super kilat.</li>
                <li><b>⚖️ Seimbang:</b> Menggunakan model neural <i>Whisper Base int8</i> (~74M parameter) dengan beam search seimbang untuk rasio akurasi dan kecepatan ideal.</li>
                <li><b>🎯 Tepat:</b> Menggunakan model neural <i>Whisper Medium int8</i> (~769M parameter) dengan context continuity & beam search mendalam untuk tata bahasa & akurasi tertinggi.</li>
              </ul>
            </div>
          </div>
          <div class="flex gap-2.5 items-start">
            <span class="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-xs">3</span>
            <p><b>Hasil Akurat & Ekspor:</b> AI Whisper int8 memproses suara menjadi naskah dan dialog ber-timecode yang sinkron dengan pemutar audio dan siap diunduh dalam 7 format (.TXT, .DOCX, .PDF, .SRT, .VTT, .JSON, .CSV).</p>
          </div>
        </div>
      `;
    } else if (type === 'pricing') {
      titleEl.innerText = 'Informasi Harga & Lisensi';
      bodyEl.innerHTML = `
        <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1.5 text-emerald-900">
          <p class="font-bold text-sm">🎉 100% Gratis & Mandiri</p>
          <p>Shedap Transkrip beroperasi langsung pada server lokal Anda dengan engine Faster-Whisper CPU int8.</p>
        </div>
        <ul class="list-disc pl-4 space-y-1 text-slate-600 mt-2">
          <li>Tanpa biaya langganan bulanan.</li>
          <li>Tanpa limit kuota kata tersembunyi.</li>
          <li>Privasi data terjamin (audio tidak dikirim ke pihak ketiga).</li>
        </ul>
      `;
    } else if (type === 'faq') {
      titleEl.innerText = 'Pertanyaan Umum (FAQ)';
      bodyEl.innerHTML = `
        <div class="space-y-2.5">
          <div>
            <p class="font-bold text-slate-800">Format file apa saja yang didukung?</p>
            <p class="text-slate-500">Mendukung MP3, WAV, M4A, FLAC, OGG, AAC, MP4, MKV, MOV, WebM hingga 150 MB.</p>
          </div>
          <div>
            <p class="font-bold text-slate-800">Format ekspor apa saja yang tersedia?</p>
            <p class="text-slate-500">Tersedia 7 format ekspor lengkap: .TXT (teks biasa), .DOCX (Microsoft Word), .PDF (siap cetak), .SRT (subtitle video), .VTT (pemutar web), .JSON (data terstruktur), dan .CSV (tabel spreadsheet).</p>
          </div>
          <div>
            <p class="font-bold text-slate-800">Apakah subtitle (.SRT) cocok untuk Premiere / CapCut?</p>
            <p class="text-slate-500">Ya, file .SRT dan .VTT yang diunduh sudah sesuai standar penanda waktu internasional dan dapat langsung diimpor ke aplikasi editor video.</p>
          </div>
          <div>
            <p class="font-bold text-slate-800">Bagaimana jika rekaman memiliki noise/bising?</p>
            <p class="text-slate-500">Aktifkan opsi lanjutan <b>Pulihkan audio</b> untuk menyaring desis latar belakang via filter FFmpeg adaptif.</p>
          </div>
        </div>
      `;
    }

    modal.classList.remove('hidden');
  };

  window.trCloseInfoModal = function () {
    const modal = document.getElementById('tr-info-modal');
    if (modal) modal.classList.add('hidden');
    trHaptic('light');
  };

  // Salin Teks Transkrip Instan ke Clipboard
  window.trCopyTranscriptText = async function () {
    if (!trResultData) return;

    let textToCopy = '';
    if (trActiveResultView === 'clean') {
      textToCopy = trResultData.clean_text || trResultData.text || '';
    } else {
      textToCopy = trResultData.timecoded_text || trResultData.text || '';
    }

    if (!textToCopy.trim()) {
      trShowToast('Tidak ada teks ucapan untuk disalin', '⚠️');
      return;
    }

    const viewName = trActiveResultView === 'clean' ? 'paragraf' : 'timecode';
    const copyBtnText = document.getElementById('tr-copy-btn-text');

    const updateBtnSuccess = () => {
      if (copyBtnText) {
        const orig = copyBtnText.innerText;
        copyBtnText.innerText = '✓ Berhasil Disalin ke Clipboard!';
        setTimeout(() => (copyBtnText.innerText = orig), 2200);
      }
      trShowToast(`Teks ${viewName} berhasil disalin!`, '📋');
      trHaptic('selection');
    };

    try {
      await navigator.clipboard.writeText(textToCopy);
      updateBtnSuccess();
    } catch (err) {
      const ta = document.createElement('textarea');
      ta.value = textToCopy;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      updateBtnSuccess();
    }
  };

  // Download file ke penyimpanan lokal perangkat pengguna (100% identik dengan SHEDAPDOWNLOADER)
  function trTriggerDeviceDownload(downloadUrl, filename) {
    if (!downloadUrl) {
      trShowToast('Tautan berkas unduhan tidak valid', '⚠️');
      return;
    }

    const fullDownloadUrl = downloadUrl.startsWith('http')
      ? downloadUrl
      : `${window.location.origin}${downloadUrl}`;

    const ext = (filename || '').split('.').pop().toLowerCase();
    trShowToast('Mengunduh Berkas', '📥', 3500, filename, ext);

    const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');

    // 1. Telegram WebApp v8.0+ native downloadFile (langsung memicu download dialog & tersimpan ke memori HP)
    if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function') {
      window.Telegram.WebApp.downloadFile({
        url: fullDownloadUrl,
        file_name: filename,
      }, (accepted) => {
        if (accepted) {
          trShowToast('Unduhan Telegram', '📥', 4000, `${filename} diproses sistem...`, ext);
        } else {
          trFallbackBrowserDownload(fullDownloadUrl, filename);
        }
      });
      return;
    }

    // 2. Telegram WebApp openLink (membuka link di browser eksternal sistem agar otomatis tersimpan ke lokal perangkat)
    if (isInsideTelegram && window.Telegram?.WebApp?.openLink) {
      window.Telegram.WebApp.openLink(fullDownloadUrl, { try_instant_view: false });
      return;
    }

    // 3. Browser Standar (HP / PC Desktop)
    trFallbackBrowserDownload(fullDownloadUrl, filename);
  }
  window.trTriggerDeviceDownload = trTriggerDeviceDownload;

  function trFallbackBrowserDownload(url, filename) {
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = filename;
    downloadAnchor.style.display = 'none';
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    setTimeout(() => {
      try {
        document.body.removeChild(downloadAnchor);
      } catch (e) {}
    }, 1200);
  }

  // Unduh Berkas Hasil ke 7 Format Resmi (.TXT, .DOCX, .PDF, .SRT, .VTT, .JSON, .CSV)
  // Menjamin berkas tersimpan langsung ke memori lokal pengguna (baik Telegram WebApp maupun browser biasa)
  window.trDownloadFormat = async function (format) {
    if (!trResultData) {
      trShowToast('Belum ada data transkripsi yang dapat diunduh', '⚠️');
      return;
    }

    const fmt = (format || 'txt').toLowerCase();
    const rawName = trSelectedFile 
      ? trSelectedFile.name.replace(/\.[^/.]+$/, '') 
      : (trResultData?.media_title || 'transkrip');
    const safeBase = rawName.replace(/[^a-zA-Z0-9_\-\.]/g, '_').slice(0, 40) || 'transkrip';
    const targetFilename = `${safeBase}_transkrip.${fmt}`;

    const fmtLabels = {
      txt: 'Teks Biasa (.TXT)',
      docx: 'Dokumen Word (.DOCX)',
      pdf: 'Dokumen Siap Cetak (.PDF)',
      srt: 'Subtitle Timecoded (.SRT)',
      vtt: 'WebVTT Subtitle (.VTT)',
      json: 'Data JSON Terstruktur (.JSON)',
      csv: 'Tabel Data Excel (.CSV)'
    };
    const fmtLabel = fmtLabels[fmt] || `Format .${fmt.toUpperCase()}`;

    trHaptic('light');
    trShowToast('Menyiapkan Berkas', '⏳', 3500, fmtLabel, fmt);

    // Kumpulkan naskah dan dialog terkini (termasuk jika pengguna mengedit teks di UI)
    const currentCleanText = document.getElementById('tr-result-clean-text')?.innerText || trResultData.clean_text || trResultData.text || '';
    
    // Ambil segmen teks terkini jika diedit di tabel
    const currentSegments = (trResultData.segments || []).map((seg, idx) => {
      const segEl = document.querySelector(`.tr-segment-item[data-seg-index="${idx}"] [contenteditable="true"]`);
      const editedText = segEl ? segEl.innerText.trim() : seg.text;
      return {
        ...seg,
        text: editedText || seg.text,
      };
    });

    const payload = {
      format: fmt,
      media_title: rawName,
      language_label: trResultData.language_label || trResultData.language || 'Auto',
      duration_formatted: trResultData.duration_formatted || '00:00',
      duration: trResultData.duration || 0,
      word_count: trResultData.word_count || 0,
      processing_time: trResultData.processing_time || 0,
      clean_text: currentCleanText,
      timecoded_text: trResultData.timecoded_text || '',
      srt: trResultData.srt || '',
      vtt: trResultData.vtt || '',
      segments: currentSegments,
    };

    try {
      // 1. Prioritas Utama: Siapkan berkas di server agar mendapatkan URL download absolut
      // URL absolut wajib digunakan agar Telegram WebApp downloadFile & browser HP bisa menyimpannya ke memori lokal
      const res = await fetch('/api/transcribe/export?prepare=1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const prepData = await res.json();
        if (prepData.status === 'success' && prepData.download_url) {
          trTriggerDeviceDownload(prepData.download_url, prepData.filename || targetFilename);
          return;
        }
      }
      throw new Error(`Server respon: ${res.status}`);

    } catch (err) {
      console.warn(`Server prepare export error untuk .${fmt}, menggunakan fallback lokal:`, err);
      
      // 2. Fallback Cadangan Client-Side
      let content = '';
      let mimeType = 'text/plain;charset=utf-8';

      if (fmt === 'txt') {
        content = currentCleanText;
        mimeType = 'text/plain;charset=utf-8';
      } else if (fmt === 'csv') {
        const rows = [];
        rows.push(['\uFEFF"ID"', '"Waktu Mulai (Detik)"', '"Waktu Selesai (Detik)"', '"Timecode"', '"Pembicara"', '"Teks Transkrip"']);
        if (currentSegments.length > 0) {
          currentSegments.forEach((seg, idx) => {
            const id = seg.id || (idx + 1);
            const start = Number(seg.start || 0).toFixed(2);
            const end = Number(seg.end || 0).toFixed(2);
            const tc = `"${(seg.timecode_range || seg.timecode || '').replace(/"/g, '""')}"`;
            const spk = `"${(seg.speaker || 'Pembicara').replace(/"/g, '""')}"`;
            const txt = `"${(seg.text || '').replace(/"/g, '""')}"`;
            rows.push([id, start, end, tc, spk, txt]);
          });
        } else {
          const clean = `"${(currentCleanText || '').replace(/"/g, '""')}"`;
          rows.push([1, '0.00', Number(trResultData.duration || 0).toFixed(2), '"00:00"', '"Pembicara"', clean]);
        }
        content = rows.map(r => Array.isArray(r) ? r.join(',') : r).join('\r\n');
        mimeType = 'text/csv;charset=utf-8';
      } else if (fmt === 'srt') {
        content = trResultData.srt || '';
        mimeType = 'application/x-subrip;charset=utf-8';
      } else if (fmt === 'vtt') {
        content = trResultData.vtt || 'WEBVTT\n';
        mimeType = 'text/vtt;charset=utf-8';
      } else if (fmt === 'json') {
        content = JSON.stringify({ ...trResultData, clean_text: currentCleanText, segments: currentSegments }, null, 2);
        mimeType = 'application/json;charset=utf-8';
      }

      if (content) {
        const blob = new Blob([content], { type: mimeType });
        const downloadUrl = URL.createObjectURL(blob);
        trFallbackBrowserDownload(downloadUrl, targetFilename);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 5000);
        const ext = (targetFilename || '').split('.').pop().toLowerCase();
        trShowToast('Mengunduh Berkas', '📥', 3500, targetFilename, ext);
      } else {
        trShowToast('Gagal Menyiapkan Berkas', '❌', 4500, err.message, fmt);
      }
    }
  };

  // Reset Sesi untuk Transkripsi Baru
  window.trResetSession = function () {
    clearInterval(trProgressInterval);
    trSelectedFile = null;
    trResultData = null;
    trIsProcessing = false;
    trActiveSegmentIdx = -1;

    const audioEl = document.getElementById('tr-audio-player');
    if (audioEl) {
      audioEl.pause();
      audioEl.removeAttribute('src');
      audioEl.load();
    }
    trUpdatePlayPauseUI(false);

    trActiveTab = 'file';
    trSwitchTab('file');

    const input = document.getElementById('tr-file-input');
    if (input) input.value = '';

    const urlInput = document.getElementById('tr-url-input');
    if (urlInput) {
      urlInput.value = '';
      trDetectUrlPlatform('');
    }

    const langSelect = document.getElementById('tr-lang-select');
    if (langSelect) langSelect.value = 'id';

    const diarizeToggle = document.getElementById('tr-opt-diarize');
    if (diarizeToggle) diarizeToggle.checked = true;

    const translateToggle = document.getElementById('tr-opt-translate');
    if (translateToggle) translateToggle.checked = false;

    const enhanceToggle = document.getElementById('tr-opt-enhance');
    if (enhanceToggle) enhanceToggle.checked = false;

    const timecodeToggle = document.getElementById('tr-timecode-toggle');
    if (timecodeToggle) timecodeToggle.checked = true;

    trHighlightPlatformIcon(null);
    trCloseInfoModal();

    const searchInput = document.getElementById('tr-search-input');
    if (searchInput) searchInput.value = '';
    const searchClearBtn = document.getElementById('tr-search-clear-btn');
    if (searchClearBtn) searchClearBtn.classList.add('hidden');
    const searchCount = document.getElementById('tr-search-count');
    if (searchCount) searchCount.classList.add('hidden');

    const cleanContainer = document.getElementById('tr-result-clean-text');
    if (cleanContainer) cleanContainer.innerHTML = '';
    const segContainer = document.getElementById('tr-result-segments-container');
    if (segContainer) segContainer.innerHTML = '';

    const existingEmpty = document.getElementById('tr-seg-empty-search');
    if (existingEmpty) existingEmpty.remove();

    const mediaTitleEl = document.getElementById('tr-res-media-title');
    if (mediaTitleEl) mediaTitleEl.innerText = 'Naskah teks terdeteksi';
    const langBadge = document.getElementById('tr-res-lang-badge');
    if (langBadge) langBadge.innerText = 'ID (99%)';
    const durBadge = document.getElementById('tr-res-duration-badge');
    if (durBadge) durBadge.innerText = '⏱️ 00:00';
    const wordsBadge = document.getElementById('tr-res-words-badge');
    if (wordsBadge) wordsBadge.innerText = '📝 0 Kata';

    const dropzone = document.getElementById('tr-dropzone');
    const fileCard = document.getElementById('tr-selected-file-card');
    const resultCard = document.getElementById('tr-result-card');
    const progressCard = document.getElementById('tr-progress-card');

    if (fileCard) fileCard.classList.add('hidden');
    if (dropzone) dropzone.classList.remove('hidden');
    if (resultCard) resultCard.classList.add('hidden');
    if (progressCard) progressCard.classList.add('hidden');

    const startBtnText = document.getElementById('tr-start-btn-text');
    if (startBtnText) {
      startBtnText.innerText = 'Menuliskan';
    }
    const progressBar = document.getElementById('tr-progress-bar');
    if (progressBar) progressBar.style.width = '25%';

    trSelectMode('cepat');
    trCheckCanSubmit();

    window.scrollTo({ top: 0, behavior: 'smooth' });
    trHaptic('medium');
  };

  // Escape HTML helper
  function trEscapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function trEscapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Auto-init saat DOM siap
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.trInitApp);
  } else {
    window.trInitApp();
  }

})();
