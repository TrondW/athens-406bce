// The picture is smoothed over time. Whoever sets the clock must not make it start afresh while the day merely goes on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isLeap} from '../src/core/gl-engine.js';

test('the day going on keeps the picture, a leap to another hour does not', () => {
  const story = readFileSync(new URL('../src/game/story-mode.js', import.meta.url), 'utf8'), pace = +story.match(/^const pace=1\/(\d+);/m)[1];
  const step = 4 / pace;   // hours of the day that the story lets pass at once
  assert.ok(step > 0 && step < .1);
  for (const hour of [0, 6.5, 12, 23.995]) {
    assert.ok(!isLeap(hour, (hour + step) % 24), `at ${hour} the clock starts the picture afresh`);
    assert.ok(!isLeap(hour, hour));
    assert.ok(isLeap(hour, (hour + 1) % 24));
    assert.ok(isLeap(hour, (hour + 23) % 24));
  }
});
