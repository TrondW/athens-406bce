// Things to notice in the city, one file for each district. A file is fetched
// when he comes near one of its places, or when he turns to that page of his
// notebook. This file only says where what is.
//
// A district is {places:{placeId:[spot…]}, people:[…]}. A spot:
//   id, ask      the invitation on the screen, with a verb: "Count the drums"
//   name         what he has understood by it, for the notebook
//   from,see     where he stands and what he looks at, [x,z] in the city
//   h,fov        how high that is above the ground he stands on; how close he looks
//   say          the answer, at most 50 words
//   facts        [[mark,words,source]…]   mark: attested, likely, ours; 150 words in all
//   do           something for the hands, see src/life/book/hands.js
//   tags         what sort of visitor cares: war craft money gods women horses death law water poets sea strange
//   pic          a drawing from src/life/book/sketches.js
//   want         only if life.meets(want)
import {places,placeById} from '../places.js';
import {MONUMENTS_406BCE} from '../monuments_406bce.js';
import {roads} from './roads.js';
import {bearingToRotY} from '../../geo/enu.js';
/** Metres in the frame of a building (+w is its front) as a place in the city. */
export function site(id){const m=MONUMENTS_406BCE[id],a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a),[x,z]=m.enu;return (u,w)=>[+(x+c*u+s*w).toFixed(2),+(z-s*u+c*w).toFixed(2)]}

/** A frame of his own for a house or a yard at (x,z) that faces yaw. */
export const frame=(x,z,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return (u,w)=>[+(x+c*u+s*w).toFixed(2),+(z-s*u+c*w).toFixed(2)]};
/** A thing at (x,z) that faces yaw: he stands d metres before it, `side` metres to its right. */
export const by=(x,z,yaw,d=1.9,side=0)=>{const s=Math.sin(yaw),c=Math.cos(yaw);return {from:[+(x+s*d+c*side).toFixed(2),+(z+c*d-s*side).toFixed(2)],see:[x,z]}};
/** What one must have understood to end a road through the city. */
export const roadEnd=id=>roads.find(r=>r.id===id).want;

export const areas=[
  {id:'acropolis',name:'On the rock',load:()=>import('./acropolis.js'),places:['propylaea','nike','promachos','parthenon','erechtheion']},
  {id:'square',name:'Round the square',load:()=>import('./square.js'),places:['agora','twelve-gods','royal-stoa','stoa-zeus','stoa-poikile','fountain','leokoreion','herms','ourania']},
  {id:'hill-square',name:'Under the smiths’ hill',load:()=>import('./hill-square.js'),places:['council','tholos','simon','south-stoa','hephaisteion','lawcourt','eleusinion']},
  {id:'gates',name:'By the gates, and among the graves',load:()=>import('./gates.js'),places:['dipylon','street-tombs','demosion-sema','sacred-gate','z2','kitchen-gardens','tritopatreion','kallias']},
  {id:'melite',name:'The hills and the houses behind them',load:()=>import('./melite.js'),places:['poros-building','houses-cd','areopagus-houses','semnai','aristoboule','thesmophorion','amyneion','nymphe','pnyx','barathron','fruit-orchard']},
  {id:'east',name:'Under the rock, to the south and the east',load:()=>import('./east.js'),places:['tripods','odeion','asklepieion','eros','theseion','anakeion','prytaneion']},
  {id:'ilissos',name:'Along the Ilissos',load:()=>import('./ilissos.js'),places:['olympieion','ilissos','agrotera','pythion','phaedrus','kynosarges']},
  {id:'country',name:'Outside the walls',load:()=>import('./country.js'),places:['orchard','vineyard','pasture','threshing-floor','academy','lyceum','long-walls','phaleron']},
  {id:'piraeus',name:'Piraeus',load:()=>import('./piraeus.js'),places:['kantharos','hippodamos','zea','mounichia','asty-gate','bendis','port-theatre','artemis-mounichia','zea-asklepios','phreatto']},
  {id:'slopes',name:'Under the rock',load:()=>import('./slopes.js'),places:['theatre']},
];
export const areaOf=new Map(areas.flatMap(a=>a.places.map(p=>[p,a])));
const got=new Map();
/** A district's texts: a promise the first time, the thing itself ever after. */
export const have=id=>got.get(id)?.data??null;
export function fetchArea(id){
  const old=got.get(id);if(old)return old.wait;
  const a=areas.find(a=>a.id===id),box={data:null};
  box.wait=a.load().then(m=>{for(const [p,list] of Object.entries(m.places))for(const s of list){s.place=p;s.key=p+'/'+s.id}return box.data=m}).catch(e=>{got.delete(id);throw e});
  got.set(id,box);return box.wait;
}
/** Districts with a place within reach of (x,z). */
export function near(x,z,reach=130){
  const out=[];
  for(const a of areas)for(const id of a.places){const p=placeById.get(id);if(Math.hypot(p.at[0]-x,p.at[1]-z)<reach+(p.r||20)){out.push(a.id);break}}
  return out;
}
export {places,placeById};
