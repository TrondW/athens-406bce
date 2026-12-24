// Smoke standing over hearths and breakfast fires in still air: one upright
// card a plume, turned to the eye on the graphics card, all in one draw.
import * as THREE from 'three/webgpu';
import {declareFinish} from '../materials/finish.js';

/** list: [x, y, z, height, width at the top, how thick 0..1]. */
export function hearthSmoke(list,name='hearth smoke'){
  const m=new THREE.MeshBasicMaterial({name,color:0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  declareFinish(m,{kind:'plain'});m.userData.keepShader=true;
  const u={time:{value:0},thick:{value:1},tone:{value:new THREE.Color(.5,.5,.55)}};
  m.customProgramCacheKey=()=>'hearth-smoke-2';
  m.onBeforeCompile=s=>{
    s.uniforms.hsTime=u.time;s.uniforms.hsThick=u.thick;s.uniforms.hsTone=u.tone;
    s.vertexShader='attribute vec4 plume;uniform float hsTime;varying vec2 vPlume;varying vec2 vPlumeOwn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {
        vec3 hsFoot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vec2 hsTo=normalize(cameraPosition.xz-hsFoot.xz+vec2(1e-4));
        float hsUp=position.y,hsWide=plume.y*(.16+.84*pow(hsUp,.8));
        // It leans a little more the higher it stands, and sways slowly.
        float hsLean=plume.x*(.22*hsUp*hsUp+.030*hsUp*sin(hsTime*.31+plume.w*9.+hsUp*2.6));
        transformed=vec3(hsTo.y,0.,-hsTo.x)*(position.x*hsWide)+vec3(hsLean*.86,hsUp*plume.x,-hsLean*.5);
        vPlume=vec2(position.x*2.,hsUp);vPlumeOwn=plume.zw;
        // Nobody looks through a white wall: it thins out before the lens.
        vPlumeOwn.x*=smoothstep(3.5,13.,distance(cameraPosition.xz,hsFoot.xz));
      }`);
    s.fragmentShader=`uniform float hsTime,hsThick;uniform vec3 hsTone;varying vec2 vPlume;varying vec2 vPlumeOwn;
      float hsH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float hsN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsH(i),hsH(i+vec2(1,0)),f.x),mix(hsH(i+vec2(0,1)),hsH(i+vec2(1,1)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        {
          float hsY=pow(vPlume.y,.75);vec2 hsP=vec2(vPlume.x*(.5+1.5*hsY)+vPlumeOwn.y*31.,hsY*5.5-hsTime*.17);
          float hsRoll=.55*hsN(hsP*1.5)+.30*hsN(hsP*3.4+7.)+.15*hsN(hsP*7.);
          float hsX=vPlume.x+(hsRoll-.5)*1.1*hsY,hsEdge=smoothstep(1.,.12,abs(hsX))*smoothstep(1.,.78,abs(vPlume.x));
          float hsA=hsEdge*mix(.95,smoothstep(.28,.74,hsRoll),min(1.,hsY*2.4))*smoothstep(0.,.03,vPlume.y)*pow(1.-vPlume.y,1.25);
          diffuseColor=vec4(hsTone*(.88+.24*hsRoll),hsA*vPlumeOwn.x*hsThick);
        }`);
  };
  const g=new THREE.PlaneGeometry(1,1,1,14).translate(0,.5,0),mesh=new THREE.InstancedMesh(g,m,list.length),M=new THREE.Matrix4();
  g.setAttribute('plume',new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(([, , ,h,w,k],i)=>[h,w,k,(i*.618)%1])),4));
  const box=new THREE.Box3(),p=new THREE.Vector3();
  list.forEach(([x,y,z,h],i)=>{mesh.setMatrixAt(i,M.makeTranslation(x,y,z));box.expandByPoint(p.set(x-h*.3,y,z-h*.3)).expandByPoint(p.set(x+h*.4,y+h,z+h*.3))});
  mesh.boundingSphere=box.getBoundingSphere(new THREE.Sphere());mesh.name=name;mesh.castShadow=mesh.userData.castShadow=mesh.receiveShadow=false;mesh.renderOrder=31;
  return {mesh,u,update(t,thick=1){u.time.value=t;u.thick.value=thick;mesh.visible=thick>.01}};
}
