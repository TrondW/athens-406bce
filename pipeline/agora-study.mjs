// Isolated, eye-height studies of Agora and South Slope buildings. Use the
// same meshes and instance transforms as the production assembly.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import * as T from 'three/webgpu';
import {offlineMonument,visitMonument} from './monument-models.mjs';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {buildSouthStoa,buildOdeionOfPericles,buildPericleanTheatreOfDionysus} from '../src/world/athens_monuments.js';
import {getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {buildHephaisteion,hephaisteionPlan} from '../src/arch/hephaisteion.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {studyDirectory} from './study-directory.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const sceneId=process.argv.find(a=>a.startsWith('--scene='))?.slice(8)??'council';
const sites={council:'south_stoa_i',hephaistos:'hephaisteion',odeion:'odeion_pericles',theatre:'theatre_dionysus'};
if(!Object.hasOwn(sites,sceneId))throw Error('Unknown monument study '+sceneId);
const yaw=bearingToRotY(MONUMENTS_406BCE[sites[sceneId]].bearingDeg);
const draft=process.argv.includes('--draft'),parts=[],shots=[];
const temp=mkdtempSync(join(tmpdir(),'athens-agora-'));
function shot(id,subject,eye,aim,vfov,hour,exposure=.25){
  const d=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour:hour}).sun.dir;
  const sun=new T.Vector3(...d).applyAxisAngle(new T.Vector3(0,1,0),-yaw).toArray();
  shots.push({id,subject,eye,aim,vfov,hour,sun,exposure,samples:exposure>1?32:16});
}
function emit(label,material,source,transform){
  const g=transform?source.clone().applyMatrix4(transform):source;
  if(!g.attributes.normal)g.computeVertexNormals();
  const {position,normal}=g.attributes;
  const indices=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:position.count},(_,i)=>i);
  const blocks=[position.array,normal.array,indices];
  if(!material||!indices.length||indices.length%3||blocks.some(v=>v.BYTES_PER_ELEMENT!==4||!v.every(Number.isFinite)))
    throw Error('Invalid part '+label);
  writeFileSync(join(temp,parts.length+'.bin'),Buffer.concat(blocks.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
  parts.push({label,material,vertices:position.count,faces:indices.length/3});
}
async function exportGroup(build){
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>{
      if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Unexpected terrain resource');
      return new Response(readFileSync(join(root,path)));
    };
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const hall=offlineMonument(build);
  const palette={poros:'palePoros',plaster:'limewash',lintels:'cedar',boards:'darkTimber',
    ochre:sceneId==='theatre'?'pigmentOchre':'dadoRed',linen:'linenSack',clay:'smoothTerracotta',pavement:'flagstone',bronze:'bronze',
    earth:'earth',fill:'palePoros',cedar:'cedar',frame:'darkTimber',pegs:'darkTimber',red:'dadoRed',
    blue:'tapestryBlueCloth',rope:'hempRope'};
  visitMonument(hall,(label,g,pose,key)=>{
    const name=key+' '+label;
    const finish=palette[label.split(':').at(-1).replace(/^skene-/,'')]??
      (/timber|beam|rafter/i.test(name)?'cedar':/roof|tile|antefix|terracotta/i.test(name)?'terracottaRoof':
       /bronze/.test(name)?'bronze':/poros/.test(name)?'palePoros':/pentelic/.test(name)?'marbleTrim':'limestone');
    emit(label,finish,g,pose);
  },{local:true});
}
async function odeion(){
  await exportGroup(buildOdeionOfPericles);
  if(!parts.some(p=>p.label==='Odeion:slopes'))throw Error('Missing roof');
  shot('facade','South facade',[-48,1,83],[0,9,12],37,14);
  shot('porch','South porch',[-24,1.68,31],[8,2.9,31],56,13.2,.85);
  shot('tiles','Tile courses',[36,7.2,39],[24,11.1,28],43,10);
}
async function theatre(){
  await exportGroup(buildPericleanTheatreOfDionysus);
  if(!parts.some(p=>p.label==='theatre:skene-frame'))throw Error('Missing stage');
  shot('stage','From the orchestra',[6.2,1.79,4.4],[0,2.4,18.4],47,16.7,.6);
  shot('backstage','Backstage',[0,1.87,19.4],[3.6,1.61,22.4],64,12,1.45);
  shot('rig','Stage rigging',[-5.6,1.87,26.05],[4.4,3.1,23.34],41,14.8,.5);
}
async function southStoa(){
  await exportGroup(buildSouthStoa);
  if(parts.filter(p=>p.label.endsWith('-columns')).length!==67)throw Error('Incomplete stoa');
  shot('portico','Two colonnades',[-38,2,4.8],[-7,1.65,4.9],51,6.8,1.36);
  shot('room','Dining room V',[-16.62,1.94,-2.78],[-15.79,1.08,-5.44],59,10.2,5.9);
  shot('terrace','Approach',[-48,1.1,20],[-19,2.3,5],39,6.7);
}
function hephaisteion(){
  const B=buildHephaisteion({figure:getSculptedFigureGeometry});
  const palette={marble:'marbleTrim',patina:'bronze',bronze:'bronze',gilt:'gold',gold:'gold',
    interior:'limewash',roof:'marbleTrim',paving:'marbleTrim',dome:'bronze'};
  for(const [key,mb] of Object.entries(B.mb))if(!mb.empty)emit(key,palette[key],mb.geometry());
  for(const [key,part] of B.inst)for(const matrix of part.matrices)emit(key,palette[part.matKey],part.geometry,matrix);
  if(parts.filter(p=>p.label.startsWith('cult-')).length!==2)throw Error('Missing bronze figures');
  const eye=hephaisteionPlan().floorY+1.68;
  shot('east','Eastern steps',[-13.5,1.64,30.8],[0,4.8,8],43,7.65);
  shot('porch','East porch',[.08,eye,13.26],[0,2.35,-3.7],55,7.65,.5);
  shot('hall','Cult chamber',[.64,eye,4],[0,2.35,-4.2],47,7.65,3.0);
}
try{
  await ({council:southStoa,hephaistos:hephaisteion,theatre,odeion})[sceneId]();
  emit('Study floor','beatenEarthTavern',new T.PlaneGeometry(200,200).rotateX(-Math.PI/2)
    .translate(0,({council:-.65,hephaistos:-.64,theatre:-.13,odeion:-.9})[sceneId],0));
  const study='Isolated monument. Proxy finishes, level ground and a local daylight study. No live timing.';
  writeFileSync(join(temp,'street.json'),JSON.stringify({sceneId,shots,parts,center:[0,0,0],study}));
  console.log(sceneId,parts.length,'parts',parts.reduce((n,p)=>n+p.faces,0),'triangles',shots.length,'shots');
  if(!process.argv.includes('--check')){
    const folder=studyDirectory(join(root,'out/city-loop'),sceneId+(draft?'-draft':''));
    const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
    execFileSync(blender,['-b','-t','8','--factory-startup','--disable-autoexec','--python-exit-code','1',
      '--python',join(root,'pipeline/cart_study.py'),'--',temp,folder,...(draft?['--draft']:[])],{stdio:'inherit'});
  }
}finally{rmSync(temp,{recursive:true,force:true})}
