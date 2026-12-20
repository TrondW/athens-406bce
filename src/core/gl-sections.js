// City-long strips previously survived almost every camera and every
// reflection. Share the original GPU attributes and give each sector an
// index list. The bounds must include *all three* corners, including long
// triangles which cross a sector boundary.
import {Box3, BufferAttribute, BufferGeometry, Sphere, Vector3} from 'three';

// Renderer metadata belongs to the *final* index. Don't put the bounds
// on userData, where cloning a neighbouring tile would copy the wrong runs.
const strips=new WeakMap();
export function streetRuns(geometry){
  const runs=strips.get(geometry);
  return runs&&runs.index===geometry.index&&runs.position===geometry.attributes.position&&
    runs.index?.version===runs.indexVersion&&runs.position.version===runs.positionVersion
    ?runs.sections:undefined;
}

function registerRuns(geometry,sections){
  const {index,attributes:{position}}=geometry;
  strips.set(geometry,{index,position,indexVersion:index?.version,positionVersion:position.version,sections});
  return sections;
}

// The eye often sees just a sliver of a 600 m terrain tile. Rows are
// extremely wide and shallow, so spheres would extend far above the
// horizon. Bound runs of the *final* index, including cutouts, sculpted
// cliffs and the appended refinements under the Long Walls. Sliding the
// ends of the draw preserves vertex sharing, face order and seam normals.
export function terrainRuns(mesh){
  if(!/^terrain-(?:core-2400m|macro-30km)-\d+$/.test(mesh.name))return;
  const g=mesh.geometry,{index,attributes:{position}}=g;
  const stride=3*128;
  if(!index||!position||index.count<=stride||index.count%3||g.groups.length||
     mesh.isSkinnedMesh||mesh.morphTargetInfluences||Array.isArray(mesh.material)||
     mesh.material.displacementMap||mesh.material.transparent)return;
  const rows=[],p=new Vector3();
  for(let start=0;start<index.count;start+=stride){
    const end=Math.min(index.count,start+stride),box=new Box3();
    for(let i=start;i<end;i++)box.expandByPoint(p.fromBufferAttribute(position,index.getX(i)));
    rows.push({start,end,box:box.expandByScalar(.04)});
  }
  return registerRuns(g,rows);
}

// Shorter runs inside a single immutable draw. Read the final index
// after partitioning, since adjacent tiles can share vertex buffers.
function sectionsOf(g,triangles,ranges,first=0,limit){
  const p=g.attributes.position,ix=g.index,n=limit??ix?.count??p.count;
  if(!Number.isInteger(triangles)||triangles<=0||n-first<=3*triangles)return [];
  const box=new Box3(),point=new Vector3(),parts=[];
  for(let start=first;start<n;start+=3*triangles){
    const end=Math.min(start+3*triangles,n);
    box.makeEmpty();
    for(let i=start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(p,ix?ix.getX(i):i));
    const bound=box.getBoundingSphere(new Sphere());
    if(!Number.isFinite(bound.radius))return [];
    bound.radius+=.02;
    parts.push(ranges?{start,end,bound,box:box.clone().expandByScalar(.04)}:bound);
  }
  return parts;
}

export function sectionBounds(g,triangles){
  return sectionsOf(g,triangles,false);
}

// Keep walkable surfaces intact in the scene. Limit only the eye draw,
// including merged stair flights laid in different parts of the city.
// Both indexed paving and unindexed batches retain their original order.
// Dense stationary contents use the same conservative clipping as
// architectural strips. Exclude deforming stems and textural proxies.
export function fixedFittings(mesh){
  return mesh.userData.staticFittings===true||
    /^(?:Tripods:(?:painted-offerings|offerings|fruit-vendor)|enterable-shell-precinct:.+)$/.test(mesh.name);
}

export function pavingRuns(mesh){
  const recess=/^neighborhoods:recess-merged:q\d_\d$/.test(mesh.name);
  const verge=!mesh.name&&mesh.parent?.name==='athens-road-moss-verges';
  if(!recess&&!verge&&(!fixedFittings(mesh)||mesh.userData.facadeSections)&&
     !/^(?:Parthenon:(?:tiles|gold|roof)|monuments-zone:[\w-]+:slab-m\d+|athens-steep-road-stairs-mesh|peripatos-(?:analemmata-walls|stone-stair-flights))$/.test(mesh.name))return;
  const g=mesh.geometry;
  if(!g.attributes.position||g.groups.length||mesh.isSkinnedMesh||
    (g.index?.count??g.attributes.position.count)<12000||
    mesh.morphTargetInfluences||Array.isArray(mesh.material)||mesh.material.displacementMap||
    mesh.material.transparent)return;
  // Recesses arrive grouped by house style, so adjacent openings can
  // be a kilometre apart. Give the opaque eye draw a spatial index.
  // Keep a single mesh, the original streaming radius and the UV seeds.
  if(recess&&!g.index){
    const cells=sectionGeometry(g,64);
    if(cells.length<2)return;
    const ids=new Uint32Array(g.attributes.position.count),rows=[];
    let start=0;
    for(const cell of cells){
      ids.set(cell.index.array,start);
      const end=start+cell.index.count;
      const box=cell.boundingBox.expandByScalar(.04);
      rows.push({start,end,box,bound:box.getBoundingSphere(new Sphere())});
      start=end;
    }
    rows.eyeIndex=new BufferAttribute(ids,1);
    return registerRuns(g,rows);
  }
  const sections=sectionsOf(g,verge?64:192,true);
  if(sections.length)return registerRuns(g,sections);
}

// A doorway may see only the end of a front wall. Bound shorter runs
// within each house without crossing its material or frontage boundary.
export function frontageRuns(mesh){
  if(!mesh.name.startsWith('enterable-shell-precinct:'))return;
  const g=mesh.geometry,p=g.attributes.position,parts=mesh.userData.facadeSections;
  if(g.index||!p||!parts?.length||g.groups.length||mesh.isSkinnedMesh||mesh.morphTargetInfluences||
    Array.isArray(mesh.material)||mesh.material.displacementMap||mesh.material.transparent)return;
  const point=new Vector3(),rows=[];
  let cursor=0;
  for(const {start,end,bound} of parts){
    if(start!==cursor||end<=start||end%3!==0||end>p.count)return;
    const runs=sectionsOf(g,192,true,start,end);
    if(runs.length)rows.push(...runs);
    else{
      const box=new Box3();
      for(let i=start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(p,i));
      rows.push({start,end,bound,box:box.expandByScalar(.04)});
    }
    cursor=end;
  }
  if(cursor===p.count)return registerRuns(g,rows);
}

export function sectionGeometry(source,span){
  const p=source.attributes.position, index=source.index?.array;
  const count=index?.length??p.count;
  const buckets=new Map(),point=new Vector3();
  for(let i=0;i<count;i+=3){
    const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2;
    const x=Math.floor((p.getX(a)+p.getX(b)+p.getX(c))/(3*span));
    const z=Math.floor((p.getZ(a)+p.getZ(b)+p.getZ(c))/(3*span));
    const key=x+z*65536;
    let cell=buckets.get(key);
    if(!cell)buckets.set(key,cell={box:new Box3(),ids:[]});
    cell.ids.push(a,b,c);
    cell.box.expandByPoint(point.fromBufferAttribute(p,a));
    cell.box.expandByPoint(point.fromBufferAttribute(p,b));
    cell.box.expandByPoint(point.fromBufferAttribute(p,c));
  }
  if(buckets.size<2)return [source];
  return Array.from(buckets.values(),({box,ids})=>{
    const part=new BufferGeometry();
    for(const [name,attribute] of Object.entries(source.attributes))part.setAttribute(name,attribute);
    part.setIndex(ids);
    part.boundingBox=box;
    part.boundingSphere=box.getBoundingSphere(new Sphere());
    return part;
  });
}

function sectorSize(mesh){
  // The merged Acropolis zone also contains the west gateway and Nike.
  // Avoid submitting both monuments while looking into the east chamber.
  // Leave walkable slabs, stair batches and individual room portals whole.
  if(/^monuments-zone:acropolis-[\w-]+:m\d+$/.test(mesh.name))return 55;
  if(/^monuments-zone:theatre-south-slope:m\d+$/.test(mesh.name))return 64;
  if(mesh.name==='Parthenon:dressed')return 20;
  if(/^themistoclean-city-wall:batched-/.test(mesh.name))return 320;
  if(/^long-wall-(north|south|phaleric):batched-/.test(mesh.name))return 840;
  if(/^tripods-choregic-(bronze|gilt|marble|trim)$/.test(mesh.name))return 50;
  if(!mesh.name&&/^athens-(stone-road-curbs|stream-embankments)$/.test(mesh.parent?.name))return 384;
}

// Only immutable opaque builders are eligible. Do this before computing
// the walking index so ground queries also get the tighter bounds.
export function partitionStreets(root){
  const jobs=[];
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||mesh.children.length||
       !mesh.parent||Array.isArray(mesh.material)||mesh.material.transparent)return;
    const span=sectorSize(mesh);
    if(!span)return;
    const g=mesh.geometry;
    if((g.index?.count??g.attributes.position.count)<84000||
       g.drawRange.start!==0||g.drawRange.count!==Infinity||g.groups.length||
       Object.keys(g.morphAttributes).length)return;
    jobs.push([mesh,span]);
  });
  for(const [mesh,span] of jobs){
    const parts=sectionGeometry(mesh.geometry,span);
    if(parts.length===1)continue;
    // A sector can span most of the approach to a gate. Trim its ends
    // independently without splitting the draw or reordering the masonry.
    const stride=256;
    for(const part of parts){
      const count=part.index.count;
      if(count<3000)continue;
      const sections=sectionsOf(part,stride,true);
      if(sections.length)registerRuns(part,sections);
    }
    mesh.geometry=parts[0];
    for(let i=1;i<parts.length;i++){
      const tile=mesh.clone(false);
      tile.geometry=parts[i];
      mesh.parent.add(tile);
    }
  }
}
