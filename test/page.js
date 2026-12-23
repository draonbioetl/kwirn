// Opens the real page, served by the real server, in a real browser. Needs Playwright (npm i playwright), which the
// game itself doesn't: without it the browser tests are skipped. BROWSER=firefox or webkit picks another browser.
const { spawn } = require('node:child_process'), net = require('node:net'), path = require('node:path'), test = require('node:test');
let pw = null; try { pw = require('playwright'); } catch (e) { }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
function browserTests(list) {
  test('in the browser', { skip: pw ? false : 'Playwright is not installed' }, async t => {
    const port = await freePort(), srv = spawn('python3', [path.join(__dirname, '..', 'kwirn_server.py')], { env: { ...process.env, PORT: port, KEEPALIVE: '0' }, stdio: 'ignore' });
    const url = `http://localhost:${port}/`, browser = await pw[process.env.BROWSER || 'chromium'].launch();
    try {
      for (let i = 0; i < 100; i++) { try { await fetch(url + 'api/hello'); break; } catch (e) { await sleep(50); } }
      for (const [name, fn] of Object.entries(list)) await t.test(name, async () => {
        const open = async (hash = '', { cfg, clock, ...o } = {}) => { // a new visitor, with nothing saved unless cfg says so
          const c = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...o }), p = await c.newPage(); p.errors = [];
          p.on('pageerror', e => { if (!/audio device/.test(e.message)) p.errors.push(e.message); });
          if (clock) await p.clock.setFixedTime(new Date(clock));
          if (cfg) await p.addInitScript(v => { if (!localStorage['kwirn.cfg']) localStorage['kwirn.cfg'] = v; }, JSON.stringify(cfg));
          await p.goto(url + hash); return p;
        };
        try { await fn({ open, url }); } finally { for (const c of browser.contexts()) await c.close(); }
      });
    } finally { await browser.close(); srv.kill(); }
  });
}
// click the paper at x, y (0 to 1)
async function tap(p, q) { const b = await p.locator('#cv').boundingBox(), at = v => 0.045 + v * 0.91; await p.mouse.click(b.x + at(q.x) * b.width, b.y + at(q.y) * b.height); }
async function move(p, m) { // place the dot, then click the two dots to join
  const ends = await p.evaluate(m => { const d = __kwirn.state().dots; return m.pair && m.pair.map(i => i === d.length ? { x: m.x, y: m.y } : { x: d[i].x, y: d[i].y }); }, m);
  await tap(p, m); if (ends) { await tap(p, ends[0]); await tap(p, ends[1]); }
}
const myTurn = p => p.waitForFunction(() => __kwirn.phase() === 'place');
module.exports = { browserTests, tap, move, myTurn };
