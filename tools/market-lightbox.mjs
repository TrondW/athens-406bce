// Compare each web capture with its saved Blender camera. No pixel
// warping or exposure matching. The 8:5 Cycles frame is centre cropped.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {matchesCamera} from './city-match.mjs';
import {verifiedFrame} from './city-archive.mjs';
import {stillCamera} from './market-camera.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const embed=(file,ext)=>'data:image/'+ext+';base64,'+readFileSync(file,'base64');
const args=process.argv.slice(2);
const label=args[0]?.startsWith('--name=')?args.shift().slice(7):null;
if(label!==null&&!/^[a-z0-9-]{1,38}$/.test(label))throw Error('Invalid comparison label');
if(!args.length||args.length%2||args.some(s=>!/^[a-z0-9-]{1,50}$/.test(s)))throw Error('Use pairs of Blender study and WebGPU round names');
const shots=[];
let tableHeight;
for(let i=0;i<args.length;i+=2){
  const study=args[i],round=args[i+1];
  const folder=join(root,'out','market-light',study);
  const live=join(root,'out','city-review','market',round);
  const r=JSON.parse(readFileSync(join(live,'capture.json'),'utf8'));
  const shot=r.frames.find(f=>f.id==='study');
  if(r.scene!=='market'||r.round!==round||r.backend!=='WebGPU'||!shot?.post||r.width!==1440||r.height!==810)
    throw Error('Missing game reference for '+round);
  const log=execFileSync(blender,['-b','--factory-startup','--disable-autoexec',join(folder,'Athens-Market.blend'),
    '--python-exit-code','1','--python',join(root,'pipeline','market_camera.py')],{encoding:'utf8'});
  const camera=JSON.parse(log.split('\n').find(s=>s.startsWith('MARKET_CAMERA ')).slice(14));
  const fov=360/Math.PI*Math.atan(camera.sensor*r.height/(2*camera.lens*r.width));
  // The Cycles origin is on the tabletop, directly below the jar.
  // Earlier runs saved the optical centre but not the table height.
  // Infer that height once, then require it to agree across both hours.
  tableHeight??=shot.origin?.[1]??shot.eye[1]-stillCamera.eye[1];
  const origin=shot.origin??[221.995,tableHeight,59.99];
  const eye=camera.eye.map((x,j)=>x+origin[j]);
  if(!matchesCamera(shot,{...camera,eye,fov})||camera.sun.some((x,j)=>Math.abs(x-shot.sun[j])>.0001)||
     Math.abs(stillCamera.lens-camera.lens)>.01||camera.width/camera.height>r.width/r.height||!camera.packed)
    throw Error('Check registration, sun direction or packing for '+study);
  const minutes=Math.round(camera.hour*60);
  const time=[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':');
  console.log(time,study,round,camera.lens+' mm',camera.width+' × '+camera.height);
  shots.push({time,study,round,lens:camera.lens,aperture:camera.aperture,
    direct:embed(join(folder,'direct.png'),'png'),bounce:embed(join(folder,'bounce.png'),'png'),
    game:'data:image/jpeg;base64,'+verifiedFrame(live,shot).toString('base64')});
}
const page=readFileSync(new URL('market-lightbox.html',import.meta.url),'utf8');
const target=join(root,'out','market-light',args[0],label?'Athens-Light-'+label+'.html':'Athens-Light.html');
writeFileSync(target,page.replace('/*SHOTS*/[]',()=>JSON.stringify(shots)));
console.log(target);
