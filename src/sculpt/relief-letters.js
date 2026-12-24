// Words cut into the frame of a relief. They are no part of the carved picture: every stone gets its own,
// drawn from strokes, and always from left to right. Each stroke is a groove with two flanks, filled with red.
import {BufferAttribute,BufferGeometry} from 'three';
import {atticStroke} from '../arch/attic-lettering.js';

// Ionic letters on a square of one, in use on private stones well before the state took them over in 403/2
// (L. Threatte, The Grammar of Attic Inscriptions I, 1980, 26-51).
const O='.87,.5 .8,.72 .64,.88 .45,.92 .26,.88 .1,.72 .03,.5 .1,.28 .26,.12 .45,.08 .64,.12 .8,.28 .87,.5';
const ionic={Α:'0,0 .5,1 1,0;.2,.38 .8,.38',Β:'0,0 0,1 .7,.95 .75,.6 0,.52 .85,.42 .85,.06 0,0',Γ:'0,0 0,1 .8,1',Δ:'0,0 .5,1 1,0 0,0',Ε:'.8,1 0,1 0,0 .8,0;0,.5 .7,.5',Ζ:'0,1 .9,1 0,0 .9,0',Η:'0,0 0,1;.85,0 .85,1;0,.5 .85,.5',
  Θ:O+';.38,.5 .52,.5',Ι:'.45,0 .45,1',Κ:'0,0 0,1;.8,1 0,.48 .85,0',Λ:'0,0 .5,1 1,0',Μ:'0,0 .12,1 .5,.35 .88,1 1,0',Ν:'0,0 0,1 .85,.1 .85,1',Ξ:'0,1 .9,1;.15,.5 .75,.5;0,0 .9,0',Ο:O,Π:'0,0 0,1 .8,1 .8,.35',Ρ:'0,0 0,1 .7,.95 .72,.55 0,.48',
  Σ:'.85,1 0,1 .5,.52 0,0 .85,0',Τ:'0,1 1,1;.5,1 .5,0',Υ:'0,1 .5,.5 1,1;.5,.5 .5,0',Φ:O+';.45,0 .45,1.05',Χ:'0,0 1,1;0,1 1,0',Ψ:'0,1 .05,.6 .5,.4 .95,.6 1,1;.5,0 .5,1',Ω:'0,0 .35,.02 .1,.45 .25,.9 .75,.9 .9,.45 .65,.02 1,0',':':'.45,.25 .45,.32;.45,.68 .45,.75'};
const cut=new Map();
export function strokesOf(letter,attic=false){
  const key=letter+attic;if(cut.has(key))return cut.get(key);
  const old=attic&&atticStroke(letter),paths=old?old.split(' ').map(p=>p.match(/../g).map(([a,b])=>[(a-1)/8.8,(b-1)/8])):(ionic[letter]??'').split(';').filter(Boolean).map(p=>p.split(' ').map(q=>q.split(',').map(Number)));
  cut.set(key,paths);return paths;
}
/** text over a band [x,y,z,width,height]: x its middle, y half way up, z where the stone's face lies. */
export function inscription(text,[x,y,z,width,height],{attic=false}={}){
  const lines=[].concat(text),place=[],face=[],index=[],rows=lines.length,size=Math.min(height/(1+(rows-1)*1.55),...lines.map(l=>width/(l.length*1.02)));
  const step=Math.min(size*1.42,...lines.map(l=>width/l.length)),half=size*.066;let seed=1;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  lines.forEach((line,r)=>[...line].forEach((letter,i)=>{
    const ox=x+(i-(line.length-1)/2)*step-size*.44+(rnd()-.5)*size*.05,oy=y+((rows-1)/2-r)*size*1.55-size/2+(rnd()-.5)*size*.05,tall=size*(.96+rnd()*.08);
    for(const path of strokesOf(letter,attic))for(let k=1;k<path.length;k++){
      const [a,b]=[path[k-1],path[k]].map(p=>[ox+p[0]*tall*.88,oy+p[1]*tall]),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*half,u[0]*half],e=Math.min(half*.5,l*.2);
      for(const s of [1,-1]){
        const o=place.length/3,q=[a,[a[0]+u[0]*e+n[0]*s,a[1]+u[1]*e+n[1]*s],[b[0]-u[0]*e+n[0]*s,b[1]-u[1]*e+n[1]*s],b];
        for(const p of q){place.push(p[0],p[1],z);face.push(-n[0]/half*s*.72,-n[1]/half*s*.72,.70)}   // the flank looks across the groove
        index.push(...(s>0?[o,o+3,o+2,o,o+2,o+1]:[o,o+1,o+2,o,o+2,o+3]));
      }
    }
  }));
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(place),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(face),3));g.setIndex(index);g.computeBoundingSphere();g.userData={size,step};return g;
}
