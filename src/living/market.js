import {declareRole} from '../core/roles.js';
import {surfaceRelief} from '../materials/relief.js';
// Market scenes. Units are metres. The displayed vessel is patterned after
// Met 17.230.15, a hydria attributed to the Orpheus Painter (see ATTRIBUTIONS).
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mx_noise_float, positionGeometry, sin, smoothstep, texture } from 'three/tsl';
import { loadStallLight } from './stall-light.js';
import {garlandStall} from './garland-stall.js';
import { gardenMesh } from './market-garden.js';
import { timberStand, loadContact } from './trestle.js';
import { streetOlive,oliveBed } from '../world/sacred_olive.js';
import {createMarketGoats} from './market-goats.js';
export {goatMaterial,kidPlacements,createMarketGoats} from './market-goats.js';

const {sin:s,cos:c,PI} = Math, tau=2*PI;
const v = (x,y,z)=>new T.Vector3(x,y,z);
const tube=(pts,r,steps=10,sides=6)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts),steps,r,sides);
const flowers=[0xd73a29,0xc36929,0xffedb2,0xba4939,0x8f74bb];

export function hydriaGeometry() {
  // Radius, height and centreline of the painted bands, in photo coordinates
  // measured on a 650px-wide reference. Project only the front view. There
  // is no back view in this image, so continue the black slip around the rear.
  const profile = [
    [79,604],[84,601],[85,596],[85,591],[86,587],[86,580],[83,577],[80,574],[67,572],[62,570],[61,563],[61,551],
    [76,545],[110,520],[141,492],[161,458],[180,420],[189,396],
    [193,386],[195,372],[198,350],[200,321],[199,290],[194,262],
    [188,238],[173,218],[146,202],[115,193],[81,186],[70,177],
    [63,164],[59,156],[58,126],[64,105],[92,102],[97,101],[103,97],[103,91],[103,86],
    [100,83],[68,83],[63,86],[54,106],[50,164],[60,185],[116,212],[1,271]
  ];
  // The Met records 42.49 cm height and 31 cm diameter (17.230.15).
  // Scale the horizontal plane after shaping the grips. Keep the photograph
  // in its own coordinate system, including the three-quarter turn at the rim.
  const scale=.4249/521, radial=.31/(2*200*scale);
  const outline=profile.map(([r,h])=>new T.Vector2(r*scale,(604-h)*scale));
  // Duplicate vertices on the meridians. No triangle should interpolate
  // from the last visible figure all the way across the museum image.
  const halves=[false,true].map(rear=>{
    const start=rear?PI*.5:-PI*.5;
    const body=new T.LatheGeometry(outline,80,start,PI);
    const {uv,position:p}=body.attributes;
    for(let i=0;i<uv.count;i++){
      const a=start+uv.getX(i)*PI,j=i%profile.length,[r,h]=profile[j];
      const x=328+(h<218?.74:.933)*r*s(a);
      const y=h+(.13+.000065*h)*r*Math.abs(c(a));
      if(j>=profile.length-7)uv.setXY(i,.455+.023*s(a),.253+.011*c(a));
      else if(rear){
        uv.setXY(i,.49+.084*s(a),.249+.03*c((h-396)*.012));
      }else uv.setXY(i,x/650,1-y/650);
      // Very small lateral runout of the thrown body. Preserve foot height.
      const d=(.00054*s(3*a+h*.018)+.00026*c(5*a-h*.045))*Math.min(1,(604-h)/15);
      p.setXYZ(i,p.getX(i)+d*s(a),p.getY(i),p.getZ(i)+d*c(a));
    }
    return body;
  });
  const base=new T.LatheGeometry([[.0001,.0035],[.052,.0035],[.056,.0001],[79*scale,0]]
    .map(([r,h])=>new T.Vector2(r,h)),160);
  const pieces=[...halves,base];
  function handle(path,radius){
    const g=tube(path,radius,32,16);
    const {uv,position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i), angle=tau*uv.getY(i);
      const join=Math.exp(-Math.min(u,1-u)*13);
      const relief=radius*(1.06*join+.04*s(5*angle+u*2)-.083*c(2*angle)+.03*s(15*u));
      p.setXYZ(i,p.getX(i)+n.getX(i)*relief,p.getY(i)+n.getY(i)*relief,p.getZ(i)+n.getZ(i)*relief);
      uv.setXY(i,.357+.27*u,.262+.019*c(angle));
    }
    g.computeVertexNormals();
    // The duplicated last vertex closes the texture seam. Recomputing
    // normals after shaping the grip leaves two one-sided surface normals
    // along it. Use one tangent plane for both the bake and the specular.
    const stride=g.parameters.radialSegments+1;
    const seam=new T.Vector3(),other=new T.Vector3();
    for(let i=0;i<p.count;i+=stride){
      const j=i+stride-1;
      seam.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,j)).normalize();
      n.setXYZ(i,seam.x,seam.y,seam.z);
      n.setXYZ(j,seam.x,seam.y,seam.z);
    }
    pieces.push(g);
  }
  for(const dir of [-1,1]){
    const loop=[[.106,.219,.064],[.148,.233,.075],[.183,.252,.062],[.196,.28,.012],[.183,.262,-.051],[.147,.242,-.077],[.095,.223,-.071]];
    handle(loop.map(([x,y,z])=>v(dir*x,y,z)),.014);
  }
  handle([v(0,.317,-.099),v(0,.359,-.122),v(0,.392,-.095),v(0,.397,-.047)],.013);
  const attr=base.attributes.uv;
  for(let i=0;i<attr.count;i++)attr.setXY(i,.47+.044*attr.getX(i),.257+.009*attr.getY(i));
  const vessel=mergeGeometries(pieces,false);
  vessel.scale(radial,1,radial);
  // The last row of a lathe can inherit the length of the final profile
  // segment. Offset all transfer probes by the same physical distance.
  vessel.normalizeNormals();
  return vessel;
}

// The flower jar stands on the visible road apron. The bunch is authored
// in the coordinate system of the table, which can sit below that apron.
// Leave the mouth below its first leaves and seat the foot on the paving.
export function flowerJar(floor,ground=floor){
  const x=221.65,z=59.81;
  const bottom=ground(x,z)-.016,rim=floor(x,z,'stall')+.476,h=rim-bottom;
  const red=0xba5b32,slip=0x281d19,russet=0x873820,pale=0xd88e53;
  // Pairs of closely spaced courses give the brushed bands a clean edge.
  const rows=[
    [.001,.014,slip],[.065,.013,slip],[.075,0,slip],[.086,.009,slip],
    [.087,.054,slip],[.083,.063,slip],[.072,.069,slip],[.071,.076,red],
    [.078,.096,red],[.093,.132,red],[.109,.170,slip],[.110,.174,slip],
    [.111,.177,red],[.116,.188,red],[.117,.191,slip],[.122,.204,slip],
    [.123,.207,red],[.137,.25,red],[.15,.31,red],[.16,.377,red],
    [.166,.455,red],[.167,.468,red],[.167,.471,slip],[.168,.484,slip],
    [.168,.487,pale],[.168,.493,pale],[.168,.496,slip],[.168,.516,slip],
    [.168,.519,red],[.166,.567,red],[.16,.631,red],[.16,.634,slip],
    [.157,.654,slip],[.156,.657,pale],[.155,.665,pale],[.155,.668,slip],
    [.153,.68,slip],[.152,.683,red],[.142,.716,red],[.13,.744,red],
    [.108,.777,red],[.092,.796,red],[.085,.808,red],[.084,.811,slip],
    [.079,.834,slip],[.078,.846,slip],[.078,.849,russet],[.079,.915,russet],
    [.081,.941,russet],[.082,.944,slip],[.094,.95,slip],[.097,.961,slip],
    [.097,.988,slip],[.094,.997,slip],[.089,1,slip],[.074,1,slip],
    [.071,.993,slip],[.070,.957,slip],[.067,.94,slip],[.001,.935,slip],
  ];
  const body=new T.LatheGeometry(rows.map(([r,t])=>new T.Vector2(r,h*t)),48);
  const {position:p}=body.attributes,paint=new T.Color(),color=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const row=i%rows.length,[r,t,base]=rows[row],a=tau*body.attributes.uv.getX(i);
    const radius=r+.00061*s(3*a+3*t)+.00047*c(5*a+4*t);
    p.setXYZ(i,radius*s(a),h*t+.00077*s(2*a+11*t)*t,radius*c(a));
    const foot=.49+.51*T.MathUtils.smoothstep(t,.034,.164);
    const shade=1+.065*c(4*a+20*t)+.046*s(117*t+.21*s(7*a));
    paint.setHex(base).multiplyScalar(shade*foot*(row>55?.46:1)).toArray(color,i*3);
  }
  body.setAttribute('color',new T.BufferAttribute(color,3));
  const parts=[body];
  for(const side of [-1,1]){
    const path=[[.077,.899],[.134,.938],[.181,.878],[.183,.742],[.149,.669]];
    const loop=tube(path.map(([r,t])=>v(r*side,h*t,0)),.012,18,9);
    const {position:p,normal:n,uv}=loop.attributes,pigment=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const t=uv.getX(i),join=Math.exp(-Math.min(t,1-t)*13);
      const d=.012*(.64*join+.06*c(2*tau*uv.getY(i)));
      p.setXYZ(i,p.getX(i)+d*n.getX(i),p.getY(i)+d*n.getY(i),p.getZ(i)+d*n.getZ(i));
      paint.setHex(slip).multiplyScalar(1-.39*join).toArray(pigment,i*3);
    }
    loop.setAttribute('color',new T.BufferAttribute(pigment,3));
    parts.push(loop);
  }
  const g=mergeGeometries(parts).rotateY(.29).translate(x,bottom,z);
  g.attributes.uv.array.fill(0);
  return g.toNonIndexed();
}

export function market(group,floor,world,batch,post,reeds,tripodsGround=floor,goats=[]) {
  const street=batch(37), agora=batch(845);
  const foundation=(x,z)=>floor(x,z,'stall');
  const fence=(x,z,r,h)=>{
    const y=floor(x,z);
    world.addCylinder({cx:x,cz:z,radius:r,minY:y-.05,maxY:y+h,tag:'market',blocksCamera:false});
  };
  const supports=[];
  // A peeled pole is bowed slightly and retains the grain around the
  // circumference. Lashings sit proud of it and follow a continuous helix.
  function stake(b,x,z,top){
    const base=foundation(x,z),h=top-base;
    const pole=new T.CylinderGeometry(.055,.081,h+.24,22,18).toNonIndexed();
    const {uv,position:p}=pole.attributes;
    const tint=new T.Color(),pigments=new Float32Array(3*p.count);
    const knots=new Float32Array(2*p.count);
    for(let i=0;i<p.count;i++){
      const Y=p.getY(i)+h*.5-.02,angle=Math.atan2(p.getX(i),p.getZ(i));
      const shape=1+.026*s(5*angle+Y)+.016*c(7*angle-.7*Y);
      const bow=s(PI*Y/h);
      p.setXYZ(i,x+p.getX(i)*shape+.012*bow*s(x),base+Y,z+p.getZ(i)*shape+.009*bow*c(z));
      uv.setXY(i,.39*uv.getX(i)+.097*x,.68*Y+.157*z);
      tint.setHex(0xd7a679).multiplyScalar((.88+.09*c(angle*8+Y*.65))*(.63+.37*T.MathUtils.smoothstep(Y,0,.4)));
      tint.toArray(pigments,3*i);
      knots.set([.014,.012],2*i);
    }
    pole.setAttribute('color',new T.BufferAttribute(pigments,3));
    pole.setAttribute('uv1',new T.BufferAttribute(knots,2));
    supports.push(pole);
    for(const [start,rad,count] of [[.19,.086,5],[h-.106,.064,8]]){
      const line=Array.from({length:count*16+1},(_,i)=>{
        const a=tau*i/16, Y=start+.014*i/16, bow=s(PI*Y/h);
        return v(x+rad*s(a)+.012*bow*s(x),base+Y+.002*c(3*a),z+rad*c(a)+.009*bow*c(z));
      });
      b.solid(tube(line,.0076,count*16,6),start<1?0x987244:0xb99154);
    }
    world.addCylinder({cx:x,cz:z,radius:.09,minY:base,maxY:top,tag:'rehearsal:post'});
    return v(x,top,z);
  }
  // Weave a shade between four supports. Stretched selvages sag less than
  // the centre and the hanging edge flutters independently of the tensioned roof.
  function awning(b,x,z,w,d,height,rise,tint) {
    const y=foundation(x,z)+height;
    const anchor=(i,j)=>stake(b,x+i*w,z+j*d,y+rise*i+.09*j);
    const a=anchor(0,0), r=anchor(1,0), e=anchor(0,1), f=anchor(1,1);
    for(const [u,t] of [[a,e],[a,r],[e,f],[r,f]]) {
      const mid=u.clone().lerp(t,.5);
      mid.y-=.035;
      b.solid(tube([u,mid,t],.038,10,8),0x704424);
    }
    const top=(u,t)=>{
      const sag=s(PI*t), arch=s(PI*u);
      const ripple=.055*s(t*PI*14+.51*s(6*u))+.018*c(t*PI*29-3*u);
      return v(x+u*w,y+u*rise+t*.09-.034*sag-.205*arch-.18*arch*sag+ripple*arch,z+t*d);
    };
    const drape=(k,t)=>top(0,t).add(v(-(.052+.048*s(23*t))*k-.06*s(k*PI),-k*(.244+.032*c(14*t*PI)+.021*s(4*t)),.028*k*c(11*t)));
    for(let i=0;i<84;i++){
      const t=i/84,u=(i+1)/84;
      const dye=i%12, selvedge=i<3||i>80;
      const shade=selvedge?0x56372c:dye<2?0xe8c687:dye===3?0xbb7838:tint;
      for(let j=0;j<24;j++){
        const k=j/24,l=(j+1)/24;
        b.blade(top(k,t),top(k,u),top(l,u),top(l,t),shade,.15*s(k*PI),.15*s(l*PI));
      }
      for(let j=0;j<10;j++){
        const k=j/10,l=(j+1)/10;
        const band=j===6||j===9||(j===4&&i%4<2);
        b.blade(drape(k,t),drape(k,u),drape(l,u),drape(l,t),band?0xf0b45e:tint,k*.34,l*.34);
      }
      if(i%2===0){
        const pt=drape(1,t);
        b.blade(pt,pt.clone().add(v(0,0,.016)),pt.clone().add(v(.01,-.084,.022)),pt.clone().add(v(.01,-.081,.01)),0xe2b067,.34,.49);
      }
    }
    return [a,e,r,f];
  }
  const [,front,back,f]=awning(street,221.33,57.13,2.24,2.42,2.89,.58,0x923526);
  // A braced wing off the south end of the existing stand. The aisle
  // stays open. Its free edge throws a moving boundary across the fruit.
  function shadeWing(a,b) {
    const near=a.clone().add(v(-.67,-.31,-.036));
    const far=near.clone().add(v(.057,.088,1.51));
    const wall=b.clone().add(v(.105,-.23,1.43));
    for(const [u,t,rad] of [[a,far,.031],[a,near,.029],[near,far,.018],[b,wall,.03],
      [far,wall,.013],[a.clone().add(v(0,-.76,0)),far.clone().lerp(a,.42),.027]]){
      street.solid(tube([u,u.clone().lerp(t,.5),t],rad,3,8),0x684529);
    }
    const cloth=(u,t)=>{
      const edge=near.clone().lerp(far,t),back=b.clone().lerp(wall,t);
      const pos=edge.lerp(back,u);
      pos.y+=.018+s(PI*u)*(-.194-.094*s(PI*t)+.039*s(24*t+1.2*c(9*u))+.012*c(47*t+2*u));
      pos.x+=.018*s(13*t)*s(t*PI)*(1-u);
      return pos;
    };
    for(let i=0;i<54;i++){
      const t=i/54,l=(i+1)/54;
      for(let j=0;j<34;j++){
        const u=j/34,k=(j+1)/34;
        const dye=(i===0||i===53||j===0)?0x633427:
          (i===2||i===51||j===2)?0xe0b477:
          (i===4||i===49||j===4)?0x88442a:i%18<2?0xd8a265:0x963b2b;
        street.blade(cloth(u,t),cloth(u,l),cloth(k,l),cloth(k,t),dye,.083*s(PI*u),.083*s(PI*k));
      }
    }
  }
  shadeWing(front,f);
  // Myrtle boughs drying in the lee of the house, clusters of fruit beneath.
  function festoon(b,a,e,count){
    const p=a.clone().lerp(e,.5);
    p.y-=.31;
    const cord=new T.CatmullRomCurve3([a,p,e]);
    b.solid(new T.TubeGeometry(cord,20,.014,5),0x604327);
    for(let i=0;i<count;i++){
      const tip=cord.getPoint(i/count);
      b.spray(tip,.19+b.rand()*.115,i%4===0?flowers:null);
      if(i%4!==1)continue;
      const shade=i%3?[0x53304b,0x45263e,0x342334]:[0x9d9b47,0x888f39,0xcaba67];
      for(let j=0;j<29;j++){
        const angle=j*2.4,rad=(29-j)*.002;
        b.solid(new T.IcosahedronGeometry(.023+b.rand()*.006,0)
          .translate(tip.x+c(angle)*rad,tip.y-.09-j*.0076,tip.z+s(angle)*rad),shade[j%3]);
      }
    }
  }
  festoon(street,front,f,25);
  festoon(street,back,f,22);
  const reedMaterial=new T.MeshStandardNodeMaterial({vertexColors:true,roughness:.86});
  function basket(b,x,y,z,floral){
    // A solid lining keeps the silhouette beyond the close-up detail range.
    const detailed=!!reeds;
    if(detailed){
      const shell=new T.Mesh(reeds,reedMaterial);
      shell.position.set(x,y,z);
      shell.rotation.y=floral?0:1.43;
      shell.name='Tripods:reeds';
      declareRole(shell,{thin:250});
      shell.userData.noMerge=true;
      shell.userData.streetDetailMaxDist=19;
      shell.castShadow=shell.receiveShadow=true;
      group.add(shell);
    }else{
      for(let i=0;i<=10;i++)b.solid(new T.TorusGeometry(.138+.008*i,.012,5,26).rotateX(PI/2).translate(x,y+.012+i*.017,z),[0xa77237,0xc59858,0xdba867][i%3]);
      for(let i=0;i<19;i++){
        const q=i*tau/19;
        b.solid(new T.CylinderGeometry(.008,.011,.208,4).rotateX(.45).rotateY(q).translate(x+.176*s(q),y+.105,z+.176*c(q)),0x7f512e);
      }
    }
    if(detailed){
      // Leave room below the rim. The lower fruits rest on the lining.
      const liner=new T.LatheGeometry([[.0001,.002],[.126,.003],[.197,.153],[.203,.174],[.193,.172],[.17,.134],[.001,.139]]
        .map(([r,h])=>new T.Vector2(r,h)),48).translate(x,y,z);
      b.solid(liner,(uv,i)=>uv.getY(i)>.54?0x311f12:0x674328);
    }else b.solid(new T.CylinderGeometry(.208,.139,.157,32).translate(x,y+.081,z),0x5b4124);
  }
  const timber=timberStand(group,foundation,fence,supports);
  const stand=timber.position.y;
  basket(street,222.862,stand,59.97,false);
  basket(street,222.421,stand,59.97,true);
  street.detail(flowerJar(floor,tripodsGround));
  group.add(gardenMesh(stand,foundation(221.65,59.81)));
  fence(221.65,59.81,.22,.7);
  agora.detail(garlandStall(floor,world));
  const tree=streetOlive(tripodsGround);
  group.add(tree);
  fence(tree.position.x,tree.position.z,.55,3.1);
  oliveBed(street,tree,tripodsGround);
  group.add(street.mesh('Tripods:fruit-vendor',{runs:'fittings'}),agora.mesh('Agora:garland-stall',{thin:125,front:'none'}));
  const ready=[];
  if(typeof window!=='undefined' && typeof window.Image==='function') {
    ready.push(new T.TextureLoader().loadAsync('/external_assets/market/hydria-250552.jpg').then(map=>{
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=8;
      const mat=new T.MeshStandardNodeMaterial({map,color:0xb99c88,roughness:.59});
      // A burnished surface with small variations from throwing and firing.
      const ring=sin(positionGeometry.y.mul(690).add(mx_noise_float(positionGeometry.mul(56)).mul(1.4)));
      const clay=mx_noise_float(positionGeometry.mul(450));
      // In the source photo the red channel separates reserved clay from
      // dark slip. The figures should scatter more light than the burnish.
      const reserved=smoothstep(.08,.58,texture(map).r);
      mat.roughnessNode=reserved.mul(.205).add(.402)
        .add(mx_noise_float(positionGeometry.mul(28)).mul(.072)).add(clay.mul(.061)).clamp(.32,.72);
      mat.normalNode=surfaceRelief(ring.mul(.26).add(clay),.000068,.115);
      const jar=new T.Mesh(hydriaGeometry(),mat);
      jar.name='Orpheus Painter:hydria';
      declareRole(jar,{look:'hydria'});
      jar.position.set(221.995,stand,59.99);
      jar.rotation.y=-1.01;
      jar.castShadow=jar.receiveShadow=true;
      jar.userData.noMerge=true;
      jar.userData.streetDetailMaxDist=38;
      group.add(jar);
      group.userData.hydria = jar.uuid;
      const shells=group.children.filter(o=>o.name==='Tripods:reeds');
      const plants=group.getObjectByName('Tripods:market-garden');
      const ambient=shells.length===2 && loadStallLight([jar,plants,timber,...shells]);
      return Promise.all([loadContact(timber),ambient]);
    }));
    if(goats)ready.push(new GLTFLoader().loadAsync('/external_assets/market/kid.glb').then(gltf=>{
      const geo=gltf.scene.getObjectByProperty('isMesh',true).geometry;
      for(const kid of createMarketGoats(geo,floor,tripodsGround)){
        group.add(kid);
        goats.push(kid);
        fence(kid.position.x,kid.position.z,kid.scale.x*.396,kid.scale.x*.77);
      }
    }));
  }
  return Promise.all(ready.map(p=>p.catch(e=>console.warn('Could not load market object',e))));
}
