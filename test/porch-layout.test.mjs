import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {Box3,DoubleSide,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {porchLayout} from '../src/streaming/porch-layout.js';
import {roomCamera} from '../tools/city-scenes.mjs';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell,AthensInteriorStreamer} from '../src/streaming/interior_streamer.js';

const approaches=[];
const asset=path=>new URL('..'+path,import.meta.url);
const ids=['wicker_basket_02','potted_plant_02','ceramic_vase_01','ceramic_vase_04'];
const scanPath=id=>asset('/external_assets/pbr/models/props/'+id+'.glb');
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(asset(path)));
    await loadAthensTerrain();
    const mats=new Proxy({},{get:(m,name)=>m[name]??=new MeshBasicMaterial({name,side:DoubleSide})});
    for(const spec of HERO_ENTERABLE_BUILDINGS){
      const {group,floorY,stairPlan}=buildEnterableShell(spec,mats,{geometryOnly:true});
      group.position.set(0,0,0);
      group.rotation.set(0,0,0);
      group.updateMatrixWorld(true);
      const stone=group.children.filter(m=>m.material===mats.marbleTrim||m.material===mats.limestone);
      approaches.push({spec,stone,floorY,stairPlan,doorOpenT:1,porch:porchLayout(spec,stairPlan)});
    }
  }finally{globalThis.fetch=fetch}
});

test('the walker can turn past all eight jambs and descend the open stair feet, but cannot walk through retaining walls',()=>{
  const world=new AthensCollisionWorld();
  world.populateEnterableBuildings(approaches);
  const stream=Object.assign(Object.create(AthensInteriorStreamer.prototype),{entries:approaches});
  let sideFlights=0;
  for(const {spec,stairPlan:p,porch,floorY} of approaches){
    const hd=spec.d/2;
    const at=(x,z,y)=>{
      const [wx,wz]=p.toWorld(x,hd+z);
      return world.resolveCapsule(wx,wz,y??stream.getInteriorFloorY(wx,wz)??heightAt(wx,wz),.42);
    };
    const clear=(x,z)=>{
      const {hitCount,hitTag}=at(x,z);
      assert.equal(hitCount,0,spec.id+' at '+x+','+z+' touches '+hitTag);
    };
    const blocked=(x,z,y)=>assert.equal(at(x,z,y).hitTag,'porch:'+spec.id);
    const [wx,wz]=roomCamera({...spec,depth:spec.d,landingDepth:p.landingDepth},'threshold');
    assert.equal(world.resolveCapsule(wx,wz,floorY,.42).hitCount,0,spec.id+' standing room');
    for(let i=-90;i<=84;i++)clear(0,i/100);
    if(p.mode==='parallel'){
      sideFlights++;
      for(let i=0;i<=100;i++)clear((p.flightEndX+p.stairDir*.48)*i/100,.84);
      for(let i=84;i<=220;i+=2)clear(p.flightEndX+p.stairDir*.12,i/100);
      const rail=p.landingDepth-.11;
      blocked(0,rail,floorY);
      blocked(0,rail,floorY-p.totalDrop);
      blocked(p.flightStartX+p.stairDir*p.stepTread*2,rail,floorY-p.stepRise*2);
    }else{
      for(let i=0;i<=100;i++)clear(0,(p.landingDepth+p.stairRun+.4)*i/100);
      for(const sign of [-1,1])blocked(sign*(p.landingHalfW+.12),.6,floorY);
    }
    if(porch.bench)blocked(porch.bench.x,porch.bench.z-hd,floorY+porch.bench.y);
  }
  assert.equal(sideFlights,3);
});

test('the porch lamps sit on the coping and the new paving covers the slope under each load',()=>{
  for(const {spec,stairPlan:p,porch,stone} of approaches){
    if(porch.lamp){
      const {x,y,z}=porch.lamp;
      const [hit]=new Raycaster(new Vector3(x,y+.02,z),new Vector3(0,-1,0)).intersectObjects(stone);
      assert.ok(Math.abs(hit.point.y-y)<.00001,spec.id);
    }
    for(const {x,y,z,w,d,h} of porch.pads){
      for(const a of [-.5,.5])for(const b of [-.5,.5]){
        const level=heightAt(...p.toWorld(x+a*w,z+b*d))-p.floorY;
        assert.ok(y>level&&y-h<level,spec.id+' slope '+level);
      }
    }
  }
});

test('the loaded pitchers, baskets and herbs rest on real stone and clear each rail',
  {skip:ids.some(id=>!existsSync(scanPath(id)))&&'Local porch scans are unavailable'},async()=>{
  const loader=new GLTFLoader().register(parser=>({
    name:'bareGeometry',
    beforeRoot(){for(const mesh of parser.json.meshes)for(const p of mesh.primitives)delete p.material},
  }));
  const scans=new Map();
  for(const id of ids){
    const data=readFileSync(scanPath(id));
    const {scene}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
    const box=new Box3().setFromObject(scene),c=box.getCenter(new Vector3());
    scene.position.set(-c.x,-box.min.y,-c.z);
    scene.updateMatrixWorld(true);
    scans.set(id,scene);
  }
  for(const {spec,porch,stone,stairPlan:p} of approaches){
    const hd=spec.d/2;
    for(const {id,pose} of porch.scans){
      if(!scans.has(id))continue;
      const {x,y,z,ry,scale}=pose;
      const scan=scans.get(id),bounds=new Box3(),foot=new Box3();
      const vertex=new Vector3(),axis=new Vector3(0,1,0);
      scan.traverse(o=>{
        if(!o.isMesh)return;
        const pos=o.geometry.attributes.position;
        for(let i=0;i<pos.count;i++){
          vertex.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).multiplyScalar(scale)
            .applyAxisAngle(axis,ry).add(pose);
          bounds.expandByPoint(vertex);
          if(vertex.y<y+.006)foot.expandByPoint(vertex);
        }
      });
      const label=spec.id+' '+id;
      assert.ok(!foot.isEmpty(),label);
      for(const u of [foot.min.x,foot.max.x])for(const v of [foot.min.z,foot.max.z]){
        const [hit]=new Raycaster(new Vector3(u,y+.05,v),new Vector3(0,-1,0)).intersectObjects(stone);
        assert.ok(hit&&Math.abs(hit.point.y-foot.min.y)<.002,label+' unsupported at '+[u,v]);
      }
      if(p.mode==='parallel'&&y>=0){
        assert.ok(bounds.min.x>-1.47&&bounds.max.x<1.47&&bounds.max.z<hd+1.31,label);
        assert.ok(bounds.min.z>hd+.854,label+' touches the plinth');
      }
      if(p.mode==='front')assert.ok(bounds.max.x< -1.82||bounds.min.x>1.82,label+' crosses a stair cheek');
    }
  }
});
