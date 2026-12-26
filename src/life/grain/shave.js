// The barber's stool by the altar in the winter of the siege (book five,
// w-chair): an old man on it with half a beard, four who are waiting for their
// turn, and the man with the new belt behind them all. The slope falls to the
// east; he looks up it, with the wall at his back.
import {frameAt,round} from './round.js';
export const stool=[-405.7,-514.4];
export const corner=frameAt(stool,-Math.PI/2);
export const shaving=round({frame:corner,
  // Meidon stands at his shoulder, where a barber stands. The other one has come closer than anybody asked him to.
  seats:{'g-meidon':[.46,-.30,.10,1.3,'idle'],'g-errand':[-.66,-.92,-.10,.5,'folded'],lykos:[-1.15,1.50,-.15,-.3,'idle'],mikon:[-1.92,1.86,-.1,-.1,'idle']},
  // From the front, over his shoulder; and close, the old man with the razor beside him.
  wide:{wide:[.62,3.30,1.30,-.12,-.30,1.10,46],two:[1.10,2.05,1.25,-.12,-.35,1.12,42],old:[.52,1.62,.98,.14,-.10,1.12,32]},
  faces:{'g-meidon':[.10,1.62,.04,34],'g-errand':[-.72,1.0,.06,34],lykos:[-.02,-.98,.06,34]},
  alias:{over:'two'},
});
// Whoever sits for his beard says nothing to anybody. "There are six people here", says Lykos: these five, and the barber.
const old=[0,0,'elder','men','sit',['stool'],[0,3]],rest=[[1.62,.52,'adult','women','clasp',[],[.1,0]],[1.98,-.38,'adult','men','folded',[],[.2,0]],[-1.75,-.10,'elder','men','lean',['staff'],[-.2,-.1]],[-1.36,-1.12,'adult','men','idle',[],[-.2,0]]];
export const waiting=()=>[old,...rest].map(([u,v,age,sex,act,things,[a,b]],i)=>{const [x,z]=corner.at(u,v);return {x,z,yaw:corner.yaw(Math.atan2(a-u,b-v)),act,things,who:{seed:7727+i*37,sex,age,...(sex==='men'?{dress:i%2?'tunic':'himation'}:{})}}});
export const around={at:corner.at(0,.6),r:4.4};
