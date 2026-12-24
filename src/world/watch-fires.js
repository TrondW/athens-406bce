// Fires that are lit at dusk where people still gather. Athens lit no streets. But halls had their lampteres, fire
// baskets on stands that women fed with dry split wood (Odyssey 18.307-311; the word is still used for lights in the
// fifth century), and bronze lamp stands with an oil lamp on top were common gifts and furniture (Agora IV; Rutkowski,
// Jdl 94, 1979). That they stood by these steps, by the Altar of the Twelve Gods and before the tyrant-slayers is
// conjectural, so are their number and shape: after the festival a few men keep watch and the stoas are still in use.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {declareRole} from '../core/roles.js';
import {declareFinish} from '../materials/finish.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {agoraStoa,northStoaBase} from '../arch/agora-stoa.js';
import {southStoaBase,southStoaPlan} from '../arch/south-stoa.js';
import {getTempleFlameMaterial,makeTempleFlameVanes} from '../arch/temple-fire.js';

const turned=(points,n)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n);
const bar=(a,b,r,n=6)=>{
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);
  return new T.CylinderGeometry(r*.9,r,d.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())).translate(...u.add(v).multiplyScalar(.5).toArray());
};
const joined=parts=>{const g=mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));for(const p of parts)p.dispose();return g};

// A forged fire basket, waist-high on three feet, with split wood across it.
export function lampterForm(){
  const iron=[],wood=[],top=1.02,rim=1.30;
  for(let i=0;i<3;i++){
    const a=i*2.0944+.4,c=Math.cos(a),s=Math.sin(a);
    iron.push(bar([.30*c,0,.30*s],[.045*c,.46,.045*s],.013),bar([.045*c,.46,.045*s],[.115*c,top,.115*s],.013));
  }
  for(let i=0;i<10;i++){
    const a=i*.62832,c=Math.cos(a),s=Math.sin(a);
    iron.push(bar([.09*c,top,.09*s],[.21*c,rim,.21*s],.008,5));
  }
  for(const [r,y,w] of [[.092,top,.011],[.155,1.16,.007],[.213,rim,.010]])iron.push(new T.TorusGeometry(r,w,6,28).rotateX(Math.PI/2).translate(0,y,0));
  iron.push(new T.TorusGeometry(.052,.009,6,16).rotateX(Math.PI/2).translate(0,.46,0),turned([[0,top-.006],[.09,top-.006],[.09,top+.006],[0,top+.006]],16));
  for(const [a,y,l,r,t] of [[.2,1.10,.27,.026,.18],[1.4,1.13,.30,.022,-.25],[2.5,1.17,.33,.025,.12],[.9,1.21,.36,.020,-.14],[2.0,1.24,.30,.022,.3]]){
    const c=Math.cos(a)*l/2,s=Math.sin(a)*l/2;wood.push(bar([-c,y-t*l/2,-s],[c,y+t*l/2,s],r,5));
  }
  return {iron:joined(iron),wood:joined(wood),fire:1.17};
}
// A bronze stand on three lion-like feet, a slim reeded shaft and a dish for the lamp.
export function lampStandForm(){
  const parts=[turned([[.0,.10],[.045,.10],[.050,.125],[.026,.16],[.017,.21],[.0135,.70],[.0125,1.24],[.020,1.27],[.030,1.285],[.016,1.31],[.030,1.335],[.088,1.352],[.094,1.366],[0,1.360]],16),
    turned([[0,1.362],[.034,1.364],[.053,1.384],[.052,1.408],[.040,1.418],[.030,1.412],[0,1.398]],16),
    new T.CylinderGeometry(.011,.016,.055,7).rotateX(1.25).translate(0,1.408,.066)];
  for(let i=0;i<3;i++){
    const a=i*2.0944,c=Math.cos(a),s=Math.sin(a);
    parts.push(bar([.03*c,.12,.03*s],[.12*c,.085,.12*s],.013),bar([.12*c,.085,.12*s],[.165*c,.012,.165*s],.012),turned([[0,0],[.020,0],[.024,.012],[.012,.026],[0,.028]],8).translate(.17*c,0,.17*s));
  }
  return joined(parts);
}

export function firePlaces(ground){
  const M=MONUMENTS_406BCE,fires=[],lamps=[];
  const at=(m,u,v)=>{const a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a);return [m.enu[0]+c*u+s*v,m.enu[1]-s*u+c*v,Math.atan2(s,c)]};
  const fire=(x,z)=>fires.push({x,y:ground(x,z),z,turn:x*2.3+z});
  for(const id of ['royal_stoa','stoa_zeus','stoa_poikile']){
    const m=M[id],p=agoraStoa(m),y=northStoaBase(m,ground)+.325,wall=-m.D/2+.68;
    p.inner.xs.forEach((u,i)=>{
      if(p.inner.xs.length>5&&i%2)return;
      const v=-p.inner.radius-.42,[x,z,turn]=at(m,u+.12,v);
      lamps.push({x,y,z,turn,deep:v-wall});
    });
    // One to each side of the steps, clear of the way in.
    for(const s of [-1,1]){const [x,z]=at(m,s*m.W*.22,m.D/2+(id==='stoa_zeus'?3.1:2.7));fire(x,z)}
  }
  const m=M.south_stoa_i,p=southStoaPlan(m);
  p.inner.xs.forEach((u,i)=>{if(i%3!==1)return;const v=p.inner.z-.72,[x,z,turn]=at(m,u,v);lamps.push({x,y:southStoaBase(m,ground)+p.floor,z,turn,deep:v-p.rooms[0].north-.41})});
  for(const [u,v] of [[-6.6,6.2],[6.6,6.2],[-6.6,-6.4]])fire(...at(M.altar_twelve_gods,u,v));
  fire(-359.7,-457.3);fire(-359.4,-451.3);
  return {fires,lamps};
}

/** Stands, fuel and flames; and where their light comes from. */
export function buildWatchFires(ground){
  const {fires,lamps}=firePlaces(ground),group=new T.Group(),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
  group.name='athens-watch-fires';
  const form=lampterForm(),iron=new T.MeshStandardMaterial({color:0x2b2724,roughness:.62,metalness:.55}),wood=new T.MeshStandardMaterial({color:0x3a2416,roughness:.93}),
    bronze=new T.MeshStandardMaterial({color:0x8a6034,roughness:.40,metalness:.9});
  iron.name='Forged iron of the fire baskets';wood.name='Split wood in the fire baskets';bronze.name='Bronze of the lamp stands';
  declareFinish(iron,{kind:'bronze'});declareFinish(wood,{kind:'wood'});declareFinish(bronze,{kind:'bronze'});
  const put=(name,geometry,material,places,scale)=>{
    const o=new T.InstancedMesh(geometry,material,places.length);o.name='athens-watch-fires:'+name;
    places.forEach((p,i)=>o.setMatrixAt(i,m.compose(new T.Vector3(p.x,p.y,p.z),q.setFromAxisAngle(up,p.turn),scale??one)));
    o.computeBoundingSphere();o.castShadow=false;o.userData.castShadow=false;group.add(o);return o;
  };
  put('iron',form.iron,iron,fires);put('wood',form.wood,wood,fires);put('stands',lampStandForm(),bronze,lamps);
  // Two crossed vanes in each place; the brazier finish turns them into moving fire.
  const flame=mergeGeometries(makeTempleFlameVanes(.48,.70,0,form.fire,0).map(g=>g.index?g.toNonIndexed():g));
  declareRole(put('flames',flame,getTempleFlameMaterial(),fires),{look:'fireBasket'});
  return {group,sources:lamps.map(({x,y,z,turn,deep})=>{
    const s=Math.sin(turn),c=Math.cos(turn);
    return {x:x+.094*s,y:y+1.437,z:z+.094*c,power:1.15,nx:s,nz:c,deep:deep+1.3,stand:true};
  })};
}
