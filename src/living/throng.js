// A crowd of thousands. Every one of them is the same person at any distance:
// one look, one pose, one place. Far off a man is a row in a table of his own,
// which the graphics card moves without help: it plays his posture, eases him
// into the next and turns his head. Close by the very same man is handed to
// folk.js with the frame he is in, so nothing jumps.
//
// Rows are written only when somebody changes his mind, about ten in a frame.
import * as T from 'three';
import {makeLook,random} from './folk-wardrobe.js';
import {COLUMNS} from './folk.js';
import {declareRole} from '../core/roles.js';
import {restOf} from './cloth.js';
import {seemly} from './folk-pose.js';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';

// The first columns are folk.js's own; ours follow, so either may grow.
const NOW=COLUMNS,WAS=NOW+1,TIE=NOW+2,WIDE=NOW+3,CHANGE=1.2,TURN=.9,BODY=.26;
const HOOK='vec4 at=folk(0),size=folk(1),act=folk(2),lean=folk(3),wear=folk(9);';
const own=/* glsl */`
    float crowdFrame(vec4 c){
      float t=c.z+crowdTime*abs(c.w);
      return c.x+(c.w>0.?mod(t,c.y):c.y-abs(mod(t,2.*c.y)-c.y));
    }`;
const pose=/* glsl */`${HOOK}
    vec4 tie=folk(${TIE});
    act=vec4(crowdFrame(folk(${NOW})),crowdFrame(folk(${WAS})),1.-smoothstep(0.,${CHANGE.toFixed(2)},crowdTime-tie.x),0.);
    float turned=mix(tie.y,tie.z,smoothstep(0.,${TURN.toFixed(2)},crowdTime-tie.w));
    lean.z=turned*${BODY};lean.w=turned*${(1-BODY).toFixed(2)};`;
/** Pixels a metre at which a man goes over to folk.js, then to the lighter forms. */
const HAND=100,EDGE=[74,40,9.5];
/** Metres from the edge of the crowd beyond which nobody could be told from a stone. */
const FAR=460;

// Fifteen pixels tall he is a stroke of cloth with a head on it.
function stroke(g,triangles){
  const p=g.attributes.position,at=new Float32Array(3*p.count);for(let i=0;i<p.count;i++)at.set([p.getX(i),p.getY(i),p.getZ(i)],3*i);
  const [index]=MeshoptSimplifier.simplifySloppy(Uint32Array.from(g.index.array),at,3,null,triangles*3,1),out=new T.BufferGeometry();
  for(const [k,a] of Object.entries(g.attributes))out.setAttribute(k,a);out.setIndex(new T.BufferAttribute(index,1));return out;
}
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};

/**
 * people: [{x,y,z,yaw,who,act,pool,things,feet:[left,right] metres above y, dice, still}]
 * pool lists the postures he may change to. present(p) says whether he has come today.
 */
export function createThrong(folk,people,{seed=7,present=()=>true}={}){
  const count=people.length,data=new Float32Array(count*WIDE*4),table=new T.DataTexture(data,WIDE,count,T.RGBAFormat,T.FloatType);
  // The first sending is the whole table; after that only the rows that change.
  let sent=false;table.onUpdate=()=>{sent=true;table.clearUpdateRanges()};table.needsUpdate=true;
  const time={value:0},rows={value:table},group=new T.Group();group.name='throng';
  let clock=0,rolls=0;const dice=random(seed),roll=()=>dice(++rolls%99991+.37);
  const {clips}=folk.sexes.men,rate=c=>c.frames/c.seconds,frame=(c,off)=>{const t=(clock+off)*rate(c),f=c.frames;return c.loop?((t%f)+f)%f:f-Math.abs((((t%(2*f))+2*f)%(2*f))-f)};

  // One copy of a mesh of folk.js that reads our table.
  const materials=new Map(),sets=new Map();
  function ours(source){
    if(materials.has(source))return materials.get(source);
    // clone() forgets the defines, and writes userData out as text, pictures and all: two seconds of the start.
    const kept=source.userData;source.userData={};const m=source.clone();source.userData=kept;m.userData={...kept};m.defines={...source.defines};
    // Kept now: the engine later adds its room light to the source and to this copy, and once is enough.
    const before=source.onBeforeCompile,named=source.customProgramCacheKey();
    m.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer);
      if(!shader.vertexShader.includes(HOOK))throw Error('folk.js has changed its first line; see throng.js');
      Object.assign(shader.uniforms,{folkData:rows,crowdTime:time});
      shader.vertexShader=shader.vertexShader.replace('void folkPose(){',own+'\n  void folkPose(){').replace(HOOK,pose).replace('uniform highp sampler2D folkBones','uniform highp float crowdTime;\n  uniform highp sampler2D folkBones');
    };
    m.customProgramCacheKey=()=>'throng/'+named;m.userData.keepShader=true;
    materials.set(source,m);return m;
  }
  function copy(mesh,capacity,{depth=null,shadow=false,geometry=mesh.geometry}={}){
    const g=geometry,out=new T.InstancedBufferGeometry();out.setIndex(g.index);
    for(const [k,a] of Object.entries(g.attributes))if(k!=='slot')out.setAttribute(k,a);
    out.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage));
    out.instanceCount=0;out.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
    const q=new T.Mesh(out,shadow?mesh.material:ours(mesh.material));q.name='throng:'+mesh.name;declareRole(q,{whole:true,feet:true});
    q.frustumCulled=false;q.receiveShadow=!shadow;q.castShadow=q.userData.castShadow=shadow;q.visible=false;q.userData.n=0;
    if(shadow){
      q.userData.receiveShadow=false;q.customDepthMaterial=ours(depth);q.userData.casters=0;q.userData.hasShadowCaster=()=>q.userData.casters>0;
      q.onBeforeShadow=()=>{out.instanceCount=q.userData.casters};q.onAfterShadow=()=>{out.instanceCount=0};
    }
    group.add(q);return q;
  }
  const uses=new Map();for(const p of people){p.look=makeLook(folk,p.who);p.things=[...p.look.things,...(p.things??[]).map(n=>folk.thing(n,'men')).filter(Boolean)];
    uses.set(p.look.whole,(uses.get(p.look.whole)??0)+1);for(const t of p.things)uses.set(t,(uses.get(t)??0)+1)}
  for(const [part,n] of uses){const levels=part.levels.map(m=>m&&copy(m,n));if(levels.length===3)levels.push(copy(part.levels[2],n,{geometry:stroke(part.levels[2].geometry,130)}));sets.set(part,levels)}
  // The sun sees a plain far shape of everyone near enough to matter.
  const shades={};for(const dress of new Set(people.map(p=>p.look.garment))){const m=folk.group.children.find(q=>q.name===`folk:shade-${dress}:1`);if(m?.customDepthMaterial)shades[dress]=copy(m,count,{depth:m.customDepthMaterial,shadow:true})}

  function touch(p){
    const o=p.slot*WIDE*4,a=clips[p.act],b=clips[p.was];
    data.set([a.row,a.frames,p.off*rate(a),a.loop?rate(a):-rate(a), b.row,b.frames,p.wasOff*rate(b),b.loop?rate(b):-rate(b), p.changed,p.g0,p.g1,p.turned],o+NOW*4);
    // How the cloth lies when he sits or stands; one garment passes into the other as the body does.
    const robe=folk.robes[p.look.garment];data[o+68]=restOf(robe,p.act);data[o+69]=restOf(robe,p.was);
    if(sent){table.addUpdateRange(o+68,2);table.addUpdateRange(o+NOW*4,12)}
    table.needsUpdate=true;
  }
  const gazeOf=p=>p.g0+(p.g1-p.g0)*smooth((clock-p.turned)/TURN);
  function setAct(p,act){if(!clips[act]||act===p.act)return;p.was=p.act;p.wasOff=p.off;p.act=act;p.off=roll()*clips[act].seconds*2;p.changed=clock;touch(p)}
  function setGaze(p,g){p.g0=gazeOf(p);p.g1=g;p.turned=clock;touch(p)}
  for(const [i,p] of people.entries()){
    const l=p.look,o=i*WIDE*4;p.slot=i;p.shown=true;p.far=2;p.here=false;
    const suits=(a,k)=>seemly(l,a,i*.37+k*.21,p.things?.[0]);p.act=suits(p.act,0);if(p.pool)p.pool=p.pool.map(suits);
    p.act=p.was=clips[p.act]?p.act:p.pool?.find(a=>clips[a])??'idle';p.off=p.wasOff=roll()*clips[p.act].seconds*2;p.changed=p.turned=-9;p.g0=p.g1=(roll()-.5)*.5;
    p.next=roll()*26;p.glance=roll()*6;p.sit=0;p.walk=p.phase=p.lean=p.twist=p.gaze=p.time=p.wasTime=p.mix=0;p.pitch=(roll()-.6)*.10;p.post={show:true};
    // A slope puts the feet of a sitter lower than his seat.
    if(p.feet){p.planted=true;p.feet=p.feet.map(h=>({ox:0,oy:h,oz:0,lift:0}))}
    data.set([p.x,p.y+(l.shod?.0095:0),p.z,p.yaw,l.tall,l.tall*l.broad,p.pitch,l.skull,0,0,0,0,0,l.stoop,0,0],o);data.set(l.row,o+16);data[o+39]=0;if(l.kin)data.set(l.kin,o+76);if(l.over)data.set(l.over,o+80);data[o+67]=1;data[o+75]=.006;
    if(p.feet)for(let k=0;k<2;k++)data[o+41+4*k]=p.feet[k].oy;
    touch(p);
  }

  const planes=new T.Frustum(),clip=new T.Matrix4(),eye=new T.Vector3(),ball=new T.Sphere(),near=[],stats={near:0,drawn:0,draws:0,triangles:0,shadow:0,here:0};
  let wave=null,later=14,frames=0;const last=new T.Vector3(1e9,0,0),middle=people.reduce((v,p)=>v.add(new T.Vector3(p.x,p.y,p.z)),new T.Vector3()).divideScalar(count),spread=Math.max(...people.map(p=>Math.hypot(p.x-middle.x,p.z-middle.z)));
  let lastHere=-1;
  /** Every frame. Returns the people folk.js is to draw. */
  function update(dt,camera,height,visitor,root,turnout=1){
    clock+=dt;time.value=clock;near.length=0;
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
    planes.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);camera.getWorldPosition(eye);root.worldToLocal(eye);
    // A jump in place or time finds the crowd as it should be; otherwise men come and go out of sight.
    const sudden=eye.distanceTo(last)>18||Math.abs(turnout-lastHere)>.2;last.copy(eye);lastHere=turnout;frames++;
    const focal=height*camera.zoom/(2*Math.tan(T.MathUtils.degToRad(camera.fov)/2));
    for(const l of sets.values())for(const m of l)m.userData.n=0;for(const m of Object.values(shades))m.userData.casters=0;
    stats.drawn=stats.near=stats.here=0;
    if(eye.distanceTo(middle)>spread+FAR&&frames>3){hide();return near}
    // Now and then something is said that runs through the rows.
    if((later-=dt)<0){const c=people[Math.floor(roll()*count)];later=16+22*roll();wave={x:c.x,z:c.z,at:clock,r:7+16*roll(),loud:roll()<.45}}
    for(const p of people){
      const dx=p.x-eye.x,dz=p.z-eye.z,d2=dx*dx+dz*dz;
      const wanted=present(p);
      if(wanted!==p.here&&(sudden||d2>4900))p.here=wanted;
      if(!p.here)continue;stats.here++;
      if(clock>p.next&&!p.still){p.next=clock+11+30*roll();const a=p.pool?.[Math.floor(roll()*p.pool.length)];if(a)setAct(p,a)}
      if(clock>p.glance){p.glance=clock+2.5+7*roll();const u=roll();setGaze(p,p.to!==undefined&&u<.6?p.to:u<.72?(roll()-.5)*.35:(roll()-.5)*1.9)}
      if(wave&&!p.still&&p.waved!==wave.at){const n=Math.hypot(p.x-wave.x,p.z-wave.z);if(n<wave.r&&clock>wave.at+n/9){p.waved=wave.at;if(roll()<(wave.loud?.5:.25)){
        const a=wave.loud&&p.cheer?p.cheer:p.chat;if(a){setAct(p,a);p.next=clock+2.5+4*roll()}setGaze(p,(roll()-.5)*1.6)}}}
      const dy=p.y+1-eye.y,d=Math.max(.2,Math.sqrt(d2+dy*dy)),size=focal/d*p.look.tall;
      const mine=p.near?size<HAND*.94:size<HAND*1.06;p.near=!mine;
      if(!mine){
        const c=clips[p.act],b=clips[p.was];p.time=Math.min(.99995,frame(c,p.off)/c.frames)*c.seconds;p.wasTime=Math.min(.99995,frame(b,p.wasOff)/b.frames)*b.seconds;p.mix=Math.min(1,Math.max(0,1-(clock-p.changed)/CHANGE));
        const vx=visitor.x-p.x,vz=visitor.z-p.z;
        // He notices who comes close.
        if(clock>(p.saw??0)&&vx*vx+vz*vz<14){p.saw=clock+4+6*roll();let a=Math.atan2(vx,vz)-p.yaw;a-=2*Math.PI*Math.round(a/(2*Math.PI));if(Math.abs(a)<1.7&&roll()<.6){setGaze(p,Math.max(-1.2,Math.min(1.2,a)));p.glance=clock+2+3*roll()}}
        const g=gazeOf(p);p.twist=g*BODY;p.gaze=g*(1-BODY);near.push(p);stats.near++;continue;
      }
      if(d<46){const m=shades[p.look.garment];if(m)m.geometry.attributes.slot.array[m.userData.casters++]=p.slot}
      ball.center.set(p.x,p.y+.8,p.z);ball.radius=1.3;if(!planes.intersectsSphere(ball))continue;
      let k=p.far;while(k<3&&size<EDGE[k]*.94)k++;while(k>0&&size>EDGE[k-1]*1.06)k--;p.far=k;stats.drawn++;
      const m=sets.get(p.look.whole)[k];m.geometry.attributes.slot.array[m.userData.n++]=p.slot;
      for(const t of p.things)if(d<t.far){const q=sets.get(t)[0];q.geometry.attributes.slot.array[q.userData.n++]=p.slot}
    }
    if(wave&&clock>wave.at+5)wave=null;
    stats.draws=stats.triangles=stats.shadow=0;
    const seen=new Set();for(const l of sets.values())for(const m of l){if(seen.has(m))continue;seen.add(m);
      // At first one of everything is drawn, so no material is met for the first time later.
      if(frames<4&&!m.userData.n)m.userData.n=1;send(m,m.userData.n);m.geometry.instanceCount=m.userData.n;if(m.userData.n){stats.draws++;stats.triangles+=m.userData.n*(m.geometry.index??m.geometry.attributes.position).count/3}}
    for(const m of Object.values(shades)){send(m,m.userData.casters);stats.shadow+=m.userData.casters*m.geometry.index.count/3}
    return near;
  }
  function hide(){for(const l of sets.values())for(const m of l)m.visible=false;for(const m of Object.values(shades)){m.visible=false;m.userData.casters=0}stats.drawn=stats.draws=stats.triangles=stats.shadow=0}
  function send(m,n){m.visible=n>0;if(!n)return;const a=m.geometry.attributes.slot;a.clearUpdateRanges();a.addUpdateRange(0,n);a.needsUpdate=true}
  /** Bodies for the visitor to walk round. Sitters are narrow: one steps between them. */
  function solid(at){
    const out=[];for(const p of near){const dx=p.x-at.x,dz=p.z-at.z;if(dx*dx+dz*dz<6.3&&Math.abs(p.y-at.y)<3)out.push({kind:'cyl',cx:p.x,cz:p.z,radius:p.sits?.20:.24,minY:p.y,maxY:p.y+(p.sits?.9:1.7*p.look.tall),tag:'person',blocksCamera:false,isPassable:null})}
    return out;
  }
  return {group,people,update,solid,stats,table,get clock(){return clock}};
}
