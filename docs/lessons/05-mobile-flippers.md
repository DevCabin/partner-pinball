# Lesson 5: Mobile flippers

> This lesson describes its checkpoint. For the live build, use the [phone sign-off](../release-playtest.md); [todo.md](../../todo.md) tracks what is still open. Find the reference code in the [course index](../course.md).

**Outcome:** On the deployed page, hold the left and right buttons independently or together. On a keyboard, use Left and Right arrows. You can also focus a flipper button and hold Space or Enter. Hit **Replay** to reset the demo. On its first trip back down, the ball heads for the left flipper; tap as it approaches, around two seconds into the demo. A well-timed swing sends it higher than a passive bounce.

**Starting point:** [Lesson 4's circular bumper](https://github.com/DevCabin/partner-pinball/commit/df02a1ede7d08758cf4d03e87738deb4ea171b99). No drain, ball count, or full game state yet.

## Follow the input through the game

1. **`input.js` tracks held controls.** It keeps pointer IDs per button so two thumbs can act independently, and tracks keyboard input separately. Pointer capture keeps release events attached to the original button if a finger slides off. Release, cancellation, lost capture, and switching away clear the relevant held state. Only the flipper buttons suppress touch gestures.
2. **`advanceFlipper` animates a pivot.** Each fixed simulation step moves `travel` toward 1 while held and back toward 0 on release. This number becomes an angle. The same tip calculation drives the drawing and collision geometry.
3. **`resolveFlipper` finds the closest point on a thick segment.** Project the ball center onto the segment and clamp between pivot and tip. If the closest point is less than the two radii away, push the ball out to contact, like Lesson 4.
4. **A moving flipper gives a stronger kick.** This time we check the ball's speed relative to the surface, not relative to a fixed wall. The tip moves farther per degree of rotation than the pivot. A stationary raised paddle can bounce the ball, but the strongest hit happens during the swing.

This is a simplified rotating capsule, not a full rigid-body solver. We cap the ball speed after a flipper hit and resolve at 120 Hz. The existing walls and bumper still handle their own collisions.

## Phone check

- [ ] In portrait, both controls are reachable without scrolling on a typical phone. Test at a short height and increase text size; scrolling must still work outside the controls.
- [ ] Press both at once. Lift one finger; only that flipper should release. Slide a finger off a button and release; it must not stay stuck.
- [ ] Tap **Replay** and time a left swing just before the first descending ball reaches the flipper. Compare the rebound with holding it up early.
- [ ] Try the same check on a physical iPhone and Android phone when available. Emulation isn't a substitute for those runs.

## Field test: keep browser gestures out of gameplay

A phone playtest found that rapid flipper taps could leave text highlighted. A flipper touch is a game input, but the browser can try to interpret that same touch as a native gesture. These are separate mechanisms:

- `touch-action: none` on the buttons tells the browser not to pan or zoom the page when a gesture starts there. It does not turn off text selection.
- `user-select: none` (plus the WebKit-prefixed spelling) now covers the flipper strip, not just its buttons. `-webkit-touch-callout: none` also opts that strip out of Safari's native touch-and-hold callout.
- `pointerdown` still drives the flipper immediately and captures that pointer ID. Canceling the touch/pen default action suppresses compatibility mouse actions without changing ordinary mouse focus. We cancel `contextmenu` on the buttons separately because canceling `pointerdown` is not a guarantee that a context-menu event will not fire.
- Real buttons, Arrow keys, Enter/Space, and the activation click fallback stay in place. The room-code input, copy outside the strip, and page-level gestures outside the buttons are not disabled.

**Try it on a phone:** Rapidly alternate the flippers, then hold one for two seconds while tapping the other. Slide a held thumb just off its button and lift it. Neither flipper should stick, and no selection handles or menu should interrupt the ball. Then tap the room-code field and confirm you can still type and edit the code.

**Debugging exercise:** In DevTools, disable the `user-select` declarations. Predict which browser behavior becomes possible again, and which is still controlled by `touch-action`.

## Field test: recover a missing flipper release

A flipper that stays raised can be a stale input or a stale drawing. We found both failure paths in tests, but the exact trigger on the reporting device was not observed.

- **Release the pointer ID, not the last button tapped.** `input.js` listens for `pointerup` and `pointercancel` on the window as well as for capture loss at the button. So a release outside the button can still clear exactly the pointer that ended.
- **Let native touch endings recover lost input.** When a button has no touches left, clear its tracked touch IDs, not the other thumb or the keyboard. If the whole page has zero touches left, clear all leftover touch IDs. Mouse and pen movement with the primary button up can also retire a stale hold.
- **Reset the pose, not just the button.** A paused game doesn't advance the flipper's return animation. On pause or a room reset, return the flippers to rest and request a fresh draw explicitly.

**Try it:** Hold both flippers, slide the left thumb off its button, and release just that thumb. The left should drop while the right stays up. Then pause or switch apps with a flipper raised; it should be at rest on return. Repeat with quick alternating taps.
