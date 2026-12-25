// August plants for open civic ground. Shapes only; civic-growth.js decides
// where each one grows. Taxa, seasons and doubts are listed in
// docs/coordination/verdure77-plants.md. Heights are typical of the species
// and have not been measured at Athens. Colours are linear.
import {plainUV} from '../plants/leaf-chart.js';
import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
import {wildOats} from '../data/wild-oats.js';
import {RNG} from '../core/rng.js';
import {linear,species} from '../plants/species.js';

const tau=2*Math.PI;
const plain=plainUV();
export function builder(){
  const position=[],normal=[],color=[],index=[],uv=[];
  function vertex(x,y,z,n,c,gain=1,chart=plain){
    uv.push(chart[0],chart[1]);
    const l=Math.hypot(n[0],n[1],n[2])||1;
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
  // A lobed blade on the species' own outline, hanging from its petiole at p
  // with its upper face turned out along bearing a.
  function lobed(p,a,size,outline,hang,c,gain=1){
    const u=Math.cos(a),v=Math.sin(a),h=Math.cos(hang),d=-Math.sin(hang),n=[u*-d+.1,h+.25,v*-d+.1];
    const broad=outline===species.gourd.outline||outline===species.mallow.outline;
    const at=(x,t,lift,k)=>{
      // The broad cucurbit blade rolls off its central veins. Vary light
      // across the lobes without adding a second surface or shadow pass.
      let normal=n;
      if(broad){
        const side=x*.65,forward=.34*(t-.33);
        normal=[u*(-d+h*forward)-v*side,h+d*forward,v*(-d+h*forward)+u*side];
        k*=.91+.12*Math.cos(9*x+4*t);
      }
      return vertex(p[0]+size*(u*h*t-v*x-u*d*lift),p[1]+size*(d*t+h*lift),p[2]+size*(v*h*t+u*x-v*d*lift),normal,c,k*gain);
    };
    const hub=at(0,.33,.07,1.2);
    for(const [x,t] of outline)at(x,t,-.16*t*t-.12*Math.abs(x),.66+.42*t);
    for(let i=0;i<outline.length;i++)index.push(hub,hub+1+(i+1)%outline.length,hub+1+i);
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
  // `charted`: the leaves are cut from the chart of plants/leaf-chart.js.
  function finish(name,charted=false){
    const g=new BufferGeometry();
    g.name=name;
    if(charted)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setAttribute('position',new Float32BufferAttribute(position,3));
    g.setAttribute('normal',new Float32BufferAttribute(normal,3));
    g.setAttribute('color',new Float32BufferAttribute(color,3));
    g.setIndex(index);
    return g;
  }
  return {leaf,lobed,stem,head,finish,vertex,index};
}

const straw=linear(species.grass.dry[0]),bleached=[.66,.56,.35],sage=[.125,.175,.068],green=[.085,.17,.035],
  dull=[.13,.18,.055],rust=[.27,.13,.055],husk=[.40,.315,.19];

// August street grasses. The stubble shader moves vertices by height
// squared. A shared node keeps glumes and blades on a bending culm.
// Colour changes from a shaded sheath to green or sun-dried tips.
function grassKit(){
  const {bud,step,index,finish}=brushKit();
  const dry=species.grass.dry.map(linear),base=linear(species.grass.dryRoot);
  const live=species.grass.green.map(linear),faded=species.grass.mixed.map(linear);
  function section(p,a,w,c,g){
    return [bud(step(p,a,0,0,-w),a+2.7,c,g,.84),
            bud(step(p,a,0,0,w),a-2.7,c,g*.86,1.15)];
  }
  function strip([l,r],[u,v]){
    index.push(l.i,r.i,u.i,u.i,r.i,v.i);
  }
  function point([l,r],p,a,c,g){
    const end=bud(p,a+2.9,c,g,1.36);
    index.push(l.i,r.i,end.i);
    return end;
  }
  // A tapered leaf or awn on a single face. Keep the margin
  // close to the segment between the root and tip even on a steep slope.
  function awn(root,a,d,h,w,c,g){
    const side=bud(step(root.p,a,d*.41,h*.41,w),a+2.6,c,.93*g);
    return point([root,side],step(root.p,a,d,h),a,c,1.13*g);
  }
  // The knee carries the roll of a bent blade or a panicle branch.
  function blade(root,a,d,h,w,bend,c,g){
    const edge=section(step(root.p,a,d*.46,h*.5+bend),a,w,c,g);
    index.push(root.i,edge[0].i,edge[1].i);
    return point(edge,step(root.p,a,d,h,w*Math.sin(a*3)),a,c,g*1.13);
  }
  return {bud,step,finish,dry,live,faded,base,section,strip,point,blade,awn};
}

// Smilo and dry annuals. A close crown with folded blades and a
// skirt of broken straw. The grain has largely dropped. The thin forks
// above are the remaining panicle branches, grouped for visibility.
export function strawClump(){
  const {bud,step,finish,base,dry,faded,live,section,strip,point,blade}=grassKit();
  const r=new RNG('smilo'),foot=[0,-.092905,0];
  for(let i=0;i<84;i++){
    const a=i*2.4+r.range(-.5,.5),t=Math.sqrt((i+.5)/84);
    const b=a+r.range(-.87,.87),l=r.range(.15,.37),w=r.range(.0021,.0042),curl=r.random();
    const p=step(foot,a,.072*t,0),h=l*(1.47-.71*t),d=l*(.4+.67*t);
    const c=i%5===1?live[i%2]:(i%3?dry[i%3]:faded[i%5]);
    const tip=i%7===1?faded[5]:(i%4?c:dry[0]);
    const socket=section(p,b,w,base,.71);
    if(i%3===2){
      point(socket,step(p,b,d*.63,h*.72),b,c,1.12);
      continue;
    }
    const knee=section(step(p,b,d*.37,h*(.74+.1*t)),b,w*1.47,c,1.01);
    strip(socket,knee);
    point(knee,step(p,b,d,Math.max(.106,h*(1.26-.83*curl*t)),.041*Math.sin(3*b)),b,tip,1.16);
  }
  for(let i=0;i<9;i++){
    const a=i*2.4+.7,h=r.range(.34,.66),d=r.range(.057,.208);
    const p=step(foot,a,.028,0),c=dry[i%3];
    let axis=section(p,a,.0023,base,.7);
    for(let j=0;j<2;j++){
      const spine=section(step(p,a,d*(.51+.26*j),h*(.71+.16*j)),a,.0017-j*.0004,c,1.05);
      strip(axis,spine);
      for(const s of [0,1]){
        const spread=r.range(.03,.07),b=a+j*1.24+s*2.7;
        const end=blade(spine[s],b,spread*1.43,.039-j*.022,.0028,.019,i%3?dry[(i+s)%3]:faded[5],1.05);
        if(!j){
          const bract=bud(step(end.p,b,.014,-.018,.004),b,c,.86);
          point([end,bract],step(end.p,b,.031,-.051,.01),b,dry[1],1.17);
        }
      }
      axis=spine;
    }
    point(axis,step(p,a,d+r.range(.03,.07),h),a,c,1.22);
  }
  return finish('Smilo and dead annual grass',.622994,.42857);
}

// Beyond 17 m each triangle represents several stems. The grass shader
// shrinks both forms from 12 to 20 m. Keep the shorter proxy’s height.
export function strawFar(){
  const {step,bud,finish,dry,live,section,blade,point}=grassKit(),r=new RNG('smilo far');
  for(let i=0;i<14;i++){
    const a=i*2.4+r.range(-.4,.4),l=r.range(.18,.40),c=i%4?dry[i%3]:live[0];
    const t=Math.sqrt((i+.5)/14),p=step([0,-.0473,0],a,.033*t,0);
    if(i<6){
      const b=a+r.range(-.42,.42),h=r.range(.27,.41);
      blade(bud(p,a+2.7,c,.52),b,l*(.2+.67*t),h,.04,.031,c,1.02);
    }else{
      const base=section(p,a,.027,c,.78);
      point(base,step(p,a,l*(.56+.41*t),l*(1.49-.9*t)),a,c,1.16);
    }
  }
  return finish('Smilo at a distance',.324214,.428704);
}

// A low sward of grazed blades and bent, drying straws. Individual
// blades emerge in small irregular fans. Root the fans within the
// checked patch of soil so that a lower slope cannot expose them.
export function sward(){
  const {bud,step,finish,base,dry,faded,awn}=grassKit(),r=new RNG('sward');
  let root;
  for(let i=0;i<74;i++){
    const a=r.range(0,tau),d=.054*Math.sqrt(r.random()),b=r.range(0,tau);
    const l=r.range(.035,.105),w=r.range(.0016,.0030),lift=r.range(.35,1.5),fold=r.range(.1,.8);
    if(i%4===0){
      const p=step([0,-.046872,0],a,d,0);
      root=bud(p,a,base,.66);
    }
    const c=i%3?dry[i%3]:faded[i%5];
    awn(root,b,l*(1.1+fold),.059+l*lift*(1-.93*fold),w*2.33,c,1.04);
  }
  return finish('Dry sward',.104112,.232);
}

// A mixed turf with conjectural Bermuda grass runners. Leaves alternate.
// Dark nodes meet level soil. On slopes the ends can arch clear of the
// ground while each runner stays attached to its buried base.
export function trampledMat(){
  const {bud,step,finish,base,dry,faded,live,section,point,blade,awn}=grassKit();
  const r=new RNG('cynodon');
  for(let i=0;i<13;i++){
    let a=i*tau/13+r.range(-.27,.27)+.29*Math.sin(i);
    const n=r.int(4,7),spent=r.random()>.45;
    let p=step([0,-.006076,0],a+1,.011*Math.sin(i*3),0);
    let prev=section(p,a,.0029,base,.82);
    for(let j=0;j<n;j++){
      const l=r.range(.045,.085),side=j%2?1:-1;
      const leaf=s=>[a+s*r.range(.5,1.2),r.range(.041,.081),r.range(.25,.75)];
      const left=leaf(-1),right=leaf(1),[b,len,lift]=side<0?left:right;
      const q=step(p,a,l,0);
      q[1]=j%3===1?.008:.012+.003*Math.sin(2*i+j*.9);
      const c=spent?(j%2?dry[(i+j)%3]:faded[0]):(j%2?live[i%2]:faded[(i+j)%5]);
      const stem=j%3===1?base:(spent?faded[2]:live[0]);
      const node=point(prev,q,a,stem,1.04);
      if((i+j)%3){
        blade(node,b,len,lift*.037,.0043,.006,c,1.11);
      }else{
        const [angle,size,h]=side<0?right:left;
        awn(node,b,len,lift*.04,.0068*side,c,1.07);
        awn(node,angle,size*.68,h*.016,-.006*side,dry[i%3],.96);
      }
      if(j<n-1){
        const edge=bud(step(q,a,.003,0,.0048),a,stem,.78);
        prev=[node,edge];
      }
      p=q;a+=r.range(-.45,.45)+(j===0?.57*Math.sin(2*i):0);
    }
  }
  return finish('Bermuda grass and knotgrass',.033661,.559192);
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
// A two-sided leaf has one lighting normal per vertex. Its front must
// agree with that normal, or the renderer darkens the sun-facing side.
// Work once on the indexed template, before instancing or flattening.
export function faceFoliage(g){
  const {index,attributes:{position,normal}}=g;
  const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3(),v=new Vector3();
  for(let i=0;i<index.count;i+=3){
    const j=index.getX(i),k=index.getX(i+1),l=index.getX(i+2);
    a.fromBufferAttribute(position,j);
    b.fromBufferAttribute(position,k).sub(a);
    c.fromBufferAttribute(position,l).sub(a);
    n.fromBufferAttribute(normal,j).add(v.fromBufferAttribute(normal,k)).add(v.fromBufferAttribute(normal,l));
    if(b.cross(c).dot(n)<0){index.setX(i+1,l);index.setX(i+2,k)}
  }
  return g;
}

// pipeline/wild_oats.py bakes 17 seven-vertex leaves and two panicles.
// Its spikelets follow a straight line, but the flowering culm bends.
// Splice each seed arm into the upper segment at its own height. Sharing
// the cross section also keeps the arm joined under nonlinear wind and
// foot pressure. The source arrays are never mutated.
function jointedOats({position,normal,uv,index}){
  const p=position.slice(),weights=uv.slice(),faces=index.slice(0,17*5*3);
  const strip=(a,b)=>faces.push(a,a+1,b,b,a+1,b+1);
  const mid=(i,k)=>(p[3*i+k]+p[3*i+3+k])*.5;
  for(let stem=17*7;stem<p.length/3;stem+=6+4*5){
    const knee=stem+2,tip=knee+2;
    strip(stem,knee);
    let last=knee;
    for(let j=3;j>=0;j--){
      const arm=stem+6+j*5;
      const t=(mid(arm,1)-mid(knee,1))/(mid(tip,1)-mid(knee,1));
      const joint=j?arm:tip;
      for(let k=0;k<3;k++){
        const shift=mid(knee,k)*(1-t)+mid(tip,k)*t-mid(arm,k);
        for(let v=arm+2;v<arm+5;v++)p[3*v+k]+=shift;
        for(let side=0;side<2;side++)
          p[3*(arm+side)+k]=p[3*(knee+side)+k]*(1-t)+p[3*(tip+side)+k]*t;
      }
      for(let side=0;side<2;side++)weights[2*(arm+side)+1]=weights[2*knee+1]*(1-t)+t;
      strip(last,joint);
      strip(joint,arm+2);
      faces.push(arm+2,arm+3,arm+4);
      last=joint;
    }
  }
  return {position:p,normal,uv:weights,index:faces};
}
export const oatRibbons=jointedOats(wildOats);

// A single cupped, palmate blade per petiole. Sheltered yard plants have
// taller flowering shoots. The smaller street clump is already drying.
export function mallowClump(r,yard){
  const m=builder(),f=species.mallow,stem=linear(f.stem);
  const count=yard?6:15;
  for(let i=0;i<count;i++){
    const a=i*2.4,d=r.range(.05,.29),h=r.range(.10,.40)*(1-.4*d),size=r.range(.04,.075);
    const q=bedPoint(0,0,a,d,yard?h*1.22:h*.984);
    m.stem([0,-.045,0],q,.004,stem);
    const dry=!yard&&i%5===0;
    m.lobed(q,a,size*1.20,f.outline,dry?.58:.06+.21*Math.sin(i),linear(dry?f.spent:f.leaf[i%3]));
  }
  for(let i=0;i<(yard?2:1);i++){
    const a=i*2.4+.32,x=.135*Math.cos(a),z=.135*Math.sin(a),h=yard?.6935-i*.146:.31;
    m.stem([0,-.045,0],[x,h,z],.004,stem);
    // Alternate upper leaves arise on the flowering stalk, each from
    // its own short petiole. Mature leaves sit lower on longer stalks.
    for(let j=0;j<2;j++){
      const t=.5+.27*j,b=a+(j?2.3:-.32),p=[x*t,-.045+(h+.045)*t,z*t];
      const q=bedPoint(p[0],p[2],b,(yard?.081:.052)*(1-.31*j),p[1]+.052);
      m.stem(p,q,.0027,stem);
      m.lobed(q,b,(yard?.088:.074)*(1-.23*j),f.outline,.29*j-.05,linear(f.leaf[i+j]));
    }
    const centre=m.vertex(x,h,z,[0,1,0],linear(f.eye));
    for(let j=0;j<5;j++){
      const b=a+j*tau/5,petal=(offset,d,y,tone)=>{
        const u=Math.cos(b+offset),v=Math.sin(b+offset);
        return m.vertex(x+d*u,h+y+.32*d*u,z+d*v,[-u*.46,1,-v*.46],linear(tone));
      };
      const k=petal(-.6,.012,.004,f.throat);
      petal(.6,.012,.004,f.throat);
      petal(-.42,.032,.018,f.petal[i]);
      petal(.42,.034,.02,f.petal[i]);
      m.index.push(centre,k+1,k,k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  return faceFoliage(m.finish(yard?'':'Mallow'));
}
export function mallow(){
  return mallowClump(new RNG('malva'),false);
}

// Compact summer sage, opposite pairs set at right angles to the previous
// pair. Retain the dry tips of a few old spikes above the young shoots.
export function summerSage(r){
  const m=builder(),f=species.sage;
  for(let i=0;i<8;i++){
    const a=i*2.4+r.range(-.2,.2),t=Math.sqrt(i/8);
    const tip=bedPoint(0,0,a,.31*t,.5087-.25*t*t+r.range(-.036,.018));
    const root=[0,-.048,0];
    m.stem(root,tip,.007,linear(f.wood));
    const pairs=i<3?4:3,last=i%3?.97:.91;
    for(let j=0;j<pairs;j++){
      const p=root.map((v,k)=>v+(tip[k]-v)*(.31+(last-.31)*j/(pairs-1)));
      const l=r.range(.108,.149)*(1-.093*j);
      for(let s=0;s<2;s++)
        m.leaf(p,a+j*Math.PI/2+s*Math.PI,l,l*.234,.57+.14*j,.44,linear(f.leaf[(i+j+s)%3]),
          {base:.14,root:.65,tip:1.13,wave:.11});
    }
    if(i%3===0)m.head(tip,.012,.025,linear(f.spent));
  }
  return faceFoliage(m.finish(''));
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
// Squirting cucumber: a rough, sprawling mound on rubbish and rubble. Thick
// heart-shaped blades with a wavy margin, grey-green above, on fleshy stalks;
// the older ones lie low in the shade of the rest.
const cordate=[[0,.10],[-.20,-.10],[-.40,.02],[-.47,.24],[-.36,.44],[-.30,.62],[-.13,.82],[0,1],[.13,.82],[.30,.62],[.36,.44],[.47,.24],[.40,.02],[.20,-.10]];
export function cucumber(){
  const m=builder(),r=new RNG('ecballium'),stalk=[.115,.150,.058];
  for(let i=0;i<30;i++){
    const t=i/30,a=i*2.4+r.range(-.2,.2),low=i%3===2,d=.05+.40*Math.sqrt(t),h=low?r.range(.03,.07):.21*(1-.8*t)+r.range(.01,.06),q=[Math.cos(a)*d,h,Math.sin(a)*d];
    m.stem([q[0]*.3,.005,q[2]*.3],q,.0045,stalk);
    const k=low?.52:r.range(.80,1.12);
    m.lobed(q,a+r.range(-.5,.5),r.range(.070,.105),cordate,r.range(.10,.55),[.060*k,.108*k,.030*k]);
    if(i%9===4)m.head([q[0]*.9,h+.028,q[2]*.9],.013,.006,[.62,.47,.10]);
    if(i%8===5)m.head([q[0]*.8,h-.01,q[2]*.8],.013,.026,[.12,.17,.06]);
  }
  return m.finish('Squirting cucumber');
}
// Scrub, field sprigs and thyme use these small, connected fans. A
// joint belongs both to the stem strip and to each blade growing there.
// Sharing its vertex keeps that attachment through the grass shader.
export function brushKit(mapped=false){
  const m=builder(),uv=[];
  function bud(p,a,c,k,up=.86){
    if(mapped)uv.push(.5,.5);
    return {p,i:m.vertex(...p,[Math.cos(a),up,Math.sin(a)],c,k)};
  }
  function step(p,a,r,y,w=0){
    const u=Math.cos(a),v=Math.sin(a);
    return [p[0]+u*r-v*w,p[1]+y,p[2]+v*r+u*w];
  }
  function blade(root,a,length,width,lift,c,gain){
    const {p,i}=root;
    const side=width*Math.sin(3*a);
    const l=bud(step(p,a,length*.31,length*(lift*.32+.19),width),a+.8,c,.85*gain,1.7);
    const r=bud(step(p,a,length*.59,length*(lift*.65+.09),-width*.88),a-.61,c,gain,1.2);
    const tip=bud(step(p,a,length,length*lift,side*.96),a,c,1.21*gain,1.68);
    if(mapped){
      const sign=Math.sin(a*3)>0?1:-1;
      uv[l.i*2]=.06;uv[r.i*2]=.94;
      uv[l.i*2+1]=uv[r.i*2+1]=.5+.19*sign;
      uv[tip.i*2+1]=.5+.46*sign;
    }
    m.index.push(i,l.i,r.i,l.i,tip.i,r.i);
  }
  // A pair of narrow leaves at one node. One edge is a little rolled
  // on each leaf. The narrow blades break up the broad inner foliage.
  function pair(root,a,length,lift,c,gain){
    for(const side of [-1,1]){
      const b=a+side*.44,along=length*(1+side*.09);
      const margin=bud(step(root.p,b,along*.29,lift*along*.42,side*along*.22),b+side*.38,c,.92*gain);
      const tip=bud(step(root.p,b,along,lift*along),b,c,1.18*gain);
      m.index.push(root.i,margin.i,tip.i);
    }
  }
  // Keep the existing measured library envelope in metres. Only living
  // growth above the root plane scales with the height of the canopy.
  function finish(name,height,radius){
    const g=m.finish(name),p=g.attributes.position;
    if(mapped)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    let y=0,r=0;
    for(let i=0;i<p.count;i++){
      y=Math.max(y,p.getY(i));
      r=Math.max(r,Math.hypot(p.getX(i),p.getZ(i)));
    }
    const fy=height/y,fr=radius/r;
    g.scale(fr,fy,fr);
    for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,p.getY(i)/fy);
    return faceFoliage(g);
  }
  return {bud,step,blade,pair,index:m.index,finish};
}

// Wild thyme and similar grey cushions in shallow soil. Most terminal
// whorls are spent by late August. A few lingering petals are conjectural.
export function cushion(){
  const {bud,step,blade,pair,index,finish}=brushKit(),r=new RNG('thymbra'),f=species.thyme;
  // In the dry month the mound is a dull olive green, darker than the soil it covers.
  const wood=linear(f.wood),leaf=f.leaf.map(c=>linear(c).map((v,k)=>v*[.40,.50,.34][k])),calyx=f.spent.map(linear),bloom=f.flower.map(linear);
  const count=16;
  for(let i=0;i<count;i++){
    const a=i*2.4+r.range(-.18,.18),t=Math.sqrt((i+.15)/count);
    const d=.132*t,h=.156*Math.sqrt(1-.94*t**2.3)*r.range(.94,1.1);
    // Keep the root inside the burial depth even on a 2 in 3 slope.
    const root=step([0,0,0],a,t*.019,-.02),bend=step([0,0,0],a,d*.79,h*.41);
    const l=bud(step(root,a,0,0,.0034),a+.65,wood,.48);
    const k=bud(step(root,a,0,0,-.0034),a-.7,wood,.61);
    const x=bud(step(bend,a,0,0,.0027),a+.5,wood,.68);
    const y=bud(step(bend,a,0,0,-.0027),a-.5,wood,.86);
    index.push(l.i,k.i,x.i,k.i,y.i,x.i);
    const green=r.pick(leaf);
    pair(x,a,.072,.35,green,.73);
    blade(y,a-1.14,.066,.015,.18,green,.68);
    // Three forks at the centre, two on each trailing outer stem.
    for(let j=-1;j<=1;j++){
      if(i>3&&j===(i%2?1:-1))continue;
      const b=a+j*1.47+r.range(-.22,.22),rise=h*r.range(.77,1.02);
      const q=step(bend,b,r.range(.033,.061),rise-bend[1]);
      const low=bud(step(q,b,-.026,-.031,.002),b+.6,green,.71);
      const mid=bud(step(q,b,-.012,-.019,-.0025),b-.7,green,.87);
      const tip=bud(q,b,green,1.04);
      if(j===0)pair(tip,b+.56,.0065,.29,green,1.14);
      index.push(x.i,y.i,low.i,y.i,mid.i,low.i,low.i,mid.i,tip.i);
      // Aggregate the opposite leaves on each short side shoot into
      // small fans. The central tips carry individual leaves.
      for(const s of [-1,1]){
        blade(low,b+1.57*s+.27*r.random(),r.range(.044,.064),.0136,r.range(-.18,.84),green,.99);
        pair(mid,b+1.55+s*1.57,r.range(.034,.05),r.range(.27,1),r.pick(leaf),1.1);
      }
      if((i+j+1)%3===0||j===1&&i%4===0)continue;
      const spent=r.pick(calyx),colour=r.random()<.14?r.pick(bloom):spent;
      const bract=bud(step(q,b,.005,.007,.005),b+.7,spent,.79);
      const rim=bud(step(q,b,.003,.009,-.005),b-.7,spent,1.02);
      const head=bud(step(q,b,.006,.018),b,colour,1.21);
      index.push(tip.i,bract.i,rim.i,bract.i,head.i,rim.i);
    }
  }
  return finish('Thyme cushion',.182746,.237652);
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
// Wall barley and brome: scattered burst ears among bitten-off stems.
// Bristles grow along the inclined rachis. A few narrow fans stand
// for the husks that still cling after summer shedding.
export function barley(){
  const {step,finish,base,dry,faded,section,strip,point,blade,awn}=grassKit(),r=new RNG('hordeum');
  const ripe=species.barley.ripe.map(linear);
  for(let i=0;i<34;i++){
    const a=i*2.4,t=Math.sqrt(i/34),l=r.range(.10,.21),lean=r.range(.2,1.1);
    const p=step([0,-.02,0],a,.026*t,0);
    const h=l*(1.21-.56*lean),d=l*lean*(1+.17*t),c=ripe[i%4];
    const stem=section(p,a,.0022,base,.86);
    if(i%3===0&&i%5!==1){
      point(stem,step(p,a,d,h*.85),a,c,1.19);
      continue;
    }
    const joint=section(step(p,a,d*.51,h*.71),a,.0017,c,.95);
    strip(stem,joint);
    if(i%5!==1){
      point(joint,step(p,a,d,h,.014*Math.sin(a)),a,c,1.24);
      if(i%4===2)awn(joint[0],a+.6,.062,-.009,.005,dry[i%3],1.03);
      continue;
    }
    let axis=joint;
    for(let j=0;j<3;j++){
      const ear=section(step(p,a,d*(.72+.115*j),h+(.009+.002*Math.sin(i))*j),a+.23,.0041-j*.00065,c,1.1);
      strip(axis,ear);
      for(const s of [0,1]){
        if(j===2&&i%3===0)continue;
        const side=s?1:-1,b=a+side*(.29+(.41*i)%1)+.094*Math.sin(2*i+j);
        awn(ear[s],b,.017+.023*lean,.033+.008*s-.003*j,side*.0033,dry[(i+j+s)%3],1.12);
      }
      if(j!==2||i%3)awn(ear[i%2],a,.021+.018*lean,.041-.003*j,.0026,c,1.14);
      axis=ear;
    }
    point(axis,step(p,a,d+.031*lean,h+.066),a,c,1.24);
    blade(joint[i%3?0:1],a+1.55,.075,.009,.0037,.017,faded[i%5],1.13);
  }
  return finish('Wall barley',.248799,.327236);
}


// Kitchen-garden crops named in Aristophanes and other fifth-century comedy.
// Each builds one plant into the shared builder at x, z.
// A folded blade with a pale midrib and a curled, uneven margin. The blade
// starts at the centre of the stem. Older leaves fold back over the soil.
export function gardenBlade(m,p,a,reach,rise,fall,width,c,rib,twist){
  const u=Math.cos(a),v=Math.sin(a);
  let prev;
  for(let j=0;j<=5;j++){
    const t=[0,.26,.5,.72,.9,1][j],d=reach*t,y=rise*t-fall*t*t;
    const w=width*[0,.2,.82,1,.64,0][j],slope=(rise-2*fall*t)/reach;
    const point=side=>{
      const shift=side*w*(1+.13*side*Math.sin(a+7*t));
      const roll=w*(.17+side*twist*.62+.11*Math.sin(a+11*t));
      const rim=side?roll/Math.hypot(1,slope):0;
      const along=d-rim*slope;
      return m.vertex(p[0]+u*along-v*shift,p[1]+y+rim,p[2]+v*along+u*shift,
        [-u*slope+v*side*.32,1,-v*slope-u*side*.32],side?c:rib,.57+.55*t+.06*side);
    };
    if(!j){prev=point(0);continue}
    if(j===5){
      const tip=point(0);
      m.index.push(prev,prev+1,tip,prev+1,prev+2,tip);
    }else{
      const k=point(-1);point(0);point(1);
      if(j===1)m.index.push(prev,k+1,k,prev,k+2,k+1);
      else for(let i=0;i<2;i++)m.index.push(prev+i,prev+i+1,k+i,k+i,prev+i+1,k+i+1);
      prev=k;
    }
  }
}
const bedPoint=(x,z,a,d,y)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d];
// A shallow petiole needs a horizontal face as well as an edge. Two
// vertical strips would turn edge-on where the stalk reaches sideways.
export function petiole(m,p,q,r,c){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=Math.hypot(x,z),u=x/d,v=z/d;
  const up=[-u*y/d,1,-v*y/d],side=[-v,0,u];
  for(const [offset,n] of [[side,up],[up,side.map(t=>-t)]]){
    const edge=(a,s,gain)=>m.vertex(...a.map((t,i)=>t+s*r*offset[i]),n,c,gain);
    const k=edge(p,-1,.68);
    edge(p,1,.76);edge(q,-.6,1);edge(q,.6,1.08);
    m.index.push(k,k+1,k+2,k+2,k+1,k+3);
  }
}
// A long, pale young calabash. The neck starts directly on the runner.
function calabash(m,p,a){
  const u=Math.cos(a),v=Math.sin(a),skin=linear(species.gourd.fruit);
  let prev,start;
  for(const [d,r,h] of [[0,.009,0],[.04,.019,-.013],[.09,.022,-.027],[.16,.049,-.04],[.205,.038,-.041],[.222,.002,-.04]]){
    for(let i=0;i<6;i++){
      const b=i*tau/6,c=Math.cos(b),s=Math.sin(b),axial=d===0?-.5:d>.20?.7:0;
      const k=m.vertex(p[0]+u*d-v*r*c,p[1]+h+r*s,p[2]+v*d+u*r*c,[-v*c+u*axial,s,u*c+v*axial],skin,.89+.13*s+.04*(i%2));
      if(!i&&prev!==undefined)for(let j=0;j<6;j++){
        const l=(j+1)%6;
        m.index.push(prev+j,k+j,prev+l,prev+l,k+j,k+l);
      }
      if(!i){start??=k;prev=k}
    }
  }
  for(let j=1;j<5;j++)m.index.push(start,start+j,start+j+1,prev,prev+j+1,prev+j);
}
export const crops={
  // Metageitnion sowing (Theophrastus 7.1.1). Open young brassicas,
  // with upright inner leaves rather than tight modern cabbage heads.
  cabbage(m,r,x,z){
    const size=r.range(.85,1.2),turn=r.range(0,tau),f=species.cabbage;
    m.stem([x,-.034,z],[x,.045,z],.009,linear(f.rib));
    for(let i=0;i<8;i++){
      const t=i/7,a=turn+i*2.4;
      gardenBlade(m,[x,.023+t*.022,z],a,(.175-.126*t)*size,(.125+.10*t)*size,
        (.108-.092*t)*size,(.066-.035*t)*size,linear(f.leaf[Math.floor(3*t)]),linear(f.rib),.29*Math.sin(a));
    }
  },
  leek(m,r,x,z){
    const f=species.leek,a=r.range(0,tau),pale=linear(f.shaft);
    // The nested sheaths read as a single pale shaft. Close the top
    // into the youngest blade so it stays solid when seen end-on.
    const tip=m.vertex(x,.117,z,[0,1,0],pale),first=tip+1;
    for(let i=0;i<5;i++){
      const u=Math.cos(a+i*tau/5),v=Math.sin(a+i*tau/5);
      m.vertex(x+.011*u,-.027,z+.011*v,[u,.05,v],pale,.72);
      m.vertex(x+.008*u,.105,z+.008*v,[u,.16,v],pale,1.08);
      const j=first+2*i,k=first+2*((i+1)%5);
      m.index.push(j,j+1,k,j+1,k+1,k,j+1,tip,k+1);
    }
    const join=j=>{
      for(let q=j;q<j+2;q++)m.index.push(q,q+1,q+3,q+3,q+1,q+4);
    };
    let crown=0;
    for(let i=0;i<7;i++){
      const t=i/6,b=a+(i&1?Math.PI:0)+r.range(-.3,.3),l=r.range(.24,.42);
      const u=Math.cos(b),v=Math.sin(b),c=linear(f.leaf[i%3]);
      // The oldest leaves turn down. One young blade stands upright
      // and reaches the original seeded crown above the sheaths.
      crown=Math.max(crown,.09+.60*l);
      const old=i<3,top=i===6?crown:.086+l*(.47+.15*t);
      const base=.059+.049*t,reach=l*(.70-.634*t),width=(.014-.005*t)*(.87+.4*l);
      const bend=.608+.063*Math.sin(7*b+3*l);
      // A V in cross section, with a paler, slightly raised rim.
      // The centre of every section stays on the same radial line.
      const fold=(d,h,w,slope,gain)=>{
        const ny=1/Math.hypot(1,slope),nx=-slope*ny,depth=w*(.49+.19*t);
        const edge=side=>{
          const lift=side?depth:0;
          const along=d*reach+nx*lift;
          return m.vertex(x+u*along-v*w*side,base+(top-base)*h+ny*(lift-depth),
            z+v*along+u*w*side,[u*nx+v*side*.48,ny,v*nx-u*side*.48],c,gain*(side?1.06:.87));
        };
        const left=edge(-1);edge(0);edge(1);
        return left;
      };
      const foot=m.vertex(x+v*.008,base,z-u*.008,[-u,.23,-v],pale,.94);
      m.vertex(x-v*.008,base,z+u*.008,[-u,.23,-v],pale,.94);
      const j=fold(.26,old ? .65+.10*t : .48,width,(top-base)/reach*1.49,.9);
      const k=fold(bend,old?1:.83,width*.84,old ? .05 : (top-base)/reach*.72,1.07);
      m.index.push(foot,foot+1,j+1,foot,j+1,j,foot+1,j+2,j+1);
      join(j);
      if(old){
        const mid=fold(.54+.46*bend,.918+.13*t,width*.57,-.58,1.12);
        join(k);
        // Occasional straw-coloured end on an older outer blade.
        const dry=i===0&&l<.31;
        const end=m.vertex(x+u*reach,top-l*(.147-.17*t),z+v*reach,[u,.53,v],dry?pale:c,dry ? .85 : 1.16);
        m.index.push(mid,mid+1,end,mid+1,mid+2,end);
      }else{
        const end=m.vertex(x+u*reach,top,z+v*reach,[-u*t,1,-v*t],c,1.14);
        m.index.push(k,k+1,end,k+1,k+2,end);
      }
    }
  },
  salad(m,r,x,z){
    const a=r.range(0,tau),red=r.random()<.3,f=species.salad;
    m.stem([x,-.033,z],[x,.027,z],.006,linear(f.rib));
    for(let i=0;i<13;i++){
      const l=r.range(.13,.21);
      if(i%2)continue;
      const t=i/12,b=a+i*2.4;
      gardenBlade(m,[x,.012+.011*t,z],b,l*(.81-.56*t),l*(.55-.04*t),l*(.51-.41*t),
        l*(.24-.13*t),linear(f.leaf[i%3]),linear(red&&i%4===0?f.flush:f.rib),.36*Math.cos(b));
    }
  },
  // Climbing cucurbit proxy. Each node lies on a continuous stem following
  // the two inclined canes supplied by public-places. No bean pods in August.
  climber(m,r,x,z){
    const f=species.gourd;
    const base=(e,t)=>[x+e*(.05-.13*t),-.046+1.596*t,z+e*.30*(1-t)];
    for(const e of [-1,1])m.stem(base(e,0),base(e,1),.009,linear(f.stem));
    for(let i=0;i<34;i++){
      const t=(1.84+(i>>1)+r.range(-.37,.37))/18.25,e=i%2?1:-1;
      const hang=r.range(.07,.52),d=r.range(.054,.128),a=r.range(0,tau),l=r.range(.125,.215);
      const p=base(e,t),q=bedPoint(p[0],p[2],a,d,p[1]+.042);
      petiole(m,p,q,.004,linear(f.stem));
      m.lobed(q,a,l,f.outline,hang,linear(f.leaf[i%3]));
    }
  },
  gourd(m,r,x,z){
    const f=species.gourd,stem=linear(f.stem);
    for(let i=0;i<13;i++){
      const a=i*2.4,d=.06+.29*Math.sqrt(i/13),h=r.range(.092,.195),l=r.range(.14,.197);
      const q=bedPoint(x,z,a,d,h);
      petiole(m,[x,-.026,z],q,.005,stem);
      m.lobed(q,a,l,f.outline,.1+.18*Math.cos(3*a),linear(f.leaf[i%3]));
    }
    // Sink the lowest rib into even the tapering end of the bed.
    const neck=[x+.045,.057,z+.16];
    petiole(m,[x,-.026,z],neck,.008,stem);
    calabash(m,neck,.75);
  },
};

// Ficus carica study. No placements inferred from the mixed plane batches.
// The same forks and shoot tips define both levels. LOD must never consume
// a different sequence of draws or the crown will jump during a transition.
export function figTree(seed='court fig',far=false){
  const m=builder(),rng=new RNG(seed),f=species.fig,wood=linear(f.bark),shoot=linear(f.shoot);
  const silhouette=[0,2,6,8,11,14,16,20].map(i=>f.outline[i]);
  const along=(p,a,r,h)=>[p[0]+r*Math.cos(a),p[1]+h,p[2]+r*Math.sin(a)];
  const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
  // Rings in a common horizontal plane share their seams at each elbow.
  function limb(p,q,r,s,n){
    const k=m.vertex(...p,[0,-1,0],wood,.58),cap=m.vertex(...q,[0,1,0],wood,1.05);
    for(let j=0;j<n;j++){
      const a=tau*j/n,u=Math.cos(a),v=Math.sin(a),gain=.84+.13*Math.cos(a*3+.3);
      const normal=[u,((p[0]-q[0])*u+(p[2]-q[2])*v+r-s)/(q[1]-p[1]),v];
      m.vertex(...along(p,a,r,0),normal,wood,gain);
      m.vertex(...along(q,a,s,0),normal,wood,gain*1.1);
      const l=k+2+j*2,b=k+2+((j+1)%n)*2;
      m.index.push(k,l,b,l,l+1,b,b,l+1,b+1,cap,b+1,l+1);
    }
  }
  const fork=[.08,.79,-.09],n=far?5:10;
  limb([0,0,0],[-.05,.31,-.01],.25,.156,n);
  limb([-.05,.31,-.01],fork,.156,.127,n);
  for(let i=0;i<6;i++){
    const a=2.4*i+rng.range(-.28,.28),reach=i===0?.34:rng.range(.87,1.48);
    const bend=along(fork,a-.22,reach*.54,rng.range(.4,.7));
    const end=along(bend,a+.19,reach*.46,i===0?1.35:rng.range(.34,.89));
    limb(fork,bend,.093,.067,n);
    limb(bend,end,.067,.045,n);
    for(let j=0;j<5;j++){
      const b=a+j*2.4,base=mix(bend,end,.45+.1375*j);
      const tip=along(base,b,rng.range(.36,.85),rng.range(.24,.74));
      limb(base,tip,.039,.02,far?3:5);
      for(let h=0;h<5;h++){
        const c=b+h*2.4,twig=along(mix(base,tip,.56+.11*h),c,rng.range(.18,.44),rng.range(.13,.42));
        const origin=mix(base,tip,.56+.11*h);
        m.stem(origin,twig,far?.019:.013,wood,.48);
        for(let k=0;k<7;k++){
          const angle=c+k*2.4+rng.range(-.4,.4),p=mix(origin,twig,.28+.12*k);
          const q=along(p,angle,.066,.04),size=rng.range(.16,.225),hang=rng.range(-.43,.71);
          const pigment=linear(f.leaf[rng.int(0,3)+(k===6?1:0)]);
          if(far){
            if(k===1||k===5)m.lobed(p,angle,size*1.86,silhouette,hang,pigment,.99);
          }else{
            m.stem(p,q,.003,shoot);
            m.lobed(q,angle,size,f.outline,hang,pigment,.87+.04*k);
            if(k===2&&(i+j+h)%3===0){
              const fruit=linear((i+h)%2?f.unripe:f.fruit);
              const neck=along(p,angle,.022,-.025);
              m.stem(p,neck,.006,shoot);
              m.head(along(neck,angle,0,-.027),.028,.038,fruit);
            }
          }
        }
      }
    }
  }
  return m.finish('Ficus carica · '+(far?'far':'near'));
}
