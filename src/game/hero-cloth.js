// His cloth: tunic, belt and mantle, as they are cut, hung and moved.
//
// Each garment was woven, sewn and girt once on this body by a slow solver (pipeline/cloth/hero_drape.py), with its true
// size and weight; standing still he wears exactly that. When he moves a coarse net of its threads is moved in the page
// (hero-cloth-solver.js), and the thirty thousand points of the drape ride on it in the shader (hero-loom.js), so the
// folds are cloth and not paint. How it looks close by is hero-weave.js, what is tied round it hero-belt.js, the mantle
// hero-mantle.js.
//
//   clothFiles() → files
//   buildCloth(ctx, files, {wear, figure}) → promise of a part {meshes, parts:{chiton, belt}, wear, covers, surface, missing}
// wear: {tunic, belt, mantle}, the numbers of life/wear/catalogue.js (make) with the id, or null
// figure: his measure, from hero-skin.js
// wear comes back as it was given: his double in the scenes takes its colours from it (living/lykos.js, wearing)
// covers {shade}: what the skin has to know about what lies on it (hero-skin.js, cover)
// surface {points, joints, weights, full, skeleton}: what lies outermost on the trunk at rest, for the strap of the bag:
//   points in the space of root; joints index skeleton.bones, weights 0..full
// missing: ids of wear that this part cannot draw yet
// resume(old): the part it takes over from, for the swing of the cloth when he changes while walking
import * as T from 'three';
import {garment,Cloth} from './hero-loom.js';
import {ClothSolver,atOnce,limbTables,plates,solverCode,standoff} from './hero-cloth-solver.js';
import {look,weave,shadow,yarn} from './hero-weave.js';
import {beltShape,beltLook} from './hero-belt.js';
import {buildMantle,drapes} from './hero-mantle.js';

// What the dress sheet says about each cloth and the wardrobe does not (reports/hero10/dress-sheet.md). file: the drape.
// bend, damp: how the net moves; the rest is what the shader draws. A garment not named here takes the one of its cut.
const CLOTH={
  sack:{file:'sack',threads:[600,560],bend:15,damp:1.0,drag:.28,slub:.058,mottle:.10,fuzz:.85,through:.012,rough:.96,relief:1.5,fadeTo:0x94714c,fade:.24,hem:.012,fold:.062},
  chiton:{file:'cream',threads:[1050,960],bend:9,damp:1.25,drag:.28,slub:.055,mottle:.045,fuzz:.45,through:.20,rough:.92,relief:1,fade:.04,fadeTo:0xeee2cb,hem:.010,air:[1.17,.97,.82]},
};
export const OWN={
  't-sack':{colour:0x6d5038,mends:[
    // The hole over the left hip, closed with a piece of older cloth; the thin place on the right shoulder, darned.
    {at:[.705,.415],half:[.047,.058],turn:.10,colour:0x54402f},{at:[.300,1.062],half:[.017,.021],turn:-.2,darn:true,colour:0x7c5e40}]},
  't-cream':{colour:0xd8c9af,band:{from:.031,width:.027,pattern:'lozenge',colour:0xa9813f}},
};
export const clothOf=make=>CLOTH[make.cut]??CLOTH.chiton;
export async function clothFiles(){yarn();await Promise.all([garment('sack'),solverCode()]);return {}}

const measured=new WeakMap();
/** The mesh of his skin (hero-skin.js), which has more joints than his pose. */
const skinOf=root=>{let b=null;root.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.userData.rest&&(!b||o.geometry.attributes.position.count>b.geometry.attributes.position.count))b=o});return b};
/** The body that he has, measured once: his limbs, and the skin of his trunk as small plates. measuring() does it in steps of a few milliseconds. */
export const measure=ctx=>atOnce(measuring(ctx));
export function* measuring({root,body:kit,pose}){
  const body=skinOf(root)??kit,g=body.geometry;let m=measured.get(g);if(m)return m;const s=g.attributes.skinWeight,rest=g.userData.rest??g.attributes.position.array,full=s.array instanceof Uint16Array?65535:s.array instanceof Uint8Array?255:1,names=body.skeleton.bones.map(b=>b.name.replace(/^Bip01_/,'')),J=g.attributes.skinIndex.array;
  const live=[g.attributes.position.array,g.attributes.normal.array];
  const limbs=yield* limbTables(rest,J,s.array,full,names,n=>pose.list[pose.at[n]].P0.toArray()),out=normals(rest,g.index.array);yield;
  m={limbs,plates:yield* plates(rest,out,J,s.array,full,names)};m.plates.live=()=>live;measured.set(g,m);return m;
}
function normals(p,ix){
  const n=new Float32Array(p.length);for(let i=0;i<ix.length;i+=3){
    const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2],x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2],X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u;for(const k of [a,b,c]){n[k]+=X;n[k+1]+=Y;n[k+2]+=Z}}
  for(let i=0;i<n.length;i+=3){const l=1/(Math.hypot(n[i],n[i+1],n[i+2])||1);n[i]*=l;n[i+1]*=l;n[i+2]*=l}return n;
}

/** The middle of each palm, in his space, once a picture for all that he wears. */
const _h=new Float32Array(8),_u=new T.Vector3();
function palms(pose){['L','R'].forEach((s,k)=>{const b=pose.list[pose.at[s+'_Hand']],f=pose.list[pose.at[s+'_Forearm']];const a=b.palm??=new T.Vector3().copy(b.P0).sub(f.P0).setLength(.08).applyQuaternion(new T.Quaternion().copy(b.Q0).invert());_u.copy(a).applyQuaternion(b.Q).add(b.P);_u.toArray(_h,4*k);_h[4*k+3]=1});return _h}

/** One woven thing that hangs on him: mesh, net and solver. */
export class Hanging{
  constructor(ctx,g,numbers,solver,base,cloth=null){this.base=base;this.ctx=ctx;this.g=g;this.numbers=numbers;g.root=ctx.root;this.cloth=cloth??new Cloth(g);const m=measure(ctx);this.solver=new ClothSolver(g,m.limbs,solver,m.plates)}
  /** The same with a breath between its parts. */
  static async on(ctx,g,...how){for(const _ of measuring(ctx))await ctx.breath();g.root=ctx.root;const cloth=new Cloth(g);await ctx.breath();const h=new Hanging(ctx,g,...how,cloth);await ctx.breath();return h}
  async make(name,second=null){
    await this.cloth.finish(this.ctx.breath);if(second)this.cloth.graft(second.ends);await this.ctx.breath();
    const m=this.mesh=new T.Mesh(this.cloth.geometry,second?[weave(this.cloth,this.numbers,{base:this.base}),second.look]:[weave(this.cloth,this.numbers,{base:this.base})]);m.name=name;m.customDepthMaterial=shadow(this.cloth);this.cloth.simple(m);
    m.userData.casts=true;m.userData.livingShadow=true;m.userData.points=()=>this.cloth.points();m.userData.net=this.cloth.net;m.userData.solver=this.solver;m.getVertexPosition=(i,v)=>this.cloth.point(i,v);m.frustumCulled=false;this.ctx.root.add(m);return this;
  }
  follow(dt,motion){const s=this.solver,h=palms(this.ctx.pose),u=this.cloth.uniforms.uHands.value;for(let i=0;i<8;i++)u[i>>2].setComponent(i&3,h[i]);if(s.step(dt,motion,this.ctx.pose)){s.laid(h,this.under??.022);this.cloth.write(s.picture())}}
  reset(){this.solver.fresh=true}
  dispose(){this.cloth.picture.dispose();this.mesh.customDepthMaterial.dispose()}
}

// What he has on: the next garment looks beforehand where each of its threads lies on it, so that the change itself is short.
let lately=null;
export async function buildCloth(ctx,files,{wear}){
  const {root,breath}=ctx,make=wear.tunic,own={...clothOf(make),...OWN[make.id]},g=await garment(own.file),scale=.955;
  const size=[(g.grid[1]-1)*g.step,(g.grid[0]-1)*g.step],stop=g.stops,border=own.band??(make.border?{from:make.border.from/scale,width:make.border.width/scale,pattern:'lines',...make.border}:null);
  const numbers=look({...own,colour:own.colour??make.colour,threads:own.threads.map(n=>n*scale),size,belt:stop[0][0]*g.step,slot:stop[0][1]*g.step,neck:stop[1].map(c=>c*g.step),band:border,salt:make.salt*.55,dust:make.dust*.6});
  const tunic=await Hanging.on(ctx,g,numbers,{bend:own.bend,damp:own.damp,drag:own.drag,slack:.085},make.colour),{cloth}=tunic;await breath();if(lately&&lately!==g){tunic.solver.nearest(lately.rest);await breath()}lately??=g;
  let belt=null,ends=null;
  if(wear.belt){await cloth.finish(breath);const shape=beltShape(cloth,wear.belt);ends={ends:shape.ends,look:beltLook(wear.belt,cloth.uniforms)};belt=loop(ctx,g,shape.loop,beltLook(wear.belt),tunic.solver);await breath()}
  await tunic.make('chiton',ends);const chiton=tunic.mesh;chiton.userData.wet=[.50,-.30];
  const mantle=wear.mantle&&drapes(wear.mantle)?await buildMantle(ctx,wear.mantle,tunic,Hanging):null;
  const meshes=[chiton];if(belt)meshes.push(belt.mesh);if(mantle)meshes.push(mantle.mesh);
  const parts={chiton};if(belt)parts.belt=belt.mesh;if(mantle)parts.mantle=mantle.mesh;
  return {meshes,parts,wear,tunic,mantle,covers:{shade:new T.Color(make.colour).multiply(new T.Color(.74,.66,.56))},missing:wear.mantle&&!mantle?[wear.mantle.id]:[],surface:surface(ctx,g,cloth),
    // The mantle first: the tunic lies under it.
    before(dt,motion){mantle?.before(dt,motion)},
    // No mantle, no hand that it has: left standing from the one he took off, his staff stayed in that hand up every wall.
    follow(dt,motion){if(mantle)mantle.follow(dt,motion);else ctx.pose.Lhand.lent=false;tunic.follow(dt,motion);if(mantle)belt?.follow()},
    reset(){mantle?.reset();tunic.reset()},
    // Farther off the picture has fewer threads and the solver takes longer steps. Two garments share the time of one: with the mantle on both take
    // the steps of the middle distance from the start, 5 to a picture in place of 7. Heavy wool shows no difference, and the pair stays under a millisecond.
    detail(n){for(const h of [tunic,mantle?.h])if(h){h.cloth.detail(n);h.solver.coarse=Math.max([0,1,2][n]??2,mantle?1:0)}},
    resume(old){lately=g;if(old.tunic&&tunic.solver.take(old.tunic.solver))cloth.write(tunic.solver.picture());mantle?.take(old.mantle)},
    dispose(){tunic.dispose();mantle?.dispose();belt?.skeleton.dispose()}};
  void root;
}

/** The matrix that the skin has where a point has these joints and weights, in the stance of the drape. */
function carried(g,i,M=new T.Matrix4()){
  const e=new Float64Array(12);for(let c=4*i;c<4*i+4;c++){const w=g.weights[c];if(w)for(let k=0;k<12;k++)e[k]+=w*g.stance[g.joints[c]][k]}
  return M.set(e[0],e[1],e[2],e[3],e[4],e[5],e[6],e[7],e[8],e[9],e[10],e[11],0,0,0,1);
}
function skeletonOf(ctx,g){
  const S=skinOf(ctx.root)?.skeleton,own=n=>S?S.bones.findIndex(b=>b.name===n||b.name==='Bip01_'+n):-1,bones=[],back=[];
  for(const j of g.used){const n=g.bones[j],k=own(n);if(k>=0){bones.push(S.bones[k]);back.push(S.boneInverses[k].clone())}else{const b=ctx.bone(n);bones.push(b);back.push(ctx.inverse(b))}}return new T.Skeleton(bones,back);
}
function loop(ctx,g,geometry,material,solver){
  const i=[...g.stray].findIndex(s=>s===0),back=carried(g,i).invert(),n=geometry.attributes.position.count,J=new Uint16Array(4*n),W=new Float32Array(4*n),to=new Map(g.used.map((j,k)=>[j,k]));
  // How far the mantle lies over it, all the way round: from the threads that it ties.
  const tied=[...g.stray.keys()].filter(k=>g.stray[k]===0),rest=g.rest,mid=tied.reduce((a,k)=>a+rest[3*k+2],0)/tied.length,way=(x,z)=>(Math.atan2(x,z-mid)/6.283185+1)%1,p=geometry.attributes.position,at=new Float32Array(n),bins=Array.from({length:24},(_,b)=>tied.filter(k=>Math.abs((way(rest[3*k],rest[3*k+2])*24-b+36)%24-12)<1.6));
  for(let v=0;v<n;v++)at[v]=way(p.getX(v),p.getZ(v));geometry.setAttribute('aWay',new T.BufferAttribute(at,1));geometry.applyMatrix4(back);const under=material.userData.under;
  for(let v=0;v<n;v++)for(let c=0;c<4;c++){const w=g.weights[4*i+c];W[4*v+c]=w;J[4*v+c]=w?to.get(g.joints[4*i+c]):0}
  geometry.setAttribute('skinIndex',new T.BufferAttribute(J,4));geometry.setAttribute('skinWeight',new T.BufferAttribute(W,4));const skeleton=skeletonOf(ctx,g),mesh=ctx.put(geometry,material,'hero-belt',skeleton);mesh.userData.wet=[.55,-.25];return {mesh,skeleton,follow(){const c=solver.cover;for(let b=0;b<24;b++){let s=0;for(const k of bins[b])s+=c[k];under[b]=bins[b].length?s/bins[b].length:0}}};
}
/** Every second thread of the trunk, carried back to where the bones were bound, as far out as it is drawn. */
function surface(ctx,g,cloth){
  const [R,C]=g.grid,rest=cloth.geometry.attributes.position.array,at=g.at,cell=new Map(),P=[],J=[],W=[],v=new T.Vector3(),memo=new Map(),out=standoff(g),to=new Map(g.used.map((j,k)=>[j,k]));for(let i=0;i<g.direct.length;i+=2)cell.set(g.direct[i],g.direct[i+1]);
  for(let q=0;q<g.sheets.length;q++)for(let r=0;r<R;r+=2)for(let c=0;c<C;c+=2){
    const i=q*R*C+r*C+c;if(rest[3*i+1]<.86)continue;const k=cell.get((Math.round(at[4*i+1]/512)+1)*g.wide+Math.round(at[4*i]/512)+1);if(k===undefined)continue;
    let m=memo.get(k);if(!m)memo.set(k,m=carried(g,k).invert());v.fromArray(rest,3*i).applyMatrix4(m);const far=(rest[3*i+1]>1.40?.003:.008)-out[k];P.push(v.x+g.skin[3*k]*far,v.y+g.skin[3*k+1]*far,v.z+g.skin[3*k+2]*far);for(let c=0;c<4;c++){const w=Math.round(g.weights[4*k+c]*65535);W.push(w);J.push(w?to.get(g.joints[4*k+c]):0)}
  }
  return {points:Float32Array.from(P),joints:Uint16Array.from(J),weights:Uint16Array.from(W),full:65535,skeleton:skeletonOf(ctx,g)};
}
