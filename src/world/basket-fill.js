// What lies in the baskets of all the kits. A bare lump of tan reads as a
// potato, which nobody here had seen: so grain, meal and sand lie as a smooth
// heap, and pears, onions and loaves have their own shape. The colour that a
// kit asks for says which it is.
import {ConeGeometry,CylinderGeometry,LatheGeometry,SphereGeometry,Vector2} from 'three';
import {RNG} from '../core/rng.js';

// A bulb with its dry neck, a tuft of root and ribs of papery skin.
// Garlic is squat and cloved, onions round with a brown sheen.
export function bulb(k,r,c,[x,y,z],{clove=false,dir=1,sides=8,turn=0,tilt=0}={}){
  const g=new LatheGeometry([[0,-.80],[.66,-.60],[.97,-.10],[.88,.32],[.30,.84],[.12,1.2],[.09,1.66]].map(([a,b])=>new Vector2(a*r,b*r*(clove?.86:.95))),sides);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getZ(i),p.getX(i)),h=p.getY(i)/r,m=1+(clove?.10:.035)*Math.cos(a*(clove?5:sides/2))*(h<.8?1:0);
    p.setXYZ(i,p.getX(i)*m,p.getY(i),p.getZ(i)*m);
  }
  g.computeVertexNormals();
  const spin=[tilt+(dir<0?Math.PI:0),turn,tilt*.6];
  k.add(g,c,[x,y,z],spin,1,.24);
  k.add(new ConeGeometry(r*.24,r*.34,5),[.24,.18,.11],[x,y-dir*r*.86,z],[dir>0?Math.PI:0,0,0]);
}

const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.012);

/** 'onion', 'garlic', 'loaf', 'pear', 'heap', or 'round' for olives, figs, wool and the like. */
export function fillKind([r,g,b]){
  if(near([r,g,b],[.33,.125,.045]))return 'onion';
  if(near([r,g,b],[.68,.60,.50]))return 'garlic';
  const green=g/r,blue=b/r;
  if(r<.38||green<.52||green>.86||blue>.56)return 'round';
  return green<.63&&blue>.19?'loaf':blue<.215?'pear':'heap';
}

function heap(k,rng,r,y,[x,,z],c){
  const g=new SphereGeometry(r*.88,18,6,0,Math.PI*2,0,Math.PI/2),q=g.attributes.position,turn=rng.range(0,6),lean=rng.range(.05,.16);
  for(let i=0;i<q.count;i++){
    const a=q.getX(i)/r,b=q.getZ(i)/r,d=Math.min(1,Math.hypot(a,b)/.88);
    // Poured, not moulded: flat at the rim, its top off the middle, one scoop taken.
    q.setY(i,r*(.36*(1-d)**1.15+lean*Math.cos(Math.atan2(b,a)-turn)*d*(1-d)-.10*Math.exp(-((a-.3)**2+(b-.25)**2)*26)));
  }
  g.computeVertexNormals();k.add(g,c,[x,y,z],[0,0,0],1,.05,.05);
  // Only kernels break the smooth slope, and a few of them.
  for(let i=0;i<34;i++){
    const d=Math.sqrt(rng.random())*.8,a=rng.range(0,6.283);
    k.add(new ConeGeometry(.0045,.013,4),c.map(v=>v*rng.range(.8,1.25)),[x+Math.cos(a)*d*r,y+r*.36*(1-d/.88)**1.15+.003,z+Math.sin(a)*d*r],[1.5,a,rng.range(0,3)],1,.05,.05);
  }
}

const PEAR=[[0,-.95],[.55,-.86],[.95,-.38],[.90,.12],[.52,.72],[.34,1.12],[.16,1.34],[0,1.38]];
function pear(k,rng,s,at,c){
  const tilt=[rng.range(.9,1.9),rng.range(0,6.283),rng.range(-.5,.5)];
  k.add(new LatheGeometry(PEAR.map(([a,b])=>new Vector2(a*s*.92,b*s*.92)),9),c,at,tilt,1,.14,.03);
  const stem=new CylinderGeometry(s*.05,s*.07,s*.6,4);stem.translate(0,s*1.5,0);k.add(stem,[.10,.066,.036],at,tilt);
}
function loaf(k,rng,s,at,c){
  // Flat and round, scored crosswise before the oven, as the baker's loaves are.
  const g=new SphereGeometry(s*1.25,16,7),q=g.attributes.position;
  for(let i=0;i<q.count;i++){
    const x=q.getX(i),z=q.getZ(i),y=q.getY(i)*(q.getY(i)>0?.52:.26),cut=Math.min(Math.abs(x),Math.abs(z))/s;
    q.setY(i,y-(y>0?s*.13*Math.max(0,1-cut/.18):0));
  }
  g.computeVertexNormals();k.add(g,c,at,[rng.range(-.35,.35),rng.range(0,6.283),rng.range(-.35,.35)],1,.12,.03);
}

/** Fills a basket of radius r and height h that stands at p. */
export function fillBasket(k,r,h,p,fill,lump){
  // Its own dice, so what lies here moves nothing else in the kit.
  const rng=new RNG('basket/'+[r,h,...p].map(v=>v.toFixed(3)).join()),kind=fillKind(fill);
  if(kind==='heap')return heap(k,rng,r,p[1]+h*.80,p,fill);
  const size=kind==='pear'?Math.max(.03,lump*.86):kind==='loaf'?Math.max(.048,lump):lump,n=Math.round(r*r*(kind==='loaf'?.6:.75)/(size*size));
  for(let i=0;i<n;i++){
    const a=i*2.4,d=r*.82*Math.sqrt(rng.random()),at=[p[0]+Math.cos(a)*d,p[1]+h*.80+.55*(r-d)*.35,p[2]+Math.sin(a)*d];
    if(kind==='pear')pear(k,rng,size*rng.range(.88,1.1),at,fill);
    else if(kind==='loaf')loaf(k,rng,size*rng.range(.92,1.08),at,fill);
    else if(kind==='onion'||kind==='garlic')bulb(k,size*rng.range(.78,1),fill,at,{clove:kind==='garlic',turn:a,tilt:rng.range(-1.5,1.5)});
    else k.ball(size*rng.range(.8,1.15),fill,at,[1,rng.range(.75,1),1],[rng.range(0,3),0,0],size<.03?0:1);
  }
}
