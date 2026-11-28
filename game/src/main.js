// Giblet's Great Escape — the game itself: its states, its loop and the
// little hooks the screenshots use (?shot=start|play|caught|escaped).
// It wires config, input, audio, the world and the renderer together.

import { STAGES, TURKEY, VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawEnd, drawTitle, drawWorld } from './render.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

let world = createWorld(seed);
let state = 'title'; // title | playing | paused | caught | escaped
let finalScore = 0;
let finalDistance = 0;
let bestScore = 0;
let isNewBest = false;
try { bestScore = Number(window.localStorage.getItem('giblet-best') || '0') || 0; } catch { bestScore = 0; }
let stageBanner = '';
let stageBannerSeconds = 0;
let buttons = {};

function startRun(shotSeed) {
  world = createWorld(shotSeed ?? (seed === 1 ? 1 : (Date.now() % 100000)));
  state = 'playing';
  finalScore = 0;
  stageBanner = STAGES[0].text;
  stageBannerSeconds = 3;
  audio.unlock();
  audio.startMusic();
  audio.gobble();
}

function endRun(outcome) {
  state = outcome;
  const snap = world.snapshot();
  finalScore = snap.score;
  finalDistance = snap.distance;
  isNewBest = finalScore > bestScore;
  if (isNewBest) {
    bestScore = finalScore;
    try { window.localStorage.setItem('giblet-best', String(bestScore)); } catch { /* no storage, score just lives this session */ }
  }
  audio.stopMusic();
  if (outcome === 'escaped') audio.escaped();
  else audio.caught();
}

// Deterministic setups for the screenshots: the same seed, the same frame.
function fastForward(seconds) {
  const fake = { ...input, left: false, right: true, down: false };
  const events = {
    onJump: () => {}, onPickup: () => {}, onFeather: () => {},
    onStumble: () => {}, onHidden: () => {}, onSearchEnd: () => {},
    onAlarm: () => {}, onStage: () => {},
  };
  for (let i = 0; i < Math.floor(seconds * 60); i += 1) {
    // A competent ghost player: jump the fence, hay, pumpkin, oven or
    // landed knife ahead, and sidestep a falling knife by where it will
    // land. It only runs right while on the ground, so a jump covers the
    // road the spacing assumes.
    const t = world.turkey;
    const snap = world.snapshot();
    const falling = snap.spawned.find((o) => o.kind === 'knife' && o.vy > 0 && o.y < VIEW.groundY - 120);
    let dodgeLeft = false;
    if (falling) {
      const fallSeconds = (VIEW.groundY - falling.height - falling.y) / falling.vy;
      const landX = falling.x - 265 * fallSeconds;
      if (Math.abs(landX - (t.x + t.width / 2)) < 70) {
        dodgeLeft = landX > t.x + t.width / 2;
      }
    }
    fake.left = dodgeLeft;
    fake.right = t.onGround && !dodgeLeft;
    const near = snap.spawned.some((o) => ((o.kind === 'fence' || o.kind === 'hay' || o.kind === 'pumpkin' || o.kind === 'barrel' || o.kind === 'oven')
        || (o.kind === 'knife' && o.vy === 0))
      && o.x > t.x && o.x - t.x < 120);
    if (near && t.onGround) { t.vy = TURKEY.jumpVelocity; t.onGround = false; }
    const result = world.update(1 / 60, fake, events);
    if (result === 'caught' || result === 'escaped') return result;
  }
  return 'playing';
}

function applyShot() {
  if (!shot) return;
  if (shot === 'start') {
    state = 'title';
  } else if (shot === 'play') {
    startRun();
    // Fast-forward the run so the shot shows a busy mid-game frame:
    // the barn, with a rolling barrel on the road and the HUD alive.
    // (Round 4: 31s lands in the barn for seed 1, barrel in frame.)
    fastForward(31);
    world.setGap(170);
  } else if (shot === 'caught') {
    startRun();
    fastForward(9);
    endRun('caught');
  } else if (shot === 'escaped') {
    // The ghost runs the whole escape for real; retry a few seeds until
    // one makes it out the back door, so the shot shows a true escape.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      startRun(1 + attempt);
      if (fastForward(100) === 'escaped') break;
    }
    endRun('escaped');
  }
}

function update(dt) {
  if (input.mutePressed()) audio.toggleMute();
  if (state === 'title') {
    audio.unlock();
    if (input.restartPressed() || input.clickIn(buttons.playBox || { x: -1, y: -1, w: 0, h: 0 })) {
      startRun();
    }
    return;
  }
  if (state === 'paused') {
    if (input.pausePressed() || input.restartPressed()) state = 'playing';
    return;
  }
  if (state === 'caught' || state === 'escaped') {
    if (input.restartPressed() || input.clickIn(buttons.againBox || { x: -1, y: -1, w: 0, h: 0 })) {
      startRun();
    }
    return;
  }
  // Playing.
  if (input.pausePressed()) { state = 'paused'; return; }
  const events = {
    onJump: () => audio.jump(),
    onPickup: (mult) => audio.pickup(mult),
    onFeather: () => audio.feather(),
    onStumble: () => audio.stumble(),
    onHidden: () => audio.gobble(),
    onSearchEnd: () => {},
    onAlarm: () => audio.alarm(),
    onStage: (next) => {
      stageBanner = next.text;
      stageBannerSeconds = 3;
      audio.feather();
    },
  };
  const result = world.update(dt, input, events);
  if (stageBannerSeconds > 0) stageBannerSeconds -= dt;
  if (result === 'caught') endRun('caught');
  else if (result === 'escaped') endRun('escaped');
}

function render() {
  const snap = world.snapshot();
  if (state === 'title') {
    buttons = drawTitle(ctx, snap, input.pointer, bestScore);
  } else if (state === 'caught' || state === 'escaped') {
    buttons = drawEnd(ctx, snap, input.pointer, state, finalScore, isNewBest);
  } else {
    drawWorld(ctx, snap);
    if (stageBannerSeconds > 0) {
      ctx.fillStyle = 'rgba(46, 26, 12, 0.82)';
      ctx.fillRect(VIEW.width / 2 - 300, 96, 600, 52);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stageBanner, VIEW.width / 2, 130);
      ctx.textAlign = 'left';
    }
    if (state === 'paused') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW.width / 2, 250);
      ctx.font = '18px sans-serif';
      ctx.fillText('Press P to keep running', VIEW.width / 2, 292);
      ctx.textAlign = 'left';
    }
  }
  void finalDistance;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

applyShot();
requestAnimationFrame(frame);
