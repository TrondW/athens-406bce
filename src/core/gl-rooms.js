// Test complete object bounds against a room's exits. The envelope sits
// inside the shell's solid walls and foundation. Keep the whole doorway,
// each window and the open sky between the tiled wings.
import {Box3,Frustum,Matrix4,Sphere,Vector3} from 'three';
import {partitionZ,plan} from '../arch/parthenon.js';
import {sanctuary} from '../arch/naos.js';
import {asclepieionPlan} from '../arch/asclepieion.js';
import {odeionPlan} from '../arch/odeion.js';
import {southStoaPlan} from '../arch/south-stoa.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {streetPanels} from './gl-street-walls.js';
import {cellaMask} from './gl-cella.js';
import {SWAY} from './steady-view.js';
import {roleOf} from './roles.js';

function outside(lo,hi,len,u,d,r){
  // Signed distances to the planes through the eye and aperture edges.
  // Unnormalised normals avoid a divide near parallel viewing directions.
  return u*len-lo*d < -r*Math.sqrt(len*len+lo*lo) ||
         u*len-hi*d >  r*Math.sqrt(len*len+hi*hi);
}

// A tilted near plane can reach a wall before the camera centre does.
function nearRadius(camera){
  const m=camera.projectionMatrix.elements;
  return camera.near*Math.hypot((1+Math.abs(m[8]))/m[0],(1+Math.abs(m[9]))/m[5],1);
}

// Unmerged floors retain their halls’ local frames after spatial
// batching and rebasing. Only use the walls when the entire near plane is
// inside the covered space. Room VIII and its anteroom share a side door.
function enclosedRooms(root){
  const halls=[];
  const slope=root.getObjectByName?.('Asclepieion:pebble');
  const south=root.getObjectByName?.('South Stoa I:pebble');
  if(slope){
    const p=asclepieionPlan(),half=p.span/2;
    halls.push({mesh:slope,rooms:p.rooms.map(({x,z,door})=>({
      left:x-half,right:x+half,back:z-half,front:z+half,bottom:0,top:p.wallH,
      door,width:p.doorW,height:p.doorH,
    }))});
  }
  if(south){
    const p=southStoaPlan(MONUMENTS_406BCE.south_stoa_i);
    halls.push({mesh:south,rooms:p.rooms.filter(r=>r.number&&r.door!==undefined).map(r=>({
      left:r.east,right:r.west,back:r.south,front:r.north,bottom:p.floor,top:p.floor+p.wallH,
      door:r.door,width:p.doors.find(d=>d.x===r.door&&!d.across).span,height:p.doorH,
    }))});
  }
  // The Odeion has a solid rear wall behind its closed doors and two
  // solid returns. Keep every line through the colonnade, even through a
  // shaft, as well as all possible rays past the floor and roof edges.
  const apron=root.getObjectByName?.('Odeion:apron');
  if(apron){
    const p=odeionPlan(MONUMENTS_406BCE.odeion_pericles),half=p.W/2-p.thickness;
    const bottom=.84,height=7.2;
    halls.push({mesh:apron,porch:true,rooms:[{
      left:-half,right:half,back:p.back,front:p.L/2,bottom,top:bottom+height,
      door:0,width:2*half,height
    }]});
  }
  if(!halls.length)return;
  const inverse=new Matrix4(),eye=new Vector3(),bound=new Sphere();
  let room;
  function begin(camera){
    room=null;
    if(!camera.isPerspectiveCamera||camera.near>.5)return false;
    const reach=nearRadius(camera);
    for(const {mesh,rooms,porch} of halls){
      if(!mesh.visible||(!porch&&camera.near>.16))continue;
      inverse.copy(mesh.matrixWorld).invert();
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
      const pad=Math.max(.5,reach*inverse.getMaxScaleOnAxis()+.04);
      for(const r of rooms){
        if(eye.x>r.left+pad&&eye.x<r.right-pad&&eye.z>r.back+pad&&eye.z<r.front-pad&&
           eye.y>r.bottom+pad&&eye.y<r.top-pad){
          room=r;
          return true;
        }
      }
    }
    return false;
  }
  function occluded(local,world){
    bound.copy(local).applyMatrix4(world).applyMatrix4(inverse);
    const p=bound.center,r=bound.radius+.12;
    const {left,right,back,front,bottom,top,door,width,height}=room;
    if(p.x+r>=left&&p.x-r<=right&&p.z+r>=back&&p.z-r<=front&&
       p.y+r>=bottom&&p.y-r<=top)return false;
    const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z;
    const len=front-eye.z;
    if(dz+r>=len&&!outside(door-width/2-.12-eye.x,door+width/2+.12-eye.x,len,dx,dz,r)&&
       !outside(bottom-.12-eye.y,bottom+height+.12-eye.y,len,dy,dz,r))return false;
    // Assume both horizontal faces are open, including at the raised
    // border, pierced hearths and any gap under the tiles.
    for(let sign=-1;sign<=1;sign+=2){
      const distance=(sign>0?top-eye.y:eye.y-bottom)-.08;
      if(sign*dy+r>=distance&&!outside(left-eye.x,right-eye.x,distance,dx,sign*dy,r)&&
         !outside(back-eye.z,front-eye.z,distance,dz,sign*dy,r))return false;
    }
    return true;
  }
  return {begin,occluded};
}

// The temple shafts only translate. A sphere encloses the whole shaft,
// but in plan the capital is much narrower than half its height. Fall
// back to the sphere if a future reconstruction tilts or scales a row.
function shaftRadius(mesh){
  if(!mesh.isInstancedMesh)return Infinity;
  const m=new Matrix4(),identity=new Matrix4();
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);
    if(!m.setPosition(0,0,0).equals(identity))return Infinity;
  }
  const g=mesh.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  const {min,max}=g.boundingBox,{center}=g.boundingSphere;
  return Math.hypot(Math.max(max.x-center.x,center.x-min.x),Math.max(max.z-center.z,center.z-min.z))+.08;
}

// Each windowless chamber has exactly one way in or out. Clip only known
// interior pieces on entry, and only fully exterior bounds on the way out.
// The whole doorway is kept clear even where an open bronze leaf overlaps.
function templeDoors(temple,otherWalls){
  const inverse=new Matrix4(),eye=new Vector3(),bound=new Sphere();
  const half=plan.cw/2,door=plan.doorW/2+.12;
  const mask=cellaMask(temple,eye,otherWalls),opening=new Box3(),area=new Box3();
  const part=new Box3(),frame=new Matrix4(),localArea=new Box3();
  const members=new WeakMap();
  let inside=0,active=false,masked=false,terrainBounds,clearance=.5,far=false,margin=.08;
  const ceiling=side=>side>0?sanctuary.ceiling:10.19;
  function setEye(camera){
    inside=0;masked=false;terrainBounds=null;far=false;margin=.08;
    if(!temple.visible || !camera.isPerspectiveCamera)return false;
    inverse.copy(temple.matrixWorld).invert();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    const {x,y,z}=eye;
    // From forty metres on, a step of the eye to the side moves the edge of a door by less than that step.
    far=Math.max(Math.abs(x)-half,z-plan.z1,plan.z0-z)>40;if(far)margin=.08+SWAY;
    // The interior is visible only through a door at *any* distance.
    // In particular, keep the jamb test from the valley, where the
    // roof can clear the ridge while the two column tiers are hidden.
    // A near-plane corner must not reach through the walls. This also
    // handles wide aspect ratios and the precompile camera's wider lens.
    const reach=nearRadius(camera)*inverse.getMaxScaleOnAxis();
    if(!(reach<1.4))return false;
    clearance=Math.max(.5,reach+.04);
    if(Math.abs(x)<half-plan.t-clearance && y>plan.floorY+clearance && y<ceiling(z-partitionZ)-clearance &&
       z>plan.z0+plan.t+clearance && z<plan.z1-plan.t-clearance && Math.abs(z-partitionZ)>.6+clearance)
      inside=z>partitionZ?1:-1;
    masked=mask?.begin(camera,clearance);
    let enclosed=masked&&!inside?mask.entry:0;
    if(inside&&masked){
      // Clip even very large terrain strips when the sole exit is
      // completely behind the lens. Keep the entire room and its shell.
      const end=inside>0?plan.z1:plan.z0;
      opening.min.set(-door,plan.floorY-.12,Math.min(end,end-inside*plan.t)-.12);
      opening.max.set(door,plan.colH,Math.max(end,end-inside*plan.t)+.12);
      if(!mask.view.intersectsBox(opening))enclosed=inside;
    }
    if(enclosed){
      // Include the entire corridor from the eye through the door. In
      // particular retain the nearby porch shafts while backing out.
      localArea.min.set(-half-2,.15,enclosed>0?partitionZ-2:Math.min(z,plan.z0)-2);
      // The eaves of the roof come down to the top of the walls.
      localArea.max.set(half+2,Math.min(ceiling(enclosed)+2,plan.wallTop-.02),enclosed>0?Math.max(z,plan.z1)+2:partitionZ+2);
      terrainBounds=area.copy(localArea).expandByScalar(2).applyMatrix4(temple.matrixWorld);
    }
    return true;
  }
  function missesDoor(local,world,side,entering,horizontal=Infinity){
    const end=side>0?plan.z1:plan.z0;
    const len=side*(end-eye.z)-plan.t;
    if(entering){
      // From beside the nave neither chamber can be seen through its
      // solid side wall. A centred approach from the other end still
      // has the closed partition between the eye and the far chamber.
      if(len>clearance && (Math.abs(eye.x)>half+clearance||
          side*(eye.z-partitionZ)<-.6-clearance))return true;
      if(len>=-plan.t-clearance)return false;
    }
    bound.copy(local).applyMatrix4(world).applyMatrix4(inverse);
    const p=bound.center,r=bound.radius+margin;
    if(!entering && Math.abs(p.x)<=half+r && p.y>=plan.floorY-r && p.y<=ceiling(side)+r &&
       side*(p.z-partitionZ)>=-r && side*(p.z-end)<=r)return false;
    if(!entering&&terrainBounds)return true;
    const d=(entering?-side:side)*(p.z-eye.z);
    const width=horizontal<r&&world.equals(temple.matrixWorld)?horizontal:r;
    return d+r<0 || outside(-door-eye.x,door-eye.x,Math.abs(len),p.x-eye.x,d,width) ||
      outside(plan.floorY-.12-eye.y,plan.colH-eye.y,Math.abs(len),p.y-eye.y,d,r);
  }
  // A paving run can be 18 m across but only a few cm high. A sphere
  // that wide reaches above the sill even from the foot of the ascent.
  // Evaluate the four aperture planes against the extremal box corners.
  // Keep a run that straddles the partition if either chamber admits it.
  function missesPaving({min:a,max:b},side){
    const e=margin-.08,min={x:a.x-e,y:a.y-e,z:a.z-e},max={x:b.x+e,y:b.y+e,z:b.z+e};
    if(side>0?max.z<partitionZ:min.z>partitionZ)return true;
    const end=side>0?plan.z1:plan.z0;
    const len=side*(eye.z-end)+plan.t;
    if(len< -clearance&&(Math.abs(eye.x)>half+clearance||
        side*(eye.z-partitionZ)<-.6-clearance))return true;
    if(len<=plan.t+clearance)return false;
    const near=side*(eye.z-(side>0?max.z:min.z));
    const far=side*(eye.z-(side>0?min.z:max.z));
    const left=-door-eye.x,right=door-eye.x;
    const low=plan.floorY-.12-eye.y,high=plan.colH-eye.y;
    return (max.x-eye.x)*len<left*(left<0?far:near)||
      (min.x-eye.x)*len>right*(right>0?far:near)||
      (max.y-eye.y)*len<low*(low<0?far:near)||
      (min.y-eye.y)*len>high*(high>0?far:near);
  }
  function occludedBox(local,world){
    part.copy(local).applyMatrix4(frame.multiplyMatrices(inverse,world));
    if(terrainBounds&&!part.intersectsBox(localArea))return true;
    if(inside)return false;
    const p=part.getCenter(bound.center),r=part.max.sub(p);
    return mask.covered(p,r.x+.08,r.y+.08,r.z+.08);
  }
  for(const [name,side] of [['eastLower',1],['eastUpper',1],['east-Athena',1],['westIonic',-1],['timber',-1]]){
    const mesh=temple.getObjectByName('Parthenon:'+name);
    if(!mesh?.isMesh)continue;
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    const radius=shaftRadius(mesh);
    members.set(mesh,{occluded:(local,world)=>missesDoor(local,world,side,true,radius)||otherWalls(local,world)});
  }
  // Each of these finishes spans both chambers. Gold and interior also
  // reach the exterior, so they must remain on the ordinary path.
  // Allow Float32 rounding where the bronze touches the walls and bed.
  const inner=half-plan.t;
  const rooms=new Box3(new Vector3(-inner,plan.floorY,plan.z0+plan.t),
    new Vector3(inner,Math.min(ceiling(-1),ceiling(1)),plan.z1-plan.t)).expandByScalar(.00001);
  for(const name of ['bronze','tiles','wick']){
    const mesh=temple.getObjectByName('Parthenon:'+name);
    if(!mesh?.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.morphTargetInfluences||mesh.parent!==temple)continue;
    const g=mesh.geometry,position=g.attributes.position;
    if(!position?.count)continue;
    const version=position.version;
    g.computeBoundingBox();
    // Flame animation stays within the same 8 cm padding as missesDoor.
    const box=name==='wick'?g.boundingBox.clone().expandByScalar(.08):g.boundingBox;
    if(!rooms.containsBox(box))continue;
    if(!g.boundingSphere)g.computeBoundingSphere();
    const unchanged=world=>
      mesh.parent===temple&&mesh.geometry===g&&g.attributes.position===position&&position.version===version&&
      world.equals(temple.matrixWorld);
    members.set(mesh,{occluded:(local,world)=>(unchanged(world)&&
      (local.center.z+local.radius<partitionZ||missesDoor(local,world,1,true))&&
      (local.center.z-local.radius>partitionZ||missesDoor(local,world,-1,true))
    )||otherWalls(local,world),
      occludedBox:name==='tiles'?(box,world)=>unchanged(world)&&missesPaving(box,1)&&missesPaving(box,-1):undefined,
    });
  }
  const closed={occluded:()=>true};
  return {
    begin(camera){active=setEye(camera);return active;},
    get enclosed(){return !!(active&&inside&&terrainBounds)},
    get steady(){return !active||far&&!inside&&!masked},
    get terrainBounds(){return terrainBounds},
    get occludedBox(){if(masked&&(!inside||terrainBounds))return occludedBox},
    get revision(){return terrainBounds?(inside?2:3):masked?1:0},
    forMesh(mesh){
      if(!active)return;
      if(!inside)return members.get(mesh)??(masked?mask.columns.get(mesh):undefined);
      if(terrainBounds&&mask.columns.has(mesh))return closed;
      if(terrainBounds&&mesh.parent===temple&&mesh.matrixWorld.equals(temple.matrixWorld)&&
        roleOf(mesh).occluder==='temple'){
        // The interior bed is at least 12 mm above the dressed porch.
        // Check the actual surface bounds, even after a sector split.
        const g=mesh.geometry;
        if(!g.boundingBox)g.computeBoundingBox();
        if(g.boundingBox.max.y<=plan.floorY+.001||g.boundingBox.min.y>ceiling(inside)+.20)return closed;
      }
      if(terrainBounds)return members.get(mesh);
    },
    occluded(local,world){
      if(inside)return missesDoor(local,world,inside,false);
      if(!masked)return false;
      bound.copy(local).applyMatrix4(world).applyMatrix4(inverse);
      if(terrainBounds&&!localArea.intersectsSphere(bound))return true;
      return mask.covered(bound.center,bound.radius+.10);
    }
  };
}

// From across a street the painted facade can cover a whole district.
// Intersect the cone of the entire object, including its near side, with
// the solid mid-plane of each wall. Keep the doors open for this test
// even if their leaves happen to be shut. A distant object seen through
// a window still has to clear the other walls to be visible.
function streetWalls(entries,eye,root){
  const blocks=[],bound=new Sphere();let close=false;
  const buildings=entries.filter(({shell})=>shell.openings?.front?.length===3)
    .map(({spec,floorY,shell})=>{
      const {inset,front,left,right}=shell.openings;
      const hw=spec.w/2-inset,hd=spec.d/2-inset;
      return {spec,floorY,hw,hd,c:Math.cos(spec.rotY),s:Math.sin(spec.rotY),walls:[
        {side:false,coord:-hd,reach:hw-.09,holes:[]},
        {side:false,coord:hd,reach:hw-.09,holes:front},
        {side:true,coord:-hw,reach:hd-inset-.09,holes:left},
        {side:true,coord:hw,reach:hd-inset-.09,holes:right},
      ]};
    });
  function begin(){
    blocks.length=0;close=false;
    for(const b of buildings){
      const {spec,c,s,hw,hd}=b;
      const dx=eye.x-spec.x,dz=eye.z-spec.z;
      if(dx*dx+dz*dz>26*26)continue;
      b.x=dx*c-dz*s;b.z=dx*s+dz*c;b.y=eye.y-b.floorY;
      if(Math.abs(b.x)<=hw+.5&&Math.abs(b.z)<=hd+.5)continue;
      if(b.y< -4||b.y>spec.h+4)continue;
      for(const face of b.walls){
        const parallel=face.side?b.z:b.x;
        const delta=face.coord-(face.side?b.x:b.z);
        face.sign=Math.sign(delta);face.len=Math.abs(delta);
        if(face.len<.5+SWAY&&Math.abs(parallel)<face.reach+SWAY)close=true;
        face.lo=-face.reach-parallel;
        face.hi=face.reach-parallel;
        face.anchor=parallel;
      }
      blocks.push(b);
    }
    return blocks.length!==0;
  }
  function occluded(local,world){
    bound.copy(local).applyMatrix4(world);
    const p=bound.center,r=bound.radius+.08;
    const dx=p.x-root.position.x-eye.x,dz=p.z-root.position.z-eye.z,y=p.y-root.position.y-eye.y;
    for(const b of blocks){
      const x=dx*b.c-dz*b.s,z=dx*b.s+dz*b.c;
      faces: for(const f of b.walls){
        const d=(f.side?x:z)*f.sign;
        // Seen past an edge near by, a thing far off comes into view by more than the eye has moved.
        if(f.len<.5||d-r-SWAY<=f.len)continue;
        const u=f.side?z:x,e=r+SWAY*(d/f.len+1);
        if(outside(f.lo,f.hi,f.len,u,d,-e)||
           outside(.08-b.y,b.spec.h-.08-b.y,f.len,y,d,-e))continue;
        for(const hole of f.holes){
          const mid=(f.side?hole.z:hole.x)-f.anchor,half=hole.w/2+.06;
          if(!outside(mid-half,mid+half,f.len,u,d,e)&&
             !outside(hole.sill-.06-b.y,hole.sill+hole.h+.06-b.y,f.len,y,d,e))continue faces;
        }
        return true;
      }
    }
    return false;
  }
  return {begin,occluded,get close(){return close}};
}

export function roomVisibility(entries,root,horizon,temple){
  const chambers=temple&&templeDoors(temple,otherWalls);
  const halls=enclosedRooms(root);
  const eye=new Vector3(),bound=new Sphere();
  const clip=new Matrix4(),frame=new Matrix4(),view=new Frustum(),box=new Box3();
  const roomBox=new Box3();
  let courtVisible,leftVisible,rightVisible,ceiling,terrainBounds;
  const walls=streetWalls(entries,eye,root);
  const panels=streetPanels(root);
  let outsideHouses=false;
  let room,land,summit,insideHall,street,ex,ey,ez,hw,hd,top,c,s;
  function sideVisible(windows,x){
    for(const {z,w,h,sill} of windows){
      box.min.set(x-.1,sill-.1,z-w*.5-.1);
      box.max.set(x+.1,sill+h+.1,z+w*.5+.1);
      if(view.intersectsBox(box))return true;
    }
    return false;
  }
  function openingsInView(camera,spec,floorY){
    // A large distant sphere can reach a high opening above the frame
    // while its base overlaps the picture behind solid plaster. Test the
    // openings themselves against the lens once, in local coordinates.
    frame.makeRotationY(spec.rotY).setPosition(spec.x+root.position.x,
      floorY+root.position.y,spec.z+root.position.z);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(frame);
    view.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth);
    leftVisible=sideVisible(room.left,-hw);
    rightVisible=sideVisible(room.right,hw);
    if(room.court){
      const {halfWidth,back,front,y}=room.court;
      box.min.set(-halfWidth-.1,y-.1,back-.1);
      box.max.set(halfWidth+.1,y+.1,front+.1);
      courtVisible=view.intersectsBox(box);
    }
    // Looking into a workshop with every exit out of frame, even a
    // distant hillside can have a sphere large enough to overlap the
    // room. Keep the complete foundation and overhang in the terrain
    // pass. Any glimpse through a window or above a gable disables this.
    const roofClosed=room.court?!courtVisible:ey<room.gable.clearEyeY;
    if(ez>hd-.49||leftVisible||rightVisible||!roofClosed||!room.front?.length)return;
    for(const {x,w,sill,h} of room.front){
      box.min.set(x-w/2-.1,sill-.1,hd-.1);
      box.max.set(x+w/2+.1,sill+h+.1,hd+.1);
      if(view.intersectsBox(box))return;
    }
    roomBox.min.set(-spec.w/2,-5,-spec.d/2);
    roomBox.max.set(spec.w/2,ceiling,spec.d/2);
    terrainBounds=roomBox.expandByScalar(2).applyMatrix4(frame);
  }
  let views=0,byHill=false;
  function begin(camera,hold=false){
    // Seen from a hand further on, walls and streets hide the same things.
    if(hold)return covered;
    return covered=look(camera);
  }
  let covered=false;
  function look(camera){
    views++;
    land=horizon?.begin(camera);
    summit=chambers?.begin(camera);
    insideHall=halls?.begin(camera);
    room=null;terrainBounds=chambers?.terrainBounds??null;street=false;outsideHouses=false;
    if(insideHall)return true;
    eye.setFromMatrixPosition(camera.matrixWorld).sub(root.position);
    if(!camera.isPerspectiveCamera||camera.near>.16||nearRadius(camera)>.45)return !!(land||summit);
    for(const {spec,floorY,shell} of entries){
      const x=eye.x-spec.x,z=eye.z-spec.z;
      if(!shell.openings||x*x+z*z>(spec.w+spec.d)**2)continue;
      c=Math.cos(spec.rotY);s=Math.sin(spec.rotY);
      ex=x*c-z*s;ey=eye.y-floorY;ez=x*s+z*c;
      hw=spec.w*.5-shell.openings.inset;
      hd=spec.d*.5-shell.openings.inset;
      top=spec.h-.08;
      // Leave extra clearance for the near clip plane at an oblique angle.
      if(Math.abs(ex)>hw-.49||ey<.5||ey>top-.5||ez< -hd+.49||ez>hd+2)continue;
      room=shell.openings;
      ceiling=room.court?room.court.y+.72:room.gable?.ceiling??top;
      leftVisible=rightVisible=courtVisible=true;
      if(room.court||room.gable)openingsInView(camera,spec,floorY);
      return true;
    }
    street=walls.begin();
    outsideHouses=panels?.begin(camera);
    return !!(land||summit||street||outsideHouses);
  }
  function behindWalls(local,world){
    bound.copy(local).applyMatrix4(world);
    const p=bound.center;
    const vx=p.x-eye.x-root.position.x,vz=p.z-eye.z-root.position.z;
    const x=vx*c-vz*s,y=p.y-eye.y-root.position.y,z=vx*s+vz*c,r=bound.radius+.08;
    // Retain the room and the overhanging roof. Its underside remains
    // visible even with the sky out of frame.
    const pad=r+(y+ey+r>=top?1.2:0);
    if(Math.abs(x+ex)<=hw+pad&&Math.abs(z+ez)<=hd+pad&&y+ey>=-r&&y+ey<=ceiling+r)return false;
    // Only use the front masonry once the full near plane is inside.
    if(ez<=hd-.49&&room.front?.length){
      const len=hd-ez;
      if(z+r>=len)for(const w of room.front){
        if(!outside(w.x-w.w*.5-ex,w.x+w.w*.5-ex,len,x,z,r)&&
           !outside(w.sill-ey,w.sill+w.h-ey,len,y,z,r))return false;
      }
    }else if(z+r>=0)return false;
    // At the doorstep all rays to the object must cross the front
    // rectangle before we can use the other walls.
    if(ez>=hd){
      const len=ez-hd;
      if(-z-r<=len||outside(-hw-ex,hw-ex,len,x,-z,-r)||
         outside(-ey,top-ey,len,y,-z,-r))return false;
    }
    if(room.court){
      const {halfWidth,back,front,y:height}=room.court;
      const len=height-ey;
      if(courtVisible&&y+r>=len&&!outside(-halfWidth-ex,halfWidth-ex,len,x,y,r)&&
         !outside(back-ez,front-ez,len,z,y,r))return false;
    }else if(!room.gable||ey>=room.gable.clearEyeY){
      if(y+r>=top-ey&&!outside(-hw-ex,hw-ex,top-ey,x,y,r)&&
         !outside(-hd-ez,hd-ez,top-ey,z,y,r))return false;
    }
    for(const side of [-1,1]){
      if(!(side<0?leftVisible:rightVisible))continue;
      const len=hw-side*ex,d=side*x;
      if(d+r<len)continue;
      const windows=side<0?room.left:room.right;
      for(const w of windows){
        if(!outside(w.z-w.w*.5-ez,w.z+w.w*.5-ez,len,z,d,r)&&
           !outside(w.sill-ey,w.sill+w.h-ey,len,y,d,r))return false;
      }
    }
    return true;
  }
  function otherWalls(local,world){
    if((insideHall&&halls.occluded(local,world))||(room&&behindWalls(local,world))||
      (street&&walls.occluded(local,world))||(outsideHouses&&panels.occluded(local,world)))return true;
    return byHill=!!(land&&horizon.occluded(local,world));
  }
  return {
    // A ball found hidden hides everything inside it (see view-grid.js).
    hidesWholes:true,
    // Counts the views, so that a test need not be repeated in each (sight.js).
    get views(){return views},
    // Whether a hill gave the last answer, and for how long that holds.
    get byHill(){return byHill},
    get place(){return land?horizon.place:0},
    begin,forMesh:chambers?.forMesh,
    /** Whether what is hidden now stays hidden for a hand's breadth. Inside a room, and at the temple, doors and columns make no such promise. */
    get steady(){return !(room||insideHall||summit&&!chambers.steady||street&&walls.close)},
    get templeEnclosed(){return chambers?.enclosed??false},
    get terrainBounds(){return terrainBounds},
    occludedBox(local,world){
      return !!(summit&&chambers.occludedBox?.(local,world))||
             !!(land&&horizon.occludedBox?.(local,world));
    },
    get revision(){return 4*(panels?.revision??0)+(chambers?.revision??0)},
    occluded(local,world){
      byHill=false;
      return !!(summit&&chambers.occluded(local,world)) || otherWalls(local,world);
    },
  };
}
