// Isolated, eye-height studies of Agora and South Slope buildings. Use the
// same meshes and instance transforms as the production assembly.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import * as T from 'three/webgpu';
import {maidenGeometry,offlineMonument,visitMonument} from './monument-models.mjs';
import {reliefFigures} from './parthenon-bands.mjs';
import {buildNikeBastion} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {buildSouthCliffGeometry,buildAtticaCoreGeometry,buildAtticaBasinGeometry} from '../src/world/athens_terrain_mesh.js';
import {buildAsclepieion,buildCouncilHall,buildAgoraTholos,buildPropylaea,buildErechtheion,buildSouthStoa,buildOdeionOfPericles,buildPericleanTheatreOfDionysus} from '../src/world/athens_monuments.js';
import {getSculptedFigureGeometry} from '../src/world/athens_sculptures.js';
import {buildHephaisteion,hephaisteionPlan} from '../src/arch/hephaisteion.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {pebbleFloor} from '../src/arch/asclepieion-fittings.js';
import {studyDirectory} from './study-directory.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const sceneId=process.argv.find(a=>a.startsWith('--scene='))?.slice(8)??'council';
const sites={peripatos:'asclepieion',propylaea:'propylaea',erechtheion:'erechtheion',council:'south_stoa_i',hephaistos:'hephaisteion',odeion:'odeion_pericles',theatre:'theatre_dionysus'};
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
  const part={label,material,vertices:position.count,faces:indices.length/3};
  if(material==='MosaicFloor'&&g.attributes.uv){
    part.uv=true;
    blocks.push(g.attributes.uv.array);
  }
  if(material==='olive'||material==='garden'){
    const {color,uv}=g.attributes;
    const rgb=new Float32Array(position.count*3);
    for(let i=0;i<position.count;i++)rgb.set([color.getX(i),color.getY(i),color.getZ(i)],3*i);
    part.paint=true;
    blocks.push(rgb);
    if(material==='olive'){part.uv=true;blocks.push(uv.array)}
  }
  if(!material||!indices.length||indices.length%3||blocks.some(v=>v.BYTES_PER_ELEMENT!==4||!v.every(Number.isFinite)))
    throw Error('Invalid part '+label);
  writeFileSync(join(temp,parts.length+'.bin'),Buffer.concat(blocks.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
  parts.push(part);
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
  hall.updateMatrixWorld(true);
  const worldToSite=hall.matrixWorld.clone().invert();
  emit('Attica terrain','earth',buildAtticaCoreGeometry(),worldToSite);
  if(['peripatos','theatre','odeion'].includes(sceneId))
    emit('South cliff','karst',buildSouthCliffGeometry(),worldToSite);
  emit('Attica basin','hillside',buildAtticaBasinGeometry(),worldToSite);
  emit('Phaleron','sea',new T.PlaneGeometry(64000,64000).rotateX(-Math.PI/2),worldToSite);
  const palette={poros:'palePoros',plaster:'limewash',lintels:'cedar',boards:'darkTimber',
    ochre:sceneId==='theatre'?'pigmentOchre':'dadoRed',linen:'linenSack',clay:'smoothTerracotta',pavement:'flagstone',bronze:'bronze',
    earth:'earth',orchestra:'earth',fill:'palePoros',cedar:'cedar',frame:'darkTimber',pegs:'darkTimber',red:'dadoRed',
    blue:'tapestryBlueCloth',rope:'hempRope',pebble:'MosaicFloor',pottery:'terracottaPot',ash:'ashGray',slip:'atticBlackGloss',
    'draw-basin':'wellWater','painted-bands':'dadoRed','doorways-and-beams':'cedar',fasciae:'marbleTrim',
    ionic:'marbleTrim','sacred-olive':'olive','coffer-stars':'gold','coffer-blue':'egyptianBlue',
    'triglyphs-blue':'egyptianBlue',madder:'dadoRed'};
  if(sceneId==='erechtheion')palette['roof-pediment-cornices']='marbleTrim';
  function append(building){
    visitMonument(building,(label,g,pose,key)=>{
      const name=key+' '+label;
      const finish=/eleusinian/i.test(name)?'eleusinian':
        /^monument:approach-stairs-south-stoa/.test(label)?'limestone':
        /propylaea:marble|approach-(?:stairs|cheeks)-(?:propylaea|athena-nike)|propylaea:roof/.test(name)?'marbleTrim':palette[label.split(':').at(-1).replace(/^(?:skene|ikria)-/,'')]??
        (/madder/.test(name)?'dadoRed':/blue/.test(name)?'egyptianBlue':/timber|beam|rafter|planks|stairs|pins|worn|repair/i.test(name)?'cedar':/roof|tile|antefix|terracotta/i.test(name)?'terracottaRoof':
         /bronze/.test(name)?'bronze':/poros/.test(name)?'palePoros':/pentelic/.test(name)?'marbleTrim':'limestone');
      emit(label,finish,g,pose.premultiply(worldToSite));
    });
  }
  append(hall);
  if(sceneId==='propylaea')
    append(offlineMonument(()=>buildNikeBastion(reliefFigures())));
  if(sceneId==='council'){
    if(parts.filter(p=>p.label.endsWith('-columns')).length!==67)throw Error('Incomplete stoa');
    const old=offlineMonument(()=>buildCouncilHall(MONUMENTS_406BCE.old_bouleuterion_metroon));
    append(old);
    append(offlineMonument(()=>buildCouncilHall(MONUMENTS_406BCE.new_bouleuterion)));
    append(offlineMonument(buildAgoraTholos));
    const local=(...p)=>new T.Vector3(...p).applyMatrix4(old.matrixWorld).applyMatrix4(worldToSite).toArray();
    shot('lobby','Old council house',local(5.68,1.62,9.81),local(-4.82,1.42,5.14),57,11,4.3);
  }
}
async function peripatos(){
  await exportGroup(buildAsclepieion);
  exportPebbles();
  shot('porch','Ionic portico',[-11.7,1.68,3.54],[1,1.55,2.62],49,14.2,1.2);
  shot('room','Room II',[-1.25,1.48,.19],[-4.46,.81,-3.62],61,13,4.65);
  shot('court','Draw basin',[18.63,1.19,.65],[16.97,.045,-2.48],48,15,.5);
}
function exportPebbles(){
  const floor=pebbleFloor();
  for(const key of ['map','bumpMap']){
    const {data,width,height}=floor[key].image;
    writeFileSync(join(temp,key+'.rgba'),data);
    writeFileSync(join(temp,key+'.json'),JSON.stringify([width,height]));
  }
}
async function propylaea(){
  await exportGroup(buildPropylaea);
  shot('approach','Western ramp',[.64,.7,22.6],[0,5.1,5],54,14.2);
  shot('aisle','Ionic aisle',[.4,1.68,7.8],[0,5.7,-3],71,15,1);
  shot('north','Northern hall',[-10.94,1.68,13.22],[-14.53,2.5,14.77],66,13,1);
  shot('nike-west','Bastion of Athena Nike',[28.061,.749,42.899],[20.161,3.259,33.109],43,16.1,-.27);
  shot('nike-north','Parapet at the approach',[8.661,.549,38.299],[14.861,2.499,31.599],46,17.2,-.12);
}
async function erechtheion(){
  const caryatidScan=await maidenGeometry();
  await exportGroup(()=>buildErechtheion({caryatidScan}));
  shot('maidens','Maiden porch',[-15.7,1.072,-.2],[-8.35,3.42,-4.3],45,11);
  shot('grille','West grille',[3.9,-1.53,-13.7],[-.3,2.7,-9.25],54,14);
  shot('tree','Sacred olive',[.28,-1.53,-20.16],[-.8,-.51,-15.85],65,14);
  shot('grate','North pavement opening',[7.96,-1.53,-5.68],[6.66,-3.05,-5.07],62,11.75,1.4);
  shot('light','Open coffer',[7.96,-1.53,-5.68],[6.66,5.75,-5.07],62,11.75,.72);
  shot('north','North columns',[9.5,-1.53,-4.07],[5.15,.1,-7],62,13);
  shot('gables','Gable fields and marble cornices',[17.499,1.805,-21.002],[4.452,4.05,-8.446],46,16.4);
}
async function odeion(){
  await exportGroup(buildOdeionOfPericles);
  if(!parts.some(p=>p.label==='Odeion:slopes'))throw Error('Missing roof');
  shot('facade','South facade',[-48,1,83],[0,9,12],37,14);
  shot('porch','South porch',[-24,1.68,31],[8,2.9,31],56,13.2,.85);
  shot('door','The main doors',[-5.51,1.68,32.77],[-3.11,2,28.38],58,13.4,.8);
  shot('tiles','Tile courses',[36,7.2,39],[24,11.1,28],43,10);
}
async function theatre(){
  await exportGroup(buildPericleanTheatreOfDionysus);
  if(!parts.some(p=>p.label==='theatre:skene-frame'))throw Error('Missing stage');
  shot('audience','Audience seating',[2.85,1.905,8.10],[0,4.5,-13.15],48,11.4);
  shot('stage','From the orchestra',[6.2,1.79,4.4],[0,2.4,18.4],47,16.7,.6);
  shot('backstage','Backstage',[0,1.87,19.4],[3.6,1.61,22.4],64,12,1.45);
  shot('rig','Stage rigging',[-5.6,1.87,26.05],[4.4,3.1,23.34],41,14.8,.5);
}
async function southStoa(){
  await exportGroup(buildSouthStoa);
  if(parts.some(p=>p.material==='MosaicFloor'))exportPebbles();
  shot('portico','Two colonnades',[-39.12,2,.31],[-9,1.53,1.2],51,6.8,2.16);
  shot('room','Dining room V',[-16.62,1.94,-2.78],[-15.79,1.08,-5.44],59,10.2,6.25);
  shot('terrace','Approach',[-46,-2.416,22],[-22,1.88,4.82],44,7.55);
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
  await ({peripatos,propylaea,erechtheion,council:southStoa,hephaistos:hephaisteion,theatre,odeion})[sceneId]();
  if(!parts.some(p=>p.label==='Attica terrain'))emit('Study floor','beatenEarthTavern',new T.PlaneGeometry(200,200).rotateX(-Math.PI/2)
    .translate(0,({peripatos:-.45,propylaea:-2.35,erechtheion:-4.2,council:-.65,hephaistos:-.64,theatre:-.13,odeion:-.9})[sceneId],0));
  const study='Separate monument with proxy finishes and local daylight. No live timing.';
  writeFileSync(join(temp,'street.json'),JSON.stringify({sceneId,shots,parts,center:[0,0,0],study}));
  console.log(sceneId,parts.length,'parts',parts.reduce((n,p)=>n+p.faces,0),'triangles',shots.length,'shots');
  if(!process.argv.includes('--check')){
    const folder=studyDirectory(join(root,'out/city-loop'),sceneId+(draft?'-draft':''));
    const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
    execFileSync(blender,['-b','-t','8','--factory-startup','--disable-autoexec','--python-exit-code','1',
      '--python',join(root,'pipeline/cart_study.py'),'--',temp,folder,...(draft?['--draft']:[])],{stdio:'inherit'});
  }
}finally{rmSync(temp,{recursive:true,force:true})}
