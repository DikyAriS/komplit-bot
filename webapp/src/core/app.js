})();
    // ==================== 16. TOUCH GESTURES & KEYBOARD SHORTCUTS ====================
    function initTouchGestures() {
      // Swipe down to dismiss modals (Now Playing, Lyrics, Queue)
      function attachSwipeDownDismiss(elemId, dismissFn, scrollCheck = false) {
        const el = document.getElementById(elemId);
        if (!el) return;
        let startY = 0, startX = 0, isTracking = false;

        el.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          if (scrollCheck && el.scrollTop > 5) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          isTracking = true;
        }, { passive: true });

        el.addEventListener('touchend', (e) => {
          if (!isTracking) return;
          isTracking = false;
          const endX = e.changedTouches[0].clientX;
          const endY = e.changedTouches[0].clientY;
          const dy = endY - startY;
          const dx = Math.abs(endX - startX);
          if (dy > 70 && dy > dx * 1.3) {
            hapticFeedback('medium');
            dismissFn();
          }
        }, { passive: true });
      }

      attachSwipeDownDismiss('now-playing-modal', closeNowPlayingModal, true);
      attachSwipeDownDismiss('lyrics-sheet', closeLyricsSheet, true);
      attachSwipeDownDismiss('queue-modal', closeQueueModal, true);

      // Horizontal swipe to skip songs on album cover & mini player
      function attachHorizontalSwipe(elemId) {
        const el = document.getElementById(elemId);
        if (!el) return;
        let startX = 0, startY = 0, isTracking = false;

        el.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
          isTracking = true;
        }, { passive: true });

        el.addEventListener('touchend', (e) => {
          if (!isTracking) return;
          isTracking = false;
          const endX = e.changedTouches[0].clientX;
          const endY = e.changedTouches[0].clientY;
          const dx = endX - startX;
          const dy = Math.abs(endY - startY);

          if (Math.abs(dx) > 50 && Math.abs(dx) > dy * 1.3) {
            if (dx < 0) {
              playNext();
            } else {
              playPrev();
            }
          }
        }, { passive: true });
      }

      attachHorizontalSwipe('full-cover');
      attachHorizontalSwipe('spotify-mini-player');
    }

    // ==================== 16. INITIALIZATION & ROUTING ====================
    window.addEventListener('DOMContentLoaded', () => {
      initAudioEvents();
      initTouchGestures();
      updateGreeting();
      renderQuickMix();
      renderPopularArtists();
      renderCuratedPlaylists();
      renderHomeRecents();
      renderFormatChips();
      updateHomeMiniBar();
      fetchOfflineSongs();

      // Deep-link routing (?app=music, ?app=converter, ?app=kompress, ?app=home, or default to Home Launcher)
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const target = urlParams.get('app') || (window.location.hash ? window.location.hash.replace('#', '') : null);
        const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
        const appToOpen = target || startParam;

        if (appToOpen === 'music') {
          openApp('music');
          const trackParam = urlParams.get('track') || urlParams.get('id');
          if (trackParam && typeof loadAndPlayTrackById === 'function') {
            loadAndPlayTrackById(trackParam);
          }
        } else if (appToOpen === 'converter') {
          openApp('converter');
        } else if (appToOpen === 'kompress') {
          openApp('kompress');
        } else if (appToOpen === 'english') {
          openApp('english');
        } else if (appToOpen === 'downloader') {
          openApp('downloader');
        } else if (appToOpen === 'transcribe') {
          openApp('transcribe');
        } else if (appToOpen === 'dompet') {
          openApp('dompet');
        } else if (appToOpen === 'qr') {
          openApp('qr');
        } else if (appToOpen === 'invoice') {
          openApp('invoice');
        } else if (appToOpen === 'cv') {
          openApp('cv');
        } else if (appToOpen === 'pdf') {
          openApp('pdf');
        } else if (appToOpen === 'kartu') {
          openApp('kartu');
        } else if (appToOpen === 'pasfoto') {
          openApp('pasfoto');
        } else if (appToOpen === 'habit') {
          openApp('habit');
        } else if (appToOpen === 'brankas') {
          openApp('brankas');
        } else {
          goHome();
        }
      } catch (err) {
        console.warn('Routing error:', err);
        goHome();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight') {
        if (audioPlayer && audioPlayer.src) {
          e.preventDefault();
          audioPlayer.currentTime = Math.min(audioPlayer.duration || 9999, audioPlayer.currentTime + 5);
          hapticFeedback('selection');
        }
      } else if (e.code === 'ArrowLeft') {
        if (audioPlayer && audioPlayer.src) {
          e.preventDefault();
          audioPlayer.currentTime = Math.max(0, audioPlayer.currentTime - 5);
          hapticFeedback('selection');
        }
      } else if (e.code === 'ArrowUp') {
        if (audioPlayer) {
          e.preventDefault();
          audioPlayer.volume = Math.min(1.0, Math.round((audioPlayer.volume + 0.1) * 10) / 10);
          showToast(`Volume: ${Math.round(audioPlayer.volume * 100)}%`, "🔊");
        }
      } else if (e.code === 'ArrowDown') {
        if (audioPlayer) {
          e.preventDefault();
          audioPlayer.volume = Math.max(0.0, Math.round((audioPlayer.volume - 0.1) * 10) / 10);
          showToast(`Volume: ${Math.round(audioPlayer.volume * 100)}%`, audioPlayer.volume === 0 ? "🔇" : "🔉");
        }
      } else if (e.code === 'KeyJ' || e.code === 'KeyN') {
        e.preventDefault();
        playNext();
      } else if (e.code === 'KeyK' || e.code === 'KeyP') {
        e.preventDefault();
        playPrev();
      } else if (e.code === 'KeyM') {
        if (audioPlayer) {
          audioPlayer.muted = !audioPlayer.muted;
          showToast(audioPlayer.muted ? "Audio Dibisukan" : "Audio Bersuara", audioPlayer.muted ? "🔇" : "🔊");
        }
      } else if (e.code === 'KeyL') {
        const lyricsSheet = document.getElementById('lyrics-sheet');
        if (lyricsSheet) {
          if (lyricsSheet.classList.contains('translate-y-full')) {
            openLyricsSheet();
          } else {
            closeLyricsSheet();
          }
        }
      } else if (e.code === 'Escape') {
        // Modal dismiss chain in priority order
        const trackMenu = document.getElementById('track-menu-modal');
        if (trackMenu && !trackMenu.classList.contains('hidden')) {
          closeTrackMenu(); return;
        }
        const lyricsSheet = document.getElementById('lyrics-sheet');
        if (lyricsSheet && !lyricsSheet.classList.contains('translate-y-full')) {
          closeLyricsSheet(); return;
        }
        const queueModal = document.getElementById('queue-modal');
        if (queueModal && !queueModal.classList.contains('translate-y-full')) {
          closeQueueModal(); return;
        }
        const accountModal = document.getElementById('spotify-account-modal');
        if (accountModal && !accountModal.classList.contains('hidden')) {
          closeAccountModal(); return;
        }
        const createPlModal = document.getElementById('create-playlist-modal');
        if (createPlModal && !createPlModal.classList.contains('hidden')) {
          closeCreatePlaylistModal(); return;
        }
        const selectPlModal = document.getElementById('select-playlist-modal');
        if (selectPlModal && !selectPlModal.classList.contains('hidden')) {
          closeSelectPlaylistModal(); return;
        }
        const nowPlayingModal = document.getElementById('now-playing-modal');
        if (nowPlayingModal && !nowPlayingModal.classList.contains('translate-y-full')) {
          closeNowPlayingModal(); return;
        }
      }
    });
