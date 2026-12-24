import test from 'node:test';import assert from 'node:assert/strict';
import {actions,cleanKeys,rebind,translation,buttons,hands} from '../src/game/hero-controls.js';
const none=cleanKeys(null);
test('no two actions begin with the same key or button',()=>{for(const k of ['key','pad']){const v=actions.map(a=>a[k]).filter(x=>x!==null);assert.equal(new Set(v).size,v.length)}});
test('a taken key changes places, and both still work',()=>{
  const k=rebind(none,'key','jump','KeyE'),m=translation(k);assert.deepEqual(k.key,{jump:'KeyE',act:'Space'});assert.equal(m.get('KeyE'),'Space');assert.equal(m.get('Space'),'KeyE');
});
test('M opens the map as well, unless it was given to something else',()=>{
  assert.equal(translation(none).get('KeyM'),'KeyN');assert.equal(translation(rebind(none,'key','jump','KeyM')).get('KeyM'),'Space');
  assert.equal(translation(cleanKeys({key:hands.right,pad:{}})).get('KeyM'),'KeyC');
});
test('a free key takes over and the old one falls silent',()=>{const m=translation(rebind(none,'key','jump','KeyB'));assert.equal(m.get('KeyB'),'Space');assert.equal(m.get('Space'),null)});
test('putting a key back leaves nothing changed',()=>{assert.deepEqual(rebind(rebind(none,'key','jump','KeyB'),'key','jump','Space'),none)});
test('keys that menus need cannot be taken',()=>{for(const k of ['Escape','Tab','Enter','ArrowUp','F2'])assert.equal(rebind(none,'key','jump',k),null)});
test('gamepad buttons change places too',()=>{const b=buttons(rebind(none,'pad','jump',1));assert.equal(b.jump,1);assert.equal(b.crouch,0)});
test('anything unreadable falls back to the original keys',()=>{
  for(const raw of [null,5,'x',[],{key:5},{key:{jump:7,nobody:'KeyB'}},{key:{jump:'KeyB',crouch:'KeyB'}},{pad:{jump:99}}])assert.deepEqual(cleanKeys(raw),none);
});
