// Trace short rays through the actual moving plants in their rest pose.
// Use the renderer's Y-up coordinates throughout. The ray test needs no camera.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,renameSync} from 'node:fs';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {tableSpec} from '../src/living/trestle.js';
import {gardenMesh} from '../src/living/market-garden.js';
import {gardenSignature,readGardenSun} from '../src/living/garden-sun.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const g=gardenMesh(tableSpec.h,0).geometry;
const p=g.attributes.position;
const face=Uint32Array.from(g.index.array);
const path=join(root,'src/data/garden-sun.bin');
const tmp=mkdtempSync(join(tmpdir(),'athens-sun-'));
try{
  const sun=[7,9,10.5,12,13.5,15.25,16.5,18].map(localSolarHour=>
    computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour}).sun.dir);
  writeFileSync(join(tmp,'manifest.json'),JSON.stringify({sun,count:p.count,signature:gardenSignature(g)}));
  writeFileSync(join(tmp,'mesh.bin'),Buffer.concat([Buffer.from(p.array.buffer),Buffer.from(face.buffer)]));
  execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1','-P',
    join(root,'pipeline/garden_sun.py'),'--',tmp],{stdio:'inherit'});
  const data=readFileSync(join(tmp,'sun.bin'));
  readGardenSun(g,data);
  writeFileSync(path+'.tmp',data);
  renameSync(path+'.tmp',path);
}finally{rmSync(tmp,{recursive:true,force:true})}
