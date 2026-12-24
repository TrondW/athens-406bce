import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan } from '../src/arch/parthenon.js';
import { gableField } from '../src/arch/temple.js';
import { readCast } from '../src/sculpt/gallery.js';
import { westernGods } from '../src/sculpt/gable-west.js';

const field = gableField(plan);

test('the contest for Attica: every statue stands on the shelf, clear of wall and cornice, and fills the stretch it clears', () => {
  for (const [name, x, from, to] of westernGods) {
    const b = readFileSync(new URL('../assets/sculpture/' + name + '.bin', import.meta.url));
    const p = readCast(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))[0].geometry.attributes.position;
    let floor = Infinity, rear = Infinity, toe = 0, out = 0, room = Infinity, lo = Infinity, hi = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + x, y = p.getY(i), z = p.getZ(i);
      floor = Math.min(floor, y); rear = Math.min(rear, z); out = Math.max(out, z);
      if (y < 0.045) toe = Math.max(toe, z);
      room = Math.min(room, (field.half - Math.abs(u)) * field.slope - y);
      lo = Math.min(lo, u); hi = Math.max(hi, u);
    }
    assert.ok(Math.abs(floor) < 0.03, name + ' floor ' + floor);
    assert.ok(rear >= 0.03, name + ' behind the blue field ' + rear);
    assert.ok(toe <= field.depth - 0.015, name + ' beyond the shelf ' + toe);
    assert.ok(out <= field.depth + 0.16, name + ' leans out ' + out);
    assert.ok(room >= 0.03, name + ' at the cornice ' + room);
    assert.ok(from >= lo - 0.3 && to <= hi + 0.3, name + ' clears more than it fills ' + [lo, hi, from, to]);
  }
});
