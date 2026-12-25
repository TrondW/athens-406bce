// What people wear on top of their clothes, hold and work at. Shapes are in
// metres. Kinds are attested for the time (vases, Agora finds, the Attic
// Stelai); who has which is invented.
//
// bone: a joint, or the number of a tool that a movement carries (2 stands
// still under the person). at: offset from the joint in the resting body.
// hang: stays upright. 'palm' hangs from the closed hand.
import {goatskinBag} from './goatskin-bag.js';
import * as T from 'three';
import {kit,palette} from '../world/house-front-kit.js';
import {load} from './film-loads.js';
import {POLE} from './folk-clips.js';
import {aspis,coarse} from '../sculpt/wares.js';
import {helmet,helmetMaterial} from './helmet.js';
import {boatProps} from './boat-acts.js';

const {wood,pale,clay,buff,soot,lime,straw,green}=palette;
const bronze=[.62,.40,.13],dark=[.16,.075,.03],iron=[.10,.095,.09],marble=[.66,.63,.56],dye=[.98,.98,.98],flour=[.62,.55,.42];
const make=(name,build)=>sex=>{const k=kit('folk/'+name);build(k,sex);return k.done()};
const TAU=Math.PI*2;
// A diphros: four turned legs and a woven seat. The men's body sits further
// forward and higher than the women's: the measures are those of their two poses.
const stool=(k,z=0,h=.455)=>{
  const seat=h+.0165;
  for(const a of [-1,1])for(const b of [-1,1])k.turn([[.001,0],[.016,0],[.013,.05],[.022,.13],[.017,.22],[.024,.33],[.020,h]],wood,[a*.18,0,z+b*.145],[],8);
  for(const b of [-1,1])k.rod([-.19,h-.02,z+b*.145],[.19,h-.02,z+b*.145],.018,wood,6);
  for(const a of [-1,1])k.rod([a*.18,h-.02,z-.155],[a*.18,h-.02,z+.155],.018,wood,6);
  for(let i=0;i<10;i++)k.rod([-.165+.0367*i,seat-.0165,z-.15],[-.165+.0367*i,seat-.0165,z+.15],.0165,straw,5);
};
const shield=(k,i)=>{
  // An aspis, 89 cm across (src/sculpt/wares.js): wood faced with bronze or paint, a device, and inside
  // the leather lining with its arm band and hand cord. The tool's third axis is the outward normal.
  const colour={face:i?dye:bronze,rim:bronze,sign:[[.42,.05,.03],[.70,.66,.55],soot][i],back:[.30,.17,.085]};
  coarse(()=>{for(const [part,g] of aspis(.445,['legs','bull','moon'][i]))k.add(g,colour[part],[0,0,0],[0,0,part==='back'?Math.PI:0],1,.02)},.6);
};
// A flat strap along a curve, its breadth across the body.
const strap=(k,pts,w,t,colour)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n=pts.length>2?18:1,side=new T.Vector3(),out=new T.Vector3(),pos=[],idx=[];
  for(let i=0;i<=n;i++){
    const p=curve.getPointAt(i/n),q=curve.getTangentAt(i/n);out.crossVectors(q,side.set(1,0,0)).normalize();if(out.dot(p.clone().sub(new T.Vector3(0,.1,0)))<0)out.negate();side.crossVectors(q,out).normalize();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(...p.clone().addScaledVector(side,a*w/2).addScaledVector(out,b*t/2).toArray());
    if(i<n)for(let e=0;e<4;e++){const a=4*i+e,b=4*i+(e+1)%4;idx.push(a,a+4,b,b,a+4,b+4)}
  }
  idx.push(0,1,2,0,2,3,4*n,4*n+2,4*n+1,4*n,4*n+3,4*n+2);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  const flat=g.toNonIndexed();flat.computeVertexNormals();k.add(flat,colour,[],[],1,.02);
};
const corslet=k=>{
  // Linothorax: glued linen, shoulder flaps, two rows of feathers.
  const g=new T.CylinderGeometry(.176,.166,.40,30,5,true),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);p.setXYZ(i,p.getX(i)*1.10,y,z*(z>0?.98:.92)+.004*Math.cos(y*9))}
  g.computeVertexNormals();k.add(g,[.72,.67,.55],[0,.06,.008],[],1,.02);
  for(const y of [-.115,.04,.235])k.add(new T.TorusGeometry(.176,.007,5,32),[.35,.05,.03],[0,y,.008],[Math.PI/2,0,0],[1.10,.95,1],.02);
  for(let r=0;r<2;r++)for(let i=0;i<18;i++){const a=(i+.5*r)/18*TAU,x=Math.cos(a)*(.200+.008*(1-r)),z=Math.sin(a)*.180+.008;k.box(.052,.15,.007,r?[.60,.55,.44]:[.72,.67,.55],[x,-.205-.018*r,z],[0,Math.PI/2-a,0])}
  // The yoke: stiff straps from the back over the shoulders, tied to a ring on the chest.
  for(const s of [-1,1]){
    strap(k,[[s*.078,.075,.190],[s*.086,.175,.190],[s*.102,.285,.150],[s*.113,.362,.075],[s*.115,.384,-.015],[s*.108,.335,-.110],[s*.098,.245,-.166],[s*.092,.170,-.168]],.068,.007,[.72,.67,.55]);
    strap(k,[[s*.078,.090,.1965],[s*.079,.102,.1965]],.058,.002,[.35,.05,.03]);
    k.cord([[s*.078,.085,.198],[s*.052,.045,.201],[s*.012,.020,.196]],.0028,[.35,.05,.03],8,5);
  }
  k.add(new T.TorusGeometry(.011,.0028,5,14),bronze,[0,.016,.194],[]);
};
// Felt and leather hats, shaped on the head they sit on: a line from the crown over the edge and back up the
// inside, turned round an oval. sag: how the outer edge droops and waves. tone: [x,y,z,t] => light or dark.
const noise=(a,b,c)=>Math.sin(a*3.1+b*5.3+1.7*Math.sin(c*4.1+a))*.5+Math.sin(a*7.7-c*6.1+b*2.3)*.3+Math.sin(c*13.3+b*11.9-a*9.7)*.2;
const hat=(line,colour,{wide=.103,deep=.127,z=.022,tilt=0,sag=()=>0,tone=()=>1,round=44,steps=34}={})=>{
  const curve=new T.CatmullRomCurve3(line.map(([r,y])=>new T.Vector3(r,y,0)),false,'centripetal'),pos=[],col=[],idx=[],pivot=line[0][1]-.10;
  for(let j=0;j<=steps;j++){
    const q=curve.getPoint(j/steps);
    for(let i=0;i<=round;i++){
      const a=i/round*TAU,s=Math.sin(a),c=Math.cos(a),out=Math.max(0,q.x-1),x=s*(Math.min(q.x,1)*wide+out*.1),z0=c*(Math.min(q.x,1)*deep+out*.1);
      const y=q.y+sag(a,out)+.0016*noise(s*3,q.y*30,c*3),dy=y-pivot;
      const p=[x,pivot+dy*Math.cos(tilt)-z0*Math.sin(tilt),z+z0*Math.cos(tilt)+dy*Math.sin(tilt)];
      const v=tone(a,out,q.y,j/steps)*(1+.10*noise(p[0]*38,p[1]*38,p[2]*38)+.05*noise(p[0]*140,p[1]*140,p[2]*140));
      pos.push(...p);col.push(...colour.map(k=>k*v));
      if(i<round&&j<steps){const n=j*(round+1)+i;idx.push(n,n+round+1,n+1,n+1,n+round+1,n+round+2)}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;for(let j=0;j<=steps;j++){const p=j*(round+1),q=p+round;for(const k of ['X','Y','Z']){const m=(n['get'+k](p)+n['get'+k](q))/2;n['set'+k](p,m);n['set'+k](q,m)}}
  return g.toNonIndexed();
};
const join=(name,shape,more)=>{const k=kit('folk/'+name);more(k);const g=k.done(),out=new T.BufferGeometry();for(const n of ['position','normal','color']){const a=shape.attributes[n].array,b=g.attributes[n].array,c=new Float32Array(a.length+b.length);c.set(a);c.set(b,a.length);out.setAttribute(n,new T.BufferAttribute(c,3))}return out};
// The traveller's hat: a low crown and a broad brim of felt, tied with a cord. Riders of the Parthenon's west
// frieze wear it, and men on the road on many cups.
const petasos=()=>join('petasos',hat([[0,1.828],[.35,1.825],[.72,1.807],[.93,1.772],[1,1.735],[1.12,1.722],[1.55,1.714],[1.92,1.700],[1.945,1.696],[1.90,1.6945],[1.5,1.707],[1.05,1.716],[.96,1.735],[.93,1.76]],[.40,.29,.165],
  {tilt:-.07,sag:(a,o)=>o*(.016*Math.sin(2*a+.6)-.020*Math.cos(a)+.006*Math.sin(5*a+1)),tone:(a,o,y)=>(o<.10&&y<1.76?.72:1)*(o>.80?.86:1)}),
  k=>{const c=[.13,.07,.035],ring=[];for(let i=0;i<=24;i++){const a=i/24*TAU;ring.push([Math.sin(a)*.106,1.7415-.07*Math.cos(a)*.13+.001*i%2,.022+Math.cos(a)*.130])}k.cord(ring,.0036,c,48,5);
    for(const s of [-1,1])k.cord([[s*.101,1.728,.030],[s*.088,1.66,.030],[s*.066,1.585,.062],[s*.030,1.543,.092],[0,1.536,.099]],.0021,c,16,5);k.ball(.0052,c,[0,1.534,.100],[1,1.2,1],[],1);k.cord([[0,1.534,.101],[.006,1.505,.103],[.004,1.478,.106]],.0019,c,6,5)});
// The working man's cap: felt, egg-shaped, of sailors, smiths and Hephaistos himself.
const pilos=()=>hat([[0,1.880],[.16,1.876],[.42,1.853],[.70,1.810],[.90,1.762],[1,1.722],[1.03,1.704],[1.045,1.698],[1.02,1.694],[.97,1.702],[.95,1.73]],[.37,.27,.155],{tilt:-.10,sag:(a,o)=>.004*Math.sin(3*a),tone:(a,o,y)=>y<1.712?.78:1});
// A close cap of leather in four gores with a turned edge, for the bench, the quarry and the deck.
const cap=()=>join('cap',hat([[0,1.838],[.38,1.833],[.74,1.810],[.94,1.770],[1,1.730],[1.01,1.706],[1.05,1.700],[1.055,1.712],[1.03,1.722],[1.0,1.724]],[.25,.145,.075],{tilt:-.13,wide:.101,deep:.126,tone:(a,o,y)=>(1-.35*Math.exp(-(((Math.abs(((a/(Math.PI/2))%1)-.5)-.5)*30)**2)))*(y<1.712?.8:1)}),
  k=>k.ball(.0065,[.16,.09,.045],[0,1.836,.010],[1,.55,1],[],1));
// Jewellery, in the space of the resting woman. Boat-shaped gold earrings with chains and little cones, strings of
// amphora-shaped drops, armlets that end in snakes: all worn in Athens and its neighbours in the later fifth
// century (Williams and Ogden, Greek Gold, 1994, 31-41). Women on the Attic cups wear them at home and at feasts.
const gold=[.92,.60,.17],silver=[.70,.69,.66],garnet=[.30,.025,.03],glassy=[.05,.16,.34];
const earrings=(k,kind)=>{for(const s of [-1,1]){
  const x=s*.0735,y=1.568,z=-.041;k.add(new T.TorusGeometry(.0052,.0006,5,14),gold,[x,y-.0035,z],[0,Math.PI/2,0],1,.03);
  if(kind){k.add(new T.CylinderGeometry(.0056,.0056,.0014,16),gold,[x+s*.0012,y-.0125,z],[0,0,Math.PI/2],1,.03);k.ball(.0021,garnet,[x+s*.0022,y-.0125,z],[.6,1,1],[],1);k.add(new T.ConeGeometry(.0044,.017,10),gold,[x+s*.0008,y-.0265,z],[],1,.03);k.ball(.0019,gold,[x+s*.0008,y-.0362,z],[1,1,1],[],1)}
  else{const boat=[];for(let i=0;i<=10;i++){const a=(i/10-.5)*2.7;boat.push([x+s*.0010,y-.0145-.0078*Math.cos(a)+.0052,z+.0088*Math.sin(a)])}const g=new T.TubeGeometry(new T.CatmullRomCurve3(boat.map(p=>new T.Vector3(...p))),18,1,8),p=g.attributes.position;
    // A tube that swells in the middle, as a boat does.
    const c=new T.CatmullRomCurve3(boat.map(q=>new T.Vector3(...q)));for(let i=0;i<=18;i++){const o=c.getPointAt(i/18),r=.0008+.0031*Math.sin(Math.PI*i/18);for(let j=0;j<=8;j++){const n=i*9+j;p.setXYZ(n,o.x+(p.getX(n)-o.x)*r,o.y+(p.getY(n)-o.y)*r,o.z+(p.getZ(n)-o.z)*r)}}
    g.computeVertexNormals();k.add(g,gold,[],[],1,.03);
    for(let i=-2;i<=2;i++){const q=[x+s*.0010,y-.0200+.0011*i*i,z+.0033*i];k.rod(q,[q[0],q[1]-.0075,q[2]],.00035,gold,4);k.add(new T.ConeGeometry(.0013,.0046,6),gold,[q[0],q[1]-.0092,q[2]],[],1,.03)}}
}};
const round=[[0,1.4360,-.0139],[.0193,1.4369,-.0090],[.0386,1.4395,-.0160],[.0582,1.4435,-.0284],[.0807,1.4484,-.0478],[.0893,1.4536,-.0777],[.0676,1.4585,-.1010],[.0426,1.4625,-.1128],[.0209,1.4651,-.1194]];
const neck=new T.CatmullRomCurve3([...round,[0,1.466,-.12],...round.slice(1).reverse().map(([x,y,z])=>[-x,y,z])].map(p=>new T.Vector3(...p)),true);
const beads=(k,kind)=>{
  k.cord([...Array(48)].map((_,i)=>neck.getPointAt((i%47)/47).toArray()),.0007,kind?[.30,.10,.05]:gold,96,4);
  for(let i=-15;i<=15;i++){const p=neck.getPointAt((1+i*.0135)%1),big=i%2===0;
    if(kind){k.ball(big?.0040:.0029,big?garnet:i%4===1?glassy:gold,[p.x,p.y-.001,p.z+.0012],[1,1,1],[],1)}
    else if(big){k.ball(.0022,gold,[p.x,p.y-.002,p.z+.0008],[1,1,1],[],1);k.add(new T.LatheGeometry([[.0002,-.0112],[.0009,-.0098],[.0023,-.0062],[.0025,-.0042],[.0011,-.0018],[.0012,0]].map(q=>new T.Vector2(...q)),8),gold,[p.x,p.y-.0032,p.z+.0016],[],1,.03)}
    else k.ball(.0013,gold,[p.x,p.y-.0008,p.z+.0004],[1,1,1],[],0)}
};
const band=(k,at,axis,r,turns,wire,colour)=>{ // A spiral round a limb; its two ends are the head and the tail of a snake.
  const y=new T.Vector3(...axis).normalize(),x=new T.Vector3(0,0,1).cross(y).normalize(),z=new T.Vector3().crossVectors(x,y),pts=[],n=Math.round(turns*22);
  for(let i=0;i<=n;i++){const a=i/22*TAU+.6,o=(i/n-.5)*turns*wire*2.6+.0016*Math.sin(a*3)*(i<4||i>n-4?1:0);pts.push(new T.Vector3(...at).addScaledVector(x,Math.cos(a)*r).addScaledVector(z,Math.sin(a)*r).addScaledVector(y,o).toArray())}
  k.cord(pts,wire,colour,n*2,6);const e=pts.at(-1);k.ball(wire*1.9,colour,e,[1,.8,1.3],[],1);k.ball(wire*1.15,colour,pts[0],[1,1,1],[],0);
};
const bracelets=k=>{for(const s of [-1,1])band(k,[s*.500,1.085,.0165],[s*.165,-.147,.094],.0268,s>0?1.55:1.1,.0017,gold)};
const armlets=k=>{for(const s of [-1,1])band(k,[s*.2965,1.2665,-.0625],[s*.739,-.674,-.009],.0400,1.6,.0021,s>0?gold:silver)};
// A traveller's wallet of goatskin on a strap from the right shoulder, resting on the small of the back
// (the pera: Aristophanes, Clouds 924, fr. 292).
const wallet=k=>{
  const c=[.27,.155,.075],d=[.16,.085,.04];
  strapRound(k,[[.134,1.092,-.166],[.078,1.197,-.170],[.021,1.301,-.166],[-.034,1.406,-.152],[-.068,1.468,-.120],[-.089,1.507,-.070],[-.094,1.522,-.010],[-.088,1.512,.045],[-.070,1.472,.122],[-.040,1.415,.166],[.015,1.313,.178],[.071,1.208,.168],[.127,1.104,.157],[.170,1.030,.110],[.205,.985,.045],[.216,.972,-.030],[.196,1.000,-.092],[.165,1.045,-.140]],.020,.0032,d);
  const g=new T.SphereGeometry(1,22,16),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),low=y<0?1+.16*-y:1-.10*y;p.setXYZ(i,Math.sign(x)*Math.abs(x)**.72*.122*low+.004*noise(x*2,y*2,z*2),Math.sign(y)*Math.abs(y)**.78*.105,z*.046*(1+.35*Math.max(0,-y))+.004*noise(x*4,y*3,1))}
  g.computeVertexNormals();k.add(g,c,[.125,1.010,-.205],[.10,.62,-.16],1,.04);
  // The flap with its toggle.
  const f=new T.SphereGeometry(1,20,8,0,TAU,0,Math.PI*.52),q=f.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i);q.setXYZ(i,Math.sign(x)*Math.abs(x)**.72*.118,y*.110-.010*(z<0?1:0)*(1-Math.abs(x)),z*.052+.003*noise(x*3,y*3,z))}
  f.computeVertexNormals();k.add(f,d.map(v=>v*1.25),[.125,1.010,-.205],[.10,.62,-.16],1,.04);
  k.rod([.093,.998,-.252],[.108,1.003,-.262],.0045,[.62,.55,.40],6);
};
const strapRound=(k,pts,w,t,colour)=>{ // Closed, lying flat on the body.
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),true),mid=new T.Vector3();pts.forEach(p=>mid.add(new T.Vector3(...p)));mid.divideScalar(pts.length);
  const n=64,pos=[],idx=[],side=new T.Vector3(),out=new T.Vector3();
  for(let i=0;i<=n;i++){const p=curve.getPointAt(i/n%1),q=curve.getTangentAt(i/n%1);out.copy(p).sub(mid);out.addScaledVector(q,-out.dot(q)).normalize();side.crossVectors(q,out).normalize();
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(...p.clone().addScaledVector(side,a*w/2).addScaledVector(out,b*t/2).toArray());
    if(i<n)for(let e=0;e<4;e++){const a=4*i+e,b=4*i+(e+1)%4;idx.push(a,a+4,b,b,a+4,b+4)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);const flat=g.toNonIndexed();flat.computeVertexNormals();k.add(flat,colour,[],[],1,.03);
};
// A drawstring bag for knucklebones, a shopping net with leeks and cheese: what hands hold on Attic cups.
const phormiskos=k=>{const c=[.34,.17,.09];k.cord([[.006,.0,0],[.010,-.05,.002],[0,-.105,0],[-.010,-.05,-.002],[-.006,0,0]],.0019,[.15,.08,.04],16,5);
  const g=new T.LatheGeometry([[.001,-.235],[.028,-.232],[.045,-.205],[.046,-.175],[.030,-.140],[.013,-.112],[.012,-.106],[.022,-.090],[.024,-.084],[.018,-.086],[.004,-.108]].map(p=>new T.Vector2(...p)),20),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i),f=1+.10*Math.sin(a*7)*T.MathUtils.smoothstep(y,-.19,-.10);p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f)}
  g.computeVertexNormals();k.add(g,c,[],[],1,.05);k.add(new T.TorusGeometry(.0135,.0022,5,16),[.15,.08,.04],[0,-.109,0],[Math.PI/2,0,0])};
const net=k=>{const c=[.52,.43,.27],r=y=>.105*Math.sqrt(Math.max(0,1-((y+.27)/.135)**2))+.004;
  k.cord([[.012,.0,0],[.050,-.09,.01],[.040,-.165,.03]],.0035,c,10,5);k.cord([[-.012,.0,0],[-.050,-.09,-.01],[-.040,-.165,-.03]],.0035,c,10,5);
  for(const w of [-1,1])for(let i=0;i<11;i++){const p=[];for(let j=0;j<=9;j++){const y=-.160-.243*j/9,a=i/11*TAU+w*j*.20;p.push([Math.cos(a)*r(y),y,Math.sin(a)*r(y)])}k.cord(p,.0013,c,14,3)}
  k.add(new T.TorusGeometry(.066,.0034,5,22),c,[0,-.163,0],[Math.PI/2,0,0]);
  k.ball(.060,[.80,.73,.55],[.018,-.345,.012],[1,.62,1],[],2);for(let i=0;i<5;i++)k.ball(.027,[.52,.20,.17],[-.045+.026*i,-.295+.012*(i%2),(i%2?.036:-.036)],[1,.9,1],[],1);
  for(let i=0;i<4;i++)k.rod([-.02+.012*i,-.30,-.03],[-.055+.035*i,-.075-.02*(i%2),-.02+.02*i],.0075,[.58,.62,.36],6,.011)};
const scythian=k=>{ // A soft pointed cap with a neck flap.
  k.turn([[.001,.30],[.018,.292],[.045,.235],[.082,.175],[.108,.11],[.116,.06],[.110,.058]],[.28,.16,.07],[0,-.02,-.012],[-.22,0,0],20);
  for(let i=0;i<9;i++){const a=Math.PI*(.98+i/8*1.04);k.rod([Math.cos(a)*.108,.07,Math.sin(a)*.112],[Math.cos(a)*.115,-.085,Math.sin(a)*.112-.01],.024,[.28,.16,.07],5,.019)}
};
const spear=k=>{k.rod([0,0,0],[0,2.18,0],.0125,pale,8,.010);k.rod([0,-.02,0],[0,.20,0],.0135,bronze,6,.012);k.rod([0,2.16,0],[0,2.24,0],.012,iron,8,.011);k.add(new T.ConeGeometry(.024,.24,4),iron,[0,2.35,0],[],[1,1,.32],.03)};
const ring=(k,r,n,c,y,h)=>{for(let i=0;i<n;i++){const a=i*2.4,d=r*Math.sqrt(k.rng.random());k.rod([Math.cos(a)*d*.35,h,Math.sin(a)*d*.35],[Math.cos(a)*d,y,Math.sin(a)*d],.004,c,4,.003)}};

// Field stones: broken limestone, flat faces and blunt corners.
const rubble=(k,p,[w,h,d],r)=>{
  const g=new T.IcosahedronGeometry(1,1),q=g.attributes.position,s=k.rng.range(0,99),v=k.rng.range(.62,1.05);
  for(let i=0;i<q.count;i++){const a=[q.getX(i),q.getY(i),q.getZ(i)],m=1+.10*Math.sin(s+a[0]*3.1+a[1]*4.7+a[2]*2.3);const b=a.map(x=>Math.sign(x)*Math.min(.78,Math.abs(x)*1.12)*m/.78);q.setXYZ(i,b[0]*w/2,b[1]*h/2,b[2]*d/2)}
  g.computeVertexNormals();k.add(g,[.235*v,.210*v,.165*v],p,r,1,.10);
};
// A bush of dark berries, for hands and baskets.
const grapes=(k,r,h,n,[x,y,z]=[0,0,0],wide=1)=>{for(let i=0;i<n;i++){const t=i/n,a=i*2.4,d=r*Math.sqrt(1-t*.9)*(.55+.45*k.rng.random());k.ball(k.rng.range(.011,.015),k.rng.random()<.2?[.16,.15,.05]:[.050,.012,.034],[x+Math.cos(a)*d*wide,y-h*t,z+Math.sin(a)*d],[1,1,1],[],1)}};
const picker=(k,[x,y,z],r,h,fill)=>{
  k.basket(r,h,[.36,.26,.12],[x,y,z],{flare:.20});for(const s of [-1,1])k.cord([[x+s*r*1.02,y+h-.02,z-.06],[x+s*r*1.16,y+h+.09,z],[x+s*r*1.02,y+h-.02,z+.06]],.010,dark,8,5);
  if(fill){k.ball(r*1.02,[.040,.014,.028],[x,y+h*.86,z],[1.02,.40,1.02],[],2);for(let i=0;i<46;i++){const a=i*2.4,d=r*1.0*Math.sqrt(i/46);k.ball(.018,i%6===2?[.17,.16,.05]:i%3?[.050,.012,.034]:[.085,.022,.050],[x+Math.cos(a)*d,y+h*.86+r*.40*Math.sqrt(Math.max(0,1-(d/r/1.05)**2)),z+Math.sin(a)*d],[1.1,.9,1.1],[],1)}
    for(let i=0;i<5;i++)k.ball(.05,[.12,.17,.04],[x+Math.cos(i*1.9)*r*.8,y+h*1.06,z+Math.sin(i*1.9)*r*.8],[1.2,.10,.9],[.3*i,i,.2],0)}
};
const amphora=(k,s=1)=>{k.turn([[.001,-.40],[.028,-.395],[.035,-.32],[.10,-.12],[.135,.06],[.115,.17],[.05,.225],[.043,.33],[.055,.345],[.05,.35],[.035,.33],[.001,.30]].map(p=>p.map(v=>v*s)),clay,[],[],24);for(const e of [-1,1])k.cord([[e*.045*s,.32*s,0],[e*.10*s,.29*s,0],[e*.105*s,.18*s,0]],.011*s,clay,8,6)};
// Plaited from straw, a wide brim that droops a little.
const strawHat=k=>{
  const c=[.50,.375,.17];k.turn([[.001,.250],[.045,.246],[.085,.215],[.104,.150],[.112,.128],[.190,.108],[.262,.086],[.268,.080],[.190,.098],[.108,.116]],c,[0,-.012,0],[],34);
  for(let i=0;i<9;i++)k.add(new T.TorusGeometry(.122+i*.017,.0042,4,40),i%2?[.42,.30,.13]:c,[0,.115-.0021*i-.00025*i*i,0],[Math.PI/2,0,0]);
  for(let i=0;i<5;i++)k.add(new T.TorusGeometry(.104-.013*i-.002*i*i,.004,4,30),i%2?c:[.42,.30,.13],[0,.158+.018*i,0],[Math.PI/2,0,0]);k.add(new T.TorusGeometry(.108,.006,5,30),dark,[0,.128,0],[Math.PI/2,0,0]);
};

/** Woollen cloth for a veil: matt in every light, its threads finer than the eye. Pots and planks share another. */
function veilWool(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});m.name='veil-wool';m.userData.keepShader=true;
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWool;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWool=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWool;')
      .replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=1.+.05*sin(vWool.x*31.+2.*sin(vWool.y*17.))*sin(vWool.y*23.+vWool.z*19.);`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      reflectedLight.directSpecular*=.06;reflectedLight.indirectSpecular*=.06;`);
  };
  return m;
}

// Outline of the woollen gown, centimetres from an axis 5 cm behind the body: heights from 1.46 m down by 4 cm, turning from the back by 15 degrees.
const VEILED=[[14.0,14.7,15.7,16.7,17.5,17.8,17.1,15.7,13.6],[14.5,15.4,16.7,18.2,20.0,21.3,20.6,19.0,17.1],[15.1,16.2,18.1,20.4,23.4,25.8,25.3,23.1,21.2],[15.8,17.2,19.6,22.9,26.7,29.3,29.0,26.6,24.6],[16.4,18.0,21.0,25.6,29.6,31.0,30.7,28.8,27.1],[16.9,18.6,22.0,27.7,31.0,31.0,30.8,29.5,28.4],[17.1,18.7,22.2,28.3,31.0,31.0,30.6,29.3,28.4],[17.0,18.3,21.4,27.1,31.0,31.0,30.1,28.5,27.8],[16.2,17.1,19.5,24.6,31.0,31.0,29.0,27.6,27.2],[14.6,15.2,17.1,21.6,27.9,29.1,27.0,26.4,26.5],[12.9,13.4,14.8,18.4,23.6,25.0,24.0,24.1,24.6],[12.0,12.3,13.7,16.3,19.8,21.1,21.1,21.5,21.9],[12.1,12.3,13.7,15.8,18.2,19.4,19.9,20.3,20.6]];

export const props={
  ...Object.fromEntries(Object.entries(boatProps).map(([n,[bone,far,build]])=>[n,{bone,sex:'men',far,make:make(n,build)}])),
  // The land: see field-work.js. Pruning hook and two-pronged hoe are types
  // known from the Attic countryside; the shapes here are general.
  strawHat:{bone:'Head',far:110,at:[0,.045,.022],make:make('strawHat',strawHat)},
  faceHat:{bone:0,far:60,make:make('faceHat',k=>{const g=kit('folk/faceHat/in');strawHat(g);k.add(g.done(),[.50,.375,.17],[0,-.08,.115],[Math.PI/2-.25,0,0],1,.02)})},
  hook:{bone:0,far:16,make:make('hook',k=>{k.rod([0,-.06,0],[0,.045,0],.0115,wood,7,.0095);k.cord([[0,.045,0],[0,.10,.004],[0,.145,.026],[0,.165,.060],[0,.160,.082]],.0052,iron,12,4)})},
  bunch:{bone:1,far:20,make:make('bunch',k=>{k.rod([0,-.01,0],[0,.075,0],.0032,green,5);grapes(k,.050,.165,58,[0,-.012,.02])})},
  groundBasket:{bone:2,far:60,make:make('groundBasket',k=>picker(k,[.40,0,.24],.205,.27,true))},
  // The winnower's: half full of threshed barley.
  groundGrain:{bone:2,far:60,make:make('groundGrain',k=>{picker(k,[.40,0,.225],.185,.21,false);k.ball(.165,[.55,.38,.15],[.40,.125,.225],[1,.34,1],[],2);for(let i=0;i<34;i++){const a=i*2.4,d=.15*Math.sqrt(i/34);k.ball(.007,[.66,.48,.21],[.40+Math.cos(a)*d,.125+.056*Math.sqrt(Math.max(0,1-d*d/.0272)),.225+Math.sin(a)*d],[1.6,.8,.9],[0,a,0],0)}})},
  emptyBasket:{bone:2,far:60,make:make('emptyBasket',k=>picker(k,[.40,0,.24],.205,.27,false))},
  shoulderBasket:{bone:'R_UpperArm',hang:[-.055,.115,.0],far:90,make:make('shoulderBasket',k=>picker(k,[0,0,0],.205,.25,true))},
  tipBasket:{bone:0,far:50,make:make('tipBasket',k=>picker(k,[0,-.14,0],.205,.27,false))},
  tipJar:{bone:0,far:50,make:make('tipJar',k=>amphora(k,.9))},
  mattock:{bone:0,far:60,make:make('mattock',k=>{k.rod([0,-.13,0],[0,1.02,0],.0145,pale,8,.017);k.box(.075,.055,.050,iron,[0,.985,0]);for(const s of [-1,1])k.rod([s*.024,.985,-.01],[s*.038,.945,.235],.012,iron,5,.004)})},
  // An ard with its yoke (Hesiod, Works and Days 427-436, 467-469): stilt, share-beam, a bent beam of holm
  // oak, the yoke on two necks. He holds the stilt as a walker holds his staff. Its shape is that of the
  // teams on Attic black-figure cups, from memory; the oxen stand where TEAM in beasts.js puts them.
  ard:{bone:2,far:150,make:make('ard',k=>{
    const x=-.34;k.cord([[x-.02,1.07,.17],[x,.92,.24],[x,.45,.52],[x,.06,.80]],.024,wood,18,7);k.rod([x-.02,.93,.24],[x-.02,1.12,.13],.021,pale,7);
    k.rod([x,.07,.70],[x,-.05,1.50],.042,wood,8,.026);k.rod([x,-.01,1.34],[x,-.07,1.62],.030,iron,6,.007);
    k.cord([[x,.05,.92],[x,.34,1.02],[x,.60,1.35],[x,.78,2.0],[x,.88,2.8],[x,1.05,3.50]],.034,wood,30,8);k.rod([x,.02,1.10],[x,.42,1.12],.016,pale,6);
    k.cord([[x-.80,1.08,3.46],[x-.50,1.16,3.46],[x-.2,1.09,3.46],[x,1.08,3.46],[x+.2,1.09,3.46],[x+.50,1.16,3.46],[x+.80,1.08,3.46]],.036,wood,36,8);
    for(const e of [-1,1])for(const d of [-.17,.17])k.rod([x+e*.5+d,1.17,3.46],[x+e*.5+d*1.15,.74,3.44],.013,pale,6);
    for(let i=0;i<4;i++)k.add(new T.TorusGeometry(.052,.009,5,14),[.20,.13,.075],[x-.03+.02*i,1.07,3.47],[0,Math.PI/2,.3*(i%2)]);
  })},
  fieldStone:{bone:0,far:40,make:make('fieldStone',k=>rubble(k,[0,0,0],[.33,.20,.25],[.1,.3,.05]))},
  stoneHeap:{bone:2,far:60,make:make('stoneHeap',k=>{for(let i=0;i<13;i++){const a=i*2.4,d=.09+.085*Math.sqrt(i);rubble(k,[-.42+Math.cos(a)*d,.05+(i<4?.12:0),.45+Math.sin(a)*d*.7],[k.rng.range(.18,.32),k.rng.range(.11,.17),k.rng.range(.15,.24)],[k.rng.range(-.25,.25),i*2,k.rng.range(-.2,.2)])}})},
  wellRope:{bone:2,far:40,make:make('wellRope',k=>{k.cord([[0,1.17,.29],[0,1.07,.44],[0,.985,.60],[0,.60,.80],[0,-.35,.88]],.0095,[.41,.31,.17],24,6);k.cord([[0,1.15,.28],[.03,.75,.22],[.06,.25,.24],[.10,.02,.30],[.24,.012,.34],[.28,.012,.22],[.14,.012,.16],[.06,.014,.27],[.20,.018,.36]],.0095,[.41,.31,.17],34,6)})},
  cup:{bone:0,far:26,make:make('cup',k=>{k.turn([[.001,-.028],[.030,-.028],[.036,-.012],[.052,.022],[.050,.040],[.045,.038],[.045,.018],[.001,-.014]],soot,[],[],22);k.cord([[.05,.026,0],[.080,.022,0],[.078,-.004,0],[.044,-.004,0]],.0052,soot,8,5)})},
  // Seven strings over a tortoise shell, arms of horn and a yoke.
  lyre:{bone:0,far:40,make:make('lyre',k=>{
    k.ball(.125,[.15,.085,.035],[0,0,-.025],[.92,1.12,.42],[],3);k.ball(.120,[.50,.41,.27],[0,0,.012],[.92,1.12,.10],[],3);
    for(const s of [-1,1])k.cord([[s*.075,.07,0],[s*.125,.19,.012],[s*.118,.33,.004],[s*.082,.44,-.014]],.0105,[.46,.36,.21],14,7);
    k.rod([-.135,.405,0],[.135,.405,0],.0085,wood,8);for(let i=0;i<7;i++){const x=-.036+.012*i;k.rod([x*.7,-.085,.030],[x,.405,.010],.0011,[.62,.55,.42],4);k.add(new T.TorusGeometry(.0105,.0045,5,9),dark,[x,.405,0],[0,Math.PI/2,0])}k.box(.075,.010,.018,wood,[0,-.045,.030]);
  })},
  // A lamp with its wick alight, on the flat of the hand.
  handLamp:{bone:0,far:60,make:make('handLamp',k=>{k.turn([[.001,0],[.034,.002],[.052,.014],[.050,.028],[.026,.034],[.024,.026],[.001,.022]],[.34,.13,.07],[0,.004,0],[],18);k.box(.022,.016,.040,[.34,.13,.07],[0,.024,.058]);k.ball(.009,[6,2.6,.5],[0,.050,.076],[.75,2.1,.75],[],2)})},
  // Tools the movements carry.
  broom:{bone:0,make:make('broom',k=>{k.rod([0,.16,0],[0,1.42,0],.0125,pale,7);ring(k,.10,54,straw,-.015,.30);k.add(new T.TorusGeometry(.028,.008,5,12),dark,[0,.27,0],[Math.PI/2,0,0])})},
  pestle:{bone:0,make:make('pestle',k=>{k.turn([[.001,0],[.032,.006],[.036,.05],[.034,.28],[.017,.38],[.017,.70],[.034,.80],[.036,1.06],[.026,1.12],[.001,1.13]],pale,[],[],12)})},
  mortar:{bone:2,far:60,make:make('mortar',k=>{k.turn([[.001,0],[.16,0],[.17,.03],[.10,.10],[.075,.22],[.10,.34],[.18,.46],[.195,.62],[.178,.62],[.14,.50],[.001,.46]],wood,[0,0,.50],[],20);k.turn([[.001,.52],[.12,.515],[.15,.50]],flour,[0,0,.50],[],14)})},
  spindle:{bone:0,sex:'women',make:make('spindle',k=>{k.rod([0,-.12,0],[0,.12,0],.0045,pale,6,.003);k.turn([[.001,-.10],[.022,-.098],[.024,-.085],[.012,-.072],[.001,-.07]],clay,[],[],14);k.ball(.017,lime,[0,-.02,0],[1,2.2,1],[],1)})},
  distaff:{bone:1,sex:'women',make:make('distaff',k=>{k.rod([0,-.16,0],[0,.17,0],.0065,pale,6);k.ball(.055,[.74,.70,.60],[0,.20,0],[1,1.5,1],[],2);k.cord([[0,.13,.02],[-.05,.02,.02],[-.14,-.05,.02],[-.24,-.12,.02]],.002,lime,8,4)})},
  mallet:{bone:0,sex:'men',make:make('mallet',k=>{k.rod([0,-.07,0],[0,.21,0],.013,pale,7);k.turn([[.001,.17],[.044,.172],[.055,.21],[.055,.29],[.045,.325],[.001,.33]],wood,[],[],16)})},
  chisel:{bone:1,sex:'men',make:make('chisel',k=>{k.rod([0,0,0],[0,.235,0],.008,iron,7,.0105)})},
  block:{bone:2,sex:'men',far:70,make:make('block',k=>{k.box(.62,.42,.46,marble,[.06,.63,.62],[0,.06,0]);for(const [x,z] of [[-.2,.45],[.32,.78]])k.box(.16,.42,.62-.3*(x>0),wood,[x,.21,.62],[0,.06,0]);
    for(let i=0;i<34;i++){const a=i*2.4,d=.25+.6*k.rng.random();k.ball(k.rng.range(.006,.022),marble,[Math.cos(a)*d+.05,.012,.55+Math.sin(a)*d],[1.3,.6,1],[i,i,i],0)}})},
  trough:{bone:2,sex:'women',far:60,make:make('trough',k=>{k.box(.62,.045,.40,wood,[0,.735,.44]);for(const s of [-1,1]){k.box(.62,.10,.028,wood,[0,.79,.44+s*.20],[s*.15,0,0]);k.box(.028,.10,.42,wood,[s*.31,.79,.44]);for(const b of [-1,1])k.rod([s*.25,.73,.44+b*.13],[s*.30,0,.44+b*.19],.022,wood,6)}})},
  dough:{bone:0,make:make('dough',k=>{k.ball(.105,flour,[0,-.015,0],[1.25,.42,.95],[],2)})},
  wheel:{bone:0,sex:'men',far:60,make:make('wheel',k=>{k.turn([[.001,.40],[.31,.40],[.32,.415],[.32,.445],[.31,.455],[.001,.455]],pale,[],[],32);k.rod([0,0,0],[0,.40,0],.045,wood,10);k.box(.05,.012,.30,wood,[0,.459,.13]);
    k.turn([[.001,.458],[.055,.458],[.062,.48],[.115,.56],[.125,.62],[.100,.70],[.075,.725],[.085,.745],[.074,.745],[.06,.72],[.09,.62],[.05,.50],[.001,.48]],[.34,.145,.07],[],[],28)})},
  stool:{bone:2,far:70,make:make('stool',(k,sex)=>sex==='women'?stool(k,-.06,.415):stool(k))},
  bones:{bone:2,sex:'men',far:22,make:make('bones',k=>{for(let i=0;i<5;i++)k.ball(.012,[.66,.58,.44],[-.05+.11*k.rng.random(),.010,.44+.14*k.rng.random()],[1.5,.8,.9],[0,i*1.7,0],1)})},
  staff:{bone:0,sex:'men',make:make('staff',k=>{k.cord([[0,0,0],[.006,.4,.004],[-.005,.8,0],[0,1.13,0],[.0,1.20,-.02],[0,1.22,-.07]],.0125,wood,18,7)})},
  spear:{bone:0,sex:'men',far:90,make:make('spear',spear)},
  shieldA:{bone:1,sex:'men',far:110,make:make('shieldA',k=>shield(k,0))},
  shieldB:{bone:1,sex:'men',far:110,dyed:true,make:make('shieldB',k=>shield(k,1))},
  shieldC:{bone:1,sex:'men',far:110,dyed:true,make:make('shieldC',k=>shield(k,2))},
  // Worn.
  helmet:{bone:'Head',sex:'men',far:90,plume:true,at:[0,.055,.022],make:()=>helmet(),less:()=>helmet(true),material:helmetMaterial},
  corslet:{bone:'Spine1',sex:'men',far:90,at:[0,-.04,.0],make:make('corslet',corslet)},
  petasos:{bone:'Head',sex:'men',far:90,make:petasos},
  pilos:{bone:'Head',sex:'men',far:90,make:pilos},
  cap:{bone:'Head',sex:'men',far:70,make:cap},
  // Small things. They are drawn as far as an eye can make them out and cast no shadow.
  earrings:{bone:'Head',sex:'women',far:9,small:true,metal:true,make:make('earrings',k=>earrings(k,0))},
  drops:{bone:'Head',sex:'women',far:9,small:true,metal:true,make:make('drops',k=>earrings(k,1))},
  necklace:{bone:'Neck',sex:'women',far:9,small:true,metal:true,skin:()=>[['Neck',.45],['Spine2',.55]],make:make('necklace',k=>beads(k,0))},
  beads:{bone:'Neck',sex:'women',far:9,small:true,skin:()=>[['Neck',.45],['Spine2',.55]],make:make('beads',k=>beads(k,1))},
  bracelets:{bone:'L_Forearm',sex:'women',far:12,small:true,metal:true,skin:x=>[[x>0?'L_Forearm':'R_Forearm',1]],make:make('bracelets',bracelets)},
  armlets:{bone:'L_UpperArm',sex:'women',far:14,small:true,metal:true,skin:x=>[[x>0?'L_UpperArm':'R_UpperArm',1]],body:true,make:make('armlets',armlets)},
  wallet:{bone:'Spine2',sex:'men',far:60,body:true,skin:(x,y)=>{const t=T.MathUtils.smoothstep(y,.95,1.40);return [['Spine2',t],['Spine',1-t]]},make:make('wallet',wallet)},
  'hand-bones':{bone:'R_Hand',sex:'men',hang:'palm',far:22,make:make('hand-bones',phormiskos)},
  'hand-net':{bone:'R_Hand',hang:'palm',far:36,make:make('hand-net',net)},
  scythian:{bone:'Head',sex:'men',far:90,at:[0,.045,.022],make:make('scythian',scythian)},
  quiver:{bone:'Spine2',sex:'men',far:50,at:[.13,-.16,-.17],make:make('quiver',k=>{k.rod([.02,-.12,0],[-.02,.34,0],.045,[.24,.11,.05],8,.055);for(let i=0;i<9;i++)k.rod([-.02+.03*Math.cos(i*2.4),.34,.03*Math.sin(i*2.4)],[-.026+.035*Math.cos(i*2.4),.44,.035*Math.sin(i*2.4)],.005,lime,4);k.cord([[.05,.0,.03],[.0,.33,.12],[-.12,.36,.17],[-.24,.20,.13],[-.27,.06,.04]],.008,dark,12,5)})},
  // Held while sitting or sacrificing.
  bread:{bone:0,sex:'men',far:22,make:make('bread',k=>{k.ball(.062,[.42,.22,.08],[0,.01,0],[1.2,.55,1],[],2)})},
  phiale:{bone:0,far:30,make:make('phiale',k=>{k.turn([[.001,.0],[.03,.002],[.075,.018],[.098,.040],[.094,.041],[.07,.022],[.02,.012],[.001,.014]],bronze,[],[],26)})},
  sack:{bone:'Spine2',far:80,at:[-.17,.245,-.03],make:make('sack',k=>{const g=new T.SphereGeometry(1,20,14),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x),sag=1-.10*z*z;
      // Slack cloth over the shoulder: both ends hang, the grain lies low in them, and folds run from the tied mouth.
      const fold=1+.05*Math.sin(a*7+z*2)*Math.max(0,z)+.035*Math.sin(a*3+z*8);
      p.setXYZ(i,x*.14*fold*(1+.10*z*z),y*.10*sag*fold-.105*z*z-(y<0?.018*z*z:0),z*.34*(1+.03*Math.sin(x*9+y*7)))}
    g.computeVertexNormals();k.add(g,[.45,.36,.22],[0,0,0],[],1,.03);k.rod([0,-.095,.30],[0,-.150,.375],.026,[.45,.36,.22],9,.048);k.add(new T.TorusGeometry(.030,.007,5,12),dark,[0,-.112,.322],[.6,0,0])})},
  // The asilla: a pole that gives a little, and from each end a basket on three cords. It hangs level from the shoulder. Such
  // poles are on Attic vases; length, baskets and load are our own choice. Resting place: POLE in folk-clips.js.
  yoke:{bone:'Spine2',sex:'men',far:80,hang:POLE,make:make('yoke',k=>{
    k.cord([[0,-.062,-.60],[0,-.020,-.42],[0,.012,-.18],[0,.018,0],[0,.012,.18],[0,-.020,.42],[0,-.062,.60]],.0155,wood,26,7);
    for(const [z,fill,size] of [[-.555,[.55,.38,.15],1.25],[.555,[.30,.36,.16],1]]){
      const y=-.70;k.basket(.150,.17,[.40,.29,.14],[0,y,z],{flare:.16});for(let i=0;i<3;i++){const a=i*TAU/3+.5;k.cord([[0,-.050,z],[Math.cos(a)*.085,(y+.17-.05)/2,z+Math.sin(a)*.085],[Math.cos(a)*.170,y+.165,z+Math.sin(a)*.170]],.0045,straw,6,5)}
      k.ball(.145,fill,[0,y+.135,z],[1,.40,1],[],2);for(let i=0;i<22;i++){const a=i*2.4,d=.135*Math.sqrt(i/22);k.ball(.021*size,fill.map((v,j)=>v*(.8+.4*((i*7+j)%5)/5)),[Math.cos(a)*d,y+.150+.050*Math.sqrt(1-d*d/.021),z+Math.sin(a)*d],[1.2,.9,1],[0,a,0],1)}
    }})},
  // A boy's stolen bag: its neck in the fist before the shoulder, the weight
  // down his back. In the resting body's own metres.
  bag:{bone:'Spine2',sex:'men',far:80,body:true,skin:()=>[['Spine2',1]],make:make('bag',k=>{
    // The same bag that Lykos wears; a child's body is drawn smaller, so here it is larger.
    const {pouch,flap}=goatskinBag(),skin=[.254,.102,.034],lid=[.153,.054,.018],strap=[.114,.042,.014],big=1.42,at=[-.125,1.330,-.178],turn=[.20,Math.PI,-.12];
    for(const [g,c] of [[pouch,skin],[flap,lid]]){g.scale(big,big,big);k.add(g,c,at,turn,1,.05)}
    // The strap goes up over the shoulder, twice, into the fist.
    for(const o of [-.012,.014])k.cord([[at[0]+o*3,1.318,-.178],[-.138+o,1.440,-.150],[-.150+o,1.512,-.060],[-.152+o,1.488,.045],[-.150+o,1.440,.115],[-.150,1.385,.150]],.0085,strap,22,6);
    k.cord([[-.150,1.385,.150],[-.166,1.32,.166],[-.158,1.24,.160],[-.146,1.32,.170],[-.150,1.385,.152]],.0085,strap,18,6)})},
  amphora:{bone:'Spine2',sex:'men',far:80,at:[-.17,.27,-.03],make:make('amphora',k=>{k.turn([[.001,-.40],[.028,-.395],[.035,-.32],[.10,-.12],[.135,.06],[.115,.17],[.05,.225],[.043,.33],[.055,.345],[.05,.35],[.035,.33],[.001,.30]],clay,[0,0,0],[Math.PI/2-.12,0,0],22);
    for(const s of [-1,1])k.cord([[s*.045,-.035,.32],[s*.10,-.03,.29],[s*.105,-.02,.18]],.011,clay,8,6)})},
  // A light mantle drawn over the hair, as on Attic gravestones: a hood, then over both shoulders and down the
  // back in folds to a rounded edge at the waist. It lies on the outline of the woollen gown over all its movements
  // (VEILED, from assets/dress/peplos.cloth), and its sides go with the upper arms.
  veil:{bone:'Head',sex:'women',far:140,dyed:true,material:veilWool,skin:(x,y)=>{
      if(y>1.56)return[['Head',1]];
      if(y>1.45){const h=(y-1.45)/.11;return[['Head',h],['Spine2',1-h]]}
      const a=.55*T.MathUtils.smoothstep(Math.abs(x),.15,.31);return a?[['Spine2',1-a],[x>0?'L_UpperArm':'R_UpperArm',a]]:[['Spine2',1]]},
    make:make('veil',k=>{
      const nu=84,nh=12,nf=26,pos=[],idx=[],cz=-.050,S=T.MathUtils.smoothstep,wide=.63*Math.PI;
      const gown=(y,a)=>{
        const v=T.MathUtils.clamp((1.46-y)/.04,0,VEILED.length-1.001),u=T.MathUtils.clamp(Math.abs(a)*12/Math.PI,0,7.999),j=Math.floor(v),i=Math.floor(u),f=v-j,g=u-i,A=VEILED[j],B=VEILED[j+1];
        return .01*((A[i]*(1-g)+A[i+1]*g)*(1-f)+(B[i]*(1-g)+B[i+1]*g)*f)};
      for(let i=0;i<=nu;i++){
        const w=i/nu*2-1,col=[];
        for(let j=0;j<=nh;j++){const polar=j/nh*Math.PI*.60,a=w*(Math.PI+(wide-Math.PI)*S(j/nh,.35,1)),s=Math.sin(polar);col.push([a,.112*s+.01,.128*s+.01,1.622+.135*Math.cos(polar)])}
        const a=w*wide,end=1.00+.37*Math.abs(w)**1.6+.018*Math.sin(w*3.1+.6),n=col.at(-1),y0=n[3];let r=0;
        const soft=y=>{let q=0;for(const d of [-.16,-.08,0,.08,.16])q+=gown(y,a+d);return Math.max(q/5,gown(y,a)-.012)};
        // What hangs from a shoulder falls straight on; then three passes take the steps out of it.
        let R=[];for(let j=0;j<=nf;j++)R.push(r=Math.max(soft(Math.min(y0+(end-y0)*(j/nf),1.46)),r-.10*(y0-end)/nf));
        for(let q=0;q<6;q++)R=R.map((v,j)=>(R[Math.max(0,j-1)]+2*v+R[Math.min(nf,j+1)])/4);
        for(let j=1;j<=nf;j++){
          const y=y0+(end-y0)*(j/nf),t=1-S(y,1.43,y0),fall=S(1.47-y,0,.34);
          // Folds only ever lift away from the gown.
          const fold=(.5+.5*Math.sin(w*27+1.9*Math.sin(w*5.3)+.6*fall))**1.3*(.004+.034*fall)+.007*(1+Math.sin(w*61+3))*fall,q=R[j]+.013+fold;
          col.push([a,n[1]*(1-t)+q*t,n[2]*(1-t)+q*t,y]);
        }
        for(const [a,x,z,y] of col)pos.push(Math.sin(a)*x,y,-Math.cos(a)*z+cz);
      }
      const nv=nh+nf;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,a+1,b,b,a+1,b+1)}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();k.add(g,dye,[],[],1,0);
    })},
  // For the named people (cast.js). A folding board of two waxed leaves, the
  // kind schoolmasters hold on the Douris cup (Berlin F 2285); its third axis
  // is the way the wax faces.
  tablet:{bone:1,make:make('tablet',k=>{
    for(const y of [-.062,.062]){k.box(.165,.118,.007,wood,[0,y,0]);k.box(.143,.096,.0026,[.055,.030,.016],[0,y,.0032]);
      for(let i=0;i<7;i++)for(let j=0;j<9;j++)if((i*7+j*5+(y>0?0:3))%6)k.box(.0095,.0011,.0004,[.44,.32,.17],[-.056+j*.014,y+.038-i*.0125,.0047])}
    for(const x of [-.05,.05])k.cord([[x,-.006,.004],[x,0,.007],[x,.006,.004]],.0016,dark,6,5);
  })},
  // A runner's torch: a sheaf of pine splints with a saucer against the drips, held upright.
  torch:{bone:'R_Hand',hang:[.0,.02,.045],far:120,make:make('torch',k=>{for(let i=0;i<5;i++){const a=i*1.257;k.rod([Math.cos(a)*.012,-.10,Math.sin(a)*.012],[Math.cos(a)*.021,.40,Math.sin(a)*.021],.010,[.40,.25,.12],5)}k.turn([[.001,.12],[.05,.125],[.085,.155],[.081,.158],[.045,.135],[.001,.13]],[.48,.19,.09],[],[],16);
    for(const [y,r,c] of [[.45,.055,[5.2,1.5,.18]],[.52,.045,[6,2.4,.35]],[.60,.026,[6,3.4,.8]]])k.ball(r,c,[0,y,0],[.8,1.7,.8],[],2)})},
  // The double pipes (auloi): two tubes of reed that spread from the lips.
  pipes:{bone:0,far:40,make:make('pipes',k=>{for(const s of [-1,1]){k.rod([s*.006,.004,0],[s*.016,-.055,0],.0052,[.62,.50,.30],7,.0075);k.rod([s*.016,-.055,0],[s*.075,-.415,0],.0082,[.45,.29,.13],9);for(let i=0;i<4;i++){const t=.30+i*.16;k.ball(.0042,[.05,.03,.02],[s*(.016+.059*t),-.055-.36*t,.0075],[1,1,.5],[],1)}}})},
  stylus:{bone:0,make:make('stylus',k=>{k.rod([0,-.055,0],[0,.075,0],.0032,bronze,8,.0024);k.rod([0,-.075,0],[0,-.055,0],.0006,bronze,8,.0030);k.box(.010,.018,.0016,bronze,[0,.083,0])})},
  // A dozen ribbons over the seller's left shoulder, measured on the dress.
  ribbons:{bone:'Spine2',sex:'women',far:60,skin:(x,y)=>{const k=T.MathUtils.smoothstep(y,1.05,1.24);return [['Spine2',k],['Spine1',1-k]]},make:make('ribbons',k=>{
    const dyes=[[.42,.055,.045],[.60,.39,.10],[.72,.66,.52],[.17,.25,.33],[.30,.07,.14],[.24,.32,.14]];
    // Outline of the shoulder from front to back: y, z.
    const line=[[1.00,.150],[1.07,.132],[1.13,.138],[1.19,.132],[1.25,.130],[1.31,.130],[1.36,.106],[1.40,.060],[1.435,.024],[1.468,-.014],[1.482,-.060],[1.470,-.105],[1.435,-.150],[1.38,-.172],[1.31,-.174],[1.24,-.160],[1.17,-.152],[1.10,-.145]];
    const curve=new T.CatmullRomCurve3(line.map(([y,z])=>new T.Vector3(0,y,z))),total=curve.getLength();
    for(let i=0;i<13;i++){
      const c=dyes[(i*5+2)%6],x0=.066+i*.0052,from=.02+.17*((i*7)%5)/5,to=.98-.20*((i*3)%5)/5,n=26,lift=.0035+.0022*(i%3);let a=null;
      for(let j=0;j<=n;j++){
        const t=from+(to-from)*j/n,p=curve.getPointAt(t),q=curve.getTangentAt(t),hang=Math.abs(t-.52)*2;
        p.y+=-q.z*lift;p.z+=q.y*lift;if(p.y<1.30)p.z+=(p.z>0?1:-1)*.004;
        p.x=x0+hang*(i-6)*.0035+.004*Math.sin(j*.55+i*2.1)*hang;
        if(a){const d=p.distanceTo(a);k.box(.0115,d*1.08,.0011,c,[(a.x+p.x)/2,(a.y+p.y)/2,(a.z+p.z)/2],[Math.atan2(p.z-a.z,p.y-a.y),0,0])}
        a=p.clone();
      }
    }
  })},
  // On the head, upright.
  ...Object.fromEntries(['hydria','darkHydria','loaves','figs','linen','brushwood'].map(n=>['head-'+n,{bone:'Head',hang:[0,.188,.022],far:75,make:()=>load('head',n).clone()}])),
  // In the hand, hanging: threshed barley on its way to the wind, and the basket coming back.
  ...Object.fromEntries([['hand-grain',true],['hand-empty',false]].map(([n,full])=>[n,{bone:'R_Hand',hang:'palm',far:34,make:make(n,k=>{
    k.basket(.165,.19,[.36,.26,.12],[0,-.36,0],{flare:.20});if(full){k.ball(.155,[.55,.38,.15],[0,-.20,0],[1,.42,1],[],2);for(let i=0;i<30;i++){const a=i*2.4,d=.15*Math.sqrt(i/30);k.ball(.007,[.66,.48,.21],[Math.cos(a)*d,-.20+.065*Math.sqrt(1-d*d/.0243),Math.sin(a)*d],[1.6,.8,.9],[0,a,0],0)}}
    k.cord([[-.185,-.19,0],[-.15,-.06,0],[-.05,-.004,0],[.05,-.004,0],[.15,-.06,0],[.185,-.19,0]],.009,dark,18,6);
  })}])),
  // A lantern on its ring: a clay lamp behind panes of thin hide in a bronze frame (market-folk.js).
  'hand-lantern':{bone:'R_Hand',hang:'palm',far:70,make:make('hand-lantern',k=>{
    k.cord([[-.062,-.13,0],[-.045,-.05,0],[0,-.004,0],[.045,-.05,0],[.062,-.13,0]],.005,dark,14,6);
    k.turn([[.001,-.095],[.030,-.10],[.070,-.13],[.074,-.138],[.062,-.138]],bronze,[],[],16);k.turn([[.001,-.335],[.074,-.335],[.076,-.318],[.062,-.316]],bronze,[],[],16);
    k.turn([[.060,-.317],[.063,-.23],[.060,-.138]],[2.6,1.05,.26],[],[],16);for(let i=0;i<4;i++){const a=.785+i*1.571;k.rod([.066*Math.cos(a),-.33,.066*Math.sin(a)],[.066*Math.cos(a),-.13,.066*Math.sin(a)],.005,dark,6)}
  })},
  ...Object.fromEntries(['basket','olives','jug','bucket','oilFlask','fish','leeks','skin'].map(n=>['hand-'+n,{bone:'R_Hand',hang:'palm',far:34,make:()=>load('hand',n).clone()}])),
};
