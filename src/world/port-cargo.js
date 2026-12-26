// Goods, gear and desks of the wharves, drawn to be seen from two metres.
// Where they stand is in geo/port-quay.js, with the evidence.
//
// Each wharf's things are merged into one batch per finish. The jars are
// instances, since there are hundreds of them and only three shapes.
import {BoxGeometry,CatmullRomCurve3,Color,CylinderGeometry,Euler,Float32BufferAttribute,IcosahedronGeometry,LatheGeometry,
  Matrix4,Mesh,Object3D,PlaneGeometry,Quaternion,SphereGeometry,TubeGeometry,Vector2,Vector3} from 'three/webgpu';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {RNG} from '../core/rng.js';
import {portMaterial} from './port-model.js';
import {at,scatter} from './port-kit.js';

export const tones={pine:0xb98a58,oak:0x7d5738,dark:0x59402b,rope:0xb59a67,tar:0x4a3b2c,sack:0xc9b083,flax:0xe3d5b4,
  lead:0x74777a,bronze:0xa9793a,marble:0xe9e4d8,stone:0xcfc3a8,clay:0xb86a42,buff:0xd1a878,black:0x1d1a19,willow:0xa67c47,
  straw:0xd6b96e,wheat:0xd9ae5d,barley:0xcdb27a,silver:0xb9bcbd,fish:0x8f9da3,hide:0x8a5636,papyrus:0xe0cfa0,wax:0x6d2a20,
  madder:0x8f4433,blue:0x4d6476,ochre:0xb48d4c,green:0x6d7650,fig:0x54303f,almond:0xa9774a};
const finishes={wood:['timber',.84],cloth:['burlap',.94],rope:['textile-rope',.94],clay:['pottery',.8],stone:['stone:quay',.86],
  metal:['bronze-gear',.5],food:['produce',.9]};

// Collects painted, placed parts and returns one geometry per finish.
export function trays(seed){
  const rng=new RNG('cargo/'+seed),parts={},home=new Matrix4(),pose=new Object3D();
  function add(finish,geometry,colour,p=[0,0,0],r=[0,0,0],scale=1,keepUV=false){
    let g=geometry;
    if(!keepUV)g.deleteAttribute('uv');
    ensureStoneUV(g);
    if(!g.index)g=mergeVertices(g);
    pose.position.set(...p);pose.rotation.set(...r);
    if(typeof scale==='number')pose.scale.setScalar(scale);else pose.scale.set(...scale);
    pose.updateMatrix();
    g.applyMatrix4(pose.matrix).applyMatrix4(home);
    const c=new Color(tones[colour]??colour).multiplyScalar(rng.range(.88,1.1)),n=g.attributes.position.count,v=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(v,i*3);
    g.setAttribute('color',new Float32BufferAttribute(v,3));
    (parts[finish]??=[]).push(g);
  }
  const k={rng,add,
    move(m){home.copy(m)},
    box:(f,w,h,d,c,p,r)=>add(f,new BoxGeometry(w,h,d),c,p,r),
    rod(f,a,b,r,c,sides=7,r1=r){
      const p=new Vector3(...a),q=new Vector3(...b),d=q.clone().sub(p),e=new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize()));
      add(f,new CylinderGeometry(r1,r,d.length(),sides),c,p.add(q).multiplyScalar(.5).toArray(),[e.x,e.y,e.z]);
    },
    cord:(pts,r,c='rope',n=16,sides=5,f='rope')=>add(f,new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),n,r,sides),c),
    turn:(f,profile,c,p,r,sides=18,scale=1)=>add(f,new LatheGeometry(profile.map(([x,y])=>new Vector2(x,y)),sides),c,p,r,scale,true),
    ball:(f,r,c,p,s=1,rot,detail=1)=>add(f,new IcosahedronGeometry(r,detail),c,p,rot,s),
    done(){
      return Object.entries(parts).map(([key,list])=>{
        const geometry=mergeGeometries(list);list.forEach(g=>g.dispose());
        return {key,geometry,material:portMaterial(...finishes[key])};
      });
    }};
  return k;
}

// A soft body: a block drawn towards a ball, pinched where it is tied.
const drawn=(round,a,b,c)=>a*(1-round+round*Math.sqrt(1-b*b/2-c*c/2+b*b*c*c/3));
function soft(w,h,d,round,{ties=[],folds=.012,seed=0,n=7}={}){
  const g=new BoxGeometry(2,2,2,n+4,n,n);
  g.deleteAttribute('uv');g.deleteAttribute('normal');
  const out=mergeVertices(g),p=out.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    let X=drawn(round,x,y,z),Y=drawn(round,y,x,z),Z=drawn(round,z,x,y);
    for(const t of ties){const pull=1-.10*Math.exp(-(((x-t)/.13)**2));Y*=pull;Z*=pull}
    const f=folds*(Math.sin(9*x+5*y+seed)+Math.sin(7*z-6*x+2*seed)+.7*Math.sin(17*y+4*z+seed));
    p.setXYZ(i,(X+f*X)*w/2,(Y+f*Y)*h/2,(Z+f*Z)*d/2);
  }
  out.computeVertexNormals();
  return out;
}
function bale(k,x,y,z,yaw,c){
  const w=.98,h=.56,d=.62;
  const ties=[-.5,.5],round=.40;
  k.add('cloth',soft(w,h,d,round,{ties,folds:.010,seed:k.rng.range(0,6),n:13}),c,[x,y+h/2-.01,z],[0,yaw,0]);
  const C=Math.cos(yaw),S=Math.sin(yaw),on=(u,v,q)=>[x+C*u+S*q,y+h/2-.01+v,z-S*u+C*q];
  for(const t of ties){
    const ring=[];
    for(let i=0;i<=32;i++){
      const e=i%32/4,m=e%2-1,[Y,Z]=e<2?[1,m]:e<4?[-m,1]:e<6?[-1,-m]:[m,-1];
      ring.push(on(drawn(round,t,Y,Z)*w/2,drawn(round,Y,t,Z)*h/2*.912,drawn(round,Z,t,Y)*d/2*.912));
    }
    k.cord(ring,.0125,'rope',64,6);
  }
  // A seam sewn up along the top, and the owner's mark in red.
  k.cord([-.40,-.2,0,.2,.40].map((u,i)=>on(u,h*.492-.05*Math.abs(u)**2-.018*(Math.abs(Math.abs(u)-.2)<.06),.02*(i%2))),.006,'oak',24,4);
  for(const [u,v,a,l] of [[-.05,.02,.5,.16],[.05,.02,-.5,.16],[0,-.02,Math.PI/2,.12]])k.add('cloth',new BoxGeometry(.016,l,.006),0x8a3a2c,on(u,v,d*.497),[0,yaw,a]);
}
// A tied sack lying on its side, or standing open.
export function sack(k,x,y,z,yaw,c='sack',s=1){
  k.add('cloth',soft(.80*s,.33*s,.47*s,.72,{folds:.022,seed:k.rng.range(0,9)}),c,[x,y+.155*s,z],[0,yaw,k.rng.range(-.05,.05)]);
  const C=Math.cos(yaw),S=Math.sin(yaw),e=.40*s;
  k.turn('cloth',[[.10*s,0],[.034*s,.055*s],[.034*s,.075*s],[.075*s,.14*s],[.05*s,.145*s],[0,.09*s]],c,[x+C*(e-.05),y+.16*s,z-S*(e-.05)],[0,yaw,-Math.PI/2],9);
  k.turn('rope',[[.034*s,0],[.044*s,.012],[.034*s,.026]],'rope',[x+C*(e+.0),y+.16*s,z-S*(e+.0)],[0,yaw,-Math.PI/2],8);
}
export function openSack(k,x,z,fill,s=1){
  k.turn('cloth',[[0,0],[.20*s,.01],[.262*s,.09*s],[.268*s,.28*s],[.235*s,.46*s],[.262*s,.50*s],[.285*s,.47*s],[.292*s,.42*s]],'sack',[x,0,z],[0,k.rng.range(0,6),0],16);
  k.turn('food',[[.245*s,.44*s],[.17*s,.50*s],[.08*s,.54*s],[0,.55*s]].reverse(),fill,[x,0,z],[0,0,0],14);
}
function basket(k,x,y,z,r,h,c='willow'){
  const p=[[0,.01],[r*.78,.01]],n=Math.max(5,Math.round(h/.03));
  for(let i=0;i<n;i++){const t=(i+.5)/n,R=r*(.80+.2*t);p.push([R-.006,h*i/n],[R+.012,h*(i+.5)/n])}
  p.push([r+.016,h],[r+.006,h+.02],[r-.014,h],[r*.82,h*.25],[0,h*.2]);
  k.turn('wood',p,c,[x,y,z],[0,0,0],18);
}
export function coil(k,x,z,r,turns=3,layers=2,thick=.026,c='rope'){
  const pts=[];
  for(let j=0;j<layers;j++)for(let i=0;i<=turns*10;i++){
    const t=i/(turns*10),q=j%2?1-t:t,a=(i/10+j*turns)*2*Math.PI;
    const R=r-(turns-1)*thick*1.9*q;
    pts.push([x+R*Math.cos(a),thick*.95+j*thick*1.7,z+R*Math.sin(a)]);
  }
  const e=pts.at(-1);pts.push([e[0]+.3,.05,e[2]+.16],[e[0]+.62,.026,e[2]+.05]);
  k.cord(pts,thick,c,pts.length*2,6);
}
function table(k,w,d,h,c='oak',z=0){
  for(let i=0;i<3;i++)k.box('wood',w,.04,d/3-.008,'pine',[0,h-.02,z+d*((i+.5)/3-.5)]);
  k.box('wood',w-.16,.07,.035,c,[0,h-.075,z+d/2-.06]);k.box('wood',w-.16,.07,.035,c,[0,h-.075,z-d/2+.06]);
  // Three legs ending in paws, as tables are drawn on vases.
  for(const [x,q] of [[-w/2+.12,d/2-.08],[-w/2+.12,-d/2+.08],[w/2-.13,0]]){k.rod('wood',[x,0,z+q],[x*.96,h-.05,z+q],.028,c,7,.036);k.ball('wood',.045,c,[x,.03,z+q+.02],[1,.7,1.3])}
}
export function stool(k,x,z,h=.43,c='oak'){
  for(const a of [-1,1])for(const b of [-1,1])k.rod('wood',[x+a*.19,0,z+b*.16],[x+a*.165,h-.03,z+b*.14],.018,c,7,.023);
  for(const b of [-1,1]){k.rod('wood',[x-.2,h-.03,z+b*.14],[x+.2,h-.03,z+b*.14],.02,c);k.rod('wood',[x-.18,.15,z+b*.15],[x+.18,.15,z+b*.15],.012,c,5)}
  k.add('cloth',soft(.40,.055,.34,.3,{folds:.02,n:5}),['madder','blue','flax','ochre'][k.rng.int(0,3)],[x,h+.012,z]);
}
const bowl=(k,f,x,y,z,r,c,fill)=>{
  k.turn(f,[[0,0],[r*.42,0],[r*.44,.012],[r*.88,r*.42],[r,r*.5],[r*.93,r*.5],[r*.5,r*.2],[0,r*.14]],c,[x,y,z],[0,0,0],16);
  if(fill)k.turn('food',[[0,r*.62],[r*.4,r*.56],[r*.9,r*.44]],fill,[x,y,z],[0,0,0],12);
};
const roll=(k,x,y,z,len,r,c,yaw=0)=>{
  const C=Math.cos(yaw),S=Math.sin(yaw);
  k.rod('cloth',[x-C*len/2,y,z+S*len/2],[x+C*len/2,y,z-S*len/2],r,c,9);
  k.rod('cloth',[x-C*(len/2+.004),y,z+S*(len/2+.004)],[x+C*(len/2+.004),y,z-S*(len/2+.004)],r*.42,'oak',6);
};

const kinds={
  // Goods weighed on boards hung from a beam, as on the Arkesilas cup. The
  // unequal-armed steelyard is centuries later.
  scales(k){
    for(const s of [-1,1]){k.rod('wood',[s*.92,0,-.16],[s*.88,2.24,0],.05,'oak');k.rod('wood',[s*.92,0,.5],[s*.89,1.5,0],.032,'oak');k.rod('wood',[s*.92,0,-.6],[s*.89,1.5,0],.032,'oak')}
    k.rod('wood',[-1.02,2.22,0],[1.02,2.22,0],.05,'pine',9);
    k.cord([[0,2.2,0],[.01,2.08,0],[0,1.95,0]],.014);
    const tilt=.045;
    k.rod('wood',[-.68,1.93-tilt,0],[.68,1.93+tilt,0],.026,'dark',9);k.ball('metal',.05,'bronze',[0,1.95,0]);
    for(const s of [-1,1]){
      const y=.62+s*tilt,x=s*.66;
      k.box('wood',.60,.035,.56,'pine',[x*1.04,y,0]);
      for(const a of [-1,1])for(const b of [-1,1])k.cord([[x,1.92+s*tilt,0],[x*1.04+a*.13,1.3,b*.12],[x*1.04+a*.28,y+.01,b*.26]],.0075,'rope',8,4);
    }
    // Wool on one side, lead weights on the other.
    k.add('cloth',soft(.52,.36,.46,.75,{folds:.045}),'flax',[-.69,.77,0]);
    for(const [x,y,z,s] of [[.62,.70,-.08,.17],[.80,.69,.06,.14],[.60,.69,.14,.12],[.63,.815,-.07,.13]])k.box('metal',s,s*.62,s,'lead',[x,y+.04,z],[0,x*3,0]);
    k.box('wood',.44,.2,.3,'oak',[.12,.10,.40]);
    for(let i=0;i<5;i++)k.box('metal',.075,.05,.075,'lead',[-.02+.075*i,.225,.36+.04*(i%2)],[0,i,0]);
    k.box('wood',.16,.012,.24,'pine',[-.1,.21,.42],[0,.4,0]);
  },
  // Slab with hollows of the standard measures (sekoma), bronze and wooden
  // measures beside it, and a rod to strike the grain level.
  measures(k){
    for(const x of [-.72,.72])k.box('stone',.26,.70,.52,'stone',[x,.35,0]);
    k.box('stone',2.06,.19,.62,'marble',[0,.795,0]);
    let x=-.72;
    for(const r of [.20,.155,.115,.075]){
      k.turn('stone',[[r,.0],[r*1.16,.012],[r*1.2,0]].reverse(),'marble',[x,.889,0],[0,0,0],24);
      k.turn('stone',[[0,.003],[r,.003]].reverse(),0x5d5548,[x,.889,0],[0,0,0],24);
      x+=r+.27;
    }
    k.turn('food',[[0,.03],[.09,.022],[.16,.004]],'wheat',[-.72,.891,0],[0,0,0],14);
    for(const [a,r,h] of [[.62,.07,.15],[.84,.05,.11]]){
      k.turn('metal',[[0,0],[r,0],[r,h*.96],[r*1.12,h],[r*.92,h],[r*.9,.02],[0,.02]],'bronze',[a,.892,-.13],[0,0,0],16);
      k.cord([[a+r,.892+h*.85,-.13],[a+r*1.7,.892+h*.7,-.13],[a+r,.892+h*.3,-.13]],.007,'bronze',8,5,'metal');
    }
    k.rod('wood',[-.3,.905,.2],[.34,.905,.24],.013,'pine');
    k.turn('wood',[[0,.02],[.20,.02],[.21,.34],[.225,.36],[.19,.36],[.18,.06],[0,.06]],'pine',[-1.32,0,.22],[0,0,0],18);
    for(const y of [.06,.29])k.turn('metal',[[.212,0],[.219,.012],[.212,.025]],'bronze',[-1.32,y,.22],[0,0,0],18);
    k.turn('food',[[0,.37],[.1,.35],[.185,.32]],'barley',[-1.32,0,.22],[0,0,0],14);
    openSack(k,1.36,.16,'wheat',.95);
  },
  // Money-changer: board with coin in piles, touchstone, counters, little scales.
  bank(k){
    table(k,1.42,.62,.80,'oak',.05);
    k.add('cloth',new BoxGeometry(.72,.012,.5),'green',[-.2,.808,.07]);
    for(let i=0;i<13;i++){
      const n=k.rng.int(2,9),x=-.48+.085*(i%7)+k.rng.range(-.01,.01),z=-.03+.12*Math.floor(i/7)+k.rng.range(-.02,.02);
      for(let j=0;j<n;j++)k.add('metal',new CylinderGeometry(.0165,.0165,.0052,10),'silver',[x+k.rng.range(-.0025,.0025),.817+.0054*j,z]);
    }
    for(let i=0;i<9;i++)k.add('metal',new CylinderGeometry(.0165,.0165,.005,10),'silver',[-.32+k.rng.range(-.14,.2),.817,.23+k.rng.range(-.05,.05)],[0,0,0]);
    k.box('wood',.40,.022,.26,'dark',[.38,.812,.13],[0,.12,0]);
    for(let i=0;i<5;i++)k.box('stone',.34,.004,.004,'marble',[.38,.825,.05+.04*i],[0,.12,0]);
    for(let i=0;i<11;i++)k.ball('stone',.009,'marble',[.25+.027*i,.829,.05+.04*(i*3%5)],[1,.6,1],undefined,0);
    k.box('wood',.24,.15,.17,'oak',[.50,.875,-.13],[0,-.15,0]);k.box('wood',.26,.03,.19,'pine',[.50,.965,-.13],[0,-.15,0]);
    for(const a of [-1,1])k.box('metal',.02,.17,.18,'bronze',[.50+a*.08,.878,-.13],[0,-.15,0]);
    // Hand scales on their stand.
    k.rod('metal',[-.60,.80,-.10],[-.60,1.10,-.10],.008,'bronze');k.rod('metal',[-.72,1.09,-.10],[-.48,1.10,-.10],.005,'bronze',5);
    k.turn('metal',[[0,0],[.05,0],[.035,.014],[0,.02]],'bronze',[-.60,.80,-.10],[0,0,0],12);
    for(const s of [-1,1]){k.turn('metal',[[0,0],[.036,.008],[.04,.014],[0,.004]],'bronze',[-.60+s*.12,.93,-.10],[0,0,0],12);for(const a of [0,2.1,4.2])k.cord([[-.60+s*.12,1.09,-.1],[-.60+s*.12+.036*Math.cos(a),.943,-.1+.036*Math.sin(a)]],.0022,'rope',2,3)}
    stool(k,.02,-.62);
    k.box('wood',.5,.36,.34,'oak',[.86,.18,-.55],[0,.2,0]);for(const y of [.1,.27])k.box('metal',.515,.03,.35,'bronze',[.86,y,-.55],[0,.2,0]);
  },
  // The clerk who writes up cargoes and the fiftieth, the port duty of 2 per
  // cent (Andoc. 1.133): rolls, waxed tablets, ink and a list on a board.
  scribe(k){
    table(k,1.36,.56,.74,'oak',.05);
    k.add('cloth',new BoxGeometry(.46,.006,.25),'papyrus',[-.12,.745,.08],[0,.06,0]);
    roll(k,-.36,.762,.095,.25,.022,'papyrus',Math.PI/2+.06);roll(k,.12,.762,.065,.25,.022,'papyrus',Math.PI/2+.06);
    for(let i=0;i<9;i++)k.box('cloth',.30-.05*(i%3),.0015,.007,0x3a2c22,[-.13,.7492,.0+.02*i],[0,.06,0]);
    for(let i=0;i<5;i++)roll(k,-.50+.045*(i%3),.768+.042*Math.floor(i/3),-.10+.02*i,.26,.021,'papyrus',.2);
    for(const s of [-1,1]){k.box('wood',.17,.016,.24,'oak',[.40+s*.088,.752,.05],[0,0,s*.06]);k.box('wood',.13,.004,.20,'wax',[.40+s*.088,.763,.05],[0,0,s*.06])}
    k.turn('clay',[[0,0],[.035,0],[.04,.03],[.022,.05],[.028,.055],[.016,.052],[0,.04]],'black',[.24,.745,-.10],[0,0,0],12);
    k.rod('wood',[.24,.79,-.10],[.29,.90,-.13],.004,'straw',4);
    stool(k,-.05,-.60);
    basket(k,.62,0,-.45,.17,.32);for(let i=0;i<8;i++)k.rod('cloth',[.62+.08*Math.cos(i*2.4),.15,-.45+.08*Math.sin(i*2.4)],[.62+.12*Math.cos(i*2.4),.50,-.45+.12*Math.sin(i*2.4)],.019,'papyrus',7);
    // Whitened board on a post.
    k.rod('wood',[-.98,0,-.3],[-.98,1.65,-.3],.035,'oak');k.box('wood',.56,.72,.03,'flax',[-.98,1.36,-.255]);
    for(let i=0;i<9;i++)k.box('wood',.44-.07*(i*3%4)/2,.013,.004,0x3b2a22,[-1.0,1.64-.07*i,-.238]);
  },
  // Samples laid out for buyers: the deigma that gave the place its name.
  samples(k){
    table(k,2.1,.62,.78,'oak',.05);
    k.add('cloth',new BoxGeometry(1.0,.01,.64),'blue',[-.42,.785,.05]);
    ['wheat','barley','almond','fig','wheat','ochre'].forEach((c,i)=>bowl(k,'clay',-.80+.28*(i%3),.79,-.06+.23*Math.floor(i/3),.115,i%2?'black':'clay',c));
    for(let i=0;i<14;i++)k.ball('food',.021,'fig',[-.80+.05*(i%4),.86+.012*(i%3),.17+.03*(i%3)],[1,.8,1],undefined,0);
    for(let i=0;i<4;i++)k.add('cloth',soft(.19,.035,.30,.3,{folds:.03,n:4}),['madder','ochre','green','flax'][i],[.28+.03*(i%2),.80+.034*i,.04],[0,.1*i,0]);
    for(const [x,h,c] of [[.62,.20,'black'],[.78,.17,'clay'],[.90,.22,'black']])k.turn('clay',[[0,0],[.045,0],[.07,h*.3],[.075,h*.52],[.028,h*.8],[.026,h*.92],[.045,h],[.02,h*.95],[0,h*.8]],c,[x,.78,-.05+.12*(x>.7)],[0,0,0],16);
    openSack(k,-.72,-.62,'barley',.9);openSack(k,-.12,-.66,'wheat',.9);basket(k,.95,0,-.50,.24,.27);
    for(let i=0;i<22;i++)k.ball('food',.035,'almond',[.95+.17*Math.cos(i*2.4)*Math.sqrt(i/22),.25+.02*(i%3),-.50+.17*Math.sin(i*2.4)*Math.sqrt(i/22)],[1,.7,.8],[i,i,0],0);
  },
  grain(k){
    for(const z of [-.55,.1,.62])k.rod('wood',[-1.32,.06,z],[1.32,.06,z],.055,'oak',7);
    for(let i=0;i<6;i++)k.box('wood',.38,.03,1.5,'pine',[-1.08+.43*i,.13,0]);
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)sack(k,-.92+.80*i,.145,-.52+.48*j,(j%2)*Math.PI+k.rng.range(-.1,.1),['sack','flax','sack'][(i+j)%3]);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)sack(k,-.50+.84*i,.45,-.32+.52*j,Math.PI*(i%2)+k.rng.range(-.16,.16),'sack');
    for(let i=0;i<2;i++)sack(k,-.38+.70*i,.745,-.08,1.35+k.rng.range(-.2,.2),i?'flax':'sack');
  },
  bales(k){
    const c=['flax',0xb39a70,'sack',0xcdbb95,0xa8855c],s=k.rng.int(0,4);
    for(const z of [-.42,.36])k.rod('wood',[-1.1,.05,z],[1.1,.05,z],.05,'oak');
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)bale(k,-.53+1.05*i,.10,-.37+.70*j,k.rng.range(-.05,.05),c[(s+i*2+j)%5]);
    bale(k,-.42,.64,-.06,.12,c[(s+1)%5]);bale(k,.55,.64,-.02,1.45,c[(s+4)%5]);
  },
  // Pine for oars and masts: Macedonian timber came by licence of king
  // Archelaos (Andoc. 2.11; Meiggs and Lewis 91, 407/6).
  timber(k){
    for(const x of [-1.8,1.8])k.box('wood',.2,.17,1.75,'oak',[x,.085,0]);
    let n=0;
    for(let row=0;row<4;row++)for(let i=0;i<5-row;i++){
      const r=.150+.012*(n%3),y=.33+row*.275,z=(i-(4-row)/2)*.325,x=.16*Math.sin(++n*5),c=n%3===0?0x8d6442:n%3===1?0xa77a4e:0x95683f;
      k.rod('wood',[x-2.65,y,z],[x+2.65,y+.004,z],r,c,12,r*.9);
      for(const s of [-1,1])k.add('wood',new CylinderGeometry(r*(s<0?.985:.885),r*(s<0?.985:.885),.006,12),0xdcb583,[x+s*2.652,y,z],[0,0,Math.PI/2]);
    }
    for(const x of [-1.7,1.6])k.cord([[x,.15,-.92],[x,.75,-.62],[x,1.32,-.02],[x+.02,.75,.62],[x,.15,.92]],.015,'rope',22);
  },
  salt(k){
    for(const [x,z,r] of [[-.68,-.20,.30],[.02,-.26,.33],[.70,-.16,.29],[-.32,.32,.27],[.42,.34,.28]]){
      basket(k,x,0,z,r,.25);
      for(let i=0;i<13;i++){const a=i*2.4,d=r*.66*Math.sqrt(i/13);k.add('food',new SphereGeometry(1,7,5),i%4?'fish':'silver',[x+d*Math.cos(a),.225+.012*(i%4),z+d*Math.sin(a)],[0,a*1.7,0],[.115,.02,.032])}
    }
    k.turn('clay',[[0,0],[.13,0],[.21,.16],[.235,.36],[.19,.52],[.13,.57],[.15,.60],[.12,.60],[.1,.56],[0,.5]],'clay',[1.05,0,.38],[0,0,0],20);
  },
  // Attic painted ware packed in straw for the west.
  ware(k){
    for(const [x,z] of [[-.62,-.05],[.42,.02]]){
      basket(k,x,0,z,.42,.40);
      k.turn('cloth',[[0,.42],[.2,.43],[.40,.36]],'straw',[x,0,z],[0,0,0],14);
      for(let i=0;i<34;i++){const a=i*2.4,d=.38*Math.sqrt(i/34),t=k.rng.range(0,6);k.rod('cloth',[x+d*Math.cos(a)-.08*Math.cos(t),.40+.03*(i%3),z+d*Math.sin(a)-.08*Math.sin(t)],[x+d*Math.cos(a)+.08*Math.cos(t),.44+.02*(i%4),z+d*Math.sin(a)+.08*Math.sin(t)],.004,'straw',3)}
    }
    const krater=(x,y,z,h,r)=>{
      k.turn('clay',[[0,0],[h*.2,0],[h*.2,h*.05],[h*.11,h*.1],[h*.12,h*.15],[h*.36,h*.36],[h*.37,h*.5]],'black',[x,y,z],r,22);
      k.turn('clay',[[h*.37,h*.5],[h*.34,h*.66],[h*.355,h*.82]],'clay',[x,y,z],r,22);
      k.turn('clay',[[h*.355,h*.82],[h*.43,h*.97],[h*.42,h],[h*.36,h*.95],[h*.31,h*.6],[0,h*.3]],'black',[x,y,z],r,22);
      for(const s of [-1,1])k.cord([[x+s*h*.34,y+h*.42,z],[x+s*h*.47,y+h*.5,z],[x+s*h*.44,y+h*.66,z]],.012,'black',8,6,'clay');
    };
    krater(-.62,.40,-.05,.40,[.1,.4,.06]);
    krater(1.0,0,.32,.46,[0,.9,0]);
    for(let i=0;i<7;i++){const a=i*.9,x=.42+.22*Math.cos(a),z=.02+.22*Math.sin(a);bowl(k,'clay',x,.42+.02*(i%2),z,.085,i%3?'black':'clay')}
    krater(.42,.44,.02,.26,[.3,0,.25]);
  },
  hides(k){
    for(const z of [-.3,.3])k.box('wood',1.5,.09,.09,'oak',[0,.045,z]);
    for(let i=0;i<9;i++)k.add('cloth',soft(1.34-.04*i,.095,.88-.02*i,.22,{folds:.04,seed:i*2,n:6}),['hide',0x6d4128,0xa87a52,0xc9b496,0x5b3a28][i%5],[.04*Math.sin(i*3),.125+.062*i,.03*Math.cos(i*2)],[0,.06*Math.sin(i*5),.012*(i%2)]);
    for(const x of [-.34,.34])k.cord([[x,.09,-.47],[x,.42,-.46],[x,.70,-.30],[x,.715,.28],[x,.42,.46],[x,.09,.47]],.014,'rope',24);
  },
  // Egyptian papyrus and sailcloth.
  papyrus(k){
    for(const z of [-.28,.28])k.box('wood',1.5,.09,.09,'oak',[0,.045,z]);
    let y=.20;
    for(let row=0;row<3;row++){for(let i=0;i<4-row;i++)roll(k,.03*Math.sin(i*4+row),y,(i-(3-row)/2)*.235,1.3-.06*(i%2),.115,['flax','papyrus','flax','ochre'][(i+row)%4]);y+=.2}
    for(const x of [-.42,.42])k.cord([[x,.09,-.52],[x,.24,-.49],[x,.72,-.06],[x,.72,.08],[x,.24,.49],[x,.09,.52]],.012,'rope',24);
    basket(k,1.04,0,.1,.22,.34);for(let i=0;i<14;i++){const a=i*2.4,d=.14*Math.sqrt(i/14);k.rod('cloth',[1.04+d*Math.cos(a),.1,.1+d*Math.sin(a)],[1.04+1.3*d*Math.cos(a),.62,.1+1.3*d*Math.sin(a)],.021,'papyrus',7)}
  },
  // Wooden anchor with a lead stock, cable, and an old pierced stone.
  anchors(k){
    k.rod('wood',[-.95,.16,-.1],[.62,.11,-.1],.062,'oak',8,.05);
    k.cord([[.60,.12,-.1],[.46,.14,.12],[.20,.16,.40]],.05,'oak',8,7,'wood');k.cord([[.60,.12,-.1],[.44,.12,-.32],[.16,.10,-.55]],.05,'oak',8,7,'wood');
    for(const z of [.40,-.55])k.rod('metal',[.30,.14,z*.8],[.10,.15,z*1.08],.045,'bronze',6,.012);
    k.box('metal',.15,.13,1.05,'lead',[-.72,.17,-.1],[.08,.05,0]);
    coil(k,-.12,.36,.34,4,3);
    k.turn('stone',[[.07,-.07],[.25,-.08],[.29,0],[.25,.08],[.07,.07],[.055,0],[.07,-.07]],'stone',[.88,.29,.22],[Math.PI/2-.25,0,.3],16,[1,1,1.12]);
  },
  // A sail spread out for mending, half of it over the menders' knees.
  sail(k){
    const g=new PlaneGeometry(3.7,1.9,46,24);g.rotateX(-Math.PI/2);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=Math.min(1,(1.85-Math.abs(x))*3,(.95-Math.abs(z))*3);
      p.setY(i,.02+e*(.045+.04*Math.sin(3.1*x+2.2*z)+.035*Math.sin(5.3*z-2*x+1)+.02*Math.sin(11*x+4*z))+.30*Math.max(0,1-Math.hypot(x+.95,z+.80)*1.7)+.30*Math.max(0,1-Math.hypot(x-.85,z+.80)*1.7));
      p.setX(i,x+.06*Math.sin(4*z));p.setZ(i,z+.06*Math.sin(3*x))}
    g.computeVertexNormals();k.add('cloth',g,'flax');
    k.add('cloth',new BoxGeometry(.5,.012,.4),'ochre',[.3,.12,.35],[.05,.3,0]);
    k.cord([[-1.85,.03,.95],[-1,.035,1.0],[0,.03,.94],[1,.035,1.0],[1.85,.03,.93]],.016,'rope',30);
    coil(k,1.62,-1.0,.21,3,2,.018);basket(k,-.05,0,-1.02,.13,.14);
    for(let i=0;i<5;i++)k.ball('rope',.035,['rope','flax','madder'][i%3],[-.05+.06*Math.cos(i*1.3),.14,-1.02+.06*Math.sin(i*1.3)]);
    stool(k,-.95,-1.17,.40);stool(k,.85,-1.17,.40);
  },
};
export const cargoKinds=kinds;

// Transport jars of the later fifth century. Chian: straight neck, angular
// shoulder, capped toe. Mendean: full belly and flaring foot. Thasian: narrow
// biconical body on a stem. Cf. Grace, Amphoras and the Ancient Wine Trade;
// Lawall, Transport Amphoras and Trademarks (1995). Clays are tinted.
const shapes={
  chian:{h:.80,handle:[.052,.77,.12,.75,.128,.56],p:[[0,.02],[.03,0],[.038,.05],[.036,.07],[.085,.22],[.135,.40],[.150,.50],[.128,.555],[.062,.585],[.05,.62],[.05,.755],[.06,.775],[.06,.80],[.043,.80],[.04,.74]],lip:.80,mark:[.139,.415,.152]},
  mende:{h:.70,handle:[.05,.66,.125,.63,.125,.50],p:[[0,.03],[.062,0],[.066,.02],[.036,.07],[.05,.115],[.14,.23],[.192,.36],[.182,.45],[.11,.52],[.056,.555],[.05,.64],[.066,.675],[.066,.70],[.046,.70],[.042,.63]],lip:.70,mark:[.193,.35,.192]},
  thasos:{h:.75,handle:[.045,.71,.11,.695,.122,.52],p:[[0,.02],[.040,0],[.042,.025],[.026,.06],[.032,.10],[.10,.25],[.158,.40],[.155,.455],[.085,.535],[.047,.575],[.042,.68],[.056,.72],[.056,.75],[.04,.75],[.036,.68]],lip:.75,mark:[.150,.38,.159]},
};
function jar(type,near){
  const {p,handle:[r0,y0,r1,y1,r2,y2],lip}=shapes[type],parts=[],n=near?22:9;
  const paint=(g,c)=>{const t=new Color(c),v=new Float32Array(g.attributes.position.count*3);for(let i=0;i<v.length;i+=3)t.toArray(v,i);g.setAttribute('color',new Float32BufferAttribute(v,3));parts.push(g)};
  paint(new LatheGeometry((near?p:p.filter((_,i)=>i%2||i===p.length-3)).map(([x,y])=>new Vector2(x,y)),n),0xffffff);
  for(const s of [-1,1])paint(new TubeGeometry(new CatmullRomCurve3([[r0,y0],[r1,y1],[(r1+r2)/2+.004,(y1+y2)/2],[r2,y2]].map(([x,y])=>new Vector3(s*x,y,0))),near?12:4,.014,near?7:4),0xf2ece4);
  // Clay stopper, sealed over with pitch.
  const seal=new CylinderGeometry(.044,.044,.02,near?14:7).translate(0,lip,0);
  paint(seal,0x6a5648);
  if(near&&type==='chian')paint(new LatheGeometry([[.0512,.655],[.0512,.672]].map(([x,y])=>new Vector2(x,y)),22),0x7a3a2a);
  if(near&&type==='thasos')paint(new BoxGeometry(.03,.012,.004).translate(.10,.68,.013),0x9b8a78);
  const g=mergeGeometries(parts.map(q=>q.index?q:mergeVertices(q)));
  parts.forEach(q=>q.dispose());
  return g;
}
const clays={chian:[0xc98a5e,0xbf7c52,0xd29a6c],mende:[0xb9704a,0xc27a50,0xa9643f],thasos:[0xb3603f,0xc4714c,0xa85a3e]};
function jarPlaces(kind,rng){
  const type=kind.replace('Row',''),{h}=shapes[type],out=[],put=(x,y,z,lean=0,roll=0)=>out.push([type,at(x,y,z,rng.range(0,6.28)*(lean?0:1)+(lean?rng.range(-.3,.3):0),{pitch:lean,roll})]);
  if(kind.endsWith('Row')){
    // Two ranks leaning on a rail.
    for(let j=0;j<2;j++)for(let i=0;i<4;i++)if(!(j&&i===(type==='mende'?0:3)))put(-.66+.42*i+.1*j,.012,-.02+.30*j,-.20+rng.range(-.03,.03),rng.range(-.05,.05));
  }else{
    for(let i=0;i<5;i++)for(let j=0;j<4;j++)put(-.84+.42*i+rng.range(-.01,.01),.05,-.60+.40*j,0,rng.range(-.03,.03));
    for(let i=0;i<4;i++)for(let j=0;j<3;j++)if(rng.random()<.8)put(-.63+.42*i,.05+h*.585,-.40+.40*j,0,rng.range(-.03,.03));
  }
  return out;
}
Object.assign(kinds,Object.fromEntries(['chian','mende','thasos'].flatMap(t=>[
  // Bed of sand held by poles, with brushwood between the jars.
  [t,k=>{
    for(const z of [-.84,.86])k.rod('wood',[-1.15,.07,z],[1.15,.07,z],.06,'oak',8);
    for(const x of [-1.08,1.08])k.rod('wood',[x,.07,-.9],[x,.07,.9],.055,'oak',8);
    k.box('stone',2.1,.06,1.64,0xc7ab7c,[0,.03,0]);
    for(let i=0;i<40;i++){const x=k.rng.range(-1,1),z=k.rng.range(-.76,.78),a=k.rng.range(0,6);k.rod('wood',[x,.07,z],[x+.24*Math.cos(a),.10,z+.24*Math.sin(a)],.006,'dark',4)}
  }],
  [t+'Row',k=>{
    for(const x of [-.85,.85]){k.rod('wood',[x,0,-.32],[x,.62,-.20],.032,'oak');k.rod('wood',[x,0,-.02],[x,.60,-.20],.026,'oak')}
    k.rod('wood',[-.95,.55,-.19],[.95,.55,-.19],.034,'pine',8);
    k.rod('wood',[-.9,.03,.12],[.9,.03,.12],.024,'dark');
  }],
])));

// All things of one plan, near the eye only.
export function* cargo(root,plan,reach=240){
  const places={chian:[],mende:[],thasos:[]},colours={chian:[],mende:[],thasos:[]},batches=new Map();
  for(const item of plan){
    if(!kinds[item.kind])continue;
    yield;
    if(!batches.has(item.feature))batches.set(item.feature,trays(item.feature));
    const k=batches.get(item.feature),home=at(item.x,item.y,item.z,item.yaw);
    k.move(home);kinds[item.kind](k);
    if(/^(chian|mende|thasos)/.test(item.kind))for(const [type,m] of jarPlaces(item.kind,k.rng)){
      places[type].push(home.clone().multiply(m));
      colours[type].push(new Color(clays[type][k.rng.int(0,2)]).multiplyScalar(k.rng.range(.9,1.12)));
    }
  }
  for(const [feature,k] of batches){yield;for(const {key,geometry,material} of k.done()){
    yield;
    const mesh=new Mesh(geometry,material);
    mesh.name=`port:goods-${feature}:${key}`;
    mesh.castShadow=mesh.userData.castShadow=key!=='food';mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=reach;
    root.add(mesh);
  }}
  const clay=portMaterial('pottery',.8);
  for(const type of Object.keys(places))if(places[type].length){
    yield;
    root.add(scatter(`port:jars-${type}`,jar(type,true),clay,places[type],{colors:colours[type],tier:'near',reach:34,cast:true}),
      scatter(`port:jars-${type}-far`,jar(type,false),clay,places[type],{colors:colours[type],tier:'far',reach:34,max:reach}));
  }
}
