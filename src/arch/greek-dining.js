// Shared fifth-century room furnishings and floor finishes. Geometry
// uses metres. Each building supplies its layout, palette and evidence.
import * as T from 'three/webgpu';
import {boxC,lathe,tube,surface} from './geom.js';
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
  const geo=floor.geometry(),pos=geo.attributes.position;
  const uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    uv[2*i]=pos.getX(i)/1.53;
    uv[2*i+1]=pos.getZ(i)/1.53;
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  return geo;
}

function cover(piece,couch,variant,baseY,sx,sz){
  // A folded runner curves continuously down both sides of the mattress.
  const stripe=variant%3===0?piece.blue:piece.red;
  const base=variant%3===0?piece.red:piece.blue;
  const width=.35+.055*(variant%4);
  const center=-.41+(variant%4)*.058;
  const fall=.272+.026*(variant%5);
  const path=[[-.323,.322],[-.314,.438],[-.306,.515],[-.285,.56],[-.264,.568],
    [.264,.568],[.285,.56],[.306,.515],[.314,.438],[.323,fall]];
  for(const [a,b,m] of [[0,.06,base],[.06,.10,piece.linen],[.10,.81,base],[.81,.90,stripe],[.90,.94,piece.linen],[.94,1,base]]){
    m.push().translate(couch.x,baseY,couch.z).rotateY(couch.angle).scale(sx,1,sz);
    surface(m,(u,v,p)=>{
      const t=a+u*(b-a),idx=(1-v)*(path.length-1);
      const k=Math.min(path.length-2,Math.floor(idx)),f=idx-k;
      const mix=q=>path[k][q]*(1-f)+path[k+1][q]*f;
      const crinkle=.00245*Math.sin(23*t+variant+v*3),drape=Math.max(0,1-Math.min(idx,9-idx)/3);
      p[0]=center+(t-.5)*width+.012*Math.sin(5*v+variant);
      p[1]=mix(1)+crinkle*(1+4*drape)+.029*drape*(t-.5);
      p[2]=mix(0)+crinkle*(1+5*drape);
    },b-a>.3?15:2,path.length-1);
    m.pop();
  }
}

// width and depth are measured along the couch's local axes. The
// Asclepieion and Agora rooms differ in size and surviving clearances.
export const couchFeet=[[-.775,-.233],[-.775,.233],[.775,-.233],[.775,.233]];
export const tableFeet=[[.26,-.136],[-.26,-.136],[0,.136]];
export function couchFrame(piece,f,index,baseY=0,width=1.67,depth=.596){
  const sx=width/1.67,sz=depth/.596;
  const {boards,linen}=piece;
  for(const m of [boards,linen])m.push().translate(f.x,baseY,f.z).rotateY(f.angle).scale(sx,1,sz);
  for(const [x,z] of couchFeet){
    boards.push().translate(x,0,z);
    lathe(boards,[[.039,0],[.043,.024],[.026,.072],[.023,.222],[.05,.28],[.035,.302],[.044,.37]],10);
    boards.pop();
  }
  boxC(boards,0,.381,0,1.67,.088,.596,.007);
  boxC(linen,0,.495,0,1.645,.14,.587,.034);
  if(index%5!==4){
    linen.push().translate(.59+.02*Math.sin(index),.611,.011*Math.sin(index)).rotateY(.14*Math.sin(index));
    // Flatten the centre of a stuffed cloth pillow and pinch its seams.
    const soften=x=>Math.sign(x)*Math.pow(Math.abs(x),.64);
    surface(linen,(u,v,o)=>{
      const phi=Math.PI*v,a=tau*u,edge=Math.sin(phi);
      const x=soften(edge*Math.sin(a)),z=soften(edge*Math.cos(a));
      const pinch=.008*Math.sin(5*a+index)*edge**5;
      o[0]=(.174+pinch)*x;
      o[1]=-.075*Math.cos(phi)+.005*z-.014*v*(1-edge)**2;
      o[2]=(.237+pinch)*z;
    },18,10,{closedU:true});
    linen.pop();
  }
  boards.pop();linen.pop();
  if(index%3!==2)cover(piece,f,index,baseY,sx,sz);
}

// The brown foot and band sit below the glazed lip. Both handles meet the
// body, and the inner profile turns down to the floor of the bowl.
export function bowl({clay,slip},x,y,z,scale=1){
  for(const m of [clay,slip])m.push().translate(x,y,z).scale(scale,scale,scale);
  lathe(clay,[[.053,0],[.054,.011],[.038,.018],[.047,.026],[.096,.04],[.118,.061]],24,{capBottom:true});
  lathe(slip,[[.118,.061],[.127,.075],[.134,.091],[.126,.094],[.115,.073],[.095,.054],[.039,.036],[.001,.036]],24,{capTop:true});
  for(const side of [-1,1]){
    tube(slip,(t,p)=>{
      p[0]=side*(.104+.06*Math.sin(Math.PI*t));
      p[1]=.073+.01*Math.sin(Math.PI*t);
      p[2]=.055*Math.cos(Math.PI*t);
    },.007,10,6);
  }
  clay.pop();slip.pop();
}

export function pitcher({clay,slip},x,y,z){
  clay.push().translate(x,y,z);
  lathe(clay,[[.074,0],[.078,.016],[.056,.025],[.102,.068],[.136,.155],
    [.138,.208],[.123,.245],[.072,.279],[.058,.307],[.059,.347],[.071,.359],
    [.07,.369],[.059,.37],[.05,.347],[.05,.301],[.083,.263],[.1,.237]],32,{capBottom:true});
  tube(clay,(t,p)=>{
    p[0]=.051+.068*t+.083*Math.sin(t*Math.PI);
    p[1]=.35-.121*t+.05*Math.sin(t*Math.PI);
    p[2]=0;
  },.013,18,9);
  clay.pop();
  slip.push().translate(x,y,z);
  lathe(slip,[[.139,.197],[.14,.209],[.137,.215]],32);
  lathe(slip,[[.102,.23],[.101,.241]],24,{capTop:true});
  slip.pop();
}

export function diningTable(mb,t,jug,baseY=0){
  const {boards}=mb;
  for(const m of [boards,mb.clay,mb.slip])m.push().translate(t.x,baseY,t.z).rotateY(t.angle);
  boxC(boards,0,t.height-.022,0,.71,.044,.42,.006);
  for(const [x,z] of tableFeet){
    boards.push().translate(x,0,z);
    lathe(boards,[[.027,0],[.03,.03],[.022,.066],[.025,.375],[.04,.415],[.038,.436]],10);
    boards.pop();
  }
  bowl(mb,-.127,t.height,.028,.94);
  if(jug)pitcher(mb,.154,t.height,-.028);
  for(const m of [boards,mb.clay,mb.slip])m.pop();
}
