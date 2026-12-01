# Lesson 3: Gravity and wall bounces

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** The ball falls, bounces off the table, and rebounds less each time. Refresh the deployed page to replay. The walls form a closed box; the drain and flippers are later lessons.

**Starting point:** [Lesson 2's fixed timing loop](https://github.com/DevCabin/partner-pinball/commit/04eff58d66ab80a661c6cb8da7ddb8860b370932). That clock and the Canvas resize logic are unchanged.

## What changed

1. **Separate position from velocity.** Position is `x` and `y` in table units. Velocity is `vx` and `vy` in table units per second. Canvas Y increases downward.
2. **Apply gravity before moving.** At 560 units/s² and a 1/120-second step, gravity adds about 4.67 units/s to `vy` each update. Then the updated velocity advances the position. Adding directly to `y` every step would give constant speed, not acceleration.
3. **Use the radius when checking the wall.** Against the right wall, the center can only reach `wall.right - ball.radius`. If it overshoots, snap it back to that limit. Reverse `vx` only if it is moving into the wall; leave `vy` alone for that side impact. The floor and ceiling do the same in the other axis.
4. **Keep a fraction of the incoming speed.** With restitution 0.78, a vertical impact at +400 units/s rebounds at -312 units/s. A very small floor rebound is set to zero so the ball can settle vertically instead of jittering. There is no floor friction yet, so it can still slide sideways.
5. **Keep the physics separate from rendering.** `src/physics.js` takes a ball, timestep, and rules and updates the ball. It knows nothing about Canvas or the browser, which lets `npm test` exercise it directly.

This is a discrete checks-and-clamp approach for a rectangular table and the demo's speeds. It doesn't model spin, exact impact times within a step, or collisions with thin obstacles.

## Check on the Vercel site

- [ ] See the **Lesson 3** label and refresh to replay.
- [ ] Watch the ball fall faster, hit the right wall, and head left without wrapping.
- [ ] Watch the first floor bounce, then the next. The rebound should reach a lower height each time.
- [ ] Resize the browser. The drawing scales, but the bounce rules do not change.

**Prediction:** If restitution drops from 0.78 to 0.5, what happens to the first bounce at the same incoming speed? If you can explain why the horizontal velocity doesn't change on that floor impact, you have the collision model.
