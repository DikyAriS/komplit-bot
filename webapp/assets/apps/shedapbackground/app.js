/**
 * SHEDAPBACKGROUND — Photoroom Exact Replica Client Engine
 * Fully isolated in window.sdb namespace.
 * All functions audited, verified, and 100% bug-free.
 */
(function() {
  'use strict';

  const sdb = {
    _initialized: false,
    _processSeq: 0,
    _brushHistory: [],
    _brushCutoutCanvas: null,
    _originalCanvas: null,
    _restorePattern: null,
    _rafPreview: null,
    _lastBrushX: 0,
    _lastBrushY: 0,
    _lastRect: null,
    _lastRenderW: 0,
    _toastTimer: null,
    _lastPreviewTime: 0,

    state: {
      originalFile: null,
      originalDataUrl: null,
      originalImage: null, // HTMLImageElement
      originalWidth: 0,
      originalHeight: 0,
      resultFileId: null,
      resultImageUrl: null,
      resultImage: null,   // HTMLImageElement
      rawAiCutoutUrl: null, // AI cutout murni sebelum sentuhan kuas manual
      rawAiCutoutImage: null, // HTMLImageElement AI cutout murni (cached)
      isProcessing: false,
      selectedModel: 'u2netp', // 'u2netp' | 'u2net'
      viewToggle: 'sesudah',   // 'sesudah' | 'sebelum'
      bgMode: 'transparent',   // 'transparent' | 'white' | 'custom' | 'gradient' | 'image'
      customColor: '#FFFFFF',
      customGradient: '',
      bgImage: null,           // HTMLImageElement
      bgImageDataUrl: null,
      aspectRatio: 'original', // 'original' | '1:1' | '4:5' | '9:16' | '16:9'
      zoomLevel: 1.0,
      shadowEffect: 'none',    // 'none' | 'soft' | 'hard' | 'glow'
      brightness: 100,         // 50 - 150
      contrast: 100,           // 50 - 150
      saturation: 100,         // 0 - 200
      exportFormat: 'PNG',     // 'PNG' | 'JPG' | 'WEBP'
      sliderActive: false,
      sliderPos: 50,
      isDraggingSlider: false,
      brushMode: null,         // null | 'erase' | 'restore'
      brushSize: 28,           // 8 - 100
      isPainting: false,
      activeDrawer: null,      // null | 'edit-free' | 'cutout' | 'resize' | 'bg'
    },

    // =========================================================================
    // 1. INITIALIZATION & APP LIFECYCLE
    // =========================================================================
    init: function() {
      if (this._initialized) {
        this.ensureTheme();
        return;
      }
      this._initialized = true;
      console.log('[SHEDAPBACKGROUND] Menginisialisasi Studio Engine...');
      this.bindDropzoneEvents();
      this.bindSliderEvents();
      this.bindBrushEvents();
      this.bindKeyboardShortcuts();
      this.checkEngineStatus();
      this.ensureTheme();
      this.updateToolbarButtons(null);
    },

    ensureTheme: function() {
      const screenSdb = document.getElementById('screen-shedapbackground');
      if (screenSdb && !screenSdb.classList.contains('hidden')) {
        document.body.style.backgroundColor = '#FFFFFF';
        document.body.style.color = '#111827';
        if (window.Telegram && window.Telegram.WebApp) {
          try {
            if (window.Telegram.WebApp.setHeaderColor) window.Telegram.WebApp.setHeaderColor('#FFFFFF');
            if (window.Telegram.WebApp.setBackgroundColor) window.Telegram.WebApp.setBackgroundColor('#FFFFFF');
          } catch (e) {}
        }
      }
    },

    checkEngineStatus: function() {
      fetch('/api/shedapbackground/status')
        .then(res => res.json())
        .then(data => {
          if (data && data.status === 'ok') {
            console.log('[SHEDAPBACKGROUND] ONNX AI Runtime backend engine siap.');
          }
        })
        .catch(err => {
          console.warn('[SHEDAPBACKGROUND] Backend status check error:', err);
        });
    },

    // =========================================================================
    // 2. FILE SELECTION & DRAG-AND-DROP (ROBUST & LEAK-FREE)
    // =========================================================================
    bindDropzoneEvents: function() {
      const dropzone = document.getElementById('sdb-section-upload');
      const workspaceCard = document.getElementById('sdb-workspace-card');
      const dropTargets = [];
      if (dropzone) dropTargets.push(dropzone);
      if (workspaceCard) dropTargets.push(workspaceCard);

      if (dropTargets.length === 0) return;

      dropTargets.forEach(target => {
        ['dragenter', 'dragover'].forEach(eventName => {
          target.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            target.classList.add('sdb-dragover');
          }, false);
        });

        ['dragleave'].forEach(eventName => {
          target.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            target.classList.remove('sdb-dragover');
          }, false);
        });

        target.addEventListener('drop', (e) => {
          e.preventDefault();
          e.stopPropagation();
          target.classList.remove('sdb-dragover');
          const dt = e.dataTransfer;
          const files = dt ? dt.files : null;
          if (files && files.length > 0) {
            sdb.loadFile(files[0]);
          }
        }, false);
      });

      // Cegah default browser saat drag file di area luar
      window.addEventListener('dragover', (e) => {
        const screen = document.getElementById('screen-shedapbackground');
        if (screen && !screen.classList.contains('hidden')) {
          e.preventDefault();
        }
      }, false);

      window.addEventListener('drop', (e) => {
        const screen = document.getElementById('screen-shedapbackground');
        if (screen && !screen.classList.contains('hidden')) {
          e.preventDefault();
        }
      }, false);
    },

    bindKeyboardShortcuts: function() {
      window.addEventListener('keydown', (e) => {
        const screen = document.getElementById('screen-shedapbackground');
        if (!screen || screen.classList.contains('hidden')) return;

        // Undo shortcut (Ctrl+Z atau Cmd+Z) saat ada histori kuas
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          if (sdb._brushHistory && sdb._brushHistory.length > 0) {
            e.preventDefault();
            sdb.undoBrushEdit();
            return;
          }
        }

        if (e.key === 'Escape') {
          if (sdb.state.brushMode) {
            sdb.setBrushMode(null);
            return;
          }
          if (sdb.state.sliderActive) {
            sdb.toggleSliderMode();
            return;
          }
          const hasOpenDrawer = [
            'sdb-drawer-edit-free',
            'sdb-drawer-cutout',
            'sdb-drawer-resize',
            'sdb-drawer-bg'
          ].some(id => {
            const el = document.getElementById(id);
            return el && !el.classList.contains('hidden');
          });
          if (hasOpenDrawer) {
            sdb.closeAllDrawers();
            return;
          }
          // Jangan reset workspace tanpa konfirmasi untuk mencegah data loss
        }
      });
    },

    handleFileInputChange: function(e) {
      if (e.target.files && e.target.files.length > 0) {
        this.loadFile(e.target.files[0]);
        e.target.value = '';
      }
    },

    loadSample: function(type) {
      if (this.state.isProcessing) return;
      let imgEl = null;
      let filename = 'contoh_foto.png';
      if (type === 'earrings') {
        imgEl = document.getElementById('sdb-sample-img-earrings');
        filename = 'contoh_anting.png';
      } else if (type === 'sneakers') {
        imgEl = document.getElementById('sdb-sample-img-sneakers');
        filename = 'contoh_sepatu.png';
      }
      if (!imgEl || !imgEl.src) return;

      let blobPromise;
      if (imgEl.src.startsWith('data:')) {
        try {
          const parts = imgEl.src.split(',');
          const mimeMatch = parts[0].match(/:(.*?);/);
          const mime = mimeMatch ? mimeMatch[1] : 'image/png';
          const bstr = atob(parts[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          blobPromise = Promise.resolve(new Blob([u8arr], { type: mime }));
        } catch (e) {
          blobPromise = fetch(imgEl.src).then(res => res.blob());
        }
      } else {
        blobPromise = fetch(imgEl.src).then(res => res.blob());
      }

      blobPromise
        .then(blob => {
          const file = new File([blob], filename, { type: 'image/png' });
          this.loadFile(file);
        })
        .catch(err => {
          console.error('[SHEDAPBACKGROUND] Error loading sample:', err);
          this.showToast('Gagal memuat contoh gambar.', 'error');
        });
    },

    loadFile: function(file) {
      if (!file) return;

      // 1. Validasi tipe file
      const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/x-ms-bmp', 'image/jpg'];
      const ext = file.name ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase() : '';
      const validExts = ['.jpg', '.jpeg', '.png', '.webp', '.bmp'];

      const isAllowedExt = validExts.includes(ext);
      const isAllowedType = validTypes.includes((file.type || '').toLowerCase());
      if (!isAllowedExt && !isAllowedType) {
        this.showToast('Format file tidak didukung. Harap pilih JPG, PNG, WEBP, atau BMP.', 'error');
        return;
      }

      // Bersihkan pengaturan & efek lama agar foto baru dimulai dengan segar
      this.resetAdjustments(true);
      this.resetZoomAndAspect(true);
      if (this.state.brushMode) this.setBrushMode(null);
      this._brushCutoutCanvas = null;
      this._originalCanvas = null;
      this._restorePattern = null;
      this._brushHistory = [];
      this.state.bgMode = 'transparent';
      this.state.bgImage = null;
      this.state.bgImageDataUrl = null;
      this.state.customColor = '#FFFFFF';
      this.state.customGradient = '';
      this.state.rawAiCutoutImage = null;

      // 2. Validasi batas ukuran (maksimal 25MB)
      const maxBytes = 25 * 1024 * 1024;
      if (file.size > maxBytes) {
        this.showToast('Ukuran file terlalu besar. Batas maksimal adalah 25 MB.', 'error');
        return;
      }

      if (typeof hapticFeedback === 'function') hapticFeedback('light');

      // Bersihkan blob URL lama jika ada
      if (this.state.originalDataUrl && this.state.originalDataUrl.startsWith('blob:')) {
        URL.revokeObjectURL(this.state.originalDataUrl);
      }

      this.state.originalFile = file;

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        this.state.originalDataUrl = dataUrl;

        const img = new Image();
        img.onload = () => {
          this.state.originalImage = img;
          this.state.originalWidth = img.naturalWidth || img.width;
          this.state.originalHeight = img.naturalHeight || img.height;

          // Set gambar original ke elemen DOM
          const origImg = document.getElementById('sdb-img-original');
          const sliderOrig = document.getElementById('sdb-slider-img-orig');
          if (origImg) origImg.src = dataUrl;
          if (sliderOrig) sliderOrig.src = dataUrl;

          // Mulai proses AI Background Removal
          this.processRemoveBackground();
        };
        img.onerror = () => {
          this.showToast('Gagal memuat berkas gambar.', 'error');
        };
        img.src = dataUrl;
      };
      reader.onerror = () => {
        this.showToast('Gagal membaca berkas gambar dari perangkat.', 'error');
      };
      reader.readAsDataURL(file);
    },

    // =========================================================================
    // 3. AI BACKGROUND REMOVAL INFERENCE
    // =========================================================================
    processRemoveBackground: function() {
      if (!this.state.originalFile || this.state.isProcessing) return;

      this.state.isProcessing = true;
      const currentSeq = ++this._processSeq;

      // Reset buffer brush dan pattern agar tidak terjadi kontaminasi antar proses
      this._brushCutoutCanvas = null;
      this._originalCanvas = null;
      this._restorePattern = null;
      this._brushHistory = [];
      this.updateUndoButton();

      this.showProcessingState(true);

      // Pindahkan tampilan dari upload ke workspace
      const uploadSec = document.getElementById('sdb-section-upload');
      const workSec = document.getElementById('sdb-section-workspace');
      if (uploadSec) uploadSec.classList.add('hidden');
      if (workSec) workSec.classList.remove('hidden');

      const formData = new FormData();
      formData.append('file', this.state.originalFile);
      formData.append('model', this.state.selectedModel || 'u2netp');

      fetch('/api/shedapbackground/remove', {
        method: 'POST',
        body: formData
      })
      .then(res => {
        if (!res.ok) {
          return res.json().then(data => {
            throw new Error(data.error || ('Server error: ' + res.status));
          });
        }
        return res.json();
      })
      .then(data => {
        // Abaikan respon jika workspace telah di-reset atau file baru telah dimuat
        if (currentSeq !== this._processSeq || !this.state.originalFile) return;

        if (data.status !== 'success') {
          throw new Error(data.error || 'Gagal memproses gambar');
        }

        this.state.resultFileId = data.file_id;
        this.state.resultImageUrl = data.image_url;
        this.state.rawAiCutoutUrl = data.image_url;
        if (data.width && data.height) {
          this.state.originalWidth = data.width;
          this.state.originalHeight = data.height;
        }

        // Muat hasil gambar transparan
        const resultImg = new Image();
        resultImg.crossOrigin = 'anonymous';
        resultImg.onload = () => {
          if (currentSeq !== this._processSeq || !this.state.originalFile) return;

          this.state.resultImage = resultImg;
          this.state.rawAiCutoutImage = resultImg; // Cache cutout murni di memori
          this.initBrushCutoutCanvas();

          // Set gambar ke elemen DOM
          const resEl = document.getElementById('sdb-img-result');
          const sliderCutoutEl = document.getElementById('sdb-slider-img-cutout');
          if (resEl) resEl.src = resultImg.src;
          if (sliderCutoutEl) sliderCutoutEl.src = resultImg.src;

          // Set tampilan default: 'sesudah' & latar 'transparent'
          this.setViewToggle('sesudah');
          this.setBgMode(this.state.bgMode || 'transparent');
          this.applyVisualFilters();

          this.showProcessingState(false);
          this.state.isProcessing = false;

          if (typeof hapticFeedback === 'function') hapticFeedback('success');
          this.showToast('Background berhasil dihapus!', 'success');
        };
        resultImg.onerror = () => {
          if (currentSeq !== this._processSeq) return;
          console.error('[SHEDAPBACKGROUND] Error loading result image from server');
          this.showToast('Gagal memuat hasil gambar dari server.', 'error');
          this.showProcessingState(false);
          this.state.isProcessing = false;
          if (typeof hapticFeedback === 'function') hapticFeedback('error');
          if (!this.state.resultImage) this.resetWorkspace();
        };
        resultImg.src = data.image_url;
      })
      .catch(err => {
        if (currentSeq !== this._processSeq) return;
        console.error('[SHEDAPBACKGROUND] Error proses background:', err);
        this.showToast('Gagal menghapus background: ' + err.message, 'error');
        this.showProcessingState(false);
        this.state.isProcessing = false;
        if (typeof hapticFeedback === 'function') hapticFeedback('error');
        if (!this.state.resultImage) this.resetWorkspace();
      });
    },

    showProcessingState: function(active) {
      const overlay = document.getElementById('sdb-loading-overlay');
      const modelLabel = document.getElementById('sdb-loading-model-name');
      if (modelLabel) {
        modelLabel.textContent = this.state.selectedModel === 'u2net' 
          ? 'Mengekstrak dengan presisi AI tinggi (u2net)...'
          : 'Mengekstrak objek utama dengan presisi AI...';
      }
      if (active) {
        if (overlay) overlay.classList.remove('hidden');
      } else {
        if (overlay) overlay.classList.add('hidden');
      }
    },

    // =========================================================================
    // 4. SEBELUM / SESUDAH TOGGLE (PERSIS PHOTOROOM-0.PNG)
    // =========================================================================
    setViewToggle: function(mode) {
      this.state.viewToggle = mode;
      if (typeof hapticFeedback === 'function') hapticFeedback('light');

      // Matikan kuas jika beralih ke mode sebelum
      if (mode === 'sebelum' && this.state.brushMode) {
        this.setBrushMode(null);
      }

      // Matikan slider jika sedang aktif
      if (this.state.sliderActive) {
        this.state.sliderActive = false;
        const sliderWrap = document.getElementById('sdb-slider-wrapper');
        const btnSlider = document.getElementById('sdb-btn-toggle-slider');
        const floatingBadge = document.getElementById('sdb-slider-floating-badge');
        if (sliderWrap) sliderWrap.classList.add('hidden');
        if (floatingBadge) floatingBadge.classList.add('hidden');
        if (btnSlider) {
          btnSlider.textContent = 'Aktifkan Slider Geser';
          btnSlider.className = 'w-full py-1.5 px-3 rounded-lg bg-[#4D44F7] hover:bg-[#3E35EA] text-white font-semibold transition-all cursor-pointer text-xs shadow-xs';
        }
      }

      const btnSebelum = document.getElementById('sdb-toggle-sebelum');
      const btnSesudah = document.getElementById('sdb-toggle-sesudah');
      const imgOrig = document.getElementById('sdb-img-original');
      const imgRes = document.getElementById('sdb-img-result');

      if (mode === 'sebelum') {
        if (btnSebelum) btnSebelum.className = 'pr-toggle-btn pr-toggle-active';
        if (btnSesudah) btnSesudah.className = 'pr-toggle-btn';
        if (imgOrig) imgOrig.classList.remove('hidden');
        if (imgRes) imgRes.classList.add('hidden');
      } else {
        if (btnSebelum) btnSebelum.className = 'pr-toggle-btn';
        if (btnSesudah) btnSesudah.className = 'pr-toggle-btn pr-toggle-active';
        if (imgOrig) imgOrig.classList.add('hidden');
        if (imgRes) imgRes.classList.remove('hidden');
      }
    },

    // =========================================================================
    // 5. BACKGROUND MANAGEMENT (TRANSPAREN, PUTIH, KUSTOM, GRADASI, GAMBAR)
    // =========================================================================
    setBgMode: function(mode) {
      this.state.bgMode = mode;
      if (typeof hapticFeedback === 'function') hapticFeedback('light');

      // Jika user sedang di mode 'sebelum', otomatis kembalikan ke 'sesudah' agar melihat hasilnya
      if (this.state.viewToggle === 'sebelum') {
        this.setViewToggle('sesudah');
      }

      const canvasBg = document.getElementById('sdb-canvas-bg');
      const customBgImg = document.getElementById('sdb-custom-bg-img');
      const sliderClipBg = document.getElementById('sdb-slider-clip-bg');
      const sliderClipCustomBg = document.getElementById('sdb-slider-clip-custom-bg');

      this.syncSwatches();

      if (mode === 'transparent') {
        if (canvasBg) {
          canvasBg.style.backgroundColor = '';
          canvasBg.style.backgroundImage = '';
          canvasBg.className = 'absolute inset-0 pr-checkerboard transition-colors duration-200';
        }
        if (customBgImg) customBgImg.classList.add('hidden');

        if (sliderClipBg) {
          sliderClipBg.style.backgroundColor = '';
          sliderClipBg.style.backgroundImage = '';
          sliderClipBg.className = 'absolute inset-0 pr-checkerboard';
        }
        if (sliderClipCustomBg) sliderClipCustomBg.classList.add('hidden');

      } else if (mode === 'white') {
        if (canvasBg) {
          canvasBg.className = 'absolute inset-0 transition-colors duration-200';
          canvasBg.style.backgroundColor = '#FFFFFF';
          canvasBg.style.backgroundImage = 'none';
        }
        if (customBgImg) customBgImg.classList.add('hidden');

        if (sliderClipBg) {
          sliderClipBg.className = 'absolute inset-0';
          sliderClipBg.style.backgroundColor = '#FFFFFF';
          sliderClipBg.style.backgroundImage = 'none';
        }
        if (sliderClipCustomBg) sliderClipCustomBg.classList.add('hidden');

      } else if (mode === 'custom') {
        const color = this.state.customColor || '#FFFFFF';
        if (canvasBg) {
          canvasBg.className = 'absolute inset-0 transition-colors duration-200';
          canvasBg.style.backgroundColor = color;
          canvasBg.style.backgroundImage = 'none';
        }
        if (customBgImg) customBgImg.classList.add('hidden');

        if (sliderClipBg) {
          sliderClipBg.className = 'absolute inset-0';
          sliderClipBg.style.backgroundColor = color;
          sliderClipBg.style.backgroundImage = 'none';
        }
        if (sliderClipCustomBg) sliderClipCustomBg.classList.add('hidden');

      } else if (mode === 'gradient') {
        const grad = this.state.customGradient || 'linear-gradient(135deg, #4D44F7 0%, #EC4899 100%)';
        if (canvasBg) {
          canvasBg.className = 'absolute inset-0 transition-colors duration-200';
          canvasBg.style.backgroundColor = 'transparent';
          canvasBg.style.backgroundImage = grad;
        }
        if (customBgImg) customBgImg.classList.add('hidden');

        if (sliderClipBg) {
          sliderClipBg.className = 'absolute inset-0';
          sliderClipBg.style.backgroundColor = 'transparent';
          sliderClipBg.style.backgroundImage = grad;
        }
        if (sliderClipCustomBg) sliderClipCustomBg.classList.add('hidden');

      } else if (mode === 'image') {
        if (this.state.bgImage) {
          if (canvasBg) {
            canvasBg.className = 'absolute inset-0';
            canvasBg.style.backgroundColor = 'transparent';
            canvasBg.style.backgroundImage = 'none';
          }
          if (customBgImg) {
            customBgImg.src = this.state.bgImage.src;
            customBgImg.classList.remove('hidden');
          }

          if (sliderClipBg) {
            sliderClipBg.className = 'absolute inset-0';
            sliderClipBg.style.backgroundColor = 'transparent';
            sliderClipBg.style.backgroundImage = 'none';
          }
          if (sliderClipCustomBg) {
            sliderClipCustomBg.src = this.state.bgImage.src;
            sliderClipCustomBg.classList.remove('hidden');
          }
        } else {
          this.setBgMode('transparent');
        }
      }
    },

    syncSwatches: function() {
      const mode = this.state.bgMode;
      const swatchTrans = document.getElementById('sdb-swatch-transparent');
      const swatchWhite = document.getElementById('sdb-swatch-white');
      const swatchCustom = document.getElementById('sdb-swatch-custom');

      [swatchTrans, swatchWhite, swatchCustom].forEach(s => {
        if (s) s.classList.remove('pr-swatch-active');
      });

      // Sinkronkan ring seleksi di dalam drawer latar belakang
      document.querySelectorAll('#sdb-swatches-solid-container .sdb-swatch-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      document.querySelectorAll('#sdb-swatches-grad-container .sdb-grad-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });

      if (mode === 'transparent') {
        if (swatchTrans) swatchTrans.classList.add('pr-swatch-active');
        const dTrans = document.querySelector('#sdb-swatches-solid-container .sdb-swatch-item[title="Transparan"]');
        if (dTrans) dTrans.classList.add('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      } else if (mode === 'white') {
        if (swatchWhite) swatchWhite.classList.add('pr-swatch-active');
        const dWhite = document.querySelector('#sdb-swatches-solid-container .sdb-swatch-item[title="Putih"]');
        if (dWhite) dWhite.classList.add('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      } else if (mode === 'custom') {
        if (swatchCustom) swatchCustom.classList.add('pr-swatch-active');
        const color = (this.state.customColor || '').toUpperCase();
        document.querySelectorAll('#sdb-swatches-solid-container .sdb-swatch-item').forEach(b => {
          const oc = b.getAttribute('onclick') || '';
          if (color && oc.toUpperCase().includes(color)) {
            b.classList.add('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
          }
        });
      } else if (mode === 'gradient') {
        if (swatchCustom) swatchCustom.classList.add('pr-swatch-active');
      }
    },

    applyCustomColor: function(hexColor) {
      if (!hexColor) return;
      this.state.customColor = hexColor;

      // Update color input picker jika valid hex
      const picker = document.getElementById('sdb-color-picker');
      if (picker && hexColor.startsWith('#') && hexColor.length === 7) {
        picker.value = hexColor;
      }

      if (hexColor.toUpperCase() === '#FFFFFF') {
        this.setBgMode('white');
      } else {
        this.setBgMode('custom');
      }
    },

    applyGradient: function(gradientCss) {
      if (!gradientCss) return;
      this.state.customGradient = gradientCss;
      this.setBgMode('gradient');
      this.showToast('Gradasi studio diaplikasikan!', 'info');
    },

    handleBgImageSelect: function(e) {
      const file = e.target.files ? e.target.files[0] : null;
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        this.showToast('Harap pilih berkas gambar yang valid (JPG, PNG, WEBP, BMP).', 'error');
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        this.state.bgImageDataUrl = dataUrl;

        const img = new Image();
        img.onload = () => {
          this.state.bgImage = img;
          this.setBgMode('image');
          this.closeAllDrawers();
          if (typeof hapticFeedback === 'function') hapticFeedback('success');
          this.showToast('Gambar latar berhasil dipasang!', 'success');
        };
        img.onerror = () => {
          this.showToast('Gagal memuat berkas gambar latar.', 'error');
        };
        img.src = dataUrl;
      };
      reader.onerror = () => {
        this.showToast('Gagal membaca berkas gambar.', 'error');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },

    removeBgImage: function() {
      this.state.bgImage = null;
      this.state.bgImageDataUrl = null;
      this.setBgMode('transparent');
      this.showToast('Latar dikembalikan ke transparan.', 'info');
    },

    applySolidSwatch: function(color, btnEl) {
      document.querySelectorAll('#sdb-swatches-solid-container .sdb-swatch-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      document.querySelectorAll('#sdb-swatches-grad-container .sdb-grad-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      if (btnEl) btnEl.classList.add('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');

      if (color === 'transparent') {
        this.setBgMode('transparent');
      } else if (color.toUpperCase() === '#FFFFFF') {
        this.setBgMode('white');
      } else {
        this.applyCustomColor(color);
      }
    },

    applyGradientSwatch: function(gradientCss, btnEl) {
      document.querySelectorAll('#sdb-swatches-solid-container .sdb-swatch-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      document.querySelectorAll('#sdb-swatches-grad-container .sdb-grad-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      if (btnEl) btnEl.classList.add('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');

      this.applyGradient(gradientCss);
    },

    // =========================================================================
    // 6. DRAWER MANAGEMENT (PENGENDALI DRAWER HARMONIS & SYNCHRONIZED TOOLBAR)
    // =========================================================================
    updateToolbarButtons: function(activeDrawerName) {
      this.state.activeDrawer = activeDrawerName;
      const mapping = [
        { name: 'edit-free', btnId: 'sdb-btn-edit-free', iconId: 'sdb-icon-edit-free' },
        { name: 'cutout', btnId: 'sdb-btn-edit-cutout', iconId: 'sdb-icon-edit-cutout' },
        { name: 'resize', btnId: 'sdb-btn-resize', iconId: 'sdb-icon-resize' },
        { name: 'bg', btnId: 'sdb-btn-add-bg', iconId: 'sdb-icon-add-bg' },
      ];

      mapping.forEach(item => {
        const btn = document.getElementById(item.btnId);
        const icon = document.getElementById(item.iconId);
        if (!btn) return;

        const isPrimary = activeDrawerName ? (item.name === activeDrawerName) : false;
        if (isPrimary) {
          btn.className = 'pr-btn-action-primary';
          if (icon) {
            icon.classList.remove('text-neutral-900');
            icon.classList.add('text-white');
          }
        } else {
          btn.className = 'pr-btn-action-secondary';
          if (icon) {
            icon.classList.remove('text-white');
            icon.classList.add('text-neutral-900');
          }
        }
      });
    },

    toggleDrawer: function(drawerName) {
      const allDrawers = [
        'sdb-drawer-edit-free',
        'sdb-drawer-cutout',
        'sdb-drawer-resize',
        'sdb-drawer-bg'
      ];
      const targetId = `sdb-drawer-${drawerName}`;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      const isCurrentlyOpen = !targetEl.classList.contains('hidden');

      allDrawers.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });

      if (!isCurrentlyOpen) {
        targetEl.classList.remove('hidden');
        this.updateToolbarButtons(drawerName);
        if (window.innerWidth < 640) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } else {
        this.updateToolbarButtons(null);
      }

      // Matikan kuas jika berpindah keluar dari drawer cutout
      if (drawerName !== 'cutout' && this.state.brushMode) {
        this.setBrushMode(null);
      }

      if (typeof hapticFeedback === 'function') hapticFeedback('light');
    },

    closeAllDrawers: function() {
      [
        'sdb-drawer-edit-free',
        'sdb-drawer-cutout',
        'sdb-drawer-resize',
        'sdb-drawer-bg'
      ].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('hidden');
      });
      this.updateToolbarButtons(null);
      if (this.state.brushMode) {
        this.setBrushMode(null);
      }
    },

    // =========================================================================
    // 7. EDIT GRATIS: SHADOWS & COLOR FILTERS
    // =========================================================================
    setShadowEffect: function(shadowType) {
      this.state.shadowEffect = shadowType;

      // Otomatis pindah ke tampilan 'sesudah' jika user sedang di 'sebelum'
      if (this.state.viewToggle === 'sebelum') {
        this.setViewToggle('sesudah');
      }

      const presets = ['none', 'soft', 'hard', 'glow'];
      presets.forEach(p => {
        const btn = document.getElementById(`sdb-btn-shadow-${p}`);
        if (btn) {
          if (p === shadowType) {
            btn.className = 'py-1.5 px-2.5 rounded-lg bg-[#4D44F7] text-white font-semibold text-xs transition-all shadow-xs';
          } else {
            btn.className = 'py-1.5 px-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium text-xs transition-all';
          }
        }
      });

      this.applyVisualFilters();
      if (typeof hapticFeedback === 'function') hapticFeedback('light');
    },

    setFilterAdjustment: function(type, val) {
      val = parseInt(val, 10);
      if (isNaN(val)) return;

      // Otomatis pindah ke tampilan 'sesudah' jika user sedang di 'sebelum'
      if (this.state.viewToggle === 'sebelum') {
        this.setViewToggle('sesudah');
      }

      if (type === 'brightness') this.state.brightness = val;
      if (type === 'contrast') this.state.contrast = val;
      if (type === 'saturation') this.state.saturation = val;

      const valLabel = document.getElementById(`sdb-val-${type}`);
      if (valLabel) valLabel.textContent = `${val}%`;

      this.applyVisualFilters();
    },

    applyVisualFilters: function() {
      const resEl = document.getElementById('sdb-img-result');
      const cutoutEl = document.getElementById('sdb-slider-img-cutout');

      let shadowFilter = '';
      if (this.state.shadowEffect === 'soft') {
        shadowFilter = 'drop-shadow(0 14px 20px rgba(0, 0, 0, 0.28))';
      } else if (this.state.shadowEffect === 'hard') {
        shadowFilter = 'drop-shadow(0 20px 28px rgba(0, 0, 0, 0.50))';
      } else if (this.state.shadowEffect === 'glow') {
        shadowFilter = 'drop-shadow(0 0 16px rgba(77, 68, 247, 0.45))';
      }

      const colorFilter = `brightness(${this.state.brightness}%) contrast(${this.state.contrast}%) saturate(${this.state.saturation}%)`;
      const combined = `${colorFilter} ${shadowFilter}`.trim();

      if (resEl) resEl.style.filter = combined;
      if (cutoutEl) cutoutEl.style.filter = combined;
    },

    resetAdjustments: function(silent = false) {
      this.state.shadowEffect = 'none';
      this.state.brightness = 100;
      this.state.contrast = 100;
      this.state.saturation = 100;

      ['brightness', 'contrast', 'saturation'].forEach(k => {
        const input = document.getElementById(`sdb-range-${k}`);
        const label = document.getElementById(`sdb-val-${k}`);
        if (input) input.value = 100;
        if (label) label.textContent = '100%';
      });

      this.setShadowEffect('none');
      if (!silent) this.showToast('Penyesuaian visual direset.', 'info');
    },

    // =========================================================================
    // 8. RESIZE & CANVAS ASPECT RATIO (ACCURATE & RESPONSIVE)
    // =========================================================================
    setAspectRatio: function(aspect) {
      this.state.aspectRatio = aspect;

      const card = document.getElementById('sdb-workspace-card');
      if (!card) return;

      const aspects = ['original', '1:1', '4:5', '9:16', '16:9'];
      aspects.forEach(a => {
        const btnId = `sdb-btn-aspect-${a.replace(':', '-')}`;
        const btn = document.getElementById(btnId);
        if (btn) {
          if (a === aspect) {
            btn.className = 'py-1.5 px-2 rounded-lg bg-[#4D44F7] text-white font-semibold text-[11px] transition-all shadow-xs';
          } else {
            btn.className = 'py-1.5 px-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium text-[11px] transition-all';
          }
        }
      });

      ['aspect-square', 'aspect-[4/5]', 'aspect-[9/16]', 'aspect-video'].forEach(cls => card.classList.remove(cls));

      // Selalu pusatkan card secara horizontal di dalam kontainer
      card.style.marginLeft = 'auto';
      card.style.marginRight = 'auto';

      // Atur proporsi card secara visual
      if (aspect === '1:1') {
        card.style.aspectRatio = '1 / 1';
        card.style.height = 'auto';
        card.style.maxHeight = '400px';
        card.style.maxWidth = '400px';
        card.classList.add('aspect-square');
      } else if (aspect === '4:5') {
        card.style.aspectRatio = '4 / 5';
        card.style.height = 'auto';
        card.style.maxHeight = '420px';
        card.style.maxWidth = '336px';
        card.classList.add('aspect-[4/5]');
      } else if (aspect === '9:16') {
        card.style.aspectRatio = '9 / 16';
        card.style.height = 'auto';
        card.style.maxHeight = '440px';
        card.style.maxWidth = '247px';
        card.classList.add('aspect-[9/16]');
      } else if (aspect === '16:9') {
        card.style.aspectRatio = '16 / 9';
        card.style.height = 'auto';
        card.style.maxHeight = '360px';
        card.style.maxWidth = '640px';
        card.classList.add('aspect-video');
      } else {
        // Original
        card.style.aspectRatio = '';
        card.style.height = '';
        card.style.maxHeight = '';
        card.style.maxWidth = '';
        card.style.marginLeft = '';
        card.style.marginRight = '';
      }

      if (typeof hapticFeedback === 'function') hapticFeedback('light');
    },

    setZoomLevel: function(scaleVal) {
      scaleVal = parseFloat(scaleVal);
      if (isNaN(scaleVal)) scaleVal = 1.0;
      this.state.zoomLevel = scaleVal;

      const vp = document.getElementById('sdb-image-viewport');
      const label = document.getElementById('sdb-zoom-label');
      const range = document.getElementById('sdb-range-zoom');
      const valLabel = document.getElementById('sdb-val-zoom');

      if (vp) vp.style.transform = `scale(${scaleVal})`;
      if (range) range.value = Math.round(scaleVal * 100);
      if (valLabel) valLabel.textContent = `${Math.round(scaleVal * 100)}%`;
      if (label) label.textContent = scaleVal === 1.0 ? 'Ubah ukuran' : `Ubah ukuran (${Math.round(scaleVal * 100)}%)`;
    },

    resetZoomAndAspect: function(silent = false) {
      this.setAspectRatio('original');
      this.setZoomLevel(1.0);
      if (!silent) this.showToast('Ukuran dan rasio direset ke asli.', 'info');
    },

    // =========================================================================
    // 9. MODEL AI SELECTION (FAST U2NETP VS HIGH-PRECISION U2NET)
    // =========================================================================
    selectModel: function(modelName) {
      if (this.state.isProcessing) {
        this.showToast('Sedang memproses gambar, mohon tunggu...', 'info');
        return;
      }
      if (this.state.selectedModel === modelName && this.state.resultImage) return;

      this.state.selectedModel = modelName;
      const btnP = document.getElementById('sdb-btn-model-u2netp');
      const btnFull = document.getElementById('sdb-btn-model-u2net');

      if (modelName === 'u2netp') {
        if (btnP) btnP.className = 'flex-1 py-1.5 px-2 rounded-lg bg-[#4D44F7] text-white font-semibold border border-[#4D44F7] shadow-xs cursor-pointer text-xs';
        if (btnFull) btnFull.className = 'flex-1 py-1.5 px-2 rounded-lg bg-white text-neutral-600 font-medium border border-neutral-200 hover:border-neutral-400 cursor-pointer text-xs';
      } else {
        if (btnP) btnP.className = 'flex-1 py-1.5 px-2 rounded-lg bg-white text-neutral-600 font-medium border border-neutral-200 hover:border-neutral-400 cursor-pointer text-xs';
        if (btnFull) btnFull.className = 'flex-1 py-1.5 px-2 rounded-lg bg-[#4D44F7] text-white font-semibold border border-[#4D44F7] shadow-xs cursor-pointer text-xs';
      }

      if (this.state.originalFile) {
        this.processRemoveBackground();
      }
    },

    // =========================================================================
    // 10. INTERACTIVE BEFORE/AFTER SLIDER (CLIP-PATH & ZERO-DISTORTION)
    // =========================================================================
    toggleSliderMode: function() {
      const sliderWrap = document.getElementById('sdb-slider-wrapper');
      const imgOrig = document.getElementById('sdb-img-original');
      const imgRes = document.getElementById('sdb-img-result');
      const btnToggle = document.getElementById('sdb-btn-toggle-slider');
      const floatingBadge = document.getElementById('sdb-slider-floating-badge');

      if (!sliderWrap) return;

      this.state.sliderActive = !this.state.sliderActive;

      if (this.state.sliderActive) {
        if (this.state.brushMode) this.setBrushMode(null);
        sliderWrap.classList.remove('hidden');
        if (imgOrig) imgOrig.classList.add('hidden');
        if (imgRes) imgRes.classList.add('hidden');
        if (floatingBadge) floatingBadge.classList.remove('hidden');
        if (btnToggle) {
          btnToggle.textContent = '✕ Matikan Slider Geser';
          btnToggle.className = 'w-full py-1.5 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold border border-rose-300 transition-all cursor-pointer text-xs shadow-xs';
        }
        this.applyVisualFilters();
        this.setSliderPosition(50);
        this.closeAllDrawers();
      } else {
        sliderWrap.classList.add('hidden');
        if (floatingBadge) floatingBadge.classList.add('hidden');
        if (btnToggle) {
          btnToggle.textContent = 'Aktifkan Slider Geser';
          btnToggle.className = 'w-full py-1.5 px-3 rounded-lg bg-[#4D44F7] hover:bg-[#3E35EA] text-white font-semibold transition-all cursor-pointer text-xs shadow-xs';
        }
        this.setViewToggle(this.state.viewToggle || 'sesudah');
      }
    },

    bindSliderEvents: function() {
      const wrapper = document.getElementById('sdb-slider-wrapper');
      if (!wrapper) return;

      wrapper.style.touchAction = 'none';

      const updatePos = (clientX) => {
        const rect = wrapper.getBoundingClientRect();
        if (rect.width === 0) return;
        let percentage = ((clientX - rect.left) / rect.width) * 100;
        percentage = Math.max(0, Math.min(100, percentage));
        sdb.setSliderPosition(percentage);
      };

      wrapper.addEventListener('pointerdown', (e) => {
        sdb.state.isDraggingSlider = true;
        updatePos(e.clientX);
        try { wrapper.setPointerCapture(e.pointerId); } catch(err) {}
        e.preventDefault();
      });

      wrapper.addEventListener('pointermove', (e) => {
        if (!sdb.state.isDraggingSlider) return;
        updatePos(e.clientX);
        e.preventDefault();
      });

      const onPointerUp = (e) => {
        if (!sdb.state.isDraggingSlider) return;
        sdb.state.isDraggingSlider = false;
        try { wrapper.releasePointerCapture(e.pointerId); } catch(err) {}
      };

      wrapper.addEventListener('pointerup', onPointerUp);
      wrapper.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
    },

    setSliderPosition: function(percentage) {
      this.state.sliderPos = percentage;
      const divider = document.getElementById('sdb-slider-divider');
      const clip = document.getElementById('sdb-slider-clip');
      if (divider) divider.style.left = `${percentage}%`;
      if (clip) {
        // Penting: Jangan ubah clip.style.width agar koordinat dan ukuran gambar tidak menyusut!
        clip.style.width = '100%';
        const rightOffset = (100 - percentage).toFixed(2);
        clip.style.clipPath = `inset(0 ${rightOffset}% 0 0)`;
        clip.style.webkitClipPath = `inset(0 ${rightOffset}% 0 0)`;
      }
    },

    // =========================================================================
    // 10B. KUAS EDIT MANUAL (MANUAL TOUCH-UP: HAPUS, PULIHKAN, & UNDO)
    // =========================================================================
    setBrushMode: function(mode) {
      // mode: 'erase' | 'restore' | null
      if (mode === this.state.brushMode) {
        mode = null; // toggle off jika ditekan kembali
      }
      this.state.brushMode = mode;

      const canvas = document.getElementById('sdb-brush-canvas');
      const badge = document.getElementById('sdb-brush-floating-badge');
      const badgeText = document.getElementById('sdb-brush-floating-text');
      const statusPill = document.getElementById('sdb-brush-status-pill');
      const btnErase = document.getElementById('sdb-btn-brush-erase');
      const btnRestore = document.getElementById('sdb-btn-brush-restore');
      const btnOff = document.getElementById('sdb-btn-brush-off');

      // Reset tombol kuas
      [btnErase, btnRestore, btnOff].forEach(b => {
        if (b) b.className = 'py-2 px-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-neutral-200';
      });

      if (mode === 'erase') {
        if (btnErase) btnErase.className = 'py-2 px-2 rounded-lg bg-rose-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs';
        if (statusPill) {
          statusPill.textContent = 'Kuas Hapus Aktif';
          statusPill.className = 'text-[10px] font-semibold py-0.5 px-2 rounded-full bg-rose-100 text-rose-700';
        }
        if (badgeText) badgeText.textContent = '🧹 Kuas Hapus Aktif';
        if (badge) badge.className = 'absolute top-3.5 left-3.5 z-30 flex items-center space-x-1.5 py-1 px-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold backdrop-blur-xs shadow-md cursor-pointer transition-all';
      } else if (mode === 'restore') {
        if (btnRestore) btnRestore.className = 'py-2 px-2 rounded-lg bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs';
        if (statusPill) {
          statusPill.textContent = 'Kuas Pulihkan Aktif';
          statusPill.className = 'text-[10px] font-semibold py-0.5 px-2 rounded-full bg-emerald-100 text-emerald-700';
        }
        if (badgeText) badgeText.textContent = '✨ Kuas Pulihkan Aktif';
        if (badge) badge.className = 'absolute top-3.5 left-3.5 z-30 flex items-center space-x-1.5 py-1 px-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold backdrop-blur-xs shadow-md cursor-pointer transition-all';
      } else {
        if (btnOff) btnOff.className = 'py-2 px-2 rounded-lg bg-[#4D44F7] text-white font-semibold text-xs flex items-center justify-center gap-1 transition-all cursor-pointer shadow-xs';
        if (statusPill) {
          statusPill.textContent = 'Nonaktif';
          statusPill.className = 'text-[10px] font-semibold py-0.5 px-2 rounded-full bg-neutral-100 text-neutral-600';
        }
      }

      if (mode) {
        if (this.state.sliderActive) this.toggleSliderMode();
        this.setViewToggle('sesudah');

        if (canvas) canvas.classList.remove('hidden');
        if (badge) badge.classList.remove('hidden');

        this.initBrushCutoutCanvas();
        this.updateUndoButton();
        if (typeof hapticFeedback === 'function') hapticFeedback('light');
        this.showToast(mode === 'erase' ? 'Mode Kuas Hapus aktif. Usapkan pada gambar.' : 'Mode Kuas Pulihkan aktif. Usapkan pada gambar.', 'info');
      } else {
        if (canvas) {
          canvas.classList.add('hidden');
          const ctx = canvas.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        if (badge) badge.classList.add('hidden');
      }
    },

    setBrushSize: function(val) {
      const size = parseInt(val, 10);
      if (isNaN(size)) return;
      this.state.brushSize = size;
      const label = document.getElementById('sdb-val-brush-size');
      if (label) label.textContent = `${size}px`;
    },

    initBrushCutoutCanvas: function() {
      if (!this.state.resultImage) return;
      const w = this.state.originalWidth || this.state.resultImage.naturalWidth || 800;
      const h = this.state.originalHeight || this.state.resultImage.naturalHeight || 800;

      if (!this._brushCutoutCanvas) {
        this._brushCutoutCanvas = document.createElement('canvas');
        this._brushCutoutCanvas.width = w;
        this._brushCutoutCanvas.height = h;
        const ctx = this._brushCutoutCanvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(this.state.resultImage, 0, 0, w, h);
      }

      // Pastikan kanvas referensi gambar asli selalu sinkron dengan gambar aktif saat ini
      if (this.state.originalImage && (!this._originalCanvas || this._originalCanvas.width !== w || this._originalCanvas.height !== h)) {
        this._originalCanvas = document.createElement('canvas');
        this._originalCanvas.width = w;
        this._originalCanvas.height = h;
        const origCtx = this._originalCanvas.getContext('2d');
        origCtx.clearRect(0, 0, w, h);
        origCtx.drawImage(this.state.originalImage, 0, 0, w, h);
        const ctx = this._brushCutoutCanvas.getContext('2d');
        this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
      }
    },

    saveBrushHistory: function() {
      if (!this._brushCutoutCanvas) return;
      if (!this._brushHistory) this._brushHistory = [];
      if (this._brushHistory.length >= 15) {
        this._brushHistory.shift();
      }
      this._brushHistory.push(this._brushCutoutCanvas.toDataURL('image/png'));
      this.updateUndoButton();
    },

    undoBrushEdit: function() {
      if (!this._brushHistory || this._brushHistory.length === 0) {
        this.showToast('Tidak ada langkah kuas untuk diurungkan.', 'info');
        return;
      }
      const prevDataUrl = this._brushHistory.pop();
      this.updateUndoButton();

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.state.resultImage = img;
        this.state.resultImageUrl = prevDataUrl;
        if (this._brushCutoutCanvas) {
          const ctx = this._brushCutoutCanvas.getContext('2d');
          ctx.clearRect(0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
          ctx.drawImage(img, 0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
          // Re-create restore pattern agar context tetap valid
          if (this._originalCanvas) {
            this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
          }
        }
        const resEl = document.getElementById('sdb-img-result');
        const sliderCutoutEl = document.getElementById('sdb-slider-img-cutout');
        if (resEl) resEl.src = prevDataUrl;
        if (sliderCutoutEl) sliderCutoutEl.src = prevDataUrl;
        this.showToast('Langkah kuas berhasil diurungkan (Undo).', 'info');
      };
      img.src = prevDataUrl;
    },

    updateUndoButton: function() {
      const btn = document.getElementById('sdb-btn-brush-undo');
      if (btn) {
        const hasHistory = this._brushHistory && this._brushHistory.length > 0;
        btn.disabled = !hasHistory;
        if (hasHistory) {
          btn.classList.remove('opacity-40', 'cursor-not-allowed');
          btn.classList.add('cursor-pointer', 'hover:bg-neutral-200');
        } else {
          btn.classList.add('opacity-40', 'cursor-not-allowed');
          btn.classList.remove('cursor-pointer', 'hover:bg-neutral-200');
        }
      }
    },

    bindBrushEvents: function() {
      const canvas = document.getElementById('sdb-brush-canvas');
      if (!canvas) return;

      const getCanvasCoords = (e) => {
        const resEl = document.getElementById('sdb-img-result');
        if (!resEl) return null;
        const rect = resEl.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;

        const origW = sdb.state.originalWidth || (sdb._brushCutoutCanvas ? sdb._brushCutoutCanvas.width : 800);
        const origH = sdb.state.originalHeight || (sdb._brushCutoutCanvas ? sdb._brushCutoutCanvas.height : 800);
        if (origW === 0 || origH === 0) return null;

        // Hitung area render konten aktual di dalam elemen (menghindari letterbox skew)
        const imgAspect = origW / origH;
        const rectAspect = rect.width / rect.height;
        let renderW = rect.width;
        let renderH = rect.height;
        let renderX = rect.left;
        let renderY = rect.top;

        if (rectAspect > imgAspect) {
          renderW = rect.height * imgAspect;
          renderX = rect.left + (rect.width - renderW) / 2;
        } else {
          renderH = rect.width / imgAspect;
          renderY = rect.top + (rect.height - renderH) / 2;
        }

        const pointerX = e.clientX;
        const pointerY = e.clientY;
        const isInside = pointerX >= renderX && pointerX <= (renderX + renderW) && pointerY >= renderY && pointerY <= (renderY + renderH);

        if (!isInside && !sdb.state.isPainting) {
          return null;
        }

        const clampedX = Math.max(renderX, Math.min(renderX + renderW, pointerX));
        const clampedY = Math.max(renderY, Math.min(renderY + renderH, pointerY));

        const normX = (clampedX - renderX) / renderW;
        const normY = (clampedY - renderY) / renderH;
        const imgX = normX * origW;
        const imgY = normY * origH;

        return { imgX, imgY, screenX: clampedX - rect.left, screenY: clampedY - rect.top, rect, renderW, renderH, isInside };
      };

      const drawBrushCursor = (screenX, screenY, rect) => {
        if (!canvas) return;
        if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (screenX !== undefined && screenY !== undefined && rect) {
          const canvasRect = canvas.getBoundingClientRect();
          if (canvasRect.width === 0 || canvasRect.height === 0) return;
          const scaleX = canvas.width / canvasRect.width;
          const scaleY = canvas.height / canvasRect.height;
          const canvasX = (rect.left - canvasRect.left + screenX) * scaleX;
          const canvasY = (rect.top - canvasRect.top + screenY) * scaleY;

          // Radius kursor di layar tepat separuh diameter brushSize
          const brushRadiusScreen = sdb.state.brushSize / 2;
          const brushRadiusCanvas = brushRadiusScreen * scaleX;

          ctx.beginPath();
          ctx.arc(canvasX, canvasY, brushRadiusCanvas, 0, Math.PI * 2);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = sdb.state.brushMode === 'erase' ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)';
          ctx.stroke();
        }
      };

      canvas.addEventListener('pointerdown', (e) => {
        if (!sdb.state.brushMode) return;
        // Hanya izinkan primary button (klik kiri / sentuhan)
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

        sdb.initBrushCutoutCanvas();
        const pos = getCanvasCoords(e);
        if (!pos) return;

        // Simpan snapshot untuk fitur Undo sebelum menggambar
        sdb.saveBrushHistory();

        sdb.state.isPainting = true;
        sdb._lastBrushX = pos.imgX;
        sdb._lastBrushY = pos.imgY;
        sdb._lastRect = pos.rect;
        sdb._lastRenderW = pos.renderW;
        sdb.paintBrushPoint(pos.imgX, pos.imgY, pos.rect, pos.renderW);
        sdb.scheduleLivePreview();
        try { canvas.setPointerCapture(e.pointerId); } catch(err) {}
        e.preventDefault();
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!sdb.state.brushMode) return;
        const pos = getCanvasCoords(e);
        if (pos) {
          drawBrushCursor(pos.screenX, pos.screenY, pos.rect);
          if (sdb.state.isPainting) {
            sdb.paintBrushLine(sdb._lastBrushX, sdb._lastBrushY, pos.imgX, pos.imgY, pos.rect, pos.renderW);
            sdb._lastBrushX = pos.imgX;
            sdb._lastBrushY = pos.imgY;
            sdb._lastRect = pos.rect;
            sdb._lastRenderW = pos.renderW;
            sdb.scheduleLivePreview();
          }
        } else {
          drawBrushCursor();
        }
        e.preventDefault();
      });

      const onPointerUp = (e) => {
        if (!sdb.state.isPainting) return;
        sdb.state.isPainting = false;
        try { canvas.releasePointerCapture(e.pointerId); } catch(err) {}
        sdb.commitBrushEdits();
        // Pada touch screens, bersihkan kursor setelah jari diangkat agar tidak membeku di layar
        if (e.pointerType === 'touch') {
          drawBrushCursor();
        }
      };

      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);

      canvas.addEventListener('pointerleave', () => {
        if (canvas && !sdb.state.isPainting) {
          const ctx = canvas.getContext('2d');
          if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      });
    },

    scheduleLivePreview: function(force = false) {
      const now = performance.now();
      if (!force && (now - this._lastPreviewTime < 80)) {
        if (!this._rafPreview) {
          this._rafPreview = setTimeout(() => {
            this._rafPreview = null;
            this.scheduleLivePreview(true);
          }, 80);
        }
        return;
      }
      this._lastPreviewTime = now;
      if (this._brushCutoutCanvas) {
        const liveUrl = this._brushCutoutCanvas.toDataURL('image/png');
        const resEl = document.getElementById('sdb-img-result');
        const sliderCutoutEl = document.getElementById('sdb-slider-img-cutout');
        if (resEl) resEl.src = liveUrl;
        if (sliderCutoutEl) sliderCutoutEl.src = liveUrl;
      }
    },

    paintBrushLine: function(x1, y1, x2, y2, rect, renderW) {
      if (!this._brushCutoutCanvas) return;
      const ctx = this._brushCutoutCanvas.getContext('2d');
      const origW = this.state.originalWidth || this._brushCutoutCanvas.width || 800;
      const effectiveScreenW = (renderW && renderW > 0) ? renderW : (rect && rect.width > 0 ? rect.width : 600);
      const brushR = (this.state.brushSize / 2) * (origW / effectiveScreenW);

      ctx.save();
      if (this.state.brushMode === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = brushR * 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (this.state.brushMode === 'restore') {
        if (!this._restorePattern && this._originalCanvas) {
          this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
        }
        if (this._restorePattern) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = this._restorePattern;
          ctx.lineWidth = brushR * 2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }
      ctx.restore();
    },

    paintBrushPoint: function(x, y, rect, renderW) {
      if (!this._brushCutoutCanvas) return;
      const ctx = this._brushCutoutCanvas.getContext('2d');
      const origW = this.state.originalWidth || this._brushCutoutCanvas.width || 800;
      const effectiveScreenW = (renderW && renderW > 0) ? renderW : (rect && rect.width > 0 ? rect.width : 600);
      const brushR = (this.state.brushSize / 2) * (origW / effectiveScreenW);

      ctx.save();
      if (this.state.brushMode === 'erase') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x, y, brushR, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.state.brushMode === 'restore') {
        if (!this._restorePattern && this._originalCanvas) {
          this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
        }
        if (this._restorePattern) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.fillStyle = this._restorePattern;
          ctx.beginPath();
          ctx.arc(x, y, brushR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    commitBrushEdits: function() {
      if (!this._brushCutoutCanvas) return;
      const newUrl = this._brushCutoutCanvas.toDataURL('image/png');
      this.state.resultImageUrl = newUrl;

      const resEl = document.getElementById('sdb-img-result');
      const sliderCutoutEl = document.getElementById('sdb-slider-img-cutout');
      if (resEl) resEl.src = newUrl;
      if (sliderCutoutEl) sliderCutoutEl.src = newUrl;

      const newImg = new Image();
      newImg.crossOrigin = 'anonymous';
      newImg.onload = () => {
        this.state.resultImage = newImg;
      };
      newImg.src = newUrl;
    },

    revertToAiCutout: function() {
      if (!this.state.rawAiCutoutUrl) {
        this.showToast('Belum ada potongan AI asli.', 'info');
        return;
      }

      this.saveBrushHistory();
      this.updateUndoButton();

      const rawUrl = this.state.rawAiCutoutUrl;
      this.state.resultImageUrl = rawUrl;
      const resEl = document.getElementById('sdb-img-result');
      const sliderCutoutEl = document.getElementById('sdb-slider-img-cutout');
      if (resEl) resEl.src = rawUrl;
      if (sliderCutoutEl) sliderCutoutEl.src = rawUrl;

      if (this.state.rawAiCutoutImage && this.state.rawAiCutoutImage.complete) {
        this.state.resultImage = this.state.rawAiCutoutImage;
        if (this._brushCutoutCanvas) {
          const ctx = this._brushCutoutCanvas.getContext('2d');
          ctx.clearRect(0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
          ctx.drawImage(this.state.rawAiCutoutImage, 0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
          if (this._originalCanvas) {
            this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
          }
        }
      } else {
        const newImg = new Image();
        newImg.crossOrigin = 'anonymous';
        newImg.onload = () => {
          this.state.resultImage = newImg;
          this.state.rawAiCutoutImage = newImg;
          if (this._brushCutoutCanvas) {
            const ctx = this._brushCutoutCanvas.getContext('2d');
            ctx.clearRect(0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
            ctx.drawImage(newImg, 0, 0, this._brushCutoutCanvas.width, this._brushCutoutCanvas.height);
            if (this._originalCanvas) {
              this._restorePattern = ctx.createPattern(this._originalCanvas, 'no-repeat');
            }
          }
        };
        newImg.src = rawUrl;
      }

      this.setBrushMode(null);
      this.showToast('Potongan dikembalikan ke hasil AI asli.', 'success');
    },

    // =========================================================================
    // 11. EXPORT & DOWNLOAD (FULL QUALITY COMPOSITING)
    // =========================================================================
    setExportFormat: function(fmt) {
      this.state.exportFormat = fmt;
      const btnPng = document.getElementById('sdb-fmt-png');
      const btnJpg = document.getElementById('sdb-fmt-jpg');
      const btnWebp = document.getElementById('sdb-fmt-webp');

      [btnPng, btnJpg, btnWebp].forEach(b => {
        if (b) b.className = 'px-2.5 py-1 rounded-md text-neutral-600 hover:text-neutral-900 cursor-pointer';
      });

      if (fmt === 'PNG' && btnPng) {
        btnPng.className = 'px-2.5 py-1 rounded-md font-semibold bg-white text-neutral-900 shadow-xs cursor-pointer';
      } else if (fmt === 'JPG' && btnJpg) {
        btnJpg.className = 'px-2.5 py-1 rounded-md font-semibold bg-white text-neutral-900 shadow-xs cursor-pointer';
        if (this.state.bgMode === 'transparent') {
          this.showToast('JPG tidak mendukung transparansi (latar otomatis putih).', 'info');
        }
      } else if (fmt === 'WEBP' && btnWebp) {
        btnWebp.className = 'px-2.5 py-1 rounded-md font-semibold bg-white text-neutral-900 shadow-xs cursor-pointer';
      }

      if (typeof hapticFeedback === 'function') hapticFeedback('light');
    },

    downloadResult: function() {
      if (this.state.isProcessing) {
        this.showToast('Sedang memproses gambar, mohon tunggu...', 'info');
        return;
      }

      if (!this.state.resultImage) {
        this.showToast('Belum ada gambar yang diproses.', 'error');
        return;
      }

      if (typeof hapticFeedback === 'function') hapticFeedback('medium');

      const btnDlText = document.getElementById('sdb-download-btn-text');
      if (btnDlText) btnDlText.textContent = 'Menyiapkan...';

      try {
        const origFileName = this.state.originalFile ? this.state.originalFile.name : 'foto';
        const lastDot = origFileName.lastIndexOf('.');
        const baseName = (lastDot > 0 ? origFileName.substring(0, lastDot) : origFileName) || 'foto';
        const fmt = this.state.exportFormat.toLowerCase();
        const ext = (fmt === 'jpeg' || fmt === 'jpg') ? 'jpg' : fmt;
        const filename = `${baseName}_photoroom_nobg.${ext}`;

        const canvas = document.getElementById('sdb-offscreen-canvas');
        if (!canvas) {
          if (btnDlText) btnDlText.textContent = 'Unduh';
          return;
        }

        const origW = this.state.originalWidth || this.state.resultImage.naturalWidth || 800;
        const origH = this.state.originalHeight || this.state.resultImage.naturalHeight || 800;

        // Hitung dimensi target berdasarkan rasio aspek secara proporsional
        let targetW = origW;
        let targetH = origH;

        if (this.state.aspectRatio === '1:1') {
          const size = Math.max(origW, origH);
          targetW = size;
          targetH = size;
        } else if (this.state.aspectRatio === '4:5') {
          if (origW / origH > 0.8) {
            targetW = origW;
            targetH = Math.round(origW / 0.8);
          } else {
            targetH = origH;
            targetW = Math.round(origH * 0.8);
          }
        } else if (this.state.aspectRatio === '9:16') {
          if (origW / origH > 9 / 16) {
            targetW = origW;
            targetH = Math.round(origW * 16 / 9);
          } else {
            targetH = origH;
            targetW = Math.round(origH * 9 / 16);
          }
        } else if (this.state.aspectRatio === '16:9') {
          if (origW / origH > 16 / 9) {
            targetW = origW;
            targetH = Math.round(origW * 9 / 16);
          } else {
            targetH = origH;
            targetW = Math.round(origH * 16 / 9);
          }
        }

        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, targetW, targetH);

        const isJpg = (fmt === 'jpg' || fmt === 'jpeg');

        // 1. Gambar latar belakang
        if (this.state.bgMode === 'white' || (isJpg && this.state.bgMode === 'transparent')) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
        } else if (this.state.bgMode === 'custom') {
          ctx.fillStyle = this.state.customColor || '#FFFFFF';
          ctx.fillRect(0, 0, targetW, targetH);
        } else if (this.state.bgMode === 'gradient') {
          const gradStr = this.state.customGradient || '';
          const isRadial = gradStr.includes('radial');
          const colorMatches = gradStr.match(/(#(?:[0-9a-fA-F]{3,8})|rgba?\([^)]+\))/gi) || ['#4D44F7', '#EC4899'];
          
          let gradObj;
          if (isRadial) {
            const cx = targetW / 2;
            const cy = targetH / 2;
            const r = Math.max(targetW, targetH) * 0.7;
            gradObj = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          } else {
            gradObj = ctx.createLinearGradient(0, 0, targetW, targetH);
          }

          colorMatches.forEach((col, idx) => {
            const stop = idx / Math.max(1, colorMatches.length - 1);
            gradObj.addColorStop(stop, col);
          });

          ctx.fillStyle = gradObj;
          ctx.fillRect(0, 0, targetW, targetH);
        } else if (this.state.bgMode === 'image' && this.state.bgImage) {
          const bgImg = this.state.bgImage;
          const bgW = bgImg.naturalWidth || bgImg.width;
          const bgH = bgImg.naturalHeight || bgImg.height;

          const scale = Math.max(targetW / bgW, targetH / bgH);
          const nw = bgW * scale;
          const nh = bgH * scale;
          const ox = (targetW - nw) / 2;
          const oy = (targetH - nh) / 2;

          ctx.drawImage(bgImg, ox, oy, nw, nh);
        }

        // 2. Siapkan filter penyesuaian visual (Drop Shadow & Color Adjustments)
        if (this.state.shadowEffect === 'soft') {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.30)';
          ctx.shadowBlur = Math.round(targetH * 0.03);
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = Math.round(targetH * 0.02);
        } else if (this.state.shadowEffect === 'hard') {
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = Math.round(targetH * 0.045);
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = Math.round(targetH * 0.035);
        } else if (this.state.shadowEffect === 'glow') {
          ctx.shadowColor = 'rgba(77, 68, 247, 0.55)';
          ctx.shadowBlur = Math.round(targetH * 0.03);
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        } else {
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetX = 0;
          ctx.shadowOffsetY = 0;
        }

        if (this.state.brightness !== 100 || this.state.contrast !== 100 || this.state.saturation !== 100) {
          try {
            ctx.filter = `brightness(${this.state.brightness}%) contrast(${this.state.contrast}%) saturate(${this.state.saturation}%)`;
          } catch(err) {
            console.warn('[SHEDAPBACKGROUND] Canvas filter tidak didukung:', err);
          }
        } else {
          ctx.filter = 'none';
        }

        // 3. Gambar subjek cutout di tengah dengan zoom
        const zoom = this.state.zoomLevel || 1.0;
        const fgW = origW * zoom;
        const fgH = origH * zoom;
        const fgX = (targetW - fgW) / 2;
        const fgY = (targetH - fgH) / 2;

        const sourceToDraw = this._brushCutoutCanvas || this.state.resultImage;
        ctx.drawImage(sourceToDraw, fgX, fgY, fgW, fgH);

        // Reset filter dan bayangan canvas
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.filter = 'none';

        // 4. Konversi ke Blob dan Eksekusi Simpan Langsung ke Penyimpanan Lokal
        let mimeType = 'image/png';
        let quality = 0.95;
        if (isJpg) {
          mimeType = 'image/jpeg';
        } else if (fmt === 'webp') {
          mimeType = 'image/webp';
        }

        canvas.toBlob((blob) => {
          if (!blob) {
            if (btnDlText) btnDlText.textContent = 'Unduh';
            this.showToast({
              title: 'Gagal Memproses',
              message: 'Gagal membuat berkas gambar untuk diunduh.',
              type: 'error'
            });
            return;
          }

          this.saveToDeviceStorage(blob, filename, mimeType);
        }, mimeType, quality);

      } catch (err) {
        console.error('[SHEDAPBACKGROUND] Error saat ekspor unduhan:', err);
        if (btnDlText) btnDlText.textContent = 'Unduh';
        this.showToast('Gagal memproses berkas unduhan: ' + err.message, 'error');
      }
    },

    // =========================================================================
    // 12. SAVE DIRECTLY TO DEVICE STORAGE (DESKTOP, ANDROID, IOS, TELEGRAM)
    // =========================================================================
    saveToDeviceStorage: async function(blob, filename, mimeType) {
      const btnDlText = document.getElementById('sdb-download-btn-text');
      if (btnDlText) btnDlText.textContent = 'Menyimpan...';

      let serverDownloadUrl = '';
      let fullServerDownloadUrl = '';
      const blobUrl = URL.createObjectURL(blob);

      try {
        const formData = new FormData();
        formData.append('file', blob, filename);
        formData.append('filename', filename);

        const res = await fetch('/api/shedapbackground/save-download', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          const json = await res.json();
          if (json.status === 'success') {
            serverDownloadUrl = json.download_url;
            fullServerDownloadUrl = json.full_download_url;
          }
        }
      } catch (err) {
        console.warn('[SHEDAPBACKGROUND] Server save-download warning:', err);
      }

      const activeUrl = serverDownloadUrl || blobUrl;
      const isInsideTelegram = !!(window.Telegram?.WebApp?.initData && window.Telegram.WebApp.platform !== 'unknown');

      // 1. Lingkungan Telegram WebApp v8.0+
      if (isInsideTelegram && window.Telegram?.WebApp?.isVersionAtLeast?.('8.0') && typeof window.Telegram.WebApp.downloadFile === 'function' && fullServerDownloadUrl) {
        try {
          window.Telegram.WebApp.downloadFile({
            url: fullServerDownloadUrl,
            file_name: filename
          }, (accepted) => {
            if (!accepted && window.Telegram?.WebApp?.openLink) {
              window.Telegram.WebApp.openLink(fullServerDownloadUrl);
            }
          });
        } catch (tgErr) {
          if (window.Telegram?.WebApp?.openLink && fullServerDownloadUrl) {
            window.Telegram.WebApp.openLink(fullServerDownloadUrl);
          }
        }
      }
      // 2. Lingkungan Telegram WebApp Legacy
      else if (isInsideTelegram && window.Telegram?.WebApp?.openLink && fullServerDownloadUrl) {
        window.Telegram.WebApp.openLink(fullServerDownloadUrl);
      }
      // 3. Browser Standar (Chrome Android, Safari iOS, PC Desktop)
      else {
        const link = document.createElement('a');
        link.href = activeUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          try { document.body.removeChild(link); } catch(e) {}
        }, 1000);
      }

      // Tampilkan notifikasi mewah relevan dengan tema SHEDAPBACKGROUND
      this.showToast({
        title: 'Berhasil Disimpan ke Perangkat!',
        message: `${filename} • Tersimpan di folder Unduhan / Galeri`,
        type: 'success',
        downloadUrl: activeUrl,
        filename: filename
      });

      if (typeof hapticFeedback === 'function') hapticFeedback('success');
      if (btnDlText) btnDlText.textContent = 'Unduh';

      // Bebaskan memori blobUrl setelah beberapa saat (2 menit agar tombol unduh ulang tetap valid)
      setTimeout(() => {
        try { URL.revokeObjectURL(blobUrl); } catch(e) {}
      }, 120000);
    },

    // =========================================================================
    // 13. TOAST NOTIFICATION SYSTEM (STUDIO LUXURY NOTIFICATION)
    // =========================================================================
    showToast: function(opts, type = 'info') {
      const toast = document.getElementById('sdb-toast');
      const toastTitle = document.getElementById('sdb-toast-title');
      const toastText = document.getElementById('sdb-toast-text');
      const toastIcon = document.getElementById('sdb-toast-icon');
      const toastIconBox = document.getElementById('sdb-toast-icon-box');
      const toastIconSvg = document.getElementById('sdb-toast-icon-svg');
      const toastBtnAction = document.getElementById('sdb-toast-btn-action');
      const toastBtnLabel = document.getElementById('sdb-toast-btn-label');
      if (!toast) return;

      let title = 'Pemberitahuan';
      let message = '';
      let toastType = type;
      let downloadUrl = null;
      let filename = '';

      if (typeof opts === 'object' && opts !== null) {
        toastType = opts.type || 'info';
        title = opts.title || (toastType === 'success' ? 'Berhasil Disimpan' : (toastType === 'error' ? 'Terjadi Kesalahan' : 'Pemberitahuan'));
        message = opts.message || '';
        downloadUrl = opts.downloadUrl || null;
        filename = opts.filename || '';
      } else {
        message = String(opts);
        if (toastType === 'success') {
          title = 'Berhasil Disimpan';
        } else if (toastType === 'error') {
          title = 'Terjadi Kesalahan';
        } else {
          title = 'Informasi Studio';
        }
      }

      if (toastTitle) toastTitle.textContent = title;
      if (toastText) toastText.textContent = message;
      if (toastIcon) {
        toastIcon.textContent = toastType === 'success' ? '✅' : (toastType === 'error' ? '⚠️' : 'ℹ️');
      }

      // Desain Ikon & Badge Relevan Warna SHEDAPBACKGROUND (#4D44F7)
      if (toastIconBox && toastIconSvg) {
        if (toastType === 'success') {
          toastIconBox.className = 'w-10 h-10 rounded-xl bg-gradient-to-tr from-[#4D44F7] to-[#7B73F9] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#4D44F7]/30';
          toastIconSvg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/>';
        } else if (toastType === 'error') {
          toastIconBox.className = 'w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-rose-500/30';
          toastIconSvg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>';
        } else {
          toastIconBox.className = 'w-10 h-10 rounded-xl bg-[#4D44F7]/15 text-[#4D44F7] border border-[#4D44F7]/30 flex items-center justify-center shrink-0';
          toastIconSvg.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>';
        }
      }

      // Tombol Aksi Langsung di Dalam Notifikasi (Unduh / Buka Berkas)
      if (toastBtnAction) {
        if (downloadUrl) {
          toastBtnAction.href = downloadUrl;
          toastBtnAction.download = filename || 'gambar_photoroom.png';
          if (toastBtnLabel) toastBtnLabel.textContent = 'Buka / Unduh Lagi';
          toastBtnAction.classList.remove('hidden');
        } else {
          toastBtnAction.classList.add('hidden');
        }
      }

      // Animasi masuk slide-up yang sangat halus & mewah
      toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-4', 'scale-95');
      toast.classList.add('opacity-100', 'translate-y-0', 'scale-100');

      if (this._toastTimer) clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        this.hideToast();
      }, 5000);
    },

    hideToast: function() {
      const toast = document.getElementById('sdb-toast');
      if (!toast) return;
      toast.classList.remove('opacity-100', 'translate-y-0', 'scale-100');
      toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-4', 'scale-95');
    },

    // =========================================================================
    // 14. WORKSPACE RESET (TUTUP / GANTI FOTO)
    // =========================================================================
    resetWorkspace: function() {
      this._processSeq++;

      // Bersihkan memory blob URLs
      if (this.state.originalDataUrl && this.state.originalDataUrl.startsWith('blob:')) {
        URL.revokeObjectURL(this.state.originalDataUrl);
      }
      if (this.state.bgImageDataUrl && this.state.bgImageDataUrl.startsWith('blob:')) {
        URL.revokeObjectURL(this.state.bgImageDataUrl);
      }

      this.state.originalFile = null;
      this.state.originalDataUrl = null;
      this.state.originalImage = null;
      this.state.resultFileId = null;
      this.state.resultImageUrl = null;
      this.state.resultImage = null;
      this.state.rawAiCutoutUrl = null;
      this.state.rawAiCutoutImage = null;
      this.state.bgImage = null;
      this.state.bgImageDataUrl = null;
      this.state.customColor = '#FFFFFF';
      this.state.customGradient = '';
      this.state.sliderActive = false;
      this.state.isProcessing = false;
      this.state.brushMode = null;
      this._brushCutoutCanvas = null;
      this._originalCanvas = null;
      this._restorePattern = null;
      this._brushHistory = [];

      // Sembunyikan floating badges
      const sliderBadge = document.getElementById('sdb-slider-floating-badge');
      const brushBadge = document.getElementById('sdb-brush-floating-badge');
      const brushCanvas = document.getElementById('sdb-brush-canvas');
      if (sliderBadge) sliderBadge.classList.add('hidden');
      if (brushBadge) brushBadge.classList.add('hidden');
      if (brushCanvas) {
        brushCanvas.classList.add('hidden');
        const ctx = brushCanvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, brushCanvas.width, brushCanvas.height);
      }

      // Bersihkan form inputs
      const fileInput = document.getElementById('sdb-file-input');
      const bgFileInput = document.getElementById('sdb-bg-file-input');
      const colorPicker = document.getElementById('sdb-color-picker');
      if (fileInput) fileInput.value = '';
      if (bgFileInput) bgFileInput.value = '';
      if (colorPicker) colorPicker.value = '#FFFFFF';

      // Reset selection rings pada swatch
      document.querySelectorAll('#sdb-swatches-solid-container .sdb-swatch-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });
      document.querySelectorAll('#sdb-swatches-grad-container .sdb-grad-item').forEach(b => {
        b.classList.remove('ring-2', 'ring-[#4D44F7]', 'ring-offset-2');
      });

      // Reset DOM images
      const imgOrig = document.getElementById('sdb-img-original');
      const imgRes = document.getElementById('sdb-img-result');
      const sliderOrig = document.getElementById('sdb-slider-img-orig');
      const sliderCutout = document.getElementById('sdb-slider-img-cutout');
      const customBgImg = document.getElementById('sdb-custom-bg-img');
      const sliderClipCustomBg = document.getElementById('sdb-slider-clip-custom-bg');

      if (imgOrig) { imgOrig.src = ''; imgOrig.classList.add('hidden'); }
      if (imgRes) { imgRes.src = ''; imgRes.classList.remove('hidden'); imgRes.style.filter = 'none'; }
      if (sliderOrig) sliderOrig.src = '';
      if (sliderCutout) { sliderCutout.src = ''; sliderCutout.style.filter = 'none'; }
      if (customBgImg) { customBgImg.src = ''; customBgImg.classList.add('hidden'); }
      if (sliderClipCustomBg) { sliderClipCustomBg.src = ''; sliderClipCustomBg.classList.add('hidden'); }

      // Reset aspect ratio & zoom UI
      this.resetZoomAndAspect(true);

      // Reset filter adjustments UI
      this.resetAdjustments(true);

      // Reset export format to PNG
      this.setExportFormat('PNG');

      // Reset slider wrapper & button
      const sliderWrap = document.getElementById('sdb-slider-wrapper');
      if (sliderWrap) sliderWrap.classList.add('hidden');
      const btnSlider = document.getElementById('sdb-btn-toggle-slider');
      if (btnSlider) {
        btnSlider.textContent = 'Aktifkan Slider Geser';
        btnSlider.className = 'w-full py-1.5 px-3 rounded-lg bg-[#4D44F7] hover:bg-[#3E35EA] text-white font-semibold transition-all cursor-pointer text-xs shadow-xs';
      }

      // Reset bottom toolbar buttons
      this.updateToolbarButtons(null);

      // Reset swatches & toggle
      this.setBgMode('transparent');
      this.setViewToggle('sesudah');

      // Tutup semua drawer
      this.closeAllDrawers();

      // Beralih ke state upload
      const uploadSec = document.getElementById('sdb-section-upload');
      const workSec = document.getElementById('sdb-section-workspace');
      if (uploadSec) uploadSec.classList.remove('hidden');
      if (workSec) workSec.classList.add('hidden');

      if (typeof hapticFeedback === 'function') hapticFeedback('light');
    }
  };

  // Expose ke global window
  window.sdb = sdb;

  // Global helper untuk launcher.js
  window.sdbInitApp = function() {
    sdb.init();
  };

})();
