(function (root) {
  'use strict';

  const NEW_GAME_AUDIO_SRC = 'src/freesound_community-kabuki-104876.mp3';

  function createSoundEngine() {
    let ctx = null;
    let muted = false;
    let newGameAudio = null;
    let pendingNewGamePlay = false;
    let unlockBound = false;

    function getNewGameAudio() {
      if (!newGameAudio && typeof root.Audio === 'function') {
        newGameAudio = new root.Audio(NEW_GAME_AUDIO_SRC);
        newGameAudio.preload = 'auto';
      }
      return newGameAudio;
    }

    function clearPendingUnlock() {
      pendingNewGamePlay = false;
      if (!unlockBound || typeof document === 'undefined') return;
      document.removeEventListener('pointerdown', handleFirstInteraction, true);
      document.removeEventListener('keydown', handleFirstInteraction, true);
      unlockBound = false;
    }

    function handleFirstInteraction(event) {
      if (!pendingNewGamePlay) {
        clearPendingUnlock();
        return;
      }
      // Do not play if the user's first interaction is muting sound.
      if (event && event.target && typeof event.target.closest === 'function' && event.target.closest('#mute-btn')) {
        clearPendingUnlock();
        return;
      }
      clearPendingUnlock();
      if (!muted) {
        playNewGame(false);
      }
    }

    function armUnlockOnInteraction() {
      if (unlockBound || typeof document === 'undefined') return;
      pendingNewGamePlay = true;
      unlockBound = true;
      document.addEventListener('pointerdown', handleFirstInteraction, true);
      document.addEventListener('keydown', handleFirstInteraction, true);
    }

    function playNewGame(deferIfBlocked) {
      if (muted) return;
      const audio = getNewGameAudio();
      if (!audio) return;

      clearPendingUnlock();
      try {
        audio.pause();
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (deferIfBlocked !== false && !muted) {
              armUnlockOnInteraction();
            }
          });
        }
      } catch (_) {
        if (deferIfBlocked !== false && !muted) {
          armUnlockOnInteraction();
        }
      }
    }

    function ensureContext() {
      if (muted) return null;
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playNoiseBurst(audioCtx, duration, filterFreq, gainPeak) {
      const sampleRate = audioCtx.sampleRate;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = audioCtx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (frameCount * 0.35));
      }

      const source = audioCtx.createBufferSource();
      source.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, audioCtx.currentTime);
      filter.Q.setValueAtTime(1.2, audioCtx.currentTime);

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(gainPeak, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      source.start();
    }

    function playTone(audioCtx, startFreq, endFreq, duration, type, gainPeak, delaySec) {
      const start = audioCtx.currentTime + (delaySec || 0);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(startFreq, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    function playImpact(outcome, attackId) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      if (outcome === 'tie') {
        playTone(audioCtx, 520, 310, 0.14, 'square', 0.08, 0);
        playTone(audioCtx, 760, 420, 0.12, 'triangle', 0.09, 0.02);
        return;
      }

      if (attackId === 'punch') {
        playTone(audioCtx, 170, 52, 0.16, 'triangle', 0.24, 0);
        playNoiseBurst(audioCtx, 0.11, 650, 0.22);
      } else if (attackId === 'kick') {
        playTone(audioCtx, 250, 68, 0.19, 'sawtooth', 0.14, 0);
        playNoiseBurst(audioCtx, 0.14, 1100, 0.24);
      } else {
        playTone(audioCtx, 140, 46, 0.2, 'sine', 0.24, 0);
        playNoiseBurst(audioCtx, 0.16, 480, 0.18);
      }
    }

    function playMatchEnd(playerWon) {
      const audioCtx = ensureContext();
      if (!audioCtx) return;

      if (playerWon) {
        playTone(audioCtx, 392, 392, 0.12, 'triangle', 0.14, 0);
        playTone(audioCtx, 493.88, 493.88, 0.12, 'triangle', 0.14, 0.1);
        playTone(audioCtx, 587.33, 587.33, 0.16, 'triangle', 0.15, 0.2);
        playTone(audioCtx, 783.99, 783.99, 0.28, 'triangle', 0.16, 0.31);
      } else {
        playTone(audioCtx, 311.13, 277.18, 0.18, 'sawtooth', 0.09, 0);
        playTone(audioCtx, 261.63, 220, 0.22, 'sawtooth', 0.09, 0.16);
        playTone(audioCtx, 196, 130.81, 0.34, 'triangle', 0.12, 0.34);
      }
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (muted) {
        clearPendingUnlock();
        if (newGameAudio) {
          newGameAudio.pause();
          newGameAudio.currentTime = 0;
        }
      }
    }

    function isMuted() {
      return muted;
    }

    return {
      playNewGame,
      playImpact,
      playMatchEnd,
      setMuted,
      isMuted,
    };
  }

  root.StickFighterSound = {
    createSoundEngine,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
