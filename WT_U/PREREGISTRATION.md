# Preregistration — *The Value of Wasted Time*

**Study title:** The Value of Wasted Time: Sunk Costs and Effort Provision under Uncertainty
**Principal Investigator:** Michele Cantarella — IMT School for Advanced Studies Lucca — michele.cantarella@imtlucca.it
**Platform:** Prolific (recruitment) · GitHub Pages (delivery) · Google Sheets + Apps Script (data)
**Ethics:** Joint Ethical Committee of Scuola Superiore Sant'Anna / Scuola Normale Superiore / IMT Lucca — approval N. 23/2026, 30 April 2026
**Version:** 1.1, 1 December 2026

Part I follows the fields of the AEA RCT Registry, in the registry's order; the fields marked hidden are kept private until the trial is complete. Part II is the pre-analysis plan, uploaded as a hidden attachment.

---

# Part I — AEA RCT Registry fields

## Trial Information

**1. Trial Title** — The Value of Wasted Time: Sunk Costs and Effort Provision under Uncertainty

**6. Country** — United Kingdom

**7. Region** — Online sample recruited on Prolific, resident in the United Kingdom, on a desktop or laptop computer, excluding anyone who took part in an earlier version of the study.

**8. Primary Investigator** — Michele Cantarella, IMT School for Advanced Studies Lucca.

**10. Status** — In development.

**11. Keywords** — Labor

**12. Additional Keywords** — sunk cost, sunk time, partial progress, optimal stopping, abandonment, duration uncertainty, outside option, choice bracketing, waiting, online experiment, time use

**13. JEL Codes** — D81, D91, D83, C91, J22

**15. Abstract**

> How do we value the time we have lost? We study the sunk cost fallacy in effort provision with an online experiment. Participants take part in a simple game, repeated over five in-game days, in which they walk to work to earn a random reward. Because the workplace sits along a river, participants must wait at a drawbridge that comes down with a random but known probability. At a random point, they receive an offer to switch to a detour of known length, which randomizes the sunk costs they have accumulated depending on the scenario they find themselves in. We study whether, and when, participants switch, along three dimensions: first, how sunk time and its composition affect these decisions; second, how the time lost in earlier days affects behavior in later ones; third, how participants respond to sunk costs when they believe later days can make up for today's losses.

**16. External Link(s)** — None at registration. The experiment's source code and its documentation will be made public when the trial is complete.

## Dates

**18. Trial Start Date** — __ · **19. Intervention Start Date** — __ · **20. Intervention End Date** — __ · **21. Trial End Date** — __

## Experimental Details

### 28. Intervention (Public)

Participants play five days of a simple game in a single online session of about 10 minutes. Each day they walk a character from home to work on a map seen from above, with the arrow keys, one block every 0.8 seconds. The character can only move along the roads drawn on the map: the road that winds from home to work and, as described below, the detour once it opens; it cannot cut across the rest of the map. They are paid the day's reward when they arrive at work: the only cost of a day is the time it takes.

The road to work crosses a river on a drawbridge. Fishing boats come up the river from a small stone port at its mouth, and the bridge is up. As each boat passes the bridge a die is rolled, in view: on a 6 the bridge comes down for three seconds, long enough for one person to cross. Other people may be waiting at the bridge, in a line: each time the bridge comes down the first in line crosses, and nobody overtakes. The participant therefore needs the bridge to come down once for each person in front, and once more. A timetable beside the map shows when the next boats are due from the port; each boat leaves the port a little earlier or later than its time. Nothing on screen tells how many boats are left: to the participant the boats have no end. The people in front are seen in the line. The game runs in real time.

Every day, when the participant has reached the line at the drawbridge, they are offered an alternative: a detour over a stone bridge further down the river, closed by a gate until then. It is a longer walk, visible on the map from the moment it opens, with no waiting and no chance involved. The participant can take the detour at once or at any later moment, or keep to the drawbridge. Taking it is not final: a participant on the detour can walk back.

Within each day, the map, the boats, the people waiting, the detour's length and the reward are drawn at random. Each day is played by eight participants, in eight versions that face exactly the same situation from the moment the detour opens and differ only in what lies behind the participant, along three conditions, each present or absent. Whether they walked from home and waited in the line before the offer, or were brought by bus to their place in the line just as the offer came. Whether, before the offer, they saw boats pass and people in front cross, or saw nothing happen; those brought by bus who see it see the day pass quickly during the ride. And whether the detour's entrance is back along the road they came by, so that taking it means walking part of it back, or right where they stand. Across participants, half are told the study has four days and half five; all play five, and those told four receive the fifth as an unannounced bonus.

### 29. Intervention (Hidden)

Participants see the whole map from the start: the road, the river with the boats on it, the people waiting and the day's reward. A panel beside the map shows when the next boats are due at the port over the following 90 seconds; each boat actually leaves the port a little earlier or later than its time, which the participant sees as it leaves. A clock shows the time spent so far in the day and, under it, a counter shows how many boats have passed the bridge since the participant set off, so that the progress of the day can be read in every version: it rises with each boat for those who walk and wait, runs fast during the ride for those brought by bus with progress, and stays at zero until the offer for those brought by bus without it. Participants know that a die is rolled for each boat, that a 6 lets the first person in line cross, and that a detour will open when they reach the line. They are not told how many boats there are (more than anyone could wait for), how the map, the boats and the detour are generated, that each day is played in eight versions by different participants, or that the number of days announced varies.

Every day is built in the same order. First come the number of people who will still be in front of the participant when the detour opens (zero to three, equally likely) and how long the participant will wait in the line before it (up to about 24 seconds). Then the map: the road from home to the line, 25 to 50 blocks long, and the detour's entrance, placed so that the stretch of road between the entrance and the participant's place in the line covers between half and all of the road. Then the detour itself, and only then the boats.

The time between boats follows a single S-shaped curve over the day. Early on, boats come as densely as the day allows, one every 2.5 to 3 seconds (drawn for each day). Around the offer the gaps begin to widen, and after it they keep widening, ever more slowly, towards the time a boat takes to travel the visible river, about 46 seconds. The two halves meet at the offer with the same gap and the same rate of change, so nothing in the rhythm of the boats marks the offer. How quickly the gaps widen after the offer is drawn for each day, within a range that depends on the people in front: the more people in front, the slower the widening, since otherwise no detour the map can hold would be as long as its fair value. After the offer two boats are never closer than 2.6 seconds, a boat's length of water. Each boat leaves the port earlier or later than its timetabled time by a random amount, drawn independently for each boat and never large enough for boats to touch; a deviation changes only that boat's time, and the boat passing at the offer is on time. These deviations are the source of the random variation used to study waiting after the offer (Part II, §3.3 and §5.3).

The offer comes at the end of the participant's wait in the line, just after a boat has passed the bridge. Every die is an independent, fair roll and is never altered. The people who cross before the offer are read off the dice backward: each 6 rolled before the offer, the offer's own boat included, lets through someone who was standing in front of the participant. The participant can therefore never cross at the offer, and the number of people seen crossing beforehand is whatever the dice produce, none on some days. Because the timing of the offer does not depend on the dice, the rolls after it remain fair.

Each day is played in eight versions by eight different participants, from the same home and along the same road, and the situation is identical in all of them from the moment the detour opens: the same place in the line, the same people in front, the same boats and dice, and the same distance to work by the detour. The versions cross three conditions, each present or absent. The first is waiting: the participant walks from home and waits in the line before the offer, or a bus takes them to their place in the line, where they arrive just as the detour opens. The second is progress: the participant sees the boats pass, their rolls, and the people in front cross before the offer, or sees nothing happen. With waiting and without progress, the port stays shut until the offer, so that no boat passes and nobody crosses, and the people in front at the offer stand in the line all along. With progress and without waiting, the day starts as for those who walk, with the same people in the line, and runs fast while the bus drives to the line: in the few seconds of the ride the participant sees the same boats pass, the same rolls and the same people cross that the others see while walking and waiting, and arrives as the offer comes. Without progress the bus ride is the same, from the same start and as fast, but the port stays shut, so that nothing happens on the way. Nothing that happened before the walker's start is shown in any version. The third is the walk back: the detour's entrance is back along the road the participant came by, or at their place in the line, with the detour's own road longer by the same number of blocks, so that the whole detour is equally long. Each participant plays five of the eight versions, each from a different day and in random order. Where possible a participant is given a day already played by others, in a version still missing; otherwise a new day is drawn. No two participants share more than one day. On half of all days the map is shown upside down. Throughout the day, the people who have crossed and reached work are shown in a bubble pointing at the office.

The detour's length is set relative to its fair value: the length at which taking the detour at the offer and staying, while keeping the option to switch later, take the same expected time to reach work. On a third of days the detour is 5 to 20 blocks shorter than its fair value, on a third it equals it (within half a block), and on a third it is 5 to 35 blocks longer, so that staying is better at the offer and switching becomes better after a number of boats that varies from day to day. The length is drawn first, among those the map can build, and the timetable after the offer is then scaled so that the fair value falls where the day's type requires. The fair value is computed on the timetable alone, by backward induction over the boats. It allows for the fact that a participant with people in front may leave the line and walk towards the detour's entrance while those people cross, coming back in time for the first boat that could be theirs. It is the same in all eight versions.

Each participant's total reward is between £1.00 and £1.25, split at random across the five days with at least £0.10 a day; a day's reward is shown throughout and paid on arrival at work. Half the participants, chosen at random, are told the study has four days and half that it has five. Everyone plays five, and those told four see the fifth only when it starts, presented as a bonus. Each day pays only its own reward, but participants who believe more days follow may treat a poor day as something later ones can make up for. Those told four believe the fourth day is their last chance to earn, and the unannounced fifth shows whether their behaviour changes once another opportunity appears.

### 30. Primary Outcomes (end points)

Switching before the participant's own boat (the one after which the bridge would lower for the participant), measured in two ways:

1. By day: whether the participant takes the detour before their own boat passes the bridge. One observation per day.
2. By boat: at each boat after the offer, up to their own boat, whether the participant takes the detour before that boat passes the bridge, among those who have not yet taken it. One observation per boat.

### 31. Primary Outcomes (explanation)

The participant's own boat is the first boat after the offer whose 6 would let them cross had they stayed in the line: with nobody in front at the offer, the first boat after it to roll a 6; with two people in front, the third. It is fixed by the day's dice and is therefore the same in the eight versions of a day. Choices are counted until it passes the bridge, because from then on a participant still in the line crosses and has no further choice. A participant who has left the line and cannot be back at the bridge while it is down for them misses their boat; they are counted as not having switched at it, and their choices are followed until they cross or take the detour, as a secondary outcome.

Switching at the offer, taking the detour before the next boat passes the bridge, is the first boat of the second measure. Taking the detour means passing its gate. The game runs in real time: the boats, the people and the dice move whether or not the participant moves, so waiting needs no key, and hesitating is staying. The game pauses only when the page is left.

All outcomes come from the per-day records described in the data dictionary. A day is saved as the seed of its design, the version shown and every key pressed with its time; from these the whole day is rebuilt, exactly as it was seen and played. For every boat at which a participant could decide, we therefore know what they saw: where they stood, the people in front, the boats still to come and how far apart, and the detour's length from there. From this we compute the time expected before reaching work if they stay, switching later or not as is best, and the time expected if they never switch. Comparing the first with the detour gives the time saved, or lost, by switching in expectation.

The time already walked and waited, the boats and people seen before the offer, and the walk back to the entrance as a part of the detour, enter none of these comparisons: by construction the eight versions of a day have the same boats and people ahead and the same detour at the offer. A participant who decides only on what lies ahead should not respond to them, and the eight versions should behave the same.

### 32. Secondary Outcomes (end points)

1. Indecision: the number of times, between the offer and the participant's own boat, that they change course: walking at least two blocks towards the detour's entrance and then at least two blocks back; leaving the line and returning to it; or passing the detour's gate and walking back to the drawbridge. One observation per day.
2. Reaching work by the detour: whether the participant ends the day by the detour, whenever they took it. One observation per day.
3. Waiting after the offer in seconds: the time from the offer until the participant takes the detour or crosses. One observation per day.
4. Time to respond to the offer: the time between the offer and the participant's first key press after it. One observation per day.
5. Total time cost: the time from the map appearing to arriving at work, the time shown to participants during the day. One observation per day.
6. Time before the first move: the time between the map appearing and the first key pressed. One observation per day.
7. Attention: Openings of the bridge that were the participant's own and were not used, including a missed own boat.


### 33. Secondary Outcomes (explanation)


### 34. Experimental Design (Public)

Each participant plays five days. Within each day, the map, the boats, the people waiting, the detour's length and the reward are drawn at random, independently for every day. Every day is played in eight versions by eight participants: all the combinations of three conditions that lie behind the participant when the detour opens (walked from home and waited in the line, or brought by bus as the offer comes; boats seen passing and people in front seen crossing before the offer, or nothing seen; the detour's entrance back along the road or right where they stand). From the offer on, the eight versions face exactly the same situation. The comparison between the versions of the same day makes the time already spent, the progress seen before the offer and the walk back random, while everything ahead is held fixed.

Two features are randomized within participants, day by day: the version (each participant plays five of the eight, at random) and the type of detour (shorter than, equal to or longer than the fair value). One is randomized across participants, once for the whole session:

- Day-count framing (2 arms, 50/50). Participants are told the study has four or five days. All play five; those told four receive the fifth as an unannounced bonus.

After consent and the survey, an interactive tutorial on a simple map teaches, in this order, how to walk, the day and the pay shown on screen, the goal, how the bridge comes down and how the queue works, and how the detour works; the participant then finishes that day as they choose. The tutorial's rolls are set until the detour opens (the bridge stays up, then comes down for the person in front, then stays up while that person walks to work); from the moment the participant is free to choose, its rolls are true. The tutorial is not paid, and what participants do in it is recorded.

### 35. Experimental Design (Hidden)

We simulated 300 days with the experiment's own code before registration. Every day could be built with a detour of the length its type requires, the situation from the offer onwards was identical in the eight versions of every day, and 16.4% of the rolls after the offer were 6s, as fair dice give. In a typical day, with waiting, the participant walks 37 blocks to the line and waits there about 13 seconds before the offer; with progress they see about 15 boats pass and two people cross; the fair value of the detour is about 87 blocks. Switching at the offer is the better move on nearly all days with the shorter detour, on about half of those with the fair one and on few of those with the longer one, where the better move turns from staying to switching after a number of boats that varies from day to day.

The fair value is the length of the detour at which switching and staying cost the same, when staying keeps the option of switching later. It is therefore below the effort expected from never switching. Since the boats thin out, a boat that passes without the bridge coming down makes staying worse and switching, at a detour that does not change, more attractive; a person crossing in front does the opposite; and each boat's deviation from its time moves, at random, the value of waiting for that boat. The best move therefore changes during a day, and is recorded boat by boat.

### 36. Randomization Method

Randomization is done by the participant's browser at consent and recorded immediately: the framing by a fair coin; the total reward and its split over the five days; a random number (the participant's seed) that fixes the five versions played, their order and the order of the detour types over the five days. The version of each day is set by the grouping: the participant plays either a missing version of a day other participants have already played or a new day in the version required. Each day is itself generated from a seed, saved with the data, from which it can be rebuilt exactly. All are saved and restored if the page is reloaded.

### 37. Randomization Unit — Individual participant (framing); the day (version within a group of eight, type of detour).

### 38. Was the treatment clustered? — No.

### 39. Planned Number of Clusters 

Not applicable: no treatment is assigned to groups. The version of a day is assigned within groups of eight, which are blocks, each containing all eight versions. For inference, standard errors are clustered by participant.

### 40. Planned Total Number of Observations

2,000 participants, five days each (10,000 days, about 1,250 groups of eight); the analysis of waiting after the offer adds one observation per boat for every offer that is not taken at once.

### 41. Sample Size by Treatment Arms

1,000 participants per framing arm; an eighth of the days in each version (1,250 days each); each condition present in half of the days (5,000); a third of the days with each type of detour.

### 42. Power Calculation

By simulation (2 December 2026), with 2,000 participants playing five days each in the eight versions, a day effect and a participant effect, and an outcome measured in standard deviations of its day-to-day noise: the smallest effect detectable with 80% power at the 5% level is about 0.06 standard deviations for waiting, for progress and for the walk back, each averaged over the other conditions; about 0.12 for all three present against none; and about 0.12 to 0.13 for the interactions of two conditions.

## Institutional Review Board

**43.** Yes · **44.** Joint Ethical Committee of Scuola Superiore Sant'Anna, Scuola Normale Superiore, and IMT School for Advanced Studies Lucca · **45.** 2026-04-30 · **46.** N. 23/2026

## Docs & Materials

The consent form is public at registration. The pre-analysis plan (Part II) is attached as a hidden document. The experiment's source code, its technical documentation, the data dictionary, the server code and the replay tool are withheld until the trial is complete, since they reveal how days are generated and grouped.

---

# Part II — Pre-Analysis Plan

## 1. Motivation

Someone who has spent time on an unfinished task and is offered a different way to reach the same reward should compare only the time each option still requires. Time already spent should play no role. The robust empirical finding is that it does.

This study goes further in three ways. First, it separates three sources of sunk cost that usually come together. **Pure waiting** is the time already spent with nothing to show for it, which matters if people book it as an investment. **Progress** is the advance seen before the offer, here the people in front crossing, which can keep people going because the goal feels close (goal-gradient and completion effects). **Waste** is what switching would visibly throw away, here the road walked back to reach the detour, which matters if people value what they already hold or do not want to appear wasteful. The three are crossed. Progress cannot be made without time passing, but it can be seen without being paid for: participants brought by bus see the day run fast during the ride, with the same boats, rolls and people crossing as those who walk and wait, and arrive as the offer comes. This also separates the two accounts of progress: if progress seen without waiting keeps people going as much as progress waited for, persistence comes from being close to the goal rather than from what was spent, as in Conlon and Garland (1993). Progress comes with the boats seen passing, since people cross only when a boat brings a 6 and the dice are never altered. Second, each day is played by eight participants in these eight versions, facing exactly the same situation ahead, so the effects are measured by comparing versions of the same situation. Third, waiting is itself a source of sunk cost: every boat a participant decides to wait for adds time they chose to spend. The boats' random deviations from their timetable make waiting for the next boat more or less worthwhile at random, and so let us measure, boat by boat, whether waiting that was induced at random makes participants wait longer still.

The study also asks how what happened in earlier days affects later choices, and whether participants treat the session as a whole.

## 2. Design summary

Each participant plays five days. Each day they walk (or ride) from home to a drawbridge where other people may be waiting; a die is rolled for each boat, and a 6 lets the first in line cross; the boats come from a port on a timetable that is shown, each a little early or late, and have no visible end. When the participant reaches the line, a detour of known length opens at the same reward; the participant can take it then or at any later moment. Every day is played in eight versions by eight participants. Across participants, half are told there are four days and half five. Details in Part I §28–29 and §34–35.

## 3. Identification

### 3.1 What participants see can be reconstructed exactly

Each day is rebuilt from its seed, its version and the keys pressed: where the participant stood at every instant, the boats and their rolls, the people in front and, once open, the detour from where they stood. We can therefore compute what a forward-looking participant would do at every decision point, using only what the participant could see.

### 3.2 Groups of eight

The eight versions of a day share everything ahead at the moment of the offer: the same place in the line, the same boats with the same deviations and dice, the same people in front, the same number of blocks to work by the detour. They differ only in what lies behind: waiting (the walk and the wait, or the bus), progress (the boats, rolls and people crossing seen before the offer, or nothing) and whether part of the detour is road walked back. The two bus versions ride equally long, and the two walked versions start and reach the offer at the same moment. Which participant plays which version is random. Comparing the versions of the same day therefore measures the effect of each condition and of their combinations, holding fixed everything a forward-looking participant should care about, with no need to model what lies ahead.

### 3.3 What varies at random within the sunk costs, and after the offer

Across days, the amounts vary at random: the blocks walked (25 to 50) and the time waited in the line (0 to 30 blocks), with waiting; the boats seen passing and the people seen crossing, with progress; and the blocks to walk back (a share of the road between 50% and 100%). Walking and waiting are not separated by a version, but their lengths are drawn independently, so their separate weights can be estimated across days.

After the offer, each boat's deviation from its timetable is drawn at random, independently of everything before it, and seen only as the boat leaves the port, some 30 to 50 seconds before it reaches the bridge. Among the participants still waiting when a boat's deviation becomes visible, whether that boat turns out early (waiting for it is worth more) or late (worth less) is therefore unrelated to who they are and to what they did before. Because a deviation moves that boat alone and leaves the timetable of the others unchanged, the situation ahead once that boat has passed is the same whether it was early or late. The deviation is thus an instrument for waiting one more boat: it induces some participants, at random, to wait for a boat they would not otherwise have waited for, and the comparison of what they do afterwards, at the same moment of the river's clock, shows whether waiting that was induced at random makes them wait longer still. A forward-looking participant who was induced to wait would, once that boat has passed, behave as one who was not.

The dice are a second source of news. Each roll is fair and independent of what the participant does, so among those still waiting at a boat, whether it rolls a 6 is random. A 6 lets a person in front cross; any other roll means time lost while the boats thin out, which makes staying worse. Since the eight versions of a day receive the same rolls in the same order after the offer, comparing how the versions respond to the same news measures whether the time already spent changes the response to it, holding the news fixed.

### 3.4 Previous days

Every day is drawn independently of the previous ones. What happened in the previous day (how long it took, and whether the participant's choice turned out to have been the faster one) is therefore unrelated to what the next day offers, and its effect on the next choice can be estimated holding the next day's situation fixed.

### 3.5 The framing

Each day pays only its own reward, so in a standard model the number of days that follow should not change any decision within a day: nothing lost in one can be recovered in another. Any difference between participants told four and those told five in the fourth day, and in particular in how much they respond to sunk costs there, therefore reflects how participants bracket their choices across the session.

## 4. Hypotheses

Three confirmatory families, one for each question of the study, with multiple testing controlled within each family (§7), and a set of exploratory analyses. Every hypothesis is tested on the primary outcome, switching before the participant's own boat, in both its measures: by day and by boat.

### Family A — Sunk time and its composition

> **A1 (participants respond to what lies ahead).** The more time switching is expected to save, the more likely participants are to switch, at the offer and afterwards.

This is a check on the design: if A1 fails, the other hypotheses cannot be interpreted, and we report that and stop.

> **A2 (sunk time).** Participants with everything sunk (walked and waited while boats passed and people crossed, the entrance back along the road) switch less, and wait longer after the offer, than those with nothing sunk (by bus, arriving as the offer comes, the entrance where they stand), who face the same situation with nothing spent.

> **A3 (sources of sunk cost).** Holding fixed what lies ahead, switching and waiting depend on (a) **pure waiting**: the walk and the wait, against the bus; (b) **progress**: the boats, rolls and people crossing seen before the offer, against nothing seen; and (c) **waste**: whether part of the detour is road to walk back. For (c), the waste account predicts less switching with the walk back on, and more so the longer it is; and, since walking back road one has walked oneself throws away one's own effort while walking back road one was driven along does not, a larger effect of the walk back with waiting than without (the interaction of waiting with the walk back). For (b), a sunk-cost account of progress predicts a larger effect of progress with waiting than without (the interaction of waiting with progress); a goal-gradient account predicts the same effect in both. We also report the other interactions, and how each effect grows with its amount (blocks walked, time waited, boats seen passing, people seen crossing, blocks to walk back). We report whichever obtains, without claiming to have predicted it.

> **A4 (waiting as a sunk cost).** Waiting for a boat that a participant was induced to wait for by its random deviation (§3.3) makes them wait longer afterwards than a forward-looking participant would, compared at the same moment of the river's clock with those who were not induced; and this effect is larger with waiting and with progress.

> **A5 (news while waiting).** Every boat that passes is news: a 6 lets a person in front cross, and a boat without one is time lost while the boats thin out. Participants with all three conditions present respond less to bad news, switching less after a boat without a 6 than those with none, who face the same boats and dice with nothing spent, for the same change in the time expected to be saved by switching.

### Family B — Previous days

> **B1 (time spent).** The time taken by the previous day affects switching in the next one, holding the next day's situation fixed.

It is tested in either direction.

### Family C — Amortizing across days

> **C1 (sunk costs in the believed last day).** In the fourth day, the difference between the versions with everything sunk and nothing sunk (A2) differs between participants told there are four days and participants told there are five.

> **C2 (behaviour in the believed last day).** In the fourth day, participants told four switch at different rates from participants told five.

> **C3 (unexpected extra day).** For participants told four, behaviour in the unannounced fifth day differs from their behaviour in the fourth.

### Exploratory analyses (reported as such, without multiple-testing adjustment)

How the effects in Family A vary with risk tolerance, patience, labour income and how easily the household makes ends meet; how long participants take to respond to the offer, and whether this depends on how close the two options are; learning over the five days, and whether a version played earlier changes behaviour in a later one; whether switching is more likely at the offer than after later boats in the same situation; whether a person in front crossing after the offer keeps participants waiting more than the change it brings in the time expected to be saved, compared with an equal change brought by a boat's deviation from its timetable, which shows no progress in the line; what participants do after missing their own boat; behaviour in the tutorial's free choice; and behaviour after pauses and reloads.

## 5. Estimating equations

Participant *i*, day *s*, group of eight *k*. Linear probability models, with logit as a robustness check; standard errors clustered by participant throughout.

### 5.1 Switching at the offer and waiting after it: versions (Family A)

For grouped days, all versions:

**Equation (1)**
```
y_is = κ_k + β_W · Wait_is + β_P · Progress_is + β_B · Back_is + interactions + δ' · X_is + ε_is
```
- `κ_k`: one indicator per group of eight, which absorbs everything ahead at the offer.
- `Wait`: walked and waited (0 by bus); `Progress`: boats, rolls and people crossing seen before the offer; `Back`: the walk back. `interactions`: the three products of two conditions and the product of all three, so that the eight versions are fully described.
- `X`: position of the day in the session, reward, framing arm.
- `y`: switched before the participant's own boat (the primary outcome by day); switched at the offer and the boats waited after the offer before switching, up to the own boat, as its components; indecision and the other secondary outcomes.

A2: the difference between all three present and none (the sum of the seven coefficients) is negative for switching and positive for the boats waited. A3, each condition averaged over the other two: (a) waiting, (b) progress, (c) the walk back; and, averaged over the third condition, the interaction of waiting with the walk back (c) and of waiting with progress (b), against zero.

### 5.2 Switching at the offer: amounts (Family A)

**Equation (2)**
```
y_is = κ_k + β_W · Walked_is + β_Q · Waited_is + β_S · Seen_is + β_P · Crossed_is + β_R · BackBlocks_is + δ' · X_is + ε_is
```
- `Walked`: blocks walked from home and `Waited`: time waited in the line before the offer (both zero by bus); `Seen`: boats seen passing and `Crossed`: people seen crossing before the offer (both zero without progress); `BackBlocks`: blocks to walk back (zero with the walk back off).

A3, how each effect grows with its amount. A1 is tested in equation (2) without the group indicators, adding the time expected to be saved by switching (positive coefficient).

### 5.3 Waiting after the offer, boat by boat (Family A; Families B and C in §5.5–5.6)

One observation per boat after the offer at which the participant was still waiting for the drawbridge, from the moment the deviation of the next boat was seen, until they take the detour or their own boat passes. The outcome is whether the participant waits for that boat.

**Equation (3), first stage and reduced form**
```
WaitNext_ist = κ_k + μ_(t) + π · Dev_ist + γ' · Ahead_ist + λ' · Switches_is + δ' · X_is + ε_ist
```
- `Dev`: the next boat's deviation from its timetable, in seconds, seen as it left the port; `Ahead`: the time expected to be saved by switching at the timetable (without the deviation), the people still in front, the boats left; `μ`: one indicator for each number of boats since the offer; `Switches`: the terms describing the version, as in equation (1).
- Because the deviation is drawn at random and independently of everything before it, and is seen only once the participant has already chosen to be there, π is the causal effect of a better or worse next boat on waiting for it, among those still waiting, with no selection on the deviation. A1 at the intensive margin: π < 0 (an earlier boat makes waiting more likely).

**Equation (4), induced waiting (A4)**
```
StillWaiting_is(τ) = κ_k + θ · Induced_ist + λ' · Switches_is + γ' · Ahead_ist + δ' · X_is + ε_is
```
estimated by two-stage least squares with the deviation `Dev` as the instrument for `Induced` (having waited for that boat), among those still waiting when its deviation was seen. The outcome is whether the participant is still waiting at a later moment τ of the river's clock, after that boat has passed in both cases (we report τ at the next boat's timetable and at 10 and 30 seconds later), and the time waited from then on. Since the situation ahead from τ on does not depend on the deviation, a forward-looking participant gives θ = 0; A4 predicts θ > 0, and larger with `Wait` and `Progress` (the interactions of `Induced` with them, each instrumented with `Dev` times the condition).

**Equation (4b), news while waiting (A5)**
```
Switch_ist = κ_k + μ_(t) + β_N · News_ist + β_S · News_ist × AllOn_is + β_C · Crossed_ist + γ' · Ahead_ist + switches + δ' · X_is + ε_ist
```
- One observation per boat after the offer, up to the participant's own boat, among those who have not yet taken the detour; the outcome is whether they take it before the next boat passes.
- `News`: the change in the time expected to be saved by switching brought by the last roll; `Crossed`: the last roll let a person in front cross; `AllOn`, `switches` as in equation (6).
- A forward-looking participant responds to the news through `Ahead` alone. A5: after rolls that are not 6s, β_S has the sign of less switching with everything sunk. The comparison between versions holds the rolls fixed, so it does not rest on how the time expected to be saved is computed. The exploratory comparison of a person crossing with a deviation of equal value (§4) does rest on it.

**Dynamic selection.** The participants still waiting at a later boat are not a random subset of those who received the offer: they are the ones who chose to stay at every earlier boat. Comparisons of the versions among those still waiting, or of the time waited since the offer, would attribute to the wait what is due to who is left (Heckman and Singer 1984; Hernán 2010). Equations (3) and (4) avoid this by using only the deviation of the next boat, which is random among those still there. The comparisons of versions avoid it by using all days, not only those still waiting:

1. **Switching by a given boat, on all days.** For each number of boats *k* since the offer, the share of all days on which the participant has switched by boat *k*, compared between versions with equation (1), among the days whose own boat comes after boat *k*. Since the own boat is the same in the eight versions of a day, this restriction depends on the dice alone, every day that received the offer and has not yet reached its own boat is used, and no selection enters (Robins 1986).
2. **The whole sequence of choices, with a term for each participant**, as a secondary specification: the sequence of stay-or-switch choices from the offer until the participant switches or crosses, with a random intercept for each participant, identified from the participant's behaviour across the five days.

### 5.4 Switching at any point

**Equation (5)**: equations (1) and (2) for y = reached work by the detour (secondary outcome 1).

### 5.5 Previous days (Family B)

For days 2–5, equation (1) with an additional term, the time the previous day took (B1), controlling for the previous day's version. At the intensive margin, equation (3) with the same term, and the check by boat *k* of §5.3.

### 5.6 Framing (Family C)

**Equation (6)**
```
y_is = κ_k + β_A · AllOn_is + θ · Told4_i × Day4_s × AllOn_is + η · Told4_i × Day4_s + ρ · Told4_i × AllOn_is + switches + δ' · X_is + ε_is
```
over days 1–4, for the outcomes of equation (1), on all eight versions; `AllOn` marks the version with all three conditions present and `switches` are the terms of equation (1), so that `AllOn` is measured against all absent. C1: θ ≠ 0, the difference between all present and all absent in the fourth day, between framing arms, relative to the first three days. C2: η ≠ 0. C3: among participants told four, the difference between the fifth and fourth days, against the same difference among participants told five. At the intensive margin, the same terms are added to equation (3) and to the check by boat *k*.

## 6. Balance and controls

We regress education, employment, labour income band, household size, ends-meet (now), risk tolerance, patience, country, device type and time of day on the framing indicator and on the versions played, and report joint F-tests. Any covariate imbalanced at 5% is added as a control, and both specifications are reported. Controls are those named in §5; anything else is exploratory.

## 7. Multiple testing

Within each family we report unadjusted p-values and sharpened q-values controlling the false discovery rate at 5% (Benjamini, Krieger and Yekutieli 2006; Anderson 2008), using the main specification of each hypothesis for each primary outcome (§4), so that every hypothesis enters its family twice: switching by day and switching by boat. Secondary outcomes, exploratory analyses and robustness checks are not adjusted.

## 8. Exclusions

In order, reporting the number excluded at each step:
1. Internal test sessions.
2. Participants who did not complete all five days (see §9), including those whose study ended early. The study ends when the page is left for more than 60 seconds at once, or more than three times in a day or six in the study, or when the participant does not resume within 30 seconds of coming back; when the tutorial or the survey takes more than 6 minutes, or the page between two days more than 2; and when the participant takes no step for 60 seconds after the bridge has come down for good.
3. Days drawn again because the participant returned without the day under way (kept for the reload analysis).
4. From the group analysis: days whose other versions were never played.

No participant is excluded for inattention in the main specification. As a robustness check, we exclude days during which the page was left.

Between steps 1 and 2 we will exclude participants whose sessions show signs of having been played by an automated agent rather than by a person, and report their number. A participant is excluded if the browser reports being driven by automation, if any key press or swipe was generated by a script rather than by the participant, or if they typed in a box placed out of sight in the page, which no person can see or reach with the keyboard.

Agents that play by looking at the screen are caught by none of these. They act in cycles of several seconds, taking a picture of the screen, reasoning and then pressing a key, so that on the walk they stand still, or press against a wall at a bend, between widely spaced presses, where a person walks on. From the keys saved with each day we will compute, for the walk from the first key to joining the line, the median time between successive presses and the share of the walk's time spent not stepping, and, over the whole day, the spread of the times between successive presses made while the participant could not step, relative to their mean, which is small when presses are repeated by a script at regular intervals. A day is classed as played by an agent if the median time between presses exceeds 5 seconds, or more than half of the walk is spent not stepping, or there are at least ten presses that could not step and their spread is below a tenth of their mean. A participant with at least three such days out of five is excluded. We will also exclude a participant who made at least five mouse clicks, at least nine in ten of them without moving the mouse since the click before.

These thresholds were set on a trial run in which an AI agent played the tutorial and a day by screenshots and key presses. Before launch they will be checked on the pilot's participants; if they would exclude more than 2% of them, they will be raised to the least values that exclude at most 2%, and both the pilot figures and the final thresholds will be reported. Whether the browser window was on screen and whether the graphics were rendered in software are recorded and used only in a robustness check.

As a robustness check we also report the results without these exclusions.

## 9. Attrition

**Equation (7)** `Complete_i = π0 + π2 · Told4_i + Π' · X_i + ε_i`, with the version of the first day among the regressors. If the framing or the version played affects completion at 5%, we report Lee (2009) bounds on the main effects. Because groups link participants, a participant who leaves also leaves the other versions of their day incomplete; we report how many groups are lost this way and whether this depends on the version played. Progress is saved every 25 seconds and at the end of every day, so partial data exist for those who leave.

Days are rebuilt from the keys saved with them, and a day enters the analysis only if it was saved to its end. Survey answers that are missing, or answered "prefer not to say", will be set to the sample mean, and an indicator for the missing answer will be added to the controls. No outcome is imputed.

## 10. Robustness

1. Logit and complementary log-log versions.
2. Equation (1) with participant indicators added.
3. Each participant's first day only, where no other version has been seen.
4. Clustering by participant and by group of eight.
5. Equations (1)–(4) separately by day position, by the number of people in front at the offer and by type of detour.
6. Using a comparison of the two options that weights the long outcome less (geometric mean) in place of the expected time saved.
7. Controlling for the design features drawn per day that participants cannot see (how quickly the boats' curve rises after the offer, its first gap after the offer, whether the detour leaves its entrance sideways).
8. Defining switching at the offer by a time window (10 seconds) instead of the next boat.
9. Equation (4) with the outcome measured at other moments after the induced boat, and with the time expected to be saved computed with the deviation of the boat after it, once seen.
10. The days on which the detour could not be built at the length its type asks for, left out (none in simulation: the detour is drawn first and the timetable scaled to it; the check is run if any occur).
11. Leaving out the participants who played on a tablet (by swiping, in full screen) although recruited on a computer, and controlling for the way of playing.

## 11. Known limitations, recorded before data collection

1. **Participants play five of the eight versions**, so comparisons within a participant never cover them all, and seeing a day with a long walk and one without may draw attention to it; the comparisons between versions rest on the groups of eight. The versions come in random order, and robustness check 3 uses first days only.
2. **The game does not pause at the offer**: a participant who hesitates is, in effect, staying. Switching "at the offer" is therefore defined by the next boat, and robustness check 8 varies the definition.
3. **The detour is fixed once shown**: walking away from the entrance makes it longer by the blocks walked; the variables describing what lies ahead account for this.
4. **The choice at the offer is close to call by construction** on the days with the fair detour; this makes small effects detectable.
5. **Walking is not effortful** in the way the earlier versions' task was: the cost is time. The earlier versions' rates may not carry over.
6. **Progress requires time, and comes with the boats.** Without waiting, progress is shown by running the day fast during the bus ride, so that it is seen in a few seconds rather than lived over the wait; the comparison of progress with and without waiting therefore also compares a slow view of it with a fast one. Within progress, the boats that leave the bridge up and the people who cross come together; their separate weights rest on how much each varies from day to day.
7. **Walking and waiting are not separated by a version.** Both are part of time; their separate weights rest on how their lengths vary across days.
8. **The expectation assumes the timetable is known beyond the 90 seconds shown**, continuing along the same curve. A participant who expects otherwise is measured against a benchmark they do not share; since this applies equally to the eight versions of a day, the comparisons between versions do not depend on it.
9. **The detour is drawn among the lengths the map can build** (a road of up to three zigzags in the fields, with a minimum length from the entrance), and the boats after the offer are scaled to it within bounds (the first gap between 2.6 and 14 seconds). Every detour thus has the length its type asks for, but the detour's length and the pace of the boats are not drawn independently of the map. The walk back cannot reach the door of the home, so its share of the road is at most about 96%. The wait in the line is drawn, and the people who cross before the offer are whatever the dice give in that wait; with two boats always at least 2.6 seconds apart after the offer, the boats' random earliness or lateness is small where they are close, which weakens the instrument of §5.3 on those days.
10. **The instrument for waiting (§5.3) moves one boat at a time**, and is strong only when the participant is close to indifferent about waiting for that boat; its strength is reported, and A4 is interpreted only if the first stage is strong.
11. **The value of a piece of news depends on how the time expected to be saved is computed.** The test of A5 compares versions that receive the same rolls and does not depend on it; the comparison of a person crossing with an equal deviation does, and is therefore exploratory.
12. **The framing interaction (C1) has limited power**, since it rests on the fourth day only.
13. **Single online session, modest stakes**: a bonus of £1.00–£1.25 plus a £1.25 show-up fee, for about ten minutes.

## 12. Power: derivation

By simulation (2 December 2026): 2,000 participants, five days each, the eight versions assigned in groups of eight as in the study, each participant playing five of them, a day effect (standard deviation 1), a participant effect (0.7) and noise (1). The effects are estimated with equation (1), with 500 replications. Averaged over the other conditions, the standard error of each of waiting, progress and the walk back is about 0.022, so the smallest effect detectable with 80% power at the 5% level is about 0.06 standard deviations of the outcome; for all three present against none, about 0.12; for the interaction of waiting with progress, about 0.13, and of waiting with the walk back, about 0.12. The figures will be restated in terms of switching rates once the pilot has given them.

## 13. Data, code and deviations

The experiment runs in the browser and saves to three tables: one row per participant (survey answers, the versions assigned, payments), one row per day (the seed of its design, its version, every key pressed with its time, and what they came to), and one row per day design (which versions have been played, and by whom). A day is rebuilt exactly from its row with the instrument's own code; a replay tool shows it as the participant saw and played it. Variable names and definitions are in the data dictionary. All the rules that generate days are in the experiment's source code and are described in words in Part I §29. The figures in this document were produced by running that code. Deviations will be reported with their reason and date, and filed as amendments once data collection has begun.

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
