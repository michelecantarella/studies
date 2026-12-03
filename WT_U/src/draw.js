'use strict';
// WT_U drawing, shared by the game and the lab. Everything is drawn from the design (gen.js) at a tile size T:
//   const sc = WTUDraw.prepare(D, view, G, T)   — the still picture (ground, river, roads, houses, plants), kept
//   WTUDraw.frame(ctx, sc, state)               — one frame: the picture, then what moves
// state: { t (river time), down (bridge: 0 up … 1 down), unlocked, player: {x, y, layer, dir, moving, phase} | null,
//          buoy (river distance from the bridge, or null), marks: { start, gate } (lab) }
const WTUDraw = (() => {
const { CFG, riverAt: riverAt0, boatSpeed } = WTU;
// (2026-11-26, the user: "the boats end up on land at the bends") a point on the river's middle line as it is drawn: within
// RIVER_R of a bend (less where a stretch is short) the boats follow a curve between the two straight runs, as the water does,
// instead of the bend's corner; elsewhere as before. The same distance along the river, so the boats keep their times
function riverAt(D, s){
  const G = D.riverSegs; if (!G) return riverAt0(D, s);
  for (let i = 0; i < G.length - 1; i++){ const g = G[i], h = G[i + 1], sc = g.s0 + g.len, r = Math.min(RIVER_R, g.len / 2, h.len / 2);
    if (r > 0 && s >= sc - r && s <= sc + r){ const u = (s - (sc - r)) / (2 * r), d0 = [(g.x1 - g.x0) / g.len, (g.y1 - g.y0) / g.len], d1 = [(h.x1 - h.x0) / h.len, (h.y1 - h.y0) / h.len];
      const P0 = [g.x1 - d0[0] * r, g.y1 - d0[1] * r], P1 = [g.x1, g.y1], P2 = [g.x1 + d1[0] * r, g.y1 + d1[1] * r], m = 1 - u;
      const x = m * m * P0[0] + 2 * u * m * P1[0] + u * u * P2[0], y = m * m * P0[1] + 2 * u * m * P1[1] + u * u * P2[1];
      const dx = 2 * m * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]), dy = 2 * m * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]);
      return { x, y, a: Math.atan2(dy, dx) }; }
    if (s < sc - r) break; }
  return riverAt0(D, s);
}
const COL = {
  grass: '#8ecb6c', grassL: '#9ad578', grassD: '#82c061', tuft: '#6cb154',
  road: '#ecdcae', roadE: '#c6aa6e', pebble: '#d2bd88',
  det: '#d5dadd', detE: '#98a2a9', detP: '#b9c1c7',
  water: '#4ea8df', waterL: '#66b8e8', bank: '#57a04a', bankS: '#d2c088',
  sea: '#2f86c9', seaD: '#2a79b9', sand: '#f1e0ab', sandD: '#e2cb8b',
  wood: '#b98850', woodD: '#7b5730', woodL: '#d5aa72', stone: '#aab0b5', stoneD: '#868d93', stoneL: '#c8cdd1',
  blue: '#2f6fc8', green: '#2e9d4f', red: '#c84b2f', ink: '#1a1a18',
};
// the shore as drawn (2026-11-14, the user: the river met the sea on a straight edge, with square tips of sand). The coast
// bends in just a little where the river runs into the sea (depth, over w rows), the river widens across the beach to h1
// rows on each side and ends exactly on the shore line (clip), and the foam is open over that width (gap). A deeper bay
// looked like the sea pushing into the river: the river's last bend is only four blocks from the coast. Only the
// drawing: the tiles of water and sand (gen.js) are those of before.
const BAY = { depth: 0.6, w: 2.6, h1: 1.6, clip: true, gap: 1.7, fade: 0 };
// (2026-11-24, the user: sand down to the water at the mouth) the bay is never so deep that the beach reaches the river's
// last bend: its far bank and a strip of grass stay between them
const RIVER_R = 1.5;   // the radius of the river's bends (blocks, on its middle line)
const bayDepth = D => D.riverPts ? Math.min(BAY.depth, Math.max(0, D.coast(D.mouthY) - (D.riverPts[1][0] + 2.9))) : BAY.depth;
// (2026-11-24, the user: odd corners at the mouth) the beach never closer than a block of grass to the river's last run
// (its far bank at 1.25 blocks from its middle line, then a block of grass, then the beach's 1.35): a smooth maximum, no kink
const smoothMax = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (a - b) / k)); return a * h + b * (1 - h) + k * h * (1 - h) / 2; };
const coastOf = (D, y) => { const c0 = D.coast(y) - bayDepth(D) * Math.exp(-Math.pow((y - D.mouthY) / BAY.w, 2)); return D.riverPts && D.sPort == null ? smoothMax(c0, D.riverPts[1][0] + 3.6, 0.8) : c0; };   // (2026-11-26: not with the port: the shore keeps its own line)
function hash(D, x, y, k){ let h = (x * 374761393 + y * 668265263 + (k || 0) * 2246822519) ^ D.seed; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const ell = (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832); };

// ── small things ──
let SHADOWS = true;   // false while plants are drawn again over a walker: their shadows are already on the ground
function tree(c, x, y, s, tone, T){
  if (SHADOWS){ c.fillStyle = 'rgba(20,40,20,.22)'; ell(c, x + T * .1, y + T * .06, T * .36 * s, T * .17 * s); c.fill(); } if (SHADOWS === 'only') return;
  c.fillStyle = '#6b4a2b'; c.fillRect(x - T * .05, y - T * .3 * s, T * .1, T * .34 * s);
  const cy = y - T * .55 * s, r = T * .38 * s;
  c.fillStyle = tone < .5 ? '#2c7a39' : '#2f8140'; ell(c, x, cy, r, r * .95); c.fill();
  c.fillStyle = tone < .5 ? '#3c9648' : '#42a04f'; ell(c, x - r * .18, cy - r * .16, r * .74, r * .7); c.fill();
  c.fillStyle = '#62b85f'; ell(c, x - r * .34, cy - r * .36, r * .34, r * .3); c.fill();
  c.fillStyle = 'rgba(20,60,25,.35)'; ell(c, x + r * .3, cy + r * .42, r * .5, r * .28); c.fill();
}
function pine(c, x, y, s, tone, T){
  if (SHADOWS){ c.fillStyle = 'rgba(20,40,20,.22)'; ell(c, x + T * .08, y + T * .05, T * .3 * s, T * .14 * s); c.fill(); } if (SHADOWS === 'only') return;
  c.fillStyle = '#5d4023'; c.fillRect(x - T * .04, y - T * .2 * s, T * .08, T * .24 * s);
  for (let i = 0; i < 3; i++){ const w = T * (.36 - i * .08) * s, by = y - T * (.14 + i * .24) * s, h = T * .36 * s;
    c.fillStyle = tone < .5 ? '#256b43' : '#2a744a'; c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, by - h); c.lineTo(x + w, by); c.closePath(); c.fill();
    c.fillStyle = '#3c8f5b'; c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, by - h); c.lineTo(x - w * .1, by); c.closePath(); c.fill(); }
}
function bush(c, x, y, s, tone, T){
  if (SHADOWS){ c.fillStyle = 'rgba(20,40,20,.2)'; ell(c, x + T * .05, y + T * .04, T * .24 * s, T * .1 * s); c.fill(); } if (SHADOWS === 'only') return;
  c.fillStyle = '#3f9345'; ell(c, x - T * .09 * s, y - T * .1 * s, T * .17 * s, T * .15 * s); c.fill(); ell(c, x + T * .1 * s, y - T * .09 * s, T * .16 * s, T * .14 * s); c.fill();
  c.fillStyle = '#5db45a'; ell(c, x - T * .12 * s, y - T * .15 * s, T * .09 * s, T * .07 * s); c.fill();
  if (tone < .45){ c.fillStyle = '#d8484b'; for (const [a, b] of [[-.1, -.06], [.08, -.12], [.13, -.03]]){ ell(c, x + T * a * s, y + T * b * s, T * .028, T * .028); c.fill(); } }
}
function flowers(c, x, y, s, tone, T){
  const col = tone < .33 ? '#ffd84a' : tone < .66 ? '#ff8fb1' : '#ffffff';
  for (const [a, b] of [[-.16, 0], [.05, -.12], [.17, .06]]){ const fx = x + T * a, fy = y + T * b;
    c.strokeStyle = '#5aa64a'; c.lineWidth = Math.max(1, T * .03); c.beginPath(); c.moveTo(fx, fy + T * .1); c.lineTo(fx, fy); c.stroke();
    c.fillStyle = col; for (let k = 0; k < 4; k++){ ell(c, fx + Math.cos(k * 1.571) * T * .045, fy + Math.sin(k * 1.571) * T * .045, T * .04, T * .04); c.fill(); }
    c.fillStyle = tone < .33 ? '#e89b1c' : '#ffe27a'; ell(c, fx, fy, T * .03, T * .03); c.fill(); }
}
function rock(c, x, y, s, T){
  if (SHADOWS){ c.fillStyle = 'rgba(20,40,20,.2)'; ell(c, x + T * .05, y + T * .05, T * .22 * s, T * .09 * s); c.fill(); } if (SHADOWS === 'only') return;
  c.fillStyle = '#8b9299'; c.beginPath(); c.moveTo(x - T * .2 * s, y); c.lineTo(x - T * .12 * s, y - T * .18 * s); c.lineTo(x + T * .08 * s, y - T * .22 * s); c.lineTo(x + T * .2 * s, y - T * .06 * s); c.lineTo(x + T * .16 * s, y + T * .04 * s); c.lineTo(x - T * .14 * s, y + T * .05 * s); c.closePath(); c.fill();
  c.fillStyle = '#b3b9be'; c.beginPath(); c.moveTo(x - T * .12 * s, y - T * .16 * s); c.lineTo(x + T * .07 * s, y - T * .2 * s); c.lineTo(x + T * .02 * s, y - T * .08 * s); c.lineTo(x - T * .14 * s, y - T * .04 * s); c.closePath(); c.fill();
}
// A fishing boat seen from above, bow first along +x. wt: the river time, for its wake (null: at rest, no wake).
function boat(c, x, y, a, T, wt){
  c.save(); c.translate(x, y); c.rotate(a);
  if (wt != null){   // the wake: ripples leaving the stern, spreading and fading as they fall behind
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++){ const f = ((wt * 0.8 + i / 3) % 1 + 1) % 1, d = T * (.7 + f * .75), sp = T * (.14 + f * .26);
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - f)).toFixed(3) + ')'; c.lineWidth = Math.max(1, T * .055);
      c.beginPath(); c.moveTo(-d + T * .12, -sp); c.quadraticCurveTo(-d - T * .05, 0, -d + T * .12, sp); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = Math.max(1, T * .05);   // the bow wave
    c.beginPath(); c.moveTo(T * .88, 0); c.quadraticCurveTo(T * .6, -T * .34, T * .28, -T * .42); c.moveTo(T * .88, 0); c.quadraticCurveTo(T * .6, T * .34, T * .28, T * .42); c.stroke(); }
  const hull = s => { c.beginPath(); c.moveTo(T * .84 * s, 0); c.bezierCurveTo(T * .6 * s, T * .3 * s, T * .1 * s, T * .36 * s, -T * .5 * s, T * .32 * s);
    c.quadraticCurveTo(-T * .74 * s, T * .3 * s, -T * .74 * s, 0); c.quadraticCurveTo(-T * .74 * s, -T * .3 * s, -T * .5 * s, -T * .32 * s);
    c.bezierCurveTo(T * .1 * s, -T * .36 * s, T * .6 * s, -T * .3 * s, T * .84 * s, 0); c.closePath(); };
  c.save(); c.translate(T * .05, T * .09); c.fillStyle = 'rgba(10,40,70,.28)'; hull(1); c.fill(); c.restore();     // its shadow on the water
  c.fillStyle = '#6e4521'; hull(1); c.fill();                                                                       // the hull
  c.fillStyle = '#a9713a'; hull(.9); c.fill();                                                                      // the gunwale
  c.fillStyle = '#e2bf88'; hull(.74); c.fill();                                                                     // the deck
  c.strokeStyle = 'rgba(120,80,40,.45)'; c.lineWidth = Math.max(.6, T * .025);                                      // its planks
  for (const px of [-.3, -.05, .2, .42]){ const hw = T * .26 * (px > .3 ? .6 : px > .1 ? .85 : 1); c.beginPath(); c.moveTo(T * px, -hw); c.lineTo(T * px, hw); c.stroke(); }
  c.fillStyle = 'rgba(60,35,15,.3)'; rr(c, -T * .47, -T * .17, T * .4, T * .38, T * .06); c.fill();                  // the cabin, its roof
  c.fillStyle = '#f4f0e4'; rr(c, -T * .5, -T * .2, T * .4, T * .38, T * .06); c.fill();
  c.fillStyle = '#c4553f'; rr(c, -T * .46, -T * .16, T * .32, T * .3, T * .04); c.fill();
  c.fillStyle = '#d9705a'; rr(c, -T * .46, -T * .16, T * .32, T * .13, T * .04); c.fill();
  c.fillStyle = '#7fb6de'; c.fillRect(-T * .1, -T * .13, T * .05, T * .24);                                          // its windscreen
  c.fillStyle = '#5d7f93'; ell(c, T * .3, T * .02, T * .11, T * .1); c.fill(); c.fillStyle = '#8fb3c4'; ell(c, T * .28, 0, T * .06, T * .05); c.fill();   // the catch
  c.fillStyle = '#f08a3c'; ell(c, T * .56, 0, T * .045, T * .045); c.fill();                                         // a float at the bow
  c.restore();
}function die(c, x, y, s, face, style){   // style: 'idle' | 'roll' | 'win' | 'lose'
  c.save(); c.translate(x, y); if (style === 'roll') c.rotate(Math.sin(wallS() * 1000 / 45) * .25);
  if (style === 'win'){ c.fillStyle = 'rgba(46,157,79,.35)'; rr(c, -s * .68, -s * .68, s * 1.36, s * 1.36, s * .3); c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -s / 2 + s * .05, -s / 2 + s * .09, s, s, s * .2); c.fill();
  c.fillStyle = style === 'lose' ? '#eceae3' : '#fff'; rr(c, -s / 2, -s / 2, s, s, s * .2); c.fill();
  c.strokeStyle = style === 'win' ? COL.green : COL.ink; c.lineWidth = Math.max(1.5, s * .08); c.stroke();
  const P = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }[face] || [];
  c.fillStyle = style === 'win' ? COL.green : style === 'lose' ? '#8e8a80' : COL.ink;
  for (const i of P){ ell(c, (i % 3 - 1) * s * .27, (Math.floor(i / 3) - 1) * s * .27, s * .085, s * .085); c.fill(); }
  c.restore();
}
// the dice of one roll, side by side around x
function dice(c, x, y, s, faces, style){ const n = faces.length, gap = s * 1.12; faces.forEach((f, i) => die(c, x + (i - (n - 1) / 2) * gap, y, s, f, style)); }
const winFaces = () => Array.from({ length: CFG.dieFaces - CFG.diceMin + 1 }, (_, i) => CFG.diceMin + i);   // one die: the faces that bring the bridge down
// (2026-11-20, the user: the roll must not stop with the pause) a rolling die spins on the wall clock; when it rolls is
// set by the river's clock (frame)
let ROLLT = 0;
const wallS = () => typeof performance !== 'undefined' ? performance.now() / 1000 : ROLLT;
const rollingFaces = () => Array.from({ length: CFG.dice }, (_, i) => 1 + Math.floor(wallS() * 1000 / (70 + 17 * i) + i * 2) % 6);
// The walker: a bean with a head (as in the first versions); it bobs while it walks.
// the bus (2026-11-14), drawn as the houses: the roof seen from above and, under it, the face turned to the viewer.
// st.bus = { x, y, dx, dy, riding } (Sim.busAt). Its shape follows the way it goes: going east or west, a long roof and
// its side (windows, door, wheels), the windscreen at the front end; going south, a long narrow roof and its front
// (windscreen, headlights); going north, the same roof and its back (rear window, red lights). Waiting at its stop, a
// round sign beside it; on the way, the walker's head at a window.
// a bus stop: a pole with a round BUS sign, its foot at (sx, sy)
function stopSign(c, sx, sy, T){
  c.fillStyle = 'rgba(20,40,20,.22)'; ell(c, sx + T * .04, sy, T * .12, T * .05); c.fill();
  c.fillStyle = '#5b6470'; c.fillRect(sx - T * .03, sy - T * 1.0, T * .06, T * 1.0);
  c.fillStyle = '#2f6fc8'; ell(c, sx, sy - T * 1.07, T * .2, T * .2); c.fill(); c.fillStyle = '#fff'; ell(c, sx, sy - T * 1.07, T * .14, T * .14); c.fill();
  c.fillStyle = '#2f6fc8'; c.font = '800 ' + Math.max(6, Math.round(T * .13)) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUS', sx, sy - T * 1.065); c.textBaseline = 'alphabetic';
}
// where the bus will leave one (2026-11-15, the user: a second sign, to show where it goes): beside the lane at tile 'to'
function stopAt(c, D, to, T){
  const p = D.path[to], q = D.path[Math.max(0, to - 1)], horiz = p[1] === q[1];
  stopSign(c, horiz ? (p[0] + .5) * T : (p[0] - .02) * T, horiz ? (p[1] + .02) * T : (p[1] + .7) * T, T);
}
function bus(c, b, T, wt){
  const side = Math.abs(b.dx) >= Math.abs(b.dy), dir = side ? (b.dx < 0 ? -1 : 1) : (b.dy < 0 ? -1 : 1);
  const X = (b.x + .5) * T, ground = (b.y + .9) * T, bob = b.riding ? Math.abs(Math.sin(wt * 14)) * T * .02 : 0;
  // (2026-11-16, the user: raised off the ground, so its wheels show whole)
  const Y = ground - T * .1 - bob, YEL = '#f4b52e', YELD = '#d8931a', YELL = '#f9cf5c', GLASS = '#9fd3f5', GLASSD = '#7fb6de', INK = '#2b2b2b';
  const head = (hx, hy, s) => { c.fillStyle = '#2f6fb0'; ell(c, hx, hy + T * .09 * s, T * .12 * s, T * .07 * s); c.fill(); c.fillStyle = SKIN_ME; ell(c, hx, hy - T * .03 * s, T * .09 * s, T * .09 * s); c.fill();
    c.fillStyle = '#5a3b1e'; c.beginPath(); c.arc(hx, hy - T * .05 * s, T * .095 * s, Math.PI, 0); c.closePath(); c.fill(); };
  if (!b.riding) stopSign(c, side ? X - dir * T * 1.05 : X - T * .62, side ? ground - T * .05 : ground - T * .2, T);   // the stop, beside the road
  if (side){
    // going east or west: the long roof, then the side under it
    const L = T * 1.75, x0 = X - L / 2, Hs = T * .5, Dr = T * .5, yS = Y - Hs, yR = yS - Dr;
    c.fillStyle = 'rgba(20,40,20,.25)'; c.beginPath(); c.moveTo(x0 + T * .1, ground + T * .02); c.lineTo(x0 + L + T * .22, ground + T * .02); c.lineTo(x0 + L + T * .22, yS + T * .05); c.lineTo(x0 + L, yR + T * .15); c.closePath(); c.fill();   // shadow, as the houses'
    c.fillStyle = YEL; rr(c, x0, yS - T * .02, L, Hs + T * .02, T * .1); c.fill();                       // the side
    c.fillStyle = YELD; c.fillRect(x0 + T * .04, Y - T * .12, L - T * .08, T * .1);                       // its lower edge
    c.fillStyle = '#c97f12'; c.fillRect(x0 + T * .04, yS + Hs * .58, L - T * .08, T * .04);              // the stripe
    const nose = dir > 0 ? x0 + L : x0, back = dir > 0 ? x0 : x0 + L;
    for (let k = 0; k < 3; k++){ const cx = back + dir * (T * .3 + k * T * .36); c.fillStyle = '#fff'; c.fillRect(cx - T * .14, yS + T * .06, T * .28, T * .22); c.fillStyle = GLASS; c.fillRect(cx - T * .11, yS + T * .08, T * .22, T * .18);
      if (b.riding && k === 2) { c.save(); c.beginPath(); c.rect(cx - T * .11, yS + T * .08, T * .22, T * .18); c.clip(); head(cx, yS + T * .2, .9); c.restore(); } }
    { const dx0 = nose - dir * T * .42; c.fillStyle = '#fff'; c.fillRect(Math.min(dx0, dx0 + dir * T * .3), yS + T * .04, T * .3, Hs - T * .1);   // the door, at the front
      c.fillStyle = GLASSD; c.fillRect(Math.min(dx0, dx0 + dir * T * .3) + T * .04, yS + T * .07, T * .22, Hs - T * .2); }
    c.fillStyle = '#fff6c9'; ell(c, nose - dir * T * .05, Y - T * .2, T * .05, T * .045); c.fill();       // a headlight at the front end
    c.fillStyle = '#d1402f'; c.fillRect(back + (dir > 0 ? 0 : -T * .05), Y - T * .26, T * .05, T * .09); // a red light at the back end
    for (const wx of [back + dir * L * .24, back + dir * L * .76]){ const wy = ground - T * .15; c.fillStyle = INK; ell(c, wx, wy, T * .15, T * .15); c.fill(); c.fillStyle = '#a7adb3'; ell(c, wx, wy, T * .06, T * .06); c.fill(); }   // whole wheels, on the ground
    c.fillStyle = YELD; rr(c, x0 - T * .02, yR, L + T * .04, Dr + T * .04, T * .12); c.fill();          // the roof, seen from above
    c.fillStyle = YELL; rr(c, x0 + T * .06, yR + T * .05, L - T * .12, Dr - T * .1, T * .09); c.fill();
    c.fillStyle = GLASS; c.fillRect(dir > 0 ? x0 + L - T * .22 : x0 + T * .06, yR + T * .08, T * .16, Dr - T * .14);   // the windscreen's top, at the front
    c.fillStyle = YELD; c.fillRect(X - T * .22, yR + T * .14, T * .44, Dr - T * .28);                    // a hatch
  } else {
    // going south or north: a long narrow roof, then the front (south) or the back (north) under it
    const Wd = T * .9, x0 = X - Wd / 2, Hf = T * .62, Dr = T * 1.05, yF = Y - Hf, yR = yF - Dr;
    c.fillStyle = 'rgba(20,40,20,.25)'; c.beginPath(); c.moveTo(x0 + T * .1, ground + T * .02); c.lineTo(x0 + Wd + T * .22, ground + T * .02); c.lineTo(x0 + Wd + T * .22, yF); c.lineTo(x0 + Wd, yR + T * .2); c.closePath(); c.fill();
    for (const s of [-1, 1]){ c.fillStyle = INK; c.fillRect(X + s * Wd * .5 - (s > 0 ? T * .08 : 0), Y - T * .14, T * .08, ground - Y + T * .14); }   // the wheels, at the corners, down to the ground
    c.fillStyle = YEL; rr(c, x0, yF - T * .02, Wd, Hf + T * .02, T * .1); c.fill();                       // the face
    c.fillStyle = YELD; c.fillRect(x0 + T * .04, Y - T * .12, Wd - T * .08, T * .1);
    if (dir > 0){   // the front: a wide windscreen, headlights, a bumper
      c.fillStyle = '#fff'; c.fillRect(x0 + T * .1, yF + T * .05, Wd - T * .2, T * .3); c.fillStyle = GLASS; c.fillRect(x0 + T * .13, yF + T * .07, Wd - T * .26, T * .26);
      if (b.riding){ c.save(); c.beginPath(); c.rect(x0 + T * .13, yF + T * .07, Wd - T * .26, T * .26); c.clip(); head(X + T * .12, yF + T * .25, .95); c.restore(); }
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x0 + T * .18, yF + T * .1, T * .06, T * .18);
      for (const s of [-1, 1]){ c.fillStyle = '#fff6c9'; ell(c, X + s * Wd * .32, Y - T * .2, T * .07, T * .06); c.fill(); }
      c.fillStyle = '#5b6470'; c.fillRect(x0 + T * .06, Y - T * .08, Wd - T * .12, T * .06);
    } else {        // the back: a smaller window, red lights
      c.fillStyle = '#fff'; c.fillRect(x0 + T * .2, yF + T * .07, Wd - T * .4, T * .22); c.fillStyle = GLASSD; c.fillRect(x0 + T * .23, yF + T * .09, Wd - T * .46, T * .18);
      if (b.riding){ c.save(); c.beginPath(); c.rect(x0 + T * .23, yF + T * .09, Wd - T * .46, T * .18); c.clip(); head(X, yF + T * .25, .85); c.restore(); }
      for (const s of [-1, 1]){ c.fillStyle = '#d1402f'; c.fillRect(X + s * Wd * .34 - T * .05, Y - T * .28, T * .1, T * .12); }
      c.fillStyle = '#5b6470'; c.fillRect(x0 + T * .06, Y - T * .08, Wd - T * .12, T * .06); }
    c.fillStyle = YELD; rr(c, x0 - T * .02, yR, Wd + T * .04, Dr + T * .04, T * .12); c.fill();         // the roof, seen from above
    c.fillStyle = YELL; rr(c, x0 + T * .06, yR + T * .05, Wd - T * .12, Dr - T * .1, T * .09); c.fill();
    if (dir > 0){ c.fillStyle = GLASS; c.fillRect(x0 + T * .1, yR + Dr - T * .18, Wd - T * .2, T * .12); }   // the windscreen's top, at the near end
    c.fillStyle = YELD; c.fillRect(X - T * .17, yR + T * .3, T * .34, T * .4);                           // a hatch
  }
}
function person(c, x, y, T, p){
  const bob = p.moving ? Math.abs(Math.sin((p.phase || 0) * 6.2832)) * T * .07 : 0, sq = p.moving ? 1 - Math.abs(Math.sin((p.phase || 0) * 6.2832)) * .06 : 1;
  if (!p.noShadow){ c.fillStyle = 'rgba(0,0,0,.22)'; ell(c, x, y + T * .3, T * (.24 - bob / T * .5), T * .09); c.fill(); }
  y -= bob;
  const col = p.col || ['#2f6fb0', '#255a94', '#5a3b1e'];
  c.fillStyle = col[1]; rr(c, x - T * .2, y - T * .12, T * .4, T * .42 * sq, T * .17); c.fill();
  c.fillStyle = col[0]; rr(c, x - T * .2, y - T * .14, T * .4, T * .4 * sq, T * .17); c.fill();
  c.fillStyle = p.skin || SKIN_ME; ell(c, x, y - T * .3, T * .18, T * .18); c.fill();
  c.fillStyle = col[2]; c.beginPath(); c.arc(x, y - T * .33, T * .185, Math.PI, 0); c.closePath(); c.fill();
}
// skin tones (2026-11-15, the user: more inclusive): the others' from light to dark, by their place in the queue (a
// cycle of 7 against the 6 colours of the clothes, so that the two do not go together); the walker's in between
const SKIN = ['#f6d5b8', '#eabd94', '#d9a066', '#c68642', '#a0663a', '#7a4a2a', '#5a3620'], SKIN_ME = '#c99068';
// the other people's colours (shirt, its shade, hair), by their place in the queue
const CROWD = [['#d98e2b', '#b87420', '#2b2118'], ['#7c5cc4', '#6347a6', '#8a5a2e'], ['#3f9b6b', '#2f7d54', '#1f1a16'], ['#c9506b', '#a63d55', '#d9b36a'], ['#8a8f98', '#6e737b', '#3a2a1c'], ['#3f8fb5', '#2f7396', '#5a3b1e']];function house(c, bx, by, T, kind){
  const X = bx * T, Y = by * T, w = 3 * T, h = 2 * T;
  c.fillStyle = 'rgba(20,40,20,.25)'; c.beginPath(); c.moveTo(X + T * .1, Y + h); c.lineTo(X + w + T * .28, Y + h); c.lineTo(X + w + T * .28, Y + T * .5); c.lineTo(X + w, Y + T * .2); c.closePath(); c.fill();
  const wy = Y + T * 1.22;
  if (kind === 'home'){
    c.fillStyle = '#f6ead2'; c.fillRect(X + T * .1, wy, w - T * .2, h - T * 1.22); c.fillStyle = '#d9c9a8'; c.fillRect(X + T * .1, Y + h - T * .1, w - T * .2, T * .1);
    c.fillStyle = '#b8452f'; c.fillRect(X - T * .06, Y - T * .02, w + T * .12, T * 1.3);
    c.fillStyle = '#d15a41'; c.fillRect(X - T * .06, Y - T * .02, w + T * .12, T * .62);
    c.strokeStyle = 'rgba(90,25,15,.35)'; c.lineWidth = 1; for (let i = 1; i < 6; i++){ c.beginPath(); c.moveTo(X - T * .06, Y + i * T * .21); c.lineTo(X + w + T * .06, Y + i * T * .21); c.stroke(); }
    c.fillStyle = '#e88a72'; c.fillRect(X - T * .06, Y + T * .58, w + T * .12, T * .05);
    c.fillStyle = '#8a4636'; c.fillRect(X + T * 2.2, Y + T * .08, T * .34, T * .4); c.fillStyle = '#6e372a'; c.fillRect(X + T * 2.16, Y + T * .04, T * .42, T * .1);
    c.fillStyle = '#7a4a24'; rr(c, X + T * 1.3, wy + T * .08, T * .4, h - T * 1.3, T * .08); c.fill(); c.fillStyle = '#e8c15a'; ell(c, X + T * 1.62, wy + T * .42, T * .03, T * .03); c.fill();
    for (const wx of [.4, 2.1]){ c.fillStyle = '#fff'; c.fillRect(X + T * wx - T * .03, wy + T * .13, T * .56, T * .4); c.fillStyle = '#9fd3f5'; c.fillRect(X + T * wx, wy + T * .16, T * .5, T * .34);
      c.fillStyle = '#fff'; c.fillRect(X + T * wx + T * .235, wy + T * .16, T * .03, T * .34); c.fillStyle = '#e06a8a'; c.fillRect(X + T * wx - T * .02, wy + T * .52, T * .54, T * .07); }
  } else {
    c.fillStyle = '#e6ebef'; c.fillRect(X + T * .06, wy - T * .1, w - T * .12, h - T * 1.12); c.fillStyle = '#c3ccd4'; c.fillRect(X + T * .06, Y + h - T * .1, w - T * .12, T * .1);
    c.fillStyle = '#566b7f'; c.fillRect(X - T * .04, Y, w + T * .08, T * 1.14); c.fillStyle = '#6c8298'; c.fillRect(X + T * .08, Y + T * .1, w - T * .16, T * .92);
    c.fillStyle = '#8fa3b6'; c.fillRect(X + T * .3, Y + T * .24, T * .55, T * .34); c.fillRect(X + T * 2.1, Y + T * .5, T * .5, T * .3); c.fillStyle = '#4c5f72'; c.fillRect(X + T * .36, Y + T * .3, T * .43, T * .22);
    c.fillStyle = '#31475c'; rr(c, X + T * .95, wy - T * .04, T * 1.1, T * .3, T * .05); c.fill();
    c.fillStyle = '#fff'; c.font = `700 ${Math.max(7, Math.round(T * .24))}px "IBM Plex Mono", ui-monospace, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('WORK', X + T * 1.5, wy + T * .12);
    c.fillStyle = '#7fb6de'; c.fillRect(X + T * 1.2, wy + T * .32, T * .6, h - T * 1.54); c.fillStyle = '#e6ebef'; c.fillRect(X + T * 1.485, wy + T * .32, T * .03, h - T * 1.54);
    for (const wx of [.25, 2.2]){ c.fillStyle = '#7fb6de'; c.fillRect(X + T * wx, wy + T * .3, T * .55, T * .3); c.fillStyle = '#e6ebef'; c.fillRect(X + T * wx + T * .26, wy + T * .3, T * .03, T * .3); }
  }
  c.textBaseline = 'alphabetic';
}

// (2026-11-23, the user: "an iron bridge for the train on the river, after the main drawbridge; the train takes d from
// opening the alternative to passing the bridge") THE TRAIN'S TRACK, by tiles. Each tile is a piece of track from the middle
// of one side to the middle of another (straight, or a quarter turn of half a block in the tile); the train's place is
// counted in tiles, so it moves SP tiles a move (CFG.train.speed: the same in every day) and stands on whole tiles when the
// world stands still. From off the map along a row on the detour's side, over the detour's first road (the level crossing: the
// alternative opens as the last car clears it), east, a drop near the river, the iron bridge (two tiles on the river's two
// columns), east again and, past the bank, away from the road to the river's upstream edge, over a fixed bridge, off the map.
// From the crossing to the bridge's last tile there are SP × d tiles (or one fewer: the tail clears the bridge half a move
// before the world goes on), so that the last car clears the bridge d moves after it cleared the crossing. (2026-11-23, the
// user: "the crossing need not be right in front of the entrance: add randomness") on the days the detour goes straight down
// the crossing is one row below the entrance at random; the length is made up by wide bends (see build), never by hairpins.
// A pure function of the design and its seed: nothing here touches the dice
function railTrack(D){
  const s = D.dir || 1, R = D.R, d = D.freeze, g = D.gate && D.gate.back ? D.gate.back : null; if (!d || !g) return null;
  const SP = (CFG.train && CFG.train.speed) || 2, lane = D.path[g.idx], xE = lane[0], yL = lane[1], spec = g.spec || { m: 0 };
  const det = WTU.detourPath(D, g.idx, spec), detKey = new Set(det.map(p => p[0] + ',' + p[1])), detAxis = new Map();
  det.forEach((p, i) => { const a = i ? det[i - 1] : lane, b = det[i + 1]; detAxis.set(p[0] + ',' + p[1], b && a[0] === p[0] && b[0] === p[0] ? 'v' : b && a[1] === p[1] && b[1] === p[1] ? 'h' : 'c'); });
  const stoneRow = (det.find(p => p[0] === R) || [0, -99])[1], rowMax = s > 0 ? D.H - 6 : 5, wk = D.work;
  const rng = WTU.rngOf((((D.seed || 0) ^ 0x3a7c91e5) >>> 0)), RI = (a, b) => a + Math.floor(rng() * (b - a + 1)), xs0 = R + 7;
  // (2026-11-23, the user: "the tracks that cross are not regular: they should just cross the path, regularly") no hairpins:
  // a line of long straight runs and wide bends. From off the map along row rw, one step to the crossing's row rowC at
  // column xw (none when rw = rowC), straight over the crossing at xE, then east with a step at each column cols[i] to the
  // row rows[i] (at least 3 columns apart, the first 2 past the crossing), the last the bridge's row; then the east bank.
  // The length from the crossing to the bridge's last tile is (R + 1 − xE) plus the rows stepped
  const build = (rowC, rw, xw, cols, rows, rE, xsh, xN) => { const xs = xN == null ? xs0 : xN;
    const P = [], push = (px, py) => P.push([px, py]); let x = -10, r = rw;
    const east = to => { while (x < to){ x++; push(x, r); } }, vert = to => { const st = Math.sign(to - r); while (r !== to){ r += st; push(x, r); } };
    east(xw); vert(rowC); east(xE); const gateIdx = P.length - 1;
    cols.forEach((cx, i) => { east(cx); vert(rows[i]); });
    const rB = r; east(R + 1); const bridgeFirst = P.length - 2, bridgeLast = P.length - 1;
    const rEast = rE == null ? rB : rE, xShift = xsh == null ? xs : xsh, stp = Math.sign(rEast - rB);
    for (let px = R + 2; px <= xShift; px++) push(px, rB);
    for (let rr = rB + stp; stp && rr !== rEast + stp; rr += stp) push(xShift, rr);
    for (let px = xShift + 1; px <= xs; px++) push(px, rEast);
    for (let k = 1; k <= D.H + 10; k++) push(xs, rEast - s * k);
    return { P, gateIdx, bridgeFirst, bridgeLast, rB, rowC, rEast, xs };
  };
  const valid = (T, level) => { const P = T.P; for (let i = 0; i < P.length; i++){ const [px, py] = P[i]; if (px < 0 || px >= D.W || py < 0 || py >= D.H) continue; const key = px + ',' + py;
      if (D.pathIdx.has(key)){ const li = D.pathIdx.get(key), pa = D.path[li - 1], pb = D.path[li + 1], a = P[i - 1], b = P[i + 1]; if (!(D.tutorial && a && b && pa && pb && a[1] === py && b[1] === py && pa[0] === px && pb[0] === px)) return false; } if (wk && px >= wk.x && px < wk.x + 3 && py >= wk.y && py < wk.y + 2) return false;
      if (D.water.has(key) && !(py === T.rB && (px === R || px === R + 1)) && px !== T.xs) return false;
      if (detKey.has(key)){ if (i === T.gateIdx) continue; const a = P[i - 1], b = P[i + 1]; const ax = a && b && a[1] === py && b[1] === py ? 'h' : a && b && a[0] === px && b[0] === px ? 'v' : 'c', da = detAxis.get(key);
        if (level >= 1 && ax !== 'c' && da === 'c') continue; if (ax === 'c' || da === 'c' || ax === da) return false; } } return true; };
  const Ln = SP * d, run = R + 1 - xE, inner = [], okB = rb => s * (rb - D.Y) >= 2 && s * rb <= s * (lvlB ? (s > 0 ? D.H - 4 : 3) : rowMax) && Math.abs(rb - stoneRow) >= (lvlB ? 1 : 2) && !det.some(p => p[1] === rb && p[0] >= R - 7 && p[0] <= R + 1 && detAxis.get(p[0] + ',' + p[1]) !== 'v');
  // (rows where the detour runs east-west between the crossing and the river are left out: the track would run along it)
  for (let rr = 2; rr <= D.H - 3; rr++) if (s * (rr - D.Y) >= 2 && !det.some(p => p[1] === rr && p[0] > xE && p[0] <= R + 1 && detAxis.get(p[0] + ',' + p[1]) !== 'v')) inner.push(rr);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const k = RI(0, i); [a[i], a[k]] = [a[k], a[i]]; } return a; };
  // every sequence of k rows (k = 1 to 3 steps) that makes the length SP·d, or one less (the tail clears the bridge half a move early)
  const colsFor = k => { const lo = xE + 1, hi = R - 2; if (hi - lo < 3 * (k - 1)) return null; let free = hi - lo - 3 * (k - 1), cx = lo; const out = [];
    for (let i = 0; i < k; i++){ const add = RI(0, free); free -= add; cx += add; out.push(cx); cx += 3; } return out; };
  // the column of the run north to the map's edge: R + 7, or a neighbour where the river under it is a crossing of two tiles
  // (2026-11-24: with two blocks of land between the river's runs, the tongue's columns too: every column out to the beach, nearest first)
  const xNs = Array.from({ length: D.W - 4 - (R + 4) }, (_, i) => R + 4 + i).sort((a, b) => Math.abs(a - xs0) - Math.abs(b - xs0) || a - b).filter(xx => { if (xx <= R + 3 || xx >= D.W) return false; const w = []; for (let yy = 0; yy < D.H; yy++) if (D.water.has(xx + ',' + yy)) w.push(yy); return w.length === 2 && w[1] - w[0] === 1; });
  if (!xNs.length) xNs.push(xs0);
  // (level 2, the last resort on a few days with the longest detours: the iron bridge may stand one row from the detour's stone bridge)
  let best = null, lvlB = 0;
  for (let level = 0; level <= 2 && !best; level++) for (let attempt = 0; attempt < 12 && !best; attempt++){
    lvlB = level >= 2 ? 1 : 0; const kc = !D.tutorial && spec.m === 0 ? RI(0, 1) : 0, rowC = yL + s * (1 + kc);
    const ks = D.tutorial ? [1, 2, 3] : rng() < .5 ? [1, 2, 3] : [2, 1, 3];
    for (const k of ks){ if (best) break;
      const collect = []; (function rec(acc, prev, tot){ if (acc.length === k){ if (okB(prev) && (tot === Ln - run || tot === Ln - run - 1)) collect.push(acc.slice()); return; }
        for (const rr of inner){ if (rr === prev) continue; const t2 = tot + Math.abs(rr - prev); if (t2 > Ln - run) continue; acc.push(rr); rec(acc, rr, t2); acc.pop(); } })([], rowC, 0);
      for (const rows of shuffle(collect).slice(0, 40)){ const cols = colsFor(k); if (!cols) break;
        // before the crossing: on most days one wide step from another row, so that the bends do not tell where the crossing is
        let rw = rowC, xw = -10; if (!D.tutorial && rng() < .7){ const opts = [rowC + s, rowC + 2 * s, rowC - s].filter(rr => s * (rr - D.Y) >= 1 && rr >= 1 && rr <= D.H - 2); if (opts.length && xE - 3 >= 1){ rw = opts[RI(0, opts.length - 1)]; xw = RI(1, xE - 3); } }
        // past the bridge: the row it goes on along (the bridge's, or up to two rows either side, moved to at a random column), the first that fits
        const eastOpts = [[null, null]]; if (!D.tutorial){ for (let o = -2; o <= 2; o++) for (let xx = R + 2; xx <= R + 5; xx++){ const rE = rows[k - 1] + s * o; if (o && s * (rE - D.Y) >= 2 && s * rE <= s * rowMax) eastOpts.push([rE, xx]); } shuffle(eastOpts); }
        let T = null; for (const xN of xNs) for (const [rEc, xsh] of eastOpts){ if (T) break; if (xsh != null && xsh >= xN) continue; for (const [a1, a2] of [[rw, xw], [rowC, -10]]){ const T1 = build(rowC, a1, a2, cols, rows, rEc, xsh, xN); if (valid(T1, Math.min(level, 1))){ T = T1; break; } } } if (!T) continue;
        best = T; break; } } }
  const bad = !best; if (!best) best = build(yL + s, yL + s, -10, [R - 2], [yL + s * 3], null, null);
  const P = best.P, gateIdx = best.gateIdx, bridgeFirst = best.bridgeFirst, bridgeLast = best.bridgeLast, rB = best.rB;
  // each tile's sides, from its neighbours: W E N S; the first and last continue straight
  const side = (a, b) => b[0] > a[0] ? 'E' : b[0] < a[0] ? 'W' : b[1] > a[1] ? 'S' : 'N', opp = { W: 'E', E: 'W', N: 'S', S: 'N' };
  const pieces = P.map((p, i) => { const inS = i ? opp[side(P[i - 1], p)] : 'W', outS = i < P.length - 1 ? side(p, P[i + 1]) : opp[inS]; return [p[0], p[1], inS, outS]; });
  const mid = (tx, ty, sd) => sd === 'W' ? [tx, ty + .5] : sd === 'E' ? [tx + 1, ty + .5] : sd === 'N' ? [tx + .5, ty] : [tx + .5, ty + 1];
  const onPiece = (p, f) => { const [tx, ty, i, o] = p, A0 = mid(tx, ty, i), B0 = mid(tx, ty, o);
    if (i === opp[o]) return { x: A0[0] + (B0[0] - A0[0]) * f, y: A0[1] + (B0[1] - A0[1]) * f, a: Math.atan2(B0[1] - A0[1], B0[0] - A0[0]) };
    const cx = (i === 'E' || o === 'E') ? tx + 1 : tx, cy = (i === 'S' || o === 'S') ? ty + 1 : ty;
    const a0 = Math.atan2(A0[1] - cy, A0[0] - cx), a1 = Math.atan2(B0[1] - cy, B0[0] - cx); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const th = a0 + da * f; return { x: cx + .5 * Math.cos(th), y: cy + .5 * Math.sin(th), a: th + Math.sign(da) * Math.PI / 2 }; };
  const len = pieces.length, at = u => { const k = Math.max(0, Math.min(len - 1, Math.floor(u))); return onPiece(pieces[k], Math.max(0, Math.min(1, u - k))); };
  const tiles = pieces.map(p => [p[0], p[1]]);
  const xsB = best.xs, fw = tiles.filter(q => q[0] === xsB && D.water.has(xsB + ',' + q[1])).map(q => q[1]), fix = fw.length ? { x: xsB, y0: Math.min(...fw), y1: Math.max(...fw) } : null;   // the fixed bridge's tiles, on the run along the edge
  return { s, at, len, tiles, gateIdx, bridgeFirst, bridgeLast, speed: SP, delta: Math.abs(rB - best.rowC), loop: 0, bad, rB, xB: R, xE, rowG: best.rowC, fix };
}
// where the train's tail is, in tiles from the track's start, at the train's time tt (seconds: the river's clock plus what
// the freeze has lasted): at the offer (tU) its last car has just cleared the gate tile
const trainTail = (D, tk, tt) => tk.gateIdx + 1 + tk.speed * (tt - D.tU) / CFG.stepT;
// (2026-11-23) the fixed bridge where the train leaves the map: a low steel girder bridge over the river's run along the edge,
// running north-south over its tiles y0..y1 (one tile wide). Not a drawbridge: nothing moves. Open deck as the iron bridge's:
// sleepers and rails with the water between them, a lattice girder down each side
function fixedBridge(c, fx, T){
  const X = fx.x * T, Y0 = fx.y0 * T, h = (fx.y1 - fx.y0 + 1) * T, ST = '#3a4149', STD = '#262b31', STL = '#7a8692', BR = '#7a5a3a', lw = Math.max(1.5, T * .05);
  c.fillStyle = 'rgba(10,40,70,.26)'; c.fillRect(X + T * .1, Y0 + T * .08, T * .9, h);
  c.fillStyle = BR; for (let y = Y0 + T * .08; y < Y0 + h - T * .1; y += T * .26) c.fillRect(X + T * .14, y, T * .72, T * .12);   // the sleepers
  c.strokeStyle = STL; c.lineWidth = lw; c.beginPath(); for (const f of [.34, .66]){ c.moveTo(X + T * f, Y0); c.lineTo(X + T * f, Y0 + h); } c.stroke();   // the rails
  for (const gx of [X + T * .04, X + T * .96]){ c.strokeStyle = ST; c.lineWidth = lw * 1.5; c.beginPath(); c.moveTo(gx - T * .06, Y0); c.lineTo(gx - T * .06, Y0 + h); c.moveTo(gx + T * .06, Y0); c.lineTo(gx + T * .06, Y0 + h); c.stroke();
    c.strokeStyle = STD; c.lineWidth = lw; c.beginPath(); const n = Math.round(h / (T * .5)); for (let k = 0; k < n; k++){ const ya = Y0 + k * h / n, yb = Y0 + (k + 1) * h / n; c.moveTo(gx - T * .06, k % 2 ? yb : ya); c.lineTo(gx + T * .06, k % 2 ? ya : yb); } c.stroke(); }
  for (const [px, py] of [[X - T * .04, Y0 - T * .04], [X + T * .86, Y0 - T * .04], [X - T * .04, Y0 + h - T * .22], [X + T * .86, Y0 + h - T * .22]]){ c.fillStyle = STD; c.fillRect(px, py, T * .18, T * .26); c.fillStyle = STL; c.fillRect(px + T * .03, py + T * .03, T * .12, T * .08); }
}
// (2026-11-23, the user: "an iron bridge: careful with the transparencies") the train's bridge over the river: an open steel
// truss deck on two columns of the river. Down: the deck over the water (a = 1); up: lifted (a = 0), the water showing under
// it. Nothing here is see-through but the gaps between its parts, where the water and the boats are simply not painted over;
// the only shaded thing is its shadow on the water. tk.xB, tk.rB: the bridge's first tile
function ironBridge(c, tk, T, a){
  const X = tk.xB * T, Yp = tk.rB * T, w = 2 * T, lift = (1 - a) * T * .55, ST = '#3a4149', STD = '#262b31', STL = '#7a8692', BR = '#7a5a3a';
  // the shadow on the water: under the deck when it is down, further from it when it is lifted
  c.fillStyle = 'rgba(10,40,70,' + (.26 - .08 * (1 - a)).toFixed(3) + ')'; c.fillRect(X + T * .02, Yp + T * .24 + lift * .35, w - T * .04, T * .66);
  // the four corner posts, on the banks (as the drawbridge's towers): the lamp on the west one
  for (const [tx, ty] of [[-.34, .02], [-.34, .78], [2.04, .02], [2.04, .78]]){ c.fillStyle = 'rgba(20,40,20,.25)'; c.fillRect(X + tx * T + 2, Yp + ty * T + 3, T * .3, T * .3); c.fillStyle = STD; c.fillRect(X + tx * T, Yp + ty * T, T * .3, T * .3); c.fillStyle = STL; c.fillRect(X + tx * T + T * .04, Yp + ty * T + T * .04, T * .22, T * .12); }
  c.fillStyle = a > .5 ? COL.green : COL.red; ell(c, X - T * .2, Yp - T * .1, T * .09, T * .09); c.fill();
  // the deck, lifted by `lift`: the far girder (a top chord on posts), the open deck (sleepers and two rails, the water between
  // them), the near girder (a lattice: chords, posts, diagonals)
  const yF = Yp + T * .12 - lift, yN = Yp + T * .9 - lift, hN = T * .36, lw = Math.max(1.5, T * .05);
  c.strokeStyle = STD; c.lineWidth = lw; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(X, yF); c.lineTo(X + w, yF); c.stroke();
  for (let k = 0; k <= 4; k++){ c.beginPath(); c.moveTo(X + k * w / 4, yF); c.lineTo(X + k * w / 4, yF + T * .12); c.stroke(); }
  c.fillStyle = BR; for (let k = 0; k < 8; k++) c.fillRect(X + T * .08 + k * (w - T * .16) / 7.4, yF + T * .06, T * .13, yN - hN - yF + T * .06);   // the sleepers
  c.strokeStyle = STL; for (const f of [.4, .62]){ const yy = yF + (yN - hN - yF) * f + T * .06; c.beginPath(); c.moveTo(X, yy); c.lineTo(X + w, yy); c.stroke(); }   // the rails
  c.strokeStyle = ST; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(X, yN - hN); c.lineTo(X + w, yN - hN); c.moveTo(X, yN); c.lineTo(X + w, yN); c.stroke();
  c.lineWidth = lw; c.beginPath(); for (let k = 0; k <= 8; k++){ const x0 = X + k * w / 8, x1 = X + (k + 1) * w / 8; c.moveTo(x0, yN - hN); c.lineTo(x0, yN); if (k < 8){ if (k % 2 === 0){ c.moveTo(x0, yN); c.lineTo(x1, yN - hN); } else { c.moveTo(x0, yN - hN); c.lineTo(x1, yN); } } } c.stroke();
}
// a car of the train, seen from above at three quarters as the bus: its sides under a roof; at (x, y) in pixels, running
// at angle a
// (2026-11-20, the user: "change it completely: the wheels seen from above look like ears; think of the IKEA toy train
// seen from the side, from the front and the back, two mirrored engines, maybe one car between") as the bus: running
// east or west, seen from the side (a white top, a black band of windows, a red stripe, a black base, whole wheels on
// the ground); running north or south, its roof from above and its end under it. kind: 'head' (its nose ahead), 'tail'
// (its nose behind: the mirrored engine), 'mid' (a car with square ends). At (x, y) in pixels, running at angle a
function trainCar(c, x, y, a, T, kind){
  const WH = '#f4f4f2', WHD = '#d9dcdf', BLK = '#1f1f22', RED = '#d4252b', GLS = '#3a3f46';
  const ca = Math.cos(a), sa = Math.sin(a), side = Math.abs(ca) >= Math.abs(sa), dir = side ? (ca < 0 ? -1 : 1) : (sa < 0 ? -1 : 1);
  const noseAt = kind === 'head' ? dir : kind === 'tail' ? -dir : 0;   // which end is a rounded nose (+1: the east or south end)
  const ground = y + T * .32;
  if (side){
    // (2026-11-20, the user: "the nose does not show from the side: like a shoe without its front") the side and the roof
    // seen from above as ONE shape, as the bus seen at three quarters: the roof runs to the front and bends down into the
    // nose in one curve, with the dark windscreen on the curve. Drawn with the nose to the east, mirrored when it points west
    const L = T * 1.62, H = T * .58, Dr = T * .42, yB = ground - T * .14, yT = yB - H, yR = yT - Dr, nose = T * .62, n = !!noseAt;
    c.save(); c.translate(x, 0); if (noseAt < 0 || (!noseAt && dir < 0)) c.scale(-1, 1);
    const x0 = -L / 2, x1 = L / 2;
    c.fillStyle = 'rgba(20,40,20,.25)'; c.beginPath(); c.moveTo(x0 + T * .1, ground + T * .02); c.lineTo(x1 + T * .2, ground + T * .02); c.lineTo(x1 + T * .2, yT); c.lineTo(x1, yR + T * .15); c.closePath(); c.fill();   // shadow, as the bus's
    // (2026-11-23, the user's picture of the front) a flat front with its top corner cut on a slant; on the white, near the
    // front, a dark upright oval windscreen with a thin red line before it, a small dark window further back, a light grey
    // line along the side; the black band and the red stripe below run to the front, the headlight at its foot
    const ch = T * .2;
    const shape = () => { c.beginPath(); c.moveTo(x0, yB); c.lineTo(x0, yR + T * .06); c.quadraticCurveTo(x0, yR, x0 + T * .06, yR);
      if (n){ c.lineTo(x1 - ch * 1.1, yR); c.lineTo(x1 - ch * .1, yR + ch * .75); c.lineTo(x1, yR + ch * 1.4); c.lineTo(x1, yB); }
      else { c.lineTo(x1 - T * .06, yR); c.quadraticCurveTo(x1, yR, x1, yR + T * .06); c.lineTo(x1, yB); }
      c.closePath(); };
    shape(); c.fillStyle = WH; c.fill();
    c.save(); shape(); c.clip();
    c.fillStyle = BLK; c.fillRect(x0, yT + H * .34, L, H * .3);
    c.fillStyle = RED; c.fillRect(x0, yT + H * .64, L, H * .14);
    c.fillStyle = BLK; c.fillRect(x0, yT + H * .78, L, H);
    if (n){ const yW = yT + H * .34;
      c.fillStyle = WHD; c.fillRect(x0, yR + (yW - yR) * .52, L - T * .5, T * .035);
      c.fillStyle = BLK; c.fillRect(x0 + L * .38, yR + (yW - yR) * .3, L * .14, (yW - yR) * .18);
      // (2026-11-23, the user: "a parallelogram with rounded corners instead of the oval, aligned with the train: the long
      // sides upright, the short ones slanted") the windscreen: its long sides vertical, its top and bottom sloping down
      // toward the front as the cut of the roof; a thin upright red line before it
      const yt = yR + T * .08, hW = T * .36, wW = T * .15, sl = wW * .75, xa = x1 - ch * 1.1;   // (xa: where the nose's cut begins, 2026-11-23, the user)   // (sl: the slope of the nose's cut, 0.75)
      const quad = (pts, rad) => { c.beginPath(); const m = pts.length; c.moveTo((pts[0][0] + pts[m - 1][0]) / 2, (pts[0][1] + pts[m - 1][1]) / 2);
        for (let i = 0; i < m; i++){ const p = pts[i], q = pts[(i + 1) % m]; c.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, rad); } c.closePath(); };
      c.fillStyle = RED; c.fillRect(xa - T * .08, yt + T * .05, T * .03, hW - T * .1);
      c.fillStyle = '#2e3238'; quad([[xa, yt + hW], [xa, yt], [xa + wW, yt + sl], [xa + wW, yt + sl + hW]], T * .04); c.fill();
      c.strokeStyle = '#5b636d'; c.lineWidth = Math.max(1, T * .02); c.lineCap = 'round'; c.beginPath(); c.moveTo(xa + T * .04, yt + T * .08); c.lineTo(xa + T * .04, yt + hW - T * .1); c.stroke();
      c.fillStyle = '#fff6c9'; ell(c, x1 - T * .04, yT + H * .71, T * .05, T * .045); c.fill(); }
    else { c.fillStyle = WHD; c.fillRect(x0, yT - T * .03, L, T * .05); c.fillStyle = '#4a515b'; for (const f of [-.3, 0, .3]) c.fillRect(f * L - T * .13, yT + H * .38, T * .26, H * .22); }
    c.restore();
    if (!n){ c.fillStyle = BLK; c.fillRect(-T * .1, yR + Dr * .35, T * .2, T * .1); }
    for (const wx of [x0 + L * .26, x0 + L * .74]){ c.fillStyle = BLK; ell(c, wx, ground - T * .12, T * .14, T * .14); c.fill(); c.fillStyle = '#3c3c40'; ell(c, wx, ground - T * .12, T * .05, T * .05); c.fill(); }   // whole wheels
    c.fillStyle = BLK; c.fillRect(x0 - T * .08, ground - T * .3, T * .08, T * .1); if (!n) c.fillRect(x1, ground - T * .3, T * .08, T * .1);   // couplings at the flat ends
    c.restore();
  } else {
    // north or south: the roof from above (white, with the toy's switch), and under it the south end
    const Wd = T * .74, x0 = x - Wd / 2, Hf = T * .5, Dr = T * 1.15, yF = ground - T * .1 - Hf, yR = yF - Dr;
    c.fillStyle = 'rgba(20,40,20,.25)'; c.fillRect(x0 + T * .1, ground - T * .03, Wd, T * .07);
    for (const s of [-1, 1]){ c.fillStyle = BLK; c.fillRect(x + s * Wd * .5 - (s > 0 ? T * .07 : 0), ground - T * .2, T * .07, T * .18); }   // the wheels, at the corners
    // the south end: a nose (the windscreen high on a white face) or a flat end
    c.fillStyle = WH; rr(c, x0, yF, Wd, Hf, T * .1); c.fill();
    c.fillStyle = BLK; c.fillRect(x0, yF + Hf * .62, Wd, Hf * .38);
    c.fillStyle = RED; c.fillRect(x0, yF + Hf * .5, Wd, Hf * .14);
    if (noseAt > 0){ c.fillStyle = GLS; rr(c, x0 + Wd * .16, yF + Hf * .1, Wd * .68, Hf * .3, T * .05); c.fill(); c.fillStyle = '#fff6c9'; for (const s of [-1, 1]){ ell(c, x + s * Wd * .3, yF + Hf * .78, T * .045, T * .04); c.fill(); } }
    else { c.fillStyle = BLK; c.fillRect(x0, yF + Hf * .2, Wd, Hf * .26); }
    // the roof: white, a black band down each side, the switch on top. (2026-11-20, the user: "the nose does not show")
    // at a nose end the roof narrows into a rounded nose with the dark windscreen sloping down it
    c.fillStyle = WHD; rr(c, x0, yR, Wd, Dr + T * .02, T * .12); c.fill();
    c.fillStyle = WH; rr(c, x0 + T * .05, yR + T * .04, Wd - T * .1, Dr - T * .06, T * .08); c.fill();
    c.fillStyle = BLK; c.fillRect(x0 + T * .02, yR + T * .1, T * .06, Dr - T * .2); c.fillRect(x0 + Wd - T * .08, yR + T * .1, T * .06, Dr - T * .2);   // the black band, on each side
    if (noseAt){ const yN = noseAt < 0 ? yR - T * .28 : yR + Dr - T * .02, h = T * .3;   // the nose, beyond the roof's end
      c.fillStyle = WH; c.beginPath(); if (noseAt < 0){ c.moveTo(x0 + T * .02, yR + T * .1); c.quadraticCurveTo(x0 + T * .02, yN, x, yN); c.quadraticCurveTo(x0 + Wd - T * .02, yN, x0 + Wd - T * .02, yR + T * .1); }
      else { c.moveTo(x0 + T * .02, yN); c.quadraticCurveTo(x0 + T * .02, yN + h, x, yN + h); c.quadraticCurveTo(x0 + Wd - T * .02, yN + h, x0 + Wd - T * .02, yN); } c.closePath(); c.fill();
      c.fillStyle = GLS; const yw = noseAt < 0 ? yR - T * .12 : yR + Dr - T * .06; rr(c, x0 + Wd * .2, yw, Wd * .6, T * .16, T * .06); c.fill();
      c.fillStyle = RED; c.fillRect(x0 + Wd * .3, noseAt < 0 ? yR + T * .02 : yR + Dr - T * .14, Wd * .4, T * .05); }
    c.fillStyle = BLK; c.fillRect(x - T * .07, yR + Dr * .42, T * .14, T * .1);
  }
}
// ── the still picture ──
function prepare(D, view, G, T){
  const cv = document.createElement('canvas'); cv.width = D.W * T; cv.height = D.H * T; const c = cv.getContext('2d');
  const trunc = view.version === 'trunc' && view.startIdx > 0, W = D.W, H = D.H;   // (since 2026-11-13 every version starts from the same home)
  const t0 = new Set(), t1 = new Set(); for (const n of G.N.values()) (n.l === 0 ? t0 : t1).add(n.x + ',' + n.y);
  // (2026-11-19) the railway's column: nothing grows on it
  // (2026-11-19, the user: "angle the train so that it crosses the detour once, a block from its entrance") the track:
  // from a tunnel 3 rows beyond the lane, across the lane at the bridge's head, one row to the detour's side, then along
  // that row away from the river, over the detour's gate tile (its level crossing), out of the map
  const noGrow = new Set(), trk = D.freeze ? railTrack(D) : null; if (trk) for (const q of trk.tiles) noGrow.add(q[0] + ',' + q[1]);
  // (2026-11-19) the station's road and stairs: nothing grows there
  const stn = D.station && D.station.road ? D.station : null; if (stn) for (const q of stn.road.concat([stn.stairs])){ t0.add(q[0] + ',' + q[1]); t0.add((q[0] - 1) + ',' + q[1]); }
  const homeB = trunc ? WTU.placeHouse(D, WTU.buildGraph(D, Object.assign({}, view, { spec: D.gate[view.gateKey || view.gate].spec })), D.path[view.startIdx]) : WTU.homeBox(D);
  const inB = (x, y, b) => b && y >= b.y && y < b.y + 2 && x >= b.x && x < b.x + 3;
  // ground
  c.fillStyle = COL.grass; c.fillRect(0, 0, cv.width, cv.height);
  // the meadow's shades: irregular patches from two smooth random fields (darker under the groves, lighter in the open)
  { const q = 4, cw = Math.ceil(T / q);
    for (let j = 0; j < H * q; j++) for (let i = 0; i < W * q; i++){ const x = (i + .5) / q, y = (j + .5) / q;
      const g = D.field(x / 4.2, y / 4.2), n = D.field(x / 1.7 + 31, y / 1.7 + 17), m = g * .65 + n * .35;
      const col = g > .6 + (n - .5) * .14 ? '#7dbc5d' : m > .53 ? '#87c565' : m < .37 ? '#99d578' : null;
      if (col){ c.fillStyle = col; c.fillRect(Math.floor(i * T / q), Math.floor(j * T / q), cw, cw); } } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){ const h = hash(D, x, y, 1); if (h < .3){ c.fillStyle = COL.tuft; const gx = (x + .2 + hash(D, x, y, 2) * .6) * T, gy = (y + .3 + hash(D, x, y, 3) * .5) * T;
      c.fillRect(gx, gy, Math.max(1, T * .05), T * .13); c.fillRect(gx + T * .1, gy + T * .04, Math.max(1, T * .05), T * .1); c.fillRect(gx - T * .09, gy + T * .05, Math.max(1, T * .05), T * .08); } }
  // the beach and the sea
  const coast = off => { c.beginPath(); c.moveTo(W * T + 4, -4); for (let y = -0.5; y <= H + .5; y += .25) c.lineTo((coastOf(D, y) + off) * T, y * T); c.lineTo(W * T + 4, H * T + 4); c.closePath(); };
  // the river: bank, shore, water
  // (2026-11-24, the user: the tongue of land in the river's bend ended square) the river's line bends on arcs of
  // RIVER_R blocks (less where a stretch is short), so that its inner banks are rounded too, not only the outer ones
  const bendPath = (P, x0, y0, xN, yN) => { c.moveTo(x0 * T, y0 * T);
    for (let i = 1; i < P.length - 1; i++){ const a = P[i - 1], b = P[i], n = P[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(n[0] - b[0], n[1] - b[1]);
      c.arcTo(b[0] * T, b[1] * T, n[0] * T, n[1] * T, Math.max(0, Math.min(RIVER_R, la / 2, lb / 2)) * T); }
    c.lineTo(xN * T, yN * T); };
  const river = () => { const P = D.riverPts, z = P[P.length - 1]; c.beginPath(); bendPath(P, P[0][0], P[0][1], z[0], z[1]); };
  c.lineJoin = 'round'; c.lineCap = 'butt';
  const hb = D.harbour, basin = g => rr(c, (hb.x - g) * T, (hb.y - g) * T, (hb.w + 2 * g) * T, (hb.h + 2 * g) * T, T * .5);
  c.strokeStyle = COL.bank; c.lineWidth = T * 2.5; river(); c.stroke(); c.fillStyle = COL.bank; basin(.25); c.fill();
  c.strokeStyle = COL.bankS; c.lineWidth = T * 2.22; river(); c.stroke(); c.fillStyle = COL.bankS; basin(.11); c.fill();
  // (2026-11-24, the user: "round off the corners of land") where the river's banks meet the beach at the mouth, the beach's
  // edge turns into the bank on a quarter circle (radius up to 1.1 blocks; on the side of the river's last run, no more than
  // the strip of land there): the corners of grass and bank are rounded off, the sand's dark edge going round them
  const filR = (() => { const P = D.riverPts, xm = P[1][0], armS = Math.sign(P[2][1] - P[1][1]), o = {};
    // (2026-11-24: the arc starts past the end of the river's bend, RIVER_R from its corner: the two curves never meet in a point)
    for (const s of [-1, 1]){ const xs = coastOf(D, D.mouthY + s) - 1.35; o[s] = D.sPort != null ? 0 : Math.max(0, Math.min(1.1, xs - (xm + RIVER_R) - .05)); } return o; })();
  const filShift = y => { const dy = y - D.mouthY, s = dy < 0 ? -1 : 1, r = filR[s], u = Math.abs(dy) - 1; if (r <= 0 || u > r) return 0; if (u <= 0) return r; return r - Math.sqrt(r * r - (r - u) * (r - u)); };
  const sandEdge = off => { c.beginPath(); c.moveTo(W * T + 4, -4); for (let y = -0.5; y <= H + .5; y += Math.abs(y - D.mouthY) < 3 ? .04 : .25) c.lineTo((coastOf(D, y) + off - filShift(y)) * T, y * T); c.lineTo(W * T + 4, H * T + 4); c.closePath(); };
  c.fillStyle = COL.sandD; sandEdge(-1.35); c.fill(); c.fillStyle = COL.sand; sandEdge(-1.2); c.fill();
  for (let i = 0; i < 60; i++){ const y = hash(D, i, 7, 9) * H, x = coastOf(D, y) - .15 - hash(D, i, 8, 9) * .95; if (Math.abs(y - D.mouthY) < 1.3) continue; c.fillStyle = COL.sandD; ell(c, x * T, y * T, T * .04, T * .03); c.fill(); }
  c.strokeStyle = COL.water; c.lineWidth = T * 2; river(); c.stroke(); c.fillStyle = COL.water; basin(0); c.fill();
  // the river's lighter middle (2026-11-12): it stops short of the mouth and of the harbour's basin and fades out there
  // (it used to end square: a box of water at the mouth, a cut strip in the basin)
  // (2026-11-17: from 3.2 blocks inland, past the left end of the water's funnel at the mouth (3), which covered it: a seam)
  // (2026-11-24, the user: a notch at the mouth) when the river's last bend is near the coast, nothing starts west of it: the
  // light middle from the bend at the earliest, the funnels east of the river's far bank (they covered the bend's light middle)
  const rp = D.riverPts, xc = rp[1][0], mxL = Math.max(coastOf(D, D.mouthY) - 3.2, xc), lastP = rp[rp.length - 1], prevP = rp[rp.length - 2], dirY = Math.sign(lastP[1] - prevP[1]) || 1;
  const basinEdge = D.harbourTop ? hb.y + hb.h : hb.y, inner = rp.slice(1, -1);
  // (2026-11-24: the whole line from the sea, so that its first bend has the river's own radius; the funnel below covers it
  // across the beach and the fading line takes over there)
  c.strokeStyle = COL.waterL; c.lineWidth = T * 1.05; c.beginPath(); { const Q = [rp[0]].concat(inner, [[lastP[0], basinEdge - dirY * .2]]); bendPath(Q, Q[0][0], Q[0][1], Q[Q.length - 1][0], Q[Q.length - 1][1]); } c.stroke();
  // hold: the share of the line kept solid before it starts fading (so it joins the solid middle without a step)
  const fadeLine = (x0, y0, x1, y1, hold) => { const g = c.createLinearGradient(x0 * T, y0 * T, x1 * T, y1 * T); g.addColorStop(0, 'rgba(102,184,232,1)'); if (hold) g.addColorStop(hold, 'rgba(102,184,232,1)'); g.addColorStop(1, 'rgba(102,184,232,0)');
    c.strokeStyle = g; c.lineWidth = T * 1.05; c.beginPath(); c.moveTo(x0 * T, y0 * T); c.lineTo(x1 * T, y1 * T); c.stroke(); };
  fadeLine(lastP[0], basinEdge - dirY * .2, lastP[0], basinEdge + dirY * 1.6);   // into the basin
  // the mouth: the river widens across the beach (wet sand along its edges), its lighter middle fading out
  const my0 = D.mouthY, mx0 = coastOf(D, my0);
  // (2026-11-16: the water's funnel starts further up the river than the sand's, so the sand's left edge, softened by
  // the drawing, no longer shows as a thin line across the river)
  const funnel = (h0, h1, x0 = 2.4) => { c.beginPath(); c.moveTo((mx0 - x0) * T, (my0 - h0) * T); if (x0 > 2.4) c.lineTo((mx0 - 2.4) * T, (my0 - h0) * T); c.bezierCurveTo((mx0 - 1.2) * T, (my0 - h0) * T, (mx0 - .9) * T, (my0 - h1) * T, (mx0 + 2.5) * T, (my0 - h1) * T);   // (it runs on into the sea, where the sea's bands cover its end)
    c.lineTo((mx0 + 2.5) * T, (my0 + h1) * T); c.bezierCurveTo((mx0 - .9) * T, (my0 + h1) * T, (mx0 - 1.2) * T, (my0 + h0) * T, (mx0 - Math.min(x0, 2.4)) * T, (my0 + h0) * T); if (x0 > 2.4) c.lineTo((mx0 - x0) * T, (my0 + h0) * T); c.closePath(); };
  if (BAY.clip){ c.save(); c.beginPath(); c.moveTo(-4, -4); for (let y = -0.5; y <= H + .5; y += .25) c.lineTo((coastOf(D, y) + .02) * T, y * T); c.lineTo(-4, H * T + 4); c.closePath(); c.clip(); }   // the mouth ends on the shore line
  // (2026-11-24: the wet sand starts past the grass at the bend's inner corner)
  // (2026-11-24, the user: the wet sand over the river's bank) the wet sand only on the beach, never over the grass or the
  // bank; the water's funnel from where the river's bend has become straight (RIVER_R past it), never into the bend
  const fxS = Math.max(.6, Math.min(2.4, mx0 - xc - 1.6)), fxW = Math.max(.6, Math.min(3, mx0 - xc - RIVER_R));
  c.save(); c.beginPath(); c.moveTo(W * T + 4, -4); for (let y = -0.5; y <= H + .5; y += .25) c.lineTo((coastOf(D, y) - 1.35) * T, y * T); c.lineTo(W * T + 4, H * T + 4); c.closePath(); c.clip();
  // (2026-11-26: with the port at the mouth no funnel: the port's basin is drawn over the shore, in the frame)
  if (D.sPort == null){ c.fillStyle = COL.sandD; funnel(1.1, BAY.h1 + .2, fxS); c.fill(); } c.restore();
  if (D.sPort == null){ c.fillStyle = COL.water; funnel(1, BAY.h1, fxW); c.fill(); }
  if (BAY.clip) c.restore();
  // across the beach into the sea (from a little inside the funnel's west end: no seam where the light middle meets it)
  if (D.sPort == null){ const fs = mx0 - fxW - .3; fadeLine(fs, my0, mx0 + BAY.fade, my0, Math.min(.9, Math.max(0, (mx0 - 1 - fs) / (mx0 + BAY.fade - fs)))); }
  // the sea, in bands that follow the shore: the river's own blue in the shallows, deeper further out
  for (const [off, col] of [[0, COL.water], [.55, '#469fdb'], [1.15, '#3d94d4'], [1.8, '#358bcc'], [2.5, COL.seaD]]){ c.fillStyle = col; coast(off); c.fill(); }
  // the foam along the shore, open where the river runs into the sea
  { const my = D.riverPts[0][1]; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1.5, T * .09); c.beginPath(); let pen = false;
    for (let y = -0.5; y <= H + .5; y += .25){ if (Math.abs(y - my) < BAY.gap){ pen = false; continue; } const X = coastOf(D, y) * T, Yp = y * T; pen ? c.lineTo(X, Yp) : c.moveTo(X, Yp); pen = true; } c.stroke(); }
  // the harbour: boardwalks on both sides of the basin, crates, the boats at rest
  for (const side of [0, 1]){ const px = (side ? hb.x + hb.w - .12 : hb.x - .38) * T;
    c.fillStyle = COL.woodD; c.fillRect(px - 1, hb.y * T + T * .15, T * .5 + 2, hb.h * T - T * .3); c.fillStyle = COL.wood; c.fillRect(px, hb.y * T + T * .15, T * .5, hb.h * T - T * .3);
    c.fillStyle = COL.woodD; for (let k = hb.y * T + T * .3; k < (hb.y + hb.h) * T - T * .2; k += T * .22) c.fillRect(px, k, T * .5, 1); }
  for (const [a, b, col] of [[hb.x - .95, hb.y + .5, '#b98850'], [hb.x - .9, hb.y + 1.15, '#8d6a3f'], [hb.x + hb.w + .55, hb.y + 1.9, '#b98850']]){ c.fillStyle = 'rgba(20,40,20,.2)'; c.fillRect(a * T + 2, b * T + 2, T * .36, T * .34); c.fillStyle = col; c.fillRect(a * T, b * T, T * .36, T * .34); c.strokeStyle = COL.woodD; c.lineWidth = 1; c.strokeRect(a * T + .5, b * T + .5, T * .36 - 1, T * .34 - 1); }
  for (const m of D.moored) boat(c, m.x * T, m.y * T, Math.PI / 2 + m.a, T * .92);
  // the lighthouse
  { const X = (D.lighthouse.x + .5) * T, Yp = (D.lighthouse.y + .6) * T; c.fillStyle = 'rgba(20,40,20,.22)'; ell(c, X + T * .15, Yp + T * .1, T * .4, T * .14); c.fill();
    c.fillStyle = '#8b9299'; ell(c, X, Yp + T * .05, T * .36, T * .14); c.fill();
    const tw = (y0, y1, w0, w1, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(X - w0, Yp - y0); c.lineTo(X + w0, Yp - y0); c.lineTo(X + w1, Yp - y1); c.lineTo(X - w1, Yp - y1); c.closePath(); c.fill(); };
    tw(0, T * .4, T * .24, T * .21, '#fff'); tw(T * .4, T * .8, T * .21, T * .18, '#d8484b'); tw(T * .8, T * 1.2, T * .18, T * .15, '#fff');
    c.fillStyle = '#31475c'; c.fillRect(X - T * .2, Yp - T * 1.28, T * .4, T * .08); c.fillStyle = '#ffe27a'; c.fillRect(X - T * .12, Yp - T * 1.5, T * .24, T * .22); c.fillStyle = '#d8484b'; c.beginPath(); c.moveTo(X - T * .18, Yp - T * 1.5); c.lineTo(X, Yp - T * 1.72); c.lineTo(X + T * .18, Yp - T * 1.5); c.closePath(); c.fill(); }
  // roads: the lane and the road, then the detour (its gate and overpasses come with what moves)
  const strokeEdges = (layerKinds, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
    for (const [k, es] of G.E){ const a = G.N.get(k); for (const e of es){ if (!layerKinds(a, e) || e.to < k) continue; const b = G.N.get(e.to); c.moveTo((a.x + .5) * T, (a.y + .5) * T); c.lineTo((b.x + .5) * T, (b.y + .5) * T); } } c.stroke(); };
  // (2026-11-19) THE RAILWAY: ballast, sleepers and rails down its column, under the roads (they cross it level)
  // (2026-11-23: the track stops at the water: the iron bridge, drawn with what moves, carries it over the river)
  if (trk){ const pts = []; for (let u = 0; u <= trk.len; u += .1) pts.push(trk.at(u));
    const wet = p => D.water.has(Math.floor(p.x) + ',' + Math.floor(p.y));
    const line = (off, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); let pen = false;
      for (const p of pts){ if (wet(p)){ pen = false; continue; } const X = (p.x - Math.sin(p.a) * off) * T, Yp = (p.y + Math.cos(p.a) * off) * T; pen ? c.lineTo(X, Yp) : c.moveTo(X, Yp); pen = true; } c.stroke(); };
    line(0, '#b9ab93', T * .78);
    c.strokeStyle = '#7a5a3a'; c.lineWidth = T * .12; c.beginPath(); for (let u = .1; u <= trk.len; u += .34){ const p = trk.at(u); if (wet(p)) continue; const nx = -Math.sin(p.a) * .33, ny = Math.cos(p.a) * .33; c.moveTo((p.x - nx) * T, (p.y - ny) * T); c.lineTo((p.x + nx) * T, (p.y + ny) * T); } c.stroke();
    line(-.17, '#5d646b', Math.max(1.5, T * .07)); line(.17, '#5d646b', Math.max(1.5, T * .07)); }
  const main = (a, e) => e.kind === 'road', det = (a, e) => e.kind === 'det' || e.kind === 'gate';
  strokeEdges(main, COL.roadE, T * .88); strokeEdges(main, COL.road, T * .72);
  for (const n of G.N.values()) if (n.l === 0 && !D.water.has(n.x + ',' + n.y)) for (let k = 0; k < 2; k++){ c.fillStyle = COL.pebble; ell(c, (n.x + .25 + hash(D, n.x, n.y, 4 + k) * .5) * T, (n.y + .3 + hash(D, n.x, n.y, 6 + k) * .4) * T, T * .04, T * .03); c.fill(); }
  // (2026-11-19) THE STATION: its road from beside the bridge's head to the stairs, the stairs going down, a sign
  if (stn){ const pts = [D.path[D.L]].concat(stn.road, [stn.stairs]);
    for (const [col, w] of [[COL.roadE, T * .88], [COL.road, T * .72]]){ c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo((q[0] + .5) * T, (q[1] + .5) * T) : c.moveTo((q[0] + .5) * T, (q[1] + .5) * T)); c.stroke(); }
    const [sx, sy] = stn.stairs, X = sx * T, Yp = sy * T;
    c.fillStyle = '#4a5560'; rr(c, X + T * .1, Yp + T * .1, T * .8, T * .8, T * .08); c.fill();
    c.fillStyle = '#2b333b'; c.fillRect(X + T * .2, Yp + T * .2, T * .6, T * .6);
    c.fillStyle = '#6b7783'; for (let k = 0; k < 4; k++) c.fillRect(X + T * .2, Yp + T * (.26 + k * .14), T * .6, Math.max(1, T * .05));
    c.fillStyle = '#c94f3d'; rr(c, X - T * .55, Yp + T * .22, T * .5, T * .34, T * .06); c.fill();
    c.fillStyle = '#fff'; c.font = `700 ${Math.max(7, Math.round(T * .24))}px "IBM Plex Mono", ui-monospace, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', X - T * .3, Yp + T * .4); c.textBaseline = 'alphabetic'; }
  // the stone bridge's approach and the detour
  strokeEdges(det, COL.detE, T * .8); strokeEdges(det, COL.det, T * .64);
  // (2026-11-19, the user: "rails over a road should look like the usual ones, concrete over it") where the track crosses
  // a road: concrete slabs across the road along the track, the rails set in them
  if (trk){ const onRoad = p => { const k = Math.floor(p.x) + ',' + Math.floor(p.y); return t0.has(k) || t1.has(k); };
    let run = null; const runs = []; for (let u = 0; u <= trk.len; u += .05){ const p = trk.at(u); if (onRoad(p)){ if (!run) run = [u, u]; run[1] = u; } else if (run){ runs.push(run); run = null; } } if (run) runs.push(run);
    for (const [u0, u1] of runs){ const a0 = u0 - .15, a1 = u1 + .15, seg = []; for (let u = a0; u <= a1; u += .05) seg.push(trk.at(u));
      const line = (off, col, w, cap) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap || 'butt'; c.beginPath(); seg.forEach((p, i) => { const X = (p.x - Math.sin(p.a) * off) * T, Yp = (p.y + Math.cos(p.a) * off) * T; i ? c.lineTo(X, Yp) : c.moveTo(X, Yp); }); c.stroke(); };
      line(0, '#9c968a', T * .9); line(0, '#cfc9bc', T * .8);
      c.strokeStyle = '#b3ad9f'; c.lineWidth = 1; c.beginPath(); for (let u = a0 + .3; u < a1; u += .5){ const p = trk.at(u), nx = -Math.sin(p.a) * .4, ny = Math.cos(p.a) * .4; c.moveTo((p.x - nx) * T, (p.y - ny) * T); c.lineTo((p.x + nx) * T, (p.y + ny) * T); } c.stroke();
      line(-.17, '#5d646b', Math.max(1.5, T * .07)); line(.17, '#5d646b', Math.max(1.5, T * .07)); } }
  for (const n of G.N.values()) if (n.l === 1 && !D.water.has(n.x + ',' + n.y) && hash(D, n.x, n.y, 11) < .7){ c.fillStyle = COL.detP; ell(c, (n.x + .3 + hash(D, n.x, n.y, 12) * .4) * T, (n.y + .3 + hash(D, n.x, n.y, 13) * .4) * T, T * .05, T * .04); c.fill(); }
  // plants (never on water, sand, roads or houses)
  const tall = [], kept = [];   // tall: the plants that can stand in front of a walker
  if (D.tutorial) for (const c2 of WTU.detourPath(D, view.gateIdx, D.gate[view.gateKey || view.gate].spec)) t1.add(c2[0] + ',' + c2[1]);   // the tutorial: nothing grows where the detour will run (a tree there would hide the queue)
  if (D.tutorial) for (const p of D.path) t1.add(p[0] + ',' + (p[1] + 1));   // nor right below the lane, where a tree would stand in front of the walker (2026-11-15: the bus left one behind one)
  for (const p of D.plants){ const k = p.tx + ',' + p.ty;
    if (D.water.has(k) || D.sand.has(k) || p.x > coastOf(D, p.y) - 1.45 || t0.has(k) || t1.has(k) || noGrow.has(k) || inB(p.tx, p.ty, D.work) || inB(p.tx, p.ty, homeB)) continue;
    if (p.kind !== 'flower' && (D.water.has(p.tx + ',' + (p.ty - 1)) && p.kind !== 'bush')) continue;
    // (2026-11-16) nothing tall just west of a drawbridge: a tree there covered its stone tower only when it was drawn
    // again over a walker passing by, so the tower showed and vanished
    if (p.kind !== 'flower' && (p.tx === D.R - 1 || p.tx === D.R - 2) && [D.Y].concat(D.b2 ? [D.b2.Y2] : []).some(y => p.ty >= y - 1 && p.ty <= y + 2)) continue;
    // (2026-11-27, the user: "the lighthouse is covered by the tree behind it") nothing tall on the lighthouse's tile or the two
    // above it, where its tower stands, nor beside them
    if (p.kind !== 'flower' && D.lighthouse && Math.abs(p.tx - D.lighthouse.x) <= 1 && p.ty >= D.lighthouse.y - 2 && p.ty <= D.lighthouse.y) continue;
    kept.push(p); if (p.kind !== 'flower') tall.push(p); }
  const plant = p => { const X = p.x * T, Yp = p.y * T;
    if (p.kind === 'tree') tree(c, X, Yp, p.s, p.c, T); else if (p.kind === 'pine') pine(c, X, Yp, p.s, p.c, T);
    else if (p.kind === 'bush') bush(c, X, Yp, p.s, p.c, T); else if (p.kind === 'flower') flowers(c, X, Yp, p.s, p.c, T); else rock(c, X, Yp, p.s, T); };
  // the plants' shadows first, on the ground: under the houses, never on their roofs (2026-11-12)
  SHADOWS = 'only'; for (const p of tall) plant(p); SHADOWS = false;
  // houses
  house(c, D.work.x, D.work.y, T, 'work');
  if (homeB) house(c, homeB.x, homeB.y, T, 'home');
  for (const p of kept) plant(p);
  SHADOWS = true;
  // overpasses (where the detour passes over the lane or the road) and the stone bridge's row
  const over = []; for (const n of G.N.values()) if (n.l === 1 && t0.has(n.x + ',' + n.y) && !D.water.has(n.x + ',' + n.y)) over.push([n.x, n.y]);
  let stoneY = null; for (const n of G.N.values()) if (n.l === 1 && n.x === D.R) stoneY = n.y;
  const gate2 = WTU.b2Gate(D, Object.assign({}, view, { spec: (D.gate[view.gateKey || view.gate] || {}).spec }));
  return { cv, T, D, G, view, over, stoneY, homeB, tall, gate2, trk, bubble: bubbleSpot(D, G), waves: Array.from({ length: Math.round(D.riverLen / 1.7) }, (_, i) => ({ s: i * 1.7 + hash(D, i, 3, 21), o: (hash(D, i, 5, 22) - .5) * 1.1 })) };
}
function overpass(c, x, y, T){
  const x0 = (x + .14) * T, w = T * .72, y0 = (y - .42) * T, h = T * 1.84;
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x0 + T * .16, (y + .08) * T, w, T * .84);
  c.fillStyle = '#c59c64'; c.fillRect(x0, y0, w, h); c.fillStyle = '#a57d49'; for (let i = 2; i < h; i += Math.max(3, T * .16)) c.fillRect(x0, y0 + i, w, 1);
  c.fillStyle = '#5e3d1d'; c.fillRect(x0 - T * .07, y0, T * .1, h); c.fillRect(x0 + w - T * .03, y0, T * .1, h);
  for (const py of [y0, y0 + h / 2 - T * .06, y0 + h - T * .12]){ c.fillRect(x0 - T * .11, py, T * .18, T * .12); c.fillRect(x0 + w - T * .07, py, T * .18, T * .12); }
}

// ── one frame ──
function frame(c, sc, st){
  const { D, T, G, view } = sc, t = st.t, wt = st.wt == null ? t : st.wt; ROLLT = t;   // wt: the water's own time (it keeps moving while the river's clock waits, in the tutorial)
  c.drawImage(sc.cv, 0, 0);
  // (2026-11-27, the user: "the particles at the port change their opacity with the light blue's filter") the port basin's fade
  // from the river's light blue into the sea, drawn before the water's particles, so that it never covers them
  if (D.sPort != null && CFG.queueDesign && CFG.queueDesign.port){ const yM = D.riverPts[0][1], xc = coastOf(D, yM), x0 = xc - 2.2, gr = c.createLinearGradient(x0 * T, 0, (xc + .3) * T, 0);
    gr.addColorStop(0, 'rgba(78,168,223,0)'); gr.addColorStop(1, 'rgba(78,168,223,1)'); c.fillStyle = gr; c.fillRect(x0 * T, (yM - 1) * T, (xc + .5 - x0) * T, 2 * T); }
  // the water moving
  c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = Math.max(1, T * .06); c.lineCap = 'round';
  // (2026-11-20, the user: "time stops when you do not move: the river's flow must stop too") the water moves with
  // one's moves (wt: the game passes the ticks of the moves; the river's clock t otherwise), never with the wall clock
  for (const w of sc.waves){ const s = (w.s + wt * boatSpeed * .55) % D.riverLen, p = riverAt(D, s); if (!p) continue;
    const nx = -Math.sin(p.a), ny = Math.cos(p.a), X = (p.x + nx * w.o * .7) * T, Yp = (p.y + ny * w.o * .7) * T;
    c.beginPath(); c.moveTo(X - Math.cos(p.a) * T * .16, Yp - Math.sin(p.a) * T * .16); c.lineTo(X + Math.cos(p.a) * T * .16, Yp + Math.sin(p.a) * T * .16); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); { let pen = false; for (let y = 0; y <= D.H; y += .5){ if (Math.abs(y - D.mouthY) < BAY.gap + .25){ pen = false; continue; } const X = (coastOf(D, y) + .55 + .18 * Math.sin(wt * 1.1 + y * .9)) * T; pen ? c.lineTo(X, y * T) : c.moveTo(X, y * T); pen = true; } } c.stroke();
  // the buoy: a boat here reaches the bridge when the detour, taken now, would reach work
  if (st.buoy != null){ const p = riverAt(D, D.sBridge - st.buoy); if (p && p.x < D.W + .5){ const X = p.x * T, Yp = p.y * T + Math.sin(t * 2) * T * .03;
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = Math.max(1, T * .05); const nx = -Math.sin(p.a), ny = Math.cos(p.a); c.setLineDash([T * .16, T * .14]); c.beginPath(); c.moveTo(X - nx * T, Yp - ny * T); c.lineTo(X + nx * T, Yp + ny * T); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(10,40,70,.25)'; ell(c, X + T * .04, Yp + T * .1, T * .26, T * .12); c.fill();
      c.fillStyle = '#fff'; ell(c, X, Yp, T * .24, T * .2); c.fill(); c.fillStyle = COL.blue; ell(c, X, Yp, T * .16, T * .13); c.fill();
      c.fillStyle = COL.ink; c.fillRect(X - T * .025, Yp - T * .62, T * .05, T * .6); c.fillStyle = COL.blue; c.beginPath(); c.moveTo(X + T * .02, Yp - T * .62); c.lineTo(X + T * .4, Yp - T * .49); c.lineTo(X + T * .02, Yp - T * .36); c.closePath(); c.fill(); } }
  // the boats
  let rolling = null, shown = null;
  // (2026-11-23, THE IRON BRIDGE) a boat that has passed the drawbridge and is under the iron bridge's span when the freeze
  // begins goes on, with the train's clock, until it has cleared the span, and stands there: the deck never comes down on
  // a boat. Past the drawbridge a boat only decorates the river (since 2026-11-24 those beyond the span sail away, see below)
  const ttd = st.tt != null ? st.tt : t, siB = D.freeze && sc.trk ? D.sBridge + Math.abs(sc.trk.rB - D.Y) : null;
  // (2026-11-24, THE TRAIN) a boat runs on its timetable (sch) up to the railway bridge, dist blocks before the drawbridge,
  // waits there until it is let go (t − dist/speed) and goes on to the drawbridge; those behind a waiting boat wait behind it
  // (2026-11-25, THE SIGNAL in place of the train) a boat runs on its timetable (sch) up to the traffic light, dist blocks before
  // the drawbridge, stops there while the light is red (until t − dist/speed) and goes on; no boat ever reaches a waiting one
  // (2026-11-26, THE PORT in place of the signal) a stone port at the mouth: the boats wait moored in it and leave through its
  // lock gates at their time (sch plus their own deviation); a boat is on the river from one block before the gates on
  const PTn = D.sPort != null && CFG.queueDesign && CFG.queueDesign.port, TRn = !PTn && CFG.queueDesign && CFG.queueDesign.signal, sRail = TRn ? D.sBridge - TRn.dist : null; let railShut = null;
  const moored = [], gateOpen = { v: false };
  if (PTn){ const yM = D.riverPts[0][1], xg = D.riverPts[0][0] - D.sPort, xe = Math.min(D.W + .5, coastOf(D, yM) + 1.1), top = yM - 1.0, bot = yM + 1.0, qw = .55;
    // (2026-11-26, the user: "the lock is ugly and does not merge with the sea") the basin's water from the gates out to the sea,
    // two stone moles along it, paved, with a shadow on the water and a round head where they reach the sea
    // (the basin is the river itself, as wide, across the shore; the user: "from light blue to blue all of a sudden") its light
    // middle fades into the water over the last blocks before the sea, which begins in the same blue (drawn before the particles, above)
    for (const [ya, yb, sh] of [[top - qw, top, 1], [bot, bot + qw, -1]]){
      c.fillStyle = 'rgba(10,40,70,.28)'; c.fillRect(xg * T, (sh > 0 ? yb : ya - .1) * T, (xe - xg) * T, T * .1);
      c.fillStyle = COL.stoneD; rr(c, (xg - .1) * T, ya * T, (xe - xg + .1) * T, (yb - ya) * T, T * .12); c.fill();
      c.fillStyle = COL.stone; rr(c, (xg - .04) * T, (ya + .05) * T, (xe - xg - .02) * T, (yb - ya - .1) * T, T * .1); c.fill();
      c.fillStyle = COL.stoneD; for (let x = xg + .5; x < xe - .3; x += .5) c.fillRect(x * T, (ya + .08) * T, Math.max(1, T * .03), (yb - ya - .16) * T);
      const hy = (ya + yb) / 2; c.fillStyle = COL.stoneD; ell(c, xe * T, hy * T, T * .42, T * .42); c.fill(); c.fillStyle = COL.stone; ell(c, xe * T, hy * T, T * .34, T * .34); c.fill();
      c.fillStyle = '#3b3f45'; for (let x = xg + .8; x < xe - .6; x += 1.2) { ell(c, x * T, (sh > 0 ? yb - .12 : ya + .12) * T, T * .06, T * .06); c.fill(); } } }
  for (const b of D.boats){ if (st.noBoats || b.t <= view.hideBefore) continue; let s = D.sBridge - (b.t - t) * boatSpeed;
    if (PTn && b.sch != null && s < D.sPort - 1){ if (moored.length < 3) moored.push(b); continue; }
    if (PTn && s < D.sPort + 1.2) gateOpen.v = true;
    if (TRn && b.sch != null){ const rel = b.t - TRn.dist / boatSpeed, arr = b.sch - TRn.dist / boatSpeed;
      if (t < rel){ s = Math.min(D.sBridge - (b.sch - t) * boatSpeed, sRail); if (t >= arr && rel - arr > .05) railShut = { from: arr, to: rel }; } }
    // (2026-11-24, the user: "the boats that have passed the bridge go away while the train passes and the bridge is down")
    // every boat past the drawbridge at the offer goes on with the train's clock: beyond the span it sails away, under it it
    // clears it, before it it comes up to the span and waits there. The shift is kept after the freeze (no jump)
    if (siB != null && b.t <= D.tU){ const s0 = D.sBridge + (D.tU - b.t) * boatSpeed, go = Math.max(0, ttd - t) * boatSpeed;
      s += s0 >= siB + 1 ? go : s0 >= siB - 1 ? Math.min(go, siB + 1 - s0) : Math.min(go, Math.max(0, siB - 1.2 - s0)); }
    if (s < -1) continue; const p = riverAt(D, s); if (!p) continue;
    boat(c, p.x * T, p.y * T, p.a, T, t + b.k * 0.37);
    // (demo mode, st.markAligned) the boat that passes the bridge just after the later offer: a ring and a label
    if (st.markAligned && b.aligned){ c.strokeStyle = '#e8b41e'; c.lineWidth = Math.max(2, T * .1); ell(c, p.x * T, p.y * T, T * .75, T * .75); c.stroke();
      c.fillStyle = '#7a5a00'; c.font = `700 ${Math.round(T * .42)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('this one', p.x * T, (p.y - 1) * T); c.textBaseline = 'alphabetic'; }
    // (2026-11-20, the user: "the dice are not in step: the roll stops with the pause") the die rolls from the start of
    // the move in which its boat passes (moves start at view.tOffset plus whole steps) to the boat: it never stands
    // still half-rolled; if the boat passes early in the move, from the move before. While rolling it spins on its own
    // clock (rollingFaces), so a roll is never frozen
    const ph = view.tOffset || 0, m0 = ph + Math.floor((b.t - ph) / CFG.stepT + 1e-9) * CFG.stepT, r0 = b.t - m0 >= 0.3 ? m0 : m0 - CFG.stepT;
    if (t >= r0 && t < b.t) rolling = b; else if (t >= b.t && t < b.t + 1.7) shown = b; }
  // (THE PORT) the next boats moored in a row, the first at the gates; the gates open while a boat goes through, with the
  // light green, and shut (light red) otherwise
  if (PTn){ const yM = D.riverPts[0][1], xg = D.riverPts[0][0] - D.sPort, top = yM - 1.2, bot = yM + 1.2;
    // (2026-11-26, the user: "the boats in the port must not pile up") only the next boat, ready at the gates, and only once
    // the one before has cleared the gates (else the two would be drawn on top of each other as it leaves)
    // (2026-11-26, the user: a moored boat has no wake)
    // (2026-11-27, the user: "the boats pop into existence in the port: let them be seen coming in") the next boat sails in from
    // the sea between the moles as the one before leaves its mooring, and moors at the gates; it keeps a boat's length behind the
    // one leaving. The first boat of the day sails in just in time to leave at its time (the port empty before)
    // (2026-11-27, the user: "a strange overlap with the boat leaving") the next boat comes in a little before the one at the gates
    // leaves and waits behind it, never closer than a boat's length and a gap (GAPB blocks between their middles), wherever that
    // one is: at the gates, or leaving along the basin
    if (moored.length){ const tDep = x => x.t - (D.sBridge - (D.sPort - 1)) / boatSpeed, xM = xg + 1.05, xS = Math.min(D.W + .5, coastOf(D, yM) + 1.6), sail = (xS - xM) / boatSpeed, GAPB = 1.9;
      // (2026-11-27, later, the user: "two boats come into the port at the first arrival; the dot at the port on the schedule is not
      // the next boat's arrival") each boat sails in at the river's speed and reaches the gates at its own time on the timetable, the
      // moment its dot reaches "port" on the arrivals panel (or at its departure, if it leaves early); on time it goes straight
      // through, late it waits moored
      // (the boat ahead: the one leaving along the basin, or the one before in the port, wherever it is drawn)
      const xOf = (b, px) => { const tArr = Math.min(b.sch != null ? b.sch : b.t, b.t) - (D.sBridge - (D.sPort - 1)) / boatSpeed, t0 = tArr - sail;
        const f = Math.max(0, Math.min(1, (t - t0) / sail)); let x = xS + (xM - xS) * f;
        if (px != null) x = Math.max(x, px + GAPB);
        return { x, f, on: t >= t0 && x < xS + .5 }; };
      let px = null; { const i = D.boats.indexOf(moored[0]), pv = i > 0 ? D.boats[i - 1] : null;
        if (pv){ const sP = D.sBridge - (pv.t - t) * boatSpeed, pP = riverAt(D, sP); if (pP && Math.abs(pP.y - yM) < .6) px = pP.x; } }
      for (const b of moored){ const q = xOf(b, px); if (!q.on) break; boat(c, q.x * T, yM * T, Math.PI, T, q.f < 1 || q.x > xM + .05 ? t + b.k * 0.37 : null); px = q.x; } }
    const leaf = (y0, y1, open) => { const xa = xg, ya = y0, xb = open ? xg + .9 : xg + .1, yb = open ? y0 + (y1 - y0) * .18 : y1;
      c.lineCap = 'round'; c.strokeStyle = COL.woodD; c.lineWidth = T * .22; c.beginPath(); c.moveTo(xa * T, ya * T); c.lineTo(xb * T, yb * T); c.stroke();
      c.strokeStyle = COL.wood; c.lineWidth = T * .12; c.beginPath(); c.moveTo(xa * T, ya * T); c.lineTo(xb * T, yb * T); c.stroke(); c.lineCap = 'butt'; };
    leaf(top, yM, gateOpen.v); leaf(bot, yM, gateOpen.v);
    for (const y of [top - .19, bot + .19]){ c.fillStyle = COL.stoneD; c.fillRect((xg - .22) * T, (y - .26) * T, T * .44, T * .52); }
    const lx = (xg - .05) * T, ly = (top - .55) * T;
    c.fillStyle = '#3b3f45'; c.fillRect(lx - T * .04, ly - T * .1, T * .08, T * .45); rr(c, lx - T * .17, ly - T * .62, T * .34, T * .56, T * .09); c.fill();
    c.fillStyle = gateOpen.v ? '#5a2320' : '#ff4a3d'; ell(c, lx, ly - T * .48, T * .1, T * .1); c.fill();
    c.fillStyle = gateOpen.v ? '#3be36a' : '#21482a'; ell(c, lx, ly - T * .2, T * .1, T * .1); c.fill(); }
  // (2026-11-25, the user: "the lock instead of the traffic light") THE LOCK: a short chamber of stone walls across the river
  // where the boats stop, with a pair of wooden gates at each end. The gates toward the drawbridge are shut while a boat
  // waits in the chamber (those behind it too) and swing open to let it go; the seconds left show on a board by the lock as
  // soon as the boat is in it
  if (TRn && sRail != null){ const pD = riverAt(D, sRail + .75), pU = riverAt(D, sRail - .95); if (pD && pU){
    const yD = pD.y, yU = pU.y, ya = Math.min(yD, yU), yb = Math.max(yD, yU), shut = railShut && t >= railShut.from && t < railShut.to, left = shut ? railShut.to - t : 0;
    // the walls along both banks, and the dark water line at their foot
    for (const xw of [D.R - .18, D.R + 1.94]){ c.fillStyle = 'rgba(10,40,70,.25)'; c.fillRect((xw + .06) * T, (ya - .1) * T, T * .24, (yb - ya + .2) * T);
      c.fillStyle = COL.stoneD; c.fillRect(xw * T, (ya - .14) * T, T * .24, (yb - ya + .28) * T); c.fillStyle = COL.stoneL;
      for (let y = ya; y < yb; y += .32) c.fillRect((xw + .04) * T, (y - .06) * T, T * .16, T * .14); }
    // a pair of gates: shut, two beams meeting in a shallow V pointing upstream (the way the water pushes); open, folded
    // against the walls
    const gate = (y, closed, up) => { const v = -.16 * (Math.sign(yD - yU) || 1), x0 = D.R + .06, x1 = D.R + 1.94, xm = D.R + 1;
      c.lineCap = 'round';
      if (closed){ for (const [xa, xb] of [[x0, xm], [x1, xm]]){ c.strokeStyle = COL.woodD; c.lineWidth = T * .22; c.beginPath(); c.moveTo(xa * T, y * T); c.lineTo(xb * T, (y + v) * T); c.stroke();
          c.strokeStyle = COL.wood; c.lineWidth = T * .13; c.beginPath(); c.moveTo(xa * T, y * T); c.lineTo(xb * T, (y + v) * T); c.stroke(); } }
      else for (const [xa, dx] of [[x0, .14], [x1, -.14]]){ c.strokeStyle = COL.woodD; c.lineWidth = T * .2; c.beginPath(); c.moveTo(xa * T, y * T); c.lineTo((xa + dx) * T, (y + (up ? .8 : -.8) * Math.sign(yD - yU)) * T); c.stroke();
          c.strokeStyle = COL.wood; c.lineWidth = T * .11; c.beginPath(); c.moveTo(xa * T, y * T); c.lineTo((xa + dx) * T, (y + (up ? .8 : -.8) * Math.sign(yD - yU)) * T); c.stroke(); }
      c.lineCap = 'butt'; };
    gate(yD, shut, false); gate(yU, shut, true);
    // (the user: "locks have a traffic light") the lock's light on a post by the gates toward the drawbridge: red while a boat
    // waits, green when the gates are open
    { const lx = (D.R + 2.55) * T, ly = yD * T;
      c.fillStyle = 'rgba(20,40,20,.25)'; c.fillRect(lx - T * .02, ly + T * .05, T * .1, T * .1);
      c.fillStyle = '#3b3f45'; c.fillRect(lx - T * .04, ly - T * .85, T * .08, T * .9); rr(c, lx - T * .19, ly - T * 1.4, T * .38, T * .62, T * .1); c.fill();
      c.fillStyle = shut ? '#ff4a3d' : '#5a2320'; ell(c, lx, ly - T * 1.24, T * .11, T * .11); c.fill();
      c.fillStyle = shut ? '#21482a' : '#3be36a'; ell(c, lx, ly - T * .94, T * .11, T * .11); c.fill();
      if (shut){ c.fillStyle = 'rgba(255,74,61,.25)'; ell(c, lx, ly - T * 1.24, T * .24, T * .24); c.fill(); } }
    // the board by the lock: the seconds left while a boat waits in it
    if (shut){ const bx = (D.R - .95) * T, by = ((yD + yU) / 2) * T, txt = Math.ceil(left) + ' s';
      c.fillStyle = '#3b3f45'; c.fillRect(bx - T * .04, by - T * .2, T * .08, T * .7);
      c.font = `700 ${Math.round(T * .42)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, bx - T * .5, by - T * .62, T * 1, T * .5, T * .14); c.fill(); c.strokeStyle = COL.woodD; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#7a3b12'; c.fillText(txt, bx, by - T * .37); c.textBaseline = 'alphabetic'; } } }
  // the stone bridge
  if (sc.stoneY != null){ const X = (D.R - .12) * T, Yp = (sc.stoneY + .08) * T, w = T * 2.24, h = T * .84;
    c.fillStyle = 'rgba(10,40,70,.28)'; c.fillRect(X + T * .06, Yp + T * .14, w, h); c.fillStyle = COL.stone; rr(c, X, Yp, w, h, T * .08); c.fill();
    c.fillStyle = COL.stoneL; for (let i = 0; i < 7; i++) c.fillRect(X + T * .1 + i * T * .31, Yp + T * .2 + (i % 2) * T * .22, T * .22, T * .16);
    c.fillStyle = COL.stoneD; c.fillRect(X, Yp, w, T * .12); c.fillRect(X, Yp + h - T * .12, w, T * .12); }
  // the drawbridge: its two leaves (down: a deck; up: raised, the water showing between them), the towers, the lamp
  // (a second one, the same, on the days that have it)
  const drawbridge = (row, a) => { const X = D.R * T, Yp = row * T, leaf = T * (0.5 + 0.5 * a), y0 = Yp + T * .1, h = T * .8;
    if (a > .02 && a < .98 || a <= .02){ c.fillStyle = 'rgba(10,40,70,.25)'; c.fillRect(X, y0 + T * .18, leaf, h); c.fillRect(X + 2 * T - leaf, y0 + T * .18, leaf, h); }
    for (const side of [0, 1]){ const x0 = side ? X + 2 * T - leaf : X;
      c.fillStyle = a > .98 ? COL.wood : COL.woodL; c.fillRect(x0, y0 - (1 - a) * T * .12, leaf, h); c.fillStyle = COL.woodD; for (let k = T * .12; k < leaf; k += T * .2) c.fillRect(x0 + k, y0 - (1 - a) * T * .12, 1.2, h);
      c.fillRect(x0, y0 - (1 - a) * T * .12, leaf, T * .07); c.fillRect(x0, y0 - (1 - a) * T * .12 + h - T * .07, leaf, T * .07); }
    for (const [tx, ty] of [[-.3, -.22], [-.3, .92], [2, -.22], [2, .92]]){ c.fillStyle = 'rgba(20,40,20,.25)'; c.fillRect(X + tx * T + 2, Yp + ty * T + 3, T * .3, T * .3); c.fillStyle = COL.stoneD; c.fillRect(X + tx * T, Yp + ty * T, T * .3, T * .3); c.fillStyle = COL.stoneL; c.fillRect(X + tx * T + T * .04, Yp + ty * T + T * .04, T * .22, T * .16); }
    c.fillStyle = a > .5 ? COL.green : COL.red; ell(c, X - T * .15, Yp - T * .32, T * .09, T * .09); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; ell(c, X - T * .17, Yp - T * .34, T * .03, T * .03); c.fill();
    // the sign: the total the dice must reach
    c.fillStyle = COL.woodD; c.fillRect(X - T * .78, Yp - T * .5, T * .06, T * .45);
    if (CFG.dice === 1) dice(c, X - T * .75, Yp - T * .78, T * (CFG.diceMin < CFG.dieFaces ? .4 : .5), winFaces(), 'win');
    else { c.fillStyle = '#fff'; rr(c, X - T * 1.2, Yp - T * 1.02, T * .9, T * .54, T * .1); c.fill(); c.strokeStyle = COL.green; c.lineWidth = Math.max(1.5, T * .06); c.stroke();
      c.fillStyle = COL.green; c.font = `800 ${Math.round(T * .36)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CFG.diceMin + '+', X - T * .75, Yp - T * .73); c.textBaseline = 'alphabetic'; } };
  drawbridge(D.Y, st.down == null ? 0 : st.down);
  if (view.b2) drawbridge(D.b2.Y2, st.down2 == null ? 0 : st.down2);
  // (2026-11-23) THE IRON BRIDGE AND THE TRAIN. The iron bridge carries the track over the river, after the main drawbridge;
  // it is down (the deck over the water) from the offer until the train has cleared it, and the game stands still meanwhile.
  // The train: three cars, two tiles each; its tail is at the gate tile's far edge at the offer (trainTail); one position a
  // tile, whole tiles when the world stands still
  const trainItems = [];
  if (D.freeze && sc.trk){ const tk = sc.trk, tt = st.tt != null ? st.tt : t;
    ironBridge(c, tk, T, st.tdown == null ? 0 : st.tdown); if (tk.fix) fixedBridge(c, tk.fix, T);
    const kinds = ['tail', 'mid', 'head'], tail = trainTail(D, tk, tt), cars = [];
    kinds.forEach((kind, k) => { const u = tail + 1 + 2 * k; if (u < -.5 || u > tk.len + 1) return; cars.push({ p: tk.at(u), kind }); });
    // (2026-11-23, the user: the trees in front of the train were drawn under it) the cars go into the depth order below, as the people
    for (const q of cars) trainItems.push({ x0: q.p.x - .85, x1: q.p.x + .85, y0: q.p.y - 1.45, y1: q.p.y + .4, base: q.p.y + .32, draw: () => trainCar(c, q.p.x * T, q.p.y * T, q.p.a, T, q.kind) }); }
  // the gate on the detour (south of where it leaves the road)
  // (2026-11-26: a detour that leaves its entrance sideways, spec.lead, has its gate on that side: the same gate turned)
  const gateAt = (gx, gy, lead) => { if (lead){ const cx = (gx + .5) * T, cy = (gy + .5) * T; c.save(); c.translate(cx, cy); c.rotate(lead > 0 ? -Math.PI / 2 : Math.PI / 2); c.translate(-cx, -cy); gateAt0(gx, gy, true); c.restore(); } else gateAt0(gx, gy, false); };
  const gateAt0 = (gx, gy, south) => { const X = gx * T, Yp = south || (D.dir || 1) > 0 ? (gy + 1) * T : (gy - .4) * T;   // on the detour's side of the road
    c.fillStyle = COL.woodD; c.fillRect(X + T * .02, Yp + T * .02, T * .1, T * .36); c.fillRect(X + T * .88, Yp + T * .02, T * .1, T * .36);
    if (!st.unlocked){ for (let i = 0; i < 6; i++){ c.fillStyle = i % 2 ? '#fff' : COL.red; c.fillRect(X + T * .06 + i * T * .147, Yp + T * .12, T * .147, T * .14); } c.strokeStyle = COL.ink; c.lineWidth = 1; c.strokeRect(X + T * .06, Yp + T * .12, T * .88, T * .14); }
    else { c.fillStyle = COL.blue; rr(c, X + T * 1.02, Yp - T * .02, T * .5, T * .36, T * .08); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(X + T * 1.17, Yp + T * .08); c.lineTo(X + T * 1.37, Yp + T * .08); c.lineTo(X + T * 1.27, Yp + T * .26); c.closePath(); c.fill();
      // it has just opened: rings spreading from the gate, so that one sees where the detour starts
      if (st.pulse != null && st.pulse < 5) for (let i = 0; i < 2; i++){ const f = ((st.pulse * 0.9 + i * .5) % 1); c.strokeStyle = 'rgba(47,111,200,' + (0.85 * (1 - f)).toFixed(3) + ')'; c.lineWidth = Math.max(2, T * .12); ell(c, X + T * .5, Yp + T * .2, T * (.5 + f * 1.6), T * (.5 + f * 1.6)); c.stroke(); } } };
  // 2026-11-13 (the user): no gate is drawn before the detour opens. A closed gate standing in the queue told after whom
  // the detour would open (its place follows from the place of the offer). The truncated version's is open from the start.
  if (st.unlocked){ gateAt(D.path[view.gateIdx][0], D.path[view.gateIdx][1], ((D.gate[view.gateKey || view.gate] || {}).spec || {}).lead); if (sc.gate2) gateAt(sc.gate2.x, sc.gate2.y); }   // (the second bridge's entrance to the detour, when there is one)
  // a flag on a road tile (tutorial: where to walk to)
  if (st.flag){ const X = (st.flag[0] + .5) * T, Yp = (st.flag[1] + .5) * T, w = Math.sin(wt * 5) * T * .03;
    c.fillStyle = 'rgba(0,0,0,.22)'; ell(c, X + T * .04, Yp + T * .2, T * .16, T * .06); c.fill();
    c.fillStyle = COL.ink; c.fillRect(X - T * .03, Yp - T * .62, T * .06, T * .82);
    c.fillStyle = COL.red; c.beginPath(); c.moveTo(X + T * .03, Yp - T * .62); c.lineTo(X + T * .46, Yp - T * .47 + w); c.lineTo(X + T * .03, Yp - T * .3); c.closePath(); c.fill(); }
  // overpasses, then the walker — under them when on the road, over when on the detour
  const pl = st.player, under = pl && pl.layer === 0 ? sc.over.filter(([x, y]) => Math.abs(pl.x - x) < .9 && Math.abs(pl.y - y) < .9) : [];
  for (const [x, y] of sc.over) if (!under.some(o => o[0] === x && o[1] === y)) overpass(c, x, y, T);
  const walkers = WTU.people(D, t, view.hideBefore).concat(view.b2 ? WTU.people2(D, t, view.hideBefore) : []);
  if (st.bus && view.bus) stopAt(c, D, view.bus.to, T);   // where it stops, until it has
  if (st.dbus && st.dbus.stop) stopSign(c, (st.dbus.stop[0] + .5) * T, (st.dbus.stop[1] + .05) * T, T);
  // behind a house the walker is drawn faint: one sees that it is behind (2026-11-13)
  const inB2 = b => b && pl.x + .5 > b.x - .1 && pl.x + .5 < b.x + 3.1 && pl.y + .45 > b.y - .25 && pl.y + .45 < b.y + 2.05;
  const behindHouse = pl && pl.layer === 0 && (inB2(D.work) || inB2(sc.homeB));
  // DEPTH (2026-11-17, the user: "treat objects whose base is lower as objects in a nearer layer"). Everything that moves
  // (people, the player, the buses) and every plant that stands in front of one of them, or in front of such a plant, is
  // drawn once, in the order of its base on the screen: the lower the base, the later. The plants are already on the
  // ground picture; only those in front of something that moves are drawn again, without their shadows (already on the
  // ground). Each person and bus is drawn exactly once, with its own shadow.
  { const top = p => p.y - (p.kind === 'tree' ? .95 : p.kind === 'pine' ? .9 : .3) * p.s, wR = p => (p.kind === 'tree' ? .75 : p.kind === 'pine' ? .6 : p.kind === 'bush' ? .5 : .25) * p.s;
    const houses = [D.work, sc.homeB].filter(Boolean).map(b => ({ x0: b.x - .1, x1: b.x + 3.1, y0: b.y - .25, y1: b.y + 2.05, base: b.y + 2 }));
    const movers = walkers.map(q => ({ x0: q.x + .2, x1: q.x + .8, y0: q.y - .1, y1: q.y + .8, base: q.y + .75,
      draw: () => person(c, (q.x + .5) * T, (q.y + .45) * T, T, { moving: q.moving, phase: q.phase, col: CROWD[q.k % CROWD.length], skin: SKIN[(q.k * 3 + (D.seed || 0)) % SKIN.length] }) }));
    // (2026-11-17, the user: the walker hidden by the bus at its stop) until one has boarded, one is drawn in front of the bus
    const waitingBus = [st.bus, st.dbus].filter(b => b && !b.riding), plBase = pl ? Math.max(pl.y + .75, ...waitingBus.map(b => b.y + .9 + .01)) : 0;
    if (pl) movers.push({ me: true, x0: pl.x + .2, x1: pl.x + .8, y0: pl.y - .1, y1: pl.y + .8, base: plBase, draw: () => { if (behindHouse) c.globalAlpha = .4; person(c, (pl.x + .5) * T, (pl.y + .45) * T, T, pl); c.globalAlpha = 1; } });
    for (const b of [st.bus, st.dbus]) if (b) movers.push({ x0: b.x - .6, x1: b.x + 1.6, y0: b.y - 1, y1: b.y + .95, base: b.y + .9, draw: () => bus(c, b, T, st.bt != null ? st.bt : wt) });   // (st.bt: the real time, so that the bus does not shake while the water runs fast)
    for (const q of trainItems) movers.push(q);
    const plants = sc.tall.map(p => ({ p, x0: p.x - wR(p), x1: p.x + wR(p), y0: top(p), y1: p.y + .15, base: p.y }))
      .filter(o => !houses.some(h => o.base < h.base && o.x1 > h.x0 && o.x0 < h.x1 && o.y1 > h.y0 && o.y0 < h.y1));   // (a plant behind a house stays in the ground picture)
    const over = (a, b) => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
    const front = movers.slice(), inR = new Set();
    for (let k = 0; k < front.length; k++){ const a = front[k];   // every plant in front of something drawn, until none is left
      for (const o of plants) if (!inR.has(o) && o.base > a.base && over(o, a)){ inR.add(o); front.push(o); } }
    let covered = false;
    const items = movers.concat([...inR].map(o => ({ base: o.base, draw: () => { const p = o.p, X = p.x * T, Yp = p.y * T; if (p.kind === 'tree') tree(c, X, Yp, p.s, p.c, T); else if (p.kind === 'pine') pine(c, X, Yp, p.s, p.c, T); else if (p.kind === 'bush') bush(c, X, Yp, p.s, p.c, T); else rock(c, X, Yp, p.s, T); } })));
    if (pl){ const me = movers.find(m => m.me); covered = [...inR].some(o => o.p.kind !== 'bush' && o.p.kind !== 'rock' && o.base > me.base && over(o, me)); }
    items.sort((a, b) => a.base - b.base);
    SHADOWS = false; for (const it of items) it.draw(); SHADOWS = true;
    // behind a tree: the walker again, faint, over it
    if (pl && covered){ c.globalAlpha = .4; person(c, (pl.x + .5) * T, (pl.y + .45) * T, T, Object.assign({}, pl, { noShadow: true })); c.globalAlpha = 1; } }
  if (pl && st.highlight){ const f = ((typeof performance !== 'undefined' ? performance.now() / 1000 : wt) * 0.9) % 1;   // the tutorial: rings around the walker, "this is you" (a hint, not the world: the wall clock)
    for (const g of [f, (f + .5) % 1]){ c.strokeStyle = 'rgba(232,180,30,' + (0.95 * (1 - g)).toFixed(3) + ')'; c.lineWidth = Math.max(2, T * .1); ell(c, (pl.x + .5) * T, (pl.y + .4) * T, T * (.45 + g * .9), T * (.45 + g * .9)); c.stroke(); } }
  for (const [x, y] of under) overpass(c, x, y, T);
  // the die of the boat at the bridge
  if (rolling) dice(c, (D.R + 1) * T, (D.Y - 1.25) * T, T * 1.1, rollingFaces(), 'roll');
  else if (shown) dice(c, (D.R + 1) * T, (D.Y - 1.25) * T, T * 1.1, shown.roll, shown.open ? 'win' : 'lose');
  if (view.b2 && !st.noBoats){ let r2 = null, s2 = null;   // the second bridge's own die
    for (const b of D.b2.boats){ if (t >= b.t - 0.7 && t < b.t) r2 = b; else if (t >= b.t && t < b.t + 1.7) s2 = b; }
    if (r2) dice(c, (D.R + 1) * T, (D.b2.Y2 - 1.25) * T, T * 1.1, rollingFaces(), 'roll');
    else if (s2) dice(c, (D.R + 1) * T, (D.b2.Y2 - 1.25) * T, T * 1.1, s2.roll, s2.open ? 'win' : 'lose'); }
  // (2026-12-02) the people who have reached work, in the office bubble (over everything on the map)
  if (!st.noBubble) officeBubble(c, D, sc.bubble, WTU.arrivedAt(D, t, view.hideBefore), T);
  // marks (lab)
  if (st.marks){ const mk = (p, col, txt) => { c.fillStyle = col; ell(c, (p[0] + .5) * T, (p[1] + .5) * T, T * .46, T * .46); c.fill(); c.fillStyle = '#fff'; c.font = `700 ${Math.round(T * .6)}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, (p[0] + .5) * T, (p[1] + .55) * T); c.textBaseline = 'alphabetic'; };
    if (st.marks.start) mk(D.path[view.startIdx], '#d35400', 'S'); }
}
// a still of a version at river time t (lab)
function snapshot(c, D, view, T, t, extra){
  const G = WTU.buildGraph(D, view), sc = prepare(D, view, G, T);
  frame(c, sc, Object.assign({ t, down: WTU.bridgeDownAt(D, t) ? 1 : 0, unlocked: !!view.spec, player: null, buoy: null }, extra || {}));
  return sc;
}
// (2026-12-02, the user: THE OFFICE BUBBLE) the people who have reached work, shown in a speech bubble pointing at the office,
// in the colours of a yard (sand, a dashed brown border, the tail dashed too). It appears with the first person and grows with
// them, up to six a row. Its side (below, above, right or left of the office) and its shift are chosen once for the day, for
// a bubble of two full rows, so that it never covers the road (at any size) and covers as little water as possible; it
// then grows from there.
// Sizes in tiles: a person reaches from 0.485 above its centre (the head) to 0.39 below (the shadow), 0.24 to each side, so
// the margins are measured from these edges and are the same on all four sides.
const BUB = { cell: .62, row: 1.0, up: .485, down: .39, half: .24, pad: .3, tail: .5, tw: .28, r: .32, per: 6 };
function bubbleSize(n){ const cols = Math.min(n, BUB.per), rows = Math.ceil(n / BUB.per);
  return { cols, rows, w: (cols - 1) * BUB.cell + 2 * BUB.half + 2 * BUB.pad, h: (rows - 1) * BUB.row + BUB.up + BUB.down + 2 * BUB.pad }; }
// the box of the bubble (tiles) for n people at a spot: { x0, y0, x1, y1, tip: [x, y], side }
// (2026-12-02, the user: with one person the tail ran over the rounded corners) the corners' radius and the tail's half
// width shrink with a small bubble, so that the tail always leaves from the straight part of its side, and the shift
// chosen for the day is cut down to what the side allows
function bubbleBox(spot, n){ const { w, h } = bubbleSize(n), [ax, ay] = spot.anchor, s = spot.side, horiz = s === 'below' || s === 'above', span = horiz ? w : h;
  const r = Math.min(BUB.r, w / 4, h / 4), tw = Math.max(.08, Math.min(BUB.tw, (span - 2 * r) / 2 - .06)), lim = Math.max(0, span / 2 - r - tw - .04), sh = Math.max(-lim, Math.min(lim, spot.shift)); let x0, y0;
  if (s === 'below'){ x0 = ax + sh - w / 2; y0 = ay + BUB.tail; }
  else if (s === 'above'){ x0 = ax + sh - w / 2; y0 = ay - BUB.tail - h; }
  else if (s === 'right'){ x0 = ax + BUB.tail; y0 = ay + sh - h / 2; }
  else { x0 = ax - BUB.tail - w; y0 = ay + sh - h / 2; }
  return { x0, y0, x1: x0 + w, y1: y0 + h, tip: [ax, ay], side: s, r, tw }; }
function bubbleSpot(D, G){
  if (!D.work || !D.water) return null;
  const b = D.work, roads = new Set(); if (G) for (const n of G.N.values()) roads.add(n.x + ',' + n.y);
  const anchors = { below: [b.x + 1.5, b.y + 2.05], above: [b.x + 1.5, b.y - .15], right: [b.x + 3.05, b.y + 1], left: [b.x - .05, b.y + 1] };
  const pref = { below: 0, above: .02, right: .04, left: .06 }, ref = bubbleSize(BUB.per * 2);
  let best = null;
  for (const side of ['below', 'above', 'right', 'left']) for (const shift of [0, -.5, .5, -1, 1, -1.5, 1.5, -2, 2]){
    const sp = { side, anchor: anchors[side], shift }, bx = bubbleBox(sp, BUB.per * 2), span = side === 'below' || side === 'above' ? ref.w : ref.h;
    // the tail must leave the box through its side, away from the corners
    if (Math.abs(shift) > span / 2 - BUB.r - BUB.tw - .1) continue;
    let wet = 0, out = 0, n = 0, roadMax = 0;
    for (let y = bx.y0 + .125; y < bx.y1; y += .25) for (let x = bx.x0 + .125; x < bx.x1; x += .25){ n++; const k = Math.floor(x) + ',' + Math.floor(y);
      if (x < 0 || y < 0 || x > D.W || y > D.H) out++; else if (D.water.has(k)) wet++; }
    // (2026-12-02, the user: "the bubble must not cover the road") the road is checked for every size the bubble takes as it
    // grows (it grows from the tail, so a small bubble sits where the big one does not), and weighs far more than water:
    // among the spots that leave the road free, the one with the least water
    for (const m of [1, 2, 3, 4, 5, 6, 9, 12]){ const bm = bubbleBox(sp, m); let rd = 0, nm = 0;
      for (let y = bm.y0 + .125; y < bm.y1; y += .25) for (let x = bm.x0 + .125; x < bm.x1; x += .25){ nm++; if (roads.has(Math.floor(x) + ',' + Math.floor(y))) rd++; }
      roadMax = Math.max(roadMax, rd / nm); }
    const score = (wet + 3 * out) / n + 20 * roadMax + pref[side] + .01 * Math.abs(shift);
    if (!best || score < best.score) best = Object.assign(sp, { score }); }
  return best; }
function officeBubble(c, D, spot, ks, T){
  if (!spot || !ks.length) return;
  const n = ks.length, bx = bubbleBox(spot, n), X0 = bx.x0 * T, Y0 = bx.y0 * T, X1 = bx.x1 * T, Y1 = bx.y1 * T, r = bx.r * T, tw = bx.tw * T;
  const [tx, ty] = [bx.tip[0] * T, bx.tip[1] * T], s = bx.side;
  // one path: the rounded box with the tail on its side, so that the dashed border runs round the tail too
  const path = () => { c.beginPath(); c.moveTo(X0 + r, Y0);
    if (s === 'below'){ c.lineTo(tx - tw, Y0); c.lineTo(tx, ty); c.lineTo(tx + tw, Y0); }
    c.lineTo(X1 - r, Y0); c.arcTo(X1, Y0, X1, Y0 + r, r);
    if (s === 'left'){ c.lineTo(X1, ty - tw); c.lineTo(tx, ty); c.lineTo(X1, ty + tw); }
    c.lineTo(X1, Y1 - r); c.arcTo(X1, Y1, X1 - r, Y1, r);
    if (s === 'above'){ c.lineTo(tx + tw, Y1); c.lineTo(tx, ty); c.lineTo(tx - tw, Y1); }
    c.lineTo(X0 + r, Y1); c.arcTo(X0, Y1, X0, Y1 - r, r);
    if (s === 'right'){ c.lineTo(X0, ty + tw); c.lineTo(tx, ty); c.lineTo(X0, ty - tw); }
    c.lineTo(X0, Y0 + r); c.arcTo(X0, Y0, X0 + r, Y0, r); c.closePath(); };
  c.save(); c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = T * .22; c.shadowOffsetY = T * .07; c.fillStyle = '#efe3c6'; path(); c.fill(); c.restore();
  c.save(); c.strokeStyle = '#8a6a3a'; c.lineWidth = Math.max(1.5, T * .08); c.lineJoin = 'round'; c.setLineDash([T * .2, T * .09]); path(); c.stroke(); c.restore();
  const cx = (X0 + X1) / 2;
  for (let i = 0; i < n; i++){ const rr = Math.floor(i / BUB.per), k = i % BUB.per, inRow = Math.min(BUB.per, n - rr * BUB.per), k0 = ks[i];
    const x = cx + (k - (inRow - 1) / 2) * BUB.cell * T, y = Y0 + (BUB.pad + BUB.up + rr * BUB.row) * T;
    person(c, x, y, T, { col: CROWD[k0 % CROWD.length], skin: SKIN[(k0 * 3 + (D.seed || 0)) % SKIN.length] }); } }
// (2026-11-26, the user: "the lab's white ghosts are hard to see, do better") one of the people in the queue, the k-th, in its
// own clothes and skin as in the game, faded (alpha): for the lab, the people who crossed before the offer
function ghostPerson(c, x, y, T, k, seed, alpha){ c.save(); c.globalAlpha = alpha == null ? .5 : alpha; person(c, x, y, T, { col: CROWD[k % CROWD.length], skin: SKIN[(k * 3 + (seed || 0)) % SKIN.length] }); c.restore(); }
return { prepare, frame, snapshot, die, dice, rollingFaces, winFaces, COL, busDraw: bus, stopAt, ghostPerson, officeBubble, bubbleSpot, bubbleBox };
})();
