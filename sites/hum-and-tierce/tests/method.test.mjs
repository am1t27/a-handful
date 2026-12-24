// node sites/hum-and-tierce/tests/method.test.mjs
import assert from 'node:assert/strict';
import { METHOD, ROUNDS } from '../src/ringing.ts';
const s = METHOD.map((r) => r.join(''));
assert.equal(METHOD.length, 61, 'sixty changes'); assert.equal(s[60], '123456', 'comes home');
assert.equal(new Set(s.slice(0, 60)).size, 60, 'no row repeats');
for (let i = 1; i <= 60; i++) { assert.deepEqual([...METHOD[i]].sort(), [...ROUNDS]); for (const b of ROUNDS) assert(Math.abs(METHOD[i].indexOf(b) - METHOD[i - 1].indexOf(b)) <= 1, 'one place at most'); }
const hunt = [0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0];
for (let i = 0; i < 60; i++) assert.equal(METHOD[i].indexOf(1), hunt[i % 12], 'treble plain hunts');
assert.deepEqual([12, 24, 36, 48].map((i) => s[i]), ['135264', '156342', '164523', '142635'], 'lead heads');
assert.equal(s[1], '214365'); assert.equal(s[2], '241635');
console.log('Plain Bob Minor ok, lead heads', [12, 24, 36, 48, 60].map((i) => s[i]).join(' '));
