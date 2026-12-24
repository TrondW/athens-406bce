// A real cloud layer over Attica. Fair-weather cumulus from 1.3 to 3.4 km and
// thin cirrus above are ray-marched through tiling 3D noise into a hemisphere
// picture, a small tile per frame. The sky, the water and the image-based
// light all read that picture. Two layers take turns: one is shown while the
// next is drawn, and both drift with the wind between refreshes.
// August cumulus over the hills with a dry etesian breeze is the usual
// afternoon pattern today. The particular clouds are invention.
import * as T from 'three';
import {airGLSL,airState,modelSun} from './attic-air.js';

const size=2560,tiles=10,noiseSize=128;
const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}';

// Azimuth round the picture, height along the radius, more of it near the horizon.
export const domeMap=/* glsl */`
  vec2 domeUV(vec3 d){
    float t=asin(clamp(d.y,0.,1.))*.63661977;
    float r=1.-t*(1.7-.7*t);
    return .5+.497*r*d.xz*inversesqrt(max(1e-9,dot(d.xz,d.xz)));
  }
  vec3 domeRay(vec2 uv){
    vec2 q=(uv-.5)/.497;
    float r=min(1.,length(q)),t=(1.7-sqrt(max(0.,2.89-2.8*(1.-r))))/1.4;
    float e=t*1.57079633;
    return vec3(cos(e)*q/max(1e-6,length(q)),sin(e)).xzy;
  }
`;
// The same map for tests and for placing things on the sky from JavaScript.
export function domeUV([x,y,z]){
  const t=Math.asin(Math.min(1,Math.max(0,y)))*2/Math.PI,r=1-t*(1.7-.7*t),k=.497*r/Math.max(1e-9,Math.hypot(x,z));
  return [.5+k*x,.5+k*z];
}
export function domeRay([u,v]){
  const x=(u-.5)/.497,z=(v-.5)/.497,l=Math.hypot(x,z),r=Math.min(1,l);
  const e=(1.7-Math.sqrt(2.89-2.8*(1-r)))/1.4*Math.PI/2,c=Math.cos(e)/Math.max(1e-9,l);
  return [c*x,Math.sin(e),c*z];
}

const noiseShader=/* glsl */`
  varying vec2 vUv;
  uniform float slice;
  // The last step of MurmurHash3 (Austin Appleby, public domain) stirs a whole number.
  uint stir(uint n){n^=n>>16;n*=0x85ebca6bu;n^=n>>13;n*=0xc2b2ae35u;return n^(n>>16);}
  vec3 hash(vec3 p){
    uvec3 q=uvec3(ivec3(p));
    uint n=stir(q.x+0x9e3779b9u*stir(q.y+0x9e3779b9u*stir(q.z+1u)));
    return vec3(n,stir(n+1u),stir(n+2u))/float(0xffffffffu);
  }
  float worley(vec3 p,float f){
    p*=f;vec3 c=floor(p),l=p-c;float best=1.;
    for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec3 o=vec3(x,y,z),d=o+hash(mod(c+o,f)+f)-l;best=min(best,dot(d,d));
    }
    return 1.-sqrt(best);
  }
  float gradient(vec3 p,float f){
    p*=f;vec3 c=floor(p),l=p-c,w=l*l*l*(l*(l*6.-15.)+10.);float v[8];
    for(int i=0;i<8;i++){vec3 o=vec3(i&1,(i>>1)&1,i>>2);v[i]=dot(hash(mod(c+o,f)+f*3.)*2.-1.,l-o);}
    return mix(mix(mix(v[0],v[1],w.x),mix(v[2],v[3],w.x),w.y),mix(mix(v[4],v[5],w.x),mix(v[6],v[7],w.x),w.y),w.z);
  }
  void main(){
    vec3 p=vec3(vUv,slice);
    float perlin=.5+.75*(gradient(p,4.)+.5*gradient(p,8.)+.25*gradient(p,16.));
    float w0=worley(p,4.),w1=worley(p,8.),w2=worley(p,16.),w3=worley(p,32.);
    float cells=.625*w0+.25*w1+.125*w2;
    float billow=clamp((perlin-(cells-1.)*.9)/(1.+.9),0.,1.);
    float broad=.5+.9*(gradient(p+.37,3.)+.45*gradient(p+.11,6.)+.2*gradient(p,12.));
    gl_FragColor=vec4(clamp(billow,0.,1.),.625*w1+.25*w2+.125*w3,.7*w2+.3*w3,clamp(broad,0.,1.));
  }
`;

const domeShader=/* glsl */`
  varying vec2 vUv;
  uniform highp sampler3D noise;
  uniform vec3 sunRay,moonRay,sunCloud,moonCloud,fill,bounce;
  uniform vec2 drift;
  uniform float gain,moonGain,cover,storm,high;
  ${airGLSL}
  ${domeMap}
  const float base=1300.,deep=2100.;
  float shell(vec3 d,float h){
    float b=aaGround*d.y,c=h*(2.*aaGround+h);
    return c/(b+sqrt(b*b+c));
  }
  float heightAt(vec3 p){return p.y+dot(p.xz,p.xz)/(2.*aaGround);}
  float crease=1.;
  float density(vec3 p,bool fine){
    float h=(heightAt(p)-mix(base,900.,storm))/mix(deep,2500.,storm);
    if(h<=0.||h>=1.)return 0.;
    vec2 q=p.xz+drift;
    float far=length(p.xz),fair=1.-smoothstep(.0,.6,storm);
    // Fair weather makes small separate heaps, rain one broad deck.
    float weather=textureLod(noise,vec3(q/mix(19000.,15500.,fair),.31),0.).a*mix(.72,.50,fair)
      +mix(.28,.20,fair)*textureLod(noise,vec3(q/mix(6700.,6100.,fair),.77),0.).a;
    if(fair>0.)weather+=.30*fair*textureLod(noise,vec3(q/27000.,.53),0.).a;
    float edge=mix(.735,.20,cover);
    // They stand over the warm mountain slopes, Hymettos, Parnes and the
    // hills across the gulf. The plain and the sky overhead stay clear.
    vec2 to=p.xz/max(1.,far);
    float hills=max(max(smoothstep(.55,.98,dot(to,vec2(.85,.53))),smoothstep(.60,.98,dot(to,vec2(-.27,-.96)))),.7*smoothstep(.6,.98,dot(to,vec2(-.62,.78))));
    edge+=fair*(.26*(1.-smoothstep(4500.,11500.,far))+.035-.085*hills);
    float cov=smoothstep(edge,edge+mix(.20,.30,fair),weather);
    if(cov<=0.)return 0.;
    // Flat bases at the condensation level, domed tops that rise with the cell.
    float top=mix(.20,.62+.38*cover,cov*cov);
    float shape=smoothstep(0.,.045,h)*(1.-smoothstep(top*.42,top,h));
    vec3 s=vec3(q.x,p.y,q.y);
    float b=textureLod(noise,s/mix(3900.,2500.,fair),0.).r;
    b=clamp((b-.30)/.52,0.,1.);
    float want=.74-.68*cov;
    float d=clamp((b*shape-want)/(1.-want),0.,1.);
    if(fair>0.){
      // A heap: flat foot, domed crown, billows round the outside.
      // In August it stays wider than tall: the dry air above stops it.
      float crown=mix(.07,.27,sqrt(cov)),heap=sqrt(cov)*max(0.,1.-h*h/(crown*crown));
      d=mix(d,heap>0.?clamp((heap+.62*(b-.5)-.30)*1.35,0.,1.)*smoothstep(0.,.02,h):0.,fair);
    }
    if(d<=0.||!fine)return d;
    // Turbulence bends the round cells and the wind draws them out, so that
    // no two billows are alike.
    if(fair>0.){
      vec3 bend=vec3(textureLod(noise,s/1700.,0.).a,textureLod(noise,s/1300.+.37,0.).a,textureLod(noise,s/1500.+.71,0.).a)-.5;
      s+=fair*340.*bend;
      s-=fair*.42*vec3(-.86,0.,.51)*dot(s,vec3(-.86,0.,.51));
    }
    vec4 e=textureLod(noise,s/mix(1050.,900.,fair),0.);
    float wisps=mix(e.g,1.-e.g,clamp(h*14.,0.,1.));
    float curls=textureLod(noise,s/mix(330.,290.,fair)+.11*e.r+.05*e.g,0.).b;
    // Bite the billows out of the edge, then steepen it again. Cumulus is
    // crisp where it grows and only frays where it dries out below.
    d=clamp((d-(.34*wisps+mix(.0,.24,fair)*(1.-e.r)+.17*(1.-curls))*(1.-d))*mix(1.9,2.5,fair),0.,1.);
    // Creases between the billows are kept for the shading.
    crease=clamp(.55*e.r+.25*e.g+.20*curls,0.,1.);
    return d*(.8+1.1*h);
  }
  float hg(float nu,float g){return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*nu,1.5);}
  float phase(float nu,float k){return mix(hg(nu,.78*k),hg(nu,-.22*k),.42);}
  // Light that reaches a point through the cloud, with two softer orders
  // of scattering that carry it round the edges and into the shade.
  vec3 lit(vec3 p,vec3 dir,vec3 colour,float own){
    float tau=own*22.,len=55.;
    for(int i=0;i<6;i++){
      tau+=density(p+dir*len*.75,i<3)*len;
      p+=dir*len;len*=1.75;
    }
    tau*=.034;
    float nu=dot(normalize(p),dir);
    return colour*(exp(-tau)*phase(nu,1.)+.46*exp(-.34*tau)*phase(nu,.5)+.27*exp(-.10*tau)*phase(nu,.15));
  }
  void main(){
    if(length(vUv-.5)>.503){gl_FragColor=vec4(0.,0.,0.,1.);return;}
    vec3 d=domeRay(vUv);
    vec3 sky=vec3(0.);
    if(gain>0.)sky+=gain*aaSky(d,sunRay);
    if(moonGain>0.)sky+=moonGain*aaSky(d,moonRay);
    // The dry etesian air is a deep, clean blue overhead.
    sky*=mix(vec3(1.),mix(vec3(.96,.91,1.),vec3(.44,.56,.90),smoothstep(.02,.75,d.y)),smoothstep(.02,.34,sunRay.y));
    // The eye opens towards evening. Hold sky and cloud back from white.
    float late=1.-.34*smoothstep(.10,.28,sunRay.y)*(1.-smoothstep(.45,.80,sunRay.y));
    sky*=mix(late,1.,storm);
    vec3 cloud=vec3(0.);float through=1.;
    // Ice cloud at nine kilometres. Combed along the upper wind.
    float far=shell(d,9000.);
    vec2 ice=(d.xz*far+drift*1.9)*mat2(.86,-.51,.51,.86);
    vec2 bend=textureLod(noise,vec3(ice/61000.,.5),0.).ra-.5;
    // The upper wind is not the same everywhere: strands curve, fray and stop.
    bend+=.45*(textureLod(noise,vec3(ice/19000.,.83),0.).ar-.5);
    float veil=textureLod(noise,vec3(ice/vec2(46000.,15000.)+.32*bend,.13),0.).a;
    float comb=textureLod(noise,vec3(ice/vec2(27000.,6200.)+2.6*bend,.61),0.).r;
    float strand=textureLod(noise,vec3(ice/vec2(8200.,1500.)+4.1*bend,.29),0.).g;
    // Whole reaches of the sky stay clear, and where ice drifts it is a thin
    // milk with a few brighter hooks, never a row of equal strokes.
    float reach=smoothstep(.43,.66,textureLod(noise,vec3(ice/138000.+.21,.41),0.).a+.10*bend.x);
    float dense=mix(.30,1.,smoothstep(.40,.78,textureLod(noise,vec3(ice/24000.+.5*bend,.93),0.).a));
    float thin=.34*high*reach*dense*pow(smoothstep(.50,1.,veil),1.25)*(.40+.62*smoothstep(.15,1.,comb))*(.82+.28*strand*strand)*smoothstep(.02,.22,d.y);
    float nuS=dot(d,sunRay);
    vec3 iceLight=sunCloud*(.62*hg(nuS,.72)+.09)*5.2+moonCloud*(.6*hg(dot(d,moonRay),.7)+.09)*5.2+.8*fill;
    float iceT=exp(-.62*thin);
    if(d.y>.012){
      float near=shell(d,mix(base,900.,storm)),end=min(shell(d,3400.),near+34000.);
      float steps=mix(mix(84.,124.,1.-storm),46.,smoothstep(.05,.7,d.y)),ds=(end-near)/steps,step=ds;
      float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      float meet=0.,weight=0.,t=near+ds*.5,empty=0.,left=near;
      bool inside=false;
      // Long strides through clear air. On touching a cloud step back and
      // walk through it at a quarter of the stride.
      for(int i=0;i<380&&t<end;i++){
        vec3 p=d*t;
        if(!inside){
          if(density(p,false)>0.){inside=true;empty=0.;step=ds*mix(.22,.14,1.-storm);t=max(t-ds,left)+step*jitter*.7;continue;}
          t+=ds;continue;
        }
        float rho=density(p,true);
        if(rho<=.004){empty+=1.;t+=step;if(empty>6.){inside=false;left=t;}continue;}
        empty=0.;
        float fold=mix(.74,1.06,smoothstep(.30,.72,crease));
        float h=clamp((heightAt(p)-base)/mix(850.,deep,storm),0.,1.);
        // Dark, slightly warm undersides over sunlit fields, open blue on top.
        vec3 amb=mix(bounce,fill*1.25,smoothstep(0.,.55,h))*(.30+.70*h)*mix(1.,.72,storm);
        vec3 s=amb;
        s+=mix(3.2*late,2.05,storm)*lit(p,sunRay,sunCloud,rho);
        if(moonCloud.b>0.)s+=12.*lit(p,moonRay,moonCloud,rho);
        s*=mix(fold,1.,storm);
        float a=1.-exp(-rho*mix(.060,.045,storm)*step);
        cloud+=through*a*s;
        meet+=through*a*t;weight+=through*a;
        through*=1.-a;
        if(through<.012){through=0.;break;}
        t+=step;
      }
      if(weight>0.){
        // Distant clouds sink into the same air as the hills under them.
        float clear=exp(-pow(meet/weight/30000.,1.25))*smoothstep(.012,.10,d.y);
        cloud*=clear;
        cloud+=(1.-clear)*(1.-through)*sky;
        // What is behind keeps its share of the veil.
      }
    }
    vec3 behind=mix(iceLight,sky,iceT);
    gl_FragColor=vec4(cloud+through*behind,through*iceT);
  }
`;

// rain: how grey it is. share: heaps of cloud with blue between them.
export const weatherOf=(rain,mist,share=0)=>({cover:T.MathUtils.lerp(.30+.10*mist,1.02,Math.max(rain,.72*share)),storm:rain,high:(1-rain)*(1-.4*mist)});

export function createCloudDome(renderer){
  const u=value=>({value});
  const scene=new T.Scene(),camera=new T.Camera();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const quad=new T.Mesh(geometry);quad.frustumCulled=false;scene.add(quad);
  const noise=new T.WebGL3DRenderTarget(noiseSize,noiseSize,noiseSize,{depthBuffer:false,generateMipmaps:false});
  noise.texture.wrapS=noise.texture.wrapT=noise.texture.wrapR=T.RepeatWrapping;
  noise.texture.minFilter=noise.texture.magFilter=T.LinearFilter;
  const dome=new T.WebGLArrayRenderTarget(size,size,2,{type:T.HalfFloatType,depthBuffer:false,generateMipmaps:false});
  dome.texture.minFilter=dome.texture.magFilter=T.LinearFilter;
  dome.texture.name='Attica · cloud dome';
  const shader=(name,fragmentShader,uniforms)=>new T.ShaderMaterial({name,vertexShader,fragmentShader,uniforms,
    depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending});
  const uniforms={noise:u(noise.texture),sunRay:u(new T.Vector3(0,1,0)),moonRay:u(new T.Vector3(0,-1,0)),
    sunCloud:u(new T.Color()),moonCloud:u(new T.Color(0,0,0)),fill:u(new T.Color()),bounce:u(new T.Color()),
    drift:u(new T.Vector2()),gain:u(1),moonGain:u(0),cover:u(.3),storm:u(0),high:u(1)};
  const paint=shader('Athens clouds',domeShader,uniforms);
  // Shared with every shader that shows the sky.
  const view={plate:u(dome.texture),hasPlate:u(false),plateBlend:u(new T.Vector4(0,0,0,0))};
  const born=[0,0],wind=new T.Vector2(-5.2,3.1); // A northerly on its way to the Saronic gulf.
  let shown=0,tile=-1,blend=1,clock=0,ready=false,pending=null,turning=null,urgent=false,rushing=false,seen={rain:-1,mist:-1,share:0,at:0},changed=false,own=null;
  const box=size/tiles;
  function draw(target,layer,x,y,w,h){
    target.scissorTest=true;target.scissor.set(x,y,w,h);target.viewport.set(0,0,target.width,target.height);
    renderer.setRenderTarget(target,layer);
    renderer.render(scene,camera);
  }
  function guarded(fn){
    const rt=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const auto=renderer.autoClear,shadows=renderer.shadowMap.needsUpdate;
    renderer.autoClear=false;renderer.shadowMap.needsUpdate=false;
    try{fn()}finally{renderer.setRenderTarget(rt,face,mip);renderer.autoClear=auto;renderer.shadowMap.needsUpdate=shadows}
  }
  function begin(){
    tile=0;born[1-shown]=clock;
    uniforms.drift.value.copy(wind).multiplyScalar(-clock);
    if(pending){pending();pending=null;changed=true}
    if(turning){turning();turning=null;changed||=rushing}
  }
  return {
    uniforms:view,wind,texture:dome.texture,
    get settled(){return ready&&!pending&&!(turning&&urgent)&&!rushing&&blend>=1},
    // The state is copied into the shader only when the next picture starts,
    // so a picture never mixes two hours.
    setSun(state,cal,moonStrength){
      const altitude=state.sun.altitudeDeg,air=airState(altitude);
      pending=()=>{
        const e=modelSun(altitude)*Math.PI/180,c=Math.cos(e),d=state.sun.dir,l=Math.max(1e-6,Math.hypot(d[0],d[2]));
        uniforms.sunRay.value.set(d[0]/l*c,Math.sin(e),d[2]/l*c);
        uniforms.moonRay.value.fromArray(state.moon.dir);
        uniforms.gain.value=air.gain;uniforms.moonGain.value=.034*moonStrength;
        uniforms.sunCloud.value.setRGB(...air.cloud).multiplyScalar(6.6*Math.max(air.gain,.35)*T.MathUtils.smoothstep(altitude,-5,1));
        // The first and last red is deep but never neon.
        const hot=uniforms.sunCloud.value,grey=.3*hot.r+.6*hot.g+.1*hot.b,pale=.24*(1-T.MathUtils.smoothstep(altitude,-1,3));
        hot.setRGB(hot.r+(grey-hot.r)*pale,hot.g+(grey-hot.g)*pale,hot.b+(grey*1.2-hot.b)*pale);
        uniforms.moonCloud.value.setRGB(.10,.145,.23).multiplyScalar(moonStrength);
        uniforms.fill.value.setRGB(...air.fill).multiplyScalar(1.5+1.1*(1-T.MathUtils.smoothstep(altitude,-1,14)));
        for(const [k,v] of [['r',.6],['g',.85],['b',1.4]])uniforms.fill.value[k]+=v*(.030+.022*moonStrength);
        const day=Math.max(0,Math.sin(e))*air.gain;
        const dark=.012+.012*moonStrength;
        uniforms.bounce.value.setRGB(.40*day*air.sun[0]+.62*air.fill[0]+.7*dark,.35*day*air.sun[1]+.52*air.fill[1]+.9*dark,.28*day*air.sun[2]+.42*air.fill[2]+1.4*dark);
      };
      urgent=true;
    },
    /** A scene may ask for its own clouds: {cover,storm,high}. null: the weather's. */
    ask(w){own=w;seen={rain:-1,mist:-1,share:0,at:0}},
    // Returns true when a changed sky has just come into view.
    update(dt,rain,mist,share=0){
      clock+=dt;
      const far=Math.max(Math.abs(rain-seen.rain)/.12,Math.abs(mist-seen.mist)/.15,Math.abs(share-seen.share)/.15);
      if(far>1||far>0&&(rain!==seen.rain&&(rain===0||rain>.995))){
        // Weather that draws up by itself comes with the slow refresh, which runs anyway. A leap is hurried.
        if(far>2||clock-seen.at<1.2||own)urgent=true;
        seen={rain,mist,share,at:clock};const w={...weatherOf(rain,mist,share),...own};
        turning=()=>{uniforms.cover.value=w.cover;uniforms.storm.value=w.storm;uniforms.high.value=w.high};
      }
      guarded(()=>{
        if(!ready){
          const make=shader('Athens cloud noise',noiseShader,{slice:u(0)});quad.material=make;
          for(let z=0;z<noiseSize;z++){make.uniforms.slice.value=(z+.5)/noiseSize;draw(noise,z,0,0,noiseSize,noiseSize)}
          make.dispose();
        }
        quad.material=paint;
        if(blend<1){
          blend=Math.min(1,blend+(ready?dt/(urgent||changed?.22:1.6):1));
          if(blend>=1){shown=1-shown;changed=false}
        }else{
          // A new hour interrupts the slow refresh, never another new hour,
          // so dragging the time slider still finishes pictures.
          if(tile<0||(urgent&&!rushing)){rushing=urgent;urgent=false;begin()}
          const count=!ready?tiles*tiles:rushing?8:1;
          for(let i=0;i<count&&tile<tiles*tiles;i++,tile++)
            draw(dome,1-shown,(tile%tiles)*box,Math.floor(tile/tiles)*box,box,box);
          if(tile>=tiles*tiles){tile=-1;blend=ready?.0001:1;if(!ready){shown=1-shown;changed=false}rushing=false;ready=true;view.hasPlate.value=true;view.fresh=true}
        }
      });
      const b=blend<1?blend*blend*(3-2*blend):0;
      view.plateBlend.value.set(shown,b,clock-born[shown],clock-born[1-shown]);
      const fresh=view.fresh&&blend>=1;if(fresh)view.fresh=false;
      return !!fresh;
    },
    dispose(){dome.dispose();noise.dispose();paint.dispose();geometry.dispose()},
  };
}
