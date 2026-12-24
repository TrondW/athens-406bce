// Pictures carved on what stands in the city already: bases of prize tripods and columns, altars, the small shrines at
// street corners and beside the roads. That such bases bore reliefs is attested: a three-sided base from the Street of
// the Tripods (Athens, National Museum 1463, mid fourth century) shows Dionysos and winged Victories, and the bases of
// Atarbos and Bryaxis (Acropolis Museum 1338; National Museum 1733) dancers in armour and riders. All three are later
// than 406; that the custom is older is plausible. Which base had which picture is ours.
import {RNG} from '../core/rng.js';
import {farthest,gravePaint} from '../data/grave-reliefs.js';
import {pigments} from '../data/relief-types.js';
import {isCut} from '../data/relief-cut.js';
import {courtPrizes} from '../arch/dionysos-court.js';
import {plinthGrade,votiveColumns} from '../city/choregic-sites.js';
import {hillsideAltars,hillsideTripods} from '../city/peripatos-sites.js';
import {placeRelief} from '../sculpt/relief-library.js';
import {heightAt} from './athens_heightfield.js';

// Width and height as carved.
const size={'nike-tripod':[.86,1.02],'nike-bull':[1.02,.92],'nike-wreath':[.74,1.14],'basket-dancers':[.86,.78],'maenads':[1.10,.74],'armed-dancers':[1.10,.68],'dionysos-actors':[.98,.58],'orpheus':[.98,1.16],
  'horse-race':[1.16,.62],'rowers':[1.00,.40],'snake-of-zeus':[.36,.54],'mother-of-gods':[.36,.50],'artemis-hunting':[.44,.54],'athena-thinking':[.34,.56],'zeus-kindly':[.62,.48],'hero-rider':[.80,.60],
  'hero-horse':[.86,.62],'herakles-shrine':[.72,.56],'pan-goats':[.54,.44],'hero-feast':[.96,.60],'asklepios-mother':[.60,.50],'demeter-kore':[.86,.58],'eleusis-three':[.62,.94],'nymphs-cave':[.96,.60],
  'altar-oxen':[.92,.46],'owl-olive':[.42,.56],'door-herakles':[.38,.58],'asklepios-family':[.98,.62],'asklepios-healing':[.92,.56],'artemis-girls':[.90,.56],'athena-family':[.94,.62],'acheloos':[.72,.52]};
const chorus=['nike-tripod','nike-bull','basket-dancers','maenads','armed-dancers','dionysos-actors','orpheus','nike-wreath'];
const corner=['door-herakles','owl-olive','snake-of-zeus','mother-of-gods','artemis-hunting','athena-thinking','zeus-kindly','hero-rider','hero-horse','herakles-shrine','pan-goats','hero-feast','asklepios-mother','demeter-kore','eleusis-three'];
const tribes=['ΕΡΕΧΘΗΙΣ','ΑΙΓΗΙΣ','ΠΑΝΔΙΟΝΙΣ','ΛΕΩΝΤΙΣ','ΑΚΑΜΑΝΤΙΣ','ΟΙΝΗΙΣ','ΚΕΚΡΟΠΙΣ','ΙΠΠΟΘΩΝΤΙΣ','ΑΙΑΝΤΙΣ','ΑΝΤΙΟΧΙΣ'];
/** The largest a picture can be in a field of w by h metres. */
const fit=(name,w,h,stretch=1.06)=>{const [a,b]=size[name],scale=Math.min(w/a,h/b),wide=Math.min(stretch,w/(a*scale));return {scale,wide:Math.max(1,wide),high:b*scale}};
/** A place on a face of a block: `out` metres from its middle, turned by `turn`, the picture in the middle of y0..y1. */
function onFace(name,at,turn,out,w,y0,y1,paint,more={}){
  if(!name)return null;
  const {scale,wide,high}=fit(name,w,y1-y0),a=at.yaw+turn;
  return {name,x:at.x+out*Math.sin(a)+(at.u??0)*Math.cos(a),y:at.y+y0+(y1-y0-high)*(more.low?0:.5),z:at.z+out*Math.cos(a)-(at.u??0)*Math.sin(a),ry:a,scale,wide,size:Math.max(.9,high),cast:false,...paint,...more,low:undefined};
}
const highest=(ground,{x,z,rotY},half,back,front=back)=>{const c=Math.cos(rotY),s=Math.sin(rotY);let y=-Infinity;for(const i of [-half,0,half])for(const j of [-back,0,front])y=Math.max(y,ground(x+c*i+s*j,z-s*i+c*j));return y};

/** tripods: the sites of the Street of the Tripods with their heights (city/athens_roads.js, tripodSites). */
export function basePictures(ground,tripods=[]){
  const out=[],rng=new RNG('pictures on bases'),used=[],last=[],next=(names,at)=>farthest(names,at.x,at.z,used,rng),paint=()=>gravePaint(rng,last);
  const words=()=>`${rng.pick(tribes)} ΕΝΙΚΑ ${rng.pick(['ΠΑΙΔΩΝ','ΑΝΔΡΩΝ'])}`;
  // One to the street and one to the side from which people come; the other two faces stay plain.
  tripods.filter(s=>!s.shrine&&!s.prize).forEach((s,i)=>{
    out.push(onFace(next(chorus,s),s,0,.706,1.05,.62,2.32,paint(),{text:words()}));
    out.push(onFace(next(chorus,s),s,i%2?Math.PI/2:-Math.PI/2,.706,1.05,.62,2.32,paint()));
  });
  courtPrizes.forEach(([x,z],i)=>{
    const at={x,z,y:ground(x,z),yaw:(i%3-1)*.19},k=.93+(i%4)*.044;
    for(const turn of i%2?[0,Math.PI]:[0])out.push(onFace(next(chorus,at),at,turn,.446,.80,.64*k,1.86*k,paint(),turn?{}:{text:words()}));
  });
  for(const [i,p] of hillsideTripods.entries()){
    const at={x:p.x,z:p.z,yaw:p.rotY,y:highest(ground,p,.88,.88)};
    out.push(onFace(next(chorus,at),at,i%2?Math.PI:0,.462,.83,.60,1.86,paint(),{text:words()}));
  }
  // The walled altars on the hillside: a frieze on the block that carries the tripod, a slab on the wall behind it.
  for(const p of hillsideAltars){
    const at={x:p.x,z:p.z,yaw:p.rotY,y:highest(ground,p,1.45,1.15,1.88)};
    out.push(onFace(next(['horse-race','rowers','armed-dancers','maenads'],at),at,0,.470,.84,.37,.785,paint()));
    out.push(onFace(next(['hero-rider','hero-feast','hero-horse','dionysos-actors'],at),at,0,-.542,1.02,1.72,2.45,paint()));
  }
  for(const s of votiveColumns){
    const at={x:s.x,z:s.z,yaw:s.rotY,y:plinthGrade(s,1.1,heightAt)+.024},k=s.h/9.4;
    for(const turn of [0,Math.PI])out.push(onFace(next(['nike-bull','horse-race','nike-tripod','armed-dancers','basket-dancers','orpheus','maenads'],at),at,turn,.666,1.20,.76*k,2.10*k,paint()));
  }
  // The niche in the foot of the bastion of Athena Nike (world/athens_monuments.js): 1.12 m wide, a Victory with a wreath.
  if(isCut('nike-wreath'))out.push({name:'nike-wreath',x:-166.44,y:141.83,z:-2.71,ry:-1.5,scale:1.5,wide:1,size:2.4,cast:false,dye:[pigments.B,null,null],worn:.35});
  return out.filter(Boolean);
}
/** Set them once, in the root of the city. Returns how many. */
export function setBasePictures(parent,ground,tripods){
  const list=basePictures(ground,tripods);for(const o of list)placeRelief({...o,parent});return list.length;
}

// The pillar shrine at the turn of a street has a niche .49 m wide and .62 m high (world/trade-kit.js, shrine).
const streets={used:[],last:[],rng:new RNG('street shrines')};
export function streetShrine({x,z,yaw},ground,parent){
  const {used,last,rng}=streets,name=farthest(corner,x,z,used,rng,900);if(!name)return null;
  const [a,b]=size[name],scale=Math.min(.475/a,.585/b);
  return placeRelief({name,parent,x:x-.203*Math.sin(yaw),y:ground(x,z)+.858,z:z-.203*Math.cos(yaw),ry:yaw,scale,size:1,cast:false,...gravePaint(rng,last)});
}
// The roofed shrine beside a country road: its back wall is 1.05 m wide between the pillars, the ledge .69 m high (outworks-kit.js, naiskos).
const wayside={used:[],last:[],rng:new RNG('wayside shrines')};
export function waysideShrine({x,z,yaw},ground,parent){
  const {used,last,rng}=wayside,name=farthest(['hero-rider','nymphs-cave','hero-horse','herakles-shrine','zeus-kindly','pan-goats','hero-feast'],x,z,used,rng,9000);if(!name)return null;
  const [a,b]=size[name],scale=Math.min(1.02/a,.86/b);
  return placeRelief({name,parent,x:x-.418*Math.sin(yaw),y:ground(x,z)+.692,z:z-.418*Math.cos(yaw),ry:yaw,scale,size:1.3,cast:false,...gravePaint(rng,last)});
}
// Moulded altars beside the ways (city/athens_living_props.js): the block is 1.24 m wide, the garland hangs above .64 m.
const altars={used:[],last:[],rng:new RNG('altar pictures')};
export function altarPictures({x,y,z,yaw},parent){
  const {used,last,rng}=altars;
  // In front the heads of the oxen that died here, hung with wool and laurel; on the back a dance or a race.
  for(const turn of [0,Math.PI]){
    const o=onFace(farthest(!turn&&isCut('altar-oxen')?['altar-oxen']:['horse-race','armed-dancers','maenads','rowers','nike-bull','basket-dancers'],x,z,used,rng),{x,y,z,yaw},turn,.436,turn?.72:.80,.245,.645,gravePaint(rng,last));
    if(o)placeRelief({...o,parent});
  }
}
// Five small slabs on posts along the wall of a healer's shrine (world/sanctuary-kit.js, healing).
export function healingSlabs({x,z,yaw},ground,parent){
  const c=Math.cos(yaw),s=Math.sin(yaw),rng=new RNG('healing slabs/'+Math.round(x)),last=[],used=[];
  for(let i=0;i<5;i++){
    const u=-2.2+1.1*i,X=x+c*u,Z=z-s*u,name=farthest(['asklepios-family','asklepios-mother','asklepios-healing','hero-feast','hero-horse','snake-of-zeus'],i*7,0,used,rng);if(!name)return;const [a,b]=size[name],k=Math.min(.52/a,.42/b);
    placeRelief({name,parent,x:X,y:ground(x,z)+1.03,z:Z,ry:yaw,scale:k,size:.8,...gravePaint(rng,last)});
  }
}

// Nymphs hand in hand round the drum of a public well (city/civic-water.js): six curved slabs, four dancers on each, close the ring.
// Marble well heads with such dances are known from the later fourth century on; that the Nymphs guard the water is much older.
export function wellRing(parent,{r=.86,foot=.317,turn=0}={}){
  const rng=new RNG(`well ring ${parent.position.x.toFixed(1)}`),{tone,worn}=gravePaint(rng);
  for(let i=0;i<6;i++){const a=turn+i*Math.PI/3;placeRelief({name:'well-dancers',parent,x:r*Math.sin(a),y:foot,z:r*Math.cos(a),ry:a,scale:r/.86,size:1.5,cast:false,tone,worn:worn*.6})}
}
