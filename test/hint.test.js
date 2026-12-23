const assert = require('node:assert'), { browserTests, tap, myTurn } = require('./page');
browserTests({
  'taking a move back while a hint is on its way leaves the hint button working': async ({ open }) => {
    const p = await open('', { cfg: { opp: 'pip' } });
    await p.click('#playBtn'); await myTurn(p); await tap(p, { x: 0.3, y: 0.3 }); await myTurn(p);
    await p.click('#hintBtn'); await p.click('#undoBtn'); await myTurn(p);
    assert.equal(await p.isDisabled('#hintBtn'), false);
    assert.deepEqual(p.errors, []);
  }
});
