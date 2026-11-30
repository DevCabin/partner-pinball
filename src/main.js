import './style.css';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');

const table = { width: 300, height: 500 };
const ball = { x: 150, y: 350, radius: 12 };
const speed = 90; // Table units per second.
const demoStartX = 36;
const demoEndX = table.width - 36;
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
  ball.x += speed * dt;

  // Loop the demo at the edge. Actual wall collisions come in Lesson 3.
  if (ball.x >= demoEndX) {
    ball.x = demoStartX + (ball.x - demoEndX);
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
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, table.width - 24, table.height - 24);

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
