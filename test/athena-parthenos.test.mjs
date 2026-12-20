import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,DoubleSide,Mesh,Ray,Raycaster,Triangle,Vector3} from 'three';
import {shoulderLocks} from '../src/arch/athena-hair.js';
import {lowerLeftArm} from '../src/arch/athena-pose.js';
import {fitVictory} from '../src/arch/athena-victory.js';
import {drapedCast,readCast,templeCast} from '../src/arch/parthenon-cast.js';
import {readFigures} from '../src/arch/parthenon-relief.js';

const data=readFileSync(new URL('../src/data/parthenon-cast.bin',import.meta.url));
const cast=readCast(data),mesh=new Mesh(cast);
const {position:p,finish}=cast.attributes;
mesh.material.side=DoubleSide;
function slice(x,y){
  const ray=new Raycaster(new Vector3(x,y,3),new Vector3(0,0,-1));
  return ray.intersectObject(mesh).map(hit=>({
    z:hit.point.z,ivory:finish.getX(hit.face.a),front:hit.face.normal.z>0
  }));
}

test('the ivory Medusa has a raised face and a solid seat in the gilt chest',()=>{
  const [nose,base,garment,reverse]=slice(.15,6.93);
  assert.equal(nose.ivory,1);
  assert.equal(base.ivory,1);
  assert.equal(garment.ivory,0);
  assert.equal(reverse.ivory,1);
  assert.ok(nose.front&&base.front&&garment.front&&!reverse.front);
  assert.ok(base.z>garment.z&&garment.z>reverse.z);
  for(const x of [.083,.235]){
    const [cheek]=slice(x,6.9);
    assert.equal(cheek.ivory,1);
    assert.ok(nose.z>cheek.z+.035);
  }
  const [jaw]=slice(.15,6.76);
  assert.equal(jaw.ivory,1);
  assert.ok(jaw.z>garment.z);
});

test('the lowered left hand clears the mantle and the right still bears Nike',()=>{
  const [oldGrip]=slice(.693,6.11);
  assert.ok(oldGrip.front&&oldGrip.ivory===0&&oldGrip.z<1.15);
  const [palm,inside]=slice(2.319,4.61);
  assert.ok(palm.front&&!inside.front&&palm.z-inside.z>.37);
  assert.ok(palm.ivory===1&&inside.ivory===1);
  // Probe the back of the arm too. Its contact with the mantle belongs
  // under the sleeve, well above the fold at 5.425 m.
  for(const [x,y] of [[2.045,5.223],[1.97,5.263],[1.917,5.324],[1.846,5.425],[1.695,5.65]]){
    const [front,back,cloth]=slice(x,y);
    assert.ok(front.front&&!back.front&&cloth.front);
    assert.ok(front.ivory===1&&back.ivory===1&&cloth.ivory===0);
    assert.ok(front.z-back.z>.18&&back.z-cloth.z>.07);
  }
  // The original Victory, bearing arm and pendants are separate pieces
  // in the packed scan. Releasing the left arm must preserve them all.
  const posed=lowerLeftArm(drapedCast(data));
  let count=0;
  for(let i=0;i<data.readUInt32LE(4);i++){
    const off=12+i*8;
    if(data.readInt16LE(off)>-5400||data.readInt16LE(off+2)<15000)continue;
    count++;
    for(let j=0;j<3;j++)assert.equal(posed.position[i*3+j],Math.fround(data.readInt16LE(off+j*2)/3000));
    assert.equal(posed.finish[2*i],Math.fround(data[off+6]/255));
    assert.equal(posed.finish[2*i+1],Math.fround(data[off+7]/255));
  }
  assert.ok(count>9000);
});

test('all cut edges around the fingers, wrist and exposed folds have a reverse face',()=>{
  const edges=new Map(),idx=cast.index.array;
  const edited=new Set(),n=data.readUInt32LE(4);
  for(let i=0;i<p.count;i++){
    if(p.getX(i)<.3||p.getY(i)<4.25||p.getY(i)>6.51||p.getZ(i)<.36)continue;
    if(i>=n){edited.add(i);continue}
    const off=12+i*8;
    if(data.readInt16LE(off+2)<5.79*3000)continue;
    if([0,1,2].some(j=>Math.abs(p.array[i*3+j]-data.readInt16LE(off+2*j)/3000)>1e-5))edited.add(i);
  }
  // Limit the manifold check to the surgery. The original scan has
  // doubled edges elsewhere, including an unmodified fold at the wrist.
  assert.ok(edited.size>300);
  for(let i=0;i<idx.length;i+=3){
    for(let j=0;j<3;j++){
      const a=idx[i+j],b=idx[i+(j+1)%3];
      if(!edited.has(a)&&!edited.has(b))continue;
      const key=a*65536+b;
      assert.ok(!edges.has(key),'duplicate edge '+[a,b]);
      edges.set(key,b*65536+a);
    }
  }
  assert.ok(edges.size>1200);
  for(const [key,other] of edges)assert.equal(edges.get(other),key);
});

test('the left fingertips rest on the gilt carving without disappearing into it',()=>{
  const figures=readFigures(readFileSync(new URL('../src/data/parthenon-relief.bin',import.meta.url)));
  const full=templeCast(cast,figures),statue=new Mesh(full);
  statue.material.side=DoubleSide;
  const {finish:f}=full.attributes;
  function downward(x,z){
    const ray=new Raycaster(new Vector3(x,5.65,z),new Vector3(0,-1,0));
    return ray.intersectObject(statue).map(hit=>({
      y:hit.point.y,ivory:f.getX(hit.face.a),top:hit.face.normal.y>0
    }));
  }
  for(const [x,z] of [[2.344,.832],[2.336,.856],[2.322,.872],[2.32,.879]]){
    const [hand,carving,pad]=downward(x,z);
    assert.ok(hand.top&&hand.ivory===1&&hand.y>5);
    assert.ok(carving.top&&carving.ivory===0&&carving.y>4.36);
    assert.ok(!pad.top&&pad.ivory===1);
    assert.ok(carving.y-pad.y>.001&&carving.y-pad.y<.01);
  }
  // Beyond the contact patch the fingers curl away.
  const [,outer,edge]=downward(2.388,.873);
  assert.ok(!outer.top&&outer.ivory===1&&edge.top&&edge.ivory===0);
  assert.ok(outer.y-edge.y>.02&&outer.y-edge.y<.04);
  full.dispose();
  statue.material.dispose();
});

test('ivory follows the cheek and neck without spilling into the hair and dress',()=>{
  for(const [x,y,tone] of [[-.097,8.483,0],[.528,8.281,1],[.577,8.32,1],[-.051,7.56,1],[.13,7.36,0]]){
    const ray=new Raycaster(new Vector3(x,y,3),new Vector3(0,0,-1));
    const [{face}]=ray.intersectObject(mesh);
    for(const i of [face.a,face.b,face.c])assert.equal(finish.getX(i),tone);
  }
});

test('the four gilded locks are closed and return into the hair and drapery',()=>{
  const locks=shoulderLocks(),id=locks.index.array,points=locks.attributes.position;
  const edges=new Map(),stride=id.length/4;
  for(let i=0;i<id.length;i+=3){
    for(let j=0;j<3;j++){
      const a=id[i+j],b=id[i+(j+1)%3];
      const key=a*points.count+b;
      assert.ok(!edges.has(key));
      edges.set(key,b*points.count+a);
    }
  }
  for(const [key,r] of edges)assert.equal(edges.get(r),key);
  const faces=[],idx=cast.index.array;
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i];
    if(p.getY(a)<6.36||p.getY(a)>8.5||Math.abs(p.getX(a))>1.3)continue;
    const tri=new Triangle().setFromAttributeAndIndices(p,a,idx[i+1],idx[i+2]);
    faces.push({tri,normal:tri.getNormal(new Vector3()),mid:tri.getMidpoint(new Vector3())});
  }
  const q=new Vector3(),v=new Vector3(),offset=new Vector3();
  function depth(i){
    const point=v.fromBufferAttribute(points,i);
    let best=Infinity;
    for(const {tri,normal,mid} of faces){
      if(mid.distanceToSquared(point)>.17)continue;
      tri.closestPointToPoint(point,q);
      offset.subVectors(point,q);
      const length=offset.length();
      if(length<Math.abs(best))best=length*Math.sign(offset.dot(normal));
    }
    return best;
  }
  const tips=[];
  for(let i=0;i<4;i++){
    const first=i*stride,last=first+stride;
    // The final six triangles close the root and the tip.
    const caps=new Set(id.slice(last-18,last));
    assert.equal(caps.size,10);
    for(const k of caps)assert.ok(depth(k)<-.01,'exposed end on lock '+i);
    const vertices=new Set(id.slice(first,last));
    const profile=[...vertices].map(depth);
    assert.ok(Math.max(...profile)<.095);
    assert.ok(profile.filter(d=>d>.012).length>30);
    tips.push(Math.min(...[...vertices].map(k=>points.getY(k))));
  }
  assert.ok(tips[2]<tips[0]-.1&&tips[3]>tips[2]+.15);
  locks.dispose();
});

test('the folds under Nike’s fingers and the wrist at the wreath close without crossings',()=>{
  const source=lowerLeftArm(drapedCast(data)),fitted=fitVictory(source);
  const count=source.position.length/3,edited=new Set();
  const point=i=>new Vector3().fromArray(fitted.position,3*i);
  assert.equal(fitted.position.length,source.position.length+27*3);
  assert.equal(fitted.index.length,source.index.length+54*3);
  for(let i=0;i<count;i++){
    const move=point(i).distanceTo(new Vector3().fromArray(source.position,3*i));
    if(i<30527||i>=36820){
      assert.equal(move,0);
      assert.equal(fitted.finish[i*2],source.finish[i*2]);
      assert.equal(fitted.finish[i*2+1],source.finish[i*2+1]);
    }else if(move){
      assert.ok(move<.073,'only the cut rims may be reshaped');
      edited.add(i);
    }
  }
  assert.equal(edited.size,34);
  for(let i=count;i<count+27;i++){
    edited.add(i);
    assert.equal(fitted.finish[2*i],0);
  }
  // The high point of the old clipped rim now turns towards the wreath.
  assert.ok(point(30539).y<source.position[30539*3+1]-.036);
  assert.equal(fitted.finish[2*30539],1);
  const edges=new Set(),patched=[],rest=[],ix=fitted.index;
  for(let i=0;i<ix.length;i+=3){
    const ids=[ix[i],ix[i+1],ix[i+2]];
    if(!ids.some(j=>j>=count||j>=30527&&j<36820))continue;
    const triangle=new Triangle(...ids.map(point));
    const {a,b,c}=triangle;
    const face={ids,triangle,box:new Box3().setFromPoints([a,b,c])};
    rest.push(face);
    if(!ids.some(j=>edited.has(j)))continue;
    assert.ok(triangle.getArea()>.00001);
    patched.push(face);
    for(let k=0;k<3;k++){
      const from=ids[k],to=ids[(k+1)%3];
      if(!edited.has(from)&&!edited.has(to))continue;
      const key=from*65536+to;
      assert.ok(!edges.has(key));
      edges.add(key);
    }
  }
  assert.equal(patched.length,155);
  for(const key of edges)assert.ok(edges.has((key%65536)*65536+Math.floor(key/65536)));
  const ray=new Ray(),out=new Vector3();
  function crosses({a,b,c},other){
    for(const [from,to] of [[a,b],[b,c],[c,a]]){
      ray.origin.copy(from);
      ray.direction.subVectors(to,from).normalize();
      if(ray.intersectTriangle(other.a,other.b,other.c,false,out)
         &&out.distanceToSquared(from)<to.distanceToSquared(from))return true;
    }
    return false;
  }
  for(const a of patched)for(const b of rest){
    if(!a.box.intersectsBox(b.box)||a.ids.some(id=>b.ids.includes(id)))continue;
    assert.ok(!crosses(a.triangle,b.triangle)&&!crosses(b.triangle,a.triangle));
  }
  const changed={...source,index:source.index.slice()};
  const i=changed.index.findIndex(id=>id===30527);
  changed.index[i]++;
  assert.equal(fitVictory(changed),changed,'preserve a different scan');
});

test('the gilt bedding carries both feet of Nike inside the hollow of the palm',()=>{
  const first=p.count-44;
  const ring=new Set(),foot=new Set();
  const pieces={hand:[],bed:[]},ix=cast.index.array;
  for(let i=0;i<ix.length;i+=3){
    const ids=[ix[i],ix[i+1],ix[i+2]];
    for(const j of ids)if(j>=30527&&j<36820&&p.getY(j)<5.822)foot.add(j);
    const bed=ids[0]>=first;
    if(!bed&&!ids.every(j=>j>=26381&&j<29279))continue;
    const t=new Triangle().setFromAttributeAndIndices(p,...ids);
    pieces[bed?'bed':'hand'].push(t);
    if(!bed)continue;
    assert.ok(t.getArea()>.0001);
    const normal=t.getNormal(new Vector3());
    assert.ok(ids.some(j=>normal.dot(new Vector3().fromBufferAttribute(cast.attributes.normal,j))>.3));
    for(let j=0;j<3;j++){
      const a=ids[j],b=ids[(j+1)%3];
      assert.ok(a>=first&&finish.getX(a)===0&&finish.getY(a)>0);
      assert.ok(!ring.has(a*65536+b));
      ring.add(a*65536+b);
    }
  }
  assert.equal(foot.size,91);
  assert.equal(pieces.bed.length,84);
  for(const key of ring)assert.ok(ring.has((key%65536)*65536+Math.floor(key/65536)));
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0)),target=new Vector3();
  function spans(piece){
    const hits=[];
    for(const t of piece){
      if(ray.intersectTriangle(t.a,t.b,t.c,false,target))hits.push(target.y);
    }
    assert.ok(hits.length>=2);
    hits.sort((a,b)=>b-a);
    return [hits[1],hits[0]];
  }
  for(const i of foot){
    ray.origin.set(p.getX(i),6.15,p.getZ(i));
    const [under,palm]=spans(pieces.hand),[heel,face]=spans(pieces.bed);
    assert.ok(under<heel&&heel<palm-.002);
    assert.ok(palm<p.getY(i)&&p.getY(i)<face&&face-p.getY(i)<.004);
  }
});
