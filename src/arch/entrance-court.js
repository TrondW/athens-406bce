// The entrance court of the Acropolis as Stevens measured it (Hesperia 5,
// 1936, pp. 443-520, fig. 66): a grooved way in the living rock, the early
// retaining wall behind the Promachos, the terrace of Artemis Brauronia with
// its rock-cut steps, and the broad steps before the Parthenon. Positions come
// from src/data/summit-survey.js. Heights above the rock are reconstructions.
import {MeshBuilder,box,fbm3,vnoise3} from './geom.js';
import {mulberry32} from '../core/rng.js';
import {mitres} from '../city/peripatos-route.js';
import {brauronTerrace,gatePath,groovesEnd,summitWay,terraceWall,westCourt} from '../data/summit-survey.js';

const tone=(v,warm=1)=>[v,v*(.945-.02*(warm-1)),v*(.885-.06*(warm-1)),1];
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// A block between two plan points, `v0` to `v1` to the right of the line, with
// a narrow chamfer round its front so that each course catches the light.
function block(m,a,b,s0,s1,v0,v1,y0,y1,c,chamfer=.012){
  const l=length(a,b),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1],u[0]];
  const p=(s,v,y)=>[a[0]+u[0]*s+n[0]*v,y,a[1]+u[1]*s+n[1]*v];
  const e=Math.min(chamfer,(y1-y0)/3,(s1-s0)/3),dark=c.map((t,i)=>i<3?t*.93:t);
  const f0=v0,w=v0+e;
  // Front, chamfers, top, back and ends. `v0` is the outer face.
  m.quadP(p(s1-e,f0,y0+e),p(s0+e,f0,y0+e),p(s0+e,f0,y1-e),p(s1-e,f0,y1-e),c);
  m.quadP(p(s1-e,f0,y1-e),p(s0+e,f0,y1-e),p(s0,w,y1),p(s1,w,y1),c);
  m.quadP(p(s1,w,y0),p(s0,w,y0),p(s0+e,f0,y0+e),p(s1-e,f0,y0+e),dark);
  m.quadP(p(s1,w,y0),p(s1-e,f0,y0+e),p(s1-e,f0,y1-e),p(s1,w,y1),dark);
  m.quadP(p(s0+e,f0,y0+e),p(s0,w,y0),p(s0,w,y1),p(s0+e,f0,y1-e),dark);
  m.quadP(p(s1,w,y1),p(s0,w,y1),p(s0,v1,y1),p(s1,v1,y1),c);
  m.quadP(p(s0,v1,y0),p(s1,v1,y0),p(s1,v1,y1),p(s0,v1,y1),dark);
  m.quadP(p(s1,v1,y0),p(s1,w,y0),p(s1,w,y1),p(s1,v1,y1),dark);
  m.quadP(p(s0,w,y0),p(s0,v1,y0),p(s0,v1,y1),p(s0,w,y1),dark);
}

// The way. A band of rock worn smooth by feet, its edges sinking under the
// ground at an uneven line. Grooves lie 6 to 14 cm apart across the slope.
export const wayHalf=2.9;
function rockBand(m,line,ground,{from=0,to=Infinity,half=wayHalf,lift=.045,grooved,seed}){
  const random=mulberry32(seed),mid=mitres(line,0),run=[0];
  for(let i=1;i<line.length;i++)run.push(run[i-1]+length(line[i-1],line[i]));
  const total=Math.min(to,run.at(-1)),columns=[-1.3,-1.06,-.8,-.55,-.28,0,.28,.55,.8,1.06,1.3];
  const stations=[];
  for(let s=from;s<total;){
    const [x]=pointAt(s);
    if(grooved(x)){
      const w=.022+.012*random(),d=.006+.005*random();
      stations.push([s,0],[s+w*.45,d],[s+w*.95,d],[s+w*1.5,0]);
      s+=Math.max(w*1.6,.06+.08*random());
    }else{stations.push([s,0]);s+=.42+.2*random()}
  }
  stations.push([total,0]);
  function pointAt(s){
    let i=1;while(i<run.length-1&&s>run[i])i++;
    const t=(s-run[i-1])/(run[i]-run[i-1]),a=mid[i-1],b=mid[i];
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];
  }
  let previous;
  for(const [s,cut] of stations){
    const [x,z,nx,nz]=pointAt(s),row=[];
    const end=Math.min(1,(s-from)/.5,(total-s)/.5);
    for(const k of columns){
      const side=Math.sign(k),edge=Math.abs(k)>1?1.9*(fbm3(s*.23,side*3,seed)-.5)+.6*(vnoise3(s*1.1,side*7,1)-.5):0;
      const v=k*half+side*edge,u=x+nx*v,w=z+nz*v;
      const outer=Math.abs(k)>1.2,worn=1-Math.min(1,Math.abs(k));
      // The mason's strokes stop and start. Each groove runs only part way.
      const run=Math.abs(k)<1&&vnoise3(Math.round(s*9)*.61,k*4.3,seed)>.36,sink=run?cut*(.6+.8*vnoise3(s*7,k*5,3)):0;
      const y=ground(u,w)+(outer||end<.02?-.16:Math.abs(k)>1?lift*.35:lift-.022*worn+.03*(fbm3(u*.55,w*.55,2)-.5))-sink;
      const v0=.63+.17*(fbm3(u*.31,w*.31,5)-.5)+.12*(vnoise3(u*2.3,w*2.3,3)-.5)+.09*worn;
      row.push([[u,y,w],tone(v0*(sink?.92:1)*1.08,.95)]);
    }
    if(previous)for(let i=1;i<row.length;i++){
      const [a,c]=previous[i-1],[b]=previous[i],[d]=row[i],[e]=row[i-1];
      // Counter-clockwise from above for either direction of travel.
      m.quadP(a,e,d,b,cut?row[i][1]:c);
    }
    previous=row;
  }
}
export function rockWay(ground){
  const m=new MeshBuilder();
  rockBand(m,summitWay,ground,{grooved:x=>x<groovesEnd,seed:36});
  rockBand(m,gatePath,ground,{grooved:()=>true,half:1.9,lift:.06,seed:37});
  return upright(m.geometry());
}
// Faces of a surface that is walked on must look up.
function upright(g){
  const {normal}=g.attributes,ids=g.index.array;
  for(let i=0;i<ids.length;i+=3)if(normal.getY(ids[i])<0)[ids[i+1],ids[i+2]]=[ids[i+2],ids[i+1]];
  for(let i=0;i<normal.count;i++)if(normal.getY(i)<0)normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i));
  return g;
}

// A rough wall of the early citadel: big hard limestone blocks, barely
// trimmed, with small stones in the gaps, and a rubble backing behind.
export function earlyWall(ground){
  const m=new MeshBuilder(),random=mulberry32(1936),{line,thick,top}=terraceWall;
  // Drawn from the far end, so the outer face lies to the left of travel.
  const face=mitres(line,0);
  for(let i=1;i<face.length;i++){
    const a=face[i-1],b=face[i],l=length(a,b),inner=side(a,b,line);
    const P=(s,v,y)=>{const t=s/l,q=lerp(a,b,t),n=[a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];return [q[0]+n[0]*v*inner,y,q[1]+n[1]*v*inner]};
    const low=s=>ground(...lerp(a,b,s/l));
    // Core, set back behind the faces.
    const steps=Math.ceil(l/2.2);
    for(let k=0;k<steps;k++){
      const s0=l*k/steps,s1=l*(k+1)/steps,y0=Math.min(low(s0),low(s1))-1.2,c=tone(.40);
      quad(m,[P(s0,.3,y0),P(s1,.3,y0),P(s1,.3,top-.2),P(s0,.3,top-.2)],c,false,P((s0+s1)/2,thick/2,top-2));
      quad(m,[P(s0,thick-.2,y0),P(s1,thick-.2,y0),P(s1,thick-.2,top-.2),P(s0,thick-.2,top-.2)],c,false,P((s0+s1)/2,thick/2,top-2));
      quad(m,[P(s0,.3,top-.2),P(s1,.3,top-.2),P(s1,thick-.2,top-.2),P(s0,thick-.2,top-.2)],c,true);
    }
    const base=Math.min(...Array.from({length:9},(_,k)=>low(l*k/8)))-.7;
    let row=0;
    for(let y=base;y<top-.12;row++){
      const last=y+1.25>top,h=last?top-y:.74+.5*random();
      for(let s=row%2?-.4:0;s<l-.1;){
        const w=1.05+1.7*random()**1.4,s0=Math.max(0,s),s1=s+w>l-.55?l:s+w,mid=(s0+s1)/2;
        // Beds wander with the stones, except at the foot and the top.
        const wave=(s,r)=>r===0?0:.34*(vnoise3((a[0]+b[0]+s)*.55,r*3.7,(a[1]+b[1])*.1)-.5);
        const lowBed=s=>wave(s,row),topBed=s=>last?0:wave(s,row+1);
        const stone=(v0,out,y,h,lowBed,topBed)=>{
          if(y+h<low(mid)-.9)return;
          const c=tone(.50+.32*random(),.8+.7*random()),b=.05+.05*random(),g=.02;
          // Six-point outline with a bulging face, so that no two joints match.
          const j=()=>(random()-.5)*.22;
          const o=[[s0+g,y+g+lowBed(s0)],[s1-g,y+g+lowBed(s1)],[s1-g+j()*.5,y+h/2],[s1-g,y+h-g+topBed(s1)],[s0+g,y+h-g+topBed(s0)],[s0+g+j()*.5,y+h/2]]
            .map(([s,q])=>[Math.min(l,Math.max(0,s)),last?Math.min(top,q):q]);
          const swell=out*(.08+.2*random()),cs=mid+j(),cy=y+h/2+j();
          const ring=o.map(([s,q])=>P(s,v0,q)),front=o.map(([s,q])=>P(cs+(s-cs)*.74,v0+swell,cy+(q-cy)*.74));
          const back=o.map(([s,q])=>P(s,v0-out*.5,q)),hub=P(cs,v0+swell*1.15,cy);
          for(let k=0;k<6;k++){
            const n=(k+1)%6;
            quad(m,[ring[k],ring[n],front[n],front[k]],c.map((t,q)=>q<3?t*(.86+.1*random()):t),false,hub,true);
            tri(m,[front[k],front[n],hub],c,P(cs,v0-out,cy));
            quad(m,[back[k],back[n],ring[n],ring[k]],c.map((t,q)=>q<3?t*.7:t),false,P(cs,v0-out*.25,cy),true);
          }
        };
        for(const [v,o] of [[.12,-1],[thick-.12,1]]){
          // Here and there two flat stones make up the height of one.
          if(random()<.24&&h>.6){
            const k=h*(.36+.28*random()),tilt=.16*(random()-.5),bed=s=>tilt*(s-mid);
            stone(v,o,y,k,lowBed,bed);stone(v,o,y+k,h-k,bed,topBed);
          }else stone(v,o,y,h,lowBed,topBed);
        }
        if(last){
          const c=tone(.60+.16*random()),t=top+.05*random();
          quad(m,[P(s0+.01,.1,t),P(s1-.01,.1,t),P(s1-.01,thick-.1,t),P(s0+.01,thick-.1,t)],c,true);
          quad(m,[P(s0+.01,.1,t-.16),P(s1-.01,.1,t-.16),P(s1-.01,.1,t),P(s0+.01,.1,t)],c,false,P(mid,thick/2,t));
        }
        s=s1+(s1===l?1:0);
      }
      y+=h;
    }
    // Packed rubble closes the strip between the wall and the fill.
    strip(m,P,l,ground,thick-.15,3.1,terraceWall.fill+.05,random,.2);
  }
  return m.geometry();
}
// Sign that points the mitre normal into the retained ground.
function side(a,b,line){
  const cx=line.reduce((s,p)=>s+p[0],0)/line.length+12,cz=line.reduce((s,p)=>s+p[1],0)/line.length;
  return (cx-a[0])*a[2]+(cz-a[1])*a[3]>0?1:-1;
}
function quad(m,q,c,up=false,away=null){
  const ux=q[1][0]-q[0][0],uy=q[1][1]-q[0][1],uz=q[1][2]-q[0][2],wx=q[3][0]-q[0][0],wy=q[3][1]-q[0][1],wz=q[3][2]-q[0][2];
  const n=[uy*wz-uz*wy,uz*wx-ux*wz,ux*wy-uy*wx];
  let ok=true;
  if(up)ok=n[1]>0;
  else if(away){const p=q[0].map((t,i)=>(t+q[1][i]+q[2][i]+q[3][i])/4);ok=n.reduce((s,t,i)=>s+t*(p[i]-away[i]),0)>0}
  m.quadP(...(ok?q:[...q].reverse()),c);
}
function tri(m,[a,b,d],c,away){
  const u=b.map((t,i)=>t-a[i]),w=d.map((t,i)=>t-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const ok=n.reduce((s,t,i)=>s+t*(a[i]-away[i]),0)>0;
  m.triP(...(ok?[a,b,d]:[a,d,b]),c);
}
function strip(m,P,l,ground,v0,v1,level,random,light=0){
  const n=Math.ceil(l/1.1),rows=4;
  for(let k=0;k<n;k++)for(let r=0;r<rows;r++){
    const at=(i,j)=>{const p=P(l*i/n,v0+(v1-v0)*j/rows,level);p[1]+=j===rows?-.14:.05*(vnoise3(p[0]*1.3,p[2]*1.3,4)-.5);return p};
    quad(m,[at(k,r),at(k+1,r),at(k+1,r+1),at(k,r+1)],tone(.50+light+.13*random(),1.1+light*2),true);
  }
}

// Squared courses round the terrace of Artemis Brauronia, with a low parapet
// and one opening for the steps. Coursed poros of the later fifth century.
export const brauronStair={w:3.6,rise:.21,tread:.36};
export function brauronWall(ground){
  const m=new MeshBuilder(),random=mulberry32(430),{line,level,stair}=brauronTerrace,top=level+.95,t=.62;
  const face=mitres(line,0);
  for(let i=1;i<face.length;i++){
    const a=face[i-1],b=face[i],l=length(a,b);
    const S=((stair[0]-a[0])*(b[0]-a[0])+(stair[1]-a[1])*(b[1]-a[1]))/l,open=i===1?[S-brauronStair.w/2,S+brauronStair.w/2]:null;
    const base=Math.min(...Array.from({length:9},(_,k)=>ground(...lerp(a,b,k/8))))-.6,spans=(open?[[0,open[0]],[open[1],l]]:[[0,l]]).filter(([from,to])=>to-from>.1);
    const inner=side(a,b,brauronTerrace.outline);
    const put=(s0,s1,v0,v1,y0,y1,c)=>{
      // `block` faces right of the line. Run it backwards where the drop lies left.
      if(inner>0)block(m,a,b,s0,s1,v0,v1,y0,y1,c);
      else block(m,b,a,l-s1,l-s0,v0,v1,y0,y1,c);
    };
    for(const [from,to] of spans){
      let row=0;
      for(let y=base;y<top-.16;y+=.47,row++){
        const h=Math.min(.47,top-.16-y),n=Math.max(1,Math.round((to-from)/1.24));
        for(let k=0;k<=n;k++){
          const w=(to-from)/n,s0=Math.max(from,from+w*(k-(row%2?.5:0))),s1=Math.min(to,from+w*(k+1-(row%2?.5:0)));
          if(s1-s0>.08)put(s0+.003,s1-.003,0,t,y,y+h-.004,tone(.72+.15*random(),1.5));
        }
      }
      const n=Math.max(1,Math.round((to-from)/1.55));
      for(let k=0;k<n;k++)put(from+(to-from)*k/n+.003,from+(to-from)*(k+1)/n-.003,-.07,t+.07,top-.16,top,tone(.84+.08*random(),1.2));
    }
    const P=(s,v,y)=>{const q=lerp(a,b,s/l),n=[a[2]+(b[2]-a[2])*s/l,a[3]+(b[3]-a[3])*s/l];return [q[0]+n[0]*v*inner,y,q[1]+n[1]*v*inner]};
    strip(m,P,l,ground,t-.05,4.4,level+.045,random);
  }
  return m.geometry();
}

// Steps cut in the rock: worn, not quite regular, and one with the ground.
export function brauronSteps(ground){
  const m=new MeshBuilder(),random=mulberry32(459),{line,level,stair}=brauronTerrace,{w,rise,tread}=brauronStair;
  const [a,b]=line,l=length(a,b),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];
  let n=[-u[1],u[0]];if(n[1]>0)n=n.map(v=>-v);
  // `v` runs out from the wall towards the way.
  const p=(s,v,y)=>[stair[0]+u[0]*s+n[0]*v,y,stair[1]+u[1]*s+n[1]*v];
  const count=Math.max(3,Math.ceil((level+.05-ground(stair[0]+n[0]*2.6,stair[1]+n[1]*2.6))/rise));
  for(let k=0;k<count;k++){
    const y=level+.05-k*rise,v0=k===0?-1.4:.05+(k-1)*tread,v1=.05+k*tread,cells=6;
    for(let i=0;i<cells;i++){
      const s=j=>-w/2+w*j/cells,dip=j=>-.035*Math.exp(-(((j/cells-.5)/.24)**2))+.012*(vnoise3(j*1.7,k*3,2)-.5);
      const e=j=>v1+.03*(vnoise3(j*1.3,k*2.1,6)-.5),c=tone(.62+.14*random());
      m.quadP(p(s(i),e(i),y+dip(i)),p(s(i),v0,y+dip(i)*.4),p(s(i+1),v0,y+dip(i+1)*.4),p(s(i+1),e(i+1),y+dip(i+1)),c);
      quad(m,[p(s(i),e(i),y-rise-.3),p(s(i+1),e(i+1),y-rise-.3),p(s(i+1),e(i+1),y+dip(i+1)),p(s(i),e(i),y+dip(i))],c.map((t,q)=>q<3?t*.8:t),false,p(0,-3,y));
    }
  }
  // The flight was left standing out of the rock, so its flanks slope away in
  // rough shelves and never drop sheer.
  const end=.05+(count-1)*tread,nv=16,nu=4;
  for(const sg of [-1,1]){
    const at=(i,j)=>{
      const v=-.05+(end+.35)*i/nv,t=j/nu,reach=.95+.8*vnoise3(v*1.3,sg*3,7),s=sg*(w/2-.02+reach*t);
      const q=p(s,v,0),low=ground(q[0],q[2])-.14,high=level+.02-Math.max(0,v)/tread*rise-.10;
      const y=high+(low-high)*t**.8;
      q[1]=j===nu?low:Math.max(low,y+(j?.34*(vnoise3(v*2.1,s*2.6,5)-.5):0));
      return q;
    };
    for(let i=0;i<nv;i++)for(let j=0;j<nu;j++)quad(m,[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],tone(.56+.16*random(),1),true);
  }
  return upright2(m.geometry());
}
// Turn only the level treads, and leave the risers alone.
function upright2(g){
  const {normal}=g.attributes,ids=g.index.array,done=new Set();
  for(let i=0;i<ids.length;i+=3){
    if(normal.getY(ids[i])>-.8)continue;
    [ids[i+1],ids[i+2]]=[ids[i+2],ids[i+1]];
    for(let k=0;k<3;k++)done.add(ids[i+k]);
  }
  for(const i of done)normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i));
  return g;
}

// The steps before the Parthenon: the lower ones cut in the rock, the seven
// uppermost laid in poros. They rise in the middle by a few centimetres, like
// the steps of the temple (Stevens, p. 472).
export function templeSteps(){
  const rock=new MeshBuilder(),poros=new MeshBuilder(),random=mulberry32(472);
  const {foot:[a,b],head:[c,d],level,top,risers}=westCourt,l=length(a,b),cells=22;
  const along=t=>[lerp(a,b,t),lerp(c,d,t)],crown=t=>.09*(1-(2*t-1)**2);
  const point=(t,r,y)=>{const [p,q]=along(t),k=r/risers;return [...lerp(p,q,k)].reduce((o,v,i)=>(o[i*2]=v,o),[0,y,0])};
  const rise=(top+.05-level)/risers,centre=point(.5,risers+20,top);
  for(let k=1;k<=risers;k++){
    const laid=k>risers-7,m=laid?poros:rock,y=level+k*rise,last=k===risers;
    const n=laid?cells:cells*2;
    for(let i=0;i<n;i++){
      const shift=laid&&k%2?.5:0,t0=Math.max(0,(i-shift)/n),t1=Math.min(1,(i+1-shift)/n+(i===n-1&&shift?shift/n:0));
      const g=laid?.0035/l:0,s=t0+g,e=t1-g,r1=last?k+4.4:k+.16;
      const wear=(t,r)=>laid?0:-.02*vnoise3(t*l*.9,k,r);
      const c=laid?tone(.76+.13*random(),1.45):tone(.58+.12*random()+.1*(vnoise3(s*l*.5,k,1)-.5));
      const h=t=>y+crown(t)+wear(t,1);
      m.quadP(point(s,k-1,h(s)),point(e,k-1,h(e)),point(e,r1,h(e)),point(s,r1,h(s)),c);
      quad(m,[point(s,k-1,h(s)-rise-.42),point(e,k-1,h(e)-rise-.42),point(e,k-1,h(e)),point(s,k-1,h(s))],c.map((v,q)=>q<3?v*.88:v),false,centre);
    }
    for(const t of [0,1])quad(m,[point(t,k-1,level-1.4),point(t,last?k+4.4:k,level-1.4),point(t,last?k+4.4:k,y),point(t,k-1,y)],tone(laid?.74:.6,laid?1.4:1),false,point(.5,k,y));
  }
  return {rock:upright2(rock.geometry()),poros:upright2(poros.geometry())};
}

// The low wall that holds the temple terrace above the way, north of it.
export const terraceKerb=[[-54.1,-17.7],[-35,-13.4]];
export function kerbWall(ground){
  const m=new MeshBuilder(),random=mulberry32(18),[a,b]=terraceKerb,l=length(a,b),top=westCourt.top+.10,n=13;
  const base=ground(...lerp(a,b,.05))-1.4;
  for(let y=base,row=0;y<top-.02;y+=.46,row++){
    const h=Math.min(.46,top-y),last=y+.46>=top-.02;
    for(let k=0;k<=n;k++){
      const s0=Math.max(0,l*(k-(row%2?.5:0))/n),s1=Math.min(l,l*(k+1-(row%2?.5:0))/n);
      if(s1-s0>.1)block(m,a,b,s0+.003,s1-.003,last?-.04:0,.66,y,y+h-.004,tone((last?.84:.74)+.12*random(),1.4));
    }
  }
  const P=(s,v,y)=>{const q=lerp(a,b,s/l),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];return [q[0]-u[1]*v,y,q[1]+u[0]*v]};
  strip(m,P,l,ground,.6,4.4,westCourt.top+.045,random);
  return m.geometry();
}

// The west court is shut off from the way on both sides of its gateway. The
// gate has cuttings beside it for walls about 0.80 m wide (Stevens pp. 475-477),
// the north one 1.88 m high on average (p. 480). How far they ran is conjecture.
export const courtFlanks=[[[-87.1,-13.4],[-80,-12.9]],[[-71.95,-11.1],[-61,-15.2]]];
export function flankWalls(ground){
  const m=new MeshBuilder(),random=mulberry32(475);
  for(const [a,b] of courtFlanks){
    const l=length(a,b),lows=Array.from({length:7},(_,k)=>ground(...lerp(a,b,k/6))),base=Math.min(...lows)-.5,top=Math.max(...lows)+1.88;
    const n=Math.round(l/1.2);
    for(let y=base,row=0;y<top-.2;y+=.46,row++){
      const h=Math.min(.46,top-.18-y);if(h<.05)break;
      for(let k=0;k<=n;k++){
        const s0=Math.max(0,l*(k-(row%2?.5:0))/n),s1=Math.min(l,l*(k+1-(row%2?.5:0))/n);
        if(s1-s0<.1)continue;
        const c=tone(.73+.14*random(),1.45);
        block(m,a,b,s0+.003,s1-.003,-.40,0,y,y+h-.004,c);block(m,b,a,l-s1+.003,l-s0-.003,-.40,0,y,y+h-.004,c);
      }
    }
    for(let k=0;k<n;k++)for(const [p,q] of [[a,b],[b,a]])block(m,p,q,l*k/n+.003,l*(k+1)/n-.003,-.47,0,top-.18,top,tone(.84+.08*random(),1.25));
  }
  return m.geometry();
}

// Persian arms on the three posts before the Promachos: a scale corselet, a
// tall wicker shield and a pointed helmet. What hung there is conjecture.
export function trophy(){
  const wood=new MeshBuilder(),bronze=new MeshBuilder(),wicker=new MeshBuilder(),cloth=new MeshBuilder();
  box(wood,[-.23,-.35,-.23],[.23,.10,.23],.02);
  box(wood,[-.11,.10,-.11],[.11,2.62,.11],.025);
  const lathe=(m,rows,cx,cz,seg=24,wave=0)=>{
    for(let i=1;i<rows.length;i++)for(let k=0;k<seg;k++){
      const at=([r,y,d=1,f=0],j)=>{const t=j/seg*Math.PI*2,q=r*(1+wave*f*Math.sin(t*9+.6*Math.sin(t*2)));return [cx+q*Math.sin(t),y,cz+q*d*Math.cos(t)]};
      quad(m,[at(rows[i-1],k),at(rows[i-1],k+1),at(rows[i],k+1),at(rows[i],k)],[1,1,1,1],false,[cx,(rows[i][1]+rows[i-1][1])/2-.01,cz]);
    }
  };
  // The tunic hangs in folds from under the corselet, with a hem.
  lathe(cloth,[[.44,.86,.78,1],[.445,.92,.78,1],[.40,1.12,.76,.85],[.36,1.34,.74,.6],[.32,1.56,.72,.2]],0,0,72,.09);
  // Rows of bronze scales lap downwards over the corselet.
  const scales=[];
  for(let k=0;k<=15;k++){const t=k/15,r=.325+.03*Math.sin(t*Math.PI)+.055*t;scales.push([r+.013,1.46+.86*t,.70],[r,1.466+.86*t,.70])}
  lathe(bronze,[...scales,[.25,2.40,.74],[.15,2.45,.9],[.12,2.47,.9]],0,0,32);
  // Short sleeves droop from the shoulders, empty.
  for(const x of [-1,1]){
    lathe(cloth,[[.105,1.66,1,1],[.12,1.80,1,.7],[.125,2.0,1,.4],[.12,2.16,1,0]],x*.44,.01,36,.10);
    lathe(bronze,[[.135,2.10],[.145,2.20],[.13,2.32],[.08,2.39],[.01,2.41]],x*.42,0,18);
  }
  // The pointed helmet with its rim, lowered onto the head of the post.
  lathe(bronze,[[.150,2.55],[.158,2.57],[.150,2.61],[.138,2.74],[.105,2.88],[.055,3.02],[.018,3.10],[.004,3.17]],0,0,28);
  // A shield of osiers threaded through hide, leaning on the foot of the post.
  for(let k=0;k<17;k++){
    const x=-.32+.04*k,z=.50-.05*Math.cos((k-8)*.18);
    box(wicker,[x-.018,.10,z-.014],[x+.018,1.20,z+.014],.008);
  }
  for(const y of [.18,.46,.74,1.02])box(wicker,[-.35,y,.462],[.35,y+.055,.52],.01);
  return {wood:wood.geometry(),bronze:bronze.geometry(),wicker:wicker.geometry(),cloth:cloth.geometry()};
}

// Solid walls for the collision world: centre, half sizes and turn.
export function* courtWalls(){
  const wall=(a,b,t,y0,y1,sign=1)=>{
    const l=length(a,b),u=[(b[0]-a[0])/l,(b[1]-a[1])/l];
    return {cx:(a[0]+b[0])/2-u[1]*t/2*sign,cz:(a[1]+b[1])/2+u[0]*t/2*sign,halfW:l/2,halfD:t/2,rotY:-Math.atan2(u[1],u[0]),minY:y0,maxY:y1};
  };
  const T=terraceWall,B=brauronTerrace,w=brauronStair.w/2;
  for(let i=1;i<T.line.length;i++){
    const a=T.line[i-1],b=T.line[i];
    yield {...wall(a,b,T.thick,140,T.top,side([...a,-(b[1]-a[1]),b[0]-a[0]],b,T.line)),tag:'acropolis:terrace-wall'};
  }
  for(let i=1;i<B.line.length;i++){
    const a=B.line[i-1],b=B.line[i],s=side([...a,-(b[1]-a[1]),b[0]-a[0]],b,B.outline),l=length(a,b);
    const gaps=i===1?[[0,length(a,B.stair)-w],[length(a,B.stair)+w,l]]:[[0,l]];
    for(const [p,q] of gaps)yield {...wall(lerp(a,b,p/l),lerp(a,b,q/l),.62,140,B.level+.95,s),tag:'acropolis:brauron-wall'};
  }
  // Drop at the edge of the temple terrace: only the wall itself is solid.
  yield {...wall(...terraceKerb,.66,140,westCourt.top+.10),tag:'acropolis:terrace-kerb'};
  for(const [a,b] of courtFlanks)yield {...wall(a,b,.56,140,149.6),cx:(a[0]+b[0])/2,cz:(a[1]+b[1])/2,tag:'acropolis:court-wall'};
}
