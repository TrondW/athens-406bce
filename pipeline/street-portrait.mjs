// Reassemble a saved pair of Blender studies at a measured WebGPU pose.
// node pipeline/street-portrait.mjs <market study> <Damon study> <capture> [--draft]
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {studyDirectory} from './study-directory.mjs';
import {verifiedFrame} from '../tools/city-archive.mjs';

const root=fileURLToPath(new URL('../out/',import.meta.url));
const args=process.argv.slice(2);
const before=args.find(arg=>arg.startsWith('--grip-before='))?.slice(14);
const [market,portrait,round,mode]=args.filter(arg=>!arg.startsWith('--grip-before='));
if(![market,portrait,round,...(before==null?[]:[before])].every(s=>s&&/^[a-z0-9-]{1,40}$/.test(s))||
   (mode&&mode!=='--draft'))throw Error('Expected market study, portrait study and capture names');
const draft=mode==='--draft';
const review=join(root,'city-review','copyist',round);
const record=JSON.parse(readFileSync(join(review,'capture.json')));
if(record.scene!=='copyist'||record.round!==round||record.backend!=='WebGPU'||
   record.errors.length||record.failedResources.length||record.width!==1440||record.height!==810)
  throw Error('Expected a clean native copyist capture');
const frames=['conversation','portrait'].map(id=>record.frames.find(f=>f.id===id));
for(const f of frames){
  if(f?.actor?.id!=='damon'||!f.origin||!f.post||!f.sun||f.hour!==frames[0].hour)
    throw Error('Capture the two portrait cameras together with actor placement enabled');
}
const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender');
const output=studyDirectory(join(root,'street-portrait'),round+(draft?'-test':''));
writeFileSync(join(output,'shots.json'),JSON.stringify(frames,null,2));
execFileSync(blender,['-b','--factory-startup','--disable-autoexec','--python-exit-code','1',
  join(root,'market-light',market,'Athens-Market.blend'),'-P',fileURLToPath(new URL('./street_portrait.py',import.meta.url)),
  '--',join(root,'copyist',portrait,'Athens-Copyist.blend'),output,draft?'draft':'final'],{stdio:'inherit'});
const optics=JSON.parse(readFileSync(join(output,'optics.json')));
const encode=(file,format='png')=>'data:image/'+format+';base64,'+readFileSync(file,'base64');
const shots=frames.map((frame,i)=>({
  title:'Damon at the flower stall',time:i?'Street view':'Conversation',
  lens:optics[i].lens.toFixed(1),aperture:optics[i].aperture,study:portrait,round,
  description:'Both cameras use the captured field of view, position and sun. Blender approximates Damon’s pose against a simplified stall and wall. The game includes his live expression, street furnishings and camera effects.',
  lightNote:'Compare the shadow under the beard, the linen at the neck and the reflected light on the blue mantle. Only the diffuse bounce limit changes.',
  game:'data:image/jpeg;base64,'+verifiedFrame(review,frame).toString('base64'),
  direct:encode(join(output,frame.id+'-direct.png')),
  bounce:encode(join(output,frame.id+'-bounce.png')),
}));
if(before)shots.push({
  time:'Hand study',labels:['Original fingers','Repaired grip'],aspect:'1440 / 1000',
  description:'Compare the curled fingertips below the paper and the position of the thumb. Both Cycles renders use the same spindle, camera and studio lighting.',
  source:'60 mm · Blender Cycles · '+before+' and '+portrait,
  bounce:encode(join(root,'copyist',before,'Grip.png')),
  game:encode(join(root,'copyist',portrait,'Grip.png')),
});
const template=readFileSync(new URL('../tools/market-lightbox.html',import.meta.url),'utf8');
const path=join(output,'Athens-Portrait.html');
writeFileSync(path,template.replace('/*SHOTS*/[]',()=>JSON.stringify(shots).replaceAll('<','\\u003c')));
console.log(path);
