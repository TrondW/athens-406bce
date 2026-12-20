// A portable set of full-resolution pairs for close inspection. Only use
// a dissolve when the camera, sunlight, output format and cast agree.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifiedFrame} from './city-archive.mjs';
import {samePopulation,matchesCamera} from './city-match.mjs';

const root=fileURLToPath(new URL('../out/city-review/',import.meta.url));
const [city,cast]=process.argv.slice(2);
if(![city,cast].every(v=>v&&/^[a-z0-9-]+$/.test(v)))throw Error('Supply architecture and cast rounds');
const views=[
  ['copyist','conversation','Damon','Look at the eyes, beard, dyed wool and bronze clasp as Damon turns toward the visitor.','safflower'],
  ['copyist','myrto','Myrto','Follow the edge of the mantle down to the hands and the rim of the basket.','safflower'],
  ['parthenon','v014','Parthenon','Look between the columns at the statue and the figure of Nike on the outstretched hand.','daybreak'],
  ['weavers-house','inside','The loom','Compare the pattern at each edge of the hanging cloth and the contact beneath the baskets.','tamarisk'],
  ['bakery-of-kriton','inside','Kriton’s bakery','Inspect the opening of the oven and the shape and placement of firewood below it.','daybreak'],
  ['garlands','v028','Agora','Check the edge of the limestone walkway and the amphorae beside the raised paving.','ochre'],
  ['hephaistos','v036','Hephaisteion','Check how the western steps meet the hillside.','cypress'],
  ['melite','v062','Melite','Watch the diagonal streaks on the ochre wall to the left of the street.','ochre'],
  ['kydathenaion','v069','Kydathenaion','Inspect the coping and the junctions between the stepped terraces.','ochre'],
  ['kerameikos','v058','Kerameikos','Look through the drying shed beside the kiln at the work surfaces and vessels.','ochre'],
  ['academy','v054','Eridanos','Trace the stone shoulders and the wall returns where the channel reaches the gate.','cypress'],
  ['ilissos','v084','Ilissos','Check the water line and the transition between river stones and the dry bank.','daybreak'],
];
function shot(scene,id,round){
  const dir=join(root,scene,round),file=join(dir,'capture.json');
  if(!existsSync(file))return;
  const run=JSON.parse(readFileSync(file));
  const frame=run.frames.find(f=>f.id===id);
  if(!frame||run.scene!==scene||run.round!==round||run.errors?.length||run.failedResources?.length)return;
  return {dir,round,frame,run};
}
function compatible(a,b){
  return a&&b&&a.round!==b.round&&samePopulation(a.run,b.run)&&['width','height','backend'].every(k=>a.run[k]===b.run[k])&&
    matchesCamera(a.frame,b.frame)&&a.frame.post&&b.frame.post;
}
function photo(s){
  return {round:s.round,src:'data:image/jpeg;base64,'+verifiedFrame(s.dir,s.frame).toString('base64')};
}
const pairs=[];
for(const [scene,id,title,note,earlier] of views){
  const actor=scene==='copyist';
  const latest=shot(scene,id,actor?cast:city);
  if(!latest)throw Error('Missing capture '+scene+'/'+id);
  const prev=[earlier,...(actor?[]:['daybreak','tamarisk','cypress','ochre'])]
    .map(round=>shot(scene,id,round)).find(s=>compatible(s,latest));
  if(!prev){console.log('Reframed',scene,id);continue}
  pairs.push({id,title,note,hour:latest.frame.hour,before:photo(prev),after:photo(latest)});
  console.log(scene,id,prev.round,latest.round);
}
if(!pairs.length)throw Error('No matched camera pairs');
const template=readFileSync(new URL('./city-details.html',import.meta.url),'utf8');
writeFileSync(join(root,'Athens-Details-'+city+'.html'),template.replace('/* frames */[]',()=>JSON.stringify(pairs)));
