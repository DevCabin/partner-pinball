# Lesson 6: Launch, drain, and restart

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** Launch and play three balls. When a ball goes down the drain, the score stays and one ball is used. Once all three are gone, New game resets the score and ball count.

**Starting point:** [Lesson 5's mobile flippers](https://github.com/DevCabin/partner-pinball/commit/e0190266e4e2b61d252e891755837f26e4b48b43). The fixed timestep, bumper, and touch controls are unchanged.

## Follow one ball

1. **Launch changes the game phase.** `src/game.js` starts at `ready`, with three balls and score zero. A legal launch moves it to `in-play`. The simulation advances the ball only while that phase is active. Resetting the ball puts it back at the launch spot and clears the previous bumper contact, without changing the score or ball count.
2. **The drain is a physical gap.** The drawing breaks the bottom wall in the middle. Physics uses the same opening and checks that the whole ball fits between the drain lips. If it hits a solid part, it bounces. The resting flippers are spaced apart so the ball can reach the gap.
3. **A drain is a state change, not a frame counter.** When the entire ball falls below the table, `loseBall()` spends one ball and moves to `ball-lost` or `game-over`. It only accepts that call from `in-play`. Calling it again on another frame cannot eat an extra ball.
4. **The HUD reads the result.** It shows `Launch next ball` after a drain and `New game` after the third one. New game creates fresh state and returns to `ready`, where you tap Launch ball to start.

## Check on a phone

- [ ] Launch and do nothing. The opening shot hits the bumper, falls out in about four seconds, and leaves two balls. The score is still there.
- [ ] Launch again and try to save the descending ball with Left. Both flipper controls should remain visible on a typical portrait screen.
- [ ] Let three balls drain. New game should restore `3` and `0`, but the first ball should wait for a new launch.

**Prediction:** If we subtracted one each time a frame found the ball below the table, how quickly would the other balls disappear? Which line of the phase logic prevents that?
