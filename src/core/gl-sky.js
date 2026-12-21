// The brightest cloud in the city panorama is at azimuth 125°, altitude 48°.
// Keep its horizon level as the sun moves, including for the reflected camera.
import * as T from 'three';

export const panoramaBearing = 125;
const rad = Math.PI / 180;
export function skyPlacement({azimuthDeg,altitudeDeg}){
  // Stretch the upper hemisphere in tangent space. Stop before the
  // low sun or the zenith would compress the clouds into a narrow belt.
  const elevation = T.MathUtils.clamp(altitudeDeg,29,62);
  return {
    yaw:(panoramaBearing-azimuthDeg)*rad,
    lift:Math.tan(48*rad)/Math.tan(elevation*rad),
  };
}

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

// The background, missed reflection rays and far sea use the same
// radiance and derivatives. Call outside non-uniform branches.
export const skyRadiance = /* glsl */`
  uniform sampler2D plate;
  uniform bool hasPlate;
  uniform vec3 sunRay,moonRay,keyColor,horizonColor;
  uniform mat3 plateRotation;
  uniform float daylight,twilight,lift,rain,mist,sunPower;
  vec3 atticRadiance(vec3 ray){
    vec3 direction=normalize(plateRotation*vec3(ray.x,ray.y*lift,ray.z));
    vec2 uv=vec2(atan(direction.z,direction.x)*.159154943,
                 asin(clamp(direction.y,-1.,1.))*.318309886)+.5;
    vec3 photo=mix(vec3(.52,.66,.82),vec3(.04,.15,.46),smoothstep(0.,.81,ray.y));
    if(hasPlate){
      // The longitude seam spans the full texture in screen derivatives.
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=round(dx.x);
      dy.x-=round(dy.x);
      photo=textureGrad(plate,uv,dx,dy).rgb;
    }
    float mu=max(0.,dot(ray,sunRay));
    float low=exp(-max(0.,ray.y)*4.);
    float nearSun=pow(mu,10.);
    float cloud=smoothstep(.14,.92,photo.r);
    // A warm lower sky at twilight, with blue skylight above the cloud tops.
    vec3 zenith=mix(vec3(.38,.60,.80),vec3(.96,1.04,1.12),daylight);
    // Keep the orange near the horizon and on clouds facing the sun. Spread
    // over the blue zenith, it turns the whole sky violet.
    vec3 glow=vec3(1.,.56,.24)*twilight;
    float band=exp(-max(0.,ray.y)*9.);
    vec3 color=photo*zenith*(.045+1.37*daylight);
    color+=glow*((.50*band+.08*low)*(.30+.70*nearSun)+.39*cloud*(.10+.90*nearSun));
    // Recover concentrated radiance lost to the clipped JPEG. The solar
    // radius is angular, so the disc grows naturally under a longer lens.
    float radius=length(ray-sunRay);
    float aa=clamp(fwidth(radius)*.65,.0001,.003);
    float disc=1.-smoothstep(.00465-aa,.00465+aa,radius);
    vec3 flare=keyColor*sunPower*(1.-rain);
    color+=flare*(.19*nearSun+1.8/(1.+860.*radius*radius)+disc*14.);
    // A dim earthlit limb and the illuminated hemisphere are defined by
    // the two ephemeris directions. Don't place the moon on the horizon
    // at night when it is actually below the observer.
    vec3 delta=(ray-moonRay)/.0045;
    float r2=dot(delta,delta);
    float lunarAA=clamp(fwidth(r2),.1,1.);
    float lunar=1.-smoothstep(1.-lunarAA,1.+lunarAA,r2);
    vec3 face=delta-moonRay*sqrt(max(0.,1.-r2));
    color+=vec3(.78,.88,1.)*lunar*(.012+1.3*max(0.,dot(face,sunRay)))*
           (1.-.92*daylight)*(1.-.8*cloud);
    // The landscape and the sky meet in the same layer of coastal air.
    float haze=1.-smoothstep(-.025,.10+.17*mist,ray.y);
    color=mix(color,horizonColor,haze*(.76+.19*mist));
    float grey=dot(color,vec3(.2126,.7152,.0722));
    color=mix(color,(.075*daylight+.51*grey)*vec3(.83,.93,1.04),.88*rain);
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

export function createAtticSky(photo,weather){
  const u=value=>({value});
  if(photo)photo.wrapS=T.RepeatWrapping;
  const uniforms={
    plate:u(photo),hasPlate:u(!!photo),plateRotation:u(new T.Matrix3()),lift:u(1),
    sunRay:u(new T.Vector3()),moonRay:u(new T.Vector3()),keyColor:u(new T.Color()),
    horizonColor:u(new T.Color()),daylight:u(1),twilight:u(0),sunPower:u(1),
    rain:weather.rainIntensity,mist:weather.mistBoost,
  };
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
    depthWrite:false,depthTest:true,depthFunc:T.LessEqualDepth,toneMapped:false});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Attica · sky';
  mesh.frustumCulled=false;
  mesh.renderOrder=10000;
  mesh.raycast=()=>{};
  return {
    mesh,uniforms,
    setSun(state,cal){
      const {yaw,lift}=skyPlacement(state.sun);
      uniforms.plateRotation.value.setFromMatrix4(new T.Matrix4().makeRotationY(-yaw));
      uniforms.lift.value=lift;
      uniforms.sunRay.value.fromArray(state.sun.dir);
      uniforms.moonRay.value.fromArray(state.moon.dir);
      uniforms.daylight.value=cal.dayT;
      uniforms.twilight.value=Math.exp(-(((state.sun.altitudeDeg-6)/11)**2));
      uniforms.sunPower.value=T.MathUtils.smoothstep(state.sun.altitudeDeg,-1,8);
      uniforms.keyColor.value.copy(cal.sunColor);
      uniforms.horizonColor.value.copy(cal.fogColor);
      return yaw;
    },
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()},
  };
}
