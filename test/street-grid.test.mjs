import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {districts,limit,streetPlan,surveyRoad,surveyRoads,addedSurveyRoads,surveySector,quarterTurns} from '../tools/street-grid.mjs';
import {ANCIENT_ROADS,roadTrace} from '../src/city/athens_master_plan.js';
import {districtStreets,industrialApproaches} from '../src/city/district-streets.js';
import {zApproaches} from '../src/city/kerameikos-z.js';
import {quarterApproaches} from '../src/city/agora-layout.js';
import {hillApproaches} from '../src/city/hill-sites.js';
import {sacredWayExtension} from '../src/city/survey-fortifications.js';
import {fieldWidths} from '../src/city/field-paths.js';
import {earthWalkways,stoneWalkways,marketPaths} from '../src/city/road-sections.js';
import {verifyPatrol,includeRecheck,importPatrol} from '../tools/street-archive.mjs';

test('supplemental views rotate around the original eye without replacing it',()=>{
  const eye={id:'s308',x:2,y:10,z:1,yaw:-.7,pitch:-.1};
  const poses=quarterTurns([eye,{...eye,id:'s001'}]);
  assert.equal(poses.length,3);
  for(const [i,p] of poses.entries()){
    assert.deepEqual(p,{...eye,id:'s308-q'+(i+1),yaw:eye.yaw+Math.PI*(i+1)/2});
  }
});

test('the whole walk square is covered once and each sector can be revisited',()=>{
  const tiles=[...districts()];
  const area=new Set();
  assert.equal(tiles.length,816);
  assert.equal(new Set(tiles.map(t=>t.id)).size,tiles.length);
  for(const t of tiles){
    for(let i=t.x;i<t.x+t.w;i+=100)for(let j=t.z;j<t.z+t.d;j+=100){
      assert.ok(i>=-limit&&i<limit&&j>=-limit&&j<limit);
      assert.ok(!area.has(i+','+j));
      area.add(i+','+j);
    }
  }
  assert.equal(area.size,(2*limit/100)**2);
  assert.equal(tiles.reduce((n,t)=>n+t.w*t.d/t.step**2,0),1806400);
});
test('blocked sectors have no camera and submerged cells are counted separately',()=>{
  const tile=[...districts()][0];
  assert.equal(surveySector(tile,()=>null).pose,null);
  const t=surveySector(tile,()=>-1,()=>9);
  assert.equal(t.pose.id,t.id);
  assert.equal(t.water,t.samples);
  assert.throws(()=>surveySector(tile,()=>Infinity),/ground/);
});
test('route probes clip the map edges, distinguish detours and retain real obstructions',()=>{
  const r={id:'sample',width:3,pts:[[3794,0],[3810,0]]};
  const result=surveyRoad(r,(x,z)=>x>3799||x<3796&&Math.abs(z)<.41?null:x<3798?0:1);
  assert.ok(result.offsets&&result.closed&&result.steps.length);
  assert.ok(result.length<=6&&result.length>5.75);
  assert.equal(result.spans.length,1);
  assert.equal(ANCIENT_ROADS.length,25);
  assert.ok(surveyRoads.every(r=>surveyRoad(r,()=>0).poses.length));
  assert.throws(()=>verifyPatrol({round:'partial',group:'roads'}),/full street/);
});
test('two open stations on opposite sides of a wall do not silently pass',()=>{
  const result=surveyRoad({id:'barrier',width:4,pts:[[0,0],[3,0]]},(x,z)=>
    (x<1.5?z<.1:z>-.1)?null:0);
  assert.equal(result.closed,0);
  assert.ok(result.breaks.length);
});

test('the production plan probes each inferred street and default approach once after the base network',async()=>{
  const progress=[];
  const walker={playerRadius:.42,playerHeight:1.72,standEyeHeight:1.68,_groundYAt:()=>0,
    collisionWorld:{resolveCapsule:()=>({hitCount:0}),raycastCameraArm:()=>1}};
  const {roads}=await streetPlan(walker,id=>progress.push(id));
  const ids=[...ANCIENT_ROADS,...districtStreets,...addedSurveyRoads].map(r=>r.id);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(roads.map(r=>r.id),ids);
  assert.deepEqual(progress.slice(0,ids.length),ids);
  assert.deepEqual(roads.filter(r=>r.alignment==='inferred').map(r=>r.id),[...districtStreets,...addedSurveyRoads].map(r=>r.id));
  for(const road of roads.slice(ANCIENT_ROADS.length)){
    assert.ok(road.continuity.connected&&road.poses.length>0);
    assert.deepEqual([road.poses[0].x,road.poses[0].z],road.trace[0]);
  }
});
test('all default approach lines, field tails and extension use their source geometry and endpoint views',()=>{
  const paths=[...zApproaches,...industrialApproaches,...quarterApproaches,...hillApproaches];
  const publicPaths=[...earthWalkways,...stoneWalkways,...marketPaths];
  assert.equal(addedSurveyRoads.length,paths.length+5+publicPaths.length);
  for(let i=0;i<paths.length;i++){
    const r=addedSurveyRoads[i];
    assert.deepEqual(r.pts,paths[i].pts);
    assert.equal(r.width,paths[i].width);
  }
  const fields=addedSurveyRoads.slice(paths.length,paths.length+4);
  for(const r of fields){
    const base=ANCIENT_ROADS.find(b=>'field-'+b.id===r.id),tail=[];
    const widths=fieldWidths(tail,base);
    assert.deepEqual(r.pts,[base.pts.at(-1),...tail]);
    assert.deepEqual(r.widths,[base.width,...widths.map(w=>2*w)]);
  }
  assert.deepEqual(fields[0].pts.at(-1),sacredWayExtension.pts[0]);
  assert.deepEqual(addedSurveyRoads[paths.length+4].pts,sacredWayExtension.pts);
  for(const [i,route] of addedSurveyRoads.slice(paths.length+5).entries()){
    assert.deepEqual(route.pts,publicPaths[i].pts);
    assert.equal(route.width,publicPaths[i].width);
  }
  for(const route of addedSurveyRoads){
    const r=surveyRoad(route,()=>0);
    assert.ok(r.poses[0].routeEnd&&r.poses.at(-1).routeEnd);
    assert.deepEqual([r.poses[0].x,r.poses[0].z],route.pts[0]);
    assert.ok(Math.hypot(r.poses.at(-1).x-route.pts.at(-1)[0],r.poses.at(-1).z-route.pts.at(-1)[1])<1e-7);
    assert.ok(quarterTurns(r.poses).length>=6);
  }
  // The nearest available open station gets reverse views, while actual
  // endpoint failure remains explicit and cannot be mislabeled.
  const path={id:'local-end-example',width:1,pts:[[0,0],[20,0]],poseSpacing:8};
  const partial=surveyRoad(path,x=>x>1&&x<19?0:null);
  assert.ok(partial.closed>0&&partial.poses.length>1);
  assert.equal(partial.poses[0].availableEnd,true);
  assert.equal(partial.poses.at(-1).availableEnd,true);
  assert.equal(partial.poses[0].routeEnd,undefined);
  assert.equal(partial.poses.at(-1).routeEnd,undefined);
  assert.equal(quarterTurns(partial.poses).length,6);
});
test('the isolated street capture page resolves the scene modules through the same import map',()=>{
  const readMap=url=>JSON.parse(readFileSync(url,'utf8').match(/<script type="importmap">\s*([\s\S]+?)<\/script>/)[1]);
  assert.deepEqual(readMap(new URL('../tools/city-streets.html',import.meta.url)),readMap(new URL('../index.html',import.meta.url)));
});

test('a full survey preserves road stations, quarter turns and camera headings',t=>{
  const tiles=[...districts()].map(t=>({...t,open:0,water:0,samples:t.w*t.d/t.step**2,pose:null}));
  const roads=surveyRoads.map(road=>surveyRoad(road,()=>0));
  const shop={id:'shop',area:'industrial_district',x:-456,y:1.6,z:-306,yaw:Math.atan2(9,-5),pitch:-.096};
  const cameras=[shop,...roads.flatMap(r=>r.poses)];
  cameras.push(...quarterTurns(cameras));
  // Synthetic SOF header tests the same length and dimensions as a street
  // frame. Bad directions must fail even with an intact JPEG envelope.
  const jpeg=Buffer.alloc(13000);
  jpeg.set([255,216,255,192,0,17,8,2,28,3,192,3]);
  jpeg.writeUInt16BE(0xffd9,jpeg.length-2);
  const data='data:image/jpeg;base64,'+jpeg.toString('base64');
  const patrol={round:'test',group:'all',turns:true,hour:9,errors:[],
    plan:{limit:3800,radius:.42,height:1.72,roads,sectors:tiles},
    expected:cameras.map(p=>p.id),shots:cameras.map(p=>({...p,y:p.y+1.68,surface:'land',shift:0,data}))};
  verifyPatrol(patrol);
  assert.equal(patrol.shots.at(-1).sha256.length,64);
  const changed=routes=>({...patrol,plan:{...patrol.plan,roads:routes}});
  assert.throws(()=>verifyPatrol(changed(roads.slice(0,ANCIENT_ROADS.length))),/Incomplete plan/);
  const fitted=roads.at(-1),replace=patch=>changed([...roads.slice(0,-1),{...fitted,...patch}]);
  assert.throws(()=>verifyPatrol(replace({alignment:'surveyed'})),/Incorrect alignment/);
  assert.throws(()=>verifyPatrol(replace({trace:fitted.trace.map(([x,z])=>[x+2,z])})),/Stale district geometry/);
  assert.throws(()=>verifyPatrol(replace({width:fitted.width+1})),/Stale district geometry/);
  assert.throws(()=>verifyPatrol(replace({poseSpacing:fitted.poseSpacing+1})),/Stale approach sampling/);
  assert.throws(()=>verifyPatrol(replace({entryWidth:fitted.entryWidth+1})),/Stale approach sampling/);
  // A fully blocked path is a failed route, represented in the archive
  // even when no physically valid camera can be captured there.
  const blocked=surveyRoad(surveyRoads.at(-1),()=>null);
  const excluded=new Set([fitted.id]);
  const blockedPatrol=replace(blocked);
  blockedPatrol.shots=patrol.shots.filter(s=>!excluded.has(s.area));
  blockedPatrol.expected=blockedPatrol.shots.map(s=>s.id);
  assert.equal(blocked.closed,blocked.samples);
  assert.equal(blocked.continuity.connected,false);
  verifyPatrol(blockedPatrol);
  const missing={...blockedPatrol,plan:{...blockedPatrol.plan,
    roads:[...roads.slice(0,-1),{...blocked,continuity:{...blocked.continuity,connected:true}}]}};
  assert.throws(()=>verifyPatrol(missing),/Missing or invalid continuity/);
  // Independent critic's tampering probes must not be accepted.
  const base=roads[0],changeBase=patch=>changed([{...base,...patch},...roads.slice(1)]);
  assert.throws(()=>verifyPatrol(changeBase({trace:base.trace.map(([x,z])=>[x+1,z])})),/Stale district geometry/);
  assert.throws(()=>verifyPatrol(changeBase({width:base.width+1})),/Stale district geometry/);
  assert.throws(()=>verifyPatrol(changeBase({continuity:undefined})),/Missing or invalid continuity/);
  assert.throws(()=>verifyPatrol(changeBase({continuity:{...base.continuity,edges:1,length:0,maxEdge:0,probes:0,connected:true}})),/Impossible connected route/);
  assert.throws(()=>verifyPatrol(changeBase({continuity:{...base.continuity,detours:[{from:0,to:1,points:null}]}})),/Invalid detour geometry/);
  assert.throws(()=>verifyPatrol(changeBase({closed:1})),/Invalid station count/);
  const drift={...base.poses[0],x:base.poses[0].x+100};
  const moved=changeBase({poses:[drift,...base.poses.slice(1)]});
  moved.shots=patrol.shots.map(s=>s.id===drift.id?{...s,x:drift.x}:s);
  assert.throws(()=>verifyPatrol(moved),/Missing station or stale direction/);
  const partial=surveyRoad(surveyRoads[0],(x,z)=>Math.hypot(x-base.poses[0].x,z-base.poses[0].z)<15?null:0);
  assert.ok(partial.poses.length>1&&partial.closed>0&&partial.closed<partial.samples);
  const partialRoads=[partial,...roads.slice(1)];
  const partialViews=[shop,...partialRoads.flatMap(r=>r.poses)];
  partialViews.push(...quarterTurns(partialViews));
  const partialPatrol={...patrol,plan:{...patrol.plan,roads:partialRoads},
    expected:partialViews.map(p=>p.id),shots:partialViews.map(p=>({...p,y:p.y+1.68,surface:'land',shift:0,data}))};
  verifyPatrol(partialPatrol);
  const falseConnected={...partial,continuity:{...base.continuity,connected:true}};
  assert.throws(()=>verifyPatrol({...partialPatrol,plan:{...partialPatrol.plan,roads:[falseConnected,...roads.slice(1)]}}),/Impossible connected route/);
  assert.throws(()=>verifyPatrol(changeBase({stationMask:partial.stationMask,closed:partial.closed,
    spans:partial.spans,poses:partial.poses.slice(0,1)})),/Missing station or stale direction|Blocked span mismatch/);
  const root=mkdtempSync(join(tmpdir(),'athens-patrol-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const file=join(root,'patrol.json');
  writeFileSync(file,JSON.stringify(patrol));
  importPatrol(file,root);
  const blockedFile=join(root,'blocked.json');
  writeFileSync(blockedFile,JSON.stringify({...blockedPatrol,round:'blocked'}));
  importPatrol(blockedFile,root);
  // Execute the real atlas script against a minimal DOM stub. This is
  // structural UI validation, not browser or pixel acceptance.
  const blockedHtml=readFileSync(join(root,'blocked','Street-Atlas.html'),'utf8');
  class Element{
    constructor(){this.children=[];this.value='';this.clientWidth=1040;this.textContent='';this.hidden=false}
    append(...els){this.children.push(...els)}add(el){this.append(el)}
    replaceChildren(){this.children=[]}setAttribute(){}
    getContext(){return new Proxy({},{get:()=>()=>{},set:()=>true})}
  }
  const els=new Map(),el=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
  class Option{constructor(text,value){this.textContent=text;this.value=value}}
  vm.runInNewContext(blockedHtml.match(/<script>\s*([\s\S]*?)<\/script>/)[1],{
    document:{getElementById:el,createElement:()=>new Element(),querySelector:el},
    Option,Image:Element,innerWidth:1200,location:{hash:'',protocol:'file:',search:''},URLSearchParams,URL,addEventListener(){}
  });
  assert.ok(el('filter').children.flatMap(x=>x.children??[x]).some(x=>x.value===blocked.id));
  const issue=el('route-issue-list').children.find(li=>li.children[0].textContent.includes(blocked.id));
  assert.ok(issue&&!el('route-issues').hidden);
  issue.children[0].onclick();
  assert.match(el('empty').textContent,/No valid camera.*stations blocked; continuity failed/);
  assert.equal(el('filter').value,blocked.id);
  el('filter').value='';
  el('find').value=blocked.id;el('find').oninput();
  assert.match(el('empty').textContent,/No valid camera.*stations blocked; continuity failed/);
  const html=readFileSync(join(root,'test','Street-Atlas.html'),'utf8');
  const atlas=JSON.parse(html.match(/const atlas=(.+);\n/)[1]);
  assert.deepEqual(atlas.roads,surveyRoads.map(roadTrace));
  const inferred=atlas.routes.filter(r=>r.alignment==='inferred');
  assert.deepEqual(inferred.map(r=>r.id),[...districtStreets,...addedSurveyRoads].map(r=>r.id));
  assert.deepEqual(atlas.roads.filter((r,i)=>atlas.alignments[i]==='inferred'),[...districtStreets,...addedSurveyRoads].map(r=>r.pts));
  const take=(round,i)=>({round,group:'all',hour:9,plan:patrol.plan,errors:[],
    expected:[patrol.shots[i].id],shots:[{...patrol.shots[i]}]});
  const first=includeRecheck(patrol,take('a',1));
  const second=includeRecheck(first,take('b',2));
  assert.deepEqual(second.rechecks,['a','b']);
  assert.equal(second.shots[1].source,'a');
  assert.equal(second.shots[2].source,'b');
  const stale=take('old',3);
  stale.shots[0].y+=.12;
  assert.throws(()=>includeRecheck(second,stale),/Stale eye height/);
  assert.throws(()=>includeRecheck(second,{...take('b',2),hour:16}),/Recheck mismatch/);
  const wet=take('wet',1);
  wet.shots[0].surface='afloat';
  assert.throws(()=>includeRecheck(second,wet),/Stale water level/);
  patrol.shots.at(-1).yaw+=.2;
  assert.throws(()=>verifyPatrol(patrol),/Unexpected camera/);
  roads[0].poses.pop();
  assert.throws(()=>verifyPatrol(patrol),/Missing station/);
});
