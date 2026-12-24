// Shared fifth-century room furnishings and floor finishes. Geometry
// uses metres. Each building supplies its layout, palette and evidence.
import {covers} from './woven-goods.js';
import * as T from 'three/webgpu';
import {boxC,lathe,tube,surface} from './geom.js';
import {pawLeg,turnedLeg} from '../sculpt/wares.js';
import {mulberry32} from '../core/rng.js';

const tau=2*Math.PI;

// Mitred, shallow edges keep the joint walkable. A 45 degree chamfer
// would be rejected by the slope test, leaving a hole at each joint.
export function pavingBlock(b,x,top,z,width,height,depth){
  const lip=.0035,inset=.009;
  boxC(b,x,top-(height+lip)/2,z,width,height-lip,depth,0,null,{top:false});
  const ring=(d,y)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,v])=>[
    x+u*(width/2-d),y,z+v*(depth/2-d),
  ]);
  const edge=ring(0,top-lip),face=ring(inset,top);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    b.quadP(edge[i],edge[j],face[j],face[i]);
  }
  b.quadP(...face);
}

// Small river pebbles bedded into pale lime. Each stone is drawn once
// into a wraparound albedo and relief pair, including the boundary stones.
let bed;
export function pebbleFloor(){
  if(bed)return bed;
  const n=512,count=51,random=mulberry32(420);
  const rgb=new Uint8Array(n*n*4),height=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const d=12*random();
    rgb.set([163+d,148+d,124+d,255],i*4);
    height[i*4+3]=255;
  }
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const x=(i+.4*random())*n/count,y=(j+.4*random())*n/count;
    const rot=tau*random(),c=Math.cos(rot),s=Math.sin(rot);
    const w=4+1.73*random(),d=3.35+1.18*random();
    const tone=random()>.89?71+45*random():121+98*random();
    const warmth=7+random()*20;
    for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++){
      const a=Math.round(x)+u,b=Math.round(y)+v;
      const r=(((a-x)*c-(b-y)*s)/w)**2+(((b-y)*c+(a-x)*s)/d)**2;
      if(r>=1)continue;
      const off=4*((a+n)%n+((b+n)%n)*n);
      const h=Math.sqrt(1-r);
      if(height[off]>h*235)continue;
      const t=tone*(.84+.16*h)+random()*8;
      rgb.set([t+warmth*.44,t,t-warmth,255],off);
      height.set([h*235,h*235,h*235,255],off);
    }
  }
  const tile=data=>{
    const tex=new T.DataTexture(data,n,n);
    tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.generateMipmaps=true;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.needsUpdate=true;
    return tex;
  };
  const map=tile(rgb);
  map.colorSpace=T.SRGBColorSpace;
  bed=new T.MeshStandardMaterial({name:'Asclepieion pebble floor',map,bumpMap:tile(height),bumpScale:.0025,roughness:.92});
  return bed;
}

export function pebbleGeometry(floor){
  const geo=floor.geometry(),{position:pos,normal:n}=geo.attributes;
  const uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    // Project cut faces onto the edge, too. Top-only UVs stretched a
    // single row of pebbles into stripes down the raised cement border.
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    uv[2*i]=(x>y&&x>z?pos.getZ(i):pos.getX(i))/1.53;
    uv[2*i+1]=(y>=x&&y>=z?pos.getZ(i):pos.getY(i))/1.53;
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  return geo;
}

// The cloth case is pinched round its seam. The underside flattens
// against the timber, the filling dimples around the occupant's shoulders.
// Extra samples along the edge keep the curvature without a dense grid.
const across=[0,.012,.049,.128,.28,.5,.72,.872,.951,.988,1];
const along=[0,.006,.022,.07,.15,.23,.32,.41,.5,.59,.68,.77,.85,.93,.978,.994,1];
function bedHeight(x,z,index){
  const pad=Math.sqrt(Math.max(0,(1-x**12)*(1-z**6)));
  const hollow=.014*Math.exp(-8*((x-.13*Math.sin(index))**2+.6*z*z));
  const fold=.0028*Math.cos(23*x+z*6+index)*Math.sin(z*4+x*3);
  return .49+(.074-hollow+fold)*pad;
}
function bedLinen(m,index){
  for(const upper of [true,false]){
    surface(m,(u,v,p)=>{
      const x=2*u-1,z=2*v-1,corner=x**10*z**6;
      p[0]=.821*x*(1-.026*corner);
      p[1]=upper ? bedHeight(x,z,index) :
        .425+.065*Math.max(0,1-1.5*Math.sqrt(Math.max(0,(1-x**12)*(1-z**6))));
      p[2]=.29*z*(1-.066*corner)+.002*Math.sin(16*x+index);
    },0,0,{us:along,vs:across,flip:upper,
      aux:(u,v)=>[upper?.19*(2*v-1)**6:.57,0,0,0]});
  }
}

function cover(piece,couch,variant,baseY,sx,sz){
  // A folded runner curves continuously down both sides of the mattress.
  const stripe=variant%3===0?piece.blue:piece.red;
  const base=variant%3===0?piece.red:piece.blue;
  const width=.35+.055*(variant%4);
  const center=-.41+(variant%4)*.058;
  const fall=.272+.026*(variant%5);
  const path=[[-.323,.322],[-.314,.438],[-.305,.515],[-.274,.542],[-.246],[-.19],[-.09],
    [0],[.09],[.19],[.246],[.274,.542],[.305,.515],[.314,.438],[.323,fall]];
  for(const [a,b,m] of [[0,.06,base],[.06,.10,piece.linen],[.10,.81,base],[.81,.90,stripe],[.90,.94,piece.linen],[.94,1,base]]){
    m.push().translate(couch.x,baseY,couch.z).rotateY(couch.angle).scale(sx,1,sz);
    surface(m,(u,v,p)=>{
      const t=a+u*(b-a),idx=(1-v)*(path.length-1);
      const k=Math.min(path.length-2,Math.floor(idx)),f=idx-k;
      const crinkle=.00245*Math.sin(23*t+variant+v*3);
      const drape=Math.max(0,1-Math.min(idx,path.length-1-idx)/3);
      p[0]=center+(t-.5)*width+.012*Math.sin(5*v+variant);
      const y=([z,h])=>h??bedHeight(p[0]/.821,z/.29,variant)+.01;
      p[1]=y(path[k])*(1-f)+y(path[k+1])*f+crinkle*(1+4*drape)+.029*drape*(t-.5);
      p[2]=path[k][0]*(1-f)+path[k+1][0]*f+crinkle*(1+4*drape);
    },b-a>.3?15:2,path.length-1);
    m.pop();
  }
}

// width and depth are measured along the couch's local axes. The
// Asclepieion and Agora rooms differ in size and surviving clearances.
const at=new T.Vector3();
export const couchFeet=[[-.775,-.233],[-.775,.233],[.775,-.233],[.775,.233]];
export const tableFeet=[[.26,-.136],[-.26,-.136],[0,.136]];
export function couchFrame(piece,f,index,baseY=0,width=1.67,depth=.596){
  const sx=width/1.67,sz=depth/.596;
  const {boards,linen}=piece;
  for(const m of [boards,linen])m.push().translate(f.x,baseY,f.z).rotateY(f.angle).scale(sx,1,sz);
  for(const [x,z] of couchFeet){
    boards.push().translate(x,0,z);
    boards.merge(turnedLeg(.37,.04875,14));
    boards.pop();
  }
  boxC(boards,0,.381,0,1.67,.088,.596,.007);
  const first=linen.count;
  bedLinen(linen,index);
  let pillow;
  if(index%5!==4){
    const turn=Math.sin(index),x=.59+.02*turn,z=.011*turn,angle=.14*turn;
    pillow={f,sx,sz,x,z,angle,first,end:linen.count};
    linen.push().translate(x,.611,z).rotateY(angle);
    for(const upper of [true,false]){
      surface(linen,(u,v,o)=>{
        const x=u*2-1,z=v*2-1,r=Math.sqrt(Math.max(0,(1-x**4)*(1-z**4)));
        const seam=.005*Math.sin(6*x+4*z+index)+.009*(x*z)**4;
        const pinch=.018*Math.sin(14*x-7*z+index)*r*(1-r);
        const hollow=.023*Math.exp(-5*((x+.17)**2+(z-.12)**2));
        o[0]=.175*x*(1-.08*z**6);
        o[1]=seam+(upper?(.081-hollow)*r+pinch:-.054*Math.min(1,r*1.35));
        o[2]=.233*z*(1-.08*x**6);
      },0,0,{us:across,vs:across,flip:upper,aux:[upper?0:.52,0,0,0]});
    }
    linen.pop();
  }
  boards.pop();linen.pop();
  // A woven cover over the bedding, where the room keeps a list of its cloths.
  if(piece.goods){
    if(index%5!==3){const w=piece.goods,all=index%2?covers.plain:[...covers.plain,...covers.fine];
      w.m.makeRotationY(f.angle).setPosition(f.x,baseY,f.z).scale(at.set(sx,1,sz));
      w.coverlet(all[(index*5+3)%all.length],{x:-.17,width:1.12,half:.282,front:.318,bed:.548,drop:.20,seed:index+31,on:(x,z)=>bedHeight(Math.max(-1,Math.min(1,x/.821)),Math.max(-1,Math.min(1,z/.29)),index)});}
  }else if(index%3!==2)cover(piece,f,index,baseY,sx,sz);
  return pillow;
}

// The brown foot and band sit below the glazed lip. Both handles meet the
// body, and the inner profile turns down to the floor of the bowl.
export function bowl({clay,slip},x,y,z,scale=1){
  for(const m of [clay,slip])m.push().translate(x,y,z).scale(scale,scale,scale);
  lathe(clay,[[.053,0],[.054,.011],[.038,.018],[.047,.026],[.096,.04],[.118,.061]],24,{capBottom:true});
  lathe(slip,[[.118,.061],[.127,.075],[.134,.089],[.133,.093],[.129,.095],
    [.125,.093],[.115,.073],[.095,.054],[.039,.036]],24,{capTop:true});
  for(const side of [-1,1]){
    tube(slip,(t,p)=>{
      p[0]=side*(.104+.06*Math.sin(Math.PI*t));
      p[1]=.073+.01*Math.sin(Math.PI*t);
      p[2]=.055*Math.cos(Math.PI*t);
    },t=>.007+.003*(2*t-1)**4,10,6);
  }
  clay.pop();slip.pop();
}

// Draw the pouring lip out opposite the handle and pinch either side
// of it. The inner and outer profiles turn together around a rolled rim.
const mouth=[[.058,.307,0],[.0577,.313,0],[.057,.333,.21],[.061,.348,.65],[.071,.359,.95],
  [.072,.366,1],[.068,.37,1],[.062,.37,1],[.055,.361,.89],
  [.05,.347,.62],[.048,.33,.18],[.04936,.3066,0],[.05,.301,0]];
function pouringLip(u,v,p){
  const f=v*(mouth.length-1),i=Math.min(mouth.length-2,Math.floor(f)),t=f-i;
  const [ra,ya,ka]=mouth[i],[rb,yb,kb]=mouth[i+1];
  const a=tau*u,s=Math.sin(a),c=Math.cos(a),k=ka+t*(kb-ka);
  const forward=Math.max(0,-s),tip=forward**12;
  const r=ra+t*(rb-ra)+k*(.022*tip-.012*forward**2);
  p[0]=r*s-.009*k*tip;
  p[1]=ya+t*(yb-ya)+.006*k*tip;
  p[2]=r*c*(1-.25*k*forward**2);
}

export function pitcher({clay,slip},x,y,z){
  for(const m of [clay,slip])m.push().translate(x,y,z);
  // Split the thrown profile at the slip band. A second cylinder over
  // the clay detached at the shoulder and caught light along both edges.
  const low=[.139,.197],high=[.137,.215];
  lathe(clay,[[.074,0],[.078,.011],[.077,.016],[.056,.025],[.102,.068],
    [.124,.109],[.136,.155],[.1393,.191],low],32,{capBottom:true});
  lathe(slip,[low,[.1385,.207],high],32);
  // Match both tangents where the turning meets the pinched neck.
  lathe(clay,[high,[.13625,.219],[.132,.23],[.123,.245],[.099,.264],
    [.072,.279],[.061,.292],[.05835,.300],[.058,.307]],32);
  surface(clay,pouringLip,32,mouth.length-1,{closedU:true});
  lathe(clay,[[.05,.301],[.0508,.294],[.056,.285],[.069,.273],[.083,.263],[.1,.237]],32);
  lathe(slip,[[.1,.237],[.119,.208],[.123,.165],[.105,.109],[.068,.067]],32,{capTop:true});
  tube(clay,(t,p)=>{
    // Bed both open ends within the fired wall. The narrow upper
    // return slopes down from the rim into the back of the handle.
    p[0]=.056+.069*t+.083*Math.sin(t*Math.PI)+.002*(1-t)**24-.008*t**22;
    p[1]=.35-.121*t+.05*Math.sin(t*Math.PI)+.004*(1-t)**24;
    p[2]=0;
  },t=>.013+.005*(2*t-1)**4-.008*(1-t)**24-.002*t**22,18,9);
  clay.pop();slip.pop();
}

export function diningTable(mb,t,jug,baseY=0){
  const {boards}=mb,first=boards.count;
  for(const m of [boards,mb.clay,mb.slip])m.push().translate(t.x,baseY,t.z).rotateY(t.angle);
  boxC(boards,0,t.height-.022,0,.71,.044,.42,.006);
  for(const [x,z] of tableFeet){
    boards.push().translate(x,0,z);
    // The feet of a table are lion's paws, turned outwards.
    boards.merge(pawLeg(.438,.050).rotateY(Math.atan2(x,z)));
    boards.pop();
  }
  // Describe the occupied part of the board in the same local frame as
  // the turned feet. Both axes turn with the table in each dining room.
  const cupX=-.127,cupZ=.028,scale=.94;
  bowl(mb,cupX,t.height,cupZ,scale);
  const feet=[[cupX,cupZ,.054*scale]];
  if(jug){
    const x=.154,z=-.028;
    pitcher(mb,x,t.height,z);
    feet.push([x,z,.078]);
  }
  for(const m of [boards,mb.clay,mb.slip])m.pop();
  return {s:t,first,end:boards.count,feet};
}
