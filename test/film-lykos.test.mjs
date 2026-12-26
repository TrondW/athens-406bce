// The camera of a film that goes along with Lykos (src/game/film-lykos.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {FilmLykos,way} from '../src/game/film-lykos.js';

const beside=(path,at,gone,dt=1/30,eye=null)=>{const me=Object.assign(Object.create(FilmLykos.prototype),{hero:{motion:at},way:way(path),gone,eye});return {me,put:(...p)=>{me.beside(dt,...p);return p}}};

test('right, up and ahead of him are meant as he goes, whichever way that is',()=>{
  // North is -z: to his right is east.
  let {put}=beside([[0,0],[0,-20]],{x:0,y:5,z:-6},6);let [p]=put([2,1.5,3]);assert.deepEqual(p.map(v=>+v.toFixed(3)),[2,6.5,-9]);
  ({put}=beside([[0,0],[20,0]],{x:6,y:0,z:0},6));[p]=put([2,1,3]);assert.deepEqual(p.map(v=>+v.toFixed(3)),[9,1,2]);
});
test('a step under his feet and a bend of the way reach the camera softly, and it gets there',()=>{
  const at={x:0,y:0,z:0},{me,put}=beside([[0,0],[0,-10],[10,-10]],at,2),up=[],side=[];put([0,1,0]);at.y=.18;
  for(let i=0;i<90;i++){me.gone=2+i*.05;const [p]=put([0,1,1]);up.push(p[1]);side.push(p[0])}
  for(const l of [up,side])for(let i=1;i<l.length;i++)assert.ok(Math.abs(l[i]-l[i-1])<.03,`a jump of ${(l[i]-l[i-1]).toFixed(3)} at ${i}`);
  for(let i=0;i<200;i++){me.gone=14;put([0,1,1])}const [end]=put([0,1,1]);assert.ok(Math.abs(end[1]-1.18)<.001&&end[0]>.999);
});
