import './style.css';
import { advanceBlackHole, blackHole, createBlackHoleState, enterBlackHole } from './black-hole.js';
import { advanceDock, enterDock } from './docking.js';
import { advanceFlipper, flipperTip, makeFlipper, resolveFlipper } from './flippers.js';
import { addPoints, createGame, launchBall, loseBall, pauseGame, resumeGame } from './game.js';
import { bindFlipperInput } from './input.js';
import { drawBall, drawBlackHole, drawPads, drawPlanet, drawStars, orbitalLaunch, pads, planets } from './orbital-table.js';
import { resolveBumper, stepBall } from './physics.js';
import { advanceRamp, drawRamp, enterRamp, ramp } from './ramp.js';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');
const scoreOutput = document.querySelector('#score');
const ballsOutput = document.querySelector('#balls-left');
const status = document.querySelector('#game-status');
const action = document.querySelector('#game-action');
const input = bindFlipperInput({
  left: document.querySelector('#left-flipper'),
  right: document.querySelector('#right-flipper'),
});

const table = { width: 300, height: 500 };
const wall = { inset: 12, lineWidth: 4 };
const innerEdge = wall.inset + wall.lineWidth / 2;
const drain = { left: 102, right: 198 };
const physics = {
  bounds: {
    left: innerEdge,
    right: table.width - innerEdge,
    top: innerEdge,
    bottom: table.height - innerEdge,
  },
  drain,
  gravity: 560, // Table units per second squared.
  restitution: 0.78,
};
const ball = { ...orbitalLaunch };
const flippers = { left: makeFlipper(68, 1), right: makeFlipper(232, -1) };
const planetContacts = planets.map(() => ({ active: false, hitTime: 0 }));
const hitFeedbackSeconds = 0.28;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let docking = null;
let rampRide = null;
let rampLights = 0;
let blackHoleState = createBlackHoleState();
let game = createGame();

const step = 1 / 120; // Seconds per simulation update.
const maxFrameTime = 0.1; // Don't catch up more than 100 ms at once.

let view = null;
let lastTime = null;
let accumulator = 0;
let needsRedraw = true;

function resize(cssWidth, cssHeight) {
  if (cssWidth === 0 || cssHeight === 0) return;

  const dpr = window.devicePixelRatio;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);

  const scale = Math.min(canvas.width / table.width, canvas.height / table.height);
  view = {
    scale,
    offsetX: (canvas.width - table.width * scale) / 2,
    offsetY: (canvas.height - table.height * scale) / 2,
  };
  needsRedraw = true;
}

function update(dt) {
  for (const contact of planetContacts) {
    contact.hitTime = Math.max(0, contact.hitTime - dt);
  }
  for (const [side, flipper] of Object.entries(flippers)) {
    advanceFlipper(flipper, input.held(side), dt);
  }
  if (game.phase !== 'in-play') return;

  if (rampRide) {
    const result = advanceRamp(ball, rampRide, dt);
    rampLights = rampRide.lit;
    if (result.points) changeScore(result.points);
    if (result.done) {
      rampRide = null;
      status.textContent = `Ramp complete: +${ramp.lights.length * ramp.pointsPerLight}.`;
    }
    return;
  }

  if (blackHoleState.remaining > 0) {
    if (advanceBlackHole(ball, blackHoleState, dt)) {
      status.textContent = 'Ejected. Back in play.';
    }
    return;
  }

  if (docking) {
    if (advanceDock(ball, docking, dt)) docking = null;
    return;
  }

  const previous = { x: ball.x, y: ball.y };
  stepBall(ball, dt, physics);
  for (const [index, planet] of planets.entries()) {
    const contact = planetContacts[index];
    if (resolveBumper(ball, planet, contact) === 'bumper-hit') {
      contact.hitTime = hitFeedbackSeconds;
      changeScore(planet.points);
    }
  }
  for (const flipper of Object.values(flippers)) resolveFlipper(ball, flipper);

  rampRide = enterRamp(ball, previous);
  if (rampRide) {
    rampLights = 0;
    status.textContent = 'On the ramp. Five lights, 100 points each.';
    return;
  }

  if (enterBlackHole(ball, blackHoleState, dt)) {
    changeScore(-blackHole.penalty);
    status.textContent = `Black hole: −${blackHole.penalty}. Ejecting in ${blackHole.holdSeconds}s.`;
    return;
  }

  docking = enterDock(ball, previous, pads);
  if (docking) {
    changeScore(docking.pad.points);
    status.textContent = `Docked at ${docking.pad.name}: +${docking.pad.points}.`;
  }

  if (ball.y - ball.radius >= table.height && loseBall(game)) updateHud();
}

function changeScore(delta) {
  addPoints(game, delta);
  scoreOutput.value = String(game.score);
}

function updateHud() {
  const labels = {
    ready: ['Launch ball', 'Launch your ship. Aim for the three docks.'],
    'in-play': ['Pause', 'Hold flippers or arrow keys. Aim for a dock.'],
    paused: ['Resume', 'Paused. Resume when you’re ready.'],
    'ball-lost': ['Launch next ball', 'Ball lost. Your score carries over.'],
    'game-over': ['New game', 'Game over. Start a new round?'],
  };
  const [label, message] = labels[game.phase];
  ballsOutput.value = String(game.ballsLeft);
  scoreOutput.value = String(game.score);
  action.textContent = label;
  if (game.phase === 'in-play' || game.phase === 'paused') {
    action.setAttribute('aria-keyshortcuts', 'P');
  } else {
    action.removeAttribute('aria-keyshortcuts');
  }
  if (game.phase === 'in-play' && rampRide) {
    status.textContent = 'On the ramp. Five lights, 100 points each.';
  } else if (game.phase === 'in-play' && blackHoleState.remaining > 0) {
    status.textContent = 'Black hole! Waiting to eject.';
  } else {
    status.textContent = message;
  }
}

function draw() {
  if (!view) return;

  // Clear the old frame in backing pixels, then draw in table coordinates.
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { scale, offsetX, offsetY } = view;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  drawStars(ctx);
  ctx.strokeStyle = '#89c4ef';
  ctx.lineWidth = wall.lineWidth;
  const inset = wall.inset;
  const rightEdge = table.width - inset;
  const bottomEdge = table.height - inset;
  ctx.beginPath();
  ctx.lineCap = 'butt';
  ctx.moveTo(drain.left, bottomEdge);
  ctx.lineTo(inset, bottomEdge);
  ctx.lineTo(inset, inset);
  ctx.lineTo(rightEdge, inset);
  ctx.lineTo(rightEdge, bottomEdge);
  ctx.lineTo(drain.right, bottomEdge);
  ctx.stroke();

  drawRamp(ctx, rampLights);
  drawPads(ctx, docking?.pad);
  drawBlackHole(ctx, blackHole, blackHoleState.remaining);
  for (const [index, planet] of planets.entries()) {
    drawPlanet(ctx, planet, planetContacts[index].hitTime / hitFeedbackSeconds, reducedMotion.matches);
  }

  for (const flipper of Object.values(flippers)) {
    const tip = flipperTip(flipper);
    ctx.beginPath();
    ctx.moveTo(flipper.x, flipper.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineWidth = flipper.radius * 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#92e4da';
    ctx.stroke();
  }

  if (game.phase === 'ready' || game.phase === 'in-play' || game.phase === 'paused') {
    drawBall(ctx, ball);
  }
}

function frame(now) {
  const running = game.phase !== 'paused';
  if (running && lastTime !== null) {
    const elapsed = (now - lastTime) / 1000;
    accumulator += Math.min(elapsed, maxFrameTime);

    while (accumulator >= step) {
      update(step);
      accumulator -= step;
    }
  }

  lastTime = running ? now : null;
  if (running || needsRedraw) {
    draw();
    needsRedraw = false;
  }
  requestAnimationFrame(frame);
}

const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  resize(width, height);
});
observer.observe(canvas);

function resetClock() {
  lastTime = null;
  accumulator = 0;
}

function setPaused(paused) {
  const changed = paused ? pauseGame(game) : resumeGame(game);
  if (!changed) return;
  input.clear();
  resetClock();
  updateHud();
}

action.addEventListener('click', () => {
  if (game.phase === 'in-play' || game.phase === 'paused') {
    setPaused(game.phase === 'in-play');
    return;
  }

  if (game.phase === 'game-over') {
    game = createGame();
  } else if (!launchBall(game)) {
    return;
  }

  Object.assign(ball, orbitalLaunch);
  for (const contact of planetContacts) {
    contact.active = false;
    contact.hitTime = 0;
  }
  docking = null;
  rampRide = null;
  rampLights = 0;
  blackHoleState = createBlackHoleState();
  resetClock();
  updateHud();
});

updateHud();

action.addEventListener('keydown', event => {
  if (event.repeat && (event.code === 'Enter' || event.code === 'Space')) {
    event.preventDefault();
  }
});

window.addEventListener('keydown', event => {
  if (event.code !== 'KeyP' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (game.phase === 'in-play' || game.phase === 'paused') {
    event.preventDefault();
    setPaused(game.phase === 'in-play');
  }
});

document.addEventListener('visibilitychange', () => {
  // Leaving the tab pauses an active ball. Returning never auto-resumes.
  if (document.hidden) setPaused(true);
  resetClock();
});

requestAnimationFrame(frame);
