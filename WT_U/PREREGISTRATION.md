# Preregistration — *The Value of Wasted Time* (WT_U)

**Study title:** The Value of Wasted Time: Sunk Costs and Effort Provision under Uncertainty
**Build:** WT_U
**Principal Investigator:** Michele Cantarella — IMT School for Advanced Studies Lucca — michele.cantarella@imtlucca.it
**Platform:** Prolific (recruitment) · GitHub Pages (delivery) · Google Sheets + Apps Script (data)
**Ethics:** Joint Ethical Committee of Scuola Superiore Sant'Anna / Scuola Normale Superiore / IMT Lucca — approval N. 23/2026, 30 April 2026
**Document version:** 0.2 · **status: draft for launch, adapted from the WT_S preregistration (12 November 2026) and revised for the final WT_U design (26 November 2026); not yet submitted**

---

## 0. How to use this document

Part I maps onto the fields of the [AEA RCT Registry](https://www.socialscienceregistry.org/), in the registry's order. Part II is the pre-analysis plan, to be uploaded as the registry's **Analysis Plan** attachment (numbered hypotheses, explicit estimating equations, sharpened q-values, Lee bounds for attrition).

Fields marked **[PLACEHOLDER]** need a value; **[HIDDEN]** fields go into the registry's hidden variant (private until the trial is complete); **[DECISION]** items are collected in §14 and must be settled before registering. All simulated figures below were produced by running the instrument's own generation code (`gen.js`) headlessly.

This draft keeps the structure, the hypothesis families and the wording of the WT_S preregistration wherever they still hold. The day-count framing, the random rewards and giving up are carried over from WT_S (12 November 2026). One feature of WT_S has no counterpart in the WT_U instrument yet, the reveal at the end of each day: the text that depends on it is marked **[DECISION 5]**.

---

# Part I — AEA RCT Registry fields

## Trial Information

**1. Trial Title** — The Value of Wasted Time: Sunk Costs and Effort Provision under Uncertainty

**6. Country** — United Kingdom; United States *(to match the Prolific screening actually used —* **[DECISION 2]***)*

**7. Region** — Online sample; no sub-national targeting.

**8. Primary Investigator** — Michele Cantarella, IMT School for Advanced Studies Lucca.

**10. Status** — In development.

**11. Keywords** — Labor

**12. Additional Keywords** — sunk cost, sunk time, partial progress, optimal stopping, abandonment, duration uncertainty, outside option, choice bracketing, waiting, online experiment, time use

**13. JEL Codes** — D81, D91, D83, C91, J22

**15. Abstract**

> How do we value the time we have lost? We study the sunk cost fallacy in effort provision with an online experiment. Participants take part in a simple game, repeated over five in-game days, in which they walk to work to earn a random reward. Because the workplace sits along a river, participants must wait at a drawbridge that comes down with a random but known probability. At a random point, they receive an offer to switch to a detour of known length, which randomizes the sunk costs they have accumulated depending on the scenario they find themselves in. We study whether participants switch or give up (the extensive margin) and how long they keep waiting before switching (the intensive margin) along three dimensions: first, how sunk time and its composition affect these decisions; second, how failures and successes in earlier days affect behavior in later ones; third, how participants respond to sunk costs when they believe later days can amortize the today's losses.

**16. External Link(s)** — https://michelecantarella.github.io/studies/WT_U/ **[DECISION 3]** (public or withheld)

**17. External Link Description** — Live experimental instrument (single-page application, full source in the standalone `index.html`; the same code in `src/gen.js`, `src/sim.js`, `src/draw.js`).

## Dates

**18. Trial Start Date** — **[PLACEHOLDER]** · **19. Intervention Start Date** — **[PLACEHOLDER]** · **20. Intervention End Date** — **[PLACEHOLDER]** · **21. Trial End Date** — **[PLACEHOLDER]**

## Experimental Details

### 28. Intervention (Public)

Participants play five days of a simple game in a single online session of about 10 minutes. Each day they walk a character from home to work on a map seen from above, with the arrow keys, one block every 0.8 seconds. The character can only move along the roads drawn on the map: the road that winds from home to work and, as described below, the detour once it opens; it cannot cut across the rest of the map. They are paid the day's reward when they arrive at work: the only cost of a day is the time it takes.

The road to work crosses a river on a drawbridge. Fishing boats come up the river from a small stone port at its mouth, and the bridge is up. As each boat passes the bridge a die is rolled, in view: on a 6 the bridge comes down for three seconds, long enough for one person to cross. Other people may be waiting at the bridge, in a line: each time the bridge comes down the first in line crosses, and nobody overtakes. The participant therefore needs the bridge to come down once for each person in front, and once more. A timetable beside the map shows when the next boats are due from the port; each boat leaves the port a little earlier or later than its time. Nothing on screen tells how many boats are left: to the participant the boats have no end. The people in front are seen in the line. The game runs in real time.

Every day, when the participant has reached the line at the drawbridge, they are offered an alternative: a detour over a stone bridge further down the river, closed by a gate until then. It is a longer walk, visible on the map from the moment it opens, with no waiting and no chance involved. The participant can take the detour at once or at any later moment, or keep to the drawbridge. Taking it is not final: a participant on the detour can walk back. A participant may give up a day at any time, losing its reward but not other earnings.

Within each day, the map, the boats, the people waiting, the detour's length and the reward are drawn at random. Each day is played by eight participants, in eight versions that face exactly the same situation from the moment the detour opens and differ only in what lies behind the participant, along three switches, each on or off: whether they walked from home or were brought by bus; whether, before the offer, they waited in the line watching boats pass and people in front cross, or arrived just as the offer came with no boat having passed; and whether the detour's entrance is back along the road they came by, so that taking it means walking part of it back, or right where they stand. Across participants, half are told the study has four days and half five; all play five, and those told four receive the fifth as an unannounced bonus.

### 29. Intervention (Hidden) **[HIDDEN]**

*Withhold until the trial is complete: this section describes how days are generated and grouped, which participants are not told.*

What participants know. Participants see the whole map from the start: the road, the river with the boats on it (those due at the bridge in the next half minute or so, from the port to the bridge), the people waiting, and the reward. Beside the map, a timetable shows, on a fixed scale of 90 seconds, when the next boats are due at the port, on their timetable; each boat in fact leaves the port a little earlier or later than its time, and its true time is seen as it leaves. They know that a die is rolled for each boat and that a 6 brings the bridge down for one person, the first in line, and that a detour will open when they reach the line. They are not told how many boats there are: the boats are many more than anyone can wait for, and nothing tells that they end. When the detour opens they see its whole length on the map. They are not told how the map, the boats or the detour are drawn, that days are played in eight versions across participants, nor that the day-count framing exists.

The expectation used throughout, for the length of the detour and for every benchmark of the analysis (the expected effort of staying, switching when the detour becomes the better choice, and so the effort expected to be saved by switching), assumes that the participant knows when every later boat is due: each boat that has left the port at its true time, each boat still in the port at its timetable, each with a one-in-six chance of a 6. This is the information on screen, the timetable continuing beyond the minute shown along the same curve. It is the same in the eight versions of a day. The detour's length itself is set from the timetable alone, every boat at its time, so that the boats' deviations, drawn independently, never enter it.

The boats. Each boat is a chance of success, one in six. From the offer on, the boats become rarer along a single curve: flat at first, then falling as a Pareto curve towards a floor, so that the time between one boat and the next grows with the time elapsed since the offer, following a power law after a short shoulder. Its pace is drawn for each day within a narrow range. Its steepness, which sets the power and the floor together, is drawn for each day evenly between a gentle fall and a cap. The cap depends on the people in front at the offer: about four times as steep as the gentle fall with none or one in front, where steepness moves the fair value little; twice with two; once with three. These are the steepest curves whose fair detour, with room above it for the longer detours, the map still holds without changing any other draw of the day. On the steepest days the seventh gap after the offer is about seven times the first. (Chosen by simulation on 26–27 November 2026, so that every day can be built with a reliable trend.) Each day is built starting from the map: first the road, the people in front and the detour, with its length; then the boats. The timetable after the offer is stretched or compressed by a single factor, chosen so that the fair value of the detour at the offer (below) stands to the detour's length as the day's type requires (see Length of the alternative). The factor is bounded so that the first gap after the offer is between 2.6 and 14 seconds. After the offer two boats are never closer than 2.6 seconds, so that a boat's length of water always separates them; before the offer, never closer than 2 seconds. In simulation the first gap after the offer is about 4.2 seconds (10th–90th percentile 2.9–10.5) and the twelfth about 13.5 seconds (7–44).

The deviations. Each boat leaves the port earlier or later than its time by an amount drawn at random and independently for each boat, evenly between minus and plus half of the gap to its nearer neighbour on the timetable, less a small margin. So boats never overtake or touch one another, and a boat that leaves early or late changes the time of that boat only: the timetable of all the others is unchanged. When the participant decides whether to wait for the next boat, its deviation, seen as it leaves the port, is the only thing that differs at random from the timetable; what lies beyond it is the same as before. The boat that passes at the moment of the offer leaves on time. These deviations are what lets choices after the offer be studied (Part II §3.3 and §5.3); because boats must keep 2.6 seconds apart, they are small where the boats are close (median 0.7 seconds among the first eight boats after the offer). The dice are never altered: each roll is an independent, fair roll.

The people in front, and the offer. For each day three things are drawn first: the number of people still in front of the participant when the detour opens (none to three, each with probability a quarter), the number who cross before the offer (one to four, evenly), and the time the participant waits in the line before the offer (0 to 20 blocks, evenly). The line at the start of the day holds both. The offer comes just after the boat whose 6 lets the last of those who cross before it go: on the days with nobody in front, the offer comes as the last person in front leaves. The dice are the day's own sequence of fair rolls, one per boat in order, and are never altered or drawn again: the number of boats before the offer is simply as many as it takes for that many 6s to come. Those boats are then spread over the time from the start of the walk to the offer, at a steady pace between 2 and 6 seconds and, in the last few boats, thinning out into the curve after the offer with no step. When the pace needed to give the wait drawn falls outside those bounds, the wait is what the bounds allow (and never so short that the offer would come before the participant reaches the line); when the 6s come so soon that their boats could not fill the walk even at 6 seconds, the boats of the walk start further along the day's rolls, those before belonging to boats gone before the walk. Because the moment of the offer is set by the rolls up to it and nothing after it, the rolls after the offer remain independent fair rolls: in simulation 16.6% of them are 6s. In simulation the pace before the offer is a median of 2.7 seconds (10th–90th percentile 2–5.7) and the wait in the line a median of 11 seconds (3–34). The detour opens at the same moment of the river's clock in all eight versions, with the participant at the same place in the line.

The walk. The road from home to the line is drawn for each day, between 25 and 50 blocks long. The detour's entrance is somewhere along it: the part of the road from the entrance to the participant's place in the line (the walk back) is a share of the whole road, drawn evenly between 50% and 100% (the entrance at the door of the home). The entrance is placed exactly there, wherever it falls on the road, beside the home too, but never closer than two blocks from its door. Where the road at the entrance does not let the detour head straight for the fields, the detour first runs two or three blocks sideways, away from the road ahead where it can; wherever it meets the road it passes over it on a small footbridge. In simulation the share of the road walked back is a median of 70% (10th–90th percentile 60–90%, at most 96%), and on half of the days the detour leaves its entrance sideways.

Versions. Every day is played by eight participants, from the same home and along the same road. The eight versions are all the combinations of three switches, each on or off:
- The walk. On: the participant walks from home. Off: a bus takes them, with the river still during the ride, to the line.
- The wait, with the people seen crossing. On: the port is open from the start of the day: the participant sees the boats pass and the people in front cross with the 6s, while walking or (by bus) waiting in the line from the moment the walker sets off, and waits in the line until the offer. Off: the port is shut until the offer, no boat passes the bridge before it and nobody crosses, and the participant reaches the line exactly as the detour opens; the line then holds only the people who will still be in front. With the walk off and the wait on, the bus brings the participant to the line at the start of the day and they wait there for all the time the walker spends walking and waiting: the two then see the same boats and the same people cross, and differ only in the walk.
- The walk back. On: the detour's entrance is back along the road, as drawn. Off: the entrance is at the participant's place in the line, and the detour's road is longer by the same number of blocks, so that the whole detour, from where the participant stands, is equally long.

From the moment the detour opens the eight versions are the same: the same place in the line, the same people in front, the same boats with the same deviations and the same dice, and the same number of blocks to work by the detour. Any two versions that differ in one switch differ in that alone. In simulation, a participant who walks straight on and keeps waiting reaches the bridge at the same instant in all eight versions on every day tried, and the detour from where they stand at the offer is equally long in all eight.

Each participant plays five of the eight versions, chosen at random and in random order. When a participant starts, for each of their five days the study looks for a day whose required version is still to be played; if there is one, the participant plays it, otherwise a new day is drawn, played in the required version, and kept for later participants. A participant never plays two versions of the same day, and is never grouped twice with the same participant. Over participants, the eight versions are equally frequent and the three switches are unrelated to one another.

On half of all days, at random, the whole map is turned upside down (north and south swapped, nothing else changed).

Length of the alternative. When the offer comes, staying (waiting for the next boat, then switching or not after every later boat, as is best) is a gamble. The fair value is the length of the detour that makes staying and switching equally costly when the gamble is valued by its expected (arithmetic mean) cost. In a third of the days the detour is shorter than the fair value by 5 to 20 blocks (drawn evenly), so that switching is usually the better option at the offer; in a third it equals the fair value, within half a block above or below it with equal chance; in a third it is longer than the fair value by 5 to 35 blocks (drawn evenly), so that staying is better at the offer and switching becomes the better move after a number of boats that varies from day to day. The detour is chosen first, at random among the lengths the map can build both from the entrance and from the participant's place in the line (for the versions with the walk back off), with a road of up to three zigzags in the fields; on days whose detour does not fit, the road and the drawbridge are moved two rows up the map, leaving room for the third zigzag; the boats' timetable is then scaled so that the fair value lies where the type puts it (see The boats). Every detour therefore has the length its type asks for. The fair value is computed at the offer, from the participant's place in the line, with the expectation described above, and it takes into account that the participant may leave the line. The people in front cross at their 6s wherever the participant is; only the participant's own 6 requires them to be at the bridge, and it is lost if they are away. Time passes the same walking or waiting. So, while people are still in front, the participant can walk back towards the detour's entrance at no cost and still come back in time for the first boat that could be theirs, and decide at the entrance. The fair value is the longest detour for which heading for it at once is still the best play. It is computed by working backwards from the last boat of the timetable: before each boat, for each number of people still in front and each place between the bridge and the entrance, the cheapest of taking the detour from there and moving, within the time to that boat, to any place not ahead of the people in front and waiting for the boat there, a 6 letting the first in line cross or, with nobody in front, letting the participant cross if they stand at the bridge. With people in front this fair value is much lower than if one had to stay in the line (about 20 blocks lower with one person in front, 45 with two), which is what allows up to three people in front. The same detour, priced this way, is used in all eight versions. In simulation the fair value is about 80 blocks (10th–90th percentile 55–101).

Reward. Each participant has a total reward between £1.00 and £1.25, drawn at random and split at random across the five days, with at least £0.10 per day. A day's reward is unrelated to anything else about that day and is shown throughout; it is paid on arriving at work.

Day-count framing. Half of the participants, chosen at random, are told the study has four days, and half five. Everyone plays five; for those told four, the fifth is introduced only when it starts, as a bonus. Nothing else about the days changes. Each day pays only its own reward, so a loss in one day cannot actually be recovered in another; but participants who believe more days follow may treat a lost or risky day as something later ones can make up for. Those told four believe their fourth day is their last opportunity to earn in the study, and the unexpected fifth shows whether their behaviour changes back once another opportunity appears.

Reveal. In WT_S every sequence was revealed in full at its end. It is not in the WT_U instrument yet **[DECISION 5]**.

### 30. Primary Outcomes (end points)

1. Switching at the offer: whether the participant takes the detour before the next boat passes the bridge. One observation per day.
2. Switching after the offer: whether the participant takes the detour after a given later boat, among those still waiting for the drawbridge. One observation per boat after the offer.
3. Switching at any point: whether the participant reaches work by the detour. One observation per day.
4. Giving up: whether the participant gives up the day, losing its reward. One observation per day.
5. Time to respond to the offer: the time, in seconds, between the moment the detour is offered and the participant's first key press after it. One observation per day.
6. Total time cost: the time from the first key pressed to arriving at work. One observation per day. This is the time shown to participants during the day.
7. Time before the first move: the time, in seconds, between the map appearing at the start of the day and the first key pressed (the time spent on the start screen, deciding to begin). One observation per day. The river does not move until the first key is pressed.
8. Waiting after the offer: how long the participant keeps waiting for the drawbridge after the offer, in boats and in seconds, until they take the detour or cross; and, at each boat, whether they wait for the next one (outcome 2).

### 31. Primary Outcomes (explanation)

The game runs in real time from the first key pressed: the boats, the people and the dice move whether or not the participant moves, so waiting needs no key, and hesitating is staying. (An earlier draft had the world move only with the participant's moves; it was dropped on 24 November 2026.) The game pauses only when the page is left.

All come from the per-day records described in the data dictionary. A day is saved as the seed of its design, the version shown and every key pressed with its time; from these the whole day is rebuilt, exactly as it was seen and played. For every boat at which a participant could decide, we therefore know what they saw: where they stood, the people in front, the boats still to come and how far apart, and the detour's length from there. From this we compute the time expected before reaching work if they stay, switching later or not as is best, and the time expected if they never switch. Comparing the first with the detour gives the time saved, or lost, by switching in expectation.

The time already walked and waited, the people seen crossing, and the walk back to the entrance as a part of the detour, enter none of these comparisons: by construction the eight versions of a day have the same boats and people ahead and the same detour at the offer. A participant who decides only on what lies ahead should not respond to them, and the eight versions should behave the same.

### 32. Secondary Outcomes (end points)

1. When participants switch: the boat after which they switch, and whether they switch at the offer or later.
2. Deliberation in the game: steps towards the detour's entrance later reversed; leaving the line and coming back. (The time to respond to the offer is primary outcome 5.)
3. Detours entered and then left to go back to the drawbridge.
4. Openings of the bridge that were the participant's own and were not used.
5. Attention: inactivity checks shown, times and time the page was left, the delay before leaving home.
6. Reloads: days resumed after the page was reloaded, and days drawn again after the participant returned from another device.

### 33. Secondary Outcomes (explanation)

Before the training, a two-screen survey asks about education, employment, monthly labour income in bands (if employed), marital status, household size, whether other people contribute to household expenses, and how easily the household makes ends meet now, a year ago and a year from now, followed by self-reported risk tolerance and patience. Approximate location and device type are recorded at consent. The game pauses whenever its page is not in front, so that a wait cannot be spent elsewhere; if the page is reloaded the day goes on from the same instant, so nobody can learn how a day ends by leaving and coming back.

### 34. Experimental Design (Public)

Each participant plays five days. Within each day, the map, the boats, the people waiting, the detour's length and the reward are drawn at random, independently for every day. Every day is played in eight versions by eight participants: all the combinations of three switches that lie behind the participant when the detour opens (walked from home or brought by bus; waited in the line watching boats pass and people cross, or arrived just as the offer came; the detour's entrance back along the road or right where they stand). From the offer on, the eight versions face exactly the same situation. The comparison between the versions of the same day makes the time already spent, the people seen crossing and the walk back random, while everything ahead is held fixed.

Two features are randomized within participants, day by day: the version (each participant plays five of the eight, at random) and the type of detour (shorter than, equal to or longer than the fair value). One is randomized across participants, once for the whole session:

- Day-count framing (2 arms, 50/50). Participants are told the study has four or five days. All play five; those told four receive the fifth as an unannounced bonus.

After consent and the survey, an interactive tutorial on a simple map teaches, in this order, how to walk, the day and the pay shown on screen, the goal, how the bridge comes down and how the queue works, and how the detour works; the participant then finishes that day as they choose. The tutorial's rolls are set until the detour opens (the bridge stays up, then comes down for the person in front, then stays up while that person walks to work); from the moment the participant is free to choose, its rolls are true. The tutorial is not paid, and what participants do in it is recorded.

### 35. Experimental Design (Hidden) **[HIDDEN]**

Simulated with the instrument's own code, 300 days (26 November 2026):

| | |
|---|---|
| Rolls that bring the bridge down: all; after the offer | 16.3%; 16.6% (one in six is 16.7%) |
| People in front at the offer | none to three: about a quarter each |
| Road from home to the line, blocks | median 37 (10th–90th percentile 27–49) |
| Walk back to the entrance, blocks | median 27 (18–39) |
| Walk back as a share of the road | median 70% (60–90%), at most 96% |
| Detours leaving their entrance sideways first | 52% |
| Time waited in the line before the offer, blocks (wait on) | median 14 (4–43) |
| People seen crossing before the offer (wait on) | median 2 (1–4) |
| Boats seen passing before the offer (wait on) | median 14 (7–30) |
| Boats on screen at the offer | median 6 (3–11) |
| Gap between boats on the timetable after the offer: first; twelfth | 4.2 s (2.9–10.5); 13.5 s (7–44) |
| The offer, seconds of the river's clock from the start of the walk | median 42 (31–62) |
| Fair value of the detour, blocks | median 80 (55–101) |
| Detour shown, by type (shorter / fair / longer), blocks | 75 / 79 / 81 (medians) |
| Switching the better move at the offer, by type | 91% / 49% / 6% (the longer ones: when the boats already out of the port run late) |
| Expected effort of never switching, from the offer, blocks | median 198 (119–271) |
| Detours that could not be built at the length their type asks for | 0% |
| Days with the same situation from the offer on in all eight versions (the walker reaching the bridge at the same instant; the same detour from the same place) | 100% |

Because the detour is set close to the fair value, the choice at the offer is close to call on a third of the days by construction, and on another third (the longer detours) the better move turns from staying to switching after a number of boats that varies from day to day.

The fair value is the length of the detour at which switching and staying cost the same, when staying keeps the option of switching later. It is therefore below the effort expected from never switching. Since the boats thin out, a boat that passes without the bridge coming down makes staying worse and switching, at a detour that does not change, more attractive; a person crossing in front does the opposite; and each boat's deviation from its time moves, at random, the value of waiting for that boat. The best move therefore changes during a day, and is recorded boat by boat.

### 36. Randomization Method

Randomization is done by the participant's browser at consent and recorded immediately: the framing by a fair coin; the total reward and its split over the five days; a random number (the participant's seed) that fixes the five versions played, their order and the order of the detour types over the five days. The version of each day is set by the grouping: the participant plays either a missing version of a day other participants have already played or a new day in the version required. Each day is itself generated from a seed, saved with the data, from which it can be rebuilt exactly. All are saved and restored if the page is reloaded.

### 37. Randomization Unit — Individual participant (framing); the day (version within a group of eight, type of detour).

### 38. Was the treatment clustered? — No.

### 39. Planned Number of Clusters — Not applicable: no treatment is assigned to groups. The version of a day is assigned within groups of eight, which are blocks, each containing all eight versions. For inference, standard errors are clustered by participant.

### 40. Planned Total Number of Observations — 2,000 participants, five days each (10,000 days, about 1,250 groups of eight); the analysis of waiting after the offer adds one observation per boat for every offer that is not taken at once.

### 41. Sample Size by Treatment Arms

1,000 participants per framing arm; an eighth of the days in each version (1,250 days each); each switch on in half of the days (5,000); a third of the days with each type of detour.

### 42. Power Calculation

By simulation (26 November 2026), with 2,000 participants playing five days each in the eight versions, a day effect and a participant effect, and an outcome measured in standard deviations of its day-to-day noise: the smallest effect of each switch detectable with 80% power at the 5% level is about 0.08 to 0.11 standard deviations; of all three switches together (all on against all off), about 0.16; of the interaction of the walk with the walk back, about twice that of a single switch. The rates of switching in this game are not known before the pilot; the figures will be restated in those terms once the pilot has given them.

## Institutional Review Board

**43.** Yes · **44.** Joint Ethical Committee of Scuola Superiore Sant'Anna, Scuola Normale Superiore, and IMT School for Advanced Studies Lucca · **45.** 2026-04-30 · **46.** N. 23/2026

## Docs & Materials

| Document | Type | Public at registration? |
|---|---|---|
| Experiment source code | Survey Instrument | **[DECISION 3]**: recommend withholding until complete |
| Technical documentation, data dictionary, server code, replay tool | Other | Withhold until complete |
| Consent form text | IRB Protocol | Public |
| Part II of this document | Analysis Plan | **[DECISION 3]** |

---

# Part II — Pre-Analysis Plan

## 1. Motivation

Someone who has spent time on an unfinished task and is offered a different way to reach the same reward should compare only the time each option still requires. Time already spent should play no role. The robust empirical finding is that it does.

This study goes further in three ways. First, time spent often leaves something behind that switching would throw away. Here it leaves a place in a queue and a stretch of road walked, and taking the detour can mean walking part of that road back. Under a **sunk-effort** account, the time already walked and waited keeps people going; under a **waste** account, it is what switching visibly throws away, the road walked back, that does. The design separates the two because the walk back is switched on and off independently of the walk: it can be present without any road walked (by bus) and absent after a long walk. Second, each day is played by eight participants, with every combination of a walk, a wait in the line watching others cross, and a walk back, facing exactly the same situation ahead, so the effects are measured by comparing versions of the same situation. Third, waiting is itself a source of sunk cost: every boat a participant decides to wait for adds time they chose to spend. The boats' random deviations from their timetable make waiting for the next boat more or less worthwhile at random, and so let us measure, boat by boat, whether waiting that was induced at random makes participants wait longer still.

The study also asks how what happened in earlier days affects later choices, and whether participants treat the session as a whole.

## 2. Design summary

Each participant plays five days. Each day they walk (or ride) from home to a drawbridge where other people may be waiting; a die is rolled for each boat, and a 6 lets the first in line cross; the boats come from a port on a timetable that is shown, each a little early or late, and have no visible end. When the participant reaches the line, a detour of known length opens at the same reward; the participant can take it then or at any later moment. Every day is played in eight versions by eight participants. Across participants, half are told there are four days and half five. Details in Part I §28–29 and §34–35.

## 3. Identification

### 3.1 What participants see can be reconstructed exactly

Each day is rebuilt from its seed, its version and the keys pressed: where the participant stood at every instant, the boats and their rolls, the people in front and, once open, the detour from where they stood. We can therefore compute what a forward-looking participant would do at every decision point, using only what the participant could see.

### 3.2 Groups of eight

The eight versions of a day share everything ahead at the moment of the offer: the same place in the line, the same boats with the same deviations and dice, the same people in front, the same number of blocks to work by the detour. They differ only in what lies behind, along three switches: the road walked from home, the wait in the line with the boats seen passing and the people seen crossing, and the share of the detour that is road walked back. Which participant plays which version is random. Comparing the versions of the same day therefore measures the effect of each of the three, and of their combinations, holding fixed everything a forward-looking participant should care about, with no need to model what lies ahead.

### 3.3 What varies at random within the sunk costs, and after the offer

Across days, the amounts vary at random: the blocks walked (25 to 50), the time waited in the line (0 to 20 blocks), the people seen crossing and the boats seen passing, and the blocks to walk back (a share of the road between 25% and 100%).

After the offer, each boat's deviation from its timetable is drawn at random, independently of everything before it, and seen only as the boat leaves the port, some 30 to 50 seconds before it reaches the bridge. Among the participants still waiting when a boat's deviation becomes visible, whether that boat turns out early (waiting for it is worth more) or late (worth less) is therefore unrelated to who they are and to what they did before. Because a deviation moves that boat alone and leaves the timetable of the others unchanged, the situation ahead once that boat has passed is the same whether it was early or late. The deviation is thus an instrument for waiting one more boat: it induces some participants, at random, to wait for a boat they would not otherwise have waited for, and the comparison of what they do afterwards, at the same moment of the river's clock, shows whether waiting that was induced at random makes them wait longer still. A forward-looking participant who was induced to wait would, once that boat has passed, behave as one who was not.

### 3.4 Previous days

Every day is drawn independently of the previous ones. What happened in the previous day (how long it took, and whether the participant's choice turned out to have been the faster one) is therefore unrelated to what the next day offers, and its effect on the next choice can be estimated holding the next day's situation fixed.

### 3.5 The framing

Each day pays only its own reward, so in a standard model the number of days that follow should not change any decision within a day: nothing lost in one can be recovered in another. Any difference between participants told four and those told five in the fourth day, and in particular in how much they respond to sunk costs there, therefore reflects how participants bracket their choices across the session.

## 4. Hypotheses

Three confirmatory families, one for each question of the study, with multiple testing controlled within each family (§7), and a set of exploratory analyses. Every hypothesis is tested at two margins: the extensive margin, the choices made once per day (switching at the offer, switching at any point, giving up), and the intensive margin, the choice to switch or keep waiting made at each boat after the offer.

### Family A — Sunk time and its composition

> **A1 (participants respond to what lies ahead).** The more time switching is expected to save, the more likely participants are to switch, at the offer and afterwards.

This is a check on the design: if A1 fails, the other hypotheses cannot be interpreted, and we report that and stop.

> **A2 (sunk time).** Participants with all three switches on (walked, waited watching people cross, the entrance back along the road) switch less, and wait longer after the offer, than those with all three off (by bus, arriving as the offer comes, the entrance where they stand), who face the same situation with nothing spent.

> **A3 (composition of sunk time).** Holding fixed what lies ahead, switching and waiting depend on (a) the walk from home, (b) the wait in the line with the boats seen passing and the people seen crossing, and (c) the walk back: whether part of the detour is road to walk back. For (c), the **waste** account predicts less switching with the walk back on, and more so the longer it is; and, since walking back road one has walked oneself throws away one's own effort while walking back road one was driven along does not, a larger effect of the walk back when the walk is on than when it is off (the interaction of the walk with the walk back). We also report the other interactions of the three switches, and how each effect grows with its amount (blocks walked, time waited, people seen crossing, blocks to walk back). We report whichever obtains, without claiming to have predicted it.

> **A4 (waiting as a sunk cost).** Waiting for a boat that a participant was induced to wait for by its random deviation (§3.3) makes them wait longer afterwards than a forward-looking participant would, compared at the same moment of the river's clock with those who were not induced; and this effect is larger with the walk and the wait on.

### Family B — Previous days

> **B1 (time spent).** The time taken by the previous day affects switching in the next one, holding the next day's situation fixed.

> **B2 (revealed outcome).** Participants whose previous choice turned out to have been the wrong one switch differently in the next day from those whose choice turned out right. **[DECISION 5]**: in WT_U as it stands a participant who waits sees how the dice fell, but one who takes the detour does not see when the bridge would have come down, and nobody is shown the outcome of the road not taken; B2 needs the reveal to be decided.

Both are tested in either direction.

### Family C — Amortizing across days

> **C1 (sunk costs in the believed last day).** In the fourth day, the difference between the versions with all switches on and all off (A2) differs between participants told there are four days and participants told there are five.

> **C2 (behaviour in the believed last day).** In the fourth day, participants told four switch and give up at different rates from participants told five.

> **C3 (unexpected extra day).** For participants told four, behaviour in the unannounced fifth day differs from their behaviour in the fourth.

### Exploratory analyses (reported as such, without multiple-testing adjustment)

How the effects in Family A vary with risk tolerance, patience, labour income and how easily the household makes ends meet; how long participants take to respond to the offer, and whether this depends on how close the two options are; learning over the five days, and whether a version played earlier changes behaviour in a later one; whether switching is more likely at the offer than after later boats in the same situation; how participants respond to a person in front crossing after the offer; detours entered and then left; behaviour in the tutorial's free choice; and behaviour after pauses and reloads.

## 5. Estimating equations

Participant *i*, day *s*, group of eight *k*. Linear probability models, with logit as a robustness check; standard errors clustered by participant throughout.

### 5.1 Switching at the offer and waiting after it: versions (Family A)

For grouped days, all versions:

**Equation (1)**
```
y_is = κ_k + β_W · Walk_is + β_Q · Wait_is + β_B · Back_is + interactions + δ' · X_is + ε_is
```
- `κ_k`: one indicator per group of eight, which absorbs everything ahead at the offer.
- `Walk`, `Wait`, `Back`: the three switches (on = 1). `interactions`: the three products of two switches and the product of all three, so that the eight versions are fully described.
- `X`: position of the day in the session, reward, framing arm.
- `y`: switched at the offer; and, for the intensive margin, the boats waited after the offer and the time waited after the offer before switching or crossing.

A2: the difference between all on and all off (the sum of the three switches, their interactions included) is negative for switching and positive for waiting. A3: β_W, β_Q, β_B; A3 (c): the interaction of `Walk` and `Back`, against zero.

### 5.2 Switching at the offer: amounts (Family A)

**Equation (2)**
```
y_is = κ_k + β_W · Walked_is + β_Q · Waited_is + β_P · Crossed_is + β_R · BackBlocks_is + δ' · X_is + ε_is
```
- `Walked`: blocks walked from home (zero by bus); `Waited`: time waited in the line before the offer (zero with the wait off); `Crossed`: people seen crossing before the offer (zero with the wait off); `BackBlocks`: blocks to walk back (zero with the walk back off).

A3, how each effect grows with its amount. A1 is tested in equation (2) without the group indicators, adding the time expected to be saved by switching (positive coefficient).

### 5.3 Waiting after the offer, boat by boat (Family A; Families B and C in §5.5–5.6)

One observation per boat after the offer at which the participant was still waiting for the drawbridge, from the moment the deviation of the next boat was seen, until they take the detour or cross. The outcome is whether the participant waits for that boat.

**Equation (3), first stage and reduced form**
```
WaitNext_ist = κ_k + μ_(t) + π · Dev_ist + γ' · Ahead_ist + λ' · Switches_is + δ' · X_is + ε_ist
```
- `Dev`: the next boat's deviation from its timetable, in seconds, seen as it left the port; `Ahead`: the time expected to be saved by switching at the timetable (without the deviation), the people still in front, the boats left; `μ`: one indicator for each number of boats since the offer; `Switches`: the three switches.
- Because the deviation is drawn at random and independently of everything before it, and is seen only once the participant has already chosen to be there, π is the causal effect of a better or worse next boat on waiting for it, among those still waiting, with no selection on the deviation. A1 at the intensive margin: π < 0 (an earlier boat makes waiting more likely).

**Equation (4), induced waiting (A4)**
```
StillWaiting_is(τ) = κ_k + θ · Induced_ist + λ' · Switches_is + γ' · Ahead_ist + δ' · X_is + ε_is
```
estimated by two-stage least squares with the deviation `Dev` as the instrument for `Induced` (having waited for that boat), among those still waiting when its deviation was seen. The outcome is whether the participant is still waiting at a later moment τ of the river's clock, after that boat has passed in both cases (we report τ at the next boat's timetable and at 10 and 30 seconds later), and the time waited from then on. Since the situation ahead from τ on does not depend on the deviation, a forward-looking participant gives θ = 0; A4 predicts θ > 0, and larger with `Walk` and `Wait` on (the interactions of `Induced` with the switches, each instrumented with `Dev` times the switch).

**Dynamic selection.** The participants still waiting at a later boat are not a random subset of those who received the offer: they are the ones who chose to stay at every earlier boat. Comparisons of the versions among those still waiting, or of the time waited since the offer, would attribute to the wait what is due to who is left (Heckman and Singer 1984; Hernán 2010). Equations (3) and (4) avoid this by using only the deviation of the next boat, which is random among those still there. The comparisons of versions avoid it by using all days, not only those still waiting:

1. **Switching by a given boat, on all days.** For each number of boats *k* since the offer, the share of all days on which the participant has switched by boat *k*, compared between versions with equation (1). Every day that received the offer is used, so no selection enters (Robins 1986).
2. **The whole sequence of choices, with a term for each participant**, as a secondary specification: the sequence of stay-or-switch choices from the offer until the participant switches or crosses, with a random intercept for each participant, identified from the participant's behaviour across the five days.

### 5.4 Switching at any point

**Equation (5)**: equation (1) for y = reached work by the detour and y = gave up, together with equation (2) with these outcomes.

### 5.5 Previous days (Family B)

For days 2–5, equation (1) with two additional terms describing the previous day: the time it took (B1), and an indicator for a previous choice that turned out wrong (B2, [DECISION 5]), controlling for the previous day's version. At the intensive margin, equation (3) with the same two terms, and the check by boat *k* of §5.3.

### 5.6 Framing (Family C)

**Equation (6)**
```
y_is = κ_k + β_A · AllOn_is + θ · Told4_i × Day4_s × AllOn_is + η · Told4_i × Day4_s + ρ · Told4_i × AllOn_is + switches + δ' · X_is + ε_is
```
over days 1–4, for y = switched at the offer, switched at any point, gave up, the boats waited after the offer, on all eight versions; `AllOn` marks the version with all three switches on and `switches` are the three switches and their interactions, so that `AllOn` is measured against all off. C1: θ ≠ 0, the difference between all on and all off in the fourth day, between framing arms, relative to the first three days. C2: η ≠ 0. C3: among participants told four, the difference between the fifth and fourth days, against the same difference among participants told five. At the intensive margin, the same terms are added to equation (3) and to the check by boat *k*.

## 6. Balance and controls

We regress education, employment, labour income band, household size, ends-meet (now), risk tolerance, patience, country, device type and time of day on the framing indicator and on the versions played, and report joint F-tests. Any covariate imbalanced at 5% is added as a control, and both specifications are reported. Controls are those named in §5; anything else is exploratory.

## 7. Multiple testing

Within each family we report unadjusted p-values and sharpened q-values controlling the false discovery rate at 5% (Benjamini, Krieger and Yekutieli 2006; Anderson 2008), using the main specification of each hypothesis at each of the two margins (§4), so that every hypothesis enters its family once for the extensive and once for the intensive margin. Exploratory analyses and robustness checks are not adjusted.

## 8. Exclusions

In order, reporting the number excluded at each step:
1. Internal test sessions.
2. Participants who did not complete all five days (see §9), including those whose study ended early for inactivity or for leaving the page (the rules are in the data dictionary).
3. Days drawn again because the participant returned without the day under way (kept for the reload analysis).
4. From the group analysis: days whose other versions were never played.

No participant is excluded for inattention in the main specification. As a robustness check, we exclude days during which the page was left.

## 9. Attrition

**Equation (7)** `Complete_i = π0 + π2 · Told4_i + Π' · X_i + ε_i`, with the version of the first day among the regressors. If the framing or the version played affects completion at 5%, we report Lee (2009) bounds on the main effects. Because groups link participants, a participant who leaves also leaves the other versions of their day incomplete; we report how many groups are lost this way and whether this depends on the version played. Progress is saved every 25 seconds and at the end of every day, so partial data exist for those who leave.

## 10. Robustness

1. Logit and complementary log-log versions.
2. Equation (1) with participant indicators added.
3. Each participant's first day only, where no other version has been seen.
4. Clustering by participant and by group of eight.
5. Equations (1)–(4) separately by day position, by the number of people in front at the offer and by type of detour.
6. Using a comparison of the two options that weights the long outcome less (geometric mean) in place of the expected time saved.
7. Controlling for the design features drawn per day that participants cannot see (the pace and steepness of the boats' curve, the factor stretching the timetable, whether the detour leaves its entrance sideways).
8. Defining switching at the offer by a time window (10 seconds) instead of the next boat.
9. Equation (4) with the outcome measured at other moments after the induced boat, and with the time expected to be saved computed with the deviation of the boat after it, once seen.
10. The days on which the detour could not be built at the length its type asks for, left out (none in simulation: the detour is drawn first and the timetable scaled to it; the check is run if any occur).

## 11. Known limitations, recorded before data collection

1. **Participants play five of the eight versions**, so comparisons within a participant never cover them all, and seeing a day with a long walk and one without may draw attention to it; the comparisons between versions rest on the groups of eight. The versions come in random order, and robustness check 3 uses first days only.
2. **The game does not pause at the offer**: a participant who hesitates is, in effect, staying. Switching "at the offer" is therefore defined by the next boat, and robustness check 8 varies the definition.
3. **The detour is fixed once shown**: walking away from the entrance makes it longer by the blocks walked; the variables describing what lies ahead account for this.
4. **The choice at the offer is close to call by construction** on the days with the fair detour; this makes small effects detectable.
5. **Walking is not effortful** in the way the earlier versions' task was: the cost is time. The earlier versions' rates may not carry over.
6. **The wait and the people seen crossing come together**: a participant who waits longer also sees more boats leave the bridge up and more people cross; the switch moves them together, and their separate weights rest on how much each varies from day to day.
7. **The bus versions with the wait on** keep the participant in the line for as long as the walker walks and waits; this is the only way to show the same boats and the same people crossing without the walk, and it makes the wait in those versions longer than in the walked ones.
8. **The expectation assumes the timetable is known beyond the minute shown**, continuing along the same curve. A participant who expects otherwise is measured against a benchmark they do not share; since this applies equally to the eight versions of a day, the comparisons between versions do not depend on it.
9. **The detour is drawn among the lengths the map can build** (a road of up to three zigzags in the fields, with a minimum length from the entrance), and the boats after the offer are scaled to it within bounds (the first gap between 2.6 and 14 seconds). Every detour thus has the length its type asks for, but the detour's length and the pace of the boats are not drawn independently of the map. The walk back cannot reach the door of the home, so its share of the road is at most about 96%. The people who cross before the offer and the wait in the line are drawn, but the wait is adjusted when the pace of the boats before the offer would fall outside 2 to 6 seconds; and with two boats always 2.6 seconds apart after the offer, the boats' random earliness or lateness is small where they are close, which weakens the instrument of §5.3 on those days.
10. **The instrument for waiting (§5.3) moves one boat at a time**, and is strong only when the participant is close to indifferent about waiting for that boat; its strength is reported, and A4 is interpreted only if the first stage is strong.
11. **The framing interaction (C1) has limited power**, since it rests on the fourth day only.
12. **Single online session, modest stakes**: a bonus of £1.00–£1.25 plus a £1.25 show-up fee, for about ten minutes.

## 12. Power: derivation

By simulation (26 November 2026): 2,000 participants, five days each, the eight versions assigned as in the study, a day effect (standard deviation 1), a participant effect (0.7) and noise (1). Each switch's effect is estimated with equation (1); its standard error is about 0.03 to 0.04, so the smallest effect detectable with 80% power at the 5% level is about 0.08 to 0.11 standard deviations of the outcome; for all three switches together, about 0.16; for the interaction of the walk with the walk back, about twice a single switch. A design with three versions per day (all on, all off, and one combination at random) would estimate the total more precisely (about 0.07) and each switch about as precisely, but the interactions less evenly; the eight combinations were chosen so that every interaction is estimated in balance. The figures will be restated in terms of switching rates once the pilot has given them.

## 13. Data, code and deviations

The experiment runs in the browser and saves to three tables: one row per participant (survey answers, the versions assigned, payments), one row per day (the seed of its design, its version, every key pressed with its time, and what they came to), and one row per day design (which versions have been played, and by whom). A day is rebuilt exactly from its row with the instrument's own code; a replay tool shows it as the participant saw and played it. Variable names and definitions are in the data dictionary. All the rules that generate days are in the experiment's source code and are described in words in Part I §29. The figures in this document were produced by running that code. Deviations will be reported with their reason and date, and filed as amendments once data collection has begun.

## 14. Pre-launch decisions required

| # | Decision | Why it matters | Recommendation |
|---|---|---|---|
| **1** | ~~Rewards~~ | Settled on 12 November 2026: drawn at random, as WT_S. | — |
| **2** | Prolific screening: countries, approval rate, desktop only, exclusion of earlier participants. | Registry country field; the game needs a keyboard. | Desktop only; exclude anyone who took part in an earlier version. |
| **3** | Which documents are public at registration. | The source code reveals how days are generated and grouped. | Withhold the code and documentation until complete; publish the consent text. |
| **4** | ~~Sample size~~ | Settled on 26 November 2026: 2,000 participants (§40, §12); the pilot restates the power in switching rates. | — |
| **5** | **Reveal at the end of a day** (what would have happened on the road not taken). | Family B's second hypothesis rests on it. | Decide; postponed on 11 November 2026. |
| **6** | ~~Day-count framing~~ | Settled on 12 November 2026: kept, as WT_S. | — |
| **7** | ~~Giving up a day~~ | Settled on 12 November 2026: added, as WT_S. | — |
| **8** | **Time limits** (in the data dictionary; reviewed on 12 November 2026). | They decide who is excluded under §8.2. | Check in the pilot how many participants they end. |
| **9** | **Server deployment.** The address of the data server is still empty in the code. | No data is saved, and no groups are formed, until it is set. | Deploy and test end to end in test mode before launch. |

---

## References

Anderson, M. L. 2008. "Multiple Inference and Gender Differences in the Effects of Early Intervention." *JASA* 103(484): 1481–1495.
Benjamini, Y., A. M. Krieger, and D. Yekutieli. 2006. "Adaptive Linear Step-up Procedures That Control the False Discovery Rate." *Biometrika* 93(3): 491–507.
Dohmen, T., A. Falk, D. Huffman, U. Sunde, J. Schupp, and G. G. Wagner. 2011. "Individual Risk Attitudes: Measurement, Determinants, and Behavioral Consequences." *JEEA* 9(3): 522–550.
Falk, A., A. Becker, T. Dohmen, D. Huffman, and U. Sunde. 2016. "The Preference Survey Module." IZA DP 9674.
Heckman, J., and B. Singer. 1984. "A Method for Minimizing the Impact of Distributional Assumptions in Econometric Models for Duration Data." *Econometrica* 52(2): 271–320.
Hernán, M. A. 2010. "The Hazards of Hazard Ratios." *Epidemiology* 21(1): 13–15.
Lee, D. S. 2009. "Training, Wages, and Sample Selection: Estimating Sharp Bounds on Treatment Effects." *REStud* 76(3): 1071–1102.
Robins, J. 1986. "A New Approach to Causal Inference in Mortality Studies with a Sustained Exposure Period." *Mathematical Modelling* 7(9–12): 1393–1512.
Read, D., G. Loewenstein, and M. Rabin. 1999. "Choice Bracketing." *Journal of Risk and Uncertainty* 19(1–3): 171–197.
Sweis, B. M., et al. 2018. "Sensitivity to 'Sunk Costs' in Mice, Rats, and Humans." *Science* 361(6398): 178–181.
Thaler, R. H. 1999. "Mental Accounting Matters." *Journal of Behavioral Decision Making* 12(3): 183–206.
