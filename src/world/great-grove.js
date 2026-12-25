// Builds the olive orchard of great-grove-plan.js: trees in three forms, the
// ground under them, dry-stone walls, the fenced sacred trees, press house,
// cistern and watch hut. Nothing is picked or pressed yet: the olives are green
// at the end of summer, so the press stands clean and under a cloth.
//
// The beam press with a net of stones is on Attic vases of about 500 BCE (skyphos
// Boston 99.525, dated about 520-510 by the museum; its record was read). A stone roller on a flat bed is the
// plain form for this date; the round mill with two lenses comes later. How
// this press house is laid out is conjectural.
import * as T from 'three';
import {alley,extent,cistern,greatGrove,grovePoint,groveYaw,hut,lane,breaches,ploughed,press,walls,wayIn} from './great-grove-plan.js';
import {declareFinish} from '../materials/finish.js';
import {oliveLooks,orchardOlive} from '../plants/old-olives.js';
import {at,kit as portKit,scatter} from './port-kit.js';
import {hideBehindWall,outline} from './wall-sight.js';
import {boxC,cylinder,lathe} from '../arch/geom.js';
import {kit} from './small-kit.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';
import {hewnVessel} from './hewn-vessel.js';
import {RNG} from '../core/rng.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const NEAR_LEAF=44,NEAR_WOOD=23,HILL=250;
export const tones={wood:[.20,.135,.08],pale:[.36,.265,.16],reed:[.47,.37,.19],clay:[.46,.21,.10],stone:[.335,.32,.285],lime:[.41,.395,.35],hemp:[.41,.31,.17],bark:[.17,.145,.115]};
const {wood,pale,reed,clay,stone,lime,hemp,bark}=tones;

export const shade=(c,k)=>c.map(v=>v*k);
export function blockStone(rng,detail=2){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,v=new T.Vector3(),cuts=[];
  for(let i=0;i<8;i++)cuts.push([new T.Vector3(...rng.sphere()).normalize(),rng.range(.62,.86)]);
  cuts.push([new T.Vector3(0,1,0),.66],[new T.Vector3(0,-1,0),.66]);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);for(const [c,d] of cuts){const o=v.dot(c)-d;if(o>0)v.addScaledVector(c,-o*.93)}p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g;
}
// A fieldstone as it shows in a wall some way off: a rough face with worn
// edges towards +z, eight triangles.
function faceStone(rng){
  const rim=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[x*rng.range(.88,1.04),y*rng.range(.86,1.04),0]);
  const face=rim.map(([x,y])=>[x*rng.range(.66,.84),y*rng.range(.60,.82),rng.range(.75,1.05)]),p=[];
  p.push(...face[0],...face[1],...face[2],...face[0],...face[2],...face[3]);
  // Nobody sees its under edge.
  for(let i=1;i<4;i++){const j=(i+1)%4;p.push(...rim[i],...rim[j],...face[j],...rim[i],...face[j],...face[i])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();
  // Rounded a little, so that light runs over the edges.
  const n=g.attributes.normal;for(let i=0;i<n.count;i++){const v=new T.Vector3(p[3*i]*.45,p[3*i+1]*.45,.55).add(new T.Vector3().fromBufferAttribute(n,i)).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  return g;
}
// Dry-stone work, 2.4 m long: two faces of fitted stones and a cap of slabs.
export const LONG=2.4;
export function wallPiece(seed,far){
  const k=kit('grove wall/'+seed),{rng}=k;
  if(far){
    // The same courses as close by, each stone one worn face to either side.
    // Little of the fill shows between them, and it is stone too, in shade.
    const g=new T.BoxGeometry(LONG,1.16,.56),p=g.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setZ(i,p.getZ(i)*.68);
    k.add(g,shade(stone,.66),[0,.37,0]);
    let y=-.24;[.27,.24,.21,.19,.17,.15].forEach((h,r)=>{
      const depth=.33-.028*r;
      for(const side of [-1,1])for(let x=-LONG/2+rng.range(-.12,.05);x<LONG/2-.05;){
        const w=rng.range(.28,.54)*(1-.05*r),tone=rng.range(.76,1.12),warm=rng.range(-.03,.04);
        k.add(faceStone(rng),[stone[0]*tone+warm,stone[1]*tone,stone[2]*tone-warm],[x+w/2,y+h/2,side*(depth-.09)],[side>0?0:Math.PI,0,rng.range(-.05,.05)],[w*.53,h*.55,.13],.05);
        x+=w*.98;
      }
      y+=h*.93;
    });
    for(let x=-LONG/2;x<LONG/2-.1;){const w=rng.range(.34,.6),tone=rng.range(.86,1.12);k.add(faceStone(rng),lime.map(c=>c*tone),[x+w/2,y-.01,0],[-Math.PI/2,0,rng.range(-.06,.06)],[w*.52,.27,.13],.05);x+=w*.98}
    return k.done();
  }
  let y=-.24;const rows=[.27,.24,.21,.19,.17,.15];
  rows.forEach((h,r)=>{
    const depth=.33-.028*r;
    for(const side of [-1,1]){
      let x=-LONG/2+rng.range(-.12,.05);
      while(x<LONG/2-.05){
        const w=rng.range(.20,.46)*(1-.05*r),g=blockStone(rng),tone=rng.range(.72,1.14),warm=rng.range(-.03,.04);
        k.add(g,[stone[0]*tone+warm,stone[1]*tone,stone[2]*tone-warm],[x+w/2,y+h/2,side*(depth-.13)],[rng.range(-.07,.07),rng.range(-.1,.1),rng.range(-.06,.06)],[w*.72,h*.76,.22],.05);
        x+=w*.98;
      }
    }
    y+=h*.93;
  });
  for(let x=-LONG/2;x<LONG/2-.1;){const w=rng.range(.34,.6),tone=rng.range(.86,1.16);k.add(blockStone(rng),lime.map(c=>c*tone),[x+w/2,y+.05,0],[rng.range(-.05,.05),rng.range(-.2,.2),rng.range(-.05,.05)],[w*.72,.10,.33],.05);x+=w*.98}
  return k.done();
}

// A dry stone wall set out in pieces: true stones close by, their faces beyond.
export function stoneWall(group,name,k,seats,material,{max=300,colors}={}){
  const o={spread:3,cast:true,colors};
  group.add(scatter(`${name}:wall-${k}`,wallPiece(k,false),material,seats,{...o,tier:'near',reach:10}),
    scatter(`${name}:wall-mid-${k}`,wallPiece(k,true),material,seats,{...o,tier:'far',reach:10,max}));
}

// A strip laid on the ground, `rows` points across. dip(t across, along) in metres.
// The colour carries an alpha that frays out, so no edge of the mesh shows.
export function strip(points,width,ground,{point=grovePoint,across=12,step=.6,color,dip=()=>0,lift=.03,soft=.45,ends=1.6}){
  const pos=[],col=[],ix=[],rng=new RNG('grove strip/'+points[0]),line=[],S=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};let run=0;
  for(let i=1;i<points.length;i++){const [a,b]=points[i-1],[c,d]=points[i],L=Math.hypot(c-a,d-b),n=Math.ceil(L/step);for(let j=i>1?1:0;j<=n;j++)line.push([a+(c-a)*j/n,b+(d-b)*j/n,c-a,d-b,run+L*j/n]);run+=L}
  line.forEach(([u,v,du,dv,at],i)=>{
    const l=Math.hypot(du,dv),a=-dv/l,b=du/l,sway=.20*Math.sin(at*.31)+.10*Math.sin(at*.83),q=S(0,ends,Math.min(at,run-at));
    for(let s=0;s<=across;s++){
      const t=s/across*2-1,w=width/2*t+sway,[x,z]=point(u+a*w,v+b*w),k=rng.range(.9,1.08);
      const ragged=.20*Math.sin(at*1.9+(t>0?0:2))+.13*Math.sin(at*4.7+t)+.10*rng.range(-1,1);
      pos.push(x,ground(x,z)+lift+dip(t,i,s),z);col.push(...color(t,i,s).map(c=>c*k),s===0||s===across?0:q*S(1,1-soft,Math.abs(t)+soft*ragged));
      if(i&&s){const e=i*(across+1)+s,o=e-across-1;ix.push(o-1,o,e-1,o,e,e-1)}
    }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));
  g.setIndex(ix);g.computeVertexNormals();
  if(g.attributes.normal.getY(across+3)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals()}
  return g;
}
// Fallen leaves and old shade under a crown.
function litterMap(){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=1024;c.getContext('2d').scale(2,2);const x=c.getContext('2d'),r=new RNG('olive litter');
  const g=x.createRadialGradient(256,256,20,256,256,250);g.addColorStop(0,'rgba(74,60,42,.80)');g.addColorStop(.55,'rgba(88,72,50,.55)');g.addColorStop(1,'rgba(96,80,56,0)');x.fillStyle=g;x.fillRect(0,0,512,512);
  const tones=['#8f8463','#a3946b','#6f6a4d','#b3a47c','#7d6b48','#8b8f74','#5c5138'];
  for(let i=0;i<8200;i++){const d=250*Math.pow(r.random(),.72),a=r.range(0,6.283);if(r.random()<Math.pow(d/250,3))continue;
    x.save();x.translate(256+d*Math.cos(a),256+d*Math.sin(a));x.rotate(r.range(0,6.283));x.globalAlpha=r.range(.55,1);x.fillStyle=r.pick(tones);x.beginPath();x.ellipse(0,0,r.range(1.4,2.2),r.range(.34,.55),0,0,6.283);x.fill();x.restore()}
  const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m;
}
export const look=(name,o={})=>{const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,...o});m.name=name;return m};

function pressHouse(){
  const {w,d}=press,h=2.75,ridge=4.05;
  const parts=portKit(B=>{
    // x runs along the lane wall; the door looks to +x where the lane passes.
    const t=.46,door=1.7,side=(x,z,sx,sz)=>{boxC(B.rubble,x,.05,z,sx+.08,1.5,sz+.08,.02);boxC(B.wall,x,(h+.8)/2,z,sx,h-.8,sz,.01)};
    side(0,-d/2+t/2,w,t);side(0,d/2-t/2,w,t);side(-w/2+t/2,0,t,d-2*t);
    const wing=(d-2*t-door)/2;for(const s of [-1,1])side(w/2-t/2,s*(door/2+wing/2),t,wing);
    boxC(B.timber,w/2-t/2,2.33,0,t+.1,.22,door+.5,.02);boxC(B.wall,w/2-t/2,(h+2.44)/2,0,t,h-2.44,door,.01);
    boxC(B.stone,w/2-.2,-.10,0,.95,.30,door-.05,.02);
    for(const s of [-1,1])boxC(B.timber,w/2-t/2,1.16,s*(door/2-.07),.3,2.15,.13,.015);
    // Leaves of the door folded back inside.
    for(const s of [-1,1]){boxC(B.fittings,w/2-t-.42,1.13,s*(door/2+.03),.82,2.02,.055,.01);for(const y of [.45,1.75])boxC(B.timber,w/2-t-.42,y,s*(door/2-.02),.8,.12,.04,.01)}
    // Gables stepped up under the roof, ridge along x.
    for(const s of [-1,1])for(let i=0;i<6;i++){const y=h+(ridge-h)*i/6;boxC(B.wall,s*(w/2-t/2),y+.105,0,t,(ridge-h)/6+.01,d*(1-(i+.62)/6.2),0)}
    const slope=Math.atan2(ridge-h,d/2),run=Math.hypot(ridge-h,d/2)+.5;
    for(const s of [-1,1]){
      B.roof.push().translate(0,ridge+.10,0).rotateY(s>0?0:Math.PI).rotateX(slope);
      boxC(B.roof,0,0,run/2,w+.8,.06,run,.01);
      for(let x=-w/2-.3;x<=w/2+.31;x+=.42)for(let z=.04;z<run-.1;z+=.62){B.roof.push().translate(x,.035,z).rotateX(Math.PI/2-.05);cylinder(B.roof,.085,.10,0,.64,7);B.roof.pop()}
      B.roof.pop();
      B.timber.push().translate(0,ridge-.02,0).rotateY(s>0?0:Math.PI).rotateX(slope);
      for(let x=-w/2+.6;x<w/2;x+=1.1)boxC(B.timber,x,-.02,run/2,.10,.12,run-.05,.01);
      B.timber.pop();
    }
    boxC(B.timber,0,ridge-.06,0,w+.5,.18,.18,.02);
    for(let x=-w/2-.2;x<w/2+.4;x+=.5){B.roof.push().translate(x,ridge+.11,0).rotateZ(-Math.PI/2);cylinder(B.roof,.13,.15,0,.52,9);B.roof.pop()}
    boxC(B.earth,0,-.02,0,w-.8,.06,d-.8,0);
    // Press bed with its channel and lip, on a block footing.
    B.stone.push().translate(-1.3,0,-.7);boxC(B.stone,0,.2,0,1.25,.42,1.25,.03);
    lathe(B.stone,[[0,.41,1],[.82,.41,1,0,true],[.86,.47],[.86,.60],[.80,.63],[.73,.62],[.70,.55],[.60,.55],[.57,.62],[0,.63]],40);
    boxC(B.stone,.93,.53,0,.34,.13,.24,.03);B.stone.pop();
    boxC(B.stone,.15,.02,-.7,.70,.40,.70,.03);
    // Crushing bed and its stone roller.
    boxC(B.stone,1.6,.30,1.5,1.9,.60,1.0,.04);for(const s of [-1,1])boxC(B.stone,1.6,.66,1.5+s*.45,1.9,.13,.10,.02);
    B.stone.push().translate(1.25,.86,1.5).rotateX(Math.PI/2);lathe(B.stone,[[0,-.36],[.23,-.36],[.255,-.33],[.255,.33],[.23,.36],[0,.36]],28);B.stone.pop();
    B.timber.push().translate(1.25,.86,1.5).rotateX(Math.PI/2);cylinder(B.timber,.035,.035,-.72,.72,9);B.timber.pop();
    // The beam sits in the back wall and rests on a forked post.
    B.timber.push().translate(-w/2+.3,1.28,-.7).rotateZ(.105);boxC(B.timber,2.9,0,0,5.9,.26,.24,.04);B.timber.pop();
    boxC(B.timber,1.9,.78,-.7,.16,1.6,.16,.02);
    // Mats stacked on the bed under a linen cloth.
    B.canvas.push().translate(-1.3,0,-.7);lathe(B.canvas,[[.71,.64],[.67,.78],[.62,1.0],[.57,1.09],[.40,1.13],[0,1.14]],30);for(const [r,y] of [[.60,.70],[.58,.80],[.58,.90],[.57,1.0]])lathe(B.canvas,[[.2,y-.05],[r,y-.045],[r+.03,y],[r,y+.045],[.2,y+.05]],30);B.canvas.pop();
  });
  const k=kit('press gear'),{rng}=k;
  const pithos=(x,z,s)=>k.turn([[0,-.3],[.26,-.28],[.44,.12],[.53,.55],[.48,.95],[.33,1.16],[.29,1.2],[.36,1.25],[.38,1.31],[.33,1.33],[.27,1.28]].map(p=>p.map(v=>v*s)),clay,[x,0,z],[0,rng.range(0,3),0],30);
  for(const [x,z,s] of [[-3.6,2.2,1.05],[-2.5,2.35,.96],[-1.45,2.4,1.0],[-.4,2.42,.86]]){pithos(x,z,s);k.turn([[0,.02],[.40,0],[.42,.035],[.36,.07],[.07,.09],[.055,.14],[0,.15]].map(p=>p.map(v=>v*s)),stone,[x,1.31*s,z],undefined,26)}
  // A net of stones waits by the post.
  for(let i=0;i<9;i++)k.add(blockStone(rng),shade(stone,rng.range(.8,1.1)),[2.5+.34*(i%3)+rng.range(-.04,.04),.12+.21*Math.floor(i/6),-1.4+.3*Math.floor((i%6)/3)],[rng.range(0,3),rng.range(0,3),0],[.21,.16,.18],.05);
  k.cord([[1.75,1.62,-.7],[1.95,1.2,-.72],[2.3,.5,-1.05],[2.7,.3,-1.2]],.018,hemp,20,6);
  for(const [x,z] of [[3.3,2.1],[2.75,2.35]])k.basket(.27,.34,reed,[x,0,z]);
  k.rod([3.65,0,-2.35],[3.9,2.1,-2.62],.022,pale,7);k.rod([3.4,0,-2.4],[3.62,2.3,-2.64],.02,pale,7);
  return {parts,gear:k.done()};
}
function cisternHead(){
  const k=kit('grove cistern'),{rng}=k;
  for(let r=0;r<4;r++)for(let i=0;i<17;i++){const a=(i+r*.5)/17*Math.PI*2;k.add(blockStone(rng),shade(r===3?lime:stone,rng.range(.7,1.02)),[Math.cos(a)*.98,.05+.185*r,Math.sin(a)*.98],[rng.range(-.05,.05),-a,rng.range(-.05,.05)],[r===3?.31:.26,.13,.24*rng.range(.8,1.1)],.05)}
  k.turn([[.80,-1.6],[.80,.66]],[.20,.18,.15],[0,0,0],undefined,26);k.turn([[0,-.95],[.8,-.95]],[.018,.028,.028],[0,0,0],undefined,26);
  // Half of the cover is laid by; a pole and rope lie across the mouth.
  for(let i=0;i<4;i++)k.box(.23,.05,2.0-.12*i,shade(pale,rng.range(.8,1.1)),[.18+.245*i,.76,0],[0,rng.range(-.02,.02),0]);
  k.box(.09,.05,1.3,wood,[.55,.805,0],[0,Math.PI/2*0+.02,0]);
  k.rod([-1.3,.80,.35],[1.2,.86,.25],.035,wood,9);
  k.turn([[0,0],[.13,.01],[.16,.12],[.155,.27],[.17,.30],[.15,.29],[.14,.12],[0,.05]],clay,[-.62,.70,-.82],undefined,22);
  k.cord([[-.62,.99,-.82],[-.5,1.0,-.4],[-.2,.86,.1],[-.1,.86,.31],[-.1,-.3,.36]],.013,hemp,26,6);
  // Trough for the donkey, hewn from one block: chipped, worn and leaking.
  const trough=hewnVessel({seed:'grove trough',half:[.78,.34],height:.50,depth:.33,leaks:[[.31,.34,.09],[-.78,.05,.07]]});trough.translate(-2.5,0,.2);
  const head=k.done(),all=mergeGeometries([head,trough]);head.dispose();trough.dispose();
  return all;
}
export function watchHut(){
  const k=kit('grove hut'),{rng}=k,H=2.1;
  for(const x of [-1.1,1.1])for(const z of [-1,1]){k.rod([x*1.12,-.5,z*1.12],[x,H+1.75-(z>0?.35:0),z],.065,bark,10,.05);k.rod([x*1.1,.3,z*1.1],[x*.2,H-.1,z],.03,bark,7)}
  for(const z of [-1,0,1])k.rod([-1.4,H,z],[1.4,H+.02,z],.055,bark,9);
  for(let i=0;i<17;i++)k.rod([-1.32+i*.165,H+.085,-1.25+rng.range(-.08,.08)],[-1.32+i*.165,H+.085,1.25+rng.range(-.08,.08)],.05,shade(pale,rng.range(.7,1)),7,.04);
  // Reed roof, steep to the weather, tied in courses.
  for(let c=0;c<4;c++)for(let i=0;i<46;i++){const x=-1.5+i*3/45+rng.range(-.03,.03),t=c/4;k.rod([x,H+1.86-.62*t+rng.range(-.02,.02),-1.35+2.35*t],[x+rng.range(-.05,.05),H+1.86-.62*(t+.36),-1.35+2.35*(t+.36)+.1],.017,shade(reed,rng.range(.66,1.12)),4,.008)}
  for(let i=0;i<30;i++){const x=-1.3+i*2.6/29;k.rod([x,H+.12,-1.12],[x+rng.range(-.03,.03),H+1.5,-1.1],.014,shade(reed,rng.range(.6,1)),4)}
  for(const y of [.55,1.2])k.rod([-1.35,H+y,-1.08],[1.35,H+y,-1.08],.022,bark,6);
  ladder(k,[0,-.1,2.1],[0,H+.75,1.18]);
  k.basket(.2,.24,reed,[.85,H+.13,-.6]);k.turn([[0,0],[.1,.01],[.15,.14],[.13,.25],[.05,.33],[.045,.38],[.065,.40]],clay,[.5,H+.13,-.8],undefined,20);
  k.box(1.6,.07,.7,[.36,.29,.20],[-.35,H+.17,-.55]);k.rod([-1.05,H+.12,.9],[-1.0,H+1.9,1.02],.018,wood,7);
  return k.done();
}
export function ladder(k,[x,y,z],[a,b,c],wide=.23){
  const L=Math.hypot(a-x,b-y,c-z),n=Math.floor(L/.31),e=Math.abs(a-x)>Math.abs(c-z)?[0,wide]:[wide,0];
  for(const s of [-1,1])k.rod([x+s*e[0]*1.15,y,z+s*e[1]*1.15],[a+s*e[0]*.85,b,c+s*e[1]*.85],.034,pale,9,.026);
  for(let i=1;i<n;i++){const t=i/n,q=[x+(a-x)*t,y+(b-y)*t,z+(c-z)*t];k.rod([q[0]-e[0]*1.1,q[1],q[2]-e[1]*1.1],[q[0]+e[0]*1.1,q[1],q[2]+e[1]*1.1],.018,wood,7)}
}
const forkProp=()=>{const k=kit('fork prop');k.rod([.75,-.1,0],[0,2.25,0],.052,bark,9,.038);k.rod([.02,2.2,0],[-.10,2.55,.13],.03,bark,8,.02);k.rod([.02,2.2,0],[-.08,2.52,-.14],.03,bark,8,.02);return k.done()};
const sekos=()=>{
  // Hurdles of stakes and withies on a ring of stones, with a boundary stone.
  const k=kit('sekos'),{rng}=k,R=3.1,N=34,open=.35;
  for(let i=0;i<N;i++){const a=open+(Math.PI*2-2*open)*i/(N-1);k.rod([Math.cos(a)*R,-.25,Math.sin(a)*R],[Math.cos(a)*R+rng.range(-.03,.03),1.02+rng.range(-.08,.1),Math.sin(a)*R],.026,bark,7,.018)}
  for(let h=0;h<11;h++){const pts=[];for(let i=0;i<N;i++){const a=open+(Math.PI*2-2*open)*i/(N-1),r=R+(i+h&1?.035:-.035);pts.push([Math.cos(a)*r,.12+.078*h+rng.range(-.012,.012),Math.sin(a)*r])}k.cord(pts,.013,shade(wood,rng.range(.8,1.25)),N*3,5)}
  for(let i=0;i<30;i++){const a=open+(Math.PI*2-2*open)*i/29;k.add(blockStone(rng),shade(stone,rng.range(.8,1.1)),[Math.cos(a)*R,.02,Math.sin(a)*R],[0,rng.range(0,3),0],[.30,.15,.24],.05)}
  k.box(.36,.95,.13,lime,[R+.55,.28,1.15],[0,Math.PI/2,.02]);k.box(.40,.10,.16,lime,[R+.55,.79,1.15],[0,Math.PI/2,.02]);
  return k.done();
};
function yardGear(){
  const k=kit('grove yard'),{rng}=k;
  for(const [x,z,s] of [[0,0,1],[.62,.2,.9],[.2,.66,.95]])k.turn([[0,0],[.05,.02],[.17,.3],[.19,.52],[.13,.70],[.06,.78],[.055,.92],[.075,.95],[.05,.96]].map(p=>p.map(v=>v*s)),shade(clay,rng.range(.85,1.1)),[x,0,z],[rng.range(-.03,.03),0,rng.range(-.03,.03)],24);
  for(let i=0;i<4;i++)k.basket(.29,.13,shade(reed,rng.range(.8,1.1)),[1.7,.0+.11*i,.3]);
  // Two mattocks and an ard against the wall foot.
  for(const z of [-.7,-1.0]){k.rod([2.4,0,z],[1.9,1.35,z],.021,pale,8);k.box(.26,.035,.11,[.05,.045,.042],[1.82,1.33,z],[0,0,.5])}
  k.rod([.2,.12,-2.0],[2.8,.72,-2.1],.06,bark,9,.045);k.rod([.35,.16,-2.0],[-.15,1.0,-2.0],.035,bark,8);k.box(.8,.09,.12,wood,[.1,.05,-2.0],[0,0,.08]);
  return k.done();
}

export function growGreatGrove({engine,ground,collisionWorld}){
  const group=new T.Group();group.name='great-olive-grove';
  const {trees,far}=greatGrove(),all=[...trees,...far],{leaf,bark:skin}=oliveLooks(),pose=new T.Object3D(),up=new T.Vector3(0,1,0),n=new T.Vector3();
  const masonry=declareFinish(look('grove-poros-stone',{roughness:.93}),{kind:'stone'}),soil=declareFinish(look('grove-earth',{roughness:.97,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),{kind:'earth'});
  const kinds=[...new Set(all.map(t=>t.kind))];
  for(const kind of kinds){
    const list=all.filter(t=>t.kind===kind),shape=orchardOlive(kind);
    const seats=list.map(t=>at(t.x,ground(t.x,t.z)-.05,t.z,t.yaw,{sx:t.scale*t.wide,sy:t.scale*t.tall,sz:t.scale*t.wide}));
    const tints=list.map(t=>new T.Color(t.tone,t.tone*1.01,t.tone*.98)),name='great-grove-'+kind;
    const put=(part,geometry,material,o)=>group.add(scatter(name+':'+part,geometry,material,seats,{colors:tints,...o}));
    put('leaf',shape.leaves,leaf,{tier:'near',reach:NEAR_LEAF,cast:true});
    put('leaf-mid',shape.farLeaves,leaf,{tier:'far',reach:NEAR_LEAF,max:HILL+15});
    put('leaf-hill',shape.hillLeaves,leaf,{tier:'far',reach:HILL});
    put('wood',shape.wood,skin,{tier:'near',reach:NEAR_WOOD,cast:true});
    put('wood-mid',shape.farWood,skin,{tier:'far',reach:NEAR_WOOD,max:HILL+15,cast:false});
  }
  for(const t of all){
    const y=ground(t.x,t.z),r={hollow:.62,split:.62,mature:.4,bearing:.27,upright:.23,leaning:.32,young:.12,stump:.6}[t.kind]*t.scale*(t.wide??1);
    collisionWorld?.addCylinder({cx:t.x,cz:t.z,radius:r,minY:y-1,maxY:y+(t.kind==='stump'?.7:3.2),tag:'tree',blocksCamera:false});
  }
  // Leaf litter and shade.
  const disc=new T.CircleGeometry(1,20).rotateX(-Math.PI/2),litter=new T.MeshStandardMaterial({map:litterMap(),transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});litter.name='grove-litter';
  const under=all.filter(t=>t.kind!=='stump').map(t=>{
    const s=(t.kind==='young'?1.5:4.1)*t.scale,e=1.5,y=ground(t.x,t.z);
    n.set(ground(t.x-e,t.z)-ground(t.x+e,t.z),2*e,ground(t.x,t.z-e)-ground(t.x,t.z+e)).normalize();
    pose.position.set(t.x,y+.035,t.z);pose.quaternion.setFromUnitVectors(up,n);pose.rotateY(t.yaw);pose.scale.set(s,1,s);pose.updateMatrix();return pose.matrix.clone();
  });
  const mat=scatter('great-grove:litter',disc,litter,under,{max:420});mat.renderOrder=1;group.add(mat);
  // Lanes and ploughed strips.
  const worn=t=>{const k=1-.16*Math.abs(Math.abs(t)-.42)/.58;return [.50*k,.40*k,.28*k]},rut=t=>-.035*Math.exp(-(((Math.abs(t)-.42)/.2)**2));
  const dark=(t,i,s)=>s&1?[.19,.125,.078]:[.31,.215,.14];
  const earth=[strip([...wayIn.slice(0,3),[lane,97]],3.7,ground,{color:worn,dip:rut}),strip([[3,alley],[lane-1.4,alley]],3.1,ground,{color:worn,dip:rut}),strip([[lane+1.4,alley],[209,alley]],3.1,ground,{color:worn,dip:rut}),
    strip([[86,alley],[106,alley]],13,ground,{across:22,color:()=>[.46,.37,.26],lift:.02,soft:.5,ends:5}),
    ...ploughed.map(p=>strip([[p.u[0],p.v],[p.u[1],p.v]],5,ground,{across:54,step:.45,color:dark,lift:.04,soft:.3,ends:3,dip:(t,i,s)=>(1-Math.abs(t)**6)*(.035*Math.sin(s*1.27+.35*Math.sin(i*.31))+.012*Math.sin(i*2.1+s*5.3)+.012*Math.sin(i*4.7-s*2.9))}))];
  const floor=new T.Mesh(mergeGeometries(earth),soil);earth.forEach(g=>g.dispose());floor.name='great-grove:worn-earth';floor.userData.streetDetailMaxDist=650;floor.receiveShadow=true;floor.renderOrder=1;group.add(floor);
  // Stones kicked to the sides of the ways, and lifted from the ploughing.
  const loose=new RNG('grove pebbles'),pebbles=[],greys=[],drop=(u,v,s)=>{const [x,z]=grovePoint(u,v);pebbles.push(at(x,ground(x,z)+.15*s,z,loose.range(0,6.28),{sx:s,sy:s*loose.range(.5,.8),sz:s*loose.range(.6,1)}));greys.push(new T.Color().setScalar(loose.range(.75,1.2)))};
  for(let i=0;i<620;i++){const q=loose.sign()*loose.range(1.15,2.1),s=.03+.10*loose.random()**3;if(i&1)drop(lane+q,loose.range(1,97),s);else drop(loose.range(4,208),alley+q,s)}
  for(const p of ploughed)for(let i=0;i<70;i++)drop(loose.range(...p.u),p.v+loose.sign()*loose.range(2.5,3.3),.05+.12*loose.random()**2);
  for(const [u,v] of breaches)for(let i=0;i<26;i++)drop(u+loose.range(-2.4,2.4),v+loose.range(-1.7,1.7),loose.range(.10,.24));
  const pebble=blockStone(loose);{const c=new Float32Array(pebble.attributes.position.count*3);for(let i=0;i<c.length;i++)c[i]=stone[i%3];pebble.setAttribute('color',new T.BufferAttribute(c,3));pebble.deleteAttribute('uv')}
  group.add(scatter('great-grove:pebbles',pebble,masonry,pebbles,{colors:greys,max:32}));
  // Walls.
  const near=[[],[],[]],bases=[[],[],[]];let w=0;
  for(const [[a,b],[c,d]] of walls){
    const L=Math.hypot(c-a,d-b),m=Math.round(L/LONG)||1,s=L/m/LONG;
    for(let i=0;i<m;i++){
      const p=grovePoint(a+(c-a)*i/m,b+(d-b)*i/m),q=grovePoint(a+(c-a)*(i+1)/m,b+(d-b)*(i+1)/m),y0=ground(...p),y1=ground(...q),x=(p[0]+q[0])/2,z=(p[1]+q[1])/2;
      const yaw=Math.atan2(p[1]-q[1],q[0]-p[0]),k=w++%3,mu=a+(c-a)*(i+.5)/m,mv=b+(d-b)*(i+.5)/m,fall=Math.min(...breaches.map(e=>Math.hypot(e[0]-mu,e[1]-mv)));
      // Thrown down to a course or two at a breach, and never quite level.
      const stand=fall<1.6?.40:fall<3.8?.70:.92+.13*Math.sin(w*1.7)+.05*Math.sin(w*.41);
      bases[k].push(new T.Color().setScalar(.88+.16*Math.sin(w*2.3)));near[k].push(at(x,(y0+y1)/2-.02,z,yaw,{roll:Math.atan2(y1-y0,L/m),sx:s*1.01,sy:stand}));
      collisionWorld?.addOBB({cx:x,cz:z,halfW:L/m/2+.03,halfD:.34,rotY:yaw,minY:Math.min(y0,y1)-.5,maxY:Math.max(y0,y1)+stand,tag:'grove-wall',blocksCamera:false});
    }
  }
  for(let k=0;k<3;k++){
    stoneWall(group,'great-grove',k,near[k],masonry,{max:420,colors:bases[k]});
  }
  // Fittings, each one merged mesh.
  // The gear of the press and the yard, stakes and ladders in the grain of the finer kit.
  const gear=kitMaterial();
  const set=(name,geometry,material,u,v,yaw=0,{cast=true,level,max}={})=>{
    const [x,z]=grovePoint(u,v),m=new T.Mesh(geometry,material);m.name='great-grove:'+name;m.position.set(x,level??ground(x,z),z);m.rotation.y=groveYaw+yaw;
    m.castShadow=m.userData.castShadow=cast;m.receiveShadow=true;if(max)m.userData.streetDetailMaxDist=max;group.add(m);return m;
  };
  const block=(u,v,hu,hv,h,tag)=>{const [x,z]=grovePoint(u,v),y=ground(x,z);collisionWorld?.addOBB({cx:x,cz:z,halfW:hu,halfD:hv,rotY:groveYaw,minY:y-1,maxY:y+h,tag,blocksCamera:h>2})};
  const corner=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>ground(...grovePoint(press.u+a*press.w/2,press.v+b*press.d/2))),level=Math.max(...corner)+.03;
  const house=pressHouse();for(const p of house.parts)set('press-'+p.key,p.geometry,p.material,press.u,press.v,0,{level});
  set('press-gear',surfaced(house.gear),gear,press.u,press.v,0,{level,max:60,cast:false});
  const hw=press.w/2,hd=press.d/2;
  block(press.u,press.v-hd+.23,hw,.25,3,'grove-press');block(press.u,press.v+hd-.23,hw,.25,3,'grove-press');block(press.u-hw+.23,press.v,.25,hd,3,'grove-press');
  for(const s of [-1,1])block(press.u+hw-.23,press.v+s*(hd+.85)/2,.25,(hd-.85)/2,3,'grove-press');
  block(press.u-1.3,press.v-.7,.9,.85,1.3,'grove-press-bed');block(press.u+1.6,press.v+1.5,.95,.55,1.1,'grove-press-bed');block(press.u-2,press.v+2.4,2.1,.5,1.3,'grove-press-jars');
  set('cistern',surfaced(cisternHead()),gear,cistern.u,cistern.v,0,{max:160});
  {const [x,z]=grovePoint(cistern.u,cistern.v),y=ground(x,z);collisionWorld?.addCylinder({cx:x,cz:z,radius:1.28,minY:y-1,maxY:y+.8,tag:'grove-cistern',blocksCamera:false});block(cistern.u-2.5,cistern.v-.2,.78,.34,.5,'grove-trough')}
  {const water=new T.PlaneGeometry(1.26,.38).rotateX(-Math.PI/2),wet=new T.MeshStandardMaterial({color:0x26302b,roughness:.07});wet.name='trough-liquid';declareFinish(wet,{kind:'plain',water:'trough'});set('trough-water',water,wet,cistern.u-2.5,cistern.v-.2,0,{cast:false,max:60}).position.y+=.445;
    const [x,z]=grovePoint(cistern.u-2.2,cistern.v-.75),y=ground(x,z),damp=new T.CircleGeometry(1,24).rotateX(-Math.PI/2),n=damp.attributes.position.count,c=new Float32Array(n*4);
    for(let i=0;i<n;i++)c.set([.13,.095,.06,i?0:.85],4*i);damp.setAttribute('color',new T.BufferAttribute(c,4));damp.scale(1.25,1,.8);damp.translate(0,.035,0);
    const m=set('trough-damp',damp,soil,cistern.u-2.2,cistern.v-.75,0,{cast:false,max:60});m.position.y=y;m.renderOrder=2}
  set('watch-hut',surfaced(watchHut()),gear,hut.u,hut.v,Math.PI,{max:320});block(hut.u,hut.v,1.15,1.1,1.9,'grove-hut');
  set('yard',surfaced(yardGear()),gear,87.2,50.6,0,{max:70});
  // Props under heavy limbs, ladders left against trees, hurdles round the moriai.
  const old=trees.filter(t=>/hollow|split|mature|leaning/.test(t.kind)),rng=new RNG('grove props'),stays=[],steps=[],rings=[];
  for(const t of old){
    if(t.sacred)rings.push(at(t.x,ground(t.x,t.z),t.z,groveYaw+t.u));
    if(!t.sacred&&rng.random()>.42)continue;
    const a=rng.range(0,6.283),d=1.9*t.scale,x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;stays.push(at(x,ground(x,z),z,-a,{sy:rng.range(.9,1.1)*t.scale}));
  }
  for(const t of trees.filter(t=>t.kind==='bearing').filter((_,i)=>i%16===5)){const a=t.yaw;steps.push(at(t.x+1.35*Math.cos(a),ground(t.x+1.35*Math.cos(a),t.z+1.35*Math.sin(a)),t.z+1.35*Math.sin(a),-a))}
  // Each young tree is tied to a stake, against wind and goats.
  const sk=kit('olive stake');sk.rod([.16,-.3,.05],[.13,1.75,.03],.024,pale,8,.02);for(const y of [.75,1.35])sk.cord([[.15,y,.06],[.05,y+.03,.10],[-.07,y+.02,.03],[-.03,y,-.07],[.10,y-.01,-.02],[.17,y-.02,.03]],.011,hemp,14,5);
  const stakes=trees.filter(t=>t.kind==='young').map(t=>at(t.x,ground(t.x,t.z),t.z,t.yaw));
  group.add(scatter('great-grove:stakes',surfaced(sk.done()),gear,stakes,{max:60,cast:true}));
  const lk=kit('orchard ladder');ladder(lk,[0,-.05,0],[-1.05,3.0,0]);
  group.add(scatter('great-grove:props',surfaced(forkProp()),gear,stays,{max:75,cast:true}),scatter('great-grove:ladders',surfaced(lk.done()),gear,steps,{max:90,cast:true}),scatter('great-grove:sekos',surfaced(sekos()),gear,rings,{max:130,cast:true}));
  engine.addWorld(group,{outsideTemple:true});
  hideBehindWall(engine,group,outline(extent,grovePoint,ground,9));
  return {group,trees,far};
}
