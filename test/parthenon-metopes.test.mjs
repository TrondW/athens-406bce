import test from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,Matrix4,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {parthenonBands} from '../pipeline/parthenon-bands.mjs';
import {templeDistance} from '../src/arch/temple-distance.js';
import {peripteralTemple} from '../src/arch/temple.js';
import {parthenon,plan} from '../src/arch/parthenon.js';

const overlay=parthenonBands();
const strips=overlay.getObjectByName('Parthenon:stone-reliefs');
const stone=strips.children.filter(o=>o.name.startsWith('Parthenon:relief-'));
const walls=Object.fromEntries(stone.map(o=>[o.userData.wall,o.userData.panels]));
const list=(wall,subject)=>walls[wall].filter(p=>p.subject===subject).map(p=>p.n);

test('the metopes run from the viewer’s left across each elevation',()=>{
  assert.equal(stone.length,4);
  for(const [side,panels] of Object.entries(walls)){
    assert.equal(panels.length,['east','west'].includes(side)?14:32);
    assert.ok(panels[0].along<0 && panels.at(-1).along>0);
    assert.ok(panels.every((p,i)=>p.n===i+1 && (!i||p.along>panels[i-1].along)));
  }
  assert.deepEqual(list('east','chariot'),[5,7,10,14]);
  assert.deepEqual(list('east','trio'),[4,11]);
  assert.deepEqual(list('west','amazon'),[1,3,5,7,8,9,11,13]);
  assert.deepEqual(list('south','hall'),[13,14,15,16,17,18,19,20,21]);
  assert.equal(list('south','centaur').length,23);
  assert.deepEqual(list('north','chariot'),[1]);
  assert.deepEqual(list('north','selene'),[29]);
  assert.deepEqual(list('north','assembly'),[30,31,32]);
  assert.equal(walls.east[13].parts,6,'Helios, four horses and a rail');
  assert.equal(walls.west[0].parts,2,'first mounted arrival');
});

test('every cast fits its actual backing, including the narrower end bays',()=>{
  const planes=overlay.children.find(o=>o.count===92 && o.material.name==='madder');
  assert.ok(planes);
  planes.geometry.computeBoundingBox();
  const box=planes.geometry.boundingBox.max;
  const q=new Vector3(),frame=new Matrix4();
  let triangles=0;
  for(const strip of strips.children){
    const {position,normal}=strip.geometry.attributes;
    const {axis,face}=strip.userData;
    const normalSign=Math.sign(face),along=axis==='z'?'x':'z';
    const fields=[];
    for(let j=0;j<planes.count;j++){
      planes.getMatrixAt(j,frame);
      const center=new Vector3().setFromMatrixPosition(frame);
      if(Math.abs(center[axis]-face)>.02)continue;
      fields.push({center,half:new Vector3().setFromMatrixScale(frame).x*box.x,min:Infinity,max:-Infinity});
    }
    assert.equal(fields.length,strip.userData.panels.length);
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      q.fromBufferAttribute(position,i);
      const field=fields.find(({center,half})=>Math.abs(q[along]-center[along])<=half+.0001);
      assert.ok(field,strip.name+' must clear the triglyphs');
      assert.ok(Math.abs(q.y-field.center.y)<box.y,'clear the crown and architrave');
      const depth=(q[axis]-field.center[axis])*normalSign-box.z;
      assert.ok(depth>-.035 && depth<.264);
      field.min=Math.min(field.min,depth);
      field.max=Math.max(field.max,depth);
    }
    if(stone.includes(strip))for(const f of fields){
      assert.ok(f.min<0 && f.max>.075,'relief anchors to the wall and projects out');
    }
    triangles+=strip.geometry.index.count/3;
  }
  assert.ok(triangles<235000);
});

test('metal fittings are batched and disappear with their own elevation',()=>{
  assert.equal(strips.children.length,6);
  const metal=strips.children.filter(o=>o.material.name==='bronze');
  assert.deepEqual(metal.map(o=>o.userData.wall).sort(),['east','north']);
  const see=templeDistance(name=>overlay.getObjectByName('Parthenon:'+name),plan);
  for(const [x,z,wall] of [[0,50,'east'],[0,-50,'west'],[26,0,'north'],[-26,0,'south']]){
    see(x,1.65,z,850);
    for(const strip of strips.children)assert.equal(strip.visible,strip.userData.wall===wall);
  }
});

test('all 472 painted blocks seat into the stone, including all four corner returns',()=>{
  const temple=peripteralTemple({...parthenon,plan,stylobateDepth:parthenon.W-2*plan.ax});
  const marble=temple.mb.marble.geometry();
  // Restrict ray intersections to the entablature, retaining the actual
  // cut faces at each corner and the raked underside of the cornice.
  const kept=[],p=marble.attributes.position,ix=marble.index.array;
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    const ya=p.getY(a),yb=p.getY(b),yc=p.getY(c);
    if(Math.max(ya,yb,yc)>11 && Math.min(ya,yb,yc)<13.7)kept.push(a,b,c);
  }
  marble.setIndex(kept);
  const backing=new Mesh(marble,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(),m=new Matrix4(),counts={};
  for(const layer of overlay.children.filter(o=>o.isInstancedMesh && ['blue','madder'].includes(o.material.name))){
    layer.geometry.computeBoundingBox();
    const b=layer.geometry.boundingBox;
    const field=layer.material.name==='madder',under=b.max.z>.1;
    const part=field?'metope':under?'mutule':b.max.y>.5?'triglyph':'regula';
    const [min,max]={metope:[.018,.058],mutule:[.009,.030],triglyph:[.0049,.0051],regula:[.0059,.0061]}[part];
    counts[part]=(counts[part]??0)+layer.count;
    for(let i=0;i<layer.count;i++){
      layer.getMatrixAt(i,m);
      const outer=(under?new Vector3(0,b.min.y-.12,0):new Vector3(0,0,b.max.z+.12)).applyMatrix4(m);
      const inner=(under?new Vector3(0,b.max.y,0):new Vector3(0,0,b.min.z)).applyMatrix4(m);
      ray.set(outer,inner.clone().sub(outer).normalize());
      const hit=ray.intersectObject(backing)[0];
      assert.ok(hit,part+' '+i+' requires marble support');
      const depth=outer.distanceTo(inner)-hit.distance;
      assert.ok(depth>=min && depth<=max,part+' '+i+' entered stone by '+depth+' m');
    }
  }
  assert.deepEqual(counts,{metope:92,mutule:188,triglyph:96,regula:96});
});
