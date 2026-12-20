import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera,Texture,TextureLoader,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildSacredWayExtension,sacredWayExtension,buildSurveyFortifications,
  reserveSurveyCorridors,surveyRoads} from '../src/city/survey-fortifications.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {channelProbes,studyRoutes} from '../tools/survey-gates-route.js';
import {followGateRoute,gateRoutes} from '../tools/west-gates-route.js';

class Walker extends StreetWalkerController {
  _bindEvents(){} // Use W and yaw without registering DOM listeners.
}
function walk(t,label,world,roads,routes){
  const {walkableHeightAt}=buildAthensCrowds(null,{roads},{people:false,animals:false});
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  const walker=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:walkableHeightAt,showAvatar:false});
  for(const [name,pts] of routes){
    const {advance,record,targets}=followGateRoute(walker,pts);
    const length=pts.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-pts[i][0],z-pts[i][1]),0);
    for(let k=0;k<60*(2*length/walker.walkSpeed+15);k++){
      walker.update(1/60);
      if(advance())break;
    }
    t.diagnostic([label,name,record.ticks+' ticks',record.moved.toFixed(2)+' m',record.step.toFixed(3)+' m step',
      record.air+' airborne',Object.keys(record.contacts).join(',')||'clear'].join(' · '));
    assert.ok(record.turn&&record.finish<.13&&!targets.length,name+' stopped at '+[walker.worldPos.x,walker.worldPos.z]);
    assert.deepEqual(record.contacts,{},name);
    assert.equal(record.air,0,name);
  }
}

test('Eleonas approach joins the existing walking road and survey-only flora clearance preserves both views',async t=>{
  const {world:city}=await prepareWorld();
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const ground=(x,z)=>atticaGround(x,z,soil);
  const oldWay=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
  const original=structuredClone(oldWay);
  const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
  const cityWay=roads.getObjectByName('road-sacred_way');
  const extension=buildSacredWayExtension(soil,cityWay);
  const study=buildSurveyFortifications(ground),survey=new AthensCollisionWorld();
  study.userData.populateCollision(survey);
  assert.deepEqual(oldWay,original);
  assert.equal(cityWay.material,extension.material);
  assert.equal(extension.material.name,'athens-road-packed-earth');
  assert.equal(extension.userData.walkable,true);
  assert.equal(extension.name,'road-eleonas-approach');
  assert.deepEqual(extension.userData.cuts.map(c=>c.river),['kephisos']);
  assert.ok(sacredWayExtension.sources.length>=2);
  const {sections,columns}=extension.userData;
  const {position:p,roadStation:station}=cityWay.geometry.attributes;
  const {position:q,roadStation:newStation}=extension.geometry.attributes;
  const centre=(columns-1)/2,k=p.count-3;
  const x=p.getX(k),z=p.getZ(k);
  assert.equal(q.getX(centre),x);
  assert.equal(q.getZ(centre),z);
  assert.equal(station.getY(k),newStation.getY(centre));
  assert.ok(Math.hypot(x-oldWay.pts.at(-1)[0],z-oldWay.pts.at(-1)[1])>176.9);
  // The last cross-section of the earlier footpath divides the two
  // road meshes. Check both outside lips as well as their centre lines.
  const u=x-p.getX(k-5),v=z-p.getZ(k-5);
  const stationOf=(a,i)=>(a.getX(i)-x)*u+(a.getZ(i)-z)*v;
  for(let i=0;i<p.count;i++)assert.ok(stationOf(p,i)<.001);
  for(let i=0;i<q.count;i++)assert.ok(stationOf(q,i)>-.001);

  // Decode instance coordinates with the production scans, substituting
  // handles only for image pixels, as in tree-coverage.test.mjs.
  const loader=new GLTFLoader().register(()=>({name:'surveyTextures',loadTexture:async()=>new Texture()}));
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  t.mock.method(GLTFLoader.prototype,'loadAsync',async url=>{
    const bytes=readFileSync(new URL('..'+url,import.meta.url));
    return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  });
  t.mock.method(GLTFLoader.prototype,'load',function(url,ok,progress,fail){
    this.loadAsync(url).then(ok,fail);
  });
  const plant=async reserve=>{
    const group=offlineMonument(()=>buildAtticaFlora(soil,reserve));
    await waitForFloraModels();
    return group.userData.treeColliders;
  };
  const ordinary=await plant(),alternative=await plant(reserveSurveyCorridors);
  assert.ok(ordinary.length>8000&&alternative.length>.97*ordinary.length);
  assert.ok(ordinary.some(t=>reserveSurveyCorridors(t.x,t.z,t.r)));
  assert.ok(!alternative.some(t=>reserveSurveyCorridors(t.x,t.z,t.r)));
  city.populateTreeTrunks(ordinary);
  survey.populateTreeTrunks(alternative);
  for(let i=0;i<sections;i++){
    const m=i*columns+centre;
    if(i){
      const run=Math.hypot(q.getX(m)-q.getX(m-columns),q.getZ(m)-q.getZ(m-columns));
      assert.ok(Math.abs(q.getY(m)-q.getY(m-columns))<.05*run);
    }
    for(let j=1;j<columns-1;j++){
      const a=i*columns+j,x=q.getX(a),z=q.getZ(a),y=ground(x,z);
      assert.ok(y>0&&Math.abs(y-q.getY(a))<.05);
      assert.equal(city.resolveCapsule(x,z,y,.42,1.72).hitCount,0,'Eleonas shoulder '+[x,z]);
    }
  }
  for(const r of surveyRoads)for(let i=1;i<r.pts.length;i++){
    const [x,z]=r.pts[i-1],[a,b]=r.pts[i],n=Math.ceil(Math.hypot(a-x,b-z)/.6);
    for(let j=0;j<=n;j++){
      const u=x+j*(a-x)/n,v=z+j*(b-z)/n;
      const h=survey.resolveCapsule(u,v,ground(u,v),.42,1.72);
      assert.equal(h.hitCount,0,[r.id,u,v,h.hitTag].join(' '));
    }
  }
  t.diagnostic('Tree colliders · city '+ordinary.length+' · geographic study '+alternative.length);
  roads.add(extension);
  // End the walk on the near bank, 20 m before the crossing locality.
  const end=sacredWayExtension.pts.at(-1),prev=sacredWayExtension.pts.at(-2);
  const turn=end.map((a,i)=>a+(prev[i]-a)*20/Math.hypot(end[0]-prev[0],end[1]-prev[1]));
  walk(t,'City',city,roads,[...gateRoutes(),...channelProbes(),['Eleonas',[...sacredWayExtension.pts.slice(0,-1),turn]]]);
  walk(t,'Study',survey,study,[...studyRoutes(),...channelProbes(true).slice(1)]);
});
