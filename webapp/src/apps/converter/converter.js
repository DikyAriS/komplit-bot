
    // ==================== 14. SHEDAPCONVERT MATRIX LOGIC ====================
    let currentCat = 'doc';
    let selectedFormat = 'pdf';
    let selectedFile = null;

    function updateFlowIndicator() {
      const flowSrcBadge = document.getElementById('flow-source-badge');
      const flowSrcName = document.getElementById('flow-source-name');
      const flowTgtBadge = document.getElementById('flow-target-badge');
      const flowTgtName = document.getElementById('flow-target-name');
      const pipelineStatus = document.getElementById('pipeline-status-text');

      const ext = (selectedFile && selectedFile.name.includes('.')) 
        ? selectedFile.name.split('.').pop().toUpperCase() 
        : null;

      if (flowSrcBadge) {
        if (ext) {
          flowSrcBadge.innerText = ext;
          flowSrcBadge.className = "font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-900 text-white border border-zinc-800 shrink-0 shadow-2xs";
        } else {
          flowSrcBadge.innerText = 'BERKAS';
          flowSrcBadge.className = "font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-zinc-100 text-zinc-500 border border-zinc-200 shrink-0";
        }
      }

      if (flowSrcName) {
        flowSrcName.innerText = selectedFile ? selectedFile.name : 'Belum dipilih';
      }

      if (flowTgtBadge) {
        flowTgtBadge.innerText = (selectedFormat || 'PDF').toUpperCase();
      }

      if (flowTgtName) {
        flowTgtName.innerText = (selectedFormat || 'pdf').toUpperCase() + ' (.' + (selectedFormat || 'pdf').toLowerCase() + ')';
      }

      if (pipelineStatus) {
        if (selectedFile) {
          pipelineStatus.innerText = 'Siap Transcode';
          pipelineStatus.className = 'text-emerald-600 font-mono font-medium';
        } else {
          pipelineStatus.innerText = 'Menunggu Berkas';
          pipelineStatus.className = 'text-zinc-500 font-mono font-medium';
        }
      }
    }

    function handleConvDragOver(e) {
      e.preventDefault();
      e.stopPropagation();
      const dropzone = document.getElementById('converter-dropzone');
      if (dropzone) {
        dropzone.classList.add('border-zinc-900', 'bg-zinc-100/90');
      }
    }

    function handleConvDragLeave(e) {
      e.preventDefault();
      e.stopPropagation();
      const dropzone = document.getElementById('converter-dropzone');
      if (dropzone) {
        dropzone.classList.remove('border-zinc-900', 'bg-zinc-100/90');
      }
    }

    function handleConvFileDrop(e) {
      e.preventDefault();
      e.stopPropagation();
      const dropzone = document.getElementById('converter-dropzone');
      if (dropzone) {
        dropzone.classList.remove('border-zinc-900', 'bg-zinc-100/90');
      }
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        handleFileSelected({ target: { files: [file] } });
      }
    }

    // Mencegah browser desktop melakukan navigasi otomatis saat berkas di-drop di luar dropzone
    window.addEventListener('dragover', (e) => {
      if (typeof currentActiveApp !== 'undefined' && currentActiveApp === 'converter') {
        e.preventDefault();
      }
    }, false);
    window.addEventListener('drop', (e) => {
      if (typeof currentActiveApp !== 'undefined' && currentActiveApp === 'converter') {
        e.preventDefault();
      }
    }, false);

    const categories = {
      doc: ['pdf', 'docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt', 'csv', 'odt', 'ods', 'odp', 'rtf', 'txt', 'html', 'md'],
      img: ['jpg', 'png', 'webp', 'pdf', 'bmp', 'ico', 'tiff', 'gif'],
      audio: ['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac'],
      video: ['mp4', 'mkv', 'webm', 'gif', 'mp3', 'wav', 'm4a', 'flac']
    };

    const formatMatrix = {
      pdf: ['docx', 'odt', 'pptx', 'txt', 'png', 'jpg'],
      docx: ['pdf', 'odt', 'txt', 'html', 'md', 'rtf'],
      doc: ['docx', 'pdf', 'odt', 'txt', 'rtf'],
      pptx: ['pdf', 'docx', 'odp', 'txt'],
      ppt: ['pptx', 'pdf', 'odp'],
      odt: ['docx', 'pdf', 'txt', 'html', 'md', 'rtf'],
      odp: ['pptx', 'pdf', 'docx', 'txt'],
      xlsx: ['pdf', 'csv', 'ods', 'txt'],
      xls: ['xlsx', 'pdf', 'csv', 'ods'],
      ods: ['xlsx', 'csv', 'pdf', 'txt'],
      csv: ['xlsx', 'ods', 'pdf', 'txt'],
      rtf: ['docx', 'pdf', 'txt', 'odt'],
      txt: ['pdf', 'docx', 'odt', 'html', 'md', 'rtf'],
      md: ['docx', 'pdf', 'html', 'txt', 'odt'],
      html: ['docx', 'pdf', 'txt', 'md'],
      htm: ['docx', 'pdf', 'txt', 'md'],

      jpg: ['png', 'webp', 'pdf', 'bmp', 'ico', 'tiff', 'gif'],
      jpeg: ['png', 'webp', 'pdf', 'bmp', 'ico', 'tiff', 'gif'],
      png: ['jpg', 'webp', 'pdf', 'bmp', 'ico', 'tiff', 'gif'],
      webp: ['jpg', 'png', 'pdf', 'bmp', 'ico', 'tiff', 'gif'],
      bmp: ['jpg', 'png', 'webp', 'pdf', 'ico', 'tiff', 'gif'],
      tiff: ['jpg', 'png', 'webp', 'bmp', 'ico', 'pdf', 'gif'],
      tif: ['jpg', 'png', 'webp', 'bmp', 'ico', 'pdf', 'gif'],
      ico: ['png', 'jpg'],

      mp3: ['m4a', 'wav', 'ogg', 'flac', 'aac'],
      m4a: ['mp3', 'wav', 'ogg', 'flac', 'aac'],
      wav: ['mp3', 'm4a', 'ogg', 'flac', 'aac'],
      ogg: ['mp3', 'm4a', 'wav', 'flac', 'aac'],
      flac: ['mp3', 'm4a', 'wav', 'ogg', 'aac'],
      aac: ['mp3', 'm4a', 'wav', 'ogg', 'flac'],

      mp4: ['mp3', 'wav', 'm4a', 'flac', 'gif', 'webm', 'mkv'],
      mkv: ['mp4', 'mp3', 'wav', 'm4a', 'flac', 'gif', 'webm'],
      webm: ['mp4', 'mkv', 'mp3', 'wav', 'm4a', 'flac', 'gif'],
      mov: ['mp4', 'mkv', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'gif'],
      avi: ['mp4', 'mkv', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'gif'],
      flv: ['mp4', 'mkv', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'gif'],
      gif: ['mp4', 'webp', 'png', 'jpg', 'pdf']
    };

    function renderFormatChips() {
      const container = document.getElementById('format-chips');
      if (!container) return;
      container.innerHTML = '';

      const btn = document.getElementById('btn-start-convert');
      const label = document.getElementById('btn-convert-label');
      const labelEl = document.getElementById('selected-format-label');

      let formats = [];
      const srcExt = (selectedFile && selectedFile.name.includes('.')) 
        ? selectedFile.name.split('.').pop().toLowerCase() 
        : null;

      if (srcExt) {
        // Cek apakah format input didukung
        if (!formatMatrix[srcExt]) {
          container.innerHTML = `
            <div class="col-span-3 py-3 px-3 text-center rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-800">
              <p class="text-xs font-mono font-semibold">⚠️ Format .${srcExt.toUpperCase()} belum didukung</p>
              <p class="text-[11px] text-zinc-500 mt-0.5">Pilih berkas dengan format dokumen, foto, audio, atau video umum.</p>
            </div>
          `;
          if (labelEl) labelEl.innerText = '- (TIDAK DIDUKUNG)';
          if (btn && label) {
            btn.disabled = true;
            btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-100 text-zinc-400 font-mono font-medium text-xs uppercase tracking-wider cursor-not-allowed transition-colors flex items-center justify-center gap-2 border border-zinc-200";
            label.innerText = "FORMAT BERKAS TIDAK DIDUKUNG";
          }
          updateFlowIndicator();
          return;
        }

        const validTargets = formatMatrix[srcExt] || [];
        const categoryFormats = categories[currentCat] || [];
        formats = categoryFormats.filter(fmt => validTargets.includes(fmt) && fmt !== srcExt);

        if (formats.length === 0) {
          // Cari kategori yang kompatibel
          let compatibleCats = [];
          for (const [cName, cFmts] of Object.entries(categories)) {
            if (cFmts.some(f => validTargets.includes(f) && f !== srcExt)) {
              const labelMap = { doc: 'Dokumen', img: 'Foto', audio: 'Audio', video: 'Video' };
              compatibleCats.push(labelMap[cName] || cName);
            }
          }
          const compText = compatibleCats.join(', ') || 'kategori lain';

          container.innerHTML = `
            <div class="col-span-3 py-3 px-3 text-center rounded-lg bg-zinc-50 border border-zinc-200 text-zinc-800">
              <p class="text-xs font-mono font-semibold">⚠️ Berkas .${srcExt.toUpperCase()} tidak dapat dikonversi ke tab ini</p>
              <p class="text-[11px] text-zinc-500 mt-0.5">Kompatibel dengan tab: <b>${compText}</b></p>
            </div>
          `;
          if (labelEl) labelEl.innerText = '- (PILIH TAB LAIN)';
          if (btn && label) {
            btn.disabled = true;
            btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-100 text-zinc-400 font-mono font-medium text-xs uppercase tracking-wider cursor-not-allowed transition-colors flex items-center justify-center gap-2 border border-zinc-200";
            label.innerText = `PILIH TAB ${compatibleCats[0] ? compatibleCats[0].toUpperCase() : 'KOMPATIBEL'}`;
          }
          updateFlowIndicator();
          return;
        }
      } else {
        // Belum ada file dipilih, tampilkan semua format kategori ini
        formats = categories[currentCat] || [];
      }

      if (btn && label && (btn.disabled || label.innerText.includes('PILIH TAB') || label.innerText.includes('TIDAK DIDUKUNG'))) {
        btn.disabled = false;
        btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
        label.innerText = "MULAI KONVERSI & UNDUH HASIL";
      }

      if (!formats.includes(selectedFormat.toLowerCase()) && formats.length > 0) {
        selectedFormat = formats[0];
      }

      if (labelEl && selectedFormat) {
        labelEl.innerText = selectedFormat.toUpperCase() + ' (.' + selectedFormat.toLowerCase() + ')';
      }

      formats.forEach(fmt => {
        const isSelected = fmt.toLowerCase() === selectedFormat.toLowerCase();
        const b = document.createElement('button');
        b.type = 'button';
        b.onclick = () => setTargetFormat(fmt);
        b.innerText = '.' + fmt.toUpperCase();

        if (isSelected) {
          b.className = "py-2 px-2.5 rounded-lg bg-zinc-900 text-white font-mono font-bold text-xs tracking-wider border border-zinc-900 shadow-2xs transition-colors";
        } else {
          b.className = "py-2 px-2.5 rounded-lg bg-white hover:bg-zinc-50 text-zinc-800 font-mono font-medium text-xs tracking-wider border border-zinc-200 shadow-2xs hover:border-zinc-300 transition-colors";
        }
        container.appendChild(b);
      });

      updateFlowIndicator();
    }

    function selectCategory(cat) {
      hapticFeedback('medium');
      currentCat = cat;

      const catKeys = ['doc', 'img', 'audio', 'video'];
      catKeys.forEach(c => {
        const el = document.getElementById('cat-' + c);
        if (!el) return;
        if (c === cat) {
          el.className = "py-1.5 px-2 rounded-md bg-white text-zinc-900 font-semibold shadow-2xs border border-zinc-200/60 transition-all flex items-center justify-center gap-1";
        } else {
          el.className = "py-1.5 px-2 rounded-md text-zinc-500 hover:text-zinc-800 font-medium transition-all flex items-center justify-center gap-1";
        }
      });

      renderFormatChips();
    }

    function setTargetFormat(fmt, triggerHaptic = true) {
      if (triggerHaptic) hapticFeedback('selection');
      selectedFormat = fmt.toLowerCase();

      const labelEl = document.getElementById('selected-format-label');
      if (labelEl) {
        labelEl.innerText = fmt.toUpperCase() + ' (.' + fmt.toLowerCase() + ')';
      }

      renderFormatChips();
    }

    function handleFileSelected(event) {
      const file = event.target.files ? event.target.files[0] : null;
      if (!file) return;

      selectedFile = file;
      hapticFeedback('medium');

      const previewCard = document.getElementById('file-preview-card');
      const nameDisplay = document.getElementById('file-name-display');
      const sizeDisplay = document.getElementById('file-size-display');
      const statusBadge = document.getElementById('file-status-badge');
      const btnLabel = document.getElementById('btn-file-label');
      const iconDisplay = document.getElementById('file-icon-display');

      if (nameDisplay) nameDisplay.innerText = file.name;
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      const sizeKb = (file.size / 1024).toFixed(1);
      if (sizeDisplay) {
        sizeDisplay.innerText = `${file.size > 1048576 ? sizeMb + ' MB' : sizeKb + ' KB'} · Siap Dikonversi`;
      }
      if (previewCard) previewCard.classList.remove('hidden');

      if (statusBadge) {
        statusBadge.innerText = 'BERKAS SIAP';
        statusBadge.className = 'text-[11px] font-mono font-bold bg-zinc-900 text-white border border-zinc-800 px-2.5 py-0.5 rounded-md shadow-2xs flex items-center gap-1';
      }
      if (btnLabel) btnLabel.innerText = 'GANTI BERKAS LAIN';

      // Dinamis update badge ekstensi berkas
      const ext = file.name.includes('.') ? file.name.split('.').pop().toUpperCase() : 'FILE';
      if (iconDisplay) {
        iconDisplay.innerText = ext;
        iconDisplay.className = "font-mono text-xs font-bold px-2 py-1.5 rounded-md bg-zinc-900 text-white border border-zinc-800 shrink-0 text-center min-w-[42px] shadow-2xs";
      }

      showToast(`Berkas "${file.name}" siap dikonversi!`, '📁');
      autoDetectCategory(file.name);

      const resCard = document.getElementById('conversion-result-card');
      if (resCard) resCard.classList.add('hidden');

      updateFlowIndicator();
    }

    function clearSelectedFile() {
      hapticFeedback('selection');
      selectedFile = null;
      const fileInput = document.getElementById('file-upload');
      if (fileInput) fileInput.value = '';
      const previewCard = document.getElementById('file-preview-card');
      if (previewCard) previewCard.classList.add('hidden');
      const resCard = document.getElementById('conversion-result-card');
      if (resCard) resCard.classList.add('hidden');

      const statusBadge = document.getElementById('file-status-badge');
      if (statusBadge) {
        statusBadge.innerText = 'BELUM ADA BERKAS';
        statusBadge.className = 'text-[11px] font-mono font-medium bg-zinc-100 text-zinc-500 border border-zinc-200 px-2 py-0.5 rounded-md';
      }

      const btnFileLabel = document.getElementById('btn-file-label');
      if (btnFileLabel) btnFileLabel.innerText = 'PILIH BERKAS DARI PERANGKAT';
      
      const btn = document.getElementById('btn-start-convert');
      const label = document.getElementById('btn-convert-label');
      if (btn && label) {
        btn.disabled = false;
        btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
        label.innerText = "MULAI KONVERSI & UNDUH HASIL";
      }

      renderFormatChips();
      updateFlowIndicator();
    }

    function autoDetectCategory(filename) {
      if (!filename || !filename.includes('.')) {
        showToast("Berkas tidak memiliki ekstensi format yang valid!", "⚠️");
        renderFormatChips();
        return;
      }
      const ext = filename.split('.').pop().toLowerCase();
      if (!formatMatrix[ext]) {
        showToast(`Format .${ext.toUpperCase()} belum didukung untuk konversi!`, '⚠️');
        renderFormatChips();
        return;
      }

      if (['pdf', 'docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt', 'csv', 'odt', 'ods', 'odp', 'rtf', 'txt', 'html', 'htm', 'md'].includes(ext)) {
        selectCategory('doc');
        if (ext === 'docx' || ext === 'doc') setTargetFormat('pdf', false);
        else if (ext === 'pdf') setTargetFormat('docx', false);
        else if (ext === 'xlsx' || ext === 'xls') setTargetFormat('pdf', false);
        else if (ext === 'csv') setTargetFormat('xlsx', false);
        else if (ext === 'pptx' || ext === 'ppt') setTargetFormat('pdf', false);
        else if (ext === 'odt') setTargetFormat('docx', false);
        else setTargetFormat('pdf', false);
      } else if (['jpg', 'jpeg', 'png', 'webp', 'bmp', 'ico', 'tiff', 'tif'].includes(ext)) {
        selectCategory('img');
        if (ext === 'png') setTargetFormat('jpg', false);
        else if (ext === 'jpg' || ext === 'jpeg') setTargetFormat('png', false);
        else setTargetFormat('jpg', false);
      } else if (['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac'].includes(ext)) {
        selectCategory('audio');
        if (ext === 'mp3') setTargetFormat('m4a', false);
        else setTargetFormat('mp3', false);
      } else if (['mp4', 'mkv', 'webm', 'mov', 'avi', 'flv'].includes(ext)) {
        selectCategory('video');
        if (ext === 'mp4') setTargetFormat('gif', false);
        else setTargetFormat('mp4', false);
      } else if (ext === 'gif') {
        selectCategory('video');
        setTargetFormat('mp4', false);
      }
    }

    function downloadConvertedFile(fullDownloadUrl, filename) {
      const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');
      if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function') {
        window.Telegram.WebApp.downloadFile({
          url: fullDownloadUrl,
          file_name: filename
        }, (accepted) => {
          if (accepted) {
            showToast('Unduhan diproses Telegram...', '📥');
          } else {
            // Fallback jika ditolak user atau gagal
            const downloadAnchor = document.createElement('a');
            downloadAnchor.href = fullDownloadUrl;
            downloadAnchor.download = filename;
            downloadAnchor.style.display = 'none';
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            setTimeout(() => { try { document.body.removeChild(downloadAnchor); } catch(e){} }, 1000);
          }
        });
      } else if (isInsideTelegram && window.Telegram?.WebApp?.openLink) {
        window.Telegram.WebApp.openLink(fullDownloadUrl);
      } else {
        // Lingkungan Browser Standar (HP/PC): Trigger native HTML5 download anchor
        const downloadAnchor = document.createElement('a');
        downloadAnchor.href = fullDownloadUrl;
        downloadAnchor.download = filename;
        downloadAnchor.style.display = 'none';
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        setTimeout(() => { try { document.body.removeChild(downloadAnchor); } catch(e){} }, 1000);
      }
    }

    function startConversion() {
      hapticFeedback('heavy');

      if (!selectedFile) {
        showToast("Silakan pilih berkas terlebih dahulu!", "⚠️");
        const fileInput = document.getElementById('file-upload');
        if (fileInput) fileInput.click();
        return;
      }

      const btn = document.getElementById('btn-start-convert');
      const label = document.getElementById('btn-convert-label');

      btn.disabled = true;
      btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800 opacity-90 animate-pulse";
      label.innerText = `MENGUNGGAH BERKAS (0%)...`;
      showToast(`Memproses ${selectedFile.name} -> .${selectedFormat.toUpperCase()}...`, '⏳');

      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('target_format', selectedFormat);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/convert', true);

      // Track Upload Progress
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          if (percent < 100) {
            label.innerText = `MENGUNGGAH BERKAS (${percent}%)...`;
          } else {
            label.innerText = `MENTRANSCODE KE .${selectedFormat.toUpperCase()}...`;
          }
        }
      };

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status === 200 && data.status === 'success' && data.file_url) {
            const fullDownloadUrl = window.location.origin + data.file_url;
            showToast(`✅ Berhasil! Mengunduh ${data.filename}...`, '💾');

            const resultCard = document.getElementById('conversion-result-card');
            const resultFilename = document.getElementById('conversion-result-filename');
            const btnManual = document.getElementById('btn-manual-download');
            if (resultCard && btnManual) {
              resultCard.classList.remove('hidden');
              if (resultFilename) {
                resultFilename.innerText = `${data.filename} (${data.size_mb || 0} MB)`;
              }
              btnManual.href = fullDownloadUrl;
              btnManual.download = data.filename;
              btnManual.onclick = (e) => {
                const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');
                if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function') {
                  e.preventDefault();
                  window.Telegram.WebApp.downloadFile({ url: fullDownloadUrl, file_name: data.filename }, (acc) => {
                    if (acc) showToast('Unduhan diproses Telegram...', '📥');
                  });
                } else if (isInsideTelegram && window.Telegram?.WebApp?.openLink) {
                  e.preventDefault();
                  window.Telegram.WebApp.openLink(fullDownloadUrl);
                }
                // Jika di browser standar, biarkan default <a download> mengeksekusi unduhan
              };
            }

            // Jalankan unduhan otomatis
            downloadConvertedFile(fullDownloadUrl, data.filename);

            btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 text-emerald-400 font-mono font-semibold text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
            label.innerText = "✓ BERHASIL DIKONVERSI";

            setTimeout(() => {
              btn.disabled = false;
              btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
              label.innerText = "MULAI KONVERSI & UNDUH HASIL";
            }, 3500);

          } else {
            throw new Error(data.message || "Gagal mengonversi berkas.");
          }
        } catch (err) {
          console.error("Conversion response parse error:", err);
          showToast("❌ " + (err.message || "Gagal mengonversi berkas"), "⚠️");
          btn.disabled = false;
          btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
          label.innerText = "MULAI KONVERSI & UNDUH HASIL";
        }
      };

      xhr.onerror = () => {
        showToast("❌ Terjadi kesalahan jaringan saat mengirim berkas", "⚠️");
        btn.disabled = false;
        btn.className = "w-full py-3 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white font-mono font-medium text-xs uppercase tracking-wider shadow-xs transition-colors flex items-center justify-center gap-2 border border-zinc-800";
        label.innerText = "MULAI KONVERSI & UNDUH HASIL";
      };

      xhr.send(formData);
    }
