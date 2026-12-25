// Two tall plants of uncultivated ground at the end of summer.
//
// Read: Theophrastus on the squill, whose flower stem rises from a bare bulb and
// which flowers three times, taken as signs for the sowings (Enquiry into Plants
// 7.13, Hort). Sea squill, Drimia maritima, flowers in Greece from August to
// October before its leaves. Fennel stands dry by then; form after Foeniculum
// vulgare as it grows on Attic roadsides today, a modern analogy.
import {RNG} from '../core/rng.js';
import {builder} from '../world/civic-plants.js';
import {kit} from '../world/small-kit.js';
import {linear,species} from './species.js';

const TAU=2*Math.PI;
/** A colony of three bulbs, their white spikes open from below. */
export function seaSquill(far=false){
  const f=species.squill,m=builder(),r=new RNG('drimia'),stem=linear(f.stem),white=f.flower.map(linear),bud=linear(f.bud),skin=linear(f.bulb);
  for(const [x,z,h] of [[0,0,1.12],[.19,.11,.92],[-.12,.20,.74]]){
    const a=r.range(0,TAU),bend=r.range(.03,.09),at=t=>[x+Math.cos(a)*bend*t*t,h*t,z+Math.sin(a)*bend*t*t];
    if(far){
      // From some metres off: the bare stem, and loose tufts of white up the spike with
      // light between them, small and greenish at the tip. Never a closed cone.
      m.stem(at(0),at(.5),.0075,stem,.8);m.stem(at(.5),at(1),.006,stem,.35);
      for(let i=0;i<17;i++){
        const t=.45+.54*i/17+.012*(i%3),open=1-(t-.45)/.55,b=i*2.4,p=at(t),l=.010+.024*open,s=.010+.016*open,c=open<.25?bud:white[i%white.length].map(v=>v*.72),q=[p[0]+Math.cos(b)*l,p[1],p[2]+Math.sin(b)*l];
        const u=[-Math.sin(b)*s,.25*s*(i%2?1:-1),Math.cos(b)*s],o=[Math.cos(b)*.6,.75,Math.sin(b)*.6];
        const j=m.vertex(q[0]-u[0],q[1]-u[1],q[2]-u[2],o,c,.86);m.vertex(q[0],q[1]-s*1.05,q[2],o,c,.72);m.vertex(q[0],q[1]+s*1.05,q[2],o,c,1);m.vertex(q[0]+u[0],q[1]+u[1],q[2]+u[2],o,c,.94);m.index.push(j,j+1,j+2,j+2,j+1,j+3);
      }
      continue;
    }
    m.head([x,-.012,z],.040,.040,skin,.8);
    for(let k=0;k<2;k++)m.stem(at(k/2),at((k+1)/2),.0085-.0022*k,stem,.75);
    const n=Math.round(38*h);
    for(let i=0;i<n;i++){
      const t=.46+.53*i/n,b=i*2.4,p=at(t),open=1-(t-.46)/.53,l=.014+.028*open,q=[p[0]+Math.cos(b)*l,p[1]+.010*open+.006,p[2]+Math.sin(b)*l];
      if(open<.34){m.stem(p,q,.0042,bud,.4);continue}
      // Six narrow tepals, drawn as three that cross the flower.
      const s=.0165+.0085*open,c=white[i%white.length];
      for(let k=0;k<3;k++){const e=b+Math.PI/2+k*TAU/6,u=[Math.cos(e)*s*(k?.8:1),k?s*(k===1?.75:-.75):0,Math.sin(e)*s*(k?.8:1)],o=[Math.cos(b),.25,Math.sin(b)],w=[u[1]*o[2]-u[2]*o[1],u[2]*o[0]-u[0]*o[2],u[0]*o[1]-u[1]*o[0]].map(v=>v*.34);
        const j=m.vertex(q[0]-u[0],q[1]-u[1],q[2]-u[2],o,c,.92);m.vertex(q[0]-w[0],q[1]-w[1],q[2]-w[2],o,c,.80);m.vertex(q[0]+w[0],q[1]+w[1],q[2]+w[2],o,c,.80);m.vertex(q[0]+u[0],q[1]+u[1],q[2]+u[2],o,c,1);m.index.push(j,j+1,j+2,j+2,j+1,j+3)}
    }
  }
  return m.finish('Sea squill');
}
/** Last year's straw and this summer's stalks with their empty umbels. */
export function dryFennel(far=false){
  const f=species.fennel,m=builder(),r=new RNG('foeniculum'),straw=f.stem.map(linear),ray=linear(f.ray),seed=linear(f.seed),leaf=f.leaf.map(linear);
  // A round stalk through points, tapering from r to r1: seen from an arm's length in the lanes.
  const stalk=(pts,r0,r1,c)=>{
    const sides=5,rings=pts.map((p,i)=>{
      const [a,b]=[pts[Math.max(0,i-1)],pts[Math.min(pts.length-1,i+1)]],t=i/(pts.length-1),w=r0+(r1-r0)*t,l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l];
      const f=Math.hypot(d[0],d[2]),u=f>.02?[-d[2]/f,0,d[0]/f]:[1,0,0],v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
      return Array.from({length:sides},(_,k)=>{const e=k/sides*6.2832,n=u.map((q,m)=>q*Math.cos(e)+v[m]*Math.sin(e));return m.vertex(p[0]+n[0]*w,p[1]+n[1]*w,p[2]+n[2]*w,n,c,.72+.38*t+.08*(k%2))})});
    for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){const n=(k+1)%sides,[a,b]=[rings[i-1],rings[i]];m.index.push(a[k],a[n],b[k],b[k],a[n],b[n])}
  };
  // A ripe umbel: thin rays, each with its own small umbel of four rays, and on
  // every one a ribbed seed no longer than a grain of rice.
  const ribbon=(p,q,w,c)=>{const l=Math.hypot(q[0]-p[0],q[2]-p[2])||1,x=-(q[2]-p[2])/l*w,z=(q[0]-p[0])/l*w,n=[0,.8,.3],k=m.vertex(p[0]-x,p[1],p[2]-z,n,c,.85);m.vertex(p[0]+x,p[1],p[2]+z,n,c,.85);m.vertex(...q,n,c,1.15);m.index.push(k,k+1,k+2)};
  const grain=(p,a,c,g)=>{for(const s of [0,1.57]){const x=Math.cos(a+s)*.0013,z=Math.sin(a+s)*.0013,n=[-z*500,.5,x*500],k=m.vertex(p[0],p[1]-.0012,p[2],n,c,.8*g);
    m.vertex(p[0]-x,p[1]+.0022,p[2]-z,n,c,g);m.vertex(p[0]+x,p[1]+.0022,p[2]+z,n,c,1.1*g);m.vertex(p[0],p[1]+.0056,p[2],n,c,1.25*g);m.index.push(k,k+1,k+2,k+2,k+1,k+3)}};
  const umbel=(q,s,rays=6)=>{if(far){m.head([q[0],q[1]+s*.6,q[2]],s*.8,s*.22,seed,1.1);return}
    for(let i=0;i<rays;i++){const a=i*2.4+q[1]*9,d=s*Math.sqrt((i+.6)/rays),e=[q[0]+Math.cos(a)*d,q[1]+s*(.78-.34*i/rays),q[2]+Math.sin(a)*d];m.stem(q,e,.0009,ray,.7);
      for(let j=0;j<4;j++){const b=a+j*1.62,w=s*(.13+.05*(j%2)),o=[e[0]+Math.cos(b)*w,e[1]+s*(.17-.03*j),e[2]+Math.sin(b)*w];ribbon(e,o,.0005,ray);grain(o,b,j%3?seed:straw[0],.9+.25*((i+j)%3))}}};
  for(let i=0;i<3;i++){
    const a=i*2.1+.6,h=[1.62,1.30,1.02][i],lean=r.range(.07,.16),sway=r.range(-.04,.04),b=[Math.cos(a)*.04,-.03,Math.sin(a)*.04],c=straw[i%straw.length];
    // It leans out, sways back a little and bends at every joint where a side shoot leaves.
    const at=t=>{const u=lean*t*t*h,v=sway*Math.sin(3.4*t)*h+(far?0:.007*Math.sin(t*18.5+i));return [b[0]+Math.cos(a)*u-Math.sin(a)*v,h*t-.03*(1-t),b[2]+Math.sin(a)*u+Math.cos(a)*v]};
    if(far)for(let k=0;k<3;k++)m.stem(at(k/3),at((k+1)/3),.0085-.0017*k,c,.80);
    else stalk([0,.12,.28,.45,.62,.79,.91,1].map(at),.0074,.0021,c);
    umbel(at(1),.075,8);
    for(let k=0;k<(far?2:3);k++){const t=.45+.17*k,e=a+k*2.4,p=at(t),l=.24-.035*k,to=v=>[p[0]+Math.cos(e)*l*.6*v,p[1]+l*(.72*v+.28*v*v),p[2]+Math.sin(e)*l*.6*v*(1.12-.12*v)],q=to(1);
      if(far)m.stem(p,q,.0035,c,.6);else stalk([0,.35,.7,1].map(to),.0034,.0015,c);
      umbel(q,.055-.006*k,6)}
    if(!far)for(let k=0;k<4;k++){const e=a+k*2.4+1,p=at(.10+.09*k);m.leaf(p,e,r.range(.12,.20),.007,.8,.9,leaf[k%leaf.length],{folds:2,base:1,wave:.3})}
  }
  return m.finish('Dry fennel');
}
/** Greek cyclamen: pink flowers on bare stalks, a leaf or two just open. */
export function cyclamen(){
  const f=species.cyclamen,m=builder(),r=new RNG('cyclamen'),stem=linear(f.stem),pinks=f.flower.map(linear),throat=linear(f.throat),leaf=linear(f.leaf[0]);
  for(let i=0;i<8;i++){
    const a=i*2.4,d=.05*Math.sqrt(i),h=r.range(.07,.12),p=[Math.cos(a)*d,-.01,Math.sin(a)*d],q=[p[0]*1.5,h,p[2]*1.5],c=pinks[i%pinks.length];
    m.stem(p,q,.0016,stem,.9);
    m.head([q[0]+.004*Math.cos(a),q[1]-.006,q[2]+.004*Math.sin(a)],.0055,.006,throat,1);
    // Five petals swept back above the hanging mouth.
    for(let k=0;k<5;k++)m.leaf([q[0],q[1]-.002,q[2]],a+k*TAU/5,.021,.0062,1.05,.12,c,{folds:1,base:.7,root:.8,tip:1.15});
  }
  for(let i=0;i<2;i++)m.leaf([.02,0,.01],1+i*2.7,.05,.022,.25,.2,leaf,{folds:2,base:.5});
  return m.finish('Greek cyclamen');
}
/** Chicory by the road. Its blue heads close about noon, so most are shut. */
export function chicory(){
  const f=species.chicory,m=builder(),r=new RNG('cichorium'),stem=linear(f.stem),blue=linear(f.flower),bud=linear(f.bud),leaf=linear(f.leaf[0]);
  for(let i=0;i<3;i++){
    const a=i*2.2+.4,h=[.72,.58,.44][i],lean=r.range(.05,.12),at=t=>[Math.cos(a)*(.02+lean*t),h*t-.01,Math.sin(a)*(.02+lean*t)];
    m.stem(at(0),at(1),.0042,stem,.4);
    for(let k=0;k<5;k++){
      const t=.32+.14*k,e=a+k*2.4,l=.17-.022*k,p=at(t),q=[p[0]+Math.cos(e)*l*.6,p[1]+l*.8,p[2]+Math.sin(e)*l*.6];
      m.stem(p,q,.0024,stem,.6);m.head(q,.0055,.010,bud,1);
      if((i+k)%3)continue;
      for(let j=0;j<6;j++)m.leaf([q[0],q[1]+.008,q[2]],e+j*TAU/6,.017,.0055,.75,.1,blue,{folds:1,base:.6,root:.9,tip:1.1});
    }
  }
  for(let i=0;i<6;i++)m.leaf([0,0,0],i*TAU/6+r.range(-.3,.3),r.range(.10,.17),.017,.35,.5,leaf,{folds:3,wave:.35});
  return m.finish('Chicory');
}
/** Pennyroyal and mint on wet ground, whorls of pale lilac up the shoots. */
export function waterMint(){
  const f=species.mints,m=builder(),r=new RNG('water mint'),stem=linear(f.stem),green=f.leaf.map(linear),lilac=linear(f.flower);
  for(let i=0;i<9;i++){
    const a=i*2.4,d=.065*Math.sqrt(i),h=r.range(.18,.36),at=t=>[Math.cos(a)*(d+.05*t*t),h*t-.01,Math.sin(a)*(d+.05*t*t)];
    m.stem(at(0),at(1),.0028,stem,.7);
    for(let k=0;k<5;k++){const p=at(.18+.17*k);for(const s of [0,Math.PI])m.leaf(p,a+k*Math.PI/2+s,.042-.004*k,.0125,.35,.25,green[(i+k)%green.length],{folds:2,base:.45})}
    if(i%3!==1)for(let k=0;k<3;k++)m.head(at(.80+.10*k),.011-.002*k,.008,lilac,1.1);
  }
  return m.finish('Mint on wet ground');
}
/** Fallen plane leaves, curled and lying as they dropped. */
export function planeLitter(){
  const f=species['plane-litter'],m=builder(),r=new RNG('plane litter'),lobes=[[0,1],[.62,.86],[.95,.42],[-.95,.42],[-.62,.86]].map(([a,l])=>[a*1.15,l]);
  for(let i=0;i<11;i++){
    const a=i*2.4,d=.52*Math.sqrt((i+.4)/11),x=Math.cos(a)*d,z=Math.sin(a)*d,turn=r.range(0,TAU),s=r.range(.055,.095),c=linear(r.pick(f.leaf)),curl=r.range(.15,.55),tilt=r.range(-.25,.25);
    const at=(b,l,k)=>{const u=Math.sin(b)*l,v=Math.cos(b)*l,y=.008+s*Math.max(0,curl*l*l+tilt*u);return m.vertex(x+s*(u*Math.cos(turn)-v*Math.sin(turn)),y,z+s*(u*Math.sin(turn)+v*Math.cos(turn)),[-curl*Math.cos(turn+b)*l,1,-curl*Math.sin(turn+b)*l],c,k)};
    const hub=at(0,0,.8),ring=[];
    lobes.sort((p,q)=>p[0]-q[0]).forEach(([b,l],k)=>{if(k)ring.push(at((b+lobes[k-1][0])/2,.46,.9));ring.push(at(b,l,1.12))});
    for(let k=1;k<ring.length;k++)m.index.push(hub,ring[k],ring[k-1]);
  }
  return m.finish('Fallen plane leaves');
}
// Two metres of a reaped field: tufts of cut straw in the rows they were sown in.
const straw=[.56,.42,.19];
export function stubblePatch(){
  const k=kit('stubble'),{rng}=k;
  for(let row=0;row<5;row++)for(let i=0;i<15;i++){const x=-1+i/7+rng.range(-.05,.05),z=-.8+row*.4+rng.range(-.05,.05);for(let j=0;j<3;j++)k.rod([x+rng.range(-.03,.03),-.05,z+rng.range(-.03,.03)],[x+rng.range(-.09,.09),rng.range(.10,.22),z+rng.range(-.09,.09)],.0055,straw.map((k=>v=>v*k)(rng.range(.6,1.2))),3)}
  return k.done();
}
