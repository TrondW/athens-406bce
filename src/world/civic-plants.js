// August plants for open civic ground. Shapes only; civic-growth.js decides
// where each one grows. Taxa, seasons and doubts are listed in
// docs/coordination/verdure77-plants.md. Heights are typical of the species
// and have not been measured at Athens. Colours are linear.
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {RNG} from '../core/rng.js';

const tau=2*Math.PI;
export function builder(){
  const position=[],normal=[],color=[],index=[];
  function vertex(x,y,z,n,c,gain=1){
    const l=Math.hypot(...n)||1;
    position.push(x,y,z);normal.push(n[0]/l,n[1]/l,n[2]/l);
    color.push(c[0]*gain,c[1]*gain,c[2]*gain);
    return position.length/3-1;
  }
  // A leaf leaves its stem at p, along bearing a. It rises, then hangs.
  function leaf(p,a,length,width,rise,droop,c,{folds=2,tip=1.2,root=.62,base=.18,wave=0}={}){
    const u=Math.cos(a),v=Math.sin(a);
    let last=null;
    for(let i=0;i<=folds;i++){
      const t=i/folds,r=length*t*(1-.18*droop*t),y=p[1]+length*(rise*t-droop*t*t);
      const w=i===folds?0:width*(i?Math.sin(Math.PI*(.25+.62*t)):base)*(1+wave*(i%2?1:-1));
      const n=[-u*(rise-2*droop*t)*.7,1,-v*(rise-2*droop*t)*.7];
      const gain=root+(tip-root)*t;
      const x=p[0]+u*r,z=p[2]+v*r;
      if(!w){
        const k=vertex(x,y,z,n,c,gain);
        index.push(last,last+1,k);
      }else{
        const k=vertex(x+v*w,y+.16*w,z-u*w,n,c,gain);
        vertex(x-v*w,y+.16*w,z+u*w,n,c,gain*.9);
        if(last!==null)index.push(last,last+1,k,k,last+1,k+1);
        last=k;
      }
    }
  }
  // Two crossed ribbons read as a round stem from any side.
  function stem(p,q,r,c,top=.6){
    for(const s of [0,1]){
      const a=s*Math.PI/2+.4,x=Math.cos(a)*r,z=Math.sin(a)*r,n=[-Math.sin(a),.35,Math.cos(a)];
      const k=vertex(p[0]-x,p[1],p[2]-z,n,c,.72);
      vertex(p[0]+x,p[1],p[2]+z,n,c,.78);
      vertex(q[0]-x*top,q[1],q[2]-z*top,n,c,1.05);
      vertex(q[0]+x*top,q[1],q[2]+z*top,n,c,1.1);
      index.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  // An eight-sided bud, seed head or fruit.
  function head(p,r,h,c,tip=1.1){
    const k=vertex(p[0],p[1]-h,p[2],[0,-1,0],c,.7);
    for(let i=0;i<4;i++){
      const a=i*tau/4;
      vertex(p[0]+Math.cos(a)*r,p[1],p[2]+Math.sin(a)*r,[Math.cos(a),.2,Math.sin(a)],c,.95);
    }
    vertex(p[0],p[1]+h,p[2],[0,1,0],c,tip);
    for(let i=1;i<=4;i++){const j=i%4+1;index.push(k,k+i,k+j,k+5,k+j,k+i)}
  }
  function finish(name){
    const g=new BufferGeometry();
    g.name=name;
    g.setAttribute('position',new Float32BufferAttribute(position,3));
    g.setAttribute('normal',new Float32BufferAttribute(normal,3));
    g.setAttribute('color',new Float32BufferAttribute(color,3));
    g.setIndex(index);
    return g;
  }
  return {leaf,stem,head,finish,vertex,index};
}

const straw=[.56,.43,.19],bleached=[.66,.56,.35],sage=[.19,.24,.11],green=[.085,.17,.035],
  dull=[.13,.18,.055],rust=[.27,.13,.055],husk=[.40,.315,.19];

// Smilo grass and dead annuals. Fine arching blades crowd from one crown,
// with a few seed heads above them and some green left at the root.
export function strawClump(){
  const m=builder(),r=new RNG('smilo');
  for(let i=0;i<84;i++){
    const a=i*2.4+r.range(-.5,.5),t=Math.sqrt((i+.5)/84),p=[Math.cos(a)*.12*t,-.04,Math.sin(a)*.12*t];
    m.leaf(p,a+r.range(-.6,.6),r.range(.15,.37),r.range(.0021,.0042),1.7-1.0*t,.25+.75*t*r.random(),
      i%4?(i%7?straw:bleached):dull,{tip:1.3,root:.38,base:.9});
  }
  for(let i=0;i<9;i++){
    const a=i*2.4+.7,h=r.range(.34,.66),d=r.range(.05,.19),q=[Math.cos(a)*d,h,Math.sin(a)*d];
    m.stem([Math.cos(a)*.03,-.04,Math.sin(a)*.03],q,.0017,straw,.5);
    for(let j=0;j<5;j++)m.leaf([q[0]*(.8+.05*j),h*(.8+.05*j),q[2]*(.8+.05*j)],a+j*2.4,r.range(.03,.07),.0026,.5,.75,bleached,{folds:1,base:.8});
  }
  return m.finish('Smilo and dead annual grass');
}
// The same clump beyond about 17 m, in a sixth of the triangles.
export function strawFar(){
  const m=builder(),r=new RNG('smilo far');
  for(let i=0;i<20;i++){
    const a=i*2.4+r.range(-.4,.4),t=Math.sqrt((i+.5)/20);
    m.leaf([Math.cos(a)*.1*t,-.04,Math.sin(a)*.1*t],a,r.range(.18,.40),.0082,1.75-1.0*t,.3+.5*t,
      i%4?(i%7?straw:bleached):dull,{folds:1,tip:1.25,root:.45,base:.8});
  }
  return m.finish('Smilo at a distance');
}
// Low dry sward between the clumps. It hides the soil without standing up.
export function sward(){
  const m=builder(),r=new RNG('sward');
  for(let i=0;i<74;i++){
    const a=r.range(0,tau),d=.36*Math.sqrt(r.random());
    m.leaf([Math.cos(a)*d,-.012,Math.sin(a)*d],r.range(0,tau),r.range(.035,.105),r.range(.0016,.0030),
      r.range(.35,1.5),r.range(.1,.8),i%3?(i%5?straw:bleached):dull,{tip:1.25,root:.5,base:.9,folds:1});
  }
  return m.finish('Dry sward');
}
// Bermuda grass and knotgrass: runners pressed flat by feet.
export function trampledMat(){
  const m=builder(),r=new RNG('cynodon');
  for(let i=0;i<13;i++){
    let a=i*tau/13+r.range(-.2,.2),x=0,z=0;
    const n=r.int(4,7),dry=r.random();
    for(let j=0;j<n;j++){
      const l=r.range(.045,.085),u=x+Math.cos(a)*l,v=z+Math.sin(a)*l,c=dry>.45?straw:dull;
      m.leaf([x,.008,z],a,l*1.25,.007,.08,.05,c,{folds:1,base:1});
      for(const s of [-1,1])m.leaf([u,.006,v],a+s*r.range(.5,1),r.range(.045,.085),.0085,r.range(.25,.75),.4,c,{folds:1,base:.9,tip:1.3});
      x=u;z=v;a+=r.range(-.45,.45);
    }
  }
  return m.finish('Bermuda grass and knotgrass');
}
// Pellitory: a lax, dusty mound at the foot of a wall.
export function pellitory(){
  const m=builder(),r=new RNG('parietaria');
  for(let i=0;i<13;i++){
    const a=i*2.4,l=r.range(.18,.36),lean=r.range(.3,.95),q=[Math.cos(a)*l*lean,l*(1.05-.55*lean),Math.sin(a)*l*lean];
    m.stem([0,-.03,0],q,.003,rust);
    for(let j=1;j<=6;j++){
      const t=j/6;
      m.leaf([q[0]*t,q[1]*t,q[2]*t],a+j*2.4,r.range(.035,.06),r.range(.011,.017),.3,.45,j>4?green:dull,{tip:1.35});
    }
  }
  return m.finish('Pellitory');
}
// Mallow: broad ragged leaves on long stalks, green only near water.
export function mallow(){
  const m=builder(),r=new RNG('malva');
  for(let i=0;i<17;i++){
    const a=i*2.4,d=r.range(.05,.29),h=r.range(.10,.40)*(1-.4*d),q=[Math.cos(a)*d,h,Math.sin(a)*d];
    m.stem([0,-.03,0],q,.0035,dull);
    const s=r.range(.04,.075);
    for(let j=-2;j<=2;j++)m.leaf(q,a+j*.72,s,s*.36,.12,.35,i%6?green:straw,{folds:2,base:.3,tip:1.25});
    if(i%5===1)m.head([q[0]*.6,h*.72,q[2]*.6],.014,.012,[.36,.13,.32]);
  }
  return m.finish('Mallow');
}
// Milk and cotton thistles stand dead and bleached by August.
export function thistle(){
  const m=builder(),r=new RNG('onopordum');
  for(let i=0;i<9;i++)m.leaf([0,.01,0],i*tau/9+r.range(-.2,.2),r.range(.17,.31),.034,.22,.3,i%3?husk:sage,{folds:5,wave:.55,root:.55});
  const trunk=[.015,.52,-.01];
  m.stem([0,-.04,0],trunk,.008,husk,.7);
  for(let i=0;i<7;i++){
    const a=i*2.4,t=r.range(.35,1),p=trunk.map(v=>v*t),l=r.range(.13,.28),q=[p[0]+Math.cos(a)*l*.55,p[1]+l,p[2]+Math.sin(a)*l*.55];
    m.stem(p,q,.0045,husk,.7);
    m.leaf(p,a+.6,.10,.014,.35,.5,husk,{folds:3,wave:.6});
    m.head(q,.022,.026,[.44,.33,.18]);
    for(let j=0;j<7;j++)m.leaf([q[0],q[1]-.006,q[2]],j*tau/7,.041,.0045,.72,.15,husk,{folds:1,base:1});
  }
  return m.finish('Dead thistle');
}
// Wavy-leaved mullein: a felted rosette under a branched candle.
export function mullein(){
  const m=builder(),r=new RNG('verbascum');
  for(let i=0;i<13;i++)m.leaf([0,.012,0],i*2.4,r.range(.17,.32),.047,.34,.44,i%4?sage:straw,{folds:4,wave:.16,root:.7,tip:1.35});
  const top=[.02,1.02,.015];
  m.stem([0,-.04,0],top,.0085,[.29,.25,.11],.4);
  const spike=(p,q,n)=>{
    for(let i=0;i<n;i++){
      const t=i/n,a=i*2.4,v=p.map((k,j)=>k+(q[j]-k)*t);
      v[0]+=Math.cos(a)*.012;v[2]+=Math.sin(a)*.012;
      m.head(v,.012,.012,i%7===3?[.72,.49,.045]:rust,1.3);
    }
  };
  spike([.01,.47,.007],top,17);
  for(let i=0;i<6;i++){
    const a=i*2.4,h=.28+.075*i,l=r.range(.24,.36),p=[.006,h,.004],q=[Math.cos(a)*l*.6,h+l,Math.sin(a)*l*.6];
    m.stem(p,q,.0045,[.29,.25,.11]);
    spike(p.map((v,j)=>v+(q[j]-v)*.35),q,8);
  }
  return m.finish('Wavy-leaved mullein');
}
// Squirting cucumber: a hoary, sprawling mound on rubbish and rubble.
export function cucumber(){
  const m=builder(),r=new RNG('ecballium');
  for(let i=0;i<24;i++){
    const a=i*2.4,d=.055+.42*Math.sqrt(i/24),h=.20*(1-d)+r.range(0,.07),q=[Math.cos(a)*d,h,Math.sin(a)*d];
    m.stem([q[0]*.4,.01,q[2]*.4],q,.0045,sage);
    const s=r.range(.075,.118);
    for(let j=-1;j<=1;j++)m.leaf(q,a+j*.72,s,s*.40,.13,.38,i%5?sage:dull,{folds:2,base:.5,tip:1.25});
    if(i%6===2)m.head([q[0],h+.025,q[2]],.018,.007,[.75,.58,.10]);
    if(i%6===4)m.head([q[0]*.9,h-.03,q[2]*.9],.014,.028,dull);
  }
  return m.finish('Squirting cucumber');
}
// Thyme and other grey cushions in shallow soil over rock.
export function cushion(){
  const m=builder(),r=new RNG('thymbra');
  for(let i=0;i<58;i++){
    const a=i*2.4,t=Math.sqrt(i/58),e=[Math.cos(a)*.21*t,.16*Math.sqrt(1-.9*t*t),Math.sin(a)*.21*t];
    if(i%4===0)m.stem([0,-.02,0],e,.0035,[.16,.11,.07]);
    for(let j=0;j<3;j++)m.leaf(e,a+j*tau/3,r.range(.02,.034),.0052,1.1,.35,i%6?sage:rust,{folds:1,base:1,tip:1.4});
  }
  return m.finish('Thyme cushion');
}
// Asphodel died back in June. Its branched stalks stand dark and bare.
export function asphodel(){
  const m=builder(),r=new RNG('asphodelus'),dark=[.115,.068,.035];
  for(let i=0;i<9;i++)m.leaf([0,.004,0],i*2.4,r.range(.13,.30),.008,.16,.2,bleached,{folds:2,root:.55,base:.8});
  for(let i=0;i<3;i++){
    const a=i*2.1+.4,h=r.range(.55,.92),q=[Math.cos(a)*h*.14,h,Math.sin(a)*h*.14];
    m.stem([Math.cos(a)*.02,-.04,Math.sin(a)*.02],q,.0055,dark,.4);
    for(let j=0;j<5;j++){
      const t=.52+.09*j,b=a+j*2.4,p=q.map(v=>v*t),l=.20*(1.1-.12*j),e=[p[0]+Math.cos(b)*l*.55,p[1]+l,p[2]+Math.sin(b)*l*.55];
      m.stem(p,e,.0032,dark,.4);
      for(let k=1;k<4;k++)m.head(p.map((v,n)=>v+(e[n]-v)*(.4+.2*k)),.0075,.009,k%2?dark:husk);
    }
  }
  return m.finish('Dead asphodel');
}
// Wall barley and brome: short bristling tufts, broken down by late summer.
export function barley(){
  const m=builder(),r=new RNG('hordeum');
  for(let i=0;i<34;i++){
    const a=i*2.4,d=.15*Math.sqrt(i/34),l=r.range(.10,.21),p=[Math.cos(a)*d,-.02,Math.sin(a)*d];
    const lean=r.range(.2,1.1),q=[p[0]+Math.cos(a)*l*lean,l*(1.2-.6*lean),p[2]+Math.sin(a)*l*lean];
    m.stem(p,q,.0014,straw,.7);
    if(i%2)for(let j=0;j<4;j++)m.leaf([q[0],q[1]-.012*j,q[2]],a+(j%2?.5:-.5),.045,.0024,1.2,.1,bleached,{folds:1,base:1});
  }
  return m.finish('Wall barley');
}

// Kitchen-garden crops named in Aristophanes and other fifth-century comedy.
// Each builds one plant into the shared builder at x, z.
const cabbage=[.145,.215,.105],leek=[.085,.17,.075],bean=[.095,.19,.045],gourd=[.10,.17,.04],vein=[.23,.29,.17];
export const crops={
  cabbage(m,r,x,z){
    const size=r.range(.85,1.2),turn=r.range(0,tau);
    for(let i=0;i<15;i++){
      const t=i/15,a=turn+i*2.4,l=(.27-.15*t)*size;
      m.leaf([x,.05+.05*t,z],a,l,l*.50,.42+1.25*t,.42-.1*t,i%5===0?vein:cabbage,{folds:3,base:.35,root:.55,tip:1.2,wave:.12});
    }
    m.head([x,.15*size,z],.075*size,.075*size,vein,1.1);
  },
  leek(m,r,x,z){
    m.stem([x,-.02,z],[x,.11,z],.014,bleached);
    const a=r.range(0,tau);
    for(let i=0;i<7;i++)m.leaf([x,.09,z],a+(i&1?Math.PI:0)+r.range(-.3,.3),r.range(.24,.42),.013,1.35,.75,leek,{folds:3,base:.8,tip:1.25});
  },
  // Lettuce, beet and celery all make a low open rosette.
  salad(m,r,x,z){
    const a=r.range(0,tau),red=r.random()<.3;
    for(let i=0;i<13;i++){const l=r.range(.13,.21);m.leaf([x,.02,z],a+i*2.4,l,l*.38,.95-.03*i,.55,red&&i%3===0?rust:green,{folds:2,base:.3,tip:1.35,wave:.1})}
  },
  // Beans or a vine up a pair of canes.
  climber(m,r,x,z){
    for(let i=0;i<34;i++){
      const y=.10+1.5*r.random(),e=r.random()<.5?-1:1,w=.30*(1-y/1.75),p=[x+r.range(-.36,.36),y,z+e*w],a=r.range(0,tau),l=r.range(.07,.12);
      for(let j=-1;j<=1;j++)m.leaf(p,a+j*.95,l,l*.44,.15,.6,i%7?bean:dull,{folds:2,base:.3,tip:1.3});
      if(i%5===0)m.stem(p,[p[0],p[1]-.13,p[2]],.006,bean);
    }
    for(const e of [-1,1])m.stem([x+e*.05,.02,z+e*.3],[x-e*.08,1.55,z],.006,dull);
  },
  gourd(m,r,x,z){
    for(let i=0;i<13;i++){
      const a=i*2.4,d=.07+.40*Math.sqrt(i/13),h=r.range(.08,.2),q=[x+Math.cos(a)*d,h,z+Math.sin(a)*d*.8],l=r.range(.10,.15);
      m.stem([x,.02,z],q,.005,dull);
      for(let j=-2;j<=2;j++)m.leaf(q,a+j*.62,l,l*.42,.12,.3,gourd,{folds:2,base:.4,tip:1.25});
    }
    m.head([x+.17,.07,z-.12],.07,.10,[.36,.33,.09]);
  },
};
