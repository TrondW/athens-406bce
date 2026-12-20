// Record the real travel canvas and send its pixel coordinates through the
// actual click handler. This exercises drawing and input, not browser timing.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {fortificationRing,fortificationControls} from '../src/geo/fortification-survey.js';
import {THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {surveyGateFrames,buildSurveyFortifications} from '../src/city/survey-fortifications.js';
import {stoaFrame} from '../src/city/district-streets.js';
import {zPoint} from '../src/city/kerameikos-z.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {followGateRoute} from '../tools/west-gates-route.js';

const houses=new Map([
  ['Z2 courtyard',zPoint(5.72,2.5)],['Houses C & D',[-477,-211]],['Areopagus houses',stoaFrame(2.5,23)]
]);
const error=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const close=(a,b)=>assert.ok(error(a,b)<1e-8,a+' != '+b);

async function recordMap(study){
  const ring=study?fortificationRing:THEMISTOCLEAN_WALL_RING;
  const labels=new Set(),clicks=[],targets=new Map(),pixels=[],gateClicks=[];
  let path,player,click,arrival;
  const ctx=new Proxy({
    createRadialGradient:()=>({addColorStop(){}}),
    beginPath(){path=[]},
    moveTo(x,y){path.push([x,y])},
    lineTo(x,y){path.push([x,y])},
    closePath(){if(!pixels.length&&path.length===ring.length)pixels.push(...path)},
    fillText(text){labels.add(text)},
    arc(x,y,r){if(r===5.2)player=[x,y]}
  },{get:(o,k)=>o[k]??(()=>{})});
  // The map can start partway through a CSS pixel on a responsive layout.
  const rect={left:23,top:17};
  const element=tag=>({
    style:{},append(){},appendChild(){},clientLeft:1,clientTop:1,
    getContext:()=>ctx,getBoundingClientRect:()=>rect,
    addEventListener(type,fn){if(tag==='canvas'&&type==='click')click=fn}
  });
  globalThis.document={body:element('body'),createElement:element};
  globalThis.window={addEventListener(){}};
  globalThis.location=new URL('http://localhost/'+(study?'?survey=1':''));
  try{
    const {AthensMapOverlay}=await import('../src/ui/athens_map_overlay.js?travel='+Number(study));
    const map=new AthensMapOverlay({onFastTravel:(...point)=>arrival=point});
    map.setOpen(true);
    map.render();
    const {width,height}=map._canvas;
    assert.deepEqual([width,height],[720,540]);
    assert.equal(pixels.length,ring.length);
    const scale=error(pixels[0],pixels[1])/error(ring[0],ring[1]);
    for(let i=0;i<20;i++){
      const lm=map.stepSelection(1);
      if(targets.has(lm.label))break;
      assert.ok(labels.has(lm.label));
      map.setOpen(true);
      map.confirmSelection();
      assert.deepEqual(arrival,[lm.x,lm.z,lm.yaw]);
      targets.set(lm.label,arrival);
    }
    assert.equal(targets.size,study?10:13);
    for(const [label,point] of houses){
      assert.equal(labels.has(label),!study);
      assert.equal(targets.has(label),!study);
      if(!study)close(point,targets.get(label));
    }
    for(const [i,[x,z]] of ring.entries()){
      const [u,v]=pixels[i],pad=study?24:0;
      assert.ok(u>=pad&&u<width-pad&&v>=pad&&v<height-pad,'outside frame '+i);
      if(!study)close([u,v],[(x+1080)*width/1900,(z+960)*height/1680]);
      else close([u-pixels[0][0],v-pixels[0][1]],[(x-ring[0][0])*scale,(z-ring[0][1])*scale]);
      const expected=[...targets.values()].find(t=>error([x,z],t)<48)??[x,z];
      for(const w of [300,480,720]){
        rect.left=w===300?0:23.25;
        rect.top=w===300?0:17.75;
        rect.width=w+2;rect.height=w*height/width+2;
        map.setOpen(true);
        map.render({x,z});
        close(player,pixels[i]);
        const px=rect.left+1+u*w/width,py=rect.top+1+v*w/width;
        function press(clientX,clientY){
          map.setOpen(true);
          arrival=null;
          click({clientX,clientY});
          assert.equal(map.isOpen,false);
          return arrival.slice(0,2);
        }
        const gate=study&&fortificationControls[i].kind==='gate';
        for(const quantize of [Math.floor,Math.round]){
          const a=quantize(px),b=quantize(py);
          const point=press(a,b);
          if(gate){
            close(point,expected);
            gateClicks.push({i,w,method:quantize.name,point});
          }
          // A neighbouring ordinary pixel must keep free travel. The city
          // also retains its original behaviour on the control pixel itself.
          const dx=gate?2:0;
          const raw=[x+(a+dx-px)*(study?1/scale:1900/width)*width/w,
                     z+(b-py)*(study?1/scale:1680/height)*width/w];
          const ordinary=[...targets.values()].find(t=>error(raw,t)<48)??raw;
          close(press(a+dx,b),ordinary);
        }
        const point=press(px,py);
        close(point,expected);
        if(gate)gateClicks.push({i,w,method:'exact',point});
      }
      clicks.push(arrival.slice(0,2));
    }
    return {targets,pixels,clicks,gateClicks};
  }finally{
    delete globalThis.document;
    delete globalThis.window;
    delete globalThis.location;
  }
}

test('Travel maps retain city framing and restrict household shortcuts to their actual neighbourhoods',async()=>{
  const city=await recordMap(false);
  const {world}=await prepareWorld();
  for(const label of houses.keys()){
    const [x,z]=city.targets.get(label);
    assert.equal(world.resolveCapsule(x,z,heightAt(x,z),.42,1.72).hitCount,0,label);
  }
});

test('Study clicks resolve at 60 controls and players walk back to gates from exact and whole pixels',async t=>{
  const {clicks,pixels,gateClicks}=await recordMap(true);
  await prepareWorld();
  const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const roads=buildSurveyFortifications((x,z)=>atticaGround(x,z,soil));
  const world=new AthensCollisionWorld();
  roads.userData.populateCollision(world);
  const {walkableHeightAt}=buildAthensCrowds(null,{roads},{people:false,animals:false});
  class Walker extends StreetWalkerController {_bindEvents(){}}
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  const walker=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:walkableHeightAt,showAvatar:false});
  let shifted=0,max=0;
  assert.equal(clicks.length,60);
  for(const [i,point] of clicks.entries()){
    const {id}=fortificationControls[i];
    if(id==='dipylon')close(point,[-664,-762]); // Existing Kerameikos snap.
    else close(point,fortificationRing[i]);
    walker.enterAt(...point,0,-.02);
    const {x,z}=walker.worldPos;
    const push=error([x,z],point);
    const hit=world.resolveCapsule(x,z,walker._feetY,walker.playerRadius,walker.playerHeight);
    assert.ok(error([x,z],[hit.x,hit.z])<.001,id+' unresolved spawn');
    const gate=surveyGateFrames.find(g=>g.id===id);
    if(gate)assert.ok(push<.001,id);
    else if(push>.001){shifted++;max=Math.max(max,push)}
  }
  assert.equal(gateClicks.length,13*3*3);
  let walks=0;
  for(const {i,w,method,point} of gateClicks){
    const {id}=fortificationControls[i];
    if(id==='dipylon'){close(point,[-664,-762]);continue}
    const label=[id,w,method].join(' ');
    const gate=surveyGateFrames.find(g=>g.id===id);
    const {record,advance}=followGateRoute(walker,[point,gate.point(0,14)]);
    for(let k=0;k<1600;k++){
      walker.update(1/60);
      if(advance())break;
    }
    assert.ok(record.spawn<.001&&record.turn&&record.finish<.13,label);
    assert.deepEqual(record.contacts,{},label);
    assert.equal(record.air,0,label);
    walks++;
    if(w===300&&method==='round'&&['acharnian','koile','itonian','eriai'].includes(id))
      t.diagnostic(id+' at '+pixels[i].map(v=>v.toFixed(2))+' canvas px · '+record.moved.toFixed(2)+' m · return error '+record.finish.toFixed(3)+' m');
  }
  assert.equal(walks,108);
  t.diagnostic(walks+' return walks across 12 gates, 3 display widths and 3 click methods');
  assert.equal(shifted,clicks.length-surveyGateFrames.length);
  assert.ok(max<2.1,'unexpected curtain spawn displacement');
  t.diagnostic(shifted+' curtain clicks adjusted to solid faces, maximum '+max.toFixed(3)+' m');
});
