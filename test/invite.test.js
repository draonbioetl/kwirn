const assert = require('node:assert'), { browserTests, tap, myTurn } = require('./page');
const invite = async (url, rules) => (await (await fetch(url + 'api/create', { method: 'POST', body: JSON.stringify({ rules, seat: 0, name: 'Ann' }) })).json()).code;
browserTests({
  'an invite to a pin board says how it is won': async ({ open, url }) => {
    const host = await open('', { cfg: { opp: 'lan', board: 'pins', name: 'Ann' } }); await host.waitForFunction(() => __kwirn.net().avail);
    await host.click('#playBtn'); const code = await host.textContent('.lan-code b'), p = await open('#join=' + code);
    assert.equal(await p.textContent('.lan-rules'), 'WinMost points when the pins run outBoard11 pins');
  },
  'an invite on open paper names the target, and nothing in it is treated as markup': async ({ open, url }) => {
    let p = await open('#join=' + await invite(url, { target: 30, komi: 2, shapes: 'tri' })); assert.equal(await p.textContent('.lan-rules'), 'WinFirst to 30 (+2 for second)ShapesTriangles only');
    p = await open('#join=' + await invite(url, { target: '<i id="x">1</i>', komi: '<i id="x">1</i>' })); assert.equal(await p.textContent('.lan-rules'), 'WinFirst to 20ShapesAny closed loop');
    assert.equal(await p.locator('#x').count(), 0);
  },
  'an opponent saved by another version falls back to Juno': async ({ open }) => {
    const p = await open('', { cfg: { opp: 'someone', target: 30 } }); await p.waitForFunction(() => __kwirn.net().avail);
    assert.equal(await p.textContent('#playBtn'), 'Play Juno'); await p.click('#playBtn'); await myTurn(p); await tap(p, { x: 0.4, y: 0.4 }); await p.waitForFunction(() => __kwirn.hist().length === 2); assert.deepEqual(p.errors, []);
  }
});
