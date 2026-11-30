import './style.css';
import { advanceFlipper, flipperTip, makeFlipper, resolveFlipper } from './flippers.js';
import { bindFlipperInput } from './input.js';
import { resolveBumper, stepBall } from './physics.js';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');
const scoreOutput = document.querySelector('#score');
const input = bindFlipperInput({
  left: document.querySelector('#left-flipper'),
  right: document.querySelector('#right-flipper'),
});

const table = { width: 300, height: 500 };
const wall = { inset: 12, lineWidth: 4 };
const innerEdge = wall.inset + wall.lineWidth / 2;
const physics = {
  bounds: {
    left: innerEdge,
    right: table.width - innerEdge,
    top: innerEdge,
    bottom: table.height - innerEdge,
  },
  gravity: 560, // Table units per second squared.
  restitution: 0.78,
};
const launch = { x: 150, y: 130, vx: 145, vy: 0, radius: 12 };
const ball = { ...launch };
const flippers = { left: makeFlipper(80, 1), right: makeFlipper(220, -1) };
const bumper = { x: 220, y: 235, radius: 22, restitution: 0.95, points: 100 };
const bumperContact = { active: false };
let score = 0;

const step = 1 / 120; // Seconds per simulation update.
const maxFrameTime = 0.1; // Don't catch up more than 100 ms at once.

let view = null;
let lastTime = null;
let accumulator = 0;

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
}

function update(dt) {
  for (const [side, flipper] of Object.entries(flippers)) {
    advanceFlipper(flipper, input.held(side), dt);
  }
  stepBall(ball, dt, physics);
  if (resolveBumper(ball, bumper, bumperContact) === 'bumper-hit') {
    score += bumper.points;
    scoreOutput.value = String(score);
  }
  for (const flipper of Object.values(flippers)) resolveFlipper(ball, flipper);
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
  ctx.strokeRect(inset, inset, table.width - 2 * inset, table.height - 2 * inset);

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

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f8fc';
  ctx.fill();
}

function frame(now) {
  if (lastTime !== null) {
    const elapsed = (now - lastTime) / 1000;
    accumulator += Math.min(elapsed, maxFrameTime);

    while (accumulator >= step) {
      update(step);
      accumulator -= step;
    }
  }

  lastTime = now;
  draw();
  requestAnimationFrame(frame);
}

const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  resize(width, height);
});
observer.observe(canvas);

document.querySelector('#replay').addEventListener('click', () => {
  Object.assign(ball, launch);
  bumperContact.active = false;
  score = 0;
  scoreOutput.value = '0';
  lastTime = null;
  accumulator = 0;
});

document.addEventListener('visibilitychange', () => {
  // Resume from here instead of simulating the time spent away.
  lastTime = null;
  accumulator = 0;
});

requestAnimationFrame(frame);
