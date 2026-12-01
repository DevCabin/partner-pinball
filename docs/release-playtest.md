# Partner Pinball: two-phone sign-off

[todo.md](../todo.md) tracks what remains open. Use this page to run the physical-phone checks and record the result.

[Open the live game](https://pinball-bay.vercel.app/) on both phones. Refresh both first. If available, use iPhone Safari + Android Chrome, with one phone on Wi-Fi and one on cellular. If you have matching devices or both are on one network, run it anyway and record what you used.

| Check | What should happen |
| --- | --- |
| Solo smoke | Either flipper launches. Play all three balls; the next launch starts over at zero. |
| Two-thumb release | Hold both, slide off the left button, and lift only that thumb. Left drops; right stays raised. Rapid taps don't select text. |
| Pause and app switch | Pause while a flipper is up, then try switching apps mid-ball and returning. Both flippers should be down; you resume explicitly. |
| Room join | Before launching, enter the same four letters on both phones. The first phone in starts. A third session using that code should be refused while the game is active. |
| Full match | Play three turns each in the order A, B, A, B, A, B. Both phones agree on who is up and the running and final scores. |
| Refresh | Between turns, refresh one phone in the same tab. Its seat and both scores should remain. Optionally refresh during your ball: it restarts that turn without changing accepted scores. |
| Rematch and exit | Tap Rematch on A only: the final score stays. Tap it on B: both show 0–0 and B goes first. Use End game to return both phones to solo. |
| Layout | At your normal text size, check portrait and rotate once. Confirm the score is readable, controls are reachable, and the room-code field still accepts edits. |

**If a flipper sticks:** Before refreshing, note the phone/browser, what happened just before, and whether its button also stayed teal. Teal means the game still thinks the control is held. A raised paddle with a normal-colored button points to the drawing or simulation.

**Report back:** “Phone A/browser + Phone B/browser; Wi‑Fi/cellular; final score matched yes/no; rematch yes/no; flipper issue yes/no.” If something fails, note the first step where the two screens differed. Don't paste credentials or an active room code.

## Latest automated pass

The December 1 wrap-up covered the [current gameplay build](https://github.com/DevCabin/partner-pinball/commit/26695931f09ee993e8cc4d4af1db190f41e86e62). The wrap-up itself changes tests and documentation, not the game.

- **69 automated tests** and a production build passed, including a reopened local PostgreSQL test database and an expired finished session.
- **Mobile Chromium at 320 × 568 and 390 × 844:** Six real alternating turns, preserved Rematch vote after refresh, guest opening the rematch, and exit on both screens. A separate run rejected a third seat, dropped the HTTP response after a turn was saved, verified the retry was counted once, and restarted an unfinished ball after refresh without changing the active seat. The landscape viewport check found no horizontal overflow.
- **Hosted smoke test:** Six accepted turns, two-vote rematch, stale score rejected, and temporary room removed against the live Vercel API.
## Physical phone results

Pending for the current build. An earlier two-phone match worked; this pass covers the later flipper fixes and rematch.

| Phone A / browser | Phone B / browser | Networks | Score and turn order matched | Rematch and exit | Flipper behavior |
| --- | --- | --- | --- | --- | --- |
| Pending | Pending | Pending | Pending | Pending | Pending |

Use [todo.md](../todo.md) for the separate public-launch gate.
