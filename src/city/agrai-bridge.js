// Timber borne by two low abutments and a trestle. The railing and
// structure are kept outside the walking mesh, so a foot probe cannot
// climb onto the handrail or a submerged support.
import {openBelow} from '../world/ground.js';
import {Group,Mesh,MeshStandardMaterial,Float32BufferAttribute,Vector3} from 'three/webgpu';
import {agraiCrossing} from './agrai.js';
import {MeshBuilder,boxC,tube} from '../arch/geom.js';
import {getPbrSet} from '../materials/pbr_textures.js';
import {marbleMaterial} from '../materials/marble.js';
import {mulberry32} from '../core/rng.js';
import {declareRole} from '../core/roles.js';

// The timber photograph runs lengthwise in V. Give each piece a fresh
// cut from it, following the plank or brace through its local transform.
function timberChart(m){
  const uv=[],at=new Vector3(),grain=new Vector3(),across=new Vector3();
  const p=new Vector3(),n=new Vector3(),end=new Vector3();
  function cut(x,y,z,w,h,d,bevel=0){
    const start=m.count;
    boxC(m,x,y,z,w,h,d,bevel);
    at.set(x,y,z).applyMatrix4(m.m);
    const axis=w>=Math.max(h,d)?0:h>d?1:2;
    grain.set(0,0,0).setComponent(axis,1).transformDirection(m.m);
    end.set(0,0,0).setComponent((axis+1)%3,1).transformDirection(m.m);
    const u=(start*.3167)%1,v=(start*.7319)%1;
    for(let i=start;i<m.count;i++){
      p.fromArray(m.P.a,3*i).sub(at);
      n.fromArray(m.N.a,3*i);
      const along=Math.abs(n.dot(grain))>.95?end:grain;
      across.crossVectors(along,n).normalize();
      uv.push(u+p.dot(across)*.76,v+p.dot(along)*.61);
    }
  }
  return {cut,uv};
}

export function buildAgraiBridge(height){
  const p=agraiCrossing(height),{x,y,z,rotY,half,bank,span,tread,steps}=p;
  const walk=new Group(),frame=new Group(),rand=mulberry32(406084);
  for(const group of [walk,frame]){
    group.name=group===walk?'agrai:walk':'agrai:frame';
    group.position.set(x,y,z);group.rotation.y=rotY;
  }
  const boards=new MeshBuilder(),stone=new MeshBuilder(),poros=new MeshBuilder();
  const wood=new MeshBuilder(),cord=new MeshBuilder();
  const surface=timberChart(boards),frameWood=timberChart(wood);
  const board=.095,beam=.272;
  // A thin continuous bed in the plank joints stops light and foot rays.
  surface.cut(0,-.046,0,half*2-.02,.062,span*2-.025);
  for(let i=0;i<36;i++){
    const pitch=2*span/36;
    surface.cut(0,-board/2,(i+.5)*pitch-span,2*half+rand()*.026,board,pitch-.005,.005);
  }
  for(const u of [-1.12,-.56,0,.56,1.12])
    frameWood.cut(u,-board-beam/2,0,.18,beam,2*span-.08,.006);

  // Stone seats extend through the bank into the bed. Each return of the
  // stair is founded below the low side of its corresponding tread.
  for(const side of [-1,1]){
    const v=side*(bank+.54);
    const bottom=Math.min(p.ground(-1.6,v),p.ground(1.6,v),p.ground(0,v))-y-.46;
    const seat=-board-beam,rows=Math.max(1,Math.ceil((seat-bottom)/.40));
    const dh=(seat-bottom)/rows;
    // Close the narrow joints below the centre beam, including the end
    // visible from the other bank.
    boxC(poros,0,(seat+bottom)/2-.006,v,3.24,seat-bottom-.012,1.17);
    for(let j=0;j<rows;j++){
      const n=2+j%2,w=(3.34+.073*j)/n;
      for(let k=0;k<n;k++)
        boxC(poros,(k-(n-1)*.5)*w,seat-(j+.5)*dh,v,w-.006,dh,1.212+.062*j,.013);
    }
    for(const u of [-1.461,1.461])boxC(poros,u,seat/2,v,.218,-seat,1.17,.013);
  }
  for(const {v,top,footing} of steps){
    const bottom=footing-.42,dh=top-bottom-.11;
    const joint=(rand()-.5)*.7;
    boxC(poros,0,bottom+dh/2,v,2*half+.31,dh,tread-.003,.007);
    boxC(stone,0,top-.067,v,half*2-.013,.11,tread);
    for(const [a,b] of [[-half,joint],[joint,half]])
      boxC(stone,(a+b)/2,top-.059,v,b-a-.005,.118,tread-.004,.006);
    for(const side of [-1,1])
      boxC(poros,side*(half+.11),top+.068,v,.217,.386,tread-.003,.009);
  }

  // Tie beam and raking braces support the middle span above the stream.
  frameWood.cut(0,-.473,0,2.79,.212,.24,.007);
  for(const s of [-1,1]){
    const u=s*1.075,base=p.ground(u,0)-y-.38;
    frameWood.cut(u,(base-.575)*.5,0,.176,-.575-base,.191,.007);
    for(const side of [-1,1]){
      wood.push().translate(u,-.691,side*.463).rotateX(-side*.597);
      frameWood.cut(0,0,0,.133,.135,1.127,.004);
      wood.pop();
    }
    const edge=s*(half-.105);
    frameWood.cut(edge,.046,0,.139,.092,span*2,.006);
    frameWood.cut(edge,.884,0,.098,.096,span*2,.008);
    for(let j=-3;j<=3;j++){
      const v=j*(span-.15)/3;
      frameWood.cut(edge,.45,v,.104,.791,.114,.005);
      for(const k of [-.5,.5])tube(cord,(t,a)=>{
        const phi=t*Math.PI*2;
        a[0]=edge+.067*Math.cos(phi);a[1]=.848+.097*Math.sin(phi);a[2]=v+.019*k;
      },.009,10,4);
    }
  }

  const {map,normalMap,roughnessMap}=getPbrSet('rough_wood');
  const timber=new MeshStandardMaterial({map,normalMap,roughnessMap,color:0x947d66,roughness:.9});
  timber.normalScale.setScalar(.52);timber.name='agrai:timber';
  const hemp=new MeshStandardMaterial({color:0x9b8153,roughness:.93});
  hemp.name='agrai:hemp-rope';
  const limestone=marbleMaterial({variant:'poros',tint:0xbca883,roughness:.88});
  function batch(group,m,material,name,chart){
    const geo=m.geometry(),a=geo.attributes.position,n=geo.attributes.normal;
    const uv=chart?.uv??new Float32Array(a.count*2);
    if(!chart)for(let i=0;i<a.count;i++){
      const across=Math.abs(n.getY(i))>.54;
      uv[2*i]=.59*(across?a.getX(i):a.getX(i)+a.getZ(i));
      uv[2*i+1]=.59*(across?a.getZ(i):a.getY(i));
    }
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    const mesh=new Mesh(geo,material);
    mesh.name='agrai:'+name;if(material===timber)declareRole(mesh,{front:'opening'});
    if(group===walk)mesh.userData.walkable=true;
    if(name==='deck')openBelow(mesh).userData.tread='wood';
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  batch(walk,boards,timber,'deck',surface);
  if(!stone.empty)batch(walk,stone,limestone,'steps');
  batch(frame,poros,limestone,'abutments');
  batch(frame,wood,timber,'trestle',frameWood);
  batch(frame,cord,hemp,'lashings');
  return {walk,frame};
}
