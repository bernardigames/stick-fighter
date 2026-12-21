(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.StickFighterEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_HP = 100;
  const ROUND_DAMAGE = 25;
  const RECORD_STORAGE_KEY = 'stick-fighter:best-win-streak';

  const ATTACKS = Object.freeze({
    punch: Object.freeze({
      id: 'punch',
      name: 'Power Punch',
      shortName: 'Punch',
      beats: 'kick',
      losesTo: 'sweep',
      key: '1',
      verb: 'blasts through',
      hint: 'Beats Flying Kick',
    }),
    kick: Object.freeze({
      id: 'kick',
      name: 'Flying Kick',
      shortName: 'Kick',
      beats: 'sweep',
      losesTo: 'punch',
      key: '2',
      verb: 'leaps over',
      hint: 'Beats Low Sweep',
    }),
    sweep: Object.freeze({
      id: 'sweep',
      name: 'Low Sweep',
      shortName: 'Sweep',
      beats: 'punch',
      losesTo: 'kick',
      key: '3',
      verb: 'ducks under',
      hint: 'Beats Power Punch',
    }),
  });

  const ATTACK_IDS = Object.freeze(Object.keys(ATTACKS));

  function createMemoryStorage() {
    const map = new Map();
    return {
      getItem(key) {
        return map.has(key) ? map.get(key) : null;
      },
      setItem(key, value) {
        map.set(key, String(value));
      },
    };
  }

  function resolveDefaultStorage() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        const probeKey = '__stick_fighter_probe__';
        globalThis.localStorage.setItem(probeKey, '1');
        globalThis.localStorage.removeItem(probeKey);
        return globalThis.localStorage;
      }
    } catch (_) {
      // Fallback for restricted storage contexts (private mode, sandboxed iframes).
    }
    return createMemoryStorage();
  }

  function loadBestStreak(storage) {
    try {
      const raw = storage.getItem(RECORD_STORAGE_KEY);
      if (raw === null || raw === undefined) return 0;
      const parsed = Number.parseInt(raw, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestStreak(storage, value) {
    try {
      const normalized = Math.max(0, Math.floor(Number(value) || 0));
      storage.setItem(RECORD_STORAGE_KEY, String(normalized));
    } catch (_) {
      // Ignore storage quota or security errors gracefully.
    }
  }

  function compareAttacks(playerAttackId, opponentAttackId) {
    const playerAttack = ATTACKS[playerAttackId];
    const opponentAttack = ATTACKS[opponentAttackId];
    if (!playerAttack || !opponentAttack) {
      throw new Error(`Invalid attack choice: player=${playerAttackId}, opponent=${opponentAttackId}`);
    }
    if (playerAttackId === opponentAttackId) {
      return 'tie';
    }
    return playerAttack.beats === opponentAttackId ? 'player' : 'opponent';
  }

  function chooseRandomAttack(rng) {
    const randomFn = typeof rng === 'function' ? rng : Math.random;
    const raw = randomFn();
    const clamped = Math.min(0.9999999, Math.max(0, Number.isFinite(raw) ? raw : 0));
    const index = Math.floor(clamped * ATTACK_IDS.length);
    return ATTACK_IDS[index];
  }

  function createGame(options) {
    const opts = options || {};
    const storage = opts.storage || resolveDefaultStorage();
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const maxHp = Number.isFinite(opts.maxHp) && opts.maxHp > 0 ? opts.maxHp : MAX_HP;
    const roundDamage =
      Number.isFinite(opts.roundDamage) && opts.roundDamage > 0 ? opts.roundDamage : ROUND_DAMAGE;

    const state = {
      maxHp,
      roundDamage,
      playerHp: maxHp,
      opponentHp: maxHp,
      roundNumber: 0,
      matchOver: false,
      matchWinner: null,
      currentStreak: 0,
      bestStreak: loadBestStreak(storage),
      lastRound: null,
    };

    function getState() {
      return {
        maxHp: state.maxHp,
        roundDamage: state.roundDamage,
        playerHp: state.playerHp,
        opponentHp: state.opponentHp,
        roundNumber: state.roundNumber,
        matchOver: state.matchOver,
        matchWinner: state.matchWinner,
        currentStreak: state.currentStreak,
        bestStreak: state.bestStreak,
        lastRound: state.lastRound ? { ...state.lastRound } : null,
      };
    }

    function playRound(playerAttackId, forcedOpponentAttackId) {
      if (state.matchOver) {
        throw new Error('Cannot play a round after the match has ended. Call resetMatch() first.');
      }
      if (!ATTACKS[playerAttackId]) {
        throw new Error(`Unknown attack: ${playerAttackId}`);
      }

      const opponentAttackId =
        forcedOpponentAttackId !== undefined ? forcedOpponentAttackId : chooseRandomAttack(rng);
      if (!ATTACKS[opponentAttackId]) {
        throw new Error(`Unknown opponent attack: ${opponentAttackId}`);
      }

      const outcome = compareAttacks(playerAttackId, opponentAttackId);
      state.roundNumber += 1;

      let damageDealt = 0;
      let damagedSide = null;
      if (outcome === 'player') {
        damageDealt = Math.min(state.opponentHp, state.roundDamage);
        state.opponentHp = Math.max(0, state.opponentHp - state.roundDamage);
        damagedSide = 'opponent';
      } else if (outcome === 'opponent') {
        damageDealt = Math.min(state.playerHp, state.roundDamage);
        state.playerHp = Math.max(0, state.playerHp - state.roundDamage);
        damagedSide = 'player';
      }

      let newRecord = false;
      if (state.opponentHp === 0) {
        state.matchOver = true;
        state.matchWinner = 'player';
        state.currentStreak += 1;
        if (state.currentStreak > state.bestStreak) {
          state.bestStreak = state.currentStreak;
          saveBestStreak(storage, state.bestStreak);
          newRecord = true;
        }
      } else if (state.playerHp === 0) {
        state.matchOver = true;
        state.matchWinner = 'opponent';
        state.currentStreak = 0;
      }

      const result = {
        roundNumber: state.roundNumber,
        playerAttack: playerAttackId,
        opponentAttack: opponentAttackId,
        outcome,
        damageDealt,
        damagedSide,
        playerHp: state.playerHp,
        opponentHp: state.opponentHp,
        matchOver: state.matchOver,
        matchWinner: state.matchWinner,
        currentStreak: state.currentStreak,
        bestStreak: state.bestStreak,
        newRecord,
      };

      state.lastRound = result;
      return { ...result };
    }

    function resetMatch() {
      state.playerHp = state.maxHp;
      state.opponentHp = state.maxHp;
      state.roundNumber = 0;
      state.matchOver = false;
      state.matchWinner = null;
      state.lastRound = null;
      return getState();
    }

    return {
      getState,
      playRound,
      resetMatch,
    };
  }

  return {
    MAX_HP,
    ROUND_DAMAGE,
    RECORD_STORAGE_KEY,
    ATTACKS,
    ATTACK_IDS,
    compareAttacks,
    chooseRandomAttack,
    createMemoryStorage,
    createGame,
  };
});
