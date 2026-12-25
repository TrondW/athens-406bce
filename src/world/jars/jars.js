// The jars in the street that he can knock over. They stand where the city has
// always drawn them (live-fronts.js by the house doors, athens-street-amphorae
// along the main streets) and cost nothing there. Only what he touches is taken
// out of its batch and moves by itself (jar-body.js), and only for as long as
// it moves. What stands dug in, is for sale, or belongs to a god or to the dead,
// is not in here at all: he stops short of it as before.
//
// Told over the bus:
//   knock {by:'body', force:'rock'|'tip', x,z (from him to it), side, kind, ran}
//   jar   {what:'over'|'broken'|'find'|'lodger', x,y,z, key, i, kind, worth, ran, holds, thing}
import {BatchedMesh,BufferAttribute,BufferGeometry,Color,Group,InstancedMesh,Matrix4,Mesh,Quaternion,Vector3} from 'three';
import {emit} from '../../game/bus.js';
import {declareRole} from '../../core/roles.js';
import {partBefore} from '../../game/hero-fade.js';
import {goodsMaterial} from '../house-fronts.js';
import {allPlacements} from '../tree-batches.js';
import {wetEarth} from '../spill-ground.js';
import {shape,chip,edge,Patch,Body,Rocker} from './jar-body.js';
import {cut,reading,shatter,small} from './jar-parts.js';
import {breaks,contents,hash,hidden,lodger,worth} from './fate.js';

const NEAR=4.2,LEAVE=6,SEEN=46,AWAY=30,SHIN=.23,BITS=320,CORNERS=80000,HEAPS=5,GONE=4,RUN=3.8; // RUN lies between his walk (3.45 m/s) and his run (6.8)
const M=new Matrix4(),O=new Matrix4(),v=new Vector3(),p=new Vector3(),q=new Quaternion(),one=new Vector3(1,1,1),up=new Vector3(0,1,0),NOTHING=new Matrix4().makeScale(0,0,0),NONE=new Matrix4();
const forms=new Map(),formOf=(k,def,s)=>{let f=forms.get(k);if(!f)forms.set(k,f=shape(def.outline.map(([r,y])=>[r*s.x,y*s.y]),{handles:def.handles.map(([x,y,z])=>[x*s.x,y*s.y,z*s.z])}));return f};

/** A pool of this many metres on the ground, with one tongue downhill. The points are relative to its middle. */
function pool(x,y,z,size,[r,g,b,a],patch,seed){
  const pos=[],col=[],nor=[],index=[],R=6,A=26;patch.at(x,z);const fall=Math.atan2(-patch.gz,-patch.gx),steep=Math.min(1.2,Math.hypot(patch.gx,patch.gz)*14);
  for(let k=0;k<=R;k++)for(let i=0;i<A;i++){
    const t=i/A*2*Math.PI,wave=1+.17*Math.sin(3*t+seed)+.11*Math.sin(7*t+2.3*seed)+.07*Math.sin(12*t+seed*5)+steep*Math.max(0,Math.cos(t-fall))**5,f=k/R*wave*size,X=Math.cos(t)*f,Z=Math.sin(t)*f,e=1-k/R;
    pos.push(X,Math.min(.12,Math.max(-.5,patch.at(x+X,z+Z)-y))+.008,Z);nor.push(0,1,0);col.push(r,g,b,a*Math.min(1,e*2.6)*(.86+.14*Math.sin(5*t+k*1.7+seed)));
    if(k<R){const c=k*A+i,d=k*A+(i+1)%A;index.push(c,d,c+A,d,d+A,c+A)}
  }
  const o=new BufferGeometry();o.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));o.setAttribute('normal',new BufferAttribute(new Float32Array(nor),3));o.setAttribute('color',new BufferAttribute(new Float32Array(col),4));o.setIndex(index);return o;
}
/** A crumb or an olive: too small for a body of its own. It flies, hops once or twice and lies. */
class Grit{
  constructor(p,q,r){this.p=p.clone();this.q=q.clone();this.r=r;this.v=new Vector3();this.age=0;this.asleep=false}
  step(dt,patch){
    this.age+=dt;const {p,v}=this;v.y-=9.81*dt;p.addScaledVector(v,dt);const y=patch.at(p.x,p.z)+this.r;
    if(p.y<y){p.y=y;v.y=v.y<-.6?-.28*v.y:0;const k=this.r>.005?.72:.4;v.x=v.x*k-patch.gx*.3*this.r*30;v.z=v.z*k-patch.gz*.3*this.r*30;if(!v.y&&Math.hypot(v.x,v.z)<.12)this.asleep=true}
  }
}
/** A list of its own out of one that several share (core/pack-shapes.js puts two and more into one). */
function apart(a){
  if(!a.isInterleavedBufferAttribute)return new BufferAttribute(a.array,a.itemSize,a.normalized);
  const {array,stride}=a.data,n=a.itemSize,out=new array.constructor(a.count*n);for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out[i*n+k]=array[i*stride+a.offset+k];return new BufferAttribute(out,n,a.normalized);
}
const LIQUID={water:[.060,.041,.026,.72],oil:[.080,.058,.018,.80],wine:[.085,.014,.018,.72]};

export function createJars({engine=null,root=engine.worldRoot,walker,collision=walker.collisionWorld,fronts=globalThis.__FRONTS}){
  const group=new Group();group.name='jars:loose';declareRole(group,{whole:true});root.add(group);
  const items=[],near=[],solids=[],moving=new Set(),heaps=[],finds=[],runs=[];let count=0,day=0,scan=0,taken=0,bits=null,wet=null,clay=null;
  const ground=(x,z)=>walker._groundYAt(x,z),stats={near:0,open:0,moving:0,bits:0,ms:0};
  // Which of them are gone for some days. The story keeps that (life/knocks); without one it lasts until he leaves the page.
  let memory={};const fresh=n=>n!==undefined&&day-n<GONE;

  const tint=new Color();
  // ---- which there are ----
  const known=new WeakSet();
  function adopt(free){
    known.add(free);const e=free.base.elements,made=cut(free.name,free.seed);
    items.push({key:Math.round(e[12]*10)+'.'+Math.round(e[14]*10),x:e[12],y:e[13],z:e[14],free,made,base:free.base,open:false,pieces:made.jars.map((def,i)=>piece(def,i,free.name+free.seed+'.'+i,O.multiplyMatrices(free.base,def.pose)))});
    for(const o of items.at(-1).pieces)o.item=items.at(-1);
  }
  function piece(def,i,form,world,scale){
    const F=new Vector3(),Q=new Quaternion(),S=new Vector3();world.decompose(F,Q,S);
    return {i,id:count++,def,name:form,F,Q,S,at:F.clone(),state:'home',rock:null,body:null,mesh:null,col:null,cool:0,press:0,ran:false,form:null,scale};
  }
  /** The amphorae of the main streets, once the city has cut them into its cells. */
  function street(mesh){
    const big=/pithoi/.test(mesh.name);
    const all=allPlacements.get(mesh),list=all?.matrices??mesh.instanceMatrix.array,n=all?.count??mesh.count,read=mesh.geometry.userData.jar??=reading(mesh.geometry);
    mesh.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);const home=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    for(let i=0;i<n;i++){
      M.fromArray(list,16*i).premultiply(home);const c=mesh.material.color,t=mesh.instanceColor?colourOf(mesh,i):tint.setRGB(1,1,1),colour=[c.r*t.r,c.g*t.g,c.b*t.b].map(v=>Math.round(v*50)/50);
      const it={key:Math.round(M.elements[12]*10)+'.'+Math.round(M.elements[14]*10),x:M.elements[12],y:M.elements[13],z:M.elements[14],mesh,n:i,home,open:false,pieces:[]};
      const o=piece({...read,colour,kind:big?'jar':'amphora',h:read.outline.at(-1)[1],lid:false},0,(big?'store.':'street.')+Math.round(M.elements[0]*1e3)+'.'+i,M);o.item=it;it.pieces.push(o);items.push(it);
    }
  }
  /** The same sets by the doors of Piraeus, where they stand in one mesh of the harbour town. */
  function port(mesh,name){
    const all=allPlacements.get(mesh),list=all?.matrices??mesh.instanceMatrix.array,n=all?.count??mesh.count;
    mesh.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);const home=root.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    for(let i=0;i<n;i++){const old=new Matrix4().fromArray(list,16*i);adopt({name,seed:1,base:home.clone().multiply(old),mesh,n:i,old})}
  }
  const slips=[];
  function find(){root.traverse(o=>{if(o.isInstancedMesh&&/^Melite:(amphora|storage)-slip/.test(o.name))slips.push(o);if(o.isInstancedMesh&&/^athens-(street-amphorae|terracotta-pithoi)/.test(o.name)&&!known.has(o)){known.add(o);street(o)}const door=o.isInstancedMesh&&/^port-town:door-(jars|pithos|washing)(:|$)/.exec(o.name);if(door&&!known.has(o)){known.add(o);port(o,door[1])}})}

  // ---- drawn by itself ----
  const draw=()=>clay??=goodsMaterial();
  /** From now on this set is drawn here: what stands in one mesh, what moves each in its own. All share their corners. */
  function open(it){
    if(it.open)return;it.open=true;stats.open++;
    if(it.free){
      const own=it.free.mesh,g=own?.geometry??it.made.geometry,e=it.base.elements,f=t=>own?0:(t*.37-Math.floor(t*.37))*4,shift=[f(e[12]),f(e[13]),f(e[14])],at=apart(g.attributes.position).array.slice();
      // The grain of the clay is painted by place (house-fronts.js). Moved by what the batch adds there, it stays what it was.
      for(let i=0;i<at.length;i+=3){at[i]+=shift[0];at[i+1]+=shift[1];at[i+2]+=shift[2]}
      it.shared={position:new BufferAttribute(at,3)};for(const k in g.attributes)if(k!=='position')it.shared[k]=own?apart(g.attributes[k]):g.attributes[k];
      it.sphere=g.boundingSphere??(g.computeBoundingSphere(),g.boundingSphere);it.shift=new Matrix4().makeTranslation(-shift[0],-shift[1],-shift[2]);
      it.rest=plain(it);it.rest.matrix.multiplyMatrices(it.base,it.shift);it.rest.matrixWorldNeedsUpdate=true;list(it);if(own)put(own,it.free.n,NOTHING);else fronts?.lend?.(it.free,true);
    }else{
      const all=allPlacements.get(it.mesh),slip=[];it.old=new Matrix4().fromArray(all?.matrices??it.mesh.instanceMatrix.array,16*it.n);
      // Some of them wear painted bands, a second mesh with the same places.
      const e=it.old.elements;slips.forEach(o=>{const a=allPlacements.get(o),l=a?.matrices??o.instanceMatrix.array,n=a?.count??o.count;for(let i=0;i<n;i++)if(Math.abs(l[16*i+12]-e[12])<.001&&Math.abs(l[16*i+14]-e[14])<.001)slip.push([o,i])});
      it.parts=[[it.mesh,it.n],...slip];for(const [m,i] of it.parts)put(m,i,NOTHING);
    }
  }
  function put(mesh,i,m){const a=allPlacements.get(mesh);if(a?.put)a.put(i,m);else{mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true}}
  function plain(it){
    const g=new BufferGeometry();for(const k in it.shared)g.setAttribute(k,it.shared[k]);g.boundingSphere=it.sphere.clone();g.boundingSphere.center.add(v.setFromMatrixPosition(it.shift).negate());
    // As an instance where it was one: with another program for it he would wait in the street.
    const own=it.free.mesh,m=own?new InstancedMesh(g,own.material,1):new Mesh(g,draw());if(own){m.setMatrixAt(0,NONE);m.frustumCulled=false}m.name='jars:set';m.castShadow=m.receiveShadow=m.userData.castShadow=true;m.matrixAutoUpdate=false;declareRole(m,{whole:true});group.add(m);return m;
  }
  /** The corners of the set that nobody has moved. */
  function list(it){
    const n=it.shared.position.count,out=[],gone=it.pieces.filter(o=>o.mesh||o.state==='gone').map(o=>[o.def.from,o.def.from+o.def.count]).sort((a,b)=>a[0]-b[0]);let i=0;
    for(const [a,b] of [...gone,[n,n]]){for(;i<a;i++)out.push(i);i=b}
    it.rest.geometry.setIndex(new BufferAttribute(new Uint16Array(out),1));it.rest.visible=out.length>0;
  }
  function lift(o){
    if(o.mesh)return;const it=o.item;open(it);
    if(it.free){
      o.mesh=plain(it);o.mesh.geometry.setDrawRange(o.def.from,o.def.count);o.mesh.name='jars:one';o.back=new Matrix4().copy(o.def.pose).invert().multiply(it.shift);list(it);
    }else{
      o.mesh=new Group();o.mesh.matrixAutoUpdate=false;o.back=new Matrix4().compose(o.F,o.Q,o.S).invert();
      for(const [m,i] of it.parts){
        const k=new InstancedMesh(m.geometry,m.material,1);k.name='jars:street';k.setMatrixAt(0,O.multiplyMatrices(it.home,it.old));if(m.instanceColor){k.setColorAt(0,colourOf(m,i))}
        Object.assign(k.userData,{castShadow:!!m.userData.castShadow});k.castShadow=k.receiveShadow=true;k.castShadow=!!m.userData.castShadow;declareRole(k,{whole:true});k.frustumCulled=false;k.matrixAutoUpdate=false;o.mesh.add(k);
      }
      group.add(o.mesh);
    }
    show(o);
  }
  function colourOf(m,i){const a=allPlacements.get(m)?.colors;if(a)return tint.fromArray(a,3*i);m.getColorAt(i,tint);return tint}
  /** Write down where it is. */
  function show(o){
    if(!o.mesh)return;const it=o.item;
    if(o.body){q.copy(o.body.q);p.set(0,-o.form.c,0).applyQuaternion(q).add(o.body.p)}else if(o.rock)o.rock.pose(o.at,o.Q,p,q);else{p.copy(o.at);q.copy(o.Q)}
    M.compose(p,q,it.free?v.setFromMatrixScale(it.base):o.S);o.mesh.matrix.multiplyMatrices(M,o.back);o.mesh.matrixWorldNeedsUpdate=true;
  }

  // ---- in his way ----
  function solid(o){
    const c=o.col??={kind:'cyl',cx:0,cz:0,radius:0,minY:0,maxY:0,tag:'person:jar',isPassable:null,blocksCamera:false,_stamp:0};
    v.set(0,o.form.c,0).applyQuaternion(o.Q).add(o.at);c.cx=v.x;c.cz=v.z;c.radius=o.form.belly;c.minY=o.at.y-.1;c.maxY=o.at.y+o.form.h*.96;return c;
  }
  function gather(){
    solids.length=0;for(const it of near)for(const o of it.pieces)if(o.state==='home'||o.state==='rock')solids.push(solid(o));
    for(const o of moving)if(o.body)o.body.wx=NaN;
  }
  collision?.addDynamicProvider?.(()=>solids);
  const around=(x,z)=>{const l=collision?._collect?.(x-1.3,x+1.3,z-1.3,z+1.3)??[];return l.filter(c=>(c.tag!=='person')&&!c.isPassable?.()&&!/^(horse|animal|resident)/.test(c.tag??''))};
  const E={out:0,nx:0,nz:0};
  /** Which ways it cannot lean, because a wall stands there. */
  function propped(o){
    const out=[],h=o.form.h*.9;for(const y of [o.form.c,h]){v.set(0,y,0).applyQuaternion(o.Q).add(o.at);const R=y===h?o.form.belly*.5:o.form.belly;
      for(const c of around(v.x,v.z)){if(c.tag==='person:jar'||v.y<c.minY||v.y>c.maxY)continue;edge(c,v.x,v.z,E);if(E.out<R+.07&&!out.some(([x,z])=>x*E.nx+z*E.nz>.9))out.push([E.nx,E.nz])}}
    return out;
  }
  function ready(o){o.form??=formOf(o.name,o.def,o.item.free?v.setFromMatrixScale(o.item.base):o.S)}

  // ---- he meets one ----
  // His quickest step of the last moment: jars stand by walls, and before a wall he slows of himself. Who comes running
  // runs into it all the same.
  const RUSH=1.1,rush={x:0,z:0,t:-9};
  const was={x:NaN,z:NaN},past=Array.from({length:12},()=>({x:0,z:0,t:-9}));let slot=0,now=0;
  function pace(dt,x,z){
    now+=dt;let vx=(x-was.x)/dt,vz=(z-was.z)/dt;was.x=x;was.z=z;if(!(Math.hypot(vx,vz)<9))vx=vz=0;const o=past[slot=(slot+1)%past.length];o.x=vx;o.z=vz;o.t=now;
    if(now-rush.t>RUSH||vx*vx+vz*vz>rush.x*rush.x+rush.z*rush.z){rush.x=vx;rush.z=vz;rush.t=now}
  }
  /** Before it stopped him: his quickest step towards (dx,dz) in the last sixth of a second. */
  function coming(dx,dz,out){let best=0;out.x=out.z=0;for(const o of past)if(now-o.t<.16){const c=o.x*dx+o.z*dz;if(c>best){best=c;out.x=o.x;out.z=o.z}}return best}
  const came={x:0,z:0},told={by:'body',force:'rock',x:0,z:0,side:1,kind:'',ran:false,loud:0,at:null};
  function strike(o,dx,dz,speed,off,by='body',chain=0){
    ready(o);const it=o.item,holds=contents(o.def.kind,it.key+'.'+o.i),run=speed>=RUN,luck=.88+.24*hash('luck',it.key,o.i,day,o.hits=(o.hits??0)+1);
    let hard=(speed<.9?.35:run?1.47+.16*(speed-RUN):.44+.21*speed)*luck*(o.def.kind==='pot'?1.12:1)*(holds?.92:1)*(o.form.h>.85?.72:1);
    // A full jar that falls on its neighbour has weight enough to take it along, one further and no more.
    if(by==='jar')hard=(.72+.26*speed)*luck*(chain>1?.6:1);o.chain=by==='jar'?chain:0;
    lift(o);if(!o.rock){o.rock=new Rocker(o.form,{lean:o.form.foot<.03?.27:null,walls:propped(o)});o.state='rock'}
    o.ran=run;o.speed=speed;o.passed=by!=='body'&&o.passed;o.rock.knock(dx,dz,hard,off);moving.add(o);
    if(by!=='body')return;Object.assign(told,{force:hard>1?'tip':'rock',x:dx,z:dz,side:off<0?-1:1,kind:o.def.kind,ran:run,loud:Math.min(1,hard),at:o.at});emit('knock',told);
  }
  function meet(dt,x,z,feet){
    const R=walker.playerRadius??.4;
    for(const it of near)for(const o of it.pieces){
      if(o.cool>0)o.cool-=dt;if(o.state!=='home'&&o.state!=='rock'||!o.col)continue;
      const c=o.col;if(feet>c.maxY-.05||feet+1.2<c.minY)continue;const dx=c.cx-x,dz=c.cz-z,d=Math.hypot(dx,dz)||1e-6,gap=d-c.radius-R;if(gap>.035){o.press=0;continue}
      const ux=dx/d,uz=dz/d;let speed=coming(ux,uz,came);const r=Math.hypot(rush.x,rush.z);if(speed>.9&&speed<RUN&&r>RUN&&rush.x*ux+rush.z*uz>.6*r)speed=RUN;
      if(speed>.35&&o.cool<=0){const s=Math.hypot(came.x,came.z)||1;o.cool=.5;strike(o,ux,uz,speed,Math.max(-1,Math.min(1,(uz*came.x-ux*came.z)/s*1.4)))}
      // He leans on it: it shuffles aside, along the wall if there is one. Nobody is held up by a jar.
      const w=walker.wish,go=w?w[0]*ux+w[1]*uz:0;if(go>.4){o.press+=dt;if(o.press>.35)shuffle(o,ux,uz,w,dt)}else o.press=0;
    }
  }
  function shuffle(o,ux,uz,w,dt){
    const step=.42*dt,s=(uz*w[0]-ux*w[1])<0?-1:1;
    // Straight on, else round to the side he is not on.
    for(const [a,b] of [[1,0],[.7,-s*.7],[0,-s],[.7,s*.7],[0,s]]){
      const mx=(ux*a+uz*b)*step,mz=(uz*a-ux*b)*step,x=o.at.x+mx,z=o.at.z+mz,y=ground(x,z);if(Math.abs(y-o.at.y)>.04)continue;
      let free=true;for(const c of around(o.col.cx,o.col.cz)){if(c===o.col||o.at.y+.3<c.minY||o.at.y+.1>c.maxY)continue;edge(c,o.col.cx,o.col.cz,E);const before=E.out;edge(c,o.col.cx+mx,o.col.cz+mz,E);if(E.out<o.form.belly+.01&&E.out<before-1e-5){free=false;break}}
      if(!free)continue;lift(o);if(!o.rock){o.rock=new Rocker(o.form,{walls:propped(o)});o.state='rock';moving.add(o)}o.at.set(x,y,z);solid(o);if(o.rock.quiet>.05||o.rock.tilt<.01){o.rock.knock(ux,uz,.22,s*.3);emit('knock',Object.assign(told,{force:'rub',x:ux,z:uz,side:s,kind:o.def.kind,ran:false,loud:.15,at:o.at}))}return;
    }
    o.press=-.6; // wedged on every side: it stands as it stood, and does not tremble under his hand
  }

  // ---- it moves ----
  function advance(o,dt,x,z,feet){
    if(o.lift)return rise(o,dt);
    if(o.rock){
      o.rock.step(dt);if(o.rock.clack>.12&&now-(o.said??-9)>.07){o.said=now;emit('clack',{x:o.at.x,y:o.at.y,z:o.at.z,loud:Math.min(1,o.rock.clack*.5),kind:o.def.kind})}
      // Jars that stand close pass it on.
      if(!o.passed&&o.rock.tilt>.10){o.passed=true;const t=o.rock.tilt,ux=o.rock.x/t,uz=o.rock.z/t;for(const it of near)for(const n of it.pieces)if(n!==o&&n.col&&n.cool<=0&&n.state==='home'){const dx=n.col.cx-o.col.cx,dz=n.col.cz-o.col.cz,d=Math.hypot(dx,dz)||1;if(d<n.col.radius+o.col.radius+.13&&dx*ux+dz*uz>.55*d){n.cool=.6;strike(n,dx/d,dz/d,Math.min(1,.5+.3*Math.hypot(o.rock.vx,o.rock.vz)),.2,'jar',(o.chain??0)+1)}}}
      if(o.rock.over){
        const it=o.item;o.body=o.rock.fall(o.at,o.Q,o.ran?.63+.10*(o.speed-RUN):.10);o.patch=new Patch(ground);o.rock=null;o.state='free';o.from=o.at.y;o.landed=false;gather();
        const key=it.key+'.'+o.i;emit('jar',{what:'over',x:o.at.x,y:o.at.y,z:o.at.z,key,i:o.i,kind:o.def.kind,worth:worth[o.def.kind],ran:o.ran});reveal(o,key,true);
      }else if(!o.rock.moving){show(o);o.F.copy(o.at);q.setFromAxisAngle(up,o.rock.spin);o.Q.premultiply(q);o.rock=null;o.state='home';moving.delete(o);solid(o)}
      return show(o);
    }
    const b=o.body;if(!b)return;
    if(!b.asleep){
      b.step(dt,o.patch,around);
      // One jar takes another with it.
      if(!b.asleep)for(const it of near)for(const n of it.pieces)if(n!==o&&n.col&&(n.state==='home'||n.state==='rock')&&n.cool<=0){
        const dx=n.col.cx-b.p.x,dz=n.col.cz-b.p.z,d=Math.hypot(dx,dz)||1,s=(b.v.x*dx+b.v.z*dz)/d;if(d<n.col.radius+o.form.h*.62&&s>.45&&b.p.y<n.col.maxY){n.cool=.6;strike(n,dx/d,dz/d,Math.min(2.6,.6+s),.3*(hash(n.i,day)-.5),'jar',(o.chain??0)+1)}
      }
      for(const n of moving)if(n.body&&n.id<o.id)b.meet(n.body);
      if(b.hit>.55&&now-(o.said??-9)>.08){o.said=now;emit('clack',{x:b.p.x,y:b.p.y,z:b.p.z,loud:Math.min(1,.25+b.hit*.32),kind:o.def.kind,fell:true})}
      // Leaning on its neighbour does not break it; the ground does, or a wall that it meets with its whole weight.
      if(b.hit>.9&&!o.landed||b.side>2.1&&!o.landed){
        o.landed=true;const key=o.item.key+'.'+o.i,holds=contents(o.def.kind,key);if(breaks(key,day,{kind:o.def.kind,h:o.form.h,ran:o.ran,drop:o.from-(b.p.y-o.form.belly),full:!!holds}))return smash(o,holds);
      }else if(b.hit>4.2)return smash(o,contents(o.def.kind,o.item.key+'.'+o.i));
      show(o);
    }
    // His feet push what lies in his way.
    if(Math.abs(feet-b.p.y)<1&&Math.hypot(b.p.x-x,b.p.z-z)<1.1){const a=past[slot];if(Math.hypot(a.x,a.z)>.2&&b.shove(x,z,feet,feet+.5,SHIN,a.x,a.z)){if(now-(o.nudged??-9)>.4){o.nudged=now;emit('clack',{x:b.p.x,y:b.p.y,z:b.p.z,loud:.22,kind:o.def.kind})}}}
    if(b.asleep){if(!o.slept){o.slept=true;show(o)}}else o.slept=false;
  }

  // ---- it breaks ----
  function store(){
    if(bits)return bits;bits=new BatchedMesh(BITS,CORNERS,0,partBefore(goodsMaterial(50)));bits.name='jars:sherds';bits.frustumCulled=false;bits.sortObjects=false;bits.castShadow=bits.receiveShadow=bits.userData.castShadow=true;declareRole(bits,{whole:true});group.add(bits);return bits;
  }
  const ids=new Map();let making='';
  function shapeId(k,g){
    let id=ids.get(k);if(id!==undefined)return id;
    try{id=store().addGeometry(g)}catch{ // full: when one really breaks, the sherds of jars that are not lying about make room
      if(!making)return -1; // nobody sees these yet
      const used=new Set([making,...heaps.map(h=>h.k)]),old=[...ids.keys()].filter(i=>i.includes('/')&&!used.has(i.split('/')[0])&&i.split('/')[0]!==k.split('/')[0]);if(!old.length)return -1;
      for(const i of old){bits.deleteGeometry(ids.get(i));ids.delete(i);shapes.delete(i.split('/')[0])}
      bits.optimize();try{id=bits.addGeometry(g)}catch{return -1}
    }
    ids.set(k,id);return id;
  }
  /** For the few things he can see and take there is always room: old sherds go for them. */
  function thing(k,m){
    const was=making;making||=k;let n=bit(k,small[k](),m);if(n<0&&heaps.length>1){sweep(heaps.shift());n=bit(k,small[k](),m)}making=was;return n;
  }
  function bit(k,g,m){const id=shapeId(k,g);if(id<0||stats.bits>=BITS)return -1;const n=bits.addInstance(id);bits.setMatrixAt(n,m);stats.bits++;return n}
  // The sherds of a shape are cut while he is still on his way to it, one in a frame.
  const shapes=new Map(),shapeKey=o=>o.item.free?o.def.kind+o.def.h.toFixed(2)+o.def.colour:(o.def.kind==='jar'?'store':'street')+o.def.colour;let job=null;
  function prepare(o){const k=shapeKey(o);if(shapes.has(k)||job)return;job={k,list:[],steps:shatter(o.def,k)}}
  function work(){if(!job)return;const n=job.steps.next();if(n.done){shapes.set(job.k,job.list);job=null}else{shapeId(job.k+'/'+job.list.length,n.value.geometry);job.list.push(n.value)}}
  function sherds(o){const k=shapeKey(o);if(job?.k===k)while(job)work();if(!shapes.has(k)){const old=job;job=null;prepare(o);while(job)work();job=old}return shapes.get(k)}
  function smash(o,holds){
    const it=o.item,b=o.body,key=it.key+'.'+o.i,S=it.free?new Vector3().setFromMatrixScale(it.base):o.S,k=shapeKey(o),heap={x:b.p.x,y:0,z:b.p.z,parts:[],pool:null,t:0,key,k};
    o.state='gone';o.mesh.visible=false;moving.delete(o);const patch=o.patch,gy=patch.at(b.p.x,b.p.z);heap.y=gy;let n=0;
    making=k;
    for(const s of sherds(o)){
      const r=v.fromArray(s.at).multiply(S);r.y-=o.form.c;r.applyQuaternion(b.q);const body=new Body(chip(s.points.map(c=>[c[0]*S.x,c[1]*S.y,c[2]*S.z])),p.copy(b.p).add(r),b.q),u=(a)=>hash('bit',key,n,a)-.5;
      body.v.crossVectors(b.w,r).add(b.v).multiplyScalar(.75);const l=r.length()||1,out=.35+.55*(u(1)+.5)+.1*b.hit;body.v.x+=r.x/l*out;body.v.z+=r.z/l*out;body.v.y+=.25+.5*(u(2)+.5);body.w.set(u(3)*7,u(4)*7,u(5)*7).addScaledVector(b.w,.6);
      const i=bit(k+'/'+n,s.geometry,M.compose(body.p,body.q,S));n++;if(i>=0)heap.parts.push({i,body,S});
    }
    const crumbs=(name,count,spread,own)=>{for(let c=0;c<count;c++){const a=hash(name,key,c)*6.283,d=spread*Math.sqrt(hash(c,name,key)),x=b.p.x+Math.cos(a)*d*.3,z=b.p.z+Math.sin(a)*d*.3,body=new Grit(p.set(x,gy+.05+.1*hash(c,key),z),q.setFromAxisAngle(up,a),name==='olive'?.009:.003);body.v.set(Math.cos(a)*d*2.2,.5+hash(c,key,1),Math.sin(a)*d*2.2);const S1=new Vector3().setScalar(own?1:.6+.8*hash(c,'s',key)),i=bit(name,small[name](),M.compose(body.p,body.q,S1));if(i>=0)heap.parts.push({i,body,S:S1})}};
    crumbs('crumb',14,.62);if(holds==='olives')crumbs('olive',22,.75,true);
    if(holds==='grain'){const i=bit('grain',small.grain(),M.compose(p.set(b.p.x,gy+.004,b.p.z),q.setFromUnitVectors(up,v.set(-patch.gx,1,-patch.gz).normalize()),v.setScalar(.75+.5*Math.min(1,o.form.h))));if(i>=0)heap.parts.push({i,body:null,grow:.05})}
    if(LIQUID[holds]){wet??=wetEarth();const size=.24+.55*o.form.h,m=new Mesh(pool(b.p.x,gy,b.p.z,size,LIQUID[holds],patch,hash(key)*9),wet);m.name='jars:pool';m.receiveShadow=true;m.userData.castShadow=false;m.renderOrder=1;m.position.set(b.p.x,gy,b.p.z);m.scale.set(.2,1,.2);declareRole(m,{whole:true});group.add(m);heap.pool=m}
    heap.patch=patch;patch.held=true;heap.awake=true;heaps.push(heap);making='';if(heaps.length>HEAPS)sweep(heaps.shift());memory[key]=day;api.changed?.(memory);
    emit('jar',{what:'broken',x:b.p.x,y:gy,z:b.p.z,key,i:o.i,kind:o.def.kind,worth:worth[o.def.kind],ran:o.ran,holds});reveal(o,key,false);o.body=null;
  }
  function settle(heap,dt){
    heap.t+=dt;if(heap.pool&&heap.t<2){const k=1-Math.exp(-2.6*heap.t),s=.2+.8*k;heap.pool.scale.set(s,1,s)}
    if(!heap.awake)return;let any=heap.t<1.9&&!!heap.pool;
    for(const o of heap.parts){const b=o.body;if(!b||b.asleep)continue;any=true;b.step(dt,heap.patch,heap.t<.8?around:null);if(b.age>3.5)b.asleep=true;bits.setMatrixAt(o.i,M.compose(b.p,b.q,o.S))}
    heap.awake=any;
  }
  function sweep(heap){for(const o of heap.parts){bits.deleteInstance(o.i);stats.bits--}if(heap.pool){heap.pool.removeFromParent();heap.pool.geometry.dispose()}}

  // ---- something was in it, or under it, or lived behind it ----
  function reveal(o,key,under){
    const who=under&&lodger(key,day);if(who){const a=hash('way',key)*6.283,n=thing(who,M.compose(o.at,q.setFromAxisAngle(up,a),one));if(n>=0)runs.push({n,who,x:o.at.x,z:o.at.z,yaw:a,t:0,turn:0});emit('jar',{what:'lodger',x:o.at.x,y:o.at.y,z:o.at.z,key,thing:who})}
    const what=api.inside?.(key,o.def.kind,under);if(!what||!small[what]||finds.some(f=>f.key===key))return;
    const x=under?o.at.x:o.body.p.x,z=under?o.at.z:o.body.p.z,y=ground(x,z),n=thing(what,M.compose(p.set(x,y+.002,z),q.setFromAxisAngle(up,hash(key)*6),v.setScalar(what==='obol'?1.5:1.15)));
    if(n<0)return;const f={key,thing:what,x,y,z,n,under};finds.push(f);emit('jar',{what:'find',...f});
  }
  function scurry(r,dt){
    r.t+=dt;const fast=r.who==='mouse'?2.1:1.6,stop=Math.sin(r.t*5.1+r.yaw)>.72;let best=null;
    for(const a of [0,.5,-.5,1.1,-1.1,1.9,-1.9,3.1]){const yaw=r.yaw+a,x=r.x+Math.sin(yaw)*.22,z=r.z+Math.cos(yaw)*.22;if(Math.abs(ground(x,z)-ground(r.x,r.z))<.09&&!around(x,z).some(c=>(edge(c,x,z,E),E.out<.05))){best=yaw;break}}
    if(best!==null)r.yaw+=Math.max(-9*dt,Math.min(9*dt,best-r.yaw+(hash(Math.floor(r.t*4),r.n)-.5)*.5));
    if(!stop&&best!==null){r.x+=Math.sin(r.yaw)*fast*dt;r.z+=Math.cos(r.yaw)*fast*dt}
    const y=ground(r.x,r.z),k=r.t>3.2?Math.max(0,1-(r.t-3.2)/.5):1;bits.setMatrixAt(r.n,M.compose(p.set(r.x,y,r.z),q.setFromAxisAngle(up,r.yaw+(stop?0:.16*Math.sin(r.t*34))),v.setScalar(Math.max(.001,k))));return r.t<3.7;
  }
  function take(f){const i=finds.indexOf(f);if(i<0)return false;finds.splice(i,1);bits.deleteInstance(f.n);stats.bits--;return true}

  // ---- put back ----
  /** He sets one up again that lies there whole: it is lifted, turned upright and put down in its place. */
  function right(key){
    for(const it of near)for(const o of it.pieces)if(it.key+'.'+o.i===key&&o.body&&o.state==='free'&&o.mesh){
      if(!o.body.asleep||o.body.p.distanceTo(o.home0.at)>3.2)return false;
      o.lift={t:0,p:o.body.p.clone(),q:o.body.q.clone()};o.state='lift';return true}
    return false;
  }
  const LIFT=1.15;
  function rise(o,dt){
    const l=o.lift;l.t+=dt;const u=Math.min(1,l.t/LIFT),s=u*u*(3-2*u);v.set(0,o.form.c,0).applyQuaternion(o.home0.Q).add(o.home0.at);
    o.body.p.lerpVectors(l.p,v,s);o.body.p.y+=.16*Math.sin(Math.PI*u);o.body.q.slerpQuaternions(l.q,o.home0.Q,Math.min(1,s*1.25));
    if(u>=1){o.lift=null;o.body=null;o.patch=null;o.at.copy(o.home0.at);o.Q.copy(o.home0.Q);o.F.copy(o.at);o.state='home';o.cool=.8;moving.delete(o);gather();emit('clack',{x:o.at.x,y:o.at.y,z:o.at.z,loud:.3,kind:o.def.kind})}
    show(o);
  }
  function restore(it){
    const lost=it.pieces.some(o=>fresh(memory[it.key+'.'+o.i]));
    for(const o of it.pieces){if(o.mesh){o.mesh.removeFromParent();if(it.free)o.mesh.geometry.dispose();else for(const k of o.mesh.children)k.dispose()}moving.delete(o);o.mesh=o.body=o.rock=null;o.hits=0;o.slept=false;o.lift=null;
      if(o.home0){o.at.copy(o.home0.at);o.Q.copy(o.home0.Q)}o.F.copy(o.at);o.state=fresh(memory[it.key+'.'+o.i])?'gone':'home'}
    if(lost&&it.free){list(it);return}
    if(lost)return;
    if(it.free){it.rest.removeFromParent();it.rest.geometry.dispose();it.rest=it.shared=null;if(it.free.mesh)put(it.free.mesh,it.free.n,it.free.old);else fronts?.lend?.(it.free,false)}else for(const [m,i] of it.parts)put(m,i,it.old);
    if(it.open)stats.open--;it.open=false;
  }
  /** Those he broke some days ago are still missing when he comes by again. */
  function missing(it){
    if(it.open||it.seen===day)return;it.seen=day;const l=it.pieces.filter(o=>fresh(memory[it.key+'.'+o.i]));if(!l.length)return;
    for(const o of l)o.state='gone';open(it);if(it.free)list(it);
  }

  const api={group,stats,items,near,finds,heaps,moving,prepare:()=>job,
    /** The life of the story: which are gone (key → day), what a jar hides, and that something changed. */
    keep(o){memory=o},inside:null,hides:(key,kind,under)=>hidden(kind,key,day,{under}),changed:null,
    /** A new day: whoever they belong to has put them up again, and what broke is swept up. */
    dawn(d,{anew=false}={}){if(d===day&&!anew)return;day=d;if(anew)for(const it of items)it.seen=undefined;for(const h of heaps.splice(0))sweep(h);for(const f of finds.splice(0)){bits.deleteInstance(f.n);stats.bits--}for(const k in memory)if(!fresh(memory[k]))delete memory[k];for(const it of items)if(it.open)restore(it);gather();api.changed?.(memory)},
    take,right,clear(x,z,r=3){for(let i=heaps.length-1;i>=0;i--)if(Math.hypot(heaps[i].x-x,heaps[i].z-z)<r)sweep(heaps.splice(i,1)[0])},get day(){return day},
    /** For tests and pictures: as if he had met it at this speed. */
    hit(o,dx,dz,speed,off=0){if(!near.includes(o.item)){near.push(o.item);for(const n of o.item.pieces){ready(n);n.home0??={at:n.at.clone(),Q:n.Q.clone()};solid(n)}gather()}strike(o,dx,dz,speed,off)},
    update(dt){
      if(!(dt>0))return;const w=walker,x=w.worldPos.x,z=w.worldPos.z,feet=w._feetY;dt=Math.min(dt,.05);pace(dt,x,z);
      if((scan-=dt)<=0){scan=.2;look(x,z)}
      if(near.length||moving.size)work();
      if(w.active&&near.length&&!w.hero?.locked&&!w.hero?.vault&&!w.hero?.horse?.ridden)meet(dt,x,z,feet);
      for(const o of moving){if(!o.lift&&o.body?.asleep&&Math.hypot(o.body.p.x-x,o.body.p.z-z)>2)continue;advance(o,dt,x,z,feet)}
      for(const h of heaps)if(h.awake||h.t<2)settle(h,dt);
      for(let i=runs.length-1;i>=0;i--)if(!scurry(runs[i],dt)){bits.deleteInstance(runs[i].n);stats.bits--;runs.splice(i,1)}
      stats.near=near.length;stats.moving=moving.size;
    }};
  function look(x,z){
    if(fronts?.loose)for(let k=0;k<60&&taken<fronts.loose.length;k++)adopt(fronts.loose[taken++]);
    let changed=false;
    for(const it of items){
      const d=Math.hypot(it.x-x,it.z-z);if(d>SEEN+6&&!it.open&&!near.includes(it))continue; // a herm may have carried him off in one step
      if(d<SEEN)missing(it);
      if(it.open){const v=d<SEEN+2;if(it.rest)it.rest.visible=v&&!!it.rest.geometry.index?.count;for(const o of it.pieces)if(o.mesh)o.mesh.visible=v&&o.state!=='gone'}
      const i=near.indexOf(it);
      if(i<0&&d<NEAR){near.push(it);if(it.free)it.free.near=true;for(const o of it.pieces){ready(o);o.home0??={at:o.at.clone(),Q:o.Q.clone()};solid(o)}changed=true}
      else if(i>=0&&d>LEAVE&&!it.pieces.some(o=>moving.has(o)&&!o.body?.asleep)){near.splice(i,1);if(it.free)it.free.near=false;changed=true}
    }
    if(near.length&&!job)for(const it of near)for(const o of it.pieces)if(!shapes.has(shapeKey(o))){prepare(o);break}
    // What lies about out of sight costs nothing more.
    for(let i=heaps.length-1;i>=0;i--)if(Math.hypot(heaps[i].x-x,heaps[i].z-z)>AWAY*2)sweep(heaps.splice(i,1)[0]);
    if(changed)gather();
  }
  find();engine?.movers?.add?.(visit=>{for(const o of moving){const b=o.body;if(b&&!b.asleep)visit('jar'+o.item.key+o.i,b.p.x,b.p.y-.4,b.p.z,.4,.9);else if(o.rock)visit('jar'+o.item.key+o.i,o.at.x,o.at.y,o.at.z,.35,.9)}});
  engine?.onUpdate?.((_t,dt)=>{const t=performance.now();api.update(dt);stats.ms+=(performance.now()-t-stats.ms)*.05});
  return api;
}
