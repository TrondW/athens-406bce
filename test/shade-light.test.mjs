import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {PORCHES,createPorchLight,porches} from '../src/core/porch-light.js';
import {MONUMENTS_406BCE as M} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {plan as parthenon} from '../src/arch/parthenon.js';
import {agoraStoa} from '../src/arch/agora-stoa.js';
import {firePlaces} from '../src/world/watch-fires.js';

const level=()=>50,list=porches(level);
const inside=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,u=p.c*dx-p.s*dz,v=p.s*dx+p.c*dz;return u>p.along[0]&&u<p.along[1]&&v>p.wall&&v<p.front};
const place=(m,u,v)=>{const a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a);return [m.enu[0]+c*u+s*v,m.enu[1]-s*u+c*v]};

test('each covered walk has its box, and the open square has none',()=>{
  const {ax,cw,az,z1}=parthenon;
  for(const [m,u,v] of [[M.parthenon,(ax+cw/2)/2,3],[M.parthenon,-(ax+cw/2)/2,-20],[M.parthenon,0,(az+z1)/2],[M.parthenon,2,-(az+z1)/2],
    [M.stoa_zeus,0,0],[M.stoa_zeus,-16,9],[M.stoa_zeus,16,9],[M.stoa_poikile,5,0],[M.royal_stoa,0,0],[M.south_stoa_i,10,4],[M.propylaea,0,4],[M.propylaea,0,-9.5]])
    assert.ok(list.some(p=>inside(p,...place(m,u,v))),m.name+' '+u+' '+v);
  for(const [m,u,v] of [[M.parthenon,22,0],[M.parthenon,0,0],[M.stoa_zeus,0,9],[M.stoa_poikile,0,12],[M.south_stoa_i,0,-5]])
    assert.ok(!list.some(p=>inside(p,...place(m,u,v))),m.name+' '+u+' '+v);
});

test('columns, beam and wall of a box stand in order, with a column at its phase',()=>{
  for(const p of list){
    assert.ok(p.wall<p.axis&&p.axis<p.front&&p.along[0]<p.along[1]&&p.soffit<p.ceiling&&p.r*2<p.pitch,JSON.stringify(p));
    assert.ok([p.y,p.c,p.s].every(Number.isFinite));
  }
  const row=list.find(p=>p.x===M.stoa_poikile.enu[0]),xs=agoraStoa(M.stoa_poikile).columns.map(c=>c[0]);
  for(const x of xs)assert.ok(Math.abs(((x-row.phase)/row.pitch)%1)%.999<.01);
});

test('the nearest boxes are kept, the last fades out, and the sun map follows the lamp',()=>{
  const light=createPorchLight((x,z)=>50+x*.01),root=new T.Vector3(512,0,0),camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight();
  camera.position.set(-385+512,52,-480);light.update(camera,root,sun);
  const u=light.uniforms,n=u.plCount.value;
  assert.ok(n>3&&n<=PORCHES);
  assert.equal(u.plMore.value[0].w,1);
  assert.equal(u.plShadow.value,sun.shadow.matrix);
  // The known piece of ground is centred on the visitor and holds true heights.
  const at=u.plCorner.value;assert.ok(Math.abs(at.x+36+385)<=3&&Math.abs(at.y+36+480)<=3);
  assert.ok(Math.abs(u.plGround.value[0].y-(50+(at.x+6)*.01))<1e-9);
  camera.position.set(3000,52,3000);light.update(camera,root,sun);assert.equal(u.plCount.value,0);
});

test('the fires of the square stand outside the halls, the lamp stands inside them',()=>{
  const {fires,lamps}=firePlaces(level);
  for(const f of fires)assert.ok(!list.some(p=>inside(p,f.x,f.z)));
  for(const l of lamps){assert.ok(list.some(p=>inside(p,l.x,l.z)));assert.ok(l.deep>.5)}
});
