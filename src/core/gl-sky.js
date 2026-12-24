// The visible sky: a drawn hemisphere of air and cloud (gl-clouds.js), with
// the sun, moon and stars added at full resolution behind the clouds.
import * as T from 'three';
import {domeMap} from './gl-clouds.js';
import {airState,modelSun} from './attic-air.js';
import {createStars,starFrame} from './night-sky.js';

const vertexShader = /* glsl */`
  varying vec3 skyRay;
  void main(){
    // Oblique near-plane clipping for the rivers only changes row 2.
    // The angular ray comes from rows 0 and 1, including subpixel jitter.
    vec2 slope = (position.xy+vec2(projectionMatrix[2])) /
                 vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    skyRay = vec3(slope,-1.) * mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }
`;

// The colour of the far air depends on where one looks: gold under a low
// sun, violet opposite. The hills fade into the same three colours.
export const airTint=/* glsl */`
  uniform vec3 airToward,airSide,airAway;
  uniform vec2 sunBearing;
  vec3 atticAir(vec3 ray){
    float c=dot(ray.xz,sunBearing)*inversesqrt(max(1e-6,dot(ray.xz,ray.xz)));
    return c>0.?mix(airSide,airToward,c*c*(.4+.6*c)):mix(airSide,airAway,c*c);
  }
`;

// The background, missed reflection rays and far sea use the same
// radiance and derivatives. Call outside non-uniform branches.
export const skyRadiance = /* glsl */`
  uniform highp sampler2DArray plate;
  uniform bool hasPlate;
  uniform vec4 plateBlend;
  uniform vec2 plateWind;
  uniform vec3 sunRay,moonRay,keyColor;
  uniform mat3 starTurn,milkyTurn;
  uniform vec3 nightAir;
  uniform float rain,mist,sunPower,starlight,moonlight;
  ${airTint}
  ${domeMap}
  // Carry a finished picture along with the wind at cloud height.
  vec4 domeAt(vec3 ray,float layer,float age){
    float up=max(ray.y,.0025);
    vec2 blown=ray.xz+plateWind*age*up/1900.;
    return textureLod(plate,vec3(domeUV(normalize(vec3(blown.x,up,blown.y))),layer),0.);
  }
  float skyHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float skyNoise(vec3 p){
    vec3 c=floor(p),f=p-c;f=f*f*(3.-2.*f);
    return mix(mix(mix(skyHash(c),skyHash(c+vec3(1,0,0)),f.x),mix(skyHash(c+vec3(0,1,0)),skyHash(c+vec3(1,1,0)),f.x),f.y),
               mix(mix(skyHash(c+vec3(0,0,1)),skyHash(c+vec3(1,0,1)),f.x),mix(skyHash(c+vec3(0,1,1)),skyHash(c+1.),f.x),f.y),f.z);
  }
  vec3 nightVault(vec3 ray,float pixel){
    // Galactic axes: x to the centre in Sagittarius, z to the pole.
    vec3 g=milkyTurn*ray;
    float along=.5+.5*g.x;
    // To the eye it is a wide even glow with soft edges, not a cloud. Its grain
    // is that of stars too faint to be told apart.
    float cloudy=.52*skyNoise(g*5.)+.27*skyNoise(g*13.)+.13*skyNoise(g*41.)+.08*skyNoise(g*118.);
    float dusty=skyNoise(g*310.)*skyNoise(g*190.+5.);
    float width=.11+.10*along*along;
    float bulk=exp(-g.z*g.z/(width*width))*(.30+.95*along*along);
    float rift=exp(-pow((g.z-.02+.10*(skyNoise(g*5.+3.)-.5))/(.030+.05*along),2.))*smoothstep(.18,.75,along)*smoothstep(.32,.62,cloudy+.12);
    float river=bulk*mix(.42,1.,smoothstep(.25,.80,cloudy))*(1.-.62*rift)*(.78+.80*dusty*(1.-smoothstep(.0012,.004,pixel)));
    vec3 light=mix(vec3(.66,.78,1.),vec3(.98,.93,.84),along*bulk)*river*.052*exp(-.26/max(.05,ray.y));
    // The faint thousands, fixed to the turning sphere.
    vec3 s=starTurn*ray*210.,c=floor(s);
    float seed=skyHash(c+7.);
    if(seed>.93){
      vec3 o=vec3(skyHash(c+1.3),skyHash(c+5.1),skyHash(c+9.7))*.6+.2;
      float r=length(cross(s-c-o,normalize(s)));
      float w=max(.055,.75*pixel*210.);
      light+=mix(vec3(.78,.88,1.),vec3(1.,.86,.70),skyHash(c+2.9))*
        exp(-r*r/(w*w))*pow((seed-.93)/.07,5.)*1.5*min(1.,.0036/(w*w));
    }
    return light*starlight*exp(-.14/max(.04,ray.y));
  }
  vec3 atticRadiance(vec3 ray){
    float radius=length(ray-sunRay),aa=clamp(fwidth(radius)*.65,.0001,.003);
    vec3 delta=(ray-moonRay)/.0052;
    float r2=dot(delta,delta),lunarAA=clamp(fwidth(r2),.1,1.);
    float pixel=clamp(length(fwidth(ray)),.0002,.02);
    vec4 dome=vec4(mix(airSide,airSide*vec3(.18,.32,.62),smoothstep(0.,.8,ray.y)),1.);
    if(hasPlate){
      dome=domeAt(ray,plateBlend.x,plateBlend.z);
      if(plateBlend.y>0.)dome=mix(dome,domeAt(ray,1.-plateBlend.x,plateBlend.w),plateBlend.y);
    }
    // Cloud takes up most of the night air's own glow, so it never stands
    // out as a black hole among the stars.
    vec3 color=dome.rgb+mix(.84,1.,dome.a)*nightAir*(1.-.45*ray.y);
    float open=dome.a*smoothstep(-.004,.006,ray.y);
    if(starlight>0.&&ray.y>0.)color+=open*open*(1.-rain)*nightVault(ray,pixel);
    // The disc and the bright ring of dust around it.
    float disc=1.-smoothstep(.00465-aa,.00465+aa,radius);
    vec3 flare=keyColor*sunPower*(1.-rain);
    color+=flare*(open*(disc*26.+1.5/(1.+1500.*radius*radius))+(.25+.75*dome.a)*.42/(1.+90.*radius*radius));
    // A dim earthlit limb and the illuminated hemisphere are defined by
    // the two ephemeris directions.
    float lunar=1.-smoothstep(1.-lunarAA,1.+lunarAA,r2);
    vec3 face=delta-moonRay*sqrt(max(0.,1.-r2));
    float maria=.80+.34*skyNoise(face*2.6+4.);
    color+=vec3(.86,.92,1.)*open*(lunar*maria*(.010+2.1*pow(max(0.,dot(normalize(face),sunRay)),.7))*mix(.25,1.,moonlight)
      +moonlight*(.050/(1.+420.*dot(ray-moonRay,ray-moonRay))+.006/(1.+14.*dot(ray-moonRay,ray-moonRay))));
    // The landscape and the sky meet in the same layer of coastal air.
    float haze=1.-smoothstep(-.012,.028+.20*mist+.10*rain,ray.y);
    color=mix(color,atticAir(ray),haze*(.72+.22*max(mist,rain)));
    return color;
  }
`;

const fragmentShader = /* glsl */`
  varying vec3 skyRay;
  ${skyRadiance}
  void main(){
    gl_FragColor=vec4(atticRadiance(normalize(skyRay)),1.);
    #include <colorspace_fragment>
  }
`;

// How strongly the moon lights the city: its height, phase and the dark.
export function moonStrength({sun,moon}){
  const phase=(1-sun.dir.reduce((s,v,i)=>s+v*moon.dir[i],0))/2;
  return T.MathUtils.smoothstep(moon.altitudeDeg,-1,14)*phase**1.4*(1-T.MathUtils.smoothstep(sun.altitudeDeg,-10,-1));
}

// The light on the city for one hour: far air in three directions, shade and
// sun. All in the units of the drawn sky.
export function airColours(state,moon=moonStrength(state)){
  const a=airState(state.sun.altitudeDeg);
  const night=[.015+.024*moon,.023+.040*moon,.045+.066*moon],add=(c,k)=>c.map((v,i)=>v*k+night[i]);
  // Pindar's violet-crowned Athens: as the sun nears the plain the dusty air
  // over Hymettos passes from blue through violet to rose.
  const h=state.sun.altitudeDeg,v=T.MathUtils.smoothstep(h,-9,-1)*(1-T.MathUtils.smoothstep(h,5,17));
  const violet=(c,k)=>[c[0]*(1+.12*k),c[1]*(1-.20*k),c[2]*(1+.22*k)];
  return {toward:add(a.toward,.66),side:add(violet(a.side,.6*v),.66),away:add(violet(a.away,v),.66),fill:add(a.fill,1),gain:a.gain,night};
}

// clouds: a dome from createCloudDome, or null for plain air in tests.
export function createAtticSky(clouds,weather){
  const u=value=>({value});
  const uniforms={
    plate:clouds?.uniforms.plate??u(null),hasPlate:clouds?.uniforms.hasPlate??u(false),
    plateBlend:clouds?.uniforms.plateBlend??u(new T.Vector4()),plateWind:u(clouds?.wind??new T.Vector2()),
    sunRay:u(new T.Vector3()),moonRay:u(new T.Vector3()),keyColor:u(new T.Color()),
    airToward:u(new T.Color()),airSide:u(new T.Color()),airAway:u(new T.Color()),sunBearing:u(new T.Vector2(1,0)),
    starTurn:u(new T.Matrix3()),milkyTurn:u(new T.Matrix3()),starlight:u(0),moonlight:u(0),sunPower:u(1),nightAir:u(new T.Color()),
    rain:weather.overcast??weather.rainIntensity,mist:weather.mistBoost,
  };
  const twinkle=u(0);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    depthWrite:false,depthTest:true,depthFunc:T.LessEqualDepth,toneMapped:false});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Attica · sky';
  mesh.frustumCulled=false;
  mesh.renderOrder=10000;
  mesh.raycast=()=>{};
  const stars=createStars({...uniforms,twinkle});
  mesh.add(stars.points);
  let base=null;
  function tint(){
    if(!base)return;
    // Rain cloud takes the colour out of the distance.
    const r=uniforms.rain.value,grey=.2126*base.side[0]+.7152*base.side[1]+.0722*base.side[2];
    for(const [k,c] of [['airToward',base.toward],['airSide',base.side],['airAway',base.away]])
      uniforms[k].value.setRGB(...c.map((v,i)=>T.MathUtils.lerp(v,grey*[.50,.55,.62][i],.92*r)));
  }
  return {
    mesh,uniforms,clouds,stars,
    get air(){return base},
    setSun(state,cal,dateSpec){
      const moon=moonStrength(state),altitude=state.sun.altitudeDeg;
      base=airColours(state,moon);
      uniforms.sunRay.value.fromArray(state.sun.dir);
      uniforms.moonRay.value.fromArray(state.moon.dir);
      uniforms.sunBearing.value.set(state.sun.dir[0],state.sun.dir[2]).normalize();
      uniforms.moonlight.value=moon;
      uniforms.nightAir.value.setRGB(.0088+.008*moon,.0145+.014*moon,.032+.026*moon);
      uniforms.starlight.value=(1-T.MathUtils.smoothstep(altitude,-13,-5))*(1-.55*moon);
      uniforms.sunPower.value=T.MathUtils.smoothstep(altitude,-1,8);
      uniforms.keyColor.value.copy(cal.sunColor);
      stars.points.visible=uniforms.starlight.value>.01;
      if(dateSpec){
        const f=starFrame(dateSpec);
        uniforms.starTurn.value.copy(f.equator);uniforms.milkyTurn.value.copy(f.galaxy);
      }
      clouds?.setSun(state,cal,moon);
      tint();
      return moon;
    },
    // Moves the clouds on. True when a changed sky has come into view.
    update(dt){
      twinkle.value+=dt;tint();
      return clouds?.update(dt,uniforms.rain.value,uniforms.mist.value,weather.cloudShare?.value??0)??false;
    },
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();stars.dispose();clouds?.dispose()},
  };
}
export {modelSun};
