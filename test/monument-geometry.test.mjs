import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,BufferAttribute,Matrix4,PlaneGeometry,Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {copyMonumentPart,mergeMonumentParts} from '../src/world/monument-geometry.js';
import {columnGeometry} from '../src/arch/orders.js';
import {sectionGeometry} from '../src/core/gl-sections.js';

function compareCorners(flat,shared){
  assert.equal(shared.index.count,flat.attributes.position.count);
  const expanded=shared.toNonIndexed();
  assert.deepEqual(Object.keys(expanded.attributes).sort(),Object.keys(flat.attributes).sort());
  for(const [name,a] of Object.entries(flat.attributes)){
    const b=expanded.attributes[name];
    assert.equal(a.normalized,b.normalized,name);
    assert.equal(a.itemSize,b.itemSize,name);
    assert.ok(Buffer.from(a.array.buffer).equals(Buffer.from(b.array.buffer)),name);
  }
  for(const g of [flat,shared]){
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  assert.ok(flat.boundingBox.equals(shared.boundingBox));
  assert.ok(flat.boundingSphere.equals(shared.boundingSphere));
}

test('the mixed summit draw preserves every carved corner and split in the architectural coordinates',()=>{
  const shaft=columnGeometry({order:'ionic',height:7.4,detail:.75}).geometry;
  const trim=new BoxGeometry(1,.17,1).toNonIndexed();
  for(const g of [shaft,trim]){
    const p=g.attributes.position;
    const color=new Uint8Array(3*p.count),uv=new Float32Array(2*p.count);
    for(let i=0;i<p.count;i++){
      color.set([i%173,i%231,211],3*i);
      uv.set([p.getX(i)+p.getY(i),p.getZ(i)],2*i);
    }
    g.setAttribute('color',new BufferAttribute(color,3,true));
    g.setAttribute('uv',new BufferAttribute(uv,2));
    g.deleteAttribute('aux');
  }
  const original=shaft.index.array.slice();
  const prepare=(geometry,offset)=>{
    const p=geometry.attributes.position,n=geometry.attributes.normal;
    const local=new Float32Array(4*p.count);
    for(let i=0;i<p.count;i++){
      local.set([p.getX(i),p.getY(i),p.getZ(i),Math.abs(n.getX(i))>Math.abs(n.getZ(i))?1:0],4*i);
    }
    geometry.setAttribute('archCoord',new BufferAttribute(local,4));
    return geometry.applyMatrix4(new Matrix4().makeRotationY(.614)
      .setPosition(new Vector3(12*offset-17,7,-26)));
  };
  const pieces=[shaft,trim,shaft,shaft];
  const flat=mergeGeometries(pieces.map((g,i)=>prepare(g.index?g.toNonIndexed():g.clone(),i)));
  const shared=mergeMonumentParts(pieces.map((g,i)=>prepare(copyMonumentPart(g,1),i)));
  assert.ok(shared.attributes.position.count<.45*flat.attributes.position.count);
  assert.ok(shared.index.array instanceof Uint16Array);
  assert.deepEqual(shaft.index.array,original);
  compareCorners(flat,shared);
  const a=sectionGeometry(flat,15),b=sectionGeometry(shared,15);
  assert.ok(a.length>1);
  assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++){
    assert.equal(a[i].index.count,b[i].index.count);
    assert.ok(a[i].boundingSphere.equals(b[i].boundingSphere));
    assert.ok(a[i].boundingBox.equals(b[i].boundingBox));
  }
});

test('unused points cannot expand a cut panel and large draws retain their highest vertex addresses',()=>{
  const cut=new PlaneGeometry(3,5,8,9);
  cut.attributes.position.setXYZ(0,-3000,2000,-700);
  cut.setIndex(new BufferAttribute(cut.index.array.slice(6),1));
  const large=new PlaneGeometry(12,13,256,256);
  const merged=mergeMonumentParts([cut,large].map(g=>copyMonumentPart(g,1)));
  assert.ok(merged.index.array instanceof Uint32Array);
  compareCorners(mergeGeometries([cut.toNonIndexed(),large.toNonIndexed()]),merged);
  assert.ok(merged.boundingSphere.radius<10);
});

test('mirrored parts and missing normals keep independent corners for flat shading',()=>{
  const source=new BoxGeometry(1,3,2);
  const mirrored=copyMonumentPart(source,-1);
  assert.equal(mirrored.index,null);
  source.deleteAttribute('normal');
  const other=copyMonumentPart(source,1);
  assert.equal(other.index,null);
  other.computeVertexNormals();
  const merged=mergeMonumentParts([mirrored,other]);
  assert.equal(merged.index,null);
  assert.equal(merged.attributes.position.count,2*source.index.count);
});

test('ellipsoid carvings retain their surface grid and unit normals at both poles',async()=>{
  const {MeshBuilder,ellipsoid,surface}=await import('../src/arch/geom.js');
  const {northPortal,erechtheionPlan}=await import('../src/arch/erechtheion.js');
  for(const sx of [-1,1]){
    const [rx,ry,rz]=[.039,.017,.018],nu=7,nv=4;
    const aux=(u,v)=>[u,v,v-u,.31];
    const make=()=>new MeshBuilder().translate(.2,2.3,-.137).rotateZ(.785).scale(sx,.73,1.1);
    const old=make(),m=make();
    surface(old,(u,v,p)=>{
      p[0]=rx*Math.sin(v*Math.PI)*Math.sin(u*Math.PI*2);
      p[1]=-ry*Math.cos(v*Math.PI);
      p[2]=rz*Math.sin(v*Math.PI)*Math.cos(u*Math.PI*2);
    },nu,nv,{aux,closedU:true});
    ellipsoid(m,rx,ry,rz,nu,nv,aux);
    for(const a of ['P','I','A'])assert.deepEqual(m[a].array,old[a].array);
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const v=j/nv*Math.PI,u=i/nu*Math.PI*2;
      const gradient=new Vector3(Math.sin(v)*Math.sin(u)/rx,-Math.cos(v)/ry,Math.sin(v)*Math.cos(u)/rz);
      const n=new Vector3().fromArray(m.N.array,3*(j*(nu+1)+i));
      assert.ok(n.distanceTo(gradient.applyNormalMatrix(m.nm))<1e-6);
    }
  }
  const frame=northPortal(erechtheionPlan()).getObjectByName('erechtheion:north-surround');
  const n=frame.geometry.attributes.normal;
  for(let i=0;i<n.count;i++)assert.ok(Math.abs(new Vector3().fromBufferAttribute(n,i).length()-1)<1e-6);
});

test('closed lofts keep their shading direction through a collapsed end ring',async()=>{
  const {MeshBuilder,surface}=await import('../src/arch/geom.js');
  const {chariotPair}=await import('../src/arch/pediment-chariots.js');
  for(const top of [true,false])for(const flip of [true,false]){
    const m=new MeshBuilder();
    surface(m,(u,v,p)=>{
      const r=top?1-v:v;
      p[0]=.15*r*Math.sin(2*Math.PI*u);
      p[1]=-.22*r;
      p[2]=.09*r*Math.cos(2*Math.PI*u);
    },16,4,{closedU:true,flip});
    for(let i=0;i<=16;i++){
      const n=j=>new Vector3().fromArray(m.N.array,(17*j+i)*3);
      const tip=n(top?4:0);
      assert.ok(Math.abs(tip.length()-1)<1e-6);
      assert.ok(tip.distanceTo(n(2))<1e-6);
      assert.equal(tip.y>0,top!==flip);
    }
  }
  for(const sun of [true,false]){
    const n=chariotPair(sun).attributes.normal;
    for(let i=0;i<n.count;i++)assert.ok(Math.abs(new Vector3().fromBufferAttribute(n,i).length()-1)<1e-6);
  }
});
