import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Line3,Raycaster,ShaderLib,Texture} from 'three';
import {sacredOlive} from '../src/world/sacred_olive.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {erechtheionPlan} from '../src/arch/erechtheion-plan.js';

const [x,z]=erechtheionPlan().court.olive;
const make=()=>sacredOlive(x,z,()=>.4825);
const tree=make();
const {index,attributes:{position,uv,normal,color}}=tree.geometry;
const {oliveGrowth:stats,branchEnds}=tree.userData;
const point=i=>new Vector3().fromBufferAttribute(position,i);
const foot=i=>uv.getY(i)>0&&uv.getY(i)<.00011;

test('the complete sanctuary olive is repeatable and submitted in one shadow draw',()=>{
  assert.ok(tree.castShadow&&tree.receiveShadow&&tree.userData.noMerge);
  assert.equal(tree.geometry.groups.length,0);
  assert.ok(index.count/3<225000);
  assert.equal(branchEnds.at(-1),index.count);
  const second=make().geometry;
  assert.deepEqual(second.index.array,index.array);
  for(const [key,attr] of Object.entries(tree.geometry.attributes)){
    assert.ok(attr.array.every(Number.isFinite),key);
    assert.deepEqual(second.attributes[key].array,attr.array);
  }
  assert.ok(stats.shoots>1000&&stats.folded>2000&&stats.renewal>0);
});

function boughs(limb){
  const j=1+limb*9;
  const heels=Array.from({length:8},(_,i)=>[index.getX(branchEnds[j+1+i]),7]);
  // Each inner range contains five bark charts separated by shoots.
  const inner=1+6*9+limb;
  for(let i=index.getX(branchEnds[inner]);i<index.getX(branchEnds[inner+1]);i++){
    if(uv.getY(i)<0&&uv.getY(i-1)>=0)heels.push([i,6]);
  }
  assert.equal(heels.length,13);
  return heels;
}

// Read the finished bark, including the asymmetry of the flutes and
// collars. Checking just the spline would miss undersampled elbows.
function ringCentre(first,n){
  const centre=new Vector3();
  for(let k=0;k<n;k++)centre.add(point(first+k));
  return centre.divideScalar(n);
}

function centres(first,n){
  const points=[];
  const face=new Vector3(),shade=new Vector3();
  for(let i=first;uv.getY(i)<0;i+=n+1){
    assert.ok(point(i).distanceTo(point(i+n))<1e-5);
    // A tight bend can turn a triangle back through the previous ring
    // even on a smooth centreline. Check the two halves of every quad.
    if(i>first)for(let j=i;j<i+n;j++){
      const k=j-n-1;
      for(const [a,b,c] of [[k,j,k+1],[k+1,j,j+1]]){
        const base=point(a);
        face.crossVectors(point(b).sub(base),point(c).sub(base));
        for(const v of [a,b,c])assert.ok(shade.fromBufferAttribute(normal,v).dot(face)>0,'fold at '+v);
      }
    }
    points.push(ringCentre(i,n));
  }
  return points;
}

test('the six arms bow visibly in the west view and no small fork has a hard elbow',()=>{
  function smooth(points,degrees){
    assert.ok(points.length>=10);
    for(let i=1;i<points.length-1;i++){
      const a=points[i].clone().sub(points[i-1]),b=points[i+1].clone().sub(points[i]);
      assert.ok(a.angleTo(b)<degrees*Math.PI/180,'abrupt turn at '+points[i].toArray());
    }
  }
  const starts=[];
  for(let limb=0;limb<6;limb++){
    const offset=branchEnds[1+9*limb];
    const leader=limb===2;
    // The leader starts with a triangle sharing the last ring of the bole.
    const points=centres(index.getX(offset+(leader?1:0)),leader?22:17);
    if(leader)points.unshift(ringCentre(index.getX(offset),44));
    starts.push(points[0].y);
    smooth(points,30);
    const profile=points.map(p=>new Vector3(p.x,p.y,0));
    const lo=Math.round(.2*(points.length-1)),hi=Math.round(.7*(points.length-1));
    const chord=new Line3(profile[lo],profile[hi]);
    const bow=profile.slice(lo,hi).map(p=>chord.closestPointToPoint(p,true,new Vector3()).distanceTo(p));
    assert.ok(Math.max(...bow)>.12,'straight middle span on limb '+limb);
    for(const [first,n] of boughs(limb))smooth(centres(first,n),36);
  }
  assert.ok(Math.max(...starts)-Math.min(...starts)>.70,'crowded takeoffs');
});

test('all 78 secondary branch heels are buried inside their own parent limbs',()=>{
  // Restrict the ray to one scaffold. A second branch crossing behind
  // an open socket must never count as the wood enclosing that heel.
  const ray=new Raycaster();
  const along=new Vector3(1,.33,-.46).normalize();
  const across=new Vector3(.46,0,1).normalize();
  const directions=[along,across,along.clone().negate(),across.clone().negate()];
  const g=tree.geometry,{start,count}=g.drawRange;
  try{
    for(let limb=0;limb<6;limb++){
      const j=1+limb*9;
      g.setDrawRange(branchEnds[j],branchEnds[j+1]-branchEnds[j]);
      const heels=boughs(limb);
      for(const [first,n] of heels){
        // A nearly axial ray may travel the length of the limb. Test
        // the orientation of the first hit in both planes, not its range.
        for(let k=0;k<n;k++)for(const direction of directions){
          ray.set(point(first+k),direction);
          const hit=ray.intersectObject(tree,false)[0];
          assert.ok(hit&&hit.face.normal.dot(ray.ray.direction)>0,
            'exposed heel on limb '+limb+' at vertex '+(first+k));
        }
      }
    }
  }finally{g.setDrawRange(start,count);}
});

test('all paired leaves and green olives on the standing model meet their shoots',()=>{
  let leaves=0,folds=0,fruit=0,pairs=0,area=0;
  let pair,axis,previous;
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  // Read each ring on the triangle cross-section directly. Its centre
  // lies inside the ring even where the three radii are unequal.
  function ring(i){
    return point(i).add(point(i+1)).add(point(i+2)).divideScalar(3);
  }
  function distance(p,axis){
    let d=Infinity;
    for(let k=1;k<axis.length;k++){
      const v=axis[k].clone().sub(axis[k-1]);
      const t=p.clone().sub(axis[k-1]).dot(v)/v.lengthSq();
      d=Math.min(d,p.distanceTo(axis[k-1].clone().addScaledVector(v,Math.max(0,Math.min(1,t)))));
    }
    return d;
  }
  for(let i=0;i<position.count;){
    if(!foot(i)){i++; continue;}
    let end=i+1;
    while(end<position.count&&uv.getY(end)>0&&!foot(end))end++;
    const n=end-i;
    assert.ok(n===4||n===8);
    const base=point(i),tip=point(i+(n===4?2:7));
    const length=base.distanceTo(tip),width=point(i+1).distanceTo(point(i+3));
    assert.ok(length>.044&&length<.104&&width>.008&&width<.027);
    assert.ok(width/length>.16&&width/length<.28);
    assert.ok(uv.getY(i+1)>uv.getY(i));
    if(n===8){
      const mid=point(i+1).lerp(point(i+3),.5);
      assert.ok(point(i+2).distanceTo(mid)>.00065);
      folds++;
    }
    if(!pair){
      if(previous!==undefined&&i>previous&&base.y>2){
        // A new triangular shoot has four rings and a capped tip.
        // A pedicel has three, a cap, then a closed 26-vertex drupe.
        let start=previous;
        if(i-start===36){
          const stem=ring(start);
          assert.ok(distance(stem,axis)<.002);
          assert.ok(ring(start+6).distanceTo(point(start+10))<.004);
          const h=point(start+10).distanceTo(point(start+35));
          assert.ok(h>.014&&h<.024);
          assert.ok(color.getY(start+11)>color.getX(start+11));
          fruit++;
        }
      }
      if(base.y>2&&(!axis||i-previous!==0&&i-previous!==36)){
        axis=Array.from({length:4},(_,k)=>ring(i-13+3*k));
      }
      if(base.y>2)assert.ok(distance(base,axis)<.002,'blade separated at '+i);
      pair=base;
    }else{
      assert.ok(base.equals(pair));
      pair=null;
      pairs++;
    }
    leaves++;
    previous=end;
    i=end;
  }
  for(let i=0;i<index.count;i+=3){
    const j=index.getX(i);
    if(uv.getY(j)<=0)continue;
    a.fromBufferAttribute(position,j);
    b.fromBufferAttribute(position,index.getX(i+1)).sub(a);
    c.fromBufferAttribute(position,index.getX(i+2)).sub(a);
    const face=b.cross(c);
    assert.ok(face.length()>1e-7);
    assert.ok(face.dot(a.fromBufferAttribute(normal,j))>0);
    area+=.5*face.length();
  }
  assert.equal(leaves,pairs*2);
  assert.equal(leaves,stats.leaves);
  assert.equal(folds,stats.folded);
  assert.equal(fruit,stats.fruit);
  assert.ok(fruit>45&&fruit<200);
  assert.ok(area>23&&area<55);
});

test('the gate and court remain clear under wind, with the same bend in both passes',()=>{
  const adapter=createGLFinishes({pbr:()=>({map:new Texture(),normalMap:new Texture()})});
  const mat=adapter.convert(tree.material,tree);
  const eye={...ShaderLib.standard,uniforms:{}},shadow={...ShaderLib.depth,uniforms:{}};
  mat.onBeforeCompile(eye);
  tree.customDepthMaterial.onBeforeCompile(shadow);
  const motion=shadow.vertexShader.split('#include <begin_vertex>')[1].split('#include')[0].trim();
  assert.ok(motion.includes('sway')&&eye.vertexShader.includes(motion));
  assert.match(eye.fragmentShader,/gl_FrontFacing/);
  assert.match(eye.fragmentShader,/float rib=/);
  const max=tree.userData.branchTravel;
  for(let i=0;i<position.count;i++){
    const y=position.getY(i);
    const swing=(.021+.05*Math.max(0,uv.getY(i)))*Math.hypot(1,.46,.35);
    assert.ok(swing<max);
    if(y>2.04)continue;
    assert.ok(Math.hypot(position.getX(i)-x,position.getZ(i)-z)+swing<1.82);
  }
  adapter.dispose();
});
