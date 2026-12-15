# WT_U — Get to work

A game version of the study, seen from above: every day you walk from home to work across a river, over a drawbridge
or by a detour. Since 2026-11-12 the whole study: consent, survey (income in bands), an interactive tutorial, five
days, inactivity checks, saving (backend.txt, to be deployed: `BACKEND_URL` in index.html is still empty).

**2 x 2 x 2 (2026-12-02, build WT_U-5).** Eight versions: the wait x the progress x the walk back (`gate` `back` / `here`).
- `full`: walked from home and waited in the queue, with the boats passing and the people in front crossing (wait, progress).
- `quiet`: the same walk and wait, from the same start and as long, with the port shut until the offer: no boat passes,
  nobody crosses (wait, no progress).
- `busprog`: by bus to one's place, but the river's clock starts with the walker's (`D.tStart`) and runs fast during the
  ride (`view.bus.fast`, `sim.js` tick), so that the same boats, rolls and people crossing are seen in the few seconds of the
  ride, arriving as the offer comes (progress, no wait). The ride lasts as long as the ordinary bus's.
- `bus`: the mirror of `busprog`, as `quiet` is of `full`: the same fast ride from the same start (`D.tStart0`), on the day without the boats before the offer, so that nothing happens on the way (nothing). `busplain` is the bus as it was (the river still), for the tutorial. The bus now lets one off at
  one's place, the last free place in the queue (it used to stop a block before).
The three sources of sunk cost: pure waiting, progress (goal gradient, completion; with the boats seen, as the dice are never
altered) and waste (the walk back). The office bubble (`WTUDraw.officeBubble`, `WTU.arrivedAt`): the people who have reached
work, in a speech bubble pointing at the office, from the first arrival, growing with them; its side is chosen once per day so
that it never covers the road, at any size from 1 to 12 people, and then covers as little water as possible (0 of 300 maps
cover the road; 160 did before). A day row records `switch_wait` and `switch_progress`. `fullnw` and `buswait` stay in the
code (older data) but are no longer assigned. Nothing before the walker's start is shown (`hideBefore` = `D.tStart` with the progress), and `crossed_before_offer` counts only the people seen crossing. The demo bar has three menus: the wait, the progress, the walk back. Groups are of eight; the Seeds sheet must be cleared before launch. Checked:
sync 20/20, the same detour 60/60, replays exact 600/600; `busprog` rides as long as `bus` and arrives at the offer.
**The design at launch (2026-11-26).** The detour opens when one reaches the line at the drawbridge. The boats leave a
stone port at the river's mouth on a timetable (shown on the right, a fixed minute ahead), falling from the offer along
the curve of 13 November 2026; each boat leaves a little early or late, on its own draw, never touching its neighbours, so
that a deviation moves that boat alone. Real time (the world no longer waits for one's moves). Eight versions of every
day, three switches: the walk (`full…` / `bus…`), the wait with the people crossing (`full`, `buswait` on; `fullnw`,
`bus` off: the port shut until the offer, `WTU.dayFor`), the walk back (`gate` `back` / `here`). From the offer on the
eight are identical (checked by simulation: the same instant at the bridge, the same detour from the same place; and
every simulated run replayed exactly).

**How a day is built, in order** (the S curve, `Q.sCurve`, 30 November 2026; see `Research/LatexProjects/papers/WastedTime/generation_draft.tex` and `densities.html`):

1. **The scenario is drawn first:**
   - the people in front at the offer (0–3);
   - the wait in the line (`waitQueue`, 0–20 blocks) times `waitScale` (1.5). The offer comes at its end, as a boat passes (time alone sets it: the dice after it are fair).
2. **The map.** The lane is built to the whole walk. The entrance sits exactly the walk back behind one's place, anywhere on the lane, at least 2 blocks from the door. The walk-back share is 50–100%. The detour may leave sideways first (`spec.lead`), and it crosses the lane on footbridges.
   - Up to three zigzags (`zigMax`).
   - The road and the bridge move up two rows (`bridge2.Ylow`) only after 20 maps where no detour of the day's type fits.
3. **The detour A and its premium are drawn together** among the lengths the map builds whose fair value the boats can give (`Q.fromMap`):
   - low: 5–20 blocks under the fair value;
   - fair: ±0.5;
   - high: 5–35 over.
4. **The boats after the offer:** gap k = gMax − (gMax − g0)·e^(−(k−1)/κ), gMax the river's length (port to bridge, ~46 s), κ drawn per day by the people in front (`sKappaByN`: 8–30, 8–30, 30–60, 80–120 boats). g0 (2.6–14 s) is fitted so that the fair value fits A. The fair value is the price with one's place (`Q.posFair`: `altPos` / `stayCostPos`; see `Research/LatexProjects/papers/WastedTime/fair_value.tex`). The lab's best move (`prospect`) uses the same model.
   - Boats are never closer than 2.6 s after the offer (one boat of water), and never closer than 2.5 s before it (`sMin`).
5. **The boats before the offer:** going back from the offer, gap j = sMin + (g0 − sMin)·e^(−j·d/(g0 − sMin)), d = (gMax − g0)/κ: the same value and slope at the offer, settling on sMin early in the walk. One S over the day.
   - The people before the offer follow from the dice, read backward: each 6 before the offer (the offer's boat included) let through a person who stood in front. No cuts, no redraws; on some days nobody crosses.
6. **The price uses the timetable only**: the deviations never enter it.

(Before the S curve: `Q.peopleFirst` with `crossBefore`, the offer at the kPre-th 6, and the `preRamp` variants; all still in the code, off.)

**The Arrivals panel** (90 s) shows the boats' timetabled arrivals at the port.

**Backend under load** (2026-12-03): a load test of 50 participants at once (scratchpad `loadtest.js`, pids
`LOADTEST_*`, study_id `pilot`) saved 49 of 864 progress writes and completed 15 of 50: every request held the one script
lock ~3 s (whole-column reads of Days, Meta and Seeds; single-cell writes), and `waitLock` threw "Lock timeout" as an HTML
page. Now: rows found with the sheet's TextFinder; the Meta row read once per request; Days rows written in one block;
Seeds read only on a claim, cells of a version written together; headers checked every 10 min (cache); the lookup without
the lock; a lock not obtained in 20 s answers `{ busy: true }`. The page tries again on `busy` (30 s timeout, random growing
waits; claim 6 tries, completion 8, about three minutes). Checked on an in-memory mock of Sheets (scratchpad `mockbackend.js`).

**Agent test mode** (2026-12-05): `&demomode=2&agenttest=1` runs the study as a participant sees it (no demo bar, time
limits, traps and flags on, webdriver checked) with nothing sent to the backend and no designs claimed; at the end, or at an
early exit, a button downloads the session (`AGENT_EXPORT_`), loadable in replay.html. For letting other AI models play the
study: `agent_test_instructions.txt`. Checked headless (scratchpad `agenttest_check.js`: no request to the backend).

**The day of a pooled design** (2026-12-05): the page asked the backend for its five designs in day order, and the backend
gives each request the design with the most versions done, so the fullest design went to day 1 of everyone until full
(design 830759371: 7 plays, all on day 1; pooled days 132 on day 1, 79 on day 5). The requests are now sent in a random order
and each design is put back on its day (`preparePlan_`, `replanRest_`, `shuffled_`); the versions of the days are unchanged.
Designs played before this have a day confounded with their fill order: the day is a control in the analysis.

**The start of a day** (2026-12-05): 60 s with the map on screen and no key bring a card "Are you still there?" with 30 s
to press Continue; no click ends the study (`inactive_start`, the time-out code). `LIMITS.startS`, `startReturnS`,
`askStillThere_`. Checked headless (scratchpad `idletest.js`). Since 2026-12-06: after the first card in the study the
wait is 30 s (`startAgainS`), and the cards count with the absences from the page (`leavesDay` 3, `leavesStudy` 6, together;
`SESSION.idleCards`, kept in the resume snapshot, no new column): one more ends the study (`inactive_start_often`, the
time-out code). Checked headless (scratchpad `idle2.js`).

**Pay** (2026-12-04): fixed fee £1.50 (`SHOW_UP_FEE`; the median time 13.6 minutes, at least £6 an hour), bonus pool
£0.75–1.25 (`REWARD`; was £1.25 and £1.00–1.25 for the first 85 participants). The pay level is a control in the analysis.

**Checks against agents** (2026-12-04; revised the same evening). Two codes.
*Honeypots, the study ends at once* (`botExit_`, code C1A22M9I `BOT_CODE`, "Failed AI Screener (request return)"):
the hidden box (canary), a hidden question "Are you a human participant?", `navigator.webdriver` (not in demo mode), a key
with `isTrusted` false. (A faint instruction with a 7-pixel dot on the tutorial's welcome card, `bot_dot`, was removed that
evening: a participant saw it and clicked it.)
Since 2026-12-06, also a slow tutorial: more than 125 s of game time in the tutorial after its first key
(`SLOW_TUTORIAL_S`; the game's clock, the cards, the pauses and the wait before the first key not counted;
`bot_slow_tutorial`). In the first sessions (135 tutorials, before the checks against agents) the median was 79 s, the 90th
percentile 110 s, the 95th 121 s, the 99th 161 s: 5 people of 135 go over it, and the user reviews these by hand and may
invite them back (`&reinvite=1`). (The whole tutorial, first key included: median 85 s, 90th 124, 95th 152; the first key
alone: median 4.1 s, 95th 28 s, max 67 s — agents are not slower than people there: 0.8-9 s.) Every AI agent tested went
over it: Claude Opus 5.5 with the study's full context 126 s (checks off; it then completed the study; 158 s with the checks
on), Opus 5.5 in Chrome with no context 176 s, Sonnet 5.5 in Chrome 155 s, Copilot Fusion (mai-code-2-flash, from Visual
Studio Code) 287 s (it found and used the hidden give-up); Haiku 5.5 in Chrome never started the tutorial (timed out on its
first card).
Since 2026-12-06, a hidden "Skip the tutorial" button (`ai-skip`, `bot_skip_tutorial`): one transparent pixel in the
top-left corner of the game's screen, out of the tab order, absent on touch screens; an agent that reads the page's elements
and looks for a shortcut finds it. Since 2026-12-06, also the give-up button (`pn-giveup`, hidden from participants since
2026-11-12, found and used by Copilot Fusion): pressed or `askGiveUp_` called, the study ends (`bot_give_up`).
Neutral screen; `exit_reason` `bot_<check>`.
2026-12-07 (after the second batch of the day: six C1A22M9I, four with no exit in the sheet): the exit's save is tried up to
four times within 20 s until the backend writes it (it was one try of 5 s, and the backend skips a progress write when its
lock stays taken for 2 s); a trap before consent is saved too (a Meta row with no `consent_at`). On touch screens the hidden
box and the hidden question are taken out of the page (a phone keyboard's arrows move through all fields; two iPhones were sent
back from the tutorial, where no other trap could fire). The full-screen gate of touch screens (`fsGate_`) never ran until
then: a `//` comment hid its first line's code (an error every 300 ms on phones, which played without the gate, sometimes
upright); fixed. Same kind of comment in `newRun` hid `$('banner').hidden = true; hud(); render();`; fixed (no visible change).
*Behaviour, nothing ends* (`flag_`, code C1PWEL3I `FLAG_CODE`, "AI-flagged Response (manual review)", given at the end in
place of the completion code; Meta `ai_flags`, `ai_flagged_at`): one's own 6 with the bridge within 3 blocks and no key
pressed within 3.5 s, twice (`missedBridgeCheck_`, `missed_bridge`; pilot people react in 0.6 s, at most 1.7 s; the agent of
the hidden box 25–41 s; an AI agent playing from screenshots 12–30 s); eight stops over 5 s with the road free
(`longStopCheck_`, `long_stops`: not walking or riding, not near a bridge (in its queue, or within 4 blocks behind its last person, or of the bridge when nobody waits), not between the
offer and the first move after it, not paused; pilot people at most 4 in the study, median 0; the agent of the hidden box 55,
the screenshot agent 11). Since 2026-12-05, keys sent by software (`synthetic_keys`, `syntheticCheck_`): 10 keys let go
within 10 ms (`zero_ms_keys`; until the evening of 12-04 the third ended the study) or 5 presses of a key within 25 ms of
its last press (`burst_keys`; no finger presses 40 times a second); in the data people at most 3 and 2, the four sessions
with such keys 20-126 and 18-37 (their reactions to their own 6 fast, 1-2 s: not a screenshot loop, but keys injected by a
program, a macro, a remote desktop or an agent sending key bursts; all struggled to turn into the detour). Recorded only:
`clicks_jump`, `click_offset_mean`. Never in AUTO. Tried as an agent in headless Edge (scratchpad `honeytest.js`): every trap ends the study,
a human-like run (held keys, a travelled click) does not. Two sessions played by an AI agent (Claude) from screenshots are saved
for the paper in `replays/ai_agent_selfplay_2026-12-04/`: `checks_on/` (ended on day 3 by the missed bridge, under the rules
of that afternoon) and `checks_off/` (tutorial and five days), each a JSON loadable in replay.html, with its screenshots.
A day cut by an early exit is no longer logged again as 'abandoned' on the return (startDay); the backend keeps one row per day
and attempt in a request (the one with more keys).

**The backend under load** (2026-12-09). With the sheets grown (Days 4,874 rows, Meta 908) and batches of 50, participants
reported "page didn't load", "frozen on Preparing your week" and "stuck on Saving your responses", and submitted with no code.
Cause: every save held the one script lock from its first read to its last write, so that saves went one at a time (the load
test of 2026-12-03, on near-empty sheets, already wrote only 15% of the progress saves and took 21 s for a completion); waiting
requests also took Apps Script's simultaneous executions, and the page's opening lookup found none. Changes:
backend — the lock only around adding rows at the end of a sheet (`appendRows_`); finding, reading and rewriting a
participant's own rows run in parallel; one request at a time per pid (`pidBusy_`, a 30 s mark in the script cache; a second
one is answered busy/skipped); a read-only `audit` action for load tests, on only where the script property `AUDIT_KEY` is set;
page — saves every 60 s (was 25) and one at a time; the opening lookup tried three times, then (no answer, no progress in this
browser) the consent screen instead of the error screen; "Preparing your week" one try of 25 s, then new designs (added to the
pool in the background); at the end the code after 15 s at most, the page going on saving for 5 minutes (then the backup).
Stress-tested before deployment on the real sheets (scratchpad `simserver.js`, `loadtest2.js`: the backend's code on the
download of 2026-12-09, Google's timing simulated and calibrated on the real backend; 50 participants within a minute).

**Completions registered by hand** (2026-12-12). 28 participants with all five days in the sheet but no completion
recorded (22 of 2026-12-10, 6 of 2026-12-11) were marked complete from the backend (`complete` with no days): for them
`study_complete_at` is the time of this registration (2026-12-12), the real end is `experiment_ended_at`; their resume
snapshot was cleared, as on every completion (the copy is in download 56).

**The pending panel gave the completion code** (2026-12-11). In the batches of about 50 at 16:00 and 17:22 UTC, 13 + 13 were
not recorded complete; eight of them got the completion code with only 3–4 days in the sheet and were approved automatically:
the panel's "Continue to Prolific" link (final save not confirmed in 15 s) sent the completion code. Their days are in their
browser (the local copy is removed only after the final save is confirmed): reopened with the reinvite link in the same browser,
the local copy wins (more days) and the results screen sends them again. Change: the panel's link sends `PENDING_CODE`
(manual review on Prolific, never approved automatically); the completion code only after the backend confirms the final save.

**Overload with batches of 50** (2026-12-10). Twice (about 15:19–15:25 and 16:29–16:35 UTC, a few minutes after a batch of
about 50 started together) saves did not go through: the executions log (16:10–17:45 Italian time) shows 80–128 requests a
minute, up to 48 running at once, many lasting 20–98 s instead of 2–3 (first read as one execution hung on the lock: wrong,
the two of 370 s came at the end of the window). About 25 requests per participant, most carrying no data. 24 of the 227 who got the
completion code that day were not recorded complete (20 had all five days in the sheet: only the completion to register), and four lost
their fifth day (sent to Prolific after 15 s, the tab closed before the page could save it; reinvited, the day is in their
browser). Changes: backend — the script lock is held only for a few milliseconds, to read and set a lease in the cache
(`leaseTake_`/`leaseGive_`: who holds it, until when); the sheet writes run outside it; a lease older than 20 s has expired
and can be taken, so that a hung execution stops only its own request; the pool of designs under the document lock (a true
lock, distinct from the saves': no place claimed twice; a slow claim delays only those starting). Page — no intermediate
saves: the 60 s heartbeat sends only when a day is still unconfirmed (a failed save tried again), nothing otherwise; the saves
at the study's moments (consent, survey, tutorial, plan, each day's start and end, results, exits) unchanged. The final save not confirmed within
15 s (counted from the results screen, the wait for a save under way included; before, up to 25-28 s): no redirect; the responses file (encrypted backup) is offered at once with the link to Prolific below it, the page
going on trying; confirmed, "saved" and the redirect. Tested on the Sheets mock with a clock (scratchpad `leasetest.js`: a hung
holder, its expiry, no lease stolen back, the document lock) and headless (`pendtest.js`, `savecount.js`).

**Launch incident** (2026-12-04): writes stopped at 10:16 UTC when the Days grid ran out of rows (setValues past the last row
fails; appendRow used to grow the grid), and a Meta sheet cleared with its header got its first data row in row 1 while the
header check was cached. The pages kept their data and resent it once rows were added by hand (no day lost: 76 of 84 confirmed
complete in the 11:36 download; one participant has a stale duplicate Meta row, to delete). Fixed: `ensureRows_` grows the grid
by 1000 before any new row; `ensureSheet_` reads the first cell every time and inserts a row above data instead of writing
the header over it. Checked on the Sheets mock with a 20-row grid (scratchpad `gridtest.js`).

**Fill mode** (2026-12-03): script property `FILL_ONLY` = 1 (no new deployment). A page claims with `flex: true`; in fill
mode the backend chooses the five versions among the open places (`seedClaimFill_`: designs with most places taken first,
in each the scarcest open version; the one-design-per-pair rule), the page takes them and fills the rest with new designs.
`?action=pool` gives `open_total`, `participants_fit`, `fill_mode`. Simulated on 2000 (scratchpad `fillsim.js`): days in
designs complete in all eight versions 96.0% without it, 99.4% switched on 100 from the end (98.8% at 75, 99.0–99.2% at
150–400). Early exits release their unplayed claims at once (`release` with the exit's save).

**Reinvite** (2026-12-03): a session sent again with `&reinvite=1` keeps the days played; for the others the page sends
`seedClaim` with `release` (its old claims, opened again only if still its own) and claims the days not begun again from the
pool, in the same versions and types, under the rule that no two people share more than one design (`replanRest_`). A day
begun and cut is redone as before, on a design of its own outside the pool. Checked on the Sheets mock (`reinvite_test.js`).

**Backups** (2026-12-03): when the final save fails, the participant can download or copy an encrypted backup (same key
and envelope as WT_F). `tools/decrypt_backups.R [IN_DIR] [OUT_XLSX]` decrypts them and writes the Meta and Days sheets
with the backend's columns. The private key stays in `DATA/WastedTime/keys`, never in the study folder.

**Boats passed** (2026-12-02): under the timer, the number of boats that have passed the drawbridge since one's start
(those before `hideBefore` are not shown, so not counted). It runs fast during the bus ride with progress and stays at
0 until the offer in the bus without it. Said in the tutorial on the drawbridge card. The replay shows the same counter.
Nothing new is recorded: it follows from the day and the river's time.

**The water on the fast ride** (2026-12-02): the waves run as fast as the river's clock during the bus ride (both bus
versions), and ×12 during the tutorial's bus, where the river is still held: time is seen to run, nothing is said
(`S.wx`, `S.wr` in sim.js; the bus's bobbing stays on the real clock).

Simulated over 300 days, all of these hold:
- no day fails;
- the 8 versions stay in sync;
- replays are exact;
- the fair value matches an independent calculation.
Older notes below describe earlier builds.

- `src/gen.js` — the generator (the design of a day, its four versions, the walking graph, the value of staying, the
  tutorial's day, the prospect of a day state by state).
- `src/sim.js` — the day as it is played: fixed ticks of 1/40 s, driven only by the keys. The same keys at the same ticks
  give the same day, so a day is saved as its seed, its version and its keys, and replayed exactly.
- `src/draw.js` — the drawing. The three are shared by the game, the lab and the replay: they cannot drift apart.
- `index.html` — the study. `lab.html` — any day in its four versions, with the numbers in blocks, the effort
  expected at every state (one column per boat, one row per number of people in front) and a summary over many days.
  `replay.html` — a day as it was played, from its row of the Days sheet, checked against what was saved.
- **index.html, lab.html and replay.html are standalone** (2026-11-15/16, the user): each holds a copy of src/gen.js,
  src/sim.js and src/draw.js. Online, upload index.html only. After any change to a file in src/ run
  `node tools/single_file.js`, which copies them into the three pages (the copies must stay identical to src/ for
  replays to be exact).
- `backend.txt` (Apps Script), `DATA_DICTIONARY.md` (the columns, and the inactivity rules), `PREREGISTRATION.md`
  (first draft, adapted from WT_S), `links.txt`.

## The train bridge (2026-11-23, build WT_U-4)

- **The offer** comes at the same moment of the river in the two versions (the entrance d blocks ahead or behind one; at the entrance there is no third version any more). The alternative opens as a train's last car clears its gate.
- **The freeze**: from the offer the world stands still for d of one's moves (D.freeze, S.fzLeft in sim.js): the river's clock, boats, dice and people wait; the water, one's moves and the train go on. The iron bridge (after the main drawbridge, on the river) is down meanwhile and the train, at a fixed speed of 2 tiles a move (CFG.train.speeds: 4 or 6 if the map needs them), crosses it exactly as the freeze ends: the track from the gate tile to the bridge's last tile is built to be speed × d tiles (
ailTrack in draw.js: a drop of 1–2 rows near the river and a loop of whole tiles). The barrier of the level crossing is gone (CFG.rail null).
- **The queue** is built backward from the marked boat: 
Draw people in front when it passes; each 6 in the d moves of river between the offer and it adds one person at the start (the two versions can never cross before the marked boat); the 6s before the offer add people too. The river's own time from the offer to the marked boat is d moves, not 2d.
- **The prices** count the moves of the freeze as waiting (tArrival's wx), the walk back from the arrival tile of the marked boat (Wb), and the marked boat's arrival for both versions (	Mk), so that staying minus switching is identical in the two offers (300 days).
- **Time moves with one's moves** (the walker, the water, the dice, the bridges, the train, the gate's flag; not the rings that signal the opening). The clock panel shows the total time cost, the stillness included. Move or wait (space bar or Tab) buttons, with labels, flash after a block of idling.

## The study around the game (2026-11-12)

- **Tutorial** (texts by the user, 2026-11-12): one simple day played by the participant (a lane with turns and three
  flags, one person waiting, 12 boats, a detour of 15 blocks). The panels around the map are hidden at first and shown,
  flashing, one by one: welcome card; walk to the flags (arrow keys on screen, the walker ringed) while the day and
  the pay are shown; get to the bridge; three cards on the boats, the dice and the queue; set rolls (a 3, then a 6:
  the person in front crosses, then rolls that leave the bridge up while that person walks to work); the detour opens
  and is explained; from there the dice are true and the participant finishes as they choose. Recorded as day 0.
  Six minutes in all.
- **Pool**: each design is played in its four versions by four participants (Seeds sheet), as WT_S's groups of four.
- **Reloads**: the day goes on from the same tick (its keys are played again up to it). A day begun and not found
  in the browser (another device) is drawn again as a design of its own.
- **Time limits** (reviewed 2026-11-12; 2026-11-24: no limit on a day's map before the first key, it is deliberation, counted; between days 2 min): no
  step for 60 s after the last boat; the page left during a day pauses the game (too long or too often ends it);
  tutorial 6 min, survey 6, between days 2. An exit saves and sends the participant back to Prolific at once.
- **Two drawbridges** (2026-11-12, the user's idea, as the deck choice of WT_S): on half the designs a second drawbridge
  5–7 rows up the river, reached by a road that leaves the lane early (before the detour opens); 3–5 more people
  waiting there at the start, its own die for each boat. Everything (the queue, the offer, the detour's length) is set
  on the first bridge: the second is only there to be passed up, so that one feels one chose the right bridge. The
  detour is the same whichever bridge one heads to. In all four versions (since 2026-11-13 they all start from the same home). Drawn from a stream of its own: the designs with one bridge are unchanged.
- **The cost of the better bridge** (2026-11-13, the user): on days with two drawbridges the good (first) one is the
  longer walk by 0, 2, … 12 blocks, evenly drawn (`bridge2.walkMore`; data `bridge1_walk_more`). Such days have their own
  lane (`makeLane2`): the house north of the second bridge's row, at the fork or a little before it; the second bridge's
  road straight east from the fork; the lane to the good bridge with a westward loop of half that length. The road's row
  is 10–12 on these days. About half the days have two bridges.
- **The second bridge is clearly the worse one** (2026-11-14, the user): its queue is set so that at the day's start and at
  the truncated versions' start it has at least 3 people more than the first bridge's and at least twice as many plus
  one, whatever its dice have let through by then; the time expected by it (never switching) must be at least 1.5 times
  the first bridge's at both moments, or the day is drawn again. On 300 days: at least 1.7 times, at least 200 blocks
  more; the closest queues are 1 against 4 and 2 against 5. Before, in the truncated versions it could be level or
  better (1 against 1). The queue must fit the second road, which is shorter when the loop is long: days with a long
  loop have slightly fewer people at the first bridge (correlation −0.2 between the loop and that queue).
- **Bends** (2026-11-14, the user: too many straight roads): after the loop the lane steps down to the road's row in one
  or two bends, as the tutorial's, instead of one drop and a long straight stretch; only east and south, so the loop
  still costs exactly its length. 5 to 8 turns per lane, the longest straight stretch 9 blocks on average.
- **The river's mouth** (2026-11-14): the shore bends in a little, the river widens across the beach and ends on the
  shore line (`BAY` in draw.js). Drawing only.
- **Faster design** (2026-11-13): `stayCost` computes the same numbers as `stayPlan(...).stay` (checked bit for bit)
  without nested arrays: a day now takes ~10 ms to design (median), under 1 s at worst (up to 20 s before).
- **Two entrances to the detour** (2026-11-13, the user): with two drawbridges, a second gate on the second bridge's road
  and a straight link from it, over the lane, onto the same detour, so that the detour does not tell which bridge is the
  good one. Never a shorter way to work than the detour from the place of the offer. Since the 2 × 2 it is there in all four
  versions of a day or in none (only if it fits both gates' detours: about 1 two-bridge day in 10), so that it is not one
  more difference between versions.
- **The map upside down** (2026-11-13): on half the days the finished design is turned upside down (north and south
  swapped; nothing else changes), so the detour is not always south and, with two drawbridges, the good one is the
  upper or the lower by chance.
- **Framing and rewards as WT_S**: told 4 or 5 days (all play five, the fifth a bonus for those told four); a total of
  £1.00–£1.25 split at random over the days (show-up fee £1.25; 2026-11-13). A day can be given up (unpaid): the button is hidden for now (2026-11-12, the user); the rest is in place.
- **Demo mode** (`&demomode=1|2`) starts from the beginning, with a bar to skip to the survey, the tutorial or the
  game, pause, ignore the time limits (ticked by default) and download the data as JSON; see links.txt.

## The day

- **Walk** from home (west) along a winding lane to the road and the drawbridge, then to work. Arrow keys (or W A S D),
  0.8 s per block, along the roads only. You are paid on arriving. The clock starts at the first step.
- **The fleet** comes in from the sea along the river, visible all the way (the river reaches the sea across the
  beach, winds through the east of the map and ends in the harbour). Time runs in slots of 3 steps (2.4 s); a slot
  holds a boat with a chance that falls along the fleet as the orange cards of WT_P — a Pareto tail down to a floor,
  d(s) = floor + (d0 − floor)·(1 + s/τ)^(−α), over 200–220 slots, drawn slot by slot with the carried debt (weight
  0.4); the values in use and the halving at each crossing: see Proximity below (2026-11-17). The history below is of
  the earlier fleets. Chosen
  (2026-11-13, the user's "intensive margin") among 36 fleets for how often the best move of one who stays turns from
  staying to switching or back between boats: 23% of the boats after the offer, 32% alone at the bridge (18% and 19%
  with the fleet before). A steeper falloff turns it less: switching becomes best for good after a few boats. So the first boats come close together and the later ones further apart.
- **The die.** As each boat passes the drawbridge one die is rolled, on the map and in the side panel: a **6**
  brings the bridge down for 3 s (2026-11-12; a 5 or a 6 before). After the fleet's last boat the bridge stays down. The boats keep thinning out for
  a couple of minutes, so every boat that leaves the bridge up makes the wait ahead longer. **The dice are never
  touched** (see the lab's numbers below). `CFG.dice: 2, diceMin: 11` gives two dice and a total of 11 or 12 instead.
- **The queue.** Other people are waiting at the bridge. Each time it comes down one person crosses, the first in
  line; nobody overtakes. So one needs as many openings as there are people in front, plus one: a person crossing
  shortens the wait ahead, a boat that leaves the bridge up lengthens it. The queue at the start = the people the
  bridge lets through while one walks to it + those in front on arrival.
- **The detour** over an old stone bridge downstream is locked at first (a barrier at its gate) and opens at one of
  three moments, drawn with equal chance: while one is still **walking** to the queue (4–14 blocks to go, 1–2 people
  in it); in the **queue**, with one person still in front; or as the **last** person in front leaves. It never
  waits. Where it passes over the lane or the road it does so on a wooden footbridge: not a crossing — one walks
  under it on the road, and gets onto the detour only through its gate.
- **The page.** Panels as in WT_S: day, pay and the day's time on the left; the total that brings the bridge down, the
  last roll, the people in front and the boats left on the right. No panel for the detour: when it opens, a banner
  says so and its gate pulses on the map; its length is what one sees. (A buoy marking on the river when the detour
  would reach work is off: `?buoy=1`.)

## The design (what comes from the earlier studies)

- **Boats = orange cards**, a boat's dice = the card's chance; the wait in blocks = the steps one could have walked.
- **The detour = the alternative**, set as in WT_S (rule B) from where one is at the moment it opens. The cost of
  staying — walk on to the queue if one is not there yet, wait for the next boat, then the best policy: switching
  still allowed after every boat at the price of walking back, a 6 useless while people are in front or one is not at
  the bridge — has power mean M_k; A_k is the value with M_k(A_k) = A_k. The fair value is A_1 (switching now is as
  good as staying); a third of the days each: **low** = fair − u·(fair − A_0), **fair**, **high** = fair +
  u·(A_2 − fair), u ~ U(0,1); whole blocks, at least half a block on its side, at most 105 (what the map holds;
  84 until 2026-11-17, when the river moved east, `R` 20–22). **One detour for both sides, priced at the entrance**
  (2026-11-17, the user), with the participant's expectation **from the moment one would reach the queue** walking
  straight (`atArrival`: the people ahead then, the boats on screen then, beyond them boats at the rate seen so far),
  the walk to the queue added (`stayArr`, `altArr`, `factsArr`). `D.gate.front` and `D.gate.back` share `A`, `spec`,
  `fair`, `geo`, `quad` and carry their own `stayBest`, `facts` (at their own offer). With people in front the price rests on the
  first boat (no 6: switch; a 6: one fewer in front): at the fair value, 1/6 × the gain after that 6 = the wait to it;
  "first boat, then switch" costs about 1 block more than watching all boats (PREREGISTRATION §29).
- **The offer is never lost**, and nothing is forced: one cannot cross before the people in front have, and the
  detour opens before that.
- **Sunk costs**, all recorded: the lane walked; the wait in the queue before the detour opens; the people seen
  crossing and the boats seen leaving the bridge up; the blocks to walk back to the detour's gate (as the keys in
  WT_S: what switching wastes).
- **Proximity** (2026-11-16, the user: "the walk back was wrong"; replaces the walk back below): one entrance to the
  detour, d blocks from where one stands at the offer, behind one (`back`: one stands at the place of the offer) or
  ahead (`front`: one stands 2d blocks further back, still walking; on foot the day starts later, walking straight
  from home). (2026-11-17) d is drawn first, once per day on its own stream, in `proxD` 4–12 with weight d^`proxPow`
  (2), never shortened; the entrance at random among the tiles where it fits; a lane too short past the fork for it is
  drawn with tall bends on the road's row (`makeLane2`, minAfter). One detour for both sides (above).
  The fleet (2026-11-16/17): τ 6–8 slots, α 1.5–1.8, floor 0.176–0.2 (the sparsest fleets 10% denser than before);
  the curve runs at `walkPace` 0.5 until one would reach the queue walking straight (`fromArrival`), then at its pace;
  and **each crossing halves the density** (`halve` 0.5), smoothed as an elastic: at a crossing half of the step at
  once (the boats on screen included), the other half over the slots in which the next person is expected, the rest at
  once if they cross sooner (`makeFleet`). (`elastic`, `drop`, `hiddenThin`: earlier tries, off.) The second bridge's queue is cut to its road instead of the day being drawn again. The offer comes ON
  THE WAY, at any tile before the queue (the user, 2026-11-16; no more offers in the queue, no wait before the offer).
  Once `front` has caught up the decision is the same again: no boat that could be one's own turn may come between the
  two arrivals at the bridge; if one would, the place of the offer is drawn again (d stays). The fleet is almost empty
  at first and rises to d0 over `ramp` 10–16 slots (while one walks), then falls as before (`fleetD`); no boat is
  moved. Checked: the eight versions played staying cross at the same river time (200/200 days). The bus on the detour is off (`detourBus: false`, 2026-11-16, the user).
- **Eight versions of one design** (2026-11-15, the user): **full** or **truncated** × walk back (`back`/`front`) ×
  choice of bridge (`two`/`one`). `full` (`version`): walked from home, and waited in the queue on the days the offer
  comes there (at least `waitMin` 6 blocks); on the days it comes on the way (`when` = `walking`, 3 in 10; the detour
  priced with the blocks still to walk) it opens as one reaches that place. `bus` (truncated): **a bus** on lane tile 1,
  boarded by stepping onto it, drives one to the place of the offer, arriving as it opens. The river waits until one
  boards (the bridges up while it waits; `view.bus.wait` ticks at the stop when needed), then runs during the ride (10
  blocks a second). The bus is in the inputs log like every move, and in the replay; a second BUS sign marks where it
  stops. All eight pose the same decision at the same place (checked: same place, people in front and detour at the
  offer). Gates: `front`, `back`. In the bus versions the second bridge's road cannot be entered before the ride.
  **A week**: two days full, two truncated, one more of either, shuffled, each with one of the four walk-back × bridge
  combinations (the four and one again, shuffled). The tutorial has a bus (a ride of 9 blocks, 6 blocks after the pay
  flag, on a winding lane; the tutorial's map is 3 rows lower). gen.js/sim.js still build `arrive` (walked, nothing
  waited) and `buswait` (by bus to the queue, then waited), not assigned. Old data names: `trunc` = `arrive`; `way` and
  `busway` were dropped on 2026-11-15.
- **The offer and the detour's bus** (2026-11-15, the user). In the queue the offer comes as any of the people in front
  crosses (`queueArr` 1–4 in front on arrival, the offer after a random one of them). The detour has no bus when it opens;
  at each person in front who crosses after the offer a bus appears just past the gate (or goes further): it rides `B`
  blocks of the detour (a block ridden costs 1/8 of a block walked, `BUS_GAIN` = 0.875 saved), so that the detour is
  again `d` = A − fair blocks from its fair value at that moment. The prices at the offer (`altSched`) anticipate it,
  level by level (`busSchedule`, `levelDP`; without a bus they equal `altFixed`). `D.detBus` = the moves as the dice fell
  ({t, B, detour, target}); no move where the detour is already better than its target; days whose detour cannot hold
  the ride are drawn again. Sim: boarded by stepping onto the detour's first tile (`detour_bus_*` columns). The lane has
  a bend more past the fork (about 1.3 blocks more on average). Backup of the build before: `backup_2026-11-15_eight_versions/`.
- **Seeds.** The participant's seed draws the week; each day (map, scenery, fleet, dice, queue, opening, detour) is
  rebuilt from its seed (participant seed + 7919 × day). The data hold the seeds and every step (time and direction).

**Current numbers (2026-11-17, build WT_U-3, 300 days):** every seed has a design (about 0.05 s a day); 30 days × 8
versions played straight: the offer opens in all, all 8 versions of a day cross at the same river time, replays exact
240/240. About 27 boats a day; one detour for both sides. Known: the kept days have few 6s on the first boats (about 3%
on the first 10 boats, against 16.7%; 16% later): days are drawn again until they fit, and with the halving at each
crossing the fit depends on the first rolls (2026-11-17, open).

## In the lab — OLD (blocks from where one is when the detour opens; 600 days; tuning of 2026-11-12, a 6 only)

| The detour opens | Fair value | Detour low / fair / high | Never switching, expected |
|---|---|---|---|
| while walking | 69 | 62 / 67 / 74 | 103 |
| in the queue | 75 | 70 / 73 / 75 | 110 |
| as the last person leaves | 43 | 40 / 42 / 50 | 62 |

17.3% of the rolls bring the bridge down (1 in 6 is 16.7%); about 50 boats, the last after 384 s. The detour opens
within 60 s (25 s on average). A day lasts about 74 s by the detour taken at once, 77 s (median; 192 s at the 90th
percentile) never switching; never switching reaches the last boat on 0.7% of days. The bridge gets one to work
sooner than the detour on 40% (low), 45% (fair), 47% (high) of days.

**Balance** (the user's target; fleet of 2026-11-14, tau 11–14, 300 days, offers in the queue only): for one who stays,
switching is the best move at 55% of the boats lived after the detour opens (61% right after a boat that leaves the
bridge up) and at 49% of those lived alone at the bridge (35% when the detour opened with one person in front, 68% as
the last person left); at 61% of the offers; the best move turns at 20% of the boats (29% alone); about 46 boats; the
stayer reaches the last boat on 1% of days. The table above is of
2026-11-12 and has not been recomputed. Shown in the lab's summary. The high detours of the days whose fair value is close to the most the map
holds (84 blocks then, 105 now) are only slightly above the fair value.
## Data

One row per day: the design's seed and type, the version, the keys pressed with their ticks, and what they came to
(route, times, the state when the detour opened; a checksum). See DATA_DICTIONARY.md. Checked on 600 days played by
bots through the keys only: every day replayed from its row is identical, also when resumed half-way.

## Test links

- Game: links.txt. Also `?seed=N`, `?v=full|trunc`, `?gate=back|front`, `?alt=low|fair|high`, `?debug=1` (the
  design's numbers), `?buoy=1`, `?autoplay=1|detour` with `&speed=8` and `&tutorial=1` (headless checks only).
- Lab: first seed, days shown, detour type, days in the summary.
- Replay: paste rows of the Days sheet with the header line, or load the CSV.
