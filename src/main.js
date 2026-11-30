import './style.css';
import { advanceFlipper, flipperTip, makeFlipper, resolveFlipper } from './flippers.js';
import { addPoints, createGame, launchBall, loseBall, pauseGame, resumeGame } from './game.js';
import { bindFlipperInput } from './input.js';
import { resolveBumper, stepBall } from './physics.js';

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
const launch = { x: 150, y: 130, vx: 155, vy: 0, radius: 12 };
const ball = { ...launch };
const flippers = { left: makeFlipper(68, 1), right: makeFlipper(232, -1) };
const bumper = { x: 220, y: 235, radius: 22, restitution: 0.95, points: 100 };
const bumperContact = { active: false };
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
  for (const [side, flipper] of Object.entries(flippers)) {
    advanceFlipper(flipper, input.held(side), dt);
  }
  if (game.phase !== 'in-play') return;

  stepBall(ball, dt, physics);
  if (resolveBumper(ball, bumper, bumperContact) === 'bumper-hit') {
    addPoints(game, bumper.points);
    scoreOutput.value = String(game.score);
  }
  for (const flipper of Object.values(flippers)) resolveFlipper(ball, flipper);

  if (ball.y - ball.radius >= table.height && loseBall(game)) updateHud();
}

function updateHud() {
  const labels = {
    ready: ['Launch ball', 'Tap Launch ball to play.'],
    'in-play': ['Pause', 'Hold the buttons or arrow keys to swing the flippers.'],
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
  status.textContent = message;
}

function draw() {
  if (!view) return;

  // Clear the old frame in backing pixels, then draw in table coordinates.
  ctx.resetTransform();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const { scale, offsetX, offsetY } = view;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  ctx.strokeStyle = '#7de1cb';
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

  ctx.beginPath();
  ctx.arc(bumper.x, bumper.y, bumper.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f6a85e';
  ctx.fill();

  for (const flipper of Object.values(flippers)) {
    const tip = flipperTip(flipper);
    ctx.beginPath();
    ctx.moveTo(flipper.x, flipper.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.lineWidth = flipper.radius * 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#7de1cb';
    ctx.stroke();
  }

  if (game.phase === 'ready' || game.phase === 'in-play' || game.phase === 'paused') {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#f4f8fc';
    ctx.fill();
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

  Object.assign(ball, launch);
  bumperContact.active = false;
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
