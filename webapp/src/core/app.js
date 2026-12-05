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

      if (typeof closeNowPlayingModal === 'function') attachSwipeDownDismiss('now-playing-modal', closeNowPlayingModal, true);
      if (typeof closeLyricsSheet === 'function') attachSwipeDownDismiss('lyrics-sheet', closeLyricsSheet, true);
      if (typeof closeQueueModal === 'function') attachSwipeDownDismiss('queue-modal', closeQueueModal, true);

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
              if (typeof playNext === 'function') playNext();
            } else {
              if (typeof playPrev === 'function') playPrev();
            }
          }
        }, { passive: true });
      }

      attachHorizontalSwipe('full-cover');
      attachHorizontalSwipe('spotify-mini-player');
    }

    // ==================== 16. INITIALIZATION & ROUTING ====================
    window.addEventListener('DOMContentLoaded', async () => {
      updateHomeMiniBar();

      // Deep-link routing (?app=music, ?app=converter, ?app=kompress, ?app=home, or default to Home Launcher)
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const target = urlParams.get('app') || (window.location.hash ? window.location.hash.replace('#', '') : null);
        const startParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
        const appToOpen = target || startParam;

        if (appToOpen && window.APP_REGISTRY && window.APP_REGISTRY[appToOpen]) {
          await openApp(appToOpen);
          if (appToOpen === 'music') {
            const trackParam = urlParams.get('track') || urlParams.get('id');
            if (trackParam && typeof loadAndPlayTrackById === 'function') {
              loadAndPlayTrackById(trackParam);
            }
          }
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
      const hasAudio = typeof audioPlayer !== 'undefined' && audioPlayer;

      if (e.code === 'Space') {
        if (typeof togglePlayPause === 'function') {
          e.preventDefault();
          togglePlayPause();
        }
      } else if (e.code === 'ArrowRight') {
        if (hasAudio && audioPlayer.src) {
          e.preventDefault();
          audioPlayer.currentTime = Math.min(audioPlayer.duration || 9999, audioPlayer.currentTime + 5);
          hapticFeedback('selection');
        }
      } else if (e.code === 'ArrowLeft') {
        if (hasAudio && audioPlayer.src) {
          e.preventDefault();
          audioPlayer.currentTime = Math.max(0, audioPlayer.currentTime - 5);
          hapticFeedback('selection');
        }
      } else if (e.code === 'ArrowUp') {
        if (hasAudio) {
          e.preventDefault();
          audioPlayer.volume = Math.min(1.0, Math.round((audioPlayer.volume + 0.1) * 10) / 10);
          showToast(`Volume: ${Math.round(audioPlayer.volume * 100)}%`, '🔊');
        }
      } else if (e.code === 'ArrowDown') {
        if (hasAudio) {
          e.preventDefault();
          audioPlayer.volume = Math.max(0.0, Math.round((audioPlayer.volume - 0.1) * 10) / 10);
          showToast(`Volume: ${Math.round(audioPlayer.volume * 100)}%`, audioPlayer.volume === 0 ? '🔇' : '🔉');
        }
      } else if (e.code === 'KeyJ' || e.code === 'KeyN') {
        if (typeof playNext === 'function') {
          e.preventDefault();
          playNext();
        }
      } else if (e.code === 'KeyK' || e.code === 'KeyP') {
        if (typeof playPrev === 'function') {
          e.preventDefault();
          playPrev();
        }
      } else if (e.code === 'KeyM') {
        if (hasAudio) {
          audioPlayer.muted = !audioPlayer.muted;
          showToast(audioPlayer.muted ? 'Audio Dibisukan' : 'Audio Bersuara', audioPlayer.muted ? '🔇' : '🔊');
        }
      } else if (e.code === 'KeyL') {
        const lyricsSheet = document.getElementById('lyrics-sheet');
        if (lyricsSheet && typeof openLyricsSheet === 'function' && typeof closeLyricsSheet === 'function') {
          if (lyricsSheet.classList.contains('translate-y-full')) {
            openLyricsSheet();
          } else {
            closeLyricsSheet();
          }
        }
      } else if (e.code === 'Escape') {
        const trackMenu = document.getElementById('track-menu-modal');
        if (trackMenu && !trackMenu.classList.contains('hidden') && typeof closeTrackMenu === 'function') {
          closeTrackMenu(); return;
        }
        const lyricsSheet = document.getElementById('lyrics-sheet');
        if (lyricsSheet && !lyricsSheet.classList.contains('translate-y-full') && typeof closeLyricsSheet === 'function') {
          closeLyricsSheet(); return;
        }
        const queueModal = document.getElementById('queue-modal');
        if (queueModal && !queueModal.classList.contains('translate-y-full') && typeof closeQueueModal === 'function') {
          closeQueueModal(); return;
        }
        const accountModal = document.getElementById('spotify-account-modal');
        if (accountModal && !accountModal.classList.contains('hidden') && typeof closeAccountModal === 'function') {
          closeAccountModal(); return;
        }
        const createPlModal = document.getElementById('create-playlist-modal');
        if (createPlModal && !createPlModal.classList.contains('hidden') && typeof closeCreatePlaylistModal === 'function') {
          closeCreatePlaylistModal(); return;
        }
        const selectPlModal = document.getElementById('select-playlist-modal');
        if (selectPlModal && !selectPlModal.classList.contains('hidden') && typeof closeSelectPlaylistModal === 'function') {
          closeSelectPlaylistModal(); return;
        }
        const nowPlayingModal = document.getElementById('now-playing-modal');
        if (nowPlayingModal && !nowPlayingModal.classList.contains('translate-y-full') && typeof closeNowPlayingModal === 'function') {
          closeNowPlayingModal(); return;
        }
      }
    });
