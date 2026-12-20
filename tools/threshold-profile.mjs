// Rebuild only the two fitted stone flights. Compare the actual surface
// sampler with a control that uses the ordinary floor-angle rule on the
// same triangles. No renderer or placement state is changed.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {Group,InstancedMesh,Matrix4,MeshBasicMaterial,Vector3,Quaternion} from 'three';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {hewnStairReturns} from '../src/city/hewn-house.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {routedLandings} from '../src/city/residential-paths.js';
const base=new URL('../',import.meta.url);
globalThis.fetch=async path=>new Response(readFileSync(new URL(path.replace(/^\//,''),base)));
await loadAthensTerrain();
const {stairTiers,landings}=prepareNeighborhoodPlan();
const tier=stairTiers.find(t=>t.nSteps===12&&t.sideAccess===1);
const geometry=hewnStairReturns(tier.geometry(true),1.12,-.1475,13,tier.geometry());
const probe=new InstancedMesh(geometry,new MeshBasicMaterial(),2);
probe.userData.walkable=true;
const root=new Group();
root.add(probe);
const doors=[9231,5616];
for(const [i,door] of doors.entries()){
  const {x,z,rotY}=landings[door],s=Math.sin(rotY),c=Math.cos(rotY);
  const p=tier.placements.find(o=>Math.hypot(o.x+3.77*s-x,o.z+3.77*c-z)<1e-4);
  assert.ok(p,'Flight '+door);
  probe.setMatrixAt(i,new Matrix4().compose(new Vector3(p.x,p.y,p.z),
    new Quaternion().setFromAxisAngle(new Vector3(0,1,0),p.rotY),new Vector3(p.scaleX,p.scaleY,p.scaleZ)));
}
function sampler(name){
  probe.name=name;
  return buildAthensCrowds(null,{neighborhoods:root},{people:false,animals:false}).walkableHeightAt;
}
const control=sampler('ordinary-floor-rule');
const fitted=sampler('neighborhoods:entry-stairs-12step:all-right');
for(const door of doors){
  const {x,z,rotY}=landings[door],s=Math.sin(rotY),c=Math.cos(rotY);
  const sample=(mm,fn)=>fn(x+(mm/1000-3.77)*s,z+(mm/1000-3.77)*c,'wheel');
  const misses=[];
  let largest=0,previous=sample(540,fitted),span=null;
  for(let mm=541;mm<=3770;mm++){
    const floor=sample(mm,fitted),plain=sample(mm,control),loss=floor-plain;
    largest=Math.max(largest,Math.abs(floor-previous));
    if(loss>.04){
      if(!span){span={first:mm,last:mm,drop:0};misses.push(span);}
      span.last=mm;
      span.drop=Math.max(span.drop,+loss.toFixed(4));
    }else span=null;
    previous=floor;
  }
  console.log(JSON.stringify({door,trace:routedLandings.indexOf(door),largest:+largest.toFixed(5),misses}));
  assert.ok(misses.length>0&&largest<.22,'Support across every step of flight '+door);
}

// The plate shows the two profiles at the tightest break and a full-flight
// section. The earlier angle test is applied to the very same stone geometry.
if(process.argv.includes('--plot')){
  const {execFileSync}=await import('node:child_process');
  const {existsSync,writeFileSync}=await import('node:fs');
  const ink='#163c33',brown='#aa4227',green='#126451',grid='#cdcec3';
  const regular='/System/Library/Fonts/Helvetica.ttc',serif='/System/Library/Fonts/Supplemental/Georgia.ttf';
  let draw='viewbox 0 0 1440 810\n';
  const label=(x,y,text,size=26,color=ink,font=regular)=>draw+="fill "+color+" stroke none font '"+font+"' font-size "+size+" text "+x+','+y+" '"+text+"'\n";
  const line=(points,color,w)=>draw+='fill none stroke '+color+' stroke-width '+w+' polyline '+points.join(' ')+'\n';
  draw+='fill #f3f1e6 stroke none rectangle 0,0 1440,810\n';
  label(55,56,'HOUSEHOLD ACCESS   /   TWO TURNED FLIGHTS',25,brown);
  label(53,120,'Where the foot lost the stone',52,ink,serif);
  label(1025,56,'MODEL SECTION   /   406 BCE',23,green);
  for(const [i,door] of doors.entries()){
    const {x,z,rotY}=landings[door],s=Math.sin(rotY),c=Math.cos(rotY);
    const sample=(mm,fn)=>fn(x+(mm/1000-3.77)*s,z+(mm/1000-3.77)*c,'wheel');
    const left=73+690*i,right=left+575,baseY=245,top=sample(540,fitted);
    label(left,187,'Landing '+door+'   /   Trace '+routedLandings.indexOf(door),28);
    draw+='fill #fcfcf6 stroke none rectangle '+[left-1,baseY-14,right+1,640]+'\n';
    for(let n=0;n<=2;n++){
      const y=baseY+n*150;line([[left,y],[right,y]],grid,1.5);label(left-47,y+8,(n?'−':'')+n,21);
    }
    const profiles=[[],[]];
    let largest=0;
    for(let mm=0;mm<=3770;mm++){
      const q=left+mm/3770*575,now=sample(mm,fitted),before=sample(mm,control);
      largest=Math.max(largest,now-before);
      profiles[0].push([q.toFixed(2),(baseY+(top-before)*150).toFixed(2)]);
      profiles[1].push([q.toFixed(2),(baseY+(top-now)*150).toFixed(2)]);
    }
    line(profiles[0],brown,2.5);
    line(profiles[1],green,4);
    label(left,678,'0 m',22);
    label(right-72,678,'3.77 m',22);
    label(left+103,677,'Largest false drop   '+largest.toFixed(3)+' m',23,brown);
  }
  line([[55,710],[1385,710]],grid,2);
  label(55,760,'Revised support',26,green);
  label(313,760,'Ordinary floor filter',26,brown);
  label(660,760,'Height relative to the upper landing, sampled every mm',25);
  const file='docs/coordination/visuals/stair-support-e6306cfa.png';
  const data=execFileSync('magick',['-size','1440x810','mvg:-','-strip','PNG24:-'],{input:draw,maxBuffer:8e6});
  if(existsSync(file))assert.ok(readFileSync(file).equals(data),'Do not overwrite the original measurement plate.');
  else writeFileSync(file,data,{flag:'wx'});
}
