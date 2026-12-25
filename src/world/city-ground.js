// Every surface of the city that carries people, put together from what each
// builder declares. This is the only place that knows all of them.
import {Ground} from './ground.js';
import {heightAt} from './athens_heightfield.js';
import {atticaGround,industrialSurface} from './attica-ground.js';
import {stairSurface} from './gateway.js';
import {parthenonFloor} from '../arch/parthenon.js';
import {klepsydraFloor} from '../arch/klepsydra-plan.js';
import {industrialFloor} from '../city/industrial-houses.js';
import {northFloor} from '../city/areopagus-block.js';
import {quarterFloor} from '../city/quarter-rooms.js';
import {grandFloor} from '../city/grand-plots.js';
import {streetSurface} from '../city/stone-streets.js';
import {pieceFloors} from '../city/public-places.js';
import {portSurface,PORT_NORTH} from '../geo/port-layout.js';
import {homeFloor} from './home-site.js';
import {fantasy} from '../data/period.js';

/** Floors of the houses with an open porch or arcade. */
export function porchFloors(houses=[]){
  const GRID=16,cells=new Map(),key=(i,j)=>(i+4096)*8192+j+4096;
  for(const {floor:f,rotY} of houses){
    if(!f)continue;
    const r=Math.hypot(f.halfW,f.halfD),e={f,c:Math.cos(rotY),s:Math.sin(rotY)};
    for(let i=Math.floor((f.cx-r)/GRID);i<=Math.floor((f.cx+r)/GRID);i++)for(let j=Math.floor((f.cz-r)/GRID);j<=Math.floor((f.cz+r)/GRID);j++){const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e)}
  }
  return (x,z)=>{
    const near=cells.get(key(Math.floor(x/GRID),Math.floor(z/GRID)));if(!near)return null;let best=null;
    for(const {f,c,s} of near){const u=x-f.cx,v=z-f.cz;if(Math.abs(u*c-v*s)<=f.halfW&&Math.abs(u*s+v*c)<=f.halfD&&(best===null||f.y>best))best=f.y}
    return best;
  };
}

/** `soil(x,z)` is the height of the drawn mesh, NaN where a cliff face was pushed sideways. The mesh is coarser than the
 *  survey: on a slope they lie up to a metre apart, and feet go by what is seen. */
export function createCityGround({soil,...roots}={}){
  const survey=(x,z)=>atticaGround(x,z,heightAt);
  const drawn=soil?(x,z)=>{const y=atticaGround(x,z,soil);return Number.isFinite(y)?y:survey(x,z)}:survey;
  const ground=new Ground({terrain:heightAt,drawn});
  const {parthenon:temple,gatewayStairs:stairs}=roots.monuments?.userData??{};

  // Decks. The harbour lies west of the Long Walls' end.
  ground.add('deck','harbour',(x,z)=>x< -2780&&z>PORT_NORTH?portSurface(x,z,atticaGround):null,{earth:(x,z)=>atticaGround(x,z)});
  ground.add('deck','parthenon',(x,z)=>parthenonFloor(temple,x,z),{earth:heightAt});
  // At the entrance below the Propylaia the ground is a regular triangle of
  // the drawn terrain. The survey alone can lift feet over the stone.
  const atFoot=(x,z)=>stairs?.foot&&(x-stairs.x)*stairs.sin+(z-stairs.z)*stairs.cos>=stairs.foot.from;
  ground.add('deck','gateway stairs',(x,z)=>stairSurface(stairs,x,z),{earth:(x,z)=>atFoot(x,z)?atticaGround(x,z):heightAt(x,z)});

  // Cuts. Inside a dug house the beaten floor carries, not the hill.
  ground.add('cut','industrial houses',(x,z)=>industrialFloor(x,z,heightAt));
  ground.add('cut','areopagus north houses',(x,z)=>northFloor(x,z,heightAt));
  if(!fantasy)ground.add('cut','agora houses',(x,z)=>quarterFloor(x,z,heightAt));
  if(!fantasy)ground.add('cut','larger houses',(x,z)=>grandFloor(x,z,heightAt));
  if(!fantasy)ground.add('cut','the house next door',homeFloor);
  if(!fantasy)ground.add('cut','klepsydra',klepsydraFloor);

  ground.add('paving','planned streets',streetSurface);
  if(!fantasy)ground.add('paving','floors of small buildings',pieceFloors(drawn));
  ground.add('paving','porches of houses',porchFloors(roots.neighborhoods?.userData?.houseColliders));

  for(const root of Object.values(roots)){
    if(!root)continue;
    root.updateMatrixWorld(true);
    root.traverse(o=>{
      if(!o.isMesh||o.userData.walkable!==true)return;
      ground.addMesh(o);
      const cut=o.userData.industrialPassage;
      if(!cut)return;
      // This passage meets rising ground; its own terrain is cut to fit. Keep
      // the frame as it is now, since the world is moved under the camera later.
      const e=o.matrixWorld.elements.slice();
      ground.add('cut','industrial passage',(x,z)=>{
        const dx=x-e[12],dz=z-e[14],u=dx*e[0]+dz*e[2],v=dx*e[8]+dz*e[10];
        return u>=cut.west&&u<=cut.east&&v>=cut.north&&v<=cut.south?industrialSurface(x,z):null;
      });
    });
  }
  return ground;
}
