(function () {
  'use strict';

  const { ATTACKS, createGame } = window.StickFighterEngine;
  const { createArena } = window.StickFighterArena;
  const { createSoundEngine } = window.StickFighterSound;

  const game = createGame();
  const sound = createSoundEngine();

  // DOM references
  const currentStreakEl = document.getElementById('current-streak');
  const bestStreakEl = document.getElementById('best-streak');
  const muteBtn = document.getElementById('mute-btn');
  const muteLabel = document.getElementById('mute-label');
  const soundOnIcon = muteBtn.querySelector('.icon-sound-on');
  const soundOffIcon = muteBtn.querySelector('.icon-sound-off');

  const playerHpBar = document.getElementById('player-hp-bar');
  const playerHpFill = document.getElementById('player-hp-fill');
  const playerHpTrail = document.getElementById('player-hp-trail');
  const playerHpText = document.getElementById('player-hp-text');

  const opponentHpBar = document.getElementById('opponent-hp-bar');
  const opponentHpFill = document.getElementById('opponent-hp-fill');
  const opponentHpTrail = document.getElementById('opponent-hp-trail');
  const opponentHpText = document.getElementById('opponent-hp-text');

  const roundCounterEl = document.getElementById('round-counter');
  const arenaFrame = document.getElementById('arena-frame');
  const arenaSvg = document.getElementById('arena-svg');
  const playerMovePill = document.getElementById('player-move-pill');
  const opponentMovePill = document.getElementById('opponent-move-pill');
  const combatBanner = document.getElementById('combat-banner');

  const attackButtons = Array.from(document.querySelectorAll('.attack-card'));
  const inlineRematch = document.getElementById('inline-rematch');
  const inlinePlayAgainBtn = document.getElementById('inline-play-again-btn');

  const matchDialog = document.getElementById('match-dialog');
  const dialogKicker = document.getElementById('dialog-kicker');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogSummary = document.getElementById('dialog-summary');
  const dialogRecordBadge = document.getElementById('dialog-record-badge');
  const dialogCurrentStreak = document.getElementById('dialog-current-streak');
  const dialogBestStreak = document.getElementById('dialog-best-streak');

  const arena = createArena(arenaSvg);
  arena.start();

  let busy = false;

  // Feature-detect discrete display + overlay support for top-layer exit fallback
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS || !window.CSS.supports || !window.CSS.supports('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS && window.CSS.supports && window.CSS.supports('overlay', 'auto')) && canTransitionDisplay();
  }

  async function closeMatchDialog(returnValue) {
    if (!matchDialog.open) return;
    if (!supportsTopLayerExit()) {
      matchDialog.setAttribute('data-closing', '');
      const animations = matchDialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 1000)),
        ]);
      }
      if (!matchDialog.hasAttribute('data-closing')) return;
      matchDialog.removeAttribute('data-closing');
    }
    matchDialog.close(returnValue);
  }

  function setAttackButtonsEnabled(enabled) {
    for (const btn of attackButtons) {
      btn.disabled = !enabled;
      if (enabled) {
        btn.classList.remove('is-selected');
      }
    }
  }

  function updateHealthBars(state) {
    const playerPct = Math.max(0, Math.min(1, state.playerHp / state.maxHp));
    const opponentPct = Math.max(0, Math.min(1, state.opponentHp / state.maxHp));

    playerHpFill.style.transform = `scaleX(${playerPct})`;
    playerHpTrail.style.transform = `scaleX(${playerPct})`;
    playerHpBar.setAttribute('aria-valuenow', String(state.playerHp));
    playerHpText.textContent = `${state.playerHp} / ${state.maxHp}`;

    opponentHpFill.style.transform = `scaleX(${opponentPct})`;
    opponentHpTrail.style.transform = `scaleX(${opponentPct})`;
    opponentHpBar.setAttribute('aria-valuenow', String(state.opponentHp));
    opponentHpText.textContent = `${state.opponentHp} / ${state.maxHp}`;
  }

  function updateStreakHud(state) {
    currentStreakEl.textContent = String(state.currentStreak);
    bestStreakEl.textContent = String(state.bestStreak);
  }

  function setBanner(text, variant) {
    combatBanner.textContent = text;
    combatBanner.classList.remove('is-player-win', 'is-opponent-win', 'is-tie');
    if (variant) {
      combatBanner.classList.add(variant);
    }
  }

  function showMoveCallouts(playerAttackId, opponentAttackId) {
    playerMovePill.textContent = `You: ${ATTACKS[playerAttackId].name}`;
    opponentMovePill.textContent = `CPU: ${ATTACKS[opponentAttackId].name}`;
    playerMovePill.classList.add('is-visible');
    opponentMovePill.classList.add('is-visible');
  }

  function hideMoveCallouts() {
    playerMovePill.classList.remove('is-visible');
    opponentMovePill.classList.remove('is-visible');
  }

  function triggerArenaShake() {
    arenaFrame.classList.remove('is-shaking');
    void arenaFrame.offsetWidth;
    arenaFrame.classList.add('is-shaking');
  }

  function formatRoundMessage(result) {
    const pMove = ATTACKS[result.playerAttack];
    const oMove = ATTACKS[result.opponentAttack];
    if (result.outcome === 'tie') {
      return `CLASH! Both chose ${pMove.name} — no damage taken.`;
    }
    if (result.outcome === 'player') {
      const suffix = result.matchOver ? 'K.O.!' : `-${result.damageDealt} HP to CPU!`;
      return `Your ${pMove.name} ${pMove.verb} ${oMove.name}! ${suffix}`;
    }
    const suffix = result.matchOver ? 'K.O.!' : `-${result.damageDealt} HP to you!`;
    return `CPU's ${oMove.name} ${oMove.verb} ${pMove.name}! ${suffix}`;
  }

  function openMatchDialog(result) {
    const playerWon = result.matchWinner === 'player';
    dialogKicker.textContent = `Finished in ${result.roundNumber} ${result.roundNumber === 1 ? 'round' : 'rounds'}`;
    dialogTitle.textContent = playerWon ? 'Victory!' : 'Defeat';
    dialogTitle.classList.toggle('is-victory', playerWon);
    dialogTitle.classList.toggle('is-defeat', !playerWon);
    dialogSummary.textContent = playerWon
      ? 'You emptied your opponent’s health bar and claimed the dojo!'
      : 'Your health bar hit zero. Dust yourself off and jump back in!';
    dialogRecordBadge.hidden = !result.newRecord;
    dialogCurrentStreak.textContent = String(result.currentStreak);
    dialogBestStreak.textContent = String(result.bestStreak);

    matchDialog.showModal();
  }

  function startNewMatch() {
    const state = game.resetMatch();
    busy = false;
    hideMoveCallouts();
    arena.resetStance();
    updateHealthBars(state);
    updateStreakHud(state);
    roundCounterEl.textContent = '1';
    inlineRematch.hidden = true;
    setBanner('New fight! Choose your opening strike.', null);
    setAttackButtonsEnabled(true);
    sound.playNewGame();
  }

  async function handleAttackSelection(attackId, clickedButton) {
    if (busy || game.getState().matchOver) return;
    busy = true;
    setAttackButtonsEnabled(false);
    if (clickedButton) {
      clickedButton.classList.add('is-selected');
    }

    const result = game.playRound(attackId);
    roundCounterEl.textContent = String(result.roundNumber);
    showMoveCallouts(result.playerAttack, result.opponentAttack);
    setBanner(`${ATTACKS[result.playerAttack].name} vs ${ATTACKS[result.opponentAttack].name}...`, null);

    await arena.playRoundAnimation(result, {
      onImpact() {
        const winningMove =
          result.outcome === 'player'
            ? result.playerAttack
            : result.outcome === 'opponent'
              ? result.opponentAttack
              : result.playerAttack;
        sound.playImpact(result.outcome, winningMove);
        if (result.outcome !== 'tie') {
          triggerArenaShake();
        }
        updateHealthBars(game.getState());
        const variant =
          result.outcome === 'player'
            ? 'is-player-win'
            : result.outcome === 'opponent'
              ? 'is-opponent-win'
              : 'is-tie';
        setBanner(formatRoundMessage(result), variant);
      },
    });

    updateStreakHud(game.getState());

    if (result.matchOver) {
      sound.playMatchEnd(result.matchWinner === 'player');
      openMatchDialog(result);
      busy = false;
      return;
    }

    roundCounterEl.textContent = String(result.roundNumber + 1);
    setAttackButtonsEnabled(true);
    busy = false;
  }

  // Event listeners
  for (const btn of attackButtons) {
    btn.addEventListener('click', () => {
      handleAttackSelection(btn.dataset.attack, btn);
    });
  }

  // Keyboard shortcuts: 1 = Punch, 2 = Kick, 3 = Sweep
  document.addEventListener('keydown', (event) => {
    if (matchDialog.open || event.metaKey || event.ctrlKey || event.altKey) return;
    const keyMap = { '1': 'punch', '2': 'kick', '3': 'sweep' };
    const attackId = keyMap[event.key];
    if (!attackId) return;
    const targetBtn = attackButtons.find((b) => b.dataset.attack === attackId);
    if (targetBtn && !targetBtn.disabled) {
      event.preventDefault();
      handleAttackSelection(attackId, targetBtn);
    }
  });

  // Sound mute toggle
  muteBtn.addEventListener('click', () => {
    const nextMuted = !sound.isMuted();
    sound.setMuted(nextMuted);
    muteLabel.textContent = nextMuted ? 'Unmute SFX' : 'Mute SFX';
    // SVG elements have no .hidden property, so set the attribute itself.
    soundOnIcon.toggleAttribute('hidden', nextMuted);
    soundOffIcon.toggleAttribute('hidden', !nextMuted);
  });

  // Native <dialog> form submission & Esc cancel handling
  const dialogForm = matchDialog.querySelector('form');
  dialogForm.addEventListener('submit', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeMatchDialog('play-again');
    }
  });

  matchDialog.addEventListener('cancel', (event) => {
    if (!supportsTopLayerExit()) {
      event.preventDefault();
      closeMatchDialog('');
    }
  });

  matchDialog.addEventListener('close', () => {
    const choice = matchDialog.returnValue;
    matchDialog.returnValue = '';
    if (choice === 'play-again') {
      startNewMatch();
    } else {
      // Dismissed without a rematch: offer the inline button instead.
      inlineRematch.hidden = false;
    }
  });

  inlinePlayAgainBtn.addEventListener('click', () => {
    startNewMatch();
  });

  // Initial render
  const initialState = game.getState();
  updateHealthBars(initialState);
  updateStreakHud(initialState);
  sound.playNewGame();
})();
