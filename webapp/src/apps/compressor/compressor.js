
    // ==================== 15. SHEDAP KOMPRESSOR ENGINE LOGIC ====================
    let currentCompressLevel = 'medium';
    let selectedCompressFile = null;
    let compressOptWebP = false;
    let compressOptMute = false;
    let compressOptResolution = '';
    let compressOptBitrate = '';
    let compressOptMono = false;
    let lastCompressedDownloadUrl = '';
    let lastEstimatedBytes = 0;
    let isCompressing = false;

    let fileInspectionData = {
      pdfHasImages: null,
      imgWidth: 0,
      imgHeight: 0,
      mediaDuration: 0
    };

    const LEVEL_SPECS = {
      lossless: { name: 'Murni (Lossless)', factor: 0.88, savings: '12%', badge: 'Murni · Lossless (~10-25%)' },
      low:      { name: 'Studio (Ringan)',  factor: 0.65, savings: '35%', badge: 'Ringan · Kualitas Tinggi (~30-45%)' },
      medium:   { name: 'Optimal (Seimbang)', factor: 0.42, savings: '58%', badge: 'Seimbang · Rekomendasi (~50-65%)' },
      high:     { name: 'Hemat Kuota (Kuat)', factor: 0.25, savings: '75%', badge: 'Kuat · Ukuran Kecil (~70-80%)' },
      extreme:  { name: 'Ultra Compact (Ekstrem)', factor: 0.12, savings: '88%', badge: 'Maksimal · Paling Ringkas (~85-95%)' }
    };

    const PDF_LEVEL_INFO = {
      lossless: { pill: '300 DPI · Cetak & Arsip', desc: 'Preservasi kualitas maksimum dokumen, teks dan gambar tetap tajam sempurna.' },
      low:      { pill: '200 DPI · Kantor & Cetak', desc: 'Kualitas tajam untuk kebutuhan kantor, laporan resmi, dan presentasi.' },
      medium:   { pill: '150 DPI · E-Book & Web', desc: 'Standar terbaik untuk dokumen kerja, bacaan digital, dan lampiran email.' },
      high:     { pill: '96 DPI · Layar & Chat', desc: 'Penyusutan signifikan untuk pengiriman cepat melalui WhatsApp dan chat.' },
      extreme:  { pill: '60 DPI · Sangat Ringkas', desc: 'Kompresi maksimal untuk batas ukuran unggahan yang sangat ketat.' }
    };

    function safeToast(msg, icon = '') {
      if (typeof showToast === 'function') {
        showToast(msg, icon);
      } else if (typeof window.showToast === 'function') {
        window.showToast(msg, icon);
      } else {
        console.log(`[Toast] ${icon} ${msg}`);
      }
    }

    function safeHaptic(style) {
      if (typeof hapticFeedback === 'function') {
        hapticFeedback(style);
      } else if (window.Telegram?.WebApp?.HapticFeedback) {
        try {
          if (style === 'selection') window.Telegram.WebApp.HapticFeedback.selectionChanged();
          else window.Telegram.WebApp.HapticFeedback.impactOccurred(style || 'light');
        } catch(e) {}
      }
    }

    function selectCompressionLevel(level) {
      safeHaptic('selection');
      currentCompressLevel = level;

      const levels = ['lossless', 'low', 'medium', 'high', 'extreme'];
      levels.forEach(lvl => {
        const btn = document.getElementById('btn-level-' + lvl);
        if (!btn) return;
        const divs = btn.querySelectorAll('div');
        if (lvl === level) {
          btn.className = "py-2.5 px-1 rounded-xl border border-amber-500/60 bg-amber-500/15 text-white transition-all text-center cursor-pointer shadow-sm relative active:scale-95";
          if (divs[0]) divs[0].className = "text-[9px] font-mono text-amber-400 font-bold tracking-wider";
          if (divs[1]) divs[1].className = "text-[11px] font-semibold truncate text-white";
          if (divs[2]) divs[2].className = "text-[9px] font-mono text-amber-300 font-medium mt-0.5";
        } else {
          btn.className = "py-2.5 px-1 rounded-xl border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/15 text-zinc-400 hover:text-zinc-200 transition-all text-center cursor-pointer active:scale-95";
          if (divs[0]) divs[0].className = "text-[9px] font-mono text-zinc-500 font-medium";
          if (divs[1]) divs[1].className = "text-[11px] font-medium truncate text-zinc-400";
          if (divs[2]) divs[2].className = "text-[9px] font-mono text-zinc-500 mt-0.5";
        }
      });

      const badge = document.getElementById('compress-level-badge');
      if (badge && LEVEL_SPECS[level]) {
        badge.innerText = LEVEL_SPECS[level].badge;
      }

      const pdfPill = document.getElementById('compress-pdf-mode-pill');
      const pdfDesc = document.getElementById('compress-pdf-mode-desc');
      if (pdfPill && pdfDesc && PDF_LEVEL_INFO[level]) {
        pdfPill.innerText = PDF_LEVEL_INFO[level].pill;
        pdfDesc.innerText = PDF_LEVEL_INFO[level].desc;
      }

      updateCompressEstimation();
    }

    function detectMediaCategory(fileName) {
      if (!fileName) return 'other';
      const parts = fileName.split('.');
      if (parts.length <= 1) return 'document';
      const ext = parts.pop().toLowerCase();
      if (['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif', 'svg', 'ico', 'heic', 'heif', 'avif', 'jfif', 'tiff'].includes(ext)) return 'image';
      if (['mp4', 'mkv', 'mov', 'webm', 'avi', 'flv', 'wmv', '3gp', 'ts', 'm4v', 'mts', 'm2ts', 'vob', 'ogv', 'asf'].includes(ext)) return 'video';
      if (['mp3', 'm4a', 'wav', 'flac', 'ogg', 'aac', 'opus', 'wma', 'aiff', 'amr', 'm4b', 'mp2'].includes(ext)) return 'audio';
      if (['pdf'].includes(ext)) return 'pdf';
      if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(ext)) return 'archive';
      return 'document';
    }

    function formatBytesJS(bytes) {
      if (!bytes || bytes <= 0 || !Number.isFinite(bytes)) return '0 B';
      if (bytes < 1024) return Math.round(bytes) + ' B';
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
      if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
      return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    function updateCompressEstimation() {
      if (!selectedCompressFile || !selectedCompressFile.size || selectedCompressFile.size <= 0) return;

      const origBytes = selectedCompressFile.size;
      const cat = detectMediaCategory(selectedCompressFile.name);
      let estBytes = 0;

      if (cat === 'pdf') {
        if (fileInspectionData.pdfHasImages === false) {
          // Dokumen PDF Teks / Vektor (Word, Docs)
          const pdfTextFactors = {
            lossless: 0.90,
            low:      0.80,
            medium:   0.67,
            high:     0.60,
            extreme:  0.52
          };
          estBytes = Math.round(origBytes * (pdfTextFactors[currentCompressLevel] || 0.67));
        } else if (fileInspectionData.pdfHasImages === true) {
          // Dokumen Pindaian / Bergambar (Scanned PDF)
          const pdfScanFactors = {
            lossless: 0.95,
            low:      0.60,
            medium:   0.25,
            high:     0.14,
            extreme:  0.07
          };
          estBytes = Math.round(origBytes * (pdfScanFactors[currentCompressLevel] || 0.25));
        } else {
          // Default PDF
          const pdfDefault = { lossless: 0.88, low: 0.72, medium: 0.52, high: 0.35, extreme: 0.20 };
          estBytes = Math.round(origBytes * (pdfDefault[currentCompressLevel] || 0.52));
        }
      } else if (cat === 'image') {
        const w = fileInspectionData.imgWidth || 1920;
        const h = fileInspectionData.imgHeight || 1080;
        const maxDimMap = { lossless: Math.max(w, h), low: 2560, medium: 1920, high: 1280, extreme: 960 };
        const maxDim = maxDimMap[currentCompressLevel] || 1920;

        let scale = Math.min(1.0, maxDim / Math.max(w, h));
        const aspect = Math.max(w, h) / Math.max(1, Math.min(w, h));
        // Screenshot panjang (aspect > 2.5): pertahankan dimensi pendek
        if (aspect > 2.5) {
          const shortDim = Math.min(w, h);
          scale = shortDim > 1080 ? (1080 / shortDim) : 1.0;
        }

        const pixels = Math.round(w * scale) * Math.round(h * scale);
        const bppMap = { lossless: 1.38, low: 1.08, medium: 0.85, high: 0.77, extreme: 0.71 };
        let bpp = bppMap[currentCompressLevel] || 0.85;
        if (compressOptWebP) bpp *= 0.70;

        const calcBytes = Math.round((pixels * bpp) / 8) + 1024;
        if (currentCompressLevel === 'lossless') {
          estBytes = compressOptWebP ? Math.round(origBytes * 0.72) : Math.round(origBytes * 0.96);
        } else {
          estBytes = Math.min(Math.round(origBytes * 0.95), calcBytes);
        }
      } else if (cat === 'audio') {
        const duration = (Number.isFinite(fileInspectionData.mediaDuration) && fileInspectionData.mediaDuration > 0) ? fileInspectionData.mediaDuration : 0;
        if (duration > 0) {
          const brMap = { lossless: 256, low: 192, medium: 128, high: 96, extreme: 64 };
          let br = compressOptBitrate ? parseInt(compressOptBitrate) : (brMap[currentCompressLevel] || 128);
          estBytes = Math.round((br * 1000 * duration) / 8);
          if (compressOptMono || currentCompressLevel === 'extreme') estBytes = Math.round(estBytes * 0.88);
          estBytes = Math.min(origBytes, estBytes);
        } else {
          const audFactors = { lossless: 0.85, low: 0.65, medium: 0.45, high: 0.30, extreme: 0.18 };
          let f = audFactors[currentCompressLevel] || 0.45;
          if (compressOptBitrate) {
            const b = parseInt(compressOptBitrate);
            if (b <= 96) f *= 0.75;
            else if (b <= 128) f *= 0.90;
          }
          if (compressOptMono) f *= 0.85;
          estBytes = Math.round(origBytes * f);
        }
      } else if (cat === 'video') {
        const duration = (Number.isFinite(fileInspectionData.mediaDuration) && fileInspectionData.mediaDuration > 0) ? fileInspectionData.mediaDuration : 0;
        if (duration > 0) {
          const vBrMap = { lossless: 2500, low: 1200, medium: 650, high: 350, extreme: 180 };
          const aBrMap = { lossless: 192,  low: 128,  medium: 96,  high: 64,  extreme: 48 };
          let vBr = vBrMap[currentCompressLevel] || 650;
          if (compressOptResolution === '480p') vBr = Math.min(vBr, 380);
          else if (compressOptResolution === '720p') vBr = Math.min(vBr, 750);
          else if (compressOptResolution === '1080p') vBr = Math.min(vBr, 1400);

          const aBr = compressOptMute ? 0 : (aBrMap[currentCompressLevel] || 96);
          const totalKbps = vBr + aBr;
          estBytes = Math.round((totalKbps * 1000 * duration) / 8) + 12000;
          estBytes = Math.min(Math.round(origBytes * 0.95), estBytes);
        } else {
          const vidFactors = { lossless: 0.90, low: 0.70, medium: 0.48, high: 0.28, extreme: 0.15 };
          let f = vidFactors[currentCompressLevel] || 0.48;
          if (compressOptResolution === '480p') f *= 0.70;
          else if (compressOptResolution === '720p') f *= 0.85;
          if (compressOptMute) f *= 0.82;
          estBytes = Math.round(origBytes * f);
        }
      } else {
        const otherFactors = { lossless: 0.95, low: 0.85, medium: 0.70, high: 0.55, extreme: 0.40 };
        estBytes = Math.round(origBytes * (otherFactors[currentCompressLevel] || 0.70));
      }

      if (!Number.isFinite(estBytes) || estBytes <= 0) {
        estBytes = Math.round(origBytes * 0.5);
      }
      estBytes = Math.min(origBytes, Math.max(64, estBytes));
      if (origBytes <= 64) estBytes = origBytes;
      lastEstimatedBytes = estBytes;

      const estSavedPct = (Number.isFinite(estBytes) && origBytes > 0)
        ? Math.max(0, Math.min(99, Math.round((1 - (estBytes / origBytes)) * 100)))
        : 50;

      const estText = document.getElementById('compress-estimation-text');
      const estBar = document.getElementById('compress-est-bar');
      const estLabel = document.getElementById('compress-est-savings-label');

      if (estText) estText.innerText = `~${formatBytesJS(estBytes)} (-${estSavedPct}%)`;
      if (estBar) estBar.style.width = `${Math.min(100, Math.max(10, 100 - estSavedPct))}%`;
      if (estLabel) estLabel.innerText = `Estimasi Akurat: Hemat ~${estSavedPct}% Ruang`;
    }

    function toggleOptionWebP(checked) {
      compressOptWebP = checked;
      safeHaptic('selection');
      updateCompressEstimation();
    }

    function toggleOptionMute(checked) {
      compressOptMute = checked;
      safeHaptic('selection');
      updateCompressEstimation();
    }

    function toggleOptionMono(checked) {
      compressOptMono = checked;
      safeHaptic('selection');
      updateCompressEstimation();
    }

    function setTargetResolution(res) {
      safeHaptic('selection');
      compressOptResolution = res;
      ['auto', '1080p', '720p', '480p'].forEach(r => {
        const btn = document.getElementById('btn-res-' + r);
        if (!btn) return;
        if ((r === 'auto' && !res) || r === res) {
          btn.className = "py-2 px-2 rounded-lg border border-amber-500/60 bg-amber-500/15 font-mono font-semibold text-amber-300 shadow-sm cursor-pointer transition-all";
        } else {
          btn.className = "py-2 px-2 rounded-lg border border-white/[0.07] bg-white/[0.02] font-mono font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200 cursor-pointer transition-all";
        }
      });
      updateCompressEstimation();
    }

    function setTargetBitrate(br) {
      safeHaptic('selection');
      compressOptBitrate = br;
      ['auto', '192k', '128k', '96k'].forEach(b => {
        const btn = document.getElementById('btn-br-' + b);
        if (!btn) return;
        if ((b === 'auto' && !br) || b === br) {
          btn.className = "py-2 px-2 rounded-lg border border-amber-500/60 bg-amber-500/15 font-mono font-semibold text-amber-300 shadow-sm cursor-pointer transition-all";
        } else {
          btn.className = "py-2 px-2 rounded-lg border border-white/[0.07] bg-white/[0.02] font-mono font-medium text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200 cursor-pointer transition-all";
        }
      });
      updateCompressEstimation();
    }

    // Drag and Drop Zone Handlers
    function handleCompressDragOver(event) {
      event.preventDefault();
      event.stopPropagation();
      const dropzone = document.getElementById('compress-dropzone');
      if (dropzone) {
        dropzone.classList.add('border-amber-400', 'bg-amber-500/[0.08]', 'scale-[1.01]');
      }
    }

    function handleCompressDragLeave(event) {
      event.preventDefault();
      event.stopPropagation();
      const dropzone = document.getElementById('compress-dropzone');
      if (dropzone && (!event.relatedTarget || !dropzone.contains(event.relatedTarget))) {
        dropzone.classList.remove('border-amber-400', 'bg-amber-500/[0.08]', 'scale-[1.01]');
      }
    }

    function handleCompressDrop(event) {
      event.preventDefault();
      event.stopPropagation();
      const dropzone = document.getElementById('compress-dropzone');
      if (dropzone) {
        dropzone.classList.remove('border-amber-400', 'bg-amber-500/[0.08]', 'scale-[1.01]');
      }
      if (event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        handleCompressFileSelected(event.dataTransfer.files[0]);
      }
    }

    function handleCompressFileSelected(eventOrFile) {
      let file = null;
      if (eventOrFile instanceof File) {
        file = eventOrFile;
      } else if (eventOrFile?.target?.files && eventOrFile.target.files.length > 0) {
        file = eventOrFile.target.files[0];
      } else if (eventOrFile?.dataTransfer?.files && eventOrFile.dataTransfer.files.length > 0) {
        file = eventOrFile.dataTransfer.files[0];
      }
      if (!file) return;

      selectedCompressFile = file;
      fileInspectionData = { pdfHasImages: null, imgWidth: 0, imgHeight: 0, mediaDuration: 0 };
      safeHaptic('medium');

      const cat = detectMediaCategory(file.name);

      // Reset opsi yang tidak relevan dengan kategori file saat ini
      if (cat !== 'image') {
        compressOptWebP = false;
        const checkW = document.getElementById('compress-check-webp');
        if (checkW) checkW.checked = false;
      }
      if (cat !== 'video') {
        compressOptMute = false;
        const checkM = document.getElementById('compress-check-mute');
        if (checkM) checkM.checked = false;
        setTargetResolution('');
      }
      if (cat !== 'audio') {
        compressOptMono = false;
        const checkMn = document.getElementById('compress-check-mono');
        if (checkMn) checkMn.checked = false;
        setTargetBitrate('');
      }

      const previewCard = document.getElementById('compress-file-preview-card');
      const nameDisplay = document.getElementById('compress-file-name-display');
      const sizeDisplay = document.getElementById('compress-file-size-display');
      const iconBox = document.getElementById('compress-file-icon-box');
      const typePill = document.getElementById('compress-file-type-pill');
      const statusBadge = document.getElementById('compress-status-badge');
      const btnLabel = document.getElementById('compress-btn-file-label');

      if (nameDisplay) nameDisplay.innerText = file.name;
      if (sizeDisplay) sizeDisplay.innerText = formatBytesJS(file.size);

      const parts = file.name.split('.');
      const ext = (parts.length > 1 ? parts.pop() : 'FILE').toUpperCase().slice(0, 4);
      if (iconBox) iconBox.innerText = ext;

      if (typePill) typePill.innerText = cat.toUpperCase();

      // Deep inspection asynchronous
      if (cat === 'pdf') {
        try {
          const slice = file.slice(0, 500000);
          const r = new FileReader();
          r.onload = function(e) {
            try {
              const str = new TextDecoder('latin1').decode(new Uint8Array(e.target.result));
              fileInspectionData.pdfHasImages = str.includes('/Subtype /Image') || str.includes('/Subtype/Image') || str.includes('/DCTDecode') || str.includes('/JPXDecode') || file.size > 1500000;
            } catch(err) {
              fileInspectionData.pdfHasImages = file.size > 1500000;
            }
            updateCompressEstimation();
          };
          r.readAsArrayBuffer(slice);
        } catch(e) {
          fileInspectionData.pdfHasImages = file.size > 1500000;
        }
      } else if (cat === 'image') {
        try {
          const img = new Image();
          const objUrl = URL.createObjectURL(file);
          const cleanupTimer = setTimeout(() => { try { URL.revokeObjectURL(objUrl); } catch(e){} }, 4000);
          img.onload = function() {
            clearTimeout(cleanupTimer);
            fileInspectionData.imgWidth = img.naturalWidth || 1920;
            fileInspectionData.imgHeight = img.naturalHeight || 1080;
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          img.onerror = function() {
            clearTimeout(cleanupTimer);
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          img.src = objUrl;
        } catch(e) {}
      } else if (cat === 'video') {
        try {
          const vid = document.createElement('video');
          vid.preload = 'metadata';
          const objUrl = URL.createObjectURL(file);
          const cleanupTimer = setTimeout(() => { try { URL.revokeObjectURL(objUrl); } catch(e){} }, 5000);
          vid.onloadedmetadata = function() {
            clearTimeout(cleanupTimer);
            fileInspectionData.mediaDuration = (Number.isFinite(vid.duration) && vid.duration > 0) ? vid.duration : 0;
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          vid.onerror = function() {
            clearTimeout(cleanupTimer);
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          vid.src = objUrl;
        } catch(e) {}
      } else if (cat === 'audio') {
        try {
          const aud = new Audio();
          const objUrl = URL.createObjectURL(file);
          const cleanupTimer = setTimeout(() => { try { URL.revokeObjectURL(objUrl); } catch(e){} }, 5000);
          aud.onloadedmetadata = function() {
            clearTimeout(cleanupTimer);
            fileInspectionData.mediaDuration = (Number.isFinite(aud.duration) && aud.duration > 0) ? aud.duration : 0;
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          aud.onerror = function() {
            clearTimeout(cleanupTimer);
            URL.revokeObjectURL(objUrl);
            updateCompressEstimation();
          };
          aud.src = objUrl;
        } catch(e) {}
      }

      // Tampilkan drawer opsi kontekstual sesuai kategori berkas
      const contextBox = document.getElementById('compress-contextual-box');
      const mediaTag = document.getElementById('compress-media-tag');
      const optImage = document.getElementById('compress-opts-image');
      const optVideo = document.getElementById('compress-opts-video');
      const optAudio = document.getElementById('compress-opts-audio');
      const optPdf = document.getElementById('compress-opts-pdf');
      const optOther = document.getElementById('compress-opts-other');

      if (contextBox) {
        contextBox.classList.remove('hidden');
        if (optImage) optImage.classList.add('hidden');
        if (optVideo) optVideo.classList.add('hidden');
        if (optAudio) optAudio.classList.add('hidden');
        if (optPdf) optPdf.classList.add('hidden');
        if (optOther) optOther.classList.add('hidden');

        if (cat === 'image') {
          const isAlreadyWebp = file.name.toLowerCase().endsWith('.webp');
          if (optImage) {
            if (isAlreadyWebp) {
              optImage.classList.add('hidden');
              compressOptWebP = false;
              const checkW = document.getElementById('compress-check-webp');
              if (checkW) checkW.checked = false;
            } else {
              optImage.classList.remove('hidden');
            }
          }
          if (mediaTag) mediaTag.innerText = isAlreadyWebp ? 'GAMBAR WEBP' : 'FOTO / GAMBAR';
        } else if (cat === 'video') {
          if (optVideo) optVideo.classList.remove('hidden');
          if (mediaTag) mediaTag.innerText = 'VIDEO MEDIA';
        } else if (cat === 'audio') {
          if (optAudio) optAudio.classList.remove('hidden');
          if (mediaTag) mediaTag.innerText = 'AUDIO / SUARA';
        } else if (cat === 'pdf') {
          if (optPdf) optPdf.classList.remove('hidden');
          if (mediaTag) mediaTag.innerText = 'DOKUMEN PDF';
          const pdfPill = document.getElementById('compress-pdf-mode-pill');
          const pdfDesc = document.getElementById('compress-pdf-mode-desc');
          if (pdfPill && pdfDesc && PDF_LEVEL_INFO[currentCompressLevel]) {
            pdfPill.innerText = PDF_LEVEL_INFO[currentCompressLevel].pill;
            pdfDesc.innerText = PDF_LEVEL_INFO[currentCompressLevel].desc;
          }
        } else {
          if (optOther) optOther.classList.remove('hidden');
          const isZip = file.name.toLowerCase().endsWith('.zip');
          if (mediaTag) mediaTag.innerText = isZip ? 'ARSIP ZIP' : 'DOKUMEN / ARSIP';
          const otherTitle = document.getElementById('compress-other-title');
          const otherDesc = document.getElementById('compress-other-desc');
          if (otherTitle && otherDesc) {
            if (isZip) {
              otherTitle.innerText = 'Optimasi Arsip ZIP';
              otherDesc.innerText = 'Isi berkas di dalam arsip ZIP akan diekstrak dan dikompresi ulang dengan Deflate yang efisien.';
            } else {
              otherTitle.innerText = 'Kompresi Kemas Arsip ZIP';
              otherDesc.innerText = 'Berkas akan dikemas ke dalam arsip ZIP dengan tingkat kompresi Deflate berkecepatan tinggi.';
            }
          }
        }
      }

      if (previewCard) previewCard.classList.remove('hidden');
      if (statusBadge) {
        statusBadge.className = 'text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm';
        statusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>Berkas Siap</span>';
      }
      if (btnLabel) btnLabel.innerText = 'Ganti Berkas Lain';

      updateCompressEstimation();

      const resCard = document.getElementById('compress-result-card');
      if (resCard) resCard.classList.add('hidden');

      const accBadge = document.getElementById('compress-accuracy-badge');
      if (accBadge) {
        accBadge.classList.add('hidden');
        accBadge.classList.remove('flex');
      }

      safeToast(`Berkas "${file.name}" siap diproses!`, '🗜️');
    }

    function clearCompressFile() {
      safeHaptic('selection');
      selectedCompressFile = null;
      lastCompressedDownloadUrl = '';
      fileInspectionData = { pdfHasImages: null, imgWidth: 0, imgHeight: 0, mediaDuration: 0 };
      
      // Reset options
      compressOptWebP = false;
      compressOptMute = false;
      compressOptResolution = '';
      compressOptBitrate = '';
      compressOptMono = false;

      const checkWebp = document.getElementById('compress-check-webp');
      if (checkWebp) checkWebp.checked = false;
      const checkMute = document.getElementById('compress-check-mute');
      if (checkMute) checkMute.checked = false;
      const checkMono = document.getElementById('compress-check-mono');
      if (checkMono) checkMono.checked = false;

      setTargetResolution('');
      setTargetBitrate('');

      const fileInput = document.getElementById('compress-file-upload');
      if (fileInput) fileInput.value = '';

      const previewCard = document.getElementById('compress-file-preview-card');
      if (previewCard) previewCard.classList.add('hidden');

      const contextBox = document.getElementById('compress-contextual-box');
      if (contextBox) contextBox.classList.add('hidden');

      const resCard = document.getElementById('compress-result-card');
      if (resCard) resCard.classList.add('hidden');

      const accBadge = document.getElementById('compress-accuracy-badge');
      if (accBadge) {
        accBadge.classList.add('hidden');
        accBadge.classList.remove('flex');
      }

      const statusBadge = document.getElementById('compress-status-badge');
      if (statusBadge) {
        statusBadge.className = 'text-[11px] font-medium bg-white/[0.04] text-zinc-400 border border-white/[0.08] px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-sm';
        statusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-zinc-500"></span><span>Siap Menerima</span>';
      }

      const btnLabel = document.getElementById('compress-btn-file-label');
      if (btnLabel) btnLabel.innerText = 'Pilih atau Tarik Berkas ke Sini';
    }

    function triggerCompressDownload(url, filename) {
      const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');

      // 1. Telegram WebApp v8.0+ native downloadFile
      if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function') {
        window.Telegram.WebApp.downloadFile({
          url: url,
          file_name: filename
        }, (accepted) => {
          if (accepted) {
            safeToast('Unduhan diproses Telegram...', '📥');
          } else {
            fallbackBrowserDownload(url, filename);
          }
        });
        return;
      }

      // 2. Telegram WebApp openLink (v6/v7)
      if (isInsideTelegram && window.Telegram?.WebApp?.openLink) {
        window.Telegram.WebApp.openLink(url, { try_instant_view: false });
        return;
      }

      // 3. Browser Standar (Desktop / Mobile Chrome / Safari)
      fallbackBrowserDownload(url, filename);
    }

    function fallbackBrowserDownload(url, filename) {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    function copyCompressDownloadLink() {
      if (!lastCompressedDownloadUrl) {
        safeToast("Belum ada tautan unduhan.", "⚠️");
        return;
      }

      const copySuccess = () => {
        safeHaptic('success');
        safeToast("Tautan berhasil disalin ke papan klip!", "📋");
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lastCompressedDownloadUrl).then(copySuccess).catch(() => {
          fallbackCopyText(lastCompressedDownloadUrl);
        });
      } else {
        fallbackCopyText(lastCompressedDownloadUrl);
      }
    }

    function fallbackCopyText(text) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        textArea.setSelectionRange(0, 99999);
        const successful = document.execCommand('copy');
        document.body.removeChild(textArea);
        if (successful) {
          safeHaptic('success');
          safeToast("Tautan berhasil disalin ke papan klip!", "📋");
        } else {
          safeToast("Gagal menyalin tautan.", "⚠️");
        }
      } catch (err) {
        safeToast("Gagal menyalin tautan.", "⚠️");
      }
    }

    async function startCompression() {
      if (isCompressing) return;
      safeHaptic('heavy');

      if (!selectedCompressFile) {
        safeToast("Silakan pilih berkas terlebih dahulu!", "⚠️");
        return;
      }

      isCompressing = true;
      const btn = document.getElementById('btn-start-compress');
      const label = document.getElementById('btn-compress-label');

      if (btn) btn.disabled = true;
      if (btn) btn.className = "w-full py-3.5 px-5 rounded-xl bg-zinc-900 border border-amber-500/50 text-amber-400 font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center space-x-2 cursor-wait shadow-sm";
      if (label) label.innerText = `Mengompres (${currentCompressLevel.toUpperCase()})...`;
      safeToast(`Mengompres ${selectedCompressFile.name}...`, '⏳');

      try {
        const cat = detectMediaCategory(selectedCompressFile.name);
        const formData = new FormData();
        formData.append('file', selectedCompressFile);
        formData.append('level', currentCompressLevel);

        // Hanya kirim opsi yang relevan dengan tipe berkas
        if (cat === 'image' && compressOptWebP) {
          formData.append('convert_webp', 'true');
        }
        if (cat === 'video') {
          if (compressOptMute) formData.append('mute_audio', 'true');
          if (compressOptResolution) formData.append('target_resolution', compressOptResolution);
        }
        if (cat === 'audio') {
          if (compressOptBitrate) formData.append('target_bitrate', compressOptBitrate);
          if (compressOptMono) formData.append('to_mono', 'true');
        }

        const response = await fetch('/api/compress', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          let errMsg = `Server error (${response.status})`;
          if (response.status === 413) {
            errMsg = "Ukuran berkas terlalu besar melampaui batas server.";
          } else {
            try {
              const errJson = await response.json();
              if (errJson && errJson.message) errMsg = errJson.message;
            } catch(e) {}
          }
          throw new Error(errMsg);
        }

        const data = await response.json();

        if (data.status === 'success' && data.file_url) {
          const fullDownloadUrl = window.location.origin + data.file_url;
          lastCompressedDownloadUrl = fullDownloadUrl;
          safeToast(`✅ Berhasil! Menghemat ${data.saved_percent || 'banyak'} ruang...`, '🎉');

          const resultCard = document.getElementById('compress-result-card');
          const resultFilename = document.getElementById('compress-result-filename');
          const savedBadge = document.getElementById('compress-saved-badge');
          const origMetric = document.getElementById('compress-orig-size-metric');
          const newMetric = document.getElementById('compress-new-size-metric');
          const effMetric = document.getElementById('compress-efficiency-metric');
          const btnManual = document.getElementById('btn-manual-compress-download');
          const accBadge = document.getElementById('compress-accuracy-badge');
          const accText = document.getElementById('compress-accuracy-text');

          if (resultCard && btnManual) {
            resultCard.classList.remove('hidden');
            if (resultFilename) resultFilename.innerText = data.filename;
            if (savedBadge) {
              if (data.saved_percent === '0.0%' || data.saved_bytes === 0) {
                savedBadge.innerText = 'Optimal (0%)';
                savedBadge.className = 'px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/30 shrink-0';
              } else {
                savedBadge.innerText = `Hemat ${data.saved_percent}`;
                savedBadge.className = 'px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shrink-0';
              }
            }
            if (origMetric) origMetric.innerText = data.original_size_fmt;
            if (newMetric) newMetric.innerText = data.compressed_size_fmt;
            if (effMetric) effMetric.innerText = (data.saved_percent === '0.0%' || data.saved_bytes === 0) ? '0%' : `-${data.saved_percent}`;
            btnManual.href = fullDownloadUrl;
            btnManual.download = data.filename;

            btnManual.onclick = (e) => {
              if (window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown') {
                e.preventDefault();
                triggerCompressDownload(fullDownloadUrl, data.filename);
              }
            };

            if (accBadge && accText && lastEstimatedBytes > 0) {
              accBadge.classList.remove('hidden');
              accBadge.classList.add('flex');
              const diffBytes = Math.abs(data.compressed_bytes - lastEstimatedBytes);
              const diffFmt = formatBytesJS(diffBytes);
              if (diffBytes < 4096) {
                accText.innerText = `Presisi Tinggi: Selisih hanya ${diffFmt} dari perkiraan awal!`;
              } else {
                accText.innerText = `Sinkron: Selisih ${diffFmt} dari perkiraan awal (${formatBytesJS(lastEstimatedBytes)})`;
              }
            }
          }

          // Unduh langsung secara otomatis
          triggerCompressDownload(fullDownloadUrl, data.filename);

          if (btn && label) {
            btn.className = "w-full py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center space-x-2 shadow-sm";
            label.innerText = `✅ Berhasil Dikompres (${data.saved_percent})`;

            setTimeout(() => {
              isCompressing = false;
              if (btn) {
                btn.disabled = false;
                btn.className = "w-full py-3.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-zinc-950 font-bold text-xs sm:text-sm tracking-wide transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-sm active:scale-[0.99] border-0";
              }
              if (label) label.innerText = "Mulai Kompresi";
            }, 3000);
          }
        } else {
          throw new Error(data.message || "Gagal mengompresi berkas.");
        }
      } catch (err) {
        console.error("Compression error:", err);
        safeToast("❌ " + (err.message || "Kompresi gagal"), "⚠️");
        isCompressing = false;
        if (btn) {
          btn.disabled = false;
          btn.className = "kompress-btn-shine w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 active:from-amber-600 active:to-amber-500 text-black font-extrabold text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center space-x-2.5 cursor-pointer shadow-lg shadow-amber-500/25 active:translate-y-0.5 active:scale-[0.99] border-0";
        }
        if (label) label.innerText = "MULAI PROSES KOMPRESI";
      }
    }

    // Inisialisasi lingkungan tampilan kompresor
    function initCompressorApp() {
      const sk = document.getElementById('screen-kompress');
      if (sk && !sk.classList.contains('hidden')) {
        document.body.style.backgroundColor = '#0C0E14';
        document.body.style.color = '#F3F4F6';
        if (window.Telegram?.WebApp) {
          try {
            if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#0C0E14');
            if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#0C0E14');
          } catch(e) {}
        }
      }
    }
    window.initCompressorApp = initCompressorApp;

    // Observer untuk sinkronisasi warna latar & Telegram header bar saat membuka ShedapKompress
    if (typeof MutationObserver !== 'undefined') {
      const compScreenObserver = new MutationObserver(() => {
        initCompressorApp();
      });
      const skTarget = document.getElementById('screen-kompress');
      if (skTarget) {
        compScreenObserver.observe(skTarget, { attributes: true, attributeFilter: ['class'] });
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          const el = document.getElementById('screen-kompress');
          if (el) compScreenObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
        });
      }
    }
