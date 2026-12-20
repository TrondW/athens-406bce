import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Mesh,Raycaster,TorusGeometry,Vector2,Vector3} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {thrownVessel,oilLamp} from '../src/streaming/attic-ware.js';
import {ornament,paintedClay,paintVessels} from '../src/streaming/red-figure.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {nestedCups} from '../src/streaming/interior_streamer.js';

const basin={
  amphora:.094,transport:.095,krater:.159,oinochoe:.039,hydria:.052,
  skyphos:.022,kylix:.068,kantharos:.068,chytra:.033,lamp:.015,
};

test('owl, garland and figural panels share pigment, relief and gloss charts on both sides of a jar',()=>{
  const source=new MeshStandardNodeMaterial(offlineMonument(paintedClay));
  const {convert}=createGLFinishes({pbr:null});
  let first;
  for(const [design,y,height] of [[null,0,512],['owl',512,192],['garland',704,192]]){
    const parts=[thrownVessel('amphora'),new TorusGeometry(.05,.005)];
    if(design)ornament(parts,design);
    const [jar,handle]=paintVessels(parts);
    const gl=convert(source,new Mesh(jar,source));
    first??=gl;
    assert.equal(gl,first);
    assert.equal(gl.map,source.map);
    assert.equal(gl.bumpMap,gl.roughnessMap);
    gl.map.updateMatrix();gl.bumpMap.updateMatrix();
    assert.ok(gl.map.matrix.equals(gl.bumpMap.matrix));
    const row=(g,i)=>gl.map.image.height*gl.map.transformUv(new Vector2().fromBufferAttribute(g.attributes.uv,i)).y;
    const {position:p,uv}=jar.attributes;
    let belly=0;
    for(let i=0;i<p.count;i++){
      const v=(row(jar,i)-y)/height;
      assert.ok(v>=-.00001&&v<=1.00001);
      if(v<.25||v>.686)continue;
      assert.ok(p.getY(i)>.18&&p.getY(i)<.44);
      belly++;
    }
    assert.ok(belly>300);
    for(let i=0;i<handle.attributes.uv.count;i++)assert.ok(row(handle,i)>468&&row(handle,i)<512);
    assert.equal(uv.count,p.count);
  }
});

test('red figures stay on the outer belly, with a full turn between the handles and a plain interior',()=>{
  for(const [kind,low,high] of [['amphora',.19,.436],['krater',.20,.413],['hydria',.132,.334]]){
    const scale=.82,y=1.08;
    const body=thrownVessel(kind,scale).rotateY(.4).translate(.06,y,1.42);
    const handle=new TorusGeometry(.05,.005);
    const {position,uv}=body.attributes;
    const original=uv.array.slice();
    paintVessels([body,handle]);
    let samples=0;
    for(let i=0;i<uv.count;i++){
      const v=uv.getY(i),u=uv.getX(i);
      assert.ok(v>=0&&v<=1);
      assert.ok(Math.abs((u-original[i*2])% .5-.25)<1e-6);
      if(original[i*2+1]>.92)assert.ok(v>.98);
      if(v>.314&&v<.751){
        const height=(position.getY(i)-y)/scale;
        assert.ok(height>low-.003&&height<high+.003,kind);
        samples++;
      }
    }
    assert.ok(samples>300,kind);
    const h=handle.attributes.uv;
    for(let i=0;i<h.count;i++)assert.ok(h.getY(i)<.05);
    assert.deepEqual(thrownVessel(kind).attributes.uv.array,original);
  }
});

test('the upper skyphos rests inside the lower one and both handles clear the rim',()=>{
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  for(const [scale,yaw] of [[1,0],[.91,-.27]]){
    const [a,,,b,left,right]=nestedCups(0,0,0,scale,yaw);
    const lower=new Mesh(a),upper=new Mesh(b);
    for(const handle of [left,right])assert.ok(box(handle).min.y>box(a).max.y);
    assert.ok(box(b).min.y<box(a).max.y);
    let min=Infinity;
    for(let i=0;i<24;i++)for(let j=0;j<44;j++){
      const angle=i*Math.PI/(24*9)-yaw,r=scale*(.058+j*.00025);
      const x=r*Math.cos(angle),z=r*Math.sin(angle);
      const [inside]=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0)).intersectObject(lower);
      const [under]=new Raycaster(new Vector3(x,-1,z),new Vector3(0,1,0)).intersectObject(upper);
      assert.ok(inside&&under);
      min=Math.min(min,under.point.y-inside.point.y);
    }
    assert.ok(min>-.0001&&min<.0004,min);
  }
});

test('a lamp is seated on its foot with the wick on the nozzle and the handle attached',()=>{
  const {body,nozzle,handle,flame}=oilLamp();
  const box=g=>new Box3().setFromBufferAttribute(g.attributes.position);
  assert.equal(box(body).min.y,0);
  for(const piece of [nozzle,handle]){
    assert.ok(box(piece).min.y>0);
    assert.ok(box(body).intersectsBox(box(piece)));
  }
  assert.ok(box(flame).intersectsBox(box(nozzle)));
  assert.ok(!box(flame).intersectsBox(box(body)));
});

test('each ceramic has an upward-facing hollow above the underside of its foot',()=>{
  for(const [kind,base] of Object.entries(basin)){
    const vessel=new Mesh(thrownVessel(kind));
    const pos=vessel.geometry.attributes.position;
    const box=new Box3().setFromBufferAttribute(pos);
    assert.equal(box.min.y,0);
    for(let i=0;i<16;i++){
      const a=.0185+i*Math.PI/8, r=.0002+i*.00011;
      const x=r*Math.sin(a),z=r*Math.cos(a);
      const down=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0));
      const up=new Raycaster(new Vector3(x,-1,z),new Vector3(0,1,0));
      const [inside]=down.intersectObject(vessel);
      const [foot]=up.intersectObject(vessel);
      assert.ok(inside&&foot,kind+' must not reveal the table through the mouth');
      // The transport amphora narrows to a point in its sleeve.
      const expected=base+(kind==='transport'?r*.045/.064:0);
      assert.ok(Math.abs(inside.point.y-expected)<.0004,kind);
      assert.ok(inside.point.y>foot.point.y+.005);
    }
  }
});

test('the inner wall faces in, stays inside the outer wall and meets the lip',()=>{
  for(const [kind,base] of Object.entries(basin)){
    const vessel=new Mesh(thrownVessel(kind));
    const {position:p,normal:n,uv}=vessel.geometry.attributes;
    const h=new Box3().setFromBufferAttribute(p).max.y;
    for(let i=0;i<n.count;i++){
      const len=new Vector3().fromBufferAttribute(n,i).length();
      assert.ok(Math.abs(len-1)<.0001,kind);
      assert.ok(uv.getY(i)>=0&&uv.getY(i)<=1);
    }
    const axis=new Vector3(-.999,0,.043).normalize();
    for(let i=1;i<40;i++){
      // Stay below the asymmetric pouring lip at its lowest point.
      const y=base+((kind==='oinochoe'?.331:h)-base)*i/40;
      const innerRay=new Raycaster(new Vector3(0,y,0),axis);
      const outerRay=new Raycaster(axis.clone().setY(y),axis.clone().negate());
      const [inside]=innerRay.intersectObject(vessel);
      const [outside]=outerRay.intersectObject(vessel);
      assert.ok(inside&&outside,kind+' has a gap in the throat');
      assert.ok(1-outside.distance-inside.distance>.001,kind+' has a folded wall');
    }
  }
});

test('the pouring lip rises across from the jug handle and copies can move independently',()=>{
  const rim=geo=>{
    const p=geo.attributes.position;
    const box=new Box3();
    for(let i=0;i<p.count;i++)if(p.getY(i)>.318)box.expandByPoint(new Vector3().fromBufferAttribute(p,i));
    return box;
  };
  const first=thrownVessel('oinochoe'),r=rim(first);
  assert.ok(r.max.x+ r.min.x>.018&&r.max.y>.344);
  first.translate(2,0,-.4);
  assert.ok(rim(thrownVessel('oinochoe')).equals(r));
});
