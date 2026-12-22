const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../src/game-engine.js');

const ROOT = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const appSource = read('src/app.js');

// Minimal stand-in for a DOM element. As in browsers, only HTML elements reflect `.hidden`
// to the attribute; on SVG elements it is a plain property with no effect.
class FakeElement {
  constructor(attributes = {}) {
    this.attributes = new Map(Object.entries(attributes));
    this.listeners = {};
    this.style = {};
    this.dataset = {};
    this.disabled = false;
    this.textContent = '';
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach((n) => classes.add(n)),
      remove: (...names) => names.forEach((n) => classes.delete(n)),
      toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
    };
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  removeAttribute(name) { this.attributes.delete(name); }
  hasAttribute(name) { return this.attributes.has(name); }
  toggleAttribute(name, force) {
    const on = force === undefined ? !this.hasAttribute(name) : Boolean(force);
    if (on) this.setAttribute(name, '');
    else this.removeAttribute(name);
    return on;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  dispatch(type, event = {}) { (this.listeners[type] || []).forEach((fn) => fn(event)); }
  getBoundingClientRect() { return {}; }
}

class FakeHTMLElement extends FakeElement {
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(value) { this.toggleAttribute('hidden', Boolean(value)); }
}

class FakeDialog extends FakeHTMLElement {
  open = false;
  returnValue = '';
  form = new FakeHTMLElement();
  querySelector() { return this.form; }
  showModal() { this.open = true; }
  close(value) {
    this.open = false;
    if (value !== undefined) this.returnValue = value;
    this.dispatch('close');
  }
}

// Read the initial `hidden` state from the real markup.
function hiddenAttributes(tagPattern) {
  const tag = html.match(tagPattern);
  assert.ok(tag, `index.html should contain ${tagPattern}`);
  return /\shidden(?=[\s>=])/.test(tag[0]) ? { hidden: '' } : {};
}

function loadApp({ rng } = {}) {
  const elements = new Map();
  for (const [tag, id] of html.matchAll(/<[a-z][^>]*\sid="([^"]+)"[^>]*>/g)) {
    const ElementType = id === 'match-dialog' ? FakeDialog : FakeHTMLElement;
    elements.set(id, new ElementType(/\shidden(?=[\s>=])/.test(tag) ? { hidden: '' } : {}));
  }
  const muteLabelText = html.match(/id="mute-label"[^>]*>([^<]*)</);
  assert.ok(muteLabelText, 'index.html should contain the mute label text');
  elements.get('mute-label').textContent = muteLabelText[1].trim();
  const soundOn = new FakeElement(hiddenAttributes(/<svg class="icon-sound-on"[^>]*>/));
  const soundOff = new FakeElement(hiddenAttributes(/<svg class="icon-sound-off"[^>]*>/));
  elements.get('mute-btn').querySelector = (selector) =>
    ({ '.icon-sound-on': soundOn, '.icon-sound-off': soundOff })[selector];

  const attackButtons = engine.ATTACK_IDS.map((id) => {
    const btn = new FakeHTMLElement();
    btn.dataset.attack = id;
    return btn;
  });

  let muted = false;
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
  const window = {
    CSS: { supports: () => false },
    StickFighterEngine: { ...engine, createGame: () => engine.createGame({ rng, storage }) },
    StickFighterArena: {
      createArena: () => ({
        start() {},
        resetStance() {},
        async playRoundAnimation(_result, { onImpact }) { onImpact(); },
      }),
    },
    StickFighterSound: {
      createSoundEngine: () => ({
        isMuted: () => muted,
        setMuted: (value) => { muted = value; },
        playNewGame() {},
        playImpact() {},
        playMatchEnd() {},
      }),
    },
  };
  const document = new FakeHTMLElement();
  document.getElementById = (id) => elements.get(id) || null;
  document.querySelectorAll = () => attackButtons;

  vm.runInNewContext(appSource, { window, document, setTimeout, getComputedStyle: () => ({}) });

  return {
    get: (id) => elements.get(id),
    soundOn,
    soundOff,
    isMuted: () => muted,
    async playRound(attackId) {
      attackButtons.find((btn) => btn.dataset.attack === attackId).dispatch('click');
      await new Promise((resolve) => setImmediate(resolve));
    },
  };
}

// An rng value that makes the CPU always pick the given attack.
const cpuPicks = (attackId) => () => (engine.ATTACK_IDS.indexOf(attackId) + 0.5) / engine.ATTACK_IDS.length;

async function playToKnockout(app) {
  const inlineRematch = app.get('inline-rematch');
  for (let round = 1; round <= 4; round += 1) {
    assert.equal(inlineRematch.hasAttribute('hidden'), true, `hidden before round ${round}`);
    await app.playRound('punch');
  }
  assert.equal(app.get('match-dialog').open, true);
  assert.equal(inlineRematch.hasAttribute('hidden'), true, 'hidden while the dialog is open');
}

test('stylesheet lets the hidden attribute win over any author display rule', () => {
  assert.match(css, /(^|\})\s*(\/\*[^*]*\*\/\s*)?\[hidden\]\s*\{\s*display:\s*none\s*!important;\s*\}/m);
});

test('mute label reserves the width of its longest text', () => {
  const app = loadApp();
  app.get('mute-btn').dispatch('click');
  const reserved = css.match(/\.icon-btn-label::after\s*\{\s*content:\s*"([^"]*)"/);
  assert.ok(reserved, 'styles.css should reserve the label width');
  assert.equal(reserved[1], app.get('mute-label').textContent);
});

test('mute button shows exactly one icon that agrees with the label initially and after every toggle', () => {
  const app = loadApp();
  const assertIcons = (muted) => {
    assert.equal(app.isMuted(), muted);
    assert.equal(app.soundOn.hasAttribute('hidden'), muted);
    assert.equal(app.soundOff.hasAttribute('hidden'), !muted);
    assert.equal(app.get('mute-label').textContent, muted ? 'Unmute SFX' : 'Mute SFX');
  };

  assertIcons(false);
  for (let i = 1; i <= 5; i += 1) {
    app.get('mute-btn').dispatch('click');
    assertIcons(i % 2 === 1);
  }
});

for (const [outcome, cpuAttack] of [['win', 'kick'], ['loss', 'sweep']]) {
  test(`inline Play Again appears only when the ${outcome} dialog is dismissed without a rematch`, async () => {
    const app = loadApp({ rng: cpuPicks(cpuAttack) });
    const inlineRematch = app.get('inline-rematch');
    const dialog = app.get('match-dialog');

    await playToKnockout(app);
    assert.equal(app.get('dialog-title').textContent, outcome === 'win' ? 'Victory!' : 'Defeat');
    assert.equal(app.get('dialog-record-badge').hasAttribute('hidden'), outcome !== 'win');

    // Dismissed without a rematch: the inline button takes over.
    dialog.close('');
    assert.equal(inlineRematch.hasAttribute('hidden'), false);
    app.get('inline-play-again-btn').dispatch('click');
    assert.equal(inlineRematch.hasAttribute('hidden'), true);

    assert.equal(app.get('round-counter').textContent, '1');

    // A rematch from the dialog must not reveal the inline button, even briefly.
    await playToKnockout(app);
    let revealed = false;
    inlineRematch.removeAttribute = () => { revealed = true; };
    dialog.close('play-again');
    assert.equal(revealed, false);
    assert.equal(inlineRematch.hasAttribute('hidden'), true);
    assert.equal(app.get('round-counter').textContent, '1');
  });
}
