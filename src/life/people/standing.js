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
 {id:'supper',rank:2,circle:'potters',who:'krates',text:'Krates was at the door. There are lentils tonight, and a chair that he wants tested.',say:'You came! Sit there. No, there. It’s the third leg that I’m worried about.',gives:{fed:1}},
 {id:'measure',rank:2,circle:'market',who:'philokles',text:'Philokles was at the door before the bell. Would Lykos stand beside the scales for a morning? People argue less when somebody is looking.',say:'Stand there and look as if you’re counting. That’s it. See? He’s put the thumb away.',gives:{obols:2,name:{market:2}}},
 {id:'rope',rank:2,circle:'harbour',who:'eutychos',text:'Eutychos had walked up from Zea. They are hauling two ships, and they want one man who does not shout.',say:'You don’t shout. You’ve no idea what that’s worth. There, she’s in. Here’s yours.',gives:{obols:3,name:{harbour:2}}},
 {id:'graft',rank:2,circle:'land',who:'hegesias',text:'Hegesias sent a boy. The bean has flowered. One is asked to come and look at it.',say:'There. White, with a black eye. It’s looking at you. Put your nose in it.',gives:{name:{land:1}}},
 {id:'claw',rank:3,circle:'stone',who:'teukros',text:'Teukros left a chip of marble on the step. It means that there is a day’s work on the wall, and that he put in a word.',say:'I said, he holds a stone as if it could be woken. They laughed. Then they gave me this for you.',gives:{obols:4,name:{stone:2}}},
 {id:'cup',rank:3,circle:'gods',who:'ariste',text:'Ariste would like somebody steady to carry the basket behind the procession. She says that Lykos looks at the ground so well.',say:'Hold it level. No, she doesn’t mind how you look. She minds the crumbs.',gives:{name:{gods:3},goods:{cheese:1}}},
 {id:'word',rank:3,circle:'hill',who:'stratokles',text:'Stratokles asks whether he may name Lykos in his speech. He has already named him.',say:'I’ll say, I have it from Lykos, who was there. You needn’t do anything. You need only be somewhere.',gives:{name:{hill:2}}},
 {id:'judge',rank:4,circle:null,who:'chrysilla',text:'Two men he has never met are on the step. Each has half a wall. They have agreed on one thing: that Lykos shall say where it goes.',say:'They’re behind there, the two of them. You said, one wall, and both paint their side? They’ve gone quiet. I think that they’re pleased.',gives:{name:{potters:2,market:2}}},
 {id:'table',rank:4,circle:null,who:'herakleides',text:'Herakleides has a dinner in the Piraeus, with couches. He says that they always leave one free for somebody who has done something.',say:'Lie on your left arm, eat with the other, and if somebody sings, look at the ceiling. This one’s yours.',gives:{fed:1,name:{harbour:3}}},
];
/** Who is at the door today? had: {id:slot when last}. */
export function atDoor({slot,rank,of,had={},roll}){
  const last=Math.max(-99,...Object.values(had));if(slot-last<3)return null;
  const list=doors.filter(d=>rank>=d.rank&&(!d.circle||of(d.circle)>=12)&&slot-(had[d.id]??-99)>=24);
  return list.length?list[Math.floor(roll*list.length)%list.length]:null;
}
