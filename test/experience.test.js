const assert = require('node:assert'), { browserTests, tap, move, myTurn } = require('./page');
const DL = require('../study/load')();
const text = p => p.textContent('#coachText'), acts = p => p.$$eval('#coachBtns .btn', b => b.map(x => x.dataset.act));
const b64 = v => Buffer.from(v).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
// a whole game between two quick bots, each thinking on its own copy of the position as the page does
function game(seed) {
  const r = DL.mulberry32(seed), rules = { target: 20, maxTurns: 400 }, s = DL.newGame(rules), moves = [];
  while (s.winner === null) { const t = DL.newGame(rules); for (const m of moves) DL.apply(t, m); const m = DL.BOTS[s.turn ? 'tuned' : 'greedy'].move(t, r); DL.apply(s, m); moves.push(m); }
  return { moves, scores: s.scores };
}
// a game in which two dots are only just far enough apart, so that rounding their places brings them too close
function tightGame() {
  const s = DL.newGame({}), N = 4095, r = DL.mulberry32(1);
  for (;;) { const a = { x: 0.3 + r() * 0.01, y: 0.3 }, b = { x: a.x + 0.012, y: 0.3 }, q = v => Math.round(v * N) / N; if (q(b.x) - q(a.x) < 0.012 && b.x - a.x >= 0.012) return [a, b]; }
}

browserTests({
  'taking a wrong puzzle move back works after stepping through the moves': async ({ open }) => {
    const p = await open('#puzzle=1');
    const wrong = () => p.evaluate(() => { const k = __kwirn, m = k.mode(), P = DL.PINS, a = m.sv.analyse(P.fromState(m.B, k.state())).filter(x => x.mv !== m.line[0].mv && (x.mv & 63)); return P.toMove(m.B, k.state(), a[a.length - 1].mv); });
    await myTurn(p); const n = await p.evaluate(() => __kwirn.hist().length); await move(p, await wrong()); await p.waitForSelector('[data-act=retry]'); await p.waitForFunction(n => __kwirn.hist().length === n + 2, n);
    await p.click('#navPrev'); assert.notEqual(await p.evaluate(() => __kwirn.view()), null);
    await p.click('[data-act=retry]'); await myTurn(p);
    assert.deepEqual(await p.evaluate(() => [__kwirn.view(), __kwirn.hist().length]), [null, n]);
    await move(p, await wrong()); await p.waitForSelector('[data-act=retry]'); assert.deepEqual(p.errors, []);
  },
  'puzzles are numbered from 1, whatever the clock or the link says': async ({ open }) => {
    let p = await open('#puzzle', { clock: '2019-01-01T12:00:00' }); assert.match(await text(p), /^Puzzle 1\D/);
    p = await open('#puzzle=-50', { clock: '2026-12-25T12:00:00' }); assert.match(await text(p), /^Puzzle 1\D/); assert.ok(!(await acts(p)).includes('older')); assert.ok((await acts(p)).includes('newer'));
    p = await open('#puzzle', { clock: '2027-12-20T12:00:00' }); assert.match(await text(p), /^Puzzle 365\D/); // the list starts again
  },
  'a result shared from a time zone ahead opens the same puzzle, but no later one': async ({ open }) => {
    let p = await open('#puzzle=4', { clock: '2026-12-23T12:00:00' }); assert.match(await text(p), /^Puzzle 4\D/);
    p = await open('#puzzle=9', { clock: '2026-12-23T12:00:00' }); assert.match(await text(p), /^Puzzle 4\D/);
  },
  'a damaged replay link leaves the page working, online play included': async ({ open }) => {
    for (const rules of ['null', '5', '"x"', '[null]', '{"pins":[null]}']) {
      const p = await open(`#g=1.12.x.0.x.${b64(rules)}.AAAAAAAA`); await p.waitForFunction(() => __kwirn.net().avail, null, { timeout: 4000 }); assert.deepEqual(p.errors, [], rules);
    }
  },
  'every finished game makes a link that opens to the same result': async ({ open }) => {
    const p = await open(), pack = moves => p.evaluate(moves => { // give the page a finished game to pack
      const s = __kwirn.state(), h = __kwirn.hist(); Object.assign(s, DL.newGame(s.rules)); h.length = 0;
      for (const mv of moves) { const u = DL.apply(s, mv); h.push({ mv, pts: u.pts, shapes: u.tris, kills: u.kd.length }); }
      const link = __kwirn.pack(), g = link && __kwirn.unpack(link); if (!g) return link && 'damaged'; const t = DL.newGame(g.rules); for (const m of g.moves) DL.apply(t, m); return t.scores;
    }, moves);
    const [a, b] = tightGame(); assert.deepEqual(await pack([{ ...a, pair: null }, { ...b, pair: null }]), [0, 0]);
    for (let seed = 1; seed <= 25; seed++) { const g = game(seed), got = await pack(g.moves); if (got !== null) assert.deepEqual(got, g.scores, 'game ' + seed); }
  },
  'on a phone held sideways the lesson, its buttons and the whole board fit on the screen': async ({ open }) => {
    for (const [width, height] of [[844, 390], [740, 340]]) for (const go of ['#learn', '#puzzle=1', '']) {
      const p = await open(go, { viewport: { width, height } }); if (!go) { await p.locator('#playBtn').click(); await myTurn(p); }
      const box = q => p.locator(q).boundingBox();
      for (const q of ['#board', '#coach', go ? '#coachBtns' : '#actrow']) { const b = await box(q); assert.ok(b.y >= 0 && b.y + b.height <= height && b.x + b.width <= width, `${go || 'game'} ${width}x${height} ${q} ${JSON.stringify(b)}`); }
      const a = await box('#board'), c = await box('#coach'); assert.ok(c.x >= a.x + a.width, 'side by side');
    }
  }
});
