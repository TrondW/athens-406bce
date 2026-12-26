// Things the story needs on its own ground: a table of ribbons, two chairs, a
// herm at the wrestling ground, a horse at the stable. Each is put up when the
// player comes near and taken away again. Merged meshes, no lights.
import * as THREE from 'three/webgpu';
import {kit,boxC,cylinder} from '../world/port-kit.js';
import {stoneHerms,hermShaft} from '../arch/stone-herm.js';
import {loadDoorwayHerm} from '../streaming/doorway-herm.js';
import {spots} from './story-acts.js';
import {chests,stele} from './story-bier.js';
import {jug,dish} from './story-vessels.js';
import {vessels} from './story-pour.js';

import {holds} from './quests.js';
import {load} from '../living/film-loads.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {spots as side} from './story-side.js';
import {cutStump,oliveLooks} from '../plants/old-olives.js';
import {climberMaterial,climberShape} from '../plants/climbers.js';
import {fires} from '../materials/fire-kit.js';
import {homeAt,homeYaw} from '../world/home-site.js';
import {benches,table,step,around,key,DEEP,HIGH} from '../life/grain/meeting.js';
import * as winter from '../life/grain/jar.js';
import * as comedy from '../life/grain/play.js';
import {market,pitch,table as board,sack as open} from '../life/grain/queue.js';
import {strand,beach,boat} from '../life/grain/ashore.js';
import {counter,seat,sacks,ashore} from './story-grain.js';
import {stool as barber,corner} from '../life/grain/shave.js';
const post=(k,x,y,z,r0,r1,l,n)=>{k.push().translate(x,y-l/2,z);cylinder(k,r0,r1,0,l,n,{capTop:true,capBottom:true});k.pop()};
const mesh=parts=>{const g=new THREE.Group();for(const p of parts){const m=new THREE.Mesh(p.geometry,p.material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;g.add(m)}return g};

// Woven bands hung over a rail and laid in coils on the board.
const dyes=[0xa53a26,0xefe6d2,0x2f4a68,0xc99a3c,0x7a2f45,0x5f6f3f];
function ribbons(){
  const g=mesh(kit(({timber})=>{
    boxC(timber,0,.80,0,1.7,.045,.62,.008);
    for(const x of [-.68,.68])for(const z of [-.2,.2])post(timber,x,.39,z,.024,.024,.80,8);
    for(const x of [-.78,.78])post(timber,x,.86,-.30,.022,.019,1.72,8);
    boxC(timber,0,1.69,-.30,1.72,.03,.03,.006);
  }));
  const pos=[],col=[],nor=[],c=new THREE.Color();
  const quad=(a,b,d,e,n)=>{for(const v of [a,b,d,a,d,e]){pos.push(...v);col.push(c.r,c.g,c.b);nor.push(...n)}};
  for(let i=0;i<19;i++){
    c.set(dyes[(i*5+(i>>2))%6]).multiplyScalar(.86+.2*((i*7)%5)/5);
    const x=-.72+i*.08,w=.030,len=.50+.24*((i*3)%5)/5,sway=.02*Math.sin(i*2.1);
    for(const [side,l] of [[1,len],[-1,len*.82]]){
      let y=1.708,z=-.30+side*.018;
      for(let k=0;k<7;k++){const y2=1.708-l*(k+1)/7,z2=-.30+side*(.018+.022*Math.sin((k+1)*.9+i)),x1=x+sway*k/7,x2=x+sway*(k+1)/7;quad([x1-w/2,y,z],[x1+w/2,y,z],[x2+w/2,y2,z2],[x2-w/2,y2,z2],[0,0,side]);y=y2;z=z2}
    }
  }
  for(let i=0;i<9;i++){
    c.set(dyes[(i*4+1)%6]);const cx=-.66+i*.165,cz=.04+.12*((i%3)-1),n=30;
    for(let k=0;k<n;k++){const a=k*.62,b=(k+1)*.62,r=.018+k*.0013,q=.018+(k+1)*.0013;quad([cx+Math.cos(a)*r,.824,cz+Math.sin(a)*r],[cx+Math.cos(b)*q,.824,cz+Math.sin(b)*q],[cx+Math.cos(b)*q,.853,cz+Math.sin(b)*q],[cx+Math.cos(a)*r,.853,cz+Math.sin(a)*r],[Math.cos(a),.35,Math.sin(a)])}
  }
  const cloth=new THREE.BufferGeometry();cloth.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));cloth.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));cloth.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=new THREE.Mesh(cloth,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:THREE.DoubleSide}));m.receiveShadow=true;g.add(m);return g;
}
// Two diphroi: turned legs, a woven seat.
const chairs=()=>mesh(kit(({timber,canvas})=>{
  for(const [cx,cz] of [[0,0],[1.35,.35]]){
    for(const x of [-.22,.22])for(const z of [-.18,.18]){post(timber,cx+x,.22,cz+z,.021,.030,.44,10);post(timber,cx+x,.05,cz+z,.034,.026,.05,10)}
    for(const z of [-.18,.18])boxC(timber,cx,.43,cz+z,.48,.04,.035,.008);for(const x of [-.22,.22])boxC(timber,cx+x,.43,cz,.035,.04,.38,.008);
    boxC(canvas,cx,.445,cz,.42,.018,.34,.004);
  }
}));
export const victorRibbon=()=>{
  // Round the shaft and tied in a bow at the front.
  const g=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xa53a26,roughness:.88,side:THREE.DoubleSide}),strip=(pts,w=.032)=>{
    const p=[],idx=[];pts.forEach(([x,y,z],i)=>{p.push(x,y-w/2,z,x,y+w/2,z);if(i)idx.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1)});
    const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(p,3));b.setIndex(idx);b.computeVertexNormals();const m=new THREE.Mesh(b,mat);m.castShadow=false;m.receiveShadow=true;g.add(m)};
  const r=.172,ring=[[-r,r],[r,r],[r,-r],[-r,-r],[-r,r]];strip(ring.map(([x,z])=>[x,1.12,z]));strip(ring.map(([x,z])=>[x,1.085,z]));
  for(const s of [-1,1]){strip(Array.from({length:13},(_,i)=>{const a=i/12*2*Math.PI;return [s*(.055-.055*Math.cos(a)),1.105+.034*Math.sin(a),r+.012+.012*Math.sin(a/2)]}),.026);strip([[s*.004,1.10,r+.014],[s*.03,1.0,r+.026],[s*.022,.90,r+.012],[s*.05,.80,r+.024]],.03)}
  return g;
};

// A plain block to sit on beside the door of the Round House, and a lamp.
// The lamps are the plain black one-nozzled kind (Agora IV, types 21-25).
export function lamp(story,id,g,x,y,z){
  const m=new THREE.MeshStandardMaterial({color:0x1d1613,roughness:.32,side:THREE.DoubleSide}),b=new THREE.Mesh(new THREE.LatheGeometry([[.001,0],[.030,0],[.050,.014],[.052,.024],[.040,.036],[.020,.034]].map(p=>new THREE.Vector2(...p)),24),m),n=new THREE.Mesh(new THREE.CylinderGeometry(.013,.017,.052,12),m);
  b.position.set(x,y,z);n.position.set(x+.062,y+.026,z);n.rotation.z=-1.25;b.castShadow=n.castShadow=false;const f=fires([['wick',{x:x+.086,y:y+.036,z,height:.032}]],'story lamp');
  g.add(b,n,f);const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y);story.lampAt(id,[g.position.x+c*(x+.09)+s*(z+.40),g.position.y+y+.85,g.position.z-s*(x+.09)+c*(z+.40)]);
}
const block=()=>{const g=mesh(kit(({stone})=>{boxC(stone,0,.215,0,1.75,.43,.46,.02)}));g.lit=S=>lamp(S,'block',g,.0,.43,.06);return g};
// A wooden stand beside the door, with a lamp on it.
const stand=()=>{const g=mesh(kit(({timber})=>{for(let i=0;i<3;i++){const a=i*2.094;timber.push().translate(.10*Math.cos(a),.09,.10*Math.sin(a)).rotateY(-a);boxC(timber,0,0,0,.20,.035,.03,.006);boxC(timber,.09,-.045,0,.03,.09,.03,.006);timber.pop()}post(timber,0,.68,0,.019,.015,1.2,10);boxC(timber,0,1.285,0,.15,.022,.15,.006)}));g.lit=S=>lamp(S,'stand',g,0,1.296,0);return g};
// A small altar before the Stoa of Zeus: a die with a moulded foot and crown.
// That Zeus had one here is certain, its place and shape are ours.
function altar(){
  const g=mesh(kit(({stone})=>{boxC(stone,0,.11,0,1.75,.22,1.35,.02);boxC(stone,0,.30,0,1.16,.16,.82,.018);boxC(stone,0,.70,0,1.0,.66,.66,.012);boxC(stone,0,1.06,0,1.14,.09,.80,.018);for(const s of [-1,1])boxC(stone,s*.50,1.14,0,.12,.09,.78,.02)}));
  const j=jug();j.position.set(.70,.22,.50);g.add(j);const d=dish();d.position.set(.36,.22,.54);g.add(d);return vessels(g,d);
}
// There is one Korax. Until the hero's own horse is there to take the place a
// horse of the city stands in; check() looks again and sends him off.
export function oneKorax(x,z,yaw,at=globalThis){
  const g=new THREE.Group();let own=null,other=null;
  const leave=()=>{const herd=at.__FOLK?.herds?.herd,i=other&&herd?herd.indexOf(other):-1;if(i>=0)herd.splice(i,1);other=null};
  g.check=()=>{
    const horse=at.__GAME?.hero?.horse;
    if(!own&&horse?.expect?.(x,z,yaw,'Korax'))own=horse;
    if(own||horse?.out)leave();
    else if(!other)other=at.__FOLK?.herds?.add?.('horse_standing',x,z,yaw,4.2,{coat:[.045,.024,.015,.92,.8]})??null;
  };
  g.gone=()=>{leave();own?.unexpect(x,z)};g.check();return g;
}
function koraxLed(){
  return oneKorax(...spots.koraxLed);
}
// Olive prunings for the kiln, stacked between two stakes.
function woodpile(){
  return mesh(kit(({timber})=>{
    for(let r=0;r<5;r++)for(let i=0;i<9-r%2;i++){const a=(r*7+i*5)%11/11,b=(r*3+i*8)%13/13;timber.push().translate((a-.5)*.12,.055+r*.092,(i-4+(r%2)*.5)*.108).rotateZ(Math.PI/2+(b-.5)*.07).rotateX((a-.5)*.09);post(timber,0,0,0,.034+.018*b,.030+.016*a,.82+.22*a,8);timber.pop()}
    for(const x of [-.3,.3])for(const z of [-.56,.56])post(timber,x,.34,z,.024,.02,.70,7);
  }));
}
// Korax: the hero's own horse stands here until he is mounted. Without him,
// one more of the city's living horses, black.
function korax(){
  return oneKorax(spots.korax[0],spots.korax[1],2.6);
}
// The city's own court herm, at the edge of the sand.
function herm(engine){
  const type=stoneHerms.court,g=new THREE.Group();let marble=null;
  engine.worldRoot.traverse(o=>{if(o.name==='Street:herm-shafts')marble=o.material});if(!marble)return null;
  const add=(geometry,material)=>{const m=new THREE.Mesh(geometry,material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;g.add(m);return m};
  add(hermShaft(type),marble).position.y=-.10;
  loadDoorwayHerm().then(s=>{const m=add(s.geometry,s.material);m.position.y=type.seat-.10;m.scale.setScalar(type.faceScale)}).catch(()=>{});
  return g;
}
// A water jar on the step or by the door, and vine cuttings piled on a stump.
const jar=()=>{const m=new THREE.Mesh(load('head','hydria'),goodsMaterial());m.position.y=-.05;m.castShadow=m.receiveShadow=true;return new THREE.Group().add(m)};
// The stump under it: cut twice, dead to look at. The city's own olive bark.
function stump(){const m=new THREE.Mesh(cutStump(false),oliveLooks().bark);m.scale.set(.72,.62,.72);m.castShadow=m.receiveShadow=true;return new THREE.Group().add(m)}
// Dry thorn, the same bushes as in the fold's fence, with room for two horns.
function thorns(){
  const g=new THREE.Group();[[0,0,.95,.2],[.62,.28,.72,2.1],[-.58,.34,.78,4.0],[.12,.62,.85,1.2]].forEach(([x,z,s,yaw],i)=>{
    const m=climberMaterial('myrtle');m.color.setRGB(.98,.66,.42);const o=new THREE.Mesh(climberShape('myrtle','cushion',i%3).near,m);o.position.set(x,-.03,z);o.rotation.y=yaw;o.scale.set(s,s*1.25,s*.9);o.castShadow=o.receiveShadow=true;g.add(o)});
  return g;
}
function brush(){
  const g=new THREE.Group();g.layers3=[0,1,2].map(n=>{const o=mesh(kit(({timber})=>{for(let i=0;i<26-n*3;i++){const a=(i*7+n*5)%13/13,b=(i*11+n*3)%17/17,c=(i*5+n)%7/7;timber.push().translate((a-.5)*.62,.46-n*.13+(b-.5)*.13,(c-.5)*.62).rotateY(a*6.3).rotateZ(Math.PI/2+(b-.5)*.5);post(timber,0,0,0,.009+.006*c,.005,.85+.4*b,5);timber.pop()}}));g.add(o);return o});
  return g;
}
// The neighbours' benches: a board on two planks set on edge, with a rail between them. Each lies as the lane does.
function bench(l){
  return mesh(kit(({timber})=>{
    boxC(timber,0,HIGH-.022,0,l,.044,DEEP,.008);
    for(const s of [-1,1])boxC(timber,s*(l/2-.20),(HIGH-.044)/2-.02,0,.045,HIGH-.004,DEEP-.05,.006);
    boxC(timber,0,.17,0,l-.36,.07,.028,.005);
  }));
}
/** Benches of the plot, laid out round a point as the lane falls. */
function lay(benches,[x0,z0],S){
  const g=new THREE.Group(),y0=S.cast.ground(x0,z0),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),M=new THREE.Matrix4();
  for(const [a,b] of benches){
    const [p,q]=[a,b].map(e=>{const [x,z]=homeAt(...e);return [x,S.cast.ground(x,z),z]}),o=bench(Math.hypot(a[0]-b[0],a[1]-b[1]));
    X.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();Z.set(X.x,X.y,X.z).cross(Y.set(0,1,0)).normalize();Y.crossVectors(Z,X);
    o.quaternion.setFromRotationMatrix(M.makeBasis(X,Y,Z));o.position.set((p[0]+q[0])/2-x0,(p[1]+q[1])/2-y0,(p[2]+q[2])/2-z0);g.add(o);
  }
  return g;
}
const street=(_,S)=>lay(benches,around.at,S);
const boxes=list=>list.map(([a,b])=>{const [cx,cz]=homeAt((a[0]+b[0])/2,(a[1]+b[1])/2);return {cx,cz,halfW:Math.abs(a[0]-b[0])/2||DEEP/2,halfD:Math.abs(a[1]-b[1])/2||DEEP/2,rotY:homeYaw(0),h:HIGH}});
/** A house key of the time: an iron bar bent twice, with a hook at the end that lifts the bolt, and a ring to hang it up by. A hand long. */
function houseKey(_,S){
  const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0x4a4640,roughness:.55,metalness:.75}),add=b=>{const o=new THREE.Mesh(b,m);o.castShadow=o.receiveShadow=o.userData.castShadow=true;g.add(o)},r=.0042;
  const way=new THREE.CurvePath(),P=[[-.062,0],[.012,0],[.018,.026],[.068,.026],[.068,.004]].map(([x,z])=>new THREE.Vector3(x,r,z));for(let i=1;i<P.length;i++)way.add(new THREE.LineCurve3(P[i-1],P[i]));
  add(new THREE.TubeGeometry(way,60,r,8));for(const p of [P[0],P.at(-1)]){const b=new THREE.SphereGeometry(r*1.05,10,8);b.translate(p.x,p.y,p.z);add(b)}
  const o=new THREE.TorusGeometry(.0105,.0024,8,20);o.rotateX(Math.PI/2);o.translate(-.074,.0028,0);add(o);
  // On the bench, which lies as the lane does.
  const [a,b]=benches[0],y=e=>S.cast.ground(...homeAt(...e)),k=(key[0]-a[0])/(b[0]-a[0]),top=y(a)+(y(b)-y(a))*k+HIGH;
  for(const c of g.children)c.position.y=top-S.cast.ground(...homeAt(...key));g.rotation.z=0;return g;
}
/** The jar of the hungry winter: coarse clay, a thick lip, two bands pressed with a thumb. Inside one sees how far down the barley is. */
function store(grain=true){
  const {r,h}=winter.jar,g=new THREE.Group(),wall=[[.001,0],[.15,0],[.17,.02],[r*.80,h*.26],[r*.985,h*.48],[r,h*.60],[r*.93,h*.74],[r*.74,h*.88],[r*.66,h*.925],[r*.74,h*.945],[r*.78,h*.965],[r*.77,h*.99],[r*.70,h],[r*.60,h*.99],[r*.58,h*.93],[r*.64,h*.88],[r*.84,h*.74],[r*.90,h*.62]];
  const b=new THREE.LatheGeometry(new THREE.CatmullRomCurve3(wall.map(([x,y])=>new THREE.Vector3(x,y,0)),false,'catmullrom',.3).getPoints(110).map(p=>new THREE.Vector2(Math.max(.001,p.x),p.y)),64),p=b.attributes.position,c=[],clay=new THREE.Color(0xa9714a);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),band=Math.exp(-(((y-h*.50)/.016)**2))+Math.exp(-(((y-h*.72)/.014)**2)),out=1+(.024*band+.0025*Math.sin(a*3+y*9))*(1+.35*Math.sin(a*34)*Math.min(1,band));
    p.setX(i,x*out);p.setZ(i,z*out);const t=.80+.10*Math.sin(a*5+y*7)*Math.sin(y*23+a)+.06*Math.sin(a*41+y*57)-.16*Math.max(0,1-y/.16)+.05*band;c.push(clay.r*t,clay.g*t,clay.b*t)}
  b.setAttribute('color',new THREE.Float32BufferAttribute(c,3));b.computeVertexNormals();
  const pot=new THREE.Mesh(b,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.93,side:THREE.DoubleSide}));pot.castShadow=pot.receiveShadow=pot.userData.castShadow=true;g.add(pot);
  if(!grain)return g;
  // Barley, a little hollow where the hands go in.
  const f=new THREE.CircleGeometry(r*.88,40).rotateX(-Math.PI/2),q=f.attributes.position,k=[];for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),n=.5+.5*Math.sin(x*310+z*97)*Math.sin(z*270-x*61);q.setY(i,h*.70+.02*Math.hypot(x,z)/r);k.push(.50+.16*n,.37+.12*n,.16+.07*n)}
  f.setAttribute('color',new THREE.Float32BufferAttribute(k,3));f.computeVertexNormals();const m=new THREE.Mesh(f,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));m.receiveShadow=true;g.add(m);return g;
}
/** A dish with barley in it, more or less of it. */
function portion(full=1){
  const c=dish(),p=new THREE.Mesh(new THREE.SphereGeometry(.052*full**.5,20,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xb99a63,roughness:.85}));
  p.scale.y=.24;p.position.y=.016+.006*full;p.receiveShadow=true;c.add(p);return c;
}
function hers(){const g=new THREE.Group(),c=portion();c.position.y=winter.hers[2];g.add(c);return g}
/** Two benches, and a bowl on every pair of knees. */
function suppers(_,S){
  const o=homeAt(-1.6,1.1),g=lay(winter.benches,o,S),y0=S.cast.ground(...o);
  // The same in every one of them; in his own what he has given himself.
  const less=S.state.flags['w:less'];
  winter.bowls.forEach(([u,v,h],i)=>{
    const [x,z]=homeAt(u,v),c=portion(i?1:less==='self'?.55:less==='others'?1.2:1);c.position.set(x-o[0],S.cast.ground(x,z)-y0+h,z-o[1]);g.add(c);
  });
  return g;
}
/** A door that somebody has lifted off its pins and laid down: five boards, and on the side that is up now the two battens that hold them. */
function door(){
  const {w,l,h}=comedy.boat,n=5,b=w/n;
  return mesh(kit(({timber})=>{
    for(let i=0;i<n;i++)boxC(timber,(i-(n-1)/2)*b,h/2-.004*(i%2),0,b-.006,h,l-.012*(i%3),.005);
    for(const s of [-1,1])boxC(timber,0,h+.014,s*(l/2-.24),w-.06,.030,.11,.006);
    // The two pins it turned on, and the hole where the handle was.
    for(const s of [-1,1])post(timber,-w/2+.035,h*.5+.028,s*(l/2+.035),.024,.024,.056,10);
  }));
}
const crust=new THREE.Color(0xa8713a);
/** A round loaf, cut across the top before it was baked. */
function loaf(r,seed){
  const g=new THREE.SphereGeometry(r,28,14,0,Math.PI*2,0,Math.PI*.56),p=g.attributes.position,c=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=y/r,cut=Math.min(Math.abs(x),Math.abs(z))<r*.07&&k>.45?1:0,n=.5+.5*Math.sin(x*91+seed)*Math.sin(z*77+seed*2);p.setY(i,y*.52-cut*r*.06);const t=.62+.30*k+.10*n+cut*.25;c.push(crust.r*t,crust.g*t,crust.b*(t-.06))}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));m.castShadow=m.receiveShadow=m.userData.castShadow=true;return m;
}
// As big as a loaf, and straight, with his own lime on one side.
const wallStone=(k,x,y,z,yaw=0,w=step.w,h=step.h,d=step.d)=>{k.push().translate(x,y+h/2,z).rotateY(yaw);boxC(k,0,0,0,w,h,d,.014);k.pop()};
/** Three legs, as they all have; under one of them lies the city wall, if he put it there. */
function supper(_,S){
  const {w,d,h}=table,under=S.state.flags['w:stone']==='table',g=mesh(kit(({timber,stone})=>{
    boxC(timber,0,h-.018,0,w,.036,d,.008);
    for(const [i,[x,z]] of [[-w/2+.07,-d/2+.07],[-w/2+.07,d/2-.07],[w/2-.07,0]].entries()){const up=under&&i===2?.10:0;post(timber,x,(h-.036+up)/2,z,.024,.030,h-.036-up,10)}
    if(under)wallStone(stone,w/2-.09,0,.02,.3,.30,.10,.20);
  }));
  for(const [x,z,r,s] of [[-.16,.07,.105,1],[.05,.10,.098,4],[-.05,-.09,.102,7]]){const l=loaf(r,s);l.position.set(x,h,z);l.rotation.y=s;g.add(l)}
  const c=dish();c.scale.setScalar(.8);c.position.set(.24,h,.10);g.add(c);
  g.lit=S=>lamp(S,'meeting-table',g,.17,h,-.10);return g;
}
const doorstep=()=>mesh(kit(({stone})=>wallStone(stone,0,0,0)));
const at=(q,...ids)=>S=>{const i=S.state.step[q];return i!==undefined&&ids.includes(S.quests.byId.get(q).steps[i].id)};
const sites=[
  {id:'jar',act:2,at:side.jar,yaw:.7,when:S=>!S.quests.done('jar')&&(S.state.step.jar===undefined||at('jar','lift')(S)),make:jar},
  {id:'jar-home',act:2,at:side.set,yaw:.7,when:S=>S.quests.done('jar')||at('jar','thanks')(S),make:jar},
  {id:'stump',act:2,at:side.stump,yaw:1.1,make:stump},
  {id:'thorns',act:2,at:[side.goat[0]+Math.sin(.9)*.95,side.goat[1]+Math.cos(.9)*.95],yaw:.9,make:thorns},
  {id:'brush',act:2,at:side.stump,yaw:.3,when:S=>S.props?.up?.get('brush')?.aside||!S.quests.done('stump')&&!at('stump','word','tell')(S),make:brush},
  {id:'ribbons',act:2,at:[spots.philinna[0]+Math.cos(2.09)*1.45,spots.philinna[1]-Math.sin(2.09)*1.45],yaw:2.09,make:ribbons},
  {id:'chairs',act:2,at:spots.chairs,yaw:-1.2,quest:['horse','chairs'],make:chairs},
  {id:'herm',act:2,at:spots.herm,yaw:0,make:herm},
  {id:'block',act:4,until:4,at:spots.benches.tholos.at,yaw:spots.benches.tholos.at[2],make:block},
  {id:'stand',act:4,until:4,at:spots.lampstand,yaw:.4,make:stand},
  {id:'woodpile',act:2,until:3,at:spots.woodpile,yaw:.35,make:woodpile},
  {id:'altar',act:5,until:5,at:spots.altar,yaw:Math.PI/2,make:altar},
  {id:'chests',act:6,at:spots.chests,yaw:spots.chests[2],make:chests},
  {id:'slab',act:6,at:spots.slab,yaw:spots.slab[2],make:stele},
  {id:'korax-led',act:6,at:spots.koraxLed,yaw:0,only:{theodoros:['both','well','horse']},make:koraxLed},
  {id:'meeting',act:1,at:around.at,yaw:0,when:at('w-meet','bench','dusk','meet','hang','in'),make:street,solid:()=>boxes(benches)},
  {id:'house-key',act:1,at:homeAt(...key),yaw:homeYaw(.5),when:S=>!!S.state.flags['meet:key']&&at('w-meet','meet','hang','in')(S),make:houseKey},
  {id:'larder',act:1,at:homeAt(...winter.jar.at),yaw:.4,when:at('w-store','jar','share','eat','night'),make:()=>store(),solid:()=>{const [cx,cz]=homeAt(...winter.jar.at),{r,h}=winter.jar;return [{cx,cz,halfW:r*.9,halfD:r*.9,rotY:homeYaw(0),h}]}},
  {id:'suppers',act:1,at:homeAt(-1.6,1.1),yaw:0,when:at('w-store','eat','night'),make:suppers,solid:()=>boxes(winter.benches)},
  {id:'her-supper',act:1,at:homeAt(...winter.hers),yaw:0,when:S=>S.state.flags['eat:sits']&&at('w-store','eat','night')(S),make:hers},
  {id:'meeting-table',act:1,at:homeAt(...table.at),yaw:homeYaw(Math.PI/2),when:at('w-meet','meet','hang','in'),make:supper,solid:()=>{const [cx,cz]=homeAt(...table.at);return [{cx,cz,halfW:table.w/2,halfD:table.d/2,rotY:homeYaw(Math.PI/2),h:table.h}]}},
  {id:'play-rows',act:1,at:comedy.around.at,yaw:0,when:at('w-frogs','dusk','play'),make:(_,S)=>lay(comedy.benches,comedy.around.at,S),solid:()=>boxes(comedy.benches)},
  {id:'play-lake',act:1,at:homeAt(...comedy.lake.at),yaw:1.1,when:at('w-frogs','dusk','play'),make:()=>store(false),solid:()=>{const [cx,cz]=homeAt(...comedy.lake.at),{r,h}=comedy.lake;return [{cx,cz,halfW:r*.9,halfD:r*.9,rotY:homeYaw(0),h}]}},
  {id:'play-boat',act:1,at:homeAt(...comedy.boat.at),yaw:homeYaw(0),when:at('w-frogs','dusk','play'),make:door,
    tread:()=>{const [cx,cz]=homeAt(...comedy.boat.at),a=homeYaw(0),{w,l,h}=comedy.boat;return {cx,cz,cosR:Math.cos(a),sinR:Math.sin(a),halfW:w/2,halfD:l/2,h}}},
  {id:'play-lamp',act:1,at:homeAt(...comedy.lamp.at),yaw:homeYaw(Math.PI),when:at('w-frogs','dusk','play'),make:stand,solid:()=>{const [cx,cz]=homeAt(...comedy.lamp.at),{r,h}=comedy.lamp;return [{cx,cz,halfW:r,halfD:r,rotY:homeYaw(0),h}]}},
  {id:'barber-stool',act:1,at:barber,yaw:corner.yaw(0),when:at('w-word','after'),make:seat,solid:()=>[{cx:barber[0],cz:barber[1],halfW:.2,halfD:.17,rotY:corner.yaw(0),h:.45}]},
  {id:'counter',act:1,at:pitch,yaw:market.yaw(0),when:at('g-rumour','dear'),make:counter,solid:()=>{const [cx,cz]=market.at(...board.at),[ax,az]=market.at(...open);return [{cx,cz,halfW:board.w/2,halfD:board.d/2,rotY:market.yaw(0),h:board.h},{cx:ax,cz:az,halfW:.25,halfD:.25,rotY:0,h:.45}]}},
  {id:'boat',act:1,at:strand.at(...boat.bow),yaw:0,when:at('w-boat','sacks'),make:ashore,solid:()=>{const [cx,cz]=strand.at(boat.bow[0],boat.bow[1]+boat.long*.31);return [{cx,cz,halfW:boat.wide*.46,halfD:boat.long/2,rotY:0,h:1.1}]}},
  {id:'sacks',act:1,at:beach,yaw:0,when:at('w-boat','sacks'),make:(e,S)=>sacks(e,S,lamp),solid:()=>{const [cx,cz]=strand.at(-1.31,.80);return [{cx,cz,halfW:1.72,halfD:1.0,rotY:0,h:.8}]}},
  {id:'doorstep',act:1,at:homeAt(...step.at),yaw:homeYaw(0),when:S=>S.quests.done('w-walls'),only:{'w:stone':'step'},make:doorstep,
    tread:()=>{const [cx,cz]=homeAt(...step.at),a=homeYaw(0);return {cx,cz,cosR:Math.cos(a),sinR:Math.sin(a),halfW:step.w/2,halfD:step.d/2,h:step.h}}},
  {id:'horse',act:2,until:5,at:spots.korax,yaw:2.6,make:korax},
];
export class Props{
  constructor(story){this.story=story;this.up=new Map()}
  update(){
    const S=this.story,p=S.xp.walker.worldPos;
    for(const s of sites){
      const d=Math.hypot(s.at[0]-p.x,s.at[1]-p.z),q=s.quest,on=(!s.when||s.when(S))&&S.state.act>=s.act&&S.state.act<=(s.until??9)&&holds(S.state.flags,s.only)&&d<140&&(!q||S.quests.done(q[0])||(S.state.step[q[0]]??-1)>=S.quests.byId.get(q[0]).steps.findIndex(x=>x.id===q[1]));
      if(on)this.up.get(s.id)?.check?.();
      if(on&&!this.up.has(s.id)){
        let g=null;try{g=s.make(S.xp.engine,S)}catch(e){console.warn('[story] '+s.id,e)}
        this.up.set(s.id,g);if(!g)continue;
        g.name='story:'+s.id;g.position.set(s.at[0],S.cast.ground(s.at[0],s.at[1]),s.at[1]);g.rotation.y=s.yaw;S.xp.engine.addWorld(g);g.lit?.(S);this._stands(s,g);
        if(s.id==='slab'){const n=S.state.notes;if(n.includes('bier/name'))g.carve(true);g.bone.visible=n.includes('bier/ledge')}
      }else if(!on&&this.up.has(s.id)&&d>(q||s.when&&!s.when(S)?0:170)){const g=this.up.get(s.id);g?.gone?.();g?.removeFromParent();S.lamps?.delete(s.id);this.up.delete(s.id);this._falls(s)}
    }
    if(this.up.get('herm')&&!this.bow&&S.quests.done('ribbons')){this.bow=victorRibbon();this.up.get('herm').add(this.bow)}
  }
  /** What is in the way of feet is so for as long as it stands there, and what one steps up on is ground. */
  _stands(s,g){
    const w=this.story.xp.walker,c=this.story.xp.collision,y=g.position.y;
    if(s.solid&&c?.addOBB){const made=c.props??=new Set();if(!made.has(s.id)){made.add(s.id);for(const {h,...b} of s.solid())c.addOBB({...b,minY:y-.5,maxY:y+h+.25,tag:'story:'+s.id,blocksCamera:false,isPassable:()=>!this.up.get(s.id)})}}
    if(s.tread&&w){const {h,...t}=s.tread();w.treads=[...(w.treads??[]),this.tread={...t,maxY:y+h}]}
  }
  _falls(s){const w=this.story.xp.walker;if(s.tread&&w?.treads)w.treads=w.treads.filter(t=>t!==this.tread)}
  carve(){this.up.get('slab')?.carve?.(this.story.state.flags.simias==='name')}
  tie(){if(this.up.get('herm')&&!this.bow){this.bow=victorRibbon();this.up.get('herm').add(this.bow)}}
  clear(){this.story.lamps?.clear();for(const g of this.up.values()){g?.gone?.();g?.removeFromParent()}this.up.clear();this.bow=null}
}
