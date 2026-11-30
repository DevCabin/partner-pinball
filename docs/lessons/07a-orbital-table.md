# Design interlude: The Orbital Table

The solo table now has a space theme. All three planets are 100-point bumpers. The smaller purple planet sits behind the two outer ones, closer to the docks. Its rings are artwork, not a larger collision surface. The ship is represented by a plain bright ball.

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

**Try it:** Launch, watch which planets the ship hits, then aim for the very top with a timed flipper press. A lit dock outline and the bonus in the status line distinguish a docking from a routine 100-point bumper event.

**Prediction:** If the purple planet gets larger rings but its body radius stays the same, do you hit it earlier? Compare that change with increasing a landing pad's width.
