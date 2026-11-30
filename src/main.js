import './style.css';
import { resolveBumper, stepBall } from './physics.js';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');
const scoreOutput = document.querySelector('#score');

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
const ball = { x: 150, y: 130, vx: 145, vy: 0, radius: 12 };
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
  stepBall(ball, dt, physics);
  if (resolveBumper(ball, bumper, bumperContact) === 'bumper-hit') {
    score += bumper.points;
    scoreOutput.value = String(score);
  }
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

document.addEventListener('visibilitychange', () => {
  // Resume from here instead of simulating the time spent away.
  lastTime = null;
  accumulator = 0;
});

requestAnimationFrame(frame);
