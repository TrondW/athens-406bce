// The WebGL 2 walk uses the same city, world-space camera, streaming bounds,
// weather and collision graph as the node-material renderer.
import * as T from 'three';
import {FloatingOrigin} from '../geo/enu.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../geo/ephemeris.js';
import {loadPhotographicSkyAssets,updateSkyFromSolarAltitude} from './webgpu_sky.js';
import {WEATHER_UNIFORMS as weather} from './weather_system.js';
import {POLYCHROMY_LEVEL} from '../materials/marble.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {createGLFinishes} from '../materials/gl-finish.js';
import {loadIrradiance} from './gl-irradiance.js';
import {createGLOptics} from './gl-optics.js';
import {terrainHorizon} from './gl-horizon.js';
import {castsStreetShadow,createBatchPass,prepareGLBatch,registerDistantGeometry} from './gl-batches.js';
import {distantTalus} from './gl-talus.js';
import {roomVisibility} from './gl-rooms.js';
import {createGLWater} from './gl-water.js';

async function plates(){
  const loader=new T.TextureLoader();
  return Object.fromEntries(await Promise.all(['earth','marble','plaster','stone'].map(async key=>{
    const texture=await loader.loadAsync(new URL('../data/finishes/'+key+'.webp',import.meta.url).href);
    texture.name='Athens · '+key;
    texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping;
    texture.anisotropy=4;
    return [key,texture];
  })));
}

export function landscape(textures,origin,cliff=getPbrSet('marble_cliff_01'),plan=approachTexture()) {
  const m=new T.MeshStandardMaterial({roughness:.91});
  m.name='Attica · limestone, thyme and compacted earth';
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{arGravel:{value:textures.earth},arKarst:{value:textures.stone},arPlan:{value:plan},
      arCliff:{value:cliff.map},arCracks:{value:cliff.armMap},
      arRoot:origin,arWet:weather.wetness,arBounds:{value:new T.Vector3(originX,originZ,planSpan)}});
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D arGravel,arKarst,arPlan,arCliff,arCracks;
      uniform vec3 arRoot,arBounds;
      uniform float arWet;`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 pos=cameraPosition-arRoot-vViewPosition*mat3(viewMatrix);
        vec3 n=normalize(normal*mat3(viewMatrix));
        vec2 p=pos.xz;
        vec3 soil=texture2D(arGravel,p*.58).rgb;
        float sunburn=texture2D(arGravel,p*.0029).g;
        float tuft=texture2D(arKarst,p*.053).g;
        vec2 chart=texture2D(arPlan,(p-arBounds.xy)/arBounds.z).rg;
        // Blend both strikes on a bend. Each uses the same vertical datum
        // and bedding angle, so an oblique wall cannot acquire a UV seam.
        float face=smoothstep(.23,.77,abs(n.x)/(abs(n.x)+abs(n.z)+.0001));
        // Only the broad folds displace the beds. The fine soil grain
        // would shear the exposed faces by metres on a near-vertical cut.
        float fold=textureLod(arKarst,p*.053,5.).g;
        float bed=pos.y+.068*p.x-.029*p.y+1.27*(fold-.3);
        vec2 south=vec2(pos.x,bed)*vec2(.092,.114);
        vec2 east=vec2(-pos.z,bed)*vec2(.092,.114);
        vec3 scan=mix(texture2D(arCliff,south).rgb,texture2D(arCliff,east).rgb,face);
        vec2 mineral=mix(texture2D(arCracks,south).rg,texture2D(arCracks,east).rg,face);
        float mass=texture2D(arKarst,vec2(pos.x+.51*pos.z,bed)*.022).g;
        float trace=texture2D(arKarst,vec2(pos.x-.63*pos.z,bed)*vec2(.114,.29)).g;
        float joint=clamp(1.-mineral.x,0.,1.);
        float brightness=max(.07,textureLod(arCliff,vec2(.5),14.).g);
        vec3 weathered=clamp(scan/brightness,vec3(.16),vec3(1.96));
        vec3 rock=mix(vec3(.227,.172,.124),vec3(.484,.433,.378),smoothstep(.11,.53,mass));
        rock*=mix(vec3(1.),weathered,.72)*(.79+.59*trace)*(1.-.49*joint);
        float town=1.-smoothstep(475.,990.,length(p-vec2(-100,-160)));
        float cliff=smoothstep(.08,.5,1.-n.y);
        // A second, oblique patch breaks up the mirrored metre-scale tile.
        // Broad pockets of ochre and stubble follow the hillside. Keep the
        // dry grass out of worn door paths and the packed civic ground.
        vec2 crossSlope=mat2(.177,.112,-.112,.177)*p;
        float patchTone=texture2D(arGravel,crossSlope).g-.307;
        float chips=texture2D(arKarst,crossSlope*3.71).g-.478;
        float cover=clamp(.72*town+chart.g+.65*chart.r,0.,1.);
        float parched=smoothstep(.195,.515,sunburn+.24*(tuft-.34)+.4*patchTone);
        vec3 grasses=mix(vec3(.114,.125,.055),vec3(.355,.247,.114),parched);
        float scatter=smoothstep(.035,.240,chips+.43*patchTone-.095*cover);
        vec3 land=mix(grasses*(.67+1.12*soil.g),soil,cover);
        land*=1.+.65*patchTone+.22*(tuft-.478);
        land=mix(land,vec3(.493,.419,.336),.43*scatter*(1.-chart.g));
        land=mix(land,rock,cliff);
        // Beyond the cultivated plain, expose limestone ribs above the
        // scrub. The broad stone sample spans a whole spur and stays
        // legible after the metre-scale maps have reached their last mip.
        float basin=smoothstep(1200.,6400.,length(p));
        if(basin>0.){
          vec2 stratum=vec2(p.x+.51*p.y,pos.y*2.6+.18*p.y-.07*p.x);
          float shelf=textureLod(arKarst,stratum*.00148,4.).g;
          float slope=1.-n.y;
          float bare=smoothstep(.035,.24,slope+.72*(shelf-.45)+.07*smoothstep(300.,900.,pos.y));
          vec3 scrub=vec3(.074,.091,.055)*(.48+1.73*sunburn);
          vec3 ridge=mix(scrub,vec3(.36,.31,.252)*(.45+1.25*shelf),bare);
          land=mix(land,ridge,basin);
        }
        diffuseColor.rgb=land*(1.-.41*chart.r)*(1.-arWet*.31);
        roughnessFactor=mix(.92,mix(.70,.96,mineral.g),cliff)-.35*arWet;
        float rockRelief=.024*weathered.g+.078*trace-.083*joint+.21*mass;
        float dirtRelief=.0048*dot(soil,vec3(.28,.62,.1))+.006*patchTone+
          (.0019+.0038*(1.-cover))*scatter;
        float relief=mix(dirtRelief,rockRelief,cliff);
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
        vec3 r=cross(b,normal),t=cross(normal,a);
        float det=dot(a,r);
        normal=normalize(normal-sign(det)*(dFdx(relief)*r+dFdy(relief)*t)/max(abs(det),1e-6));
      }`).replace('#include <fog_fragment>',`
      #if defined(USE_FOG) && defined(FOG_EXP2)
        // Keep the city fog at street distances. Thin the dusty boundary
        // layer up the slopes, integrating an exponential density between
        // the eye and the ridge. Preserve the denser rain and mist response.
        float rangeM=length(vViewPosition);
        float farWeight=smoothstep(700.,2400.,rangeM);
        float heightM=-(vViewPosition*mat3(viewMatrix)).y;
        float climb=max(0.,heightM)/850.;
        float column=climb>.001?(1.-exp(-climb))/climb:1.-.5*climb;
        float optical=fogDensity*mix(vFogDepth,rangeM*column,farWeight);
        float airDepth=optical*optical/(1.+farWeight*1.29*optical);
        gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,exp(-airDepth));
      #else
        #include <fog_fragment>
      #endif`);
  };
  return m;
}

export class AthensGLEngine {
  constructor({width,height,canvas,params=new URLSearchParams(location.search)}){
    this.params=params;this.width=width;this.height=height;
    this.dateSpec={...DEFAULT_DATE_406BCE};this.time=0;this.clock={value:0};this.updates=[];
    this.backendName='WebGL 2';this.floatingOrigin=new FloatingOrigin(512);
    this.scene=new T.Scene();this.worldRoot=new T.Group();this.worldRoot.name='athens-world-root';
    this.origin={value:this.worldRoot.position};
    this.camera=new T.PerspectiveCamera(44,width/height,.12,20000);
    this.camera.position.set(-218,128,38);
    this.scene.fog=new T.FogExp2(0x9ab3c6,.00035);
    this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,alpha:false});
    this.renderer.toneMapping=T.NoToneMapping;this.renderer.outputColorSpace=T.SRGBColorSpace;
    if(!canvas)document.body.appendChild(this.renderer.domElement);
    this.ultra=params.get('quality')==='ultra';
    this.resize(width,height);
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate=false;
    this.sunLight=new T.DirectionalLight();this.sunLight.castShadow=true;
    const shadow=this.sunLight.shadow;
    shadow.mapSize.setScalar(this.ultra?4096:2048);
    shadow.bias=-.000075;shadow.normalBias=.027;shadow.radius=2.1;
    this.hemiLight=new T.HemisphereLight(0x9ec8ff,0xe8b47a,.45);
    this.scene.add(this.camera,this.worldRoot,this.sunLight,this.sunLight.target,this.hemiLight);
    this.lastAnchor=new T.Vector3(1e6,1e6,1e6);this.lastShadow=-1;
    this.cameraTarget=new T.Vector3();this.sunDir=new T.Vector3();
    this.batchPass=createBatchPass(this.sunLight,this.camera);
    this.scene.onBeforeRender=this.batchPass.beforeRender;
    this.scene.onAfterRender=this.batchPass.restore;
    this._prepareVisible=o=>{
      if(!o.isMesh)return;
      this._prepareMesh(o);
      if(o.userData.filteredTrees)this.batchPass.batches.push(o);
      else if(!o.children.length && !o.isSkinnedMesh && !o.isInstancedMesh && !o.morphTargetInfluences
        && (o.name==='Parthenon:timber'||(o.geometry.index?.count??o.geometry.attributes.position?.count)>3000))
        this.batchPass.solids.push(o);
    };
    this.converted=new WeakMap();this.readyMaterials=new WeakSet();this.streetCells=new WeakSet();
    this.setViewMode('lookout');
  }
  async init(){
    const {renderer,scene,camera,sunLight:sun,worldRoot,params}=this;
    const [textures,sky,gi]=await Promise.all([plates(),loadPhotographicSkyAssets(),loadIrradiance(this.origin)]);
    this.textures=textures;this.gi=gi;
    scene.background=sky.bgTexture||new T.Color(0x90bade);
    this._hasPhotographicBg=!!sky.bgTexture;
    scene.environment=sky.hdrTexture;this.sky=sky;
    this.terrain=landscape(textures,this.origin);
    this.finishes=createGLFinishes({textures,wetness:weather.wetness,origin:this.origin,clock:this.clock,
      night:weather.nightFactor,polychromy:POLYCHROMY_LEVEL});
    this.water=createGLWater({renderer,scene,camera,sun,worldRoot});
    const options={enabled:params.get('post')!=='0'};
    for(const k of ['ssao','shafts','bloom','taa','adaptive','distortion'])if(params.get(k)==='0')options[k]=false;
    if(params.get('motion')==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches)options.distortion=0;
    this.post=createGLOptics({renderer,scene,camera,sun,options});
    this.setSolarHour(this.dateSpec.localSolarHour);
    this.stats={bakes:gi.stats,water:this.water.stats,visibility:this.batchPass.stats};
    if(params.get('profile')==='1')this.stats.stages={};
    console.info('[Athens] Three r'+T.REVISION+' • WebGL 2, '+gi.stats.reduce((n,r)=>n+r.probes,0)+' directional probes, '+(this.post.hdr?'FP16':'RGBA8'));
  }
  setSolarHour(hour){
    this.dateSpec.localSolarHour=hour;this.skyState=computeAthensSkyState(this.dateSpec);
    const {dir,altitudeDeg,azimuthDeg}=this.skyState.sun,cal=updateSkyFromSolarAltitude(dir,altitudeDeg);
    const night=cal.nightT>.5;
    this.sunDir.fromArray(night?this.skyState.moon.dir:dir);
    this.sunDir.y=Math.max(this.sunDir.y,.06);this.sunDir.normalize();
    this.sunLight.color.copy(cal.sunColor);
    if(night)this.sunLight.color.setHex(0x8baff3);
    this._baseDaySunIntensity=night?.23:cal.sunIntensity*.62;
    this._baseBgIntensity=cal.backgroundIntensity*1.18;
    this._dayFactor=cal.dayT;this._nightFactor=cal.nightT;
    this.hemiLight.intensity=.15+cal.dayT*.35;
    this.scene.backgroundRotation.y=this.scene.environmentRotation.y=-(azimuthDeg-135)*Math.PI/180;
    this.scene.environmentIntensity=.045+.19*cal.dayT;
    this.scene.fog.color.copy(cal.fogColor);
    this.sunLight.intensity=this._baseDaySunIntensity;
    this.scene.backgroundIntensity=this._baseBgIntensity;
    this._shadowsDirty=true;this.post?.reset();this.water?.reset();
  }
  resize(w,h){
    this.width=w;this.height=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    const limit=this.ultra?8294400:2073600;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,Math.sqrt(limit/(w*h))));
    this.renderer.setSize(w,h,false);this.post?.reset();
  }
  setViewMode(mode){
    // The controller reports its mode on every step. Only a transition
    // changes the projection and invalidates the temporal history.
    if(this.viewMode===mode)return;
    this.viewMode=mode;
    const street=mode==='street',r=street?51:285;
    Object.assign(this.sunLight.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:street?440:1400});
    this.sunLight.shadow.camera.updateProjectionMatrix();
    this.camera.near=street?.12:.45;this.camera.updateProjectionMatrix();
    this._shadowsDirty=true;this.post?.reset();
  }
  onUpdate(fn){this.updates.push(fn)}
  setRooms(entries){
    if(this.params.get('horizon')!=='0'){
      const temple=this.worldRoot.getObjectByName('Parthenon');
      this.batchPass.terrain=roomVisibility(entries,this.worldRoot,this.batchPass.terrain,temple);
    }
  }
  addWorld(obj){
    // Set the defaults before the city streamer indexes its shadow casters.
    obj.traverse(o=>{
      if(!o.isMesh)return;
      const shell=/^neighborhoods:arch\d+-(roof|wall):/.test(o.name);
      const terrain=/^terrain-(core|macro)-/.test(o.name);
      if(!this.batchPass.terrain&&o.name.startsWith('terrain-core-')&&this.params.get('horizon')!=='0'){
        this.batchPass.terrain=terrainHorizon(o.geometry.attributes.position,this.worldRoot);
      }
      // The roads builder disables shadows for flat strips. The dedications,
      // lamps and vessels standing above them still need contact shadows.
      const prop=/^(?:tripods-(?:prize-|choregic-|bronze-brazier|marble-street-benches|overhead-)|athens-street-amphorae|r38:street-agora-amphorae|r46:district-(?:racked-)?amphora|athens-decree-stelai|acropolis:(?:votive-|honorific-|statue-)|acropolis-ded:(?:stepped-base-offerings|offering-table-vessels))/.test(o.name);
      const furniture=castsStreetShadow(o.name);
      if(furniture)this.streetCells.add(o);
      o.castShadow=!terrain&&(shell||prop||furniture||(o.userData.castShadow??!o.material.transparent));
    });
    this.worldRoot.add(obj);return obj;
  }
  async precompileShaders(prepareView){
    // Compile the actual offscreen pipeline. WebGLRenderer.compile() alone
    // misses the depth materials and the formats used in the reflection pass.
    const {camera}=this, saved=camera.quaternion.clone(),angle=camera.fov;
    try{
      camera.fov=92;camera.updateProjectionMatrix();
      for(let i=0;i<4;i++){
        camera.quaternion.copy(saved);
        camera.rotateOnWorldAxis(T.Object3D.DEFAULT_UP,i*Math.PI/2);
        camera.updateMatrixWorld();prepareView?.();
        this.renderFrame(0);
        await new Promise(done=>requestAnimationFrame(done));
      }
    }finally{
      camera.fov=angle;camera.quaternion.copy(saved);camera.updateProjectionMatrix();
      camera.updateMatrixWorld();prepareView?.();
      this._shadowsDirty=true;this.post.reset();this.water.reset();
    }
  }
  _prepareMesh(o){
    if(!o.isMesh||o.material===this.converted.get(o))return;
    let context='';
    for(let q=o.parent;q;q=q.parent)context=(q.name||'')+'/'+context;
    if(!this.water.register(o,context)){
      const terrain=o.name.startsWith('terrain-core-')||o.name.startsWith('terrain-macro-');
      const outcrop=o.name==='acropolis-south-cliff-terraced-sculpt';
      const target=source=>{
        const m=terrain||outcrop?this.terrain:this.finishes.convert(source,o,context);
        if(!this.readyMaterials.has(m)){
          if(this.params.get('gi')!=='0')this.gi.attach(m);
          this.readyMaterials.add(m);
        }
        return m;
      };
      o.material=Array.isArray(o.material)?o.material.map(target):target(o.material);
      // GLB furniture can arrive after addWorld and streamer indexing.
      // Never override a streamer's distance decision for an indexed cell.
      o.castShadow=!terrain&&!o.material.transparent&&(o.castShadow||
        (castsStreetShadow(o.name)&&!this.streetCells.has(o)));
      o.receiveShadow=o.userData.receiveShadow??!o.name.startsWith('terrain-macro-');
    }
    if(o.name==='acropolis:photogrammetry-coast_land_rocks_02-talus'&&this.params.get('talus')!=='0'){
      distantTalus(o).then(tier=>{
        if(tier)registerDistantGeometry(o,tier.geometry,tier.settings);
      }).catch(error=>console.warn('Using full limestone scan',error));
    }
    prepareGLBatch(o);
    this.converted.set(o,o.material);
  }
  _updateShadow(){
    const street=this.viewMode==='street',dist=street?202:680;
    const p=this.cameraTarget.copy(this.camera.position);
    // A snapped, camera-relative near map keeps filtered shadow edges still.
    const distance=p.distanceToSquared(this.lastAnchor);
    if(distance>(street?16:512)||this._shadowsDirty){
      const u=this.sunLight.shadow.camera.right*2/this.sunLight.shadow.mapSize.x;
      p.multiplyScalar(1/u).round().multiplyScalar(u);this.lastAnchor.copy(p);
      this.sunLight.position.copy(p).addScaledVector(this.sunDir,dist);
      this.sunLight.target.position.copy(p);
      this._shadowsDirty=true;
    }
    // Static sunlight is cached in world space. Rebuild on projection and
    // solar changes, or when moving subjects need a new silhouette.
    const cadence=this.cityStats?.people ? .08 : (street ? .25 : .75);
    if(this._shadowsDirty||this.time-this.lastShadow>cadence){
      this.renderer.shadowMap.needsUpdate=true;this.lastShadow=this.time;this._shadowsDirty=false;
    }
  }
  renderFrame(dt=0,controls=null){
    const stages=this.stats?.stages;
    const start=stages?performance.now():0;
    this.time+=dt;this.clock.value=this.time;
    if(this.floatingOrigin.update(this.camera,this.worldRoot,controls)){
      this._shadowsDirty=true;this.post.reset();this.water.reset();
    }
    for(const f of this.updates)f(this.time,dt);
    const rain=weather.rainIntensity.value;
    this.sunLight.intensity=this._baseDaySunIntensity*(1-.56*rain);
    this.scene.backgroundIntensity=this._baseBgIntensity*(1-.48*rain);
    this.scene.fog.density=.00036+weather.mistBoost.value*.0011+rain*.00038;
    this.gi.uniforms.agDay.value=(.06+this._dayFactor*.77)*(1-.42*rain);
    const prepare=stages?performance.now():0;
    this.batchPass.batches.length=this.batchPass.solids.length=0;
    this.scene.traverseVisible(this._prepareVisible);
    this._updateShadow();this.camera.updateMatrixWorld();
    this.batchPass.projection.copy(this.camera.projectionMatrix);
    try{
      const reflect=stages?performance.now():0;
      this.water.update(dt);
      const draw=stages?performance.now():0;
      this.post.render(dt,stages);
      if(stages){
        stages.update=prepare-start;
        stages.prepare=reflect-prepare;
        stages.water=draw-reflect;
        stages.draw=performance.now()-draw;
        stages.shadow=this.lastShadow===this.time;
      }
    }finally{
      this.batchPass.restore();
    }
  }
  dispose(){
    this.post.dispose();this.water.dispose();this.gi.dispose();this.finishes.dispose();
    for(const texture of Object.values(this.textures))texture.dispose();
    this.sky.bgTexture?.dispose();this.sky.hdrTexture?.dispose();this.terrain.dispose();
    this.sunLight.shadow.dispose();this.renderer.dispose();
  }
}
