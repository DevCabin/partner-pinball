# Partner Pinball: what’s left

**Status:** The friends-and-family build is [live on Vercel](https://pinball-bay.vercel.app/) and ready for real-phone sign-off. The latest wrap-up passed 69 automated tests, a production build, mobile browser emulation, and a smoke test against the hosted room API. Emulation does not complete the physical-phone checks below.

## 1. Sign off on the friends-and-family release

Follow the [two-phone playtest](docs/release-playtest.md) on the current build. Use iPhone Safari and Android Chrome if available, ideally with one device on Wi-Fi and the other on cellular. If your setup differs, test what you have and note the difference.

- [ ] Confirm both flippers release independently, including a left-thumb slide-off. Rapid taps must not select text.
- [ ] Pause or switch apps with a flipper raised. Both flippers should return to rest without a page refresh.
- [ ] Check portrait and landscape on both phones. Confirm the flippers stay reachable and the score stays readable.
- [ ] Complete six alternating turns. Verify both phones show the same final score and the same result.
- [ ] Tap Rematch on one phone, confirm the final score stays visible, then accept on the other. Both should reset to 0–0 and the previous second player should start. End the game and confirm both phones return to solo.
- [ ] Record devices, browsers, network pairing and results in the [playtest log](docs/release-playtest.md#physical-phone-results). Fix and retest any regressions before marking this release complete.

## 2. Before a wider public launch

Not required for the current private playtest.

- [ ] Add and verify a basic rate limit for `/api/rooms` in Preview. Confirm normal two-phone play and polling aren't throttled, excess requests receive a clear response, and solo play still works.
- [ ] Roll the verified limit into Production and smoke-test join, scoring, rematch, and exit without leaving test rooms behind.
- [ ] Decide whether this stays a friends-only score game. Scores come from the browser; trusted competitive scoring requires a separate design and is out of scope for this release.

## 3. Optional: publish the course

The [course index](docs/course.md), source notes, starter ZIP, reference commits, and capstone brief already exist. Publishing a course is a separate milestone from finishing the game.

- [ ] Have a learner start from the ZIP and run through the checkpoints without coaching. Record unclear steps or missing prerequisites.
- [ ] Review the lessons for consistent exercises and add screenshots, short demos, or instructor notes where they actually help.
- [ ] Run the capstone against its acceptance checks and package the course for the chosen publishing venue.
