# Lesson 2: Animation and time

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** The ball moves right at a steady speed in table coordinates. It reappears on the left when it reaches the demo boundary. This wrap is temporary; no forces or collisions are involved.

**Starting point:** [Lesson 1's stationary ball](https://github.com/DevCabin/partner-pinball/commit/5ac4b9ef3955d9841d20e94389693afb52be37a5).

## Read it in this order

1. **`update(dt)` moves the ball.** At 90 table units per second, an update lasting 1/120 second moves it 0.75 units. The position never uses CSS pixels.
2. **`frame(now)` keeps time.** The browser supplies timestamps in milliseconds. Convert the elapsed time to seconds and put it into the accumulator. Spend that time one fixed update at a time; retain any leftover fraction for the next frame. Draw once, then request another frame.
3. **`draw()` shows the result.** Clear the previous frame in backing pixels, restore the table-to-pixel transform, and redraw. Without the clear, previous balls would remain visible.
4. **`resize()` changes the view, not the position.** The Canvas can be resized during the demo. Its content should stay crisp and the ball's track stays in the same relative part of the table.

The first frame establishes the clock. A long gap is capped at 100 ms, and switching tabs resets the clock, so we don't simulate all the time spent away.

## Check on the Vercel site

- [ ] The header says **Lesson 2**.
- [ ] The first ball travels from the midpoint toward the right. Then it loops back to the left without leaving a trail.
- [ ] Resize the browser. The ball stays round and continues along the same horizontal track.
- [ ] Switch tabs for five seconds and return. It should resume from near where you left, not race to catch up.

**Prediction:** If we change `speed` from 90 to 180 without changing the fixed step, does the ball cover twice as much ground in one second, or does the browser draw twice as many frames? It covers twice as much ground. Rendering frequency is independent of the speed we give the ball.
