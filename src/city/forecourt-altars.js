// The two free-standing Agora altars are conjectural. Retain the old
// footprints, height, round bolsters and bronze garland on each face.
import {MeshBuilder,boxC,lathe,tube} from '../arch/geom.js';
import {ringBed} from '../arch/dionysos-court.js';
import {stoneGeometry} from '../arch/civic-stone.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {marbleMaterial} from '../materials/marble.js';
import {bronzeMaterial} from '../materials/metal.js';
import {InstancedMesh,Matrix4} from 'three/webgpu';

// Turn the eastern plaque towards Thaleia's shop. Leave a passage
// between the corner of the florist's bench and the plinth.
export const forecourtAltars=[
  {x:-369,z:-472,rotY:1.68,incense:[-367.8,-471.2]},
  {x:-356,z:-471.30,rotY:-1.60,incense:[-355,-470.8]},
];

// The six tips of the incense foot are 2 cm above its local origin.
export function forecourtIncense(ground){
  return forecourtAltars.map(({incense:[x,z]})=>[x,z,ringBed(ground,x,z,.196)-.02]);
}

// Each course has its own extent. The narrower body leaves room for the
// bronze leaf relief, and the base is set into the sloping market floor.
function altarObstacles({x,z,rotY},y){
  return [[.78,.56,-.23,.25],[.65,.46,.25,1.15],[.74,.52,1.15,1.49]].map(([halfW,halfD,lo,hi])=>({
    cx:x,cz:z,rotY,halfW,halfD,minY:y+lo,maxY:y+hi,blocksCamera:false,tag:'prop:market-altar',
  }));
}

export function forecourtCarving(){
  const stone=new MeshBuilder(),metal=new MeshBuilder();
  // Closed plinth below the bank. Step the shaft back from its upper
  // and lower fillets so the fine margins can catch oblique light.
  for(const [lo,hi,w,d,bevel,tone] of [
    [-.23,.135,1.56,1.12,.012,.81],
    [.135,.212,1.464,1.021,.009,.91],
    [.212,.249,1.362,.953,.006,.87],
    [.249,.288,1.296,.91,.006,.95],
    [.288,1.078,1.24,.86,.009,1.0],
    [1.078,1.108,1.291,.889,.006,.88],
    [1.108,1.151,1.347,.929,.005,.92],
    [1.151,1.185,1.389,.967,.008,.84],
    [1.185,1.279,1.48,1.04,.013,.97],
    [1.279,1.31,1.396,.952,.006,.91],
  ])boxC(stone,0,(lo+hi)/2,0,w,hi-lo,d,bevel,[0,0,tone,0]);
  for(const side of [-1,1]){
    const x=side*.591;
    boxC(stone,x,1.334,0,.156,.052,.915,.007,[0,0,.95,0]);
    stone.push().translate(x,1.385,0).rotateX(Math.PI/2);
    // A continuous bolster, with the moulding turned into the end face.
    const end=[[.104,.401],[.105,.426],[.094,.429],[.094,.439],[.105,.442],[.105,.469],
      [.098,.477],[.079,.477],[.074,.472],[.063,.472],[.061,.476],[.025,.476],
      [.021,.484],[.012,.488],[.001,.489]];
    lathe(stone,[...end.slice().reverse().map(([r,z])=>[r,-z]),[.094,-.398],
      [.094,.398],...end],32,{capBottom:true,capTop:true});
    stone.pop();
  }
  // Cast olive sprays stand proud of the plate by up to two centimetres.
  // The branch ends are held under round pins at the upper corners.
  for(const side of [-1,1]){
    metal.push().rotateY(side<0?Math.PI:0);
    boxC(metal,0,.75,.434,.904,.408,.017,.004);
    for(const s of [-1,1]){
      for(const y of [.583,.921]){
        metal.push().translate(s*.407,y,.44).rotateX(Math.PI/2);
        lathe(metal,[[.027,0],[.026,.005],[.017,.008],[.016,.012],[.007,.017],[.001,.018]],18,{capTop:true});
        metal.pop();
      }
    }
    const point=t=>[.407*t,.625+.296*t*t,.446];
    tube(metal,(t,out)=>out.splice(0,3,...point(t*2-1)),.0052,36,7);
    for(let i=0;i<31;i++){
      const t=-.953+i*1.906/30,[x,y,z]=point(t);
      const angle=Math.atan2(.592*t,.407)+(i%2?.78:-.78)+(t<0?Math.PI:0);
      const length=.066+.013*Math.sin(i*4.2);
      metal.push().translate(x,y,z).rotateZ(angle);
      const base=[0,0,0],tip=[length,0,.009],crest=[length*.45,0,.013];
      for(const sign of [-1,1]){
        const rim=[length*.47,.012*sign,.005];
        if(sign<0){metal.triP(base,rim,crest);metal.triP(crest,rim,tip);}
        else {metal.triP(base,crest,rim);metal.triP(crest,tip,rim);}
      }
      metal.pop();
    }
    metal.pop();
  }
  const plaque=metal.geometry();
  ensureStoneUV(plaque);
  return {stone:stoneGeometry(stone),plaque};
}

export function addForecourtAltars(g,ground){
  const {stone,plaque}=forecourtCarving();
  const floor=forecourtAltars.map(({x,z})=>ground(x,z));
  g.userData.stoneObstacles=forecourtAltars.flatMap((pose,i)=>altarObstacles(pose,floor[i]));
  for(const [cx,cz,y] of forecourtIncense(ground)){
    g.userData.stoneObstacles.push({cx,cz,rotY:0,halfW:.19,halfD:.19,minY:y,maxY:y+1.51,
      blocksCamera:false,tag:'prop:market-incense'});
  }
  const stoneMat=marbleMaterial({variant:'pentelic',tint:0xd7cab4,roughness:.76,coursing:0,vertexColors:true,weatheredTrim:true});
  for(const [id,geo,mat] of [['plinth',stone,stoneMat],['bronze',plaque,bronzeMaterial()]]){
    const mesh=new InstancedMesh(geo,mat,forecourtAltars.length);
    mesh.name='agora:forecourt-altar-'+id;
    mesh.userData.staticPlacements=true;
    mesh.castShadow=mesh.receiveShadow=true;
    for(const [i,{x,z,rotY}] of forecourtAltars.entries()){
      mesh.setMatrixAt(i,new Matrix4().makeRotationY(rotY).setPosition(x,floor[i],z));
    }
    g.add(mesh);
  }
}
