// What a man does to flat water: rings where a hand or a foot goes in, a
// trail of broken water behind him, a little spray, and drops from wet wool
// afterwards. All rings are one mesh: each is told once where it begins, the
// rest is worked out while drawing. The spray is the horse's dust in white
// (horse-dust.js). The sea itself (core/gl-water-finish.js) stays as it is.
import * as T from 'three';
import {Dust} from './horse-dust.js';
import {declareFinish} from '../materials/finish.js';
import {clamp,mix,smooth} from './hero-gait.js';

const _tip=new T.Vector3();
const N=96,chance=n=>{const s=Math.sin(n*91.7+4.3)*43758.5453;return s-Math.floor(s)};
export class Ripples{
  constructor(hero){
    this.hero=hero;const g=new T.BufferGeometry(),corner=[],index=[],put=(name,n)=>{const a=new T.BufferAttribute(new Float32Array(N*4*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a};
    for(let i=0;i<N;i++){corner.push(0,0,1,0,1,1,0,1);index.push(4*i,4*i+2,4*i+1,4*i,4*i+3,4*i+2)}
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*12),3));g.setAttribute('uv',new T.Float32BufferAttribute(corner,2));g.setIndex(index);
    this.born=put('born',4);this.kind=put('kind',4);this.born.array.fill(-1e6);this.next=0;this.count=0;this.now=0;this.until=0;this.last=0;this.shed=0;
    const time=this.time={value:0},m=new T.MeshStandardMaterial({name:'hero-ripples',color:0xffffff,roughness:.75,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
    declareFinish(m,{kind:'plain'});m.userData.keepShader=true;m.customProgramCacheKey=()=>'hero-ripples';
    m.onBeforeCompile=s=>{
      s.uniforms.uNow=time;
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
        attribute vec4 born,kind;uniform float uNow;varying vec2 vAt;varying vec4 vRing;`)
        .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
        .replace('#include <begin_vertex>',`vec3 transformed=vec3(born.x,0.,born.y);vAt=vec2(0.);vRing=vec4(0.);
        {float t=uNow-born.z,age=t/born.w;
          if(age>=0.&&age<1.){
            // A ring runs out at the speed of short waves and gets lower; broken water only spreads.
            float r=kind.x+kind.y*t+.10;vAt=(uv*2.-1.)*r;transformed=vec3(born.x+vAt.x,.012,born.y+vAt.y);
            vRing=vec4(r-.10,kind.z*pow(1.-age,1.4)*smoothstep(0.,.08,age),kind.w,age);
          }}`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
        varying vec2 vAt;varying vec4 vRing;
        float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}`)
        .replace('#include <alphamap_fragment>',`{float d=length(vAt),s=vRing.z,k;
          if(s>=0.){ // a crest, the trough behind it, a lower crest
            float w=mix(.045,.085,vRing.w),wob=.03*(rn(vAt*3.1+s*9.)-.5),e=(d+wob-vRing.x)/w;
            k=exp(-e*e)-.75*exp(-(e+1.9)*(e+1.9))+.45*exp(-(e+3.7)*(e+3.7));
            diffuseColor.rgb=k>0.?vec3(.62,.72,.72):vec3(.010,.040,.050);k=abs(k);
          }else{ // broken water
            vec2 q=vAt*9.+s*37.;float n=rn(q)*.6+rn(q*2.3+3.)*.4;k=smoothstep(1.,.25,d/max(.05,vRing.x))*smoothstep(.30+.36*vRing.w,.78,n);diffuseColor.rgb=vec3(.80,.86,.86);
          }
          diffuseColor.a*=k*vRing.y;if(diffuseColor.a<.004)discard;}`);
    };
    this.mesh=new T.Mesh(g,m);this.mesh.name='hero-ripples';this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.userData.castShadow=this.mesh.receiveShadow=false;this.mesh.visible=false;this.mesh.renderOrder=3;
    this.spray=new Dust();this.spray.mesh.name='hero-spray';this.spray.mesh.material.color.setRGB(.80,.87,.88);
    const root=hero.body.root.parent,engine=hero.walker.engine;for(const o of [this.mesh,this.spray.mesh]){o.position.y=o===this.mesh?hero.walker.seaLevel:0;root?.add(o)}
    engine?.linkMeshes?.([this.mesh,this.spray.mesh]);
  }
  _put(x,z,life,r,speed,much,kind){
    const i=this.next;this.next=(i+1)%N;for(let k=4*i;k<4*i+4;k++){this.born.setXYZW(k,x,z,this.now,life);this.kind.setXYZW(k,r,speed,much,kind)}
    this.born.needsUpdate=this.kind.needsUpdate=true;this.until=Math.max(this.until,this.now+life);this.mesh.visible=true;
  }
  /** much: 0..1.5 */
  ring(x,z,much=1,r=.06){this._put(x,z,1.5+.7*much,r,.42+.1*much,.42*Math.min(1,much),chance(++this.count))}
  foam(x,z,much=1,r=.22){this._put(x,z,1.1+.5*much,r,.13,.55*Math.min(1,much),-chance(++this.count)-.01)}
  drops(x,z,much,y=this.hero.walker.seaLevel,s=0,c=0){
    for(let i=0,n=Math.round(1+4*much);i<n;i++){const r=k=>chance(++this.count*3.7+k)-.5;this.spray._puff(x+r(1)*.12,y,z+r(2)*.12,r(3)*1.2+s,(.7+1.3*much)*(1+r(4)),r(5)*1.2+c,.30+.22*much,.035+.075*much,.42)}
  }
  /** He falls in. */
  splash(x,z,much){for(let i=0;i<3;i++)this.ring(x,z,.8+.6*much,.12+.22*i);this.foam(x,z,1,.5+.4*much);for(let i=0;i<4+8*much;i++){const a=6.28*chance(++this.count),d=.25+.2*much;this.drops(x+Math.sin(a)*d,z+Math.cos(a)*d,.5+.8*much,undefined,Math.sin(a),Math.cos(a))}}
  /** Every picture while he is wet. s: Swimmer, m: HeroMotion, drawn. */
  follow(dt,s,m){
    const h=this.hero,w=h.walker,p=w.worldPos,v=h.now,pose=h.body.pose,sn=Math.sin(m.yaw),cs=Math.cos(m.yaw),k=m.scale,at=(P,z=0)=>[m.x+k*(P.x*cs+(P.z+z)*sn),m.z+k*((P.z+z)*cs-P.x*sn)];
    this.last+=dt;
    if(s.on){
      const limbs=h.embodied&&w.engine?.water?.wetArms?.();
      if(limbs){
        let i=0;
        for(const side of ['L','R']){
          const wrist=pose.P(side+'_Hand');
          const tip=pose.hold(side,_tip,.001).lerp(wrist,-.91);
          for(const P of [pose.P(side+'_UpperArm'),pose.P(side+'_Forearm'),wrist,tip]){
            const x=P.x+(i%4<2?(side==='L'?.011:-.011):0);
            limbs[i++].set(m.x+k*(x*cs+P.z*sn),m.y+k*(P.y+.0095),m.z+k*(P.z*cs-x*sn));
          }
        }
      }
      if(s.side){const [x,z]=at(pose.hold(s.side>0?'L':'R'));this.ring(x,z,limbs ? .23 : .95,.06);this.ring(x+sn*.10,z+cs*.10,limbs ? .14 : .5,.03);this.foam(x+sn*.05,z+cs*.05,limbs ? .32 : .75,.10);const far=.20+.14*clamp(v);for(const a of [-1,0,1])this.drops(x+sn*.06+cs*a*.07,z+cs*.06-sn*a*.07,far,undefined,sn*.9+cs*a*.9,cs*.9-sn*a*.9);w._onFootstep?.('water',false,false)}
      if(this.last>(v>.3?.34:1.3)){this.last=0;const [x,z]=at(pose.P('Spine2'));this.ring(x,z,v>.3?.75:.5,.20);}
      // His feet beat the water white, six beats to two arms.
      const beat=Math.floor(s.phase*6);if(beat!==this.beat&&s.lie.x>.5&&v>.25){this.beat=beat;const [a,b]=at(pose.P(beat&1?'R_Foot':'L_Foot'));this.foam(a,b,.9,.17);this.drops(a,b,.16+.18*clamp(v-.6),undefined,-sn*.4,-cs*.4);if(!(beat%3))this.ring(a,b,.6,.12)}
    }else if(s.depth>.04&&v>.15&&this.last>mix(.5,.3,clamp(v/2))){this.last=0;this.ring(p.x,p.z,.45+.4*clamp(v/2),.12);if(s.depth>.3)this.foam(p.x-sn*.2,p.z-cs*.2,.5*clamp(v),.2)}
    // Out of the water it runs off him.
    if(s.depth<.35&&s.wet>.4&&s.heavy>0&&(this.shed+=dt*(5+16*(s.heavy/7)**2))>1){
      this.shed=0;const r=chance(++this.count),a=6.28*chance(this.count+.5),y=m.y+k*(r>.6?.62:r>.3?.60:pose.hold('L').y),e=.14+.05*chance(this.count+.2);this.spray._puff(m.x+Math.sin(a)*e,y,m.z+Math.cos(a)*e,h.walker.velocity.x*3,-2.6,h.walker.velocity.z*3,.42,.011,.95);
    }
  }
  /** One of his steps in shallow water. */
  tread(x,z,speed,depth){if(depth<.03||depth>1.1)return;const much=smooth(speed,.4,3.2)*(1-.6*smooth(depth,.4,.9));this.ring(x,z,.5+.6*much);if(much>.12)this.drops(x,z,.2+.9*much,undefined,this.hero.walker.velocity.x*.4,this.hero.walker.velocity.z*.4)}
  step(dt){this.now+=dt;this.time.value=this.now;if(this.mesh.visible&&this.now>this.until)this.mesh.visible=false;this.spray.step(dt)}
}
