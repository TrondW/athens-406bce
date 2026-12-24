// Crops of the kitchen gardens in late August, one plant at a time, as painted
// leaves without textures. crops in world/civic-plants.js holds the older five.
//
// Garden vegetables, their sowing months, watering and manure: Theophrastus,
// Enquiry into Plants 7.1-7.5 (read in Hort's translation, which has gourd and
// cucumber sown about April, cabbage, beet, lettuce and dill after midsummer). The bean on poles is the phaselos
// of comedy (Aristophanes, Peace 1144), taken here as the cowpea, not the
// American bean. The long ridged fruit is the sikyos, taken as a snake melon.
// Sizes, colours and the state of each crop are plausible, not recorded.
import {RNG} from '../core/rng.js';
import {builder,crops as older,gardenBlade,petiole} from '../world/civic-plants.js';
import {Vector3} from 'three';
import {bladeBuilder} from './leaf-blades.js';
import {linear,species} from './species.js';

const TAU=2*Math.PI,ray=(p,a,d,h)=>[p[0]+Math.cos(a)*d,p[1]+h,p[2]+Math.sin(a)*d],pick=(list,i)=>linear(list[i%list.length]);
// A round body along a line of points: fruit, pods, bulbs.
function body(m,points,radii,c,sides=6,ribs=0){
  let last;
  points.forEach((p,i)=>{
    const q=points[Math.min(i+1,points.length-1)],o=points[Math.max(i-1,0)],t=q.map((v,k)=>v-o[k]),l=Math.hypot(...t)||1,[tx,ty,tz]=t.map(v=>v/l);
    const e=Math.abs(ty)>.9?[1,0,0]:[0,1,0],a=[ty*e[2]-tz*e[1],tz*e[0]-tx*e[2],tx*e[1]-ty*e[0]],n=Math.hypot(...a);for(let k=0;k<3;k++)a[k]/=n;
    const b=[ty*a[2]-tz*a[1],tz*a[0]-tx*a[2],tx*a[1]-ty*a[0]];let first;
    for(let s=0;s<sides;s++){const f=s/sides*TAU,u=Math.cos(f),v=Math.sin(f),d=[0,1,2].map(k=>a[k]*u+b[k]*v),r=radii[i],k=m.vertex(p[0]+d[0]*r,p[1]+d[1]*r,p[2]+d[2]*r,d,c,(ribs&&s%2?.80:1)*(.86+.2*d[1]));first??=k}
    if(last!==undefined)for(let s=0;s<sides;s++){const w=(s+1)%sides;m.index.push(last+s,first+s,last+w,last+w,first+s,first+w)}
    last=first;
  });
}
// A leaf of the painted sheet at p, looking up and out along bearing a. `tip`
// is the pitch of the blade: 0 level, below zero hanging.
const blade=(m,name,p,a,size,tip,o={})=>{const h=Math.cos(tip),d=Math.sin(tip);m.blade(name,new Vector3(...p),new Vector3(Math.cos(a)*h,d,Math.sin(a)*h),new Vector3(-Math.cos(a)*d+.12*Math.cos(a*3),h+.1,-Math.sin(a)*d+.12*Math.sin(a*3)),size,{turn:a*5,...o})};
const line=(p,q,n,sag=0)=>Array.from({length:n},(_,i)=>{const t=i/(n-1);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-sag*Math.sin(Math.PI*t),p[2]+(q[2]-p[2])*t]});

export const gardenCrops={
  leek:older.leek,cabbage:older.cabbage,
  // Tops bend and yellow, the bulbs sit half out of the soil: ready to lift.
  onion(m,r,x,z){
    const f=species.onion,a=r.range(0,TAU),down=r.chance(.55);
    body(m,[[x,-.02,z],[x,0,z],[x,.022,z],[x,.045,z],[x,.066,z]],[.010,.027,.030,.017,.007].map(v=>v*r.range(.85,1.2)),pick(f.skin,r.int(0,2)),7);
    for(let i=0;i<6;i++){const dry=i<3||r.chance(.3),l=r.range(.24,.40);m.leaf([x,.055,z],down?a+r.range(-.5,.5):a+i*2.4,l,.0065,down?.42:1.25,down?.50:.62,dry?linear(f.dry):pick(f.leaf,i),{folds:3,base:.8,root:.85,tip:1.1})}
  },
  // Tall upright leaves without a closed head; one in nine has bolted.
  lettuce(m,r,x,z){
    const f=species.lettuce,a=r.range(0,TAU),s=r.range(.8,1.2);
    if(r.chance(.11)){
      const top=[x+.03,.62*s,z-.02];m.stem([x,-.03,z],top,.010,linear(f.rib),.5);
      for(let i=0;i<15;i++){const t=i/15;m.leaf([x+.03*t,.04+.56*s*t,z-.02*t],a+i*2.4,.17*(1.1-.8*t),.030*(1.1-.6*t),.55,.4,pick(f.leaf,i),{folds:2,wave:.2})}
      for(let i=0;i<7;i++){const q=ray(top,a+i*2.4,.05,.07+.02*(i%3));m.stem(top,q,.002,linear(f.rib));m.head(q,.006,.010,[.62,.50,.10])}
      return;
    }
    for(let i=0;i<13;i++){const t=i/12;gardenBlade(m,[x,.006+.012*t,z],a+i*2.4,(.135-.10*t)*s,(.15+.07*t)*s,(.07-.06*t)*s,(.052-.022*t)*s,pick(f.leaf,2-Math.floor(2.4*t)),linear(f.rib),.25*Math.sin(i))}
  },
  beet(m,r,x,z){
    const f=species.beet,a=r.range(0,TAU),red=r.chance(.45),rib=linear(red?f.red:f.pale);
    for(let i=0;i<9;i++){const t=i/8,b=a+i*2.4,q=ray([x,0,z],b,.075-.05*t,.10+.05*t);petiole(m,[x,-.02,z],q,.006,rib);gardenBlade(m,q,b,.15-.07*t,.12+.05*t,.11-.08*t,.046-.012*t,pick(f.leaf,i),rib,.35*Math.cos(b))}
    body(m,[[x,-.03,z],[x,.012,z],[x,.03,z]],[.026,.022,.010],red?linear(f.red).map(v=>v*.7):linear(f.pale).map(v=>v*.7));
  },
  // Winds up one pole of 1.9 m that the plan sets at the same spot.
  bean(m,r,x,z){
    const f=species.phaselos,a=r.range(0,TAU),at=t=>[x+.035*Math.cos(a+15*t),1.78*t-.02,z+.035*Math.sin(a+15*t)];
    for(let i=0;i<14;i++)m.stem(at(i/14),at((i+1)/14),.005,linear(f.stem),1);
    for(let i=0;i<30;i++){
      const t=.05+.94*i/29,p=at(t),b=a+i*2.4,q=ray(p,b,r.range(.05,.12),r.range(.01,.07)),old=i<6&&r.chance(.6),l=r.range(.075,.135)*(t>.86?.62:1)*(1.12-.25*t),k=r.range(.78,1.12),color=old?[1.75*k,1.30*k,.95*k]:[k,k*r.range(.95,1.03),k*.95],tip=r.range(-.75,-.05),canopy=[r.range(.72,1),1,r.range(.2,.8)];
      petiole(m,p,q,.0022,linear(f.stem));
      // Three leaflets: one on a short stalk of its own, two set across it.
      const e=ray(q,b,.026,.008);m.stem(q,e,.0014,linear(f.stem),1);
      blade(m,'bean',e,b,l,tip,{droop:r.range(.10,.38),cup:-.15,fold:.22,color,canopy});
      for(const s of [-1,1])blade(m,'beanB',q,b+s*r.range(1.15,1.45),l*r.range(.84,.96),tip+r.range(-.3,.25),{droop:r.range(.10,.34),cup:-.15,fold:.2,color,canopy,mirror:s});
      if(i%3===1){const o=ray(p,b+.7,.05,-.02);for(const s of [0,1])body(m,line(o,ray(o,b+s*.6,.03+.03*s,-r.range(.16,.27)),4,.01*s),[.003,.0055,.0055,.002],r.chance(.45)?linear(f.pod):linear(f.dry),4)}
      if(i%9===4)m.leaf(ray(p,b-.5,.06,.05),b,.032,.018,.5,.2,linear(f.flower),{folds:1,base:1});
    }
  },
  // Ripe and dry, waiting to be pulled.
  chickpea(m,r,x,z){
    const f=species.pulses,a=r.range(0,TAU);
    for(let i=0;i<9;i++){
      const b=a+i*2.4,h=r.range(.17,.30),q=[x+Math.cos(b)*h*.55,h,z+Math.sin(b)*h*.55];m.stem([x,-.02,z],q,.0028,linear(f.straw[2]),.6);
      for(let j=1;j<6;j++){const p=[x+(q[0]-x)*j/5,h*j/5,z+(q[2]-z)*j/5],e=b+j*2.4;m.leaf(p,e,.055,.007,.35,.25,pick(f.straw,i+j),{folds:2,base:.9});if(j%2)m.head(ray(p,e+1.6,.018,-.010),.0085,.013,linear(f.pod))}
    }
  },
  // Seed heads of dill, with the threads of a second sowing at the foot.
  dill(m,r,x,z){
    const f=species['pot-herbs'],a=r.range(0,TAU);
    for(let i=0;i<2;i++){
      const h=r.range(.50,.82),b=a+i*2.6,top=[x+Math.cos(b)*.05,h,z+Math.sin(b)*.05];m.stem([x,-.03,z],top,.0045,linear(f.stem),.6);
      for(let j=0;j<11;j++){const q=ray(top,j*2.4,.065*Math.sqrt((j+.6)/11),.055-.02*j/11);m.stem(top,q,.0012,linear(f.stem));m.head(q,.011,.006,linear(f.seed))}
      for(let j=0;j<7;j++)m.leaf([x+(top[0]-x)*j/9,h*(.06+.10*j),z+(top[2]-z)*j/9],b+j*2.4,r.range(.10,.17),.0055,.45,.35,pick(f.leaf,j),{folds:2,base:1,wave:.4});
    }
    for(let j=0;j<8;j++)m.leaf([x,.01,z],j*2.4,r.range(.08,.15),.004,1.0,.5,pick(f.leaf,j+1),{folds:2,base:1});
  },
  mint(m,r,x,z){
    const f=species.mints,a=r.range(0,TAU);
    for(let i=0;i<8;i++){
      const b=a+i*2.4,d=.09*Math.sqrt((i+.3)/8),h=r.range(.20,.36),p=[x+Math.cos(b)*d,-.02,z+Math.sin(b)*d],q=[p[0]+Math.cos(b)*.05,h,p[2]+Math.sin(b)*.05];m.stem(p,q,.003,linear(f.stem),.6);
      for(let j=0;j<5;j++)for(const s of [0,1])m.leaf([p[0]+(q[0]-p[0])*(j+1)/6,h*(j+1)/6,p[2]+(q[2]-p[2])*(j+1)/6],b+j*1.57+s*Math.PI,.052*(1.1-.1*j),.013,.35,.35,pick(f.leaf,i+j),{folds:2,base:.7});
      if(i%2)body(m,[q,[q[0],h+.03,q[2]],[q[0],h+.06,q[2]]],[.004,.006,.001],linear(f.flower),5);
    }
  },
  melon(m,r,x,z){
    const f=species.cucumber,a=r.range(0,TAU);
    for(let k=0;k<3;k++){
      const b=a+k*TAU/3+r.range(-.3,.3);let p=[x,.02,z];
      for(let i=0;i<7;i++){const q=[x+Math.cos(b+.10*i)*.13*(i+1),.022,z+Math.sin(b+.10*i)*.13*(i+1)];m.stem(p,q,.0035,linear(f.stem),1);const g=ray(q,b+i*2.4,.045,.085+.03*(i%2)),k=r.range(.82,1.1);petiole(m,q,g,.0028,linear(f.stem));blade(m,'melon',g,b+i*2.4,r.range(.085,.135)*(1.1-.06*i),-.15-.3*Math.sin(i),{droop:r.range(.1,.3),cup:.10,fold:-.10,wave:.05,color:[k,k,k*.95],canopy:[r.range(.75,1),1,r.random()]});p=q}
      const o=ray([x,.026,z],b+.8,.24,0),c=b+1.7,n=8,s=r.range(.8,1.15);
      if(k<2)body(m,Array.from({length:n},(_,i)=>{const t=i/(n-1);return ray(o,c+1.5*t,.27*s*t,.0)}),[.004,.015,.021,.023,.023,.021,.015,.003],pick(f.fruit,k),8,1);
    }
  },
  // Two runners over the bed, with the first small fruit.
  gourd(m,r,x,z){
    const f=species.gourd,a=r.range(0,TAU);
    for(let k=0;k<2;k++){
      const b=a+k*2.7;let p=[x,.02,z];
      for(let i=0;i<7;i++){const c=b+.12*i*(k?1:-1),q=[x+Math.cos(c)*.13*(i+1),.026,z+Math.sin(c)*.13*(i+1)],side=b+(i%2?1.3:-1.3)+r.range(-.4,.4),g=ray(q,side,r.range(.05,.10),r.range(.10,.19)),t=r.range(.80,1.12);m.stem(p,q,.0055,linear(f.stem),1);petiole(m,q,g,.0042,linear(f.stem));
        blade(m,r.chance(.3)?'gourdB':'gourd',g,side,r.range(.13,.20)*(1.15-.08*i),r.range(-.45,.05),{droop:r.range(.10,.30),cup:.16,fold:-.10,wave:.05,color:[t,t,t*.95],canopy:[r.range(.75,1),1,r.random()]});p=q}
    }
    const o=ray([x,.055,z],a+1.3,.20,0);body(m,[0,.05,.25,.45,.62,.78,.92,1].map(t=>ray(o,a+1.3,.26*t,0)),[.007,.011,.014,.022,.040,.050,.036,.004],linear(f.fruit),9);
  },
};
// Leaves and hanging gourds over a frame of poles, 3 m long, 1.5 m wide, 1.95 m high.
export function gourdRoof(seed,light=false){
  const m=leafy(!light),r=new RNG('gourd frame/'+seed),f=species.gourd;
  for(const [u,v] of [[-1.35,-.72],[1.35,.72],[-.2,.72]]){let p=[u,-.05,v];for(let i=1;i<=9;i++){const q=[u+.05*Math.sin(i*2),i*.217,v+.04*Math.cos(i*2)];m.stem(p,q,.012-.0006*i,linear(f.stem),1);
    if(i>2){const a=i*2.4,l=ray(q,a,.10,.03);petiole(m,q,l,.004,linear(f.stem));blade(m,'gourd',l,a,r.range(.15,.22),-.6,{cup:.14,fold:-.1})}p=q}}
  for(let i=0;i<215;i++){
    const u=r.range(-1.55,1.55),v=r.range(-.86,.86),side=Math.abs(v)>.70,y=1.98+r.range(-.03,.11)-(side?r.range(0,.42):0),a=side?(v>0?Math.PI/2:-Math.PI/2)+r.range(-.6,.6):r.range(0,TAU);
const k=r.range(.76,1.1);blade(m,r.chance(.3)?'gourdB':'gourd',[u,y,v],a,r.range(.13,.235),side?r.range(-1.3,-.6):r.range(-.45,.1),{droop:r.range(.1,.32),cup:.15,fold:-.1,wave:.05,color:[k,k,k*.95],canopy:[side?r.range(.7,1):r.range(.6,1),1,r.random()]});
  }
  for(let i=0;i<7;i++){
    const u=-1.2+.4*i+r.range(-.1,.1),v=r.range(-.5,.5),l=r.range(.26,.46),top=1.90;m.stem([u,top+.06,v],[u,top,v],.004,linear(f.stem),1);
    body(m,[0,.05,.25,.45,.62,.78,.92,1].map(t=>[u+.02*Math.sin(4*t),top-l*t,v]),[.008,.013,.016,.024,.045,.056,.042,.004].map(w=>w*(.7+.9*l)),linear(f.fruit),9);
  }
  return m.finish('Gourds on a frame');
}
// Distance forms: a few broad leaves in the middle colour of the crop.
const far={
  leek:[5,.20,.018,1.2,.5,species.leek.leaf],onion:[5,.24,.014,.7,.5,[species.onion.leaf[1],species.onion.dry]],cabbage:[6,.16,.07,.7,.35,species.cabbage.leaf],lettuce:[6,.12,.07,1.5,.4,species.lettuce.leaf],
  beet:[6,.19,.055,1.1,.6,species.beet.leaf],chickpea:[6,.17,.045,1.2,.3,species.pulses.straw],dill:[5,.20,.03,2.8,.4,species['pot-herbs'].leaf],mint:[7,.16,.05,1.6,.4,species.mints.leaf],melon:[8,.42,.13,.30,.22,species.cucumber.leaf],gourd:[8,.30,.13,.55,.35,species.gourd.leaf],
};
// Crops whose leaves come from the painted sheet, and their material.
export const leafyCrops=new Set(['bean','gourd','melon']);
function leafy(fine){
  const m=builder(),b=bladeBuilder();
  return {...m,blade(name,at,axis,face,size,o){b.leaf(name,at,axis,face,size,{fine,...o})},finish(name){const g=m.finish(name);b.add(g);g.dispose();return b.done(name)}};
}
/** `distant`: false for the full plant, 'mid' for the same with plainer leaves, true for a few broad leaves. */
export function gardenCrop(kind,seed=0,distant=false){
  const m=distant===true||!leafyCrops.has(kind)?builder():leafy(distant!=='mid'),r=new RNG(`garden crop/${kind}/${seed}`);
  if(distant!==true)gardenCrops[kind](m,r,0,0);
  else if(kind==='bean')for(let i=0;i<13;i++)m.leaf([0,.08+1.68*i/12,0],i*2.4,.21,.075,.15,.5,pick(species.phaselos.leaf,i),{folds:1,base:.8});
  else{const [n,l,w,rise,droop,c]=far[kind];for(let i=0;i<n;i++)m.leaf([0,.01,0],i*2.4,l,w,rise,droop,pick(c,i),{folds:2,base:.6})}
  return m.finish(kind+(distant===true?' far':''));
}
