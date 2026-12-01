# Lesson 7: Solo mobile polish

> This lesson describes its checkpoint. For the live build, use the [phone sign-off](../release-playtest.md); [todo.md](../../todo.md) tracks what is still open. Find the reference code in the [course index](../course.md).

**Outcome:** Pause a live ball, switch away without losing it, and resume from the same spot. The main control stays in the keyboard focus path through Launch, Pause, Resume, and Launch next ball.

**Starting point:** [Lesson 6's three-ball round](https://github.com/DevCabin/partner-pinball/commit/59fee6cda3c198dee2d5ac02ce55b39743186edc). The trajectory, scoring, and drain rules are unchanged.

## Two small changes that matter

1. **Keep one real button.** In Lesson 6, launching with Enter disabled the focused button. In Chromium, focus went to the page body and stayed there even after the next launch became available. Now the same button changes its visible action to Pause or Resume while remaining focusable. Keyboard players can Tab once, then use Enter for each action or press P during a ball.
2. **Pause is a game phase.** Physics and score updates stop when the game is paused. We also clear held inputs and reset the frame clock. Returning from another tab leaves the game paused until the player resumes, so hidden time never counts as simulation time. If the viewport changes while paused, we redraw the same state at the new size.

`game.js` guards the allowed pause and resume transitions. `main.js` handles input, the clock and UI. `input.js` releases held controls on pause so a touch that was interrupted cannot leave a flipper stuck.

## Solo release checks

| Check | What to try |
| --- | --- |
| Keyboard focus | Tab to Launch, press Enter, and look for a visible focus outline on Pause. Press Enter to pause and Enter again to resume. Let the ball drain, then use Enter for Launch next ball without tabbing back. |
| Phone controls | In portrait with the address bar showing, launch and hold both flippers. Lift one finger. Only its own flipper should release. |
| Backgrounding | Switch to another tab or app mid-ball. On return, the game should say Resume. No ball or score should have changed while away. |
| Pause and resize | Pause, rotate the phone, and confirm the table redraws without ball movement. Return to portrait and resume. |
| Physical browsers | Repeat on iOS Safari and Android Chrome; track physical results separately from browser emulation. |

**Prediction:** If we stopped updating the ball but kept accumulating elapsed time, what might happen at the first frame after Resume? Find the two values `resetClock()` clears.
