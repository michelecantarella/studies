'use strict';
// WT_U generator, shared by the game (index.html), the lab (lab.html) and the drawing (draw.js).
//
// THE DAY. Home (west) â†’ a winding lane â†’ the road â†’ the drawbridge â†’ work (east). The fishing fleet comes in from the
// sea along the river; as each boat passes the bridge a die is rolled: a 6 brings the bridge down for a few seconds.
// After the fleet's last boat the bridge stays down. A detour over an old stone bridge is locked at first and opens
// while one waits at the bridge.
//
// WHAT COMES FROM THE EARLIER STUDIES
// Â· The boats are the orange cards. Time runs in slots (CFG.slotSteps steps of walking each); a slot holds a boat with
//   a chance that decays along the fleet, drawn slot by slot with the carried debt (WT_P drawWithDebt_, WT_S flatDeck).
//   The first boats come close together, the stragglers further apart: with the die's chance fixed, every boat that
//   passes without a 6 makes the wait still ahead longer.
// Â· The queue is the winning cards of WT_P (2026-11-11). Other people are already waiting at the bridge. Each time it
//   comes down ONE person crosses, the first in line; nobody overtakes. So one needs as many 6s as there are people in
//   front, plus one: every person who crosses shortens the wait ahead, every boat without a 6 lengthens it.
//   THE DICE ARE NEVER TOUCHED: the offer cannot be lost, because one cannot cross before the queue has gone, and the
//   detour opens when the last person in front crosses (or, on some days, the one before the last).
//   The queue at the start = the 6s that fall while one walks to it + the people in front on arrival (1â€“3, drawn): what
//   has happened by the offer is past, the dice after it are independent, the expected wait computed then is true.
// Â· The detour is the alternative. Its length (blocks to work from where one stands in the queue) is set as in WT_S
//   (rule B): the cost of staying â€” wait for the next boat, then the best policy, switching still allowed after every
//   boat â€” has power mean M_k; A_k is the value with M_k(A_k) = A_k (stayCost / altFixed). A_1 is the fair value, A_0
//   (geometric) and A_2 (quadratic) bound the band. A third of the days each: low (fair âˆ’ uÂ·(fair âˆ’ A_0)), fair, high
//   (fair + uÂ·(A_2 âˆ’ fair)).
// Â· The sunk costs: the lane walked; the wait in the queue and the people seen crossing; the boats seen passing
//   without a 6; the blocks to walk back to the detour's gate (as the keys in WT_S: what switching throws away).
// Â· The versions (2 Ã— 2 on one design): FULL (the whole lane, the queue) or TRUNCATED (home is a few blocks from the
//   bridge, the queue already gone, the detour opens on arrival) Ã— the gate BACK along the road or where one stands
//   (FRONT). All four pose the same decision: the same boats ahead, the same people in front, the same detour.
// Everything is drawn from the day's seed: the seed and the moves rebuild the whole day.
const WTU = (() => {
const CFG = {
  days: 5,
  pays: [0.30, 0.25, 0.35, 0.30, 0.25],
  W: 40, H: 24,              // the map, in blocks (fixed: the frame never changes size)
  R: [20, 22],              // the river's column (2026-11-17, the user: one bend fewer in the river, so it can stand further east: longer lanes; was 17â€“19)
  Y: [9, 11],                // the road's row
  stepT: 0.8,                // seconds per block walked
  slotSteps: 3,              // a slot of the fleet = this many steps of walking
  riverGap: 4,               // (2026-11-24, the user: a tongue of land one block wide in the river's bend) columns between the river's runs: two blocks of land between them, was 3
  riverRuns: [1, 2],         // (2026-11-16, the user: one bend less: less river in view before the bridge, more room on the map; was 2â€“3)
  riverPerSlot: 3,           // river blocks a boat covers per slot (2026-11-19, the user: as fast as the walkers, 1.25 blocks/s; was 2.8)
  dieFaces: 6, dice: 1, diceMin: 6,    // one die; a 6 brings the bridge down (2026-11-12: back from 5 or 6; dice: 2, diceMin: 11 = two dice, 11 or 12)
  windowT: 3,                // seconds the bridge stays down: one person crosses
  reactT: 0.4,
  // the fleet's density, as the orange cards of WT_P: a Pareto tail down to a floor, d(s) = floor + (d0 - floor) * (1 + s / tau)^(-alpha)
  // 2026-11-11: a long window (the density keeps falling for a couple of minutes), so that after the offer every boat
  // that leaves the bridge up still makes the wait ahead longer
  // 2026-11-12 (a 6 only): a fleet twice as long (about 50 boats, the last after 6 minutes) so that the day's end almost
  // never decides it, and a floor a little higher so that the wait is not too long. Tuned so that, for one who stays,
  // switching is the best move at about half the boats after the offer (52% on 150 days; 56% after a boat that leaves
  // the bridge up) and the stayer reaches the last boat on almost no day
  // 2026-11-13: a slower, longer falloff (the user: "when one is alone at the bridge staying is always best: not enough
  // falloff"). The density kept falling for a short while and then sat on a high floor, so the wait expected by one alone at
  // the bridge hardly grew. Now it falls more gently and for longer, to a lower floor, over a longer fleet: that wait grows
  // by about 3 blocks with every boat that leaves the bridge up (0.9 before), and alone at the bridge switching is the best
  // move at 41% of the boats (26% before); 48% at all boats after the offer; the stayer never reaches the last boat
  // 2026-11-13, later (the user: staying alone at the bridge was still best too often; "judge yourself when it is good"): a
  // faster falloff, between the one above and the steepest tried. On 90 days: switching is the best move at 61% of the boats
  // lived after the offer, and alone at the bridge at 52% (33% when the detour opened on the way, 53% in the queue, 76% as
  // the last person left); about 37 boats; the stayer reaches the last boat on 2% of days
  // 2026-11-13, last (the user: the "intensive margin" of their demo day 4, the best move switching back and forth while one
  // waits). The fleet chosen among 36 tried for how often, for one who stays, the best move turns from staying to switching
  // or back from one boat to the next: a quick first fall, then a gentle one to a higher floor, a lighter debt. On 300 days:
  // the best move turns at 23% of the boats lived after the offer (18% before) and at 32% alone at the bridge (19% before);
  // switching is best at 56% of them; about 40 boats; the stayer reaches the last boat on 2% of days. A steeper falloff
  // turns it less: switching becomes best for good after a few boats.
  // 2026-11-14: with the offers on the way gone (they were the days where staying was best most often), switching was best
  // at 68% of the boats lived. A slightly slower fall (tau 11â€“14, was 6.8â€“9.2) brings it back to about half (52% on 300
  // days) with the best move turning almost as often (20% of the boats, 29% alone at the bridge); about 46 boats
  // 2026-11-14, later: with the five histories (a wait of at least waitMin before the offer; the next boat far enough for
  // the 'way' history) switching fell to 43% of the boats; tau 9.5â€“12.5 brings it to 47%, the best move turning at 23% of
  // the boats (31% alone); about 1 seed in 75 has no design that fits and is skipped (under 0.6 s)
  // (2026-11-16, the user: too often switching never pays again after a person crosses) a steeper, quicker fall to a higher
  // floor: after a crossing switching is best again within one boat that leaves the bridge up on 55% of crossings (31% with
  // the curve before: tau 9.5â€“12.5, alpha 1.08â€“1.32, floor 0.085â€“0.115); at the offer unchanged (54%)
  // (2026-11-17, the user: the general falloff a little slower; the sparsest fleets 10% denser) tau 6â€“8 (was 4â€“6); the
  // floor's lower end 0.176 (was 0.16)
  // (2026-11-18, the user) halveOn 'actual': the halving at each person who crosses (a 6), smoothed as an elastic
  // (makeFleet); the fleet is drawn once and never drawn again, so the dice cannot be selected
  // (2026-11-17, the user: "fewer boats from the second on") boost 1.2, the curve starting at 0.5â€“0.6 after the marked boat
  // (was 0.9â€“1: a boat in every slot at the bridge): from the 2nd boat on switching is best at 47% of the boats
  fleet: { slots: [200, 220], boost: 1, rise: null, riseBoats: 60,   // rise: blocks the expected effort grows per boat after the marked one (1 s); riseBoats: how many boats are placed so
d0: [0.9, 1], tau: [20, 26], alpha: [1.1, 1.3], floor: [0.176, 0.2], debtK: [0.4, 0.4],   // (2026-11-18, the user: "it reaches the floor too fast; the big change when a person crosses") a slower base fall
    ramp: [0, 0], rampLo: 0, drop: 1, elastic: false, halve: 1, halveOn: 'actual', halveFrom: 'common', fromArrival: true, walkPace: 0.5, dropRampT: 12, elasticRampT: 0 },   // halve: the density halved at each crossing, smoothed as an elastic (makeFleet, 2026-11-17). elastic: the curve brought forward at an early crossing (off: replaced by the smoothing of the halving)   // elastic: the falloff brought forward when a person crosses earlier than expected (makeFleet). drop: a share of the density kept after each crossing instead (1 = off; the user: not this)   // drop: the density kept beyond the view after each crossing (makeFleet)   // (no rise: the curve as before. 2026-11-16, the user: "don't make the fleet empty, back to the gap")   // (2026-11-16, the user: "almost no boat at first, then denser and denser, then as now") density rampLo while one walks (the quiet: until both versions can stand at the bridge), then rising to d0 over 'ramp' slots, then falling as before
  lane: { bumpMax: 5, legs: [1, 3], minLen:14 },
  // when the detour opens, drawn once per day: while one is still walking to the queue; in the queue with one person
  // still in front; or as the last person in front leaves
  // 2026-11-14 (the user): no more offers on the way. With the same home in every version there is no wait to remove on such a
  // day, so its versions with and without the wait were the same. The detour now always opens in the queue.
  offerWhen: { walking: 0.3, queue: 0.35, last: 0.35 },   // (2026-11-15, the user: offers on the way back, as before; the detour priced with the blocks still to walk)
  detourBus: false,          // the bus on the detour at each person in front who crosses after the offer (2026-11-15). Off since 2026-11-16 (the user: removed; the jumps at each crossing are accepted)
  expectBoats: null,         // (2026-11-17, the user, last) the expectation: all the boats on screen and nothing else (switch after the last)           // (2026-11-17, the user) the expectations count only the first 3 boats in view; at least 3 in view at each offer
  beliefSlots: 100,         // the boats beyond those in view, for the prices: slots of the fleet's curve (4 minutes; 'forever' for the choice)
  gridN: 130, gridStep: 1,   // the grid of detour lengths for the prices with the bus (neutralPrice): 1 to 130 blocks
  queueArr: [1, 4],          // in the queue: people in front on arrival; the offer as any of them crosses (2026-11-15)
  expectMode: 'trend',       // (2026-11-18, the user) the expectation: see the next boat, then switch or not; the boats on screen, then the rate seen so far (see atArrival)
  fleetFromCommon: true,    // (2026-11-17) no boat before the common boat: the fleet starts with it
  fleetAfter: 150,          // (2026-11-17) slots of boats shown after the fleet's last boat (6 minutes): the river never ends
  queueStart: [0, 1],     // (2026-11-17) people in the queue at the start of the day, drawn once per day (never from the dice); 0 often (the user: days with nobody ahead)
  clampDetour: true,         // (2026-11-17) a detour whose price falls outside the map is cut to it, the day is not drawn again
  walkQueue: [1, 2],        // 'walking': people in the queue at the offer
  walkLeft: [4, 14],         // 'walking': blocks still to walk to the queue at the offer
  walkMin: 8,                // 'walking': blocks walked from home by then, at least
  offerMaxT: 60,             // the detour opens within this many seconds of the day's start (walking straight), never later
  offerDelay: 0.8,           // seconds after that person starts crossing
  minAhead: 8,               // boats still to come at the offer, at least
  truncWalk: 3,              // truncated: home this many blocks from the bridge
  // 2026-11-14 (the user): the five histories of a version (viewOf)
  waitMin: 6,                // blocks waited in the queue before the offer, at least, in the history with the wait (else it is the one without)
  busTicks: 4,               // the bus: ticks per block (ten blocks a second)
  backMin: 3,                // (until 2026-11-15: the gate back along the road, at least this many blocks. Not used since the proximity design)
  hiddenThin: false,         // (2026-11-16) the hidden thinning after each crossing (the user: "lower the fleet yourself each time a person leaves, gradually"). Off: on 30 days every crossing hit thinMin, and switching was best more often (79% â†’ 86% of boats)
  thinRampT: 12,             // seconds beyond the view over which the thinning comes in (from none to all of it), so the first boats seen after it look like chance
  thinMin: 0.02,             // the most it thins: keeps at least this share
  // (2026-11-18, the user) the boats come this much later for each change of key from the offer to the queue (the first
  // key, each turn, getting on the bus), so that a little hesitation does not miss the boat; the expectation ignores it
  // (2026-11-20, the user: the world moves only with one's moves, so no slack is needed any more) 0
  slackPerKey: 0,
  // (2026-11-24, the user: "let time run by itself again") false: the river's clock runs on its own from the first key;
  // true: the world moves only with one's moves (2026-11-20 to 2026-11-24)
  worldByMoves: false,
  // (2026-11-18, the user) the drop: after a boat drawn among these (the first is the marked one), the later gaps grow
  // (at most dropMax times) so that switching from the bridge is as good as at the offer
  // (2026-11-19, the user: "no more hidden changes of the density") off, with the halving at each 6 (fleet.halve 1)
  dropBoats: null, dropMax: 4,
  // (2026-11-19, the user) the fall's pace set for each day (designDay, THE PACE OF THE FALL): switching from the bridge
  // as good as at the offer by the expected fallBoats-th boat; tau searched in fallTau (slots)
  fallBoats: 6, fallTau: [0.5, 60], fallFit: 'floor', fallTauFix: 1, fallFloor: [0.005, 0.2], fallTarget: 'even',
  // THE TREND (2026-11-19, the user: "a fixed trend plus temporary noise"). The gap before boat j (j = 0: the first boat
  // after the offer; negative before it) is a + bÂ·j + e_j seconds, e_j drawn afresh each time, |e_j| < eÂ·b with e < 1/2:
  // every gap longer than the one before, so staying always gets worse, while the expected future depends on j alone,
  // never on the shock just lived. Before the offer the gaps stop shrinking at minGap. after: boats after the offer.
  // null: the fleet's curve (makeFleet), as before
  // (a 2, b 1: on fair days switching is at least as good from the bridge after boat 3, median; 2 people in front made
  // the fair detour longer than the map holds on most days)
  // (2026-11-19, the user: "lower the starting density, a gentle simple fall") gaps from 3.5 s, half a second longer each
  // (2026-11-19, the user: "raise the starting frequency a little") from 1.5 s, 0.6 s longer each: the fair detour fits
  // the map on 73 of 80 days (was 9 with 2 s, +1 s)
  // (e: the shock as a share of the gap, Â±20%; minGap: the densest the river gets going back, 1.3 s: closer, the boats
  // touched on the river)
  // (2026-11-19, the user, evening: "back to the Pareto curve, with proportional deviations, in log: an S curve; the
  // dense fleets are frightening; everything before one reaches the bridge at the curve's highest density") the mean gap
  // at time s after the marked boat is slotT / density(s), density(s) = floor + (d0 âˆ’ floor)Â·(1 + s/slotT/Ï„)^(âˆ’Î±), and
  // d0 for every s â‰¤ 0 (flat before the marked boat); each gap is its mean times exp(ÏƒÂ·z âˆ’ ÏƒÂ²/2), z standard normal (a
  // shock proportional to the gap, the mean kept). d0 0.8: a boat every 3 s at most. Ï„, Î±, floor: the fleet of 2026-11-18
  // (2026-11-23) G0: the flat gap (s) up to the marked boat; b: seconds more per boat after it (a range: drawn for the day); Gmax: the longest mean gap
  // (2026-11-23, the user: persons in front are needed; a Z) a boat every G0 s until J1 boats after the marked one (the train passes), then b s more a boat; beyond the screen one expects the mean gap of the last lastN boats on screen, so the kink raises the expected wait when it comes into view (the fair detour fits the map; staying pays about two boats after the marked one, then switching is plainly better)
  // (2026-11-24, the user: back to the Pareto, with the random deviations agreed: proportional, in log) the S curve of 2026-11-19:
  // a boat every slotT/d0 s up to the marked boat, then the Pareto fall to the floor; each gap its mean times exp(sigmaÂ·z âˆ’ sigmaÂ²/2);
  // beyond the screen one expects the curve itself (beliefAt). The Z of 2026-11-23 kept below (trendZ), not used
  // (2026-11-24, the user) fitBoats: by the expected fitBoats-th boat from the marked one without a 6, switching from the
  // bridge is as good as at the entrance; the pace tau searched in fitTau (slots), the tau drawn replaced
  trend: { fitBoats: 6, fitTau: [1, 60], d0: 0.8, tau: [20, 26], alpha: [1.1, 1.3], floor: [0.176, 0.2], sigma: 0.5, minGap: 1.3, after: 80, gap: false },
  trendZ: { G0: 2.5, b: [9, 14], J1: [3, 5], J: 1000, lastN: 3, Gmax: 40, sigma: 0.5, minGap: 1.3, after: 80, gap: false },
  // (2026-11-19, the user) the people in front at the offer (the queue at the start: these plus the 6s rolled before it)
  queueOffer: [1, 1],
  station: false,            // (2026-11-19, the user; replaced by the railway, the same day) THE STATION (designDay): its people take the 6s between the offer and the marked boat
  offerGrace: 3,           // (2026-11-16) the later offer comes at least this many blocks short of the queue (2.4 s): nobody can have crossed
  proxPow: 2,                // the day's endowment d is drawn with each d weighing d to this power (2026-11-17: drawn first, then the entrance at random; 2026-11-16 the longest that fitted was taken, still too short)
  // (2026-11-20, the user: d may be a little shorter, to leave room for a longer walk before the offer) 4â€“10, was 4â€“12
  proxD: [5, 10],
  walkPre: [15, 45], proxCut: 2,   // (2026-11-24, the user: a longer walk from home, more people seen crossing: the range wider, not the floor; was 15â€“35)   // (proxCut: the most d is shortened when no lane holds the day, by the map alone)   // (2026-11-20, the user) blocks walked from home before the offer ahead of the entrance, drawn evenly
        // (10 did not fit: 2d blocks behind the place must still be past the second bridge's fork)            // (2026-11-16) the entrance to the detour: d blocks behind one (gate 'back') or d blocks ahead (gate 'front'), d drawn in this range, up to what the boats allow
  altPowLo: 0, altPowHi: 2,
  altMin: 14, altMax: 180, zigMax: 3,   // (2026-11-17: was 84; with the river further east the map holds longer detours, and each version priced at its own offer with long endowments needs them: at 84 a day took up to 3 s)
   // blocks to work by the detour, from where one stands at the offer
  altTypes: ['low', 'fair', 'high'],
  // (2026-11-20, the user: the offer at the crossroads dropped: with the world still while one thinks, it is the same as
  // the one before it) two offers, both at the same moment of the river
  versions: ['full', 'trunc'], gates: ['front', 'back'],   // (2026-11-18) the offer d blocks before the entrance, at it, d blocks past it
  // the tutorial's day: a lane with turns (its corners in 'way'; flags at these lane tiles), one person waiting, a boat
  // in every slot, a short detour. The first two rolls are set (the bridge stays up, then comes down for the person in
  // front), and so are those while that person walks to the office; every later roll is a true roll
  // 2026-11-12: on half the designs a second drawbridge, further up the river (gap: rows between the two), reached by a road
  // that leaves the lane early; its own queue, longer by 'extra' people at the start, and its own die for each boat.
  // The design (the queue, the offer, the detour) is always set on the first bridge: the second is only there to be
  // passed up, so that one feels one chose the right bridge. Shown in the full versions only (the truncated ones start
  // after the choice). Drawn from a stream of its own: the designs with one bridge are those of before.
  flipShare: 0.5,            // days whose map is turned upside down (flipDay)
  // walkMore (2026-11-13, the user; replaces 'longer', by which the second was always the longer walk): how many blocks more
  // one walks by the good (first) bridge than by the second, drawn for each such day
  // Y: the road's row on such days (a little lower: the house and the second bridge are north of the lane, see makeLane2)
  // 2026-11-14 (the user): THE CHOICE OF BRIDGE IS A VERSION, no longer a kind of day. Every day has the map with the fork
  // (share 1) and the loop to the first bridge (walkMore 2â€“12); a version shows the second bridge and its road ('two') or
  // not ('one': the same map, lane and loop, nothing to choose). So the blocks walked are the same and only the choice
  // differs. entrance: the second bridge's own way onto the detour, off: it would exist in the 'two' versions only.
  bridge2: { share: 1, gap: [5, 7], extra: [3, 5], walkMore: [2, 12], Y: [10, 12], Ylow: [8, 9], entrance: false, off: true },   // (off: 2026-11-19, the user: removed)
  // (2026-11-19, the user) THE RAILWAY (designDay): its level crossing G blocks before the bridge; null: none
  // (G: blocks from the barrier to the bridge; room for the people at the bridge before the offer)
  // (3: the track's column clear of the harbour's boardwalk and crates, R âˆ’ 2 and east)
  // (2026-11-19, the user, evening: no train. The people in front at the offer are as many as the boats that pass in the
  // 2d window, plus queueOffer: the one already in the queue cannot cross before the other arrives, by construction)
  // (2026-11-20, the user: "the offer at the crossroads is dropped; the train unlocks the gate at the offer and takes d to
  // unlock the colleagues") THE RAILWAY again: its level crossing G blocks before the bridge; the train runs at a fixed
  // speed, 2 blocks for each move (the world moves with one's moves), so the track from the detour's gate to the lane's
  // crossing is 2d blocks long
  // (2026-11-23, the user: "instead of the level crossing for the people, an iron bridge for the train on the river, after
  // the main drawbridge; when it is down the game stands still, boats and people, until the train has passed; the train takes
  // d from opening the alternative to passing the bridge, which opens right after") the barrier is gone (rail null).
  // THE TRAIN BRIDGE: at the offer the train's last car clears the detour's gate (the alternative opens) and the world stands
  // still for d moves (CFG.train: the freeze, D.freeze); in that time the train, speed tiles a move, runs the 2dÂ·(speed/2)
  // tiles of track to the far end of the iron bridge and clears it. speeds: the speeds a day may have (tiles a move: fixed
  // for the day, the smallest that fits the map)
  rail: null,
  // (2026-11-24, the user: "take the train away; for now do not use it at all") was { speed: 2 } (2026-11-23: tiles a move)
  train: null,
  // (2026-11-24, the user) THE QUEUE DESIGN (designDayQ): the offer as one reaches the queue, walked or by bus; inFront the
  // people in front then (at random, may be none), walkBack the blocks from the end of the queue back to the detour's
  // entrance; the boats: one every a seconds before the offer, then the gap before boat j is a + bÂ·j (a, b drawn for the
  // day), each gap times a log-normal shock (sigma); the board shows the boats beyond those in view at the mean gaps
  design: 'queue',
  // (a: the bounds of the first gap, set for each day by fairTarget, the fair detour expected at the offer; bShare: the
  // growth per boat as a share of the first gap)
  // (2026-11-26, the user: the walk longer through the walk back, which may reach towards the home; was walkPre [20, 32], walkBack [2, 10])
  // (later the same day: the whole walk to the queue drawn in walkTotal, the walk back a share of it in backShare)
  // (hereGate: the second entrance at the place in the queue, for the versions without the walk back, 2026-11-26)
  queueDesign: { hereGate: true, walkTotal: [25, 50], backShare: [0.5, 1], backPow: 1, raiseFair: false, raiseRoom: 45,
    // (2026-11-26, the user: "start from the map, then the boats") fromMap: the detour from the map, its fair value set by the type
    // (lowPrem below it, highPrem above), the boats scaled to give it; roadChoices: among the shortest lengths the map builds
    fromMap: true, lowPrem: [5, 20], roadChoices: 12, walkPre: [10, 25], inFront: [0, 3], walkBack: [10, 30], walkBackRoom: 25, fairTarget: [[25, 45], [45, 70], [60, 90], [60, 90]], highPrem: [5, 35], d0Shape: 0.8, waitQueue: [0, 20],
    // (THE SIGNAL, 2026-11-25, in place of the train of 2026-11-24: every boat held at a traffic light dist river blocks before
    // the drawbridge, from nothing to just before the next boat would reach it; null: the gaps' log-normal shocks instead)
    // (2026-11-26, the user: option 1) THE PORT at the river's mouth, in place of the signal: s, the port's gate in river
    // blocks from the river's start; sigma, the Gaussian fall's width in seconds (before the scale of the day); gapCap, the
    // largest gap as a multiple of the first; devShare, the share of the half gap a boat may leave early or late
    // (2026-11-26, later: shape 'pareto', the old curve with its floor; timetableS: the seconds the timetable always shows)
    // (curve: the fleet of 13 November 2026, in slots of 2.4 s: density d0 at the offer, falling with pace tau and power alpha to floor)
    gap0: [2.6, 14], gap0ByN: null, offerOnBoat: true, peopleFirst: true, posFair: true, crossBefore: [1, 4], sCurve: true, sMin: 2.5, sMinRange: [2.5, 3], sKappaByN: [[8, 30], [8, 30], [30, 60], [80, 120]], sMaxShare: 1, waitScale: 1.5, preRamp: 'firstsix', preBuffer: false, preRampPow: 1.5, preWaitMax: 60, preCurveK: 2.5, prePace: [2, 6], preMinGap: 2, drop: null, altRange: [20, 200], offerAtSix: true,   // (2026-11-26: up to 8 s, so that the longer walk backs, which raise the fair detour, can be met; was 5)
    port: { align: true, s: 7.5, shape: 'pareto', curve: { d0: [0.9, 1], tau: [7.2, 8.8], alpha: [1.42, 1.58], floor: [0.27, 0.33] }, steep: { lo: { alpha: 1.5, floor: 0.3 }, hi: { alpha: 2.2, floor: 0.25 }, max: [4, 4, 2, 1] }, beta: 2, knee: 0.5, sigma: [15, 35], gapCap: 40, devShare: 1 },
    signal: { dist: 4 }, floor: null, timetableN: 80, timetableS: 90,   // (timetableN: the boats shown on the timetable, 2026-11-25)
    // (2026-11-25: with no floor the curve's pace and power: a slower fall than the old one, alpha under one: boats for ever;
    // 2026-11-26: off, the old curve again, CFG.trend's tau, alpha and floor; was tau [60, 120], alpha [0.7, 1.0])
    tau: null, alpha: null, sigma: 0.5, minGap: 2.6, boatsAfter: 120 },   // (minGap, 2026-11-26, the user: at least one boat's length of water between two boats: a boat is 1.6 blocks long, the boats go 1.25 blocks a second, so 2.6 s from one to the next; was 1.3, bow to stern)
  // (2026-11-19, the user) THE STARTING DENSITY (designDay): the day's first gap a searched in trendA (seconds), the
  // sparsest whose fair detour, with the people expected at the barrier, is at most trendFair blocks
  // (100: the first gap 1.3 s median, the detour cut to the map on 5 days in 150)
  // (2026-11-20: off; the S curve's density is fixed, d0)
  trendA: null, trendFair: 100,
  // (2026-11-15, the user: the bus came right after the pay flag, no time to read its tip: the home where it was, a winding
  // lane, the bus 6 blocks after the pay flag and a ride of 9 blocks round two bends)
  // (the user: home and office lower) the whole map 3 rows down, the road on row Y
  // (2026-11-15, the user: a step on the time, with one more flag: a longer lane, with one more bend)
  // (2026-11-27, the user: "the boats appear too suddenly; shorten the river, move the home and the river right, the beach
  // nearer") the home, the lane and the drawbridge nine columns further east (R 27, was 18); the river a single run from the
  // sea, riverY rows above the road, then down past the bridge (riverY: Y − 5); portLead: the first boat sails into the port
  // as the river starts and leaves it this many seconds later
  // (2026-11-27, later, the user: "now move everything, the sea too, a little to the left: it is no longer centred") four columns
  // west, the coast too (seaShift)
  tutorial: { Y: 13, R: 23, riverY: 8, seaShift: 4, portLead: 3, way: [[8, 9], [12, 9], [12, 11], [8, 11], [8, 15], [11, 15], [11, 17], [17, 17], [17, 13], [22, 13]], flags: [4, 8, 12, 16], bus: [22, 31], boats: 12, every: 2, phase: 4, rolls: [3, 6] },   // every: slots between two boats (2026-11-12: further apart)
};
function rngOf(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const U = (r, a, b) => a + (b - a) * r(), I = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const key = (x, y, l) => x + ',' + y + ',' + l;
const pDie = () => { let w = 0, n = 0; const go = (k, s) => { if (!k){ n++; if (s >= CFG.diceMin) w++; return; } for (let f = 1; f <= CFG.dieFaces; f++) go(k - 1, s + f); }; go(CFG.dice, 0); return w / n; };

// â”€â”€ the lane: legs east/west 2â€“3 rows apart, then down to the road and east to the bridge (door first) â”€â”€
function makeLane(r, R, Y, yMin){
  yMin = yMin == null ? 3 : yMin;   // the lane's highest row (a second bridge's road runs above it)
  for (let tries = 0; tries < 400; tries++){
    const n = I(r, CFG.lane.legs[0], CFG.lane.legs[1]), gaps = Array.from({ length: n - 1 }, () => I(r, 2, 3)), span = gaps.reduce((a, b) => a + b, 0);
    const room = Y - 2 - span - yMin; if (room < 0) continue;
    const y0 = Y - 2 - span - I(r, 0, room);
    let x = I(r, 2, R - 7), y = y0, dir = r() < 0.5 ? 1 : -1, ok = true; const p = [[x, y]];
    for (let k = 0; k < n; k++){
      let lo = dir > 0 ? x + 3 : 2, hi = dir > 0 ? R - 6 : x - 3;
      if (lo > hi){ dir = -dir; lo = dir > 0 ? x + 3 : 2; hi = dir > 0 ? R - 6 : x - 3; if (lo > hi){ ok = false; break; } }
      const tx = I(r, lo, hi); while (x !== tx){ x += dir; p.push([x, y]); }
      if (k < n - 1) for (let g = 0; g < gaps[k]; g++){ y++; p.push([x, y]); }
      dir = -dir;
    }
    if (!ok) continue;
    while (y < Y){ y++; p.push([x, y]); }
    while (x < R - 1){ x++; p.push([x, y]); }
    if (p.length - 1 >= CFG.lane.minLen) return p;
  }
  throw new Error('lane');
}
// â”€â”€ the lane of a day with two drawbridges (2026-11-13, the user: "put the house wherever you like"). The house is north
// of the second bridge's row Y2; the lane runs to the fork's column xf and down; where it crosses row Y2 is the fork, and
// the second bridge's road goes straight east from there along Y2. Past the fork the lane goes down to row ym, west w
// blocks, down to the road's row Y and east to the first bridge: the west leg and its way back make the good bridge the
// longer walk by exactly 2w blocks (walkMore), whatever the rest of the map. Returns the lane and the fork's index.
// flip: the day will be turned upside down; the house always stands above its door as drawn, so here (before the turn)
// it stands below the door (rows yh + 1, yh + 2) and must leave those rows free
function makeLane2(r, R, Y, Y2, w, minRoad, need, flip){
  const minAfter = typeof need === 'number' ? need : 0;
  const xfHi = Math.min(w + 5, R - 8, R - 2 - (minRoad || 0)); if (xfHi < w + 2) return null;   // (minRoad: the second bridge's road must hold its queue, 2026-11-16)
  for (let tries = 0; tries < 400; tries++){
    // a short way from the house to the fork (the offer must come within a minute); the house can stand at the fork itself
    // (the user): on row Y2, at the fork or a little west of it, the two roads leaving from its door
    // (2026-11-17, the user: "the first tiles clean, no bends around the house") the lane leaves the door sideways for
    // at least two tiles before it turns: never along the house
    const xf = I(r, w + 2, xfHi); if (flip && Y2 - 2 < 2) return null;
    const yh = flip ? I(r, 2, Y2 - 2) : I(r, Math.max(3, Y2 - 4), Y2), onRow = !flip && yh > Y2 - 2;
    const xh = flip ? I(r, Math.max(2, xf - 5), xf - 2) : onRow ? I(r, Math.max(2, xf - 3), xf - 2) : I(r, Math.max(2, xf - 5), Math.min(R - 7, xf + 4)), ym = w ? Y2 + 2 : null;
    if (Math.abs(xf - xh) < 2 || xh < 2) continue;
    if (xf > R - 8 || (w && ym + 2 > Y)) continue;
    const p = [[xh, yh]]; let x = xh, y = yh; const go = (tx, ty) => { while (x !== tx){ x += Math.sign(tx - x); p.push([x, y]); } while (y !== ty){ y += Math.sign(ty - y); p.push([x, y]); } };
    // (2026-11-15, the user: a little more walk, with more bends, the house where it is) on the way to the fork, a bend that
    // steps one row up (or down) and back, 2 blocks more, where the row is long enough and the rows around are free
    { const dx = xf - xh, up = yh - 1 >= 2, down = yh + 1 <= Y2 - 2;
      if (Math.abs(dx) >= 5 && (up || down)){ const s = Math.sign(dx), dy = up ? -1 : 1, a = xh + s * I(r, 2, Math.abs(dx) - 3), b = a + s * I(r, 1, Math.abs(xf - a) - 2);
        go(a, yh); go(a, yh + dy); go(b, yh + dy); go(b, yh); } }
    go(xf, yh); go(xf, Y2); const fork = p.length - 1;
    if (w){ go(xf, ym); go(xf - w, ym); go(x, ym + 2); }   // the loop: west, and down two rows before turning east again under it
    // 2026-11-14 (the user: too many straight roads, one gets distracted): the rest of the way steps down to the road's row
    // in one or two bends, as the tutorial's lane, instead of one drop and a long straight stretch. Only east and south, so
    // the lane is no longer and the loop still costs exactly 2w blocks. The last stretch before the bridge stays straight.
    // (2026-11-15) and, past the column of the fork, a bend one row up and back down on the way east (2 blocks more): the
    // rows above are free there (the loop lies west of the fork, the second bridge's road three rows up)
    // (2026-11-17, the user: "if no lane has room, make one that has") while the lane would still be too short past the
    // fork for the endowment (minAfter), more such bends, two rows high where they can be, one after the other eastwards
    const short = () => (p.length - 1 - fork) + (R - 1 - x) + (Y - y) < (minAfter || 0);
    // Down to the road's row at once, then bends up to two rows under the second bridge's road (3â€“5 rows high), four wide
    // and three apart: the top of each and the stretch between them keep tiles where the detour's entrance can stand
    // (2026-11-17, the user: "nothing may fail") BUILT TO HOLD THE ENDOWMENT (need = { pre, post }): down to the road's row
    // at once; bumps north (east of the fork, up to two rows under the second bridge's road) until the lane from the fork
    // to the entrance is long enough for the earlier offer (pre); three straight tiles, the middle one the entrance; more
    // bumps until the lane past the entrance holds the later offer and the queue (post); then straight to the bridge
    if ((w || CFG.bridge2.off) && need && typeof need === 'object'){ go(x, Y); let a = x + 2;
      // under the loop (west of the fork's column) the bumps stop two rows below it; east of it, two rows below the
      // second bridge's road
      // (2026-11-20: without the second bridge its row means nothing: east of the fork the bumps may rise to row 3; and a
      // bump is only as tall as the length still missing needs, want)
      const hAt = a0 => a0 > xf + 1 ? (CFG.bridge2.off ? Y - 3 : Y - (Y2 + 2)) : Y - (Y2 + 4);
      const bump = want => { const h = Math.min(hAt(a), want == null ? 1e9 : Math.max(1, Math.ceil(want / 2))); if (h >= 1){ go(a, Y); go(a, Y - h); go(a + 2, Y - h); go(a + 2, Y); } a += 4; };
      // (2026-11-17, the user: "the later offer comes exactly at the queue") need.exact: the lane past the entrance is
      // exactly need.post blocks, straight on the road's row: the entrance stands at column R âˆ’ 1 âˆ’ post; the bumps go
      // before it, until the lane from the fork to it is long enough
      // (k bumps past the entrance, each 2Â·hE blocks, move it east by as much, leaving room for the bumps before it)
      // (2026-11-20: the bumps past the entrance of any height up to hMaxE, the first that fits, lowest first)
      if (need.exact){ const hMaxE = CFG.bridge2.off ? Y - 3 : Y - (Y2 + 2), p0 = p.length, xs = x, ys = y, as = a; let got = null;
        const tries = [[0, 0]]; for (let k = 1; k <= 3; k++) for (let h = 1; h <= hMaxE; h++) tries.push([k, h]);
        for (const [k, hE] of tries){ if (got) break; const span = need.post - 2 * hE * k; if (span < 2 + 4 * k) continue;
          const xE = R - 1 - span; if (xE - 1 < x + 1) continue;
          // (need.fromHome: pre counted from home, not from the fork: without the second bridge the fork means nothing)
          const f0 = need.fromHome ? 0 : fork;
          // (2026-11-24, the user: tall hairpins two blocks wide by the house) the length missing is made of as few bumps
          // as the map allows, each three blocks wide, at most bumpMax rows high, all the same height, spread evenly over
          // the stretch before the entrance, two blocks of grass at least between them; no room: the next try
          const miss = need.pre - ((p.length - 1 - f0) + (xE - x)), bw = 3, last = xE - 2 - bw;
          if (miss > 0){ const kFit = last < a ? 0 : Math.floor((last - a) / (bw + 3)) + 1;
            const hMax = Math.min(CFG.lane.bumpMax, hAt(a), hAt(last)), h = kFit ? Math.min(hMax, Math.ceil(miss / (2 * kFit))) : 0, kUse = h >= 1 ? Math.ceil(miss / (2 * h)) : 1e9;
            if (kUse > kFit){ p.length = p0; x = xs; y = ys; a = as; continue; }
            const sp = kUse > 1 ? Math.floor((last - a) / (kUse - 1)) : 0, a0 = a + (kUse > 1 ? 0 : Math.floor((last - a) / 2));
            for (let j = 0; j < kUse; j++){ const aj = a0 + j * sp, hj = Math.min(h, Math.ceil((miss - 2 * h * j) / 2)); go(aj, Y); go(aj, Y - hj); go(aj + bw, Y - hj); go(aj + bw, Y); } }
          go(xE, Y); const eIdx = p.length - 1; let a2 = xE + 2;
          for (let j = 0; j < k; j++){ go(a2, Y); go(a2, Y - hE); go(a2 + 2, Y - hE); go(a2 + 2, Y); a2 += 4; }
          go(R - 1, Y);
          // (need.lim: no bump east of this column: the railway crosses the lane once, on its last straight stretch)
          if (eIdx - f0 >= need.pre && p.length - 1 - eIdx === need.post && p.length - 1 >= CFG.lane.minLen && (need.lim == null || xE + 4 * k <= need.lim)) got = { path: p, fork, eIdx };
          else { p.length = p0; x = xs; y = ys; a = as; } }
        if (got) return got; continue; }
      while ((p.length + 1 - fork) < need.pre && a + 2 <= R - 8) bump();
      const eIdx = p.length + 1; go(x + 3, Y); a = Math.max(a, x + 2);
      while ((p.length - 1 - eIdx) + (R - 1 - x) < need.post && a + 2 <= R - 5) bump();
      go(R - 1, Y);
      if (eIdx - fork >= need.pre && p.length - 1 - eIdx >= need.post && p.length - 1 >= CFG.lane.minLen) return { path: p, fork, eIdx };
      continue; }
    if (w && short()){ go(xf + 2, y); go(xf + 2, Y); const hY = Y - (Y2 + 2); let a = xf + 5;
      while (short() && a + 4 <= R - 5){ go(a, Y); go(a, Y - hY); go(a + 4, Y - hY); go(a + 4, Y); a += 7; } }
    else if (w && R - 7 - (xf + 2) >= 2){ const a = I(r, xf + 2, R - 7 - 2), b = Math.min(R - 7, a + I(r, 2, 3)), y0 = y; go(a, y0); go(a, y0 - 1); go(b, y0 - 1); go(b, y0); }
    { const rem = Y - y, lo = x + 3, hi = R - 1 - 6, k = rem >= 2 && hi - lo >= 3 ? I(r, 1, 2) : rem >= 1 && hi >= lo ? 1 : 0;
      if (k === 2){ const a = I(r, lo, hi - 3), b = I(r, a + 3, hi), d = I(r, 1, rem - 1); go(a, y); go(a, y + d); go(b, y); go(b, Y); }
      else if (k === 1){ const a = I(r, lo, hi); go(a, y); go(a, Y); } }
    go(x, Y); go(R - 1, Y);
    if (p.length - 1 >= CFG.lane.minLen && p.length - 1 - fork >= (minAfter || 0)) return { path: p, fork };   // (minAfter: blocks past the fork, for the endowment)
  }
  return null;
}
const horiz = (a, b) => a[1] === b[1];
// a gate can sit south of lane tile i if the lane runs east-west there and the detour's drop to the fields below the
// road meets the lane only where it can pass over it (east-west stretches), with no road right alongside it
// (2026-11-26, the user: "the entrance can be in front of the house, or facing away from the first fork; little bridges can
// carry the detour over the lane") THE LEAD: how the detour leaves its entrance, lane tile i. dx = 0: straight down to the
// fields; dx â‰  0: |dx| blocks sideways along the entrance's row first (west before east: away from where the lane goes), then
// down. The entrance can so stand anywhere on the lane: on a straight stretch, a bend, a stretch running down, by the house.
// Where the way down meets the lane it passes over it on a footbridge, only across a straight east-west stretch; it never runs
// alongside the lane, never through the tiles of the house (above its door, or below it on the days turned upside down)
const LEADS = [0, -2, 2, -3, 3];
function leadOK(D, i, dx){
  const p = D.path, [x0, y] = p[i], hd = D.homeDoor, lane = (x, yy) => D.pathIdx.has(x + ',' + yy);
  const inHome = (x, yy) => x >= hd.x - 1 && x <= hd.x + 1 && yy >= hd.y - 2 && yy <= hd.y + 2 && !(x === hd.x && yy === hd.y);
  if (i < 2) return false;
  const sx = Math.sign(dx), x = x0 + dx;
  for (let k = 1; k <= Math.abs(dx); k++){ const xk = x0 + sx * k;
    if (xk < 1 || xk >= D.R - 1 || lane(xk, y) || inHome(xk, y)) return false;
    if (lane(xk, y - 1) || lane(xk, y + 1) || (k === Math.abs(dx) ? false : lane(xk + sx, y))) return false; }
  if (dx && lane(x + sx, y)) return false;
  for (let yy = y + 1; yy <= D.Y + 2; yy++){ const k = D.pathIdx.get(x + ',' + yy);
    if (inHome(x, yy)) return false;
    if (k == null){ if (lane(x - 1, yy) || lane(x + 1, yy)) return false; continue; }
    if (k === 0 || k === p.length - 1 || !(horiz(p[k - 1], p[k]) && horiz(p[k], p[k + 1]))) return false; }
  return true;
}
// the leads the map allows at lane tile i (none: no entrance there)
const leadsAt = (D, i) => LEADS.filter(dx => leadOK(D, i, dx));
function gateOK(D, i){ return leadsAt(D, i).length > 0; }

// â”€â”€ the detour's road from the gate tile j: down to the fields, then
//    straight (drop to row yF, east over the stone bridge), or
//    one zig-zag (west to x1 on row Y+2, back east on row Y+4 over the bridge), or
//    two (west to x1, east to the bank, west to x2, east over the bridge on row Y+8); then north to the road. â”€â”€
// THE MAP UPSIDE DOWN (2026-11-13). On half the days, at random, the finished design is turned upside down: home, the lane,
// the bridges, the detour and work keep their places from west to east, and what was north is south. Nothing else
// changes: the same boats, queue, offer and detour lengths. So the detour is not always south of the road, and on the
// days with two drawbridges the good one is the upper or the lower by chance (the user: "otherwise they learn never to
// choose the upper bridge"). The design is built as before and turned at the end, before the scenery is drawn.
function flipDay(D){
  const f = y => D.H - 1 - y, done = new Set();
  D.path = D.path.map(([x, y]) => [x, f(y)]); D.pathIdx = new Map(D.path.map((c, i) => [c[0] + ',' + c[1], i]));
  D.homeDoor = { x: D.homeDoor.x, y: f(D.homeDoor.y) }; D.Y = f(D.Y); D.work = { x: D.work.x, y: f(D.work.y) - 1 }; D.workDoor = { x: D.workDoor.x, y: f(D.workDoor.y) };
  for (const k in D.gate){ const g = D.gate[k]; if (!g || done.has(g.spec)) continue; done.add(g.spec); if (g.spec.m === 0) g.spec.yF = f(g.spec.yF); }
  if (D.b2){ const b = D.b2; b.Y2 = f(b.Y2); b.path = b.path.map(([x, y]) => [x, f(y)]); b.east = b.east.map(([x, y]) => [x, f(y)]); b.idx = new Map(b.path.map((c, i) => [c[0] + ',' + c[1], i])); }
  D.dir = -1; D.flipped = 1;
}
function detourPath(D, j, spec){
  // (spec.path: a road given tile by tile, for mock-ups of other shapes; no day draws one)
  if (spec.path) return spec.path.map(c => c.slice());
  const [xJ, yJ] = D.path[j], p = [], Y = D.Y, R = D.R; let x = xJ, y = yJ;
  const s = D.dir || 1;   // 1: the detour runs south of the road; -1: the map is turned upside down (flipDay), it runs north
  const down = to => { while (s * (to - y) > 0){ y += s; p.push([x, y]); } }, west = to => { while (x > to){ x--; p.push([x, y]); } }, east = to => { while (x < to){ x++; p.push([x, y]); } };
  // (the lead: sideways along the entrance's row first)
  if (spec.lead){ if (spec.lead < 0) west(xJ + spec.lead); else east(xJ + spec.lead); }
  if (spec.m === 0){ down(spec.yF); east(R + 2); }
  else { down(Y + 2 * s); west(spec.x1); down(Y + 4 * s);
    if (spec.m === 1) east(R + 2);
    else { east(R - 1); down(Y + 6 * s); west(spec.x2); down(Y + 8 * s);
      // (2026-11-26, the user: "there is plenty of unused map") more zigzags, spec.xs[k] the west end of the k-th, rows four apart
      if (spec.m === 2) east(R + 2); else { for (let k = 2; k < spec.m; k++){ east(R - 1); down(Y + (4 * k + 2) * s); west(spec.xs[k]); down(Y + (4 * k + 4) * s); } east(R + 2); } } }
  // past the river it may run further east before turning to the road (2026-11-15, the user: "not always at once", so
  // that the days look different): D.join blocks, 0 to work's column; the length to work's door is the same
  // (2026-11-15, later: 1 block did not show) with a step: D.joinA blocks east, up to D.joinDy rows from the road, then
  // the rest east. Every path here only goes east and toward the road, so its length never changes.
  // (2026-11-17, the user: "take the room you need") a bend east of the river: east along the crossing's row to R + 2 + e,
  // two rows toward the road, back west to R + 2 (2e blocks more); then straight on to the road (no join on such days)
  // (2026-11-17) the way back west runs two rows from the road, as far from the way east as the map allows (a loop, not a hairpin)
  if (spec.e){ east(R + 2 + spec.e); while (s * (y - (Y + 2 * s)) > 0){ y -= s; p.push([x, y]); } while (x > R + 2){ x--; p.push([x, y]); } }
  const J = spec.e ? 0 : D.join || 0, a = Math.min(J, D.joinA == null ? J : D.joinA);
  east(R + 2 + a);
  if (a < J && D.joinDy){ while (s * (y - (Y + s * D.joinDy)) > 0){ y -= s; p.push([x, y]); } }
  east(R + 2 + J);
  while (s * (y - (Y + s)) > 0){ y -= s; p.push([x, y]); }
  return p;
}
// every shape whose road is exactly T blocks long (gate tile â†’ the east bank just below the road)
// (2026-11-17) and each of them with a bend east of the river of e blocks (e = 0: none): 2e blocks more
function detourSpecs(D, j, T){
  const out = [], eMax = Math.max(0, D.W - 10 - (D.R + 2));
  for (let e = 0; e <= eMax; e++) for (const s of detourSpecs0(D, j, T - 2 * e)) out.push(e ? Object.assign(s, { e }) : s);
  return out;
}
// (the first lead the map allows at j, in the order of LEADS, that gives a road of T blocks: straight down where it can;
// the lead's |dx| blocks are part of T)
function detourSpecs0(D, j, T){
  for (const dx of LEADS){ if (!leadOK(D, j, dx)) continue; const out = detourSpecsL(D, j, T - Math.abs(dx), D.path[j][0] + dx);
    if (out.length) return dx ? out.map(s => Object.assign(s, { lead: dx })) : out; }
  return [];
}
function detourSpecsL(D, j, T, xJ){
  const yJ = D.path[j][1], Y = D.Y, R = D.R, dr = Y + 2 - yJ, out = [];
  for (let yF = Y + 4; yF <= D.H - 4; yF += 2) if ((yF - yJ) + (R + 2 - xJ) + (yF - Y - 1) === T) out.push({ m: 0, yF });
  { const a = dr + xJ + R + 7 - T; if (a % 2 === 0 && a / 2 >= 1 && a / 2 < xJ) out.push({ m: 1, x1: a / 2 }); }
  // (m zigzags: T = dr + xJ + (2m - 1) R + 6m + 1 - 2 (x1 + ... + xm), rows down to Y + 4m; a few spreads of the west ends per T)
  for (let m = 3; m <= (CFG.zigMax || 2) && Y + 4 * m <= D.H - 4; m++){ const a = dr + xJ + (2 * m - 1) * R + 6 * m + 1 - T; if (a % 2) continue; const sum = a / 2, hiK = R - 3;
    if (sum < m || sum > (xJ - 1) + (m - 1) * hiK) continue;
    for (let x1 = Math.max(1, sum - (m - 1) * hiK); x1 <= Math.min(xJ - 1, sum - (m - 1)); x1 += Math.max(1, Math.floor(xJ / 4))){ const rest = sum - x1, xs = [x1]; let left = rest;
      for (let k = 1; k < m; k++){ const rem = m - 1 - k, v = Math.max(1, Math.min(hiK, Math.round(left / (rem + 1)))); xs.push(v); left -= v; }
      if (left === 0 && xs.every((v, k) => v >= 1 && v <= (k ? hiK : xJ - 1))) out.push({ m, x1: xs[0], x2: xs[1], xs }); } }
  if (Y + 8 <= D.H - 4){ const a = dr + xJ + 3 * R + 13 - T; if (a % 2 === 0) for (let x1 = 1; x1 < xJ; x1++){ const x2 = a / 2 - x1; if (x2 >= 1 && x2 <= R - 3 && !(CFG.rail && x2 === R - 1 - CFG.rail.G)) out.push({ m: 2, x1, x2 }); } }   // (never down the railway's column)
  return out;
}
const tailSteps = D => 1 + (D.workDoor.x - (D.R + 2)) + 1;          // the detour's end â†’ the road â†’ work's door
const afterSteps = D => 3 + (D.workDoor.x - (D.R + 2)) + 1;         // the bridge edge â†’ over the bridge â†’ work's door

// â”€â”€ the fleet: slots with a boat or not (decaying density, carried debt), the dice â”€â”€
// the fleet's density at slot s: the curve as before (falling from d0 to the floor), held at rampLo for the first 'quiet'
// slots and brought up to it over the next 'ramp' (2026-11-16: not started again after the quiet)
const fleetD = (F, s) => { const q = F.quiet || 0, rp = F.ramp || 0, lo = F.rampLo || 0, c = F.floor + (F.d0 - F.floor) * Math.pow(1 + s / F.tau, -F.alpha);
  return s < q ? lo : s - q < rp ? lo + (c - lo) * Math.pow((s - q + 1) / (rp + 1), 2) : c; };
// (2026-11-16, the user: "lower the fleet yourself each time a person leaves, in the spawn of the boats, gradually")
// Each boat that brings the bridge down (a person crosses) lowers the density of the slots that pass the bridge later than
// viewH seconds after it (beyond the river in view at that moment), from nothing at the edge of the view to the share
// F.drop kept, over F.dropRampT seconds: the first boats that come into view after it look like chance. The drops of
// several crossings multiply. viewH null: no drop (the tutorial)
// rd: the dice's own stream (the k-th boat gets the k-th roll), started again at every try of a day: whatever makes a try
// fail, the dice are never drawn again, so no rule that throws a day away can choose them (2026-11-17)
// maxK: the most halvings (the people who can cross ahead of one: the queue at the start); tArr: where the curve starts
// falling at its full pace (the common boat, 2026-11-17)
// tStart (2026-11-17, the user: "no boat until the marked one: a clean thing"): the fleet's first slot is at tStart and
// holds a boat; no boat before it
// THE TREND's boats (CFG.trend): r the gaps (and the phase of the first boat after the offer), rd the dice, in the order
// the boats pass; from river time 0 (one walking from home to the queue sets off) on. j: the boat's number from the
// offer (0: the first after it), e: its shock (seconds)
// (2026-11-19, the user: "do I no longer reach the marked boat?") THE GAP BY CONSTRUCTION. The marked boat (j = 0) passes
// at tC, as the one before the entrance reaches the queue; the one in the queue waits 2d blocks for it. No boat between
// the offer tO and tC: the gap before the marked boat is the trend's own gap at its place m0 in the trend, m0 the first
// whole number whose shortest gap (a + bÂ·m0 âˆ’ eÂ·b) reaches from epsMin before the offer to tC, so the boat before it is
// at least epsMin before the offer (the bus arrives after it). m: the boat's place in the trend (the gap before it is
// a + bÂ·m + e)
// the S curve's mean gap (seconds) at dt seconds after the marked boat (S: the day's d0, tau, alpha, floor)
// (2026-11-23, the user: after the offer a more linear drop-off, so that staying pays for one or two boats on average and then
// switching is plainly better) the mean gap before boat j: flat at G0 up to the marked boat (j = 0), then G0 + b per boat
// (linear in the boat's number), up to Gmax
// (the Z: flat at G0 up to boat J1 after the marked one, then b more a boat for J boats, then flat at the top)
// the S curve's mean gap (seconds) at dt seconds after the marked boat (S: the day's d0, tau, alpha, floor; flat before it)
// (2026-11-26, the user: "one curve, flat first, then falling as a Pareto") with S.beta the curve has a shoulder: the rate
// floor + (d0 - floor) [1 + ((x + knee tau) / tau)^beta]^(-alpha/beta), x the slots since the offer, divided by its value at the offer
// (so the rate at the offer is d0): flat while x + knee tau is well under tau, then a Pareto of power alpha; beta 1 and knee 0 is the
// curve as before
const trendMean = (S, dt) => { const slotT = CFG.slotSteps * CFG.stepT;
  if (S.beta && dt > 0){ const sh = x => Math.pow(1 + Math.pow((x + (S.knee || 0) * S.tau) / S.tau, S.beta), -S.alpha / S.beta), r = sh(dt / slotT) / sh(0);
    return slotT / (S.floor + (S.d0 - S.floor) * r); }
  return slotT / (dt <= 0 ? S.d0 : S.floor + (S.d0 - S.floor) * Math.pow(1 + dt / slotT / S.tau, -S.alpha)); };
const trendGap = (S, j) => j <= (S.J1 || 0) ? S.G0 : Math.min(S.Gmax, S.G0 + S.b * Math.min(j - (S.J1 || 0), S.J == null ? 1e9 : S.J));
// (2026-11-19, evening) THE S CURVE's boats: forward from the marked boat (tC + 0.05), then backward from it, each gap its
// mean times a log-normal shock; the dice on rd as each boat is made (the same order whatever tC: the boats around the
// marked boat do not depend on the map). j: the boat's number from the marked one; e: the gap's log shock
function makeTrend(r, rd, tO, tC, epsMin, tFromIn, Tov){
  const T = Object.assign({}, CFG.trend, Tov || {});
  const pareto = T.d0 != null, S = pareto ? { d0: T.d0, tau: U(r, T.tau[0], T.tau[1]), alpha: U(r, T.alpha[0], T.alpha[1]), floor: U(r, T.floor[0], T.floor[1]), sigma: T.sigma }
    : { G0: T.G0, b: Array.isArray(T.b) ? U(r, T.b[0], T.b[1]) : T.b, J: T.J, J1: Array.isArray(T.J1) ? I(r, T.J1[0], T.J1[1]) : T.J1, Gmax: T.Gmax, sigma: T.sigma };
  // (2026-11-24) the pace fitted to the day (trendFit in designDay), in place of the one drawn
  if (pareto && T.fit) S.tau = T.fit(S);
  const z = () => { const u1 = Math.max(1e-12, r()), u2 = r(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); };
  const die = () => Array.from({ length: CFG.dice }, () => I(rd, 1, CFG.dieFaces)), tFrom = tFromIn == null ? 0 : tFromIn, t0 = tC + 0.05;
  // (the Pareto: the gap's mean at the time it starts, the fall counted from the offer tO (2026-11-24, the user: "start from the
  // moment the bridge unlocks; before it denser, for the people in the queue we let cross"); the Z: by the boat's number)
  const tFall = tO != null ? tO : t0;
  const gapAt = (jTo, tAt) => { const e = S.sigma * z() - S.sigma * S.sigma / 2; return { g: Math.max(T.minGap, (pareto ? trendMean(S, tAt - tFall) : trendGap(S, jTo)) * Math.exp(e)), e }; };
  const list = []; let t = t0, j = 0, e0 = 0;
  for (let k = 0; k <= T.after; k++){ list.push({ j, t, roll: die(), e: e0 }); const x = gapAt(j + 1, t); t += x.g; e0 = x.e; j++; }
  t = t0; j = 0;
  while (true){ const x = gapAt(0, t0 - 1); list[0].e = x.e; t -= x.g; j--; if (t <= tFrom) break; list.unshift({ j, t, roll: die(), e: 0 }); }
  const boats = list.map((x, k) => ({ k, j: x.j, m: x.j, t: x.t, roll: x.roll, open: x.roll.reduce((s, c) => s + c, 0) >= CFG.diceMin, last: false, e: +x.e.toFixed(3) }));
  boats[boats.length - 1].last = true;
  return { trend: true, S, tMark: t0, tFall, minGap: T.minGap, boats, ghosts: [], tau: null };
}
function makeTrendOld(r, rd, tO, tC, epsMin, tFromIn, Tov){
  // (2026-11-19, the user: "the deviations not random enough") where the trend is above minGap the shock is |e| < eÂ·b
  // (each gap longer than the one before); where it would fall below, the gaps are minGap plus a shock of up to preNoise
  // (flat there: no order to keep), so the boats before the marked one do not come like clockwork. One draw per gap
  // (Tov: the day's own values, e.g. its starting gap a)
  // (2026-11-19, the user, later: "the random deviations must be percentages") each gap is the trend's times (1 + eÂ·u),
  // u drawn evenly in [âˆ’1, 1]: a shock of at most e of the gap itself. Backwards from the marked boat (where the people
  // reach the bridge, the day's starting density a) the trend goes on shrinking, down to minGap: denser before
  const T = Object.assign({}, CFG.trend, Tov || {}), a = T.a, b = T.b, eM = T.e * b, gapTo = m => Math.max(T.minGap, a + b * m) * (1 + T.e * U(r, -1, 1)), list = [];
  // (2026-11-19, the user: "the gap is the problem; take it out, but keep the synchronisation") T.gap false: the marked
  // boat (j = 0) still passes at tC, as the one before the entrance reaches the queue; the trend counted from it, its
  // boats before it as they come, also between the offer and tC (no gap: the one in the queue may see them, and on rare
  // days cross before the other arrives)
  const m0 = T.gap ? Math.max(0, Math.ceil((tC - tO + epsMin + eM - a) / b - 1e-9)) : 0;
  // (2026-11-19) the dice drawn as each boat is made, from the marked boat outwards (forward, then backward): the boats
  // near the marked boat have the same gaps and dice whatever the map (the length of the walk only cuts the earliest).
  // tFrom: where the boats stop going back (river time 0; far back when the boats are made before the map)
  const die = () => Array.from({ length: CFG.dice }, () => I(rd, 1, CFG.dieFaces)), tFrom = tFromIn == null ? 0 : tFromIn;
  let t = tC + 0.05, m = m0; const t0 = t;
  for (let k = 0; k <= T.after; k++){ list.push({ m, t, roll: die() }); m++; t += gapTo(m); }
  t = t0; m = m0;
  while (true){ const g = gapTo(m); t -= g; m--; if (t <= tFrom) break; list.unshift({ m, t, roll: die() }); }
  const boats = list.map((x, k) => ({ k, j: x.m - m0, m: x.m, t: x.t, roll: x.roll, open: x.roll.reduce((s, c) => s + c, 0) >= CFG.diceMin, last: false }));
  boats.forEach((x, k) => { x.e = k ? +((x.t - boats[k - 1].t) - Math.max(T.minGap, a + b * x.m)).toFixed(3) : 0; });
  boats[boats.length - 1].last = true;
  return { trend: true, a, b, eM, m0, minGap: T.minGap, boats, ghosts: [], tau: null };
}
// tauFn (2026-11-19, the user): the day's pace of the fall, set from the map and the curve's other draws alone (the draw
// of tau is still made, so the stream is the same)
function makeFleet(r, quiet, viewH, tArr, rd, maxK, tStart, tauFn){
  rd = rd || r;
  const F = CFG.fleet, J = I(r, F.slots[0], F.slots[1]), d0 = U(r, F.d0[0], F.d0[1]), tau0 = U(r, F.tau[0], F.tau[1]), alpha = U(r, F.alpha[0], F.alpha[1]), floor0 = U(r, F.floor[0], F.floor[1]), kd = U(r, F.debtK[0], F.debtK[1]);
  const fit = tauFn ? tauFn({ d0, alpha, floor: floor0, tau: tau0 }) : null, tau = fit ? fit.tau : tau0, floor = fit && fit.floor != null ? fit.floor : floor0;
  const ramp = F.ramp ? I(r, F.ramp[0], F.ramp[1]) : 0, rampLo = F.rampLo || 0; quiet = quiet || 0; const G = { d0, tau, alpha, floor, ramp, rampLo, quiet };
  const slotT = CFG.slotSteps * CFG.stepT, phase0 = U(r, 0.3, 0.9) * slotT, phase = tStart != null ? tStart : phase0, ds = [], boats = [], downs = []; let debt = 0;
  // THE ELASTIC (2026-11-16, the user: "bring that falloff forward when a person crosses earlier than expected: think of
  // an elastic"). The curve is the same; it is read at slot s + a lead. The k-th boat that brings the bridge down is
  // expected at the slot where the curve's expected openings reach k (exp[k]); if it comes at an earlier slot s, the lead
  // becomes exp[k] âˆ’ s (never less than it was): from there on the curve stands where it would have stood had that
  // person crossed when expected. (2026-11-16, the user: "also on the boats in view: you know a priori at which boat the
  // person in front crosses") The lead comes in from the crossing itself, in view or not, gradually (over dropRampT
  // seconds), so that one cannot tell which person brought it. Later than expected: nothing.
  // FROM ONE'S ARRIVAL (2026-11-16, the user: "the same to rebalance that, when the detour comes on the way, one has some
  // steps more to the bridge"): until one would reach the queue walking straight from home (tArr) the curve runs slower
  // (walkPace of its pace), then at its pace: the dense part of the fleet is not all spent while one is still walking.
  // The same for every version of the day (the same walk). (Held at its start until then, the first try: a train of boats,
  // then a steep fall)
  const sA = F.fromArrival && tArr != null ? Math.max(0, Math.floor((tArr - phase) / slotT)) : 0, wp = F.walkPace == null ? 1 : F.walkPace, cs = s => s < sA ? s * wp : sA * wp + (s - sA);
  const elastic = !!F.elastic && viewH != null, pSix = pDie(), exp = [0]; if (elastic){ let c = 0; for (let s = 0; s < J; s++){ c += fleetD(G, cs(s)) * pSix; while (c >= exp.length) exp.push(s); } }
  const eR = F.elasticRampT == null ? F.dropRampT : F.elasticRampT, pulls = [], leadAt = ts => { let a = 0; for (const p of pulls) a += (p.to - a) * (eR > 0 ? Math.min(1, Math.max(0, (ts - p.t) / eR)) : ts > p.t ? 1 : 0); return a; };
  const keep = F.drop == null || F.drop >= 1 || viewH == null ? null : F.drop, cut = ts => { let m = 1; for (const t of downs) m *= 1 - (1 - keep) * Math.min(1, Math.max(0, (ts - t - viewH) / F.dropRampT)); return m; };
  // THE DROP AT EACH CROSSING (2026-11-17, the user: "after each person who crosses the thinning gets stronger, halved;
  // shared between that person and the next, on top of the falloff already there; at once, not later"). Each person who
  // crosses (a 6) multiplies the density of every later slot by F.halve, half of it (the square root) at their own crossing
  // and half at the next person's: the first crossing âˆšhalve, every later one halve. From the slot right after the
  // crossing: the boats already on screen then are thinned too. A person crossing early brings the drop early.
  // (2026-11-17, the user, last: "the halving is the goal, the elastic is how it is smoothed") After k crossings the
  // density is the curve times halve^k, reached smoothly: at the k-th crossing it drops at once by half of its own step
  // (halve^(kâˆ’Â½)), then keeps falling to halve^k over the slots in which the next person is expected (at the density
  // then); if the next person crosses before, the rest of the step comes at once with them (and half of theirs).
  let cm = 1, kC = 0, sC = 0, gap = 1; const cms = [], H = F.halve != null && F.halve < 1 && viewH != null ? F.halve : null;
  const mAt = s => H == null || !kC ? 1 : Math.pow(H, kC - 0.5 + 0.5 * Math.min(1, (s - sC) / gap));
  const trig = (s, ts) => { kC++; sC = s; const dn = fleetD(G, cs(s + 1)) * Math.pow(H, kC - 0.5) * pSix; gap = Math.max(1, Math.round(1 / Math.max(1e-3, dn))); cms.push({ t: ts, m: Math.pow(H, kC - 0.5) }); };
  // (2026-11-17, the user: "try solution 4") halveOn 'expected': the halving comes when the curve expects the next
  // person to cross (its expected sixes, halving included, reach the next whole number), not when a 6 is rolled: the
  // fleet no longer depends on the dice, so drawing a day again can never pick its dice. 'actual': at each 6 rolled
  const byExp = F.halveOn === 'expected'; let cExp = 0;
  // THE RIVER IS NEVER EMPTY (2026-11-17, the user): a slot holds a boat whenever the last boat would otherwise be the
  // only one on the river (no boat for the seconds the river shows). By time alone, never by the dice
  let lastBoatT = phase - slotT; const full = s => viewH != null && phase + s * slotT - lastBoatT >= viewH - slotT;
  for (let s = 0; s < J; s++){ const ts = phase + s * slotT; cm = mAt(s);
    // (2026-11-17: never above 0.97 â€” above 1 the debt grew instead of evening out, and filled every slot)
    const d = s === J - 1 ? 1 : Math.min(0.97, (F.boost || 1) * fleetD(G, cs(s) + (elastic ? leadAt(ts) : 0)) * (keep == null ? 1 : cut(ts)) * cm);
    // (2026-11-17: at most one halving per person who can cross: the fleet kept halving all day with nobody left to cross)
    // (2026-11-17, the user: "the halving counter starts when the first boat comes") counted from the common boat (sA) on
    if (H != null && byExp && s < J - 1 && s >= (F.halveFrom === 'common' ? sA : 0) && (maxK == null || kC < maxK)){ cExp += Math.min(0.97, d) * pSix; if (cExp >= kC + 1) trig(s, ts); }
    const top = s >= quiet + ramp, draw = s < quiet && !rampLo ? (r(), false) : r() < Math.min(0.97, Math.max(top ? 0.02 : 0, d + (top ? kd * debt : 0))), o = s === J - 1 || draw || full(s) || (tStart != null && s === 0);
    if (o) lastBoatT = ts;
    ds.push(d); if (top) debt += d - (o ? 1 : 0);   // (the debt counts from the top of the rise)
    if (o){ const roll = Array.from({ length: CFG.dice }, () => I(rd, 1, CFG.dieFaces)), open = roll.reduce((a, b) => a + b, 0) >= CFG.diceMin; boats.push({ k: boats.length, slot: s, t: ts, roll, open, last: false }); if (open){ downs.push(ts);
        if (H != null && !byExp && (maxK == null || kC < maxK)) trig(s, ts);
        if (elastic && downs.length < exp.length){ const to = exp[downs.length] - s, was = pulls.length ? pulls[pulls.length - 1].to : 0; if (to > was) pulls.push({ t: ts, to }); } } } }
  const b = boats[boats.length - 1]; b.last = true;
  // AFTER THE LAST BOAT (2026-11-17, the user: "show more boats after the last; nobody knows it is the last"). The
  // bridge stays down after the last boat (the day's end), but the river goes on: boats keep coming, at the density the
  // fleet had reached and never leaving the river empty, each with its die; they are on screen and in the expectations
  // (beliefAt counts every boat on screen), and nothing marks the last one. ghosts: added to D.boats by designDay
  const ghosts = []; if (viewH != null){ const dEnd = fleetD(G, cs(J - 1)) * cm;
    for (let s = J; s < J + CFG.fleetAfter; s++){ const ts = phase + s * slotT, o = r() < Math.min(0.97, dEnd) || full(s); if (!o) continue; lastBoatT = ts;
      const roll = Array.from({ length: CFG.dice }, () => I(rd, 1, CFG.dieFaces)); ghosts.push({ slot: s, t: ts, roll, open: roll.reduce((a, c) => a + c, 0) >= CFG.diceMin, last: false, after: true }); } }
  return { J, d0, tau, alpha, floor, kd, ramp, rampLo, quiet, ds, boats, slotT, sA, pulls, wp, phase, rampT: eR, cms, ghosts };
}

// â”€â”€ the cost of staying, as WT_S stayCost: st = the boats ahead {cost: blocks of waiting to it, h: its chance of
// bringing the bridge down, last: the fleet's last boat (the bridge stays down: everyone crosses)}; need = the openings
// one needs (people in front + 1); W = the blocks still to walk to the queue (0: one is in it).
// Minimising E[g(total)], g(c) = c^k (ln c at k = 0). Before each boat one may switch (walk back to where one stood at
// the offer, then the detour: g(spent + walked on + A)), or wait for it standing still, or wait for it walking on. When
// the bridge comes down the first in line crosses: oneself if nobody is in front AND one has reached the bridge (ends at
// g(spent + after)); if one is not there yet the opening is lost. Staying = waiting at least for the next boat.
function stayPlan(st, A, k, after, need, W){
  need = need || 1; W = W || 0;
  const geo = k < 1e-9, g = c => geo ? Math.log(Math.max(1, c)) : Math.pow(Math.max(1, c), k), n = st.length, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + st[i].cost);
  const mk = fn => Array.from({ length: need + 1 }, (_, q) => Array.from({ length: W + 1 }, (_, w) => fn(q, w)));
  let V = mk((q, w) => g(cum[n] + (W - w) + A)); const S = new Array(n), act = new Array(n);
  for (let i = n - 1; i >= 0; i--){ const b = st[i], can = Math.floor(b.cost + 1e-9);
    const out = (q, w2) => { const six = b.last ? g(cum[i + 1] + w2 + after) : q === 1 ? (w2 === 0 ? g(cum[i + 1] + after) : V[1][w2]) : V[q - 1][w2];
      return b.h * six + (1 - b.h) * V[q][w2]; };
    const Si = mk(() => 0), Ai = mk(() => 0);
    const Vn = mk((q, w) => { if (!q) return 0; const stand = out(q, w), walk = w ? out(q, Math.max(0, w - can)) : Infinity;
      Si[q][w] = Math.min(stand, walk); Ai[q][w] = walk < stand ? 1 : 0; return Math.min(g(cum[i] + (W - w) + A), Si[q][w]); });
    S[i] = Si; act[i] = Ai; V = Vn; }
  return { g, cum, S, act, stay: geo ? Math.exp(S[0][need][W]) : Math.pow(S[0][need][W], 1 / k) };
}
// the same as stayPlan(...).stay, with the same operations in the same order (so the same numbers to the last bit), without
// keeping the plan: flat arrays instead of nested ones. altFixed calls it some 46 times per price and the design draws many
// days before one fits: this made a day take up to 20 s to design in the browser
function stayCost(st, A, k, after, need, W){
  need = need || 1; W = W || 0;
  const geo = k < 1e-9, g = c => geo ? Math.log(Math.max(1, c)) : Math.pow(Math.max(1, c), k), n = st.length, cum = [0], C = W + 1;
  for (let i = 0; i < n; i++) cum.push(cum[i] + st[i].cost);
  let V = new Float64Array((need + 1) * C), Vn = new Float64Array((need + 1) * C), s0 = 0;
  for (let q = 0; q <= need; q++) for (let w = 0; w <= W; w++) V[q * C + w] = g(cum[n] + (W - w) + A);
  for (let i = n - 1; i >= 0; i--){ const b = st[i], can = Math.floor(b.cost + 1e-9);
    const out = (q, w2) => { const six = b.last ? g(cum[i + 1] + w2 + after) : q === 1 ? (w2 === 0 ? g(cum[i + 1] + after) : V[C + w2]) : V[(q - 1) * C + w2];
      return b.h * six + (1 - b.h) * V[q * C + w2]; };
    for (let q = 0; q <= need; q++) for (let w = 0; w <= W; w++){
      if (!q){ Vn[w] = 0; continue; }
      const stand = out(q, w), walk = w ? out(q, Math.max(0, w - can)) : Infinity, si = Math.min(stand, walk);
      if (i === 0 && q === need && w === W) s0 = si;
      Vn[q * C + w] = Math.min(g(cum[i] + (W - w) + A), si); }
    const tmp = V; V = Vn; Vn = tmp; }
  return geo ? Math.exp(s0) : Math.pow(s0, 1 / k);
}
// â”€â”€ WHAT ONE KNOWS OF THE BOATS (2026-11-15, the user: "for our people the sequence must be, to all effects, infinite").
// Nothing tells how many boats are left. One sees the boats on the river, from the sea to the bridge: those coming in the
// next viewH seconds (riverView). Beyond them each slot of the fleet's curve may bring a boat (its chance on the curve
// times the chance of a 6), forever: the curve goes on at its floor, and there is no last boat that brings the bridge down
// for good (the fleet does end, far beyond what anyone waits; nobody is told). beliefAt(D, t): the boats ahead as known
// at river time t, for the prices: the real boats in view, then one 'virtual boat' per slot for CFG.beliefSlots slots.
function riverView(seed, R, Yf, wantHT){   // seconds of river in view at the bridge (scenery's river, the same draws)
  const r = rngOf(seed ^ 0x9e3779b9), W = CFG.W, H = CFG.H, xR = R + 1, n = I(r, CFG.riverRuns[0], CFG.riverRuns[1]), st0 = r() < 0.5, top = 1, bot = H - 1, yM = I(r, 6, H - 7);
  // (2026-11-23) the harbour is always on the detour's side, so that the iron bridge there is after the drawbridge: wantHT, the harbour at the top
  const startTop = CFG.train ? (!wantHT) !== (n % 2 === 1) : st0;
  const cols = Array.from({ length: n }, (_, i) => W - 6 - CFG.riverGap * i), pts = [[W + 3, yM], [cols[0], yM]]; let atTop = startTop;
  for (let i = 0; i < n; i++){ pts.push([cols[i], atTop ? bot : top]); atTop = !atTop; if (i < n - 1) pts.push([cols[i + 1], atTop ? top : bot]); }
  pts.push([xR, atTop ? top : bot]); const harbourTop = !atTop; pts.push([xR, harbourTop ? 1.5 : H - 1.5]);
  let s = 0; for (let i = 1; i < pts.length - 1; i++) s += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
  return (s + Math.abs((Yf + 0.5) - pts[pts.length - 2][1]) + 1) / (CFG.riverPerSlot / (CFG.slotSteps * CFG.stepT));
}
// the boats ahead as one can know them at river time t: those in view (their times shown, each a fair die), then, beyond
// the view, slots that hold a boat at the rate seen so far in the day (2026-11-16, the user: "the expectations are always
// based on what people see on the screen"; until then the fleet's own curve, which nobody is shown). trueCurve: the
// fleet's curve beyond the view instead (times f, the hidden thinning; used only to set that thinning)
// the fleet's curve at slot s as the design knows it at river time t: the curve read at its own pace (slower while one
// walks), brought forward by the elastic for the people who have crossed by t (not by those still to cross: they depend
// on dice not yet rolled)
function curveAt(F, s, t){
  if (F.sA == null) return fleetD(F, s);
  const ts = F.phase + s * F.slotT, cs = s < F.sA ? s * F.wp : F.sA * F.wp + (s - F.sA); let a = 0;
  for (const p of F.pulls || []) if (p.t <= t) a += (p.to - a) * (F.rampT > 0 ? Math.min(1, Math.max(0, (ts - p.t) / F.rampT)) : ts > p.t ? 1 : 0);
  let m = 1; for (const c of F.cms || []) if (c.t <= t) m = c.m;   // the drops of the people who have crossed by t
  return fleetD(F, cs + a) * m;
}
// ONE EXPECTATION (2026-11-17, the user, last): the participant's, for the price and for the analysis and the lab alike:
// the boats on screen, then boats at the rate seen so far that day (the default below). trueCurve (the fleet's curve as
// the design knows it, curveAt) and expectAt (the first boats on screen only) were tried the same day and are not used
function beliefAt(D, t, trueCurve, f){
  const F = D.fleet, sT = CFG.stepT, slotT = CFG.slotSteps * sT, P = pDie(), out = []; let prev = t;
  // (2026-11-24, the queue design, for now: complete information) the true times of all the boats to come, each a fair die
  // (THE SIGNAL: a boat that has not yet reached the traffic light is counted at its timetable plus its mean hold, b.exp; one at
  // the light, whose red shows how long, or past it, at its true time)
  if (F && F.full){ const rel = CFG.queueDesign && CFG.queueDesign.signal ? CFG.queueDesign.signal.dist / boatSpeed : 0;
    // (2026-11-26, THE PORT: a boat still in the port counted at its timetable, one that has left it at its true time)
    const pt = D.portTravel != null ? D.portTravel : null;
    for (const b of D.boats) if (b.t > t){ const tb = b.exp == null ? b.t : pt != null ? (t >= b.t - pt ? b.t : b.exp) : t < b.sch - rel ? b.exp : b.t, tx = Math.max(prev + 0.01, tb); out.push({ cost: (tx - prev) / sT, h: b.last ? 1 : P, last: b.last }); prev = tx; } return out; }
  // (2026-11-19, THE TREND) the boats in view as they are, then the trend's mean gaps from the last boat known (in view,
  // or the last passed), beyond the view
  if (F && F.trend && D.viewH != null){ const tEnd = t + D.viewH; let jl = null, tl = null;
    for (const b of D.boats){ if (b.t <= tEnd){ jl = b.m; tl = b.t; } if (b.t > t && b.t <= tEnd){ out.push({ cost: (b.t - prev) / sT, h: P, last: false }); prev = b.t; } }
    if (jl == null){ jl = D.boats[0].m - 1; tl = t; }
    // (2026-11-23, the user: persons in front are needed; "a Z: flat, a kink, a steep fall") beyond the screen one expects what the last
    // boats on screen show: their mean gap goes on (CFG.trend.lastN of them), so that the kink of the fall, once it comes into view,
    // raises the expected wait at once, and until it does the wait looks short. (No hidden thinning: what is on screen is real.)
    const K = CFG.trend && CFG.trend.lastN && !F.board && !(F.S && F.S.d0 != null) ? CFG.trend.lastN : 0, vis = out.slice(-K).map(e => e.cost * sT), gBar = K && vis.length ? vis.reduce((s, x) => s + x, 0) / vis.length : null;
    for (let i = 1; out.length < CFG.beliefSlots + 40 && i < 400; i++){ tl += gBar != null ? gBar : F.S && F.S.d0 != null ? trendMean(F.S, tl - (F.tFall != null ? F.tFall : F.tMark)) : F.S ? trendGap(F.S, jl + i) : Math.max(F.minGap, F.a + F.b * (jl + i)); if (tl <= tEnd) continue; out.push({ cost: (tl - prev) / sT, h: P, last: false }); prev = tl; }
    return out; }
  if (!F || F.tau == null || D.viewH == null){ for (const b of D.boats) if (b.t > t){ out.push({ cost: (b.t - prev) / sT, h: b.last ? 1 : P, last: b.last }); prev = b.t; } return out; }   // (the tutorial)
  const tEnd = t + D.viewH; let seen = 0;
  for (const b of D.boats){ if (b.t <= tEnd) seen++; if (b.t > t && b.t <= tEnd){ out.push({ cost: (b.t - prev) / sT, h: P, last: false }); prev = b.t; } }
  const t0 = D.boats[0].t - D.boats[0].slot * slotT, s0 = Math.max(0, Math.floor((tEnd - t0) / slotT) + 1), rate = Math.min(0.97, seen / Math.max(1, s0));
  for (let s = s0; s < s0 + CFG.beliefSlots; s++){ const ts = t0 + s * slotT, d = Math.min(0.97, (trueCurve ? curveAt(F, s, t) : rate) * (f == null ? 1 : f));
    out.push({ cost: (ts - prev) / sT, h: d * P, last: false }); prev = ts; }
  return out;
}
// (2026-11-24, THE BOARD) the boats expected beyond those in view at river time t, as the expectations count them: the
// seconds from t to each of the next k, at the trend's mean gaps from the last boat in view (null: not the queue design)
function boardAt(D, t, k){
  const F = D.fleet; if (!F || !F.board || D.viewH == null) return null;
  const tEnd = t + D.viewH; let jl = null, tl = null;
  for (const b of D.boats){ if (b.t <= tEnd){ jl = b.m; tl = b.t; } else break; }
  if (jl == null){ jl = D.boats[0].m - 1; tl = t; }
  const out = []; for (let i = 1; out.length < (k || 5) && i < 400; i++){ tl += F.S.d0 != null ? trendMean(F.S, tl - F.tFall) : trendGap(F.S, jl + i); if (tl > tEnd) out.push(tl - t); }
  return out;
}
// the expectations: only the next CFG.expectBoats boats in view (each a fair die); after the last of them, one switches
const inViewAt = (D, t) => D.boats.filter(b => b.t > t && b.t <= t + D.viewH).length;
const expectAt = (D, t) => { const st = beliefAt(D, t, true); return D.viewH == null || !D.fleet || D.fleet.tau == null ? st : st.slice(0, Math.min(CFG.expectBoats, inViewAt(D, t))); };

// â”€â”€ THE BUS ON THE DETOUR (2026-11-15, the user: "it simply neutralises the effect of one person more"). It is not there
// when the detour opens. When a person in front crosses after that, staying gets cheaper; a bus then appears just past the
// gate (or goes further) and rides one along the detour so that the detour gets cheaper by just as much: right after that
// roll, the detour stands against staying (playing best) exactly as it would have if nobody had crossed. What the boats
// that leave the bridge up do in the meantime is left as it is. A block ridden costs 1/8 of a block walked (BUS_GAIN
// saved). The prices take it into account (neutralPrice): whoever stays knows it.
const BUS_GAIN = 1 - CFG.busTicks * 0.025 / CFG.stepT;   // blocks saved per block ridden
const gOf = k => k < 1e-9 ? (c => Math.log(Math.max(1, c))) : (c => Math.pow(Math.max(1, c), k));
// Levels q = openings still needed (people in front + 1). V_q(s, w, a): the value before boat s, w blocks still to walk to
// the queue, the detour at a blocks (from where one stood at the offer), on a grid of a; S_q the same without switching at
// s. A person crossing at boat s moves level q to qâˆ’1 with the detour at aâ€²: aâ€² âˆ’ S_{qâˆ’1}(s+1, aâ€²) = a âˆ’ S_q(s+1, a)
// (valuation k = 1, blocks; the other valuations price the same mechanism). Returns, for each valuation in ks, the price at
// the offer (the detour at which switching now = staying), the fair value of every level at the offer (Fs[q]), stay(a)
// for the level 'need' and stayL[q](a) for every level: the value of staying, playing best, at the offer (k = 1).
function neutralPrice(st, after, need, W, ks){
  const n = st.length, cum = [0], C = W + 1, J = CFG.gridN, a0 = 1, da = CFG.gridStep, aOf = j => a0 + j * da;
  for (let i = 0; i < n; i++) cum.push(cum[i] + st[i].cost);
  const wOf = s => Math.max(0, W - Math.floor(cum[s] + 1e-9)), at = (s, w, j) => (s * C + w) * J + j;
  const look = (V, s, w, a) => { let x = (a - a0) / da; if (x <= 0) return V[at(s, w, 0)]; if (x >= J - 1) return V[at(s, w, J - 1)]; const j = Math.floor(x), f = x - j; return V[at(s, w, j)] * (1 - f) + V[at(s, w, j + 1)] * f; };
  const level = (q, g, Vp, Sp, Am_in) => {
    const V = new Float64Array((n + 1) * C * J), S = new Float64Array((n + 1) * C * J), F = new Float64Array(n + 1), S0 = new Float64Array(J);
    const Am = q >= 2 && !Am_in ? new Float64Array(n * C * J) : null;
    for (let w = 0; w < C; w++) for (let j = 0; j < J; j++) V[at(n, w, j)] = S[at(n, w, j)] = g(cum[n] + (W - w) + aOf(j));
    F[n] = aOf(J - 1);
    for (let s = n - 1; s >= 0; s--){ const b = st[s], can = Math.floor(b.cost + 1e-9), w0 = wOf(s);
      if (Am) for (let w2 = 0; w2 < C; w2++) for (let j = 0; j < J; j++){   // where a crossing at boat s leaves the detour
        const a = aOf(j), G = a - S[at(s + 1, w2, j)]; let lo = a0, hi = a;
        if (lo - look(Sp, s + 1, w2, lo) >= G) hi = lo; else for (let it = 0; it < 22; it++){ const m = (lo + hi) / 2; if (m - look(Sp, s + 1, w2, m) < G) lo = m; else hi = m; }
        Am[at(s, w2, j)] = hi; }
      const A2 = Am || Am_in;
      let jRoot = -1, prevDiff = null;
      for (let w = 0; w < C; w++){ const wW = w ? Math.max(0, w - can) : 0;
        for (let j = 0; j < J; j++){ const a = aOf(j);
          const out = w2 => { const six = b.last ? g(cum[s + 1] + w2 + after) : q === 1 ? (w2 === 0 ? g(cum[s + 1] + after) : V[at(s + 1, w2, j)]) : look(Vp, s + 1, w2, A2[at(s, w2, j)]);
            return b.h * six + (1 - b.h) * V[at(s + 1, w2, j)]; };
          const stand = out(w), si = w ? Math.min(stand, out(wW)) : stand, sw = g(cum[s] + (W - w) + a);
          S[at(s, w, j)] = si; V[at(s, w, j)] = Math.min(sw, si);
          if (w === w0){ if (s === 0) S0[j] = si; const diff = si - sw; if (jRoot < 0 && prevDiff != null && prevDiff > 0 && diff <= 0) jRoot = j - 1 + prevDiff / (prevDiff - diff); prevDiff = diff; } } }
      F[s] = jRoot < 0 ? (prevDiff > 0 ? aOf(J - 1) : a0) : aOf(0) + jRoot * da; }
    return { V, S, F, S0, Am: Am || Am_in }; };
  // k = 1 first: it sets where each crossing leaves the detour; the other valuations price the same mechanism
  const g1 = gOf(1), L1 = []; for (let q = 1; q <= need; q++) L1[q] = level(q, g1, q > 1 ? L1[q - 1].V : null, q > 1 ? L1[q - 1].S : null, null);
  const price = {}, Fs = []; for (let q = 1; q <= need; q++) Fs[q] = L1[q].F[0];
  for (const k of ks){ if (Math.abs(k - 1) < 1e-9){ price[k] = Fs[need]; continue; }
    const g = gOf(k); let Lp = null; for (let q = 1; q <= need; q++) Lp = level(q, g, Lp ? Lp.V : null, null, q > 1 ? L1[q].Am : null); price[k] = Lp.F[0]; }
  const interp = S0 => a => { const x = Math.max(0, Math.min(J - 1, (a - a0) / da)), j = Math.min(J - 2, Math.floor(x)), f = x - j; return S0[j] * (1 - f) + S0[j + 1] * f; };
  const stayL = []; for (let q = 1; q <= need; q++) stayL[q] = interp(L1[q].S0);
  return { price, Fs, stay: stayL[need], stayL };
}
// FROM ONE'S ARRIVAL AT THE BRIDGE (2026-11-17, the user: "computed from the moment you would reach the bridge, counting
// the walk to it"). At river time t, W blocks still to walk and q people ahead: the expectation is taken at the moment one
// would reach the queue walking straight (t + W blocks), with the people ahead then and what one sees then; the walk is
// added, and switching from the bridge costs the walk back as well. Both versions of a day reach the bridge at the same
// moment: the same expectation from there.
// (2026-11-17, the user: "the expectation uses the strategy stay for the next, then switch, over all the boats in view")
// CFG.expectVisible: only the boats on screen at t (each a one-in-six chance), counted from one's arrival; after the last
// of them, one switches: no boat beyond the screen is imagined
// THE EXPECTATION (2026-11-18, the user: "always: see the next boat, then switch or not"). One strategy: before each boat
// one may switch, or wait for it; the expected effort is that of playing best. What is counted as the boats ahead:
//   'trend'   (the default, the price) the boats on screen, then boats at the rate seen so far that day
//   'visible' the boats on screen only; after the last of them one switches
//   'n'       the next n boats only (expectN); after the n-th one switches
// expectMode: set by the lab for its table only (prospect); the design always uses CFG.expectMode
let expectMode = null, expectN = 1;
// (2026-11-18) tSeen: when what one knows was seen; the offer at the entrance uses what is seen at the offers before and
// past it, so the three expect the same boats
// (2026-11-23, the world stands still for fz of one's moves after the offer: of the W blocks to walk, fz pass no river time)
// tMk (the train bridge's design): the river time of the marked boat: one is counted as arriving at it, the walk W (the
// blocks really walked to the queue) and the rest of the moves to it (the freeze, the persons in front taking the 6s)
// as waiting, wx
function atArrival(D, t, q, W, tSeen, fz, tMk){ if (tSeen == null) tSeen = t; const mkT = tMk != null, wx = mkT ? Math.max(0, Math.round((fz || 0) + (tMk - t) / CFG.stepT) - W) : Math.max(0, (fz || 0) - W), tA = mkT ? Math.max(tMk, t + Math.max(0, W - (fz || 0)) * CFG.stepT) : t + Math.max(0, W - (fz || 0)) * CFG.stepT, gone = queueAt(D, t) - queueAt(D, tA), qA = Math.max(0, q - Math.max(0, gone));
  const mode = expectMode || CFG.expectMode || 'trend';
  if (mode !== 'trend' && D.viewH != null && D.fleet && D.fleet.tau != null){ const P = pDie(), st = []; let prev = tA;
    const cap = mode === 'n' ? expectN : 1e9;
    for (const b of D.boats) if (b.t > tA && (mode === 'n' || b.t <= tSeen + D.viewH) && st.length < cap){ st.push({ cost: (b.t - prev) / CFG.stepT, h: P, last: false }); prev = b.t; }
    return { st, q: qA, wx }; }
  // (2026-11-18) what one sees at t (the offer), counted from one's arrival tA: the same for every version offered at t
  { const all = beliefAt(D, tSeen), sT = CFG.stepT, st = []; let abs = tSeen, prevKept = tA;
    for (const e of all){ abs += e.cost * sT; if (abs <= tA + 1e-9) continue; st.push(Object.assign({}, e, { cost: (abs - prevKept) / sT })); prevKept = abs; }
    return { st, q: qA, wx }; } }
// staying = the walk + the expectation from the bridge, where the detour weighs what it would still cost on top of the
// walk already done (A âˆ’ W): the fair detour is then the walk plus the fair detour at the bridge
// (2026-11-18) from the bridge the detour costs A + W: back the W blocks just walked, then the detour as from here
// (was A âˆ’ W, wrong: switching from the bridge looked cheaper than switching now, and the versions differed)
// (2026-11-23) Wb: the walk back from where one waits at the bridge to the entrance, when it is not the walk W just walked
// (the train bridge: the tail of the queue has moved on, and part of the moves to the marked boat are waiting, not walking)
const stayArr = (a, A, k, after, W, Wb) => { const S = Wb == null ? W : Wb; return a.st.length ? (a.wx || 0) + W + stayCost(a.st, Math.max(1, A + S), k, after, a.q + 1, 0) : (a.wx || 0) + W + Math.max(1, A + S); };   // (no boat counted: one switches on arriving)
function altArr(a, k, after, W, Wb){ let lo = 1, hi = 900; for (let i = 0; i < 26; i++){ const m = (lo + hi) / 2; if (stayArr(a, m, k, after, W, Wb) > m) lo = m; else hi = m; } return (lo + hi) / 2; }
function factsArr(a, A, after, W, Wb){ if (!a.st.length) return { never_switch: NaN, bridge_sooner: 0, wait_boats_best: 0 };
  const f = stayFacts(a.st, Math.max(1, A + (Wb == null ? W : Wb)), after, a.q + 1, 0); return Object.assign({}, f, { never_switch: f.never_switch + W + (a.wx || 0) }); }
// (2026-11-27, the user: "at the offer, from every place, how far one can go and still take the next boat one could take") THE
// PRICE WITH ONE'S PLACE: one stands in the line until the detour opens; from then on one may leave it, walk back towards the
// detour's entrance (bW blocks behind one's place) and come back. The people in front cross at their 6s wherever one is; one's
// own 6 is taken only at the bridge, else it is missed. Time passes the same walking or waiting. Backward induction over the
// boats, one's distance from the bridge x (from the people in front, q − 1, to the entrance, X = need − 1 + bW) and q: between
// two boats one moves at most the whole blocks of time between them. The detour taken from x costs the walk to the entrance,
// X − x, and the road from it, A − bW: from one's place at the offer, A. Returns the expected g-cost of the best play other than
// heading for the detour at once
function stayCostPos(st, A, k, after, need, bW){
  need = need || 1; const geo = k < 1e-9, lin = Math.abs(k - 1) < 1e-12, g = lin ? c => c : c => geo ? Math.log(Math.max(1, c)) : Math.pow(Math.max(1, c), k), n = st.length, X = need - 1 + bW, C = X + 1, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i] + st[i].cost);
  let V = new Float64Array((need + 1) * C), Vn = new Float64Array((need + 1) * C); const out = new Float64Array(C), dq = new Int32Array(C); let s0 = 0;
  for (let q = 1; q <= need; q++) for (let x = 0; x <= X; x++) V[q * C + x] = g(cum[n] + (X - x) + A - bW);
  for (let i = n - 1; i >= 0; i--){ const b = st[i], can = Math.floor(cum[i + 1] + 1e-9) - Math.floor(cum[i] + 1e-9);
    // (before the first boat only one's place at the offer is needed)
    for (let q = i === 0 ? need : 1; q <= need; q++){ const lo = q - 1;
      for (let y = lo; y <= X; y++){ const six = b.last ? g(cum[i + 1] + y + after) : q === 1 ? (y === 0 ? g(cum[i + 1] + after) : V[C + y]) : V[(q - 1) * C + y];
        out[y] = b.h * six + (1 - b.h) * V[q * C + y]; }
      // the least of out over [x − can, x + can] for every x, by a sliding window (a deque of places)
      let h = 0, t = 0, nx = lo;
      for (let x = lo; x <= X; x++){ const hiY = Math.min(X, x + can);
        while (nx <= hiY){ while (t > h && out[dq[t - 1]] >= out[nx]) t--; dq[t++] = nx; nx++; }
        while (dq[h] < x - can) h++;
        const si = out[dq[h]];
        if (i === 0 && q === need && x === need - 1) s0 = si;
        Vn[q * C + x] = Math.min(g(cum[i] + (X - x) + A - bW), si); } }
    const tmp = V; V = Vn; Vn = tmp; }
  return geo ? Math.exp(s0) : Math.pow(s0, 1 / k);
}
// (2026-11-27, the user: "the same table, with one number: the expected effort from here, stay and switch, from that moment always
// at the perfect distance to take the useful boat") THE PERFECT DISTANCE: the backward induction of stayCostPos over the timetable
// (as the price), its values kept for every boat; at a moment before boat i, with q − 1 people ahead, one stands at the ideal
// place (below), already at the offer. Returns (i, ahead) → { v: the effort expected from then on (blocks), switching or staying as is best; sw: the detour
// is the best move there }, or null
function perfectPos(D, aheadMax){
  const n = D.queueOffer, st = D.steps, g = D.gate && D.gate.back; if (n == null || !st || !st.length || !g || g.A == null) return null;
  const need = Math.max(n, aheadMax || 0) + 1, bW = D.walkBack || 0, A = g.A, after = D.after, XE = n + bW, X = Math.max(XE, need - 1), C = X + 1, N = st.length, cum = [0];
  for (let i = 0; i < N; i++) cum.push(cum[i] + st[i].cost);
  const det = (i, x) => cum[i] + Math.abs(XE - x) + A - bW, Vs = new Array(N + 1);
  Vs[N] = new Float64Array((need + 1) * C); for (let q = 1; q <= need; q++) for (let x = 0; x <= X; x++) Vs[N][q * C + x] = det(N, x);
  const outAt = (i, q, y) => { const b = st[i], V = Vs[i + 1], six = b.last ? cum[i + 1] + y + after : q === 1 ? (y === 0 ? cum[i + 1] + after : V[C + y]) : V[(q - 1) * C + y]; return b.h * six + (1 - b.h) * V[q * C + y]; };
  const SW = new Array(N);
  for (let i = N - 1; i >= 0; i--){ const V = new Float64Array((need + 1) * C), S = new Uint8Array((need + 1) * C), can = Math.floor(cum[i + 1] + 1e-9) - Math.floor(cum[i] + 1e-9);
    for (let q = 1; q <= need; q++) for (let x = q - 1; x <= X; x++){ let m = Infinity; for (let y = Math.max(q - 1, x - can); y <= Math.min(X, x + can); y++) m = Math.min(m, outAt(i, q, y)); const d = det(i, x); V[q * C + x] = Math.min(d, m); S[q * C + x] = d <= m + 1e-9 ? 1 : 0; }
    Vs[i] = V; SW[i] = S; }
  // (2026-11-27, the user: "already at the ideal place from the offer"; "the perfect distance to always take the useful boat") the
  // farthest from the bridge from which one still reaches it for the first boat that could be one's own (with k ahead, the k-th
  // boat from now, k + 1-th counting the next): the whole blocks of time to it, never past the entrance
  return (i, ahead) => { if (i < 0 || i >= N) return null; const q = ahead + 1; if (q > need) return null;
    const x = Math.max(ahead, Math.min(XE, Math.floor(cum[Math.min(N, i + ahead + 1)] - cum[i] + 1e-9)));
    return { v: Vs[i][q * C + x] - cum[i], sw: !!SW[i][q * C + x], x }; };
}// the fair detour with one's place: the longest A at which heading for the detour at once is still the best play
// (never above the price in the line, altFixed: the bisection starts under it, 15 halvings to a hundredth of a block)
function altPos(st, k, after, need, bW){ let lo = 1, hi = altFixed(st, k, after, need, 0) + 1; for (let i = 0; i < 15; i++){ const m = (lo + hi) / 2; if (stayCostPos(st, m, k, after, need, bW) >= m * (1 - 1e-9)) lo = m; else hi = m; } return (lo + hi) / 2; }
function altFixed(st, k, after, need, W){ let lo = 1, hi = 900; for (let i = 0; i < 26; i++){ /* 26 halvings: to a hundred-thousandth of a block (46 before: twice the time) */ const m = (lo + hi) / 2; if (stayCost(st, m, k, after, need, W) > m) lo = m; else hi = m; } return (lo + hi) / 2; }
// with the detour at A blocks: how many boats that leave the bridge up to wait before switching is the best move (0 =
// switch now); the cost expected walking straight on and never switching; the chance that this gets one to work sooner
// than the detour taken now; the expected cost with the best policy
function stayFacts(st, A, after, need, W){
  need = need || 1; W = W || 0; const P = stayPlan(st, A, 1, after, need, W), n = st.length, cum = P.cum;
  let wait = 0; { let w = W; while (wait < n && P.S[wait][need][w] < cum[wait] + (W - w) + A){ if (P.act[wait][need][w]) w = Math.max(0, w - Math.floor(st[wait].cost + 1e-9)); wait++; } }
  let pr = new Array(need + 1).fill(0); pr[need] = 1; let never = 0, win = 0, w = W;
  for (let i = 0; i < n; i++){ const nx = new Array(need + 1).fill(0), h = st[i].h; w = Math.max(0, w - Math.floor(st[i].cost + 1e-9));
    for (let q = 1; q <= need; q++){ if (!pr[q]) continue;
      if (st[i].last){ const c = cum[i + 1] + w + after; never += pr[q] * c; if (c < A) win += pr[q]; continue; }
      if (q === 1 && w === 0){ const m = pr[q] * h, c = cum[i + 1] + after; never += m * c; if (c < A) win += m; nx[1] += pr[q] * (1 - h); }
      else if (q === 1) nx[1] += pr[q];
      else { nx[q - 1] += pr[q] * h; nx[q] += pr[q] * (1 - h); } }
    pr = nx; }
  for (let q = 1; q <= need; q++) never += pr[q] * (cum[n] + w + after);   // (no last boat: what is left past the horizon is counted there)
  return { wait_boats_best: wait, never_switch: never, bridge_sooner: win, value: Math.min(A, P.S[0][need][W]) };
}
// walking straight on and never switching, with the dice as they fell: blocks from the offer to work's door
function realized(D){
  let q = D.ahead; const tA = D.tU + D.walkLeft * CFG.stepT;
  for (const o of D.opens){ if (o <= D.tU) continue; if (q > 0){ q--; continue; } if (o >= tA) return (o - D.tU) / CFG.stepT + D.after; }
  return (Math.max(D.lastT, tA) - D.tU) / CFG.stepT + D.after;
}

// THE SECOND BRIDGE'S OWN WAY ONTO THE DETOUR (2026-11-13, the user). With two drawbridges the detour has two entrances, one
// on each bridge's road, both leading to the same detour: so the detour does not tell which bridge is the good one. The
// second entrance is a gate on the second bridge's road and a straight link from it, across the lane (on footbridges, where
// the lane runs east-west), to a stretch of the detour. It is never a shorter way to work than the detour from the place
// of the offer (D.A): nobody should walk to the other bridge for a cheaper detour. Among the links that fit, the shortest.
// It follows from the design and the version shown (their detours differ): null when no link fits.
// the house (3 Ã— 2 tiles) next to its door: above it, or below when the map is upside down (the lane then leaves upwards)
const homeBox = D => ({ x: D.homeDoor.x - 1, y: D.homeDoor.y - 2 });   // (2026-11-17: always above its door, the days turned upside down too; makeLane2 keeps those tiles free)
function b2Gate(D, view){
  if (CFG.bridge2.entrance === false || !view.b2 || !view.spec || !D.b2 || !D.water || D.b2.gate2Both === false) return null;
  const b = D.b2, dy = Math.sign(D.Y - b.Y2), p = detourPath(D, view.gateIdx, view.spec), at = new Map(p.map((c, i) => [c[0] + ',' + c[1], i]));
  const lane = new Map(), addRoad = path => path.forEach((c, i) => lane.set(c[0] + ',' + c[1], { path, i }));
  addRoad(D.path); addRoad(b.path);
  const ew = (x, y) => { const o = lane.get(x + ',' + y), a = o.path[o.i - 1], c = o.path[o.i + 1]; return !!a && !!c && a[1] === y && c[1] === y; };
  const hb = homeBox(D), inHouse = (x, y) => (x >= hb.x && x <= hb.x + 2 && y >= hb.y && y <= hb.y + 1) || (x >= D.work.x && x < D.work.x + 3 && y >= D.work.y && y < D.work.y + 2);
  const tail = tailSteps(D); let best = null;
  for (let j = 1; j < b.path.length - 1; j++){ const [x, y0] = b.path[j]; if (y0 !== b.Y2 || b.path[j - 1][1] !== b.Y2 || b.path[j + 1][1] !== b.Y2) continue;
    const tiles = []; let ok = true, k = null;
    for (let y = b.Y2 + dy; y >= 1 && y <= D.H - 2; y += dy){ const kk = x + ',' + y;
      if (at.has(kk)){ k = at.get(kk); const a = p[k - 1], c = p[k + 1]; ok = !!a && !!c && a[1] === y && c[1] === y; tiles.push([x, y]); break; }   // it meets the detour on an east-west stretch
      if (D.water.has(kk) || inHouse(x, y)){ ok = false; break; }
      if (lane.has(kk)){ if (!ew(x, y)){ ok = false; break; } }
      else if (lane.has((x - 1) + ',' + y) || lane.has((x + 1) + ',' + y) || at.has((x - 1) + ',' + y) || at.has((x + 1) + ',' + y)){ ok = false; break; }   // no road right alongside
      tiles.push([x, y]); }
    if (!ok || k == null) continue;
    const len = tiles.length + (p.length - 1 - k) + tail;   // blocks to work's door from the gate
    if (len < D.A) continue;
    if (!best || len < best.len || (len === best.len && x > best.x)) best = { x, y: b.Y2, tiles, join: k, len }; }
  return best;
}
// â”€â”€ the walking graph: layer 0 the lane and the roads, layer 1 the detour (an overpass has both on one tile) â”€â”€
// view: { cutFrom (first lane tile kept), gateIdx, spec (null: the detour not drawn / not open) }
function buildGraph(D, view){
  const N = new Map(), E = new Map(), cut = view.cutFrom || 0;
  const node = (x, y, l) => { const k = key(x, y, l); if (!N.has(k)){ N.set(k, { x, y, l, k }); E.set(k, []); } return k; };
  const add = (a, b, kind) => { E.get(a).push({ to: b, kind }); E.get(b).push({ to: a, kind }); };
  const p = D.path; for (let i = cut; i < p.length; i++){ const k = node(p[i][0], p[i][1], 0); if (i > cut) add(key(p[i - 1][0], p[i - 1][1], 0), k, 'road'); }
  const e = key(D.R - 1, D.Y, 0), b1 = node(D.R, D.Y, 0), b2 = node(D.R + 1, D.Y, 0), e2 = node(D.R + 2, D.Y, 0);
  add(e, b1, 'bridge'); add(b1, b2, 'bridge'); add(b2, e2, 'bridge');
  for (let x = D.R + 2; x < D.workDoor.x; x++) add(key(x, D.Y, 0), node(x + 1, D.Y, 0), 'road');
  add(key(D.workDoor.x, D.Y, 0), node(D.workDoor.x, D.workDoor.y, 0), 'road');
  if (view.b2){ const b = D.b2; let prev = key(p[b.fork][0], p[b.fork][1], 0);   // the second bridge's road, the bridge, down to the road beyond the first
    for (const c of b.path){ const k = node(c[0], c[1], 0); add(prev, k, 'road'); prev = k; }
    const t1 = node(D.R, b.Y2, 0), t2 = node(D.R + 1, b.Y2, 0); add(prev, t1, 'bridge2'); add(t1, t2, 'bridge2'); prev = t2;
    b.east.forEach((c, i) => { const k = node(c[0], c[1], 0); add(prev, k, i ? 'road' : 'bridge2'); prev = k; });
    add(prev, key(D.R + 3, D.Y, 0), 'road'); }
  if (view.spec){ let prev = key(p[view.gateIdx][0], p[view.gateIdx][1], 0);
    detourPath(D, view.gateIdx, view.spec).forEach((c, i) => { const k = node(c[0], c[1], 1); add(prev, k, i === 0 ? 'gate' : 'det'); prev = k; });
    add(prev, key(D.R + 2 + (D.join || 0), D.Y, 0), 'det'); }   // onto the road beyond the bridge (D.join blocks along it)
  const g2 = b2Gate(D, view);
  if (g2){ let prev = key(g2.x, g2.y, 0); g2.tiles.forEach((c, i) => { const k = node(c[0], c[1], 1); add(prev, k, i === 0 ? 'gate' : 'det'); prev = k; }); }
  return { N, E, gate2: g2 };
}
function dist(G, from, to, pass){
  if (from === to) return 0; const d = new Map([[from, 0]]), q = [from];
  while (q.length){ const a = q.shift(); for (const e of G.E.get(a) || []){ if (d.has(e.to) || (pass && !pass(e))) continue; d.set(e.to, d.get(a) + 1); if (e.to === to) return d.get(e.to); q.push(e.to); } }
  return null;
}
const noBridge = e => e.kind !== 'bridge' && e.kind !== 'bridge2';   // by the detour only (2026-11-15: the second bridge's road was counted as a way to work)
const doorKey = D => key(D.workDoor.x, D.workDoor.y, 0);
const edgeKey = D => key(D.R - 1, D.Y, 0);

// â”€â”€ THE QUEUE DESIGN (2026-11-24, the user: "no train, no offer ahead; the offer only as one reaches the queue, walked or
// by bus"). One version of the place: the detour is offered as one reaches the end of the queue at the bridge. Drawn at
// random for each day, by the map alone (their own streams, never the dice): the blocks walked from home to the detour's
// entrance (walkPre), the walk back from the end of the queue to the entrance (walkBack: the part of the detour that goes
// back along the lane), the people in front at the offer (inFront). The people who have crossed while one walked are the
// 6s rolled before the offer (the queue at the start is inFront plus those, built backward: the dice only add people).
// THE BOATS: before the offer one every a seconds on average; from the first boat after the offer (j = 0) the gap before
// boat j is a + bÂ·j on average (the linear trend, a and b drawn for the day), each gap its mean times a log-normal
// shock (sigma, mean one). THE BOARD: one is shown the boats in view as they are and, beyond them, the boats expected at
// the trend's mean gaps; the expectations (beliefAt) are exactly those, so walking or by bus one knows the same.
// The detour is priced at the offer, in the queue, as the day's type sets it (low, fair, high), from the walk back plus
// the road from the entrance.
// The offer comes at river time tO = (walkPre + walkBack + 1) blocks: walking straight one reaches the end of the queue
// then, or one block of time later on a lane whose entrance stands a block further (the river's clock starts that much
// later), so that the boats and dice are made before the map and never depend on it.
// (when no lane of the map can hold the walk drawn, one block shorter, and so on: the map alone, the walk's own draw kept in
// D.walkPreDrawn)
function designDayQ(seed, type){
  // (2026-11-26, the user: "draw the walk back as a share of the road walked") with Q.walkTotal the whole walk from home to the
  // queue is drawn, and the walk back is a share of it (designDayQ0)
  const Q = CFG.queueDesign, WR = Q.walkTotal || Q.walkPre, w0 = I(rngOf((seed ^ 0x2d1b5a3f) >>> 0), WR[0], WR[1]); let last = null;
  for (let w = w0; w >= WR[0]; w--){ const D = designDayQ0(seed, type, w, w === w0 ? (CFG.designTries || 1500) : (CFG.designTries2 || 600)); if (D && !D.failed){ D.walkPreDrawn = w0; return D; } last = D; }
  throw new Error('design ' + seed + ' ' + JSON.stringify(last && last.why));
}
function designDayQ0(seed, type, wArg, maxTries){
  const Q = CFG.queueDesign, r = rngOf(seed), W = CFG.W, H = CFG.H, why = {}, P = pDie(), sT = CFG.stepT;
  const altType = type || CFG.altTypes[I(r, 0, CFG.altTypes.length - 1)], u = r();
  const n = I(rngOf((seed ^ 0x7f4a7c15) >>> 0), Q.inFront[0], Q.inFront[1]);
  // (2026-11-26, the user: "exaggerate the walk back, even up to the home") the walk back is part of the detour, so it is drawn
  // and then held under the fair detour expected for the day less walkBackRoom (the road from the entrance must still fit)
  const fTr0 = Array.isArray(Q.fairTarget[0]) ? Q.fairTarget[Math.min(n, Q.fairTarget.length - 1)] : Q.fairTarget, fT0 = U(rngOf((seed ^ 0x1f2e3d4c) >>> 0), fTr0[0], fTr0[1]);
  // (with Q.walkTotal: wArg is the whole walk to the queue; the walk back its share backShare, drawn evenly, the rest walked to the
  // entrance, at least 3 blocks; without it, wArg is the walk to the entrance and the walk back drawn in walkBack)
  // (2026-11-26, later, the user: "far heavier weights on walk backs up to the home") the share drawn with its weight towards the
  // top (backPow: the share is lo + (hi âˆ’ lo)Â·u^(1/backPow)); no longer held under the fair detour: the fair detour's target is
  // raised instead to the walk back plus walkBackRoom (fleetFor), so that the detour's own road still fits
  const bU = U(rngOf((seed ^ 0x2545f491) >>> 0), 0, 1), bShare = Q.backShare[0] + (Q.backShare[1] - Q.backShare[0]) * Math.pow(bU, 1 / (Q.backPow || 1));
  const bDraw = Q.walkTotal ? Math.round(wArg * bShare) : I(rngOf((seed ^ 0x2545f491) >>> 0), Q.walkBack[0], Q.walkBack[1]);
  const bW = Math.max(2, Math.min(bDraw, Q.raiseFair || Q.fromMap ? 1e9 : Math.floor(fT0 - (Q.walkBackRoom || 25)), Q.walkTotal ? wArg - 2 : 1e9)), wPre = Q.walkTotal ? wArg - bW : wArg;   // (2026-11-26, the user: a share up to 100%: the entrance at the home's door, two blocks from it)
  const flip = rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare, rb = rngOf((seed ^ 0x2b1d9e53) >>> 0);
  const rMax = CFG.R[1] - (I(rngOf(seed ^ 0x9e3779b9), CFG.riverRuns[0], CFG.riverRuns[1]) === 2 && CFG.riverGap > 3 ? 1 : 0);
  // (2026-11-24, the user: "let one also wait in the queue, a further margin: the offer not as soon as one reaches the
  // queue, always between the moment one would reach it and the last person in front crossing") the blocks of time one
  // waits in the queue before the offer, drawn evenly in waitQueue (its own stream, never the dice); none when nobody is
  // in front at the offer. The people who cross meanwhile are the 6s of that wait: the queue built backward from the n
  // still in front at the offer, so the offer always comes before the last of them crosses
  let wait = n > 0 || Q.peopleFirst ? I(rngOf((seed ^ 0x1b56c4e9) >>> 0), Q.waitQueue[0], Q.waitQueue[1]) : 0; const waitDrawn = wait;
  // (2026-11-26: with the port the boats are made after the map, so the offer's moment follows the lane's own walk to the entrance,
  // E, below; without it the walk drawn)
  let tO = (wPre + bW + 1 + wait) * sT;
  // the boats and their dice, from river time 0 (one sets off from home), before the map
  const rt = rngOf((seed ^ 0x1f2e3d4c) >>> 0), rd = rngOf((seed ^ 0x5bd1e995) >>> 0);
  // THE DAY'S DENSITY (2026-11-24): the fair detour expected at the offer (every boat at its mean gap: no shock, no die)
  // drawn in fairTarget; the trend's growth a share of the first gap (bShare); the first gap a the one that gives that
  // fair detour with the day's people in front (more people, denser boats): by the day's draws alone
  // (2026-11-24, later, the user: "back to the Pareto with random deviations: the first boats are far too dense") THE
  // PARETO: a boat every slotT/d0 seconds on average until the offer, then the mean gap at dt seconds after the offer
  // slotT / (floor + (d0 âˆ’ floor)(1 + dt/slotT/tau)^âˆ’alpha) (trendMean); tau, alpha, floor drawn for the day; d0, the
  // density before the offer, within Q.d0, the one that makes the fair detour expected at the offer (every boat at its
  // mean gap) fT, drawn in fairTarget: more people in front, denser boats, never denser than Q.d0[1]
  // (2026-11-24, last, the user: "start from the people, then make the boats; no detour is too long; for now complete
  // information") THE BOATS FROM THE PEOPLE: the day's Pareto shape (d0, tau, alpha, floor) and every gap's shock are drawn
  // first; all the gaps (and the curve's clock) are then scaled by one factor lam, the one that makes the fair detour at
  // the offer, with complete information (the true times of all the boats to come, each a fair die), equal to fT, drawn
  // in fairTarget. By the boats' times alone: the dice are drawn in the boats' order, never looked at
  // (2026-11-24, the user: the fair detour drawn by the people in front at the offer, whatever was walked or waited before)
  const fTr = Array.isArray(Q.fairTarget[0]) ? Q.fairTarget[Math.min(n, Q.fairTarget.length - 1)] : Q.fairTarget;
  // (2026-11-26, later: with Q.fromMap the target is set in the map's loop from the detour the map builds, below)
  let fT = Math.max(U(rt, fTr[0], fTr[1]), Q.raiseFair ? bW + (Q.raiseRoom || Q.walkBackRoom || 25) : 0); const TP = CFG.trend, aft0 = 3 + 3 + 1;
  const S0 = { d0: Q.d0Shape, tau: U(rt, TP.tau[0], TP.tau[1]), alpha: U(rt, TP.alpha[0], TP.alpha[1]), floor: U(rt, TP.floor[0], TP.floor[1]), sigma: Q.sigma };
  // (2026-11-25, the user: "are the boats Pareto? one can infer a Pareto whether or not it is cut") Q.floor 0: no floor under the
  // curve, so that from the offer on the boats' rate is a Pareto curve (type II) and any stretch of it seen from any moment on is
  // again the same curve with the same alpha; before the offer the rate is flat (not Pareto)
  if (Q.floor != null) S0.floor = Q.floor;
  // (2026-11-26, the user: "the even older rule, tuned on a day where choosing and staying had become particularly hard") the
  // curve of 13 November 2026 (chosen among 36 for how often the best move turns while one waits, on the user's demo day 4: a
  // quick first fall, then a gentle one to a higher floor), drawn for the day on its own stream
  if (Q.port && Q.port.curve){ const C = Q.port.curve, rc = rngOf((seed ^ 0x2f6b7d13) >>> 0); S0.d0 = U(rc, C.d0[0], C.d0[1]); S0.tau = U(rc, C.tau[0], C.tau[1]); S0.alpha = U(rc, C.alpha[0], C.alpha[1]); S0.floor = U(rc, C.floor[0], C.floor[1]); if (Q.port.beta){ S0.beta = Q.port.beta; S0.knee = Q.port.knee || 0; } }
  if (Q.tau) S0.tau = Q.tau[0] + (Q.tau[1] - Q.tau[0]) * ((seed * 0.6180339887) % 1);
  if (Q.alpha) S0.alpha = Q.alpha[0] + (Q.alpha[1] - Q.alpha[0]) * ((seed * 0.4142135623) % 1);
  // (2026-11-27, the user: "the maximum steepness it can have") Q.port.steep: the day's steepness s drawn on its own stream, uniform
  // from 0 (the gentle curve, lo) up to a cap set by the people in front at the offer (max[n]; s 1 is hi, above 1 the line goes on):
  // the steepest curve whose fair detour, with room above it for the long one, the map still holds
  if (Q.port && Q.port.steep){ const SP = Q.port.steep, sMax = SP.max[Math.min(n, SP.max.length - 1)], s = sMax * rngOf((seed ^ 0x3c6ef372) >>> 0)();
    S0.alpha = SP.lo.alpha + s * (SP.hi.alpha - SP.lo.alpha); S0.floor = Math.max(0.05, SP.lo.floor + s * (SP.hi.floor - SP.lo.floor)); S0.steep = s; }
  const zN =() => { const u1 = Math.max(1e-12, rt()), u2 = rt(); return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2); };
  const NS = 600, es = Array.from({ length: NS }, () => S0.sigma * zN() - S0.sigma * S0.sigma / 2), phase = U(rt, 0.2, 1), us = Array.from({ length: NS }, () => rt());
  const rolls = Array.from({ length: NS }, () => Array.from({ length: CFG.dice }, () => I(rd, 1, CFG.dieFaces)));
  // (2026-11-26, the user: "draw the people expected, then rebuild the fleet and the wait") Q.peopleFirst: the people who cross before
  // the offer, kPre, drawn (its own stream); the offer comes just after the boat of the kPre-th 6 of the day's dice, which are never
  // looked at otherwise: NPre boats before the offer, that one included. Their times are set in the map's loop (PRE)
  const kPre = Q.peopleFirst ? I(rngOf((seed ^ 0x6a09e667) >>> 0), Q.crossBefore[0], Q.crossBefore[1]) : 0;
  const NPre = (() => { if (!Q.peopleFirst) return 0; let six = 0; for (let i = 0; i < NS; i++) if (rolls[i].reduce((s, c) => s + c, 0) >= CFG.diceMin && ++six === kPre) return i + 1; return NS; })();
  let PRE = null, ROFF = 0;
  // the boats for a factor lam: { t, e } in order, and the index of the first after the offer
  // (2026-11-24, later, the user: THE TRAIN, "just an excuse to slow down every boat; fast, so that it cannot be seen
  // coming") with Q.train: the boats run on a regular timetable along the curve (sch: when each would reach the
  // drawbridge), and a train crossing the river just before the drawbridge holds every boat there for a random time
  // (hold: the gap's mean times a uniform draw of mean train.mean, at least train.min seconds); the boat reaches the
  // drawbridge at t = sch + hold, never before the one ahead (minGap). The expectations count each boat at sch plus its
  // mean hold (exp) until it is released; the hold itself, drawn at the last moment, is the shock. Without Q.train, the
  // gaps' log-normal shocks (e)
  // (2026-11-25, the user: "a traffic light instead of the train, a little further back; the boats must never overlap: a
  // boat goes at once, or at any moment until just before the next one would reach it") THE SIGNAL (Q.signal, which
  // replaces the train): the boats run on the timetable above; a traffic light on the river, signal.dist blocks before
  // the drawbridge, holds each boat for a time drawn evenly between nothing and just before the next boat would reach the
  // light (its timetable's gap minus minGap): no boat ever catches up with another. As the light turns red it shows how
  // long: from then on that boat's time is known; until then the expectations count it at its timetable plus half that
  // window (exp)
  // (2026-11-26, the user: "the port at the river's mouth; option 1") THE PORT (Q.port, which replaces the signal): the boats
  // leave a stone port at the mouth on a timetable (sch: when each is due at the drawbridge). The timetable is the trend:
  // flat until the offer, then a Gaussian fall from the offer (the mean gap grows as exp((dt / sigma)^2 / 2), sigma drawn for
  // the day: boats as regular as before for a while, then rarer and rarer, capped at gapCap times the first gap). Each boat
  // leaves a little early or late, on its own draw, evenly within half the gap to its neighbours less half minGap (devShare
  // of that), so that boats never overlap and the deviation touches that boat alone: the timetable of the others is unchanged
  // (the future stays the same). A boat's true time is known as it leaves the port (travel seconds before the drawbridge);
  // until then the expectations count it at its timetable
  const gPreD = Q.prePace ? U(rngOf((seed ^ 0x5e1f0a77) >>> 0), Q.prePace[0], Q.prePace[1]) : null;
  const PT = Q.port, sigG = PT ? U(rngOf((seed ^ 0x4c957f2d) >>> 0), PT.sigma[0], PT.sigma[1]) : null;
  // (Q.sCurve: SK, the boats the curve after the offer takes to rise most of the way to the river's length, drawn for the day on its own
  // stream; TRAV, the river's length in seconds, set by the map in fleetFor)
  // (sKappaByN: the range by the people in front at the offer: with more people the rise must be slower, else no detour the map holds is fair)
  const SKR = Q.sKappaByN ? Q.sKappaByN[Math.min(n, Q.sKappaByN.length - 1)] : Q.sKappa, SK = SKR ? U(rngOf((seed ^ 0x2c1b3a5d) >>> 0), SKR[0], SKR[1]) : 6; let TRAV = 40;
  // (2026-11-30, the user: "randomise the minimum a little, up to 3 seconds") SMIN, the densest gap before the offer, drawn for the day on its own stream
  const SMIN = Q.sMinRange ? U(rngOf((seed ^ 0x5a17c3e9) >>> 0), Q.sMinRange[0], Q.sMinRange[1]) : (Q.sMin || 2.6);
  const TR = PT ? null : Q.signal;
  const build = (lam, kap) => { if (kap == null) kap = lam; const S = Object.assign({}, S0, { tau: S0.tau * kap, scale: lam, kap }), mean = dt => lam * trendMean(Object.assign({}, S0, { tau: S0.tau }), dt / kap), out = []; let t = phase * mean(0), k = 0, nB = 0;
    // (2026-11-26, the user: "back to the old Pareto, it worked perfectly") the timetable's mean gaps from the old curve (CFG.trend:
    // tau, alpha, floor drawn for the day), flat before the offer, falling from it; port.shape 'gauss' for the Gaussian of the same day
    if (PT){ const g0 = lam * CFG.slotSteps * sT / S0.d0, gm = PT.shape === 'gauss' ? (dt => dt <= 0 ? g0 : g0 * Math.min(PT.gapCap, Math.exp(0.5 * Math.pow(dt / (lam * sigG), 2)))) : (dt => mean(Math.max(0, dt))), sch = [];
      // (2026-11-26: the offer exactly halfway between two boats of the timetable, so that no boat's window of early or late
      // straddles it: the boats after the offer are the same on the timetable and in fact, and the price on the timetable is not
      // biased by a boat due before the offer that comes late. Was a random phase)
      // (2026-11-26, the user: "the trend must be reliable; the minimum spacing always kept") Q.prePace: until the offer the boats
      // come at the day's own steady pace, gPre seconds (drawn, never fitted); from the offer the timetable follows the curve,
      // scaled so that the fair value fits the detour, its first gap g0. The first boat after the offer comes the larger half-gap
      // after it, so that the offer stays halfway between two boats and no boat's window of early or late straddles it
      const gp0 = Q.prePace ? gPreD : g0;
      // (2026-11-26, the user: "the offers aligned with a boat passing") Q.offerOnBoat: a boat passes the drawbridge just before the
      // offer (OB seconds), on time (no early or late), its die rolled; the next boat comes a whole first gap after it
      const OB = 0.05, onBoat = !!Q.offerOnBoat;
      // (2026-11-26, the user: "the change from before to after the offer is too sharp") Q.preRamp: going back from the boat at the
      // offer, each gap preRamp times the one after it, down to the steady pace: the boats thin out a few boats before the offer
      // and the curve goes on after it, with no step. Built backward from the offer, the first boat at or after the walk's start
      const ramp = onBoat && Q.prePace && Q.preRamp; let s;
      // (2026-11-30, the user's drawing: THE S) Q.sCurve: the time between boats over the day is one S, from sMin (2.6 s) to the river's
      // length (TRAV, the seconds a boat takes from the port to the bridge), the two halves meeting at the offer, at the boat that passes as
      // the wait ends (tO). After it: gap k = gMax - (gMax - g0) e^(-(k - 1) / SK), rising ever more slowly to the river's length (g0, the
      // first gap, fitted to the price). Before it, going back: gap j = sMin + (g0 - sMin) e^(-j d / (g0 - sMin)), d = (gMax - g0) / SK the
      // growth per boat at the offer, so the S has one slope there and settles on sMin back in the walk. The dice are rolled boat by boat;
      // each 6 before the offer let through a person who stood in front (the line built backward from it): as many as the dice give
      if (Q.sCurve){ const gMin = SMIN, gMax = Math.max(g0 + 1e-6, TRAV * (Q.sMaxShare || 1)), dS = (gMax - g0) / SK, tEnd = tO - OB, pts = [tEnd]; let acc = 0;
        for (let j = 1; pts.length < NS - Q.boatsAfter - 4; j++){ acc += g0 > gMin ? gMin + (g0 - gMin) * Math.exp(-j * dS / (g0 - gMin)) : gMin; if (tEnd - acc < -1e-9) break; pts.push(tEnd - acc); }
        for (let i = pts.length - 1; i >= 0; i--) sch.push(pts[i]); s = tEnd + g0; }
      else if (PRE){ for (const x of PRE) sch.push(x); s = PRE[PRE.length - 1] + Math.max(Q.minGap, g0); }
      else if (ramp){ const tEnd = tO - OB, pts = [tEnd]; let acc = 0;
        for (let k = 1; pts.length < NS - Q.boatsAfter - 4; k++){ acc += Math.max(gp0, g0 * Math.pow(Q.preRamp, k)); if (tEnd - acc < -1e-9) break; pts.push(tEnd - acc); }
        for (let i = pts.length - 1; i >= 0; i--) sch.push(pts[i]); s = tEnd + Math.max(Q.minGap, g0); }
      else { s = onBoat ? (tO - OB) - Math.floor((tO - OB) / gp0 + 1e-9) * gp0 : PT.align ? tO - (Math.floor(tO / gp0 - 0.5) + 0.5) * gp0 : phase * gp0;
      // (2026-11-26, the user: "tighten the people at the start, down to 2 seconds if you like") before the offer the boats may come
      // as close as preMinGap; they then leave the port on time (no room for early or late), from the offer on minGap holds
      while (s <= tO && sch.length < NS - 2){ sch.push(s); s += Math.max(Q.prePace ? (Q.preMinGap || Q.minGap) : Q.minGap, gp0); }
      if (Q.prePace && sch.length) s = onBoat ? sch[sch.length - 1] + Math.max(Q.minGap, g0) : Math.max(sch[sch.length - 1] + Q.minGap, tO + Math.max(gp0, g0) / 2); }
      // (port.shape 'geom': each gap after the offer the one before times port.ratio, up to port.geomCap times the first: a
      // crossing about six boats later then leaves one where one stood with one more person in front, as many boats earlier)
      for (let j = 0; j < Q.boatsAfter && sch.length < NS - 2; j++){ sch.push(s); s += Math.max(Q.minGap, Q.sCurve ? (() => { const gMax = Math.max(g0 + 1e-6, TRAV * (Q.sMaxShare || 1)); return gMax - (gMax - g0) * Math.exp(-(j + 1) / SK); })() : PT.shape === 'geom' ? g0 * Math.min(PT.geomCap || 1e9, Math.pow(PT.ratio, j + 1)) : gm(s - tO)); }
      for (let i = 0; i < sch.length; i++){ const gp = i ? sch[i] - sch[i - 1] : sch[1] - sch[0], gn = i < sch.length - 1 ? sch[i + 1] - sch[i] : gp, atOffer = onBoat && Math.abs(sch[i] - (tO - OB)) < 1e-6, h = atOffer ? 0 : Math.max(0, Math.min(gp, gn) / 2 - Q.minGap / 2) * PT.devShare, dev = h * (2 * us[i] - 1);
        out.push({ t: sch[i] + dev, e: 0, sch: sch[i], hold: dev, exp: sch[i] }); }
      nB = out.findIndex(x => x.t > tO); if (nB < 0) nB = out.length;
      return { out, nB, S: Object.assign(S, { sigG: lam * sigG, g0 }) }; }
    if (TR){ const sch = []; let s = t;
      while (s <= tO && sch.length < NS - 1){ sch.push(s); s += Math.max(Q.minGap, mean(0)); }
      for (let j = 0; j < Q.boatsAfter && sch.length < NS - 1; j++){ sch.push(s); s += Math.max(Q.minGap, mean(s - tO)); }
      sch.push(s);
      for (let i = 0; i < sch.length - 1; i++){ const w = Math.max(0, sch[i + 1] - sch[i] - Q.minGap), hold = w * us[i]; out.push({ t: sch[i] + hold, e: 0, sch: sch[i], hold, exp: sch[i] + w / 2 }); }
      nB = out.findIndex(x => x.t > tO); if (nB < 0) nB = out.length;
      return { out, nB, S }; }
    while (t <= tO && k < NS - 1){ out.push({ t, e: es[k] }); t += Math.max(Q.minGap, mean(0) * Math.exp(es[k])); k++; } nB = out.length;
    for (let j = 0; j < Q.boatsAfter && k < NS - 1; j++){ out.push({ t, e: es[k] }); t += Math.max(Q.minGap, mean(t - tO) * Math.exp(es[k])); k++; }
    return { out, nB, S }; };
  // (as the expectations count it at the offer: a boat already at the light, its red showing, or already out of the port, at its
  // true time; travel: the seconds from the port to the drawbridge, set by the map's river)
  const relS = TR ? TR.dist / boatSpeed : 0;
  const knownAt = (x, t, travel) => PT ? t >= x.t - travel : !(TR && t < x.sch - relS);
  // (the first 60 boats after the offer: the later ones change the fair value by less than a hundredth of a block)
  // (2026-11-26, the user: "the alternative is based on the trend alone, the boats as timetabled, without the random deviation")
  // with the port every boat at its timetable, sch, whether it has left the port or not
  const fairOf = (lam, travel, kap) => { const b = build(lam, kap), st = []; let prev = tO; for (let i = b.nB; i < Math.min(b.out.length, b.nB + 60); i++){ const x = b.out[i], tx = Math.max(prev + 0.01, PT ? x.sch : knownAt(x, tO, travel) ? x.t : x.exp); st.push({ cost: (tx - prev) / sT, h: P, last: false }); prev = tx; } return Q.posFair ? altPos(st, 1, aft0, n + 1, bW) : altFixed(st, 1, aft0, n + 1, 0); };
  // (2026-11-25: the fair detour does not grow evenly with the factor, the next boat's place at the offer counts most: a fine
  // grid of factors, the nearest to the target, then a finer one around it)
  // (2026-11-26: the fleet for a map: with the port, which boats are known at the offer depends on the river's length)
  // (2026-11-26, the user: "I do not want this density; for more people in front lengthen the walk to the bridge") the factor kept
  // within the bounds that give a first gap in Q.gap0 seconds: the fair detour then is what it is, near its target when it can be
  const G0n = Q.gap0ByN ? Q.gap0ByN[Math.min(n, Q.gap0ByN.length - 1)] : Q.gap0, lamLo = G0n ? G0n[0] * S0.d0 / (CFG.slotSteps * sT) : 0.05, lamHi = G0n ? G0n[1] * S0.d0 / (CFG.slotSteps * sT) : 25;
  // (2026-11-26, the user: "the game and the lab are slow to load") a coarse grid of 33 factors, then two finer ones around the
  // best (was 202 evaluations, now 33 + 2 Ã— 9)
  const fleetFor = travel => { if (Q.drop) return fleetDrop(travel); if (travel) TRAV = travel; let lam = 1, best = Infinity;
    const tryL = l => { l = Math.min(lamHi, Math.max(lamLo, l)); const e = Math.abs(fairOf(l, travel) - fT); if (e < best){ best = e; lam = l; } };
    // (2026-11-27: with the price with one's place, slower, a coarse grid of 21 factors, then the same finer ones)
    const NG = Q.posFair ? 20 : 64; for (let i = 0; i <= NG; i++) tryL(lamLo * Math.pow(lamHi / lamLo, i / NG));
    for (const step of [Math.pow(lamHi / lamLo, 1 / NG / 4), Math.pow(lamHi / lamLo, 1 / NG / 16), Math.pow(lamHi / lamLo, 1 / NG / 64)]){ const l0 = lam; for (let i = -4; i <= 4; i++) if (i) tryL(l0 * Math.pow(step, i)); }
    const B0 = build(lam), nBefore = B0.nB, S = Object.assign({}, S0, B0.S, { lam, fairTarget: fT });
    const boats = B0.out.map((x, k) => { const roll = rolls[k + ROFF], j = k - nBefore; return { k, j, m: j, t: x.t, roll, open: roll.reduce((s, c) => s + c, 0) >= CFG.diceMin, last: false, e: +x.e.toFixed(3), ...(x.sch != null ? { sch: x.sch, hold: x.hold, exp: x.exp } : {}) }; });
    boats[boats.length - 1].last = true;
    const opens = boats.filter(b => b.open && !b.last).map(b => b.t), crossed = opens.filter(o => o < tO).length;
    return { boats, nBefore, S, opens, crossed, nQ: n + crossed }; };
  // (2026-11-26, the user: "the offer is where the curve starts to drop; avoid very long or very short detours") Q.drop: THE DENSITY
  // AT THE OFFER IS DRAWN, THE DROP IS FITTED. The first gap is drawn evenly in Q.gap0 (its own stream: a boat every 3 to 5
  // seconds until the offer); what follows the detour is how fast the boats thin out after it, the clock of the day's Pareto curve,
  // kap = lamD times a factor in Q.drop (small: a steep drop, the fair value high; large: a gentle one). The curve's shape stays
  // the day's (13-Nov ranges), and so its floor
  // (2026-11-26, the user chose: the density at the offer by the people in front, sparser with nobody, denser with two: gap0ByN)
  const G0 = Q.gap0ByN ? Q.gap0ByN[Math.min(n, Q.gap0ByN.length - 1)] : Q.gap0, lamD = G0 ? U(rngOf((seed ^ 0x0c1d2e3f) >>> 0), G0[0], G0[1]) * S0.d0 / (CFG.slotSteps * sT) : 1;
  const fleetDrop = travel => { const k0 = Q.drop[0], k1 = Q.drop[1]; let rho = 1, best = Infinity;
    const tryR = x => { x = Math.min(k1, Math.max(k0, x)); const e = Math.abs(fairOf(lamD, travel, lamD * x) - fT); if (e < best){ best = e; rho = x; } };
    for (let i = 0; i <= 48; i++) tryR(k0 * Math.pow(k1 / k0, i / 48));
    for (const step of [Math.pow(k1 / k0, 1 / 48 / 4), Math.pow(k1 / k0, 1 / 48 / 16), Math.pow(k1 / k0, 1 / 48 / 64)]){ const r0 = rho; for (let i = -4; i <= 4; i++) if (i) tryR(r0 * Math.pow(step, i)); }
    // (when the drop cannot reach the fair value, above all with nobody in front, where one waits at most for the next boat and
    // the drop hardly counts, the density itself within its band: the drop where it was best, the day's own when it does not matter)
    let lam = lamD; if (best > 0.3){ const gL = G0[0] * S0.d0 / (CFG.slotSteps * sT), gH = G0[1] * S0.d0 / (CFG.slotSteps * sT), flat = Math.abs(fairOf(lamD, travel, lamD * k0) - fairOf(lamD, travel, lamD * k1)) < 1; if (flat) rho = 1;
      let bestL = Infinity; const tryG = l => { l = Math.min(gH, Math.max(gL, l)); const e = Math.abs(fairOf(l, travel, l * rho) - fT); if (e < bestL){ bestL = e; lam = l; } };
      for (let i = 0; i <= 32; i++) tryG(gL * Math.pow(gH / gL, i / 32));
      for (const step of [Math.pow(gH / gL, 1 / 32 / 4), Math.pow(gH / gL, 1 / 32 / 16), Math.pow(gH / gL, 1 / 32 / 64)]){ const l0 = lam; for (let i = -4; i <= 4; i++) if (i) tryG(l0 * Math.pow(step, i)); } }
    const B0 = build(lam, lam * rho), nBefore = B0.nB, S = Object.assign({}, S0, B0.S, { lam, rho, fairTarget: fT });
    const boats = B0.out.map((x, k) => { const roll = rolls[k + ROFF], j = k - nBefore; return { k, j, m: j, t: x.t, roll, open: roll.reduce((s, c) => s + c, 0) >= CFG.diceMin, last: false, e: +x.e.toFixed(3), ...(x.sch != null ? { sch: x.sch, hold: x.hold, exp: x.exp } : {}) }; });
    boats[boats.length - 1].last = true;
    const opens = boats.filter(b => b.open && !b.last).map(b => b.t), crossed = opens.filter(o => o < tO).length;
    return { boats, nBefore, S, opens, crossed, nQ: n + crossed }; };
  // (without the port the fleet does not depend on the map: made once, here)
  let FL = PT ? null : fleetFor(0);
  for (let tries = 0; tries < maxTries; tries++){
    // (2026-11-26, the user: "move the road lower only when the detour is long") the road's row as before; only after 20 maps in which
    // no detour of the day's type fits, a row higher on the map (Ylow), leaving room for a third zigzag on the detour's side
    const YR = CFG.bridge2.Ylow && (why.detour || 0) >= 20 ? CFG.bridge2.Ylow : CFG.bridge2.Y, R = I(r, CFG.R[0], rMax), Y = I(r, YR[0], YR[1]), Y2 = Y - I(rb, CFG.bridge2.gap[0], Math.min(CFG.bridge2.gap[1], Y - 5));
    // (the end of the queue as one reaches it: the n still in front, those who crossed meanwhile gone; the queue at the
    // start stood further back, over the walk back and before the entrance)
    // (2026-11-26, the user: the entrance anywhere on the lane, by the house too) the lane is built to the whole walk to one's
    // place, wPre + bW blocks, the n in front after it; the entrance is then bW blocks back from one's place, wherever that falls
    // (leadOK). makeLane2 builds to a mark on the road's row with exactly post blocks after it and at least pre before it: c is
    // the part of the walk back after the mark. From c = bW (the mark at the entrance, as before) c is lowered by as much as
    // the lane overshot, until the lane from home to the mark is not longer than drawn: the house stands a few rows above the
    // road, so a mark near it cannot be, while an entrance near it can
    let lane = null;
    for (let c = bW, k = 0; k < 8; k++){ const L2 = makeLane2(r, R, Y, Y2, 0, 0, { pre: wPre + bW - c, post: n + c, exact: true, fromHome: true }, flip);
      if (!L2) break; const over = L2.eIdx - (wPre + bW - c);
      if (!lane || over < lane.over){ lane = L2; lane.over = over; lane.c = c; }
      const cMin = Math.max(0, 2 - n); if (over <= 0 || c <= cMin) break; c = Math.max(cMin, c - over); }
    if (!lane){ why.lane = (why.lane || 0) + 1; continue; }
    // (2026-11-26: a lane that passes a tile twice, its start again on about 1 day in 100, is drawn again: the map alone)
    { const seen = new Set(); let dup = false; for (const p of lane.path){ const k = p[0] + ',' + p[1]; if (seen.has(k)){ dup = true; break; } seen.add(k); } if (dup){ why.lane = (why.lane || 0) + 1; continue; } }
    const E = lane.eIdx + lane.c - bW;
    // (2026-11-26: a lane cannot always reach the entrance as soon as drawn: the walk is then what the map gives, D.walkPre, never a
    // reason to draw again; only far longer than drawn is refused)
    if (E > wPre + 12){ why.walk = (why.walk || 0) + 1; continue; }
    const path = lane.path, L = path.length - 1, pathIdx = new Map(path.map((c, i) => [c[0] + ',' + c[1], i])), place = E + bW;
    const D = { seed, type: altType, u, W, H, R, Y, path, pathIdx, L, homeDoor: { x: path[0][0], y: path[0][1] }, work: { x: R + 4, y: Y - 3 }, workDoor: { x: R + 5, y: Y - 1 } };
    if (!gateOK(D, E)){ why.gate = (why.gate || 0) + 1; continue; }
    D.viewH = riverView(seed, R, flip ? H - 1 - Y : Y, flip);
    // (the port: the river from its gate to the drawbridge, D.sBridge = viewH Â· speed âˆ’ 1, less the port's distance from the river's start)
    const travel = PT ? Math.max(1, (D.viewH * boatSpeed - 1 - PT.s) / boatSpeed) : 0;
    // (Q.sCurve: the wait drawn, lengthened by waitScale, so that about as many people cross before the offer as before; the offer at its end)
    let fromMapA = null, fromMapSpecs = null; PRE = null; ROFF = 0; if (Q.peopleFirst) wait = Q.sCurve ? waitDrawn * (Q.waitScale || 1) : waitDrawn;
    if (PT) tO = (E + bW + 1 + wait) * sT;
    // (2026-11-26, the user: "the offer always between the moment one would reach the line and the last person in front leaving")
    // with nobody in front at the offer the offer comes as the last person in front leaves: halfway after the first boat that brings
    // the bridge down at or after one reaches the line (the one in front crosses on it), so that in no version does one stand in
    // the line with nobody in front. The flat timetable before the offer is known without the map (the first gap drawn, its phase);
    // the dice are the day's stream, never touched: the offer's moment is where the first 6 falls, the rolls after it fair as ever
    // (the density may yet be fitted, with nobody in front: the offer found again for it after the fit, below; the fair value
    // depends on the boats after the offer only, so the moment found first serves for the fit)
    const sixAt = lam => { const tA = (E + bW + 1) * sT, g0 = Q.prePace ? gPreD : lam * CFG.slotSteps * sT / S0.d0, h = Math.max(0, g0 / 2 - Q.minGap / 2) * PT.devShare;
      // (with the ramp: the offer's boat K, the K boats before it at the gaps going back from it, the first at phase of its gap)
      if (Q.offerOnBoat && Q.preRamp && Q.prePace){ const gPost = lam * CFG.slotSteps * sT / S0.d0; let cum = 0;
        for (let K = 0; K < NS - Q.boatsAfter - 6; K++){ const bN = Math.max(gPreD, gPost * Math.pow(Q.preRamp, K + 1)), tEnd = cum + phase * bN;
          if (tEnd >= tA && rolls[K].reduce((s2, c2) => s2 + c2, 0) >= CFG.diceMin){ tO = tEnd + 0.05; wait = tO / sT - (E + bW + 1); return true; } cum += bN; }
        return false; }
      for (let i = 0; i < NS - 2; i++){ const sc = phase * g0 + i * g0, ti = sc + h * (2 * us[i] - 1);
        if ((Q.offerOnBoat ? sc : ti) >= tA && rolls[i].reduce((s, c) => s + c, 0) >= CFG.diceMin){ tO = Q.offerOnBoat ? sc + 0.05 : sc + g0 / 2; wait = tO / sT - (E + bW + 1); return true; } }
      return false; };
    const six0 = PT && Q.offerAtSix && n === 0 && !Q.peopleFirst;
    if (six0 && !sixAt(lamD)){ why.six = (why.six || 0) + 1; continue; }
    // (2026-11-26, the user: "start from the initial state, the alternative and the main path, then set the boats' frequency")
    // Q.fromMap: the whole detour A is one the map builds from both entrances (the walk back plus a road from the entrance), among
    // the shortest roadChoices lengths; the fair value it must have follows from the day's type (A shorter than it by lowPrem,
    // equal to it within half a block, or longer by highPrem); the boats' timetable is then scaled to give that fair value. Only
    // lengths whose fair value the boats can give (the timetable's first gap within gap0) are taken: no detour is ever cut
    if (PT && Q.fromMap){ const tail0 = tailSteps(D), aLo0 = Math.max(CFG.altMin, tail0 + 4), aHi0 = CFG.altMax;
      const gq = x => x * S0.d0 / (CFG.slotSteps * sT), f1 = Q.drop ? fairOf(gq(G0[1]), travel, gq(G0[1]) * Q.drop[0]) : fairOf(lamLo, travel), f2 = Q.drop ? fairOf(gq(G0[0]), travel, gq(G0[0]) * Q.drop[1]) : fairOf(lamHi, travel), fmin = Math.min(f1, f2), fmax = Math.max(f1, f2);
      // (2026-11-26) THE DETOUR AND ITS PREMIUM DRAWN TOGETHER: for each length A the map builds, the premiums of the day's type
      // (lowPrem / highPrem) whose fair value the boats can give, [pLo, pHi]; A drawn evenly among the lengths with any, then the
      // premium evenly within that A's range (u, the day's draw). No length is cut, no day thrown away for its premium
      const pr = altType === 'low' ? Q.lowPrem : altType === 'high' ? Q.highPrem : [0, 0], premAt = A => { if (altType === 'fair') return [0, 0];
        const lo = altType === 'low' ? Math.max(pr[0], fmin - A) : Math.max(pr[0], A - fmax), hi = altType === 'low' ? Math.min(pr[1], fmax - A) : Math.min(pr[1], A - fmin); return lo <= hi ? [lo, hi] : null; };
      let dPrem = 0;
      const fUp = altType === 'fair' && rngOf((seed ^ 0x3c6ef372) >>> 0)() < 0.5, tgt0 = (A, p) => altType === 'low' ? A + p : altType === 'high' ? A - p : fUp ? A - 0.5 : A + 0.5, tgt = A => tgt0(A, dPrem);
      const okH = A => !Q.hereGate || (A - tail0 >= 1 && gateOK(D, place) && detourSpecs(D, place, A - tail0).length > 0), ok = [];
      const AR = Q.altRange || [0, 1e9], collect = () => { for (let road = aLo0; road <= aHi0 && ok.length < (Q.roadChoices || 1e9); road++){ const A = road + bW, pa = premAt(A); if (A < AR[0] || A > AR[1] || !pa) continue; if (altType === 'fair' && (tgt0(A, 0) < fmin || tgt0(A, 0) > fmax)) continue;
        const sp = detourSpecs(D, E, road - tail0); if (sp.length && okH(A)) ok.push({ A, sp, pa }); } };
      collect();
      if (!ok.length){ why.detour = (why.detour || 0) + 1; if (CFG.debugMap && !why._dbg) why._dbg = { fmin: +fmin.toFixed(1), fmax: +fmax.toFixed(1), aLo0, aHi0, bW, type: altType, dPrem: +dPrem.toFixed(1), gatePlace: gateOK(D, place), inRange: (() => { let k = 0; for (let road = aLo0; road <= aHi0; road++){ const T = tgt(road + bW); if (T >= fmin && T <= fmax) k++; } return k; })(), buildE: (() => { let k = 0; for (let road = aLo0; road <= aHi0; road++) if (detourSpecs(D, E, road - tail0).length) k++; return k; })() }; continue; }
      const pick = ok[I(r, 0, ok.length - 1)]; fromMapA = pick.A; fromMapSpecs = pick.sp; dPrem = pick.pa[0] + u * (pick.pa[1] - pick.pa[0]); fT = tgt(pick.A); FL = fleetFor(travel); }
    else if (PT) FL = fleetFor(travel);
    // (peopleFirst) the NPre boats before the offer, at the pace that makes the wait in the line the one drawn: going back from the
    // offer's boat each gap max(pace, g0 preRamp^j) (no step into the curve after the offer), the first boat at phase of its gap after
    // the river's start. The pace is kept within [preMinGap, prePace max]; when that cannot give the wait drawn, the wait is what it gives
    // (never before one reaches the line: then the pace is sparser)
    // (2026-11-30, the user: "realign them gradually") Q.preRamp 'curve': going back from the offer each gap shrinks by the curve's own
    // growth right after the offer (its first gap over its second), so the gaps grow towards the offer as they go on growing after it
    if (PT && Q.peopleFirst && !Q.sCurve){ const g0 = FL.S.lam * CFG.slotSteps * sT / S0.d0, tA = (E + bW + 1) * sT, OB = 0.05;
      // (2026-11-30, later, the user: "lengthen the wait a little and use that time for a smoother passage from the submerged boats to those
      // at the start of the offer") Q.preRamp 'smooth': the pace of the boats before the offer is the one the wait drawn gives with no ramp;
      // then the last gaps widen gently towards the offer, up to the curve's first gap: each a share preRampRate (0.92) of the next, or the curve's own growth if gentler (up to 0.95);
      // the time this adds lengthens the wait in the line; the people and the boats are the same
      const SM = Q.preRamp === 'smooth';
      const rho = Q.preRamp === 'curve' || SM ? (() => { const af = FL.boats.filter(b => b.t > tO && b.sch != null); return af.length > 2 ? Math.min(SM ? .95 : .97, Math.max(SM ? (Q.preRampRate || .92) : .5, (af[1].sch - af[0].sch) / (af[2].sch - af[1].sch))) : .75; })() : Q.preRamp || 0;
      // (when the kPre-th 6 comes so soon that its boats could not fill the walk even at the sparsest pace, the day's boats start further
      // into the dice: the first roll of the walk is the first at which the run up to its kPre-th 6 is long enough, a moment found going
      // forward, so the rolls after the offer are fair as ever; the rolls skipped belong to boats gone before the walk)
      // (2026-11-30, the user: "the boats before the offer very dense, then the trend: one anticipates from the discontinuity;
      // realign them gradually, the people before the offer all crossing, only taking longer") Q.preCurve: before the offer the boats
      // run at the curve's own flat pace (g0, its gap at the offer, times preCurve), so the curve is one from the start of the walk;
      // the wait in the line is then what the people drawn take to cross
      const PC = Q.preCurve ? Math.max(Q.preMinGap || 2, g0 * Q.preCurve) : null;
      // (2026-11-30, the user: "from the first boat to the offer, a gradual progress up to the density at which the curve after the offer
      // starts; if that lasts too long, cut the first minutes, and the people with them") Q.preRamp 'full': the NP boats of the kPre 6s,
      // the gaps growing evenly (geometrically) from gS at the first boat to g0, the curve's first gap, at the offer. gS is the one that
      // makes the boats last the walk and the wait drawn, within [preMinGap, g0]; at preMinGap and still too long, the day starts later
      // in the ramp: its first boats, and the people they let cross, passed before one set off (not seen); at g0 (an even pace, the
      // curve's) and still too short, the wait is shorter (never so short that the offer comes before one reaches the line)
      const FR = Q.preRamp === 'full', gMin = Q.preMinGap || 2;
      const pMax0 = PC || (FR ? Math.max(gMin, g0) : Q.prePace ? Q.prePace[1] : 6), nMin = Math.ceil((tA - OB) / pMax0) + 1; let NP = NPre;
      for (let m0 = 0; m0 < NS - 200; m0++){ let six = 0, end = -1; for (let i = m0; i < NS; i++) if (rolls[i].reduce((s, c) => s + c, 0) >= CFG.diceMin && ++six === kPre){ end = i; break; } if (end - m0 + 1 >= nMin){ ROFF = m0; NP = end - m0 + 1; break; } }
      // (2026-11-30, later still, the user: "not only the last boats thinning out, that is obvious: a gentle thinning, 2.6, 2.61, 2.62 and so
      // on; a curve") Q.preRamp 'gentle': from the first boat of the walk, at the pace the wait drawn gives (gp), to the offer, each gap
      // larger than the one before by the same share, (g0 / gp)^(1 / (NP - 1)), so that the last one before the offer is that share short
      // of g0, the curve's first gap, and the growth goes on across the offer; the time this adds lengthens the wait; same people, same boats
      // (2026-11-30, last: the user, "the start must be the dense boats; widen them a little, lengthening the wait a little; the rest was
      // fine") no cut: the walk always starts at the dense pace; the curve rises towards GE, the curve's first gap g0 or less: at most
      // preExtraMax seconds are added to the wait, and when rising all the way would add more, the curve stops short of g0 (a small step
      // at the offer instead of a long wait)
      // (2026-11-30, the user: "perhaps an exponential curve, accelerating a lot at the end") Q.preRamp 'exp': going back from the offer
      // the j-th gap is gp + (g0 - gp) qx^j: the dense pace far from the offer, widening ever faster towards it; qx makes the last gap before
      // the offer g0 over the curve's own growth right after the offer (its second gap over its first, between 1.05 and 1.25), so the growth
      // goes on across the offer with no step; the few seconds this adds lengthen the wait; same people, same boats
      const EX = Q.preRamp === 'exp'; let QX = 0;
      // (2026-11-30, the user's drawing: "before, the curve was sudden; now a little more gradual, without waiting twenty years for the
      // offer") Q.preRamp 'convex': from the first boat of the walk (x = 0) to the last before the offer (x = 1) the gap is
      // gS + (gE - gS) (e^(K x) - 1) / (e^K - 1): rising slowly at first and faster towards the offer; gE is the curve's first gap g0 over
      // its own growth right after the offer (no step); gS (never under preMinGap) the one that keeps the wait drawn, so the boats start a
      // little denser; only when even from preMinGap they would last longer does the wait grow, by what it must
      // (2026-11-30, the user: "no: keep the starting density, take a little more time for the spacing; no cut") gS is the steady pace the wait
      // drawn gives (the dense boats as before); the time the curve adds lengthens the wait; nothing is ever cut
      const CV = Q.preRamp === 'convex', KC = Q.preCurveK || 2.5; let GEc = g0;
      const GN = Q.preRamp === 'gentle' || EX; let GE = g0;
      // (2026-11-30, the user, drawing it boat by boat in densities.html, then: "generalise this generation") Q.preRamp 'firstsix': the boats
      // at the steady dense pace the wait drawn gives (gp) up to the boat of the first person who crosses (a buffer); from it to the offer
      // the gaps grow gradually, ((i - f) / (NP - 1 - f))^preRampPow of the way from gp to the curve's first gap over its own growth after
      // the offer (no step), i the gap's place from the first boat, f the first 6's; the ramp has at least preRampMin boats (the first 6
      // being the offer's own); the time it adds lengthens the wait; past preWaitMax seconds of wait the day starts later, its buffer cut
      const FS = Q.preRamp === 'firstsix'; let FSf = 0;
      // (2026-11-30, later: the user, "the initial buffer is no solution, forget it: one gradual curve") with preBuffer off the ramp runs
      // from the first boat (f = 0): the dense pace there, rising gently, then faster, to the curve's start at the offer
      if (FS && Q.preBuffer){ let f = -1; for (let k = 0; k < NP; k++) if (rolls[k + ROFF].reduce((s, c) => s + c, 0) >= CFG.diceMin){ f = k; break; } FSf = Math.max(0, Math.min(f < 0 ? 0 : f, NP - 1 - (Q.preRampMin || 6))); }
      const gapJ0 = FS ? (gp, j) => { const i = NP - j; if (i <= FSf) return gp; const x = Math.min(1, (i - FSf) / Math.max(1, NP - 1 - FSf)); return gp + (GEc - gp) * Math.pow(x, Q.preRampPow || 1.2); } : CV ? (gS, j) => { const x = NP > 2 ? 1 - Math.min(1, (j - 1) / (NP - 2)) : 1; return gS + (GEc - gS) * (Math.exp(KC * x) - 1) / (Math.exp(KC) - 1); } : EX ? (gp, j) => gp + (g0 - gp) * Math.pow(QX, j) : GN ? (gp, j) => GE * Math.pow(gp / GE, Math.min(1, j / Math.max(1, NP - 1))) : FR ? (gS, j) => NP > 2 ? g0 * Math.pow(gS / g0, Math.min(1, (j - 1) / (NP - 2))) : g0 : (gp, j) => Math.max(gp, rho ? g0 * Math.pow(rho, j) : 0), gapJ = (p, j) => Q.preGaps && Q.preGaps.length && j <= Q.preGaps.length ? +Q.preGaps[Q.preGaps.length - j] : gapJ0(p, j), tEndOf = gp => { let acc = 0; for (let j = 1; j < NP; j++) acc += gapJ(gp, j); return acc + phase * gapJ(gp, NP); };
      const solve = (target, lo, hi) => { for (let i = 0; i < 50; i++){ const m = (lo + hi) / 2; if (tEndOf(m) < target) lo = m; else hi = m; } return (lo + hi) / 2; };
      // (Q.preFloor: the pace never denser than that share of the curve's flat pace g0; the wait is then what it takes)
      const pMin = PC || Math.max(Q.preMinGap || 2, Q.preFloor ? Q.preFloor * g0 : 0), pMax = PC || (Q.prePace ? Q.prePace[1] : 6), want = (E + bW + 1 + waitDrawn) * sT - OB;
      if (CV || FS){ const af = FL.boats.filter(b => b.t > tO && b.sch != null), rG = Q.preEndGrowth || (af.length > 2 ? Math.min(1.25, Math.max(1.05, (af[2].sch - af[1].sch) / (af[1].sch - af[0].sch))) : 1.15); GEc = Math.max(gMin, g0 / rG); }
      const lo0 = FR ? Math.min(gMin, g0) : pMin, hi0 = FR ? g0 : pMax;
      let gp = SM || GN || CV || FS ? Math.min(hi0, Math.max(lo0, want / Math.max(1, NP - 1 + phase))) : tEndOf(lo0) >= want ? lo0 : tEndOf(hi0) <= want ? hi0 : solve(want, lo0, hi0);
      // (2026-11-30, the densities tool: Q.preStartMul scales the starting pace, Q.preEndGrowth sets the growth at the offer, Q.preGaps gives
      // the last gaps before the offer by hand, in seconds, first to last; none of them is set in the study)
      if (CV && Q.preStartMul) gp = Math.max(gMin, gp * Q.preStartMul);
      if (EX){ const af = FL.boats.filter(b => b.t > tO && b.sch != null), rG = af.length > 2 ? Math.min(1.25, Math.max(1.05, (af[2].sch - af[1].sch) / (af[1].sch - af[0].sch))) : 1.15;
        QX = gp < g0 / rG ? Math.min(.97, Math.max(0, (g0 / rG - gp) / (g0 - gp))) : 0; }
      if (GN && !EX && Q.preExtraMax && gp < g0){ const ext = ge => { GE = ge; let s = 0; for (let j = 1; j < NP; j++) s += gapJ(gp, j); return s - (NP - 1) * gp; };
        if (ext(g0) > Q.preExtraMax){ let lo = gp, hi = g0; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if (ext(m) > Q.preExtraMax) hi = m; else lo = m; } GE = lo; } else GE = g0; }
      if (tEndOf(gp) < tA - OB) gp = solve(tA - OB, gp, FR ? 3 * g0 : 200);
      const tEnd = tEndOf(gp), pts = [tEnd]; let acc = 0; for (let j = 1; j < NP; j++){ acc += gapJ(gp, j); pts.push(tEnd - acc); }
      // (2026-11-30, the user: "if it lasts too long, cut the first minutes, and their people"; 'gentle': the wait at most preWaitMax seconds,
      // or the one drawn; past it the day starts later along the same curve, its first boats, and the people they let cross, before one sets off)
      PRE = pts.reverse(); tO = tEnd + OB; wait = FR ? Math.min(waitDrawn, tO / sT - (E + bW + 1)) : (GN || FS) && Q.preWaitMax ? Math.min(tO / sT - (E + bW + 1), Math.max(waitDrawn, Q.preWaitMax / sT)) : tO / sT - (E + bW + 1); FL = fleetFor(travel); FL.S.prePace = +gp.toFixed(2); }
    if (six0 && (!Q.prePace || Q.preRamp) && Math.abs(FL.S.lam - lamD) > 1e-9){ if (!sixAt(FL.S.lam)){ why.six = (why.six || 0) + 1; continue; } FL = fleetFor(travel); }
    const { boats, nBefore, S, opens, crossed, nQ } = FL;
    if (L - nQ < 1){ why.queue = (why.queue || 0) + 1; continue; }
    D.portTravel = PT ? travel : null; D.sPort = PT ? PT.s : null;
    const after = afterSteps(D), tail = tailSteps(D), aLo = Math.max(CFG.altMin, tail + 4), aHi = CFG.altMax;
    const fl = { trend: true, full: true, board: false, S, boats, tMark: (boats[nBefore] || {}).t, tFall: tO, minGap: Q.minGap, ghosts: [], tau: null };
    // (the price: with the port, every boat after the offer at its timetable, sch: the trend, no deviation; else what one knows)
    const Dk = { boats, fleet: fl, viewH: D.viewH, portTravel: D.portTravel }, need = n + 1;
    const st = PT ? (() => { const out = []; let prev = tO; for (const b of boats) if (b.t > tO){ const tx = Math.max(prev + 0.01, b.sch); out.push({ cost: (tx - prev) / sT, h: b.last ? 1 : P, last: b.last }); prev = tx; } return out; })() : beliefAt(Dk, tO);
    // the prices at the offer: the whole detour from the end of the queue (back to the entrance, then the road)
    // (2026-11-27) Q.posFair: the prices with one's place (altPos): one may walk back towards the entrance while the people in front cross
    const alt = (kk) => Q.posFair ? altPos(st, kk, after, need, bW) : altFixed(st, kk, after, need, 0), fair = alt(1), geo = alt(CFG.altPowLo), quad = alt(CFG.altPowHi);
    // ('high': the detour longer than the fair one by highPrem blocks, u of the way: staying is the better move at the offer
    // and switching becomes so after a number of boats that varies with it; the risk-averse bound, quad, was a few blocks)
    // (2026-11-24, the user: "no detour is too long now") the longer detour never longer than the map's longest road
    const M = altType === 'low' ? fair - u * (fair - geo) : altType === 'high' ? Math.min(aHi + bW, Q.highPrem ? fair + Q.highPrem[0] + u * (Q.highPrem[1] - Q.highPrem[0]) : fair + u * (Math.min(quad, aHi + bW) - fair)) : fair;
    const fairUp = altType === 'fair' && rngOf((seed ^ 0x3c6ef372) >>> 0)() < 0.5;
    const side = A => altType === 'low' ? A <= fair - 0.5 : altType === 'high' ? A >= fair + 0.5 : fairUp ? A > fair : A <= fair;
    let order = [0, -1, 1, -2, 2, -3, 3, -4, 4].map(o => Math.round(M) + o).filter(A => side(A) && A - bW >= aLo && A - bW <= aHi).sort((a, b) => Math.abs(a - M) - Math.abs(b - M));
    // (2026-11-26, the user: THE EIGHT VERSIONS, the walk back switched on or off) the same whole detour A from two entrances: E,
    // bW blocks back along the lane (its road A âˆ’ bW), and the place in the queue itself (gate 'here', its road A, no walk back).
    // A length is taken only if the map builds both
    const HERE = !!Q.hereGate, okHere = A => !HERE || (A - tail >= 1 && gateOK(D, place) && detourSpecs(D, place, A - tail).length > 0);
    let got = fromMapA != null ? { A: fromMapA, specs: fromMapSpecs } : null, clamped = false;
    if (!got) for (const A of order){ const sp = detourSpecs(D, E, A - bW - tail); if (sp.length && okHere(A)){ got = { A, specs: sp }; break; } }
    // (the road cannot be as short or as long as the price wants: the nearest the map builds, the day kept and marked)
    if (!got){ const all = []; for (let road = aLo; road <= aHi; road++) all.push(road + bW); all.sort((a, b) => Math.abs(a - M) - Math.abs(b - M));
      for (const A of all){ const sp = detourSpecs(D, E, A - bW - tail); if (sp.length && okHere(A)){ got = { A, specs: sp }; clamped = true; break; } } }
    if (!got){ why.detour = (why.detour || 0) + 1; continue; }
    const eMin = Math.min(...got.specs.map(s => s.e || 0)), sp0 = got.specs.filter(s => (s.e || 0) === eMin), spec = sp0[I(r, 0, sp0.length - 1)];
    let specHere = null; if (HERE){ const sh = detourSpecs(D, place, got.A - tail), eh = Math.min(...sh.map(s => s.e || 0)), sh0 = sh.filter(s => (s.e || 0) === eh); specHere = sh0[I(r, 0, sh0.length - 1)]; }
    { const has = A => detourSpecs(D, E, A - tail).length > 0; let lo = 1, hi = 250; while (lo < 250 && !has(lo)) lo++; while (hi > lo && !has(hi)) hi--; D.detourRange = [lo, hi]; }
    const road = got.A - bW, facts = stayFacts(st, got.A, after, need, 0), stayBest = Q.posFair ? Math.min(got.A, stayCostPos(st, got.A, 1, after, need, bW)) : stayCost(st, got.A, 1, after, need, 0);
    const g = { idx: E, back: bW, ahead: 0, A: got.A, spec, fair, geo, quad, target: fromMapA != null ? fromMapA : M, facts, stayBest, place, tU: tO, inFront: n, walkLeft: 0 };
    const gHere = HERE ? Object.assign({}, g, { idx: place, back: 0, spec: specHere }) : null;
    Object.assign(D, { fleet: fl, boats, opens, lastT: boats[boats.length - 1].t, when: 'queue', queue: nQ, queueOffer: n, windowBoats: 0, station: null, queueArr: nQ, sixWalk: crossed, crossedBefore: crossed,
      ahead: n, need, walkLeft: 0, tArr: null, tU: tO, dIdx: place, boatsAhead: boats.filter(b => b.t > tO).length, steps: st, after, tail, geo, fair, quad, target: M, A: road,
      facts, stayBest, walked: place, walkPre: E, walkBack: bW, waitBlocks: wait, crossedWaiting: opens.filter(o => o >= tO - wait * sT && o < tO).length, boatsWalking: boats.filter(b => b.t < tO - wait * sT).length, boatsWaiting: boats.filter(b => b.t >= tO - wait * sT && b.t < tO).length,
      tStart: tO - (place + wait) * sT, waitQueue: wait, queueAtArrival: n + opens.filter(o => o >= tO - wait * sT && o < tO).length, gate: Object.assign({ front: g, mid: g, back: g }, gHere ? { here: gHere } : {}), prox: bW, road, queueDrawn: n, proxDrawn: bW, detourDiff: 0, freeze: 0, clamped, truncStart: place - CFG.truncWalk, redraws: tries, why, b2: null, trendBoard: { lam: +S.lam.toFixed(3), gap0: +(S.lam * CFG.slotSteps * sT / S.d0).toFixed(2), d0: +S.d0.toFixed(3), tau: +S.tau.toFixed(2), alpha: +S.alpha.toFixed(3), floor: +S.floor.toFixed(3), sigma: S.sigma, fairTarget: +fT.toFixed(1) } });
    { const rj = rngOf((seed ^ 0x51ed27a3) >>> 0), jm = D.workDoor.x - (R + 2), uj = rj();
      D.join = uj < 0.25 ? 0 : uj < 0.4 ? Math.min(1, jm) : uj < 0.65 ? Math.min(2, jm) : jm;
      D.joinA = I(rj, 0, D.join); D.joinDy = I(rj, 2, 3); D.tail = tail - D.join;
      if ((spec && spec.e) || (specHere && specHere.e)){ D.join = 0; D.joinA = 0; D.tail = tail; } }
    D.detBus = []; D.thin = []; D.drop = null;
    if (CFG.debugFair) D._fairGrid = [0.25, 0.5, 1, 2, 4, 8, 16].map(l => [l, +fairOf(l).toFixed(1)]);
    if (flip) flipDay(D);
    scenery(D, rngOf(seed ^ 0x9e3779b9));
    return D;
  }
  return { failed: true, why };
}

// â”€â”€ a day's design (the same for the four versions) â”€â”€
// (2026-11-26: a day once designed is kept, by seed and type, so that the game, which checks each day before playing it, does
// not design it twice; the last 64)
const DAY_MEMO = new Map();
function designDay(seed, type){
  // (the key holds the settings of the boats before the offer too: the densities tool changes them between calls)
  if (CFG.design === 'queue'){ const Qm = CFG.queueDesign, k = seed + '|' + (type || '') + '|' + JSON.stringify([Qm.sCurve, Qm.preRamp, Qm.preCurveK, Qm.preStartMul, Qm.preEndGrowth, Qm.preGaps]); if (DAY_MEMO.has(k)) return DAY_MEMO.get(k);
    const D = designDayQ(seed, type); DAY_MEMO.set(k, D); if (DAY_MEMO.size > 64) DAY_MEMO.delete(DAY_MEMO.keys().next().value); return D; }
  const r = rngOf(seed), W = CFG.W, H = CFG.H, why = {}, P = pDie();
  const altType = type || CFG.altTypes[I(r, 0, CFG.altTypes.length - 1)], u = r();
  const when = 'walking';   // (2026-11-16, the user: the offer on the way, at any tile; until then drawn: on the way, in the queue, as the last in front leaves)
  const rb = rngOf((seed ^ 0x2b1d9e53) >>> 0); let two = rb() < CFG.bridge2.share;   // a second bridge: its own stream
  // (2026-11-19, the user: the second bridge removed, bridge2.off: its row still shapes the lane, no loop, no bridge)
  const wHalf = CFG.bridge2.off ? (I(rb, CFG.bridge2.walkMore[0] / 2, CFG.bridge2.walkMore[1] / 2), 0) : I(rb, CFG.bridge2.walkMore[0] / 2, CFG.bridge2.walkMore[1] / 2);   // walkMore = 2 Â· wHalf, drawn evenly once for the day
  const rq = rngOf((seed ^ 0x7f4a7c15) >>> 0), mDraw = I(rq, CFG.walkQueue[0], CFG.walkQueue[1]);   // (the offer on the way: 1â€“2 in the queue, as the offers on the way always had; 3â€“4 made staying longer than any detour the map holds)   // (and the people in the queue as one reaches it)   // the entrance's distance d: drawn once for the day, its own stream (never drawn again when a try fails: else the easy values win)
  // THE QUEUE AT THE START (2026-11-17, the user): drawn once for the day, its own stream, never from the dice. Every
  // check of room on the road (the offers, the entrance, the bus, the lane) uses it: the 6s rolled while one walks can
  // only shorten the queue, so no day is ever drawn again because of its dice
  // (2026-11-19, THE TREND) the people in front at the offer instead; the queue at the start is these plus the 6s before it
  const nDraw = CFG.trend ? I(rq, CFG.queueOffer[0], CFG.queueOffer[1]) : I(rq, CFG.queueStart[0], CFG.queueStart[1]);
  let mNow = mDraw;
  // the endowment d (2026-11-17, the user: "start from the endowment"; "most of the time long"): drawn once for the day
  // from its own stream, each d in proxD weighing d^proxPow. If no lane holds it after 40 tries, one block less (as the
  // queue above); D.proxDrawn keeps the draw
  const dDraw = (() => { const rp = rngOf((seed ^ 0x2545f491) >>> 0), ds = []; for (let d = CFG.proxD[0]; d <= CFG.proxD[1]; d++) ds.push(d);
    let x = rp() * ds.reduce((s, d) => s + Math.pow(d, CFG.proxPow), 0); for (const d of ds){ x -= Math.pow(d, CFG.proxPow); if (x < 0) return d; } return ds[ds.length - 1]; })();
  let dNow = dDraw;
  // (2026-11-20, the user: "nothing happens before the offer ahead of the entrance: lengthen the lane, at random, up to
  // 35") the blocks walked from home to the earlier offer, drawn evenly in walkPre, once for the day, its own stream (the
  // map only: never the dice); the lane is built to hold at least that many
  // (2026-11-24) with two runs of river two blocks apart, the bridge's column one short of the last: room east of it for the office and the railway (the runs drawn as the scenery draws them, map only)
  const rMax = CFG.R[1] - (I(rngOf(seed ^ 0x9e3779b9), CFG.riverRuns[0], CFG.riverRuns[1]) === 2 && CFG.riverGap > 3 ? 1 : 0);
  let wPre = I(rngOf((seed ^ 0x2d1b5a3f) >>> 0), CFG.walkPre[0], CFG.walkPre[1]); const wPreDrawn = wPre;
  // THE RAILWAY (2026-11-19, the user). A railway crosses the lane G blocks before the bridge and the detour; both level
  // crossings are shut until a train passes, at the offer. Everybody waits at the lane's barrier from the start of the
  // day (Q people, all in view: one knows how many); the 6s rolled meanwhile are lost. The train opens both barriers:
  // the people walk on to the bridge (G + 1 blocks; the 6s rolled on the way are lost too) and the detour can be taken.
  // The marked boat passes as the one 2d blocks behind reaches the queue; the S 6s between their arrival at the bridge
  // and the marked boat let S of them cross, so that the n left are in front of one at the marked boat: nobody in the
  // queue can cross before the other arrives. The boats are made first, around the marked boat (their gaps and dice
  // do not depend on the map), S counted, and the lane then built to hold Q = n + S at its barrier
  // (2026-11-19, option A, tried and taken back: the train stood at a station on the crossing through the dead time)
  // Past the barrier, at the bridge, in the full versions only: P people (the 6s before the offer, at most G) who cross
  // with them and are gone by the offer; the 6s before the offer beyond them, and those while the people walk from the
  // barrier to the bridge, are lost (the bridge comes down, nobody can reach it)
  // (2026-11-19, the user, later: "the train must already have passed when one decides") taken back: the barrier opens
  // as the train passes, at the offer, and the people behind it walk on; behind it n + S, S for the 6s between their
  // arrival at the bridge and the marked boat, counted from the boats made before the map. tBar = tO
  // THE STARTING DENSITY (2026-11-19, the user: "set the starting density on the number of people there"): the trend's
  // first gap a, for each day, from n and d alone (never from the dice): the sparsest a (from trendA, high to low) whose
  // fair detour, with the people expected at the barrier (n + the 6s expected in the 2d window), stays under trendFair
  const rail = CFG.rail || null;
  const aDay = !rail || !CFG.trendA ? null : (() => { const P6 = pDie(), sT = CFG.stepT, b = CFG.trend.b, af = 3 + 6 + 1;
    for (let a = CFG.trendA[1]; a >= CFG.trendA[0] - 1e-9; a -= 0.1){
      // (the people who count: the n still in front at the marked boat, the S having crossed in the window; the walk
      // from the entrance until then, the window included)
      const Qe = nDraw, st = [{ cost: 0.05 / sT, h: P6, last: false }];
      for (let m = 1; m <= CFG.beliefSlots; m++) st.push({ cost: Math.max(a, a + b * m) / sT, h: P6, last: false });
      const W = dNow + rail.G + 1;
      if (altArr({ st, q: Qe }, 1, af, W) <= CFG.trendFair) return +a.toFixed(2); }
    return CFG.trendA[0]; })();
  // THE TWO PHASES (2026-11-19, the user, last). Phase 1, walking, before the window: some people already at the bridge
  // cross with the 6s (the part the truncated versions cut); the others wait behind the level crossing. Phase 2, from the
  // offer: nobody can cross the bridge, and one sees how long it lasts: the train crosses the detour by its gate at the
  // offer (the detour opens) and then takes the whole dead time (2d blocks) to reach the lane's crossing and free them
  // (tBar); all walk on to the bridge and the marked boat passes as they get there (tC). Behind the barrier: the n who
  // will be in front of one at the marked boat. Every 6 of phase 2 is lost
  // (2026-11-19, evening, the user: "start from the state we want, go backward: every 6 spawns one person") THE QUEUE,
  // BACKWARD FROM THE MARKED BOAT: nDraw people in front of one when the marked boat passes; going back in time, every 6
  // rolled before it adds one person to the queue (the one it let cross). So at the later offer there are nDraw plus the
  // 6s of the 2d window (kWin): each 6 of the window is taken by someone in front, and the one already in the queue
  // cannot cross before the one walking arrives. Nothing is drawn again: the dice only add people. The boats around the
  // marked boat do not depend on the map, so the window's 6s are counted before it and the lane built to hold them
  // (2026-11-20, THE RAILWAY) the 6s before the train frees the people (d after the offer) and while they walk on to the
  // bridge are lost: only those from their arrival there (tUse) to the marked boat add people
  // (2026-11-20, the user: "you may shorten d, but not by much") when no lane can hold this day's walk before the offer
  // and its d, d one block shorter, at most proxCut blocks. Decided on the map alone: the lane is tried with the most
  // people the window could add (one for each boat in it, by the boats' times, never their dice), on a stream of its own
  if (CFG.trend && two){ const sT = CFG.stepT, rf0 = (seed ^ 0x3a9d1c55) >>> 0, flipF = rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare;
    const boatsWin = dd => { const w = (CFG.train ? dd : 2 * dd) * sT, from = -w, f = makeTrend(rngOf((seed ^ 0x1f2e3d4c) >>> 0), rngOf((seed ^ 0x5bd1e995) >>> 0), -w, 0, 0, -w - 5);
      return f.boats.filter(b => b.j < 0 && b.t > from).length; };
    const fits = dd => { const rf = rngOf(rf0), post = dd + nDraw + boatsWin(dd);
      for (let i = 0; i < 12; i++){ const R = I(rf, CFG.R[0], rMax), Y = I(rf, CFG.bridge2.Y[0], CFG.bridge2.Y[1]), Y2 = Y - I(rf, CFG.bridge2.gap[0], Math.min(CFG.bridge2.gap[1], Y - 5));
        if (makeLane2(rf, R, Y, Y2, wHalf, 0, { pre: dd + wPre, post, exact: true, fromHome: !!CFG.bridge2.off }, flipF)) return true; }
      return false; };
    // (and if no d down to proxCut fits, the walk before the offer shorter, a block at a time, the d drawn tried again)
    let ok = false;
    for (; !ok && wPre >= CFG.walkPre[0]; wPre -= ok ? 0 : 1){ for (let dd = dDraw; dd >= Math.max(CFG.proxD[0], dDraw - CFG.proxCut); dd--){ dNow = dd; if (fits(dd)){ ok = true; break; } } }
    if (!ok){ wPre = CFG.walkPre[0]; dNow = Math.max(CFG.proxD[0], dDraw - CFG.proxCut); } }
  // (2026-11-23, THE FREEZE) the river time from the offer to the marked boat is d moves, not 2d: the other d moves are the
  // freeze. The persons in front at the offer take the 6s of those d moves, so that nDraw are left at the marked boat
  const kWin = !CFG.trend ? 0 : (() => { const sT = CFG.stepT, w = (CFG.train ? dNow : 2 * dNow) * sT, from = rail ? -w + (dNow + rail.G + 1) * sT : -w;
    const f = makeTrend(rngOf((seed ^ 0x1f2e3d4c) >>> 0), rngOf((seed ^ 0x5bd1e995) >>> 0), -w, 0, 0, -w - 5);
    return f.boats.filter(b => b.j < 0 && b.t > from && b.open).length; })();
  const Tday = aDay == null ? null : { a: aDay }, railS = 0, nQ = nDraw + kWin;
  for (let tries = 0; tries < 4000; tries++){
    // (2026-11-17, the user: never cut it) d stays as drawn
    // (2026-11-16) with the queue as drawn the fair detour may never fit the map (two people in front: some 150 blocks,
    // the map holds altMax): after 20 lanes and fleets without a place, one person fewer. D.queueDrawn keeps the draw
    // (2026-11-17: the queue is the day's draw nDraw, never changed)
    if (two && tries >= 3000 && CFG.bridge2.share < 1) two = false;   // (only when days without a second bridge exist: no map with one fits this day)
    const R = I(r, CFG.R[0], rMax), Y = two ? I(r, CFG.bridge2.Y[0], CFG.bridge2.Y[1]) : I(r, CFG.Y[0], CFG.Y[1]);
    const Y2 = two ? Y - I(rb, CFG.bridge2.gap[0], Math.min(CFG.bridge2.gap[1], Y - 5)) : null;
    const roadFor = n => Math.max(n + 3, 2 * n + 1) + 1;   // the second bridge's road, for a queue of n on the first
    // the lane must hold the endowment past the fork: E âˆ’ d at least 3 past it, E + d at least offerGrace short of the queue
    const lane2 = two ? makeLane2(r, R, Y, Y2, wHalf, roadFor(nDraw), rail ? { pre: dNow + wPre, post: dNow + nQ + 1 + rail.G, exact: true, lim: R - 3 - rail.G, fromHome: !!CFG.bridge2.off } : CFG.trend ? { pre: dNow + wPre, post: dNow + nQ, exact: true, fromHome: !!CFG.bridge2.off } : { pre: dNow + 3, post: dNow + nDraw + CFG.offerGrace }, rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare) : null; if (two && !lane2){ why.lane = (why.lane || 0) + 1;
      // (2026-11-20) after 12 maps without room (each tries 400 lanes), the walk before the offer a block shorter (never
      // below walkPre[0]); d stays: it was set above on the map alone
      if (CFG.trend && why.lane % 12 === 0 && wPre > CFG.walkPre[0]) wPre--;
      continue; }
    const path = two ? lane2.path : makeLane(r, R, Y, 3), L = path.length - 1, pathIdx = new Map(path.map((c, i) => [c[0] + ',' + c[1], i]));
    const D = { seed, type: altType, u, W, H, R, Y, path, pathIdx, L, homeDoor: { x: path[0][0], y: path[0][1] },
      work: { x: R + 4, y: Y - 3 }, workDoor: { x: R + 5, y: Y - 1 } };
    D.viewH = riverView(seed, R, rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare ? H - 1 - Y : Y, rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare);   // seconds of boats in view at the bridge (the map as drawn, turned or not)
    // the quiet: no boat until both versions can stand at the bridge, walking straight ('front' starts 2d blocks later)
    // (2026-11-16: a quiet up to the bridge made staying too long for any detour the map can hold: every day failed. Off)
    // (2026-11-17: the dice stay on r. On their own stream, fixed for the day, a day with several 6s on the way failed the
    // fork's test at every try: 6 s a day, some days none)
    // (2026-11-17, the user: "nothing may fail") ONE DRAW OF EVERYTHING THE DICE TOUCH. The tries above and below are of
    // the map alone (lane, entrance): they never look at the boats or the dice. The fleet is drawn once, after the map
    // is fixed, from its own stream, and nothing after it can throw the day away
    let ahead, m, n, tArr = null, tU, dIdx, walkLeft, prox;
    // THE OFFER (2026-11-16, the user): on the way, at any tile of the lane, before one reaches the queue. The queue: m
    // people (queueArr) when one would reach it walking straight from home, plus those the bridge lets through meanwhile.
    // The entrance d blocks from where one stands (PROXIMITY below), d drawn evenly in proxD; the place drawn evenly
    // among the tiles where an entrance d blocks behind can stand and 2d blocks behind is still on the lane (past the
    // second bridge's fork). Then the window: from when the one in 'back' could reach the bridge to when the one in
    // 'front' could, no boat that could be one's own turn may come (both miss what comes and goes before either arrives;
    // both stand at the bridge for what comes after). If it does, the place is drawn again (d stays as drawn for the day).
    const sT = CFG.stepT, wT = CFG.windowT;
    n = nQ;
    if (n > L - 4){ why.queue = (why.queue || 0) + 1; continue; }
    const fk0 = two && !CFG.bridge2.off ? lane2.fork : -99;
    // the bus to a place p must never run into the queue: the queue never reaches further back than at the start
    const busFits = p => p <= L - n - (rail ? rail.G + 1 : 0);   // (L âˆ’ n: the end of the queue at the start; with the railway, at its barrier)
    // the second bridge's road must hold its queue: known now, before any place is looked at
    // (2026-11-17, the user: a garbage rule) the day was thrown away when the second bridge's road could not hold a queue
    // made for the first bridge's n; n grows with every 6 while one walks, so the days kept had almost no 6 before the offer
    // (3.6% on 150 days). Gone: the second bridge's queue is cut to its road (below)
    // THE OFFER AND THE ENDOWMENT (2026-11-16 evening, the user). The versions are the same day, walked from home; the
    // detour is offered as one reaches a tile of the lane (not on a timer): d blocks before its entrance E ('front': the
    // entrance ahead) or d blocks past it ('back': the entrance behind). Bounds: home for the earlier offer (E âˆ’ d at least
    // 2, and past the second bridge's fork) and the bridge for the later one (E + d at least `offerGrace` blocks short of
    // the queue as it is then: nobody can have crossed). Every (E, d) that fits, d from proxD[0] up, drawn with weight dÂ²
    // (the user: the long endowments count much more), among those where the fair detour, priced at E, fits the map.
    // (2026-11-17, the user: "start from the endowment, then pick the entrance at random") d is the day's own draw (dNow,
    // drawn once before the tries); the entrance E is drawn evenly among the tiles where that d fits
    const aft = afterSteps(D), tl = tailSteps(D), pairs = [];
    // the lengths the detour may take from an entrance: the shortest road it can have, the longest the map holds
    // THE THREE OFFERS (2026-11-18, the user, last). The entrance E anywhere on the lane past the fork; the offer comes
    //   'front' d blocks before the entrance        'mid' at the entrance        'back' d blocks past it
    // (the later at least offerGrace blocks short of the queue)
    const aLo0 = Math.max(CFG.altMin, tl + 4), aHi0 = CFG.altMax, cq = L - n - (rail ? rail.G + 1 : 0);
    for (let E = 3; E < L; E++){ if (!gateOK(D, E) || Math.abs(E - fk0) < 2) continue;
      const d = dNow, a = E - d, b = E + d; if (a < 2 || a - fk0 < 3) continue;
      // (2026-11-19, the user) with the trend the later offer is in the queue, right before the bridge: E + d = L âˆ’ n
      if (CFG.trend ? b !== cq : b > cq - CFG.offerGrace) continue;
      if (!busFits(a) || !busFits(E) || !busFits(b)) continue;
      if (cq * sT > CFG.offerMaxT) continue;   // (the offer within a minute: the map alone)
      // (2026-11-17) an entrance from which the map can build a detour of some length in the range: the map alone
      { let ok = 0; for (let A = aLo0; A <= aHi0; A += 3) if (detourSpecs(D, E, A - tl).length || detourSpecs(D, E, A + 1 - tl).length) ok++;
        if (!ok) continue; }
      pairs.push({ E, d, w: 1 }); }
    if (!pairs.length){ why.place = (why.place || 0) + 1; continue; }
    // (2026-11-17, the user: "price the detour at the moment of the offer") each version's detour is priced with what one
    // sees at its own offer (the boats seen so far and those in view), from where one stands then: the fair detour from the
    // place p (blocks to work), the queue as it is then, the blocks still to walk to it
    // whether the fair detour at place p lies within [lo, hi], without computing it: staying minus the detour falls as the
    // detour grows, so the fair value is at most hi when staying costs no more than a detour of hi, and at least lo when
    // staying costs more than a detour of lo (2026-11-17: two costs instead of the 26 of the fair value; the same answer)
    // the entrance: drawn evenly among the tiles where it fits (the map alone)
    const c = pairs[I(r, 0, pairs.length - 1)];
    // the second bridge's road: straight east from the fork (makeLane2) along row Y2 to the river (the map alone)
    let b2 = null;
    if (two && !CFG.bridge2.off){ const fk = lane2.fork, xf = path[fk][0], p2 = [], east = [[R + 2, Y2], [R + 3, Y2]];
      for (let x = xf + 1; x <= R - 1; x++) p2.push([x, Y2]);
      for (let y = Y2 + 1; y < Y; y++) east.push([R + 3, y]);
      b2 = { Y2, fork: fk, walkMore: 2 * wHalf, path: p2, east, L: p2.length - 1, idx: new Map(p2.map((c, i) => [c[0] + ',' + c[1], i])) }; }
    // THE FLEET, once (its own stream: the same draws however many maps were tried before)
    // (2026-11-17, the user: "the marked boat the first of the fleet, the rest following") the curve starts falling at its
    // full pace from the common boat (as one with the entrance ahead reaches the queue, the queue at the start: by the map
    // alone); at most one halving per person in the queue at the start
    // (2026-11-17, the user: "no boat until the marked one") the fleet starts with the common boat, an instant after one
    // with the entrance ahead reaches the queue (nobody crosses before it, so the queue is still the one at the start)
    // (2026-11-18, the user: "the boats d ahead in the middle version") the same decision in all three: from the offer,
    // the first boat comes after W + 2d blocks before the entrance and past it, W + d at it (W: from the place past it
    // to the queue). Walking straight from home, 'front' and 'mid' reach the queue as the common boat passes (tC);
    // 'back' reaches it 2d earlier and waits. tO: the river moment of the 'back' offer (its river starts at the day's start)
    // (2026-11-23, THE FREEZE) from the offer the world stands still for frz = d of one's moves (the train crosses the iron
    // bridge, which is down): the river's clock loses frz moves. The marked boat passes as the one with the entrance ahead
    // reaches the queue: Wp + 2d moves after the offer, of which frz without river: Wp + 2d âˆ’ frz of river. tO is the same
    const frz = CFG.train ? c.d : 0, Wp = L - n - (c.E + c.d), tC = (L - n + 2 * c.d - frz) * sT, tO = tC - (Wp + 2 * c.d - frz) * sT;
    // THE PACE OF THE FALL (2026-11-19, the user: "the falloff quick, converging within 6 boats to a detour worth taking at
    // the bridge"). From the map and the curve alone (the boats each slot is expected to hold, never the boats drawn or
    // their dice): the detour priced at the entrance as the day's type sets it; staying minus switching there (V0); then,
    // first in line at the bridge right after the expected 6th boat, staying minus switching (back to the entrance, then
    // the road). tau: the slowest fall that brings the second up to V0 (CFG.fallBoats boats); the fastest if none does
    let tauFit = null;
    const tauFor = p => {
      const slotT = CFG.slotSteps * sT, P = pDie(), NB = CFG.beliefSlots, Wm = L - n - c.E;
      // (fallFit 'tau': the pace searched, the floor drawn; 'floor': the pace fixed at fallTauFix, the floor searched)
      const byFloor = CFG.fallFit === 'floor', par = x => byFloor ? { tau: CFG.fallTauFix, floor: x } : { tau: x, floor: p.floor };
      const dens = (x, s) => { const q = par(x); return Math.min(0.97, fleetD({ d0: p.d0, tau: q.tau, alpha: p.alpha, floor: q.floor }, s)); };
      const stFrom = (tau, s0, first) => { const st = first ? [{ cost: 0.05 / sT, h: P, last: false }] : []; for (let s = s0 + 1; s <= s0 + NB; s++) st.push({ cost: slotT / sT, h: dens(tau, s) * P, last: false }); return st; };
      const gapAt = tau => {
        const a = { st: stFrom(tau, 0, true), q: n }, f1 = altArr(a, 1, aft, Wm), lo = Math.max(CFG.altMin, tl + 4), hi = CFG.altMax;
        let M = f1; if (altType === 'low') M = f1 - u * (f1 - altArr(a, CFG.altPowLo, aft, Wm)); else if (altType === 'high') M = f1 + u * (Math.min(altArr(a, CFG.altPowHi, aft, Wm), CFG.altMax) - f1);
        const road = Math.min(hi, Math.max(lo, M)), V0 = stayArr(a, road, 1, aft, Wm) - road;
        let cum = 1, sj = 0; while (cum < CFG.fallBoats && sj < 2000){ sj++; cum += dens(tau, sj); }
        // (as the participant sees it, beliefAt: the slots in view at the curve, beyond them the rate seen so far)
        const vS = Math.floor(D.viewH / slotT); let seen = 1; for (let s = 1; s <= sj + vS; s++) seen += dens(tau, s);
        const rate = Math.min(0.97, seen / (sj + vS + 1)), stB = [];
        for (let s = sj + 1; s <= sj + NB; s++) stB.push({ cost: slotT / sT, h: (s <= sj + vS ? dens(tau, s) : rate) * P, last: false });
        const det = road + (L - c.E), stay = stayCost(stB, det, 1, aft, 1, 0);
        return { V0, gap: stay - det }; };
      // (fallTarget 'offer': back to V0; 'even': back to V0 but no further than indifference, min(V0, 0): from the bridge
      // staying minus switching can never exceed the wait for the next boat, one can always see it and then switch)
      const ok = tau => { const g = gapAt(tau); return g.gap >= (CFG.fallTarget === 'even' ? Math.min(g.V0, 0) : g.V0); };
      // (the slowest pace, or the highest floor, that still gets there)
      let lo = byFloor ? CFG.fallFloor[0] : CFG.fallTau[0], hi = byFloor ? Math.min(p.floor, CFG.fallFloor[1]) : CFG.fallTau[1], x;
      if (ok(hi)) x = hi; else if (!ok(lo)) x = lo; else { for (let it = 0; it < 20; it++){ const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } x = lo; }
      const out = par(x); tauFit = { tau: +out.tau.toFixed(3), floor: +out.floor.toFixed(4), ok: ok(x) }; return out; };
    // (2026-11-19, THE TREND) the boats from river time 0 (one in 'back' sets off from home), their dice on their own stream
    // (epsMin: the bus's ride to the earlier place, a block of walking, and the slack, so that the bus rides after the
    // last boat before the offer and one sees nobody cross from it)
    const epsMin = (c.E - c.d) * CFG.busTicks * 0.025 + 2 * sT + 0.5;
    // (with the railway: the boats made before the map, moved so that the marked boat passes at tC; those before the
    // day's start dropped; the 6s usable only once the people can be at the bridge, tUse)
    // (2026-11-20) the barrier opens d after the offer (tBar: the train's last car past the lane's crossing); the people
    // reach the bridge G + 1 blocks later (tUse); the 6s from then on are theirs (the queue built backward)
    const tBar = rail ? tO + c.d * sT : null, tUse = rail ? tBar + (rail.G + 1) * sT : null;
    // (2026-11-24, the user: "the fair alternative") THE PACE OF THE PARETO FALL, as tauFor did for the old fleet. From the
    // map and the curve alone (each boat at the curve's mean gap, never the shocks or the dice): the road priced at the
    // entrance as the day's type sets it, staying minus switching there (V0); then, at the bridge right after the
    // fitBoats-th boat from the marked one, none of them a 6 (the same people in front), staying minus switching (back to
    // the entrance, then the road). tau: the slowest fall that brings the second up to min(V0, 0); the fastest if none does.
    // The day's tau is still drawn (the stream unchanged) and then replaced
    let paretoFit = null;
    const trendFit = CFG.trend && CFG.trend.d0 != null && CFG.trend.fitBoats ? S => {
      const P = pDie(), Wm = L - n - c.E, k = CFG.trend.fitBoats, NB = CFG.beliefSlots + 40 + k;
      const meanBoats = tau => { const Sx = Object.assign({}, S, { tau }), ts = [tC + 0.05]; while (ts.length < NB){ const t = ts[ts.length - 1]; ts.push(t + Math.max(CFG.trend.minGap, trendMean(Sx, t - tO))); } return ts; };
      const stOf = (ts, from, t0) => { const st = []; let prev = t0; for (let i = from; i < ts.length; i++){ st.push({ cost: (ts[i] - prev) / sT, h: P, last: false }); prev = ts[i]; } return st; };
      const gapAt = tau => { const ts = meanBoats(tau), a = { st: stOf(ts, 0, tC), q: n, wx: 0 }, f1 = altArr(a, 1, aft, Wm), lo = Math.max(CFG.altMin, tl + 4), hi = CFG.altMax;
        let M = f1; if (altType === 'low') M = f1 - u * (f1 - altArr(a, CFG.altPowLo, aft, Wm)); else if (altType === 'high') M = f1 + u * (Math.min(altArr(a, CFG.altPowHi, aft, Wm), CFG.altMax) - f1);
        const road = Math.min(hi, Math.max(lo, M)), V0 = stayArr(a, road, 1, aft, Wm) - road, det = road + Wm, stay = stayCost(stOf(ts, k, ts[k - 1]), det, 1, aft, n + 1, 0);
        return { V0, gap: stay - det }; };
      const ok = tau => { const g = gapAt(tau); return g.gap >= Math.min(g.V0, 0); };
      let lo = CFG.trend.fitTau[0], hi = CFG.trend.fitTau[1], x;
      if (ok(hi)) x = hi; else if (!ok(lo)) x = lo; else { for (let it = 0; it < 20; it++){ const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } x = lo; }
      paretoFit = { tau: +x.toFixed(3), ok: ok(x) }; return x; } : null;
    const fl = rail ? makeTrend(rngOf((seed ^ 0x1f2e3d4c) >>> 0), rngOf((seed ^ 0x5bd1e995) >>> 0), tO, tC, 0, 0, Tday)
      : CFG.trend ? makeTrend(rngOf((seed ^ 0x1f2e3d4c) >>> 0), rngOf((seed ^ 0x5bd1e995) >>> 0), tO, tC, Math.max(epsMin, (L - n) * CFG.busTicks * 0.025 + 2 * sT + 0.5), undefined, trendFit ? { fit: trendFit } : undefined)
      : makeFleet(rngOf((seed ^ 0x1f2e3d4c) >>> 0), 0, D.viewH, tC, undefined, n, CFG.fleetFromCommon ? tC + 0.05 : null, CFG.fallBoats ? tauFor : null), boats = fl.boats, six0 = boats.filter(b => b.open && !b.last).map(b => b.t);
    // (THE RAILWAY) the 6s that let someone cross: the first P before the offer (the people at the bridge), then those
    // from the marked boat on; the rest are lost
    // (two abreast on each of the G tiles between the barrier and the bridge)
    const railP = rail ? Math.min(2 * rail.G, six0.filter(o => o < tO).length) : 0;
    const opens = rail ? six0.filter(o => o < tO).slice(0, railP).concat(six0.filter(o => o > tUse)) : six0;
    const before = x => opens.filter(o => o < x).length;
    // THE QUEUE AT THE START (2026-11-19, the user: "start from the people in front at the end, then fill in backwards the
    // others the 6s would have let through"): the n in front at the offer plus one for each 6 before it. Nobody is
    // drawn again: the dice only add people
    // THE STATION (2026-11-19, the user: "people coming from a station, already on their way, who reach the bridge before
    // you and take the boats of the window"). One for each 6 between the offer and the marked boat (S): they come up from
    // an underground station by the bridge and wait beside its head, all there before the offer; they cross with those
    // 6s, after the people of the lane who were there before them, before the n still in front at the marked boat. So
    // nobody in the queue can cross before the one walking arrives: the two versions have the same chances. The lane's
    // queue at the start: the n plus one for each 6 before the offer. Crossing order: P1 of the lane, S of the station, n
    const tMk = CFG.trend ? (boats.find(b => b.j === 0) || { t: tC }).t : null;
    const stS = CFG.trend && CFG.station && !rail ? opens.filter(o => o > tO && o < tMk - 1e-9).length : 0, stP1 = CFG.trend && !rail ? before(tO) : 0;
    const nS = rail ? railP + n : CFG.trend ? n + stP1 + stS : n, station = CFG.trend && CFG.station && !rail ? { P1: stP1, S: stS } : null;
    // the lane's people still waiting at t (where one stands in the queue): all minus those of the station
    const laneQ = t => queueAt({ queue: nS, opens, lastT: boats[boats.length - 1].t, station }, t, true);
    const Dq = { queue: nS, opens, lastT: boats[boats.length - 1].t };
    const DA = { queue: nS, opens, lastT: boats[boats.length - 1].t, boats, fleet: fl, viewH: D.viewH };   // (for atArrival)
    {
      // THE GAP (2026-11-17, the user: "nobody crosses between the two offers"; option a). No boat passes the bridge
      // between the earlier and the later offer: the boats of that stretch of time are taken out of the fleet, whatever
      // their dice (chosen by time alone), so that both versions face the same queue and nothing can be selected on the dice
      // THE SAME RIVER AT BOTH OFFERS (2026-11-17, the user: "offer before the entrance: you walk 2d and reach the boat;
      // offer after it: you wait 2d and that same boat comes"). Both offers come at the same moment of the river, tB (when
      // one walking straight from home reaches the later place, E + d); in the version with the entrance ahead the river
      // starts 2d blocks of walking later (viewOf), so that one reaches the earlier place, E âˆ’ d, at that same moment. No
      // boat passes the bridge in the next 2d blocks of time (taken out by time alone, whatever their dice); the first
      // boat after them passes exactly 2d blocks after tB (moved, its die unchanged): ahead, one walks 2d and is at the
      // later place as it passes; behind, one waits 2d and it comes. The queue at both offers is the same
      // (2026-11-17, the user, last: "dropped after the entrance: I walk to the bridge (boats may pass, I do not catch
      // them), then wait 2d without boats, and the common boat comes; dropped before it: I walk to the bridge, the last 2d
      // of it being those without boats, and the common boat comes") From the common moment both walk to the queue; the
      // one with the entrance behind reaches it at tArr (walking straight, the queue as it then is); for the next 2d blocks
      // of time no boat passes (taken out by time alone); the common boat then passes as the one with the entrance ahead
      // arrives (moved there, its die unchanged): from then on the two versions are the same
      // (2026-11-18) no boat before the common one (the fleet starts with it): A, B and C have the same chances to cross
      { if (boats.length && !boats[0].last && Math.abs(boats[0].t - (tC + 0.05)) < 1e-6) boats[0].aligned = true;
        if (CFG.trend){ const b0 = boats.find(b => b.j === 0); if (b0) b0.aligned = true; }   // (the trend: the first boat after the offer)
        // THE BOATS FROM THE SECOND ON (2026-11-17, the user: "boat 2 later, so that the expectation is again 67, or 68
        // with a falloff"). The expected effort at the offer (watching the boats on screen and switching when better,
        // with the detour priced there) is the reference; after each boat from the marked one on, the next boat and all
        // that follow are moved later (never earlier) until the expected effort at the bridge is the reference plus
        // CFG.fleet.rise blocks per boat. By time alone: the dice are not touched
        if (CFG.fleet.rise != null){ const all = boats.concat(fl.ghosts || []), relast = () => { Dq.lastT = DA.lastT = boats[boats.length - 1].t; };
          const tO = (c.E + c.d) * sT, qO = queueAt(Dq, tO), WE = Math.max(0, L - qO - c.E), A0 = altArr(atArrival(DA, tO, qO, WE), 1, aft, WE), S0 = stayArr(atArrival(DA, tO, qO, WE), A0, 1, aft, WE);
          const i0 = all.findIndex(b => b.aligned), slotMin = CFG.slotSteps * CFG.stepT; let k = 0;   // (boats at least one slot, 2.4 s, apart)
          for (let i = i0; i >= 0 && i < all.length - 1 && k < CFG.fleet.riseBoats; i++, k++){ const t = all[i].t, q = queueAt(Dq, t + 0.01), det = Math.max(1, (L - q - c.E) + A0 - c.d);
            const S = dt => { const st = []; let prev = t; for (let j = i + 1; j < all.length; j++){ const bt = all[j].t + dt; if (bt > t + D.viewH || st.length >= (CFG.expectBoats === 'need' ? q + 1 : (CFG.expectBoats || 1e9))) break; st.push({ cost: (bt - prev) / sT, h: P, last: false }); prev = bt; }
              return st.length ? stayCost(st, det, 1, aft, q + 1, 0) : det; };
            // (later or earlier, at least slotMin after the boat just passed; the reference stops just under the detour as
            // seen from the bridge, which staying can never exceed)
            const target = Math.min(S0 + (k + 1) * CFG.fleet.rise, det - 0.5), dMin = t + slotMin - all[i + 1].t;
            let lo = dMin, hi = D.viewH; if (S(lo) >= target) hi = lo; else if (S(hi) < target) lo = hi; else for (let it = 0; it < 22; it++){ const mid = (lo + hi) / 2; if (S(mid) < target) lo = mid; else hi = mid; }
            const sh = (lo + hi) / 2; for (let j = i + 1; j < all.length; j++) all[j].t += sh; }
          opens.length = 0; for (const b of boats) if (b.open && !b.last) opens.push(b.t); relast(); } }
      prox = c.d; dIdx = c.E + c.d; tU = tO; ahead = queueAt(Dq, tU); walkLeft = Wp; }
    m = queueAt(Dq, (L - n) * sT);   // (the people still in the queue when one would reach its end walking straight)
    // PROXIMITY (2026-11-16, the user: "the walk back was wrong"): one entrance to the detour, at lane tile E = dIdx âˆ’ d.
    //   gate 'back'   one stands at dIdx (the place of the offer); the entrance is d blocks behind
    //   gate 'front'  one stands at dIdx âˆ’ 2d, d blocks before the entrance (the day starts later, so that walking
    //                 straight from home one is there at tU: 2d blocks less walked)
    // The detour costs d + the road from E in both. Once the one in 'front' has caught up, the decision is the same again
    // (THE OFFER above: no boat that could be one's turn between the two arrivals at the bridge). No boat is moved.
    // the offer, from there
    const next = boats.filter(b => b.t > tU), after = afterSteps(D), need = ahead + 1, sixWalk = before(tU);
    // the boats ahead as one knows them at the offer (beliefAt: those in view, then the fleet's curve, endless)
    const st = beliefAt({ boats, fleet: fl, viewH: D.viewH }, tU);
    // the three prices (WT_S rule B); with people in front and the bus, knowing that it will cancel each of them (neutralPrice)
    // (only the bound the day's type needs is computed here, the other once the day is kept: the same numbers)
    const priceIn = (bus, ks) => { if (need > 1 && bus) return neutralPrice(st, after, need, walkLeft, ks).price; const o = {}; for (const k of ks) o[k] = altFixed(st, k, after, need, walkLeft); return o; };
    const tail = tailSteps(D), okGate = i => i >= 2 && i < dIdx && gateOK(D, i) && !(b2 && Math.abs(i - b2.fork) < 2);
    const ds = [prox], dWant = prox;
    const fairUp = altType === 'fair' && rngOf((seed ^ 0x3c6ef372) >>> 0)() < 0.5;
    // the detour for one setting of the bus: its prices, M (drawn in its band), and a length A both gates can build
    const plan = bus => {
      const p = priceIn(bus, altType === 'low' ? [1, CFG.altPowLo] : altType === 'high' ? [1, CFG.altPowHi] : [1]), fair = p[1], geo = p[CFG.altPowLo], quad = p[CFG.altPowHi];
      const M = altType === 'low' ? fair - u * (fair - geo) : altType === 'high' ? fair + u * (Math.min(quad, CFG.altMax) - fair) : fair;   // the map holds no detour beyond altMax: the high band stops there
      if (M < CFG.altMin || M > CFG.altMax) return { why: 'out_of_bounds' };
      // whole blocks, at least half a block on its side of the fair value, and a length both gates can build
      const side = A => altType === 'low' ? A <= fair - 0.5 : altType === 'high' ? A >= fair + 0.5 : true;
      // the lengths to try, nearest to M first (2026-11-15: the order was base, baseâˆ’1, base+1, â€¦: where the map could not
      // build base, the shorter came first, and 'fair' detours came out below the fair value twice as often as above).
      // A 'fair' detour cannot always be exactly fair: on the map a detour has the parity of its gate's distance to work, so
      // the nearest buildable length is often a block off. It is taken below or above the fair value with equal chance (a
      // coin of its own), so that at the offer staying and switching are each the better move on half of the fair days.
      const near = (a, b) => Math.abs(a - M) - Math.abs(b - M);
      let order = [0, -1, 1, -2, 2, -3, 3, -4, 4].map(o => Math.round(M) + o).filter(A => side(A) && A >= CFG.altMin && A <= CFG.altMax).sort(near);
      if (altType === 'fair') order = order.filter(A => fairUp ? A > M : A <= M);   // only the side drawn: if it cannot be built, the day is drawn again
      const dl = ds.slice().sort((a, b) => Math.abs(a - dWant) - Math.abs(b - dWant) || a - b);   // the d drawn, else the nearest the map allows
      for (const A of order) for (const d of dl){ const E = dIdx - d; if (!okGate(E)) continue;
        const specs = detourSpecs(D, E, A - d - tail); if (specs.length) return { fair, geo, quad, M, pick: { A, d, E, specs } }; }
      return { why: 'no_detour' }; };
    // (2026-11-15, the user: a seed must give the same day with the bus on the detour or without) a day is kept only if its
    // detour fits with the bus and without it: the map, the boats, the queue and the offer are then the same either way,
    // and only the detour's length (priced with the bus or not) and the bus itself differ
    // (2026-11-16: the bus is off in the game, and its price was most of the time a day takes to make: priced only when it is on)
    // (2026-11-17: no longer one detour priced at the entrance (plan, above, kept for the bus); each version's, below)
    let bad = null; const pick = { E: c.E, d: c.d };
    // EACH VERSION PRICED AT ITS OWN OFFER (2026-11-17, the user). The entrance E and d are the day's; the detour's road
    // from E is built for each version so that, from where one stands at that version's offer, the detour costs M (its
    // type's value, the same u and the same coin for 'fair'), priced with the boats seen until then and those in view, the
    // people in front then and the blocks still to walk. The two versions may then have roads of different lengths.
    const perGate = {};
    for (const [g, place] of [['back', pick.E]]){   // (priced at the entrance; the expected effort of each version below)
      // (2026-11-23) at the entrance, reached d moves after the offer: the freeze has run its d moves (what is left: frzE)
      const tOf = tC - (Wp + 2 * pick.d - frz) * sT, frzE = Math.max(0, frz - pick.d), tg = tOf + Math.max(0, pick.d - frz) * sT, qg = queueAt(Dq, tg), Wg = rail ? Math.round((tC - tg) / sT) : Math.max(0, L - laneQ(tg) - place), ag = atArrival(DA, tg, qg, Wg, tOf, frzE, CFG.train ? tC : undefined);   // (priced at the 'mid' offer, at the entrance)   // (at the entrance, with the river as both offers see it)   // (2026-11-17, the user) the participant's expectation, from the moment they would reach the bridge, the walk counted
      const WbG = CFG.train ? Math.max(0, L - n - pick.E) : undefined, ks = [1, CFG.altPowLo, CFG.altPowHi], pr = {}; for (const k of ks) pr[k] = altArr(ag, k, after, Wg, WbG);
      const fg = pr[1], geog = pr[CFG.altPowLo], quadg = pr[CFG.altPowHi];
      // (2026-11-17, clampDetour) the shortest road the entrance can have, and the longest the map holds: a price outside
      // them is cut to them (D.clamped), the day is not drawn again
      // (2026-11-18) priced at the entrance (offer A): the detour is the road from E to work, A of A
      const aLo = Math.max(CFG.altMin, tail + 4), aHi = CFG.altMax;
      let Mg = altType === 'low' ? fg - u * (fg - geog) : altType === 'high' ? fg + u * (Math.min(quadg, CFG.altMax) - fg) : fg, cut = false;
      if (Mg < aLo || Mg > aHi){ if (!CFG.clampDetour){ bad = 'out_of_bounds'; break; } Mg = Math.min(aHi, Math.max(aLo, Mg)); cut = true; }
      const side = A => cut ? true : altType === 'low' ? A <= fg - 0.5 : altType === 'high' ? A >= fg + 0.5 : true;
      // (a cut detour: the nearest length the map can build, anywhere between the bounds)
      const span = cut ? Array.from({ length: aHi - aLo + 1 }, (_, i) => aLo + i) : [0, -1, 1, -2, 2, -3, 3, -4, 4].map(o => Math.round(Mg) + o);
      let order = span.filter(A => side(A) && A >= aLo && A <= aHi).sort((a, b) => Math.abs(a - Mg) - Math.abs(b - Mg));
      if (altType === 'fair' && !cut) order = order.filter(A => fairUp ? A > Mg : A <= Mg);
      if (cut) D.clamped = true;
      // the shortest and longest detours the map can build from this entrance (for the lab)
      { const has = A => detourSpecs(D, pick.E, A - tail).length > 0; let lo = 1, hi = 250; while (lo < 250 && !has(lo)) lo++; while (hi > lo && !has(hi)) hi--; D.detourRange = [lo, hi]; }
      let got = null; for (const A of order){ const sp = detourSpecs(D, pick.E, A - tail); if (sp.length){ got = { A, specs: sp }; break; } }
      // (never drawn again: the nearest length the map can build anywhere in the range; the entrance was chosen so that one exists)
      if (!got){ const all = Array.from({ length: aHi - aLo + 1 }, (_, i) => aLo + i).sort((a, b) => Math.abs(a - Mg) - Math.abs(b - Mg));
        for (const A of all){ const sp = detourSpecs(D, pick.E, A - tail); if (sp.length){ got = { A, specs: sp }; D.clamped = true; break; } } }
      if (!got){ bad = 'no_detour'; break; }
      // (2026-11-17, the user: an ugly bend east of the river on a day that did not need it) the shapes with the smallest
      // bend east of the river (none if any shape without one has this length), one of them at random
      const eMin = Math.min(...got.specs.map(s => s.e || 0)), sp0 = got.specs.filter(s => (s.e || 0) === eMin);
      perGate[g] = { A: got.A, spec: sp0[I(r, 0, sp0.length - 1)], fair: fg, geo: geog, quad: quadg, target: Mg,
        facts: factsArr(ag, got.A, after, Wg), stayBest: stayArr(ag, got.A, 1, after, Wg) }; }
    if (bad){ why[bad] = (why[bad] || 0) + 1; continue; }
    // (2026-11-17, the user: "those blocks are walked anyway"; "price it at the centre") ONE detour for both versions,
    // priced at the entrance, halfway between the two offers (the walk counted from there), the same road from the
    // entrance; each version gets its own expected effort of staying at its offer (d blocks more ahead, d less behind)
    // (2026-11-18) the same road from E for A, B and C; from where each stands the detour adds the walk back to E
    // (0, d, D); each its own expected effort of staying at its offer (the same river moment tU)
    // (2026-11-18) place of each offer, the walk to the entrance from there (on or back), and its river moment
    const tOf2 = tC - (Wp + 2 * pick.d - frz) * sT;
    const V3 = { front: { p: pick.E - pick.d, x: pick.d, t: tOf2, back: 0, ahead: pick.d },
      mid: { p: pick.E, x: 0, t: tOf2 + Math.max(0, pick.d - frz) * sT, back: 0, ahead: 0 },
      back: { p: pick.E + pick.d, x: pick.d, t: tOf2, back: pick.d, ahead: 0 } }, road = perGate.back.A;
    // (switching from the bridge: back to the entrance, L âˆ’ q âˆ’ E blocks, then the road; the same for the three)
    // (the railway: priced from the marked boat on, when the scenarios are the same: the blocks until then, the S gone)
    { const b = perGate.back; for (const g of ['front', 'mid', 'back']){ const v = V3[g], p = v.p, Ag = road + v.x, tf = v.t, qf = queueAt(Dq, tf), frzG = g === 'mid' ? Math.max(0, frz - pick.d) : frz, Wf = rail ? Math.round((tC - tf) / sT) : Math.max(0, L - laneQ(tf) - p), af = atArrival(DA, tf, qf, Wf, V3.front.t, frzG, CFG.train ? tC : undefined);
      const AB = road + Math.max(0, L - (CFG.train ? n : rail ? af.q : laneQ(tf)) - pick.E), stayG = af.st.length ? (af.wx || 0) + Wf + stayCost(af.st, AB, 1, after, af.q + 1, 0) : (af.wx || 0) + Wf + AB;
      const fG = af.st.length ? stayFacts(af.st, AB, after, af.q + 1, 0) : { never_switch: NaN, bridge_sooner: 0, wait_boats_best: 0 };
      perGate[g] = Object.assign({}, b, { A: Ag, facts: Object.assign({}, fG, { never_switch: fG.never_switch + Wf + (af.wx || 0) }), stayBest: stayG }); } }
    // the day's own fields (the summaries, the data): the road from the entrance
    pick.A = road; const { fair, geo, quad } = perGate.front, M = perGate.front.target;
    // THE EIGHT VERSIONS (2026-11-16, the user): proximity (the entrance d blocks behind one, or d blocks ahead) Ã— the
    // choice of bridge or not Ã— the effort (walked from home, with the wait at the bridge if any, or by bus to one's place,
    // arriving as the detour opens). All interacted; the rest random. (What follows is the note of 2026-11-15, before.)
    // THE SIXTEEN VERSIONS (2026-11-15, the user: "these are the only factors"): on foot or by bus Ã— waited or truncated Ã—
    // a walk back to the gate or not Ã— the choice of bridge or not. One detour length A, from where one stands when it
    // opens, for all of them, and the same walk back b where there is one. The four histories (viewOf), each ending at the
    // same moment of the river's clock, tU, at the same place, with the same boats ahead and the same people in front:
    //   full     walked from home, reached the queue and WAITED there until the detour opened
    //   arrive   walked from home; the detour opens as one reaches one's place in the queue (the river's clock starts later)
    //   buswait  taken by bus from home, at the start of the day, to the end of the queue; then WAITED there all the time
    //            the full version spends walking and waiting (the road walked turned into waiting)
    //   bus      taken by bus to one's place, reaching it as the detour opens: nothing walked, nothing waited
    // (The offer on the way, 'way' and 'busway', is gone: it changed the place of the offer.) No gate is seen before the
    // detour opens. The walk back b is drawn for each day, from backMin blocks to almost the whole lane, evenly; the gate
    // stands at the nearest place to the draw where the lane and the detour's length allow one.
    // (2026-11-16) the versions differ in where one stands (PROXIMITY above), not in the detour: one road from E for all
    // (2026-11-17) each version its own road from E (EACH VERSION PRICED AT ITS OWN OFFER above)
    Object.assign(D, { fleet: fl, boats, opens, lastT: boats[boats.length - 1].t, when: when === 'walking' ? 'walking' : ahead ? 'queue' : 'last', queue: nS, queueOffer: n, windowBoats: kWin, station, queueArr: m, sixWalk, ahead, need, walkLeft, tArr, tU, dIdx,
      boatsAhead: next.length, steps: st, after, tail, geo, fair, quad, target: M, A: pick.A, facts: perGate.front.facts,
      walked: tArr == null ? dIdx : L - m, waitBlocks: tArr == null ? 0 : (tU - tArr) / CFG.stepT, crossedWaiting: tArr == null ? 0 : m - ahead,
      boatsWalking: boats.filter(b => b.t < (tArr == null ? tU : tArr)).length, boatsWaiting: tArr == null ? 0 : boats.filter(b => b.t >= tArr && b.t <= tU).length,
      gate: (() => { const at = (p, t) => { const q = queueAt({ queue: nS, opens, lastT: boats[boats.length - 1].t }, t); return { place: p, tU: t, inFront: q, walkLeft: L - laneQ(t) - p }; };   // where and when each version's offer comes (walking straight), the people in front then, the blocks to the queue
        const G = g => Object.assign({ idx: pick.E, back: V3[g].back, ahead: V3[g].ahead }, perGate[g], at(V3[g].p, V3[g].t));
        return { front: G('front'), mid: G('mid'), back: G('back') }; })(), prox: pick.d, road, queueDrawn: mDraw, proxDrawn: dDraw, detourDiff: 0,
      freeze: frz, truncStart: dIdx - CFG.truncWalk, redraws: tries, why, b2, tauFit, paretoFit });
    // (THE RAILWAY) its column, the lane's barrier tile B, when the train passes (the offer), when the 6s become usable;
    // every 6 rolled (the bridge comes down for each, used or not)
    if (rail) D.rail = { G: rail.G, speed: rail.speed || 1, B: L - rail.G, x: path[L - rail.G][0], tOpen: tO, tBar, tUse, P: railP, S: railS, n: nDraw, Q: nQ, a: aDay, allSix: six0 };
    { const rj = rngOf((seed ^ 0x51ed27a3) >>> 0), jm = D.workDoor.x - (R + 2), u = rj();
      D.join = u < 0.25 ? 0 : u < 0.4 ? Math.min(1, jm) : u < 0.65 ? Math.min(2, jm) : jm;   // a quarter straight up along the river, as before (the user: it may also be so)
      D.joinA = I(rj, 0, D.join); D.joinDy = I(rj, 2, 3);   // the step (every detour ends at least 4 rows from the road)
      D.tail = tail - D.join;
      if (D.gate.back.spec && D.gate.back.spec.e){ D.join = 0; D.joinA = 0; D.tail = tail; } }   // (a detour with a bend east of the river goes straight up to the road after it)   // where the detour meets the road past the river: its own stream (tail: the road left from there)
    // the bus on the detour, as the dice fell: at each person in front who crosses after the offer, the cut it makes (the
    // fair value with that person in front, minus without, both as known right after that roll) and how far along the
    // detour it rides (B blocks from its first tile: the cuts so far over BUS_GAIN; the same in every version, at most
    // what the shorter detour holds: otherwise the day is drawn again)
    D.detBus = [];
    if (need > 1 && CFG.detourBus !== false){
      const bmax = Math.min(...['front', 'back'].map(g => detourPath(D, D.gate[g].idx, D.gate[g].spec).length)) - 2;
      let q = need, B = 0, cut = 0;
      for (const b of next){ if (b.last || q < 2) break; if (!b.open) continue;
        const Wc = Math.max(0, walkLeft - Math.floor((b.t - tU) / CFG.stepT + 1e-9)), pr = neutralPrice(beliefAt(D, b.t), after, q, Wc, [1]);
        // right after the roll: the detour a against staying with q openings still needed (nobody crossed) and with q âˆ’ 1
        // (one did): the bus brings it to aâ€² with aâ€² âˆ’ stay_{qâˆ’1}(aâ€²) = a âˆ’ stay_q(a)
        const a = pick.A - cut, G = a - pr.stayL[q](a); let lo = 1, hi = a;
        if (lo - pr.stayL[q - 1](lo) >= G) hi = lo; else for (let it = 0; it < 30; it++){ const m = (lo + hi) / 2; if (m - pr.stayL[q - 1](m) < G) lo = m; else hi = m; }
        const dl = Math.max(0, a - hi); q--; cut += dl; B = Math.min(bmax, Math.round(cut / BUS_GAIN));
        D.detBus.push({ t: b.t, B, cut: +dl.toFixed(2), detour: +(pick.A - BUS_GAIN * B).toFixed(2) }); }
      D.busShort = cut > BUS_GAIN * bmax + 0.5; }   // (rare: the detour cannot hold the whole ride; the bus goes as far as it can. Not drawn again, so that a seed gives the same day with the bus or without)
    // staying at the offer, playing best (switching after any later boat if better; the bus expected): blocks to work
    // (2026-11-16 evening) the day's clock of the offer: the earlier one ('front'); priced at the entrance (D.tPrice)
    if (D.gate.front.tU != null){ D.tPrice = tU; D.tU = D.gate.front.tU; }
    D.stayBest = perGate.front.stayBest;   // (2026-11-17: at the earlier offer; each version's in D.gate[g].stayBest)
    // THE HIDDEN THINNING (2026-11-16, the user: "secretly drop the boat rate when a person crosses", by "as much as brings
    // the balance back"). Each time a person in front crosses after the earlier offer, the boats not yet in view (beyond
    // the river one sees) are thinned, each kept with chance f, f such that staying (walking straight, switching later if
    // better), as it truly is with the fleet's curve, is worth as much with one person fewer as it was the moment before
    // with that person still in front. Nothing in view changes, so what one can know (beliefAt) does not either, until
    // those boats come into view. Its own stream. D.thin: [{ t, f, kept, dropped }]
    D.thin = [];
    { const rt = rngOf((seed ^ 0x1b873593) >>> 0), Dq2 = () => ({ queue: n, opens, lastT: boats[boats.length - 1].t, fleet: fl, viewH: D.viewH, boats, gate: D.gate, A: pick.A, prox: pick.d });
      let fAcc = 1;
      for (let k = 0; CFG.hiddenThin && k < n; k++){ const tc = crossT(Dq2(), k); if (tc <= D.gate.front.tU) continue; if (tc >= Dq2().lastT) break;
        const q = queueAt(Dq2(), tc - 1e-6); if (q < 1) continue;   // (one's own turn: nobody in front any more)
        const here = Math.min(Math.round(tc / sT), L - q), Wq = Math.max(0, L - q - here), det = Math.abs(here - pick.E) + pick.A - pick.d;
        const stayAt = (qq, ff) => stayCost(beliefAt({ boats, fleet: fl, viewH: D.viewH }, tc, false, ff), det, 1, after, qq + 1, Math.max(0, L - qq - here));
        const before0 = stayAt(q, 1); let lo = CFG.thinMin, hi = 1, f = 1;
        if (stayAt(q - 1, 1) < before0 - 1e-6){ if (stayAt(q - 1, lo) <= before0) f = lo; else { for (let it = 0; it < 18; it++){ const mid = (lo + hi) / 2; if (stayAt(q - 1, mid) < before0) hi = mid; else lo = mid; } f = (lo + hi) / 2; } }
        if (f >= 0.999) continue;
        fAcc *= f; let kept = 0, dropped = 0;
        for (let i = boats.length - 1; i >= 0; i--){ const b = boats[i]; if (b.last || b.t <= tc + D.viewH) continue;
          const keep = 1 - (1 - f) * Math.min(1, (b.t - tc - D.viewH) / CFG.thinRampT);   // gradual: from 1 at the edge of the view to f
          if (rt() < keep) kept++; else { boats.splice(i, 1); dropped++; } }
        boats.forEach((b, i) => { b.k = i; }); opens.length = 0; for (const b of boats) if (b.open && !b.last) opens.push(b.t);
        D.thin.push({ t: +tc.toFixed(2), f: +f.toFixed(3), kept, dropped }); }
      D.opens = opens; D.boatsAhead = boats.filter(b => b.t > tU).length; }
    // THE DROP (2026-11-18, the user). On top of the fleet's own fall: after a boat drawn at random among the first six
    // (its own stream, not the dice), the gaps between all later boats (those already on screen too) grow by one factor,
    // the smallest that brings staying minus switching, from the bridge right after that boat, back to its value at the
    // offer; 1 if switching is already that good. The detour stays priced on the fleet without it (the optimistic rhythm).
    // The same boats, dice and order. D.drop: { k, t, f }
    D.drop = null;
    if (CFG.dropBoats && boats.length > CFG.dropBoats[1]){ const rk = rngOf((seed ^ 0x3c6ef372) >>> 0), k = I(rk, CFG.dropBoats[0], CFG.dropBoats[1]), bk = boats[k - 1];
      if (!bk.last){ const tk = bk.t, Dq3 = { queue: n, opens, lastT: boats[boats.length - 1].t }, q = queueAt(Dq3, tk + 1e-6), V0 = perGate.front.stayBest - perGate.front.A;
        const det = road + Math.max(0, L - q - pick.E), gh = fl.ghosts || [];
        const stretched = f => boats.concat(gh).map(b => b.t > tk ? Object.assign({}, b, { t: tk + f * (b.t - tk) }) : b);
        const gapAt = f => stayCost(beliefAt({ boats: stretched(f), fleet: fl, viewH: D.viewH }, tk), det, 1, after, q + 1, 0) - det;
        let f = 1;
        if (gapAt(1) < V0){ let lo = 1, hi = CFG.dropMax; if (gapAt(hi) < V0) f = hi; else { for (let it = 0; it < 24; it++){ const m = (lo + hi) / 2; if (gapAt(m) < V0) lo = m; else hi = m; } f = hi; } }
        if (f > 1) for (const b of boats.concat(gh)) if (b.t > tk) b.t = tk + f * (b.t - tk);
        opens.length = 0; for (const b of boats) if (b.open && !b.last) opens.push(b.t);
        D.opens = opens; D.lastT = boats[boats.length - 1].t; D.boatsAhead = boats.filter(b => b.t > tU).length;
        D.drop = { k, t: +tk.toFixed(2), f: +f.toFixed(3), q }; } }
    if (rngOf((seed ^ 0x6f1a2c7d) >>> 0)() < CFG.flipShare) flipDay(D);   // its own stream
    // THE STATION's place (after the turn): a short road from beside the bridge's head, on the side away from the
    // detour, to the stairs down to the station; Ls tiles, between the lane and the second bridge's road. Its people
    // come up the stairs and walk to their place beside the head, each there before the offer, 1.5 blocks apart
    if (D.station){ const s = D.dir || 1, gapY = D.b2 ? Math.abs(D.Y - D.b2.Y2) : 6, Ls = Math.max(2, Math.min(4, gapY - 3)), st = D.station;
      st.road = Array.from({ length: Ls }, (_, i) => [R - 1, D.Y - s * (1 + i)]); st.stairs = [R - 1, D.Y - s * (1 + Ls)]; st.Ls = Ls;
      st.arrive = Array.from({ length: st.S }, (_, i) => tO - sT - (st.S - 1 - i) * 1.5 * sT);
      st.emerge = st.arrive.map((a, i) => a - (Ls - Math.min(i, Ls)) * sT); }
    scenery(D, rngOf(seed ^ 0x9e3779b9));
    // the second bridge's entrance to the detour exists only if it fits both gates' detours: in all four versions of the day
    // or in none, so that it is not one more difference between them
    if (b2){ const fits = g => !!b2Gate(D, { b2: true, spec: D.gate[g].spec, gateIdx: D.gate[g].idx }); b2.gate2Both = fits('front') && fits('back'); }
    if (b2){   // its boats: the same fleet, passing it a little earlier or later; its own die; its own queue
      const last = D.riverSegs[D.riverSegs.length - 1], s2 = last.s0 + Math.abs((b2.Y2 + 0.5) - last.y0), dt = (s2 - D.sBridge) / boatSpeed;
      b2.dt = dt; b2.sBridge = s2;
      const rd2 = rngOf((seed ^ 0x68e31da4) >>> 0);   // its dice: their own stream, the same at every try (as the first bridge's)
      b2.boats = boats.map(b => { const roll = Array.from({ length: CFG.dice }, () => I(rd2, 1, CFG.dieFaces)); return { k: b.k, t: b.t + dt, roll, open: !b.last && roll.reduce((a, c) => a + c, 0) >= CFG.diceMin, last: b.last }; });
      b2.opens = b2.boats.filter(b => b.open).map(b => b.t); b2.lastT = D.lastT + dt;
      // 2026-11-14 (the user: "always the worse one, and clearly"). Its queue is set so that at both moments one first
      // sees it (the day's start, and the start of the truncated versions, whose river is further on) it has at least three
      // people more than the first bridge's and at least twice as many plus one, whatever its dice have already let
      // through; and the time expected by it, never switching, must be at least one and a half times the first bridge's
      // at both moments. A day that cannot hold such a queue on the second road, or fails the second test, is drawn again.
      const gf = D.gate.front, gb = D.gate.back, gm = D.gate.mid || gb, starts = [0, busStart(D, gb.place, gb.tU, true).t0, busStart(D, gf.place, gf.tU, true).t0, busStart(D, gm.place, gm.tU, true).t0, gf.tU, gb.tU], c2 = t => b2.opens.filter(o => o <= t).length;   // where the four histories start the river's clock (and the bus's arrivals)
      // (2026-11-17) set from the queues at the start, never from the dice: no day is drawn again because of its rolls
      b2.queue = Math.min(b2.L - 1, Math.max(nS + I(rb, CFG.bridge2.extra[0], CFG.bridge2.extra[1]), Math.max(nS + 3, 2 * nS + 1)));   // (cut to its road, never a reason to throw the day away)
      const stFrom = (bs, t) => { const nx = bs.filter(x => x.t > t); return nx.map((x, i) => ({ cost: (x.t - (i ? nx[i - 1].t : t)) / CFG.stepT, h: x.last ? 1 : P, last: x.last })); };
      const clear = t => { const q1 = queueAt({ queue: nS, opens, lastT: D.lastT }, t), q2 = b2.queue;
        const e1 = stayFacts(stFrom(boats, t), 1e6, after, q1 + 1, Math.max(0, L - q1)).never_switch;
        const e2 = stayFacts(stFrom(b2.boats, t), 1e6, after + Math.abs(D.Y - b2.Y2) + 1, q2 + 1, Math.max(0, b2.fork + 1 + b2.L - q2)).never_switch;
        return e2 >= 1.5 * e1; };
      // (2026-11-17, never drawn again) one more person in its queue until it is clearly the worse bridge, up to what its road holds
      while (b2.queue < b2.L - 1 && !starts.every(clear)) b2.queue++;
      b2.clearlyWorse = starts.every(clear); }
    // the boats after the last one (makeFleet: ghosts), on the river and in the expectations, unmarked
    for (const g of fl.ghosts || []){ g.k = boats.length; boats.push(g); }
    return D;
  }
  throw new Error('design ' + seed + ' ' + JSON.stringify(why) + ' d ' + dNow + ' queue ' + nQ);
}
// â”€â”€ the tutorial's day (2026-11-12): a lane with a few turns and three flags on it; one person waiting; a boat in every
// slot, few of them. The river waits (view.hold) until one has reached the queue and read how the bridge works; then
// the first boat leaves the bridge up, the second brings it down for the person in front, the boats that pass while
// that person walks to the office leave it up, and the detour opens once that person is at work (as on a day of the
// 'last' kind). From there the dice are true: the bridge can come down for the walker.
function tutorialDay(seed){
  const r = rngOf((seed ^ 0x7e57ab1e) >>> 0), T = CFG.tutorial, W = CFG.W, H = CFG.H, R = T.R || 18, Y = T.Y || 10, P = pDie();
  const path = [T.way[0].slice()]; for (let k = 1; k < T.way.length; k++){ const [tx, ty] = T.way[k]; let [x, y] = path[path.length - 1];
    while (x !== tx || y !== ty){ if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); path.push([x, y]); } }
  const L = path.length - 1, pathIdx = new Map(path.map((c, i) => [c[0] + ',' + c[1], i]));
  const D = { seed, type: 'tutorial', tutorial: true, u: 0, W, H, R, Y, path, pathIdx, L, homeDoor: { x: path[0][0], y: path[0][1] },
    work: { x: R + 4, y: Y - 3 }, workDoor: { x: R + 5, y: Y - 1 }, flags: T.flags.slice(), bus: { at: T.bus[0], to: T.bus[1] } };   // the tutorial's bus: a short ride, to show it
  const slotT = CFG.slotSteps * CFG.stepT * T.every, t1 = T.phase + slotT;   // the second boat brings the bridge down for the person in front
  // that person's walk to the office (people(): over the bridge, along the road, in); (2026-11-24, the user: after the 6 the train
  // comes into view, "a train is coming, keep waiting") at least 12 moves, so that the train is off the map when the 6 is rolled
  const tU = t1 + Math.max((D.workDoor.x - R + 2) * CFG.stepT + CFG.offerDelay, 12 * CFG.stepT);
  const boats = [];
  // (2026-11-24, the user: "take the next boat away, a gap, so that the attention is on the train") no boat between the 6 and the offer (the next one)
  // (2026-11-26, the user: "dead time in the tutorial, a long gap from the boat before when the detour opens") without the
  // train the boats go on at their pace while the person in front walks to work: no gap before the offer
  // (as many boats after the offer as before: those that now pass before it are added at the end)
  const nB = T.boats + (CFG.train ? 0 : Math.max(0, Math.ceil((tU - t1) / slotT - 1e-9) - 1));
  for (let k = 0; k < nB; k++){ const t = T.phase + k * slotT, last = k === nB - 1; if (CFG.train && !last && t > t1 + 1e-9 && t < tU - 1e-9) continue;
    const roll = [k < T.rolls.length ? T.rolls[k] : t <= tU ? I(r, 1, CFG.diceMin - 1) : I(r, 1, CFG.dieFaces)];   // set until the detour opens, true after
    boats.push({ k: boats.length, slot: k * T.every, t, roll, open: roll[0] >= CFG.diceMin, last }); }
  // (2026-11-23, the train bridge) the entrance two tiles before the lane's end (the player waits in the queue just past it):
  // the track must have room between the gate and the river for the train to take the freeze's moves (the detour's bridge two
  // rows lower than before, Y + 6, so that the iron bridge fits two rows from it)
  const opens = boats.filter(b => b.open && !b.last).map(b => b.t), dIdx = L - 2;
  const next = boats.filter(b => b.t > tU), after = afterSteps(D), tail = tailSteps(D);
  const st = next.map((b, i) => ({ cost: (b.t - (i ? next[i - 1].t : tU)) / CFG.stepT, h: b.last ? 1 : P, last: b.last }));
  const spec = { m: 0, yF: Y + 6 }, A = detourPath(D, dIdx, spec).length + tail, fair = altFixed(st, 1, after, 1, 0);
  Object.assign(D, { fleet: { J: nB, boats, slotT }, boats, opens, lastT: boats[boats.length - 1].t, when: 'last', queue: 1, queueArr: 1, sixWalk: 0, ahead: 0, need: 1, walkLeft: 0,
    freeze: CFG.train ? 4 : 0, tArr: null, tU, dIdx, boatsAhead: next.length, steps: st, after, tail, geo: altFixed(st, 0, after, 1, 0), fair, quad: altFixed(st, 2, after, 1, 0), target: fair, A,
    facts: stayFacts(st, A, after, 1, 0), walked: L - 1, waitBlocks: 0, crossedWaiting: 1, boatsWalking: 0, boatsWaiting: 2,
    gate: { front: { idx: dIdx, spec, back: 0 }, back: { idx: dIdx, spec, back: 0 }, inv: { idx: dIdx, spec, back: 0 }, trunc: { idx: dIdx, spec, back: 0 } }, truncStart: 0, redraws: 0, why: {} });
  scenery(D, rngOf((seed ^ 0x9e3779b9) >>> 0));
  // (2026-11-26, the user: the port at the river's mouth in the tutorial too, and its timetable) the boats leave the port on time
  if (CFG.design === 'queue' && CFG.queueDesign && CFG.queueDesign.port){ D.sPort = CFG.queueDesign.port.s; D.portTravel = Math.max(1, (D.sBridge - D.sPort) / boatSpeed);
    for (const b of boats){ b.sch = b.t; b.exp = b.t; b.hold = 0; }
    // (2026-11-27) the whole day later, so that the first boat is still out at sea when the river starts: it sails into the port and
    // leaves it portLead seconds later (the gaps, and so the prices, unchanged)
    if (T.portLead != null){ const sh = Math.max(0, D.portTravel + T.portLead - boats[0].t);
      for (const b of boats){ b.t += sh; b.sch = b.t; b.exp = b.t; }
      D.opens = D.opens.map(o => o + sh); D.tU += sh; D.lastT += sh; } }
  return D;
}

// â”€â”€ the prospect of a day (lab): for one who walks straight on, at the day's start, when the detour opens and after
// each boat â€” for every number of people that could be in front then â€” the blocks to work's door expected never
// switching; and, once the detour is open, the detour from there (walking back included), the cost of staying with the
// option to switch after any later boat, and the best move. The cell actually lived (the dice as they fell) is marked.
// gk: the version whose detour is valued ('front' or 'back': since 2026-11-17 each has its own length)
// mode, n: the lab's choice of what the expectation counts ('trend', 'visible', 'n' with n boats); the price is not touched
function prospect(D, gk, mode, n){
  const em0 = expectMode, en0 = expectN; if (mode){ expectMode = mode; expectN = n || 1; }
  try { return prospect0(D, gk); } finally { expectMode = em0; expectN = en0; }
}
function prospect0(D, gk){
  const P = pDie(), sT = CFG.stepT, L = D.L, after = D.after, gA = D.gate && D.gate[gk || 'back'] && D.gate[gk || 'back'].A != null ? D.gate[gk || 'back'].A : D.A;
  // (2026-11-20, THE RAILWAY) until the barrier opens the queue ends before it; until the marked boat no 6 can be one's
  // own (lost while the train passes, then taken by the people in front): the wait to it counts as the walk, as the price
  // (2026-11-23, THE TRAIN BRIDGE) the world stands still for D.freeze moves from the offer: the river's clock lags one's
  // moves by that much afterwards; until the marked boat the persons in front take the 6s, so the wait to it counts as the
  // walk (the price's own convention, D.gate)
  const rl = D.rail, frzD = D.freeze || 0, tMk = frzD ? (D.boats.find(b => b.j === 0) || { t: D.tU }).t - 0.05 : rl ? (D.boats.find(b => b.j === 0) || { t: rl.tUse }).t - 0.05 : null;
  const lag = t => frzD && t > D.tU + 1e-9 ? frzD : 0;
  // (2026-11-24, the queue design: one sets off at river time D.tStart, so as to reach the end of the queue at the offer)
  const pos = (t, q) => Math.min(Math.max(0, Math.round((t - (D.tStart || 0)) / sT + lag(t) + 1e-6)), (rl && t < rl.tBar ? rl.B - 1 : L) - q);   // where one stands, walking straight
  const cross = (() => { for (let k = D.queue; k < D.opens.length; k++) if (pos(D.opens[k], 0) >= L) return D.opens[k]; return Math.max(D.lastT, L * sT); })();
  const ms = [{ t: 0, kind: 'start' }, { t: D.tU, kind: 'offer' }].concat(D.gate && D.gate.back && D.gate.back.tU != null && D.gate.back.tU !== D.tU ? [{ t: D.gate.back.tU, kind: 'offer2' }] : [],D.boats.map(b => ({ t: b.t, kind: 'boat', boat: b }))).sort((a, b) => a.t - b.t || (a.kind === 'boat' ? -1 : 1));
  // (2026-11-15) what one knows at each moment (beliefAt: the boats in view, then the fleet's curve, endless); the detour
  // as the bus has made it by then (the moves as the dice fell); staying valued playing best (switching after any later
  // boat), knowing that the bus will cancel each later person in front (neutralPrice), up to the people actually in front
  const busNow = t => { let B = 0; for (const b of D.detBus || []) if (b.t <= t + 1e-9) B = Math.max(B, b.B); return B; }, withBus = (D.detBus || []).length > 0 || (CFG.detourBus !== false && D.need > 1);
  return { cross, rows: D.queue + 1, moments: ms.map(m => {
    const next = D.boats.filter(b => b.t > m.t), qAct = queueAt(D, m.t), open = m.t >= (gk === 'back' && D.gate && D.gate.back && D.gate.back.tU != null ? D.gate.back.tU : D.tU) - 1e-9, cells = [];   // (open from the earlier offer: the same detour for both versions since 2026-11-17; gk 'back': from the later one)
    const st = beliefAt(D, m.t), ex = st, cut = open ? BUS_GAIN * busNow(m.t) : 0;   // (one expectation, the participant's: beliefAt)
    for (let q = 0; q <= D.queue; q++){
      const fzM = m.t <= D.tU + 1e-9 ? frzD : 0, here = pos(m.t, q), W = Math.max(0, L - q - here, rl && m.t < tMk ? Math.round((tMk - m.t) / sT) : 0), E = D.gate && D.gate.back && D.gate.back.tU != null ? D.gate.back.idx : null;
      const roadE = D.road != null ? D.road : null;   // (2026-11-18: the road from the entrance, the same for the three versions)
      const det = !open ? null : roadE != null ? +(Math.abs(here - E) + roadE - cut).toFixed(2) : E != null ? +(Math.abs(here - E) + gA - D.prox - cut).toFixed(2) : +(gA - cut + Math.max(0, here - D.dIdx)).toFixed(2);   // (the entrance E: back to it, or on to it)
      if (!next.length){ const never = Math.max(W, q * 1.5) + after; cells.push({ q, never, stay: never, detour: det, best: det != null && det < never ? 'switch' : 'stay' }); continue; }
      const a = atArrival(D, m.t, q, W, undefined, fzM, frzD && m.t < tMk ? tMk : undefined), Wb = frzD && E != null && roadE != null ? Math.max(0, L - (m.t < tMk ? D.queueOffer : a.q) - E) : undefined, Ae = Wb != null ? roadE : det, f = factsArr(a, det == null ? 1e6 : Ae, after, W, Wb);   // (2026-11-17: from one's arrival at the bridge, the walk counted)
      // (2026-11-27, the price with one's place, Q.posFair) standing in the line, staying is the best play that may leave it and
      // walk back towards the entrance (|here − E| blocks behind) while the people in front cross (stayCostPos), as the price
      const PF = CFG.queueDesign && CFG.queueDesign.posFair && D.queueOffer != null && W === 0 && det != null && a.st.length && !(a.wx > 0);
      const stay = det == null ? null : PF ? stayCostPos(a.st, det, 1, after, a.q + 1, E != null ? Math.abs(here - E) : 0) : withBus && q >= 1 && q <= qAct ? neutralPrice(st, after, q + 1, W, [1]).stay(det) : stayArr(a, Ae, 1, after, W, Wb);
      cells.push({ q, never: f.never_switch, stay, detour: det, best: det != null && det <= stay * (PF ? 1 + 1e-9 : 1) ? 'switch' : 'stay', sooner: det == null ? null : f.bridge_sooner }); }
    return { t: m.t, kind: m.kind, boat: m.boat ? m.boat.k : null, roll: m.boat ? m.boat.roll : null, down: m.boat ? m.boat.open : null, last: m.boat ? m.boat.last : false,
      blocks: m.t / sT, open, qAct, lived: m.t <= cross, cells }; }) };
}

// The bus (2026-11-15, the user: the bridge stayed down during the whole ride): the river waits only until one boards,
// then runs during the ride, so that the bus reaches lane tile 'to' exactly at river time tArrive. Its clock is set back by
// the ride, and further if needed so that while it waits the bridges are up: the bus then waits at its stop 'wait' ticks.
function busStart(D, to, tArrive, twoB, tMax){   // (tMax: the river waits for the walker no later than this)
  const TK = 0.025, tDep = tArrive - (to - 1) * CFG.busTicks * TK; let tH = tMax == null ? tDep : Math.min(tDep, tDep - Math.ceil((tDep - tMax) / TK - 1e-9) * TK);
  const winAt = t => { const w = D.opens.find(o => o <= t && t < o + CFG.windowT); if (w != null) return w;
    if (twoB && D.b2 && D.b2.opens){ const w2 = D.b2.opens.find(o => o <= t && t < o + CFG.windowT); if (w2 != null) return w2; } return null; };
  // (2026-11-19, the user: "the bus is slow and does not cut") with the trend it leaves straight away, no waiting
  for (let k = 0, w; !CFG.trend && k < 20 && (w = winAt(tH)) != null; k++) tH = w - TK;
  const wait = Math.max(0, Math.round((tDep - tH) / TK)); return { t0: tDep - wait * TK, wait };
}
// the changes of key walking the lane from tile a to tile b (the first key counts)
function keyChanges(D, a, b){ let n = 0, prev = null;
  for (let i = Math.max(0, a); i < Math.min(b, D.L); i++){ const p = D.path[i], q = D.path[i + 1]; if (!p || !q) break;
    const k = q[0] > p[0] ? 'R' : q[0] < p[0] ? 'L' : q[1] > p[1] ? 'D' : 'U'; if (k !== prev) n++; prev = k; }
  return n; }
// (2026-11-26, the user: THE EIGHT VERSIONS of a day in the queue design) three switches, each on or off:
//   the walk          'fullâ€¦' walked from home; 'busâ€¦' brought to the queue by bus (the river still during the ride)
//   the wait          on ('full', 'buswait'): the port open from the day's start: one sees the boats and the people in front
//                     cross while walking (or, by bus, waiting in the queue from the walker's start) and waits in the queue
//                     until the offer; off ('fullnw', 'bus'): the port shut until the offer, no boat before it, nobody
//                     crosses, one reaches the queue just as the offer comes, the queue only the people still in front then
//   the walk back     gate 'back': the detour's entrance bW blocks back along the lane; 'here': at one's place in the queue,
//                     its road as much longer (the same whole detour)
// From the offer on the eight are the same: the boats after it, their dice, the people in front, the detour's length.
// (2026-12-01, the user: THE LADDER, six versions in place of the eight) three levels of what lies behind the participant at the
// offer, each with the walk back or not ('back' / 'here'):
//   'bus'    nothing: brought by bus to one's place as the offer comes
//   'quiet'  time only: the walk and the wait of 'full', as long, but the port shut until the offer: no boat passes, nobody
//            crosses; the people in front at the offer stand in the queue all along
//   'full'   time and events: the same walk and wait, with the boats passing and the people in front crossing
// 'fullnw' and 'buswait' stay in the code (older data, demo) but are no longer assigned.
// (2026-12-02, the user: 2 x 2 x 2) a fourth history, 'busprog': by bus, with the time running fast during the ride, so that the
// progress (the people crossing, with the boats and rolls that made it) is seen without waiting. The wait (full, quiet against
// bus, busprog) and the progress (full, busprog against quiet, bus) are crossed, and crossed with the walk back: eight versions.
// dayFor(D, version): the day as that version lives it (the boats before the offer gone when the wait is off, or quiet)
const WAIT_OFF = { fullnw: true, bus: true };
function dayFor(D, version){
  if (D.tStart == null || !(WAIT_OFF[version] || version === 'quiet')) return D;
  const boats = D.boats.filter(b => b.t > D.tU).map((b, k) => Object.assign({}, b, { k })), opens = boats.filter(b => b.open && !b.last).map(b => b.t);
  const place = D.gate.back.place, quiet = version === 'quiet';
  return Object.assign({}, D, { boats, opens, queue: D.queueOffer, queueArr: D.queueOffer, crossedBefore: 0, sixWalk: 0, crossedWaiting: 0, boatsWalking: 0, boatsWaiting: 0 },
    quiet ? { quiet: true } : { waitBlocks: 0, waitQueue: 0, tStart: D.tU - place * CFG.stepT, tStart0: D.tStart, waitOff: true });
}
// what a version shows and where it starts
function viewOf(D, version, gate, open, bridges){
  // (2026-11-26, the queue design's eight versions: 'fullnw' is walked as 'full', from its own later start, D.tStart of dayFor)
  if (version === 'fullnw') return Object.assign(viewOf(D, 'full', gate, open, bridges), { version: 'fullnw' });
  // (2026-12-01, THE LADDER) 'quiet' is walked and waited as 'full', from the same start, on the day without the boats before the offer
  if (version === 'quiet') return Object.assign(viewOf(D, 'full', gate, open, bridges), { version: 'quiet' });
  // (2026-12-02, THE FAST BUS) 'busprog': by bus to one's place, but the river's clock starts with the walker's (D.tStart) and
  // runs fast during the ride up to the offer: the people in front at the start cross on the way, as in 'full'
  // (2026-12-02, the user: the mirror versions) 'bus' rides the same way, from the same start, on the day without the boats before
  // the offer (its D.tStart0), as 'quiet' mirrors 'full': the river runs fast and nothing happens. 'busplain': the bus as it was
  // (the river still during the ride), for the days without a start (the tutorial) and as the base of the two
  if (version === 'busprog' || version === 'bus'){ const v = viewOf(D, 'busplain', gate, open, bridges), t0 = D.tStart0 != null ? D.tStart0 : D.tStart;
    if (D.tStart == null || t0 == null) return Object.assign(v, { version });
    return Object.assign(v, { version, tOffset: t0, hideBefore: version === 'busprog' ? t0 - 0.05 : -1, bus: Object.assign({}, v.bus, { frozen: false, wait: 0, fast: { tEnd: v.bus.arriveT } }) }); }
  if (gate === 'here' && D.gate && D.gate.here){ const v = viewOf(D, version, 'back', open, bridges), g = D.gate.here; return Object.assign(v, { gate: 'here', gateKey: 'here', gateIdx: g.idx, spec: open ? g.spec : null, back: 0 }); }
  // The history (2026-11-15; designDay, THE SIXTEEN VERSIONS): where the river's clock starts, and whether a bus takes one
  // to the queue. The detour always opens at one's place in the queue (place). 'trunc' (the builds before) = 'arrive'.
  const v = version === 'trunc' ? 'arrive' : version, bus = v === 'bus' || v === 'buswait' || v === 'busplain', waited = v === 'buswait';
  const gk = gate === 'front' || gate === 'mid' ? gate : 'back', g = D.gate[gk] || D.gate.back, place = g.place != null ? g.place : D.dIdx, twoB = !!D.b2 && bridges !== 'one';   // (open: the lab's picture at the offer)
  // (2026-11-16, PROXIMITY) gate 'front': one stands 2d blocks short of the place of the offer, walking: on foot the day
  // starts later, walking straight from home to be there at tU
  // (2026-11-16 evening) both on foot from the start of the day: the versions are the same walk, the offer comes where
  // one is (g.tU: when a straight walker gets there). Older designs had no g.tU: the river's clock started later
  const tOff = g.tU != null ? g.tU : D.tU;
  // (2026-11-17) walked from home, the river's clock starts so that it stands at the offer's moment g.tU when one reaches
  // its place: 0 with the entrance behind, 2d blocks of walking with it ahead (the same river at both offers)
  // (2026-11-24, the queue design: the walk and the wait in the queue before the offer; D.tStart sets the river's clock)
  let t0 = D.tStart != null && v === 'full' ? D.tStart : v === 'full' && g.tU == null && gk !== 'front' ? 0 : Math.max(0, tOff - place * CFG.stepT), bv = null;
  // by bus: to one's place, arriving as the detour opens (bus); or (buswait; 2026-11-15, the user: "we cut the road walked
  // and turn it all into waiting") from the start of the day, as in the full version, straight to the end of the queue as
  // it is then: the time the full version spends walking is spent waiting in the queue
  // On the days the detour opens on the way (when 'walking') there is no queue to wait in at the place of the offer: one
  // waits on the bus, at its stop, from the start of the day, and it drives one to that place as the detour opens (one
  // left on the road would walk on to the queue, and stand elsewhere at the offer).
  // (2026-11-18, the user) the bus lets one off a block before the place of the offer, to get ready for it
  // (2026-12-01, the user: that was left over from an earlier version) the bus lets one off at one's place, the last free place in the queue
  const busTo = Math.max(1, place), slack = (CFG.slackPerKey || 0) * (keyChanges(D, bus ? busTo : place, D.L - D.queue) + (bus ? 1 : 0));
  if (!bus) t0 = Math.max(0, t0 - slack);
  if (bus){ let to = busTo, tA = tOff - (place - busTo) * CFG.stepT - slack;
    if (waited && D.when !== 'walking'){ to = D.L - D.queue; for (let k = 0; k < 3; k++){ tA = (to - 1) * CFG.busTicks * 0.025; to = D.L - queueAt(D, tA); } }
    const b = busStart(D, to, tA, twoB, waited && D.when === 'walking' ? 0 : null); t0 = b.t0; bv = { at: 1, to, wait: b.wait, arriveT: tA };
    // (2026-11-19, the user: "the bus does not cut: I still see the people added") with the trend the river stands still
    // during the ride and starts as the bus arrives: one sees nobody cross before
    if (CFG.trend && !waited){ t0 = tA; bv.wait = 0; bv.frozen = true; }
    if (waited && D.when === 'walking') bv.seatedFrom = t0;
    // (2026-11-26, THE EIGHT VERSIONS: 'buswait', the walk off and the wait on) the bus brings one, with the river still, to the end
    // of the queue as it is when the walker sets off (D.tStart): one waits there all the time the walker spends walking and waiting,
    // seeing the same boats and the same people cross
    if (waited && D.tStart != null){ t0 = D.tStart; to = D.L - queueAt(D, t0); bv = { at: 1, to, wait: 0, arriveT: t0, frozen: true }; } }
  return { version: v, gate: gk, gateKey: gk, gateIdx: g.idx, spec: open ? g.spec : null, back: g.back, openAtStart: false, place, byPlace: g.tU != null && !D.tutorial && D.tStart == null, tOffer: tOff,   // (the queue design: the offer at its moment of the river, tU, wherever one stands)
    bus: bv || (D.tutorial && D.bus ? D.bus : null),   // the bus: boarded on lane tile 'at', it waits 'wait' ticks, then drives to tile 'to'
    cutFrom: 0, startIdx: 0, b2: !!D.b2 && bridges !== 'one', bridges: D.b2 && bridges !== 'one' ? 'two' : 'one',   // 'one': the second bridge and its road are not there
    // (2026-12-02, the user: a day began with a person already crossing) walked with the progress, nothing before the walker's start
    // is shown: the boats and the people who crossed before it are gone, as they are for the others
    tOffset: t0, slack, hideBefore: v === 'full' ? (D.tStart != null && !D.waitOff && !D.quiet ? D.tStart - 0.05 : -1) : v === 'buswait' && D.tStart != null ? -1 : t0 - 0.05 };
}
// the bridge is down (for whoever is first in line): 3 s after each 6, and for good after the last boat
const bridgeDownAt = (D, t) => t >= D.lastT || (D.rail ? D.rail.allSix : D.opens).some(o => o <= t && t < o + CFG.windowT);   // (the railway: down at every 6, used or lost)
// (THE RAILWAY) the queue's head at t: the tile before the barrier until the train has passed, then the bridge's
const headAt = (D, t) => D.rail && t < D.rail.tBar ? D.rail.B - 1 : D.L;
// people still standing in the queue at river time t; the walker's own openings are the 6s after the queue has gone
// when the k-th person of the queue crosses: at the k-th 6, or one after the other once the bridge stays down
const crossT = (D, k) => k < D.opens.length ? D.opens[k] : D.lastT + (k - D.opens.length) * CFG.stepT * 1.5;
const queueAt = (D, t, laneOnly) => { let n = 0; const st = laneOnly && D.station; for (let k = 0; k < D.queue; k++){ if (st && k >= st.P1 && k < st.P1 + st.S) continue; if (crossT(D, k) > t) n++; } return n; };
// (2026-11-19, THE STATION) the people of the lane still in front at t: where one stands in the queue
// (THE RAILWAY: until the barrier opens, only those behind it: the n)
// (the railway: until the barrier opens, only those behind it, Q; those at the bridge stand past it)
const laneAt = (D, t) => D.rail && t < D.rail.tBar ? D.rail.Q : queueAt(D, t, true);
const myWindowAt = (D, t) => t >= D.lastT || D.opens.some((o, i) => i >= D.queue && o <= t && t < o + CFG.windowT);
// the second bridge: the same, with its own openings and queue
const crossT2 = (b, k) => k < b.opens.length ? b.opens[k] : b.lastT + (k - b.opens.length) * CFG.stepT * 1.5;
const queueAt2 = (D, t) => { const b = D.b2; let n = 0; for (let k = 0; k < b.queue; k++) if (crossT2(b, k) > t) n++; return n; };
const myWindowAt2 = (D, t) => { const b = D.b2; return t >= b.lastT || b.opens.some((o, i) => i >= b.queue && o <= t && t < o + CFG.windowT); };
const bridgeDownAt2 = (D, t) => t >= D.b2.lastT || D.b2.opens.some(o => o <= t && t < o + CFG.windowT);
function people2(D, t, hideBefore){
  const b = D.b2, out = [], passed = b.queue - queueAt2(D, t), step = CFG.stepT;
  const route = [b.path[b.L], [D.R, b.Y2], [D.R + 1, b.Y2]].concat(b.east, [[D.R + 3, D.Y]]); for (let x = D.R + 4; x <= D.workDoor.x; x++) route.push([x, D.Y]); route.push([D.workDoor.x, D.workDoor.y]);
  for (let k = 0; k < b.queue; k++){ const c = crossT2(b, k); if (c <= hideBefore) continue;
    if (t < c){ const j = k - passed; if (b.L - j < 0) continue; const a = b.path[b.L - j]; let x = a[0], y = a[1];
      if (passed > 0 && b.L - j - 1 >= 0){ const f = (t - crossT2(b, passed - 1)) / step; if (f < 1){ const c0 = b.path[b.L - j - 1]; x = c0[0] + (a[0] - c0[0]) * f; y = c0[1] + (a[1] - c0[1]) * f; } }
      out.push({ x, y, k: k + 2, moving: false, standing: true }); }
    else { const f = (t - c) / step, i = Math.floor(f); if (i >= route.length - 1) continue;
      const a = route[i], c1 = route[i + 1], g = f - i; out.push({ x: a[0] + (c1[0] - a[0]) * g, y: a[1] + (c1[1] - a[1]) * g, k: k + 2, moving: true, phase: g, standing: false }); } }
  return out;
}
// where the other people are at river time t (hidden: those who crossed before hideBefore â€” the truncated day)
function people(D, t, hideBefore){
  if (D.station && D.station.road) return peopleSt(D, t, hideBefore);
  if (D.rail) return peopleRail(D, t, hideBefore);
  const out = [], p = D.path, L = D.L, passed = D.queue - queueAt(D, t), step = CFG.stepT;
  const route = [p[L], [D.R, D.Y], [D.R + 1, D.Y]]; for (let x = D.R + 2; x <= D.workDoor.x; x++) route.push([x, D.Y]); route.push([D.workDoor.x, D.workDoor.y]);
  for (let k = 0; k < D.queue; k++){ const c = crossT(D, k); if (c <= hideBefore) continue;
    if (t < c){ let j = k - passed, a = p[L - j], x = a[0], y = a[1];        // standing; stepping forward just after a 6
      if (passed > 0){ const f = (t - crossT(D, passed - 1)) / step; if (f < 1 && crossT(D, passed - 1) > hideBefore){ const b = p[L - j - 1]; x = b[0] + (a[0] - b[0]) * f; y = b[1] + (a[1] - b[1]) * f; } }
      out.push({ x, y, k, moving: false, standing: true }); }
    else { const f = (t - c) / step, i = Math.floor(f); if (i >= route.length - 1) continue;   // crossing, then on to work
      const a = route[i], b = route[i + 1], g = f - i; out.push({ x: a[0] + (b[0] - a[0]) * g, y: a[1] + (b[1] - a[1]) * g, k, moving: true, phase: g, standing: false }); } }
  return out;
}
// (2026-12-02, the user: THE OFFICE BUBBLE) the people who have reached work by river time t, in the order they arrived: each
// walks from the bridge to the door along the route of people(), and leaves the map at the door (hidden: those who crossed
// before hideBefore). The railway and the station are not covered (no longer used).
function arrivedAt(D, t, hideBefore){
  if (D.station || D.rail) return [];
  const steps = 3 + (D.workDoor.x - (D.R + 2) + 1) + 1 - 1, out = [];
  for (let k = 0; k < D.queue; k++){ const c = crossT(D, k); if (c <= hideBefore) continue; if (t >= c + steps * CFG.stepT) out.push(k); }
  return out;
}
// (2026-11-19, THE RAILWAY) the people: standing at the barrier in their order until the train has passed, then all
// walking on together to the bridge (G + 1 blocks), standing there, stepping forward after each crossing, crossing
function peopleRail(D, t, hideBefore){
  // (k < P: at the bridge from the start, past the barrier; k â‰¥ P: behind it, walking on when it opens at tBar)
  const out = [], p = D.path, L = D.L, rl = D.rail, step = CFG.stepT, passed = D.queue - queueAt(D, t), B = rl.B, walkT = (rl.G + 1) * step, P = rl.P;
  const route = [p[L], [D.R, D.Y], [D.R + 1, D.Y]]; for (let x = D.R + 2; x <= D.workDoor.x; x++) route.push([x, D.Y]); route.push([D.workDoor.x, D.workDoor.y]);
  const at = f => { const i = Math.max(0, Math.min(L, Math.floor(f))), j = Math.min(L, i + 1), g = f - i, a = p[i], b = p[j]; return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; };
  const standAt = j => { let f0 = L - j; if (passed > 0){ const cp = crossT(D, passed - 1), f = (t - cp) / step; if (f < 1 && cp > hideBefore) f0 = L - j - 1 + f; } return at(f0); };
  for (let k = 0; k < D.queue; k++){ const c = crossT(D, k); if (c <= hideBefore) continue;
    if (t >= c){ const f = (t - c) / step, i = Math.floor(f); if (i >= route.length - 1) continue;
      const a = route[i], b = route[i + 1], g = f - i; out.push({ x: a[0] + (b[0] - a[0]) * g, y: a[1] + (b[1] - a[1]) * g, k, moving: true, phase: g, standing: false }); continue; }
    // (those at the bridge before the offer: two abreast, the first pair at its head)
    if (k < P){ const j = k - passed, [x, y] = at(L - Math.floor(j / 2)); out.push({ x, y: y + (j % 2 ? .22 : -.16), k, moving: false, standing: true }); continue; }
    const i = k - P;
    if (t < rl.tBar){ const [x, y] = at(B - 1 - i); out.push({ x, y, k, moving: false, standing: true }); continue; }
    if (t < rl.tBar + walkT){ const f = (t - rl.tBar) / step, [x, y] = at(B - 1 - i + f); out.push({ x, y, k, moving: true, phase: f % 1, standing: false }); continue; }
    const [x, y] = standAt(k - passed); out.push({ x, y, k, moving: false, standing: true }); }
  return out;
}
// (2026-11-19, THE STATION) the same with the station's people: those of the lane stand in it in their order (the
// station's not counted), stepping forward after each of them crosses; the station's come up the stairs, walk to their
// place beside the bridge's head (one tile each, the first right beside it), step forward as the one before them
// crosses, and cross from there
function peopleSt(D, t, hideBefore){
  const out = [], p = D.path, L = D.L, step = CFG.stepT, st = D.station, isSt = k => k >= st.P1 && k < st.P1 + st.S;
  const toWork = from => { const r = [from, [D.R, D.Y], [D.R + 1, D.Y]]; for (let x = D.R + 2; x <= D.workDoor.x; x++) r.push([x, D.Y]); r.push([D.workDoor.x, D.workDoor.y]); return r; };
  const rL = toWork(p[L]), rS = toWork(st.road[0]), spot = i => i < st.Ls ? st.road[i] : st.stairs;
  const along = (route, f) => { const i = Math.floor(f); if (i >= route.length - 1) return null; const a = route[i], b = route[i + 1], g = f - i; return { x: a[0] + (b[0] - a[0]) * g, y: a[1] + (b[1] - a[1]) * g, g }; };
  // the k-th crossing's time, and how many of a kind ahead of k have crossed by t (with the last one's time)
  const ahead = (k, kind, t) => { let n = 0, last = null; for (let i = 0; i < k; i++) if (isSt(i) === kind){ const c = crossT(D, i); if (c <= t){ n++; last = c; } } return { n, last }; };
  for (let k = 0; k < D.queue; k++){ const c = crossT(D, k); if (c <= hideBefore) continue;
    if (t >= c){ const w = along(isSt(k) ? rS : rL, (t - c) / step); if (w) out.push({ x: w.x, y: w.y, k, moving: true, phase: w.g, standing: false }); continue; }
    if (!isSt(k)){ let j = 0; for (let i = 0; i < k; i++) if (!isSt(i) && crossT(D, i) > t) j++;
      const a = p[L - j], h = ahead(k, false, t); let x = a[0], y = a[1];
      if (h.last != null && t - h.last < step && h.last > hideBefore && L - j - 1 >= 0){ const f = (t - h.last) / step, b = p[L - j - 1]; x = b[0] + (a[0] - b[0]) * f; y = b[1] + (a[1] - b[1]) * f; }
      out.push({ x, y, k, moving: false, standing: true }); continue; }
    // the station's: i its number among them; its place now (fewer as those before it cross), reached walking from the stairs
    const i = k - st.P1; if (t < st.emerge[i]) continue;
    const h = ahead(k, true, t), sp = i - h.n, eased = h.last != null && t - h.last < step ? 1 - (t - h.last) / step : 0;
    // (target: blocks from the stairs to its place; just after the one before it crossed, still easing in from one further)
    const fromStairs = (t - st.emerge[i]) / step, target = st.Ls - Math.min(sp, st.Ls), u = Math.min(fromStairs, target - (sp < st.Ls ? eased : 0));
    const pos = st.Ls - Math.max(0, u), i0 = Math.max(0, Math.min(st.Ls, Math.floor(pos))), i1 = Math.max(0, Math.min(st.Ls, Math.ceil(pos))), g = pos - i0;
    const A = spot(i0), B = spot(i1), walking = fromStairs < target;
    out.push({ x: A[0] + (B[0] - A[0]) * g, y: A[1] + (B[1] - A[1]) * g, k, moving: walking, phase: walking ? fromStairs % 1 : 0, standing: !walking }); }
  return out;
}

// â”€â”€ the scenery (its own random stream: changing it never moves the design) â”€â”€
// The sea along the east edge; the river leaves it at the top or the bottom, winds through 2â€“3 loops, runs west along
// the edge and then through the map â€” under the drawbridge and the stone bridge â€” to the harbour at the other end.
function scenery(D, r){
  const W = D.W, H = D.H, xR = D.R + 1, n = I(r, CFG.riverRuns[0], CFG.riverRuns[1]), st0 = r() < 0.5, top = 1, bot = H - 1;
  // (2026-11-23, the user: the iron bridge after the main drawbridge) the harbour on the detour's side: at the top when the map is turned
  const startTop = CFG.train ? (!((D.dir || 1) === -1)) !== (n % 2 === 1) : st0;
  const yM0 = I(r, 6, H - 7), yM = D.tutorial && CFG.tutorial.riverY != null ? CFG.tutorial.riverY : yM0;   // the row of the river's mouth
  const cols = Array.from({ length: n }, (_, i) => W - 6 - CFG.riverGap * i), pts = [[W + 3, yM], [cols[0], yM]];
  let atTop = startTop;
  for (let i = 0; i < n; i++){ pts.push([cols[i], atTop ? bot : top]); atTop = !atTop; if (i < n - 1) pts.push([cols[i + 1], atTop ? top : bot]); }
  pts.push([xR, atTop ? top : bot]);
  D.harbourTop = !atTop; pts.push([xR, D.harbourTop ? 1.5 : H - 1.5]);
  // (2026-11-27) the tutorial: a short river, from the sea along row riverY straight to the bridge's column, then down past it
  const SS = D.tutorial ? CFG.tutorial.seaShift || 0 : 0;   // (the tutorial: the coast SS columns further west)
  if (D.tutorial && CFG.tutorial.riverY != null){ pts.length = 0; pts.push([W + 3 - SS, CFG.tutorial.riverY], [xR, CFG.tutorial.riverY], [xR, H - 1.5]); D.harbourTop = false; }
  D.riverPts = pts; D.water = new Set(); const segs = []; let s = 0;
  for (let i = 1; i < pts.length; i++){ const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], len = Math.abs(x1 - x0) + Math.abs(y1 - y0);
    segs.push({ x0, y0, x1, y1, s0: s, len }); s += len;
    const xa = Math.floor(Math.min(x0, x1)) - 1, xb = Math.ceil(Math.max(x0, x1)), ya = Math.floor(Math.min(y0, y1)) - 1, yb = Math.ceil(Math.max(y0, y1));
    for (let y = Math.max(0, ya); y <= Math.min(H - 1, yb); y++) for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x++)
      if (x0 === x1 ? (x === x0 - 1 || x === x0) : (y === y0 - 1 || y === y0)) D.water.add(x + ',' + y); }
  D.riverSegs = segs; D.riverLen = s;
  const last = segs[segs.length - 1]; D.sBridge = last.s0 + Math.abs((D.Y + 0.5) - last.y0);
  // the coast: the sea east of it, the beach along it
  const ph = U(r, 0, 6.28), ph2 = U(r, 0, 6.28), a1 = U(r, 0.3, 0.7), a2 = U(r, 0.15, 0.4);
  D.mouthY = yM;
  D.coast = y => W - 2.3 - SS + 0.7 * a1 * Math.sin(y * 0.55 + ph) + 0.7 * a2 * Math.sin(y * 1.3 + ph2);
  D.sea = new Set(); D.sand = new Set();
  for (let y = 0; y < H; y++) for (let x = W - 5 - SS; x < W; x++){ const c = D.coast(y + 0.5); if (x + 0.5 > c) D.sea.add(x + ',' + y); else if (x + 0.5 > c - 1.3 && !D.water.has(x + ',' + y)) D.sand.add(x + ',' + y); }
  for (const k of D.sea) D.water.add(k);
  { let ly = Math.round(U(r, 4, H - 5)); if (Math.abs(ly - yM) < 4) ly = yM + (yM > H / 2 ? -5 : 5); D.lighthouse = { x: W - 4 - SS, y: ly }; }
  // the harbour at the river's end
  const hy = D.harbourTop ? 0 : H - 3; D.harbour = { x: D.R - 2, y: hy, w: 6, h: 3 };
  for (let y = hy; y < hy + 3; y++) for (let x = D.R - 2; x <= D.R + 3; x++) D.water.add(x + ',' + y);
  D.moored = [[D.R - 1.5, hy + 1], [D.R + 3.5, hy + 1.2], [D.R + 3.4, hy + 2.3]].map(([x, y]) => ({ x, y: D.harbourTop ? y - 0.3 : y + 0.2, a: U(r, -0.3, 0.3) }));
  // plants: groves (a smooth random field), scattered trees, bushes, flowers, rocks
  const sd = Math.floor(r() * 1e9), field = (x, y) => { const h = (i, j) => { let v = (i * 374761393 + j * 668265263) ^ sd; v = (v ^ (v >>> 13)) * 1274126177; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy; };
  D.field = field; D.plants = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
    const f = field(x / 4.2, y / 4.2), grove = f > 0.6, v = r();
    let kind = null;
    if (grove ? v < 0.7 : v < 0.035) kind = field(x / 9 + 40, y / 9) > 0.55 ? 'pine' : 'tree';
    else if (v < (grove ? 0.8 : 0.075)) kind = 'bush';
    else if (v < (grove ? 0.84 : 0.16)) kind = 'flower';
    else if (v < (grove ? 0.86 : 0.172)) kind = 'rock';
    if (kind) D.plants.push({ tx: x, ty: y, x: x + U(r, 0.25, 0.75), y: y + U(r, 0.3, 0.8), kind, s: U(r, 0.8, 1.2), c: r() });
  }
  D.plants.sort((a, b) => a.y - b.y);
  D.tint = Array.from({ length: 70 }, () => ({ x: U(r, 0, W), y: U(r, 0, H), rx: U(r, 1.2, 3.5), ry: U(r, 0.8, 2.2), light: r() < 0.5 }));
}
// a point on the river's centre line at distance s from the sea, and the way the water runs there
function riverAt(D, s){
  for (const g of D.riverSegs){ if (s <= g.s0 + g.len){ const f = (s - g.s0) / g.len; return { x: g.x0 + (g.x1 - g.x0) * f, y: g.y0 + (g.y1 - g.y0) * f, a: Math.atan2(g.y1 - g.y0, g.x1 - g.x0) }; } }
  return null;
}
const boatSpeed = CFG.riverPerSlot / (CFG.slotSteps * CFG.stepT);   // river blocks per second
// the truncated day's home: the same house (3 Ã— 2), next to its starting point
function placeHouse(D, G, at){
  const used = new Set(); for (const n of G.N.values()) used.add(n.x + ',' + n.y);
  const [sx, sy] = at, free = (bx, by) => { for (let y = by; y < by + 2; y++) for (let x = bx; x < bx + 3; x++){
      if (x < 0 || y < 0 || x >= D.W || y >= D.H || D.water.has(x + ',' + y) || used.has(x + ',' + y)) return false;
      if (y >= D.work.y && y < D.work.y + 2 && x >= D.work.x && x < D.work.x + 3) return false; } return true; };
  for (const [bx, by] of [[sx - 1, sy - 2], [sx - 2, sy - 2], [sx, sy - 2], [sx - 1, sy + 1], [sx - 2, sy + 1], [sx, sy + 1], [sx - 3, sy - 1], [sx - 3, sy - 2]])
    if (free(bx, by)) return { x: bx, y: by };
  return null;
}

return { arrivedAt, dayFor, boardAt, b2Gate, homeBox, CFG, pDie, realized, stayPlan, rngOf, key, designDay, tutorialDay, prospect, viewOf, queueAt2, myWindowAt2, bridgeDownAt2, people2, buildGraph, detourPath, dist, noBridge, doorKey, edgeKey, afterSteps, tailSteps,
  stayCost, altFixed, stayCostPos, altPos, perfectPos, stayFacts, neutralPrice, beliefAt, riverView, gOf, BUS_GAIN, bridgeDownAt, queueAt, laneAt, headAt, myWindowAt, people, riverAt, boatSpeed, placeHouse };
})();
if (typeof module !== 'undefined') module.exports = WTU;
