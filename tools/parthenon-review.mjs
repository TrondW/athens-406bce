// Pair the last visit with the reference camera and link the original video.
// The report only depends on files in out/, so file previews work offline.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {verifiedFrame} from './city-archive.mjs';
import {matchesCamera} from './city-match.mjs';
const root=fileURLToPath(new URL('../out/',import.meta.url));
const [round,earlier='portico',alternate,east]=process.argv.slice(2);
function archive(name){
  if(!/^[a-z0-9-]+$/.test(name))throw Error('Use archived view names');
  const folder=join(root,'city-review','parthenon',name);
  const shot=JSON.parse(readFileSync(join(folder,'capture.json'),'utf8'));
  if(shot.scene!=='parthenon'||shot.round!==name||!shot.visible)throw Error('Mismatched shot');
  const frame=shot.frames.find(v=>v.id==='approach');
  verifiedFrame(folder,frame);
  return {frame,shot};
}
const {frame,shot}=archive(round);
if(!matchesCamera(frame,archive(earlier).frame))throw Error('Different times, lenses or positions');
const folder=join(root,'parthenon');
const scene=JSON.parse(readFileSync(join(folder,'stone.json'),'utf8'));
if(scene.views.approach.hour!==frame.hour)throw Error('Different Blender light');
for(const name of ['west','frieze','porch','approach','treasury','sanctuary','attic','bearing']){
  if(!existsSync(join(folder,name+'.png')))throw Error('Render '+name);
}
if(!existsSync(join(root,'city-review/parthenon',round,'Walk-Audio.mp4')))throw Error('Missing audio walk');
let lightButton='';
if(alternate){
  const other=archive(alternate).frame;
  if(frame.hour===other.hour||!matchesCamera(frame,{...other,hour:frame.hour}))
    throw Error('Use the same position and lens at a different hour');
  const mins=Math.round(60*other.hour);
  const time=[Math.floor(mins/60),mins%60].map(v=>String(v).padStart(2,'0')).join(':');
  lightButton='<button aria-pressed="false" data-image="../city-review/parthenon/'+alternate+'/approach.jpg">Game · '+time+'</button>';
}
const info={round,earlier,lightButton,fps:shot.ascent.climb.fps.toFixed(1),rise:shot.ascent.rise.toFixed(2),
    seconds:(shot.ascent.climb.ms/1000).toFixed(1),steps:shot.ascent.climbSteps??shot.ascent.footsteps.length,peak:Math.round(shot.ascent.climb.worst)};
if(east){
  const {shot:inside}=archive(east);
  if(inside.film!=='east'||!inside.east||inside.people!==false||shot.people!==false||shot.film!=='west')
    throw Error('Use complementary city-only walks');
  const video=join(root,'city-review/parthenon',east,'Walk-Audio.mp4');
  execFileSync('ffmpeg',['-v','error','-nostdin','-y','-sseof','-0.82','-i',video,
    '-frames:v','1','-q:v','2',join(folder,'East.jpg')]);
  const metres=inside.east.inward.displacement;
  Object.assign(info,{east,metres:metres.toFixed(1),eastFps:inside.east.inward.fps.toFixed(1),
    eastPeak:Math.round(inside.east.inward.worst)});
}
const html=readFileSync(new URL('parthenon-review.html',import.meta.url),'utf8');
writeFileSync(join(folder,'Parthenon.html'),html.replace(/<!-- east -->([\s\S]*?)<!-- end east -->/g,(_,block)=>east?block:'').replace(/\{\{(\w+)\}\}/g,(_,k)=>info[k]));
