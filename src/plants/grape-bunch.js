// Bunches of grapes in true berries, for vines, baskets and drying mats.
// Colours are linear and come from the species register.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RNG} from '../core/rng.js';
import {species} from './species.js';

const berry=(()=>{const g=new T.IcosahedronGeometry(1,0);g.deleteAttribute('uv');g.setAttribute('normal',g.attributes.position.clone());return g})();
const simple=(()=>{const g=new T.OctahedronGeometry(1,0);g.deleteAttribute('uv');g.setAttribute('normal',g.attributes.position.clone());return g})();
const pose=new T.Object3D(),tone=new T.Color();
/**
 * One bunch hanging from y=0. white: green-gold grapes. lying: half a bunch on
 * a flat ground at y=0. dry: how far the sun has shrunk it, 0..1.
 * light: fewer, plainer berries, for more than four metres away.
 */
export function grapeBunch(rng,{white=false,lying=false,dry=0,length=.20,light=false}={}){
  const parts=[],{vine}=species,rows=light?4:7,one=light?simple:berry,swell=light?2.15:1;
  const put=(g,r,gr,b)=>{const n=g.attributes.position.count,c=new Float32Array(3*n);for(let i=0;i<n;i++)c.set([r,gr,b],3*i);g.setAttribute('color',new T.BufferAttribute(c,3));parts.push(g)};
  for(let j=0;j<rows;j++){
    const t=j/(rows-1),wide=.047*Math.sin(Math.PI*Math.min(1,.28+.62*t))*(1.08-.35*t),n=Math.max(1,Math.round((j===rows-1?1:(light?3.4:6.4)*wide/.047)));
    for(let i=0;i<n;i++){
      const a=j*2.4+i*Math.PI*2/n+rng.range(-.2,.2),s=.0150*rng.range(.88,1.14)*(1-.35*dry)*swell;
      let x=Math.cos(a)*wide,y=-.03-length*.82*t+rng.range(-.006,.006),z=Math.sin(a)*wide;
      if(lying){[x,y,z]=[y+length*.5,.010+Math.max(0,z*.62+.018),x]}
      const g=one.clone();pose.position.set(x,y,z);pose.rotation.set(0,a,0);pose.scale.set(s,s*(1.12-.3*dry),s);pose.updateMatrix();g.applyMatrix4(pose.matrix);
      const roll=rng.random();
      tone.setHex(white?(roll<.6?vine.unripe:0xa9ab55):roll<.2?vine.bloomed:vine.grape[Math.floor(rng.random()*vine.grape.length)]);
      const k=rng.range(.78,1.18);tone.multiplyScalar(k);
      if(dry){const q=.75*dry;tone.r+=(.10-tone.r)*q;tone.g+=(.045-tone.g)*q;tone.b+=(.03-tone.b)*q}
      put(g,tone.r,tone.g,tone.b);
    }
  }
  if(light){const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g}
  const stalk=new T.CylinderGeometry(.0022,.003,length*.5,4,1,true).toNonIndexed();stalk.deleteAttribute('uv');
  if(lying)stalk.rotateZ(Math.PI/2).translate(length*.45,.02,0);else stalk.translate(0,-length*.22,0);
  tone.setHex(vine.stalk);put(stalk,tone.r,tone.g,tone.b);
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
/** A heap of bunches on a disc of radius r, for a full basket. */
export function grapeHeap(rng,r,count,o={}){
  const parts=[];
  for(let i=0;i<count;i++){
    const a=i*2.4,d=r*.86*Math.sqrt((i+.4)/count),g=grapeBunch(rng,{...o,white:o.white??i%7===3});
    g.translate(0,.10,0);g.rotateZ(Math.PI/2+rng.range(-.3,.3)).rotateY(a+rng.range(-.8,.8)).translate(Math.cos(a)*d,.055+.09*(1-d*d/(r*r)),Math.sin(a)*d);parts.push(g);
  }
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
/** Fruit of one bush: bunches beneath the arms, close to the head of the vine. */
export function vineFruit(seed,{white=false,count=6,high=false,light=false}={}){
  const rng=new RNG('vine fruit/'+seed),parts=[];
  for(let i=0;i<count;i++){
    const a=i*2.4+rng.range(-.3,.3),d=rng.range(.24,.40),g=grapeBunch(light?new RNG(seed+i):rng,{white,length:rng.range(.15,.21),light});
    g.translate(Math.cos(a)*d,high?rng.range(.62,1.02):rng.range(.37,.50),Math.sin(a)*d);parts.push(g);
  }
  const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
