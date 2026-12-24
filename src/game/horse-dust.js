// The dust his hooves throw up. Outside the walls the roads were beaten earth
// and gravel (docs/ROAD_EVIDENCE.md), dry for most of the year. A hoof that
// lands presses out a low ring of it, one that pushes off throws some behind;
// at a walk hardly any, at a gallop a trail. All puffs are one mesh: each is
// told once where it begins, the rest is worked out while drawing.
import * as T from 'three';
import {WEATHER_UNIFORMS as weather} from '../core/weather_system.js';
import {clamp,mix,smooth} from './hero-gait.js';

const N=128,chance=n=>{const s=Math.sin(n*91.7+4.3)*43758.5453;return s-Math.floor(s)};
/** Dry ground gives dust, stone a little, grass hardly any. */
const loose={stone:.35,gravel:.85,dirt:1,earth:1,sand:.9,stubble:.7,grass:.18};

export class Dust{
  constructor(){
    const g=new T.BufferGeometry(),uv=[],x=[],put=(name,n)=>{const a=new T.BufferAttribute(new Float32Array(N*4*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a};
    for(let i=0;i<N;i++){uv.push(0,0,1,0,1,1,0,1);x.push(4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3)}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(x);
    this.born=put('born',4);this.way=put('way',4);this.kind=put('kind',4);this.born.array.fill(-1e6);this.next=0;this.count=0;this.until=0;this.now=0;this.wet=0;
    const uniforms=this.uniforms={uNow:{value:0},uSunward:{value:new T.Vector3(0,1,0)}};
    const m=new T.MeshStandardMaterial({color:new T.Color(.70,.575,.42),roughness:1,transparent:true,depthWrite:false,side:T.DoubleSide});
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
        attribute vec4 born,way,kind;uniform float uNow;uniform vec3 uSunward;varying vec4 vPuff;varying vec2 vCorner;varying float vGlow;`)
        .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>',`vec3 transformed=born.xyz;vCorner=uv*2.-1.;vPuff=vec4(0.);vGlow=1.;
        {float t=uNow-born.w,age=t/way.w;
          if(age>=0.&&age<1.){
            // The air stops it soon; then it hangs, spreads and drifts.
            vec3 c=born.xyz+way.xyz*(1.-exp(-3.6*t))/3.6+vec3(.11,.045,.06)*t;
            float r=kind.x*(.40+1.7*sqrt(age));vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
            transformed=c+(R*vCorner.x*1.25+U*vCorner.y*.62)*r;vPuff=vec4(kind.y*smoothstep(0.,.05,age)*pow(1.-age,1.5),transformed.y-kind.w,kind.z,r);
            // Seen against a low sun, dust lights up.
            float toSun=max(dot(normalize((modelMatrix*vec4(c,1.)).xyz-cameraPosition),normalize(uSunward)),0.);vGlow=1.05+1.5*toSun*toSun;
          }}`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying vec4 vPuff;varying vec2 vCorner;varying float vGlow;
        float dh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <alphamap_fragment>',`{vec2 q=vCorner*2.1+vPuff.z*vec2(37.,19.);float n=dn(q)*.55+dn(q*2.3+4.)*.30+dn(q*4.9)*.15,d=length(vCorner)+(n-.5)*.85;
          diffuseColor.a*=vPuff.x*smoothstep(1.02,.12,d)*smoothstep(.12,.80,n+.22*(1.-d))*smoothstep(-.02,.13,vPuff.y);if(diffuseColor.a<.003)discard;}`)
        // A cloud of grains, no skin: the sun goes into it from any side, and most of it goes on through.
        .replace('#include <opaque_fragment>',`
          #if NUM_DIR_LIGHTS>0
            outgoingLight=reflectedLight.indirectDiffuse+diffuseColor.rgb*RECIPROCAL_PI*directionalLights[0].color*(.62*vGlow);
          #endif
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>'horse-dust';m.userData.keepShader=true;
    this.mesh=new T.Mesh(g,m);this.mesh.name='horse-dust';this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.userData.castShadow=false;this.mesh.receiveShadow=false;this.mesh.visible=false;this.mesh.renderOrder=4;
  }
  _puff(x,y,z,vx,vy,vz,life,size,much){
    const i=this.next;this.next=(i+1)%N;this.count++;
    for(let k=4*i;k<4*i+4;k++){this.born.setXYZW(k,x,y+size*.22,z,this.now);this.way.setXYZW(k,vx,vy,vz,life);this.kind.setXYZW(k,size,much,chance(this.count*3.3),y)}
    for(const a of [this.born,this.way,this.kind])a.needsUpdate=true;
    this.until=Math.max(this.until,this.now+life);this.mesh.visible=true;
  }
  /**
   * A hoof at x,y,z comes down, or pushes off. s,c: which way he goes. v: how
   * fast, m/s. ground: a name from the city. brake: 0 to 1, he is pulled up.
   */
  kick({x,y,z,s=0,c=1,v=0,ground='dirt',off=false,brake=0}){
    const dry=(loose[ground]??.4)*(1-smooth(this.wet,.05,.35));if(dry<.05||ground==='water')return 0;
    const go=smooth(v,1.4,9.5),n=off?(v>7.5?2:v>4?1:0):v<2.2?(this.count&1?(this.count++,0):1):v<5?1:2;let done=0;
    for(let i=0;i<n+(brake>.4&&!off?1:0);i++){
      const r=k=>chance(this.count*7.1+k)-.5,back=off?-(.10+.16*v*(.6+r(8))):brake>.4?.25*v:-.05*v+.08*v*r(9),side=r(1)*(.5+2.2*go),up=off?.30+.75*go:.10+.30*go;
      this._puff(x-s*.05+r(2)*.06,y,z-c*.05+r(3)*.06,s*back+c*side,up*(1+r(4)*.6),c*back-s*side,mix(.8,3.0,go)*(1+r(5)*.5),mix(.10,.54,go)*(1+r(6)*.9),clamp(dry*mix(.14,.50,go)*(1+brake*.6)*(1+r(7)*.8)));done++;
    }
    return done;
  }
  /** Every frame. sun: towards the sun. */
  step(dt,sun=null){
    this.now+=dt;this.uniforms.uNow.value=this.now;this.wet=Math.max(weather.rainIntensity.value,weather.wetness.value);if(sun)this.uniforms.uSunward.value.copy(sun);
    if(this.mesh.visible&&this.now>this.until)this.mesh.visible=false;
  }
}
