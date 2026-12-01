# Lesson 1: Draw a responsive table and a stationary ball

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** Draw a crisp 300 × 500 pinball table with one motionless ball. Start with [the empty Vite skeleton](https://github.com/DevCabin/partner-pinball/tree/checkpoint-00). The [reference implementation](https://github.com/DevCabin/partner-pinball/commit/5ac4b9ef3955d9841d20e94389693afb52be37a5) is a single runnable diff. Apply that diff to the starter, then use `npm ci` and `npm run dev`, or open a Vercel preview.

## The three coordinate systems

1. **Table units:** The ball is at `(150, 350)` in a world that is always 300 × 500.
2. **CSS pixels:** CSS sizes the visible Canvas on the page. The `ResizeObserver` watches this size.
3. **Backing pixels:** On a 2× display, a 200-pixel-wide Canvas needs about 400 backing pixels to look sharp.

In `src/main.js`, the resize handler sets the backing size, uses the smaller of the horizontal and vertical scales to keep the aspect ratio, and centers the result with offsets. Then the draw code uses table units:

```js
ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
ctx.strokeRect(12, 12, table.width - 24, table.height - 24);
ctx.beginPath();
ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
ctx.fill();
```

The transform does the conversion for the draw calls. It doesn't change `ball.x`, `ball.y`, or the table dimensions. There's no animation yet: resizing triggers a new drawing of the same world.

**Predict and try:** Change `ball.x` from 150 to 170. The ball moves right by 20 *table units*, which may be fewer or more than 20 backing pixels. Make the window narrower and explain why the ball moves fewer screen pixels without changing the code again.

**Debugging check:** A circle becoming an oval is a clue that horizontal and vertical scaling differ. A correctly shaped but blurry circle is a clue that the backing resolution is too low. Check both Canvas sizes rather than touching the ball radius first.
