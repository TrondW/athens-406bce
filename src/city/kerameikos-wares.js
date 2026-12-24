// Interpretive equipment for the firing yard. The shelves hold newly
// thrown ware. A few pots have had bands of slip brushed on before firing.
// Both the board beds and the turntable need a level bearing on this slope.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {finishTurned} from './threshold-crafts.js';
import {handledAmphora} from './market-frames.js';
import {mulberry32} from '../core/rng.js';
import {chamferBox} from '../arch/geom.js';

export const workBoards=[
  // u, v, width, depth, angle, highest ware above the apron
  [-4.48,-1.73,1.58,.86,-.19,.35],
  [4.72,-2.15,2.16,.93,.13,1.00],
  [9.14,-2.61,1.98,.86,-.05,.88],
];
export const wheelSite=[-6.12,-1.94,.43,.837];
export const seatSite=[-6.32,-1.02,.23,.362];

function turn(profile,n=18){
  return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
}

// A raised foot and the return inside the lip are seen both ways up.
const bowl=()=>turn([[.001,.011],[.048,.012],[.052,0],[.062,0],[.062,.018],
  [.054,.022],[.056,.031],[.09,.044],[.134,.078],[.155,.108],[.158,.123],
  [.153,.128],[.146,.126],[.142,.109],[.124,.085],[.08,.056],[.001,.046]]);
// Smooth leather-hard bodies, before the grips are attached. A bright
// line at the rolled lip makes the open vessel legible down the rack.
const rawJar=()=>turn([[.001,.021],[.104,.02],[.12,0],[.145,0],[.149,.037],
  [.269,.195],[.338,.408],[.324,.542],[.276,.640],[.167,.698],
  [.166,.768],[.208,.789],[.201,.826],[.151,.826],[.142,.70],
  [.254,.625],[.304,.452],[.224,.184],[.001,.042]],17);
const rawNeck=()=>turn([[.001,.026],[.108,.019],[.129,0],[.157,0],[.162,.035],
  [.123,.074],[.131,.18],[.226,.478],[.231,.58],[.211,.662],[.09,.749],
  [.087,.873],[.122,.91],[.121,.94],[.078,.94],[.067,.76],[.131,.68],
  [.193,.61],[.178,.44],[.001,.12]],16);
const wetPot=()=>turn([[.001,0],[.136,0],[.134,.034],[.165,.081],
  [.19,.145],[.202,.208],[.206,.236],[.204,.243],[.207,.25],
  [.209,.301],[.21,.333],[.207,.339],[.208,.348],[.206,.355],
  [.19,.357],[.183,.342],[.182,.28],[.18,.187],[.113,.058],[.001,.041]],30);

function paint(g,tone,bands=false){
  const {position:p,normal:n}=g.attributes;
  const clay=new T.Color(tone),slip=new T.Color(0x392620),colors=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
    const inside=n.getX(i)*x+n.getZ(i)*z<-.019;
    const phase=Math.atan2(x,z);
    const shadow=inside ? .25+.59*y*y : .94;
    const bright=shadow*(.96+.06*Math.sin(5*phase+8*y)+.05*Math.sin(103*y));
    const c=bands&&(y<.055||(y>.408&&y<.49)||y>.732)?slip:clay;
    colors.push(c.r*bright,c.g*bright,c.b*bright);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

export function dryingYard(floor){
  const timber=[],ware=[],rnd=mulberry32(406213);
  const clay=[0xcb8459,0xc68159,0xce976f,0xb86e49,0xc9946b,0xb07e5e];
  const forms={bowl:bowl(),amphora:handledAmphora(),jar:rawJar(),neck:rawNeck()};
  function stock(type,x,y,z,scale,invert=false,bands=false){
    const g=forms[type].clone();
    paint(g,clay[Math.floor(rnd()*clay.length)],bands);
    g.scale(scale,scale,scale).rotateY(4*rnd());
    if(invert)g.rotateX(Math.PI);
    g.computeBoundingBox();
    ware.push(g.translate(x,y-g.boundingBox.min.y,z));
  }
  const box=(x,y,z,w,h,d,a=0)=>timber.push(new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z));
  for(const side of [-1,1]){
    const x=side*3.32,z=-4.8,h=floor(x,z);
    for(const offset of [-3.15,0,3.15])for(const edge of [-1,1]){
      const u=x+offset,v=z+edge*.88,low=floor(u,v)-.17,top=h+2.35-edge*.122;
      box(u,(low+top)/2,v,.126,top-low,.126);
      if(edge===1)timber.push(chamferBox(.15,.14,2.3,0.010,1).rotateX(.14).translate(u,h+2.339,z));
      if(offset){
        const run=.545*Math.sign(offset),bottom=h+1.45,rise=top-bottom-.11;
        timber.push(new T.BoxGeometry(Math.hypot(run,rise),.086,.084)
          .rotateZ(Math.atan(rise/run)).translate(u-.5*run,bottom+.5*rise,v));
      }
    }
    for(let k=-5;k<=5;k++)
      timber.push(new T.BoxGeometry(6.58,.055,.226).rotateX(.14).translate(x,h+2.43-k*.033,z+k*.23));
    for(let i=0;i<2;i++){
      const y=h+.79+.68*i;
      for(const offset of [-3.15,0,3.15])box(x+offset,y-.103,z,.132,.087,1.89);
      // Square edges, so that a pot standing over a joint still bears on wood.
      for(let j=-3;j<=3;j++)box(x,y-.03,z+j*.256,6.56,.06,.252);
      // Leave hand space between batches. The second bay carries
      // broad jars, the first smaller bowls turned over for trimming.
      for(let j=0;j<4;j++){
        const cx=x-2.33+1.53*j;
        const kind=(j+2*i+(side>0?3:0))%5;
        if(kind===0){
          for(let k=0;k<4;k++)stock('bowl',cx+(k%3-1)*.388,y,
            z+(k<3?.44:-.06)+.071*rnd(),.88+.15*rnd(),side<0||k%2===0);
        }else if(kind===2){
          stock('jar',cx-.31,y,z+.17,.53+.076*rnd());
          stock('jar',cx+.29,y,z+.08,.56+.063*rnd());
        }else{
          const count=kind===1 ? 2:3;
          for(let k=0;k<count;k++)stock(kind===4?'amphora':'neck',cx+.401*(k-1),y,
            z+.24+.24*rnd(),.48+.09*rnd(),false,kind===4);
        }
      }
    }
  }
  function round(r,h,x,y,z,n=24){
    timber.push(new T.CylinderGeometry(r,r,h,n).translate(x,y-h/2,z));
  }
  const [x,z,r]=wheelSite;
  const axle=floor(x,z)+.48;
  round(.184,.61,x,axle-.078,z);
  round(.279,.067,x,axle-.055,z);
  round(r,.071,x,axle,z,36);
  // The head carries wet clay and concentric scrape marks. Keep their
  // lower rim just inside the timber so the transition cannot shimmer.
  ware.push(paint(wetPot(),0x976447).translate(x,axle,z));
  const marks=turn([[.129,-.002],[.134,.008],[.16,.006],[.164,.004],
    [.197,.004],[.201,.006],[.206,.004],[.268,.003],[.269,-.002]].reverse(),36);
  const p=marks.attributes.position;
  for(let i=0;i<p.count;i++){
    const k=i%9,angle=Math.atan2(p.getX(i),p.getZ(i));
    const d=1+(k<=1 ? .051 : .003)*Math.sin(5*angle+.66*Math.cos(3*angle));
    p.setXYZ(i,p.getX(i)*d,p.getY(i),p.getZ(i)*d);
  }
  finishTurned(marks,marks.parameters.points);
  ware.push(paint(marks,0xb27b52).translate(x,axle,z));
  const [sx,sz,sr]=seatSite,seat=floor(sx,sz)+.362;
  round(sr,.068,sx,seat,sz);
  for(let j=0;j<3;j++){
    const u=sx+.15*Math.sin(j*2*Math.PI/3),v=sz+.15*Math.cos(j*2*Math.PI/3);
    round(.037,seat-floor(u,v)+.024,u,seat-.044,v,8);
  }
  for(const [i,[x,z,w,d,a]] of workBoards.entries()){
    const position=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z+v*Math.cos(a)-u*Math.sin(a)];
    const bed=[-1,1].flatMap(q=>[-1,0,1].map(t=>floor(...position(q*w/2,t*d/2))));
    const y=Math.max(...bed)+.099,low=Math.min(...bed)-.04;
    for(const q of [-1,1]){
      const [u,v]=position(q*(w*.5-.18),0);
      box(u,(low+y-.046)*.5,v,.145,y-.046-low,d-.04,a);
    }
    for(let j=-1;j<=1;j++){
      const [u,v]=position(0,j*d/3);
      box(u,y-.023,v,w,.046,d/3-.004,a);
    }
    function pot(u,v,type,...args){
      const [px,pz]=position(u,v);
      stock(type,px,y,pz,...args);
    }
    if(i===0){
      pot(.41,-.09,'bowl',1.35);
      pot(-.05,-.112,'bowl',1.08,true);
      // A damp lump for the next pot and a pair of broad wooden ribs.
      for(const k of [-1,1]){
        const [u,v]=position(-.488+k*.079,-.167);
        timber.push(new T.CylinderGeometry(.046,.046,.016,14)
          .scale(1,1,3.3+.41*k).rotateY(a+k*.16).translate(u,y+.008,v));
      }
      const [cx,cz]=position(-.44,.176);
      const lump=turn([[.001,0],[.125,0],[.149,.039],[.144,.098],
        [.106,.15],[.057,.166],[.001,.161]],13);
      const p=lump.attributes.position;
      for(let j=0;j<p.count;j++){
        const u=p.getX(j),v=p.getZ(j),h=p.getY(j);
        p.setXYZ(j,1.35*u+.046*h,h*(1+.121*Math.sin(32*u+16*v)),v);
      }
      finishTurned(lump,lump.parameters.points);
      ware.push(paint(lump,0x926448).translate(cx,y,cz));
      // Two soft lengths rolled out for the handles.
      for(const k of [-1,1]){
        const [u,v]=position(.23,.256+k*.046);
        const line=new T.CatmullRomCurve3([[-.363,0],[-.19,.025],[.12,-.008],[.385,.018]]
          .map(([x,z])=>new T.Vector3(x,.0193,z)));
        const loop=mergeGeometries([new T.TubeGeometry(line,12,.020,7),
          ...[0,1].map(t=>new T.SphereGeometry(.020,8,6).translate(...line.getPoint(t).toArray()))]);
        ware.push(paint(loop,0x995f45).rotateY(a).translate(u,y,v));
      }
    }else if(i===1){
      for(let j=0;j<4;j++)pot(-.72+.461*j,.16+.044*rnd(),'amphora',.71+.13*rnd(),false,true);
      for(let j=0;j<4;j++)pot(-.68+.38*j,-.219,'bowl',.93,true);
    }else{
      for(const j of [-1,0,1])pot(.624*j,.125*rnd(),'jar',.747+.09*rnd());
    }
  }
  // Rounded boxes carry no index and cylinders do. A mixed list cannot merge.
  for(const g of timber)if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()]);
  return {timber:mergeGeometries(timber),ware};
}
