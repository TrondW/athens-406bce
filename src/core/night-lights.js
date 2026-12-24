// Every fire that burns at night: the braziers, altars and gate torches that
// already stand in the city, and small clay lamps set on some house sills.
// Athens had no public street lighting. People carried lamps and torches
// (Aristophanes, Wasps 219-262, the jurors' boys with their lychnoi), and
// clay lamps are among the commonest finds in the Agora wells (Howland,
// Agora IV, 1958). A lamp left on the sill for a late guest is conjectural.
//
// The light itself is added after the city is drawn (gl-optics), so a street
// of twenty lamps costs no more in the city's materials than none.
import * as T from 'three';
import {quads} from './uniform-memory.js';
import {FIRES,eachFire,isFire,lampNight} from '../materials/fire-kit.js';
import {brazierFinish} from '../materials/gl-brazier.js';
import {finishOf} from '../materials/finish.js';
import {within} from './roles.js';
import {buildWatchFires} from '../world/watch-fires.js';

export const LAMPS=24;
const reach=96,windowReach=46,cell=48;
// Read by the atmosphere and resolve passes. A count of zero skips the work.
export const lampUniforms={lampCount:{value:0},lampMix:{value:0},lampAt:quads(LAMPS),
  lampFace:quads(LAMPS),lampHue:{value:new T.Color(1.35,.635,.21)},lampShade:{value:new T.Color(1,1,1)},lampTurn:{value:0}};
const hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)};

// Several hearths may share one merged mesh. Find each heap of coals.
function emberHeaps(position){
  const heaps=[],v=new T.Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    const h=heaps.find(h=>h.distanceToSquared(v)<1.4);
    if(!h){if(heaps.length>200)break;heaps.push(v.clone())}
    else if(v.y>h.y)h.y=v.y;
  }
  return heaps;
}

// World positions of all flames the city has already modelled.
export function modelledFires(root){const g=findFires(root);let r;while(!(r=g.next()).done);return r.value}
// The same a little at a time. With rooms, also the fires that are no light of
// the street, such as those inside the temples; nothing under `skip` counts.
export function* findFires(root,{rooms=false,skip=[]}={}){
  const found=[],m=new T.Matrix4(),p=new T.Vector3(),inverse=root.matrixWorld.clone().invert();
  const add=(x,y,z,power,basket=false)=>{
    if(![x,y,z].every(Number.isFinite))return;
    // Coals and the flame over them are one fire.
    const same=found.find(f=>Math.hypot(f.x-x,f.z-z)<.9&&Math.abs(f.y-y)<1.6);
    if(same)same.power=Math.max(same.power,power);else found.push({x,y,z,power,own:true,basket});
  };
  root.updateMatrixWorld();
  const seen=[];root.traverse(o=>{if(o.isMesh||isFire(o))seen.push(o)});
  for(const [n,o] of seen.entries()){
    if(n%40===39){yield;inverse.copy(root.matrixWorld).invert()}   // the world may have been moved meanwhile
    // Fires of the kit say themselves what they are and how large. One in a basket throws the shade of its bowl.
    if(isFire(o)){
      const basket=within(o,'look','fireBasket');
      if(!rooms&&(within(o,'fires','apart')||o.userData.indoors))continue;
      let q=o;while(q&&!skip.includes(q))q=q.parent;
      if(!q)eachFire(o,(kind,foot,h,bowl)=>{const k=FIRES[kind],size=kind==='wick'?1:Math.sqrt(bowl/.3);if(k.power)add(foot.x,foot.y+h*.45,foot.z,T.MathUtils.clamp(k.power*size,.3,2.6)*(basket?.92:1),basket)},inverse);
      continue;
    }
    // The flame chart is normally laid when a brazier first comes into view.
    if(o.isMesh&&o.material?.name&&!o.geometry.attributes.fireSeat)brazierFinish(o.material,o);
    const seat=o.geometry?.attributes?.fireSeat;
    const fuel=o.isMesh&&!seat&&o.material?finishOf(o.material,o):null,embers=fuel?.kind==='ember';
    if(!seat&&!embers)continue;
    // Fires on carts and ships move with their owners. Leave them out.
    // Rooms have their own lamps.
    if(!rooms&&within(o,'fires','apart'))continue;
    let q=o;while(q&&!skip.includes(q))q=q.parent;
    if(q)continue;
    const heaps=embers?emberHeaps(o.geometry.attributes.position):null;
    const copies=o.isInstancedMesh?o.count:1;
    for(let i=0;i<copies;i++){
      m.multiplyMatrices(inverse,o.matrixWorld);
      if(o.isInstancedMesh){const own=new T.Matrix4();o.getMatrixAt(i,own);m.multiply(own)}
      if(heaps){for(const h of heaps){p.copy(h).applyMatrix4(m);add(p.x,p.y+.12,p.z,1.1)}continue}
      const local=new Set();
      for(let v=0;v<seat.count;v++){
        if(seat.getW(v)<=0)continue;
        const key=[seat.getX(v),seat.getY(v),seat.getZ(v)].map(n=>n.toFixed(1)).join();
        if(local.has(key))continue;local.add(key);
        const h=seat.getW(v);
        p.set(seat.getX(v),seat.getY(v)+h*.45,seat.getZ(v)).applyMatrix4(m);
        add(p.x,p.y,p.z,T.MathUtils.clamp(h*1.9,.5,2.4));
      }
    }
  }
  return found;
}

// Street doors recorded while the houses were built.
export function doorSills(root){
  const sills=[];
  root.traverse(o=>{if(o.userData.sills)sills.push(...o.userData.sills)});
  return sills;
}

// More than half of the street doors keep a lamp. The same doors every night.
export function sillLamps(sills=[]){
  return sills.filter(([x,,z])=>hash(x,z)<.6).map(([x,y,z,turn])=>{
    const side=hash(z,x)<.5?-1:1,s=Math.sin(turn),c=Math.cos(turn);
    // On the landing before the leaf, close to one jamb. The recorded point
    // lies in the wall face, and landings run level for .3 m in front of it.
    const bx=x+side*.60*c+.17*s,bz=z-side*.60*s+.17*c;
    return {x:bx+.096*s,y:y+.365,z:bz+.096*c,bx,bz,power:.62,nx:s,nz:c,foot:y,turn};
  });
}

// House windows whose glow is lit at night. The high part of U numbers each
// window, and the finish shader lights those whose phase passes .65.
export function litWindows(root){
  const found=[],m=new T.Matrix4(),own=new T.Matrix4(),p=new T.Vector3(),inverse=root.matrixWorld.clone().invert();
  root.traverse(o=>{
    if(!o.isMesh||!o.material||finishOf(o.material,o).kind!=='recess')return;
    const {position,uv,normal}=o.geometry.attributes;
    if(!position||!uv||!normal)return;
    // Numbers repeat from house to house in the merged city, so a pane is a
    // run of vertices with one number that also stand close together.
    const panes=[];let q=null,last=-1;
    for(let v=0;v<uv.count;v++){
      const n=Math.floor(uv.getX(v)*.5);
      if(n<=0||(n*.618034)%1<.65)continue;
      p.fromBufferAttribute(position,v);
      if(!q||q.id!==n||last!==v-1||q.first.distanceToSquared(p)>9)panes.push(q={id:n,first:p.clone(),n:0,at:new T.Vector3(),out:new T.Vector3()});
      last=v;q.n++;q.at.add(p);q.out.add(p.fromBufferAttribute(normal,v));
    }
    const copies=o.isInstancedMesh?o.count:1;
    for(const {n,at,out} of panes)for(let i=0;i<copies;i++){
      m.multiplyMatrices(inverse,o.matrixWorld);
      if(o.isInstancedMesh){o.getMatrixAt(i,own);m.multiply(own)}
      const a=at.clone().divideScalar(n).applyMatrix4(m),f=out.clone().transformDirection(m);
      const flat=Math.hypot(f.x,f.z);
      if(flat<.5||!Number.isFinite(a.x+a.y+a.z))continue;
      const nx=f.x/flat,nz=f.z/flat;
      found.push({x:a.x+nx*.30,y:a.y,z:a.z+nz*.30,power:.55,nx,nz,window:true});
    }
  });
  return found;
}

function lampModel(){
  // A plain clay stand and an open Attic lamp with one nozzle.
  const v=(x,y)=>new T.Vector2(x,y);
  const stand=new T.LatheGeometry([v(0,0),v(.085,0),v(.09,.018),v(.045,.04),v(.026,.09),v(.022,.20),v(.030,.245),v(.062,.268),v(.062,.282),v(0,.282)],14);
  const lamp=new T.LatheGeometry([v(0,.282),v(.036,.284),v(.056,.306),v(.054,.332),v(.040,.342),v(.032,.338),v(.026,.324),v(0,.320)],14);
  const nozzle=new T.CylinderGeometry(.012,.017,.055,7).rotateX(1.25).translate(0,.332,.070);
  const parts=[stand,lamp,nozzle].map(g=>g.toNonIndexed());
  const out=new T.BufferGeometry();
  for(const key of ['position','normal']){
    const n=parts.reduce((s,g)=>s+g.attributes[key].array.length,0),a=new Float32Array(n);let k=0;
    for(const g of parts){a.set(g.attributes[key].array,k);k+=g.attributes[key].array.length}
    out.setAttribute(key,new T.BufferAttribute(a,3));
  }
  for(const g of [stand,lamp,nozzle,...parts])g.dispose();
  return out;
}

// `ground` comes from the caller: the height field reads the city plan, whose
// lamps read this file.
export function createNightLights({root,sills=[],ground=()=>0}){
  const uniforms=lampUniforms;
  const group=new T.Group();group.name='athens-night-lamps';group.visible=false;root.add(group);
  const clay=new T.MeshStandardMaterial({color:0x9a4a2a,roughness:.72});clay.name='Attic lamp clay';clay.userData.keepShader=true;
  const model=lampModel(),near=72,bodies=new T.InstancedMesh(model,clay,near);
  bodies.name='athens-night-lamps:clay';bodies.frustumCulled=false;bodies.castShadow=false;bodies.userData.castShadow=false;group.add(bodies);
  const watch=buildWatchFires(ground);group.add(watch.group);
  const grid=new Map(),matrix=new T.Matrix4(),view=new T.Vector3(),anchor=new T.Vector3(1e9,0,0);
  let sources=null,flames=null,close=[],homes=[];const cold=[];
  // A fire that has not been lit yet, {x,z,r}: no light near by and no spark from far off.
  function chill(){
    let i=0;for(const s of sources??[]){if(s.window)continue;const out=!!s.own&&cold.some(c=>Math.hypot(s.x-c.x,s.z-c.z)<c.r);
      if(out!==!!s.out){s.out=out;const a=flames.geometry.attributes.position;a.setY(i,out?-1e5:s.y);a.needsUpdate=true}i++}
  }
  const flameUniforms={time:{value:0},night:{value:0},tall:{value:1}};
  function gather(){
    // Houses one can walk through name the lamps of the rooms in view.
    root.traverse(o=>{if(o.userData.stream?.lamps)homes.push(o.userData.stream)});
    sources=[...modelledFires(root),...watch.sources,...sillLamps(sills),...litWindows(root)];
    for(const s of sources){const k=Math.floor(s.x/cell)+','+Math.floor(s.z/cell);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s)}
    // The windows already glow by themselves.
    const flaming=sources.filter(s=>!s.window);
    const g=new T.BufferGeometry(),n=flaming.length,at=new Float32Array(3*n),kind=new Float32Array(2*n),face=new Float32Array(2*n);
    flaming.forEach((s,i)=>{at.set([s.x,s.y,s.z],3*i);kind.set([s.power,s.own?1:0],2*i);face.set([s.nx??0,s.nz??0],2*i)});
    g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('kind',new T.BufferAttribute(kind,2));g.setAttribute('face',new T.BufferAttribute(face,2));
    // One point per fire. Near by it is the lamp's flame, and from the
    // Acropolis the whole town's lamps are still a pixel or two each.
    const material=new T.ShaderMaterial({name:'Attic lamp flames',transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,uniforms:flameUniforms,
      vertexShader:/* glsl */`
        attribute vec2 kind,face;uniform float time,night,tall;varying vec3 glow;varying float shape,sway;
        void main(){
          vec4 at=modelViewMatrix*vec4(position,1.);
          // Far off, a point stands for the lit wall and window over the door.
          at=modelViewMatrix*vec4(position+vec3(face.x*.6,2.2-2.2*step(.5,kind.y),face.y*.6)*smoothstep(80.,240.,-at.z),1.);
          float d=-at.z,seed=dot(position.xz,vec2(3.71,1.93));
          float flick=1.+.11*sin(time*9.1+seed)+.07*sin(time*17.3+2.*seed);
          sway=.10*sin(time*3.7+seed)+.05*sin(time*8.9-seed);
          // Modelled fires have their own flames until the streamer drops them.
          float far=smoothstep(45.,80.,d);
          float size=(kind.y>.5?.9:.048)*tall/max(.3,d);
          gl_Position=projectionMatrix*at;
          gl_PointSize=clamp(size,3.3,220.);
          shape=smoothstep(4.,10.,size)*(1.-kind.y);
          float coverage=min(1.,size*size/4.8);
          float air=exp(-d*.00042);
          glow=vec3(1.,.42,.10)*flick*night*air*(kind.y>.5?far*mix(3.,1.4,smoothstep(300.,2500.,d)):mix(max(coverage,.55+.4*exp(-d/260.))*5.6,5.2,shape));
          if(night<=.01||dot(glow,vec3(1.))<.01)gl_Position=vec4(2.,2.,2.,1.);
        }`,
      fragmentShader:/* glsl */`
        varying vec3 glow;varying float shape,sway;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;float r=length(p);
          float dotted=exp(-3.*r*r)*(1.-smoothstep(.7,1.,r));
          // A leaf-shaped oil flame, blue-dark at the wick and white inside.
          float h=.5-.5*p.y;float wide=.30*pow(max(0.,1.-h),.62)*smoothstep(-.02,.20,h);
          float x=abs(p.x-sway*h*h)/max(.001,wide);
          float leaf=(1.-smoothstep(.55,1.,x))*step(.0,h);
          vec3 c=mix(glow*dotted,glow*(leaf*mix(.45,1.25,smoothstep(.05,.45,h))+.10*dotted)+vec3(.5,.35,.2)*glow.r*leaf*(1.-smoothstep(.0,.5,x)),shape);
          gl_FragColor=vec4(c,1.);
        }`});
    flames=new T.Points(g,material);flames.name='athens-night-lamps:flames';flames.frustumCulled=false;flames.renderOrder=9000;flames.raycast=()=>{};group.add(flames);if(cold.length)chill();
  }
  return {
    // guests: fires of one night, {x,y,z,power}, put here and taken away by whoever lit them.
    /** While true the flames are drawn unseen: behind the title, so that the first dusk compiles nothing. */
    warming:false,
    uniforms,group,guests:[],get sources(){return sources},
    quench(x,z,r,on){const i=cold.findIndex(c=>c.x===x&&c.z===z);if(i>=0)cold.splice(i,1);if(on)cold.push({x,z,r});chill()},
    // night 0..1, shade: the ambient light the city was drawn with.
    update(camera,time,night,shade,height,inside=false){
      lampNight.value=night;uniforms.lampCount.value=0;uniforms.lampMix.value=night>.12&&!inside?1:0;
      group.visible=night>.01||this.warming;
      if(!group.visible)return;
      if(!sources)gather();
      flameUniforms.time.value=time;flameUniforms.night.value=night;
      flameUniforms.tall.value=height*camera.projectionMatrix.elements[5]*.5*1.6;
      const o=root.position,cx=camera.position.x-o.x,cy=camera.position.y-o.y,cz=camera.position.z-o.z;
      // Gather a neighbourhood every few metres, then rank it each frame.
      // Rooms have their own lamps, and these know nothing of walls.
      if(inside)return;
      if(Math.hypot(cx-anchor.x,cz-anchor.z)>5){
        anchor.set(cx,cy,cz);close=[];
        const r=Math.ceil((reach+6)/cell),gx=Math.floor(cx/cell),gz=Math.floor(cz/cell);
        for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const s of grid.get((gx+i)+','+(gz+j))??[])
          if(Math.hypot(s.x-cx,s.z-cz)<(s.window?windowReach:reach)+6)close.push(s);
        close.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));
        let k=0;
        for(const s of close){if(s.own||s.window||s.stand)continue;if(k>=near)break;
          bodies.setMatrixAt(k++,matrix.makeRotationY(s.turn).setPosition(s.bx,s.foot,s.bz))}
        bodies.count=k;bodies.instanceMatrix.needsUpdate=true;
      }
      const ranked=[];let home=null;
      for(const h of homes)home??=h.lamps(cx,cz);
      const rank=(s,far,k)=>{
        if(s.out)return;
        const d=Math.hypot(s.x-cx,s.y-cy,s.z-cz);
        if(d>far)return;
        view.set(s.x+o.x,s.y+o.y,s.z+o.z).applyMatrix4(camera.matrixWorldInverse);
        // Behind the eye a lamp matters only while its pool reaches forward.
        if(view.z>9)return;
        ranked.push([d/Math.sqrt(s.power)*(view.z>0?1.4:1),s,view.clone(),d/far,k]);
      };
      // Past the door the lamps of the house take over from those of the street.
      const out=1-(home?.k??0);
      if(out>0)for(const s of close)rank(s,s.window?windowReach:reach,out);
      if(home)for(const s of home.list)rank(s,reach,home.k);
      for(const s of this.guests)rank(s,reach,1);
      ranked.sort((a,b)=>a[0]-b[0]);
      const limit=ranked[LAMPS]?.[0]??Infinity,n=Math.min(LAMPS,ranked.length);
      for(let i=0;i<n;i++){
        const [place,s,at,d,k]=ranked[i],seed=s.x*3.7+s.z*1.9;
        const flick=1+.07*Math.sin(time*8.7+seed)+.05*Math.sin(time*15.1+2*seed);
        // Fade the last places out, so no pool of light ever switches off.
        const fade=(1-T.MathUtils.smoothstep(place,limit*.78,limit*.99))*(1-T.MathUtils.smoothstep(d,.7,1));
        uniforms.lampAt.list[i].set(at.x,at.y,at.z,s.power*k*flick*fade*Math.max(0,(night-.12)/.88));
        // An open fire in a basket: which way is up tells the shader where its bowl throws a shade.
        if(s.basket){view.set(0,1,0).transformDirection(camera.matrixWorldInverse);uniforms.lampFace.list[i].set(view.x,view.y,view.z,-1)}
        else if(s.own||s.nx===undefined)uniforms.lampFace.list[i].set(0,0,0,1);
        else{view.set(s.nx,0,s.nz).transformDirection(camera.matrixWorldInverse);uniforms.lampFace.list[i].set(view.x,view.y,view.z,s.deep??.48)}
      }
      uniforms.lampCount.value=n;uniforms.lampTurn.value=(uniforms.lampTurn.value+.61803398875)%1;
      uniforms.lampShade.value.copy(shade);
    },
    dispose(){group.removeFromParent();model.dispose();clay.dispose();flames?.geometry.dispose();flames?.material.dispose()},
  };
}

export const lampsGLSL=/* glsl */`
  uniform int lampCount;
  uniform vec4 lampAt[${LAMPS}],lampFace[${LAMPS}];
  uniform float lampTurn;
  // Whoever stands near an open fire throws a shadow away from it: eight looks into the picture's depth along the way
  // to the flame, close together at the foot of the shadow and wider further out. Needs viewAt of the optics.
  float lampHidden(vec3 p,vec3 n,vec3 ray,float run,float grain){
    vec2 scale=.5/vec2(invProjection[0][0],invProjection[1][1]);
    float bias=.035-p.z*pixel.y*2.*invProjection[1][1],hit=0.;
    for(int i=0;i<8;i++){
      float f=(float(i)+grain)*.125,t=.05+run*f*(.30+.70*f);
      vec3 s=p+n*bias+ray*t;
      if(s.z>-.2)break;
      vec2 q=.5+s.xy/(-s.z)*scale;
      if(any(greaterThan(abs(q-.5),.5-.5*pixel)))break;
      float gap=viewAt((floor(q/pixel)+.5)*pixel).z-s.z;
      hit=max(hit,smoothstep(bias,2.*bias,gap)*(1.-smoothstep(.34,.62,gap)));
    }
    return hit;
  }
  // Warm light on a surface, and the glow of the smoky air in front of it.
  vec2 lampField(vec3 p,vec3 n){
    float lit=0.,air=0.,far=length(p);
    vec3 ray=p/max(.001,far);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+lampTurn);
    int marched=0;
    for(int i=0;i<lampCount;i++){
      vec3 to=lampAt[i].xyz-p;float d2=dot(to,to),power=lampAt[i].w;
      if(d2<340.){
        float inverse=inversesqrt(max(d2,.0001)),window=max(0.,1.-d2/340.);
        // A lamp on a sill lights the street, not the rooms behind it.
        float k=lampFace[i].w,face,soft=.22;
        if(k<0.){
          // The flame is as wide as the basket and taller, so near it the light is soft. Under the bowl the
          // coals and the plate hide it: a dark core, and a wide edge lit by the tip of the flame alone.
          float down=dot(to,lampFace[i].xyz),side=sqrt(max(d2-down*down,0.));
          soft=1.;
          face=down>.2?mix(.10,1.,smoothstep(.12,.95,side/down)):1.;
          if(marched<3&&p.z>-48.&&d2>.5){
            marched++;
            face*=1.-.86*lampHidden(p,n,to*inverse,min(d2*inverse-.45,5.),grain)*(1.-smoothstep(30.,48.,-p.z));
          }
        }else face=smoothstep(-k,.14-k,dot(-to,lampFace[i].xyz)+step(.5,k));
        lit+=power*face*window*window*(.10+.90*max(0.,dot(n,to)*inverse))/(d2+soft);
      }
      float along=dot(lampAt[i].xyz,ray),h=sqrt(max(.012,dot(lampAt[i].xyz,lampAt[i].xyz)-along*along));
      air+=power*(atan((far-along)/h)+atan(along/h))/h*exp(-.24*h);
    }
    return vec2(lit,air);
  }
`;
