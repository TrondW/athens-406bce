// Interpretive dry fields outside the city. One broken line of stones
// follows a contour, with uncut grain or low fallow growth to one side.
// Layout is keyed to the plot in absolute metres, independent of travel.
import {declareFinish} from '../materials/finish.js';
import {grows} from '../plants/year.js';
import {BufferGeometry,Color,DataTexture,DoubleSide,Float32BufferAttribute,
  InstancedMesh,LinearFilter,LinearMipmapLinearFilter,MeshStandardMaterial,Object3D} from 'three';
import {species} from '../plants/species.js';
import {RNG} from '../core/rng.js';
import {LONG_WALLS,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {touchesBurialPlot} from '../city/kerameikos-plots.js';
import {nearFieldPath} from '../city/field-paths.js';
import {atticaGround} from './attica-ground.js';
import {filterStaticInstances} from './tree-batches.js';
import {layStone} from './solid-ground.js';
import {blockStone} from './great-grove.js';

const span=156,reach=163;
const walls=Object.values(LONG_WALLS);
const tones=[0x9a9484,0x837d72,0xa49c88,0x7a776d,0xada28b,0x8d8574];

// Three tillers share one narrow strip. Separate the fine awns and
// alternate the two ranks of kernels without adding per-seed geometry.
function barleyMap(){
  const w=128,h=512,data=new Uint8ClampedArray(w*h*4),rng=new RNG('Barley ears');
  // Fill transparent pixels with straw so the mip chain has no black rim.
  for(let i=0;i<data.length;i+=4){
    data[i]=202;data[i+1]=201;data[i+2]=196;
  }
  function stroke(x,y,r,light,green=0){
    for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(w-1,x+r);i++){
      const edge=(i-x)/r,k=4*(i+w*y);
      const q=light*(1-.31*edge*edge+.14*edge+rng.range(-.07,.07));
      data[k]=q*(1-green);
      data[k+1]=q;
      data[k+2]=q*(.81+.27*y/h);
      data[k+3]=255;
    }
  }
  for(const side of [-1,1,0]){
    const top=side===0?450:side<0?394:353;
    const axis=y=>64+side*(10+29*y/top)+5*Math.sin(.016*y+side);
    const tone=side===0 ? 1 : side<0 ? .89 : .76;
    for(let y=0;y<top;y++)stroke(axis(y),y,7.36-5.15*y/top,240*tone,.15*(1-y/top));
    for(let j=0;j<3;j++){
      const start=Math.floor(top*(.36+j*.15)),flip=j%2?1:-1;
      for(let y=0;y<81;y++){
        const t=y/81;
        stroke(axis(start+y)+flip*33*t*t,start+y,5.1*(1-t*t),157*tone,.24);
      }
    }
    for(let j=0;j<16;j++){
      const y=top-51+3*j,flip=j%2?1:-1;
      const length=rng.int(32,61),splay=rng.range(6,15);
      for(let i=0;i<length;i++){
        const t=i/length;
        stroke(axis(y)+flip*(7+splay*t),y+i+7,1.5-1.17*t,255);
      }
      for(let i=1;i<10;i++){
        const t=i/10;
        stroke(axis(y)+flip*(1+7*t),y+i,6.1*Math.sin(t*Math.PI),tone*(115+147*t));
      }
    }
  }
  const map=new DataTexture(new Uint8Array(data.buffer),w,h);
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// A tall culm bends under the ear and a second, shorter spray leans
// away from it. Cross the two at the root and twist towards the tips.
function grain(){
  const rng=new RNG('Attic barley');
  const pos=[],norm=[],rgb=[],uv=[],ix=[];
  for(let j=0;j<6;j++){
    const a=j*2.4,r=Math.sqrt(j/6)*.77;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    for(let i=0;i<2;i++){
      const h=rng.range(.76,1.14)*(i ? .78 : 1),u=a+i*1.95+rng.range(-.27,.27);
      const c=Math.cos(u),s=Math.sin(u),lean=rng.range(.091,.37)*(i?1.22:1);
      const gain=rng.range(.81,1.13),green=rng.range(.03,.29),twist=rng.range(-.81,.81);
      function row(run,y,w,v,q){
        const k=pos.length/3;
        const angle=u+twist*v;
        for(const side of [-1,1]){
          pos.push(x+c*run-side*w*Math.sin(angle),h*y,z+s*run+side*w*Math.cos(angle));
          const n=angle+side*.66;
          norm.push(.75*Math.cos(n),.66,.75*Math.sin(n));
          const light=gain*q*(1+side*.13);
          rgb.push(light*(1-green*(1-v)),light,light*(.93+.24*v));
          uv.push(side>0?1:0,v);
        }
        if(v)ix.push(k-2,k-1,k,k-1,k+1,k);
      }
      // Put most of the curvature in the upper third, under the weight
      // of the ear. The shorter tillers bow farther from the cluster.
      row(0,-.34,.052,0,.28);
      row(.14*lean,.46,.066,.51,.8);
      row(.43*lean,.80,.072,.745,1.);
      if(i===0&&j<4)row(.70*lean,.965,.070,.87,1.12);
      row(lean,1.11-.17*lean,.061,1,1.04);
    }
  }
  const geo=new BufferGeometry();
  for(const [key,values] of [['position',pos],['normal',norm],['color',rgb]])
    geo.setAttribute(key,new Float32BufferAttribute(values,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  return geo.setIndex(ix);
}

function fieldstone(){
  // A weathered block of grey limestone, half in the soil: broken faces with worn edges, the foot dark
  // with earth, and dull lichen on the upper side.
  const rng=new RNG('Cleared limestone'),g=blockStone(rng,1),p=g.attributes.position,colors=[];
  // The foot goes down into the soil, so that no stone hangs over a slope.
  for(let i=0;i<p.count;i++)if(p.getY(i)<-.3)p.setY(i,-.3-(-.3-p.getY(i))*3.2);
  g.setIndex([...Array(p.count).keys()]);g.computeVertexNormals();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),foot=Math.min(1,Math.max(0,(y+.12)/.42)),
      spot=.5+.5*Math.sin(x*9+3*Math.sin(z*7))*Math.sin(z*11-2*Math.sin(x*6)),moss=y>.25&&spot>.66?.8:0,k=(.30+.66*foot)*(.86+.24*spot);
    colors.push(k*(1-.10*moss),k*(1-.04*moss),k*(1-.42*moss)*(.80+.20*foot));
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  return g;
}

// A single layout drives both the near stalks and their distant imprint.
export function fieldLayout(ix,iz,soil=atticaGround){
  const rng=new RNG('harvest/'+ix+'/'+iz);
  const x=(ix+rng.range(.33,.67))*span/3,z=(iz+rng.range(.33,.67))*span/3;
  if(Math.max(Math.abs(x),Math.abs(z))<984||rng.chance(.09)||soil(x,z)<1.6)return;
  // Land inside the wall is laid out by tools/inner-fields.mjs.
  if(isInsideThemistocleanWall(x,z))return;
  if(isCivicOrWaterExcluded(x,z,23)||touchesBurialPlot(x,z,24))return;
  if(walls.some(w=>distToPolylineWithTangent(x,z,w).dist<27))return;
  const dx=soil(x+6,z)-soil(x-6,z),dz=soil(x,z+6)-soil(x,z-6),grade=Math.hypot(dx,dz)/12;
  if(!(grade<.45))return;
  const angle=grade>.023?Math.atan2(dx,-dz)+rng.range(-.3,.3):
    .61*Math.sin(.003*x-.005*z)+rng.range(-.37,.37);
  const tx=Math.cos(angle),tz=Math.sin(angle),bend=rng.range(-1.8,1.8),tilt=rng.range(-.12,.12);
  const half=rng.range(11,19),breadth=rng.range(3.7,8.4),side=rng.sign();
  const wild=grade>.16||rng.chance(.32),height=wild?rng.range(.47,.8):rng.range(.71,1.14);
  const tint=rng.pick(wild?species.barley.wild:species.barley.ripe);
  const start=rng.range(-.95,.42)*half;
  return {rng,x,z,angle,tx,tz,bend,tilt,half,breadth,side,wild,height,tint,start};
}

export function basinFields(layer,core,vacant){
  const soil=(x,z)=>atticaGround(x,z,core);
  const tiles=new Map(),pose=new Object3D(),color=new Color();
  let barley,rock,chaff,limestone;
  function plant(i,j){
    const rows=[],stones=[],cx=(i+.5)*span,cz=(j+.5)*span;
    for(let ix=3*i;ix<3*i+3;ix++)for(let iz=3*j;iz<3*j+3;iz++){
      const plot=fieldLayout(ix,iz,soil);
      if(!plot)continue;
      const {rng,x,z,angle,tx,tz,bend,tilt,half,breadth,side,wild,height,tint,start}=plot;
      const place=(along,out,sx,sy,sz,yaw,tone,gain,batch)=>{
        const cross=side*(out+bend*(along/half)**2+along*tilt);
        const u=x+tx*along-tz*cross,v=z+tz*along+tx*cross;
        if(!vacant(u,v,2.7)||nearFieldPath(u,v,2.7))return;
        const y=soil(u,v);
        if(!(y>.63))return;
        batch.push({u,v,y,sx,sy,sz,yaw,tone,gain});
      };
      // Frayed ends to the swath and a ragged uncut strip along the
      // margin. Fallow plots are shorter with larger openings between.
      for(let d=-breadth;d<breadth;d+=rng.range(1.25,1.77)){
        const end=half-rng.range(0,2.8);
        for(let a=-half+rng.range(0,2.6);a<end;a+=rng.range(.99,1.67)){
          const skip=wild ? .48 : .08;
          if(rng.chance(skip)||(!wild&&a<start+.16*d&&d>2-breadth))continue;
          const scale=rng.range(.92,1.33);
          const strength=.82+.2*Math.sin(a*.7+d*.54)+.14*Math.cos(ix+.31*a);
          // Irregular lower fringe where the last stems have lodged.
          const boundary=Math.min(breadth-Math.abs(d),half-Math.abs(a),Math.max(a-start-.16*d,2-breadth-d));
          const rim=Math.min(1,Math.max(0,(boundary+.61*Math.sin(2.1*a-1.25*d))/3.6));
          const rise=height*strength*rng.range(.76,1.26)*(.49+.51*rim);
          place(a+rng.range(-.23,.23),d+rng.range(-.37,.37),scale,rise,scale,
            rng.range(-Math.PI,Math.PI),tint,rng.range(.78,1.23),rows);
        }
      }
      // Separate heaps of stones lifted from the field. A few blocks
      // anchor each heap and smaller flakes spill down the outer edge.
      // Leave gaps for access and keep the tops below a single step.
      const gate=rng.range(-.83,.74)*half;
      const phase=rng.range(-Math.PI,Math.PI);
      for(let a=-half+rng.range(0,1);a<half;){
        const n=rng.int(2,5),width=rng.range(.22,.54);
        const edge=-breadth-rng.range(1.1,1.83)+.53*Math.sin(.52*a+phase);
        const stone=(u,v,w,yaw)=>{
          if(Math.abs(u-gate)<1.65||Math.abs(u)>half)return;
          const t=Math.min(.25,w*rng.range(.31,.69));
          place(u,v,w,t,w*rng.range(.47,.91),yaw,rng.pick(tones),rng.range(.78,1.13),stones);
        };
        for(let k=0;k<n;k++){
          const w=width*rng.range(.68,1.16);
          stone(a,edge+rng.range(-.22,.22),w,-angle+rng.range(-.85,.85)+rng.pick([0,Math.PI]));
          if(rng.chance(.69)){
            stone(a+rng.range(-w,w),edge+rng.sign()*w*rng.range(.78,1.4),
              w*rng.range(.29,.7),rng.range(-Math.PI,Math.PI));
          }
          a+=w*rng.range(1.55,2.11);
        }
        a+=rng.range(.44,2.98);
      }
    }
    for(const p of stones)layStone(p.u,p.v,.95*p.sx,.85*p.sz,p.yaw);
    const meshes=[];
    function batch(name,geo,mat,spots){
      const mesh=new InstancedMesh(geo,mat,spots.length);
      mesh.name='dry-field-'+name+'-'+i+','+j;
      mesh.position.set(cx,0,cz);
      mesh.receiveShadow=true;
      mesh.userData.castShadow=false;
      for(const [k,p] of spots.entries()){
        pose.position.set(p.u-cx,p.y,p.v-cz);
        pose.rotation.y=p.yaw;
        pose.scale.set(p.sx,p.sy,p.sz);
        pose.updateMatrix();
        // Fit the planted roots and buried part of each stone to
        // the actual grade. Keep stalks upright and lower a fan
        // or stone across a convex ridge by the overhang.
        const r=spots===rows?1.41:p.sx;
        const a=soil(p.u-r,p.v),b=soil(p.u+r,p.v),c=soil(p.u,p.v-r),d=soil(p.u,p.v+r);
        const gx=(b-a)/(2*r),gz=(d-c)/(2*r),e=pose.matrix.elements;
        e[1]=gx*e[0]+gz*e[2];
        e[9]=gx*e[8]+gz*e[10];
        e[13]=Math.min(p.y,.5*(a+b),.5*(c+d))-.016;
        mesh.setMatrixAt(k,pose.matrix);
        mesh.setColorAt(k,color.setHex(p.tone).multiplyScalar(p.gain));
      }
      filterStaticInstances(mesh,.33,false,spots===rows?reach:109);
      layer.add(mesh);
      meshes.push(mesh);
    }
    if(rows.length){
      barley??=grain();
      chaff??=new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.94,map:barleyMap(),alphaTest:.31});
      grows(chaff,'field').userData.groundFlora=true;
      chaff.userData.barley=true;
      batch('grain',barley,chaff,rows);
    }
    if(stones.length){
      rock??=fieldstone();
      // Use the same triplanar limestone and pore relief as local outcrops.
      limestone??=declareFinish(new MeshStandardMaterial({name:'Attic karst',vertexColors:true,roughness:.94}),{kind:'stone',tinted:true}); // copies get the grain of the stone only if their tint is declared
      batch('limestone',rock,limestone,stones);
    }
    return meshes;
  }
  function drop(key,tile){
    for(const mesh of tile.meshes){layer.remove(mesh);mesh.dispose()}
    tiles.delete(key);
  }
  function update(x,z){
    const dist=(i,j)=>Math.hypot(Math.max(0,Math.abs(x-(i+.5)*span)-span/2),
      Math.max(0,Math.abs(z-(j+.5)*span)-span/2));
    for(const [key,tile] of tiles)if(dist(tile.i,tile.j)>reach+43)drop(key,tile);
    if(Math.max(Math.abs(x),Math.abs(z))<775)return;
    const a=Math.floor(x/span),b=Math.floor(z/span);
    for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
      const key=i+','+j;
      if(tiles.has(key)||dist(i,j)>reach+19)continue;
      tiles.set(key,{i,j,meshes:plant(i,j)});
    }
  }
  layer.name='basin-fields';
  return {layer,update,dispose(){
    for(const [key,tile] of tiles)drop(key,tile);
    barley?.dispose();chaff?.map.dispose();chaff?.dispose();rock?.dispose();limestone?.dispose();
  }};
}
