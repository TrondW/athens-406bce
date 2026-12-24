// The carved stones of the Kerameikos: sets the pictures of data/grave-reliefs.js on the platforms of the tombs, in the
// family plots and in the six roadside shrines. The slabs load with the walker (sculpt/relief-library.js); the feet they
// are leaded into are one batch.
import {BoxGeometry,Color,InstancedMesh,Object3D} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {placeRelief} from '../sculpt/relief-library.js';
import {familyStones,graveStones} from '../data/grave-reliefs.js';
import {burialPlots,roadsidePlots} from '../city/kerameikos-plots.js';
import {declareRole} from '../core/roles.js';

const reach=2.4,foot=.30;   // a gravestone is what one sees of a tomb from afar: its picture keeps to 300 m
// Two courses, one metre wide in all: the lower of rougher stone, the upper with a worn edge.
function footGeometry(){
  const parts=[[1,.24,.62,.08],[.86,.10,.45,.245]].map(([w,h,d,y])=>{const g=new BoxGeometry(w,h,d);g.translate(0,y,0);return g.toNonIndexed()});
  const p=parts[1].attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>.29){p.setX(i,p.getX(i)*.972);p.setZ(i,p.getZ(i)*.95)}
  parts[1].computeVertexNormals();return mergeGeometries(parts,false);
}
/** stones: [{x,y,z,yaw,scale,tint,plan}], y the top of the platform, scale that of the pillared frame. Returns how many pictures were set. */
export function mountGraves(group,stones,marble){
  const feet=stones.filter(s=>s.plan.mode==='own');let count=0;
  const set=(s,o,up,out,turn=0,k=1)=>{
    const a=s.yaw+turn;placeRelief({name:o.name,parent:group,x:s.x+out*Math.sin(a),y:s.y+up,z:s.z+out*Math.cos(a),ry:a,scale:o.scale*k,wide:o.wide,dye:o.dye,worn:o.worn,tone:o.tone,text:o.text,size:reach});count++;
  };
  for(const s of stones){
    const {mode,list}=s.plan,k=s.scale;
    if(mode==='shrine'&&list[0])set(s,list[0],.522*k,-.216*k,0,k);
    if(mode==='frame')list.forEach((o,i)=>set(s,o,.602*k,.116*k,i*Math.PI,k));
    if(mode==='own')set(s,list[0],foot-.004,0);
  }
  if(feet.length){
    const mesh=new InstancedMesh(footGeometry(),marble,feet.length),at=new Object3D(),tint=new Color();
    feet.forEach((s,i)=>{at.position.set(s.x,s.y,s.z);at.rotation.set(0,s.yaw,0);at.scale.set(s.plan.w+.30,1,1);at.updateMatrix();mesh.setMatrixAt(i,at.matrix);mesh.setColorAt(i,s.tint??tint.set(0xffffff))});
    mesh.name='graves:feet';declareRole(mesh,{cull:'standing'});mesh.castShadow=mesh.userData.castShadow=false;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  return count;
}
const beside=['grave-palmette','grave-athlete','grave-priestess','grave-horseman','grave-grandmother','grave-children','grave-old-man','grave-toddler','grave-seated-bird','grave-shoemaker','grave-painted','grave-charge','grave-mirror','grave-sailor'];
/** Four stones along the back wall of each family's plot, the tall ones among small ones. */
export function familyGraves(ground){
  const used=[],out=[];
  for(const [i,p] of burialPlots.entries()){
    const c=Math.cos(p.ry),s=Math.sin(p.ry),v=-p.d/2+.98,places=[-3.62,-1.24,1.18,3.58].map(u=>[p.cx+u*c+v*s,p.cz-u*s+v*c]);
    familyStones(i,beside,places,used,22).forEach((o,j)=>{if(!o)return;const [x,z]=places[j],[w,h]=graveStones[o.name],k=o.scale*.88;out.push({x,y:ground(x,z)-.02,z,yaw:p.ry,scale:1,plan:{mode:'own',list:[{...o,scale:k}],w:w*k,h:h*k}})});
  }
  return out;
}
// The niche of a roadside shrine: 1.02 m wide, 2.27 m high, its foot .46 m over the platform (arch/funerary-precinct.js).
const niche={'grave-mirror':[2.13,1.03],'grave-old-man':[1.62,.98],'grave-loutrophoros':[1.59,1.03],'grave-two-hoplites':[1.52,.90],'grave-cat':[1.55,.91],'grave-farewell':[1.33,.89]};
export function roadsideGraves(ground,deck){
  const used=[];
  return roadsidePlots.flatMap((p,i)=>{
    const [o]=familyStones('road '+i,Object.keys(niche),[[p.x,p.z]],used,20);if(!o)return [];const [scale,wide]=niche[o.name],c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    return {...o,scale,wide,x:p.x-.85*c+.046*s,y:ground(p.x,p.z)+deck+.461,z:p.z+.85*s+.046*c,ry:p.rotY,size:reach};
  });
}
