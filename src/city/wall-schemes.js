// How the walls of a house are painted, from the floor up, as plain data.
//
// ATTESTED, at Olynthos, a town of the same years (destroyed in 348 BC):
// - Plain plaster in red, white, black or yellow; walls towards the court were
//   sometimes stuccoed too, those on the street never (D. M. Robinson, AJA 36,
//   1932, 16).
// - "The most developed style" there, House of the Comedian: three colours parted
//   by incised lines. North walk: white foot .40 m high, cut into blocks of .56 to
//   .80 m by upright lines; yellow band .08 m; red above. East walk: black foot,
//   white band, red. The coat on mud brick is only 2 to 5 mm thick, so the wall is
//   smooth and closed (Robinson, AJA 36, 1932, 119-120; kept .70 m high).
// - A dining room black below .27 m and red above (AJA 36, 1932, 20-24).
// - House A vii 4: anteroom yellow, red band at the top, black foot; dining room
//   red, yellow band, white foot (N. Cahill, by way of MIT 21H.405, Olynthos).
// - A frieze of flowers in the House of Many Colours, a painted garland in House
//   B iv; three kinds of wall: one colour, several bands, and a scheme of five
//   zones - foot, uprights, patterned course, main field, upper zone (H. Brecoulaki,
//   "Greek Interior Decoration", in G. L. Irby ed., A Companion to Science,
//   Technology, and Medicine in Ancient Greece and Rome, 2016, 679, who dates the
//   beginning of that scheme to the end of the fifth century after E. Walter-Karydi).
// For Athens the writers speak: hangings and a ceiling to be admired at a dinner
// (Aristophanes, Wasps 1215); painting among the wants of the luxurious city (Plato,
// Republic 373a); Alkibiades' painter (Andokides 4.17; Plutarch, Alkibiades 16).
//
// PLAUSIBLE: everything above .70 m, where no wall stands: the height of the main
// field, the second line, the painted moulding under the roof.
// OUR CONJECTURE: which room of which house had which wall.
import rows from '../data/wall-bands.js';

export const pigments={
  lime:0xe6decd,white:0xf0eadc,cream:0xe2d0ab,chalk:0xefe2c0,clay:0xb4966d,mud:0x92764f,   // chalk and clay
  yellow:0xcf9c47,ochre:0xb97f35,red:0x97341f,deep:0x6b231a,rose:0xc08468,  // earths
  black:0x2a2624,line:0xeee5cf,                                              // soot, chalk
  blue:0x35506a,egypt:0x29405a,night:0x22303d,sky:0x6d8ca2,green:0x566643,leaf:0x3f5238,    // the dear ones: Egyptian blue, malachite
  sealed:0x99583e,
};
// Band kinds. A plain field; uprights parted by incised joints; courses of blocks;
// a pattern from the sheet in three inks; a skirting slapped on without a ruler.
const plain=(to,c)=>({to,c}),slap=(to,c)=>({to,c,kind:'slap'}),
  uprights=(to,c,pitch=.68)=>({to,c,kind:'uprights',pitch}),courses=(to,c,high=.36)=>({to,c,kind:'courses',pitch:high}),
  pattern=(to,c,row,a,b=a,d=b)=>({to,c,kind:'pattern',row,inks:[a,b,d]});
const figures=(to,c)=>({to,c,kind:'figures'});   // pictures of our own, room by room: see `hung`
const UP=null;               // as far as the roof
// Heights are metres above the floor; below zero they count down from the top of the wall.
// shine 0..1: burnished; soot 0..1 under the rafters; wear 0..1.
export const schemes={
  // What closes the gable above any of them.
  'gable':           {rank:0,colour:'own',shine:.2,soot:.3,wear:0,bands:[plain(UP,'cream')]},
  // 1. Poor rooms, stores, stables, kitchens: clay or limewash.
  'clay':            {rank:1,colour:'plain',shine:0,soot:.5,wear:.8,bands:[plain(.16,'mud'),plain(UP,'clay')]},
  'limewash':        {rank:1,colour:'white',shine:0,soot:.35,wear:.9,bands:[slap(.12,'clay'),plain(UP,'lime')]},
  'limewash, red foot':  {rank:1,colour:'red',shine:0,soot:.3,wear:.8,bands:[slap(.30,'red'),plain(UP,'lime')]},
  'limewash, ochre foot':{rank:1,colour:'ochre',shine:0,soot:.3,wear:.8,bands:[slap(.36,'yellow'),plain(UP,'lime')]},
  'kitchen':         {rank:1,colour:'smoke',shine:0,soot:1,wear:.9,bands:[slap(.22,'mud'),plain(UP,'cream')]},
  // 2. Ordinary rooms: one colour, a dark foot, a line or two.
  'white, black foot':   {rank:2,colour:'white',shine:.25,soot:.2,wear:.6,bands:[plain(.27,'black'),plain(UP,'lime')]},
  'white, red foot':     {rank:2,colour:'red',shine:.25,soot:.2,wear:.6,bands:[plain(.34,'red'),plain(.98,'lime'),plain(1.00,'red'),plain(UP,'lime')]},
  'white, ochre foot':   {rank:2,colour:'ochre',shine:.25,soot:.2,wear:.6,bands:[plain(.40,'ochre'),plain(.42,'black'),plain(UP,'lime')]},
  'yellow':              {rank:2,colour:'ochre',shine:.25,soot:.2,wear:.6,bands:[plain(.24,'deep'),plain(1.88,'yellow'),plain(1.905,'line'),plain(UP,'lime')]},
  'cream, red foot':     {rank:2,colour:'cream',shine:.3,soot:.1,wear:.6,bands:[plain(.42,'red'),plain(.45,'line'),plain(.47,'black'),plain(UP,'cream')]},
  'white, blue line':    {rank:2,colour:'blue',shine:.25,soot:.2,wear:.6,bands:[plain(.27,'black'),plain(.94,'lime'),plain(.965,'blue'),plain(UP,'lime')]},
  'clay, white line':    {rank:2,colour:'plain',shine:.1,soot:.3,wear:.7,bands:[plain(.30,'deep'),plain(.33,'line'),plain(UP,'cream')]},
  // Washed down with water every day: a hard red-brown coat (baths at Olynthos had one).
  'sealed':              {rank:2,colour:'sealed',shine:.6,soot:.1,wear:.4,bands:[plain(1.20,'sealed'),plain(1.225,'black'),plain(UP,'lime')]},
  // 3. Good rooms, after the walls that were found.
  'Comedian, north walk':{rank:3,colour:'red',shine:.6,soot:.1,wear:.4,bands:[uprights(.40,'white'),plain(.48,'yellow'),plain(2.06,'red'),plain(2.09,'line'),plain(UP,'cream')]},
  'Comedian, east walk': {rank:3,colour:'red',shine:.6,soot:.1,wear:.4,bands:[plain(.40,'black'),plain(.48,'white'),plain(2.06,'red'),plain(2.09,'line'),plain(UP,'cream')]},
  'A vii 4, anteroom':   {rank:3,colour:'ochre',shine:.6,soot:.1,wear:.4,bands:[plain(.24,'black'),plain(-.34,'yellow'),plain(-.14,'red'),plain(UP,'cream')]},
  'A vii 4, dining room':{rank:3,colour:'red',shine:.6,soot:.1,wear:.4,bands:[uprights(.30,'white'),plain(.38,'yellow'),plain(-.40,'red'),plain(-.36,'line'),plain(UP,'cream')]},
  'black foot, red wall':{rank:3,colour:'red',shine:.6,soot:.1,wear:.4,bands:[plain(.27,'black'),plain(-.40,'red'),plain(-.375,'line'),plain(UP,'lime')]},
  'ochre uprights':      {rank:3,colour:'ochre',shine:.55,soot:.1,wear:.4,bands:[plain(.14,'deep'),uprights(.88,'ochre'),plain(.905,'black'),plain(.955,'white'),plain(-.40,'cream'),plain(-.375,'red'),plain(UP,'lime')]},
  'blue foot, white uprights':{rank:3,colour:'blue',shine:.55,soot:.1,wear:.4,bands:[plain(.24,'blue'),uprights(.90,'white'),plain(.925,'red'),plain(UP,'lime')]},
  'white with a wreath': {rank:3,colour:'white',shine:.55,soot:.1,wear:.35,bands:[plain(.16,'ochre'),uprights(.90,'white'),plain(.915,'red'),pattern(1.035,'white','myrtle','leaf','green','rose'),plain(1.05,'red'),plain(UP,'lime')]},
  'cream with a wreath': {rank:3,colour:'cream',shine:.55,soot:.1,wear:.35,bands:[plain(.18,'deep'),uprights(.92,'cream'),plain(.935,'blue'),pattern(1.055,'lime','myrtle','leaf','green','red'),plain(1.07,'blue'),plain(-.34,'lime'),plain(-.32,'red'),plain(UP,'cream')]},
  'white, laurel':       {rank:3,colour:'plain',shine:.5,soot:.1,wear:.4,bands:[plain(.27,'black'),plain(.93,'white'),plain(.945,'black'),pattern(1.045,'cream','laurel','leaf','green','red'),plain(1.06,'black'),plain(UP,'lime')]},
  'blue wall, ivy':      {rank:3,colour:'blue',shine:.6,soot:.1,wear:.35,bands:[plain(.18,'black'),uprights(.88,'white'),plain(.90,'red'),pattern(1.05,'night','ivy','cream','yellow','rose'),plain(1.07,'red'),plain(-.44,'blue'),plain(-.415,'line'),plain(UP,'cream')]},
  'red below, ivy above':{rank:3,colour:'ivy',shine:.6,soot:.1,wear:.35,bands:[plain(.18,'black'),uprights(.92,'red'),plain(.94,'line'),plain(1.36,'lime'),plain(1.375,'red'),pattern(1.535,'lime','ivy','leaf','green','red'),plain(1.55,'red'),plain(UP,'lime')]},
  // 4. The best rooms: five zones, one patterned course.
  'red uprights, key':   {rank:4,colour:'red',shine:.85,soot:.05,wear:.2,bands:[plain(.18,'black'),uprights(.94,'red',.92),plain(.965,'line'),pattern(1.085,'cream','key','black'),plain(1.11,'line'),plain(-.56,'cream'),plain(-.535,'red'),plain(-.10,'lime'),pattern(UP,'cream','egg','black','red','blue')]},
  'white uprights, palmettes':{rank:4,colour:'white',shine:.85,soot:.05,wear:.2,bands:[plain(.20,'red'),uprights(.96,'white',.92),plain(.98,'yellow'),pattern(1.18,'night','anthemion','cream','rose','yellow'),plain(1.20,'yellow'),plain(-.52,'red'),plain(-.49,'line'),plain(-.09,'cream'),pattern(UP,'lime','leaf','black','red','blue')]},
  'ochre uprights, wave':{rank:4,colour:'ochre',shine:.85,soot:.05,wear:.2,bands:[plain(.18,'black'),uprights(.90,'yellow',.92),plain(.925,'black'),pattern(1.035,'lime','wave','blue'),plain(1.055,'black'),courses(-.50,'white',.37),plain(-.475,'red'),plain(-.08,'yellow'),pattern(UP,'lime','tongue','black','red','blue')]},
  'yellow wall, ivy':    {rank:4,colour:'ochre',shine:.85,soot:.05,wear:.2,bands:[plain(.20,'black'),uprights(.94,'white',.92),plain(.96,'red'),pattern(1.12,'black','ivy','cream','yellow','rose'),plain(1.14,'red'),plain(-.50,'yellow'),plain(-.475,'black'),plain(-.09,'lime'),pattern(UP,'cream','egg','black','red','blue')]},
  'white wall, garlands':{rank:4,colour:'garland',shine:.8,soot:.05,wear:.2,bands:[plain(.18,'black'),uprights(.92,'red',.92),plain(.94,'line'),pattern(1.07,'cream','stopt','black','red'),plain(1.09,'line'),plain(1.52,'white'),pattern(1.86,'white','garland','leaf','red','yellow'),plain(-.42,'white'),plain(-.395,'red'),plain(UP,'cream')]},
  'blue uprights, palmettes':{rank:4,colour:'blue',shine:.85,soot:.05,wear:.2,bands:[plain(.18,'white'),uprights(.92,'blue',.92),plain(.945,'line'),pattern(1.135,'red','anthemion','cream','yellow','night'),plain(1.16,'line'),courses(-.50,'cream',.38),plain(-.475,'blue'),plain(-.09,'lime'),pattern(UP,'cream','leaf','black','red','blue')]},
  'red wall, vine':      {rank:4,colour:'vine',shine:.85,soot:.05,wear:.2,bands:[plain(.20,'black'),uprights(.94,'white',.92),plain(.96,'black'),pattern(1.18,'cream','vine','leaf','green','deep'),plain(1.20,'black'),plain(-.50,'red'),plain(-.475,'line'),plain(-.08,'cream'),pattern(UP,'lime','tongue','black','red','blue')]},
  // Walls open to the sky of a court: a hard foot against the splash, few colours.
  'yard, limewash':      {rank:1,colour:'yard',shine:.1,soot:0,wear:.9,air:1,bands:[slap(.46,'clay'),plain(UP,'lime')]},
  'court, red foot':     {rank:4,colour:'court',shine:.4,soot:0,wear:.5,air:1,bands:[plain(.22,'black'),uprights(1.02,'red',.92),plain(1.05,'line'),pattern(1.17,'cream','key','black'),plain(1.20,'line'),plain(-.30,'lime'),plain(-.275,'red'),plain(UP,'cream')]},
  // The house of Kallias in Melite (reports/grand-houses-rooms.md). His family held the torch at Eleusis.
  'torchbearer':         {rank:4,colour:'own',shine:.95,soot:.04,wear:.12,bands:[plain(.20,'black'),uprights(1.22,'red',1.04),plain(1.245,'line'),figures(1.62,'egypt'),plain(1.645,'line'),courses(2.06,'cream',.42),pattern(2.38,'cream','garland','leaf','red','yellow'),plain(2.40,'red'),courses(-1.02,'cream',.48),plain(-.995,'black'),pattern(-.80,'white','anthemion','red','blue','yellow'),plain(-.775,'black'),plain(-.11,'yellow'),pattern(UP,'cream','egg','black','red','blue')]},
  'torchbearer, anteroom':{rank:4,colour:'own',shine:.9,soot:.04,wear:.15,bands:[plain(.20,'deep'),uprights(.98,'white',.92),plain(1.00,'yellow'),pattern(1.20,'night','anthemion','cream','rose','yellow'),plain(1.22,'yellow'),plain(-.52,'yellow'),plain(-.495,'red'),plain(-.09,'lime'),pattern(UP,'cream','leaf','black','red','blue')]},
  'painter\'s room':     {rank:5,colour:'own',shine:.9,soot:.03,wear:.12,bands:[plain(.18,'black'),uprights(.86,'deep',.92),plain(.885,'line'),figures(-.62,'chalk'),plain(-.595,'line'),plain(-.45,'deep'),pattern(-.36,'cream','plait','black','red','yellow'),plain(-.33,'line'),plain(UP,'night')]},
};
// Room by room for a house of its own.
const own={'house-of-nikias':{andron:'red uprights, key'},'choragos-house-south':{andron:'blue uprights, palmettes'},'weavers-house':{andron:'white with a wreath'},
  'melite-kallias':{dining:'torchbearer',ante:'torchbearer, anteroom',exedra:'painter\'s room',small:'red below, ivy above',walks:'Comedian, north walk',
  court:'court, red foot',loom:'blue foot, white uprights',women:'cream with a wreath',way:'cream, red foot',side:'white, ochre foot',bath:'sealed',kitchen:'kitchen',guest:'limewash',porter:'limewash, red foot',store:'limewash',cellar:'clay',stair:'limewash, ochre foot'}};

// Pictures laid into a band of kind `figures`: [name in data/wall-pictures.js, metres from
// the left end of the wall], by the side of the room on which the wall stands.
export const hung={'melite-kallias':{
  dining:{east:[['dining-east',0]],north:[['dining-north',0]],south:[['dining-south',0]],west:[['dining-west-1',0],['dining-west-2',5.42]]},
  exedra:{east:[['exedra-east',0]],north:[['exedra-north',0]],south:[['exedra-south',0]]}}};
export const sideOf=([x,z])=>Math.abs(x)>Math.abs(z)?(x<0?'east':'west'):z<0?'south':'north';

export const names=Object.keys(schemes);
const mix=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^b;h=Math.imul(h^h>>>13,0xc2b2ae35);return (h^h>>>16)>>>0};
export const seedOf=text=>{let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
// The wall of one room. Rooms of one rank in one house never show the same wall
// twice while there is another to be had: `used` remembers what the house has.
const uses=(n,list)=>schemes[n].bands.some(b=>list.includes(b.c)||(b.inks??[]).some(c=>list.includes(c)));
// without: pigments that this house does not have.
export function schemeFor({house,room,rank=2,colour,without,used=new Set()}){
  const mine=own[house]?.[room];if(mine)return mine;
  const special=['court','yard','smoke','sealed'];
  let list=special.includes(colour)?names.filter(n=>schemes[n].colour===colour):[];
  // A house without some pigment goes a rank lower rather than without its rule.
  for(let r=Math.max(1,Math.min(4,rank));r&&!list.length;r--){
    const fit=names.filter(n=>schemes[n].rank===r&&![...special,'own'].includes(schemes[n].colour)&&!(without&&uses(n,without))),asked=fit.filter(n=>schemes[n].colour===colour);
    list=asked.length?asked:fit;
  }
  const fresh=list.filter(n=>!used.has(n)),l=fresh.length?fresh:list,name=l[mix(seedOf(house),seedOf(room))%l.length];
  used.add(name);return name;
}
// The bands of a wall of this height, in metres, lowest first.
export function layout(name,high){
  let from=0;
  return schemes[name].bands.map(b=>{const to=b.to===UP?high:b.to<0?high+b.to:b.to,r={...b,from,to};from=to;return r});
}

// All schemes as one small picture for the shader (materials/wall-paint.js): row 0
// says where each pattern lies on its sheet, then a row for each scheme.
export const WIDE=32;
export const kinds=['plain','uprights','courses','pattern','slap','figures'],patterns=Object.keys(rows);
export function table(){
  const data=new Float32Array(4*WIDE*(names.length+1)),put=(x,y,v)=>data.set(v,4*(y*WIDE+x));
  patterns.forEach((k,i)=>put(i,0,rows[k]));   // top, foot, height, units
  names.forEach((n,i)=>{
    const s=schemes[n];put(0,i+1,[s.shine,s.soot,s.wear,(s.air??0)]);
    s.bands.forEach((b,k)=>{
      put(1+2*k,i+1,[b.to===UP?99:b.to,pigments[b.c],kinds.indexOf(b.kind??'plain'),b.kind==='pattern'?patterns.indexOf(b.row):b.pitch??0]);
      put(2+2*k,i+1,[...(b.inks??[b.c,b.c,b.c]).map(c=>pigments[c]),0]);
    });
  });
  return {data,width:WIDE,height:names.length+1};
}
export const rowOf=name=>names.indexOf(name)+1;
