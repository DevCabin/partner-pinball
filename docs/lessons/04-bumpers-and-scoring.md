# Lesson 4: Bumpers and scoring

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** Refresh the deployed page. The ball hits the orange bumper about half a second into the demo, deflects, and the score changes from 0 to 100. If the ball leaves the bumper and returns for a separate hit, that can earn another 100.

**Starting point:** [Lesson 3's wall physics](https://github.com/DevCabin/partner-pinball/commit/7508884233711b0b2944975f959edfd1075802a9). We kept the same launch, gravity, walls, and clock.

## Read the change

1. **Detect overlap.** The difference between the two centers gives us `dx` and `dy`. The circles touch when the distance between centers equals the sum of their radii. Closer than that, the solver moves the ball back out to where their edges meet.
2. **Bounce along the line between the centers.** Normalize `(dx, dy)` to get an outward direction one unit long. The dot product `vx * nx + vy * ny` tells us how fast the ball is moving along that line. A negative value means it is heading in. Reverse and damp that slice of velocity, leaving the sideways slice alone. That's why a glancing hit can deflect at an angle.
3. **Report an event once.** Overlap can last more than one step. The contact flag stays active until there is a small gap. Correcting overlap or finding a ball already moving away doesn't earn points. An incoming impact on a new contact returns `'bumper-hit'`.
4. **Keep scoring separate from drawing.** The update loop receives the event and adds the bumper's points. The renderer only draws the circle and ball. More frames on a faster screen cannot award extra points.

## Check on the Vercel site

- [ ] Refresh and look for **Lesson 4** and an orange bumper.
- [ ] Watch for the first upward deflection and a single 100-point jump.
- [ ] Refresh again. You should see the same launch and the score should restart at zero.

**Prediction:** If the bumper is worth 200 instead of 100, what changes: the ball's path, the score, or both? What if we change restitution instead?

Run `npm test` to check a miss, incoming and separating overlap, a repeat contact, coincident centers, and the exact first hit in the current launch. Flippers are intentionally disabled until the next lesson.
