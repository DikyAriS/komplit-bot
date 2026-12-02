/**
 * SHEDAPDOWNLOADER - Universal Social Media Video & Audio Downloader
 * Mendukung pengunduhan MP4 & MP3 tanpa watermark dari TikTok, Instagram, YouTube, Facebook, Twitter/X, SoundCloud, dll.
 */

(function () {
  let currentMediaInfo = null;
  let activeDlTab = 'mp4'; // 'mp4' | 'mp3'
  let selectedVideoQuality = 'best';
  let selectedAudioQuality = '320k';
  let activeDlTaskId = null;
  let dlPollInterval = null;
  let lastCopiedUrl = '';
  let currentDownloadFileUrl = '';
  let currentDownloadFilename = '';

  const STORAGE_KEY = 'shedap_dl_history_v1';

  // Helper Toast Notifikasi
  function showDlToast(text, icon = 'ℹ️') {
    if (typeof showToast === 'function') {
      try {
        showToast(text, icon);
        return;
      } catch (e) {}
    }
    const container = document.getElementById('toast-container');
    const toastText = document.getElementById('toast-text');
    const toastIcon = document.getElementById('toast-icon');
    if (container && toastText) {
      toastText.innerText = text;
      if (toastIcon) {
        toastIcon.innerText = icon || '';
        toastIcon.style.display = icon ? 'inline' : 'none';
      }
      container.classList.remove('opacity-0', '-translate-y-4', 'pointer-events-none');
      container.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(window.__dlToastTimer);
      window.__dlToastTimer = setTimeout(() => {
        container.classList.remove('opacity-100', 'translate-y-0');
        container.classList.add('opacity-0', '-translate-y-4', 'pointer-events-none');
      }, 2600);
    }
  }

  function initDownloaderApp() {
    renderDlHistory();

    document.body.style.backgroundColor = '#0A0D14';
    document.body.style.color = '#F1F5F9';
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      if (tg.setHeaderColor) tg.setHeaderColor('#0A0D14');
      if (tg.setBackgroundColor) tg.setBackgroundColor('#0A0D14');
    }
  }
  window.initDownloaderApp = initDownloaderApp;

  function handleDlUrlInput(val) {
    val = (val || '').trim();
    const clearBtn = document.getElementById('dl-clear-btn');
    if (clearBtn) {
      if (val.length > 0) clearBtn.classList.remove('hidden');
      else clearBtn.classList.add('hidden');
    }

    if (currentMediaInfo && currentMediaInfo.url && val.length > 0 && val !== currentMediaInfo.url) {
      hideDlPreview();
    }

    const badge = document.getElementById('dl-platform-badge');
    if (!badge) return;

    if (!val) {
      badge.innerHTML = '';
      badge.classList.add('hidden');
      return;
    }

    let target = val;
    const match = val.match(/https?:\/\/[^\s]+/);
    if (match) {
      target = match[0];
    }

    let host = '';
    let lower = target.toLowerCase();
    try {
      const rawUrl = lower.includes('://') ? lower : `https://${lower}`;
      host = new URL(rawUrl).hostname;
    } catch (e) {
      host = lower;
    }

    badge.classList.remove('hidden');

    if (host.endsWith('youtube.com') || host.endsWith('youtu.be')) {
      const isShorts = lower.includes('shorts');
      badge.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-red-500"></span>${isShorts ? 'YT SHORTS' : 'YOUTUBE HD'}</span>`;
      badge.className = 'text-[10px] font-mono font-bold bg-red-500/15 text-red-400 border border-red-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('instagram.com') || host.endsWith('instagr.am')) {
      const isReel = lower.includes('/reel/') || lower.includes('/reels/') || lower.includes('/share/reel/') || lower.includes('/share/r/');
      badge.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-pink-500"></span>${isReel ? 'IG REELS' : 'INSTAGRAM'}</span>`;
      badge.className = 'text-[10px] font-mono font-bold bg-pink-500/15 text-pink-400 border border-pink-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('tiktok.com') || host.endsWith('douyin.com')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-cyan-400"></span>TIKTOK (NO WM)</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('facebook.com') || host.endsWith('fb.watch') || host.endsWith('fb.com') || host === 'fb.me') {
      const isReel = lower.includes('reel');
      badge.innerHTML = `<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>${isReel ? 'FB REELS' : 'FACEBOOK'}</span>`;
      badge.className = 'text-[10px] font-mono font-bold bg-blue-500/15 text-blue-400 border border-blue-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('twitter.com') || host === 'x.com' || host.endsWith('.x.com') || host === 't.co') {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-white"></span>X / TWITTER</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-zinc-800 text-zinc-200 border border-zinc-700 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('threads.net') || host === 'threads.com' || host.endsWith('.threads.com')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-white"></span>THREADS</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-zinc-800 text-zinc-200 border border-zinc-700 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('pinterest.com') || host.endsWith('pin.it')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>PINTEREST</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('reddit.com') || host.endsWith('redd.it')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-orange-500"></span>REDDIT</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-orange-500/15 text-orange-400 border border-orange-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('soundcloud.com')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>SOUNDCLOUD</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('bilibili.com') || host.endsWith('b23.tv')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-sky-500"></span>BILIBILI</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (host.endsWith('vimeo.com') || host.endsWith('dailymotion.com') || host.endsWith('snackvideo.com')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>VIDEO</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else if (lower.startsWith('http://') || lower.startsWith('https://') || lower.includes('.com') || lower.includes('.be') || lower.includes('.tv')) {
      badge.innerHTML = '<span class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-pink-500"></span>LINK SOSMED</span>';
      badge.className = 'text-[10px] font-mono font-bold bg-pink-500/15 text-pink-300 border border-pink-500/30 px-2.5 py-0.5 rounded-lg shadow-xs';
    } else {
      badge.innerHTML = '';
      badge.classList.add('hidden');
    }
  }
  window.handleDlUrlInput = handleDlUrlInput;

  function clearDlInput() {
    const input = document.getElementById('dl-url-input');
    if (input) {
      input.value = '';
      input.focus();
    }
    handleDlUrlInput('');
    hideDlPreview();
  }
  window.clearDlInput = clearDlInput;

  function applyDlPastedText(rawText) {
    if (!rawText) return;
    let text = String(rawText).trim();
    const match = text.match(/https?:\/\/[^\s]+/);
    if (match) {
      text = match[0].replace(/[).,\]>"']+$/, '');
    }
    const input = document.getElementById('dl-url-input');
    if (input) {
      input.value = text;
      handleDlUrlInput(text);
      inspectMediaUrl();
    }
  }

  function pasteFromClipboard() {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');

    const tg = window.Telegram?.WebApp;
    if (tg && typeof tg.readTextFromClipboard === 'function') {
      try {
        tg.readTextFromClipboard((clipText) => {
          if (clipText && String(clipText).trim()) {
            applyDlPastedText(clipText);
          } else {
            fallbackDlBrowserPaste();
          }
        });
        return;
      } catch (e) {
        console.warn('Telegram clipboard read error:', e);
      }
    }

    fallbackDlBrowserPaste();
  }
  window.pasteFromClipboard = pasteFromClipboard;

  async function fallbackDlBrowserPaste() {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        let text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          applyDlPastedText(text);
          return;
        }
      }
    } catch (e) {
      console.warn('Gagal membaca clipboard langsung:', e);
    }

    const input = document.getElementById('dl-url-input');
    if (input) {
      input.focus();
    }
  }

  function setDlExample(url) {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    const input = document.getElementById('dl-url-input');
    if (input) {
      input.value = url;
      handleDlUrlInput(url);
      inspectMediaUrl();
    }
  }
  window.setDlExample = setDlExample;

  function hideDlPreview() {
    if (dlPollInterval) {
      clearInterval(dlPollInterval);
      dlPollInterval = null;
    }
    const preview = document.getElementById('dl-preview-card');
    const progress = document.getElementById('dl-progress-card');
    const result = document.getElementById('dl-result-card');
    if (preview) preview.classList.add('hidden');
    if (progress) progress.classList.add('hidden');
    if (result) result.classList.add('hidden');
    currentMediaInfo = null;
  }

  async function inspectMediaUrl() {
    const input = document.getElementById('dl-url-input');
    const url = input ? input.value.trim() : '';
    if (!url) {
      showDlToast('Silakan masukkan tautan TikTok, Reels, atau video sosmed terlebih dahulu.', '⚠️');
      if (input) input.focus();
      return;
    }

    if (typeof hapticFeedback === 'function') hapticFeedback('medium');

    const inspectBtn = document.getElementById('dl-inspect-btn');
    const inspectText = document.getElementById('dl-inspect-text');
    const inspectIcon = document.getElementById('dl-inspect-icon');

    // UI Loading State
    if (inspectBtn) inspectBtn.disabled = true;
    if (inspectText) inspectText.innerText = 'Memeriksa Tautan Sosmed...';
    if (inspectIcon) inspectIcon.classList.add('animate-spin');

    hideDlPreview();

    try {
      const resp = await fetch('/api/downloader/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url }),
      });

      const data = await resp.json();
      if (!resp.ok || data.status !== 'success') {
        throw new Error(data.message || 'Gagal memeriksa informasi video.');
      }

      currentMediaInfo = data;
      renderMediaPreview(data);

      if (typeof hapticFeedback === 'function') hapticFeedback('success');
      showDlToast('Video sosmed berhasil dianalisis!', '✓');
    } catch (err) {
      console.error('Error inspectMediaUrl:', err);
      showDlToast(err.message || 'Tautan tidak valid atau server media sosial menolak akses.', '⚠️');
      if (typeof hapticFeedback === 'function') hapticFeedback('error');
    } finally {
      if (inspectBtn) inspectBtn.disabled = false;
      if (inspectText) inspectText.innerText = 'Periksa Tautan';
      if (inspectIcon) inspectIcon.classList.remove('animate-spin');
    }
  }
  window.inspectMediaUrl = inspectMediaUrl;

  function renderMediaPreview(info) {
    const previewCard = document.getElementById('dl-preview-card');
    if (!previewCard) return;

    // Set Platform Tag
    const platTag = document.getElementById('dl-media-platform-tag');
    if (platTag && info.platform) {
      platTag.innerText = info.platform.badge || 'SOSMED';
      platTag.style.color = '#FF5C8A';
      platTag.style.borderColor = 'rgba(255, 92, 138, 0.4)';
    }

    // Set Info
    const thumbEl = document.getElementById('dl-media-thumb');
    if (thumbEl) {
      thumbEl.src = info.thumbnail || '';
      thumbEl.style.opacity = info.thumbnail ? '1' : '0';
    }

    const durEl = document.getElementById('dl-media-duration');
    if (durEl) durEl.innerText = info.duration_str || '00:00';

    const titleEl = document.getElementById('dl-media-title');
    if (titleEl) titleEl.innerText = info.title || 'Video Media Sosial';

    const authorEl = document.getElementById('dl-media-author');
    if (authorEl) {
      const uploader = info.uploader || (info.platform ? info.platform.name : 'ShedapDownloader');
      authorEl.innerText = uploader.startsWith('@') ? uploader : `@${uploader}`;
    }

    // Render Video Grid
    renderVideoOptions(info.video_formats || []);

    // Render Audio Grid
    renderAudioOptions(info.audio_formats || []);

    // Sinkronkan tab aktif & opsi yang tampil
    switchDlTab(activeDlTab || 'mp4');

    // Tampilkan Card
    previewCard.classList.remove('hidden');
    previewCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    updateStartBtnText();
  }

  function renderVideoOptions(formats) {
    const grid = document.getElementById('dl-video-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!formats || formats.length === 0) {
      formats = [
        { code: 'best', label: 'Kualitas Asli (HD)', badge: 'ASLI', is_recommended: true },
        { code: '720p', label: 'High Definition (720p)', badge: '720P', is_recommended: false },
        { code: '360p', label: 'Hemat Kuota (360p)', badge: '360P', is_recommended: false },
        { code: '144p', label: 'Resolusi Rendah (144p)', badge: '144P', is_recommended: false },
      ];
    }

    const rec = formats.find(f => f.is_recommended) || formats[0];
    selectedVideoQuality = rec ? rec.code : 'best';

    formats.forEach(f => {
      const isSelected = (f.code === selectedVideoQuality);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.onclick = () => selectDlResolution(f.code);
      btn.id = `dl-opt-vid-${f.code}`;
      btn.className = `p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between cursor-pointer ${
        isSelected
          ? 'border-pink-500 bg-pink-500/15 text-white ring-1 ring-pink-500/50 shadow-sm'
          : 'border-white/10 bg-[#080A10] hover:bg-white/[0.04] text-slate-300 hover:border-pink-500/30'
      }`;

      btn.innerHTML = `
        <div class="flex items-center justify-between w-full mb-1">
          <span class="text-xs font-bold font-mono tracking-tight text-white">${f.code.toUpperCase()}</span>
          <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
            isSelected ? 'bg-pink-500 text-white' : 'bg-white/10 text-slate-400'
          }">${f.badge || 'MP4'}</span>
        </div>
        <p class="text-[10.5px] text-slate-400 truncate leading-tight">${f.label}</p>
        <span class="text-[9px] font-mono text-pink-300/80 mt-1.5">${f.filesize || 'Format Asli'}</span>
      `;

      grid.appendChild(btn);
    });
  }

  function renderAudioOptions(formats) {
    const grid = document.getElementById('dl-audio-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (!formats || formats.length === 0) {
      formats = [
        { code: '320k', label: '320 kbps (Musik Jernih)', badge: '320K', filesize: 'Otomatis', is_recommended: true },
        { code: '256k', label: '256 kbps (Kualitas Tinggi)', badge: '256K', filesize: 'Otomatis', is_recommended: false },
        { code: '192k', label: '192 kbps (Standar)', badge: '192K', filesize: 'Otomatis', is_recommended: false },
        { code: '128k', label: '128 kbps (Hemat Ruang)', badge: '128K', filesize: 'Otomatis', is_recommended: false },
      ];
    }

    const rec = formats.find(f => f.is_recommended) || formats[0];
    selectedAudioQuality = rec ? rec.code : '320k';

    formats.forEach(f => {
      const isSelected = (f.code === selectedAudioQuality);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.onclick = () => selectDlAudio(f.code);
      btn.id = `dl-opt-aud-${f.code}`;
      btn.className = `p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between cursor-pointer ${
        isSelected
          ? 'border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500/50 shadow-sm'
          : 'border-white/10 bg-[#080A10] hover:bg-white/[0.04] text-slate-300 hover:border-purple-500/30'
      }`;

      btn.innerHTML = `
        <div class="flex items-center justify-between w-full mb-1">
          <span class="text-xs font-bold font-mono tracking-tight text-white">${f.code.toUpperCase()}</span>
          <span class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
            isSelected ? 'bg-purple-500 text-white' : 'bg-white/10 text-slate-400'
          }">${f.badge || 'MP3'}</span>
        </div>
        <p class="text-[10.5px] text-slate-400 truncate leading-tight">${f.label}</p>
        <span class="text-[9px] font-mono text-purple-300/80 mt-1.5">${f.filesize || 'Format MP3'}</span>
      `;

      grid.appendChild(btn);
    });
  }

  function switchDlTab(tab) {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    activeDlTab = tab;

    const tabVideo = document.getElementById('dl-tab-video');
    const tabAudio = document.getElementById('dl-tab-audio');
    const videoOpts = document.getElementById('dl-video-options');
    const audioOpts = document.getElementById('dl-audio-options');

    if (tab === 'mp4') {
      if (tabVideo) tabVideo.className = 'flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md cursor-pointer';
      if (tabAudio) tabAudio.className = 'flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-slate-400 hover:text-white hover:bg-white/[0.04] cursor-pointer';
      if (videoOpts) videoOpts.classList.remove('hidden');
      if (audioOpts) audioOpts.classList.add('hidden');
    } else {
      if (tabAudio) tabAudio.className = 'flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md cursor-pointer';
      if (tabVideo) tabVideo.className = 'flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 text-slate-400 hover:text-white hover:bg-white/[0.04] cursor-pointer';
      if (audioOpts) audioOpts.classList.remove('hidden');
      if (videoOpts) videoOpts.classList.add('hidden');
    }

    updateStartBtnText();
  }
  window.switchDlTab = switchDlTab;

  function selectDlResolution(code) {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    selectedVideoQuality = code;
    document.querySelectorAll('#dl-video-grid button').forEach(b => {
      b.className = 'p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between border-white/10 bg-[#080A10] hover:bg-white/[0.04] text-slate-300 hover:border-pink-500/30 cursor-pointer';
      const badge = b.querySelector('span.rounded');
      if (badge) badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/10 text-slate-400';
    });

    const activeBtn = document.getElementById(`dl-opt-vid-${code}`);
    if (activeBtn) {
      activeBtn.className = 'p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between border-pink-500 bg-pink-500/15 text-white ring-1 ring-pink-500/50 shadow-sm cursor-pointer';
      const badge = activeBtn.querySelector('span.rounded');
      if (badge) badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-pink-500 text-white';
    }

    updateStartBtnText();
  }
  window.selectDlResolution = selectDlResolution;

  function selectDlAudio(code) {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    selectedAudioQuality = code;
    document.querySelectorAll('#dl-audio-grid button').forEach(b => {
      b.className = 'p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between border-white/10 bg-[#080A10] hover:bg-white/[0.04] text-slate-300 hover:border-purple-500/30 cursor-pointer';
      const badge = b.querySelector('span.rounded');
      if (badge) badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-white/10 text-slate-400';
    });

    const activeBtn = document.getElementById(`dl-opt-aud-${code}`);
    if (activeBtn) {
      activeBtn.className = 'p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between border-purple-500 bg-purple-500/15 text-white ring-1 ring-purple-500/50 shadow-sm cursor-pointer';
      const badge = activeBtn.querySelector('span.rounded');
      if (badge) badge.className = 'text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-500 text-white';
    }

    updateStartBtnText();
  }
  window.selectDlAudio = selectDlAudio;

  function updateStartBtnText() {
    const btnText = document.getElementById('dl-start-btn-text');
    const startBtn = document.getElementById('dl-start-btn');
    if (!btnText || !startBtn) return;

    if (activeDlTab === 'mp4') {
      const qText = selectedVideoQuality === 'best' ? 'KUALITAS ASLI' : selectedVideoQuality.toUpperCase();
      btnText.innerText = `Unduh Video MP4 (${qText})`;
    } else {
      btnText.innerText = `Unduh Audio MP3 (${selectedAudioQuality.toUpperCase()})`;
    }
  }

  async function executeMediaDownload() {
    if (!currentMediaInfo) {
      showDlToast('Informasi konten belum siap.', '⚠️');
      return;
    }

    if (typeof hapticFeedback === 'function') hapticFeedback('medium');

    const quality = (activeDlTab === 'mp4') ? selectedVideoQuality : selectedAudioQuality;
    const formatType = activeDlTab;

    const previewCard = document.getElementById('dl-preview-card');
    const progressCard = document.getElementById('dl-progress-card');
    const resultCard = document.getElementById('dl-result-card');

    if (previewCard) previewCard.classList.add('hidden');
    if (resultCard) resultCard.classList.add('hidden');
    if (progressCard) {
      progressCard.classList.remove('hidden');
      progressCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    updateDlProgress(0, 'Menghubungkan ke server sosmed...');

    try {
      const resp = await fetch('/api/downloader/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: currentMediaInfo.url || currentMediaInfo.webpage_url,
          format_type: formatType,
          quality: quality,
        }),
      });

      const data = await resp.json();
      if (!resp.ok || data.status !== 'processing') {
        throw new Error(data.message || 'Gagal memulai proses unduhan.');
      }

      activeDlTaskId = data.task_id;
      startDlStatusPolling(activeDlTaskId);
    } catch (err) {
      console.error('Error executeMediaDownload:', err);
      showDlToast(err.message || 'Gagal memulai unduhan.', '⚠️');
      if (progressCard) progressCard.classList.add('hidden');
      if (previewCard) previewCard.classList.remove('hidden');
      if (typeof hapticFeedback === 'function') hapticFeedback('error');
    }
  }
  window.executeMediaDownload = executeMediaDownload;

  function updateDlProgress(percent, msg, speed, eta) {
    const bar = document.getElementById('dl-progress-bar');
    const pctText = document.getElementById('dl-progress-percent');
    const msgText = document.getElementById('dl-progress-msg');
    const spdText = document.getElementById('dl-progress-speed');
    const etaText = document.getElementById('dl-progress-eta');

    const p = Math.max(0, Math.min(100, Math.round(percent)));
    if (bar) bar.style.width = `${p}%`;
    if (pctText) pctText.innerText = `${p}%`;
    if (msgText && msg) msgText.innerText = msg;
    if (spdText) spdText.innerText = speed || '';
    if (etaText) etaText.innerText = eta ? `ETA: ${eta}` : '';
  }

  let pollFailCount = 0;
  function startDlStatusPolling(taskId) {
    if (dlPollInterval) clearInterval(dlPollInterval);
    pollFailCount = 0;

    dlPollInterval = setInterval(async () => {
      try {
        const resp = await fetch(`/api/downloader/status/${taskId}`);
        if (!resp.ok) {
          throw new Error('Gagal memeriksa status unduhan.');
        }

        const data = await resp.json();
        pollFailCount = 0;

        if (data.status === 'queued') {
          updateDlProgress(data.percent || 3, data.message || 'Menyiapkan unduhan sosmed...', '', '');
        } else if (data.status === 'downloading') {
          updateDlProgress(data.percent || 10, data.message || 'Mengunduh video sosmed...', data.speed, data.eta);
        } else if (data.status === 'processing') {
          updateDlProgress(data.percent || 95, data.message || 'Memproses video tanpa watermark...', '', '');
        } else if (data.status === 'completed') {
          clearInterval(dlPollInterval);
          dlPollInterval = null;
          updateDlProgress(100, 'Pengunduhan berhasil!');
          handleDlComplete(data.result, true);
        } else if (data.status === 'error') {
          clearInterval(dlPollInterval);
          dlPollInterval = null;
          const errorMsg = data.message || 'Proses unduhan gagal.';
          console.warn('Downloader task error:', errorMsg);
          showDlToast(errorMsg, '⚠️');
          const progressCard = document.getElementById('dl-progress-card');
          const previewCard = document.getElementById('dl-preview-card');
          if (progressCard) progressCard.classList.add('hidden');
          if (previewCard) previewCard.classList.remove('hidden');
          if (typeof hapticFeedback === 'function') hapticFeedback('error');
        }
      } catch (err) {
        pollFailCount++;
        if (pollFailCount > 5) {
          clearInterval(dlPollInterval);
          dlPollInterval = null;
          console.error('Polling network error:', err);
          showDlToast(err.message || 'Terjadi gangguan jaringan saat memantau unduhan.', '⚠️');
          const progressCard = document.getElementById('dl-progress-card');
          const previewCard = document.getElementById('dl-preview-card');
          if (progressCard) progressCard.classList.add('hidden');
          if (previewCard) previewCard.classList.remove('hidden');
          if (typeof hapticFeedback === 'function') hapticFeedback('error');
        }
      }
    }, 600);
  }

  function handleDlComplete(result, autoDownload = true) {
    if (typeof hapticFeedback === 'function') hapticFeedback('success');

    const globalMusic = document.getElementById('audio-player');
    if (globalMusic && !globalMusic.paused) {
      try { globalMusic.pause(); } catch (e) {}
    }

    const progressCard = document.getElementById('dl-progress-card');
    const resultCard = document.getElementById('dl-result-card');

    if (progressCard) progressCard.classList.add('hidden');
    if (!resultCard) return;

    // Badge
    const resBadge = document.getElementById('dl-result-badge');
    if (resBadge) {
      resBadge.innerText = `${(result.format || 'MP4').toUpperCase()} ${(result.quality || '').toUpperCase()}`;
    }

    // Details
    const resTitle = document.getElementById('dl-result-title');
    if (resTitle) resTitle.innerText = result.title || 'Berkas Unduhan';

    const resSize = document.getElementById('dl-result-size');
    if (resSize) resSize.innerText = `Ukuran: ${result.filesize || 'Selesai'}`;

    const resDur = document.getElementById('dl-result-duration');
    if (resDur) resDur.innerText = `Durasi: ${result.duration_str || '00:00'}`;

    // Download Button Reference
    currentDownloadFileUrl = result.download_url;
    currentDownloadFilename = result.friendly_filename || result.filename;
    lastCopiedUrl = `${window.location.origin}${result.download_url}`;

    // In-App Player
    const videoPlayer = document.getElementById('dl-preview-video');
    const audioPlayer = document.getElementById('dl-preview-audio');

    const sep = (result.download_url || '').includes('?') ? '&' : '?';
    const streamUrl = (result.download_url || '').includes('stream=1')
      ? result.download_url
      : `${result.download_url}${sep}stream=1`;

    if (result.format === 'mp3') {
      if (videoPlayer) {
        videoPlayer.classList.add('hidden');
        videoPlayer.pause();
        videoPlayer.removeAttribute('src');
        videoPlayer.load();
      }
      if (audioPlayer) {
        audioPlayer.src = streamUrl;
        audioPlayer.classList.remove('hidden');
      }
    } else {
      if (audioPlayer) {
        audioPlayer.classList.add('hidden');
        audioPlayer.pause();
        audioPlayer.removeAttribute('src');
        audioPlayer.load();
      }
      if (videoPlayer) {
        videoPlayer.setAttribute('playsinline', '');
        videoPlayer.setAttribute('webkit-playsinline', '');
        videoPlayer.src = streamUrl;
        videoPlayer.classList.remove('hidden');
      }
    }

    if (autoDownload) {
      triggerDlFileDownload(currentDownloadFileUrl, currentDownloadFilename);

      saveToDlHistory({
        id: result.filename,
        friendly_filename: currentDownloadFilename,
        title: result.title,
        format: result.format,
        quality: result.quality,
        filesize: result.filesize,
        download_url: result.download_url,
        thumbnail: result.thumbnail,
        duration_str: result.duration_str,
        timestamp: Date.now(),
      });
    }

    resultCard.classList.remove('hidden');
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function copyDlResultUrl() {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    if (!lastCopiedUrl) return;

    let success = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(lastCopiedUrl);
        success = true;
      }
    } catch (e) {
      // Fallback
    }

    if (!success) {
      try {
        const dummy = document.createElement('textarea');
        dummy.value = lastCopiedUrl;
        dummy.setAttribute('readonly', '');
        dummy.style.position = 'fixed';
        dummy.style.opacity = '0';
        document.body.appendChild(dummy);
        dummy.select();
        success = document.execCommand('copy');
        document.body.removeChild(dummy);
      } catch (e2) {}
    }

    if (success) {
      const copyText = document.getElementById('dl-copy-link-text');
      if (copyText) {
        copyText.innerText = 'Tersalin! ✓';
        setTimeout(() => {
          copyText.innerText = 'Salin Tautan';
        }, 2000);
      }
      showDlToast('Tautan unduhan berhasil disalin!', '📋');
    } else {
      showDlToast('Gagal menyalin tautan secara otomatis.', '⚠️');
    }
  }
  window.copyDlResultUrl = copyDlResultUrl;

  function triggerDlFileDownload(customUrl, customFilename) {
    if (typeof hapticFeedback === 'function') hapticFeedback('medium');

    const downloadUrl = (typeof customUrl === 'string' && customUrl) ? customUrl : currentDownloadFileUrl;
    const filename = (typeof customFilename === 'string' && customFilename) ? customFilename : (currentDownloadFilename || 'media');

    if (!downloadUrl) {
      showDlToast('Belum ada berkas untuk diunduh.', '⚠️');
      return;
    }

    const fullDownloadUrl = downloadUrl.startsWith('http')
      ? downloadUrl
      : `${window.location.origin}${downloadUrl}`;

    showDlToast(`Mengunduh ${filename}...`, '💾');

    const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');

    // 1. Telegram WebApp v8.0+ native downloadFile
    if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function') {
      window.Telegram.WebApp.downloadFile({
        url: fullDownloadUrl,
        file_name: filename,
      }, (accepted) => {
        if (accepted) {
          showDlToast('Unduhan diproses Telegram...', '📥');
        } else {
          fallbackBrowserDownload(fullDownloadUrl, filename);
        }
      });
      return;
    }

    // 2. Telegram WebApp openLink
    if (isInsideTelegram && window.Telegram?.WebApp?.openLink) {
      window.Telegram.WebApp.openLink(fullDownloadUrl, { try_instant_view: false });
      return;
    }

    // 3. Browser Standar (HP / PC)
    fallbackBrowserDownload(fullDownloadUrl, filename);
  }
  window.triggerDlFileDownload = triggerDlFileDownload;

  function fallbackBrowserDownload(url, filename) {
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
    }, 1000);
  }

  function resetDlForNextMedia() {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    if (dlPollInterval) {
      clearInterval(dlPollInterval);
      dlPollInterval = null;
    }
    clearDlInput();

    const videoPlayer = document.getElementById('dl-preview-video');
    const audioPlayer = document.getElementById('dl-preview-audio');
    if (videoPlayer) {
      videoPlayer.pause();
      videoPlayer.removeAttribute('src');
      videoPlayer.load();
      videoPlayer.classList.add('hidden');
    }
    if (audioPlayer) {
      audioPlayer.pause();
      audioPlayer.removeAttribute('src');
      audioPlayer.load();
      audioPlayer.classList.add('hidden');
    }

    const copyText = document.getElementById('dl-copy-link-text');
    if (copyText) copyText.innerText = 'Salin Tautan';

    const input = document.getElementById('dl-url-input');
    if (input) {
      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      input.focus();
    }
  }
  window.resetDlForNextMedia = resetDlForNextMedia;

  // ==================== STORAGE & HISTORY ====================

  function getDlHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveToDlHistory(item) {
    try {
      let list = getDlHistory();
      list = list.filter(i => i.id !== item.id);
      list.unshift(item);
      if (list.length > 20) list = list.slice(0, 20);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      renderDlHistory();
    } catch (e) {
      console.warn('Gagal menyimpan riwayat unduhan:', e);
    }
  }

  function playDlHistoryItem(index) {
    if (typeof hapticFeedback === 'function') hapticFeedback('light');
    const list = getDlHistory();
    const item = list[index];
    if (!item) return;

    handleDlComplete({
      filename: item.id,
      friendly_filename: item.friendly_filename || item.title,
      title: item.title,
      filesize: item.filesize,
      format: item.format,
      quality: item.quality,
      download_url: item.download_url,
      thumbnail: item.thumbnail,
      duration_str: item.duration_str || '',
    }, false);
  }
  window.playDlHistoryItem = playDlHistoryItem;

  function downloadDlHistoryItem(index) {
    const list = getDlHistory();
    const item = list[index];
    if (item && item.download_url) {
      triggerDlFileDownload(item.download_url, item.friendly_filename || item.id || 'media');
    }
  }
  window.downloadDlHistoryItem = downloadDlHistoryItem;

  function renderDlHistory() {
    const container = document.getElementById('dl-history-list');
    if (!container) return;

    const list = getDlHistory();
    if (list.length === 0) {
      container.innerHTML = '<div class="py-6 text-center space-y-1"><p class="text-xs font-semibold text-slate-400">Belum ada riwayat unduhan</p><p class="text-[11px] text-slate-500">Video sosmed yang selesai diunduh akan tersimpan di sini</p></div>';
      return;
    }

    container.innerHTML = '';
    const now = new Date();
    list.forEach((item, index) => {
      const itemDate = new Date(item.timestamp || Date.now());
      const isToday = itemDate.toDateString() === now.toDateString();
      const timeStr = itemDate.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const dateStr = isToday
        ? `Hari ini, ${timeStr}`
        : `${itemDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, ${timeStr}`;

      const row = document.createElement('div');
      row.className = 'flex items-center justify-between p-2.5 rounded-xl bg-[#080A10] border border-white/[0.08] hover:border-pink-500/40 hover:bg-white/[0.02] transition-all duration-150 gap-2.5 group shadow-xs';

      const thumbHtml = item.thumbnail
        ? `<img src="${item.thumbnail}" class="w-full h-full object-cover" onerror="this.style.opacity='0'">`
        : `<span class="text-xs font-mono font-bold text-pink-400">${item.format === 'mp3' ? '🎵' : '🎬'}</span>`;

      const titleSafe = (item.title || 'Berkas Unduhan').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const qualityStr = `${(item.format || 'mp4').toUpperCase()} ${(item.quality || '').toUpperCase()} · ${item.filesize || ''} · ${dateStr}`;

      row.innerHTML = `
        <div onclick="playDlHistoryItem(${index})" class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer" title="Putar pratinjau">
          <div class="relative w-11 h-11 rounded-lg bg-black border border-white/10 flex items-center justify-center shrink-0 overflow-hidden shadow-inner group-hover:border-pink-400/50 transition-colors">
            ${thumbHtml}
            <span class="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] font-mono font-bold text-center text-pink-300 py-0.2 uppercase">
              ${(item.format || 'mp4').toUpperCase()}
            </span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-semibold text-white group-hover:text-pink-300 transition-colors truncate leading-snug">${titleSafe}</p>
            <p class="text-[10.5px] text-slate-400 font-mono mt-0.5">${qualityStr}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button 
            type="button"
            onclick="playDlHistoryItem(${index})" 
            class="p-2 rounded-lg bg-white/[0.05] border border-white/10 hover:bg-pink-500/20 hover:border-pink-500/40 text-slate-300 hover:text-white active:scale-90 transition-all cursor-pointer shadow-xs" 
            title="Putar Pratinjau">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          </button>
          <button 
            type="button"
            onclick="downloadDlHistoryItem(${index})" 
            class="p-2 rounded-lg bg-white/[0.05] border border-white/10 hover:bg-emerald-500/20 hover:border-emerald-500/40 text-slate-300 hover:text-emerald-300 active:scale-90 transition-all cursor-pointer shadow-xs" 
            title="Simpan ke Perangkat">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
        </div>
      `;
      container.appendChild(row);
    });
  }

  function clearDlHistory() {
    if (typeof hapticFeedback === 'function') hapticFeedback('medium');
    const doClear = () => {
      localStorage.removeItem(STORAGE_KEY);
      renderDlHistory();
      showDlToast('Riwayat unduhan berhasil dibersihkan', '🗑️');
    };

    if (window.Telegram?.WebApp?.showConfirm) {
      window.Telegram.WebApp.showConfirm('Hapus seluruh riwayat unduhan lokal?', (ok) => {
        if (ok) doClear();
      });
    } else if (confirm('Hapus seluruh riwayat unduhan lokal?')) {
      doClear();
    }
  }
  window.clearDlHistory = clearDlHistory;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const videoPlayer = document.getElementById('dl-preview-video');
      const audioPlayer = document.getElementById('dl-preview-audio');
      if (videoPlayer && !videoPlayer.paused) videoPlayer.pause();
      if (audioPlayer && !audioPlayer.paused) audioPlayer.pause();
    }
  });

})();