// An outcrop of the hard blue-grey limestone of the Acropolis hill: a closed
// block, bedded and jointed, with its root carried down into the slope. The
// scan used before was an open shell, and from below one saw through it.
import * as THREE from 'three';
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';

const fract=v=>v-Math.floor(v);
const hash=(a,b=0,c=0)=>fract(Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453);
const ease=t=>t*t*(3-2*t);
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=ease(x-i),v=ease(y-j),w=ease(z-k);
  let sum=0;
  for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let c=0;c<2;c++)
    sum+=(a?u:1-u)*(b?v:1-v)*(c?w:1-w)*hash(i+a,j+b*57,k+c*131);
  return sum;
}
// Same reach as the scan it stands in for: half a metre across, a metre long
// to each side, and .128 up, in units that the placement scales.
export const reach={x:.467,z:.998,top:.128,root:-1.15};
const beds=[-.72,-.42,-.20,-.05,.045,.095];          // joints between the beds
const cuts=Array.from({length:9},(_,i)=>{            // upright joints cutting the plan
  const a=(i+.35+.5*hash(i,3))/9*Math.PI*2;
  return [Math.cos(a),Math.sin(a),.80+.20*hash(i,7)];
});

/** One closed ledge of about 1,300 triangles. */
export function limestoneLedge(){
  const g=new THREE.BoxGeometry(2,2,2,8,11,12),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    let u=p.getX(i),w=p.getZ(i);const v=(p.getY(i)+1)/2;
    // The square plan becomes a disc, and the disc is cut by the joints.
    const square=Math.max(Math.abs(u),Math.abs(w)),far=Math.hypot(u,w)||1,cx=u/far,cz=w/far;
    let rim=1;
    for(const [a,b,d] of cuts){const t=a*cx+b*cz;if(t>.05)rim=Math.min(rim,d/t)}
    rim*=.95+.10*noise(cx*2.3+4,cz*2.3+9,1);
    // Most rows of the grid belong to the part that shows.
    const y=v<.35?reach.root+(-.30-reach.root)*(v/.35):-.30+(reach.top+.30)*((v-.35)/.65);
    const bed=beds.filter(h=>y>h).length;
    // Each bed stands forward or back of the next; the ground widens the root.
    const step=1-.13*hash(bed,11)-.085*Math.max(0,bed-3)-.10*noise(cx*3+bed*5,cz*3,bed*7.3);
    const r=square*rim*(y<-.3?1+.10*(-.3-y):step);
    // The top breaks into two or three treads, dipping gently to one side.
    const tread=Math.round(2.6*noise(cx*r*1.7+2,cz*r*1.7+5,3))/2.6;
    const lift=v>.999?-.075*(1-tread)-.028*cx*r-.03*Math.max(0,r-.55)-.012*noise(cx*r*6,cz*r*6,8):
      -.018*(noise(cx*2.9,cz*2.9,bed)-.5);
    p.setXYZ(i,cx*r*reach.x,Math.min(reach.top,y+lift),cz*r*reach.z);
  }
  g.deleteAttribute('normal');g.deleteAttribute('uv');
  const out=mergeVertices(toCreasedNormals(mergeVertices(g,1e-5),.62),1e-5);
  // World-aligned stone needs no drawn chart; a plain plan keeps the buffer complete.
  const q=out.attributes.position,uv=new Float32Array(q.count*2);
  for(let i=0;i<q.count;i++){uv[2*i]=q.getX(i)+.5*q.getY(i);uv[2*i+1]=q.getZ(i)+.5*q.getY(i)}
  out.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  out.clearGroups();out.name='limestone ledge';
  out.computeBoundingBox();out.computeBoundingSphere();
  return out;
}
