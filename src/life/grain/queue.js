// The morning on which meal costs twice what it did at breakfast (book four,
// g-dear): Chrysis behind her table in the Agora, with one sack left, and the
// people who want something out of it. She faces up the slope to the north,
// where there is room between the plane tree and the awnings.
import {frameAt,round} from './round.js';
export const pitch=[-395.5,-522];
export const market=frameAt(pitch,Math.PI);
/** Her table, and the sack beside it. */
export const table={at:[0,.66],w:1.02,d:.50,h:.72},sack=[-.86,.30];
export const dear=round({frame:market,
  seats:{'g-chrysis':[0,0,.10,1.4,'idle'],'g-ampelis':[.16,1.42,.02,0,'idle'],'g-phanes':[.74,1.50,.10,.1,'idle'],lykos:[-1.28,1.16,-.12,.10,'idle'],mikon:[-1.95,1.62,-.2,.4,'idle']},
  // Over her shoulder, at whoever's turn it is and all who come after; and from the side.
  wide:{wide:[-.92,-1.35,1.92,.22,2.1,.92,48],two:[2.75,.35,1.55,-.45,.86,.98,44]},
  faces:{'g-chrysis':[-.62,1.86,.02,34],'g-ampelis':[-.82,-.26,.02,34],'g-phanes':[.42,-.42,.16,36],lykos:[-.72,-.70,.02,34]},
  alias:{over:'two'},
});
// They have come in a hurry, with whatever there was at home to carry it away in.
const kinds={man:{sex:'men',age:'adult',dress:'tunic'},old:{sex:'men',age:'elder'},woman:{sex:'women',age:'adult'},crone:{sex:'women',age:'elder'},boy:{sex:'men',age:'child',dress:'tunic'}};
const rest=[[.10,2.36,'old','lean'],[-.06,3.18,'woman','hip'],[.20,3.98,'man','folded'],[-.02,4.80,'crone','clasp'],[.72,4.92,'boy','behind'],[.26,5.62,'woman','idle'],[.02,6.46,'man','hip'],[-.60,7.10,'old','folded']];
export const waiting=()=>rest.map(([u,v,k,act],i)=>{const [x,z]=market.at(u,v);return {x,z,yaw:market.yaw(Math.atan2((i%2?.3:-.2)-u,-v)),act,who:{seed:7411+i*41,...kinds[k]},things:act==='lean'?['staff']:act==='idle'?['hand-basket']:[]}});
export const around={at:market.at(0,3.6),r:5.4};
