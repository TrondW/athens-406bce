import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {alignShadow,createDaylight} from '../src/core/gl-daylight.js';
import {createAtticSky,moonStrength} from '../src/core/gl-sky.js';
import {domeUV,domeRay} from '../src/core/gl-clouds.js';
import {airState} from '../src/core/attic-air.js';
import {starFrame} from '../src/core/night-sky.js';
import {computeAthensSkyState,DEFAULT_DATE_406BCE} from '../src/geo/ephemeris.js';
import {updateSkyFromSolarAltitude} from '../src/core/webgpu_sky.js';

const weather={rainIntensity:{value:0},mistBoost:{value:0}};
const solar=hour=>computeAthensSkyState({localSolarHour:hour});

test('the drawn sun, moon and far air follow the ephemeris at every hour',()=>{
  const sky=createAtticSky(null,weather),u=sky.uniforms;
  assert.equal(sky.mesh.frustumCulled,false);
  assert.equal(sky.mesh.material.depthWrite,false);
  assert.equal(u.rain,weather.rainIntensity);
  assert.equal(u.mist,weather.mistBoost);
  assert.equal(u.hasPlate.value,false);
  for(let hour=0;hour<24;hour+=.25){
    const state=solar(hour),{dir,altitudeDeg}=state.sun;
    const moon=sky.setSun(state,updateSkyFromSolarAltitude(dir,altitudeDeg));
    assert.equal(moon,moonStrength(state));
    assert.ok(moon>=0&&moon<=1);
    if(altitudeDeg>0||state.moon.altitudeDeg<-1)assert.equal(moon,0);
    assert.deepEqual(u.sunRay.value.toArray(),dir);
    assert.deepEqual(u.moonRay.value.toArray(),state.moon.dir);
    assert.ok(u.sunPower.value>=0&&u.sunPower.value<=1);
    if(altitudeDeg<-1)assert.equal(u.sunPower.value,0);
    if(altitudeDeg>-5)assert.equal(u.starlight.value,0);
    for(const k of ['airToward','airSide','airAway'])
      for(const c of u[k].value.toArray())assert.ok(Number.isFinite(c)&&c>.005&&c<4);
  }
  sky.dispose();
});

test('the cloud picture maps every ray to one place and back',()=>{
  for(let el=1;el<90;el+=4)for(let az=0;az<360;az+=15){
    const e=el*Math.PI/180,a=az*Math.PI/180,ray=[Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a)];
    const uv=domeUV(ray),back=domeRay(uv);
    assert.ok(uv.every(v=>v>0&&v<1));
    assert.ok(Math.hypot(...back.map((v,i)=>v-ray[i]))<1e-6);
  }
});

test('the day brightens with the sun and the star frame only turns',()=>{
  let last=-1;
  for(let h=-18;h<=60;h+=1){const g=airState(h).side.reduce((a,b)=>a+b);assert.ok(g>=last*.97-1e-9,"side "+h);last=g}
  const spec={...DEFAULT_DATE_406BCE,localSolarHour:22};
  for(const m of Object.values(starFrame(spec))){
    if(!m?.isMatrix3)continue;
    assert.ok(Math.abs(m.determinant()-1)<1e-6);
    const i=m.clone().multiply(m.clone().transpose()).elements;
    [1,0,0,0,1,0,0,0,1].forEach((v,k)=>assert.ok(Math.abs(i[k]-v)<1e-6));
  }
});

test('street and overview shadow texels stay locked across tracking steps and origin shifts',()=>{
  const key=new T.DirectionalLight();
  const world=new T.Vector3(511,154,-30);
  for(const h of [7,10,12,15.25,17.75]){
    const dir=new T.Vector3(...solar(h).sun.dir);
    for(const r of [51,285])for(const size of [2048,4096]){
      const shadow=key.shadow;
      Object.assign(shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:1400});
      shadow.camera.updateProjectionMatrix();
      const uv=[];
      for(const [x,y,z,shift] of [[510,155,-33,0],[515,155,-31,-512],[520,159,-22,-512]]){
        const root=new T.Vector3(shift,0,0), at=new T.Vector3(x,y,z).add(root);
        const snapped=alignShadow(at.clone(),root,dir,2*r/size);
        assert.ok(at.distanceTo(snapped)<=Math.SQRT2*r/size+1e-8);
        key.position.copy(snapped).addScaledVector(dir,202);
        key.target.position.copy(snapped);
        key.updateMatrixWorld();key.target.updateMatrixWorld();
        shadow.updateMatrices(key);
        uv.push(world.clone().add(root).applyMatrix4(shadow.matrix).multiplyScalar(size));
      }
      for(const p of uv.slice(1))for(const k of ['x','y']){
        const delta=p[k]-uv[0][k];
        assert.ok(Math.abs(delta-Math.round(delta))<1e-7);
      }
    }
  }
});

test('cloud attenuation follows absolute ground and preserves custom light hooks and point lamps',()=>{
  const field=createDaylight({value:new T.Vector3()});
  const dir=new T.Vector3(...solar(15.25).sun.dir);
  field.update(dir,0,5.1);
  const shear=field.uniforms.acShear.value;
  assert.ok(field.uniforms.acStrength.value>0);
  for(const k of ['x','z'])assert.ok(Math.abs(dir[k]*10-dir.y*10*shear[k])<1e-8);
  for(const expanded of [false,true]){
    const material=new T.MeshStandardMaterial();
    material.onBeforeCompile=shader=>{
      if(expanded)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',
        T.ShaderChunk.lights_fragment_begin+'\n// petals');
    };
    field.attach(material);
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    const source=shader.fragmentShader;
    // The whole shade falls within a kilometre of the eye, at fixed places on the
    // ground. Farther off it fades in part, to the mean of a broken sky.
    const [shade,mean,share,from,to]=source.match(/directLight\.color\*=mix\(acTransmission\(cameraPosition-acOrigin-vViewPosition\*mat3\(viewMatrix\)\),([\d.]+),([\d.]+)\*smoothstep\(([\d.]+),([\d.]+),length\(vViewPosition\)\)\);/)??[];
    assert.ok(shade);assert.ok(+mean>.5&&+mean<1&&+share<1&&+from>=1000&&+to>+from,shade);
    const hook=source.indexOf(shade);
    assert.ok(hook>source.indexOf('getDirectionalLightInfo('));
    assert.ok(hook<source.indexOf('RE_Direct(',hook));
    assert.equal(source.includes('// petals'),expanded);
    assert.equal(shader.uniforms.acOrigin,field.uniforms.acOrigin);
    assert.equal(source.match(/directLight\.color\*=[^;]*acTransmission/g).length,1);
    material.dispose();
  }
  field.update(dir,1,4);assert.equal(field.uniforms.acStrength.value,0);
  field.update(dir,0,.23);assert.equal(field.uniforms.acStrength.value,0);
});

test('four hardware PCF samples reproduce the interpolated tent without a screen-space pattern',()=>{
  for(const clouds of [true,false]){
    const material=new T.MeshStandardMaterial();
    createDaylight({value:new T.Vector3()},clouds).attach(material);
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    const src=shader.fragmentShader, start=src.indexOf('float getShadow(sampler2DShadow');
    assert.ok(start>0);
    const pcf=src.slice(start,src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',start));
    assert.equal(pcf.match(/texture\(shadowMap,/g).length,4);
    assert.doesNotMatch(pcf,/gl_FragCoord/);
    assert.ok(src.includes('getPointShadow('));
    assert.equal(src.includes('acTransmission('),clouds);
    material.dispose();
  }
  for(let i=0;i<=64;i++){
    const f=i/64, a=3-2*f,b=1+2*f;
    const lo=(1-f)/a,hi=f/b;
    const taps=[a*lo,a*(1-lo),b*(1-hi),b*hi];
    const expected=[1-f,2-f,1+f,f];
    assert.ok(taps.every((w,j)=>Math.abs(w-expected[j])<1e-12));
    assert.ok(Math.abs((taps[2]+2*taps[3]-taps[0])/4-f)<1e-12);
  }
});

test('a face the sun only grazes looks up its shadow further off itself',()=>{
  const material=new T.MeshStandardMaterial();
  createDaylight({value:new T.Vector3()}).attach(material);
  const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
  material.onBeforeCompile(shader);
  const found=shader.vertexShader.match(/shadowNormalBias \* \( ([\d.]+) - ([\d.]+) \* pow2\( dot\( shadowWorldNormal,/);
  assert.ok(found);
  const [,most,less]=found.map(Number),step=x=>.021*(most-less*x*x);
  // The filter reaches a texel and a half of five centimetres to either side.
  for(let x=0;x<=1;x+=.05)assert.ok(step(x)>=.075*Math.sqrt(1-x*x)*.99,'too close at '+x);
  assert.ok(step(0)>.09);assert.ok(Math.abs(step(1)-.021)<1e-9);
});
