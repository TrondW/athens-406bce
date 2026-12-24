// Where the small images stand (sculpt/small-things.js): the image-maker's stall, shelves of gifts in the shrines, street
// corners, doorways, homes, smiths' counters, potters' boards, roof edges, ships and under the prize tripods.
// That such things were sold, given and kept in Athens is attested (data/small-types.js names the types); which one stood
// on which shelf is ours. Every choice is drawn from a named stream, so that it is the same at each visit.
import {RNG} from '../core/rng.js';
import {placeSmall} from '../sculpt/small-things.js';
import {placeRelief} from '../sculpt/relief-library.js';
import {pigments} from '../data/relief-types.js';
import {farthest,gravePaint} from '../data/grave-reliefs.js';
import {isCut} from '../data/relief-cut.js';

const women=['tc-kore','tc-hydria','tc-cloaked','tc-lady-box','tc-dancer'];
const beasts=['tc-dog','tc-cock','tc-dove','tc-sheep','tc-goat','tc-ox','tc-donkey','tc-tortoise'];
const stage=['tc-slave','tc-porter','tc-comic-herakles','tc-nurse'];
const gods=['tc-goddess','tc-mother','tc-pan','tc-silen','tc-ram-bearer'];
const toys=['tc-toy-horse','tc-doll','tc-rider','tc-child',...beasts];
const little=['tc-dove','tc-cock','tc-dog','tc-tortoise','tc-sheep'];
const busts=['tc-protome','tc-protome-veil'],masks=['tc-mask-old','tc-mask-silen','tc-mask-girl'];
const bronzes=['br-horse','br-ox','br-goat','br-herakles','br-hermes','br-diner','br-dancer','br-apollo'];
const flat=-Math.PI/2;
// A list of things in the space of the stall or the shrine: [name or names, x, y, z, turn either way, height, how it leans, fixed turn].
const row=(names,n,x0,x1,y,z,turn=.35)=>Array.from({length:n},(_,i)=>[names,x0+(x1-x0)*(n>1?i/(n-1):.5),y,z,turn]);
// Counter at .743, a shelf above it at .945 (world/trade-kit.js, figurines); half a mould stands at the end, for show.
const imageStall=[...row([...gods,'tc-goddess',...women],8,-.62,.40,.945,-.14),[['tc-mould'],.60,.945,-.12,.1,.19],
  ...row([...stage,...toys],8,-.64,.66,.743,-.03,.8),...row([...beasts,'tc-toy-horse','tc-child'],7,-.60,.60,.743,.15,1.2)];
const moved=(list,dx,dz,k=1)=>list.map(([names,x,y,z,...rest])=>[names,(x+dx)*k,y*k,(z+dz)*k,...rest]);
export const sets={
  figurines:imageStall,
  'booth/figurines':moved(imageStall,0,-.12,.82),   // stalls of the market are the same goods, smaller (city/place-shapes.js)
  'stall:figurines':moved(imageStall,0,.12),
  // Shelves of thanks for a cure: between the clay limbs and boards stand images.
  votives:[.58,1.03,1.48].flatMap((y,r)=>Array.from({length:8},(_,i)=>i).filter(i=>(i+r)%3===2).map(i=>[[...women,...gods,'tc-child','tc-cock'],-.88+.25*i,y-.005,.03,.3])),
  // Before the carved slab in the niche of a street corner.
  shrine:[[['tc-goddess','tc-mother','tc-dove','tc-dog','tc-protome','tc-kore'],-.205,.855,.08,.3,.13],[little,.225,.855,.13,.9,.07]],
  hekate:[[['mb-hekate'],0,.97,-.1,0,.76],[['tc-dog'],.62,.12,.22,-.9,.09],[['tc-goddess','tc-kore'],-.60,.12,-.22,.2]],
  naiskos:[[[...women,...gods],-.34,.69,-.02,.25],[[...beasts,'tc-rider'],.36,.69,.02,-.6]],
  openBases:[[women,1.8,.66,.1,.2,.21],[gods,2.05,.66,.18,-.2],[women,2.2,.66,.02,.4,.2]],
  loveNiches:Array.from({length:7},(_,i)=>[i%2?['tc-dove']:women,.1+.28*i,.02,.95+.1*(i%2),.5]),
  nymphe:Array.from({length:8},(_,i)=>[['tc-doll',...women],-1.6+.44*i,.015,.5+.12*(i%3),.6]),
  motherRock:Array.from({length:4},(_,i)=>[['tc-mother','tc-goddess','tc-mother','tc-pan'],.85+.22*i,1,.25,.4]),
  spring:Array.from({length:9},(_,i)=>[[...women,'tc-pan','tc-silen','tc-doll'],-1.4+.3*i,.16+.1*Math.sin(i),-1.25+.08*(i%3),.5]),
  // Women in childbed and girls gave to the daughters of Leos what they gave to the Nymphs: dolls and images (the deposit at the crossroads by the Royal Stoa).
  parapet:[2,6,10,14].map(i=>{const a=i*2.4,r=1.12+.32*((i*7)%5)/5;return [['tc-doll',...women,'tc-child'],Math.cos(a)*r,.045,Math.sin(a)*r,3]}),
  herm:[[['mb-head-struck','mb-head-mended','mb-head-old'],0,1.535,0,0,.43]],
  // Potters at work: a half mould with its first casts, still bare clay, and images waiting for paint.
  'yard:wedging':[[['tc-mould'],-.52,.588,.19,.3],[['tc-goddess'],-.55,.588,-.20,.4,null,0,0,1],[['tc-kore'],-.40,.588,-.26,.4,null,0,0,1],[['tc-protome'],.52,.588,-.24,.3,null,0,0,1]],
  'yard:painters':[[women,-1.16,.57,-1.05,.4,null,0,0,.9],[['tc-mask-silen'],.40,.57,-1.05,.2,null,0,0,.7],[gods,1.18,.57,-1.05,.4,null,0,0,.95]],
};
const place=(name,o)=>placeSmall({name,...o});
const chooser=(rng,used=[])=>names=>{const free=names.filter(n=>!used.includes(n)),name=rng.pick(free.length?free:names);used.push(name);return name};
// Nothing twice in one group while there is a choice.
function put(list,key,parent){
  const rng=new RNG('small images '+key),pick=chooser(rng);
  for(const [names,x,y,z,turn=0,tall,lie=0,ry=0,worn] of list)
    place(pick(names),{parent,x,y,z,ry:ry+rng.range(-turn,turn),lie,...tall&&{tall:tall*rng.range(.93,1.07)},worn:worn??rng.range(.12,.62)});
}
// A public thing has come into sight (city/public-places.js, city/outworks.js): its images stand on it and go with it.
export function setSmall(kind,{x,z},mesh){
  const [what,name]=kind.split('/'),bare=what==='booth'?kind.split('/',2).join('/'):name??what,key=`${kind} ${x.toFixed(1)} ${z.toFixed(1)}`;
  if(sets[bare])return put(sets[bare],key,mesh);
  // The cup of Dionysos with vine and grapes on the front of a wine-seller's counter (world/trade-kit.js, wineShop). No sign of
  // a shop survives from the time; Aristophanes' city is full of such booths. The board is ours.
  if(bare==='wineShop'||bare==='booth/wineShop'){const k=bare==='wineShop'?1:.82,v=k<1?-.12:0,rng=new RNG(key);
    placeRelief({name:'sign-wine',parent:mesh,x:1.15*k,y:.27*k,z:(.294+v)*k,scale:.94*k,size:.9,cast:false,worn:rng.range(.05,.4),dye:[rng.pick([null,pigments.R,pigments.K]),null,null]})}
  const roof=/^shrine([\d.]+)x([\d.]+)x([\d.]+)$/.exec(bare);if(roof)eaves(...roof.slice(1).map(Number),key,mesh);
}
// Faces along the eaves of the little temples: gorgons and silens that look out between the palmettes, a gorgon on the gable
// (painted antefixes of clay from the Acropolis and from Attic shrines). The measures are those of naiskos in sanctuary-kit.js.
function eaves(W,D,H,key,mesh){
  const rng=new RNG('roof faces '+key),half=W/2+.24,ry=.42+H+.62,rise=half*Math.tan(.29),rows=Math.round((D+.4)/.46),first=rng.pick(['rf-gorgon','rf-satyr']);
  for(const s of [-1,1])for(let i=0;i<rows;i++)if(i%2===0)
    place((i/2+(s>0))%2===0===(first==='rf-gorgon')?'rf-gorgon':'rf-satyr',{parent:mesh,x:s*(half+.05),y:ry+.02,z:-D/2-.18+(D+.36)*i/rows,ry:s*Math.PI/2,tall:.21,worn:rng.range(.10,.45)});
  place('rf-gorgon',{parent:mesh,x:0,y:ry+rise+.06,z:D/2+.17,tall:.40,worn:rng.range(.10,.35)});
}
// The herms of streets and doors. In one night of 415 most had their faces struck (Thuc. 6.27.1); Andokides says that the
// one by his house was nearly the only one left whole (On the Mysteries 62). Nine years later some are mended, some are not, some are new.
export function hermHead(x,z){const r=new RNG(`herm ${Math.round(x)} ${Math.round(z)}`).random();return r<.42?null:r<.70?'mb-head-mended':r<.90?'mb-head-struck':'mb-head-old'}
export const setHermHead=(name,{parent=null,x,y,z,ry,scale})=>place(name,{parent,x,y:y-.022*scale,z,ry,tall:.394*scale,size:.4*scale});
// A door has its little shrine (world/street-front-kit.js, shrine): a goddess of clay in the niche.
// Every other one has a carved slab instead: Herakles, who keeps evil from the door, or the owl of the city. That his name stood
// over house doors is told in anecdotes (Diogenes Laertius 6.50); pictures beside Athenian doors are ours.
const doors=[];
export function setNiche(m){
  const e=m.elements,key=`${e[12].toFixed(1)} ${e[14].toFixed(1)}`,rng=new RNG('door shrine '+key),k=Math.hypot(e[4],e[5],e[6]);
  const slab=rng.random()<.55&&farthest(['door-herakles','owl-olive','mother-of-gods','athena-thinking'],e[12],e[14],doors,rng,300,45);
  if(slab){const s={'door-herakles':.81,'owl-olive':.81,'mother-of-gods':.92,'athena-thinking':.83}[slab]*k;
    return placeRelief({name:slab,x:e[12]+e[8]*.050,y:e[13]+1.017*e[5],z:e[14]+e[10]*.050,ry:Math.atan2(e[8],e[10]),scale:s,size:.9,cast:false,...gravePaint(rng)})}
  place(rng.pick(['tc-goddess','tc-mother','tc-goddess','tc-kore','tc-protome']),{x:e[12]+e[8]*.10,y:e[13]+1.015*e[5],z:e[14]+e[10]*.10,ry:Math.atan2(e[8],e[10]),tall:rng.range(.25,.31),worn:rng.range(.2,.7)});
}
// Slabs on the carvers' blocks: just begun, cut and not yet painted, half done.
const plain=[pigments.bare,pigments.bare,pigments.bare],onBlock=[{name:'half-finished',scale:.92},{name:'hero-horse',scale:.86,dye:plain,worn:1},{name:'maenads',scale:.62,dye:plain,worn:1},{name:'grave-mirror',scale:.62,dye:plain,worn:1},{name:'half-finished',scale:.7},{name:'owl-olive',scale:.9,dye:plain,worn:1}].filter(o=>isCut(o.name)).slice(0,3);
// Before the houses of marble-workers lie blocks and tools (world/house-front-kit.js, marbleWork): on some a small slab in work.
export function setCarver(m){
  const e=m.elements,rng=new RNG(`carver ${e[12].toFixed(1)} ${e[14].toFixed(1)}`);if(rng.random()<.35)return;
  const [x,y,z]=[-.28,.392,.36],able=[{name:'half-finished',scale:.5},{name:'half-finished',scale:.44},{name:'nymphs-cave',scale:.42,dye:plain,worn:1},{name:'athena-thinking',scale:.62,dye:plain,worn:1},{name:'grave-mirror',scale:.42,dye:plain,worn:1},{name:'owl-olive',scale:.72,dye:plain,worn:1},{name:'maenads',scale:.40,dye:plain,worn:1}].filter(o=>isCut(o.name));if(!able.length)return;const piece=rng.pick(able);
  placeRelief({x:e[12]+e[0]*x+e[4]*y+e[8]*z,y:e[13]+e[1]*x+e[5]*y+e[9]*z,z:e[14]+e[2]*x+e[6]*y+e[10]*z,ry:Math.atan2(e[8],e[10])+rng.range(-.2,.2),cast:false,...piece});
}
// A home or a shop has been furnished (city/home-fittings.js). floor(u,v) is the height of the floor.
export function setHome(parent,name,list,floor){
  let blocks=0;const rng=new RNG('home images '+name),pick=chooser(rng),shop=list.some(o=>o[0]==='counter'),fire=/smith|forge|bronze|kiln|potter|industrial/.test(name);
  const at=(names,[,u,v,a=0,{lift=0,scale=1}={}],x,y,z,{turn=.4,ry=0,...more}={})=>{const c=Math.cos(a),s=Math.sin(a);
    return place(pick(names),{parent,x:u+(c*x+s*z)*scale,y:floor(u,v)+lift+y*scale,z:v+(c*z-s*x)*scale,ry:a+ry+rng.range(-turn,turn),worn:rng.range(.15,.65),...more})};
  for(const o of list){
    const what=o[0];
    if(what==='chest'){if(rng.random()<.8)at([...women,'tc-goddess','tc-nurse','tc-silen'],o,.27,.552,-.05);if(rng.random()<.45)at([...little,'tc-rider'],o,.40,.552,.12,{turn:1.2})}
    else if(what==='shelf')at(shop?[...gods,...stage,...little]:[...women,...gods,...stage,...little],o,-.29,1.337,.125);
    else if(what==='vessels'||what==='cook'){const back=what==='cook'?-.53:0;   // a grinning mask keeps the evil eye from fires and kilns (Pollux 7.108); busts of a goddess hang in homes
      if(fire)at(['tc-mask-silen','tc-mask-old'],o,-.1,1.82,back+.055,{turn:.05});else if(rng.random()<.4)at(busts,o,-.1,1.82,back+.05,{turn:.03})}
    else if(what==='altar')at(['tc-goddess','tc-mother','tc-kore','br-herakles','br-hermes','tc-ram-bearer'],o,.36,.005,.15,{turn:.3});
    else if(what==='toys'){at(['tc-toy-horse'],o,-.02,.004,.0,{ry:.5});at(['tc-doll'],o,-.30,.030,.26,{ry:.4,lie:flat});if(rng.random()<.6)at(beasts,o,.16,.004,-.10,{turn:1.5})}
    else if(what==='counter'&&!/simon/.test(name))at(['br-hermes'],o,.74,.900,-.20,{turn:.2,finish:rng.random()<.5?'clay':null});
    // The marble-workers' house (Mikion and Menon, by the south-west corner of the Agora): a statuette nearly done, slabs just begun.
    else if(what==='statuette')at(['tc-kore','tc-cloaked'],o,0,.695,0,{turn:.1,tall:.55,finish:'stone',worn:1,size:.6});
    else if(what==='block'&&/mikion/.test(name)){const [,u,v,a=0,{lift=0}={}]=o,c=Math.cos(a),s=Math.sin(a),piece=onBlock[blocks++];
      if(piece)placeRelief({parent,stays:false,x:u-s*.13,y:floor(u,v)+lift+.612,z:v-c*.13,ry:a,...piece})}
  }
}
// Bronze-smiths of the Agora: a mirror, a water jar with a siren on its handle, small gifts for the gods along the counter.
export function setSmith({x,y,z,rotY},i){
  const rng=new RNG('smith '+i),pick=chooser(rng),c=Math.cos(rotY),s=Math.sin(rotY),at=(name,u,w,o={})=>place(name,{x:x+c*u+s*w,y:y+.935,z:z-s*u+c*w,ry:rotY+rng.range(-.35,.35),worn:rng.range(.05,.35),...o});
  at('br-mirror',.40,.36);at('br-hydria',1.62,.34,{tall:.42});at(pick(bronzes),.98,.38);at(pick([...bronzes,'br-athena','br-nike']),1.18,.24);at(pick(bronzes),.86,.22);
}
// Some prize tripods stand over an image: so did those of Amyklai, some of them older, some from the spoils of Aigospotamoi (Paus. 3.18.7-8);
// Praxiteles' satyr stood in this street (1.20.1). Which god stood under which here is ours.
const under=['br-nike','br-dancer','br-apollo','br-herakles','br-athena','br-hermes'];
export const tripodImage=(i,{x,y,z,yaw,k=1})=>place(under[i%under.length],{x,y:y+2.74*k,z,ry:yaw+(i%3-1)*.12,tall:.80*k,worn:.15+.1*(i%4)});
// Gilded images of Pallas went to sea with the Athenian fleet (Ar. Ach. 547).
export const setPalladion=m=>{const e=m.elements,[x,y,z]=[.62,2.32,-14.1];place('gl-palladion',{x:e[12]+e[0]*x+e[4]*y+e[8]*z,y:e[13]+e[1]*x+e[5]*y+e[9]*z,z:e[14]+e[2]*x+e[6]*y+e[10]*z,ry:Math.atan2(e[8],e[10])+Math.PI,tall:.62,worn:.12})};
