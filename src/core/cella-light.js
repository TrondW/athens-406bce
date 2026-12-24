// Light under the roofs of the Erechtheion, of the wings of the Propylaea and of the painted halls. The baked field of the city has one probe every 22 m, too few to
// know a porch from the open sky, and it took the eastern cella for solid stone. Here each of these rooms gets its
// daylight through its real openings: the share of the view that a door or the front of a porch fills (Lambert's
// form factor of a rectangle), times what the field says lies outside in that direction, and what the walls
// throw back. In the cella the sun that falls through the door and the windows lies on the floor and lights
// the room from there, the lamp of Athena burns day and night, and metal mirrors the door instead of the sky.
import {Vector3,Vector4} from 'three';
import {erechtheionBase,erechtheionPlan} from '../arch/erechtheion-plan.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';

/** Middle of the flame of the lamp, in metres of the building. */
export const lampFlame=Object.freeze([2.2375,1.655,.245]);
/** Strength of that flame now, near 1. Whoever draws the flame sets it. */
export const lampGlow={value:1};

/** Rooms: box (weight 0 at its sides), how fast it fades in from each side, three openings [x,z,x,z,y,y], share of light that passes, share thrown back. */
export function litRooms(){
  const {room:r,north:n,cella,south:s}=erechtheionPlan(),c=r.door.half-r.door.lining,e=.02;
  const out=r.face-.08,w=r.windows.map(q=>({x:q.x,h:q.half-q.jamb,a:q.ledge,b:q.head}));
  const nx=n.columns[1][0],nz=[n.z-4.695,n.z+4.695],ny=[n.floor,n.floor+n.height],ex=5.30,ez=9.70;
  return [
    // North porch, east porch, porch of the maidens behind the figures, and last the cella.
    {lo:[n.wall-.35,n.floor-.3,nz[0]-.45],hi:[nx+.5,n.floor+n.height+1.3,nz[1]+.45],low:[.01,.01,.7],high:[.8,.01,.7],pass:.80,back:.20,
      panes:[[nx,nz[0],nx,nz[1],...ny],[n.wall,nz[0],nx,nz[0],...ny],[n.wall,nz[1],nx,nz[1],...ny]]},
    {lo:[-ex-.45,-.05,r.front],hi:[ex+.45,7.9,ez+.5],low:[.7,.01,.01],high:[.7,.01,.8],pass:.80,back:.20,
      panes:[[-ex,ez,ex,ez,0,6.58],[-ex,r.face,-ex,ez,0,6.58],[ex,r.face,ex,ez,0,6.58]]},
    {lo:[s.x-1.42,2.3,s.z-2.75],hi:[-cella.w/2+.2,5.7,s.z+2.75],low:[.5,.01,.5],high:[.01,.01,.5],pass:.78,back:.17,
      panes:[[s.x-1.67,s.z-2.43,s.x-1.67,s.z+2.43,2.34,4.88],[s.x-1.67,s.z-2.43,-5.2,s.z-2.43,2.34,4.88],[s.x-1.67,s.z+2.43,-5.2,s.z+2.43,2.34,4.88]]},
    {lo:[-r.half-.3,-.1,r.back-.3],hi:[r.half+.3,r.top+.6,r.face],low:[e,e,e],high:[e,e,r.face-r.front],pass:.85,back:.045,
      panes:[[-c,out,c,out,r.door.sill,r.door.head-r.door.lining],...w.map(q=>[q.x-q.h,out,q.x+q.h,out,q.a,q.b])]},
  ];
}

// Rooms of other buildings, by the same rule but without lamp or sun on the floor. Whoever builds one says where it
// stands. In its own metres its front looks along +z. Until then a room lies nowhere.
const open=6,far=1e6,fill=(n,make)=>Array.from({length:n},make);
const other={place:fill(open,()=>new Vector4(far,far,1,0)),lo:fill(open,()=>new Vector4()),hi:fill(open,()=>new Vector4()),
  ends:fill(3*open,()=>new Vector4()),tall:fill(3*open,()=>new Vector4())};
const slots=new Map();
/** Lights the room `name`. at: {x,y,z,yaw} of its origin in the city; room: box lo..hi, fade in metres at the front,
 * share thrown back, and up to three openings [x,z,x,z,y,y,share of light that passes,share of its view that is sky]. */
export function lightRoom(name,{x,y,z,yaw},{lo,hi,fade,back,panes}){
  const k=slots.get(name)??slots.size;
  if(k>=open)throw Error('No place for the light of '+name);
  slots.set(name,k);
  other.place[k].set(x,z,Math.cos(yaw),Math.sin(yaw));
  other.lo[k].set(lo[0],y+lo[1],lo[2],fade);other.hi[k].set(hi[0],y+hi[1],hi[2],back);
  for(let i=0;i<3;i++){
    const [x0,z0,x1,z1,y0,y1,pass,sky]=panes[i]??[0,0,0,0,0,0,0,0];
    other.ends[3*k+i].set(x0,z0,x1,z1);other.tall[3*k+i].set(y+y0,y+y1,pass,sky);
  }
}
/** A hall of the lost sanctuaries (sanctuary-kit.js): three walls and a row of columns, its floor .43 m up. */
export function hallRoom({a:w,b:d,c:h}){
  const y=.43,x=w/2-.4,z=d/2-.3;
  return {lo:[-w/2+.2,.3,-d/2+.2],hi:[w/2-.2,.4+h+.1,d/2+.1],fade:.6,back:.20,panes:[[-x,z,x,z,y,.4+h,.80,1]]};
}
/** The room behind the west front of the Erechtheion, turned so that its front looks west: the grille between the half
 * columns above the parapet, the great door to the north porch, where the sky is hidden, and the low door to the court. */
export function westernRoom({cella,west:r,north:n},{sill,head,door}){
  const w=cella.w/2-.45,out=-cella.back;
  return {lo:[-r.half-.1,r.floor-.1,-r.front-.1],hi:[r.half+.1,r.ceiling+.2,out+.12],fade:.5,back:.13,panes:[
    [-w,out,w,out,sill,head,.62,1],
    [-r.half,-n.z-door.half,-r.half,-n.z+door.half,r.floor,r.floor+door.h,.42,.35],
    [-r.door.x-r.door.half,out,-r.door.x+r.door.half,out,r.floor,r.floor+r.door.h,.80,.7]]};
}
/** The picture hall and the two porches of the Propylaea, each with its origin and turn in the metres of the building. */
export function gatewayRooms({t,colX,partition,far:west,start,end,mid,top,portals}){
  const ceiling=top+.46,half=mid-start-t,out=partition-colX;
  const hole=p=>[mid-p.z-p.w/2,-t/2,mid-p.z+p.w/2,-t/2,p.sill,p.sill+p.h,.62,.35];
  // Up to the boards that lie on the beams: .44 m above the bearing of the hall's, .27 m above that of the porches'.
  const porch={lo:[-half-.1,-.1,-out],hi:[half+.1,ceiling+.35,.45],fade:.7,back:.20};
  return [
    // The daylight of the hall comes from the porch, past its columns: less than half of what falls in there.
    {name:'picture hall',at:[-partition,mid],turn:Math.PI/2,room:{lo:[-half-.1,-.1,partition+t/2-west],hi:[half+.1,ceiling+.52,0],fade:t/2,back:.10,
      panes:portals.map(hole)}},
    {name:'north porch of the gateway',at:[-colX,mid],turn:Math.PI/2,room:{...porch,panes:[[-half,0,half,0,0,top,.80,1]]}},
    // Its western end stands open between the anta and the rear wall.
    {name:'south porch of the gateway',at:[colX,mid],turn:-Math.PI/2,room:{...porch,hi:[half+t+.4,ceiling+.35,.45],panes:[[-half,0,half,0,0,top,.80,1],[half+t/2,-out+t/2,half+t/2,0,0,top,.80,1]]}},
  ];
}

export function cellaUniforms(ground){
  const site=MONUMENTS_406BCE.erechtheion,turn=bearingToRotY(site.bearingDeg),rooms=litRooms(),v3=k=>({value:rooms.map(r=>new Vector3(...r[k]))});
  const place=new Vector4(...site.enu,Math.cos(turn),Math.sin(turn)),{room}=erechtheionPlan();
  let level;
  return {ecPlace:{value:place},ecLevel:{get value(){return level??=erechtheionBase(ground)}},
    ecLo:v3('lo'),ecHi:v3('hi'),ecLow:v3('low'),ecHigh:v3('high'),
    ecEnds:{value:rooms.flatMap(r=>r.panes.map(p=>new Vector4(...p.slice(0,4))))},
    ecTall:{value:rooms.flatMap(r=>r.panes.map(p=>new Vector3(p[4],p[5],r.pass)))},
    ecBack:{value:rooms.map(r=>r.back)},
    ecInner:{value:new Vector4(room.floor,room.back,room.front,6.58)},
    ecLamp:{value:new Vector3(...lampFlame)},ecGlow:lampGlow,
    orPlace:{value:other.place},orLo:{value:other.lo},orHi:{value:other.hi},orEnds:{value:other.ends},orTall:{value:other.tall}};
}

/** Every room that has its own daylight: x,z,c,s of its origin and turn in the city, and its box, heights from the sea. */
export function roomBoxes(ground){
  const site=MONUMENTS_406BCE.erechtheion,turn=bearingToRotY(site.bearingDeg),y=erechtheionBase(ground);
  const at={x:site.enu[0],z:site.enu.at(-1),c:Math.cos(turn),s:Math.sin(turn)};
  return [...litRooms().map(({lo,hi})=>({...at,lo:[lo[0],lo[1]+y,lo[2]],hi:[hi[0],hi[1]+y,hi[2]]})),
    ...[...slots.values()].map(k=>{const p=other.place[k],a=other.lo[k],b=other.hi[k];
      return {x:p.x,z:p.y,c:p.z,s:p.w,lo:[a.x,a.y,a.z],hi:[b.x,b.y,b.z]}})];
}

// The form factors, which the porches need as well (porch-light.js).
export const openingFunctions=/* glsl */`
// Arc between two directions, as a vector across it (fit by S. Hill and E. Heitz, 2016, as in three.js).
vec3 ecEdge(vec3 a,vec3 b){
  float x=dot(a,b),y=abs(x),v=(.8543985+(.4965155+.0145206*y)*y)/(3.4175940+(4.1616724+y)*y);
  return cross(a,b)*(x>0.?v:.5*inversesqrt(max(1.-x*x,1e-7))-v);
}
// Points towards a bright quadrangle; its length is the share of the view that this fills.
vec3 ecQuad(vec3 a,vec3 b,vec3 c,vec3 d){
  a=normalize(a);b=normalize(b);c=normalize(c);d=normalize(d);
  vec3 f=ecEdge(a,b)+ecEdge(b,c)+ecEdge(c,d)+ecEdge(d,a);
  return f*sign(dot(f,a+b+c+d));
}
vec3 ecPane(vec3 p,vec4 e,vec2 h){
  return ecQuad(vec3(e.x,h.x,e.y)-p,vec3(e.z,h.x,e.w)-p,vec3(e.z,h.y,e.w)-p,vec3(e.x,h.y,e.y)-p);
}
float ecShare(vec3 f,vec3 n){float l=length(f);return max((l*l+dot(f,n))/(l+1.),0.);}
`;
export const cellaFunctions=/* glsl */`
#define EC_ROOMS 4
uniform vec4 ecPlace,ecInner,ecEnds[12];
uniform float ecLevel,ecGlow,ecBack[EC_ROOMS];
uniform vec3 ecLo[EC_ROOMS],ecHi[EC_ROOMS],ecLow[EC_ROOMS],ecHigh[EC_ROOMS],ecTall[12],ecLamp;
#define OR_ROOMS ${open}
uniform vec4 orPlace[OR_ROOMS],orLo[OR_ROOMS],orHi[OR_ROOMS],orEnds[3*OR_ROOMS],orTall[3*OR_ROOMS];
// The sun on the floor behind pane k of the cella: how far in it begins and ends along the ray. s points to the sun.
vec2 ecSunlit(vec3 s,int k){
  vec2 h=ecTall[k].xy;
  // The epistyle of the porch cuts the sun off above.
  h.y=min(h.y,6.58-3.2*s.y/s.z);
  return h.y>h.x+.02?(h-ecInner.x)/s.y:vec2(0.);
}
// How much of a ray from q along d passes the opening e, h. soft: blur of the mirror, per metre.
float ecThrough(vec3 q,vec3 d,vec4 e,vec3 h,float soft){
  bool across=abs(e.x-e.z)<.01;
  float run=across?d.x:d.z,t=((across?e.x-q.x:e.y-q.z))/(abs(run)<1e-4?1e-4:run);
  if(t<=0.)return 0.;
  vec2 at=vec2(across?q.z+d.z*t:q.x+d.x*t,q.y+d.y*t),lo=vec2(across?e.y:e.x,h.x),hi=vec2(across?e.w:e.z,h.y);
  float r=.04+soft*t;
  // Below the horizon a ray meets the pavement first, unless it starts near its edge.
  vec2 a=smoothstep(lo-r,lo+r,at),b=1.-smoothstep(hi-r,hi+r,at);
  return a.x*a.y*b.x*b.y*h.z;
}
// How much of it leaves porch k between its columns.
float ecEscape(vec3 q,vec3 d,int k,float soft){
  float sum=0.;
  for(int i=3*k;i<3*k+3;i++)sum+=ecThrough(q,d,ecEnds[i],ecTall[i],soft);
  return min(sum,1.);
}
// The rooms of the other buildings: a front, and perhaps an open side.
void orLight(vec3 p,vec3 n,vec3 r,float rough,inout vec3 light,inout float escape){
  for(int k=0;k<OR_ROOMS;k++){
    vec2 off=p.xz-orPlace[k].xy;
    if(dot(off,off)>200.)continue;
    mat2 turn=mat2(orPlace[k].z,orPlace[k].w,-orPlace[k].w,orPlace[k].z);
    vec3 q,m,d;
    q.xz=turn*off;q.y=p.y;m.xz=turn*n.xz;m.y=n.y;d.xz=turn*r.xz;d.y=r.y;
    vec3 a=q-orLo[k].xyz,b=orHi[k].xyz-q;
    if(min(min(a.x,min(a.y,a.z)),min(b.x,min(b.y,b.z)))<=0.)continue;
    float w=clamp(b.z/orLo[k].w,0.,1.);
    w=w*w*(3.-2.*w);
    vec3 gx,gy,gz,c=agAround(agGrid[0],p,gx,gy,gz),sum=c*orHi[k].w;
    float sky=0.;
    for(int i=3*k;i<3*k+3;i++){
      vec4 h=orTall[i];
      if(h.z<=0.)continue;
      sky+=ecThrough(q,d,orEnds[i],h.xyz,rough*rough*.8)*h.w;
      vec3 f=ecPane(q,orEnds[i],h.xy);
      float share=ecShare(f,m)*h.z;
      if(share<=0.)continue;
      vec3 to=normalize(f);to.xz=to.xz*turn;
      sum+=share*max(c+1.5*(to.x*gx+to.y*gy+to.z*gz),vec3(.02));
    }
    light=mix(light,sum,w);escape=mix(escape,min(sky,1.),w);
  }
}
// Adds to nothing outside these rooms. Returns how far p lies inside the cella; light: what falls on n there;
// escape: share of the mirrored ray that still meets the sky.
float ecLight(vec3 p,vec3 n,vec3 r,float rough,vec3 sun,vec3 sunColour,vec3 day,inout vec3 light,out vec3 glow,out float escape){
  glow=vec3(0.);escape=1.;
  orLight(p,n,r,rough,light,escape);
  vec2 off=p.xz-ecPlace.xy;
  if(dot(off,off)>420.)return 0.;
  mat2 turn=mat2(ecPlace.z,ecPlace.w,-ecPlace.w,ecPlace.z);
  vec3 q,m,s;
  q.xz=turn*off;q.y=p.y-ecLevel;m.xz=turn*n.xz;m.y=n.y;
  float inside=0.;
  bool known=false;
  vec3 c,gx,gy,gz;
  for(int k=0;k<EC_ROOMS;k++){
    vec3 a=clamp((q-ecLo[k])/ecLow[k],0.,1.),b=clamp((ecHi[k]-q)/ecHigh[k],0.,1.);
    float w=min(min(min(a.x,a.y),a.z),min(min(b.x,b.y),b.z));
    if(w<=0.)continue;
    w=w*w*(3.-2.*w);
    if(!known){c=agAround(agGrid[0],p,gx,gy,gz);known=true;}
    vec3 sum=c*ecBack[k];
    for(int i=3*k;i<3*k+3;i++){
      vec3 f=ecPane(q,ecEnds[i],ecTall[i].xy);
      float share=ecShare(f,m)*ecTall[i].z;
      if(share<=0.)continue;
      // The field holds what falls on a face; what comes from one direction leans half as much again.
      vec3 d=normalize(f);d.xz=d.xz*turn;
      sum+=share*max(c+1.5*(d.x*gx+d.y*gy+d.z*gz),vec3(.02));
    }
    if(k<EC_ROOMS-1)escape=mix(1.,ecEscape(q,vec3(turn*r.xz,r.y).xzy,k,rough*rough*.8),w);
    else{
      inside=w;
      s.xz=turn*sun.xz;s.y=sun.y;
      if(s.z>.08&&s.y>.03){
        // Two thirds of the sun pass between the columns.
        vec3 lit=sunColour*.67*vec3(.58,.545,.47)*.31831;
        float z0=ecInner.z+.3;
        for(int i=9;i<12;i++){
          vec2 r=ecSunlit(s,i);
          if(r.y<=0.)continue;
          vec2 e=ecEnds[i].xz;
          float most=(z0-ecInner.y)/s.z;
          vec2 t=min(r,vec2(most));
          float area=(e.y-e.x)*(t.y-t.x)*s.z;
          if(t.y>t.x+.01){
            vec3 f=ecQuad(vec3(e.x-s.x*t.x,ecInner.x,z0-s.z*t.x)-q,vec3(e.y-s.x*t.x,ecInner.x,z0-s.z*t.x)-q,
              vec3(e.y-s.x*t.y,ecInner.x,z0-s.z*t.y)-q,vec3(e.x-s.x*t.y,ecInner.x,z0-s.z*t.y)-q);
            sum+=lit*s.y*(ecShare(f,m)*step(ecInner.x+.004,q.y)+area*.0034)/max(day,vec3(.02));
          }
          if(r.y>most){
            // Low in the morning it climbs the wall behind the image.
            float top=ecInner.x+(r.y-most)*s.y,foot=ecInner.x+max(r.x-most,0.)*s.y,x=-s.x*most;
            vec3 f=ecPane(q,vec4(e.x+x,ecInner.y,e.y+x,ecInner.y),vec2(foot,top));
            sum+=lit*s.z*(ecShare(f,m)*step(ecInner.y+.004,q.z)+(e.y-e.x)*(top-foot)*.0034)/max(day,vec3(.02));
          }
        }
      }
      // The lamp: its bowl shades the floor below it, its hood the ceiling.
      vec3 l=ecLamp-q;
      float far=dot(l,l);
      l*=inversesqrt(far);
      float cover=mix(1.,.16,smoothstep(.30,.62,l.y))*mix(1.,.30,smoothstep(.72,.92,-l.y));
      glow=vec3(1.,.56,.235)*w*ecGlow*(.30*cover*max(dot(m,l)*.86+.14,0.)/(far+.012)+.010);
    }
    light=mix(light,sum,w);
  }
  return inside;
}
// What a metal face at p in the cella mirrors along r.
vec3 ecMirror(vec3 p,vec3 r,float rough,vec3 sun,vec3 sunColour,vec3 day,vec3 light,vec3 glow){
  mat2 turn=mat2(ecPlace.z,ecPlace.w,-ecPlace.w,ecPlace.z);
  vec3 q,d,s;
  q.xz=turn*(p.xz-ecPlace.xy);q.y=p.y-ecLevel;d.xz=turn*r.xz;d.y=r.y;s.xz=turn*sun.xz;s.y=sun.y;
  vec3 c,gx,gy,gz;c=agAround(agGrid[0],p,gx,gy,gz);
  // A rough face gives back less, and from a wider view.
  float keep=1.-.55*smoothstep(.25,.95,rough);
  vec3 sum=(light*.55+c*.030)*day+glow*.35;
  if(d.z>.02){
    float t=(ecInner.z+.3-q.z)/d.z;
    vec2 at=q.xy+d.xy*t;
    float soft=.03+rough*(rough*t+.25);
    vec3 seen=max(c+1.5*(r.x*gx+r.y*gy+r.z*gz),vec3(.05))*1.25*day;
    for(int i=9;i<12;i++){
      vec2 e=ecEnds[i].xz,h=ecTall[i].xy;
      vec2 a=smoothstep(vec2(e.x,h.x)-soft,vec2(e.x,h.x)+soft,at),b=1.-smoothstep(vec2(e.y,h.y)-soft,vec2(e.y,h.y)+soft,at);
      sum+=seen*a.x*a.y*b.x*b.y;
    }
  }
  if(d.y<-.02&&s.z>.08&&s.y>.03){
    float t=(ecInner.x-q.y)/d.y;
    vec2 at=q.xz+d.xz*t,r2=ecSunlit(s,9);
    float soft=.05+rough*(rough*t+.25),along=(ecInner.z+.3-at.y)/s.z,x=at.x+s.x*along;
    vec2 e=ecEnds[9].xz;
    sum+=step(.001,r2.y)*sunColour*.67*.55*.31831*s.y*smoothstep(e.x-soft,e.x+soft,x)*(1.-smoothstep(e.y-soft,e.y+soft,x))
      *smoothstep(r2.x-soft,r2.x+soft,along)*(1.-smoothstep(r2.y-soft,r2.y+soft,along));
  }
  vec3 l=ecLamp-q;
  float far=length(l),k=max(rough*rough,.02),g=max(dot(d,l/far),0.);
  sum+=vec3(1.,.60,.26)*ecGlow*min(.012/(k*k),14.)*exp((g-1.)*1.1/(k*k))/(1.+far*far*.5);
  return sum*keep;
}
`;
