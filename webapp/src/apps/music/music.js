
    // ==================== 2. SPOTIFY SVGS & AUDIO STATE ====================
    const SPOTIFY_PLAY_SVG = `<svg class="w-7 h-7 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>`;
    const SPOTIFY_PAUSE_SVG = `<svg class="w-7 h-7 fill-black" viewBox="0 0 24 24"><path d="M5.7 3a.7.7 0 00-.7.7v16.6a.7.7 0 00.7.7h2.6a.7.7 0 00.7-.7V3.7a.7.7 0 00-.7-.7H5.7zm10 0a.7.7 0 00-.7.7v16.6a.7.7 0 00.7.7h2.6a.7.7 0 00.7-.7V3.7a.7.7 0 00-.7-.7h-2.6z"/></svg>`;
    const SPOTIFY_MINI_PLAY_SVG = `<svg class="w-6 h-6 fill-white ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>`;
    const SPOTIFY_MINI_PAUSE_SVG = `<svg class="w-6 h-6 fill-white" viewBox="0 0 24 24"><path d="M5.7 3a.7.7 0 00-.7.7v16.6a.7.7 0 00.7.7h2.6a.7.7 0 00.7-.7V3.7a.7.7 0 00-.7-.7H5.7zm10 0a.7.7 0 00-.7.7v16.6a.7.7 0 00.7.7h2.6a.7.7 0 00.7-.7V3.7a.7.7 0 00-.7-.7h-2.6z"/></svg>`;

    let audioPlayer = document.getElementById('audio-player');
    let currentPlaylist = [];
    let currentIndex = 0;
    let queue = [];
    let likedSongs = [];
    let customPlaylists = {};
    let playHistory = [];
    let followedArtists = [];
    let downloadedSongs = [];
    let currentLibraryFilter = 'playlists';
    let shuffleMode = false;
    let repeatMode = 'off'; // 'off' | 'all' | 'one'
    let autoplay = true;
    let isSeeking = false;
    let _prematureResumeAttempts = 0;
    let currentSearchResults = [];
    let isShowingRemainingTime = false;
    let currentLyrics = [];
    let activeMusicTab = 'home';
    let currentCategory = 'all';
    let selectedTrackForMenu = null;
    let searchDebounceTimer = null;
    let currentSearchOffset = 0;
    let lastSearchQuery = '';
    let activePlaylistContext = null;
    let activeArtistContext = null;

    // Load Local Storage
    try {
      likedSongs = JSON.parse(localStorage.getItem('shedap_liked_songs')) || [];
      customPlaylists = JSON.parse(localStorage.getItem('shedap_custom_playlists')) || {};
      playHistory = JSON.parse(localStorage.getItem('shedap_play_history')) || [];
      followedArtists = JSON.parse(localStorage.getItem('shedap_followed_artists')) || [];
      downloadedSongs = JSON.parse(localStorage.getItem('shedap_downloaded_songs')) || [];
      shuffleMode = localStorage.getItem('shedap_shuffle') === 'true';
      repeatMode = localStorage.getItem('shedap_repeat') || 'off';
      autoplay = localStorage.getItem('shedap_autoplay') !== 'false';
    } catch (e) {
      console.warn('Storage read error:', e);
    }

    function isSongDownloaded(songId) {
      if (!songId) return false;
      return downloadedSongs.some(s => s.id === songId);
    }

    // Dynamic Ambient Color Extractor (Spotify Adaptive Glow)
    const colorCache = {};
    function extractDominantColor(imgUrl, callback) {
      if (!imgUrl) return callback(30, 30, 30);
      if (colorCache[imgUrl]) return callback(...colorCache[imgUrl]);

      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.onload = function() {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = 16;
          canvas.height = 16;
          ctx.drawImage(img, 0, 0, 16, 16);
          const data = ctx.getImageData(0, 0, 16, 16).data;
          let r = 0, g = 0, b = 0, count = 0;
          for (let i = 0; i < data.length; i += 4) {
            const cr = data[i], cg = data[i+1], cb = data[i+2];
            // Filter out near-black and near-white to get true vibrant tone
            const brightness = (cr + cg + cb) / 3;
            if (brightness > 25 && brightness < 235) {
              r += cr;
              g += cg;
              b += cb;
              count++;
            }
          }
          if (count > 0) {
            r = Math.min(200, Math.max(30, Math.floor(r / count)));
            g = Math.min(200, Math.max(30, Math.floor(g / count)));
            b = Math.min(200, Math.max(30, Math.floor(b / count)));
          } else {
            r = 45; g = 50; b = 60;
          }
          colorCache[imgUrl] = [r, g, b];
          callback(r, g, b);
        } catch (e) {
          callback(30, 30, 30);
        }
      };
      img.onerror = function() {
        callback(30, 30, 30);
      };
      img.src = imgUrl;
    }

    function updateAmbientColor(r, g, b) {
      const modal = document.getElementById('now-playing-modal');
      const lyricsSheet = document.getElementById('lyrics-sheet');
      if (modal) {
        modal.style.background = `linear-gradient(180deg, rgb(${r}, ${g}, ${b}) 0%, #121212 55%, #121212 100%)`;
      }
      if (lyricsSheet) {
        lyricsSheet.style.background = `linear-gradient(180deg, rgb(${Math.round(r*0.75)}, ${Math.round(g*0.75)}, ${Math.round(b*0.75)}) 0%, #121212 50%, #121212 100%)`;
      }
    }

    // ==================== 3. PRECISE DURATION & TIME UTILITIES ====================
    function parseDurationStrToSeconds(durStr) {
      if (!durStr) return 0;
      if (typeof durStr === 'number') return durStr;
      try {
        const parts = String(durStr).trim().split(':');
        if (parts.length === 2) {
          return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
        } else if (parts.length === 3) {
          return parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
        }
      } catch (e) {}
      return 0;
    }

    function getRealTrackDuration(song) {
      if (audioPlayer && audioPlayer.duration && !isNaN(audioPlayer.duration) && isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
        return audioPlayer.duration;
      }
      if (song) {
        if (song.duration && !isNaN(song.duration) && isFinite(song.duration) && song.duration > 0) {
          return song.duration;
        }
        if (song.duration_str) {
          const parsed = parseDurationStrToSeconds(song.duration_str);
          if (parsed > 0) return parsed;
        }
      }
      return 0;
    }

    function formatTime(seconds) {
      if (isNaN(seconds) || seconds === null || !isFinite(seconds) || seconds < 0) return '0:00';
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    function toggleDurationDisplayMode() {
      isShowingRemainingTime = !isShowingRemainingTime;
      hapticFeedback('selection');
      updateDurationDisplay();
    }

    function updateDurationDisplay() {
      const totDurEl = document.getElementById('full-total-duration');
      if (!totDurEl) return;
      const cur = audioPlayer ? (audioPlayer.currentTime || 0) : 0;
      const dur = getRealTrackDuration(currentPlaylist[currentIndex]);
      if (dur <= 0) {
        totDurEl.innerText = '0:00';
        return;
      }
      if (isShowingRemainingTime) {
        const rem = Math.max(0, dur - cur);
        totDurEl.innerText = `-${formatTime(rem)}`;
      } else {
        totDurEl.innerText = formatTime(dur);
      }
    }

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
          if (style === 'success') {
            // Double-beat ceria (40ms on, 60ms pause, 40ms on)
            navigator.vibrate([40, 60, 40]);
          } else if (style === 'error') {
            // Heavy thud lambat (120ms thud)
            navigator.vibrate([120]);
          } else if (style === 'heavy') {
            navigator.vibrate(50);
          } else if (style === 'medium') {
            navigator.vibrate(30);
          } else if (style === 'light' || style === 'selection') {
            navigator.vibrate(15);
          }
        } catch (e) {}
      }
    }

    function showToast(text, icon = '', duration = 3000, subtext = '') {
      if (typeof window.showToast === 'function') {
        window.showToast(text, icon, duration, subtext);
        return;
      }
    }

    // ==================== 4. AUDIO PLAYBACK & STREAM PROXY ====================
    async function playSong(index) {
      if (!currentPlaylist || index < 0 || index >= currentPlaylist.length) return;
      currentIndex = index;
      const song = currentPlaylist[index];

      window._nextTrackPreloaded = null;
      stopKaraokeSyncLoop();
      lastLyricsActiveIndex = -1;
      _prematureResumeAttempts = 0;
      
      // Respon instan pada antarmuka (0 ms feedback)
      updatePlayerUI(song);
      renderCurrentListView();
      updateHomeMiniBar();
      hapticFeedback('medium');

      // Pre-warm lagu berikutnya di server seketika (Spotify Instant Queuing)
      if (currentPlaylist[index + 1]) {
        const nextSong = currentPlaylist[index + 1];
        if (nextSong && nextSong.id) {
          fetch(`/api/preload?id=${encodeURIComponent(nextSong.id)}`).catch(() => {});
        }
      }

      try {
        let streamUrl = '';

        const localDl = downloadedSongs.find(d => d.id === song.id);
        if (localDl && (localDl.url || localDl.local_url)) {
          streamUrl = localDl.local_url || localDl.url;
          updateStatusBadge("OFFLINE MP3", "#22C55E");
        } else if (song.is_offline || (song.url && song.url.startsWith('/file/')) || (song.local_url && song.local_url.startsWith('/file/'))) {
          streamUrl = song.local_url || song.url;
          updateStatusBadge("OFFLINE MP3", "#22C55E");
        } else {
          // Route through server stream proxy: kebal IP, kebal CORS, fast stream cache
          streamUrl = `/api/stream-audio/${song.id}`;
          updateStatusBadge("ONLINE STREAM", "#1DB954");
        }

        if (audioPlayer.src !== window.location.origin + streamUrl && audioPlayer.src !== streamUrl) {
          audioPlayer.src = streamUrl;
          audioPlayer.load();
        }

        await audioPlayer.play();
        updatePlayState(true);
        addToHistory(song);
        renderHomeRecents();
        updateMediaSession(song);
        loadLyrics(song);

      } catch (err) {
        console.warn("Playback error, retrying...", err);
        try {
          audioPlayer.src = `/api/stream-audio/${song.id}?retry=${Date.now()}`;
          audioPlayer.load();
          await audioPlayer.play();
          updatePlayState(true);
        } catch (retryErr) {
          console.error("Playback failed completely:", retryErr);
          updateStatusBadge("ERROR", "#FF5C8A");
          updatePlayState(false);
          showToast("⚠️ " + (retryErr.message || "Gagal memutar audio"), "❌");
        }
      }

      renderCurrentListView();
      updateHomeMiniBar();
    }

    function togglePlayPause() {
      if (!audioPlayer) return;
      hapticFeedback('medium');

      if (audioPlayer.paused) {
        if (!audioPlayer.src && currentPlaylist.length > 0) {
          playSong(currentIndex);
        } else {
          audioPlayer.play().catch(e => console.warn(e));
          updatePlayState(true);
        }
      } else {
        audioPlayer.pause();
        updatePlayState(false);
      }
      updateHomeMiniBar();
    }

    function playNext() {
      if (repeatMode === 'one') {
        if (audioPlayer) {
          audioPlayer.currentTime = 0;
          audioPlayer.play();
          updatePlayState(true);
        }
        return;
      }

      if (queue.length > 0) {
        const nextSong = queue.shift();
        currentPlaylist.splice(currentIndex + 1, 0, nextSong);
        playSong(currentIndex + 1);
        renderQueue();
        return;
      }

      if (shuffleMode && currentPlaylist.length > 1) {
        let nextIdx = Math.floor(Math.random() * currentPlaylist.length);
        if (nextIdx === currentIndex) {
          nextIdx = (currentIndex + 1) % currentPlaylist.length;
        }
        playSong(nextIdx);
        return;
      }

      if (currentIndex + 1 < currentPlaylist.length) {
        playSong(currentIndex + 1);
      } else {
        if (repeatMode === 'all') {
          playSong(0);
        } else if (autoplay) {
          fetchAutoplayRecommendations(currentPlaylist[currentIndex]);
        } else {
          updatePlayState(false);
        }
      }
    }

    function playPrev() {
      if (audioPlayer && audioPlayer.currentTime > 3) {
        audioPlayer.currentTime = 0;
        return;
      }

      if (currentIndex > 0) {
        playSong(currentIndex - 1);
      } else if (currentPlaylist.length > 0) {
        playSong(currentPlaylist.length - 1);
      }
    }

    function toggleShuffle() {
      hapticFeedback('selection');
      shuffleMode = !shuffleMode;
      try { localStorage.setItem('shedap_shuffle', shuffleMode); } catch (e) {}

      const btn = document.getElementById('btn-shuffle');
      const dot = document.getElementById('shuffle-dot');
      if (btn) btn.classList.toggle('text-[#1DB954]', shuffleMode);
      if (dot) dot.classList.toggle('hidden', !shuffleMode);

      showToast(shuffleMode ? "Memutar secara acak" : "Tidak memutar secara acak");
    }

    function toggleRepeat() {
      hapticFeedback('selection');
      const btn = document.getElementById('btn-repeat');
      const dot = document.getElementById('repeat-dot');
      const oneBadge = document.getElementById('repeat-one-badge');

      if (repeatMode === 'off') {
        repeatMode = 'all';
        if (btn) btn.classList.add('text-[#1DB954]');
        if (dot) dot.classList.remove('hidden');
        if (oneBadge) oneBadge.classList.add('hidden');
        showToast("Mengulang semua lagu");
      } else if (repeatMode === 'all') {
        repeatMode = 'one';
        if (btn) btn.classList.add('text-[#1DB954]');
        if (dot) dot.classList.add('hidden');
        if (oneBadge) oneBadge.classList.remove('hidden');
        showToast("Mengulang lagu saat ini");
      } else {
        repeatMode = 'off';
        if (btn) btn.classList.remove('text-[#1DB954]');
        if (dot) dot.classList.add('hidden');
        if (oneBadge) oneBadge.classList.add('hidden');
        showToast("Tidak mengulang");
      }

      try { localStorage.setItem('shedap_repeat', repeatMode); } catch (e) {}
    }

    function toggleAutoplay(val) {
      autoplay = val;
      try { localStorage.setItem('shedap_autoplay', autoplay); } catch (e) {}
      showToast(autoplay ? "Putar otomatis aktif" : "Putar otomatis nonaktif");
    }

    async function fetchAutoplayRecommendations(song) {
      if (!song) return;
      showToast("Mencari lagu serupa...", "📻");
      try {
        const resp = await fetch(`/api/recommendations?id=${encodeURIComponent(song.id)}&artist=${encodeURIComponent(song.artist || '')}`);
        const data = await resp.json();
        const recList = data.results || data.songs || [];
        if (data.status === 'success' && recList.length > 0) {
          const newSongs = recList.filter(r => !currentPlaylist.some(p => p.id === r.id));
          if (newSongs.length > 0) {
            currentPlaylist.push(...newSongs);
            playSong(currentIndex + 1);
            showToast(`Autoplay: Menambahkan ${newSongs.length} lagu serupa`, "✨");
            return;
          }
        }
      } catch (e) {
        console.warn("Autoplay fetch error:", e);
      }
      updatePlayState(false);
    }

    // ==================== 5. AUDIO EVENT LISTENERS & SYNCHRONIZATION ====================
    function initAudioEvents() {
      if (!audioPlayer) return;

      const seekSlider = document.getElementById('spotify-seek-slider');
      const curTimeEl = document.getElementById('full-current-time');
      const miniProgressBar = document.getElementById('mini-progress-bar');

      audioPlayer.addEventListener('timeupdate', () => {
        if (isSeeking) return;

        const cur = audioPlayer.currentTime || 0;
        let dur = getRealTrackDuration(currentPlaylist[currentIndex]);

        if (audioPlayer.duration && isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
          dur = audioPlayer.duration;
          const currentTrack = currentPlaylist[currentIndex];
          if (currentTrack) {
            currentTrack.duration = Math.round(dur);
            currentTrack.duration_str = formatTime(dur);
          }
        }

        if (curTimeEl) curTimeEl.innerText = formatTime(cur);
        updateDurationDisplay();

        if (dur > 0) {
          if (seekSlider) {
            seekSlider.max = dur;
            seekSlider.value = Math.min(cur, dur);
            const pct = Math.min(100, Math.max(0, (cur / dur) * 100)).toFixed(1);
            seekSlider.style.background = `linear-gradient(to right, #1DB954 0%, #1DB954 ${pct}%, #4d4d4d ${pct}%, #4d4d4d 100%)`;
          }
          if (miniProgressBar) {
            const pct = Math.min(100, Math.max(0, (cur / dur) * 100)).toFixed(1);
            miniProgressBar.style.width = `${pct}%`;
          }

          // Preload lagu berikutnya di latar belakang (Spotify Gapless Audio Engine)
          if (dur > 25 && (dur - cur) < 15 && !window._nextTrackPreloaded) {
            const nextTrack = queue.length > 0 ? queue[0] : (currentPlaylist[currentIndex + 1] || null);
            if (nextTrack) {
              window._nextTrackPreloaded = nextTrack.id;
              const preloader = new Audio();
              preloader.preload = 'auto';
              preloader.src = (nextTrack.is_offline || (nextTrack.url && nextTrack.url.startsWith('/file/')))
                ? (nextTrack.local_url || nextTrack.url)
                : `/api/stream-audio/${nextTrack.id}`;
            }
          }
        }

        updateKaraoke(cur);
      });

      const handleDurationUpdate = () => {
        const song = currentPlaylist[currentIndex];
        if (audioPlayer.duration && isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
          const actualDur = Math.round(audioPlayer.duration);
          if (song) {
            song.duration = actualDur;
            song.duration_str = formatTime(actualDur);
          }
          if (seekSlider) seekSlider.max = audioPlayer.duration;
          updateDurationDisplay();

          // Jika sebelumnya lirik dimuat tanpa durasi akurat atau ada selisih durasi > 3 detik
          if (song && (!song._lyricsDuration || Math.abs(song._lyricsDuration - actualDur) > 3)) {
            song._lyricsDuration = actualDur;
            loadLyrics(song);
          }
        }
      };

      audioPlayer.addEventListener('loadedmetadata', handleDurationUpdate);
      audioPlayer.addEventListener('durationchange', handleDurationUpdate);
      audioPlayer.addEventListener('play', () => { 
        updatePlayState(true); 
        updateHomeMiniBar(); 
        startKaraokeSyncLoop();
      });
      audioPlayer.addEventListener('pause', () => { 
        updatePlayState(false); 
        updateHomeMiniBar(); 
        stopKaraokeSyncLoop();
      });
      audioPlayer.addEventListener('seeking', () => {
        lastLyricsActiveIndex = -1;
        updateKaraoke(audioPlayer.currentTime);
      });
      audioPlayer.addEventListener('seeked', () => {
        lastLyricsActiveIndex = -1;
        updateKaraoke(audioPlayer.currentTime);
      });

      // Ended Listener with Premature Cutoff Protection
      audioPlayer.addEventListener('ended', () => {
        stopKaraokeSyncLoop();
        const curSong = currentPlaylist[currentIndex];
        const dur = getRealTrackDuration(curSong);

        // Jika lagu terputus tiba-tiba sebelum mencapai 85% durasi (max 1x resume)
        if (dur > 20 && audioPlayer.currentTime < (dur * 0.85) && _prematureResumeAttempts < 1) {
          _prematureResumeAttempts++;
          console.warn(`Premature audio end detected at ${audioPlayer.currentTime.toFixed(1)}s of ${dur}s. Resuming (attempt ${_prematureResumeAttempts})...`);
          const resumePos = audioPlayer.currentTime;
          audioPlayer.src = `/api/stream-audio/${curSong.id}?resume=${Date.now()}`;
          audioPlayer.currentTime = resumePos;
          audioPlayer.play().catch(e => console.error("Resume failed:", e));
          return;
        }

        _prematureResumeAttempts = 0;
        // Akhir lagu otentik
        if (seekSlider) {
          seekSlider.value = dur;
          seekSlider.style.background = `linear-gradient(to right, #1DB954 0%, #1DB954 100%, #4d4d4d 100%, #4d4d4d 100%)`;
        }
        if (curTimeEl) curTimeEl.innerText = formatTime(dur);
        playNext();
      });

      // Seeking Events
      if (seekSlider) {
        seekSlider.addEventListener('input', (e) => {
          isSeeking = true;
          const val = parseFloat(e.target.value);
          const max = parseFloat(seekSlider.max) || 100;
          const pct = Math.min(100, Math.max(0, (val / max) * 100)).toFixed(1);
          seekSlider.style.background = `linear-gradient(to right, #1DB954 0%, #1DB954 ${pct}%, #4d4d4d ${pct}%, #4d4d4d 100%)`;
          if (curTimeEl) curTimeEl.innerText = formatTime(val);
          lastLyricsActiveIndex = -1;
          updateKaraoke(val);
        });

        seekSlider.addEventListener('change', (e) => {
          if (audioPlayer) audioPlayer.currentTime = parseFloat(e.target.value);
          setTimeout(() => { isSeeking = false; }, 50);
          lastLyricsActiveIndex = -1;
          updateKaraoke(audioPlayer.currentTime);
          hapticFeedback('selection');
        });

        seekSlider.addEventListener('mouseup', () => { setTimeout(() => { isSeeking = false; }, 100); });
        seekSlider.addEventListener('touchend', () => { setTimeout(() => { isSeeking = false; }, 100); });
      }
    }

    // ==================== 6. UI UPDATE & RENDERING ====================
    function updatePlayState(isPlaying) {
      const miniPlayBtn = document.getElementById('mini-btn-play');
      if (miniPlayBtn) {
        miniPlayBtn.innerHTML = isPlaying ? SPOTIFY_MINI_PAUSE_SVG : SPOTIFY_MINI_PLAY_SVG;
      }

      const fullPlayBtn = document.getElementById('full-btn-play');
      if (fullPlayBtn) {
        fullPlayBtn.innerHTML = isPlaying ? SPOTIFY_PAUSE_SVG : SPOTIFY_PLAY_SVG;
      }

      const miniBar = document.getElementById('spotify-mini-player');
      if (miniBar && currentPlaylist.length > 0 && currentActiveApp === 'music') {
        miniBar.classList.remove('hidden');
      }
    }

    function updatePlayerUI(song) {
      if (!song) return;

      const dur = getRealTrackDuration(song);
      const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
      const title = song.title || 'Lagu Pilihan';
      const artist = song.artist || 'Artis';

      // Spotify Adaptive Glow / Ambient Color
      extractDominantColor(thumb, (r, g, b) => updateAmbientColor(r, g, b));

      // Browser Tab Title
      try {
        document.title = `${title} • ${artist} | Spotify`;
      } catch (e) {}

      // Fullscreen Player
      const fullCover = document.getElementById('full-cover');
      const fullTitle = document.getElementById('full-title');
      const fullArtist = document.getElementById('full-artist');
      const fullCurTime = document.getElementById('full-current-time');
      const seekSlider = document.getElementById('spotify-seek-slider');

      if (fullCover) fullCover.src = thumb;
      if (fullTitle) fullTitle.innerText = title;
      if (fullArtist) fullArtist.innerText = artist;
      if (fullCurTime) fullCurTime.innerText = '0:00';
      updateDurationDisplay();

      if (seekSlider) {
        seekSlider.max = dur > 0 ? dur : 100;
        seekSlider.value = 0;
        seekSlider.style.background = `linear-gradient(to right, #1DB954 0%, #1DB954 0%, #4d4d4d 0%, #4d4d4d 100%)`;
      }

      // Mini Player
      const miniCover = document.getElementById('mini-cover');
      const miniTitle = document.getElementById('mini-title');
      const miniArtist = document.getElementById('mini-artist');
      const miniBar = document.getElementById('spotify-mini-player');

      if (miniCover) miniCover.src = thumb;
      if (miniTitle) miniTitle.innerText = title;
      if (miniArtist) miniArtist.innerText = artist;
      if (miniBar && currentActiveApp === 'music') miniBar.classList.remove('hidden');

      updateLikeButtons(isSongLiked(song.id));

      // Update active highlight if playlist/artist view is open
      if (activePlaylistContext) renderPlaylistViewTracks();
      if (activeArtistContext) renderArtistViewTracks();
    }

    function updateStatusBadge(text, color) {
      const badge = document.getElementById('full-status-badge');
      if (badge) {
        badge.innerText = text;
        badge.style.color = color;
        badge.style.borderColor = `${color}40`;
      }
    }

    function updateMediaSession(song) {
      if ('mediaSession' in navigator) {
        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        navigator.mediaSession.metadata = new MediaMetadata({
          title: song.title || 'Lagu Pilihan',
          artist: song.artist || 'Artis',
          album: song.album || 'Spotify Free',
          artwork: [
            { src: thumb, sizes: '96x96', type: 'image/jpeg' },
            { src: thumb, sizes: '256x256', type: 'image/jpeg' },
            { src: thumb, sizes: '512x512', type: 'image/jpeg' },
          ]
        });

        navigator.mediaSession.setActionHandler('play', () => togglePlayPause());
        navigator.mediaSession.setActionHandler('pause', () => togglePlayPause());
        navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
        navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
        navigator.mediaSession.setActionHandler('seekto', (details) => {
          if (audioPlayer && details.seekTime) {
            audioPlayer.currentTime = details.seekTime;
          }
        });
      }
    }

    // ==================== 7. LYRICS & KARAOKE ENGINE (SPOTIFY NATIVE) ====================
    let isLyricsSynced = false;
    let lastLyricsActiveIndex = -1;
    let manualLyricsOffset = 0; // Detik (micro-tuner pengguna yang dipersistensikan per lagu)
    let isUserScrollingLyrics = false;
    let isProgrammaticScrolling = false;
    let userLyricsScrollTimeout = null;
    let karaokeRafId = null;
    const VOCAL_ANTICIPATION = 0.12; // 120ms lead-in untuk antisipasi vokal natural Spotify

    function startKaraokeSyncLoop() {
      if (karaokeRafId) cancelAnimationFrame(karaokeRafId);
      function loop() {
        if (audioPlayer && !audioPlayer.paused && isLyricsSynced) {
          updateKaraoke(audioPlayer.currentTime);
          karaokeRafId = requestAnimationFrame(loop);
        }
      }
      karaokeRafId = requestAnimationFrame(loop);
    }

    function stopKaraokeSyncLoop() {
      if (karaokeRafId) {
        cancelAnimationFrame(karaokeRafId);
        karaokeRafId = null;
      }
    }

    async function loadLyrics(song, forceRefresh = false) {
      if (!song) return;

      const previewEl = document.getElementById('preview-lyrics-line');
      const previewNextEl = document.getElementById('preview-lyrics-next');
      const titleEl = document.getElementById('lyrics-song-title');
      const artistEl = document.getElementById('lyrics-song-artist');

      if (titleEl) titleEl.innerText = song.title;
      if (artistEl) artistEl.innerText = song.artist;
      if (previewEl) previewEl.innerText = "Memuat lirik resmi...";
      if (previewNextEl) previewNextEl.innerText = "";

      currentLyrics = [];
      isLyricsSynced = false;
      lastLyricsActiveIndex = -1;

      // Ambil offset manual tersimpan khusus lagu ini dari localStorage
      const savedOffset = localStorage.getItem(`spotify_lyrics_offset_${song.id}`);
      manualLyricsOffset = savedOffset !== null ? parseFloat(savedOffset) || 0 : 0;
      updateLyricsOffsetBadge();

      try {
        const dur = getRealTrackDuration(song) || (audioPlayer && audioPlayer.duration && isFinite(audioPlayer.duration) ? Math.round(audioPlayer.duration) : 0);
        song._lyricsDuration = dur;
        const durParam = dur ? `&duration=${encodeURIComponent(Math.round(dur))}` : '';
        const refreshParam = forceRefresh ? '&refresh=1' : '';
        const resp = await fetch(`/api/lyrics?id=${encodeURIComponent(song.id)}&title=${encodeURIComponent(song.title)}&artist=${encodeURIComponent(song.artist)}${durParam}${refreshParam}`);
        const data = await resp.json();

        if (data.status === 'success' && data.is_synced && data.raw_lyrics) {
          parseLRC(data.raw_lyrics, dur);
          if (currentLyrics.length > 0) {
            isLyricsSynced = true;
            renderLyrics();
            if (audioPlayer && !audioPlayer.paused) {
              startKaraokeSyncLoop();
            }
            updateKaraoke(audioPlayer ? audioPlayer.currentTime : 0);
            return;
          }
        }

        // Jika tidak memiliki timestamp sinkron, gunakan format teks statis Spotify
        const validText = (data.structured_lyrics && !data.structured_lyrics.startsWith("Maaf,"))
          ? data.structured_lyrics
          : (data.raw_lyrics && !data.raw_lyrics.startsWith("Maaf,") ? data.raw_lyrics : null);

        if (data.status === 'success' && validText) {
          isLyricsSynced = false;
          renderPlainLyrics(validText);
          if (previewEl) previewEl.innerText = "Lirik resmi tersedia (Mode Teks)";
          if (previewNextEl) previewNextEl.innerText = "";
        } else {
          isLyricsSynced = false;
          if (previewEl) previewEl.innerText = "Lirik belum tersedia untuk lagu ini";
          if (previewNextEl) previewNextEl.innerText = "";
          renderEmptyLyrics();
        }
      } catch (e) {
        console.warn("Lyrics load error:", e);
        isLyricsSynced = false;
        if (previewEl) previewEl.innerText = "Lirik belum tersedia";
        if (previewNextEl) previewNextEl.innerText = "";
        renderEmptyLyrics();
      }
    }

    async function forceRefreshLyrics() {
      const curSong = currentPlaylist[currentIndex];
      if (!curSong) return;
      showToast("Memperbarui lirik...");
      await loadLyrics(curSong, true);
      showToast("Lirik berhasil diperbarui");
    }

    function parseLRC(lrcText, trackDuration = 0) {
      currentLyrics = [];
      if (!lrcText) return;

      let headerOffset = 0;
      const lines = lrcText.split('\n');

      for (const line of lines) {
        const offMatch = line.match(/\[offset:\s*([+-]?\d+)\]/i);
        if (offMatch) {
          headerOffset = (parseInt(offMatch[1], 10) || 0) / 1000.0;
          break;
        }
      }

      const timeRegex = /\[(\d{1,2}):(\d{2}(?:\.\d{1,3})?)\]/g;
      const parsedItems = [];

      for (const line of lines) {
        let match;
        const timestamps = [];
        timeRegex.lastIndex = 0;
        while ((match = timeRegex.exec(line)) !== null) {
          const mins = parseInt(match[1], 10);
          const secs = parseFloat(match[2]);
          timestamps.push(mins * 60 + secs + headerOffset);
        }

        if (timestamps.length > 0) {
          const rawText = line.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '').trim();
          for (const t of timestamps) {
            const time = Math.max(0, t);
            if (rawText) {
              parsedItems.push({ time, text: rawText, isInterlude: false });
            } else {
              // Baris timestamp kosong di LRC menandakan vokal berhenti (interlude)
              parsedItems.push({ time, text: "♪  ♪  ♪", isInterlude: true });
            }
          }
        }
      }

      // Urutkan berdasarkan waktu
      parsedItems.sort((a, b) => a.time - b.time);

      // Sisipkan jeda interlude jika jeda antar baris vokal >= 7.0 detik
      const finalItems = [];
      for (let i = 0; i < parsedItems.length; i++) {
        const item = parsedItems[i];
        finalItems.push(item);

        if (i < parsedItems.length - 1) {
          const nextItem = parsedItems[i + 1];
          const gap = nextItem.time - item.time;
          if (!item.isInterlude && !nextItem.isInterlude && gap >= 7.0) {
            // Tempatkan interlude di 3.2 detik setelah baris vokal selesai
            finalItems.push({
              time: Math.round((item.time + 3.2) * 100) / 100,
              text: "♪  ♪  ♪",
              isInterlude: true
            });
          }
        }
      }

      // Intro break jika baris vokal pertama >= 5.0 detik
      if (finalItems.length > 0 && finalItems[0].time >= 5.0) {
        finalItems.unshift({
          time: 0,
          text: "♪  ♪  ♪",
          isInterlude: true
        });
      }

      // Outro break jika lagu memiliki sisa >= 8.0 detik setelah baris vokal terakhir
      if (finalItems.length > 0 && trackDuration > 0) {
        const last = finalItems[finalItems.length - 1];
        if (!last.isInterlude && (trackDuration - last.time) >= 8.0) {
          finalItems.push({
            time: Math.round((last.time + 3.5) * 100) / 100,
            text: "♪  ♪  ♪",
            isInterlude: true
          });
        }
      }

      currentLyrics = finalItems;
    }

    function renderLyrics() {
      const box = document.getElementById('lyrics-scroll-container');
      if (!box) return;
      if (currentLyrics.length === 0) {
        renderEmptyLyrics();
        return;
      }

      lastLyricsActiveIndex = -1;
      box.innerHTML = `
        <div class="pt-8 pb-44 space-y-6 sm:space-y-8 max-w-2xl mx-auto px-5 text-left">
          ${currentLyrics.map((item, idx) => {
            if (item.isInterlude) {
              return `
                <div id="lyric-line-${idx}" onclick="seekToLyric(${item.time})" class="lyric-line text-white/20 font-bold text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/60 active:scale-95 text-center sm:text-left">
                  ♪ &nbsp; ♪ &nbsp; ♪
                </div>
              `;
            }
            return `
              <div id="lyric-line-${idx}" onclick="seekToLyric(${item.time})" class="lyric-line text-white/25 font-bold text-xl sm:text-2xl md:text-3xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/70 active:scale-[0.98]">
                ${escapeHtml(item.text)}
              </div>
            `;
          }).join('')}
        </div>
      `;

      setupLyricsScrollDetection();
    }

    function renderPlainLyrics(text) {
      const box = document.getElementById('lyrics-scroll-container');
      if (!box) return;

      const lines = text.split('\n')
        .map(l => l.trim())
        .filter(l => l && !l.includes('====') && !l.startsWith('http'));

      box.innerHTML = `
        <div class="pt-6 pb-36 space-y-3.5 max-w-2xl mx-auto px-5 text-left">
          ${lines.map(l => `
            <p class="text-white/80 font-medium text-base sm:text-lg leading-relaxed select-text">
              ${escapeHtml(l)}
            </p>
          `).join('')}
        </div>
      `;
    }

    function renderEmptyLyrics() {
      const box = document.getElementById('lyrics-scroll-container');
      if (box) {
        box.innerHTML = `
          <div class="py-28 text-center text-[#b3b3b3] px-6 max-w-sm mx-auto">
            <p class="text-base font-bold text-white tracking-tight">Sepertinya kami tidak memiliki lirik untuk lagu ini</p>
            <p class="text-xs text-[#b3b3b3] mt-1.5 leading-relaxed">Lagu tetap dapat diputar tanpa kendala</p>
          </div>
        `;
      }
    }

    function seekToLyric(time) {
      if (audioPlayer) {
        audioPlayer.currentTime = time;
        if (audioPlayer.paused) {
          audioPlayer.play().catch(e => console.warn("Audio play on lyric seek failed:", e));
        }
        lastLyricsActiveIndex = -1;
        isUserScrollingLyrics = false;
        const resyncBtn = document.getElementById('lyrics-resync-btn');
        if (resyncBtn) resyncBtn.classList.add('hidden');
        updateKaraoke(time);
        hapticFeedback('selection');
      }
    }

    function updateKaraoke(currentTime) {
      if (!isLyricsSynced || !currentLyrics || currentLyrics.length === 0) return;

      const effectiveTime = currentTime + VOCAL_ANTICIPATION + manualLyricsOffset;

      let activeIndex = -1;
      for (let i = 0; i < currentLyrics.length; i++) {
        if (effectiveTime >= currentLyrics[i].time) {
          activeIndex = i;
        } else {
          break;
        }
      }

      // Optimasi performa: Jika tidak ada perubahan baris aktif, berhenti langsung
      if (activeIndex === lastLyricsActiveIndex) {
        return;
      }

      // 3-Tier Typography Styling (Past, Active, Future)
      // Jika perubahan lebih dari 1 baris (misal saat user seek/lompat), perbarui seluruh baris dengan efisien
      if (Math.abs(activeIndex - lastLyricsActiveIndex) > 1) {
        for (let i = 0; i < currentLyrics.length; i++) {
          const el = document.getElementById(`lyric-line-${i}`);
          if (!el) continue;
          const isInter = currentLyrics[i].isInterlude;

          if (i === activeIndex) {
            el.className = isInter
              ? 'lyric-line text-[#1DB954] font-black text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 scale-110 drop-shadow-[0_0_12px_rgba(29,185,84,0.6)] text-center sm:text-left'
              : 'lyric-line text-white font-black text-2xl sm:text-3xl md:text-4xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 scale-[1.02] origin-left drop-shadow-[0_2px_14px_rgba(255,255,255,0.3)]';
          } else if (i < activeIndex) {
            el.className = isInter
              ? 'lyric-line text-white/20 font-bold text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/60 active:scale-95 text-center sm:text-left'
              : 'lyric-line text-white/60 font-bold text-xl sm:text-2xl md:text-3xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/80 active:scale-[0.98]';
          } else {
            el.className = isInter
              ? 'lyric-line text-white/20 font-bold text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/60 active:scale-95 text-center sm:text-left'
              : 'lyric-line text-white/25 font-bold text-xl sm:text-2xl md:text-3xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/70 active:scale-[0.98]';
          }
        }
      } else {
        // Pembaruan sekuensial cepat (hanya baris lama dan baris baru)
        if (lastLyricsActiveIndex >= 0 && lastLyricsActiveIndex < currentLyrics.length) {
          const prevEl = document.getElementById(`lyric-line-${lastLyricsActiveIndex}`);
          if (prevEl) {
            const isInter = currentLyrics[lastLyricsActiveIndex]?.isInterlude;
            prevEl.className = isInter
              ? 'lyric-line text-white/20 font-bold text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/60 active:scale-95 text-center sm:text-left'
              : 'lyric-line text-white/60 font-bold text-xl sm:text-2xl md:text-3xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 hover:text-white/80 active:scale-[0.98]';
          }
        }

        if (activeIndex >= 0 && activeIndex < currentLyrics.length) {
          const newEl = document.getElementById(`lyric-line-${activeIndex}`);
          if (newEl) {
            const isInter = currentLyrics[activeIndex]?.isInterlude;
            newEl.className = isInter
              ? 'lyric-line text-[#1DB954] font-black text-2xl tracking-widest transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 scale-110 drop-shadow-[0_0_12px_rgba(29,185,84,0.6)] text-center sm:text-left'
              : 'lyric-line text-white font-black text-2xl sm:text-3xl md:text-4xl tracking-tight leading-relaxed transition-all duration-300 cursor-pointer select-none rounded-xl px-3 py-2 -mx-3 scale-[1.02] origin-left drop-shadow-[0_2px_14px_rgba(255,255,255,0.3)]';
          }
        }
      }

      // Smooth optical scroll ke baris aktif
      if (activeIndex >= 0 && !isUserScrollingLyrics) {
        smoothScrollToLyricIndex(activeIndex);
      }

      // Perbarui Live Lyrics Preview Card di Now Playing modal
      updateLiveLyricsPreview(activeIndex);

      lastLyricsActiveIndex = activeIndex;
    }

    function updateLiveLyricsPreview(activeIndex) {
      const previewEl = document.getElementById('preview-lyrics-line');
      const previewNextEl = document.getElementById('preview-lyrics-next');
      if (!previewEl) return;

      if (activeIndex >= 0 && currentLyrics[activeIndex]) {
        const cur = currentLyrics[activeIndex];
        const next = currentLyrics[activeIndex + 1];

        previewEl.innerText = cur.isInterlude ? "♪  ♪  ♪" : cur.text;
        if (previewNextEl) {
          previewNextEl.innerText = next ? (next.isInterlude ? "♪  ♪  ♪" : next.text) : "";
        }
      } else if (currentLyrics.length > 0) {
        previewEl.innerText = currentLyrics[0].isInterlude ? "♪  ♪  ♪" : currentLyrics[0].text;
        if (previewNextEl) {
          previewNextEl.innerText = currentLyrics[1] ? (currentLyrics[1].isInterlude ? "♪  ♪  ♪" : currentLyrics[1].text) : "";
        }
      }
    }

    function smoothScrollToLyricIndex(idx) {
      const box = document.getElementById('lyrics-scroll-container');
      if (!box || isUserScrollingLyrics) return;
      const el = document.getElementById(`lyric-line-${idx}`);
      if (!el) return;

      // Optical Sweet Spot Spotify: baris berada ~35% dari atas kontainer
      const elRect = el.getBoundingClientRect();
      const boxRect = box.getBoundingClientRect();
      const relativeTop = elRect.top - boxRect.top + box.scrollTop;
      const targetScroll = relativeTop - (box.clientHeight * 0.35) + (el.clientHeight / 2);

      isProgrammaticScrolling = true;
      box.scrollTo({
        top: Math.max(0, targetScroll),
        behavior: 'smooth'
      });

      setTimeout(() => {
        isProgrammaticScrolling = false;
      }, 400);
    }

    function setupLyricsScrollDetection() {
      const box = document.getElementById('lyrics-scroll-container');
      const resyncBtn = document.getElementById('lyrics-resync-btn');
      if (!box || box._hasScrollListeners) return;
      box._hasScrollListeners = true;

      const handleUserScrollGesture = () => {
        if (isProgrammaticScrolling) return;

        isUserScrollingLyrics = true;
        if (resyncBtn) resyncBtn.classList.remove('hidden');

        clearTimeout(userLyricsScrollTimeout);
        userLyricsScrollTimeout = setTimeout(() => {
          resyncLyricsScroll();
        }, 3500);
      };

      // Hanya tangkap gestur interaksi nyata pengguna (wheel, touch, pointer)
      box.addEventListener('wheel', handleUserScrollGesture, { passive: true });
      box.addEventListener('touchstart', handleUserScrollGesture, { passive: true });
      box.addEventListener('touchmove', handleUserScrollGesture, { passive: true });
      box.addEventListener('pointerdown', handleUserScrollGesture, { passive: true });
    }

    function resyncLyricsScroll() {
      isUserScrollingLyrics = false;
      clearTimeout(userLyricsScrollTimeout);
      const resyncBtn = document.getElementById('lyrics-resync-btn');
      if (resyncBtn) resyncBtn.classList.add('hidden');

      if (lastLyricsActiveIndex >= 0) {
        smoothScrollToLyricIndex(lastLyricsActiveIndex);
      }
    }

    function adjustLyricsOffset(delta) {
      manualLyricsOffset = Math.round((manualLyricsOffset + delta) * 100) / 100;
      const song = currentPlaylist[currentIndex];
      if (song) {
        localStorage.setItem(`spotify_lyrics_offset_${song.id}`, manualLyricsOffset);
      }
      updateLyricsOffsetBadge();
      lastLyricsActiveIndex = -1;
      if (audioPlayer) updateKaraoke(audioPlayer.currentTime);
      showToast(`Penyelarasan lirik: ${manualLyricsOffset > 0 ? '+' : ''}${manualLyricsOffset.toFixed(2)}s`);
      hapticFeedback('selection');
    }

    function resetLyricsOffset() {
      manualLyricsOffset = 0;
      const song = currentPlaylist[currentIndex];
      if (song) {
        localStorage.removeItem(`spotify_lyrics_offset_${song.id}`);
      }
      updateLyricsOffsetBadge();
      lastLyricsActiveIndex = -1;
      if (audioPlayer) updateKaraoke(audioPlayer.currentTime);
      showToast("Penyelarasan lirik direset (0.0s)");
      hapticFeedback('selection');
    }

    function updateLyricsOffsetBadge() {
      const lbl = document.getElementById('lyrics-offset-label');
      if (lbl) {
        lbl.innerText = `${manualLyricsOffset > 0 ? '+' : ''}${manualLyricsOffset.toFixed(2)}s`;
        lbl.className = manualLyricsOffset !== 0
          ? 'text-[11px] text-amber-400 font-mono font-bold cursor-pointer'
          : 'text-[11px] text-[#1DB954] font-mono font-bold cursor-pointer';
      }
    }

    // ==================== 8. MODALS & SHEETS ====================
    function handleMiniPlayerClick(e) {
      openNowPlayingModal();
    }

    function openNowPlayingModal() {
      hapticFeedback('medium');
      const modal = document.getElementById('now-playing-modal');
      if (modal) modal.classList.remove('translate-y-full');
    }

    function closeNowPlayingModal() {
      hapticFeedback('light');
      const modal = document.getElementById('now-playing-modal');
      if (modal) modal.classList.add('translate-y-full');
    }

    function openLyricsSheet() {
      hapticFeedback('medium');
      const sheet = document.getElementById('lyrics-sheet');
      if (sheet) sheet.classList.remove('translate-y-full');
      isUserScrollingLyrics = false;
      const resyncBtn = document.getElementById('lyrics-resync-btn');
      if (resyncBtn) resyncBtn.classList.add('hidden');
      if (lastLyricsActiveIndex >= 0) {
        setTimeout(() => {
          smoothScrollToLyricIndex(lastLyricsActiveIndex);
        }, 150);
      }
    }

    function closeLyricsSheet() {
      hapticFeedback('light');
      const sheet = document.getElementById('lyrics-sheet');
      if (sheet) sheet.classList.add('translate-y-full');
      isUserScrollingLyrics = false;
      const resyncBtn = document.getElementById('lyrics-resync-btn');
      if (resyncBtn) resyncBtn.classList.add('hidden');
    }

    function openQueueModal() {
      hapticFeedback('medium');
      renderQueue();
      const modal = document.getElementById('queue-modal');
      if (modal) modal.classList.remove('translate-y-full');
    }

    function closeQueueModal() {
      hapticFeedback('light');
      const modal = document.getElementById('queue-modal');
      if (modal) modal.classList.add('translate-y-full');
    }

    function openCreatePlaylistModal() {
      hapticFeedback('selection');
      const modal = document.getElementById('create-playlist-modal');
      const input = document.getElementById('new-playlist-input');
      if (modal) modal.classList.remove('hidden');
      if (input) { input.value = ''; input.focus(); }
    }

    function closeCreatePlaylistModal() {
      const modal = document.getElementById('create-playlist-modal');
      if (modal) modal.classList.add('hidden');
    }

    function saveNewPlaylist() {
      const input = document.getElementById('new-playlist-input');
      const name = input ? input.value.trim() : '';
      if (!name) return;

      if (!customPlaylists[name]) {
        customPlaylists[name] = [];
        try { localStorage.setItem('shedap_custom_playlists', JSON.stringify(customPlaylists)); } catch (e) {}
        showToast(`Playlist "${name}" berhasil dibuat!`, '✨');
        renderCustomPlaylists();
      }
      closeCreatePlaylistModal();
    }

    function openTrackMenu(song, e) {
      if (e) e.stopPropagation();
      hapticFeedback('selection');
      selectedTrackForMenu = song;

      const modal = document.getElementById('track-menu-modal');
      const thumb = document.getElementById('menu-thumb');
      const title = document.getElementById('menu-title');
      const artist = document.getElementById('menu-artist');
      const likeText = document.getElementById('menu-like-text');
      const dlText = document.getElementById('menu-download-text');
      const dlIcon = document.getElementById('menu-download-icon');

      if (thumb) thumb.src = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
      if (title) title.innerText = song.title;
      if (artist) artist.innerText = song.artist;
      if (likeText) likeText.innerText = isSongLiked(song.id) ? "Hapus dari Lagu yang Disukai" : "Sukai";

      const isDl = isSongDownloaded(song.id);
      if (dlText) dlText.innerText = isDl ? "Hapus unduhan" : "Unduh";
      if (dlIcon) {
        dlIcon.innerHTML = isDl
          ? `<svg class="w-5 h-5 fill-[#1DB954]" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14l-4-4h2.5V8h3v4H16l-4 4z"/></svg>`
          : `<svg class="w-5 h-5 fill-current text-[#b3b3b3]" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>`;
      }

      if (modal) modal.classList.remove('hidden');
    }

    function openTrackMenuById(trackId, e) {
      if (e) e.stopPropagation();
      const song = (currentPlaylist && currentPlaylist.find(s => s.id === trackId))
        || (downloadedSongs && downloadedSongs.find(s => s.id === trackId))
        || (currentSearchResults && currentSearchResults.find(s => s.id === trackId))
        || (activePlaylistContext && activePlaylistContext.tracks && activePlaylistContext.tracks.find(s => s.id === trackId))
        || (activeArtistContext && activeArtistContext.tracks && activeArtistContext.tracks.find(s => s.id === trackId))
        || (playHistory && playHistory.find(s => s.id === trackId));
      if (song) openTrackMenu(song, e);
    }

    function openCurrentTrackMenu() {
      if (currentPlaylist[currentIndex]) {
        openTrackMenu(currentPlaylist[currentIndex]);
      }
    }

    function closeTrackMenu() {
      const modal = document.getElementById('track-menu-modal');
      if (modal) modal.classList.add('hidden');
    }

    function openAccountModal() {
      hapticFeedback('selection');
      const modal = document.getElementById('spotify-account-modal');
      if (modal) modal.classList.remove('hidden');
    }

    function closeAccountModal() {
      hapticFeedback('light');
      const modal = document.getElementById('spotify-account-modal');
      if (modal) modal.classList.add('hidden');
    }

    function shareCurrentSong() {
      if (!currentPlaylist || currentIndex < 0 || currentIndex >= currentPlaylist.length) return;
      shareSong(currentPlaylist[currentIndex]);
    }

    function shareSong(song) {
      if (!song) return;
      hapticFeedback('selection');
      const shareUrl = window.location.origin + window.location.pathname + `?app=music&track=${encodeURIComponent(song.id)}`;
      if (navigator.share) {
        navigator.share({
          title: `${song.title} • ${song.artist}`,
          text: `Dengarkan "${song.title}" oleh ${song.artist} di Spotify`,
          url: shareUrl
        }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl).then(() => {
          showToast("Tautan disalin ke papan klip");
        }).catch(() => {
          showToast("Tautan disalin ke papan klip");
        });
      } else {
        showToast("Tautan disalin ke papan klip");
      }
    }

    function openArtistFromCurrent() {
      const cur = currentPlaylist[currentIndex];
      if (cur && cur.artist) {
        closeNowPlayingModal();
        openArtistView(cur.artist);
      }
    }

    function trackMenuAction(action) {
      const song = selectedTrackForMenu;
      closeTrackMenu();
      if (!song) return;

      if (action === 'play') {
        currentPlaylist.unshift(song);
        playSong(0);
      } else if (action === 'play_next') {
        queue.unshift(song);
        showToast(`"${song.title}" akan diputar berikutnya`);
      } else if (action === 'add_queue') {
        queue.push(song);
        showToast(`"${song.title}" ditambahkan ke antrean`);
      } else if (action === 'add_to_playlist') {
        openSelectPlaylistModal(song);
      } else if (action === 'like') {
        toggleLikeSong(song);
      } else if (action === 'download') {
        if (isSongDownloaded(song.id)) {
          removeDownloadedTrack(song);
        } else {
          downloadOfflineTrack(song);
        }
      } else if (action === 'lyrics') {
        openNowPlayingModal();
        openLyricsSheet();
      } else if (action === 'open_artist') {
        if (song.artist) {
          closeNowPlayingModal();
          openArtistView(song.artist);
        }
      } else if (action === 'share') {
        shareSong(song);
      }
    }

    function openSelectPlaylistModal(song) {
      selectedTrackForMenu = song;
      const modal = document.getElementById('select-playlist-modal');
      const container = document.getElementById('select-playlist-items');
      if (!modal || !container) return;

      const keys = Object.keys(customPlaylists);
      if (keys.length === 0) {
        container.innerHTML = `
          <div class="py-6 text-center text-[#b3b3b3] text-xs">
            <p>Belum ada playlist kustom.</p>
            <button onclick="closeSelectPlaylistModal(); openCreatePlaylistModal();" class="mt-2 text-[#1DB954] font-bold">Buat Playlist Baru Sekarang</button>
          </div>
        `;
      } else {
        container.innerHTML = keys.map(k => `
          <button onclick="addTrackToPlaylist('${escapeHtml(k)}')" class="w-full text-left p-3 rounded-lg hover:bg-white/10 flex items-center justify-between transition-colors">
            <span class="text-xs font-bold text-white">${escapeHtml(k)}</span>
            <span class="text-[10px] text-[#b3b3b3]">${customPlaylists[k].length} lagu</span>
          </button>
        `).join('');
      }

      modal.classList.remove('hidden');
    }

    function closeSelectPlaylistModal() {
      const modal = document.getElementById('select-playlist-modal');
      if (modal) modal.classList.add('hidden');
    }

    function addTrackToPlaylist(playlistName) {
      const song = selectedTrackForMenu;
      closeSelectPlaylistModal();
      if (!song || !customPlaylists[playlistName]) return;

      if (!customPlaylists[playlistName].some(s => s.id === song.id)) {
        customPlaylists[playlistName].push(song);
        try { localStorage.setItem('shedap_custom_playlists', JSON.stringify(customPlaylists)); } catch (e) {}
        showToast(`Ditambahkan ke playlist "${playlistName}"`);
        renderCustomPlaylists();
      } else {
        showToast(`Lagu sudah ada di "${playlistName}"`);
      }
    }

    // ==================== 9. LIKED SONGS & PLAYLISTS MANAGEMENT ====================
    function isSongLiked(songId) {
      return likedSongs.some(s => s.id === songId);
    }

    function toggleLikeCurrentSong() {
      if (currentPlaylist[currentIndex]) {
        toggleLikeSong(currentPlaylist[currentIndex]);
      }
    }

    function toggleLikeSong(song) {
      if (!song) return;
      hapticFeedback('medium');
      const idx = likedSongs.findIndex(s => s.id === song.id);

      if (idx !== -1) {
        likedSongs.splice(idx, 1);
        showToast("Dihapus dari Lagu yang Disukai");
        updateLikeButtons(false);
      } else {
        likedSongs.unshift(song);
        showToast("Disimpan ke Lagu yang Disukai");
        updateLikeButtons(true);
      }

      try { localStorage.setItem('shedap_liked_songs', JSON.stringify(likedSongs)); } catch (e) {}
      renderLikedSongsList();
    }

    function renderLikedSongsList() {
      const countLabel = document.getElementById('liked-count-label');
      if (countLabel) countLabel.innerText = `${likedSongs.length} lagu tersimpan`;
      if (activePlaylistContext && activePlaylistContext.id === 'liked') {
        activePlaylistContext.tracks = [...likedSongs];
        renderPlaylistViewTracks();
      }
    }

    function updateLikeButtons(isLiked) {
      const miniLike = document.getElementById('mini-btn-like');
      const fullLike = document.getElementById('full-btn-like');

      const activeColor = '#1DB954';
      const inactiveColor = '#b3b3b3';

      if (miniLike) miniLike.style.color = isLiked ? activeColor : inactiveColor;
      if (fullLike) fullLike.style.color = isLiked ? activeColor : inactiveColor;
    }

    function playLikedSongsPlaylist() {
      if (likedSongs.length === 0) {
        showToast("Belum ada lagu yang disukai");
        return;
      }
      currentPlaylist = [...likedSongs];
      document.getElementById('full-playlist-name').innerText = "Lagu yang Disukai";
      playSong(0);
      openNowPlayingModal();
    }

    function addToHistory(song) {
      if (!song) return;
      playHistory = playHistory.filter(s => s.id !== song.id);
      playHistory.unshift(song);
      if (playHistory.length > 50) playHistory.pop();
      try { localStorage.setItem('shedap_play_history', JSON.stringify(playHistory)); } catch (e) {}
    }

    function clearHistory() {
      playHistory = [];
      try { localStorage.removeItem('shedap_play_history'); } catch (e) {}
      renderHomeRecents();
      if (activePlaylistContext && activePlaylistContext.id === 'history') {
        activePlaylistContext.tracks = [];
        renderPlaylistViewTracks();
      }
      showToast("Riwayat putar dihapus");
    }

    // ==================== 10. SPOTIFY HOME, SEARCH & LIBRARY RENDERING ====================
    function switchMusicTab(tab) {
      activeMusicTab = tab;
      hapticFeedback('selection');

      // Tutup tampilan detail jika sedang terbuka saat navigasi tab bawah
      const playlistView = document.getElementById('spotify-view-playlist');
      const artistView = document.getElementById('spotify-view-artist');
      if (playlistView) playlistView.classList.add('hidden');
      if (artistView) artistView.classList.add('hidden');

      document.getElementById('spotify-tab-home').classList.toggle('hidden', tab !== 'home');
      document.getElementById('spotify-tab-search').classList.toggle('hidden', tab !== 'search');
      document.getElementById('spotify-tab-library').classList.toggle('hidden', tab !== 'library');

      const navHome = document.getElementById('nav-btn-home');
      const navSearch = document.getElementById('nav-btn-search');
      const navLib = document.getElementById('nav-btn-library');

      if (navHome) navHome.className = tab === 'home' ? 'flex flex-col items-center space-y-1 text-white' : 'flex flex-col items-center space-y-1 text-[#b3b3b3] hover:text-white';
      if (navSearch) navSearch.className = tab === 'search' ? 'flex flex-col items-center space-y-1 text-white' : 'flex flex-col items-center space-y-1 text-[#b3b3b3] hover:text-white';
      if (navLib) navLib.className = tab === 'library' ? 'flex flex-col items-center space-y-1 text-white' : 'flex flex-col items-center space-y-1 text-[#b3b3b3] hover:text-white';

      if (tab === 'home') {
        renderHomeRecents();
      } else if (tab === 'library') {
        setLibraryFilter(currentLibraryFilter || 'playlists');
      }
    }

    function updateGreeting() {
      const el = document.getElementById('home-greeting');
      if (!el) return;
      const hour = new Date().getHours();
      if (hour >= 4 && hour < 11) el.innerText = "Selamat Pagi";
      else if (hour >= 11 && hour < 15) el.innerText = "Selamat Siang";
      else if (hour >= 15 && hour < 18) el.innerText = "Selamat Sore";
      else el.innerText = "Selamat Malam";
    }

    const QUICK_MIX_ITEMS = [
      { id: 'top_indo', title: 'Top Hits Indonesia', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&auto=format&fit=crop&q=80' },
      { id: 'top_global', title: 'Global Top 50', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&auto=format&fit=crop&q=80' },
      { id: 'top_koplo', title: 'Dangdut Koplo Viral', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=150&auto=format&fit=crop&q=80' },
      { id: 'top_akustik', title: 'Akustik Santai', cover: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=150&auto=format&fit=crop&q=80' },
      { id: 'top_lofi', title: 'Lofi Chill Beats', cover: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=150&auto=format&fit=crop&q=80' },
      { id: 'top_nostalgia', title: 'Nostalgia Indonesia', cover: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=150&auto=format&fit=crop&q=80' },
    ];

    function renderQuickMix() {
      const grid = document.getElementById('quick-mix-grid');
      if (!grid) return;
      grid.innerHTML = QUICK_MIX_ITEMS.map(item => `
        <div onclick="openPlaylistView('${item.id}', '${escapeHtml(item.title)}', '${item.cover}')" class="group flex items-center bg-[#242424] hover:bg-[#2e2e2e] rounded-md overflow-hidden cursor-pointer transition-all shadow-md active:scale-98 relative pr-2">
          <div class="w-14 h-14 shrink-0 overflow-hidden bg-[#181818]">
            <img src="${item.cover}" class="w-full h-full object-cover" alt="${escapeHtml(item.title)}" />
          </div>
          <span class="text-xs font-bold text-white px-2.5 truncate flex-1">${escapeHtml(item.title)}</span>
          <div onclick="event.stopPropagation(); loadCuratedCategory('${item.id}', true);" class="w-8 h-8 rounded-full bg-[#1DB954] hover:bg-[#1ed760] flex items-center justify-center text-black shadow-lg opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <svg class="w-4 h-4 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>
          </div>
        </div>
      `).join('');
    }

    const POPULAR_ARTISTS = [
      { name: "Bernadya", photo: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80" },
      { name: "Tulus", photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80" },
      { name: "Sheila On 7", photo: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=200&auto=format&fit=crop&q=80" },
      { name: "Dewa 19", photo: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=200&auto=format&fit=crop&q=80" },
      { name: "Coldplay", photo: "https://images.unsplash.com/photo-1464375117522-1311d6a5b81f?w=200&auto=format&fit=crop&q=80" },
      { name: "Billie Eilish", photo: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=200&auto=format&fit=crop&q=80" },
      { name: "Bruno Mars", photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80" },
      { name: "Sal Priadi", photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&auto=format&fit=crop&q=80" },
      { name: "Denny Caknan", photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&auto=format&fit=crop&q=80" },
      { name: "Taylor Swift", photo: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80" },
      { name: "Mahalini", photo: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80" },
    ];

    function renderPopularArtists() {
      const container = document.getElementById('popular-artists-container');
      if (!container) return;
      container.innerHTML = POPULAR_ARTISTS.map(a => `
        <div onclick="openArtistView(decodeURIComponent('${encodeURIComponent(a.name)}'))" class="flex flex-col items-center space-y-2 cursor-pointer group shrink-0 active:scale-95 transition-all w-20">
          <div class="w-20 h-20 rounded-full overflow-hidden bg-[#242424] shadow-lg group-hover:ring-2 group-hover:ring-[#1DB954] transition-all">
            <img src="${a.photo}" class="w-full h-full object-cover" alt="${escapeHtml(a.name)}" />
          </div>
          <span class="text-xs font-bold text-white text-center truncate w-full group-hover:text-[#1DB954]">${escapeHtml(a.name)}</span>
        </div>
      `).join('');
    }

    const CURATED_PLAYLISTS = [
      { id: 'top_indo', title: 'Top Hits Indonesia 2026', desc: 'Lagu terpopuler tanah air', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80' },
      { id: 'top_global', title: 'Spotify Global Top 50', desc: 'Hits nomor 1 di seluruh dunia', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=80' },
      { id: 'top_koplo', title: 'Dangdut Koplo Horeg', desc: 'Koplo remix trending viral', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&auto=format&fit=crop&q=80' },
      { id: 'top_nostalgia', title: 'Nostalgia 90s - 2000s', desc: 'Band legendaris masa keemasan', cover: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=300&auto=format&fit=crop&q=80' },
    ];

    function renderCuratedPlaylists() {
      const container = document.getElementById('curated-playlists-container');
      if (!container) return;
      container.innerHTML = CURATED_PLAYLISTS.map(p => `
        <div onclick="openPlaylistView('${p.id}', '${escapeHtml(p.title)}', '${p.cover}', '${escapeHtml(p.desc)}')" class="bg-[#181818] hover:bg-[#222222] p-3 rounded-lg cursor-pointer transition-all active:scale-98 space-y-2.5 group relative shadow-md">
          <div class="w-full aspect-square rounded-md overflow-hidden bg-[#242424] relative">
            <img src="${p.cover}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="${escapeHtml(p.title)}" />
            <button onclick="event.stopPropagation(); loadCuratedCategory('${p.id}', true);" class="absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1DB954] hover:bg-[#1ed760] flex items-center justify-center text-black shadow-xl opacity-0 group-hover:opacity-100 group-hover:translate-y-0 translate-y-2 transition-all">
              <svg class="w-5 h-5 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>
            </button>
          </div>
          <div>
            <h4 class="text-xs font-bold text-white truncate">${escapeHtml(p.title)}</h4>
            <p class="text-[10px] text-[#b3b3b3] truncate mt-0.5">${escapeHtml(p.desc)}</p>
          </div>
        </div>
      `).join('');
    }

    function renderHomeRecents() {
      const section = document.getElementById('home-recent-section');
      const container = document.getElementById('home-recent-container');
      if (!section || !container) return;

      if (!playHistory || playHistory.length === 0) {
        section.classList.add('hidden');
        return;
      }

      section.classList.remove('hidden');
      container.innerHTML = playHistory.slice(0, 10).map((song, idx) => {
        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        return `
          <div onclick="playHistoryIndex(${idx})" class="w-32 shrink-0 bg-[#181818] hover:bg-[#222] p-2.5 rounded-lg cursor-pointer transition-all active:scale-95 space-y-2 group shadow-md">
            <div class="w-full aspect-square rounded-md overflow-hidden bg-[#242424] relative">
              <img src="${thumb}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="" />
              <div class="absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full bg-[#1DB954] flex items-center justify-center text-black shadow-lg opacity-0 group-hover:opacity-100 transition-all">
                <svg class="w-4 h-4 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>
              </div>
            </div>
            <div>
              <h4 class="text-xs font-bold text-white truncate">${escapeHtml(song.title)}</h4>
              <p class="text-[10px] text-[#b3b3b3] truncate mt-0.5">${escapeHtml(song.artist)}</p>
            </div>
          </div>
        `;
      }).join('');
    }

    async function loadCuratedCategory(catId, shouldPlay = false) {
      const queries = {
        'top_indo': 'Top Hits Indonesia 2026',
        'top_global': 'Global Top 50 Hits',
        'top_koplo': 'Dangdut Koplo Viral 2026',
        'top_nostalgia': 'Lagu Pop Indonesia 90an 2000an',
        'top_akustik': 'Akustik Indonesia Santai',
        'top_lofi': 'Lofi Hip Hop Study Relax Beats'
      };
      const q = queries[catId] || 'Top Hits Indonesia';

      try {
        const resp = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=30`);
        const data = await resp.json();
        if (data.status === 'success' && data.results && data.results.length > 0) {
          currentPlaylist = data.results;
          const plNameEl = document.getElementById('full-playlist-name');
          if (plNameEl) plNameEl.innerText = queries[catId] || "Spotify Playlist";

          // Preload 4 lagu teratas di background (Spotify Instant Warmup)
          const topIds = data.results.slice(0, 4).map(t => t.id).filter(Boolean);
          if (topIds.length > 0) {
            fetch(`/api/preload?ids=${encodeURIComponent(topIds.join(','))}`).catch(() => {});
          }

          if (shouldPlay) {
            playSong(0);
            openNowPlayingModal();
          }
        }
      } catch (e) {
        console.error("Failed to load category:", e);
      }
    }

    function filterCategory(catId) {
      currentCategory = catId;
      hapticFeedback('selection');
      document.querySelectorAll('#screen-music .spotify-pill').forEach(btn => btn.classList.remove('active'));
      const activeBtn = document.getElementById(`pill-${catId}`);
      if (activeBtn) activeBtn.classList.add('active');

      if (catId === 'all' || catId === 'music') {
        switchMusicTab('home');
      } else if (catId === 'podcast') {
        switchMusicTab('search');
        const searchInput = document.getElementById('spotify-search-input');
        if (searchInput) searchInput.value = 'Podcast Indonesia';
        executeSearch('Podcast Indonesia', false);
      } else {
        openPlaylistView(catId);
      }
    }

    // ==================== DEDICATED SPOTIFY PLAYLIST DETAIL VIEW ====================
    async function openPlaylistView(playlistId, title, cover, desc, queryOverride) {
      hapticFeedback('medium');
      const view = document.getElementById('spotify-view-playlist');
      const tabHome = document.getElementById('spotify-tab-home');
      const tabSearch = document.getElementById('spotify-tab-search');
      const tabLibrary = document.getElementById('spotify-tab-library');
      const artistView = document.getElementById('spotify-view-artist');

      if (tabHome) tabHome.classList.add('hidden');
      if (tabSearch) tabSearch.classList.add('hidden');
      if (tabLibrary) tabLibrary.classList.add('hidden');
      if (artistView) artistView.classList.add('hidden');
      if (view) view.classList.remove('hidden');

      const coverEl = document.getElementById('playlist-view-cover');
      const titleEl = document.getElementById('playlist-view-title');
      const descEl = document.getElementById('playlist-view-desc');
      const countEl = document.getElementById('playlist-view-count');
      const container = document.getElementById('playlist-view-tracks-container');

      if (playlistId === 'liked') {
        title = "Lagu yang Disukai";
        desc = "Semua lagu favorit pilihan kamu tersimpan di sini.";
        cover = "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=300&auto=format&fit=crop&q=80";
        activePlaylistContext = { id: 'liked', title, cover, desc, tracks: [...likedSongs] };
      } else if (playlistId === 'history') {
        title = "Baru Saja Diputar";
        desc = "Riwayat lagu yang baru saja kamu dengarkan.";
        cover = "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80";
        activePlaylistContext = { id: 'history', title, cover, desc, tracks: [...playHistory] };
      } else if (playlistId === 'downloaded') {
        title = "Musik yang Diunduh";
        desc = "Semua musik yang tersimpan di penyimpanan offline.";
        cover = "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=80";
        activePlaylistContext = { id: 'downloaded', title, cover, desc, tracks: [...downloadedSongs] };
      } else if (customPlaylists[playlistId]) {
        title = playlistId;
        desc = `Playlist kustom dibuat oleh kamu (${customPlaylists[playlistId].length} trek).`;
        cover = "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&auto=format&fit=crop&q=80";
        activePlaylistContext = { id: playlistId, title, cover, desc, tracks: [...customPlaylists[playlistId]] };
      } else {
        const curated = CURATED_PLAYLISTS.find(p => p.id === playlistId) || QUICK_MIX_ITEMS.find(q => q.id === playlistId);
        title = title || (curated ? curated.title : 'Playlist Spotify');
        desc = desc || (curated ? (curated.desc || 'Koleksi musik pilihan Spotify') : 'Koleksi musik pilihan');
        cover = cover || (curated ? curated.cover : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80');
        activePlaylistContext = { id: playlistId, title, cover, desc, query: queryOverride || title, tracks: [] };
      }

      if (coverEl) coverEl.src = cover;
      if (titleEl) titleEl.innerText = title;
      if (descEl) descEl.innerText = desc;
      if (countEl) countEl.innerText = `${activePlaylistContext.tracks.length} lagu`;

      if (activePlaylistContext.tracks.length > 0) {
        renderPlaylistViewTracks();
        const topIds = activePlaylistContext.tracks.slice(0, 4).map(t => t.id).filter(Boolean);
        if (topIds.length > 0) {
          fetch(`/api/preload?ids=${encodeURIComponent(topIds.join(','))}`).catch(() => {});
        }
      } else {
        if (container) {
          container.innerHTML = `
            <div class="space-y-3 py-2 animate-pulse">
              ${[1,2,3,4,5,6].map(() => `
                <div class="flex items-center space-x-3 p-2">
                  <div class="w-10 h-10 rounded bg-[#242424] shrink-0"></div>
                  <div class="flex-1 space-y-2">
                    <div class="h-3.5 bg-[#242424] rounded w-3/4"></div>
                    <div class="h-2.5 bg-[#1e1e1e] rounded w-1/2"></div>
                  </div>
                  <div class="w-8 h-2.5 bg-[#1e1e1e] rounded"></div>
                </div>
              `).join('')}
            </div>
          `;
        }
        try {
          const q = activePlaylistContext.query || title;
          const resp = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=30`);
          const data = await resp.json();
          if (data.status === 'success' && data.results) {
            activePlaylistContext.tracks = data.results;
            if (countEl) countEl.innerText = `${data.results.length} lagu`;
            renderPlaylistViewTracks();
            // Preload 4 lagu teratas di background (Spotify Instant Warmup)
            const topTracks = data.results.slice(0, 4).map(t => t.id).filter(Boolean);
            if (topTracks.length > 0) {
              fetch(`/api/preload?ids=${encodeURIComponent(topTracks.join(','))}`).catch(() => {});
            }
          }
        } catch (e) {
          if (container) container.innerHTML = `<div class="py-8 text-center text-xs text-[#FF5C8A]">Gagal memuat lagu playlist.</div>`;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function closePlaylistView() {
      hapticFeedback('light');
      const view = document.getElementById('spotify-view-playlist');
      if (view) view.classList.add('hidden');
      switchMusicTab(activeMusicTab);
      activePlaylistContext = null;
    }

    function toggleSaveCurrentPlaylist() {
      if (!activePlaylistContext) return;
      hapticFeedback('medium');
      const title = activePlaylistContext.title;
      const isSaved = !!customPlaylists[title];
      const btn = document.getElementById('playlist-view-like-btn');
      if (isSaved) {
        delete customPlaylists[title];
        try { localStorage.setItem('shedap_custom_playlists', JSON.stringify(customPlaylists)); } catch (e) {}
        if (btn) btn.className = "text-[#b3b3b3] hover:text-[#1DB954] transition active:scale-90";
        showToast("Dihapus dari Koleksi Kamu");
      } else {
        customPlaylists[title] = [...activePlaylistContext.tracks];
        try { localStorage.setItem('shedap_custom_playlists', JSON.stringify(customPlaylists)); } catch (e) {}
        if (btn) btn.className = "text-[#1DB954] transition active:scale-90";
        showToast("Disimpan ke Koleksi Kamu");
      }
      renderCustomPlaylists();
    }

    function downloadCurrentPlaylist() {
      if (!activePlaylistContext || activePlaylistContext.tracks.length === 0) return;
      hapticFeedback('medium');
      showToast("Mengunduh playlist... Tersedia secara offline");
      activePlaylistContext.tracks.slice(0, 10).forEach(song => {
        if (!isSongDownloaded(song.id)) {
          downloadOfflineTrack(song);
        }
      });
    }

    function openPlaylistOptionsMenu() {
      if (!activePlaylistContext) return;
      hapticFeedback('selection');
      showToast("Opsi Playlist Spotify");
    }

    function renderPlaylistViewTracks() {
      const container = document.getElementById('playlist-view-tracks-container');
      if (!container || !activePlaylistContext) return;

      if (activePlaylistContext.tracks.length === 0) {
        container.innerHTML = `<div class="py-8 text-center text-xs text-[#b3b3b3]">Belum ada trek di playlist ini.</div>`;
        return;
      }

      const currentPlayingId = currentPlaylist[currentIndex]?.id;

      container.innerHTML = activePlaylistContext.tracks.map((song, idx) => {
        const isPlayingThis = (currentPlayingId === song.id);
        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        const durStr = song.duration_str || formatTime(song.duration);

        return `
          <div onclick="playTrackFromPlaylistView(${idx})" class="flex items-center justify-between p-2 rounded-lg hover:bg-white/10 active:bg-white/15 cursor-pointer transition-colors group ${isPlayingThis ? 'bg-white/5' : ''}">
            <div class="flex items-center space-x-3 min-w-0 flex-1 pr-2">
              <div class="w-5 text-center shrink-0">
                ${isPlayingThis 
                  ? `<div class="flex items-end justify-center space-x-[2px] h-3.5 w-3.5 mx-auto">
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-1"></span>
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-2"></span>
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-3"></span>
                     </div>` 
                  : `<span class="text-xs text-[#b3b3b3] font-semibold group-hover:hidden">${idx + 1}</span><span class="text-xs text-white hidden group-hover:inline">▶</span>`
                }
              </div>
              <div class="w-10 h-10 rounded overflow-hidden bg-[#242424] shrink-0">
                <img src="${thumb}" class="w-full h-full object-cover" alt="" />
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-xs font-bold ${isPlayingThis ? 'text-[#1DB954]' : 'text-white'} truncate">${escapeHtml(song.title)}</h4>
                <div class="flex items-center space-x-1.5 mt-0.5">
                  ${isSongDownloaded(song.id) ? `<svg class="w-3.5 h-3.5 fill-[#1DB954] shrink-0" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14l-4-4h2.5V8h3v4H16l-4 4z"/></svg>` : ''}
                  <p class="text-[11px] text-[#b3b3b3] truncate hover:text-white" onclick="event.stopPropagation(); openArtistView(decodeURIComponent('${encodeURIComponent(song.artist)}'));">${escapeHtml(song.artist)}</p>
                </div>
              </div>
            </div>
            <div class="flex items-center space-x-2 shrink-0">
              <span class="text-[11px] font-semibold text-[#b3b3b3]">${durStr}</span>
              <button onclick="openTrackMenuById('${song.id}', event)" class="p-1 text-[#b3b3b3] hover:text-white">
                <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M4.5 10.5c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5S6 12.825 6 12s-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5z"/></svg>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    function playActivePlaylistView() {
      if (!activePlaylistContext || activePlaylistContext.tracks.length === 0) return;
      playTrackFromPlaylistView(0);
    }

    function playTrackFromPlaylistView(idx) {
      if (!activePlaylistContext || !activePlaylistContext.tracks[idx]) return;
      currentPlaylist = [...activePlaylistContext.tracks];
      document.getElementById('full-playlist-name').innerText = activePlaylistContext.title;
      playSong(idx);
      openNowPlayingModal();
    }

    // ==================== DEDICATED SPOTIFY ARTIST DETAIL VIEW ====================
    async function openArtistView(artistName) {
      if (!artistName) return;
      hapticFeedback('medium');
      const view = document.getElementById('spotify-view-artist');
      const tabHome = document.getElementById('spotify-tab-home');
      const tabSearch = document.getElementById('spotify-tab-search');
      const tabLibrary = document.getElementById('spotify-tab-library');
      const playlistView = document.getElementById('spotify-view-playlist');

      if (tabHome) tabHome.classList.add('hidden');
      if (tabSearch) tabSearch.classList.add('hidden');
      if (tabLibrary) tabLibrary.classList.add('hidden');
      if (playlistView) playlistView.classList.add('hidden');
      if (view) view.classList.remove('hidden');

      const bannerBg = document.getElementById('artist-view-banner-bg');
      const nameEl = document.getElementById('artist-view-name');
      const listenersEl = document.getElementById('artist-view-listeners');
      const container = document.getElementById('artist-view-tracks-container');

      const matchedArtist = POPULAR_ARTISTS.find(a => a.name.toLowerCase() === artistName.toLowerCase());
      const photo = matchedArtist ? matchedArtist.photo : `https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80`;

      if (bannerBg) bannerBg.src = photo;
      if (nameEl) nameEl.innerText = artistName;
      if (listenersEl) {
        const pseudoCount = (Math.abs(artistName.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) * 14231) % 9000000 + 1200000;
        listenersEl.innerText = `${pseudoCount.toLocaleString('id-ID')} pendengar bulanan`;
      }

      const isFollowed = followedArtists.includes(artistName);
      updateFollowButtonUI(isFollowed);

      activeArtistContext = { name: artistName, photo, tracks: [] };
      if (container) container.innerHTML = `<div class="py-12 text-center text-xs text-[#b3b3b3]"><span class="animate-pulse font-bold text-[#1DB954]">Memuat lagu populer ${escapeHtml(artistName)}...</span></div>`;

      try {
        const resp = await fetch(`/api/search?q=${encodeURIComponent(artistName + ' lagu terbaik terpopuler')}&limit=25`);
        const data = await resp.json();
        if (data.status === 'success' && data.results) {
          activeArtistContext.tracks = data.results;
          renderArtistViewTracks();
        }
      } catch (e) {
        if (container) container.innerHTML = `<div class="py-8 text-center text-xs text-[#FF5C8A]">Gagal memuat lagu artis.</div>`;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function closeArtistView() {
      hapticFeedback('light');
      const view = document.getElementById('spotify-view-artist');
      if (view) view.classList.add('hidden');
      switchMusicTab(activeMusicTab);
      activeArtistContext = null;
    }

    function toggleFollowArtist() {
      if (!activeArtistContext || !activeArtistContext.name) return;
      const name = activeArtistContext.name;
      const idx = followedArtists.indexOf(name);
      if (idx !== -1) {
        followedArtists.splice(idx, 1);
        showToast(`Batal mengikuti ${name}`);
        updateFollowButtonUI(false);
      } else {
        followedArtists.push(name);
        showToast(`Mengikuti ${name}`);
        updateFollowButtonUI(true);
      }
      try { localStorage.setItem('shedap_followed_artists', JSON.stringify(followedArtists)); } catch (e) {}
      hapticFeedback('selection');
    }

    function updateFollowButtonUI(isFollowed) {
      const btn = document.getElementById('artist-view-follow-btn');
      if (!btn) return;
      if (isFollowed) {
        btn.innerText = "Mengikuti";
        btn.className = "px-4 py-1.5 rounded-full border border-[#1DB954] text-[#1DB954] text-xs font-bold transition active:scale-95 bg-[#1DB954]/10";
      } else {
        btn.innerText = "Ikuti";
        btn.className = "px-4 py-1.5 rounded-full border border-white/30 hover:border-white text-xs font-bold text-white transition active:scale-95";
      }
    }

    function renderArtistViewTracks() {
      const container = document.getElementById('artist-view-tracks-container');
      if (!container || !activeArtistContext) return;

      if (activeArtistContext.tracks.length === 0) {
        container.innerHTML = `<div class="py-8 text-center text-xs text-[#b3b3b3]">Belum ada trek untuk artis ini.</div>`;
        return;
      }

      const currentPlayingId = currentPlaylist[currentIndex]?.id;

      container.innerHTML = activeArtistContext.tracks.slice(0, 10).map((song, idx) => {
        const isPlayingThis = (currentPlayingId === song.id);
        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        const durStr = song.duration_str || formatTime(song.duration);

        return `
          <div onclick="playTrackFromArtistView(${idx})" class="flex items-center justify-between p-2 rounded-lg hover:bg-white/10 active:bg-white/15 cursor-pointer transition-colors group ${isPlayingThis ? 'bg-white/5' : ''}">
            <div class="flex items-center space-x-3 min-w-0 flex-1 pr-2">
              <div class="w-5 text-center shrink-0">
                ${isPlayingThis 
                  ? `<div class="flex items-end justify-center space-x-[2px] h-3.5 w-3.5 mx-auto">
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-1"></span>
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-2"></span>
                       <span class="w-[2.5px] bg-[#1DB954] rounded-full eq-bar-3"></span>
                     </div>` 
                  : `<span class="text-xs text-[#b3b3b3] font-semibold group-hover:hidden">${idx + 1}</span><span class="text-xs text-white hidden group-hover:inline">▶</span>`
                }
              </div>
              <div class="w-10 h-10 rounded overflow-hidden bg-[#242424] shrink-0">
                <img src="${thumb}" class="w-full h-full object-cover" alt="" />
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-xs font-bold ${isPlayingThis ? 'text-[#1DB954]' : 'text-white'} truncate">${escapeHtml(song.title)}</h4>
                <p class="text-[11px] text-[#b3b3b3] truncate mt-0.5">${escapeHtml(song.artist)}</p>
              </div>
            </div>
            <div class="flex items-center space-x-2 shrink-0">
              <span class="text-[11px] font-semibold text-[#b3b3b3]">${durStr}</span>
              <button onclick="openTrackMenuById('${song.id}', event)" class="p-1 text-[#b3b3b3] hover:text-white">
                <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M4.5 10.5c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5S6 12.825 6 12s-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5z"/></svg>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    function playActiveArtistView() {
      if (!activeArtistContext || activeArtistContext.tracks.length === 0) return;
      playTrackFromArtistView(0);
    }

    function playTrackFromArtistView(idx) {
      if (!activeArtistContext || !activeArtistContext.tracks[idx]) return;
      currentPlaylist = [...activeArtistContext.tracks];
      document.getElementById('full-playlist-name').innerText = activeArtistContext.name;
      playSong(idx);
      openNowPlayingModal();
    }

    // ==================== 11. SEARCH & INFINITE PAGINATION ====================
    function handleSearchInput(val) {
      const clearBtn = document.getElementById('btn-clear-search');
      if (clearBtn) clearBtn.classList.toggle('hidden', !val);

      clearTimeout(searchDebounceTimer);
      if (!val.trim()) {
        document.getElementById('search-results-section').classList.add('hidden');
        document.getElementById('browse-genres-section').classList.remove('hidden');
        return;
      }

      searchDebounceTimer = setTimeout(() => {
        executeSearch(val.trim(), false);
      }, 350);
    }

    function clearSearchInput() {
      const input = document.getElementById('spotify-search-input');
      if (input) {
        input.value = '';
        input.focus();
      }
      handleSearchInput('');
    }

    function searchGenre(genreName) {
      const input = document.getElementById('spotify-search-input');
      if (input) input.value = genreName;
      switchMusicTab('search');
      executeSearch(genreName, false);
    }

    function searchArtist(artistName) {
      openArtistView(artistName);
    }

    async function executeSearch(query, isAppend = false) {
      const spinner = document.getElementById('search-spinner');
      const resultsSection = document.getElementById('search-results-section');
      const browseSection = document.getElementById('browse-genres-section');
      const loadMoreBox = document.getElementById('search-load-more-box');

      if (!isAppend) {
        currentSearchOffset = 0;
        lastSearchQuery = query;
      }

      if (spinner) spinner.classList.remove('hidden');
      if (resultsSection) resultsSection.classList.remove('hidden');
      if (browseSection) browseSection.classList.add('hidden');

      try {
        const resp = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=25`);
        const data = await resp.json();

        if (spinner) spinner.classList.add('hidden');

        if (data.status === 'success' && data.results) {
          if (isAppend) {
            renderSearchResults(data.results, true);
          } else {
            renderSearchResults(data.results, false);
          }
          if (loadMoreBox) loadMoreBox.classList.remove('hidden');
        }
      } catch (e) {
        if (spinner) spinner.classList.add('hidden');
        console.error("Search error:", e);
      }
    }

    function loadMoreSearchResults() {
      if (lastSearchQuery) {
        executeSearch(lastSearchQuery, true);
        showToast("Memuat lagu lainnya...");
      }
    }

    function renderSearchResults(songs, isAppend = false) {
      const list = document.getElementById('search-results-list');
      const topResultBox = document.getElementById('search-top-result-box');
      if (!list) return;

      if (!isAppend) {
        currentSearchResults = [...songs];
        list.innerHTML = '';
        if (topResultBox) {
          topResultBox.innerHTML = '';
          topResultBox.classList.add('hidden');
        }
        if (songs.length === 0) {
          list.innerHTML = `<div class="py-12 text-center text-[#b3b3b3] text-xs">Tidak ada lagu yang ditemukan untuk pencarian ini.</div>`;
          return;
        }

        // Spotify's Signature "Hasil Teratas" (Top Result) Card for Song 0
        if (songs.length > 0 && topResultBox) {
          const top = songs[0];
          const topThumb = top.thumbnail || `https://img.youtube.com/vi/${top.id}/hqdefault.jpg`;
          topResultBox.classList.remove('hidden');
          topResultBox.innerHTML = `
            <div class="p-3.5 rounded-xl bg-[#181818] hover:bg-[#222222] transition-all cursor-pointer group relative shadow-xl border border-white/5" onclick="playSearchResult(0)">
              <div class="flex items-center space-x-3.5">
                <div class="w-16 h-16 rounded-lg overflow-hidden bg-[#242424] shadow-md shrink-0">
                  <img src="${topThumb}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="inline-flex items-center px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-[#1DB954] mb-1">
                    Hasil Teratas
                  </div>
                  <h3 class="text-sm font-black text-white truncate">${escapeHtml(top.title)}</h3>
                  <div class="flex items-center space-x-1.5 text-xs text-[#b3b3b3] mt-0.5">
                    <span class="px-1.5 py-0.2 rounded bg-white/10 text-[9px] font-bold text-white uppercase">Lagu</span>
                    <span class="truncate hover:underline cursor-pointer" onclick="event.stopPropagation(); openArtistView(decodeURIComponent('${encodeURIComponent(top.artist)}'));">${escapeHtml(top.artist)}</span>
                  </div>
                </div>
                <button class="w-11 h-11 rounded-full bg-[#1DB954] hover:bg-[#1ed760] flex items-center justify-center text-black shadow-xl hover:scale-105 active:scale-95 transition-all shrink-0">
                  <svg class="w-5 h-5 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>
                </button>
              </div>
            </div>
          `;
        }
      } else {
        currentSearchResults = currentSearchResults.concat(songs);
      }

      const tracksToRender = (!isAppend && songs.length > 0) ? songs.slice(1) : songs;

      tracksToRender.forEach((song) => {
        const isPlayingThis = (currentPlaylist[currentIndex]?.id === song.id);
        const itemEl = document.createElement('div');
        itemEl.className = `flex items-center justify-between p-2 rounded-lg hover:bg-white/10 active:bg-white/15 cursor-pointer transition-colors group ${isPlayingThis ? 'bg-white/5' : ''}`;
        itemEl.onclick = () => {
          currentPlaylist = [song, ...songs.filter(s => s.id !== song.id)];
          document.getElementById('full-playlist-name').innerText = "Hasil Pencarian";
          playSong(0);
          openNowPlayingModal();
        };

        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        const durStr = song.duration_str || formatTime(song.duration);

        itemEl.innerHTML = `
          <div class="flex items-center space-x-3 min-w-0 flex-1 pr-2">
            <div class="w-10 h-10 rounded overflow-hidden bg-[#242424] shrink-0 relative">
              <img src="${thumb}" class="w-full h-full object-cover" alt="" />
              ${isPlayingThis ? `
                <div class="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <div class="flex items-end justify-center space-x-[2px] h-3.5 w-3.5">
                    <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-1"></span>
                    <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-2"></span>
                    <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-3"></span>
                  </div>
                </div>` : ''}
            </div>
            <div class="min-w-0 flex-1">
              <h4 class="text-xs font-bold ${isPlayingThis ? 'text-[#1DB954]' : 'text-white'} truncate">${escapeHtml(song.title)}</h4>
              <div class="flex items-center space-x-1.5 mt-0.5">
                ${isSongDownloaded(song.id) ? `<svg class="w-3.5 h-3.5 fill-[#1DB954] shrink-0" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14l-4-4h2.5V8h3v4H16l-4 4z"/></svg>` : ''}
                <p class="text-[11px] text-[#b3b3b3] truncate hover:text-white" onclick="event.stopPropagation(); openArtistView(decodeURIComponent('${encodeURIComponent(song.artist)}'));">${escapeHtml(song.artist)}</p>
              </div>
            </div>
          </div>
          <div class="flex items-center space-x-2 shrink-0">
            <span class="text-[11px] font-semibold text-[#b3b3b3]">${durStr}</span>
            <button onclick="openTrackMenuById('${song.id}', event)" class="p-1 text-[#b3b3b3] hover:text-white">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M4.5 10.5c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5S6 12.825 6 12s-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5z"/></svg>
            </button>
          </div>
        `;
        list.appendChild(itemEl);
      });
    }

    function playSearchResult(idx) {
      if (!currentSearchResults || idx < 0 || idx >= currentSearchResults.length) return;
      const picked = currentSearchResults[idx];
      currentPlaylist = [picked, ...currentSearchResults.filter(s => s.id !== picked.id)];
      const nameEl = document.getElementById('full-playlist-name');
      if (nameEl) nameEl.innerText = "Hasil Pencarian";
      playSong(0);
      openNowPlayingModal();
    }

    // ==================== 12. LIBRARY SUB-TABS & OFFLINE SONGS ====================
    function setLibraryFilter(filter) {
      hapticFeedback('selection');
      currentLibraryFilter = filter;
      document.querySelectorAll('#spotify-tab-library .spotify-pill').forEach(b => b.classList.remove('active'));
      const activeBtn = document.getElementById(`lib-filter-${filter}`);
      if (activeBtn) activeBtn.classList.add('active');

      const secPlaylists = document.getElementById('lib-section-playlists');
      const secArtists = document.getElementById('lib-section-artists');
      const secDownloaded = document.getElementById('lib-section-downloaded');

      if (secPlaylists) secPlaylists.classList.toggle('hidden', filter !== 'playlists');
      if (secArtists) secArtists.classList.toggle('hidden', filter !== 'artists');
      if (secDownloaded) secDownloaded.classList.toggle('hidden', filter !== 'downloaded');

      if (filter === 'playlists') {
        renderCustomPlaylists();
      } else if (filter === 'artists') {
        renderFollowedArtistsList();
      } else if (filter === 'downloaded') {
        renderDownloadedSongsList();
        fetchOfflineSongs();
      }
    }

    function renderCustomPlaylists() {
      const container = document.getElementById('custom-playlists-container');
      const countLabel = document.getElementById('liked-count-label');
      if (countLabel) countLabel.innerText = `${likedSongs.length} lagu tersimpan`;
      if (!container) return;

      const keys = Object.keys(customPlaylists);
      if (keys.length === 0) {
        container.innerHTML = `
          <div onclick="openCreatePlaylistModal()" class="p-3 bg-[#181818] hover:bg-[#222222] rounded-lg flex items-center space-x-3.5 cursor-pointer transition border border-dashed border-white/10 active:scale-98">
            <div class="w-12 h-12 rounded bg-white/10 flex items-center justify-center text-white text-xl shrink-0 font-bold">
              +
            </div>
            <div>
              <h4 class="text-xs font-bold text-white">Buat Playlist Baru</h4>
              <p class="text-[10px] text-[#b3b3b3]">Kumpulkan lagu favoritmu di sini</p>
            </div>
          </div>
        `;
        return;
      }

      container.innerHTML = keys.map(k => {
        const count = customPlaylists[k].length;
        return `
          <div onclick="openPlaylistView(decodeURIComponent('${encodeURIComponent(k)}'))" class="p-3 bg-[#181818] hover:bg-[#242424] rounded-lg flex items-center justify-between cursor-pointer transition-all active:scale-98">
            <div class="flex items-center space-x-3.5 min-w-0 flex-1">
              <div class="w-12 h-12 rounded bg-white/10 flex items-center justify-center text-white text-xl shrink-0">
                🎵
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-xs font-bold text-white truncate">${escapeHtml(k)}</h4>
                <p class="text-[10px] text-[#b3b3b3]">Playlist • ${count} lagu</p>
              </div>
            </div>
            <button onclick="event.stopPropagation(); playCustomPlaylist(decodeURIComponent('${encodeURIComponent(k)}'));" class="w-9 h-9 rounded-full bg-[#1DB954] hover:bg-[#1ed760] flex items-center justify-center text-black shadow active:scale-95 transition shrink-0">
              <svg class="w-4 h-4 fill-black ml-0.5" viewBox="0 0 24 24"><path d="M7.05 3.606l13.49 7.788a.7.7 0 010 1.212L7.05 20.394A.7.7 0 016 19.788V4.212a.7.7 0 011.05-.606z"/></svg>
            </button>
          </div>
        `;
      }).join('');
    }

    function playCustomPlaylist(name) {
      const songs = customPlaylists[name];
      if (!songs || songs.length === 0) {
        showToast(`Playlist "${name}" masih kosong`, 'ℹ️');
        return;
      }
      currentPlaylist = [...songs];
      document.getElementById('full-playlist-name').innerText = name;
      playSong(0);
      openNowPlayingModal();
    }

    function renderFollowedArtistsList() {
      const container = document.getElementById('followed-artists-container');
      if (!container) return;

      if (!followedArtists || followedArtists.length === 0) {
        container.innerHTML = `
          <div class="py-14 text-center space-y-3 px-4">
            <div class="w-16 h-16 rounded-full bg-[#242424] flex items-center justify-center mx-auto text-[#b3b3b3]">
              <svg class="w-8 h-8 fill-current" viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
            </div>
            <h3 class="text-sm font-bold text-white">Belum ada artis yang diikuti</h3>
            <p class="text-xs text-[#b3b3b3] max-w-xs mx-auto leading-relaxed">
              Cari artis favorit kamu dan ketuk "Ikuti" untuk menambahkannya ke koleksi.
            </p>
            <button onclick="switchMusicTab('search')" class="mt-2 px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-xs transition active:scale-95">
              Cari Artis
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = followedArtists.map((artistName) => {
        const matched = POPULAR_ARTISTS.find(a => a.name.toLowerCase() === artistName.toLowerCase());
        const photo = matched ? matched.photo : `https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=200&auto=format&fit=crop&q=80`;
        return `
          <div onclick="openArtistView(decodeURIComponent('${encodeURIComponent(artistName)}'))" class="flex items-center space-x-3.5 p-2 rounded-lg hover:bg-white/10 cursor-pointer transition-colors active:scale-98">
            <div class="w-12 h-12 rounded-full overflow-hidden bg-[#242424] shrink-0 shadow">
              <img src="${photo}" class="w-full h-full object-cover" alt="" />
            </div>
            <div class="min-w-0 flex-1">
              <h4 class="text-xs font-bold text-white truncate">${escapeHtml(artistName)}</h4>
              <p class="text-[11px] text-[#b3b3b3] mt-0.5">Artis</p>
            </div>
          </div>
        `;
      }).join('');
    }

    function renderDownloadedSongsList() {
      const container = document.getElementById('downloaded-songs-list');
      const countLabel = document.getElementById('downloaded-count-label');
      if (countLabel) countLabel.innerText = `${downloadedSongs.length} lagu diunduh`;
      if (!container) return;

      if (!downloadedSongs || downloadedSongs.length === 0) {
        container.innerHTML = `
          <div class="py-14 text-center space-y-3 px-4">
            <div class="w-16 h-16 rounded-full bg-[#242424] flex items-center justify-center mx-auto text-[#b3b3b3]">
              <svg class="w-8 h-8 fill-current" viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm1 14.59l3.3-3.3 1.41 1.42L12 20.41l-5.71-5.7 1.41-1.42 3.3 3.3V5h2z"/></svg>
            </div>
            <h3 class="text-sm font-bold text-white">Belum ada musik yang diunduh</h3>
            <p class="text-xs text-[#b3b3b3] max-w-xs mx-auto leading-relaxed">
              Untuk mendengarkan lagu saat offline tanpa kuota internet, ketuk ikon tiga titik (⋯) pada lagu lalu pilih "Unduh".
            </p>
            <button onclick="switchMusicTab('search')" class="mt-2 px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-xs transition active:scale-95">
              Jelajahi Musik
            </button>
          </div>
        `;
        return;
      }

      container.innerHTML = downloadedSongs.map((song, idx) => {
        const isPlayingThis = (currentPlaylist[currentIndex]?.id === song.id);
        const thumb = song.thumbnail || `https://img.youtube.com/vi/${song.id}/hqdefault.jpg`;
        const durStr = song.duration_str || formatTime(song.duration);
        return `
          <div onclick="playDownloadedSongIndex(${idx})" class="flex items-center justify-between p-2 rounded-lg hover:bg-white/10 active:bg-white/15 cursor-pointer transition-colors group ${isPlayingThis ? 'bg-white/5' : ''}">
            <div class="flex items-center space-x-3 min-w-0 flex-1 pr-2">
              <div class="w-10 h-10 rounded overflow-hidden bg-[#242424] shrink-0 relative">
                <img src="${thumb}" class="w-full h-full object-cover" alt="" />
                ${isPlayingThis ? `
                  <div class="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <div class="flex items-end justify-center space-x-[2px] h-3.5 w-3.5">
                      <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-1"></span>
                      <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-2"></span>
                      <span class="w-[2px] bg-[#1DB954] rounded-full eq-bar-3"></span>
                    </div>
                  </div>` : ''}
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-xs font-bold ${isPlayingThis ? 'text-[#1DB954]' : 'text-white'} truncate">${escapeHtml(song.title)}</h4>
                <div class="flex items-center space-x-1.5 mt-0.5">
                  <svg class="w-3.5 h-3.5 fill-[#1DB954] shrink-0" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14l-4-4h2.5V8h3v4H16l-4 4z"/></svg>
                  <p class="text-[11px] text-[#b3b3b3] truncate">${escapeHtml(song.artist)}</p>
                </div>
              </div>
            </div>
            <div class="flex items-center space-x-2 shrink-0">
              <span class="text-[11px] font-semibold text-[#b3b3b3]">${durStr}</span>
              <button onclick="openTrackMenuById('${song.id}', event)" class="p-1 text-[#b3b3b3] hover:text-white">
                <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M4.5 10.5c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5S6 12.825 6 12s-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5zm7.5 0c-.825 0-1.5.675-1.5 1.5s.675 1.5 1.5 1.5 1.5-.675 1.5-1.5-.675-1.5-1.5-1.5z"/></svg>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    function playDownloadedSongIndex(idx) {
      if (!downloadedSongs || !downloadedSongs[idx]) return;
      currentPlaylist = [...downloadedSongs];
      document.getElementById('full-playlist-name').innerText = 'Musik yang Diunduh';
      playSong(idx);
      openNowPlayingModal();
    }

    async function fetchOfflineSongs() {
      try {
        const resp = await fetch('/api/offline-songs');
        const data = await resp.json();
        if (data.status === 'success' && Array.isArray(data.songs)) {
          downloadedSongs = data.songs;
          try { localStorage.setItem('shedap_downloaded_songs', JSON.stringify(downloadedSongs)); } catch (e) {}
        }
      } catch (e) {
        console.warn('Gagal memuat lagu offline dari server:', e);
      }
      renderDownloadedSongsList();
    }

    async function downloadOfflineTrack(song) {
      if (!song) return;
      showToast(`Mengunduh "${song.title}"...`, '⬇️');
      try {
        const tgUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
        const chatId = tgUser?.id || null;
        const resp = await fetch('/api/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: song.id,
            title: song.title,
            artist: song.artist,
            chat_id: chatId
          })
        });
        const data = await resp.json();
        if (data.status === 'success') {
          showToast(`Tersimpan offline: "${song.title}"`, '✅');
          song.is_offline = true;
          song.local_url = data.file_url;
          if (!downloadedSongs.some(s => s.id === song.id)) {
            downloadedSongs.unshift({
              id: song.id,
              title: song.title,
              artist: song.artist,
              thumbnail: song.thumbnail,
              duration: song.duration,
              duration_str: song.duration_str,
              url: data.file_url,
              is_offline: true
            });
            try { localStorage.setItem('shedap_downloaded_songs', JSON.stringify(downloadedSongs)); } catch (e) {}
          }
          renderDownloadedSongsList();
        } else {
          showToast(data.message || 'Gagal mengunduh', '⚠️');
        }
      } catch (e) {
        showToast('Gagal mengunduh lagu', '⚠️');
      }
    }

    async function removeDownloadedTrack(song) {
      if (!song) return;
      try {
        const resp = await fetch(`/api/offline-songs/${song.id}`, { method: 'DELETE' });
        const data = await resp.json();
        if (data.status === 'success') {
          downloadedSongs = downloadedSongs.filter(s => s.id !== song.id);
          try { localStorage.setItem('shedap_downloaded_songs', JSON.stringify(downloadedSongs)); } catch (e) {}
          showToast(`Unduhan "${song.title}" dihapus`, '🗑️');
          renderDownloadedSongsList();
        } else {
          showToast('Gagal menghapus unduhan', '⚠️');
        }
      } catch (e) {
        showToast('Gagal menghapus unduhan', '⚠️');
      }
    }

    async function loadAndPlayTrackById(trackId) {
      if (!trackId) return;
      showToast("Memuat lagu...", "⚡");
      try {
        const local = downloadedSongs.find(s => s.id === trackId);
        if (local) {
          currentPlaylist = [local];
          const nameEl = document.getElementById('full-playlist-name');
          if (nameEl) nameEl.innerText = local.title || "Lagu Pilihan";
          playSong(0);
          openNowPlayingModal();
          return;
        }

        const resp = await fetch(`/api/stream?id=${encodeURIComponent(trackId)}`);
        const data = await resp.json();
        if (data.status === 'success') {
          const track = {
            id: trackId,
            title: data.title || 'Lagu Pilihan',
            artist: data.artist || 'Artis',
            duration: data.duration,
            duration_str: data.duration_str,
            thumbnail: `https://img.youtube.com/vi/${trackId}/hqdefault.jpg`,
            url: data.url,
            is_offline: data.is_local || false
          };
          currentPlaylist = [track];
          const nameEl = document.getElementById('full-playlist-name');
          if (nameEl) nameEl.innerText = track.title;
          playSong(0);
          openNowPlayingModal();
        } else {
          showToast(data.message || "Lagu tidak ditemukan", "⚠️");
        }
      } catch (err) {
        console.warn("Gagal memuat deep-link track:", err);
        showToast("Gagal memuat lagu dari tautan", "⚠️");
      }
    }

    function playHistoryIndex(idx) {
      currentPlaylist = [...playHistory];
      document.getElementById('full-playlist-name').innerText = 'Baru Saja Diputar';
      playSong(idx);
      openNowPlayingModal();
    }

    // ==================== 13. QUEUE RENDERING ====================
    function renderQueue() {
      const curCard = document.getElementById('queue-current-card');
      const list = document.getElementById('queue-items-list');

      const curSong = currentPlaylist[currentIndex];
      if (curCard && curSong) {
        const thumb = curSong.thumbnail || `https://img.youtube.com/vi/${curSong.id}/hqdefault.jpg`;
        curCard.innerHTML = `
          <div class="w-10 h-10 rounded bg-[#181818] overflow-hidden shrink-0">
            <img src="${thumb}" class="w-full h-full object-cover" />
          </div>
          <div class="min-w-0 flex-1">
            <h4 class="text-xs font-bold text-white truncate">${escapeHtml(curSong.title)}</h4>
            <p class="text-[11px] text-[#b3b3b3] truncate">${escapeHtml(curSong.artist)}</p>
          </div>
          <div class="flex items-center space-x-1">
            <span class="w-1.5 h-3 bg-[#1DB954] eq-bar-1 rounded-full"></span>
            <span class="w-1.5 h-4 bg-[#1DB954] eq-bar-2 rounded-full"></span>
            <span class="w-1.5 h-2 bg-[#1DB954] eq-bar-3 rounded-full"></span>
          </div>
        `;
      }

      if (list) {
        if (queue.length === 0) {
          list.innerHTML = `<div class="py-6 text-center text-[#b3b3b3] text-xs">Antrean kosong. Lagu berikutnya akan diputar dari playlist.</div>`;
          return;
        }
        list.innerHTML = queue.map((song, idx) => `
          <div class="flex items-center justify-between p-2 rounded-lg bg-[#242424] hover:bg-[#2e2e2e]">
            <div class="min-w-0 flex-1 pr-2">
              <h5 class="text-xs font-bold text-white truncate">${escapeHtml(song.title)}</h5>
              <p class="text-[10px] text-[#b3b3b3] truncate">${escapeHtml(song.artist)}</p>
            </div>
            <button onclick="removeQueueItem(${idx})" class="text-xs text-[#b3b3b3] hover:text-white px-2">✕</button>
          </div>
        `).join('');
      }
    }

    function removeQueueItem(idx) {
      queue.splice(idx, 1);
      renderQueue();
    }

    function clearQueue() {
      queue = [];
      renderQueue();
      showToast("Antrean dikosongkan");
    }

    function renderCurrentListView() {
      const plView = document.getElementById('spotify-view-playlist');
      if (plView && !plView.classList.contains('hidden')) {
        renderPlaylistViewTracks();
      }
      const artistView = document.getElementById('spotify-view-artist');
      if (artistView && !artistView.classList.contains('hidden')) {
        renderArtistViewTracks();
      }
      if (activeMusicTab === 'library') {
        const likedView = document.getElementById('liked-songs-view');
        if (likedView && !likedView.classList.contains('hidden')) {
          renderLikedSongsList();
        } else if (currentLibraryFilter === 'downloaded') {
          renderDownloadedSongsList();
        } else if (currentLibraryFilter === 'playlists') {
          renderCustomPlaylists();
        } else if (currentLibraryFilter === 'artists') {
          renderFollowedArtistsList();
        }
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
