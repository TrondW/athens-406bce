// Slip and raised coiling seams for a portion of the street stock. Follow
// the thrower's actual 20-sided sections so the slip stays flush with the
// shaded base ware. Do not change its interior, bore, footprint or firing.
import {declareFinish} from '../materials/finish.js';
import {Color,InstancedMesh,Matrix4,MeshStandardMaterial,BufferAttribute} from 'three/webgpu';
import {MeshBuilder,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {filterStaticInstances} from '../world/tree-batches.js';

function decoration(storage){
  const m=new MeshBuilder();
  // Each strip stays on one linear interval of the original clay profile.
  function band(r0,y0,r1,y1,low,high,rays=0){
    const r=y=>r0+(r1-r0)*(y-y0)/(y1-y0);
    lathe(m,[[r(low)-.001,low,.18],[r(low)+.002,low+.002,.69],
      [r(high)+.002,high-.002,.92],[r(high)-.001,high,.48]],20);
    if(!rays)return;
    const at=(i,y)=>{
      const a=Math.PI*i/10;
      return [(r(y)+.0017)*Math.sin(a),y,(r(y)+.0017)*Math.cos(a)];
    };
    // The point of each ray lands on the same facet as its base.
    for(let j=0;j<20;j++){
      const a=at(j,high-.001),b=at(j+1,high-.001);
      const u=at(j,rays),v=at(j+1,rays);
      const tip=u.map((x,i)=>(x+v[i])*.5);
      m.triP(a,b,tip,[.82+.13*Math.sin(2.4*j),0,0,0]);
    }
  }
  if(storage){
    band(.262,.35,.28,.484,.379,.395);
    band(.262,.35,.28,.484,.406,.431,.478);
    band(.275,.579,.249,.676,.612,.626);
    band(.275,.579,.249,.676,.641,.663);
    band(.184,.886,.18,.917,.891,.913);
  }else{
    band(.211,.413,.228,.501,.43,.453);
    band(.202,.653,.158,.703,.656,.669,.694);
    band(.086,.773,.085,.848,.78,.806);
    band(.121,.904,.122,.936,.911,.932);
  }
  const geo=m.geometry(),{aux}=geo.attributes;
  const color=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++)color.fill(aux.getX(i),3*i,3*i+3);
  geo.setAttribute('color',new BufferAttribute(color,3));
  geo.deleteAttribute('aux');
  ensureStoneUV(geo);
  return geo;
}

export function addStreetSlip(root,source,spots,storage){
  const picked=[];
  for(const [i,{x,z,firing}] of spots.entries()){
    // Keep plain utility pieces among the display wares.
    if(firing ? storage||firing[0]!==.91 : Math.cos(x*8.71+z*13.72)>.78)picked.push(i);
  }
  if(!picked.length)return;
  const mat=declareFinish(new MeshStandardMaterial({name:'Street pottery slip',vertexColors:true,roughness:.39}),{kind:'pottery'});
  const mesh=new InstancedMesh(decoration(storage),mat,picked.length);
  mesh.name=storage?'Melite:storage-slip':'Melite:amphora-slip';
  const pose=new Matrix4(),tone=new Color();
  for(const [slot,i] of picked.entries()){
    source.getMatrixAt(i,pose);
    mesh.setMatrixAt(slot,pose);
    const {x,z,firing}=spots[i];
    const pale=firing?.[0]<.5;
    mesh.setColorAt(slot,tone.setHex(pale?0xe7b074:0x361f1a)
      .multiplyScalar(1+.24*Math.cos(9*x+4*z)));
  }
  mesh.receiveShadow=true;
  mesh.userData.streetDetailMaxDist=42;
  filterStaticInstances(mesh,.02,false,41);
  root.add(mesh);
}
