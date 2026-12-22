// Daily puzzles. Every puzzle is a pin-board position where the side to move is level or behind and, at each of its
// turns, exactly one legal move still wins against best play. The exact solver in the page decides that.
//   node study/puzzles.js make SEED SECONDS >> bank.jsonl   find new ones
//   node study/puzzles.js build bank.jsonl                  pick a year and write it into kwirn.html
//   node study/puzzles.js check                             prove every puzzle in kwirn.html again
const fs = require('fs'), path = require('path'), DL = require('./load')(), P = DL.PINS, PAGE = path.join(__dirname, '..', 'kwirn.html');
const count = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; };
const free = (B, sv, p) => count(B.full & ~(p.me | p.op) & ~sv.covered(p));

function make(seed, secs) {
  const r = DL.mulberry32(seed * 104729), t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) {
    const pins = P.scatter(9 + (r() * 3 | 0), r), B = P.board(pins), sv = P.solver(B, { bits: 14 }), leave = r() < 0.45 ? 3 : 5, noise = 0.25 + r() * 0.5;
    let p = P.start(), t = 0; const moves = [], sc = [0, 0];
    while (free(B, sv, p) > leave) { // a plausible game so far: mostly greedy, partly random
      const ms = sv.moves(p); let m = ms[r() * ms.length | 0];
      if (r() >= noise) { let b = -1; for (const x of ms) { const v = sv.points(p, x) + r() * 0.9; if (v > b) { b = v; m = x; } } }
      sc[t] += sv.points(p, m); p = sv.play(p, m); moves.push(m); t ^= 1;
    }
    if (free(B, sv, p) !== leave || sc[t] > sc[1 - t]) continue;
    const L = P.onlyLine(sv, p, sc[t] - sc[1 - t]);
    if (!L || L.length < 2 || L[0].legal < 10 || L.some(x => x.legal < 3)) continue;
    console.log(JSON.stringify({ s: P.writePuzzle(pins, moves), n: L.map(x => x.legal), trap: L.map(x => +(x.pts < x.topPts)) }));
  }
}
// harder = more turns to find, more moves to choose from, and turns where the best-scoring move is a mistake
const hardness = z => z.n.length * 3 + z.trap.reduce((a, b) => a + b, 0) * 2.5 + Math.log2(z.n.reduce((a, b) => a * b, 1)) / 2;
function build(file) {
  const seen = new Set(), all = fs.readFileSync(file, 'utf8').trim().split('\n').map(x => JSON.parse(x)).filter(z => !seen.has(z.s) && seen.add(z.s));
  const weeks = 52, need = weeks * 7; if (all.length < need) throw new Error(`need ${need} puzzles, have ${all.length}`);
  all.sort((a, b) => hardness(a) - hardness(b));
  const pick = Array.from({ length: need }, (_, i) => all[Math.floor(i * all.length / need)]), r = DL.mulberry32(2026), out = [];
  const days = Array.from({ length: 7 }, (_, d) => pick.slice(d * weeks, (d + 1) * weeks)); // Monday gets the easiest seventh
  for (const d of days) for (let i = d.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  for (let w = 0; w < weeks; w++) for (const d of days) out.push(d[w].s);
  const html = fs.readFileSync(PAGE, 'utf8'); fs.writeFileSync(PAGE, html.replace(/const PUZZLES = \[[^\]]*\];/, () => 'const PUZZLES = ' + JSON.stringify(out) + ';'));
  console.log(out.length, 'puzzles written; mean difficulty Monday to Sunday', days.map(d => (d.reduce((a, z) => a + hardness(z), 0) / weeks).toFixed(1)).join(' '));
}
function read() { return JSON.parse(fs.readFileSync(PAGE, 'utf8').match(/const PUZZLES = (\[[^\]]*\]);/)[1]); }
// Replays the position on the full engine, then walks the solution, trying every legal move at each turn.
function check(str) {
  const z = P.readPuzzle(str), B = P.board(z.pins), sv = P.solver(B, { bits: 14 }), s = DL.newGame({ pins: z.pins, target: 999, maxTurns: 400 });
  const go = mv => { const m = P.toMove(B, s, mv); if (!DL.isLegal(s, m)) throw new Error('illegal move in ' + str); DL.apply(s, m); };
  z.moves.forEach(go);
  const me = s.turn, lead = () => s.scores[me] - s.scores[1 - me]; if (lead() > 0) throw new Error('already ahead');
  const L = P.onlyLine(sv, P.fromState(B, s), lead()); if (!L || L.length < 2) throw new Error('not a puzzle: ' + str);
  for (const st of L) {
    const wins = sv.analyse(P.fromState(B, s)).filter(x => lead() + x.v > 0); if (wins.length !== 1 || wins[0].mv !== st.mv) throw new Error('more than one way to win: ' + str);
    go(st.mv); if (st.reply !== undefined) go(st.reply);
  }
  if (s.winner !== me) throw new Error('the solution does not win: ' + str);
  return L.length;
}
module.exports = { read, check };
if (require.main === module) {
  const [, , cmd, a, b] = process.argv;
  if (cmd === 'make') make(+a, +b); else if (cmd === 'build') build(a);
  else if (cmd === 'check') { const n = read().map(check); console.log(n.length, 'puzzles proved,', n.filter(x => x > 2).length, 'with three turns to find'); } else console.log('make | build | check');
}
