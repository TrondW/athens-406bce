// Grain that runs from the winnower's basket, and the chaff the wind takes out
// of it (Iliad 5.499-502, 13.588-590; Xenophon, Oikonomikos 18.6-8). One draw,
// moved in the shader, and only while somebody near at hand tips a basket.
import * as T from 'three';
import {RNG} from '../core/rng.js';

const N=2600,LYING=420;
export function fallingGrain(){
  const rng=new RNG('winnower/grain'),q=new T.InstancedBufferGeometry(),b=new T.TetrahedronGeometry(1.3,0);
  q.setAttribute('position',b.attributes.position);q.setAttribute('normal',b.attributes.normal);
  // seed: when in the pour, where along the rim, how far it is blown. kind: 0 grain, 1 chaff, 2 lies on the floor.
  const seed=new Float32Array(4*N),kind=new Float32Array(N);
  for(let i=0;i<N;i++){kind[i]=i<LYING?2:i%7===0?1:0;seed.set([rng.random(),rng.range(-1,1),rng.random(),rng.random()],4*i)}
  q.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));q.setAttribute('kind',new T.InstancedBufferAttribute(kind,1));q.instanceCount=N;q.boundingSphere=new T.Sphere(new T.Vector3(),1e5);
  const pour={value:0},clock={value:0},m=new T.MeshStandardMaterial({color:0xffffff,roughness:.8});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{pour,clock});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 seed;attribute float kind;uniform float pour,clock;varying vec3 vGrain;`)
      // So small a thing is lit as one of many, not by its own facets.
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(vec3(.5*seed.y,1.,.5*(seed.w-.5)));')
      .replace('#include <begin_vertex>',`vec3 transformed;{
        float chaff=step(.5,kind)*step(kind,1.5),life=mix(.45,2.3,chaff),age=fract(clock/life+seed.x)*life;
        // The basket is over from a third to two thirds of the movement of six seconds.
        float born=pour-age/6.,on=smoothstep(.30,.36,born)*(1.-smoothstep(.60,.72,born));on*=step(seed.z,on);
        vec3 p=vec3(seed.y*mix(.12,.16,chaff)*(.6+.4*seed.w),.93+.03*seed.w,.60);
        if(chaff>.5){p.y=max(.012,p.y-.10*age-.62*age*age/(1.+age));p.z+=.25*age+.42*age*age*(.5+seed.w);p.x+=.10*sin(age*5.+seed.x*40.)*age;}
        else{p.y-=.35*age+4.4*age*age;p.z+=(.30+.16*seed.w)*age;p.x*=1.+.5*age;}
        if(kind>1.5){float a=seed.x*6.283,r=.36*seed.z;p=vec3(cos(a)*r,.006,.78+sin(a)*r*.8);on=1.;}
        // Falling grain is drawn long, as the eye sees it.
        vec3 size=chaff>.5?vec3(.0110,.0016,.0055):kind>1.5?vec3(.0060,.0034,.0040):vec3(.0036,.0075+.040*age,.0036);
        float t=seed.w*6.283+age*(chaff>.5?6.:0.);vec3 v=position*size;v=chaff>.5?vec3(v.x,v.y*cos(t)-v.z*sin(t),v.y*sin(t)+v.z*cos(t)):vec3(v.x*cos(t)-v.z*sin(t),v.y,v.x*sin(t)+v.z*cos(t));
        transformed=p+v*on;vGrain=chaff>.5?vec3(.74,.62,.38):mix(vec3(.60,.36,.10),vec3(.95,.70,.30),seed.w);}`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vGrain;').replace('#include <color_fragment>','diffuseColor.rgb=vGrain;');
  };
  m.customProgramCacheKey=()=>'falling-grain';m.userData.keepShader=true;
  const mesh=new T.Mesh(q,m);mesh.name='folk:falling-grain';mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=mesh.userData.castShadow=false;mesh.receiveShadow=true;
  return {mesh,
    /** p: who tips, or none; u: how far he is in the movement, 0 to 1. */
    show(p,dt){
      mesh.visible=Boolean(p);if(!p)return;
      clock.value=(clock.value+dt)%1000;pour.value=(p.time/6)%1;
      mesh.position.set(p.x,p.y,p.z);mesh.rotation.y=p.yaw;mesh.scale.setScalar(p.look.tall);
    }};
}
