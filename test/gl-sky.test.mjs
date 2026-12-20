import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {alignShadow,createDaylight} from '../src/core/gl-daylight.js';
import {createAtticSky,skyPlacement,panoramaBearing} from '../src/core/gl-sky.js';
import {computeAthensSkyState,azAltToThreeDir} from '../src/geo/ephemeris.js';
import {updateSkyFromSolarAltitude} from '../src/core/webgpu_sky.js';

const weather={rainIntensity:{value:0},mistBoost:{value:0}};
const solar=hour=>computeAthensSkyState({localSolarHour:hour});

test('the solar image and key share the same bearing and the horizon stays horizontal',()=>{
  const plate=new T.Texture(), sky=createAtticSky(plate,weather),u=sky.uniforms;
  const sea=new T.Vector3(0,0,-1);
  assert.equal(sky.mesh.frustumCulled,false);
  assert.equal(sky.mesh.material.depthWrite,false);
  assert.equal(plate.wrapS,T.RepeatWrapping);
  assert.equal(u.rain,weather.rainIntensity);
  assert.equal(u.mist,weather.mistBoost);
  let matches=0;
  for(let hour=0;hour<24;hour+=.25){
    const state=solar(hour),{dir,altitudeDeg}=state.sun;
    const yaw=sky.setSun(state,updateSkyFromSolarAltitude(dir,altitudeDeg));
    assert.equal(yaw,skyPlacement(state.sun).yaw);
    assert.ok(Math.abs(sea.clone().applyMatrix3(u.plateRotation.value).y)<1e-9);
    assert.deepEqual(u.moonRay.value.toArray(),state.moon.dir);
    assert.ok(u.lift.value>0 && u.lift.value<2.1);
    assert.ok(u.sunPower.value>=0 && u.sunPower.value<=1);
    if(altitudeDeg<-1)assert.equal(u.sunPower.value,0);
    if(altitudeDeg<29 || altitudeDeg>62)continue;
    const centre=u.sunRay.value.clone();
    centre.y*=u.lift.value;
    centre.normalize().applyMatrix3(u.plateRotation.value);
    assert.ok(centre.distanceTo(new T.Vector3(...azAltToThreeDir(panoramaBearing,48)))<1e-6);
    matches++;
  }
  assert.ok(matches>10);
  sky.dispose();
  plate.dispose();
  const clear=createAtticSky(null,weather);
  assert.equal(clear.uniforms.hasPlate.value,false);
  clear.dispose();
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
    const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    const source=shader.fragmentShader;
    const hook=source.indexOf('directLight.color*=acTransmission');
    assert.ok(hook>source.indexOf('getDirectionalLightInfo('));
    assert.ok(hook<source.indexOf('RE_Direct(',hook));
    assert.equal(source.includes('// petals'),expanded);
    assert.equal(shader.uniforms.acOrigin,field.uniforms.acOrigin);
    assert.equal(source.match(/directLight.color\*=acTransmission/g).length,1);
    material.dispose();
  }
  field.update(dir,1,4);assert.equal(field.uniforms.acStrength.value,0);
  field.update(dir,0,.23);assert.equal(field.uniforms.acStrength.value,0);
});

test('four hardware PCF samples reproduce the interpolated tent without a screen-space pattern',()=>{
  for(const clouds of [true,false]){
    const material=new T.MeshStandardMaterial();
    createDaylight({value:new T.Vector3()},clouds).attach(material);
    const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader};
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
