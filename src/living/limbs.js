// Hands and feet for the people nearest to the lens: round fingers with nails
// and knuckles, and toes that stand apart. They lie on the crowd's own joints,
// so every recorded movement and every grip still fits. The body's own hands
// and feet are cut off where the new ones begin.
//
// Shapes and skin: MakeHuman (CC0), prepared by pipeline/build_hands.py.
import {at as addressOf} from '../core/address.js';
import * as T from 'three';

const base='/generated/people/',kinds={i1:Int8Array,u1:Uint8Array,u2:Uint16Array,i2:Int16Array,f4:Float32Array};
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
export function readLimbs(b){
  const n=new Uint32Array(b,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](b,4+n+at,length);
  return {...meta,a};
}
export async function loadLimbs(name){
  const r=await fetch(addressOf(`${base}limbs-${name}.bin`));if(!r.ok)throw Error(`limbs-${name}.bin ${r.status}`);
  return readLimbs(await r.arrayBuffer());
}
/** Light skin in the upper half of the picture, dark skin with its pale palms in the lower. */
export const limbPicture=()=>new T.TextureLoader().loadAsync(addressOf(base+'limbs.jpg')).then(t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});

/** photo and own read the body's skin picture and the limbs' one, 0 to 1 as stored. */
export function limbs(data,rig,photo,own){
  const {a}=data,n=a.position.length/3,g=new T.BufferGeometry(),at=data.bones.map(b=>rig.index[b]);
  const uv=new Float32Array(2*n),seam=new Float32Array(4*n),digit=Uint8Array.from(a.digit),f=(k,s)=>Float32Array.from(a[k],v=>v*s);
  const sum=[0,0,0],pale=[0,0,0],deep=[0,0,0];let all=0;
  for(let i=0;i<n;i++){
    const u=a.uv[2*i]/65535,v=a.uv[2*i+1]/65535,s=a.seam[i]/255,skin=photo(a.skin[2*i]/65535,a.skin[2*i+1]/65535).map(linear);
    uv[2*i]=u;uv[2*i+1]=.5+.5*v;seam.set(skin,4*i);seam[4*i+3]=s;
    if(s>.05&&s<.95){const p=own(u,.5-.5*v).map(linear),d=own(u,1-.5*v).map(linear);all++;for(let k=0;k<3;k++){sum[k]+=skin[k];pale[k]+=p[k];deep[k]+=d[k]}}
  }
  g.setIndex(new T.BufferAttribute(Uint32Array.from(a.index),1));
  for(const [k,b,w,q] of [['position',f('position',2/32767),3],['normal',f('normal',1/127),3],['uv',uv,2],['bi',Uint8Array.from(a.joints,j=>at[j]??0),4],['bw',f('weights',1/65535),4],['seam',seam,4],['digit',digit,4,true]])g.setAttribute(k,new T.BufferAttribute(b,w,!!q));
  const own_=stump(g,data.planes,true);
  // What turns either picture into this body's own skin.
  own_.userData.tone={pale:sum.map((v,k)=>v/Math.max(pale[k],1e-3)),deep:sum.map((v,k)=>v/Math.max(deep[k],1e-3))};
  return own_;
}

/** The body without what the limbs replace, or with "beyond" the limbs up to a hand's breadth of overlap less:
 * cut along a clean line, no triangle left out or doubled. */
export function stump(g,planes,beyond=false){
  const A=g.attributes,n=A.position.count,s=g.index.array,far=new Float32Array(n);
  for(let i=0;i<n;i++){
    const x=A.position.getX(i),y=A.position.getY(i),z=A.position.getZ(i);far[i]=1;
    for(const [a,b,c,d,X,Y,Z,r,over] of planes)if(Math.hypot(x-X,y-Y,z-Z)<r)far[i]=Math.min(far[i],beyond?d+over-a*x-b*y-c*z:a*x+b*y+c*z-d);
  }
  const names=Object.keys(A).filter(k=>k!=='turn'&&k!=='slot'),more=Object.fromEntries(names.map(k=>[k,[]])),made=new Map(),index=[];let count=n;
  const between=(i,j)=>{
    const key=i<j?i*65536+j:j*65536+i;if(made.has(key))return made.get(key);
    const t=far[i]/(far[i]-far[j]),mix=(k,w)=>Array.from({length:w},(_,c)=>A[k].getComponent(i,c)*(1-t)+A[k].getComponent(j,c)*t),l=mix('normal',3),h=Math.hypot(...l)||1;
    const w=new Map();for(const [v,q] of [[i,1-t],[j,t]])for(let k=0;k<4;k++){const b=A.bi.getComponent(v,k);w.set(b,(w.get(b)??0)+q*A.bw.getComponent(v,k))}
    const best=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),total=best.reduce((q,[,v])=>q+v,0)||1;while(best.length<4)best.push([0,0]);
    for(const k of names)more[k].push(...k==='normal'?l.map(v=>v/h):k==='bi'?best.map(q=>q[0]):k==='bw'?best.map(q=>q[1]/total):mix(k,A[k].itemSize));
    made.set(key,count);return count++;
  };
  for(let i=0;i<s.length;i+=3){
    const t=[s[i],s[i+1],s[i+2]],keep=t.filter(v=>far[v]>0).length;
    if(keep===3)index.push(...t);
    if(keep===0||keep===3)continue;
    const p=[];for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];if(far[a]>0)p.push(a);if(far[a]>0!==far[b]>0)p.push(between(a,b))}
    for(let k=2;k<p.length;k++)index.push(p[0],p[k-1],p[k]);
  }
  const out=new T.BufferGeometry();
  for(const k of names){
    const w=A[k].itemSize,type=k==='bi'?Uint8Array:Float32Array,b=new type(w*count);for(let i=0;i<n;i++)for(let c=0;c<w;c++)b[w*i+c]=A[k].getComponent(i,c);
    b.set(more[k],w*n);out.setAttribute(k,new T.BufferAttribute(b,w));
  }
  out.setIndex(new T.BufferAttribute(Uint32Array.from(index),1));out.userData.arms=g.userData.arms;return out;
}

/**
 * The two bones of a forearm turn about each other, so its skin turns along the whole length. The recordings put
 * all of that turn into the wrist, which then pinches like a wrung cloth. Two more joints for each arm, behind the
 * others, take half of the hand's turn and all of it. table: from bake() in folk-clips.js.
 */
export function forearms(table,rig){
  const {width,rows}=table,old=table.texture.image.data,wide=width+12,data=new Float32Array(4*wide*rows),F=new T.Matrix4(),H=new T.Matrix4(),M=new T.Matrix4(),q=new T.Quaternion(),back=new T.Matrix4();
  const arms=armsOf(rig),read=(m,row,b)=>{const o=4*(row*width+3*b);return m.set(...old.subarray(o,o+12),0,0,0,1)};
  for(let row=0;row<rows;row++){
    data.set(old.subarray(4*row*width,4*(row+1)*width),4*row*wide);
    arms.forEach(({fore,hand,elbow,axis},k)=>{
      read(F,row,fore);read(H,row,hand);q.setFromRotationMatrix(M.copy(F).invert().multiply(H));
      let turn=2*Math.atan2(q.x*axis.x+q.y*axis.y+q.z*axis.z,q.w);if(turn>Math.PI)turn-=2*Math.PI;else if(turn<-Math.PI)turn+=2*Math.PI;
      for(let j=0;j<2;j++){
        const e=M.makeRotationAxis(axis,turn*(j+1)/2).setPosition(elbow).multiply(back.makeTranslation(-elbow.x,-elbow.y,-elbow.z)).premultiply(F).elements;
        for(let i=0;i<3;i++)for(let c=0;c<4;c++)data[4*(row*wide+width+3*(2*k+j)+i)+c]=e[4*c+i];
      }
    });
  }
  const texture=table.texture.clone();texture.image={data,width:wide,height:rows};texture.needsUpdate=true;
  return {...table,texture,width:wide};
}
const armsOf=rig=>['L','R'].map(s=>{
  const fore=rig.index[s+'_Forearm'],hand=rig.index[s+'_Hand'],elbow=new T.Vector3().setFromMatrixPosition(rig.rest[fore]),axis=new T.Vector3().setFromMatrixPosition(rig.rest[hand]).sub(elbow),long=axis.length();
  return {fore,hand,elbow,axis:axis.divideScalar(long),long};
});
/** Hands the forearm's skin over to those joints, bit by bit from elbow to wrist. */
export function alongForearm(g,rig){
  if(g.userData.arms)return g;g.userData.arms=true;
  const {position:p,bi,bw}=g.attributes,v=new T.Vector3();
  armsOf(rig).forEach(({fore,elbow,axis,long},k)=>{
    for(let i=0;i<p.count;i++){
      let share=0;const w=new Map();for(let c=0;c<4;c++){const b=bi.getComponent(i,c),q=bw.getComponent(i,c);if(!q)continue;if(b===fore)share+=q;else w.set(b,(w.get(b)??0)+q)}
      if(!share)continue;
      const t=2*T.MathUtils.clamp(v.fromBufferAttribute(p,i).sub(elbow).dot(axis)/long,0,1);
      for(const [b,q] of [[fore,Math.max(0,1-t)],[rig.columns+2*k,1-Math.abs(t-1)],[rig.columns+2*k+1,Math.max(0,t-1)]])if(q>0)w.set(b,share*q);
      const best=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=best.reduce((s,q)=>s+q[1],0);
      for(let c=0;c<4;c++){bi.setComponent(i,c,best[c]?.[0]??0);bw.setComponent(i,c,(best[c]?.[1]??0)/sum)}
    }
  });
  return g;
}

/** Sandal straps were laid on the old foot. Lift them, whole, to where they lie on this one. */
export function overFoot(sandal,foot){
  const p=sandal.attributes.position,q=foot.attributes.position,m=foot.attributes.normal,n=p.count,push=new Float32Array(3*n),cell=.012,grid=new Map();
  const key=(x,y,z)=>Math.floor(x/cell)*73856093^Math.floor(y/cell)*19349663^Math.floor(z/cell)*83492791;
  for(let i=0;i<q.count;i++){const y=q.getY(i);if(y>.16||y<.002)continue;const k=key(q.getX(i),y,q.getZ(i));grid.has(k)?grid.get(k).push(i):grid.set(k,[i])}
  const lift=new Float32Array(n);
  for(let i=0;i<n;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.004)continue;
    let best=1e-4,at=-1;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++)for(const j of grid.get(key(x+a*cell,y+b*cell,z+c*cell))??[]){const d=(q.getX(j)-x)**2+(q.getY(j)-y)**2+(q.getZ(j)-z)**2;if(d<best){best=d;at=j}}
    if(at<0)continue;
    const N=[m.getX(at),m.getY(at),m.getZ(at)],h=(x-q.getX(at))*N[0]+(y-q.getY(at))*N[1]+(z-q.getZ(at))*N[2];
    if(h<.0008){lift[i]=.0008-h;push.set(N.map(v=>v*lift[i]),3*i)}
  }
  // A strap moves as one piece, or it would be pressed flat.
  const P=new Float32Array(p.array.length);
  for(let i=0;i<n;i++){
    let most=0,at=-1;for(let j=0;j<n;j++){if(lift[j]<=most)continue;const d=(p.getX(j)-p.getX(i))**2+(p.getY(j)-p.getY(i))**2+(p.getZ(j)-p.getZ(i))**2;if(d<4.9e-5&&p.getY(i)>.004){most=lift[j];at=j}}
    if(at>=0)for(let k=0;k<3;k++)P[3*i+k]=push[3*at+k];
  }
  // Its neighbours come along a little way, so that it bends and does not tear.
  const s=sandal.index.array,near=Array.from({length:n},()=>[]);for(let i=0;i<s.length;i++){const a=s[i],b=s[i-i%3+(i+1)%3];near[a].push(b);near[b].push(a)}
  const same=new Map();for(let i=0;i<n;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5e3)).join();same.has(k)?same.get(k).push(i):same.set(k,[i])}
  for(const l of same.values())if(l.length>1){const all=[...new Set(l.flatMap(i=>near[i]))];for(const i of l)near[i]=all}
  let move=P;for(let turn=0;turn<5;turn++){const next=move.slice();for(let i=0;i<n;i++){if(p.getY(i)<.004||!near[i].length)continue;for(let k=0;k<3;k++){let d=0;for(const j of near[i])d+=move[3*j+k];next[3*i+k]=.45*move[3*i+k]+.55*d/near[i].length}}move=next}
  for(let i=0;i<n;i++){move[3*i]+=p.getX(i);move[3*i+1]+=p.getY(i);move[3*i+2]+=p.getZ(i)}
  sandal.setAttribute('position',new T.BufferAttribute(move,3));return sandal;
}

/** Nails, palms and soles. Millimetres inside a nail, the way along it, how far a point looks to the palm, the scale of its picture. */
export const limbVertex=/* glsl */`attribute vec4 seam,digit;varying vec4 vSeam,vDigit;`;
export const limbPlace=/* glsl */`vSeam=seam;vDigit=vec4(digit.x*8.-3.,(digit.y-.25)*1.5,digit.z,digit.w*4.);`;
export const limbFragment=/* glsl */`varying vec4 vSeam,vDigit;float nailOn=0.;`;
/** Near the cut the body gives up the shading painted into its normal picture, which the limbs do not have. */
export const cutKeep=planes=>{const [a,b,c,d]=planes.find(p=>p[0]<-.1),y=planes.find(p=>p[1]===1)[3],n=v=>v.toFixed(5);
  return `smoothstep(0.,.05,vRestAt.y<.6?vRestAt.y-${n(y)}:abs(vRestAt.x)>.3?dot(vec3(${n(a)},${n(b)},${n(c)}),vec3(abs(vRestAt.x),vRestAt.yz))-${n(d)}:1.)`};
/** After the map: pale or deep skin, then the body's own colour where the two meet. */
export const limbTone=({pale,deep})=>{const v=a=>`vec3(${a.map(n=>n.toFixed(4)).join(',')})`;return /* glsl */`
  float deepSkin=smoothstep(.30,.16,dot(vSkin,vec3(.3,.6,.1)));
  diffuseColor.rgb=mix(mix(diffuseColor.rgb*${v(pale)},texture2D(map,vMapUv-vec2(0.,.5)).rgb*${v(deep)},deepSkin),vSeam.rgb,vSeam.a);`};
/** After the tint. A nail is a clear plate over pink flesh: paler at the root, white where it stands free. */
export const limbNail=/* glsl */`
  float nailAt=fwidth(vDigit.x)*.75+.06;nailOn=smoothstep(-nailAt,nailAt,vDigit.x-.05);
  {
    float glow=dot(diffuseColor.rgb,vec3(.3,.6,.1));vec3 bed=mix(diffuseColor.rgb*vec3(1.16,.98,.96)+.012,vec3(.40,.24,.19),.30*deepSkin);
    bed=mix(bed,bed*.6+vec3(.20,.165,.145)*mix(1.,.8,deepSkin),.55*(1.-smoothstep(.04,.24,vDigit.y)));
    bed=mix(bed,vec3(.47,.40,.31),.72*smoothstep(.80,.90,vDigit.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,bed,nailOn);
    // The fold round it holds shade and a little of the day's work.
    diffuseColor.rgb*=1.-.42*exp(-pow((vDigit.x+.10)/.32,2.))*step(-2.9,vDigit.x);
  }`;
