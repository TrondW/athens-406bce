// Plain Greek tables in place of three scans whose turned legs, shaped aprons
// and stretchers belong to the eighteenth century or later. Outline, height and
// the middles of the feet stay those of the scans, so nothing set on them moves.
//
// The dining table has three legs, two at one end and one at the other: the
// common trapeza of symposium scenes (G. M. A. Richter, The Furniture of the
// Greeks, Etruscans and Romans, 1966, section on tables; from general knowledge).
// Work tables are boards on two trestles. Their joints are ours.
import {kit} from './sanctuary-surface.js';

const oak=[.31,.205,.12],dark=[.235,.150,.085];
// Half length, half depth, height, and middles of the feet.
const sizes={WoodenTable_01:[1.377,.503,.84,1.2765,.3925],wooden_table_02:[.5675,.353,.80,.486,.271],small_wooden_table_01:[.6187,.297,.711]};
export function greekTable(id){
  const size=sizes[id];if(!size)return null;
  const [a,b,h,u,v]=size,k=kit('greek table/'+id);
  k.as('wood',()=>{
    if(!u){
      // A light table: boards with a low edge, tapering legs with a cut foot.
      for(let i=0;i<3;i++)k.box(2*a,.030,2*b/3-.003,oak,[0,h-.015,b*(2*i-2)/3]);
      for(const j of [-1,1])k.box(.07,.034,2*b-.05,dark,[j*(a-.10),h-.047,0]);
      for(const [x,z] of [[a-.09,b-.05],[a-.09,.05-b],[.09-a,0]]){
        const s=Math.sign(x);
        k.rod([x,h-.05,z],[x+s*.02,.045,z],.034,dark,8,.021);
        k.box(.062,.046,.050,dark,[x+s*.026,.023,z]);
      }
      for(const x of [a-.09,.09-a])k.box(.030,.055,x>0?2*b-.14:.22,dark,[x,h-.085,0]);
      k.box(2*a-.24,.044,.026,dark,[0,h-.086,0]);
    }else{
      const n=b>.4?4:3,leg=b>.4?.074:.052,apart=b>.4?.17:.12,top=h-.052;
      for(let i=0;i<n;i++)k.box(2*a-.012*((i*5)%3),.052,2*b/n-.004,oak,[.006*((i%2)*2-1),h-.026,b*((2*i+1)/n-1)]);
      for(const s of [-1,1]){
        const x=s*u;
        k.box(leg*1.15,.07,2*(v-apart)+.30,dark,[x,top-.035,0]);
        for(const j of [-1,1]){
          // Splayed legs, sawn level: the foot block carries the exact bearing.
          k.rod([x,top-.05,j*(v-apart)],[x,.05,j*v],leg*.56,dark,8,leg*.50);
          k.box(leg,.056,leg,dark,[x,.028,j*v]);
        }
        k.box(leg*.6,leg*.85,2*v-apart*.7,dark,[x,h*.34,0]);
      }
      if(b>.4)for(const s of [-1,1])k.rod([s*u,h*.36,0],[s*(u-.52),top-.03,0],.023,dark,7);
    }
  });
  return k.done();
}
