// A marble owl on a column by the way across the Acropolis. An owl of Pentelic
// marble .91 m high, of the early fifth century, was found on the rock
// (Acropolis Museum 1347). An old catalogue has an owl found by the sanctuary of
// Artemis and guesses that it stood on a column close by. This column, its paint
// and its place are ours.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {kit} from './sanctuary-surface.js';
import {placeRelief} from '../sculpt/relief-library.js';

export const owlVotive={x:-106,z:-19.5,yaw:2.75,r:.42,h:3.6};
// The bird itself is carved in pipeline/reliefs/owl.py: a compact body that leans forward, feathers cut into the
// stone, eyes in shallow discs with a trace of their paint. How the old one was feathered and painted is not known to us.
export const setOwl=ground=>placeRelief({name:'owl',x:owlVotive.x,y:ground(owlVotive.x,owlVotive.z)+2.638,z:owlVotive.z,ry:owlVotive.yaw,scale:1.015,size:1.8,worn:0,tone:0xeef1f6});
const marble=[.70,.69,.66],stone=[.52,.44,.31],red=[.33,.065,.038];
export function owlColumn(fine=true){
  const k=kit('owl votive');
  k.box(.92,.22,.92,stone,[0,.04,0]);k.box(.70,.18,.70,marble,[0,.24,0]);
  // Twenty shallow flutes, sharp between, up a shaft that swells a little.
  const n=20,cut=fine?6:2,rows=fine?14:4,p=[],idx=[],round=n*cut;
  for(let j=0;j<=rows;j++)for(let i=0;i<=round;i++){const t=j/rows,a=i/round*Math.PI*2,r=.215*(1-.20*t+.035*Math.sin(Math.PI*t))*(1-.055*Math.sin(Math.PI*((i%cut)/cut)));p.push(r*Math.sin(a),.33+2.05*t,r*Math.cos(a))}
  for(let j=0;j<rows;j++)for(let i=0;i<round;i++){const q=j*(round+1)+i,m=q+round+1;idx.push(q,q+1,m,m,q+1,m+1)}
  const shaft=new BufferGeometry();shaft.setAttribute('position',new Float32BufferAttribute(p,3));shaft.setIndex(idx);
  const flat=shaft.toNonIndexed();flat.computeVertexNormals();k.add(flat,marble,[],[],1,.03);
  k.turn([[.168,0],[.178,.02],[.172,.035],[.20,.055],[.265,.13],[.272,.15],[0,.15]],marble,[0,2.37,0],[],30);
  k.as('paint',()=>{k.turn([[.182,.036],[.186,.048],[.182,.060]],red,[0,2.37,0],[],30)});
  k.box(.60,.12,.60,marble,[0,2.58,0]);
  return k.done();
}
