// node --test test/
const test = require('node:test'), assert = require('node:assert');
const DL = require('../study/load')(), P = DL.PINS;

// every legal move on a pin board according to the full engine
function legal(s) {
  const out = [], n = s.dots.length, t = s.turn;
  for (const q of s.rules.pins) {
    const X = P.xy(q); if (!DL.canPlace(s, X)) continue;
    s.dots.push({ ...X, owner: t, dead: false }); s.adj.push(new Set());
    const lp = DL.legalPairs(s, t, -1); s.dots.pop(); s.adj.pop();
    if (!lp.length) out.push({ ...X, pair: null }); for (const l of lp) out.push({ ...X, pair: [l.i, l.j] });
  }
  return out;
}
function minimax(s) {
  if (s.winner !== null) return 0;
  let best = -99; const t = s.turn;
  for (const m of legal(s)) { const was = s.scores[t], u = DL.apply(s, m), v = s.scores[t] - was - minimax(s); DL.undo(s, u); if (v > best) best = v; }
  return best;
}

test('the solver agrees with plain minimax on the real engine', () => {
  const r = DL.mulberry32(42); let moves = 0, nets = 0;
  for (let g = 0; g < 40; g++) {
    const small = P.scatter(5 + g % 2, r), sv = P.solver(P.board(small), { bits: 14 });
    assert.equal(sv.value(P.start()), minimax(DL.newGame({ pins: small, target: 999 })));
  }
  for (let g = 0; g < 400; g++) {
    const pins = P.scatter(9 + g % 3, r), B = P.board(pins), sv = P.solver(B, { bits: 14 }), s = DL.newGame({ pins, target: 999 });
    while (s.winner === null && pins.filter(q => DL.canPlace(s, P.xy(q))).length > 3) nets += DL.apply(s, DL.BOTS[r() < 0.5 ? 'tuned' : 'random'].move(s, r)).kd.length ? 1 : 0;
    if (s.winner !== null) continue;
    const list = sv.analyse(P.fromState(B, s)); assert.equal(list.length, legal(s).length);
    for (const x of list) {
      const m = P.toMove(B, s, x.mv), t = s.turn, was = s.scores[t]; assert.ok(DL.isLegal(s, m));
      const u = DL.apply(s, m), v = s.scores[t] - was - minimax(s); DL.undo(s, u); assert.equal(v, x.v); moves++;
    }
  }
  assert.ok(moves > 1000 && nets > 5, `${moves} moves, ${nets} nets`);
});

test('undo restores the position exactly', () => {
  const snap = s => JSON.stringify([s.dots, s.edges, s.scores, s.turn, s.winner, s.lp, s.tris, s.adj.map(a => [...a].sort())]);
  for (let g = 0; g < 4; g++) {
    const r = DL.mulberry32(g), s = DL.newGame(g % 2 ? { pins: P.scatter(11, r) } : { maxTurns: 60 }), us = [], sn = [];
    while (s.winner === null) { sn.push(snap(s)); us.push(DL.apply(s, DL.BOTS.greedy.move(s, r))); }
    while (us.length) { DL.undo(s, us.pop()); assert.equal(snap(s), sn.pop()); }
  }
});

function seal(rules) { // four corner dots joined up: the whole sheet in five turns
  const s = DL.newGame(rules), c = [[0, 0], [1, 0], [1, 1], [0, 1]], r = DL.mulberry32(3);
  for (let t = 0; t < 4; t++) {
    const mine = DL.dotsOf(s, 0), m = { x: c[t][0], y: c[t][1], pair: t ? [mine[mine.length - 1], s.dots.length] : null };
    assert.ok(DL.isLegal(s, m)); DL.apply(s, m); DL.apply(s, DL.BOTS.tuned.move(s, r));
  }
  const mine = DL.dotsOf(s, 0); return [s, { x: 0.02, y: 0.5, pair: [mine[0], mine[3]] }];
}
test('fencing off the whole sheet ends the game instead of hanging it', () => {
  const [s, m] = seal({}); assert.ok(DL.isLegal(s, m));
  const u = DL.apply(s, m); assert.equal(s.winner, 'draw'); assert.equal(s.full, true);
  DL.undo(s, u); assert.equal(s.winner, null); assert.equal(s.full, false);
});
test('the optional loop limit forbids it', () => { const [s, m] = seal({ maxLoop: 0.25 }); assert.equal(DL.isLegal(s, m), false); });
