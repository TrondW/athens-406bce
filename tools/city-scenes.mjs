import {cityPopulation} from '../src/living/population.js';
import {gatewayArrival,riverArrival} from '../src/world/gateway.js';
const at=({x,z,yaw,pitch})=>[x,z,yaw,pitch];
// One active location at a time. Each legacy shot belongs to exactly one location.
import { cameras, SHOTS } from './city-views.mjs';

const walks = {
  ...cameras,
  propylaea:at(gatewayArrival), hephaisteion:[-430,-450,1.41,.06],
  // Stand at the eastern approach looking across the speaking terrace.
  pnyx:[-628.427,-17,.516,-.139], kerameikos:[-664,-762,.64,.02],
  // The crosswalk looks down over the orchestra to the timber skene.
  ilissos:at(riverArrival), auditorium:[92.396,86.744,-3.06,-.18],
  study:cameras.jar,
  offerings:[219.03,57.35,-.035,-.53],
  steps:[221.75,56.12,.86,-.24],
  wreath:[216.9,57.41,-.68,.24],
  // Keep these at eye height. The old elevated views hide the door leaves,
  // the depth behind the screen, and most of the second row inside the stoa.
  brauron:[-108,-23,3.08,.13],
  screen:[-36.72,-68.28,-2.2538,.7394],
  poikile:[-368.3,-530.6,-.49,.14],
  sanctuary:[132.4,166.1,1.51,.194],
};
// Grounded detail cameras supplement the fixed set of 100 numbered views.
// Heights are offsets from the terrain, including any raised paving or deck.
const details={
  stoas:{id:'hearth',subject:'Inside the altar enclosure',
    posXZ:[-345.93,-470.94],dy:1.76,targetXZ:[-348.60,-468.09],tdy:.82,fov:40,hour:8.6},
  dipylon:{id:'outlet',subject:'Water at the inner gate',
    posXZ:[-658.266,-768.4807],dy:1.69,targetXZ:[-658.2998,-770.7958],tdy:.34,fov:43,hour:9.8},
  academy:{id:'crossing',subject:'From the timber crossing',
    posXZ:[-486,-574.72],dy:3.794,targetXZ:[-504,-589],tdy:.95,fov:54,hour:16.2},
};
const place = (id,title,shots=[],extra=[])=>({id,title,views:[
  ...extra.map(name=>({id:name,walk:walks[name],hour:15.25})),
  ...shots.map(n=>({...SHOTS.find(v=>v.id===n),id:'v'+String(n).padStart(3,'0')})),
  ...(details[id]?[details[id]]:[]),
]});
const room = (id,title)=>({id,title,views:['threshold','inside'].map(label=>({
  id:label,room:id,hour:15.25,
}))});
export const locations = [
  place('parthenon','Parthenon',[10,11,12,13,14,96],['parthenon','approach','paving','flock','takeoff']),
  place('market','Tripods · the painted jar and flower stall',[],['opening','jar','hydria','study']),
  place('copyist','Damon and Myrto',[100],['conversation','portrait','damon','myrto','fountain']),
  place('grove','Street olive and limestone verge',[],['goat','shade','tree','kids']),
  place('tripods','Choregic avenue and bend',[75,76],['street','lane','uphill','house','offerings','steps','wreath']),
  room('choragos-house-south','House of the choragos'),
  room('house-of-nikias','House of Nikias'),
  room('weavers-house','The loom and courtyard'),
  room('pottery-of-euphronios','Red-figure workshop'),
  room('tripods-kapeleion','Wine tavern'),
  room('bakery-of-kriton','Bakery and stone mill'),
  room('olive-press-house','Olive press and storage jars'),
  room('sculptors-atelier','Sculptor’s courtyard'),
  place('garlands','Thaleia’s garland stall',[27,28,29,30],['flowers','trader','thaleia','bazaar']),
  place('theatre','Theatre and sanctuary of Dionysus',[4,5,97],['theatre','auditorium','sanctuary']),
  place('odeion','Odeion of Pericles',[1,2,3]),
  place('peripatos','South slope and healing sanctuary',[6,7,8,9]),
  place('propylaea','Sacred approach and Nike bastion',[17,18,19,20],['propylaea','brauron']),
  place('erechtheion','Erechtheion and sacred olive',[15,16],['porch','gateway','olive','screen']),
  place('procession','Panathenaic Way',[21,22,23,95],['agora']),
  place('stoas','Northern stoas, fountain and altar',[24,25,26,31],['poikile']),
  place('council','Council, Tholos and assembly buildings',[32,33,38,39,40]),
  place('hephaistos','Temple of Hephaestus and hill',[34,35,36,37],['hephaisteion']),
  place('melite','Marble workers and hillside workshops',[61,62,77,78,80,99]),
  place('kollytos','Kollytos and Koile',[63,64,65,66,79]),
  place('kydathenaion','Kydathenaion and Skambonidai',[67,68,69,70]),
  place('pnyx','Assembly hill and Areopagus',[71,72,73,74],['pnyx']),
  place('walls','Themistoclean circuit',[41,42,43,44,57]),
  place('dipylon','Dipylon and Sacred Gate',[45,46,47,48,98],['kerameikos']),
  place('kerameikos','Tombs, vineyards and potteries',[49,50,51,58,59,60]),
  place('academy','Academy and Eridanos crossings',[52,53,54,55,94]),
  place('olympieion','Olympieion and eastern sanctuaries',[81,82,88]),
  place('ilissos','Ilissos valley and riverbanks',[83,84,85,86,87],['ilissos']),
  place('lyceum','Diochares Gate and Lyceum groves',[89,90]),
  place('roads','Mouseion, Long Walls and southern roads',[56,91,92,93]),
];
export function selectLocation(id) {
  const scene=locations.find(s=>s.id===id);
  if(!scene) throw Error('Unknown scene '+id);
  return scene;
}

// A survey records baselines in source order, with no automatic approvals.
// Start from the next missing scene to resume an interrupted survey.
export function itinerary(first,last=first,also=[]) {
  const start=locations.indexOf(selectLocation(first));
  const end=locations.indexOf(selectLocation(last));
  if(end<start)throw Error('Survey must follow city order');
  const route=locations.slice(start,end+1);
  for(const id of also){
    const stop=selectLocation(id);
    if(locations.indexOf(stop)<=locations.indexOf(route.at(-1)))
      throw Error('Additional checks must follow city order');
    route.push(stop);
  }
  return route;
}

// The western houses have parallel stairs. A constant distance from the
// building centre can put the camera below the retaining wall.
export function roomCamera(entry,view){
  const {x,z,rotY,landingDepth,depth}=entry;
  const offset=view==='threshold' ? depth/2+landingDepth*.67 : 2.2;
  const angles=view==='inside'&&({
    'pottery-of-euphronios':[.38,-.31],
    'olive-press-house':[0,-.21],
    'sculptors-atelier':[0,-.20],
  })[entry.id];
  const [yaw,pitch]=angles||[0,-.11];
  return [x+Math.sin(rotY)*offset,z+Math.cos(rotY)*offset,rotY+yaw,pitch];
}

// Keep the same archive slots for the two visits. A street visit never
// interacts with the residents or supplies evidence for a dialogue review.
export function reviewRoute(params){
  const first=params.get('scene')||'parthenon';
  const route=itinerary(first,params.get('through')||first,params.getAll('also'));
  const population=cityPopulation(params,route.length===1&&first==='copyist');
  // The cart study needs the moving ox team even on a street without residents.
  if(params.get('cart')==='1'&&!params.has('animals'))population.animals=true;
  const {people,animals}=population;
  if(!animals){
    const subjects={goat:'Limestone verge',kids:'Olive roots',shade:'Under the branches',tree:'Olive crown',
      flock:'West court paving',takeoff:'Across the west court'};
    for(const [index,stop] of route.entries()){
      if(stop.id!=='grove'&&stop.id!=='parthenon')continue;
      route[index]={...stop,views:stop.views.map(v=>subjects[v.id]?{...v,subject:subjects[v.id]}:v)};
    }
  }
  if(!people){
    const index=route.findIndex(s=>s.id==='copyist');
    if(index>=0){
      const stop=route[index];
      const subjects=['Southern approach','Painted wares','Shade and street','Road to the dedication','Tribute and cart','Street frontage'];
      const angles=[walks.conversation,[220.45,61.94,-.782,-.36],[220.07,62.21,-.29,-.12],
        [220.38,56.92,-.56,-.12],[217.25,60.20,-.745,-.048]];
      route[index]={...stop,title:'The cart and the dedication',views:stop.views.map((v,i)=>
        ({...v,subject:subjects[i],...(angles[i]?{walk:angles[i]}:{})}))};
    }
  }
  return {first,route,people,animals};
}
