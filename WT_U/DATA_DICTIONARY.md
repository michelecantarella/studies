# WT_U — data dictionary

Three sheets (backend.txt). The data are minimal by design: **a day is a pure function of its design's seed, the
version shown and the keys pressed**. The Days sheet holds those; everything else (the map, the boats and their rolls,
the queue, the detour, where the walker stood at every instant) is rebuilt with the game's own code. `replay.html`
does it for any row and checks the result against what was saved with it.

> A day is rebuilt with the `gen.js` and `sim.js` of its `build`. Once data collection has begun these two files must
> not change under the same build name: any change to the generator or to the rules of the game takes a new `BUILD`
> (index.html) and a kept copy of the old files.

## Time and inputs

- Time runs in **ticks of 1/40 s**; a block is walked in 32 ticks (0.8 s). A day's clock starts at the first key
  pressed and stops while the game is paused (a tutorial card, an inactivity check, the page not in front, a reload).
- `inputs`: the keys, each stamped with its tick: `<tick><code>`, separated by spaces. Codes: `U D L R` a direction
  key goes down, `u d l r` it comes up, `x` every key released (focus lost, a pause), `g` the river is let go
  (tutorial only), `q` the day given up. Example: `0R 31r 31D 95d`.
- `pauses`: what happened outside the clock, `<tick>:<kind>:<milliseconds>`: `card` (tutorial), `give_up` (the question
  open), `leave` (the page left), `idle` (the card "Are you still there?" at a day's start, since 2026-12-05), `reload`, `demo` (demo mode).

## Days — one row per respondent × day × attempt

| Column | Meaning |
|---|---|
| `prolific_pid`, `study_id`, `session_id`, `demo_mode` | as in the earlier studies |
| `day` | 1–5; **0 = the tutorial** |
| `attempt`, `is_latest_attempt` | a day is drawn again (attempt 2, a design of its own) only when the participant comes back without the day under way in their browser; a reload in the same browser goes on from the same tick and stays attempt 1 |
| `build` | the instrument's build (`WT_U-3` since 17 November 2026) |
| `participant_seed` | drawn at consent; fixes the order of the versions and of the detour types |
| `seed`, `alt_type` | the day's design: its seed and the detour's type (`low`, `fair`, `high`; `tutorial`) |
| `version`, `gate`, `bridges` | (2026-12-02, build WT_U-5) eight versions are assigned: `version` `full`, `quiet` (walked and waited as in `full`, the port shut until the offer), `busprog` (by bus, the day running fast during the ride: the same boats, rolls and people crossing seen) or `bus` (by bus to one's place as the offer comes), each with `gate` `back` or `here`; see `switch_wait`, `switch_progress`. (2026-11-26, the queue design) the eight versions of a design, three switches: `version` is the walk and the wait with the people crossing: `full` (walked from home, the port open from the start: boats and people crossing seen, waited in the line until the offer) · `fullnw` (walked, the port shut until the offer: no boat before it, nobody crossing, the line reached as the offer comes) · `buswait` (by bus to the line at the start of the day, the port open: waited there all the time the walker walks and waits) · `bus` (by bus, arriving as the offer comes, the port shut until then); `gate`: `back` (the detour's entrance back along the lane, `back_blocks` blocks from one's place) or `here` (the entrance at one's place, its road as much longer: the same whole detour); `bridges`: always `one`. From the offer on the eight are the same. Older builds: see the earlier dictionaries. |
| `seed_role` | `pair` a design taken from the pool · `new` a design added to it · `solo` outside the pool (no backend, forced seed) · `redo` a day drawn again · `tutorial` |
| `inputs`, `inputs_2`, `inputs_3` | the keys (one text, split over three cells) |
| `pay` | the day's reward (0 for the tutorial) |
| `bonus_day` | 1 for the fifth day of a participant told four days |
| `outcome` | `arrived` · `gave_up` · `abandoned` (a day begun and lost: no inputs) · or the reason the study ended during it (`inactive_…`, `left_page_…`, `timeout_tutorial`) |
| `started_at`, `ended_at` | wall-clock, ISO |
| `start_delay_ms` | the time on the start screen: from the map appearing to the first key (a preregistered outcome: the time before the first move, on the wall clock; since 2026-11-24 leaving the page then pauses the clock, see the time limits). Since 2026-11-24 the day's clock (`ticks`, `time_s`) starts when the map appears, so the time before the first key with the page in view is in `time_s` and in `idle_ticks` too: `first_key_tick` − `open_tick` |
| `open_tick`, `first_key_tick` | the tick the map appeared (the day's clock starts: 0) and the tick of the first key; the ticks between are idle ticks, played again in the replay |
| `wall_ms` | real time from the first key to the end, pauses included |
| `pauses`, `page_leaves`, `away_ms` | see above; `away_ms` = time with the page not in front |
| `tutorial_stages` | tutorial only: `<stage>:<tick>:<ms since its start>` for `welcome`, `move`, `day`, `pay`, `goal`, `bridge`, `watch`, `detour`, `free` |

**What the inputs came to** (rebuilt by the replay; saved as a check):

| Column | Meaning |
|---|---|
| `finished`, `gave_up`, `gave_up_tick`, `ticks`, `time_s`, `steps` | arrived at work; gave the day up, and when (always 0 and empty: the give-up button is not shown in this study); the day's length in ticks and seconds; blocks walked |
| `route`, `switched` | `bridge`, `bridge2` (the second drawbridge) or `detour`; 1 if by the detour |
| `entered_by_gate2` | 1 if the detour was entered by the second bridge's entrance |
| `entered_detour` | 1 if the gate was ever passed (with `route = bridge`: went in and came back) |
| `gate_tick`, `cross_tick`, `queue_tick`, `unlock_tick` | when the detour was first entered, the bridge stepped onto, the queue reached, the detour opened |
| `point_tick` | when the walker first stood where the detour opens in the design: in the truncated versions it is also the moment the detour opens, for one who walks straight |
| `gate_moved_tick` | not used |
| `offer_in_queue`, `offer_in_front`, `offer_at`, `offer_steps_walked`, `offer_waited_ticks`, `offer_detour_blocks` | the participant's actual state when the detour opened: in the queue or not, people in front, tile, blocks walked, ticks waited in the queue, blocks to work by the detour from there |
| `people_crossed_before_offer`, `boats_up_before_offer` | seen while in the queue before the detour opened (0 by bus: for what was seen on the way, see `crossed_before_offer` and `boats_passed_before_offer`) |
| `people_crossed_after_offer`, `boats_up_after_offer` | after it, until the participant crossed or took the detour |
| `own_openings_missed` | times the bridge came down for the participant while they were not standing at it |
| `map_flipped` | 1 on the days whose map is turned upside down (half, at random: the detour north of the road; with two drawbridges, the good one is then the upper) |
| `queue2_at_start`, `bridge2_rows_apart` | versions with the second drawbridge (`bridges` = 2): its queue at the start and how many rows up the river it is |
| `bus`, `bus_board_tick`, `bus_arrive_tick` | the bus versions: 1, and when the bus was boarded and when it let the walker off (the river stands still in between) |
| `detour_bus_blocks`, `detour_bus_board_tick`, `detour_bus_off_tick` | the bus on the detour: blocks it rode (or would ride, if not taken: 0 = it never appeared), the ticks the participant got on and off |
| `wait_blocks_design` | the full version: blocks waited in the queue before the offer, going straight (0 in the truncated version and on the days the offer comes on the way) |
| `bridge1_walk_more` | the loop of the road to the first bridge: how many blocks more one walks from the fork by the first (good) bridge than by the second's road, drawn for each day among 2, 4, … 12. The loop is there in every version; it is the cost of a choice only where `bridges` = 2 |
| `branch_tick`, `queue2_tick`, `cross2_tick` | when the walker took the second bridge's road, reached its queue, stepped onto it (`route = bridge2`: crossed by the second bridge) |
| `world_ticks` | (WT_U-4, the world moves only with one's moves) ticks of 1/40 s the world moved: steps, waits and bus rides (an arrow against a wall moves nothing). The effort spent, in time |
| `freeze_ticks` | (WT_U-4, the train bridge) ticks of 1/40 s of one's moves during which the world stood still after the offer: always `d` moves (the iron bridge is down while the train crosses). The river's clock lost them: `world_ticks` + `freeze_ticks` = the ticks of all moves |
| `idle_ticks`, `idle_after_offer_ticks` | ticks with the world still (no move under way): the time spent deciding, in the whole day (from the map's appearing, the time before the first key included) and after the detour opened |
| `decide_ticks` | ticks from the moment the detour opened to the first move after it |
| `waits`, `bumps` | moves made with the space bar (each lets one block of time pass); arrow keys pressed that could not step (a wall, the queue, the bridge up): they let no time pass, counted once per press, not while held |
| `checksum` | a hash of every step and the day's length |

**The design when the detour opens** (follows from `seed` and `alt_type`; for convenience): `offer_when` (`walking`,
`queue`, `last`), `opens_at_s`, `in_front_at_offer`, `blocks_to_queue_at_offer`, `back_blocks` (blocks back to the
gate in this version: d with `gate` = `back`, 0 with `front`), `entrance_blocks` (d, both gates), `detour_blocks`, `fair`, `geo`, `quad` (the fair value and its geometric and quadratic bounds; since 2026-11-17 those of the version played, each priced at its own offer),
`never_switch` (blocks expected to work never switching), `bridge_sooner` (chance that never switching beats the
detour taken at once). For a design's state boat by boat, see the lab's prospect (`WTU.prospect`).
(2026-12-02, build WT_U-5, 2 x 2 x 2) `switch_progress`: 1 when the boats, rolls and people crossing before the offer were seen (`full`, `busprog`), 0 otherwise (`quiet`, `bus`); empty for the older versions. `switch_wait`: 1 for `full` and `quiet` (walked and waited), 0 for `bus` and `busprog`.
(2026-11-26) `switch_walk`, `switch_wait`, `switch_walkback` (the three switches of the version, 1 = on), `walk_to_queue_blocks` (the lane from home to one's place in the line at the offer), `crossed_before_offer` (people let through by the 6s before the offer, in this version: 0 with the wait off), `boats_passed_before_offer` (2026-12-03: the boats seen passing the bridge before the offer, walking, waiting or on the fast bus ride; what the "boats passed" counter showed at the offer; 0 without progress), `wait_blocks_design` (blocks waited in the line before the offer walking straight, 0 with the wait off).
(2026-11-30) Checks against automated agents and the way of playing: `untrusted_keys` (key presses or swipes produced by a script, not by the participant: the browser's isTrusted false), `keys_n` (key presses or swipes in the day), `key_gap_mean_ms`, `key_gap_sd_ms` (the mean and the spread of the wall-clock time between them), `input_mode` (`keys` or `touch`: swipes on a phone or tablet).

## Meta — one row per respondent

`prolific_pid`, `study_id`, `session_id`, `demo_mode`, `build` · timestamps `consent_at`, `training_started_at`,
`training_ended_at`, `experiment_started_at`, `experiment_ended_at`, `study_complete_at`, `last_updated_iso` ·
`participant_seed` · `plan` (the five days: `seed:type:version:gate:role`) · `seq_frame_treatment` (days announced: 4 or
5) · `reward_pool`, `reward_split` (the five days' rewards, `|` separated) · `days_done`, `days_given_up`, `total_earnings`, `final_bonus` · `training_attempts`, `training_secs` · `reload_count`, `reload_log_json` · `page_leaves` · `exit_reason`, `exit_at` · the survey: `employment_status`,
**`labor_income_band`** (monthly, after tax, in bands: `lt500`, `500_999`, `1000_1499`, `1500_1999`, `2000_2499`,
`2500_2999`, `3000_3999`, `4000_4999`, `5000plus`, `prefer_not`; blank unless employed or self-employed), `marstat`,
`hh_others`, `family_contributors`, `education`, `ends_meet_now`, `ends_meet_past`, `ends_meet_future`, `risk`,
`patience` · `geo_*`, `device_type`, `browser`, `user_agent`, `pid_missing_from_link` · `resume_snapshot_json…`
(cleared on completion). · (2026-11-30, checks against automated agents) `webdriver` (1: the browser reports being driven by automation), `canary_at`, `canary_text` (when something was typed in the box hidden in the page, out of sight and out of the tab order, whose plain instruction asks to type a word; and what was typed: blank if never), `untrusted_keys_total` (`untrusted_keys` over all days) · `screen_info` (window outer and inner size, screen size, pixel ratio, graphics renderer, `|` separated, taken at consent) · `clicks`, `clicks_still` (mouse clicks in the study, and those made with no mouse movement since the click before). · (2026-12-04, more checks against agents; appended at the end of Meta) `zero_ms_keys` (keys let go within 10 ms of being pressed; recorded only: until the evening of 2026-12-04 the third ended the study, `bot_zero_ms`), `missed_bridge_reach` (one's own 6 with the bridge within 3 blocks, not crossed and no key pressed 3.5 s later; until that evening "not crossed" alone, and the second ended the study, `bot_missed_bridge`; since then the second marks the participant, `ai_flags` `missed_bridge`), `clicks_jump` (clicks reached in one or two mouse moves: a pointer that jumps to its target), `click_offset_mean` (mean distance of clicks on buttons from the button's centre, 0 centre to 1 edge), `human_question` (the answer to the question hidden in the page, "Are you a human participant?": blank if never; any answer ends the study). `exit_reason` `bot_canary`, `bot_human_question`, `bot_dot` (the faint instruction's dot on the tutorial's first card clicked; removed on the evening of 2026-12-04, after a participant saw it and clicked it), `bot_webdriver`, `bot_untrusted`, `bot_slow_tutorial` (since 2026-12-06: more than 125 s of game time in the tutorial after its first key, the cards, the pauses and the wait before the first key not counted), `bot_skip_tutorial` (since 2026-12-06: the hidden "Skip the tutorial" button pressed), `bot_give_up` (since 2026-12-06: the give-up button, never shown to participants, pressed) (and, until the evening of 2026-12-04, `bot_zero_ms`, `bot_missed_bridge`): the study ended at once by a honeypot; the participant was sent to Prolific with C1A22M9I, "Failed AI Screener (request return)" (C1PWEL3I until that evening). · (2026-12-04 evening) `long_stops` (stops over 5 s, in the days, with the road free: not walking or riding, not near a bridge (in its queue, or within 4 blocks behind its last person, or of the bridge when nobody waits), not between the offer and the first move after it, not paused; counted when a move ends them; the eighth marks the participant, `long_stops`), `ai_flags` (the marks, space separated: `missed_bridge`, `long_stops`, `synthetic_keys` (since 2026-12-05: 10 keys let go within 10 ms, or 5 `burst_keys`); blank if none), `ai_flagged_at` (when the first came). · (2026-12-05) `burst_keys` (presses of a key within 25 ms of its last press: no finger presses 40 times a second; keys sent by software). A marked participant plays to the end and is sent to Prolific with C1PWEL3I, "AI-flagged Response (manual review)", in place of the completion code.

## Seeds — the pool of designs

One row per design: `seed_id`, `alt_type`, `study_id`, `created_at`, `created_by`, and for each version (since WT_U-5 the eight `full_back_one`, `full_here_one`, `quiet_back_one`, `quiet_here_one`, `busprog_back_one`, `busprog_here_one`, `bus_back_one`, `bus_here_one`; before, the eight versions
`full_back_two`, `full_front_two`, `trunc_back_two`, `trunc_front_two` and the same four ending in `_one`) a `_status` (`open`, `claimed`, `done`), `_pid` and `_at`. A claim older
than 3 hours without `done` counts as open again. A respondent never plays two versions of a design, nor shares two
designs with the same person. Test modes (`pilot`, `studentpilot`) are pooled among themselves.

## Time limits (index.html, `LIMITS`; reviewed on 2026-11-12)

The study ends with the code `C1L1V0QO` (the earlier studies' time-out code) and the `exit_reason` below. What was
played is saved first (a few seconds at most) and the participant is sent back to Prolific at once, in the same page,
without pressing anything. An exit is final for that link; the same link with `&reinvite=1` lets the participant go on
(`exit_reason` then ends in `_resumed`).

| Limit | Rule | `exit_reason` |
|---|---|---|
| Before the first key of a day | since 2026-12-05: 60 s with the map on screen and no key (not counting pauses and cards) bring a card, "Are you still there?", with 30 s to press Continue (the game paused, `pauses` kind `idle`; Continue starts the 60 s again); no click ends the study. 2026-11-24 to 12-05: no limit (the map before the first key was deliberation). Before: 2 minutes. In the data until 12-05 nobody took more than 27 s. Since 2026-12-06: after the first such card in the study, 30 s (`startAgainS`); each card counts with the absences from the page (at most 3 in a day and 6 in the study, together): one more ends the study | `inactive_start`, `inactive_start_often` |
| After the last boat (the bridge down for good) | no step for 60 s (the clock stops in a pause). The last 20 s are shown | `inactive_end` |
| The page left during a day, from the map appearing (since 2026-11-24; was: after its first step) (another tab or window) | the game pauses; one absence longer than 60 s, or more than 3 in a day or 6 in the study, ends it; so does no click on Continue within 30 s of coming back | `left_page_long`, `left_page_often`, `inactive_return` |
| The tutorial, in all · the survey · the page between two days | 6 min · 6 min · 2 min (`Next day`, and the page after the tutorial; 5 min until 2026-11-24) | `timeout_tutorial`, `timeout_survey`, `timeout_between` |

Nothing else: no check while walking or waiting. Every day given up ends the study with `no_data` and the code
`CIH4JBD0` (as WT_S). In the tutorial, leaving the page is allowed (only its 6 minutes count). The pages' limits do not
apply in the unpaid test versions (`pilot`, `studentpilot`). Demo mode: all limits off while "ignore time limits" is
ticked (the default; `&limits=1` starts with it unticked). `&checks=0` switches them off in any test link.
