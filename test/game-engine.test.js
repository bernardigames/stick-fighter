const test = require('node:test');
const assert = require('node:assert/strict');
const engine = require('../src/game-engine.js');

test('RPS matchup matrix covers all 9 attack combinations', () => {
  const { compareAttacks } = engine;
  assert.equal(compareAttacks('punch', 'kick'), 'player');
  assert.equal(compareAttacks('kick', 'sweep'), 'player');
  assert.equal(compareAttacks('sweep', 'punch'), 'player');

  assert.equal(compareAttacks('kick', 'punch'), 'opponent');
  assert.equal(compareAttacks('sweep', 'kick'), 'opponent');
  assert.equal(compareAttacks('punch', 'sweep'), 'opponent');

  assert.equal(compareAttacks('punch', 'punch'), 'tie');
  assert.equal(compareAttacks('kick', 'kick'), 'tie');
  assert.equal(compareAttacks('sweep', 'sweep'), 'tie');
});

test('winning rounds deal damage and ties deal zero damage', () => {
  const game = engine.createGame({ storage: engine.createMemoryStorage() });

  const tie = game.playRound('punch', 'punch');
  assert.equal(tie.outcome, 'tie');
  assert.equal(tie.damageDealt, 0);
  assert.equal(tie.playerHp, 100);
  assert.equal(tie.opponentHp, 100);

  const win = game.playRound('punch', 'kick');
  assert.equal(win.outcome, 'player');
  assert.equal(win.damagedSide, 'opponent');
  assert.equal(win.damageDealt, 25);
  assert.equal(win.opponentHp, 75);
  assert.equal(win.playerHp, 100);

  const loss = game.playRound('punch', 'sweep');
  assert.equal(loss.outcome, 'opponent');
  assert.equal(loss.damagedSide, 'player');
  assert.equal(loss.damageDealt, 25);
  assert.equal(loss.playerHp, 75);
  assert.equal(loss.opponentHp, 75);
});

test('match ends at 0 HP, increments session streak, and persists best streak across launches', () => {
  const sharedStorage = engine.createMemoryStorage();

  // Launch 1: win 2 matches in a row
  const launch1 = engine.createGame({ storage: sharedStorage, maxHp: 50, roundDamage: 25 });
  launch1.playRound('kick', 'sweep');
  const match1End = launch1.playRound('kick', 'sweep');
  assert.equal(match1End.matchOver, true);
  assert.equal(match1End.matchWinner, 'player');
  assert.equal(match1End.currentStreak, 1);
  assert.equal(match1End.bestStreak, 1);
  assert.equal(match1End.newRecord, true);

  // Cannot play after match ends until reset
  assert.throws(() => launch1.playRound('punch', 'kick'));

  // Play Again resets both health bars but preserves session streak
  const afterReset = launch1.resetMatch();
  assert.equal(afterReset.playerHp, 50);
  assert.equal(afterReset.opponentHp, 50);
  assert.equal(afterReset.matchOver, false);
  assert.equal(afterReset.currentStreak, 1);
  assert.equal(afterReset.bestStreak, 1);

  launch1.playRound('sweep', 'punch');
  const match2End = launch1.playRound('sweep', 'punch');
  assert.equal(match2End.currentStreak, 2);
  assert.equal(match2End.bestStreak, 2);
  assert.equal(match2End.newRecord, true);

  // Losing resets session streak to 0 while keeping bestStreak intact
  launch1.resetMatch();
  launch1.playRound('punch', 'sweep');
  const lossEnd = launch1.playRound('punch', 'sweep');
  assert.equal(lossEnd.matchOver, true);
  assert.equal(lossEnd.matchWinner, 'opponent');
  assert.equal(lossEnd.currentStreak, 0);
  assert.equal(lossEnd.bestStreak, 2);
  assert.equal(lossEnd.newRecord, false);

  // Launch 2 (fresh session, same persisted storage): currentStreak resets to 0, bestStreak stays 2
  const launch2 = engine.createGame({ storage: sharedStorage, maxHp: 50, roundDamage: 25 });
  const initialLaunch2 = launch2.getState();
  assert.equal(initialLaunch2.currentStreak, 0);
  assert.equal(initialLaunch2.bestStreak, 2);
});

test('chooseRandomAttack selects uniformly across all three attacks', () => {
  assert.equal(engine.chooseRandomAttack(() => 0.0), 'punch');
  assert.equal(engine.chooseRandomAttack(() => 0.4), 'kick');
  assert.equal(engine.chooseRandomAttack(() => 0.9), 'sweep');
});
