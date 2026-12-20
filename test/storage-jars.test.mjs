import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DoubleSide,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,Quaternion,Raycaster,RGFormat,ShaderLib,Texture,Vector3} from 'three';
import {pithosGeometry,storageJars,paintedPithos,shelfVase,coveredPot} from '../src/city/storage-jars.js';
import {brushwork,offerings} from '../src/living/offerings.js';
import {barrowCargo,barrowPose} from '../src/city/barrow.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

test('pithoi seat on their ring feet and only sealed jars have covers',()=>{
  for(const closed of [false,true]){
    const g=pithosGeometry(closed);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.min.y,0);
    assert.ok(g.boundingBox.max.x<=.40&&g.boundingBox.min.x>=-.40);
    const pieces=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster(new Vector3(.017,2,.005),new Vector3(0,-1,0));
    const hit=ray.intersectObject(pieces)[0];
    assert.ok(closed?hit.point.y>.94:hit.point.y<.055);
    for(const attribute of Object.values(g.attributes))assert.ok(attribute.array.every(Number.isFinite));
    assert.ok(g.index.count/3<3200);
  }
});

test('covered pithoi have a raised second cordon and continuous throwing marks',()=>{
  const g=pithosGeometry(true);
  const {position:p,uv,color}=g.attributes;
  const crest=[],cuts=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),r=Math.hypot(p.getX(i),p.getZ(i));
    if(y<.1||y>.58||r<.32)continue;
    assert.ok(Math.abs(uv.getY(i)*.89-y)<1e-6);
    if(Math.abs(y-.438)<.002)crest.push([r,color.getX(i)]);
    if(Math.abs(y-.427)<.002||Math.abs(y-.448)<.002)cuts.push([r,color.getX(i)]);
  }
  assert.ok(crest.length>=24&&cuts.length===crest.length*2);
  const mean=(list,k)=>list.reduce((sum,pt)=>sum+pt[k],0)/list.length;
  assert.ok(mean(crest,0)>mean(cuts,0)+.005);
  assert.ok(mean(crest,1)>mean(cuts,1)*1.6);
});

test('lip flakes expose pale clay without cutting into the mouth or pulling the lid off its seat',()=>{
  for(const closed of [false,true]){
    const {position:p,uv,normal,color}=pithosGeometry(closed).attributes;
    const scale=closed?1:.93,width=closed?1:1.07;
    const ring=[],rim=[],cover=[];
    for(let i=0;i<p.count;i++){
      const h=p.getY(i)/scale,r=Math.hypot(p.getX(i),p.getZ(i))/width;
      if(h>.879&&h<.885&&r>.165&&r<.174)ring.push(h);
      if(r>.198&&r<.21&&h>.869&&h<.877&&uv.getX(i)<1&&color.getZ(i)>color.getX(i))rim.push(h);
      if(r>.184&&r<.21&&h>.895&&h<.902&&color.getZ(i)>color.getX(i))cover.push(h);
    }
    assert.equal(ring.length,28);
    assert.ok(rim.length>=2&&rim.length<6);
    assert.ok(closed?cover.length>=2:!cover.length);
    // One break crosses the UV seam. Its normals must still agree.
    const turn=uv.array.findIndex((u,i)=>!(i%2)&&u>0)/2;
    for(let i=0;i<turn;i++){
      const j=(ring.length-1)*turn+i;
      for(const attr of [p,normal,color]){
        const point=k=>new Vector3().fromBufferAttribute(attr,k);
        assert.ok(point(i).distanceTo(point(j))<1e-6);
      }
    }
  }
});

test('all four handle ends are buried between the inside and outside of the shoulder',()=>{
  for(const closed of [false,true]){
    const g=pithosGeometry(closed),{position:p,uv}=g.attributes;
    const turn=uv.array.findIndex((u,i)=>!(i%2)&&u>0)/2;
    const bodyEnd=turn*28;
    const pieces=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster();
    for(let k=0;k<2;k++)for(const j of [0,12])for(let c=0;c<7;c++){
      const i=bodyEnd+8*(13*k+j)+c;
      const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z);
      ray.ray.origin.set(0,p.getY(i),0);
      ray.ray.direction.set(x,0,z).normalize();
      const [inner,outer]=ray.intersectObject(pieces).filter(hit=>hit.face.a<bodyEnd);
      assert.ok(r-inner.distance>.003&&outer.distance-r>.003);
    }
  }
});

test('wheel relief and burnish follow the same turn, with dull pores and rubbed crests',()=>{
  const [jar]=storageJars([],[{x:2,y:0,z:4}]);
  const material=createGLFinishes({textures:{plaster:new Texture()}}).convert(jar.material,jar);
  const tile=material.bumpMap;
  assert.equal(tile,material.roughnessMap);
  assert.equal(tile.format,RGFormat);
  assert.ok(tile.generateMipmaps);
  const {data,width,height}=tile.image;
  let crest=0,groove=0,high=0,low=0;
  const rows=new Set();
  for(let y=0;y<height;y++){
    let sum=0;
    for(let x=0;x<width;x++){
      const k=2*(y*width+x);
      sum+=data[k];
      if(data[k]>175){crest+=data[k+1];high++;}
      if(data[k]<76){groove+=data[k+1];low++;}
    }
    rows.add(Math.round(sum/width));
  }
  assert.ok(high>width&&low>width&&groove/low-crest/high>35);
  assert.ok(rows.size>50);
  const {vertexShader,fragmentShader}=ShaderLib.standard,shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/float wheel=texture2D\(bumpMap,vBumpMapUv\)/);
  assert.match(shader.fragmentShader,/float comb=.*fwidth\(rake\)/);
});

test('a laden jar preserves cart pitch, heel contact and scale on a steep lane',()=>{
  const pose=barrowPose({x:220,z:59,ry:.81},(x,z)=>.085*x-.111*z);
  const item=barrowCargo(pose,.20,.30,.2,.52);
  const [jars]=storageJars([item],[]);
  const m=new Matrix4();
  const pos=new Vector3(),scale=new Vector3(),q=new Quaternion();
  jars.getMatrixAt(0,m);
  m.decompose(pos,q,scale);
  assert.ok(jars.name.endsWith('sealed'));
  assert.ok(pos.distanceTo(new Vector3(.2,.53,.3).applyMatrix4(pose))<.00002);
  assert.ok(q.normalize().angleTo(item.quaternion)<.0001);
  assert.ok(scale.distanceTo(new Vector3(.52,.52,.52))<.00001);
});

test('the open painted market jar carries the olive branch through the WebGL material adapter',()=>{
  const {geometry,material}=paintedPithos();
  const {position,earth,slip,uv}=geometry.attributes;
  for(let i=0;i<position.count;i++){
    assert.ok(earth.getX(i)>slip.getX(i));
    assert.ok(uv.getY(i)>0&&uv.getY(i)<1/offerings.length);
  }
  const body=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}));
  const ray=new Raycaster(new Vector3(.015,2,.005),new Vector3(0,-1,0));
  assert.ok(ray.intersectObject(body)[0].point.y<.06);
  const {convert}=createGLFinishes({textures:{plaster:new Texture()}});
  const gl=convert(material,new InstancedMesh(geometry,material,3));
  const {vertexShader,fragmentShader}=ShaderLib.standard;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  gl.onBeforeCompile(shader);
  assert.equal(shader.uniforms.afChart.value,brushwork());
});

test('both jar shapes share a stable pottery finish and retain firing variation under WebGL 2',()=>{
  const spots=[{x:-364,y:7,z:-499,ry:.23},{x:-341,y:8,z:-436,ry:1.2}];
  const [a,b]=storageJars(spots,[{x:232,y:31,z:68,sc:.88}]);
  assert.equal(a.material,b.material);
  const [repeat]=storageJars(spots,[]);
  assert.deepEqual(a.instanceColor.array,repeat.instanceColor.array);
  assert.deepEqual(a.material.bumpMap.image.data,repeat.material.bumpMap.image.data);
  const {convert}=createGLFinishes();
  const gl=convert(a.material,a);
  assert.equal(gl.userData.glFinish,'pottery');
  assert.ok(a.material.vertexColors&&gl.vertexColors);
  assert.equal(gl.bumpMap,a.material.bumpMap);
  assert.equal(gl.roughness,.79);
  assert.equal(gl.metalness,0);
});

test('painted shelf wares have closed shoulders, open mouths and continuous slip around each turn',()=>{
  const {convert}=createGLFinishes({textures:{plaster:new Texture()}});
  for(const wave of [false,true]){
    const {geometry:g,material}=shelfVase(wave);
    const {position:p,uv}=g.attributes;
    const {index}=g;
    const style=wave?3:1;
    assert.ok(index.count<=1100*3);
    // Weld only when testing the edge pairs. A distinct texture coordinate
    // at the join allows each repeat to cover one complete turn.
    const edges=new Map();
    const point=i=>new Vector3().fromBufferAttribute(p,i);
    const key=i=>point(i).toArray().map(x=>Math.round(x*1e5)).join('/');
    for(let i=0;i<index.count;i+=3){
      const tri=[0,1,2].map(k=>index.getX(i+k));
      const [a,b,c]=tri.map(point);
      assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-16);
      for(let k=0;k<3;k++){
        const v=tri[k],w=tri[(k+1)%3],edge=[key(v),key(w)].sort().join('>');
        edges.set(edge,(edges.get(edge)??0)+1);
        assert.ok(Math.abs(uv.getX(w)-uv.getX(v))<.05);
        assert.equal(Math.floor(uv.getY(v)*offerings.length),style);
      }
    }
    for(const count of edges.values())assert.equal(count,2);
    g.computeBoundingBox();
    assert.equal(g.boundingBox.min.y,0);
    assert.ok(Math.abs(g.boundingBox.max.y-.759)<.002);
    const body=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));
    const ray=new Raycaster(new Vector3(.01,1,.013),new Vector3(0,-1,0));
    assert.ok(ray.intersectObject(body)[0].point.y<.06);
    // Compare the measured foot, belly, shoulder and neck radii.
    for(const [y,r] of [[.06,.218],[.24,.249],[.46,.264],[.56,.243],[.64,.169],[.72,.179]]){
      for(let k=0;k<24;k++){
        const t=(k+.5)*Math.PI/12,x=Math.cos(t),z=Math.sin(t);
        ray.ray.origin.set(x,y,z);
        ray.ray.direction.set(-x,0,-z);
        const [outer,inner]=ray.intersectObject(body);
        assert.ok(Math.abs(1-outer.distance-r)<.008);
        assert.ok(inner.distance-outer.distance>.006);
      }
    }
    const gl=convert(material,new InstancedMesh(g,material,1));
    const {vertexShader,fragmentShader}=ShaderLib.standard;
    const shader={vertexShader,fragmentShader,uniforms:{}};
    gl.onBeforeCompile(shader);
    assert.equal(shader.uniforms.afChart.value,brushwork());
  }
});

test('the covered cooking pot has a seated lid, closed walls and a hand gap under each lug',()=>{
  const g=coveredPot();
  g.computeBoundingBox();
  assert.equal(g.boundingBox.min.y,0);
  assert.ok(Math.abs(g.boundingBox.max.y-.48)<.002);
  const {position:p}=g.attributes;
  const key=i=>new Vector3().fromBufferAttribute(p,i).toArray().map(x=>Math.round(x*1e5)).join(',');
  const edges=new Map();
  assert.ok(g.index.count<=900*3);
  for(let i=0;i<g.index.count;i+=3){
    const tri=[0,1,2].map(j=>key(g.index.getX(i+j)));
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3];
      assert.notEqual(a,b);
      const edge=[a,b].sort().join('>');
      edges.set(edge,(edges.get(edge)??0)+(a<b?1:-1));
    }
  }
  for(const orientation of edges.values())assert.equal(orientation,0);
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0)),pot=new Mesh(g,new MeshBasicMaterial());
  const surface=(x,z=0)=>{
    ray.ray.origin.set(x,1,z);
    return ray.intersectObject(pot)[0]?.point.y;
  };
  assert.ok(surface(.03)>.45);
  for(const side of [-1,1]){
    assert.ok(Math.abs(surface(side*.2)-.405)<.005);
    assert.equal(surface(side*.345),undefined);
    assert.ok(Math.abs(surface(side*.394)-.24)<.006);
  }
});
