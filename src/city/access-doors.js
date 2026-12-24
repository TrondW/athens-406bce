// Secondary service entrances for otherwise isolated, closed infill
// shells. These are generated hypotheses. None alters an excavated plan.
import {declareWare} from '../materials/finish.js';
import {Group,Mesh,MeshStandardNodeMaterial} from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import * as routes from './residential-paths.js';
import {stands} from './standing-houses.js';

// A side entry goes when its house goes.
const routing={baseLandings:routes.baseLandings,
  accessDoors:routes.accessDoors?.filter(d=>stands(d.door))};

export function joinAccessDoors(landings,entries=routing.accessDoors??[],n=routing.baseLandings){
  return [...landings.slice(0,n),...entries,...landings.slice(n)];
}

// Keep the entire flight outside the next round of path routing.
export function accessBases(entries=routing.accessDoors??[]){
  return entries.filter(d=>d.n).map(({x,z,rotY,n})=>{
    const halfD=n*.325/2;
    return {cx:x-halfD*Math.sin(rotY),cz:z-halfD*Math.cos(rotY),halfW:.65,halfD,rotY};
  });
}

export function buildAccessDoors(entries=routing.accessDoors??[]){
  const root=new Group();
  root.name='Inferred side entries';
  root.userData.count=entries.length;
  const wood=new MeshBuilder(),stone=new MeshBuilder(),iron=new MeshBuilder();
  const parts=[wood,stone,iron];
  for(const {faceX,faceZ,plotX,plotZ,rotY,floor,edge,existing,n,rise} of entries){
    for(const g of parts)g.push().translate(faceX,floor,faceZ).rotateY(rotY);
    if(!existing){
      // Closed service leaf. Keep the architectural jambs outside the
      // original plinth and seat them on a single projecting threshold.
      for(const sign of [-1,1])boxC(wood,sign*.545,.955,.092,.118,1.91,.212,.012);
      boxC(wood,0,1.968,.094,1.29,.15,.224,.012);
      for(let j=0;j<6;j++)boxC(wood,(j-2.5)*.161,.955,.085,.157,1.874,.139,.005);
      for(const y of [.28,1.62])boxC(wood,0,y,.17,.94,.098,.045,.008);
      boxC(iron,.315,.97,.174,.052,.142,.058,.01);
      boxC(iron,.315,.97,.213,.139,.026,.038,.005);
      boxC(stone,0,-.085,.115,1.29,.18,.31,.018);
    }
    // The approach is fitted to the outer coping at .518 of the terrace
    // width. The wall itself stands at .50. Bed the top stone against
    // that wall under the chipped overhang, keeping its front edge fixed.
    const half=edge ? (faceX-plotX)*Math.sin(rotY)+(faceZ-plotZ)*Math.cos(rotY)+edge : 0;
    const seat=half*(.518-.50)/.518;
    for(let j=0;j<n;j++){
      const top=-(j+1)*rise;
      const heel=j===0?seat:0;
      boxC(stone,0,top-.285,edge+j*.325+.15-heel*.5,1.29,.57,.35+heel,.018);
      if(n>=3){
        // Stepped flanking cheek walls (parotids) enclose multi-step service flights.
        const cheekH=j===n-1?.14:.22;
        const cheekTop=top+cheekH;
        const cheekBot=top-.57;
        for(const sign of [-1,1]){
          boxC(stone,sign*.725,(cheekTop+cheekBot)*.5,edge+j*.325+.15-heel*.5,.16,cheekTop-cheekBot,.35+heel,.014);
        }
      }
    }
    for(const g of parts)g.pop();
  }
  function add(builder,name,color){
    const geometry=builder.geometry();
    if(!geometry.attributes.position.count)return;
    ensureStoneUV(geometry);
    const material=declareWare(new MeshStandardNodeMaterial({name:'service-'+name,color,roughness:.88}),name);
    const mesh=new Mesh(geometry,material);
    mesh.name=root.name+':'+name;
    // Use the rendered stone tops and the 18 mm arrises at their lips.
    // The closed timber leaf, jambs and ironwork provide no foot support.
    if(name==='fieldstone'){
      mesh.userData.walkable=true;
      mesh.userData.walkableChamfers=true;
    }
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }
  if(entries.length){
    add(wood,'timber',0x825639);
    add(stone,'fieldstone',0xb4a992);
    add(iron,'forged-iron',0x554334);
  }
  return root;
}
