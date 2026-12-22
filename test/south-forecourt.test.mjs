import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAcropolisPavingTerraces} from '../src/world/athens_acropolis_detail.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {rimDistance} from '../src/data/summit-survey.js';
import {southMargins} from '../src/world/south-forecourt.js';
import {smallerDedications,summitFixtures} from '../src/world/summit-votives.js';

const previous=globalThis.fetch;
try{
  globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
  await loadAthensTerrain();
}finally{globalThis.fetch=previous}
const ground=slopeSurface();

test('the south terrace is bare earth and feet follow the ground that is drawn',()=>{
  const acropolis=offlineMonument(()=>buildAcropolisPavingTerraces());
  const floor=buildAthensCrowds(null,{acropolis},{people:false}).walkableHeightAt;
  for(let x=-40;x<=60;x+=10)for(let z=34;z<=47;z++){
    if(rimDistance(x,z).d>-5)continue; // under the circuit wall
    assert.ok(Math.abs(floor(x,z,'wheel')-ground(x,z))<.05,'feet leave the ground at '+[x,z]);
  }
});

test('exposed rock and dry growth stand in the earth of the south terrace',()=>{
  const {rocks,oats}=southMargins(ground);
  assert.ok(rocks.length>=15&&oats.length>=40);
  for(const s of [...rocks,...oats]){
    assert.ok(s.y<=ground(s.x,s.z));
  }
});

test('the southern offerings stand clear of the exposed rock',()=>{
  const south=[...summitFixtures(),...smallerDedications()].filter(({pos})=>pos[1]>25);
  assert.equal(south.length,7);
  const {rocks}=southMargins(ground);
  for(const {pos:[x,z],halfW,halfD,radius=Math.hypot(halfW,halfD)} of south){
    for(const rock of rocks){
      assert.ok(Math.hypot(rock.x-x,rock.z-z)>radius+.8*rock.sx);
    }
  }
});
