// The night in which Nauson comes in past the hundred and fifty ships (book
// five, w-sacks): the strip of beach outside the city wall below Mounichia,
// his boat with her nose on the sand, forty sacks, and the covered lamp behind
// them, where nobody sees it from the water.
import {frameAt,round} from './round.js';
/** The middle of it all; v runs down to the sea. */
export const beach=[-5922,4042.2];
export const strand=frameAt(beach,0);
/** Where her keel touches the ground, and how long she is. */
export const boat={bow:[2.75,3.5],long:7.6,wide:2.1,draught:.34};
/** Four across and four deep, and what lies on top of them. */
export const pile=(()=>{
  const out=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)out.push([-2.60+.86*i,.10+.50*j,0]);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)out.push([-2.55+.84*i,.34+.50*j,1]);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)out.push([-2.15+.84*i,.58+.52*j,2]);
  // Four that were put down where somebody had had enough: two of them make a seat, one a stand for the lamp.
  return [...out,[-1.70,.84,3],[-.90,.86,3],[-.90,-.50,'low'],[-.90,-.50,'seat'],[.06,-.46,0],[1.40,1.75,0]];
})();
export const light=[.06,-.46,.30];
export const landing=round({frame:strand,
  seats:{lykos:[.55,-1.85,1.05,-.2,'idle'],'g-nauson':[1.18,-.10,.62,-1.8,'idle'],friend:[-.90,-.54,.1,-1.9,'sit'],mikon:[-2.35,-1.15,.6,-.4,'idle']},
  // From the land: everybody, the sacks, the boat, the open water. Then the two who have to settle it.
  wide:{wide:[2.9,-4.9,2.15,-.20,.9,.55,46],two:[-2.3,-3.7,1.62,1.0,-.35,.98,42]},
  faces:{lykos:[.42,.12,.02,34],'g-nauson':[1.95,-1.95,.02,34],friend:[-.45,-2.45,.02,34]},
  alias:{over:'two'},
});
