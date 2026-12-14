// Hand the actual wheel profiles, brush masks, flower stems and first
// dedication to Cycles. Use a DEM patch under the isolated composition.
import {studyDirectory} from './study-directory.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {PNG} from 'pngjs';
import {PlaneGeometry} from 'three/webgpu';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {offerings,offeringForms,brushwork} from '../src/living/offerings.js';
import {votiveCuttings} from '../src/living/market-garden.js';
import {prizeParts} from '../src/city/athens_roads.js';
import {ANCIENT_ROADS} from '../src/city/athens_master_plan.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const hour=Number(process.env.HOUR??16.65),name=process.env.STUDY||'cuttings';
if(!(hour>=0&&hour<24&&/^[a-z0-9-]{1,40}$/.test(name)))throw Error('Invalid study parameters');
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
let out=join(root,'out','offerings',name);
const original=globalThis.fetch;
try{
  globalThis.fetch=async path=>{
    if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Unknown elevation file');
    return new Response(readFileSync(join(root,path)));
  };
  await loadAthensTerrain();
}finally{globalThis.fetch=original}

const temp=mkdtempSync(join(tmpdir(),'athens-pottery-'));
const x0=219.15,z0=55.1,y0=heightAt(x0,z0);
const elevation=(x,z)=>heightAt(x,z)-y0;
const parts=[];
function save(name,g){
  const {position:p,normal,uv}=g.attributes;
  const index=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:p.count},(_,i)=>i);
  const attributes=['earth','slip','color'].filter(a=>g.attributes[a]);
  const blocks=[index,p.array,normal.array,uv.array,...attributes.map(a=>g.attributes[a].array)];
  writeFileSync(join(temp,name+'.bin'),Buffer.concat(blocks.map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
  parts.push({name,attributes,n:p.count,count:index.length});
}

try{
  const floor=(x,z)=>elevation(x,z)+.014;
  save('Attic ware',offeringForms(floor).translate(-x0,0,-z0));
  save('Fresh stems',votiveCuttings(floor,offerings).geometry.translate(-x0,0,-z0));
  const surface=new PlaneGeometry(18,18,64,64).rotateX(-Math.PI/2);
  const p=surface.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,elevation(x0+p.getX(i),z0+p.getZ(i)));
  surface.computeVertexNormals();
  save('Gravel',surface);
  const [ex,ez]=ANCIENT_ROADS.find(r=>r.id==='street_of_tripods').pts[1];
  const yaw=Math.atan2(ex-218,ez-62);
  const x=218+(ex-218)*.75+4.6*Math.cos(yaw);
  const z=62+(ez-62)*.75-4.6*Math.sin(yaw);
  const lower=Math.min(...[-1.15,1.15].flatMap(i=>[-1.15,1.15].map(j=>elevation(x+i,z+j))));
  const y=Math.min(elevation(x,z)-.04,lower+.30);
  for(const [i,g] of prizeParts().entries())save(['Pentelic','Moulding','Bronze','Gilding'][i],g.rotateY(yaw).translate(x-x0,y,z-z0));
  const {data,width,height}=brushwork().image;
  const mask=new PNG({width,height});
  for(let i=0;i<data.length;i++)mask.data.writeUInt32BE((data[i]?0xffffffff:0xff),4*((height-1-Math.floor(i/width))*width+i%width));
  writeFileSync(join(temp,'mask.png'),PNG.sync.write(mask));
  const {sun}=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour:hour});
  writeFileSync(join(temp,'scene.json'),JSON.stringify({parts,sun:sun.dir,hour,assets:join(root,'external_assets','pbr')}));
  if(!process.argv.includes('--check')){
    out=studyDirectory(join(root,'out','offerings'),name);
    execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1',
      '--python',join(root,'pipeline/offerings_study.py'),'--',temp,out,...process.argv.slice(2)],{stdio:'inherit'});
  }
  console.log(parts.map(p=>[p.name,p.count/3]),out);
} finally {rmSync(temp,{recursive:true,force:true})}
