import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Object3D} from 'three';
import {AthensCityStreamer as CityStreamer} from '../src/streaming/city_streamer.js';

test('a house keeps its old form until the new one can be drawn (B276)',()=>{
  const s=Object.create(CityStreamer.prototype),mesh=v=>{const o=new Object3D();o.visible=v;return o};
  const full=[mesh(true)],lod=[mesh(true)],cell={full,lod};
  s._swapping=new Map([[cell,{shown:full,left:lod}]]);
  full[0].layers.mask=0;s.settleSwaps();
  assert.ok(lod[0].visible,'the simple house left before the walls were there');
  full[0].layers.mask=1;s.settleSwaps();
  assert.ok(!lod[0].visible&&full[0].visible&&!s._swapping.size);
});
