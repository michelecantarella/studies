# WT_U — tables for the paper

## How many boats the expectation of staying needs

When the detour is offered, the participant can stay, walk on to the queue and switch to the detour later if it becomes better, or switch at once. The expectation is taken from the moment the participant would reach the queue walking straight on (with the people who would be ahead then), and the walk to the queue is added. The table compares the expected effort of staying, and the detour at which staying and switching are equally good, when only the next *n* boats on screen are counted (if the bridge has not let the participant through by the *n*-th boat, they take the detour), against the whole expectation: all the boats on screen and, beyond the screen, boats arriving at the rate seen so far that day.

Simulated with the instrument's code (gen.js, build WT_U-3, 17 November 2026), at both offers of 40 days (80 offers), each with the day's detour. Boats on screen on reaching the queue: median 6, never fewer than 3. Seconds of walking (one block: 0.8 s); means over offers.

| Boats counted | Expected effort of staying, switching when better (s) | Detour at which staying and switching are equally good (s) | Offers with at least that many boats on screen |
|---|---|---|---|
| 1 | 67.0 | over 1,500 | 100% |
| 2 | 66.5 | 105.7 | 100% |
| 3 | 66.2 | 81.8 | 100% |
| 4 | 66.0 | 75.5 | 93% |
| 5 | 65.9 | 74.0 | 75% |
| 6 | 65.9 | 73.7 | 54% |
| 8 | 65.9 | 73.4 | 8% |
| All on screen | 65.9 | 73.4 | 100% |
| Whole expectation | 65.5 | 67.6 | 100% |

**Reading.** For the detour actually offered, the expected effort of staying hardly depends on how many boats are counted: 67.0 seconds counting one boat, 65.5 with the whole expectation. With people ahead in the queue, the decision is settled almost entirely by the first boat: if it does not roll a 6, switching becomes the better choice. The equal-value detour is different: it is the detour at which waiting is worth as much as switching, and waiting pays only if enough sixes eventually come. Counting one boat it is not defined in practice (over 1,500 seconds); counting three it is 82 seconds; it settles only when the boats beyond the screen are counted (68 seconds).

**Design choice that follows.** One expectation is used for the detour's length and for the analysis: the whole expectation, from the moment of reaching the queue, which uses only what participants can see (participants are not told that the boats become rarer).
