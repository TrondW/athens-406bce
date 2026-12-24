// Which carved picture stands on which grave of the Kerameikos, so that neighbours never show the same one.
// The types follow stones of about 430 to 400 BCE (relief-types.js); which family had which stone is ours, and so are
// the names, made of names that Athenian stones of the time bear. After the plague and in the war private grave reliefs
// had come back into use (C. W. Clairmont, Classical Attic Tombstones, 1993; J. Bergemann, Demos und Thanatos, 1997).
import {RNG} from '../core/rng.js';
import {pigments} from './relief-types.js';
import {isCut} from './relief-cut.js';
const {B,D,R,O,G,P,K,S,bare:_,H}=pigments;

/** Width and height in metres as carved (pipeline/reliefs/scenes.py); `who` is buried or shown. */
export const graveStones={
  'grave-charge':[.66,1.02,'m'],'grave-two-hoplites':[.74,1.30,'mm'],'grave-horseman':[1.02,1.18,'m'],'grave-doves':[.42,.82,'c'],'grave-children':[.62,1.04,'cc'],
  'grave-athlete':[.70,1.32,'m'],'grave-old-man':[.64,1.32,'m'],'grave-shoemaker':[.68,1.06,'m'],'grave-toddler':[.46,.74,'c'],'grave-sailor':[.66,.92,'m'],
  'grave-farewell':[.86,1.34,'fm'],'grave-father':[.84,1.34,'mf'],'grave-grandmother':[.68,1.16,'f'],'grave-newborn':[.86,1.34,'f'],'grave-priestess':[.58,1.30,'f'],
  'grave-cat':[.72,1.24,'m'],'grave-mirror':[.46,1.06,'f'],'grave-poet':[.70,1.02,'m'],'grave-seated-bird':[.72,1.10,'f'],'grave-loutrophoros':[.62,1.42,'m'],
  'grave-palmette':[.46,1.90,'m'],'grave-painted':[.56,1.06,'f'],
};
// How a picture is set: [scale, stretch in width].
// shrine: fills the back of a small temple front. frame: in the field of a tall pillared stone, one on each face. own: the slab is the whole stone.
const shrine={'grave-farewell':[1.716,1],'grave-father':[1.716,1.02],'grave-newborn':[1.716,1],'grave-two-hoplites':[1.77,1.12],'grave-cat':[1.78,1.06],'grave-old-man':[1.72,1.07],
  'grave-mirror':[2.06,1.09],'grave-loutrophoros':[1.60,1.10],'grave-poet':[1.84,1.04]};
const frame={'grave-old-man':[1.17,1],'grave-mirror':[1.44,1.10],'grave-loutrophoros':[1.09,1.10],'grave-two-hoplites':[1.02,1],'grave-cat':[1.05,1],'grave-doves':[1.76,1],'grave-farewell':[.88,1],'grave-sailor':[1.14,1]};
const own={'grave-charge':1.50,'grave-horseman':1.42,'grave-children':1.35,'grave-athlete':1.35,'grave-shoemaker':1.42,'grave-toddler':1.35,'grave-grandmother':1.45,'grave-priestess':1.42,
  'grave-seated-bird':1.45,'grave-painted':1.45,'grave-palmette':1.28,'grave-doves':1.42,'grave-mirror':1.50,'grave-sailor':1.42,'grave-poet':1.38,'grave-old-man':1.32,'grave-cat':1.36,'grave-loutrophoros':1.28};

const men=['ΣΩΣΤΡΑΤΟΣ','ΛΥΣΑΝΙΑΣ','ΦΙΛΙΝΟΣ','ΕΥΘΥΚΛΗΣ','ΔΗΜΑΙΝΕΤΟΣ','ΚΑΛΛΙΑΣ','ΘΡΑΣΥΛΛΟΣ','ΜΝΗΣΙΘΕΟΣ','ΑΝΤΙΦΩΝ','ΠΥΘΟΚΛΗΣ','ΕΥΠΟΛΕΜΟΣ','ΔΙΟΔΩΡΟΣ','ΘΕΟΔΟΤΟΣ','ΑΡΙΣΤΥΛΛΟΣ','ΕΠΙΓΕΝΗΣ','ΚΤΗΣΙΑΣ','ΝΙΚΟΣΤΡΑΤΟΣ','ΦΑΙΝΙΠΠΟΣ','ΤΙΜΟΚΡΑΤΗΣ','ΓΛΑΥΚΩΝ','ΜΕΙΔΩΝ','ΑΡΧΕΣΤΡΑΤΟΣ','ΣΜΙΚΥΘΟΣ','ΧΑΡΙΔΗΜΟΣ'];
const women=['ΦΙΛΩ','ΜΥΡΡΙΝΗ','ΧΑΙΡΙΠΠΗ','ΑΡΧΕΣΤΡΑΤΗ','ΛΥΣΙΣΤΡΑΤΗ','ΗΔΕΙΑ','ΠΛΑΓΓΩΝ','ΜΕΛΙΤΤΑ','ΕΥΚΟΛΙΝΗ','ΘΕΑΝΩ','ΚΡΙΤΩ','ΝΙΚΟΜΑΧΗ','ΤΙΜΩ','ΓΛΥΚΕΡΑ','ΑΡΙΣΤΥΛΛΑ','ΦΑΝΟΣΤΡΑΤΗ','ΚΛΕΙΤΑΓΟΡΑ','ΜΙΚΑ','ΔΙΟΤΙΜΑ','ΣΩΣΤΡΑΤΗ','ΚΑΛΛΙΣΤΩ','ΑΡΙΣΤΟΝΙΚΗ'];
const fathers=['ΛΥΣΙΟ','ΠΡΟΞΕΝΟ','ΚΑΛΛΙΟ','ΣΩΣΤΡΑΤΟ','ΑΝΤΙΦΑΝΟΣ','ΚΤΗΣΩΝΟΣ','ΦΙΛΙΠΠΟ','ΧΑΡΙΑΔΟ','ΔΗΜΟΦΩΝΤΟΣ','ΘΕΟΔΩΡΟ','ΜΝΗΣΙΟ','ΕΥΘΥΔΙΚΟ','ΝΙΚΙΟ','ΤΕΙΣΙΟ'];
const demes=['ΑΧΑΡΝΕΥΣ','ΚΥΔΑΘΗΝΑΙΕΥΣ','ΜΕΛΙΤΕΥΣ','ΚΟΛΛΥΤΕΥΣ','ΦΑΛΗΡΕΥΣ','ΕΡΧΙΕΥΣ','ΑΛΩΠΕΚΗΘΕΝ','ΕΚ ΚΕΡΑΜΕΩΝ'];
/** Words for a stone, as short as most were: a name, often the father's, now and then the deme. */
export function graveWords(who,rng){
  const man=()=>rng.pick(men),woman=()=>rng.pick(women);
  if(who==='mm'){const a=man();let b=man();while(b===a)b=man();return a+' '+b}
  if(who==='fm')return woman()+' '+man();
  if(who==='mf')return man()+' '+woman();
  if(who==='cc')return woman()+' '+man();
  if(who==='c')return rng.chance(.6)?woman():woman()+' '+rng.pick(fathers);
  const k=rng.random();if(who==='f')return woman()+(k<.7?' '+rng.pick(fathers):'');
  return man()+(k<.35?' '+rng.pick(demes):k<.8?' '+rng.pick(fathers):'');
}
// Paint as it was given: ground, first and second cloth. Some fields stayed bare, and many have lost their colour.
const grounds=[null,null,B,D,H,H,_,_,R,R,K,O,G],cloths=[[null,null],[O,_],[_,R],[R,_],[G,O],[_,P],[P,O],[S,_],[_,D],[D,_],[O,R],[_,G],[S,D]];
export function gravePaint(rng,last=[]){
  let g;do g=rng.pick(grounds);while(last.includes(g??0));
  const [a,b]=rng.pick(cloths);last.push(g??0);if(last.length>2)last.shift();
  return {dye:[g,a===g?null:a,b===g?null:b],worn:rng.range(.10,.62),tone:rng.pick([0xffffff,0xf7f0e4,0xefe8da,0xf2ede6,0xe9e2d4])};
}
/** Of the names that are cut, the one whose last use lies farthest away. `used`: [{x,z,name}]. Null if none lies `apart` metres off. */
// While few gravestones are cut the same one keeps far from itself: a stone left without a picture is better than a row of copies.
const sparse=()=>Object.keys(graveStones).filter(isCut).length<8?110:0;
export function farthest(names,x,z,used,rng,reach=130,apart=0){
  let best=null,top=apart||-1;
  for(const name of names){
    if(!isCut(name))continue;
    let d=reach;for(const u of used)if(u.name===name)d=Math.min(d,Math.hypot(u.x-x,u.z-z));
    if(apart&&name.startsWith('grave-')&&d<sparse())continue;
    d+=rng.range(0,9);if(d>top){top=d;best=name}
  }
  if(best)used.push({x,z,name:best});return best;
}
const alike=35;   // metres (the lot adds up to nine): the same picture never stands twice in view
const statues={shrine:'statue:mistress',couple:'statue:couple',sisters:'statue:sisters'};
let made=null;
/**
 * One entry for each tomb of generateCemetery(), in its order. mode: statue (its picture comes from the gallery, kerameikos-reliefs.js),
 * shrine, frame (two pictures, the second looks the other way) or own (the slab with its foot takes the place of the pillared stone).
 */
export function gravePlan(spots){
  if(made?.of===spots.length)return made.plan;
  const rng=new RNG('grave reliefs'),used=[],paint=[];
  const plan=spots.map(s=>{
    if(s.isNaiskos){
      const name=farthest([...Object.keys(shrine),statues.shrine],s.x,s.z,used,rng,130,alike);
      if(!name)return {mode:'shrine',list:[]};
      if(name===statues.shrine)return {mode:'statue'};
      return {mode:'shrine',list:[one(name,shrine[name])]};
    }
    // Most stones are one slab with its own top. A few keep the tall pillared front with a picture on either face.
    const kind=rng.random();
    if(kind<.10){const name=farthest([statues.couple,statues.sisters],s.x,s.z,used,rng,130,alike);if(name)return {mode:'statue',variant:name===statues.sisters?1:0}}
    if(kind<.24)return {mode:'frame',list:[0,1].map(()=>{const name=farthest(Object.keys(frame),s.x,s.z,used,rng,130,alike);return name&&one(name,frame[name])}).filter(Boolean)};
    const name=farthest(Object.keys(own),s.x,s.z,used,rng,130,alike);if(!name)return {mode:'frame',list:[]};   // a pillared stone whose field was painted, not carved
    const k=own[name]*(s.tall?rng.range(1.0,1.12):rng.range(.84,.96));
    return {mode:'own',list:[one(name,[k,1])],w:graveStones[name][0]*k,h:graveStones[name][1]*k};
  });
  function one(name,[scale,wide]){return {name,scale,wide,text:graveWords(graveStones[name][2],rng),...gravePaint(rng,paint)}}
  made={of:spots.length,plan};return plan;
}
/** Stones for a family's wall or a roadside shrine: `n` different ones, none used within reach. */
export function familyStones(seed,names,places,used=[],apart=0){
  const rng=new RNG('family stones/'+seed),paint=[];
  return places.map(([x,z])=>{const name=farthest(names,x,z,used,rng,130,apart);return name&&{name,scale:own[name]??1.4,wide:1,text:graveWords(graveStones[name][2],rng),...gravePaint(rng,paint)}});
}
