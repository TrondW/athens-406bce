import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,BoxGeometry,InstancedMesh,Matrix4,MeshStandardMaterial,
  OrthographicCamera,PerspectiveCamera,SRGBColorSpace,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ANCIENT_STREAMS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {cypressProfiles,cypressSprays,cypressStem,tuckCypressSpray} from '../src/world/cypress-sprays.js';
import {pineProfiles} from '../src/world/pine-canopy.js';
import {groveUnderstory} from '../src/world/grove-understory.js';
import {scanParts} from '../src/world/street-flora.js';
import {selectForGL,treeBatches} from '../src/world/tree-batches.js';
import {nestBroadleafSprays,seatPineRoots,seatPlaneTwigs,secondaryBark} from '../src/world/tree-roots.js';

async function loadedScan(name,material){
  const loader=new GLTFLoader().register(()=>({name:'skipPhotos',loadTexture:async()=>new Texture()}));
  const bytes=readFileSync(new URL('../external_assets/pbr/models/trees/'+name+'.glb',import.meta.url));
  const {scene}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  let geo;
  scene.traverse(m=>{if(m.material?.name.includes(material))geo=m.geometry;});
  return geo;
}

test('the isolated pair on the Pnyx olive overlaps its bough without distorting either spray',async()=>{
  const g=await loadedScan('olive_tree_b','leaves'),position=g.attributes.position;
  const parts=[...scanParts(g)];
  const centre=part=>new Box3().setFromPoints(part.map(i=>new Vector3().fromBufferAttribute(position,i)))
    .getCenter(new Vector3());
  const source=position.clone();
  const near=(x,y,z)=>parts.find(part=>centre(part).distanceTo(new Vector3(x,y,z))<.01);
  const pair=[near(3.051,5.240,3.731),near(3.042,5.048,3.607)];
  const bough=near(3.275,4.612,3.789);
  const before=centre(pair[0]);
  nestBroadleafSprays(position,parts,false);
  const delta=centre(pair[0]).sub(before);
  assert.ok(delta.length()>.2&&delta.length()<.5);
  assert.ok(centre(pair[1]).distanceTo(centre(bough))<.16);
  for(const i of pair.flat()){
    const p=new Vector3().fromBufferAttribute(source,i).add(delta);
    assert.ok(p.distanceTo(new Vector3().fromBufferAttribute(position,i))<1e-5);
  }
  g.dispose();
});

test('the low bare twigs on both plane scans start in the supporting wood',async()=>{
  for(const variant of ['a','b']){
    const g=await loadedScan('plane_tree_'+variant,'bark'),position=g.attributes.position;
    const parts=[...scanParts(g)],forks=parts.filter(part=>part.length>24).flat();
    seatPlaneTwigs(g,parts,'attica-planes-'+variant);
    let count=0;
    const point=new Vector3();
    for(const part of parts){
      if(part.length!==20)continue;
      const base=new Vector3();
      for(const i of part.slice(0,5))base.add(point.fromBufferAttribute(position,i));
      base.divideScalar(5);
      if(base.y>4.55)continue;
      assert.ok(forks.some(i=>point.fromBufferAttribute(position,i).distanceTo(base)<.18));
      count++;
    }
    assert.ok(count>=3);
    g.dispose();
  }
});

test('stone pine root tubes end inside the trunk and their sleeve stays below street grade',async()=>{
  const g=await loadedScan('stone_pine','bark');
  const {position:p,normal}=g.attributes,original=p.clone();
  const parts=[...scanParts(g)];
  const roots=parts.filter(part=>part.some(i=>p.getY(i)<-1.1));
  const buried=new Set(roots.flat());
  assert.equal(roots.length,7);
  seatPineRoots(g,parts);
  const radius=i=>Math.hypot(p.getX(i)-.276,p.getZ(i)-.047);
  const sleeve=roots.find(part=>part.length===30);
  assert.ok(sleeve.every(i=>p.getY(i)<.15));
  for(const root of roots){
    if(root===sleeve)continue;
    assert.ok(root.slice(0,8).every(i=>radius(i)<.08&&p.getY(i)>.36));
    assert.ok(root.slice(8,16).every(i=>p.getY(i)<.28));
    assert.ok(root.slice(-8).every(i=>p.getY(i)<-1.1));
  }
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3();
  for(let i=0;i<p.count;i++)if(!buried.has(i))
    assert.ok(a.fromBufferAttribute(original,i).equals(b.fromBufferAttribute(p,i)));
  for(const bark of new Set([g,await secondaryBark(g)])){
    const ix=bark.index.array;
    let faces=0;
    for(let k=0;k<ix.length;k+=3){
      if(!buried.has(ix[k]))continue;
      a.fromBufferAttribute(p,ix[k]);
      b.fromBufferAttribute(p,ix[k+1]);
      c.fromBufferAttribute(p,ix[k+2]);
      n.fromBufferAttribute(normal,ix[k]);
      assert.ok(b.sub(a).cross(c.sub(a)).normalize().dot(n)>.8);
      faces++;
    }
    assert.equal(faces,328);
    bark.dispose();
  }
});

test('the Ilissos ridge pine keeps its outer needles attached to the parasol at distance',async()=>{
  const g=await loadedScan('stone_pine','leaves');
  g.computeBoundingBox();
  const {map}=pineProfiles(g,scanParts(g));
  const {width,data}=map.image;
  // Average the alpha as in successive mip levels. The old rim cards
  // formed several isolated ellipses at these projected sizes.
  const side=width/2;
  for(const n of [64,32,16])for(let k=0;k<4;k++){
    const stride=side/n,leaf=new Set();
    const left=k%2*side,top=(k>>1)*side;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      let coverage=0;
      for(let i=0;i<stride;i++)for(let j=0;j<stride;j++){
        coverage+=data[4*((top+y*stride+j)*width+left+x*stride+i)+3];
      }
      if(coverage>255*stride*stride*.32)leaf.add(y*n+x);
    }
    assert.ok(leaf.size>.29*n*n&&leaf.size<.72*n*n);
    const centre=(n+1)*n/2,stack=[centre];
    assert.ok(leaf.delete(centre));
    while(stack.length){
      const point=stack.pop();
      for(const d of [-1,1,n,-n])if(leaf.delete(point+d))stack.push(point+d);
    }
    assert.equal(leaf.size,0,'detached pine clumps in profile '+k+' at '+n+' pixels');
  }
  map.dispose();g.dispose();
});

test('the cypress bole carries a broad lower crown with one taper at the leader',async()=>{
  const g=await loadedScan('cypress','leaves'),parts=[...scanParts(g)];
  const p=g.attributes.position,point=new Vector3();
  g.computeBoundingBox();
  const top=g.boundingBox.max.y;
  for(const part of parts){
    const centre=new Vector3();
    for(const i of part)centre.add(point.fromBufferAttribute(p,i));
    centre.divideScalar(part.length);
    tuckCypressSpray(g.attributes,part,centre.x,centre.z);
  }
  g.computeBoundingBox();
  // Natural tip variation can lift the leader by a couple of centimetres.
  assert.ok(Math.abs(g.boundingBox.max.y-top)<.03);
  assert.ok(g.boundingBox.min.y>1.25&&g.boundingBox.min.y<1.55);
  const bark=await loadedScan('cypress','bark'),wood=bark.attributes.position;
  const original=wood.clone();
  cypressStem(bark);
  const trunk=new Box3();
  for(let i=0;i<wood.count;i++){
    point.fromBufferAttribute(wood,i);
    if(point.y<.2)assert.deepEqual(point,new Vector3().fromBufferAttribute(original,i));
    if(point.y>.85&&point.y<1.2)trunk.expandByPoint(point);
  }
  const {x,z}=trunk.getSize(point);
  assert.ok(x>.25&&x<.35&&z>.25&&z<.35);
  const fan=cypressSprays(),{map}=cypressProfiles(g,parts,fan.map);
  const {width,height,data}=map.image;
  // Simulate mip filtering down to a 16 x 64 pixel tree.
  for(let k=0;k<4;k++){
    const left=k%2*width/2,top=(k>>1)*height/2,rows=[];
    for(let y=0;y<height/2;y+=8){
      let coverage=0;
      for(let x=0;x<width/2;x+=8){
        let leaves=0;
        for(let i=0;i<8;i++)for(let j=0;j<8;j++)leaves+=data[4*((top+y+i)*width+left+x+j)+3];
        if(leaves>255*64*.34)coverage++;
      }
      rows.push(coverage);
    }
    assert.ok(rows.slice(5,59).every(v=>v>0));
    assert.ok(rows[5]<rows[32]/2);
    assert.ok(rows[58]>=rows[32]*.55&&rows[58]<rows[32]);
    assert.ok(rows[60]<rows[58]*.5);
    assert.equal(rows[0]+rows.at(-1),0);
  }
  map.dispose();fan.map.dispose();fan.normalMap.dispose();g.dispose();bark.dispose();
});

test('the four cypress fans share relief, keep an open outline and do not bleed across UV seams',()=>{
  const {map,normalMap}=cypressSprays();
  const {width:n,data}=map.image;
  assert.equal(map.colorSpace,SRGBColorSpace);
  assert.equal(map.flipY,false);
  assert.ok(map.generateMipmaps&&normalMap.generateMipmaps);
  assert.equal(data.length,normalMap.image.data.length);
  for(let j=0;j<4;j++){
    const side=n/2;
    let leaf=0,ridge=0;
    for(let v=0;v<side;v++)for(let u=0;u<side;u++){
      const i=4*((v+(j>>1)*side)*n+u+j%2*side);
      if(u<2||v<2||u>=side-2||v>=side-2)assert.equal(data[i+3],0);
      if(data[i+3]<100)continue;
      leaf++;
      assert.ok(data[i+1]>data[i]&&data[i]>data[i+2]);
      if(normalMap.image.data[i+2]<250)ridge++;
    }
    const coverage=leaf/(side*side);
    assert.ok(coverage>.17&&coverage<.34);
    assert.ok(ridge>.1*leaf);
  }
  map.dispose();normalMap.dispose();
});

test('the morning light reaches all three cypresses on the Hephaistos approach',()=>{
  const view=new PerspectiveCamera(46,16/9,.1,500);
  view.position.set(-330,59.96,-408);
  view.lookAt(-430,60.57,-408);
  view.updateMatrixWorld();
  const light=new OrthographicCamera(-51,51,51,-51,1,440);
  light.position.copy(view.position).addScaledVector(new Vector3(.49109,.81867,.29768),202);
  light.lookAt(view.position);
  light.updateMatrixWorld();
  const geo=new BoxGeometry(1.4,12,1.4).translate(0,6,0),material=new MeshStandardMaterial();
  const roots=[[-371.99,57.11,-384.84],[-382.18,56.58,-407.62],[-365.20,55.8,-432.82]];
  for(const part of ['foliage','bark']){
    const near=new InstancedMesh(geo,material,roots.length);
    near.name='attica-cypresses-'+part+'-1-nearfast-t1_1';
    near.castShadow=true;
    near.userData.treeTier='near';
    roots.forEach((root,i)=>near.setMatrixAt(i,new Matrix4().makeTranslation(...root)));
    treeBatches(near);
    selectForGL(near,view,light);
    near.onBeforeShadow({isWebGLRenderer:true},null,view,light);
    assert.equal(near.count,3);
    near.dispose();
  }
  geo.dispose();material.dispose();
});

test('secondary trees cover the transition to distant shade, including offscreen trees',()=>{
  const view=new PerspectiveCamera(60,1,.1,500);
  const light=new OrthographicCamera(-200,200,200,-200,.1,500);
  const geo=new BoxGeometry(),material=new MeshStandardMaterial();
  const near=new InstancedMesh(geo,material,5);
  near.castShadow=true;
  near.userData.treeTier='near';
  for(const [i,z] of [-64,8,-170,-12,-81].entries())near.setMatrixAt(i,new Matrix4().makeTranslation(0,0,z));
  treeBatches(near);
  const rows=()=>Array.from({length:near.count},(_,i)=>near.instanceMatrix.array[16*i+14]);
  const renderer={isWebGLRenderer:true};
  for(const offset of [0,512]){
    near.position.x=view.position.x=light.position.x=-offset;
    light.position.z=60;
    near.updateMatrixWorld();view.updateMatrixWorld();light.updateMatrixWorld();
    selectForGL(near,view,light);
    near.onBeforeShadow(renderer,null,view,light);
    assert.deepEqual(rows(),[-64,8,-12]);
    near.onAfterShadow(renderer,null,view,light);
    assert.deepEqual(rows(),[-64,8,-12,-81]);
    selectForGL(near,view,null);
    assert.deepEqual(rows(),[-64,-12,-81]);
  }
  near.dispose();geo.dispose();material.dispose();
});

test('upper bank clusters follow slopes, stop at paths and respect the final planting clearance',()=>{
  const slope=(x,z)=>68+.086*x-.069*z;
  const clear=(batch,radius,move)=>{
    assert.equal(move,false);
    for(let i=batch.length-1;i>=0;i--)if(batch[i].x<478+radius)batch.splice(i,1);
  };
  const sources=[[{x:610,z:487},{x:760,z:355}]];
  const plan=groveUnderstory(sources,[],slope,clear);
  assert.deepEqual(plan,groveUnderstory(sources,[],slope,clear));
  const tufts=[...plan.fields.values()].flat();
  assert.ok(tufts.length>500&&plan.brush.length>20);
  for(const {x,y,z} of [...tufts,...plan.brush]){
    const d=distToPolylineWithTangent(x,z,ANCIENT_STREAMS.ilissos.pts).dist;
    assert.ok(x>=478&&d>=6.7);
    if(x<670)assert.ok(Math.abs(d-13)>=2);
    assert.ok(y<=slope(x,z)&&y>slope(x,z)-.2);
  }
});
