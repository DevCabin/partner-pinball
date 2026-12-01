# Lesson 8: Two-player match rules

> This lesson describes its checkpoint. See the [course index](../course.md) for its reference code and [todo.md](../../todo.md) for current release work.

**Outcome:** Run a complete six-turn match in tests before adding a server or UI. This lesson models the rules without networking. See [Lesson 9](09-join-by-code.md) for the live implementation and storage requirement.

## The rules

- The host opens a room with a four-letter code. The room waits until one guest joins. A third player can't take a seat.
- The host starts. Players alternate for three turns each, six total.
- A turn is one launch and everything it triggers. If Multiball adds a ball, the turn continues until both balls drain. Submit the **score for that turn**, not the player's running total.
- A black-hole penalty can make a turn score negative. Higher combined score wins, and equal combined scores are a tie.

## Read the three transitions

1. **`createRoom()` starts at waiting.** `joinRoom()` fills the guest seat and starts play. The code is shareable; the private player IDs are not part of it.
2. **`submitTurn()` checks two things separately.** The submitted turn number must be the next number, and the player must occupy the seat for that number. Odd turns belong to the host; even turns belong to the guest. A successful call returns a new room with one more result. A rejected call leaves the old room untouched.
3. **`roomSnapshot()` builds the scoreboard.** It sums the turn records and reports the next turn or winner without exposing player IDs. No separate running score can get out of sync with the turn history.

### The retry that matters

Say the host submits turn 1 for `-300`. The server accepts it, but the phone loses the response. If it sends exactly the same result again, the model recognizes that turn and returns the saved state. The host remains at `-300`. A different score for the same turn is rejected.

| Turn | Host | Guest |
| --- | ---: | ---: |
| 1 | 100 | |
| 2 | | 50 |
| 3 | -300 | |
| 4 | | 500 |
| 5 | 850 | |
| 6 | | 150 |
| **Total** | **650** | **700** |

The guest wins. Try changing turn 5 to 900 and predict the result before checking the test.

## Next: connect the phones

- Add same-origin Vercel endpoints to create and join a room and get its latest snapshot.
- Save the match in managed Postgres. The code identifies a room; a separate random session credential identifies which seat can play. The backend must obtain the player ID from that credential rather than trust a client-supplied ID.
- Use an atomic write and a unique turn number per room so two requests can't commit conflicting results. The pure rules in this lesson are necessary but don't enforce storage concurrency by themselves.
- Connect the mobile room and scoreboard UI, including refresh and reconnect. Then verify an entire match on two devices.

The first version is for playing with a friend. The server can enforce seat, turn order, and result shape. It does not independently verify points earned by the client's simulation.
