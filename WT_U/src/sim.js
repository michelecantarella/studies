'use strict';
// WT_U simulation: the day as it is played, shared by the game (index.html), the replay tool (replay.html) and the
// checks run from the command line. A day is a pure function of its design (gen.js: the seed, the detour type), the
// version shown and the inputs: the same inputs at the same ticks give the same day, tick for tick.
//
// TIME runs in ticks of 1/40 s (TICK); a block is walked in STEP ticks. Nothing here reads the clock or a random number.
// INPUTS, each stamped with the tick it arrives at (the tick about to be run):
//   U D L R   a direction key goes down        u d l r   it comes up
//   x         every key released (the window lost focus, a pause)
//   g         the river is let go (tutorial only: it waits until the walker has reached the queue)
//   q         the day is given up (it ends there, unpaid)
// THE BUS (2026-11-14, the user; view.bus = { at, to }, lane tiles). It waits on tile 'at'; stepping onto that tile boards
// it, with no key of its own. It then drives along the lane to tile 'to', a block every CFG.busTicks ticks, and lets the
// walker off there; keys do nothing during the ride. Until one boards the river waits (busHold); then it runs, and the
// bus (after view.bus.wait ticks at the stop, so that the bridge is up while the river waits) reaches tile 'to' at tU. In the versions taken by bus the second bridge's road cannot be entered before the ride.
// The log is the list "<tick><code>", e.g. "0R 31r 31D 95d". The first key down starts the day (tick 0).
// What is saved for a day is its design's seed, the version, and this log; everything else is rebuilt (summary()).
const WTUSim = (() => {
const { CFG, key, buildGraph, dist, noBridge, doorKey, edgeKey, bridgeDownAt, queueAt, myWindowAt, queueAt2, myWindowAt2, bridgeDownAt2, detourPath } = WTU;
const TICK = 0.025, STEP = Math.round(CFG.stepT / TICK), BUS = CFG.busTicks || 4;
const TUT_FAST = 12;   // (2026-12-02) the tutorial's bus: the water runs this many times faster during the ride, about as in the fast bus
const DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

// view: WTU.viewOf(D, version, gate, false), plus hold: true for the tutorial
function create(D, view){
  const V = Object.assign({}, view, { spec: null });   // (every version opens the detour at the river's time tU, below)
  const S = { D, V, n: 0, rn: 0, hold: !!view.hold, started: false, keyed: false, openN: null, firstKeyN: null, done: false, unlocked: false, from: null, mvN0: 0, dir: 'R', held: [],
    steps: 0, moves: [], inputs: [], ev: [], rolled: -1, missed: 0, failSeen: 0, failAfter: 0, crossedSeen: 0, crossedAfter: 0,
    queueN: null, crossN: null, gateN: null, unlockN: null, offer: null, lastInputN: 0, lastStepN: 0,
    pointN: null, movedN: null, rolled2: -1, branchN: null, queue2N: null, cross2N: null,   // the second bridge (the versions that have one)
    bus: view.bus ? { state: 0, boardN: null, arriveN: null } : null, busHold: !!view.bus,   // bus.state: 0 waiting · 1 on the way · 2 arrived
    db: { k: 0, B: 0, state: 0, boardN: null, offN: null, to: 0 }, det: null,
    wmv: null, waits: 0, bumps: 0, idleN: 0, idleAfterOfferN: 0, decideN: null, lastMoveN: 0, fzLeft: 0, fzDone: 0 };   // (the world by moves: a wait or bump under way since wmv; the ticks with the world still)   // the bus on the detour (db.B: blocks it rides; 0: not there yet)
  S.G = buildGraph(D, V); const st = D.path[V.startIdx]; S.node = key(st[0], st[1], 0);
  S.rolled = D.boats.filter(b => b.t <= Math.max(V.hideBefore, riverT(S))).length - 1;
  if (V.b2) S.rolled2 = D.b2.boats.filter(b => b.t <= riverT(S)).length - 1;
  if (V.openAtStart) unlock(S);
  return S;
}
// THE WORLD MOVES WITH ONE'S MOVES (2026-11-20, the user: "as in Baba Is You"). The river's clock (rn) runs only while
// a move is under way: a step, a bump (an arrow key that cannot step: a wall, the queue, the bridge up) or a wait (the
// space bar), each STEP ticks long. Held, a key repeats its move. With no move under way the world stands still and the
// real clock (n) keeps running: that time is the indecision, recorded apart (idleN, idleAfterOfferN, decideN)
const riverT = S => S.rn * TICK + S.V.tOffset;
const moving = S => !!S.from || S.wmv != null;
const nodeOf = (S, k) => S.G.N.get(k);
const onBridgeTile = S => { const n = nodeOf(S, S.node); return n.l === 0 && n.y === S.D.Y && (n.x === S.D.R || n.x === S.D.R + 1); };
const crossed = S => { const n = nodeOf(S, S.node); return n.l === 0 && (S.D.dir || 1) * (n.y - S.D.Y) <= 0 && n.x >= S.D.R; };   // on work's side of the river, on or beyond the road
const bridgeDown = S => bridgeDownAt(S.D, riverT(S)) || onBridgeTile(S);        // what one sees
const myTurn = S => myWindowAt(S.D, riverT(S)) || onBridgeTile(S);              // what lets the walker on: one person per opening
const pathIdx = (S, k) => { const n = nodeOf(S, k); return n.l === 0 ? S.D.pathIdx.get(n.x + ',' + n.y) : undefined; };
// the second bridge: its road (index along it, its last tile at the bridge), its queue, its turn
const pathIdx2 = (S, k) => { if (!S.V.b2) return undefined; const n = nodeOf(S, k); return n.l === 0 ? S.D.b2.idx.get(n.x + ',' + n.y) : undefined; };
const onBridgeTile2 = S => { if (!S.V.b2) return false; const n = nodeOf(S, S.node); return n.l === 0 && n.y === S.D.b2.Y2 && (n.x === S.D.R || n.x === S.D.R + 1); };
const inFront2 = S => S.V.b2 ? queueAt2(S.D, riverT(S)) : 0;
const atTail2 = S => { const j = pathIdx2(S, S.node); return j != null && j === S.D.b2.L - inFront2(S); };
const myTurn2 = S => myWindowAt2(S.D, riverT(S)) || onBridgeTile2(S);
const bridgeDown2 = S => !!S.V.b2 && (bridgeDownAt2(S.D, riverT(S)) || onBridgeTile2(S));
const inFront = S => queueAt(S.D, riverT(S));                                   // people still standing in front
// (2026-11-19, THE STATION) one's place in the queue: behind the lane's people only (the station's wait beside the head)
const laneFront = S => WTU.laneAt ? WTU.laneAt(S.D, riverT(S)) : inFront(S);
// (2026-11-19, THE RAILWAY) the queue's head: before the barrier until the train has passed
const headOf = S => WTU.headAt ? WTU.headAt(S.D, riverT(S)) : S.D.L;
const atTail = S => { const i = pathIdx(S, S.node); return i != null && i === headOf(S) - laneFront(S); };   // right behind the queue (at the bridge once it has gone)
const onDetour = S => nodeOf(S, S.node).l === 1;
function ev(S, type, o){ S.ev.push(Object.assign({}, o || {}, { n: S.n, type })); }
function passable(S, e){
  if (e.kind === 'bridge') return myTurn(S); if (e.kind === 'bridge2') return myTurn2(S); if (e.kind === 'gate') return S.unlocked;
  // nobody overtakes: the tiles of the people in front are taken (2026-11-24: a tile freed during the step, by a 6 that lets
  // the one in front cross, can be stepped into: the queue moves up together; else one reached the queue a step late)
  // (2026-11-26, the user: "one can walk over the people as they move up in the queue") a tile is free only once the person who
  // stood on it has finished stepping forward, a step after the crossing ahead (was: as soon as the step began, or even a step early)
  // (later the same day: as the person ahead starts stepping forward, one may follow behind, step for step: never into a tile
  // before its person has started to leave it)
  const tEnd = riverT(S) + 1e-6, front = WTU.laneAt ? WTU.laneAt(S.D, tEnd) : queueAt(S.D, tEnd), head = WTU.headAt ? WTU.headAt(S.D, tEnd) : S.D.L;
  const i = pathIdx(S, e.to); if (i != null && i > head - front) return false;
  if (S.bus && S.bus.state === 0 && pathIdx2(S, e.to) != null) return false;   // the bus first
  const j = pathIdx2(S, e.to); return !(j != null && j > S.D.b2.L - inFront2(S));
}
// the step in direction k from where one stands, if there is a road that way and it can be walked now
function stepEdge(S, k){
  const [a, b] = DIRS[k], n = nodeOf(S, S.node);
  const e = S.G.E.get(S.node).find(e => { const m = nodeOf(S, e.to); return m.x - n.x === a && m.y - n.y === b; });
  return e && passable(S, e) ? e : null;
}
const riding = S => (!!S.bus && S.bus.state === 1) || S.db.state === 1;
// the bus's place along the lane after boarding, as a fraction of a tile (2026-11-16, the user: it stood still with one on
// board): the time it must take ('wait' ticks more than driving at full speed, so that it reaches 'to' at tU) is spread
// over the whole ride, at an even speed, instead of waiting at the stop first
const busPos = (S, alpha) => { const b = S.V.bus, len = b.to - b.at, dur = len * BUS + (b.wait || 0); return dur <= 0 ? b.to : b.at + len * Math.min(1, Math.max(0, S.n - S.bus.boardN + (alpha || 0)) / dur); };
const busTile = (S, alpha) => Math.min(S.V.bus.to, Math.floor(busPos(S, alpha) + 1e-9));
const canMove = S => !S.from && !S.done && !riding(S) && Object.keys(DIRS).some(k => stepEdge(S, k));
function tryStep(S, k, at){
  if (riding(S)) return false;
  S.dir = k; const e = stepEdge(S, k); if (!e) return false; const n = nodeOf(S, S.node);
  if (S.node === edgeKey(S.D) && e.kind === 'bridge'){ S.crossN = at; ev(S, 'cross'); }
  if (e.kind === 'bridge2' && S.cross2N == null && pathIdx2(S, S.node) != null){ S.cross2N = at; ev(S, 'cross2'); }
  if (S.branchN == null && pathIdx2(S, e.to) != null){ S.branchN = at; ev(S, 'branch'); }   // onto the second bridge's road
  if (e.kind === 'gate' && nodeOf(S, e.to).l === 1 && S.gateN == null){ S.gateN = at; S.gate2 = pathIdx2(S, S.node) != null ? 1 : 0;   // gate2: by the second bridge's entrance
    ev(S, 'gate', { boats_bridge_up_after_offer: S.failAfter, people_crossed_after_offer: S.crossedAfter, in_front: inFront(S) }); }
  S.from = [n.x, n.y]; S.node = e.to; S.mvN0 = at; S.steps++; S.lastStepN = at; S.moves.push(at + k);
  // (2026-11-20: the detour appears as one reaches the place of the offer, arrive(); the world then stands still until
  // the next move, so no time to react is needed any more: the earlier opening, on starting the step, is gone)
  return true;
}
// a move (2026-11-20): a step if the key can step; with the space bar (Z), a wait of one block on the spot. (2026-11-23,
// the user: no time passes against a wall, so that a misclick or an arrow held down without looking does not move the world)
// an arrow that cannot step (a wall, the queue, the bridge up) only turns one that way: no move, counted as a bump when
// freshly pressed (fresh), not at every tick it is held
function startMove(S, k, at, fresh){
  if (riding(S) || S.done) return false;
  S.queued = null;
  if (k !== 'Z'){ const ok = tryStep(S, k, at); if (!ok){ S.dir = k; if (fresh) S.bumps++; return false; } }
  if (S.unlocked && S.decideN == null) S.decideN = at - S.unlockN;   // the first move after the offer: the time taken to decide
  S.lastMoveN = at;
  if (k === 'Z'){ S.wmv = at; S.waits++; }
  return true;
}
function arrive(S){
  S.from = null;
  // (2026-11-17, the user: a key held on the bus walks on as soon as it stops) the keys held stay held during the ride
  if (S.bus && S.bus.state === 0 && pathIdx(S, S.node) === S.V.bus.at){ S.bus.state = 1; S.bus.boardN = S.n; S.busHold = !!S.V.bus.frozen; S.queued = null; ev(S, 'bus'); return; }   // onto the bus: the river runs again
  if (S.det && S.db.state === 0 && S.db.B > 0 && S.node === key(S.det[0][0], S.det[0][1], 1)){ S.db.state = 1; S.db.boardN = S.n; S.db.to = S.db.B; S.held = []; ev(S, 'detour_bus', { B: S.db.B }); return; }   // onto the detour's bus
  if (atTail(S) && S.queueN == null){ S.queueN = S.n; ev(S, 'queue', { in_front: inFront(S) }); }
  if (S.pointN == null && pathIdx(S, S.node) === (S.V.place != null ? S.V.place : S.D.dIdx)){ S.pointN = S.n; ev(S, 'point', { in_front: inFront(S) }); }   // the place where the detour opens in the design
  if (S.V.b2 && S.queue2N == null && atTail2(S)){ S.queue2N = S.n; ev(S, 'queue2', { in_front: inFront2(S) }); }
  // (2026-11-16 evening, the user: "assign the offer to the progress along the way, not to a timer") the detour opens as
  // one reaches the place of the offer on the lane (on foot, or let off there by the bus)
  if (S.V.byPlace && !S.unlocked && !(S.bus && S.bus.state < 2)){ const i = pathIdx(S, S.node); if (i != null && i >= S.V.place) unlock(S); }
  if (S.node === doorKey(S.D)){ S.done = true; S.held = []; ev(S, 'arrived'); }
}
function unlock(S){
  const D = S.D; S.unlocked = true; S.unlockN = S.n; S.fzLeft = D.freeze ? Math.round(D.freeze * STEP) : 0; S.V.spec = D.gate[S.V.gateKey || S.V.gate].spec; S.G = buildGraph(D, S.V); S.det = detourPath(D, S.V.gateIdx, S.V.spec);
  const n = nodeOf(S, S.node);
  // (2026-11-20, the user: "when the detour opens the game pauses even if I keep pressing": taken back) the keys held
  // and a key pressed during the last step go on as they are
  S.offer = { n: S.n, in_queue: atTail(S) ? 1 : 0, people_in_front: inFront(S), at: n.x + ',' + n.y, steps_walked: S.steps, waited_in_queue_ticks: S.queueN == null ? 0 : S.n - S.queueN,
    people_seen_crossing: S.crossedSeen, boats_bridge_up_seen: S.failSeen, detour_from_here: dist(S.G, S.node, doorKey(D), noBridge) };
  ev(S, 'unlock', S.offer);
}
function input(S, code){
  if (S.done) return;
  S.inputs.push(S.n + code); S.lastInputN = S.n;
  if (code === 'x'){ S.held = []; S.queued = null; return; }
  if (code === 'g'){ S.hold = false; return; }
  // (2026-11-24, the user: the idle time counts from the day's opening, and the replay shows it) 'o': the map has appeared,
  // the clock (n) runs from here; the ticks before the first key are idle ticks (S.openN, S.firstKeyN)
  if (code === 'o'){ if (!S.started){ S.started = true; S.openN = S.n; ev(S, 'open'); } return; }
  if (code === 'q'){ S.held = []; S.from = null; S.done = true; S.gaveUpN = S.n; ev(S, 'gave_up'); return; }
  const k = code.toUpperCase(); if (!DIRS[k] && k !== 'Z') return;   // (Z: the space bar, a wait)
  if (code !== k){ S.held = S.held.filter(x => x !== k); return; }
  if (!S.keyed){ S.keyed = true; S.started = true; S.firstKeyN = S.n; ev(S, 'start'); }
  if (!S.held.includes(k)) S.held.push(k);
  S.offBus = false;   // (a key pressed after the ride: one walks one's own way)
  // (2026-11-20, the user: "sometimes an input is not taken if I was not quick") a key pressed during a move is kept and
  // made as soon as that move ends, even if let go before: a quick tap is never lost
  if (!moving(S) && !riding(S)) startMove(S, k, S.n, true); else if (moving(S)) S.queued = k;
}
function tick(S){
  if (!S.started || S.done) return;
  // the world (the river) moves only during a move or a ride; otherwise the tick is time spent deciding
  const busy = moving(S) || riding(S);
  // (2026-11-23, THE FREEZE) the first D.freeze moves after the offer the river's clock stands still (the iron bridge is down
  // for the train: boats and people wait where they are); the water, one's moves and the train go on
  const frozen = busy && S.fzLeft > 0;
  // (2026-11-24, the user: "let time run by itself again") CFG.worldByMoves false: the river's clock runs on every tick from
  // the first key (not during the bus's ride, busHold); true: only during one's moves (2026-11-20)
  S.n++; if (!S.hold && !S.busHold && (CFG.worldByMoves ? busy : S.keyed) && !frozen) S.rn++;
  // (2026-12-02, the user: THE FAST BUS, 'busprog') during the ride the river's clock runs fast, from the day's start to the
  // moment of the offer, so that one arrives at one's place as the offer comes having seen the boats, the rolls and the people
  // crossing on the way; the ride itself lasts as long as the ordinary bus's
  // (2026-12-02, the user: "let time run, with the waves") the water runs as fast as the river's clock during the fast ride:
  // S.wx, the water's extra ticks beyond the real ones, S.wr the extra of the last tick (for the drawing between ticks); in
  // the tutorial, where the river is held until the drawbridge, the water alone runs fast during the bus's ride
  S.wr = 0;
  if (S.bus && S.bus.state === 1 && S.V.bus.fast){ const b = S.V.bus, dur = (b.to - b.at) * BUS + (b.wait || 0), f = dur > 0 ? Math.min(1, (S.n - S.bus.boardN) / dur) : 1, rn0 = S.rn;
    S.rn = (b.fast.tEnd - S.V.tOffset) / TICK * f; S.wr = Math.max(0, S.rn - rn0 - 1); }
  else if (S.hold && S.bus && S.bus.state === 1) S.wr = TUT_FAST - 1;
  S.wx = (S.wx || 0) + S.wr;
  if (busy) S.mn = (S.mn || 0) + 1;   // (the ticks of one's moves: the water flows with them, also while the river's clock is held, in the tutorial)
  if (frozen){ S.fzLeft--; S.fzDone++; }
  if (!busy){ S.idleN++; if (S.unlocked) S.idleAfterOfferN++; }
  if (S.bus && S.bus.state === 1){ const b = S.V.bus, i = busTile(S, 0), c = S.D.path[i]; S.node = key(c[0], c[1], 0);
    const p = S.D.path[Math.max(0, i - 1)]; S.dir = c[0] > p[0] ? 'R' : c[0] < p[0] ? 'L' : c[1] > p[1] ? 'D' : 'U';
    if (i >= b.to){ S.bus.state = 2; S.bus.arriveN = S.n; S.busHold = false; ev(S, 'bus_arrived'); arrive(S); S.offBus = true; } }
  if (S.db.state === 1){ const i = Math.min(S.db.to, Math.floor((S.n - S.db.boardN) / BUS)), c = S.det[i], p = S.det[Math.max(0, i - 1)]; S.node = key(c[0], c[1], 1);   // riding the detour's bus
    S.dir = c[0] > p[0] ? 'R' : c[0] < p[0] ? 'L' : c[1] > p[1] ? 'D' : 'U';
    if (i >= S.db.to){ S.db.state = 2; S.db.offN = S.n; S.held = []; ev(S, 'detour_bus_off'); arrive(S); } }
  const D = S.D, rt = riverT(S);
  if (!S.V.byPlace && !S.unlocked && !(S.bus && S.bus.state < 2) && rt >= D.tU - 1e-9) unlock(S);   // (the tutorial, and older designs: at river time tU)   // (on the tick one arrives, by bus or on foot: not one tick later for a rounding)
  // the bus on the detour: at each person in front who crosses after the offer, it appears (or goes further), until boarded
  while (D.detBus && S.db.k < D.detBus.length && rt >= D.detBus[S.db.k].t - 1e-9){ if (S.db.state === 0){ S.db.B = D.detBus[S.db.k].B; ev(S, 'detour_bus_moved', { B: S.db.B }); } S.db.k++; }
  // truncated: the gate moves from the end of the queue to the place of the offer when the detour opens in the other versions
  // (not if one is already on the detour: its road stays as it is)
  if (S.V.gateKey === 'trunc0' && S.movedN == null && rt >= D.tU){
    if (nodeOf(S, S.node).l === 0){ const g = D.gate.trunc; S.V.gateKey = 'trunc'; S.V.gateIdx = g.idx; S.V.spec = g.spec; S.V.back = g.back; S.G = buildGraph(D, S.V); S.movedN = S.n; ev(S, 'gate_moved'); }
    else S.movedN = -1; }
  let passed = S.rolled; while (passed + 1 < D.boats.length && D.boats[passed + 1].t <= rt) passed++;
  for (let k = S.rolled + 1; k <= passed; k++){ const b = D.boats[k], oi = b.open && !b.last ? D.opens.indexOf(b.t) : -1, mine = oi >= D.queue;   // the bridge comes down: someone in front crosses, or it is one's own turn
    ev(S, 'boat', { k, roll: b.roll, down: b.open ? 1 : 0, last: b.last ? 1 : 0, in_front: inFront(S), mine: mine ? 1 : 0 });
    if (!crossed(S) && S.gateN == null){
      if (b.open && !b.last && !mine && S.queueN != null) S.unlocked ? S.crossedAfter++ : S.crossedSeen++;
      if (!b.open && !b.last && S.queueN != null) S.unlocked ? S.failAfter++ : S.failSeen++;
      if (mine && S.node !== edgeKey(D)) S.missed++; } }
  S.rolled = passed;
  if (S.V.b2){ const B = D.b2.boats; let p2 = S.rolled2; while (p2 + 1 < B.length && B[p2 + 1].t <= rt) p2++;   // the second bridge's dice
    for (let k = S.rolled2 + 1; k <= p2; k++){ const b = B[k]; ev(S, 'boat2', { k, roll: b.roll, down: b.open ? 1 : 0, last: b.last ? 1 : 0, in_front: inFront2(S), mine: b.open && D.b2.opens.indexOf(b.t) >= D.b2.queue ? 1 : 0 }); }
    S.rolled2 = p2; }
  // steps keep exact time: the next one starts on the tick the last one ends
  if (riding(S)) return;
  while (moving(S) && S.n >= (S.from ? S.mvN0 : S.wmv) + STEP){ const end = (S.from ? S.mvN0 : S.wmv) + STEP;
    if (S.from) arrive(S); else S.wmv = null; if (S.done) break; const fr = !!S.queued, k = S.queued || nextKey(S); if (k) startMove(S, k, end, fr); }
  // (2026-11-30, the user: "holding an arrow down must not work if held too long") an arrow held while the walker cannot step
  // (a wall, the queue, the bridge up) is let go after two steps' time: to move on it must be pressed again. Walking is unchanged
  if (!moving(S) && !S.done){ const fr = !!S.queued, k = S.queued || nextKey(S);
    if (k){ const ok = startMove(S, k, S.n, fr);
      if (ok || k === 'Z') S.blockN = null;
      else { if (S.blockN == null) S.blockN = S.n; if (S.n - S.blockN >= 2 * STEP){ S.held = S.held.filter(x => x !== k); S.blockN = null; S.holdsDropped = (S.holdsDropped || 0) + 1; } } }
    else S.blockN = null; }
  if (S.offBus && !S.held.length) S.offBus = false;
}
// the way to step: the last key held; just off the bus with a key still held from before the ride, on along the lane
// toward the bridge (the bus's way), until that key is let go or another is pressed (S.offBus)
function nextKey(S){
  const k = S.held[S.held.length - 1]; if (!k || !S.offBus) return k;
  const i = pathIdx(S, S.node), D = S.D; if (i == null) return k; if (i >= D.L) return 'R';   // (at the bridge: across it, east)
  const a = D.path[i], b = D.path[i + 1]; return b[0] > a[0] ? 'R' : b[0] < a[0] ? 'L' : b[1] > a[1] ? 'D' : 'U';
}
// where the walker is drawn: alpha = the part of the next tick already elapsed (0 … 1)
// the bus as drawn: waiting at its stop, or on the way (then the walker is inside and is not drawn), or gone
function busAt(S, alpha){
  if (!S.bus || S.bus.state === 2) return null; const b = S.V.bus, P = S.D.path;
  if (S.bus.state === 0){ const c = P[b.at], q = P[Math.min(P.length - 1, b.at + 1)]; return { x: c[0], y: c[1], dx: q[0] - c[0], dy: q[1] - c[1], riding: false }; }
  const f = busPos(S, alpha), i = Math.min(b.to, Math.floor(f + 1e-9)), j = Math.min(b.to, i + 1), g = i >= b.to ? 0 : f - Math.floor(f + 1e-9), c = P[i], q = P[j], h = j > i ? q : c, o = j > i ? c : P[Math.max(0, i - 1)];
  return { x: c[0] + (q[0] - c[0]) * g, y: c[1] + (q[1] - c[1]) * g, dx: h[0] - o[0], dy: h[1] - o[1], riding: true };
}
// the detour's bus as drawn: waiting just past the gate, or on the way (the walker inside), or gone; with where it stops
function detourBusAt(S, alpha){
  if (!S.det || S.db.B <= 0 || S.db.state === 2) return null; const P = S.det, to = S.db.state === 1 ? S.db.to : S.db.B, end = P[Math.min(P.length - 1, to)];
  if (S.db.state === 0){ const c = P[0], q = P[1] || P[0]; return { x: c[0], y: c[1], dx: q[0] - c[0], dy: q[1] - c[1], riding: false, stop: end }; }
  const f = (S.n - S.db.boardN + (alpha || 0)) / BUS, i = Math.min(to, Math.floor(f)), j = Math.min(to, i + 1), g = i >= to ? 0 : f - Math.floor(f), c = P[i], q = P[j], h = j > i ? q : c, o = j > i ? c : P[Math.max(0, i - 1)];
  return { x: c[0] + (q[0] - c[0]) * g, y: c[1] + (q[1] - c[1]) * g, dx: h[0] - o[0], dy: h[1] - o[1], riding: true, stop: end };
}
function playerAt(S, alpha){
  if (riding(S)) return null;
  const n = nodeOf(S, S.node); let x = n.x, y = n.y, ph = 0;
  if (S.from){ const f = Math.min(1, (S.n - S.mvN0 + (alpha || 0)) / STEP); x = S.from[0] + (n.x - S.from[0]) * f; y = S.from[1] + (n.y - S.from[1]) * f; ph = f; }
  return { x, y, layer: n.l, dir: { U: 'up', D: 'down', L: 'left', R: 'right' }[S.dir], moving: !!S.from, phase: ph };
}
const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, '0'); };
// what a day came to: rebuilt from the inputs by the replay, and saved with them as a check
function summary(S){
  const route = S.cross2N != null ? 'bridge2' : S.gateN != null && S.crossN == null ? 'detour' : 'bridge', o = S.offer || {}, arrived = S.done && S.gaveUpN == null;
  return { finished: arrived ? 1 : 0, gave_up: S.gaveUpN != null ? 1 : 0, gave_up_tick: S.gaveUpN == null ? null : S.gaveUpN, ticks: S.n, time_s: +(S.n * TICK).toFixed(3), steps: S.steps,
    route: arrived ? route : '', switched: arrived && route === 'detour' ? 1 : 0,
    entered_detour: S.gateN != null ? 1 : 0, entered_by_gate2: S.gateN != null ? (S.gate2 || 0) : null, gate_tick: S.gateN, cross_tick: S.crossN, queue_tick: S.queueN, unlock_tick: S.unlockN, point_tick: S.pointN, gate_moved_tick: S.movedN,
    offer_in_queue: o.in_queue == null ? null : o.in_queue, offer_in_front: o.people_in_front == null ? null : o.people_in_front, offer_at: o.at || '', offer_steps_walked: o.steps_walked == null ? null : o.steps_walked,
    offer_waited_ticks: o.waited_in_queue_ticks == null ? null : o.waited_in_queue_ticks, offer_detour_blocks: o.detour_from_here == null ? null : o.detour_from_here,
    people_crossed_before_offer: S.crossedSeen, boats_up_before_offer: S.failSeen, people_crossed_after_offer: S.crossedAfter, boats_up_after_offer: S.failAfter, own_openings_missed: S.missed,
    bus: S.bus ? 1 : 0, bus_board_tick: S.bus ? S.bus.boardN : null, bus_arrive_tick: S.bus ? S.bus.arriveN : null,
    detour_bus_blocks: S.db.B, detour_bus_board_tick: S.db.boardN, detour_bus_off_tick: S.db.offN,
    bridges: S.V.b2 ? 2 : 1, branch_tick: S.branchN, queue2_tick: S.queue2N, cross2_tick: S.cross2N,
    // (2026-11-20, the world by moves) the two outcomes: the world's time spent (moves) and the time with the world still
    world_ticks: S.rn, freeze_ticks: S.fzDone, idle_ticks: S.idleN, idle_after_offer_ticks: S.idleAfterOfferN, decide_ticks: S.decideN, waits: S.waits, bumps: S.bumps, open_tick: S.openN, first_key_tick: S.firstKeyN,
    checksum: hash(S.moves.join(' ') + '|' + S.n) };
}
const parseInputs = s => String(s || '').trim().split(/\s+/).filter(Boolean).map(x => { const m = /^(\d+)([A-Za-z])$/.exec(x); return m ? [+m[1], m[2]] : null; }).filter(Boolean);
// one tick of a replay: the inputs stamped with this tick, then the tick. cur = { i } (the next input)
function replayTick(S, list, cur){
  while (cur.i < list.length && list[cur.i][0] <= S.n){ input(S, list[cur.i][1]); cur.i++; }
  tick(S);
}
// the day played again from its inputs, up to tick 'upTo' (default: to its end, or two blocks past the last input)
function replay(D, view, inputs, upTo){
  const S = create(D, view), list = typeof inputs === 'string' ? parseInputs(inputs) : inputs, cur = { i: 0 };
  const end = upTo != null ? upTo : (list.length ? list[list.length - 1][0] : 0) + 2 * STEP;
  while (!S.done && S.n < end){ const n0 = S.n; replayTick(S, list, cur); if (S.n === n0) break; }   // not started: nothing more can happen
  while (cur.i < list.length && list[cur.i][0] <= S.n && !S.done){ input(S, list[cur.i][1]); cur.i++; }
  return S;
}
return { TICK, STEP, DIRS, create, input, tick, riverT, nodeOf, onBridgeTile, crossed, bridgeDown, myTurn, pathIdx, inFront, atTail, pathIdx2, onBridgeTile2, inFront2, atTail2, bridgeDown2, onDetour, canMove, stepEdge,
  playerAt, busAt, detourBusAt, riding, BUS, summary, parseInputs, replayTick, replay, hash };
})();
if (typeof module !== 'undefined') module.exports = WTUSim;
