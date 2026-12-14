// Run with node pipeline/market-study.mjs [--draft]. No browser or live save
// needed. Convert the static game geometry from Y-up to Blender Z-up, with
// the origin on the table, directly under the hydria.
import {studyDirectory} from './study-directory.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Group, Matrix4, Mesh } from 'three/webgpu';
import { PLYExporter } from 'three/addons/exporters/PLYExporter.js';
import { applyStallLight } from '../src/living/stall-light.js';
import { gardenReturnSignature, readGardenReturn } from '../src/living/garden-sun.js';
import { tableSpec } from '../src/living/trestle.js';
import { readReeds } from '../src/living/reeds.js';
import { computeAthensSkyState, DEFAULT_DATE_406BCE } from '../src/geo/ephemeris.js';
import { atStand } from '../src/living/market-arrival.js';
import { stillCamera } from '../tools/market-camera.js';
import { buildFestival } from '../src/living/festival.js';
import { hydriaGeometry } from '../src/living/market.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const bake = process.argv.includes('--bake');
const undersides = process.argv.includes('--undersides');
if(bake && undersides) throw Error('Run --bake and --undersides in separate study directories');
const draft = bake || undersides || process.argv.includes('--draft');
const label = process.env.STUDY || (draft ? 'draft' : 'final');
if (!/^[a-z0-9-]{1,40}$/.test(label)) throw new Error('Invalid study name');
const photo = join(root, 'external_assets/market/hydria-250552.jpg');
if (!existsSync(photo)) throw new Error('Missing hydria photograph. Run python3 pipeline/fetch_market.py first.');
const blender = process.env.BLENDER || (process.platform === 'darwin' ?
  '/Applications/Blender.app/Contents/MacOS/Blender' : 'blender');
const reeds = readReeds(readFileSync(join(root, 'src/data/market_reeds.bin')));
// The captured support patch is small enough to keep with the exporter.
// New studies can also read a later camera archive without replacing it.
function supportPatch(round){
  if(!round)return JSON.parse(readFileSync(join(root,'pipeline/market-levels.json'),'utf8'));
  if(!/^[a-z0-9-]{1,38}$/.test(round))throw Error('Invalid capture name');
  const record=JSON.parse(readFileSync(join(root,'out/city-review/market',round,'capture.json'),'utf8'));
  const shot=record.frames.find(f=>f.id==='study');
  if(record.scene!=='market'||record.round!==round||!shot?.supports?.length)
    throw Error('Missing stall support elevations');
  return {round,origin:shot.origin,supports:shot.supports};
}
const {round:measured,origin,supports}=supportPatch(process.env.MARKET_CAPTURE);
const levels=new Map();
for(const [x,z,y] of supports){
  const height=y-origin[1]+tableSpec.h;
  if(!Number.isFinite(height)||Math.abs(height)>2)throw Error('Unexpected ground height');
  levels.set(x+','+z,height);
}
function floor(x,z){
  if(!atStand(x,z))return 0;
  const h=levels.get(x+','+z);
  if(h===undefined)throw Error('Missing captured ground at '+x+','+z);
  return h;
}
if(Math.abs(floor(tableSpec.x,tableSpec.z))>.0001)throw Error('Table origin mismatch');
console.log('Ground relative to table at awning and lower pot',floor(221.33,57.13),floor(221.65,59.81));
const festival = buildFestival(floor, {addCylinder() {}}, reeds);
await festival.ready;
const stand = new Group();
stand.add(festival.group.getObjectByName('Tripods:fruit-vendor'),
  festival.group.getObjectByName('Tripods:market-garden'),
  ...festival.group.children.filter(obj=>obj.name==='Tripods:reeds'));
if (stand.children.length!==4) throw new Error('Tripods market mesh was not generated');
const wood = festival.group.getObjectByName('Tripods:wood');
const jar = new Mesh(hydriaGeometry());
jar.rotation.y = -1.01;
stand.position.set(-221.995, -tableSpec.h, -59.99);
wood.position.add(stand.position);
const ply = new PLYExporter();
const output = studyDirectory(join(root,'out','market-light'),label);
const temp = mkdtempSync(join(tmpdir(), 'athens-stall-'));
try {
  const localSolarHour=Number(process.env.HOUR??15.25);
  if (!(localSolarHour>=0 && localSolarHour<24)) throw Error('Invalid study hour');
  const {sun}=computeAthensSkyState({...DEFAULT_DATE_406BCE,localSolarHour});
  writeFileSync(join(temp, 'camera.json'), JSON.stringify({...stillCamera,localSolarHour,sun:sun.dir,measured}));
  writeFileSync(join(temp, 'wood.json'), JSON.stringify({...tableSpec,center:wood.position.toArray(),
    textures:join(root,'external_assets/pbr/rough_wood')}));
  for (const [name, mesh] of [['stall', stand], ['hydria', jar], ['wood', wood]]) {
    mesh.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2));
    mesh.updateMatrixWorld(true);
    const buffer = ply.parse(mesh, null, {binary: true, littleEndian: true,
      excludeAttributes: name === 'stall' ? ['uv'] : []});
    writeFileSync(join(temp, name + '.ply'), Buffer.from(buffer));
  }
  const garden=stand.getObjectByName('Tripods:market-garden');
  // PLY has no scalar channel for transmission. Keep a sidecar in the
  // same traversal order, including its own positions to verify the import.
  const layers=[];
  stand.traverse(obj=>{
    if(!obj.isMesh)return;
    const {position,tissue,uv}=obj.geometry.clone().applyMatrix4(obj.matrixWorld).attributes;
    const data=Buffer.alloc(position.count*24);
    for(let i=0;i<position.count;i++){
      const k=i*24;
      data.writeFloatLE(position.getX(i),k);
      data.writeFloatLE(position.getY(i),k+4);
      data.writeFloatLE(position.getZ(i),k+8);
      data.writeFloatLE(tissue?.getX(i)??0,k+12);
      // u is the phase and v the displacement on garden vertices only.
      data.writeFloatLE(tissue?uv.getX(i):0,k+16);
      data.writeFloatLE(tissue?uv.getY(i):0,k+20);
    }
    layers.push(data);
  });
  writeFileSync(join(temp,'translucency.bin'),Buffer.concat(layers));
  if(bake || undersides){
    // Supply evaluated positions and normals in exact renderer vertex order.
    // Importers may weld, split or reorder vertices at UV discontinuities.
    if(undersides){
      const mask=Uint8Array.from(garden.geometry.attributes.tissue.array,t=>Number(t>0));
      const header=Buffer.alloc(12);
      header.write('BCK1');
      header.writeUInt32LE(mask.length,4);
      header.writeUInt32LE(gardenReturnSignature(garden.geometry),8);
      writeFileSync(join(temp,'sheet.bin'),Buffer.concat([header,mask]));
    }
    const targets=[jar,garden,wood,...stand.children.filter(o=>o.name==='Tripods:reeds')];
    const sizes=targets.map(o=>o.geometry.attributes.position.count);
    const header=4*(sizes.length+1);
    const samples=Buffer.alloc(header+sizes.reduce((n,a)=>n+a*24,0));
    samples.write('SKY2');
    let offset=header;
    for(const [i,obj] of targets.entries()){
      samples.writeUInt32LE(sizes[i],4+4*i);
      const g=obj.geometry.clone().applyMatrix4(obj.matrixWorld);
      const {position,normal}=g.attributes;
      for(let j=0;j<sizes[i];j++)for(const attr of [position,normal]){
        for(let k=0;k<3;k++) {samples.writeFloatLE(attr.array[j*3+k],offset);offset+=4;}
      }
    }
    writeFileSync(join(temp,'samples.bin'),samples);
  }
  execFileSync(blender, ['--background', '--factory-startup', '--disable-autoexec',
    '--python-exit-code', '1', '--python', join(root, 'pipeline/market_study.py'),
    '--', temp, output, photo, undersides ? 'undersides' : bake ? 'bake' : draft ? 'draft' : 'final'], {stdio: 'inherit'});
  if(undersides){
    const data=readFileSync(join(output,'reverse.bin'));
    readGardenReturn(garden.geometry,data);
    writeFileSync(join(root,'src/data/garden-return.bin'),data);
  }
  if (bake) {
    const bytes=readFileSync(join(output,'visibility.bin'));
    if(bytes.length!==tableSpec.columns*tableSpec.rows) throw Error('Invalid visibility bake');
    const transfer=readFileSync(join(output,'transfer.bin'));
    applyStallLight([jar,stand.getObjectByName('Tripods:market-garden'),wood,...stand.children.filter(o=>o.name==='Tripods:reeds')],transfer);
    writeFileSync(join(root,'src/data/market_transfer.bin'),transfer);
    writeFileSync(join(root,'src/data/market_contact.bin'),bytes);
  }
} finally {
  rmSync(temp, {recursive: true, force: true});
}

// Embed the PNGs so the comparison also works offline as a single file.
const template = readFileSync(join(root, 'pipeline/market-study.html'), 'utf8');
const page = template.replace(/src="(direct|bounce)\.png"/g, (_, name) => {
  const image = readFileSync(join(output, name + '.png'), 'base64');
  return 'src="data:image/png;base64,' + image + '"';
});
writeFileSync(join(output, 'Market-Light.html'), page);
console.log(join(output, 'Market-Light.html'));
