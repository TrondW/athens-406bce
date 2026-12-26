// How he stands with somebody: a word, never a number on the screen. Pure.
// The circles of life/name.js hold what he has earned. One good deed does not
// make a friend of the city: people speak of the deed itself (deeds.js), and that
// is all. A bad one closes doors for a day.
export const order=['cold','new','known','liked','great'];
/** of: what this circle thinks (0 to 100), rank: his name in the whole city (0 to 5),
 *  deed: the last public deed {good, ago (slots)} or null, late: debts gone by. */
export function standing({of=0,rank=0,deed=null,late=0}={}){
  if(deed&&deed.ago<=1&&deed.good<0||late>1)return 'cold';
  let i=of>=60||rank>=4?4:of>=26||rank>=3?3:of>=8||rank>=2?2:1;
  if(late&&i>1)i--;
  return order[i];
}
/** Does somebody in the street know his name? Not before he has one in the city, or
 *  before they have often said good day to each other. n: the days they have met. */
export const knows=(rank,n=0)=>rank>=2||n>3;
/** What a seller asks of him, as a share of the price. The market multiplies by it. */
export const markup=s=>({cold:1.2,new:1.05,known:1,liked:.95,great:.9})[s]??1;
/** Do they make room on the bench? Do they cross the street? */
export const room=s=>s==='liked'||s==='great',cross=s=>s==='cold';
/** Who comes to his door in the morning, by rank and circle: an invitation or a request.
 *  Every word is ours. rank: the least rank; circle: where he must be somebody. */
export const doors=[
 {id:'supper',rank:2,circle:'potters',who:'krates',text:'Krates was at the door. He’s got lentils on for tonight, and he’s mended a chair, and would Lykos come and sit on it?',say:'You came! Sit there. No, there. It’s the third leg that I’m worried about.',gives:{fed:1}},
 {id:'measure',rank:2,circle:'market',who:'philokles',text:'Philokles was at the door before the bell. He wants Lykos to stand next to the scales for the morning. People don’t argue so much when there’s somebody looking.',say:'Just stand there, and look as if you’re counting. That’s it. See that? He’s taken his thumb off the scale.',gives:{obols:2,name:{market:2}}},
 {id:'rope',rank:2,circle:'harbour',who:'eutychos',text:'Eutychos had walked all the way up from Zea. They’re hauling two ships out today, and they could do with somebody who doesn’t shout.',say:'There, she’s in. That’s the first time this year that nobody’s lost his temper. Here’s yours.',gives:{obols:3,name:{harbour:2}}},
 {id:'graft',rank:2,circle:'land',who:'hegesias',text:'Hegesias sent a boy. The bean’s flowered! Lykos is to come and look at it.',say:'There! It’s white, with a black spot in it. Go on, put your nose in. Isn’t that good?',gives:{name:{land:1}}},
 {id:'claw',rank:3,circle:'stone',who:'teukros',text:'Teukros left a chip of marble on the step. That means there’s a day’s work going up on the wall, and he’s put in a word.',say:'I told them you were careful. I said you put a stone down as if it was asleep. They laughed, but they gave me this for you.',gives:{obols:4,name:{stone:2}}},
 {id:'cup',rank:3,circle:'gods',who:'ariste',text:'Ariste needs somebody steady to carry the basket behind the procession. The last one tripped.',say:'Keep it level. You look fine, don’t worry about that. Just don’t drop any cakes.',gives:{name:{gods:3},goods:{cheese:1}}},
 {id:'word',rank:3,circle:'hill',who:'stratokles',text:'Stratokles would like to mention Lykos in his speech. It turns out that he’s mentioned him already.',say:'All I say is that I’ve got it from Lykos, who was there. You don’t have to do anything. You don’t even have to come. Well, it’d be nice if you came.',gives:{name:{hill:2}}},
 {id:'judge',rank:4,circle:null,who:'chrysilla',text:'There were two men on the step whom he’d never met. They’ve been fighting about a wall between their houses. They want Lykos to say where it goes.',say:'They’re round the back, the two of them. You told them one wall, right down the middle, and each of them paints his own side? They’ve stopped shouting, anyway. I haven’t slept for three nights.',gives:{name:{potters:2,market:2}}},
 {id:'table',rank:4,circle:null,who:'herakleides',text:'Herakleides is giving a dinner down in the Piraeus, a proper one, with couches. There’s a place for Lykos.',say:'This one’s yours. You lie on your left arm and eat with the right. If somebody starts singing, look at the ceiling. That’s what I do.',gives:{fed:1,name:{harbour:3}}},
];
/** Who is at the door today? had: {id:slot when last}. */
export function atDoor({slot,rank,of,had={},roll}){
  const last=Math.max(-99,...Object.values(had));if(slot-last<3)return null;
  const list=doors.filter(d=>rank>=d.rank&&(!d.circle||of(d.circle)>=12)&&slot-(had[d.id]??-99)>=24);
  return list.length?list[Math.floor(roll*list.length)%list.length]:null;
}
