// Reads generated/people/hero-head.bin: head, neck and upper breast of Lykos with teeth, tongue, two eyeballs and
// 52 expressions named as in ARKit. Made by pipeline/build_hero_head.py, where the format is written down.
//
//   const H=await loadHeroHead(),g=headGeometry(H,'near',boneNames),face=heroFace(H,g);
//   face.set({jawOpen:.4,mouthSmileLeft:.3});
//
// Metres, in the rest pose of the 80 joint skeleton; +x is his left, +z the way he looks. The three meshes
// ('near', 'middle', 'light') share one list of points: a lighter one uses the first of them, so an expression,
// a hair root or a baked picture made for one is right for all three. The middle one draws the good teeth as well, which
// stand in one run farther back in the list: `beyond`, from and to.
import * as T from 'three';
import {at as addressOf} from '../core/address.js';

export const HERO_HEAD='/generated/people/hero-head.bin';
/**
 * Under the jaw his neck runs straight down and only then opens to the shoulders, as in the owner's picture; the scan
 * it is made from widened like a cone. The narrowing ends above the rim (1.485 m), where the skin meets the trunk and
 * the clothes lie, and before the jaw and chin. The normals follow the new slope.
 */
export const NECK={much:.060,from:[1.505,1.55],to:[1.585,1.622],front:[.02,.052]};
const ramp=(v,[a,b])=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return [t*t*(3-2*t),t>0&&t<1?6*t*(1-t)/(b-a):0]};
export function slimNeck(p,n,points){
  for(let i=0;i<3*points;i+=3){
    const y=p[i+1];if(y<=NECK.from[0]||y>=NECK.to[1]||p[i+2]>=NECK.front[1])continue;
    const [a,da]=ramp(y,NECK.from),[b,db]=ramp(y,NECK.to),[c,dc]=ramp(p[i+2],NECK.front),s=1-NECK.much*a*(1-b)*(1-c);
    const sy=-NECK.much*(da*(1-b)-a*db)*(1-c),sz=NECK.much*a*(1-b)*dc,x=p[i],nx=n[i]/s,ny=n[i+1]-x*sy*nx,nz=n[i+2]-x*sz*nx,l=Math.hypot(nx,ny,nz)||1;
    p[i]=x*s;n[i]=nx/l;n[i+1]=ny/l;n[i+2]=nz/l;
  }
}
/**
 * How his teeth stand on one another. In the scan the edges of the lower row reached four millimetres over the lower lip: whenever his jaw went down there stood two
 * rows edge to edge, the lower one in full light, and every open vowel was a bite. In a living mouth the upper row leads and stands before the lower one, and of that no more than the edge shows.
 */
export const BITE={down:.0025,back:.0012,tongue:.0014};
export function settleBite(p,a,tiers){
  const seen=new Set();for(const t of tiers)for(const [k,q] of t.parts.entries()){if(!k)continue;for(let i=q.start;i<q.start+q.count;i++){const v=a.index[i];if(seen.has(v))continue;seen.add(v);const w=a.jaw[v]/255;if(!w)continue;p[3*v+1]-=w*(k===1?BITE.down:BITE.tongue);if(k===1)p[3*v+2]-=w*BITE.back}}
  return p;
}
const kinds={i1:Int8Array,u1:Uint8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array};
export function readHeroHead(buffer){
  const n=new Uint32Array(buffer,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](buffer,4+n+at,length);
  const {points,origin,scale}=meta,position=new Float32Array(3*points),normal=new Float32Array(3*points);
  for(let i=0;i<3*points;i++){position[i]=a.position[i]/32767*scale.position+origin[i%3];normal[i]=a.normal[i]/32767}
  slimNeck(position,normal,points);settleBite(position,a,meta.tiers);
  return {...meta,a,position,normal,tier:Object.fromEntries(meta.tiers.map(t=>[t.name,t])),shape:Object.fromEntries(meta.shapes.map(s=>[s.name,s]))};
}
export async function loadHeroHead(url=addressOf(HERO_HEAD)){
  const r=await fetch(url);if(!r.ok)throw Error('hero-head.bin '+r.status);return readHeroHead(await r.arrayBuffer());
}
/** One of the three meshes. `bones` is the skeleton's list of joint names (the plain names, 'Head', 'L_Clavicle');
 *  without it skinIndex counts H.bones. With `jawJoint` the chin hangs on MJaw instead of moving by the shape jawOpen. */
export function headGeometry(H,tier='near',bones=H.bones,{jawJoint=false}={}){
  const t=H.tier[tier],n=t.beyond?.[1]??t.points,{a}=H,g=new T.BufferGeometry(),slot=H.bones.map(b=>bones.indexOf(b)),jaw=jawJoint?bones.indexOf(H.jawBone):-1;
  if(slot.includes(-1)||(jawJoint&&jaw<0))throw Error('hero head: the skeleton lacks a joint of '+[...H.bones,H.jawBone]);
  const skinIndex=new Uint8Array(4*n),skinWeight=new Uint8Array(a.skinWeight.subarray(0,4*n)),head=H.bones.indexOf('Head');
  for(let i=0;i<4*n;i++)skinIndex[i]=slot[a.skinIndex[i]];
  if(jawJoint)for(let i=0;i<n;i++){
    const share=a.jaw[i];if(!share)continue;let h=-1,free=-1;
    for(let k=4*i;k<4*i+4;k++){if(a.skinIndex[k]===head&&skinWeight[k])h=k;else if(!skinWeight[k])free=k}
    if(h<0||free<0)continue;const w=Math.round(skinWeight[h]*share/255);skinWeight[h]-=w;skinWeight[free]=w;skinIndex[free]=jaw;
  }
  g.setAttribute('position',new T.BufferAttribute(H.position.slice(0,3*n),3));g.setAttribute('normal',new T.BufferAttribute(H.normal.slice(0,3*n),3));
  g.setAttribute('uv',new T.BufferAttribute(a.uv.subarray(0,2*n),2,true));g.setAttribute('skinIndex',new T.BufferAttribute(skinIndex,4));g.setAttribute('skinWeight',new T.BufferAttribute(skinWeight,4,true));
  g.setIndex(new T.BufferAttribute(a.index.subarray(t.start,t.start+t.count),1));t.parts.forEach((p,i)=>{if(p.count)g.addGroup(p.start-t.start,p.count,i)});
  g.userData.tier=tier;return g;
}
/** A named region ('scalp', 'beard', 'brow', 'lip', 'lid') or 'open' or 'jaw', 0 to 1 for each point of a mesh. */
export const headRegion=(H,name,tier='near')=>new T.BufferAttribute(H.a[name].subarray(0,H.tier[tier].points),1,true);
/** Which way hair lies on the skin at point i: a unit vector along the surface. */
export function growth(H,i,out=new T.Vector3()){const g=H.a.grow;return out.set(g[3*i],g[3*i+1],g[3*i+2]).normalize()}
/** How the shut lids lie: for each point of the head, how many millimetres it stands above the line where the lashes meet when the eye is shut (below it: less
 *  than nothing; far from the eyes 99 above and -99 below), and where along the lid, -1 at the nose to 1 at the temple, more beside it. Read off the shape of the blink itself. */
export function lidLines(H,n=H.points){
  const out=new Float32Array(2*n),d=[0,0,0],PLACES=40,WIDE=1.9;for(let i=0;i<n;i++){out[2*i]=H.position[3*i+1]>H.eyes[0].centre[1]?99:-99;out[2*i+1]=4*Math.sign(Math.abs(H.position[3*i])-H.eyes[0].centre[0])||4}
  for(const [e,{centre:c}] of H.eyes.entries()){
    const s=H.shape['eyeBlink'+(e?'Right':'Left')],k=H.scale.shapes[s.name]/32767,row=new Map(),side=e?-1:1;for(let j=s.start;j<s.start+s.count;j++)row.set(H.a.dAt[j],j);
    // Where a point stands with the eye shut, as seen from the middle of the ball: how far to the side, how high.
    const at=i=>{const j=row.get(i);for(let q=0;q<3;q++)d[q]=H.position[3*i+q]+(j===undefined?0:k*H.a.dPos[3*j+q])-c[q];const f=Math.hypot(d[0],d[2]);return [side*Math.atan2(d[0],d[2]),Math.atan2(d[1],f),Math.hypot(f,d[1])]};
    const ring=[...H.loops['lidRing'+(e?'R':'L')]].map(at),az=ring.map(q=>q[0]),from=Math.min(...az),to=Math.max(...az),edge=new Float32Array(PLACES),deep=new Float32Array(PLACES);
    for(let q=0;q<PLACES;q++){const a=from+(to-from)*q/(PLACES-1);let high=0,all=0,far=0;for(let i=0;i<ring.length;i++){const w=Math.exp(-(((ring[i][0]-a)/.05)**2))+1e-9;high+=w*ring[i][1];far+=w*ring[i][2];all+=w}edge[q]=high/all;deep[q]=far/all}
    for(let i=0;i<n;i++){
      const x=H.position[3*i]-c[0],y=H.position[3*i+1]-c[1],z=H.position[3*i+2]-c[2];if(x*x+y*y+z*z>.034**2||z<-.012)continue;
      const [a,h,r]=at(i),u=(a-from)/(to-from);if(Math.abs(a)>WIDE)continue;const q=Math.min(PLACES-1.001,Math.max(0,u*(PLACES-1))),j=Math.floor(q),line=edge[j]+(edge[j+1]-edge[j])*(q-j),side_=2*u-1,w=Math.min(1,Math.max(0,(Math.abs(side_)-.6)/.3));
      // The wing of the nose lies before the corner, not beside it, as seen from the ball: what stands farther from the ball than the edge there is no lid.
      out[2*i]=(h-line)*r*1000;out[2*i+1]=side_+Math.sign(side_)*w*Math.max(0,r-deep[j]-.0018)/.004;
    }
  }
  return out;
}
/** One eyeball round 0 looking along +z; set it at H.eyes[0].centre (his left) and H.eyes[1].centre. */
export function eyeGeometry(H){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(H.a.ballPosition,3));g.setIndex(new T.BufferAttribute(H.a.ballIndex,1));g.computeVertexNormals();return g}
/** Moves a head geometry's points. Only the points an expression touches are written, and only when a value changed. What is written is always the whole place, never a step from
 * the last one: others (the slope of the neck, hero-skin.js) lay their own share over it and see by a changed number that it has to be laid again.
 *  also([points]): these move with every mesh, drawn or not. Lashes, brows and stubble hang on points of the near one, and
 *  stand still beside a moving lid if the mesh shown from two metres on leaves those out. */
export function heroFace(H,geometry){
  const {position:P,normal:N}=geometry.attributes,p=P.array,q=N.array,n=P.count,{dAt,dPos,dNor}=H.a,now=new Map(),touched=new Uint8Array(n);
  // Rows of a shape are sorted by point: a lighter mesh stops where its points end.
  const reach=n=>Object.fromEntries(H.shapes.map(s=>{let e=s.start+s.count;while(e>s.start&&dAt[e-1]>=n)e--;return [s.name,e]}));
  const reaches=new Map([[n,reach(n)]]);let ends=reaches.get(n),upto=n,beyond=null;const held=new Uint8Array(n),rows=new Map();
  // A shape with `between` rides on another one's way: a lid goes over the ball in a curve.
  const own=H.shapes.filter(s=>!s.between).map(s=>s.name),rider=Object.fromEntries(H.shapes.filter(s=>s.between).map(s=>[s.between,s.name]));
  // What the muscles do to a point is kept as a sum, and only a muscle that has changed is laid on it again, by its difference: in talk the jaw and lips move at every picture, brows and cheeks
  // hardly ever, and adding all of them up anew each time was a third of what the talk cost. on: how many muscles pull at the point. With none left it stands at rest exactly.
  const sum=new Float64Array(6*n),on=new Uint8Array(n),laid=new Map(),known=new Set(own);const list=new Uint16Array(n);let count=0;
  function add(from,to,a,b,step,which=null){
    for(let j=from;j<to;j++){
      const r=which?which[j]:j,i=dAt[r],k=6*i,d=3*r;if(!touched[i]){touched[i]=1;list[count++]=i}on[i]+=step;
      sum[k]+=a*dPos[d];sum[k+1]+=a*dPos[d+1];sum[k+2]+=a*dPos[d+2];sum[k+3]+=b*dNor[d];sum[k+4]+=b*dNor[d+1];sum[k+5]+=b*dNor[d+2];
    }
  }
  function lay(name,w){
    const was=laid.get(name)??0;if(w===was)return;if(w)laid.set(name,w);else laid.delete(name);
    const s=H.shape[name],by=w-was,a=by*H.scale.shapes[name]/32767,b=by*2/32767,step=(w?1:0)-(was?1:0),e=ends[name],more=upto<n?rows.get(name):null;add(s.start,e,a,b,step);
    if(more){let from=0;while(from<more.length&&more[from]<e)from++;add(from,more.length,a,b,step,more)}
  }
  // A point is written whole: what others have laid over it goes with the first muscle that moves it.
  function write(){
    const rest=H.position,way=H.normal;
    for(const name of own){const w=now.get(name)??0;lay(name,w);if(rider[name])lay(rider[name],w<1?4*w*(1-w):0)}
    for(let j=0;j<count;j++){
      const i=list[j],k=3*i,m=6*i;touched[i]=0;
      if(!on[i]){for(let c=0;c<6;c++)sum[m+c]=0;p[k]=rest[k];p[k+1]=rest[k+1];p[k+2]=rest[k+2];q[k]=way[k];q[k+1]=way[k+1];q[k+2]=way[k+2];continue}
      p[k]=rest[k]+sum[m];p[k+1]=rest[k+1]+sum[m+1];p[k+2]=rest[k+2]+sum[m+2];
      const x=way[k]+sum[m+3],y=way[k+1]+sum[m+4],z=way[k+2]+sum[m+5],l=1/(Math.sqrt(x*x+y*y+z*z)||1);q[k]=x*l;q[k+1]=y*l;q[k+2]=z*l;
    }
    // wrote: which points it was, for whoever lays his own share over them (hero-skin.js, nape).
    for(const a of [P,N]){a.clearUpdateRanges();if(upto<n){a.addUpdateRange(0,3*upto);if(beyond)a.addUpdateRange(3*beyond[0],3*(beyond[1]-beyond[0]))}a.needsUpdate=true;a.wrote={list,count,version:a.version}}count=0;
  }
  const face={names:own,get:name=>now.get(name)??0,
    /** The geometry holds the near mesh, but only a lighter one is drawn: from now on only its points are moved and sent (and those of also()). Returns whether that is a change. */
    tier(name){const m=Math.min(n,H.tier[name].points);if(m===upto)return false;for(const name of [...laid.keys()])lay(name,0);upto=m;beyond=H.tier[name].beyond;if(!reaches.has(m))reaches.set(m,reach(m));ends=reaches.get(m);write();return true},
    also(points){const some=laid.size;for(const name of [...laid.keys()])lay(name,0);for(const i of points)held[i]=1;for(const s of H.shapes){const l=[];for(let r=s.start;r<s.start+s.count;r++)if(held[dAt[r]])l.push(r);rows.set(s.name,Uint32Array.from(l))}if(some)write()},
    /** Values by name, 0 to 1; names left out keep theirs. Returns whether anything moved. */
    set(values){
      let changed=false;
      for(const name in values){const v=values[name];if(!known.has(name))throw Error('hero head: no expression '+name);const w=Math.min(1,Math.max(0,v));const d=Math.abs(w-(now.get(name)??0));if(!d||w&&d<1e-3)continue;changed=true;if(w)now.set(name,w);else now.delete(name)}
      if(changed)write();return changed;
    }};
  const far=H.tier.middle.beyond;if(far&&n>=far[1])face.also(Array.from({length:far[1]-far[0]},(_,k)=>far[0]+k));return face;
}
