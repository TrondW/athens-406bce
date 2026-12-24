// Cut greenery for a feast: bay leaves bound on a cord with open flowers between
// them. Drawn into a MeshBuilder (arch/geom.js) in plain corner colours, for the
// walls of dining rooms, altars and bases; m.light asks for the far form. That
// these very places were hung so is conjecture. Colours come from species.js.
import {boxC} from '../arch/geom.js';
import {linear,species} from './species.js';

const tau=2*Math.PI,hash=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};
const bay=species.laurel.leaf.map(linear),petals=species['flower-swags'].flower.map(linear),eye=linear(species['flower-swags'].eye),cord=linear(0x4b3a22);
const dim=(c,k)=>c.map(v=>v*k);

// One leaf, up from the origin and facing +z: a long oval, arched, that falls away
// a little on both sides of its pale rib. blade: [along the leaf, part of its width].
const blade=[[0,.10],[.30,.88],[.66,.82],[1,0]];
function leaf(m,long,wide,tone){
  if(m.light){const w=wide*.62;m.quadP([0,0,0],[w,long*.42,.004],[0,long,.004],[-w,long*.42,.004],dim(tone,.86));return}
  const rib=dim(tone,1.2),rim=dim(tone,.86);let last;
  for(const [t,w] of blade){
    const y=t*long,z=.09*long*Math.sin(Math.PI*t),lean=-.28*Math.cos(Math.PI*t),x=w*wide/2;
    const row=[m.v(0,y,z,0,lean,1,rib),...x?[1,-1].map(s=>m.v(s*x,y,z-.3*x,s*.42,lean,1,rim)):[]];
    if(last)for(const s of [1,2]){const [a,b,c,d]=[last[0],last[s],row[s]??row[0],row[0]];
      if(s===1){m.t(a,b,c);if(c!==d)m.t(a,c,d)}else{m.t(b,a,d);if(c!==d)m.t(b,d,c)}}
    last=row;
  }
}
// An open flower that looks towards +z: five cupped petals round a yellow eye.
function flower(m,x,y,z,R,tone,seed){
  const spin=hash(seed)*tau,q=(a,r,h)=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z+h];
  for(let j=0;j<5;j++){
    const a=spin+j*tau/5,c=dim(tone,.86+.14*hash(seed*5+j));
    if(m.light){m.triP(q(a,.002,0),q(a-.58,R,.007),q(a+.58,R,.007),c);continue}
    m.triP(q(a,.002,0),q(a-.50,R*.72,.004),q(a-.2,R,.008),c);m.triP(q(a,.002,0),q(a-.2,R,.008),q(a+.2,R,.008),c);m.triP(q(a,.002,0),q(a+.2,R,.008),q(a+.50,R*.72,.004),c);
    m.triP(q(a,.0058,.006),q(a+tau/5,.0058,.006),[x,y,z+.010],eye);
  }
}
/** A swag between two points, facing +z: on an altar or the base of an image. */
export function garland(m,[x0,y0,z0],[x1,y1,z1],{sag=.16,leaves=64,flowers=9,size=1,seed=1}={}){
  const at=t=>[x0+(x1-x0)*t,y0+(y1-y0)*t-sag*4*t*(1-t),z0+(z1-z0)*t+.012];
  for(let i=0;i<leaves;i++){
    const t=(i+.5)/leaves,l=(.052+.022*hash(seed+i*2.3))*size,turn=(i%2?1:-1)*(.7+.7*hash(seed+i))+(.5-t)*1.1;
    m.push().translate(...at(t)).rotateZ(Math.PI+turn).rotateX(.10+.28*hash(i+seed*9));
    leaf(m,l,l*.46,dim(bay[Math.floor(hash(seed+i*5.1)*bay.length)],.9+.35*hash(seed+i*3.7)));m.pop();
  }
  for(let i=0;i<flowers;i++){const [x,y,z]=at((i+.5)/flowers);flower(m,x,y,z+.024*size,(.017+.005*hash(seed+i*4))*size,petals[i%3?0:1],seed+i)}
}
/** A garland `l` wide between two pegs of a wall, its ends hanging down by `hang`. */
export function festoon(m,l,sag,hang){
  const n=Math.round(l/(m.light?.050:.026)),at=t=>[(t-.5)*l,-sag*(1-(2*t-1)**2)];
  for(let i=0;i<n;i++){const [x,y]=at(i/n),[u,v]=at((i+1)/n);m.push().translate((x+u)/2,(y+v)/2,.018).rotateZ(Math.atan2(v-y,u-x));boxC(m,0,0,0,Math.hypot(u-x,v-y)+.004,.011,.011,0,cord);m.pop()}
  for(let i=0;i<=n;i++){
    // Leaves lie along the cord from both ends to the middle, in three rows.
    const t=i/n,[x,y]=at(t),way=t<.5?-1:1;
    for(const s of [-1,0,1]){const k=Math.sin(i*7.3+s*2.1);m.push().translate(x,y,.024+.004*(i%3)).rotateZ(way*(1.02+.22*k)+s*way*.62).rotateX(-.35-.25*k);leaf(m,(.068+.012*k)*(m.light?1.35:1),m.light?.050:.030,bay[[2,1,3,0][(i+s+4)%4]]);m.pop()}
    if(i%7===3)flower(m,x,y-.006,.046,.020,petals[1+i%2],i);
  }
  for(const s of [-1,1])for(let j=0;j<hang/.034;j+=m.light?2:1)for(const k of [-1,1]){m.push().translate(s*l/2,-j*.034,.022).rotateZ(Math.PI-k*.62).rotateX(-.3);leaf(m,.062,.027,bay[(j+k)%3?2:0]);m.pop()}
}
