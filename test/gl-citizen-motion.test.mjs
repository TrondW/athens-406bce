import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,BufferAttribute,InstancedBufferAttribute,Mesh,InstancedMesh,MeshStandardMaterial,ShaderLib,Vector4} from 'three';
import {uniform} from 'three/tsl';
import {createCitizenPbrPartMaterial} from '../src/living/crowds.js';
import {expression} from '../src/living/acting.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';

const rig={hero:true,lip:-.067,spacing:.031,eye:[0,1.56,.08],up:[0,1,0],side:[1,0,0],front:[0,0,1]};
const clock={value:1.23};

function part(slot,{portrait=rig,gaze=true,spec={},player=false}={}){
  const raw=new MeshStandardMaterial();
  raw.userData.portrait=portrait;
  const motionNode=player?uniform(new Vector4(0,2.1,1,0)):null;
  const playerPhase=player?uniform(0):null;
  const material=createCitizenPbrPartMaterial(raw,'mat_'+slot,{spec,motionNode,playerPhase,
    useGeoAttributes:!player,gazeNode:!player&&gaze});
  const geometry=new BoxGeometry();
  geometry.setAttribute('color',new BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3));
  if(player)return new Mesh(geometry,material);
  const attr=(name,n)=>geometry.setAttribute('aCit'+name,new InstancedBufferAttribute(new Float32Array(2*n),n));
  attr('Motion',4);
  if(gaze)attr('Gaze',3);
  for(const name of ['Hair','Skin','Him','Chiton'])attr(name,3);
  return new InstancedMesh(geometry,material,2);
}

function shader(material){
  const source={...(material.isMeshDepthMaterial?ShaderLib.depth:ShaderLib.standard),uniforms:{}};
  material.onBeforeCompile(source,{});
  const v=source.vertexShader;
  assert.doesNotMatch(v,/\b(?:undefined|NaN|Infinity)\b/);
  assert.equal(v.match(/vec3 acmPose\(/g).length,1);
  assert.equal(v.match(/transformed\+=acmDelta/g).length,1);
  assert.ok(v.indexOf('transformed+=acmDelta')>v.indexOf('#include <begin_vertex>'));
  assert.ok(v.indexOf('transformed+=acmDelta')<v.indexOf('#include <project_vertex>'));
  assert.equal(source.uniforms.acmTime,clock);
  return source;
}

test('featured parts share live speech, gaze, head anchors and shadow movement after GL conversion',()=>{
  const f=createGLFinishes({clock});
  const keys=new Set();
  for(const slot of ['skin','eyes','beard','brows','himation','prop_papyrus','prop_wood']){
    const portrait={...rig,groomed:true,tailored:slot==='himation'};
    const mesh=part(slot,{portrait});
    const motion=mesh.geometry.attributes.aCitMotion,gaze=mesh.geometry.attributes.aCitGaze;
    const lit=f.convert(mesh.material,mesh);
    attachBouncedLight(lit,{});
    const depth=mesh.customDepthMaterial;
    const color=shader(lit),shadow=shader(depth);
    assert.equal(mesh.geometry.attributes.aCitMotion,motion);
    assert.equal(mesh.geometry.attributes.aCitGaze,gaze);
    for(const s of [color,shadow]){
      assert.equal(s.uniforms.acmExpression,expression);
      assert.equal(s.uniforms.acmEye.value,portrait.eye);
      assert.match(s.vertexShader,/attribute vec4 aCitMotion;/);
      assert.match(s.vertexShader,/attribute vec3 aCitGaze;/);
      assert.match(s.vertexShader,/#define ACM_GAZE/);
      assert.match(s.vertexShader,/acmPose\(position,acmN,acmState,aCitGaze,acmTime\)/);
      if(slot==='skin'||slot.startsWith('prop_'))assert.match(s.vertexShader,/#define ACM_COPYIST/);
      if(slot==='himation')assert.match(s.vertexShader,/#define ACM_PANEL/);
      if(slot==='eyes'||slot==='skin')assert.equal(s.uniforms.acmSpacing.value,portrait.spacing);
      if(slot==='beard'||slot==='skin')assert.equal(s.uniforms.acmLip.value,portrait.lip);
    }
    const body=s=>s.vertexShader.slice(s.vertexShader.indexOf('attribute vec4 aCitMotion;'),s.vertexShader.indexOf('#include <batching_pars_vertex>'));
    assert.equal(body(color),body(shadow));
    assert.equal(depth.vertexColors,portrait.tailored);
    assert.match(color.fragmentShader,/agBounce\(enu,N\)/);
    assert.match(color.vertexShader,/objectNormal=acmN;/);
    keys.add(depth.customProgramCacheKey());
  }
  // Wood and papyrus deliberately share the one rigid forearm program.
  assert.equal(keys.size,6);
  f.dispose();
});

test('the lit sandals, skin and their shadows use the same ground correction',()=>{
  const f=createGLFinishes({clock});
  for(const slot of ['skin','leather','prop_wood']){
    const mesh=part(slot);
    const feet=new InstancedBufferAttribute(new Float32Array(8),4);
    mesh.geometry.setAttribute('aCitSoles',feet);
    const lit=f.convert(mesh.material,mesh);
    assert.equal(mesh.geometry.attributes.aCitSoles,feet);
    for(const mat of [lit,mesh.customDepthMaterial]){
      const {vertexShader:v}=shader(mat);
      assert.match(v,/attribute vec4 aCitSoles;/);
      assert.match(v,/d\.y\+=grade\*acmFade\(\.11,\.56,p.y\)/);
      assert.match(mat.customProgramCacheKey(),/ACM_SOLES/);
    }
  }
  f.dispose();
});

test('the hand and its load use one forearm transform, leaving the other props independent',()=>{
  const f=createGLFinishes({clock});
  for(const [carry,slots] of [['stick',['prop_wood']],['pitcher',['prop_bronze']],
    ['roll',['prop_papyrus','prop_wood']]]){
    for(const gaze of [true,false]){
      for(const slot of ['skin','prop_bronze','prop_wood','prop_papyrus','himation']){
        const mesh=part(slot,{portrait:{...rig,carry,longDrape:carry==='pitcher'},gaze});
        if(gaze)mesh.geometry.setAttribute('aCitSoles',new InstancedBufferAttribute(new Float32Array(8),4));
        const lit=f.convert(mesh.material,mesh);
        for(const mat of [lit,mesh.customDepthMaterial]){
          const v=shader(mat).vertexShader;
          const active=slot==='skin'||slots.includes(slot);
          assert.equal(v.includes('#define ACM_CARRY'),active,carry+' '+slot);
          assert.equal(v.includes('#define ACM_STICK'),active&&carry==='stick');
          assert.equal(v.includes('#define ACM_PITCHER'),active&&carry==='pitcher');
          if(carry==='pitcher'&&slot==='skin'){
            assert.match(v,/#if defined\(ACM_PITCHER\) && defined\(ACM_SKIN\)/);
            assert.match(v,/inset=\.034\*acmFade\(\.915,1\.044,p\.y\)/);
            assert.match(v,/grip=smoothstep\(\.196,\.204,p\.x-inset\)\*smoothstep\(\.795,\.828,p\.y\)\*acmFade\(1\.01,1\.18,p\.y\)/);
            assert.match(v,/anchor=vec3\(\.245,1\.052,-\.056\)/);
          }
          if(active){
            assert.match(v,/pivot\+acmPitch\(acmYaw\(p-anchor,yaw\),pitch\)-p,grip/);
            assert.match(mat.customProgramCacheKey(),/ACM_CARRY/);
          }
        }
      }
    }
  }
  f.dispose();
});

test('pooled wardrobe materials retain per-batch walk buffers and release the shared shadow program',()=>{
  const f=createGLFinishes({clock});
  const a=part('himation',{gaze:false,portrait:{...rig,longDrape:true}});
  const b=part('himation',{gaze:false,portrait:{...rig,longDrape:true}});
  const target=f.convert(a.material,a);
  assert.equal(f.convert(a.material,b),target);
  assert.notEqual(a.geometry.attributes.aCitMotion,b.geometry.attributes.aCitMotion);
  assert.equal(a.customDepthMaterial,b.customDepthMaterial);
  const s=shader(target);
  assert.match(s.vertexShader,/#define ACM_DRAPE true/);
  assert.doesNotMatch(s.vertexShader,/aCitGaze|#define ACM_PLAYER/);
  const named=part('himation',{portrait:{...rig,longDrape:true}});
  const close=f.convert(named.material,named);
  assert.notEqual(target.customProgramCacheKey(),close.customProgramCacheKey());
  assert.notEqual(a.customDepthMaterial.customProgramCacheKey(),named.customDepthMaterial.customProgramCacheKey());
  let released=0;
  a.customDepthMaterial.addEventListener('dispose',()=>released++);
  f.dispose();
  assert.equal(released,1);
});

test('avatar footfalls follow the controller clock while unrigged seats follow the chorus',()=>{
  const f=createGLFinishes({clock});
  const avatar=part('skin',{player:true});
  const {motionUniform,phaseUniform}=avatar.material.userData.citizen;
  const lit=f.convert(avatar.material,avatar);
  for(const target of [lit,avatar.customDepthMaterial]){
    const s=shader(target);
    assert.equal(s.uniforms.acmPhase,phaseUniform);
    assert.equal(s.uniforms.acmMotion,motionUniform);
    assert.match(s.vertexShader,/#define ACM_PLAYER/);
    assert.doesNotMatch(s.vertexShader,/aCitMotion|aCitGaze/);
  }
  const keys=new Set();
  for(const spec of [{seated:true},{role:'hoplite'},{}]){
    const actor=part('sculpted_citizen',{portrait:null,gaze:false,spec});
    const mat=f.convert(actor.material,actor);
    for(const target of [mat,actor.customDepthMaterial]){
      const s=shader(target);
      assert.doesNotMatch(s.vertexShader,/acmEye/);
      if(spec.seated){
        assert.match(s.vertexShader,/#define ACM_SEATED/);
        assert.equal(s.uniforms.acmChorus,actor.material.userData.citizen.chorusUniform);
      }
      if(spec.role)assert.match(s.vertexShader,/#define ACM_GUARD/);
      keys.add(target.customProgramCacheKey());
    }
  }
  assert.equal(keys.size,6);
  f.dispose();
});

test('a fitted long dress excludes the thigh from the open-hand motion',()=>{
  const f=createGLFinishes({clock});
  const actor=part('skin',{portrait:{...rig,longDrape:true}});
  const mat=f.convert(actor.material,actor);
  for(const target of [mat,actor.customDepthMaterial]){
    const s=shader(target);
    assert.match(s.vertexShader,/#define ACM_SKIRT/);
    assert.match(s.vertexShader,/mix\(bodyMotion,d,sleeve\)/);
  }
  const other=part('skin');
  const tunic=f.convert(other.material,other);
  for(const target of [tunic,other.customDepthMaterial]){
    const v=shader(target).vertexShader;
    assert.doesNotMatch(v,/#define ACM_SKIRT/);
    assert.match(v,/max\(smoothstep\(\.064,\.082,p\.z\),smoothstep\(\.969,\.991,p\.y\)\)\*smoothstep\(\.74,\.85,p\.y\)/);
    assert.match(v,/grip\*=sleeve/);
  }
  f.dispose();
});

test('the street lens includes peripheral bodies, incoming shadows and reflections',async()=>{
  const {Frustum,Matrix4,PerspectiveCamera,Vector3}=await import('three');
  const {showsStreetActor}=await import('../src/living/street-batch.js');
  const sun=new Vector3(0,1,0),raking=new Vector3(1,1,0).normalize();
  const camera=new PerspectiveCamera(50,16/9,.04,250);
  const frustum=new Frustum();
  camera.position.y=1.68;
  const update=()=>{
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  };
  update();
  assert.equal(showsStreetActor(frustum,0,0,-6,sun),true);
  assert.equal(showsStreetActor(frustum,0,0,4,sun),false);
  assert.equal(showsStreetActor(frustum,5.3,0,-6,sun),true);
  assert.equal(showsStreetActor(frustum,7.4,0,-6,sun),false);
  assert.equal(showsStreetActor(frustum,7.4,0,-6,raking),true);
  assert.equal(showsStreetActor(frustum,-7.4,0,-6,raking),false);
  camera.rotation.x=-.76;
  update();
  assert.equal(frustum.containsPoint(new Vector3(0,0,-7)),false);
  assert.equal(showsStreetActor(frustum,0,0,-7,sun),true);
  // Roll, pitch and a long lens stress the edges. Every direct sample
  // of actual body, reflected head and projected shade must survive.
  camera.fov=24;
  camera.updateProjectionMatrix();
  const points=Array.from({length:64},(_,i)=>new Vector3(7*Math.cos(i),0,7*Math.sin(i)));
  for(const tilt of [-.35,.16])for(const roll of [-.4,.25])for(let i=0;i<16;i++){
    camera.rotation.set(tilt,i*.39,roll,'YXZ');
    update();
    for(const p of points)for(const [dx,dy] of [[.68,.9],[0,2.27],[0,-1.99],[-2.52,0]]){
      if(frustum.containsPoint(p.clone().add(new Vector3(dx,dy,0))))
        assert.equal(showsStreetActor(frustum,p.x,p.y,p.z,raking),true);
    }
  }
});
