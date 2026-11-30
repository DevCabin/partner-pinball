import './style.css';

const canvas = document.querySelector('#table');
const ctx = canvas.getContext('2d');

const table = { width: 300, height: 500 };
const ball = { x: 150, y: 350, radius: 12 };

function draw(cssWidth, cssHeight) {
  if (cssWidth === 0 || cssHeight === 0) return;

  const dpr = window.devicePixelRatio;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);

  const scale = Math.min(canvas.width / table.width, canvas.height / table.height);
  const offsetX = (canvas.width - table.width * scale) / 2;
  const offsetY = (canvas.height - table.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  ctx.strokeStyle = '#7de1cb';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, table.width - 24, table.height - 24);

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f4f8fc';
  ctx.fill();
}

const observer = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  draw(width, height);
});
observer.observe(canvas);
