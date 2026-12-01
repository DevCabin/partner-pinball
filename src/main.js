import './style.css';
import { blackHole } from './black-hole.js';
import { advanceFlipper, flipperTip, makeFlipper } from './flippers.js';
import { addPoints, createGame, launchBall, loseBall, pauseGame, resumeGame } from './game.js';
import { bindFlipperInput } from './input.js';
import { drawBall, drawBlackHole, drawDrainGuides, drawPads, drawPlanet, drawStars, planets } from './orbital-table.js';
import { createOrbitalTurn, drain, guides, hitFeedbackSeconds, multiballTarget, stepOrbitalTurn, table, wall, wallBumpers } from './orbital-turn.js';
import { bindRoomClient } from './room-client.js';
import { drawRamp, ramp } from './ramp.js';
import { drawUfo, drawUfoPath } from './ufo.js';
import { drawWallBumper } from './wall-bumpers.js';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');
const scoreOutput = document.querySelector('#score');
const ballsOutput = document.querySelector('#balls-left');
const status = document.querySelector('#game-status');
const action = document.querySelector('#game-action');
const input = bindFlipperInput({
  left: document.querySelector('#left-flipper'),
  right: document.querySelector('#right-flipper'),
}, startFromFlipper);

const flippers = { left: makeFlipper(68, 1), right: makeFlipper(232, -1) };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let turn = createOrbitalTurn();
let game = createGame();
let roomId = null;
let roomPhaseKey = '';
let roomMatchNumber = null;
let localTurnNumber = null;
const roomClient = bindRoomClient({
  canEnter: () => game.phase === 'ready' || game.phase === 'game-over',
  onChange: syncRoom,
});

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
  for (const [side, flipper] of Object.entries(flippers)) {
    advanceFlipper(flipper, input.held(side), dt);
  }
  if (game.phase !== 'in-play') return;

  for (const event of stepOrbitalTurn(turn, Object.values(flippers), dt)) {
    if (event.points) changeScore(event.points);
    showTurnEvent(event);
  }
  if (!turn.balls.length && loseBall(game)) {
    if (roomId && localTurnNumber !== null) roomClient.finishTurn(localTurnNumber, game.score);
    updateHud();
  }
}

function showTurnEvent(event) {
  switch (event.type) {
    case 'captured':
      status.textContent = turn.multiball === 'locked'
        ? `Black hole: −${blackHole.penalty} · ${turn.blackHoleHits}/${multiballTarget}`
        : `Black hole: −${blackHole.penalty}`;
      break;
    case 'multiball-armed':
      canvas.classList.add('multiball-alert');
      status.textContent = 'MULTIBALL! Second ball incoming.';
      break;
    case 'multiball-released':
      canvas.classList.remove('multiball-alert');
      status.textContent = 'MULTIBALL! Two balls in play.';
      break;
    case 'ejected':
      status.textContent = 'Ejected. Back in play.';
      break;
    case 'ramp-start':
      status.textContent = 'Ramp: 100 per light.';
      break;
    case 'ramp-done':
      status.textContent = `Ramp complete: +${ramp.lights.length * ramp.pointsPerLight}.`;
      break;
    case 'ufo-entered':
      status.textContent = 'UFO incoming.';
      break;
    case 'ufo-hit':
      status.textContent = `UFO destroyed: +${event.points}.`;
      break;
    case 'ufo-boss-entered':
      status.textContent = 'Red UFO incoming: two hits.';
      break;
    case 'ufo-boss-damaged':
      status.textContent = 'Red UFO hit: one to go.';
      break;
    case 'ufo-boss-hit':
      status.textContent = `Red UFO destroyed: +${event.points}.`;
      break;
    case 'docked':
      status.textContent = `${event.name} dock: +${event.points}`;
  }
}

function changeScore(delta) {
  addPoints(game, delta);
  scoreOutput.value = String(game.score);
}

function updateHud() {
  const labels = {
    ready: ['', 'Tap a flipper to launch.'],
    'in-play': ['Pause', ''],
    paused: ['Resume', 'Paused.'],
    'ball-lost': ['', 'Tap a flipper for the next ball.'],
    'game-over': ['', 'Game over. Tap a flipper.'],
  };
  const [label, message] = labels[game.phase];
  ballsOutput.value = String(game.ballsLeft);
  scoreOutput.value = String(game.score);
  action.textContent = label;
  action.hidden = !label;
  if (game.phase === 'in-play' || game.phase === 'paused') {
    action.setAttribute('aria-keyshortcuts', 'P');
  } else {
    action.removeAttribute('aria-keyshortcuts');
  }
  if (game.phase === 'in-play' && turn.multiball === 'armed') {
    status.textContent = 'MULTIBALL! Second ball incoming.';
  } else if (game.phase === 'in-play' && turn.balls.some(actor => actor.ramp)) {
    status.textContent = 'Ramp: 100 per light.';
  } else if (game.phase === 'in-play' && turn.balls.some(actor => actor.hole.remaining > 0)) {
    status.textContent = 'Black hole! Waiting to eject.';
  } else if (roomId && (game.phase === 'game-over' || (game.phase === 'ready' && !canLaunchRoomTurn()))) {
    status.textContent = '';
  } else {
    status.textContent = message;
  }
  roomClient.render();
}

function draw() {
  if (!view) return;

  // Clear the old frame in backing pixels, then draw in table coordinates.
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { scale, offsetX, offsetY } = view;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  drawStars(ctx);
  drawUfoPath(ctx);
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

  drawDrainGuides(ctx, guides);
  const activeRides = turn.balls.flatMap(actor => actor.ramp ? [actor.ramp.lit] : []);
  drawRamp(ctx, activeRides.length ? Math.max(...activeRides) : turn.rampLights);
  drawPads(ctx, turn.balls.map(actor => actor.dock?.pad));
  drawBlackHole(ctx, blackHole, Math.max(0, ...turn.balls.map(actor => actor.hole.remaining)));
  for (const [index, planet] of planets.entries()) {
    drawPlanet(ctx, planet, turn.planetFlashes[index] / hitFeedbackSeconds, reducedMotion.matches);
  }

  for (const [index, bumper] of wallBumpers.entries()) {
    drawWallBumper(ctx, bumper, turn.wallFlashes[index] > 0);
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

  drawUfo(ctx, turn.ufo, reducedMotion.matches);

  if (game.phase === 'ready' || game.phase === 'in-play' || game.phase === 'paused') {
    for (const { ball } of turn.balls) drawBall(ctx, ball);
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

function resetFlippers() {
  input.clear();
  for (const flipper of Object.values(flippers)) {
    flipper.travel = 0;
    flipper.angularVelocity = 0;
  }
  needsRedraw = true;
}

function setPaused(paused) {
  const changed = paused ? pauseGame(game) : resumeGame(game);
  if (!changed) return;
  resetFlippers();
  resetClock();
  updateHud();
}

action.addEventListener('click', () => {
  setPaused(game.phase === 'in-play');
});

function resetLocalGame(balls) {
  resetFlippers();
  game = createGame(balls);
  turn = createOrbitalTurn();
  canvas.classList.remove('multiball-alert');
  resetClock();
}

function canLaunchRoomTurn() {
  const { grant, session } = roomClient.state();
  const next = session?.room.nextTurn;
  return !grant?.pending && next?.seat === session?.seat && next?.number === localTurnNumber;
}

function syncRoom({ grant, session }) {
  const id = grant?.sessionId ?? null;
  const next = session?.room.nextTurn;
  const matchNumber = session?.room.matchNumber ?? null;
  const key = `${id}:${matchNumber}:${session?.room.phase}:${next?.number}`;
  if (roomId !== id || roomMatchNumber !== matchNumber) {
    roomId = id;
    roomMatchNumber = matchNumber;
    localTurnNumber = null;
    resetLocalGame(id ? 1 : 3);
  }
  if (key === roomPhaseKey) return;
  roomPhaseKey = key;
  if (next && next.seat === session.seat && next.number !== localTurnNumber) {
    localTurnNumber = next.number;
    resetLocalGame(1);
  }
  updateHud();
}

function startFromFlipper() {
  if (roomClient.state().joining) return;
  if (roomId && !canLaunchRoomTurn()) return;
  if (!roomId && game.phase === 'game-over') game = createGame();
  if (!launchBall(game)) return;

  turn = createOrbitalTurn();
  canvas.classList.remove('multiball-alert');
  resetClock();
  updateHud();
}

updateHud();
roomClient.start();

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
