// How Lykos' hands lie on what he carries: node pipeline/fit_hero_grips.mjs [id…]  ->  the table in src/game/hero-grips.js
// Run it after build_hero_body.py, when his hand or a load (living/film-loads.js) has changed.
//
// His own skin is laid against the thing itself, which is known here as cords, turned pots and balls: a point of the skin may
// lie under its surface by half a millimetre, and as many fingers as can, and the palm, are to touch it. living/hands.js
// (grasp) gives the first guess; from there each finger is moved by its own few angles until nothing gets better.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {T,dressed} from '../test/support/hero-rig.mjs';
import {hand,both} from '../src/living/film-loads.js';
import {LEAST,MOST,SHAPES,SIZE,bend,curl,grasp} from '../src/living/hands.js';
import {FIT,LOADS,SEAT} from '../src/game/hero-grips.js';

const V=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>x<a?a:x>b?b:x;
/** A load as a list of distances. */
export function shapeOf(draw){
  const parts=[],rng={random:()=>.5,range:(a,b)=>(a+b)/2};
  const capsule=(a,b,r,q=r)=>{const d=b.clone().sub(a),l=d.lengthSq()||1e-12;return p=>{const t=clamp(((p.x-a.x)*d.x+(p.y-a.y)*d.y+(p.z-a.z)*d.z)/l,0,1);return Math.hypot(p.x-a.x-d.x*t,p.y-a.y-d.y*t,p.z-a.z-d.z*t)-(r+(q-r)*t)}};
  const k={rng,coarse:true,add(g,c,at=[0,0,0],rot=[0,0,0]){if(g.type!=='TorusGeometry')return;},box(){},
    rod(a,b,r,c,sides=6,end=r){parts.push(capsule(V(...a),V(...b),r*Math.cos(Math.PI/sides/1.6),end*Math.cos(Math.PI/sides/1.6)))},
    cord(pts,r,c,n=14){const l=new T.CatmullRomCurve3(pts.map(p=>V(...p))).getPoints(n);for(let i=0;i<l.length-1;i++)parts.push(capsule(l[i],l[i+1],r))},
    ball(r,c,at=[0,0,0],s=[1,1,1]){const [x,y,z]=at,[a,b,d]=s.map(v=>v*r);parts.push(p=>{const u=(p.x-x)/a,v=(p.y-y)/b,w=(p.z-z)/d,k0=Math.hypot(u,v,w),k1=Math.hypot(u/a,v/b,w/d);return k0<1e-6?-Math.min(a,b,d):k0*(k0-1)/k1})},
    turn(profile,c,at=[0,0,0]){const q=profile.map(p=>[...p]),n=q.length;parts.push(p=>{
      const r=Math.hypot(p.x-at[0],p.z-at[2]),y=p.y-at[1];let d=1e9,inside=false;
      for(let i=0,j=n-1;i<n;j=i++){const [ax,ay]=q[j],[bx,by]=q[i],ex=bx-ax,ey=by-ay,t=clamp(((r-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey||1e-12),0,1);if(!(i===0&&ax<.03&&bx<.03))d=Math.min(d,Math.hypot(r-ax-ex*t,y-ay-ey*t));if((ay>y)!==(by>y)&&r<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}
      return inside?-d:d})}};
  draw(k);return p=>{let d=1e9;for(const f of parts)d=Math.min(d,f(p));return d};
}
const {body}=await dressed(),{pose,parts,root}=body,mesh=parts.body,names=mesh.skeleton.bones.map(b=>b.name.replace(/^Bip01[_ ]?/,''));
root.scale.setScalar(1);root.position.set(0,0,0);root.updateMatrixWorld(true);pose.rest();pose.write();

/** One hand of his: which finger each point belongs to, and where the points are for a shape, measured from the wrist at rest. */
export function handSkin(side){
  const h=pose[side+'hand'],W=mesh.geometry.attributes.skinWeight,I=mesh.geometry.attributes.skinIndex,rest=mesh.geometry.userData.rest,wrist=h.model.wrist,list=[];
  for(let i=0;i<W.count;i++){
    let f=-1,j=-1,most=0,mine=0;for(let k=0;k<4;k++){const n=names[I.getComponent(i,k)],w=W.getComponent(i,k),m=n.startsWith(side)&&/_(?:Finger|bend)(\d)(\d?)/.exec(n);if(n===side+'_Hand'||m)mine+=w;if(m&&w>most){most=w;f=+m[1];j=m[2]?+m[2]:0}else if(n===side+'_Hand'&&w>=most){most=w;f=-1}}
    if(mine>.6)list.push({i,f,j,p:V()});
  }
  const H0=pose.list[pose.at[side+'_Hand']],w=V(),W_=new Float64Array(60),X_=new Float64Array(60),A=new T.Quaternion(),B=new T.Quaternion(),inv=mesh.matrixWorld.clone().invert();
  const model=h.model;
  // The turn of every finger bone and of the helper before it, as hero-hands.js gives them.
  const set=s=>{bend(model,s,W_,X_,true);for(const f of h.own){const o=12*f.n+4*f.joint;if(f.up)A.set(W_[o-4],W_[o-3],W_[o-2],W_[o-1]).multiply(f.up.Q0);else A.copy(H0.Q0);f.q.copy(A.invert()).multiply(B.set(W_[o],W_[o+1],W_[o+2],W_[o+3]).multiply(f.Q0));f.o.quaternion.copy(f.q)}
    for(const b of bends){b.q.copy(b.f.q).multiply(A.copy(b.f.q0).invert());b.b.quaternion.copy(b.q).slerp(ID,.5)}root.updateMatrixWorld(true);mesh.skeleton.update()};
  const ID=new T.Quaternion(),bends=mesh.skeleton.bones.filter(b=>new RegExp('^'+side+'_bend').test(b.name)).map(b=>{const m=/bend(\d)(\d)/.exec(b.name);return {b,q:new T.Quaternion(),f:h.own.find(f=>f.n===+m[1]&&f.joint===+m[2])}});
  // Only where a finger's skin can touch: not its back nail and not every point twice.
  const nor=mesh.geometry.attributes.normal,front=list.filter(o=>o.f<0?w.fromBufferAttribute(nor,o.i).dot(h.palm)>.1:true);
  return {model,h,list,front,points(s,only){set(s);for(const o of only??list){mesh.getVertexPosition(o.i,o.p).applyMatrix4(inv.copy(root.matrixWorld).invert());o.p.sub(w.fromArray(wrist))}return only??list},X:X_};
}
const S={R:handSkin('R'),L:handSkin('L')};void SHAPES;

/** place: a matrix that takes a point of the hand (from the wrist, at rest) into the space of the load. */
export function measure(side,s,sdf,place){
  const near=[1e9,1e9,1e9,1e9,1e9],q=V();let deep=0,palm=1e9;
  for(const o of S[side].points(s)){const d=sdf(q.copy(o.p).applyMatrix4(place));deep=Math.min(deep,d);if(o.f>=0)near[o.f]=Math.min(near[o.f],d);else palm=Math.min(palm,d)}
  return {deep:-1e3*deep,near:near.map(v=>1e3*v),palm:1e3*palm};
}
const THICK=[[.0105,.0095,.0085],[.0088,.0078,.0068],[.0090,.0080,.0070],[.0086,.0075,.0066],[.0076,.0066,.0058]];
/** placeOf(m): the matrix for the free numbers m of how the hand lies on it. */
export function fit(side,sdf,placeOf,start,moves,{thumb=true}={}){
  const K=S[side],s=Float32Array.from(start),m=Float64Array.from(moves.map(v=>v[0])),q=V(),mm=1e3,own=[0,1,2,3,4].map(f=>K.front.filter(o=>o.f===f)),flesh=K.front.filter(o=>o.f<0||o.f&&!o.j),begin=Float32Array.from(start);let place=placeOf(m);
  const X=K.X,seg=(f,j)=>{const a=9*f+3*j,b=j<2?a+3:45+3*f;return [X[a],X[a+1],X[a+2],X[b],X[b+1],X[b+2]]};
  // Two fingers do not share a place.
  const apart=(f,g)=>{let bad=0;for(let j=1;j<3;j++)for(let i=0;i<3;i++){const [a,b,c,d,e,k]=seg(f,j),[A,B,C,D,E,F]=seg(g,i),ux=D-A,uy=E-B,uz=F-C,l=ux*ux+uy*uy+uz*uz;for(const t of [.35,.7,1]){const x=a+(d-a)*t-A,y=b+(e-b)*t-B,z=c+(k-c)*t-C,u=clamp((x*ux+y*uy+z*uz)/l,0,1),gap=(Math.hypot(x-ux*u,y-uy*u,z-uz*u)-.92*(THICK[f][j]+THICK[g][i]))*mm;if(gap<0)bad+=gap*gap*(f&&g?.6:2)}}return bad};
  const touch=(pts,want)=>{let bad=0;const near=[1e9,1e9,1e9];for(const o of pts){const d=sdf(q.copy(o.p).applyMatrix4(place))*mm;if(d<-.4)bad+=(d+.4)**2*1.6;near[Math.max(0,o.j)]=Math.min(near[Math.max(0,o.j)],d)}for(let j=0;j<3;j++)if(want[j]&&near[j]<1e6){const g=Math.max(0,near[j]-.3);bad+=want[j]*Math.min(g*g,900)}return bad};
  const cost=f=>{
    K.points(s,own[f]);let bad=touch(own[f],f?[.10,.9,2.6]:[0,.25,2.6]);const n=f?4*(f-1):16,p=h=>{let b=0;for(let t of [.5,1])for(let j=1;j<3;j++){const [a,b_,c,d,e,k]=seg(f,j),x=a+(d-a)*t,y=b_+(e-b_)*t,z=c+(k-c)*t,deepness=(x*h.palm[0]+y*h.palm[1]+z*h.palm[2]-.0125-THICK[f][j])*mm;if(x*h.along[0]+y*h.along[1]+z*h.along[2]<.088&&deepness<0)b+=deepness*deepness*2}return b};
    bad+=f?p(K.model):0;for(const g of f?[f-1,f+1].filter(g=>g>0&&g<5):[1,2,3])bad+=apart(f,g);
    if(f){const c=s[n+3]-.6*s[n+2];bad+=.02*c*c+.35*(s[n]-begin[n])**2+.004*((s[n+1]-begin[n+1])**2+(s[n+2]-begin[n+2])**2)}else for(let i=0;i<5;i++)bad+=[.006,.006,.004,.006,.008][i]*(s[16+i]-begin[16+i])**2;
    return bad;
  };
  const search=(f,free,first)=>{let best=cost(f);for(let step=first;step>.35;step*=.5)for(let turn=0;turn<2;turn++)for(const i of free)for(const way of [1,-1]){const old=s[i];s[i]=clamp(old+way*step,LEAST[i],MOST[i]);if(s[i]===old)continue;const c=cost(f);if(c<best)best=c;else s[i]=old}return best};
  const palm=()=>{place=placeOf(m);K.points(s,flesh);let bad=0,near=1e9,n=0;for(const o of flesh){const d=sdf(q.copy(o.p).applyMatrix4(place))*mm;if(d<-.4)bad+=(d+.4)**2;near=Math.min(near,d);if(d<2.5)n++}moves.forEach((v,i)=>bad+=((m[i]-v[0])/v[2])**2);return bad*1.2+3*Math.max(0,near)**2-.12*Math.min(n,40)};
  for(let round=0;round<3;round++){
    let best=palm();for(let k=1;k>.04;k*=.5)for(let i=0;i<m.length;i++)for(const way of [1,-1]){const old=m[i];m[i]+=way*k*moves[i][1];const c=palm();if(c<best)best=c;else m[i]=old}place=placeOf(m);
    for(let f=1;f<5;f++){const n=4*(f-1);let least=1e9,keep=null;const from=round?[[s[n+1],s[n+2]]]:[[s[n+1],s[n+2]],[15,40],[40,60],[25,85],[62,45],[75,80]];for(const [a,b] of from){s[n+1]=a;s[n+2]=b;if(!round)s[n+3]=b*.55;const c=search(f,[n+1,n+2,n+3,n],round?6:18);if(c<least){least=c;keep=s.slice(n,n+4)}}s.set(keep,n)}
    if(thumb){let least=1e9,keep=null;for(const from of round?[s.slice(16)]:[begin.slice(16),[50,50,30,5,15],[20,52,40,15,20],[8,45,42,25,30],[40,30,10,20,25]]){s.set(from,16);const c=search(0,[16,17,18,19,20],round?6:18);if(c<least){least=c;keep=s.slice(16)}}s.set(keep,16)}
  }
  return {shape:s,free:m,place};
}

const frame=(x,y)=>{const a=x.clone().normalize(),b=y.clone().addScaledVector(a,-y.dot(a)).normalize();return new T.Matrix4().makeBasis(a,b,a.clone().cross(b))};
/** The table as it stands, measured again: {'bucket R': {deep, palm, near}, …}, millimetres. deep: under the surface; the others: away from it. */
export function check(){
  const l={};for(const [id,F] of Object.entries(FIT)){const sdf=shapeOf(({...both,...hand})[id]??LOADS[id].draw);for(const side in F){const {shape,at,turn}=F[side];l[id+' '+side]=measure(side,Float32Array.from(shape),sdf,new T.Matrix4().compose(V(...at),new T.Quaternion(...turn),V(1,1,1)).invert())}}
  return l;
}
const vec=a=>V(...a),told=[],out={},main=process.argv[1]===fileURLToPath(import.meta.url),want=process.argv.slice(2);
if(main)for(const [id,L] of Object.entries(LOADS)){
  if(want.length&&!want.includes(id))continue;
  const true_=shapeOf(({...both,...hand})[id]??L.draw),skin=L.kind==='rod'||id==='jug'?0:.0007,sdf=p=>true_(p)-skin;out[id]={}; // a handle that swings in the hand comes a little nearer
  for(const side of L.kind==='both'?['L','R']:L.kind==='rod'?['L','R']:['R']){
    const h=S[side].model,x=side==='L'?1:-1,al=vec(h.along),ac=vec(h.across),pa=vec(h.palm),K=vec(h.J[2][0]);let placeOf,moves,start;
    if(L.kind==='both'){
      // Two palms on the belly, fingers forwards round it, the weight on them.
      const [r,y,up]=L.at,n=V(x*Math.cos(up),-Math.sin(up),0),f=V(0,L.fall??-.22,1);f.addScaledVector(n,-f.dot(n)).normalize();const mid=al.clone().multiplyScalar(.066).addScaledVector(pa,.0145);
      placeOf=m=>{const at=V(x*r,y,L.back??-.01).addScaledVector(n,m[0]),to=frame(f,n.clone().negate()),now=frame(al,pa),R=to.clone().multiply(new T.Matrix4().makeRotationY(m[2])).multiply(new T.Matrix4().makeRotationZ(m[1])).multiply(now.clone().transpose());return R.setPosition(at.sub(mid.clone().applyMatrix4(R.clone().setPosition(0,0,0))))};
      moves=[[0,.004,.02],[0,.06,.12],[0,.05,.10]];start=curl(.32);
    }else{
      // A handle through the hand. Its own line at the place where it is held, and which way it hangs.
      const line=vec(L.line).normalize(),down=vec(L.down),r=L.r,from=vec(L.from);
      placeOf=m=>{const dir=ac.clone().multiplyScalar(Math.cos(m[2])).addScaledVector(al,Math.sin(m[2])),at=K.clone().multiplyScalar(.86).addScaledVector(al,m[0]).addScaledVector(pa,(L.kind==="rod"?Math.max(.028,r+SEAT):.0145+r)+m[1]),hand=frame(dir,al),thing=frame(line,down),R=thing.clone().multiply(hand.clone().transpose());return R.setPosition(from.clone().sub(at.applyMatrix4(R.clone().setPosition(0,0,0))))};
      // Where a rod lies is said by pose.hold(), and hero-grips.js takes the hand back from it as far as SEAT asks.
      moves=L.kind==='rod'?[]:[[.0,.004,.02],[0,.003,.012],[L.tilt??.10,.06,.16]];start=grasp(h,r,.0145,.21);
      if(L.kind==='rod'){const p=placeOf;placeOf=()=>p([0,0,.21])}
    }
    // From several beginnings, and the best is kept.
    let got,m,least=1e9;const near=FIT[L.r>.013?'rod20':'rod8']?.[side]?.shape;
    for(const from of L.kind==='hang'&&near?[start,near]:[start])for(const tilt of L.kind==='hang'?[0,.09,-.07]:[0]){
      const mv=moves.map(v=>[...v]);if(tilt)mv[2][0]+=tilt;const o=fit(side,sdf,placeOf,from,mv),k=measure(side,o.shape,sdf,o.place),bad=3*Math.max(0,k.deep-1)+k.near.reduce((s,v)=>s+Math.max(0,v),0)+Math.max(0,k.palm);if(bad<least){least=bad;got=o;m=k}if(least<.5)break;
    }
    told.push(`${id} ${side}: deepest ${m.deep.toFixed(1)} mm, palm ${m.palm.toFixed(1)}, fingers ${m.near.map(v=>v.toFixed(1)).join(' ')}`);console.log(told.at(-1));
    const M=got.place.clone().invert(),p=V(),q=new T.Quaternion(),sc=V();M.decompose(p,q,sc);
    // The load as the hand has it: its place from the wrist, in the space of the hand at rest, and its turn.
    out[id][side]={shape:[...got.shape].map(v=>Math.round(v*10)/10),at:p.toArray().map(v=>+v.toFixed(5)),turn:q.toArray().map(v=>+v.toFixed(5))};
  }
}
if(main){
const file=new URL('../src/game/hero-grips.js',import.meta.url),text=readFileSync(file,'utf8'),old=/\/\/ <fit>\nexport const FIT=(.*?);\n\/\/ <\/fit>/s.exec(text),all={...JSON.parse(old[1]),...out};
writeFileSync(file,text.replace(old[0],()=>`// <fit>\nexport const FIT={\n${Object.entries(all).map(([k,v])=>`${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n};\n// </fit>`));
}
