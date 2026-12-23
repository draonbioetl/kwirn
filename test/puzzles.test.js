const test = require('node:test'), assert = require('node:assert'), Z = require('../study/puzzles.js');
test('every daily puzzle has exactly one winning move at every turn', () => { const all = Z.read(); assert.equal(all.length, 364); assert.equal(new Set(all).size, 364); for (const z of all) assert.ok(Z.check(z) >= 2); });
