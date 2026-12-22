// Ground levelled for the ways on and round the Acropolis (D22). Builders cut
// the high side and filled the low one before they laid a road, so each way
// here climbs at one steady rate and lies flat from side to side.
import {bearingToRotY} from '../geo/enu.js';
import {brauronTerrace,plateauLevel,rimDistance,terraceWall,westCourt} from '../data/summit-survey.js';

// The summit. A terrace had been cut round the Parthenon alone, and left a rim
// up to four metres high between it and the walls. The whole top is brought
// down to that terrace, with a slight swell that sheds rain and shows rock.
const top={level:150.86,swell:.10,x:[-60,130],z:[-92,92]};
export function levelSummit(data,N,half){
  const step=2*half/(N-1),at=v=>Math.round((v+half)/step);
  for(let j=at(top.z[0]);j<=at(top.z[1]);j++)for(let i=at(top.x[0]);i<=at(top.x[1]);i++){
    const k=j*N+i,over=data[k]-top.level;
    if(over>0)data[k]=top.level+over*top.swell;
  }
}

// The hill of the Hephaisteion. The survey grid lets the hill fall four metres
// under the temple, which left it on a tall plinth above the market. Earth was
// banked unevenly up to the lowest step, with no retaining wall (D. B.
// Thompson, Hesperia 6 (1937), p. 396). She dates the levelling of the hilltop
// to the early third century BCE (p. 398) and describes a steep, rugged hill
// before it. So only the bank at the temple is level here, as our own
// conjecture, and the slopes roll and break. The marble flight is Roman.
const crown={u:12.5,v:[-21,28],below:1.02,slope:.36,round:2};
// Long swells and shorter hummocks, in metres. None at the temple itself.
const rugged=(x,z)=>.62*Math.sin(x*.19+1.7*Math.sin(z*.11))*Math.sin(z*.23+.8)+
  .3*Math.sin(x*.47-z*.31)*Math.sin(z*.52+x*.17);
export function raiseKolonos(level,{enu:[x0,z0],bearingDeg}){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  return (data,N,half)=>{
    const step=2*half/(N-1),at=v=>Math.round((v+half)/step);
    for(let j=at(z0-62);j<=at(z0+62);j++)for(let i=at(x0-62);i<=at(x0+62);i++){
      const p=i*step-half-x0,q=j*step-half-z0,u=p*c-q*s,v=p*s+q*c;
      const d=Math.hypot(Math.max(0,Math.abs(u)-crown.u),Math.max(0,crown.v[0]-v,v-crown.v[1]));
      const k=j*N+i,rest=Math.min(1,d/9),
        y=level-crown.below-crown.slope*d*d/(d+crown.round)+rest*rest*(rugged(p,q)-.25);
      if(y>data[k])data[k]=y;
    }
  };
}

// The rock was drawn to an older, wider outline of the walls. Bring its rim
// under the surveyed face (src/data/summit-survey.js). Within the circuit the
// ground reaches the terrace, and outside it a steep crag drops to the talus.
// The heights of crag and talus are ours: neither plan gives levels.
const climb=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
export function shapeRock(data,N,half){
  const step=2*half/(N-1),at=v=>Math.round((v+half)/step),before=data.slice();
  for(let j=at(-132);j<=at(98);j++)for(let i=at(-176);i<=at(176);i++){
    const x=i*step-half,z=j*step-half,k=j*N+i,{d,run,past,foot}=rimDistance(x,z);
    const open=1-climb(past/7);if(open<=0||d>52||d<-60)continue;
    const level=plateauLevel(x),south=run>=12,east=run>=9&&run<12;
    let y=data[k];
    if(d<=0){
      // The north side has always sunk a little towards its wall.
      const sag=south||east?.3:1.9*(1-climb(-d/16));
      // North of the old temple the rock falls some three metres to the courts
      // of the Pandroseion and the house of the Arrhephoroi.
      const low=climb((-z-54)/9)*climb((x+96)/16)*(1-climb((x+18)/20));
      const crest=level-sag,floor=crest-low*Math.max(0,crest-147);
      y=low>0?floor+Math.max(0,y-floor)*(1-low):Math.max(y,floor);
      if(run===0||run===1)y=Math.max(data[k],level-.6);
    }else{
      // The talus keeps its old height at `far`. From there the ground climbs
      // slowly to the crag, which rises to the sill under the wall.
      const sill=south&&x>-70?8:6,low=level-10-2.7*d,far=south?44:28,crag=south?15:10;
      const e=Math.max(d,1e-3),t=Math.max(1,far/e),u=foot[0]+(x-foot[0])*t,v=foot[1]+(z-foot[1])*t;
      const base=before[at(v)*N+at(u)],top=level-sill;
      const share=d<crag?1-.6*d/crag:.4*(1-climb((d-crag)/(far-crag)));
      const high=base+Math.max(0,top-base)*share,reach=south?[35,44]:[26,34];
      // The seats of the theatre and the shoulder above them keep their level.
      const seats=climb((Math.hypot(x-95,z-108)-46)/9);
      if(seats<1)y=Math.min(y,118.6+1.5*Math.max(0,20-d));
      const w=(1-climb((d-reach[0])/(reach[1]-reach[0])))*seats;
      if(y>high)y+=(high-y)*w;
      y=Math.max(y,low);
    }
    data[k]+=(y-data[k])*open;
  }
}

// The three terraces of the entrance court. The height grid is 2.3 m wide, so
// fill starts behind the retaining walls and never leans through their faces.
const sideOf=(x,z,[a,b],[c,d])=>((x-a)*(d-b)-(z-b)*(c-a))/Math.hypot(c-a,d-b);
function lineDistance(x,z,pts){
  let best=Infinity;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],l=(c-a)**2+(d-b)**2,t=Math.min(1,Math.max(0,((x-a)*(c-a)+(z-b)*(d-b))/l));
    best=Math.min(best,Math.hypot(x-a-t*(c-a),z-b-t*(d-b)));
  }
  return best;
}
function within(x,z,pts){
  let odd=false;
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[c,d]=pts[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
  }
  return odd;
}
export const fillBack=3.4;
export function shapeCourts(data,N,half){
  const step=2*half/(N-1),at=v=>Math.round((v+half)/step);
  const T=terraceWall,B=brauronTerrace,W=westCourt,old=[...T.line,[-40,-58],[-24,-46],[-24,-30]];
  const [f0,f1]=W.foot,[h0]=W.head,run=Math.abs(sideOf(...h0,f0,f1)),north=[h0,[-34,-13.2]];
  for(let j=at(-66);j<=at(32);j++)for(let i=at(-140);i<=at(-18);i++){
    const x=i*step-half,z=j*step-half,k=j*N+i;let y=data[k];
    if(within(x,z,old)&&lineDistance(x,z,T.line)>fillBack)y=Math.max(y,T.fill);
    else if(within(x,z,B.outline)&&lineDistance(x,z,B.line)>fillBack)y=Math.max(y,B.level);
    else{
      const s=Math.abs(sideOf(x,z,f0,f1))*(x>f0[0]+(z-f0[1])*(f1[0]-f0[0])/(f1[1]-f0[1])?1:-1);
      const south=1-climb((z-14)/9),behind=-(sideOf(x,z,...north));
      if(z>-16.6&&s>=0&&x<-33&&south>0&&(s<run+2||Math.abs(behind)>fillBack&&z>-14)){
        // A bed under the steps, clear of the lowest tread, then the terrace.
        const bed=s<run?W.level-.62+(W.top-W.level)*s/run:W.top;
        y+=((s<run+.1?Math.min(bed,W.top-.3):Math.max(y,W.top))-y)*south;
      }else if(s<0&&z>-9.5&&x>-92){
        const edge=lineDistance(x,z,[...W.outline,W.outline[0]]);
        const w=within(x,z,W.outline)?1:1-climb(edge/7);
        y+=(W.level-y)*w*south;
      }
    }
    data[k]=y;
  }
}

// The forecourt at the foot of the great ramp. The Panathenaic Way and the
// ring road used to climb the bare slope beside the ramp and roll down the far
// side. Both now arrive on one level court. Its outline is conjectural.
const angle=258*Math.PI/180,sin=Math.sin(angle),cos=-Math.cos(angle),origin=[-137,-23.8];
// u runs across the ramp, south positive. v runs down it, away from the gate.
export const rampPoint=(u,v)=>[origin[0]+u*cos+v*sin,origin[1]-u*sin+v*cos];
export const forecourt={level:121.4,u:[-20.6,10.4],v:[80.9,91.5]};
export const rampLocal=(x,z)=>[(x-origin[0])*cos-(z-origin[1])*sin,(x-origin[0])*sin+(z-origin[1])*cos];
export const forecourtOutline=(grow=0,from=forecourt.v[0])=>{
  const {u:[a,b],v:[,d]}=forecourt;
  return [[a-grow,from],[b+grow,from],[b+grow,d+grow],[a-grow,d+grow]].map(p=>rampPoint(...p));
};

const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
function levelForecourt(data,N,half,margin,bank){
  const step=2*half/(N-1),{level,u:[a,b],v:[c,d]}=forecourt,r=margin+bank;
  const [x0,z0]=rampPoint((a+b)/2,(c+d)/2),R=30;
  for(let j=Math.floor((z0-R+half)/step);j<=(z0+R+half)/step;j++)for(let i=Math.floor((x0-R+half)/step);i<=(x0+R+half)/step;i++){
    const [u,v]=rampLocal(i*step-half,j*step-half);
    const e=Math.hypot(Math.max(0,a-u,u-b),Math.max(0,c-v,v-d));if(e>r)continue;
    data[j*N+i]+=(level-data[j*N+i])*(1-smooth((e-margin)/bank));
  }
}

// The great ramp (src/arch/western-ramp.js). It leaves the gate gently between
// the wings, then falls evenly to the court. Distances from the gateway, world
// heights of the road. 21.2 m wide, from north masonry to south rock cuttings.
export const rampTop=10.4,rampFoot=84,rampEdges=[-12,9.2];
const rampLine=[[rampTop,143.72],[20.6,142.8],[25,141.9],[rampFoot,forecourt.level+.15]];
export function rampHeight(v){
  let n=1;while(n<rampLine.length-1&&v>rampLine[n][0])n++;
  const [a,p]=rampLine[n-1],[b,q]=rampLine[n];
  return p+(q-p)*Math.min(1,Math.max(0,(v-a)/(b-a)));
}
// Keep the hill under the road. Outside the north wall the ground drops clear
// of the masonry. On the south the rock before the bastion of Nike is cut back,
// so that the bastion stands over the climb.
function clearRamp(data,N,half){
  const step=2*half/(N-1),[x0,z0]=rampPoint(0,55),R=52,[left,right]=rampEdges;
  for(let j=Math.floor((z0-R+half)/step);j<=(z0+R+half)/step;j++)for(let i=Math.floor((x0-R+half)/step);i<=(x0+R+half)/step;i++){
    const [u,v]=rampLocal(i*step-half,j*step-half);
    if(v<21||v>forecourt.v[0]+1.5)continue;
    const out=Math.max(0,left-u,u-right),k=j*N+i;
    if(out>20||u<right+16&&u>right+1&&v<33)continue;
    const road=rampHeight(v)-(v>rampFoot-6?.4+(rampFoot-v)*.12:1.1);
    // Beyond the wall the cut climbs back to the natural slope.
    const side=u<left?road-.5*Math.min(1,out/3)*Math.min(1,(v-21)/6)+Math.max(0,out-5)*.55:road+.35+out*.2+Math.max(0,out-11)*.9;
    const top=out?side+Math.max(0,24-v)*(u<left?.6:0):road;
    data[k]=Math.min(data[k],top);
  }
}

// `levels` gives the height at each point of the line. Where one is missing
// the way climbs evenly between its neighbours. An end without a height meets
// the ground as it finds it, and the work fades in from there.
export function gradeWay(data,N,half,{pts,levels,width,margin=1.8,bank=8,right=[margin,bank],fall=0}){
  const step=2*half/(N-1),n=pts.length-1;
  const ground=(x,z)=>{
    const u=(x+half)/step,v=(z+half)/step,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*N+i;
    return (data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+N]*(1-a)+data[k+N+1]*a)*b;
  };
  const seg=[],at=[0];
  for(let i=1;i<=n;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],l=Math.hypot(c-a,d-b);
    seg.push({a,b,u:(c-a)/l,v:(d-b)/l,l,s:at[i-1]});at.push(at[i-1]+l);
  }
  const L=at[n],free=[levels[0]==null,levels[n]==null];
  const pins=pts.map((p,i)=>[at[i],levels[i]??(i===0||i===n?ground(...p):null)]).filter(p=>p[1]!=null);
  const straight=s=>{
    let i=1;while(i<pins.length-1&&s>pins[i][0])i++;
    const [a,y]=pins[i-1],[b,h]=pins[i];
    return y+(h-y)*Math.min(1,Math.max(0,(s-a)/(b-a)));
  };
  // Ease each change of gradient over about 20 metres.
  const height=s=>{
    const r=Math.min(10,s,L-s);if(r<.1)return straight(s);
    let y=0,t=0;for(let k=-4;k<=4;k++){const w=1+Math.cos(Math.PI*k/5);y+=w*straight(s+r*k/4);t+=w}
    return y/t;
  };
  const reach=width/2+Math.max(margin+bank,right[0]+right[1]),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  const lo=v=>Math.max(1,Math.floor((v-reach+half)/step)),hi=v=>Math.min(N-2,Math.ceil((v+reach+half)/step));
  for(let j=lo(Math.min(...zs));j<=hi(Math.max(...zs));j++)for(let i=lo(Math.min(...xs));i<=hi(Math.max(...xs));i++){
    const x=i*step-half,z=j*step-half;let best=reach*reach,s=-1,side=0;
    for(const g of seg){
      const t=Math.min(g.l,Math.max(0,(x-g.a)*g.u+(z-g.b)*g.v)),e=(x-g.a-g.u*t)**2+(z-g.b-g.v*t)**2;
      if(e<best){best=e;s=g.s+t;side=(z-g.b)*g.u-(x-g.a)*g.v}
    }
    if(s<0)continue;
    // `right` holds back a fill on that side. A cut always gets full width.
    const k=j*N+i,[m,b]=side>0&&data[k]<height(s)?right:[margin,bank],off=Math.sqrt(best)-width/2-m;
    if(off>=b)continue;
    const fade=(free[0]?smooth(s/16):1)*(free[1]?smooth((L-s)/16):1);
    data[k]+=(height(s)-fall*Math.max(-1,Math.min(1,off<0||side<0?Math.sign(side)*Math.sqrt(best)/(width/2):1))*width/2-data[k])*fade*(1-smooth(off/b));
  }
}

// Two footways meet the banks of the wider ways. `areopagusPass` climbs to the
// Panathenaic Way, which is filled for the forecourt, and then runs beside it.
export const areopagusPass=[[-283,27],[-258,-12],[-242,-51],[-232,-89],[-215,-120]];
export const southFoot=[[-215,96],[-175,105]];

// The three arms that meet at the forecourt, then the walk along the south
// foot of the rock, which had climbed five metres over the shoulder above the
// theatre and dropped again.
export const gradeAcropolisWays=(way,ring,walk)=>(data,N,half)=>{
  const F=forecourt.level,find=(pts,x,z)=>pts.findIndex(p=>p[0]===x&&p[1]===z);
  const south=ring.slice(find(ring,-175,105),find(ring,-225,25)+4);
  const north=[ring.at(-3),ring.at(-2),...ring.slice(0,3),[38,-122.5],ring[3],[118,-95.2]];
  levelForecourt(data,N,half,2.6,6.5);
  gradeWay(data,N,half,{pts:south,levels:south.map((_,i)=>i===south.length-1?F:null),width:4.5,bank:7});
  gradeWay(data,N,half,{pts:southFoot,levels:[null,null],width:4.1,margin:1.6,bank:3.4});
  gradeWay(data,N,half,{pts:north,levels:[F,null,null,107.5,111.5,116.3,116.6,null],width:4.5,margin:3.2,bank:7});
  // Reach court level three metres early, so its edge leaves no lip.
  const [a,b,c]=way.slice(-3),l=3/Math.hypot(c[0]-b[0],c[1]-b[1]),near=[c[0]+(b[0]-c[0])*l,c[1]+(b[1]-c[1])*l];
  const arm={pts:[a,b,near,c],levels:[null,null,F,F],width:11,margin:3.8,bank:7};
  const trial=data.slice(),step=2*half/(N-1);gradeWay(trial,N,half,arm);
  const beside=([x,z])=>trial[Math.round((z+half)/step)*N+Math.round((x+half)/step)];
  const pass={pts:areopagusPass,levels:areopagusPass.map((p,i,l)=>i<2||i===l.length-1?null:beside(p)-(i===2?.4:0)),width:2.7,margin:2.4,bank:5};
  gradeWay(data,N,half,arm);
  gradeWay(data,N,half,pass);
  // The flight south of the ramp, below the bastion of Nike.
  gradeWay(data,N,half,{pts:[[-216,21],[-194,9]],levels:[118,125.7],width:7,margin:.4,bank:3.5});
  levelForecourt(data,N,half,1.2,2.8);
  clearRamp(data,N,half);
  // A parapet wall holds the downhill side, so the fill stops short there.
  gradeWay(data,N,half,{pts:walk.slice(4,14),width:5.2,bank:5,right:[.2,2.4],fall:.067,
    levels:[null,null,108.9,null,109,null,107.4,104.08,99.75,null]});
};

// Nothing grows on the paving of the forecourt or in the tread of the walk.
export function onAcropolisWalk(x,z,walk){
  if(x<-235||x>220||z<-30||z>90)return false;
  const {u:[a,b],v:[c,d]}=forecourt,[u,v]=rampLocal(x,z);
  if(u>a-.4&&u<b+.4&&v>c-2&&v<d+.4)return true;
  for(let i=1;i<walk.length;i++){
    const [p,q]=walk[i-1],[r,s]=walk[i],l=(r-p)**2+(s-q)**2;
    const t=Math.min(1,Math.max(0,((x-p)*(r-p)+(z-q)*(s-q))/l));
    if(Math.hypot(x-p-t*(r-p),z-q-t*(s-q))<2.7)return true;
  }
  return false;
}

// The terrace of the Tholos, cut into the hill on the west and filled on the
// east (Thompson 1940, pp. 48-50). The kitchen lay some 0.6 m lower (p. 73).
// The forecourt of the newer council house and the flight that climbed to it from
// the east (Agora XIV, p. 32; line of the steps after Hesperia Suppl. 4, fig. 62).
export const councilCourt={origin:[-420.2,-396.4],yaw:-.175,level:58.45,run:1.35,length:7.75};
export const tholosTerrace={level:58.05,kitchen:57.54};
export function terraceTholos({enu:[x0,z0],bearingDeg}){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const {origin:court0,yaw,level:forecourtLevel}=councilCourt,fc=Math.cos(yaw),fs=Math.sin(yaw);
  return (data,N,half)=>{
    const step=2*half/(N-1),at=v=>Math.round((v+half)/step);
    const old=data.slice();
    for(let j=at(z0-28);j<=at(z0+24);j++)for(let i=at(x0-24);i<=at(x0+24);i++){
      const p=i*step-half-x0,q=j*step-half-z0,x=p*c-q*s,z=p*s+q*c,k=j*N+i;
      const ring=Math.hypot(x,z)-11.4,court=Math.hypot(Math.max(0,7.4-x,x-15.6),Math.max(0,-2.5-z,z-7.2));
      const near=1-climb(Math.max(0,ring)/4.5),low=1-climb(court/2.6);
      let y=old[k]+(tholosTerrace.level-old[k])*near;
      // It runs on under the clay floor, so no soil shows in the kitchen.
      y+=(tholosTerrace.kitchen-y)*low;
      // The forecourt of the newer council house, filled to the head of its steps.
      const u=p+x0-court0[0],v=q+z0-court0[1],east=u*fc-v*fs,south=u*fs+v*fc;
      const fill=(1-climb((east+3.4)/2.2))*climb((east+19)/3)*(1-climb((south-5.2)/2.8))*climb((south+3)/2);
      y+=Math.max(0,forecourtLevel-y)*fill;
      data[k]=y;
    }
  };
}
