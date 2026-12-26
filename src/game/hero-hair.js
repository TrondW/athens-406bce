// His hair and his stubble, hair by hair. pipeline/build_hero_hair.py grows them on the scalp of his own head after the
// owner's pictures of him; hero-hair-light.js draws them; this file lays them on him and moves them.
//
//   hairFiles(look, level) → files      buildHair(ctx, files, {head}) → part {meshes, parts:{curls, soft, rim, chin, shade, hull}, follow, reset, detail}
// head: the SkinnedMesh of the head as it is drawn (hero-head.js). A new shape of the head with the same points needs no new
// hair: each hair is held by three points of the head and goes where they have gone. With other points: run the script again.
//   parts.curls   ribbons on the scalp, some 21,000, on the bone 'Head': what is solid of them, drawn before the sky. From far
//                 away fewer and wider ones (uniform hairShare). parts.soft: their edges, the same points, after the sky
//   parts.rim     how far away the loose hairs are, for the lens of a talk and the haze of the day, and that they are hair, for the lamps
//   parts.hull    a smooth skin over the hair, unseen: it only tells the lamps and the lens how far away the hair is
//   parts.chin    the stubble, on the joints of the head's skin; it follows his face when he speaks
//   parts.shade   what the hair does to the light on brow, temples and nape: laid over the skin and multiplied. Its dark of the scalp lies
//                 only where hairs stand: the scalp of the head is painted farther down the brow than the locks begin
// Movement: fourteen springs round the head feel his acceleration and the wind (motion.wind); each hair hangs on two of them.
// A hat: body.parts.curls.userData.cover({normal, at}) with the plane of its rim, cover(null) when it comes off.
// In the water (body.soak) the strands stick together, lie down and shine.
import * as T from 'three';
import {at as addressOf} from '../core/address.js';
import {lampUniforms} from '../core/night-lights.js';
import {GUIDES,strandMaterial,rimMaterial,shadeMaterial,hullMaterial,lampSlots,hairLamps} from './hero-hair-light.js';
import {easeOf,lampEase} from './hero-face-skin.js';

export const HERO_HAIR='/generated/people/hero-hair.bin';
const kinds={i1:Int8Array,u1:Uint8Array,u2:Uint16Array,i2:Int16Array},clamp=(x,a,b)=>x<a?a:x>b?b:x,smooth=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export function readHeroHair(buffer){
  const n=new Uint32Array(buffer,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),a={};
  for(const [k,[at,length,kind]] of Object.entries(meta.arrays))a[k]=new kinds[kind](buffer,4+n+at,length);
  return {...meta,a};
}
export async function hairFiles(look,level){
  const r=await fetch(addressOf(HERO_HAIR));if(!r.ok)throw Error('hero-hair.bin '+r.status);
  return {F:readHeroHair(await r.arrayBuffer()),level};
}

/** How far away he is (metres through a lens of 56 degrees) → the share of his hairs that are drawn. The rest get wider. */
export const shareAt=d=>d<1?.62+.38*smooth(d,.42,.30):clamp(.62/d**1.12,.045,1);
/** Hairs, by rank, that each level of detail has in its list, and which of the nine points of a hair it uses. A level is only drawn where shareAt is below that. */
// A hair that is nearly straight there does with fewer: `off` metres may be missing at its bends.
const LEVELS=[{rank:1.01,heaps:[.42,.70,1.01],use:[0,1,2,3,4,5,6,7,8],off:.00022},{rank:.48,heaps:[.15,.24,.35,.48],use:[0,2,4,6,8],off:.0007},{rank:.10,heaps:[.066,.10],use:[0,4,8],off:.003}];

// ---- the box of numbers round the head: how thick the hair is ----
const CELL=.004,FULL=1.7; // 255 stands for 1.7 mm of ribbon in a cubic millimetre
async function thickness(line,F,width,head,breath){
  const {strands:n,points:m}=F,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<line.length;i+=3)for(let k=0;k<3;k++){const v=line[i+k];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v}
  const at=lo.map(v=>v-2*CELL),dim=hi.map((v,k)=>Math.ceil((v+2*CELL-at[k])/CELL)),[w,h,d]=dim,sum=new Float32Array(w*h*d),put=(x,y,z,v)=>{x=(x-at[0])/CELL-.5;y=(y-at[1])/CELL-.5;z=(z-at[2])/CELL-.5;const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;
    for(let c=0;c<8;c++){const a=c&1,b=c>>1&1,e=c>>2,I=i+a,J=j+b,K=k+e;if(I<0||J<0||K<0||I>=w||J>=h||K>=d)continue;sum[(K*h+J)*w+I]+=v*(a?x:1-x)*(b?y:1-y)*(e?z:1-z)}};
  for(let s=0;s<n;s++){if(s%400===399)await breath();for(let p=0;p<m-1;p++){
    const a=3*(s*m+p),b=a+3,l=Math.hypot(line[b]-line[a],line[b+1]-line[a+1],line[b+2]-line[a+2]),many=Math.max(1,Math.ceil(l/(1.2*CELL))),v=width[s]*l*(1-.5*p/m)/many;
    for(let q=0;q<many;q++){const t=(q+.5)/many;put(line[a]+t*(line[b]-line[a]),line[a+1]+t*(line[b+1]-line[a+1]),line[a+2]+t*(line[b+2]-line[a+2]),v)}
  }}
  await breath();
  for(let i=0;i<sum.length;i++)sum[i]=Math.min(.86,sum[i]/CELL**3/1e3/FULL);await breath();
  // The skull, a finger's breadth under the skin: above by direction from its middle, below (nape, neck) level by level round an upright axis.
  const mid=[0,1.70,.005],U=48,V=24,round=new Float32Array(U*V),level=new Float32Array(U*64),turn=(x,z)=>Math.floor((Math.atan2(x,z)/(2*Math.PI)+.5)*U)%U,cell=(x,y,z,r)=>Math.min(V-1,Math.floor(Math.acos(clamp(y/r,-1,1))/Math.PI*V))*U+turn(x,z),row=y=>Math.floor((y+.14)/CELL);
  for(let i=0;i<head.length;i+=3){const x=head[i]-mid[0],y=head[i+1]-mid[1],z=head[i+2]-mid[2],r=Math.hypot(x,y,z),q=Math.hypot(x,z);if(Math.abs(x)>.084||r<.05)continue;
    if(y>-.01){const c=cell(x,y,z,r);round[c]=Math.max(round[c],r)}if(y<.02&&y>-.14&&q>.03){const c=row(y)*U+turn(x,z);level[c]=level[c]?Math.min(level[c],q):q}}
  for(let c=0;c<level.length;c++)if(!level[c]){let near=1e9;for(let o=1;o<4;o++)for(const e of [c-o*U,c+o*U,c-o,c+o])if(level[e]>0)near=Math.min(near,level[e]);level[c]=near<1e9?-near:0}
  await breath();
  // Three numbers for each place: hair, skull, hair softened (for shadows that fall from further off).
  const data=new Uint8Array(4*sum.length),solid=new Uint8Array(sum.length);
  for(let k=0,o=0;k<d;k++){if(k%6===5)await breath();for(let j=0;j<h;j++)for(let i=0;i<w;i++,o++){const x=at[0]+(i+.5)*CELL-mid[0],y=at[1]+(j+.5)*CELL-mid[1],z=at[2]+(k+.5)*CELL-mid[2],r=Math.hypot(x,y,z)||1e-6;
    solid[o]=y>0?r<round[cell(x,y,z,r)]-.007?1:0:y>-.14&&Math.hypot(x,z)<Math.abs(level[row(y)*U+turn(x,z)])-.006?1:0}}
  await breath();
  // Smoothed twice: for the round of the locks and for the open way out.
  const blur=async a=>{for(const step of [1,w,w*h]){const next=a.slice();for(let i=step;i<a.length-step;i++)next[i]=.25*a[i-step]+.5*a[i]+.25*a[i+step];a=next;await breath()}return a};
  let soft=sum.slice();for(let i=0;i<soft.length;i++)if(solid[i])soft[i]=.8;soft=await blur(await blur(soft));let far=sum;for(let i=0;i<6;i++)far=await blur(far);
  const read=(a,x,y,z)=>{const i=Math.floor((x-at[0])/CELL),j=Math.floor((y-at[1])/CELL),k=Math.floor((z-at[2])/CELL);return i<0||j<0||k<0||i>=w||j>=h||k>=d?0:a[(k*h+j)*w+i]};
  for(let o=0;o<sum.length;o++){data[4*o]=Math.round(255*sum[o]);data[4*o+1]=solid[o]?255:0;data[4*o+2]=Math.round(255*far[o]);data[4*o+3]=255}
  await breath();
  const map=new T.Data3DTexture(data,w,h,d);map.minFilter=map.magFilter=T.LinearFilter;map.wrapS=map.wrapT=map.wrapR=T.ClampToEdgeWrapping;map.unpackAlignment=1;map.name='hero hair thickness';map.needsUpdate=true;
  return {map,far:(x,y,z)=>read(far,x,y,z),at:new T.Vector3(...at),size:new T.Vector3(...dim).multiplyScalar(CELL),soft:(x,y,z)=>read(soft,x,y,z),thick:(x,y,z)=>read(sum,x,y,z)};
}

// ---- the springs ----
// [direction from the middle of the head, which way the hair lies there, how far it gives way (1: a long lock on top), turns a second].
// Long hair over brow and crown swings slowly and comes after; the short sides answer at once.
const SPRINGS=[[[0,.62,.78],[.2,-.3,.9],.80,2.1],[[.45,.55,.70],[.4,-.3,.85],.80,2.3],[[-.45,.55,.70],[-.2,-.3,.9],.80,2.2],[[0,1,.25],[0,0,1],.80,2.4],[[.55,.80,.05],[.6,-.4,.7],.78,2.7],[[-.55,.80,.05],[-.6,-.4,.7],.78,2.8],[[0,.85,-.52],[0,-.4,-.9],.78,2.6],
  [[.92,.22,.32],[.1,-1,.2],.95,4.0],[[-.92,.22,.32],[-.1,-1,.2],.95,3.9],[[.88,.10,-.45],[0,-1,-.2],.95,3.8],[[-.88,.10,-.45],[0,-1,-.2],.95,3.9],[[0,.15,-1],[0,-1,0],.85,3.5],[[.45,-.45,-.78],[0,-1,.1],.70,4.8],[[-.45,-.45,-.78],[0,-1,.1],.70,4.7]].map(([d,way,far,turns])=>({d:new T.Vector3(...d).normalize(),way:new T.Vector3(...way).normalize(),far,w:2*Math.PI*turns*1.42}));
// The further a lock is bent, the stiffer it gets: twice as stiff at FIRM. At MOST nothing gives way any more.
// Of what the head does only a part arrives (FEEL): the hair lies on it, rubs on it and carries its neighbours.
const DAMP=.28,FIRM=.0065,MOST=.0165,FEEL=.36;
class Springs{
  constructor(ctx,guides){this.pose=ctx.pose;this.root=ctx.root;this.guides=guides;this.mid=new T.Vector3(0,1.70,.005);this.time=0;this.gust=0;this.q=new T.Quaternion();this.back=new T.Quaternion();this.p=new T.Vector3();this.f=new T.Vector3();this.n=new T.Vector3();
    this.at=SPRINGS.map(s=>({last:new T.Vector3(),v:new T.Vector3(),o:new T.Vector3(),u:new T.Vector3()}));this.fresh=2}
  reset(){this.fresh=2;for(const s of this.at){s.o.setScalar(0);s.u.setScalar(0);s.v.setScalar(0)}for(const g of this.guides)g.setScalar(0)}
  step(dt,motion){
    if(!(dt>0))return;const {pose,q,back,p,f,n}=this,head=pose.list[pose.at.Head],yaw=motion?.yaw??0,sin=Math.sin(yaw),cos=Math.cos(yaw),scale=motion?.scale??1;this.time+=dt;
    // Where the head is and how it is turned, in the city's metres.
    q.copy(pose.Q('Head')).multiply(back.copy(head.Q0).invert());const P=pose.P('Head'),W=motion?.wind;let air=0;
    for(const [i,s] of SPRINGS.entries()){
      const a=this.at[i];p.copy(this.mid).sub(head.P0).addScaledVector(s.d,.115).applyQuaternion(q).add(P).multiplyScalar(scale);
      const x=p.x*cos+p.z*sin+(motion?.x??0),z=-p.x*sin+p.z*cos+(motion?.z??0),y=p.y+(motion?.y??0);
      if(this.fresh){a.last.set(x,y,z);if(this.fresh===1)a.v.setScalar(0);continue}
      const vx=(x-a.last.x)/dt,vy=(y-a.last.y)/dt,vz=(z-a.last.z)/dt;a.last.set(x,y,z);
      // Set down somewhere else without a word: no hair stands on end for that.
      if(vx*vx+vy*vy+vz*vz>225){a.v.setScalar(0);continue}
      f.set(a.v.x-vx,a.v.y-vy,a.v.z-vz).multiplyScalar(FEEL/dt);const l=f.length();if(l>16)f.multiplyScalar(16/l);a.v.set(vx,vy,vz);
      // What the air does: the wind and his own way through it, in gusts that differ from place to place.
      const ax=(W?.x??0)-vx,ay=-vy*.6,az=(W?.z??0)-vz,speed=Math.hypot(ax,ay,az),blows=Math.min(speed,11);air=Math.max(air,speed);
      n.copy(s.d).applyQuaternion(q);const nx=n.x*cos+n.z*sin,ny=n.y,nz=-n.x*sin+n.z*cos,meets=speed>.01?-(ax*nx+ay*ny+az*nz)/speed:0,wave=1+.34*Math.sin(this.time*7.3+i*2.1)+.26*Math.sin(this.time*12.1+i*4.7),firm=.16+.84*smooth(speed,2.8,6),push=.40*firm*blows*(.45+.75*Math.max(0,meets)+.2*(1-Math.abs(meets)))*wave/Math.max(speed,.01)*Math.min(speed,9);
      f.x+=ax*push;f.y+=ay*push;f.z+=az*push;
      // A light breeze he is combed for (firm): it stirs the hair, but does not lay it over to one side.
      // Against the way it lies the wind gets under the hair and lifts it.
      n.copy(s.way).applyQuaternion(q);const wx=n.x*cos+n.z*sin,wz=-n.x*sin+n.z*cos,under=speed>.01?Math.max(0,-(ax*wx+ay*n.y+az*wz)/speed):0,lift=.30*firm*blows*blows*(.12+under)*wave;
      f.x+=nx*lift;f.y+=ny*lift;f.z+=nz*lift;
      const {o,u}=a,k=s.w*s.w*(1+o.lengthSq()/(FIRM*FIRM)),g=1/(1+2*DAMP*s.w*dt+k*dt*dt);u.x=(u.x+dt*(f.x*s.far-k*o.x))*g;u.y=(u.y+dt*(f.y*s.far-k*o.y))*g;u.z=(u.z+dt*(f.z*s.far-k*o.z))*g;o.addScaledVector(u,dt);
      const r=o.length();if(r>MOST){o.multiplyScalar(MOST/r);const out=(u.x*o.x+u.y*o.y+u.z*o.z)/(MOST*MOST);if(out>0)u.addScaledVector(o,-out)}
      this.guides[i].set(o.x*cos-o.z*sin,o.y,o.x*sin+o.z*cos).applyQuaternion(back.copy(q).invert());
    }
    if(this.fresh)this.fresh--;this.gust+=(air-this.gust)*Math.min(1,4*dt);
  }
}

/** The two springs a place on the head hangs on, and the share of the second. */
function hung(x,y,z){
  let a=0,b=0,A=-9,B=-9;const l=Math.hypot(x,y,z)||1;for(let i=0;i<GUIDES;i++){const d=SPRINGS[i].d,c=(d.x*x+d.y*y+d.z*z)/l;if(c>A){b=a;B=A;a=i;A=c}else if(c>B){b=i;B=c}}
  const p=1/(1.0001-A),q=1/(1.0001-B);return [a,b,q/(p+q)];
}
const pack=(a,o,x,y,z,w,k=127)=>{a[o]=Math.round(x*k);a[o+1]=Math.round(y*k);a[o+2]=Math.round(z*k);a[o+3]=Math.round(w*k)};

export async function buildHair(ctx,{F,level},{head}){
  const {look,bone,breath}=ctx,light=level==='light',{a,points:m,origin,scale}=F,face=head.geometry,skin=face.attributes.position,fits=F.head.points===skin.count,rest=skin.array.slice();
  // The lighter version of the game never comes nearer than the middle level: it does not even keep the rest.
  const list=[];for(let s=0;s<F.strands;s++)if(!light||a.look[4*s]/255<LEVELS[1].rank)list.push(s);
  const use=light?LEVELS[1].use:LEVELS[0].use,k=use.length,n=list.length,line=new Float32Array(3*n*m),width=new Float32Array(n),v=new T.Vector3();
  for(let i=0;i<n;i++){
    if(i%1500===1499)await breath();const s=list[i];width[i]=a.look[4*s+1]/255;let dx=0,dy=0,dz=0;
    for(let p=0;p<m;p++){const o=3*(s*m+p),q=3*(i*m+p);line[q]=a.at[o]/32767*scale+origin[0];line[q+1]=a.at[o+1]/32767*scale+origin[1];line[q+2]=a.at[o+2]/32767*scale+origin[2]}
    if(fits){ // the head may have been given another shape since
      const w0=a.share[2*s]/255,w1=a.share[2*s+1]/255,w=[w0,w1,1-w0-w1],q=3*i*m;for(let c=0;c<3;c++){const j=3*a.root[3*s+c];dx+=w[c]*rest[j];dy+=w[c]*rest[j+1];dz+=w[c]*rest[j+2]}
      dx-=line[q];dy-=line[q+1];dz-=line[q+2];if(dx*dx+dy*dy+dz*dz>1e-6&&dx*dx+dy*dy+dz*dz<.0009)for(let p=0;p<m;p++){line[q+3*p]+=dx;line[q+3*p+1]+=dy;line[q+3*p+2]+=dz}
    }
  }
  await breath();
  const box=await thickness(line,{strands:n,points:m},width.map(w=>w*(light?2:1)*.001),rest,breath);await breath();

  // ---- ribbons: two points of the mesh for each point of a hair ----
  const N=2*n*k,position=new Int16Array(4*N),along=new Int8Array(4*N),bulk=new Int8Array(4*N),own=new Uint8Array(4*N),tint=new Uint8Array(4*N),sway=new Uint8Array(4*N),pull=new Int8Array(4*N),spine=new Float32Array(3*F.locks*k),many=new Uint16Array(F.locks),mid=[0,1.70,.005];
  await breath();
  for(let i=0;i<n;i++){if(i%4000===3999)await breath();const l=a.lock[list[i]];many[l]++;for(let p=0;p<k;p++)for(let c=0;c<3;c++)spine[3*(l*k+p)+c]+=line[3*(i*m+use[p])+c]}
  await breath();
  for(let i=0;i<n;i++){
    const s=list[i],l=a.lock[s],b=3*i*m,[g0,g1,share]=hung(line[b]*.5+line[b+3*(m-1)]*.5-mid[0],line[b+1]*.5+line[b+3*(m-1)+1]*.5-mid[1],line[b+2]*.5+line[b+3*(m-1)+2]*.5-mid[2]);
    for(let p=0;p<k;p++){
      const u=use[p],q=b+3*u,x=line[q],y=line[q+1],z=line[q+2],e=b+3*Math.min(m-1,u+1),f=b+3*Math.max(0,u-1),tx=line[e]-line[f],ty=line[e+1]-line[f+1],tz=line[e+2]-line[f+2],t=Math.hypot(tx,ty,tz)||1;
      // Out of the hair: away from where it is thick. Mixed with the round of the skull, for a quiet light.
      const C=CELL*1.4,gx=box.soft(x-C,y,z)-box.soft(x+C,y,z),gy=box.soft(x,y-C,z)-box.soft(x,y+C,z),gz=box.soft(x,y,z-C)-box.soft(x,y,z+C),r=Math.hypot(x-mid[0],y-mid[1],z-mid[2]),G=1/(Math.hypot(gx,gy,gz)+.05);
      let nx=gx*G+.55*(x-mid[0])/r,ny=gy*G+.55*(y-mid[1])/r,nz=gz*G+.55*(z-mid[2])/r;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
      let deep=0;for(const [far,w] of [[.003,.9],[.007,1.1],[.012,1.2],[.018,1.2]])deep+=w*box.soft(x+nx*far,y+ny*far,z+nz*far);const open=Math.exp(-1.9*deep);
      const d=3*(l*k+p),c=many[l],px=clamp((spine[d]/c-x)/.016,-1,1),py=clamp((spine[d+1]/c-y)/.016,-1,1),pz=clamp((spine[d+2]/c-z)/.016,-1,1),high=clamp((r-Math.hypot(line[b]-mid[0],line[b+1]-mid[1],line[b+2]-mid[2]))/.04,0,1);
      // How light it was in the picture beside what lies round it, by itself and as part of its tuft: 128 is as light as the rest.
      const code=a.tone[s*m+u],light_=[clamp(Math.round(255*((code>>4)+(code&15)-7.5)/15),0,255),17*(code>>4)];
      for(let side=0;side<2;side++){
        const o=4*(2*(i*k+p)+side);tint[o]=light_[0];tint[o+1]=light_[1];for(let c=0;c<3;c++)position[o+c]=Math.round(clamp((line[q+c]-origin[c])/scale,-1,1)*32767);
        pack(along,o,tx/t,ty/t,tz/t,side?1:-1);pack(bulk,o,nx,ny,nz,open);pack(pull,o,px,py,pz,high);
        pack(own,o,u/(m-1),a.look[4*s]/255,a.look[4*s+2]/255,a.look[4*s+1]/255,255);sway[o]=g0;sway[o+1]=g1;sway[o+2]=Math.round(255*share);sway[o+3]=a.look[4*s+3];
      }
    }
    if(i%100===99)await breath();
  }
  // The hairs of a level lie in two or three heaps, those that stay longest as he goes away in the first; the card is given only
  // the heaps that are seen (below). In a heap the outermost hairs come first: what they hide is never lit.
  const levels=(light?[LEVELS[1],LEVELS[1],LEVELS[2]]:LEVELS).map(l=>({...l,use:l.use.map(u=>use.indexOf(u))})),ranges=[],out_=new Float32Array(n);
  for(let s=0;s<n;s++)for(let p=0;p<k;p++)out_[s]+=bulk[4*2*(s*k+p)+3];
  await breath();
  const a0=new T.Vector3(),b0=new T.Vector3(),c0=new T.Vector3(),spot=(s,p,o)=>o.fromArray(line,3*(s*m+use[p]));
  /** The points that hair s really needs: every fourth or second of a list, if it bends so little between them. */
  const needs=(s,all,off)=>{
    for(const step of [4,2]){if((all.length-1)%step)continue;let far=0;
      for(let i=0;i<all.length-1&&far<off*off;i+=step){spot(s,all[i],a0);spot(s,all[i+step],b0).sub(a0);const long=b0.lengthSq()||1;for(let j=1;j<step;j++){spot(s,all[i+j],c0).sub(a0);far=Math.max(far,c0.addScaledVector(b0,-clamp(c0.dot(b0)/long,0,1)).lengthSq())}}
      if(far<off*off)return all.filter((_,i)=>i%step===0)}
    return all;
  };
  const index_=[];
  for(const [i,l] of levels.entries()){
    if(i&&l.rank===levels[i-1].rank){ranges.push(ranges[i-1]);continue}
    const from=index_.length,upto=l.heaps.map(()=>0);
    // The place in the heap and the number of the hair in one number (both are whole): a list of numbers is sorted ten times as fast as by a rule, and in one piece.
    const order=new Float64Array(n);let kept=0;for(let s=0;s<n;s++){const rank=a.look[4*list[s]]/255;if(rank<l.rank)order[kept++]=(l.heaps.findIndex(v=>rank<v)*4096-out_[s]+4096)*65536+s}
    await breath();order.subarray(0,kept).sort();await breath();
    for(let o=0;o<kept;o++){const s=order[o]%65536;
      const mine=needs(s,l.use,l.off);for(let q=0;q<mine.length-1;q++){const x=2*(s*k+mine[q]),y=2*(s*k+mine[q+1]);index_.push(x,x+1,y,y,x+1,y+1)}
      const h=l.heaps.findIndex(v=>a.look[4*list[s]]/255<v);for(let q=h;q<upto.length;q++)upto[q]=index_.length-from;if(o%500===499)await breath();
    }
    ranges.push({from,upto,heaps:l.heaps});await breath()}
  const index=new Uint32Array(index_);index_.length=0;await breath();
  const draw=(r,rank)=>{let h=0;while(h<r.heaps.length-1&&r.heaps[h]<rank)h++;g.setDrawRange(r.from,r.upto[h])};
  const g=new T.BufferGeometry(),B=new T.BufferAttribute(bulk,4,true);g.setIndex(new T.BufferAttribute(index,1));
  for(const [name,at] of [['position',new T.BufferAttribute(position,4,true)],['normal',B],['bulk',B],['along',new T.BufferAttribute(along,4,true)],['own',new T.BufferAttribute(own,4,true)],['sway',new T.BufferAttribute(sway,4,true)],['pull',new T.BufferAttribute(pull,4,true)],['tint',new T.BufferAttribute(tint,4,true)]])g.setAttribute(name,at);
  g.boundingSphere=new T.Sphere(new T.Vector3(),1.8);await breath();

  const uniforms={hairBox:{value:box.map},boxAt:{value:box.at},boxSize:{value:box.size},hairUnit:{value:1/scale},hairOrigin:{value:new T.Vector3(...origin)},hairTall:{value:810},hairShare:{value:.3},hairWiden:{value:1},hairWet:{value:0},hairHat:{value:new T.Vector4(0,1,0,99)},hairTime:{value:0},hairFlutter:{value:0},hairSolid:{value:.7},hairFar:{value:0},hairMeter:{value:1},...lampSlots(),
    hairGuide:{value:Array.from({length:GUIDES},()=>new T.Vector3())},hairFrame:{value:new T.Matrix3()}};
  const DRY=.75,material=strandMaterial({color:look.hair,uniforms,roughness:DRY}),hair=new T.Mesh(g,material),soft=new T.Mesh(g,strandMaterial({color:look.hair,uniforms,soft:true,roughness:DRY}));
  hair.name='hero-hair';hair.matrixAutoUpdate=false;hair.matrix.copy(ctx.inverse(bone('Head'))).multiply(new T.Matrix4().makeTranslation(...origin)).multiply(new T.Matrix4().makeScale(scale,scale,scale));bone('Head').add(hair);
  soft.name='hero-hair-soft';soft.matrixAutoUpdate=false;soft.matrix.copy(hair.matrix);bone('Head').add(soft);
  hair.material.userData.guides=uniforms.hairGuide.value;hair.material.userData.hat=uniforms.hairHat.value;for(const m of [hair,soft]){m.userData.wet=[.55,-.35];m.userData.livingShadow=true}soft.renderOrder=10020;
  // How far away the loose hairs are. The lens of a talk needs it, and the lamps, and the haze of the day too: without a depth of their own they lie as far away as the houses behind him,
  // and before a pale street his crown ended in light grey steps. So always, but for the few hairs of the far version.
  const rim=new T.Mesh(g,rimMaterial({uniforms}));rim.name='hero-hair-rim';rim.matrixAutoUpdate=false;rim.matrix.copy(hair.matrix);bone('Head').add(rim);rim.renderOrder=10025;rim.visible=false;const known=()=>tier<2;
  const meshes=[hair,soft,rim],parts={curls:hair,soft,rim};

  // ---- where hair really grows ----
  // How many hairs stand round each point of the skin: only there it takes their colour.
  const rooted=new Uint8Array(skin.count);if(fits)for(let i=0;i<a.root.length;i++)if(rooted[a.root[i]]<255)rooted[a.root[i]]++;
  // 0 to 1, evened out from point to point. The head has its scalp painted a finger's breadth farther down the brow than the locks begin: neither the dark
  // at the roots nor the skin over the hair may reach so far, or there is a rim under the fringe.
  let grown=Float32Array.from(rooted,c=>Math.min(1,c/2));
  {const list=face.index.array,from=face.drawRange.start,to=from+(Number.isFinite(face.drawRange.count)?face.drawRange.count:list.length);
    for(let turn=0;turn<3;turn++){const sum=new Float32Array(skin.count),n=new Uint16Array(skin.count);for(let i=from;i<to;i+=3){if(i%6000===0)await breath();const a=list[i],b=list[i+1],c=list[i+2];sum[a]+=grown[b];sum[a]+=grown[c];sum[b]+=grown[c];sum[b]+=grown[a];sum[c]+=grown[a];sum[c]+=grown[b];n[a]+=2;n[b]+=2;n[c]+=2}grown=grown.map((v,i)=>n[i]?.4*v+.6*sum[i]/n[i]:v);await breath()}}
  const grows=i=>fits?smooth(grown[i],.40,1.):1;

  // ---- a smooth skin over the hair, for the lamps ----
  {
    const lay=[],points=[],hairy=[],nor0=face.attributes.normal.array,named=new Map(),part0=face.index.array,scalp=i=>mark0?mark0.getX(i):0,mark0=face.attributes.mark,put=i=>{
      // The skin is sewn up the back of his head: two points in one place there are one here, or the seam opens when it is evened out.
      const x=rest[3*i],y=rest[3*i+1],z=rest[3*i+2],place=Math.round(x*2e4)+','+Math.round(y*2e4)+','+Math.round(z*2e4);let k=named.get(place);if(k===undefined){named.set(place,k=points.length/3);const nx=nor0[3*i],ny=nor0[3*i+1],nz=nor0[3*i+2];let h=0;for(let f=.001;f<.034;f+=.0015)if(box.far(x+nx*f,y+ny*f,z+nz*f)>.018)h=f;h*=smooth(Math.abs(x),.090,.080);points.push(x+nx*h,y+ny*h,z+nz*h);hairy.push(mark0?scalp(i)*grows(i):1)}return k};
    const first0=face.drawRange,to=first0.start+(Number.isFinite(first0.count)?first0.count:part0.length);
    for(let i=first0.start;i<to;i+=3){if(i%900===0)await breath();const p=[part0[i],part0[i+1],part0[i+2]];if(p.some(j=>scalp(j)>.4||box.far(rest[3*j]+nor0[3*j]*.006,rest[3*j+1]+nor0[3*j+1]*.006,rest[3*j+2]+nor0[3*j+2]*.006)>.01)&&p.every(j=>Math.abs(rest[3*j])<.086&&rest[3*j+1]>1.59))lay.push(...p.map(put))}
    await breath();
    if(lay.length){
      // Evened out along the edges, so that the locks do not show in it either.
      const P=new Float32Array(points),near0=Array.from({length:P.length/3},()=>new Set());for(let i=0;i<lay.length;i+=3)for(let e=0;e<3;e++){near0[lay[i+e]].add(lay[i+(e+1)%3]);near0[lay[i+(e+1)%3]].add(lay[i+e])}
      await breath();
      for(let turn=0;turn<5;turn++){const Q=P.slice();for(let i=0;i<near0.length;i++)for(let c=0;c<3;c++){let sum=0;for(const j of near0[i])sum+=Q[3*j+c];P[3*i+c]=.35*Q[3*i+c]+.65*sum/near0[i].size}await breath()}
      const u=new T.BufferGeometry();u.setAttribute('position',new T.BufferAttribute(P,3));u.setAttribute('hairy',new T.BufferAttribute(new Float32Array(hairy),1));u.setIndex(new T.BufferAttribute(new Uint16Array(lay),1));u.computeVertexNormals();
      const hull=new T.Mesh(u,hullMaterial({uniforms}));hull.name='hero-hair-hull';hull.matrixAutoUpdate=false;hull.matrix.copy(ctx.inverse(bone('Head')));bone('Head').add(hull);hull.renderOrder=10030;meshes.push(hull);parts.hull=hull;
    }
  }
  await breath();

  // ---- the light the hair takes from the skin ----
  const near=[],over=new Float32Array(3*skin.count).fill(1),part=face.index.array,first={...face.drawRange},mark=face.attributes.mark,nor=face.attributes.normal.array;let seen=0;
  const reach=(x,y,z,i)=>{let d=0;for(const [f,w] of [[.004,1],[.009,1.2],[.016,1.3],[.024,1.1]])for(const up of [0,.6])d+=.5*w*box.far(x+(nor[3*i])*f,y+(nor[3*i+1]+up)*f,z+nor[3*i+2]*f);return d};
  // As far as the light looks in shadeMaterial, towards every sun over the horizon.
  const RAYS=[[0,1,0]];for(let k=0;k<8;k++)for(const up of [.35,.8]){const w=Math.PI*k/4,r=Math.sqrt(1-up*up);RAYS.push([r*Math.cos(w),up,r*Math.sin(w)])}
  const done=new Uint8Array(skin.count),touched=new Uint8Array(skin.count),count=Number.isFinite(first.count)?first.count:part.length;
  for(let i=first.start;i<first.start+count;i++){if(i%600===599)await breath();const p=part[i];if(done[p])continue;done[p]=1;const x=rest[3*p],y=rest[3*p+1],z=rest[3*p+2];if(y<1.560||mark&&mark.getZ(p)<.5)continue;
    // Not where his skull lies above, only the hair itself.
    {const r=reach(x,y,z,p);over[3*p]=Math.exp(-1.1*r-2.2*r*r)*(1-.72*smooth(mark?mark.getX(p):0,.25,.95)*smooth(rooted[p],1,5))}over[3*p+1]=smooth(y,1.562,1.600);over[3*p+2]=(mark?mark.getX(p):0)*grows(p);let h=over[3*p]<.985?1:0;for(const [ux,uy,uz] of RAYS)if(!h)for(let f=.006;f<.058;f+=.008)if(box.far(x+nor[3*p]*.004+ux*f,y+nor[3*p+1]*.004+uy*f,z+nor[3*p+2]*.004+uz*f)>.02){h=1;break}touched[p]=h;seen+=h}
  let far0=0,ownShade=()=>[0,far0];
  if(seen){
    const lay=(from,many)=>{for(let i=from;i<from+many;i+=3)if(touched[part[i]]||touched[part[i+1]]||touched[part[i+2]])near.push(part[i],part[i+1],part[i+2])};lay(first.start,count);far0=near.length;
    // Every version of the head has triangles of its own between the same points, and the shade must lie on those that are drawn and on no others: once it held all three versions together, lay
    // double nearly everywhere, and where the large triangles of the middle version dip under the skin a single coat was left, a pale chip with sharp edges over the brow. Each has its own list, made when it is first drawn.
    const lists=new Map([[first.start,[0,far0]]]);
    ownShade=()=>{const {start,count:n}=face.drawRange;if(n>=count)return [0,far0];let r=lists.get(start);if(!r){const from=near.length;lay(start,n);lists.set(start,r=[from,near.length-from]);parts.shade.geometry.setIndex(new T.BufferAttribute(new Uint16Array(near),1))}return r};
    const u=new T.BufferGeometry();for(const name of ['position','normal','skinIndex','skinWeight'])u.setAttribute(name,face.attributes[name]);u.setAttribute('under',new T.BufferAttribute(over,3));u.setIndex(new T.BufferAttribute(new Uint16Array(near),1));
    const shade=ctx.put(u,shadeMaterial({uniforms}),'hero-hair-shade',head.skeleton);shade.renderOrder=10010;meshes.push(shade);parts.shade=shade;u.setDrawRange(0,far0);
  }
  await breath();

  // ---- the stubble ----
  let moves=null,version=-1;const slots=a.slot;head.userData.also?.(slots);const rowsOf=Math.ceil(slots.length/64);
  if(fits){
    const c=list.length&&F.beard,P=new Float32Array(12*c),D=new Int8Array(16*c),O=new Uint8Array(16*c),S=new Uint8Array(16*c),Q=new Int8Array(16*c),slot=new Uint16Array(16*c),hold=new Uint8Array(16*c),I=new Uint16Array(16*c),W=new Uint8Array(16*c),{skinIndex,skinWeight,normal}=face.attributes,ix=[];await breath();
    const order=new Float64Array(c);for(let i=0;i<c;i++)order[i]=a.chinLook[4*i+3]*65536+i;order.sort();await breath();
    for(let o=0;o<c;o++){if(o%250===249)await breath();const i=order[o]%65536;
      const w0=a.chinShare[2*i]/255,w1=a.chinShare[2*i+1]/255,w=[w0,w1,1-w0-w1],long=a.chinLook[4*i]/255*.005,p=[0,0,0],nn=[0,0,0];let best=a.chin[3*i];
      for(let e=0;e<3;e++){const j=a.chin[3*i+e];if(w[e]===Math.max(...w))best=j;for(let z=0;z<3;z++){p[z]+=w[e]*rest[3*j+z];nn[z]+=w[e]*normal.array[3*j+z]}}
      const h0=a.chinHold[2*i],h1=a.chinHold[2*i+1];
      for(let e=0;e<4;e++){
        const at=4*o+e,tip=e>>1;for(let z=0;z<3;z++)P[3*at+z]=p[z]+a.chinWay[3*i+z]/127*long*tip+nn[z]*.0002;
        D.set([a.chinWay[3*i],a.chinWay[3*i+1],a.chinWay[3*i+2],e&1?127:-127],4*at);O.set([255*tip,a.chinLook[4*i+3],a.chinLook[4*i+2],0],4*at);S.set([0,0,0,a.chinLook[4*i+1]],4*at);pack(Q,4*at,nn[0],nn[1],nn[2],1);
        slot.set([a.chinSlot[3*i],a.chinSlot[3*i+1],a.chinSlot[3*i+2],0],4*at);hold.set([h0,h1,Math.max(0,255-h0-h1),0],4*at);
        for(let z=0;z<4;z++){I[4*at+z]=skinIndex.array[4*best+z];W[4*at+z]=skinWeight.array[4*best+z]}
      }
      const v0=4*o;ix.push(v0,v0+1,v0+2,v0+2,v0+1,v0+3);
    }
    moves=new T.DataTexture(new Float32Array(4*64*rowsOf),64,rowsOf,T.RGBAFormat,T.FloatType);moves.name='hero stubble';moves.needsUpdate=true;
    const u=new T.BufferGeometry(),B=new T.BufferAttribute(Q,4,true);for(const [name,at] of [['position',new T.BufferAttribute(P,3)],['normal',B],['bulk',B],['along',new T.BufferAttribute(D,4,true)],['own',new T.BufferAttribute(O,4,true)],['sway',new T.BufferAttribute(S,4,true)],['slot',new T.BufferAttribute(slot,4)],['hold',new T.BufferAttribute(hold,4,true)],['skinIndex',new T.BufferAttribute(I,4)],['skinWeight',new T.BufferAttribute(W,4,true)]])u.setAttribute(name,at);
    u.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));
    const beard=soft=>strandMaterial({color:look.beardColor??look.hair,uniforms:{...uniforms,chinMoves:{value:moves}},chin:true,soft,name:'chin',roughness:.8});
    const chin=ctx.put(u,beard(true),'hero-chin',head.skeleton);chin.userData.wet=[.7,-.2];chin.renderOrder=10015;meshes.push(chin);parts.chin=chin;chin.material.userData.moves=moves;
  }
  /** The points of his face have moved: the stubble goes along. */
  function speak(){
    if(!moves||skin.version===version)return;version=skin.version;const d=moves.image.data,p=skin.array;let any=false;
    for(let i=0;i<slots.length;i++){const s=3*slots[i];for(let c=0;c<3;c++){const v=p[s+c]-rest[s+c];if(v!==d[4*i+c]){d[4*i+c]=v;any=true}}}
    if(any)moves.needsUpdate=true;
  }

  // ---- in every picture ----
  const springs=new Springs(ctx,uniforms.hairGuide.value),eye=new T.Vector3(),there=new T.Vector3(),tall=new T.Vector2(),seen_=new T.Vector3();let tier=1;
  hair.onBeforeRender=soft.onBeforeRender=rim.onBeforeRender=(renderer,scene,camera)=>{
    const target=renderer.getRenderTarget();uniforms.hairTall.value=target?target.height:renderer.getDrawingBufferSize(tall).y;
    eye.setFromMatrixPosition(camera.matrixWorld);there.setFromMatrixPosition(hair.matrixWorld);lampEase.value=hairLamps(uniforms,lampUniforms,seen_.copy(there).applyMatrix4(camera.matrixWorldInverse),easeOf);rim.material.colorWrite=uniforms.hairLampOn.value>0;
    const d=eye.distanceTo(there)/(camera.projectionMatrix.elements[5]*.5317),most=levels[tier].rank/1.12,share=Math.min(shareAt(d),most);uniforms.hairShare.value=share;uniforms.hairWiden.value=share**-.84*(light||tier>1?1.2:1);draw(ranges[tier],share*1.12);
    // Long before the soft edges are left out the solid hairs take their place, a little with every step he goes away.
    uniforms.hairSolid.value=tier<2?.7-.36*smooth(d,3.5,7.8):.34;uniforms.hairFar.value=tier<2?0:1;
    // Dark hair that fills the picture opens its light meter, and brown hair comes out grey and pale. So much of it is taken back near by.
    uniforms.hairMeter.value=.68+.13*smooth(Math.log2(d),-1.3,1.6);
    uniforms.hairWet.value=clamp((DRY-material.roughness)/.35,0,1);uniforms.hairFrame.value.setFromMatrix4(hair.matrixWorld).multiplyScalar(1/hair.matrixWorld.getMaxScaleOnAxis());
  };
  /** Something is put on his head: above its rim the hair lies flat. rim: {normal:[x,y,z], at:[x,y,z] a point of it, in metres of the resting body}, or null. */
  function cover(rim){if(!rim){uniforms.hairHat.value.set(0,1,0,99);return}const n=there.fromArray(rim.normal??[0,1,0]).normalize();uniforms.hairHat.value.set(n.x,n.y,n.z,n.x*rim.at[0]+n.y*rim.at[1]+n.z*rim.at[2])}
  hair.userData.cover=cover;
  const api={meshes,parts,springs,box,cover,
    follow(dt,motion){if(!light||tier<2)springs.step(dt,motion);uniforms.hairTime.value=springs.time;rim.visible=known();uniforms.hairFlutter.value=.00018*smooth(springs.gust,1,3)+.0018*smooth(springs.gust,3.4,5.6)+.0016*smooth(springs.gust,4.4,6.4);if(tier<2)speak()},
    reset(){springs.reset()},
    detail(l){tier=l;draw(ranges[l],2);soft.visible=l<2;rim.visible=known();if(parts.hull)parts.hull.visible=l<2;// The shade on the scalp stays at every distance: without it red skin shines through between the few hairs of the far version.
      if(parts.shade)parts.shade.geometry.setDrawRange(...ownShade());if(parts.chin){parts.chin.visible=l<(light?1:2);const all=parts.chin.geometry.index.count/6;parts.chin.geometry.setDrawRange(0,6*Math.ceil(all*(l===0?1:LEVELS[1].rank)))}},
    dispose(){hair.removeFromParent();soft.removeFromParent();rim.removeFromParent();parts.hull?.removeFromParent();box.map.dispose();moves?.dispose()}};
  return api;
}
