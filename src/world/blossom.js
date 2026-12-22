// Flowering climbers and shrubs for walls, doors and squares. Bougainvillea
// comes from South America and reached Europe in the eighteenth century, so
// the colour here is from plants of the Aegean: everlasting pea, rose,
// bindweed, oleander, pomegranate, vine, ivy and caper. That gardens held
// them is likely; how many, and where, is the owner's choice (D20).
// Metres. Climbers hang on a wall in the plane z = 0 and face +z.
import {RNG} from '../core/rng.js';
import {builder} from './civic-plants.js';
import {kit} from './small-kit.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TAU=Math.PI*2,dark=[.055,.13,.030],mid=[.085,.18,.040],fresh=[.15,.26,.055],bark=[.13,.095,.06];
const magenta=[.52,.014,.20],pink=[.66,.10,.28],blush=[.80,.50,.50],white=[.80,.78,.70],scarlet=[.62,.055,.025],violet=[.26,.10,.42];
const kinds={
  pea:{leaf:mid,l:.088,w:.42,bloom:[magenta,magenta,pink],much:.66},
  rose:{leaf:dark,l:.078,w:.5,bloom:[pink,magenta,blush],much:.5},
  bindweed:{leaf:fresh,l:.075,w:.62,bloom:[violet,white,pink],much:.42},
  vine:{leaf:fresh,l:.12,w:.62,bloom:[],much:0},
  ivy:{leaf:dark,l:.08,w:.62,bloom:[],much:0},
};
// A small, slightly cupped flower: five separate petals round a pale eye.
function flower(m,p,r,c,rng){
  const a=rng.range(0,TAU),tilt=rng.range(-.7,.7),t2=rng.range(.1,1),u=[Math.cos(a),0,Math.sin(a)],n=[-Math.sin(a)*Math.sin(t2),Math.cos(t2),Math.cos(a)*Math.sin(t2)];
  const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],mid=m.vertex(p[0]-n[0]*r*.22,p[1]-n[1]*r*.22,p[2]-n[2]*r*.22,n,c,.62);
  for(let i=0;i<15;i++){
    // Three points to a petal: the notch, then two broad shoulders.
    const k=i%3,b=(Math.floor(i/3)+[0,.27,.73][k])*TAU/5+tilt,d=r*(k?1:.50),x=Math.cos(b)*d,y=Math.sin(b)*d;
    m.vertex(p[0]+u[0]*x+v[0]*y,p[1]+u[1]*x+v[1]*y,p[2]+u[2]*x+v[2]*y,n,c,k?1.16:.74);
  }
  for(let i=0;i<15;i++)m.index.push(mid,mid+1+(i+1)%15,mid+1+i);
}
// Shoots climb the wall, cross its top and spill down the street side.
export function climber(kind,seed,{high=2.2,wide=1.9,drop=1.1,far=false}={}){
  const m=builder(),r=new RNG('climber/'+kind+seed),{leaf,l,w,bloom,much}=kinds[kind];
  const stems=far?6:9,grow=far?2.1:1;
  for(let s=0;s<stems;s++){
    const side=(s/(stems-1)*2-1)*wide*r.range(.75,1),top=high*r.range(.93,1.06),x0=r.range(-.16,.16),fall=drop*r.range(.35,1);
    const path=t=>{
      // Up the wall for the first part, then over and down.
      if(t<.55){const k=t/.55;return [x0+side*k*k*.8,top*k,.06+.05*Math.sin(k*9+s)]}
      const k=(t-.55)/.45;return [x0+side*(.8+.28*k),top+.22*Math.sin(k*Math.PI)*(1-.5*k)-fall*k*k,.10+.34*Math.sin(k*2.2)];
    };
    let last=path(0);
    for(let i=1;i<=9;i++){const p=path(i/9);m.stem(last,p,.016*(1-.08*i),bark,.95);last=p}
    const n=far?26:96;
    for(let i=0;i<n;i++){
      const t=.13+.87*Math.pow(r.random(),.62),c=path(t),far=Math.min(1,t*1.5)*.30;
      const p=[c[0]+r.range(-1,1)*far*1.3,c[1]+r.range(-1,1)*far*.8,Math.max(.03,c[2]+r.range(-.2,1.25)*far)];
      const size=grow*l*r.range(.8,1.35);
      for(let j=0;j<3;j++)m.leaf(p,r.range(-.4,Math.PI+.4),size*.86,size*w*1.12,r.range(-.15,.75),r.range(.5,1.4),leaf,{folds:far?1:3,base:.3,root:.66,tip:1.22});
      if(bloom.length&&t>.3&&r.random()<much){
        const c=bloom[r.int(0,bloom.length-1)];
        // A spray on its own stalk, held clear of the leaves.
        const head=[p[0]+r.range(-.05,.05),p[1]+r.range(.02,.09),p[2]+r.range(.07,.15)];
        if(!far)m.stem(p,head,.003,mid);
        for(let j=0;j<(far?2:5);j++)flower(m,[head[0]+r.range(-.055,.055),head[1]+r.range(-.045,.055),head[2]+r.range(-.02,.03)],grow*r.range(.021,.034),c,r);
      }
    }
    if(kind==='vine'&&s%2&&!far){
      const p=path(.8);for(let i=0;i<22;i++){const k=i/22;m.head([p[0]+Math.cos(i*2.4)*.055*(1-k),p[1]-.05-.2*k,p[2]+.05+Math.sin(i*2.4)*.055*(1-k)],.016,.016,s%4===1?[.10,.02,.09]:[.34,.38,.10])}
    }
  }
  return m.finish('Climber '+kind).toNonIndexed();
}
// Oleander and pomegranate: many stems from one root, flowers at the tips.
export function shrub(kind,seed){
  const m=builder(),r=new RNG('shrub/'+kind+seed),tall=kind==='oleander',H=tall?2.5:2.2,stems=tall?22:17;
  const bloom=kind==='oleander'?[[pink,pink,magenta],[white,white,blush]][seed%2]:[scarlet];
  for(let s=0;s<stems;s++){
    const a=s*2.4,out=.95*Math.sqrt((s+.5)/stems),h=H*(1-.42*out*out)*r.range(.85,1.08);
    const tip=[Math.cos(a)*out,h,Math.sin(a)*out],knee=[tip[0]*.45,h*.5,tip[2]*.45];
    m.stem([Math.cos(a)*.06,-.05,Math.sin(a)*.06],knee,.018,bark,.8);m.stem(knee,tip,.013,bark,.5);
    for(let i=0;i<38;i++){
      const t=.18+.82*r.random(),c=t<.5?knee.map(v=>v*t*2):knee.map((v,k)=>v+(tip[k]-v)*(t*2-1)),b=r.range(0,TAU),l=tall?r.range(.12,.19):r.range(.055,.085),d=.10;
      m.leaf([c[0]+Math.cos(b)*d*r.random(),c[1],c[2]+Math.sin(b)*d*r.random()],b,l,l*(tall?.14:.22),r.range(.5,1.2),.6,tall?mid:fresh,{folds:2,base:.4,root:.62,tip:1.3});
    }
    if(tall||s%2===0)for(let i=0;i<(tall?9:2);i++)
      flower(m,[tip[0]+r.range(-.09,.09),tip[1]+r.range(-.05,.10),tip[2]+r.range(-.09,.09)],tall?.05:.045,bloom[r.int(0,bloom.length-1)],r);
    if(!tall&&s%3===0)m.head([tip[0]*.8,h*.72,tip[2]*.8],.052,.052,[.40,.11,.045]);
  }
  return m.finish('Shrub '+kind).toNonIndexed();
}
// Two pairs of posts and a trellis across a lane, roofed with shoots that
// hang down on both sides. The frame follows vine arbours on Attic vases.
export function arbour(kind,width,far=false){
  const k=kit('arbour/'+kind+width),m=builder(),r=new RNG('arbour/'+kind+width),{leaf,l,w,bloom,much}=kinds[kind],W=width/2-.12,D=1.5,H=3.05,pole=[.20,.125,.066],grow=far?2.2:1;
  for(const x of [-W,W]){
    for(const z of [-D,D])k.rod([x,-.9,z],[x*1.0,H,z],.062,pole,7,.05);
    k.rod([x,H,-D-.3],[x,H,D+.3],.052,pole,6);
  }
  for(let i=0;i<7;i++){const z=-D-.15+i*(2*D+.3)/6;k.rod([-W-.22,H+.07,z],[W+.22,H+.09,z],.034,pole,6)}
  for(const [x,z] of [[-W,-D],[W,D],[-W,D]]){
    let last=[x,0,z];
    for(let i=1;i<=8;i++){const a=i*1.1,p=[x+.09*Math.cos(a),H*i/8,z+.09*Math.sin(a)];m.stem(last,p,.024,bark,.96);last=p}
  }
  const n=far?230:1150;
  for(let i=0;i<n;i++){
    // A roof of leaves, thicker at its rims, with hanging tails.
    const x=r.range(-1,1)*(W+.3),z=r.range(-1,1)*(D+.3),rim=Math.max(Math.abs(x)/(W+.3),Math.abs(z)/(D+.3)),hang=rim>.74?r.random()**2*(.35+.75*(Math.sin(x*3.1+z*2.3)*.5+.5)):0;
    const post=i%7===0,q=post?[[-W,-D],[W,D],[-W,D]][i%3]:null;
    const p=q?[q[0]+r.range(-.2,.2),r.range(.8,H),q[1]+r.range(-.2,.2)]:[x,H+.14+r.range(-.05,.22)*(1.2-rim*.6)-hang,z];
    const size=grow*l*r.range(.85,1.4);
    for(let j=0;j<3;j++)m.leaf(p,r.range(0,TAU),size,size*w,r.range(.1,.7),r.range(.3,1),leaf,{folds:far?1:2,base:.3,root:.66,tip:1.22});
    if(bloom.length&&!q&&r.random()<much){
      const c=bloom[r.int(0,bloom.length-1)];
      for(let j=0;j<(far?2:5);j++)flower(m,[p[0]+r.range(-.15,.15),p[1]+(hang?r.range(-.08,.05):r.range(-.16,.10)),p[2]+r.range(-.15,.15)],grow*r.range(.032,.050),c,r);
    }
    if(kind==='vine'&&!far&&!q&&i%19===0)for(let g=0;g<26;g++){const t=g/26;m.head([p[0]+Math.cos(g*2.4)*.06*(1-t),H-.08-.24*t,p[2]+Math.sin(g*2.4)*.06*(1-t)],.018,.018,i%38?[.10,.02,.09]:[.34,.38,.10])}
  }
  return mergeGeometries([k.done(),m.finish('arbour').toNonIndexed()]);
}
// Flowers in old jars at the door: rose, violet stock, basil and lily.
export function pots(seed){
  const k=kit('pots/'+seed),m=builder(),r=new RNG('pots/'+seed),clay=[.46,.20,.093];
  for(const [i,x] of [-.36,.08,.46].entries()){
    const w=r.range(.12,.18),h=w*r.range(1.3,1.8),c=[[magenta,pink],[white,blush],[violet,violet],[scarlet,pink],[]][(seed+i*2)%5],top=[x,h*.88,0];
    k.turn([[0,0],[w*.62,0],[w,h],[w*1.12,h],[w*.9,h*.9],[0,h*.88]],clay,[x,0,0],[],12);
    for(let j=0;j<34;j++){
      const a=j*2.4,d=w*1.35*Math.sqrt(j/34),y=h+r.range(.08,.34)*(1-.35*d/w/1.35),p=[x+Math.cos(a)*d,y,Math.sin(a)*d];
      if(j%3===0)m.stem(top,p,.005,mid);
      for(let q=0;q<2;q++)m.leaf(p,a+q*2.1,.075,.024,.6,.8,j%2?mid:fresh,{folds:2,base:.3,root:.66,tip:1.22});
      if(c.length&&j%2===0)flower(m,[p[0],p[1]+.03,p[2]],r.range(.028,.042),c[j%4>1?1:0],r);
    }
  }
  return mergeGeometries([k.done(),m.finish('pots').toNonIndexed()]);
}
// `far` gives the lighter model for the end of the street. Even seeds suit a
// yard wall, odd seeds the narrower strip beside a house door.
export function blossomModel(kind,seed,far=false){
  if(kind==='pots')return pots(seed);
  if(kind==='oleander'||kind==='pomegranate')return shrub(kind,seed);
  if(kind.startsWith('arbour-'))return arbour(kind.slice(7),seed,far);
  return climber(kind,seed,seed%2?{high:2.75,wide:1.05,drop:.75,far}:{high:2.2,wide:2.1,drop:1.15,far});
}
