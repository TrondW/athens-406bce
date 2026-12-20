// Local X east and Z south, in metres. Cameras are presentation choices.
// The named fittings and stream axes are reconstructions, not survey fixes.
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {ANCIENT_STREAMS} from '../src/city/athens_master_plan.js';
import {agraiCrossing} from '../src/city/agrai.js';
import {fountainHouses,publicWells} from '../src/city/civic-fixtures.js';

function atX({pts},x){
  const i=pts.findIndex(([u])=>u<x);
  const [a,b]=pts[i-1],[d,e]=pts[i];
  return [x,b+(x-a)*(e-b)/(d-a)];
}
function view(id,file,title,[x,z],[u,v],posH,targetH,fov,hour){
  return {id,file:id.toLowerCase()+'_'+file+'.png',title:id+' · '+title,
    pos:[x,null,z],posH,target:[u,null,v],targetH,fov,hour};
}
function fountain(id,file,title,{x,z,rotY},hour){
  return view(id,file,title,[x+5*Math.sin(rotY),z+5*Math.cos(rotY)],[x,z],2.1,1.15,48,hour);
}
const {eridanos,ilissos}=ANCIENT_STREAMS;
const bridge=agraiCrossing(()=>0);
const well=publicWells[1];
const historical=[
  view('W01','eridanos_timber','Eridanos · proposed timber footbridge',[-442,-553],atX(eridanos,-432.9),2.6,1.3,48,15.8),
  view('W02','eridanos_gate_bank','Kerameikos · fitted bank inside the Sacred Gate',[-703,-722],atX(eridanos,-695),2.4,.2,48,15.6),
  fountain('W03','agora_krene_fountain','Agora · reconstructed public fountain',fountainHouses[0],14.8),
  view('W04','agora_well','Agora · conjectural public well',[well.x+3,well.z+3.5],[well.x,well.z],2.1,.88,48,15.4),
  fountain('W05','theatre_fountain','Theatre approach · conjectural fountain',fountainHouses[1],15.4),
  view('W06','se_fountain_house_basin','Southeast Fountain House · Conjectural nine-spout restoration',[-253.4,-277.6],[-257.6,-274.2],2.05,.95,54,11.4),
  view('W07','ilissos_bank','Ilissos · reconstructed summer bank',[677,414],atX(ilissos,686),2.4,.25,48,16),
  view('W08','agrai_timber','Agrai · proposed timber crossing of the Ilissos',bridge.point(-11,-6),[bridge.x,bridge.z],2.95,1.25,46,16.2),
  view('W09','agora_great_drain_trough','Agora · fitted open run of the Great Drain',[-401.5,-352],[-402.4,-389],2.1,.2,48,15.2),
  {id:'W10',file:'w10_phaleron_bay_shoreline.png',title:'W10 · Looking across the Phaleric shore',
    pos:[-3250,48,3450],target:[-4520,0,4680],fov:46,hour:16.4},
  {id:'W11',file:'w11_acropolis_gulf.png',title:'W11 · Southwest from the Acropolis toward the Saronic Gulf',
    pos:[-160,210,-40],target:[-5000,0,6100],fov:46,hour:16.4},
  {id:'W12',file:'w12_phaleron_horizon.png',title:'W12 · Aerial view toward the waters off Phaleron',
    pos:[520,480,620],target:[-4340,0,6420],fov:48,hour:16.4},
];
const imagined=[
  view('W04','agora_enneakrounos_nymphaeum','Comparison only · imagined Agora reflecting pools',[-343,-403.5],[-355,-408.5],3.4,.85,48,15.4),
  view('W05','dionysus_reflecting_court','Comparison only · invented Dionysos pool',[74.6,156.8],[63.2,161.2],3.1,.85,50,15.4),
  {id:'W08',file:'w08_ilissos_aqueduct_channel.png',title:'W08 · Comparison only · invented elevated aqueduct',
    aqueduct:{x0:245,z0:-110,x1:485,z1:115,deckLift:18,tPos:.38,tTgt:.72},fov:46,hour:16.2},
];

export function waterReview(comparison=false){
  return comparison
    ? {comparison,mode:'Imagined comparison only',query:'?view=1&fantasy=1',shots:imagined}
    : {comparison,mode:'Summer 406 BCE reconstruction',query:'?view=1',shots:historical};
}
export function assertWaterMode(plan,live){
  if(live.query!==plan.query||live.fantasy!==plan.comparison)throw Error('Water review and loaded period disagree');
}

// Both the camera proof and the captured sheet use these exact captions.
// A proof contains registration coordinates instead of scene views.
export function writeWaterSheet(plan,dir,tag,proof=false){
  const out=path.join(dir,tag+'_water_grid.jpg');
  const w=640,h=proof?82:400,bar=42,head=62;
  const args=['-size',3*w+'x'+(head+Math.ceil(plan.shots.length/3)*(h+bar)),'xc:#142720',
    '-font','/System/Library/Fonts/Helvetica.ttc','-fill','#fff6df','-pointsize','26',
    '-annotate','+20+40',plan.mode+'     /     '+plan.query+(proof?'     /     Camera index only':'')];
  for(const [i,s] of plan.shots.entries()){
    const x=i%3*w,y=head+Math.floor(i/3)*(h+bar);
    if(proof){
      const p=s.aqueduct;
      const at=p?'Aqueduct axis from (245, −110) to (485, 115)':
        'Target in metres   ('+s.target[0].toFixed(2)+',  '+s.target[2].toFixed(2)+')';
      args.push('-fill',plan.comparison?'#763d2f':'#285a4a','-draw','rectangle '+[x+6,y+4,x+w-6,y+h-6],
        '-fill','#ffffff','-pointsize','23','-annotate','+'+(x+20)+'+'+(y+48),at);
    }else{
      args.push('(',path.join(dir,s.file),'-resize',w+'x'+h,'-gravity','center','-background','#142720',
        '-extent',w+'x'+h,')','-gravity','northwest','-geometry','+'+x+'+'+y,'-composite');
    }
    args.push('-fill','#fff6df','-pointsize','18','-annotate','+'+(x+20)+'+'+(y+h+23),s.title);
  }
  execFileSync('magick',[...args,'-quality','92',out]);
  return out;
}
