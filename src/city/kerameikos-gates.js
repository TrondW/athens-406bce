// Kerameikos. The early courtyard is attested. Its 406 BCE elevation,
// leaf construction and plaster finishes are an interpretation.
import * as T from 'three/webgpu';
import {heightAt} from '../world/athens_heightfield.js';
import {gateLeaves,gateOf,hang} from './gate-leaves.js';

function place(g,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.castShadow=mesh.receiveShadow=true;
  g.add(mesh);
  return mesh;
}
function block(g,mat,x,y,z,w,h,d){
  return place(g,new T.BoxGeometry(w,h,d),mat,x,y,z);
}

// The upper floor is hollow between the window reveals. The sills and
// shutters are seen in silhouette from below and from across the court.
export function courtTower(g,materials,x,w,d,bottom,top,centres){
  const {mudbrickMat:clay,timberMat:wood,socleMat:stone}=materials;
  const wy=top-3.6,low=wy-.825,high=wy+.825,depth=.53;
  block(g,clay,x,(low+bottom)/2,0,w,low-bottom,d);
  block(g,clay,x,(high+top)/2,0,w,top-high,d);
  for(const sign of [-1,1]){
    block(g,clay,x+sign*(w-depth)/2,wy,0,depth,1.65,d-2*depth);
    const z=sign*(d-depth)/2;
    let start=-w/2;
    for(const u of centres){
      const stop=u-.43;
      block(g,clay,x+(start+stop)/2,wy,z,stop-start,1.65,depth);
      start=u+.43;
    }
    block(g,clay,x+(start+w/2)/2,wy,z,w/2-start,1.65,depth);
  }
  block(g,wood,x,low+.025,0,w-2*depth,.05,d-2*depth);
  // Dark boards under the upper floor close the view into the room.
  block(g,wood,x,high-.03,0,w-2*depth,.06,d-2*depth);
  for(const u of centres)for(const f of [-1,1]){
    block(g,stone,x+u,high+.11,f*(d/2+.09),1.32,.22,.23);
    block(g,stone,x+u,low-.075,f*(d/2+.11),1.19,.15,.26);
    for(const s of [-1,1]){
      block(g,wood,x+u+s*.424,wy,f*(d/2+.046),.082,1.65,.117);
      const angle=s*f*(u===0?.47:.23);
      const sx=x+u+s*.63,sz=f*(d/2+.105+Math.sin(Math.abs(angle))*.18);
      const shutter=block(g,wood,sx,wy,sz,.39,1.57,.071);
      shutter.rotation.y=-angle;
      for(const shift of [-.52,.52]){
        const peg=block(g,materials.bronzeMat,sx-f*Math.sin(angle)*.042,wy+shift,
          sz+f*Math.cos(angle)*.042,.34,.052,.018);
        peg.rotation.y=-angle;
      }
    }
  }
}

// Both Kerameikos gates have doors on the city side of an open court.
// The gate is generated directly in its road-aligned coordinate system.
// The enclosing wall builder batches every part into the usual finishes.
export function courtDoors(p,mats,roofGeometry){
  const {socleMat:stone,timberMat:wood,bronzeMat:metal,roofMat:tile,thresholdMat:marble}=mats;
  const g=new T.Group();
  g.name=p.id+':inner';
  g.position.set(p.x,heightAt(p.x,p.z),p.z);
  g.rotation.y=p.rotY;
  const grade=(x,z)=>heightAt(...p.point(x,z))-g.position.y;
  const box=(...args)=>block(g,...args);

  // Square returns in place of an unattached wall end. Their stone
  // plinths and the chamber above meet at the same springing line.
  for(const {x,w,d} of p.towers){
    const top=10.18;
    box(stone,x,-.54,0,w,3.96,d);
    box(stone,x,1.53,0,w+.08,.18,d+.09);
    courtTower(g,mats,x,w,d,1.62,top,[0]);
    for(let i=-2;i<=2;i++)box(wood,x+i*.86,top-.065,0,.132,.126,d+.76);
    box(wood,x,top+.093,0,w+.66,.186,d+.66);
    place(g,roofGeometry(w,d,.65,.33),tile,x,top+.186,0);
  }

  // A shared centre pier at the Dipylon, two stone jambs at the
  // Sacred Gate. Seat each timber lintel on the cap beneath it.
  const head=p.head;
  const pillars=p.pillars??[{x:0,w:p.pier*2,d:p.depth}];
  for(const {x,w,d} of pillars){
    box(stone,x,-.47,0,w,2.16,d);
    for(let i=0;i<8;i++){
      const h=(head-.28-.61)/8;
      box(stone,x,.61+(i+.5)*h,0,w-.08-(i%2)*.017,h,d-.12);
    }
    box(stone,x,head-.187,0,w+.032,.186,d-.03);
    box(stone,x,head-.047,0,w+.12,.094,d+.08);
  }
  const span=p.pier?p.jamb:p.jamb+.49;
  const runs=p.pier?[[-span/2,span],[span/2,span]]:[[0,span*2]];
  for(const [x,w] of runs){
    for(const z of [-.7,-.235,.235,.7])box(wood,x,head+.26,z,w,.52,.461);
    for(const z of [-.95,.95])box(wood,x,head+.48,z,w,.088,.052);
  }
  for(const s of [-1,1]){
    if(p.pier)box(stone,s*(p.jamb-.21),head-.15,-.824,.42,.30,.19);
    // Local slope and the sill height are computed from the same DEM.
    for(let i=0;i<5;i++){
      const dx=(p.jamb-p.pier)/5,x=s*(p.pier+(i+.5)*dx);
      const slope=(grade(x+dx/2,0)-grade(x-dx/2,0))/dx;
      const slab=box(marble,x,grade(x,0)+.013,0,dx-.011,.46,1.72);
      slab.rotation.z=Math.atan(slope);
    }
  }
  // A light tiled cover over the beam seats. There is no bridge over
  // the open country mouth of the court.
  for(let j=-7;j<=7;j++)box(wood,j*span/7.55,head+.592,0,.12,.144,2.46);
  for(const s of [-1,1]){
    const a=s*.201;
    box(tile,0,head+.718,s*.65,span*2,.119,1.33).rotation.x=a;
    for(let j=-10;j<=10;j++)
      box(tile,j*span/10.54,head+.792,s*.664,.112,.044,1.34).rotation.x=a;
  }
  box(tile,0,head+.904,0,span*2,.114,.18);

  // Each leaf turns back against a jamb. The centre pair and the two
  // outside leaves have independent bearings and different sill levels.
  const gate=gateOf(p.id),pivots=[],bottoms=[];
  for(const {x,z,d,opens} of [...p.doors].sort((a,b)=>a.x-b.x)){
    const from=g.children.length,leaf=gate.leaves[pivots.length];
    const piv=z-d/2+.08;
    const y=Math.max(grade(x,z+d/2)+.168,grade(x,0)+.26);
    const h=head-y-.062;
    const count=Math.ceil(d/.3),board=d/count;
    for(let j=0;j<count;j++)box(wood,x,y+h/2,z+(j-(count-1)/2)*board,.151,h,board-.006);
    // The heel of the leaf, behind its pivot: no light comes in beside the stone when it is shut.
    box(wood,x,y+h/2,z-d/2-.044,.12,h,.08);
    for(const v of [-1,1])box(wood,x-opens*.106,y+h/2,z+v*(d/2-.084),.072,h-.06,.151);
    for(const f of [.12,.43,.84]){
      const by=y+h*f,ax=x+opens*.094;
      box(wood,x-opens*.108,by,z,.08,.195,d-.32);
      box(metal,ax,by,z,.038,.114,d-.065);
      for(let i=0;i<7;i++){
        const boss=new T.SphereGeometry(.043,8,5).scale(.68,1,1);
        place(g,boss,metal,ax+opens*.019,by,z+(i-3)*d*.137);
      }
    }
    const ringZ=z+d*.372;
    box(metal,x+opens*.098,y+1.33,ringZ,.09,.145,.147);
    const ring=new T.TorusGeometry(.116,.02,7,20).rotateY(Math.PI/2);
    place(g,ring,metal,x+opens*.143,y+1.235,ringZ);
    pivots.push(hang(g,from,leaf));bottoms.push(y);
    // The bearings stay in the stone.
    const pivotY=grade(x,0)+.234;
    place(g,new T.CylinderGeometry(.134,.159,.082,14),metal,x,pivotY+.041,piv);
    place(g,new T.CylinderGeometry(.071,.071,y-pivotY+.04,12),metal,x,(pivotY+y)/2,piv);
    place(g,new T.CylinderGeometry(.078,.078,.103,12),metal,x,head-.037,piv);
  }
  return {group:g,leaves:gateLeaves(gate,pivots,{wood,bottoms})};
}
