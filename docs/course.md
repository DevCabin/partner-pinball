# Partner Pinball: build it, understand it, teach it

**Start here:** [Download the Vite starter ZIP](https://github.com/DevCabin/partner-pinball/archive/fc548cc75916aaceb10564213e2995827a688aae.zip) or open the [starter checkpoint](https://github.com/DevCabin/partner-pinball/tree/checkpoint-00). The ZIP contains the empty table shell, not the finished game. Follow its README to run it or make a Vercel preview. If you're here to play, use [the live game](https://pinball-bay.vercel.app/) instead.

The lessons document their playable checkpoints. For live-game status or optional course-publishing work, see [todo.md](../todo.md).

**Lesson rhythm:** Open the notes, inspect the matching commit diff, predict one change, and prove it in a running build. If the module doesn't work yet, compare against the checkpoint before stacking another change on top. Lessons 9 and 10 share a checkpoint because the room UI, scoring and polling first shipped together.

| Lesson | Notes | Reference |
| --- | --- | --- |
| 0. Ready-to-run starter | [Setup](https://github.com/DevCabin/partner-pinball/blob/fc548cc75916aaceb10564213e2995827a688aae/README.md) | [Starter](https://github.com/DevCabin/partner-pinball/commit/fc548cc75916aaceb10564213e2995827a688aae) |
| 1. Canvas and the stationary ball | [Table and ball](lessons/01-table-and-ball.md) | [Lesson 1 diff](https://github.com/DevCabin/partner-pinball/commit/5ac4b9ef3955d9841d20e94389693afb52be37a5) |
| 2. Animation and time | [Fixed time step](lessons/02-animation-and-time.md) | [Lesson 2 diff](https://github.com/DevCabin/partner-pinball/commit/04eff58d66ab80a661c6cb8da7ddb8860b370932) |
| 3. Gravity and walls | [Motion and bounces](lessons/03-gravity-and-walls.md) | [Lesson 3 diff](https://github.com/DevCabin/partner-pinball/commit/7508884233711b0b2944975f959edfd1075802a9) |
| 4. Bumpers and score | [Distinct contact](lessons/04-bumpers-and-scoring.md) | [Lesson 4 diff](https://github.com/DevCabin/partner-pinball/commit/df02a1ede7d08758cf4d03e87738deb4ea171b99) |
| 5. Touch and keyboard flippers | [Input and moving collisions](lessons/05-mobile-flippers.md) | [Lesson 5 diff](https://github.com/DevCabin/partner-pinball/commit/e0190266e4e2b61d252e891755837f26e4b48b43) |
| 6. Launch, drain, restart | [Three-ball state machine](lessons/06-launch-drain-restart.md) | [Lesson 6 diff](https://github.com/DevCabin/partner-pinball/commit/59fee6cda3c198dee2d5ac02ce55b39743186edc) |
| 7. Mobile feel | [Pause, focus, and playtest](lessons/07-solo-mobile-polish.md) | [Lesson 7 diff](https://github.com/DevCabin/partner-pinball/commit/b38c0451e9032f1c66dd52bc6576f940741dbcb6) |
| 7a. Orbital Table | [Planets, docks, and field fixes](lessons/07a-orbital-table.md) | [First space table diff](https://github.com/DevCabin/partner-pinball/commit/e2ac901faf78558868d37fe9db9e1c97ab5db60b) |
| 8. Match rules | [Turn order and win conditions](lessons/08-two-player-match-rules.md) | [Lesson 8 diff](https://github.com/DevCabin/partner-pinball/commit/1f9e25aba3c8734bfb7fbf576e84218e8b12945f) |
| 9. Connect two phones | [Four-letter rooms](lessons/09-join-by-code.md) | [Room implementation diff](https://github.com/DevCabin/partner-pinball/commit/a74e68b068ddbc30b4fe0257df538986dc13614c) |
| 10. Submit and sync | [One accepted result per turn](lessons/10-submit-and-sync.md) | [Room implementation diff](https://github.com/DevCabin/partner-pinball/commit/a74e68b068ddbc30b4fe0257df538986dc13614c) |
| 11. Recover and deploy | [Storage, refresh, and Vercel](lessons/11-recover-and-deploy.md) | [Storage compatibility diff](https://github.com/DevCabin/partner-pinball/commit/a8e24f85a82cfd3cc4de4b8e8009a1f506d978ff) |

**Beyond the core:** [Rematch](https://github.com/DevCabin/partner-pinball/commit/8ae762383711df1ced915b1c15298bbb9ce3954b) explains how two approvals become one restart. The [flipper release fix](https://github.com/DevCabin/partner-pinball/commit/26695931f09ee993e8cc4d4af1db190f41e86e62) distinguishes a held input from a stale drawing. Today's sign-off process lives in the [playtest checklist](release-playtest.md).

## Capstone: add a one-shot bonus target

Add a new bonus target of your own design to the Orbital Table. It should award points on a genuine contact, then go dark until the next turn. It must not change room or score submission code.

1. Before editing, sketch where the target will go and predict a reachable shot that doesn't interrupt the opening drop.
2. Draw the target from the same coordinates that its collision uses. Keep the visual difference between armed and spent clear at narrow phone sizes.
3. Keep the target state in the turn simulation, not in the renderer. Two balls hitting it during multiball must still yield one award.
4. Write tests for a miss, the first hit, repeated overlap or a second ball, and re-arming on a fresh turn. Check the mobile layout and complete a two-player test turn to confirm the bonus rolls up without a network change.
5. Deliver one focused diff, a test list, and a short explanation of why scoring belongs in the simulation rather than the draw loop.
