# Design interlude: The Orbital Table

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

The solo table now has a space theme. All three planets are 50-point bumpers. The smaller purple planet sits behind the two outer ones, closer to the docks. Its rings are artwork, not a larger collision surface. The ship is represented by a plain bright ball.

The ball, planets and dock mouths are scaled down together. Their collision dimensions match the art, while the point labels stay large enough to read on a phone.

## Landing pads

| Left | Center | Right |
| --- | --- | --- |
| Luna: 250 | Deep Space: 750 | Titan: 500 |

Use the flippers to send the ship up through a pad's dashed mouth. The whole width of the ship must fit. On a successful upward entry, the pad lights up, the ship glides into position, you get the bonus once, and the same ball drops back into play. Docking never costs a ball.

## How the update fits together

1. **Reuse the bumper logic.** `orbital-table.js` defines the planets; the update loop calls the same circular solver for each. Each planet has its own contact flag so bouncing against one doesn't suppress a hit against another. The hit event starts a short halo on the same planet. The halo expands and fades, or just fades in place if the player prefers reduced motion. It doesn't affect scoring or collision size.
2. **Check a crossing rather than a frame.** `docking.js` compares the previous and current ball positions and finds where their path crossed the entrance. A rising ship that fits earns an event. A ship passing sideways, clipping an edge, or dropping back out doesn't.
3. **Move through a small docking state.** For 0.36 seconds we glide the ship toward the pad instead of simulating free flight. After that we set a downward velocity and return to normal physics. Pause still freezes this motion because the docking animation uses the same fixed simulation clock.
4. **Render the theme separately.** Stars, the rings, and the hit halos are drawn from the game state. They don't create collision shapes.

**Try it:** Launch, watch which planets the ship hits, then aim for the very top with a timed flipper press. A lit dock outline and the bonus in the status line distinguish a docking from a routine 50-point bumper event.

**Prediction:** If the purple planet gets larger rings but its body radius stays the same, do you hit it earlier? Compare that change with increasing a landing pad's width.

## Black hole

The black hole sits to the left between the blue planet and Luna. If the ball's center passes over the opening, it snaps to the middle and stays there for two seconds of simulation time. The visible countdown stops on pause. When it reaches zero, the ball starts just outside the rim with velocity aimed back across the table. A short re-entry lock keeps it from being sucked straight back in.

Capture subtracts 300 points once and can take the total below zero. The countdown and ejection do not change the score again, and no ball is spent. Compare this with a scored dock: both briefly take over the ball's motion and then return control to the regular physics, but their rules and rewards are different. The scoring docks now release at a slight angle to avoid an unattended bounce loop between the center dock and the ringed planet.

## The overhead ramp

Aim up through the dashed gate on the right, below the orange planet. The ramp carries the ball around the back, lights five lamps worth 100 points apiece, then bends left to clear the blue planet and releases below it. The gate catches the ball only from below, not from the side. The track runs above the ordinary playfield, so a rolling ball on the ramp does not collide with planets or dock while it is up there.

The curve is sampled once into a list that stores distance along the track. The renderer draws the same list that the ball follows. Each simulation step advances by a fixed distance, so the ball rolls at a steady speed through both tight and wide bends. A cursor counts the lamps passed this ride; it only advances, so a held or paused frame can't pay twice. A fresh ride clears the five lights and can earn another 500 points.

## Compact start and vertical drop

Tap either flipper (or press a left or right arrow key) to launch the waiting ball. It starts below the gap between the center and right ports, with no horizontal velocity, so the first drop clears every planet and reaches the right flipper. A held flipper or repeating arrow key cannot start the next ball automatically: the round waits for a fresh press. After game over a new flipper press starts a fresh three-ball round. The table starts at the top of the viewport. The score, status, and pause/resume sit below the flipper buttons.

## Bottom corner guides

Two shallow triangle wedges fill the bottom corners below the flippers. They share their slope coordinates with the renderer. A falling ball keeps its speed *along* the slope, but the guide takes out most of the speed driving it *into* the surface. Gravity then keeps the ball rolling toward the drain instead of leaving it parked in a flat corner.

## Multiball

Three black-hole catches before a turn ends arm Multiball. The third hit still costs 300, but also shakes the playfield and announces the bonus. When the hole ejects that ball after its normal two-second countdown, a second ball begins at the starting gap. Reduced-motion settings keep the gold border and text cue without the shake.

Before this feature, the simulation tracked one ball. Now each entry in the turn's ball list owns its own bumper contacts, black-hole timer, dock and ramp ride. Each tick advances every ball and emits events that the page translates into scores and messages. If there's a second ball to release, the simulation appends it after the current tick so it starts moving on the next one.

The release goes from locked to armed to released, never backward during a turn. A fourth catch still deducts points but can't spawn a third ball. A drain removes just that ball from the list. Only an empty list uses up one of the three turns. The hole ejects a little more gently so the ball returns to a flipper and a repeat catch is possible with another shot.

## UFO waves

The faint dashed line is a flight path, not a rail. The first UFO arrives after ten seconds of unpaused turn time. After a ship flies off or finishes exploding, a fresh ten-second wait begins. Three regular UFOs are followed by a larger red one, then the wave starts again. A new turn starts from the first regular ship.

The ramp and UFO use the same distance-along-a-curve helper. In `ufo.js`, the waits, flights, and explosions are separate states. That is why the next ten seconds do not begin while the current ship is still visible. The pause system freezes all three states.

Regular UFOs pay 500 on the first hit. The red UFO keeps a count of two hits and has two visible lamps. On the first hit a lamp goes out, but the score does not change. The collision code stores the ball objects currently touching it in a set. A ball still overlapping on the next frame is the same contact; if it separates and returns, or another ball hits, that is a new one. The second hit destroys the red ship and pays 750 once. Balls on the ramp, in a dock, or in the black hole can't hit the UFO.

## Field lesson: wall bumpers that save some gutter balls

The two small teal triangles above the flippers are separate from the bottom drain guides. They stick out just 18 table units. A wall-hugging ball can hit an angled face and head toward the flippers, but a ball farther out can still slip by. They flash on impact and award no points.

- **One shape, two jobs.** `wall-bumpers.js` uses the same three vertices for the Canvas drawing and the collision. The two bumpers mirror each other. The wall is their back; only the two exposed faces interact with the ball.
- **The tip is not an infinite line.** Find the closest point along each face, clamping the projection to the segment endpoints. Compare the distance with the ball radius. A hit near the tip gets a normal pointing away from the tip, rather than an invisible extra stretch of wall.
- **Separate first, then bounce.** Push an overlapping ball out of the triangle, then reverse only the velocity into that surface. If it is already moving away, do not kick it again. A falling ball hitting the top face picks up inward speed because that face is angled toward the middle.

**Try it:** Compare a drop that hugs the wall to one that falls just inside the tip. The first might give you a chance to flip, while the second can still drain. **Debugging exercise:** In the wall-bumper tests, change the left starting x from 28 to 47. Predict why moving the ball away from the wall makes it *less* likely to be saved.
