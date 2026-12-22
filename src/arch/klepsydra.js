// Masonry, timber and water of the Klepsydra and the Paved Court, about 460 BCE.
// Parsons, Hesperia 12 (1943), pp. 208-228, figs. 29-36.
// Recorded: the draw basin with its inlets, sockets for two pairs of cross-beams
// and for a rail, the platform and stair, walls of poros in courses of 0.40 m,
// three setbacks, four orthostates with a triangular coping, square post sockets,
// the paved court with its two lowest steps, and faces left rough because the
// work was never finished. Restored by Parsons: seven steps, the parapets round
// the court. OURS: the pulleys and ropes, the rail's uprights, single joints,
// the opening in the west wall, water jars, all the rock above.
// Left out as later: the marble parapet and well beam, the wall across the court,
// the Roman well house with its stair to the citadel, the fortification.
import {BufferAttribute,BufferGeometry,Group,Mesh,ShapeUtils,Vector2} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder,lathe,quadOut,triOut} from './geom.js';
import {stoneGeometry} from './civic-stone.js';
import {caveRoof,klepsydraRock} from './klepsydra-rock.js';
import {mulberry32} from '../core/rng.js';
import {court,heights,house,level,origin,riser,spring,turnSpring,world} from './klepsydra-plan.js';

const base=heights.platform,G=level-base,F=heights.court-base,B=heights.basin-base,W=heights.water-base;
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

function clip(poly,region){
  const area=region.reduce((t,[x,y],i)=>{const [u,v]=region[(i+1)%region.length];return t+x*v-u*y},0);
  const ring=area>0?region:region.toReversed();let out=poly;
  for(let i=0;i<ring.length&&out.length;i++){
    const [a,b]=[ring[i],ring[(i+1)%ring.length]],d=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),next=[];
    out.forEach((p,j)=>{const q=out[(j+1)%out.length],u=d(p),v=d(q);
      if(u>=0)next.push(p);if(u>=0!==v>=0)next.push(lerp(p,q,u/(u-v)))});
    out=next;
  }
  return out.filter((p,i)=>span(p,out[(i+1)%out.length])>.006);
}
const areaOf=p=>Math.abs(ShapeUtils.area(p.map(q=>new Vector2(...q))));

// A flat convex stone. Its joints and worn arrises are cut into the slab, so the
// paving always ends on a clean line.
function slab(b,poly,top,thick,tint,gap=.004,arris=.012){
  if(poly.length<3)return;
  const c=[0,1].map(k=>poly.reduce((t,p)=>t+p[k],0)/poly.length);
  const shrink=r=>poly.map(p=>{const l=span(p,c);return lerp(p,c,Math.min(.4,r/l))});
  const rim=shrink(gap),face=shrink(gap+arris),aux=[0,0,tint,0],edge=[.1,.35,tint*.9,0],P=(p,y)=>[p[0],y,p[1]];
  for(let i=2;i<face.length;i++)triOut(b,P(face[0],top),P(face[i-1],top),P(face[i],top),[0,1,0],aux);
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length,m=lerp(rim[i],rim[j],.5),out=[m[0]-c[0],0,m[1]-c[1]];
    quadOut(b,P(rim[i],top-arris*.7),P(rim[j],top-arris*.7),P(face[j],top),P(face[i],top),[out[0],2,out[2]],edge);
    quadOut(b,P(rim[i],top-thick),P(rim[j],top-thick),P(rim[j],top-arris*.7),P(rim[i],top-arris*.7),out,edge);
  }
}
// Slabs in strips across a region. `along` is the direction of the strips.
function pave(b,region,start,along,{strip,length,top,thick=.2,random,tone=1}){
  const l=Math.hypot(...along),d=along.map(v=>v/l),n=[-d[1],d[0]];
  const put=(s,t)=>[start[0]+d[0]*s+n[0]*t,start[1]+d[1]*s+n[1]*t];
  const S=region.map(p=>(p[0]-start[0])*d[0]+(p[1]-start[1])*d[1]),T=region.map(p=>(p[0]-start[0])*n[0]+(p[1]-start[1])*n[1]);
  for(let t=Math.min(...T);t<Math.max(...T);){
    const w=strip[0]+random()*(strip[1]-strip[0]);
    for(let s=Math.min(...S)-random()*length[0];s<Math.max(...S);){
      const r=length[0]+random()*(length[1]-length[0]),skew=(random()-.5)*.05;
      const poly=clip([put(s,t),put(s+r,t),put(s+r+skew,t+w),put(s+skew,t+w)],region);
      if(poly.length>2&&areaOf(poly)>.004)slab(b,poly,top-random()*.007,thick,tone*(.88+.24*random()));
      s+=r+skew*.5;
    }
    t+=w;
  }
}
// One face-to-face wall in regular courses. `rough` leaves the outer skin of the
// stone standing proud of a drafted margin along its upper edge (p. 227).
function wall(b,a,c,{y,courses,thick,random,tone=1,block=[1.1,1.55],faces=[0,0]}){
  const len=span(a,c),yaw=-Math.atan2(c[1]-a[1],c[0]-a[0]),wythes=thick>1.1?2:1,w=thick/wythes;
  b.push().translate(a[0],0,a[1]).rotateY(yaw);
  courses.forEach(([h,inset=0],k)=>{
    for(let i=0;i<wythes;i++)for(let s=k%2?-block[0]*.5:0;s<len-.01;){
      let r=block[0]+random()*(block[1]-block[0]);
      if(len-s-r<.45)r=len-s;
      const from=Math.max(0,s),to=Math.min(len,s+r),trim=i===wythes-1?inset:0,z=-thick/2+w*i+(w-trim)/2;
      const tint=tone*(.9+.2*random());
      if(to-from>.02)boxC(b,(from+to)/2,y+h/2,z,to-from-.003,h-.003,w-trim-(wythes>1?.002:0),.007,[0,0,tint,0]);
      const side=i?1:0;
      if(faces[wythes>1?side:0]&&to-from>.4){
        const proud=.022+.03*random(),sign=wythes>1?(i?1:-1):-1;
        boxC(b,(from+to)/2,y+h/2-.03,sign*(thick/2+proud/2-.01),to-from-.035,h-.10,proud+.02,.014,[.05,0,tint*.96,0]);
      }
      s+=r;
    }
    y+=h;
  });
  b.pop();
}
// Upright slabs under a coping of triangular section (p. 210, fig. 35).
function parapet(b,a,c,{y,random,thick=.5,cope=.62,tone=1.06,stone=1.75,count=0}){
  const len=span(a,c),n=count||Math.max(1,Math.round(len/stone)),w=len/n,h=heights.parapet;
  b.push().translate(a[0],0,a[1]).rotateY(-Math.atan2(c[1]-a[1],c[0]-a[0]));
  for(let i=0;i<n;i++){
    const tint=tone*(.93+.13*random());
    boxC(b,(i+.5)*w,y+h/2,0,w-.003,h-.002,thick,.008,[0,0,tint,0]);
  }
  const m=Math.max(1,Math.round(len/1.35)),r=len/m,foot=y+h,skirt=.09,ridge=heights.coping;
  for(let i=0;i<m;i++){
    const x0=i*r+.0015,x1=(i+1)*r-.0015,tint=tone*(.93+.13*random()),aux=[0,0,tint,0],z=cope/2;
    const ring=[[-z,foot],[-z,foot+skirt],[-.03,foot+ridge],[.03,foot+ridge],[z,foot+skirt],[z,foot]];
    ring.forEach(([p,g],k)=>{const [p1,g1]=ring[(k+1)%6];
      quadOut(b,[x0,g,p],[x1,g,p],[x1,g1,p1],[x0,g1,p1],[0,(g+g1)/2-foot-.2,(p+p1)/2],aux)});
    for(const [x,s] of [[x0,-1],[x1,1]])for(let k=2;k<6;k++)triOut(b,[x,ring[0][1],ring[0][0]],[x,ring[k-1][1],ring[k-1][0]],[x,ring[k][1],ring[k][0]],[s,0,0],aux);
  }
  b.pop();
}

// Convex pieces are placed in the frame of the spring house by its own axes.
const E=(b,f)=>{const [u,v]=spring(0,0);b.push().translate(u,0,v).rotateY(turnSpring);f();b.pop()};
const rect=(e0,e1,s0,s1)=>[spring(e0,s0),spring(e1,s0),spring(e1,s1),spring(e0,s1)];

export function klepsydraMasonry(){
  const random=mulberry32(460191),poros=new MeshBuilder(),hard=new MeshBuilder(),grey=new MeshBuilder();
  const timber=new MeshBuilder(),marble=new MeshBuilder(),dark=new MeshBuilder(),clay=new MeshBuilder();
  const {basin,platform,landing,stair,north,west}=house,s0=platform.s[0],s1=platform.s[1];

  // ---- the draw basin
  const deep=(e0,e1,sa,sb,opt)=>wall(poros,spring(e0,sa),spring(e1,sb),{y:B,courses:Array.from({length:10},()=>[.4]),random,...opt});
  const [e0,e1]=basin.e,[b0,b1]=basin.s;
  deep(e0-.25,e0-.25,b0-.5,b1+.5,{thick:.5});            // west
  deep(e0,e1,b0-.25,b0-.25,{thick:.5});                   // north
  deep(e0,e1,b1+.2,b1+.2,{thick:.4});                     // south
  wall(poros,spring(e1+.3,b0-.4),spring(e1+.3,b1+.4),{y:B,courses:Array.from({length:9},()=>[.4]),thick:.6,random});
  pave(poros,rect(e0,e1,b0,b1),spring(e0,b0),[Math.cos(turnSpring),-Math.sin(turnSpring)],{strip:[.7,1],length:[.6,.95],top:B+.02,random,tone:.9});
  E(timber,()=>{
    // Two pairs of stout beams kept the cleft from closing.
    for(const s of house.beams)for(const y of [-.75,-2.35])boxC(timber,(e0+e1)/2,y,s,e1-e0+.3,.2,.25,.012,[0,0,.72+.1*random(),0]);
  });
  // Inlets at the foot of the east wall, floored with marble roof tiles.
  E(marble,()=>{for(const s of house.inlets)boxC(marble,e1+.05,B+.46,s,.42,.03,.3,.005,[0,0,.95,0])});
  E(dark,()=>{for(const s of house.inlets)boxC(dark,e1-.004,B+.61,s,.02,.27,.24,.004,[0,0,.2,0])});

  // ---- platform, stair and walls
  const axis=[Math.sin(turnSpring),Math.cos(turnSpring)],across=[Math.cos(turnSpring),-Math.sin(turnSpring)];
  pave(poros,rect(0,e0-.48,s0,s1),spring(0,s0),axis,{strip:[.55,.62],length:[.7,1.15],top:0,random,tone:.97});
  pave(poros,rect(e0-.48,e0,b0-.48,s1),spring(e0-.48,b0-.48),axis,{strip:[.5,.5],length:[1.0,1.5],top:0,random,tone:.97});
  pave(poros,rect(e0-.48,e1+.1,s0,b0-.48),spring(e0-.48,s0),across,{strip:[.45,.5],length:[.8,1.1],top:0,random,tone:.97});
  pave(poros,rect(e0,e1+.1,b0-.48,b0),spring(e0,b0-.48),across,{strip:[.5,.5],length:[1,1.3],top:0,random,tone:.97});
  pave(poros,rect(stair.e[1]-.05,landing.e[1]+.25,north.s[1],s0),spring(stair.e[1]-.05,north.s[1]),across,{strip:[.43,.43],length:[.8,1.1],top:0,random,tone:.97});
  // Eight low steps of hard grey stone, cut two to a block. Drawn one by one.
  const n=stair.risers,run=(stair.e[1]-stair.e[0])/(n-1),rise=G/n;
  for(let i=0;i<n-1;i++){
    const tint=.86+.1*random(),from=stair.e[0]+i*run,top=G-(i+1)*rise;
    slab(grey,rect(from,from+run+.012,stair.s[0],stair.s[1]),top,top+.1,i%2?tint:.92,.001,.016);
  }
  // West wall: four courses, then three that step back (figs. 9, 32).
  const setback=[[.4],[.4],[.4],[.4],[.34,.2],[.34,.4]];
  wall(poros,spring(-.5,s0-.85),spring(-.5,s1+.35),{y:0,courses:setback,thick:1,random});
  // Common wall of court and spring. Its north face was left in quarry state.
  const mid=(north.s[0]+north.s[1])/2,thick=north.s[1]-north.s[0];
  wall(poros,spring(north.e[0],mid),spring(north.e[1],mid),{y:-.36,courses:[[.36],...setback.slice(0,4),[.34,.2],[.34,.2]],thick,random,faces:[1,0]});
  parapet(hard,spring(north.e[0]+.1,north.s[0]+.32),spring(north.e[1],north.s[0]+.32),{y:G,random});
  // South wall, carried up to meet the rock.
  wall(poros,spring(-1.6,s1+.2),spring(e1+.5,s1+.2),{y:0,courses:Array.from({length:9},()=>[.4]),thick:.4,random});
  // Four orthostates, the last running into the rock (p. 222).
  parapet(hard,spring(-1.35,s0),spring(-1.35,s0+7),{y:G,random,count:4});
  // The level strip before the parapet and the way in.
  pave(poros,rect(-3.05,-1.1,-.85,s1+.4),spring(-3.05,-.85),axis,{strip:[.65,.65],length:[.9,1.4],top:G,random});
  pave(poros,rect(-1.1,stair.e[0],-.85,0),spring(-1.1,-.85),across,{strip:[.425,.425],length:[.7,1],top:G,random});
  pave(poros,rect(-1.1,-.4,0,s1+.3),spring(-1.1,0),axis,{strip:[.7,.7],length:[1,1.4],top:G,random});
  // Its west edge is faced with small stones of Acropolis limestone (p. 221).
  wall(grey,spring(-3.1,s1+.2),spring(-3.1,-.95),{y:G-1.2,courses:[[.3],[.3],[.3],[.28]],thick:.3,random,block:[.28,.5],tone:1.0});

  // ---- timber: the posts under the roof, the rail and the hoisting beam
  E(timber,()=>{
    const wood=()=>[0,0,.8+.16*random(),0],rail=e0-.09;
    for(const [e,s] of house.posts){
      const h=caveRoof(e,s)+.35;
      boxC(timber,e,(1.6+h)/2,s,.3,h-1.6,.3,.02,wood());
      boxC(timber,e,h-.36,s,.4,.12,.4,.02,wood());
    }
    const bar=(x0,z0,x1,z1,y,t,h)=>boxC(timber,(x0+x1)/2,y,(z0+z1)/2,Math.abs(x1-x0)+t,h,Math.abs(z1-z0)+t,.012,wood());
    for(const y of [.10,.78]){bar(rail,b0-.09,rail,s1,y,.13,.14);bar(rail,b0-.09,e1+.05,b0-.09,y,.13,.14)}
    for(let s=b0-.09;s<s1-.1;s+=.36)boxC(timber,rail,.44,s,.055,.6,.055,.008,wood());
    for(let e=rail+.36;e<e1;e+=.36)boxC(timber,e,.44,b0-.09,.055,.6,.055,.008,wood());
    // Parsons's guess for the largest socket: a beam that carried pulleys.
    boxC(timber,rail,1.62,(b0+s1)/2,.32,.2,s1-b0+.5,.016,wood());
    boxC(timber,rail,.8,b0-.09,.16,1.5,.16,.012,wood());
    for(const s of [2.25,3.9]){
      timber.push().translate(rail+.2,1.40,s).rotateX(0).rotateZ(Math.PI/2);
      timber.push().rotateZ(-Math.PI/2).rotateX(Math.PI/2);
      cylinder(timber,.10,.10,-.03,.03,18,{capTop:true,capBottom:true,aux:[0,0,.7,0]});
      timber.pop();timber.pop();
      boxC(timber,rail+.2,1.48,s-.05,.05,.24,.02,.004,wood());boxC(timber,rail+.2,1.48,s+.05,.05,.24,.02,.004,wood());
      boxC(timber,rail+.1,1.58,s,.25,.05,.12,.006,wood());
      // The outer rope holds a bucket, the inner one is wound round the rail.
      const rim=s<3?W+.215:.92,rope=(x,z,y0,y1,r=.011)=>{timber.push().translate(x,0,z);cylinder(timber,r,r,y0,y1,7,{aux:[0,0,1.25,0]});timber.pop()};
      rope(rail+.3,s,rim+.2,1.4);
      boxC(timber,rail+.3,rim+.2,s,.02,.022,.27,.005,[0,0,.7,0]);
      for(const z of [-.13,.13])rope(rail+.3,s+z,rim-.03,rim+.2,.007);
      rope(rail+.1,s,.76,1.4);
      for(let k=-2;k<3;k++)boxC(timber,rail,.78,s+k*.026,.168,.178,.022,.008,[0,0,1.25,0]);
    }
  });
  // Jars and a bucket: the shapes are Attic, their places are invented.
  const hydria=[[.001,0],[.075,0],[.085,.02],[.06,.045],[.115,.14],[.165,.25],[.17,.31],[.13,.37],[.062,.40],[.052,.46],[.085,.50],[.09,.515],[.06,.51]];
  E(clay,()=>{
    for(const [e,s,k] of [[1.55,.35,1],[1.12,.28,.92],[.32,5.2,1.04]]){
      clay.push().translate(e,.0,s).rotateY(random()*6).scale(k);
      lathe(clay,hydria,22,{aux:[0,0,.9,0]});
      for(const a of [0,Math.PI]){clay.push().rotateY(a);boxC(clay,.185,.285,0,.05,.022,.11,.008,[0,0,.85,0]);clay.pop()}
      clay.push().rotateY(Math.PI/2);boxC(clay,.115,.45,0,.022,.12,.03,.006,[0,0,.85,0]);boxC(clay,.09,.50,0,.07,.02,.03,.005,[0,0,.85,0]);clay.pop();
      clay.pop();
    }
for(const [y,z] of [[W-.06,2.25],[.645,3.9]]){clay.push().translate(e0+.21,y,z);
    lathe(clay,[[.001,0],[.10,0],[.135,.12],[.15,.27],[.142,.275],[.12,.12],[.001,.04]],20,{aux:[0,0,.62,0]});clay.pop()}
  });

  // ---- the court
  const {northWall:N,eastWall:A,floor,threshold,westLine,steps}=court;
  const rows=heightsUp(F-.33,G,.327);
  const offset=(a,c,d)=>{const l=span(a,c),n=[-(c[1]-a[1])/l*d,(c[0]-a[0])/l*d];return [[a[0]+n[0],a[1]+n[1]],[c[0]+n[0],c[1]+n[1]]]};
  wall(poros,...offset(N.from,N.to,1),{y:rows.y,courses:rows.list,thick:2,random,faces:[1,1]});
  const ashlar=heightsUp(F-.45,G,.45);
  wall(hard,...offset(A.from,A.to,.55),{y:ashlar.y,courses:ashlar.list,thick:1.12,random,tone:1.04,faces:[0,1]});
  parapet(hard,...offset(N.from,N.to,.34),{y:G,random,thick:.54,cope:.68});
  parapet(hard,...offset(lerp(A.from,A.to,.045),lerp(A.from,A.to,.93),.4),{y:G,random,thick:.54,cope:.68});
  // West side: a short return, then open for the full width of the steps (ours).
  wall(poros,...offset(westLine[0],westLine[1],-.3),{y:G-1.31,courses:[[.327],[.327],[.327],[.325]],thick:.6,random,faces:[0,0]});
  parapet(hard,...offset(westLine[0],lerp(...westLine,.22),-.34),{y:G,random,thick:.54,cope:.68});
  pave(poros,threshold,threshold[3],[threshold[0][0]-threshold[3][0],threshold[0][1]-threshold[3][1]],{strip:[.6,.8],length:[.9,1.5],top:G,random});
  for(let i=0;i<steps.count-1;i++){
    const [a,c]=riser(i),[d,e]=riser(i+1),top=G-(i+1)*(G-F)/steps.count,m=4;
    for(let k=0;k<m;k++){
      const t=(k+(k&&i%2?.4:0))/m,u=(k+1+(k<m-1&&i%2?.4:0))/m,back=(p,q)=>lerp(p,q,1.03);
      slab(poros,[lerp(a,c,t),lerp(a,c,u),back(lerp(a,c,u),lerp(d,e,u)),back(lerp(a,c,t),lerp(d,e,t))],top,.6,.88+.2*random(),.002,.014);
    }
  }
  const eastDir=[A.to[0]-A.from[0],A.to[1]-A.from[1]];
  pave(poros,court.paving,floor[1],eastDir,{strip:[.92,1.12],length:[.52,.72],top:F,random,tone:.96});
  // A socket against the corner of the spring house held one more post.

  timber.push().translate(court.socket[0],0,court.socket[1]).rotateY(turnSpring);
  boxC(timber,0,1.25,0,.3,2.6,.3,.02,[0,0,.86,0]);timber.pop();

  return Object.fromEntries(Object.entries({poros,hard,grey,timber,marble,dark,clay}).map(([k,b])=>[k,stoneGeometry(b)]));
}
function heightsUp(y,top,h){const n=Math.round((top-y)/h);return {y,list:Array.from({length:n},()=>[(top-y)/n])}}

export function springWater(){
  const {e,s}=house.basin,p=rect(e[0]-.01,e[1]+.02,s[0]-.01,s[1]+.01),g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(p.flatMap(([u,v])=>[u,W,v])),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));
  g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();
  return g;
}

export function buildKlepsydra(ground,materials){
  const group=new Group();group.name='klepsydra';
  group.position.set(origin[0],base,origin[1]);
  const add=(name,geo,mat,shadow=true)=>{
    const m=new Mesh(geo,mat);m.name='klepsydra:'+name;
    m.castShadow=m.userData.castShadow=shadow;m.receiveShadow=true;m.userData.noMerge=true;
    group.add(m);return m;
  };
  for(const [k,g] of Object.entries(klepsydraMasonry()))add(k,g,materials[k]??materials.poros);
  const rock=add('rock',klepsydraRock(ground),materials.rock);
  rock.position.set(-origin[0],-base,-origin[1]);
  add('water',springWater(),materials.water,false);
  group.userData.archaeology={id:'klepsydra',placement:'fitted',source:'Parsons 1943, Hesperia 12, pp. 191-267'};
  return group;
}

// Solid parts for the walker, in the world.
export function klepsydraColliders(){
  const out=[],put=(a,c,thick,lo,hi,part,off=0)=>{
    const l=span(a,c),n=[-(c[1]-a[1])/l*off,(c[0]-a[0])/l*off],m=lerp(a,c,.5),[cx,cz]=world([m[0]+n[0],m[1]+n[1]]);
    out.push({cx,cz,halfW:l/2,halfD:thick/2,rotY:-Math.atan2(c[1]-a[1],c[0]-a[0]),minY:base+lo,maxY:base+hi,tag:'klepsydra:'+part});
  };
  const {basin,platform,landing,north,stair}=house,s1=platform.s[1],rail=G+heights.parapet+heights.coping;
  const {northWall:N,eastWall:A,floor,westLine}=court,low=F-1;
  put(N.from,N.to,2,low,rail,'court-wall',1);
  put(A.from,A.to,1.1,low,rail,'court-wall',.55);
  put(A.from,A.to,4.6,low,G+7,'rock',-2.3);
  put(westLine[0],lerp(...westLine,.22),.6,G-1.4,rail,'court-wall',-.34);
  // The cliff behind the court, up to the slope under the caves.
  put(floor[2],floor[3],3.4,low,G+9,'rock',-1.7);
  put(floor[3],floor[4],3.4,low,G+9,'rock',-1.7);
  put(spring(north.e[0],-1.6),spring(north.e[1],-1.6),north.s[1]-north.s[0],-1,rail,'wall');
  put(spring(-.8,.0),spring(-.8,s1+.5),1.6,-1,rail,'wall');
  put(spring(-9,s1+1.6),spring(5,s1+1.6),2.8,-1,G+9,'rock');
  put(spring(landing.e[1]+1.2,-1.3),spring(landing.e[1]+1.2,s1+1),2.1,-1,G+7,'rock');
  put(spring(basin.e[0]-.1,(basin.s[0]+s1)/2-.05),spring(basin.e[1]+.3,(basin.s[0]+s1)/2-.05),s1-basin.s[0]+.2,-2,1.7,'draw-basin');
  // The open side of the stair, stepped so that nobody walks into its flank.
  const run=(stair.e[1]-stair.e[0])/(stair.risers-1);
  for(let i=0;i<5;i++)put(spring(stair.e[0]+i*run,-.04),spring(stair.e[0]+(i+1)*run,-.04),.08,-1,G-(i+1)*G/stair.risers,'stair');
  return out;
}
