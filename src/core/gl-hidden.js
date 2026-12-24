// What stands behind something else, asked of the graphics card. Hills, walls
// and temples have exact tests of their own. This finds the rest: a quarter
// behind a row of houses, the far half of the Agora behind a stoa.
//
// After the city is drawn, plain boxes around distant neighbourhoods are drawn
// unseen against its depth, and the card says whether any pixel would show. The
// answer comes some frames later. So the boxes are wider than what they hold,
// the more so the faster the walker moves, and an answer soon grows old.
import {Box3,BoxGeometry,DoubleSide,Frustum,Matrix4,Mesh,MeshBasicMaterial,Points,PointsMaterial,Sphere,Vector3} from 'three';
import {allPlacements} from '../world/tree-batches.js';
import {roleOf} from './roles.js';

const NEAR=45,CELL=48,WIDE=70,LATENCY=7,CLOSE=4,NEW=60,BUDGET=90,HUGE=2500;
const blank={colorWrite:false,depthWrite:false,fog:false,toneMapped:false};

export function boundsOf(mesh,out=new Box3()){
  const g=mesh.geometry,many=mesh.isInstancedMesh&&allPlacements.get(mesh);
  if(mesh.isInstancedMesh&&!many)return null;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!many){
    if(!g.boundingBox&&g.attributes.position.count<20000)g.computeBoundingBox();
    if(g.boundingBox)return out.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld).expandByScalar(.3);
    return g.boundingSphere.clone().applyMatrix4(mesh.matrixWorld).getBoundingBox(out).expandByScalar(.3);
  }
  const m=new Matrix4(),s=new Sphere(),b=new Box3();out.makeEmpty();
  for(let i=0;i<many.count;i++){
    s.copy(g.boundingSphere).applyMatrix4(m.fromArray(many.matrices,16*i).premultiply(mesh.matrixWorld));
    if(s.radius>0)out.union(s.getBoundingBox(b));
  }
  return out.expandByScalar(.3);
}
// Only things that stay where they are. What a sheer cloth hides still shows.
function still(m){
  if(!m.isMesh||m.isSkinnedMesh||m.isBatchedMesh||m.morphTexture||m.morphTargetInfluences||!m.frustumCulled||m.children.length||m.userData.occludePlacements||m.userData.actorEnvelope)return false;
  if(m.geometry.isInstancedBufferGeometry||(!Array.isArray(m.material)&&m.material.displacementMap))return false;
  const r=roleOf(m);return !r.moves&&!r.whole&&!r.water;
}

export function createSightTests(eye,root){
  const stats={groups:0,hidden:0,tests:0,meshes:0},records=new WeakMap(),cells=new Map(),visited=[];
  const at=new Vector3(),last=new Vector3(),axis=new Vector3(),size=new Vector3(),middle=new Vector3(),place=new Matrix4(),clip=new Matrix4(),view=new Frustum(),box=new Box3(),probe=new Matrix4();
  const cube=new Mesh(new BoxGeometry(),new MeshBasicMaterial({...blank,side:DoubleSide}));
  cube.matrixAutoUpdate=cube.matrixWorldAutoUpdate=false;
  // Three uploads a geometry only when its object is in the scene. The box is
  // drawn by hand, so the hook, which is in the scene, shares its geometry.
  const hook=new Points(cube.geometry,new PointsMaterial({...blank,transparent:true,size:0}));
  hook.name='Sight tests';hook.frustumCulled=false;hook.renderOrder=1e6;hook.matrixAutoUpdate=false;
  let gl=null,frame=0,move=0,pending=[];const pool=[];
  const group=()=>({box:new Box3(),empty:0,next:0,query:null,seen:new Vector3(),way:new Vector3(),at:new Vector3(),dir:new Vector3(),whole:false,wholeNow:false,frame:-1,hide:false,sunny:false});

  function read(){
    let n=0;
    for(const g of pending){
      if(!gl.getQueryParameter(g.query,gl.QUERY_RESULT_AVAILABLE)){pending[n++]=g;continue}
      const any=gl.getQueryParameter(g.query,gl.QUERY_RESULT);pool.push(g.query);g.query=null;
      g.answer(!any);
    }
    pending.length=n;
  }
  const answer=function(empty){
    // The first sight of nothing is asked again at once.
    this.empty=empty?this.empty+1:0;this.next=empty?this.empty>1?frame+3:0:frame+12+(frame*7+visited.length)%8;
    if(empty){this.seen.copy(this.at);this.way.copy(this.dir);this.whole=this.wholeNow}
  };
  // A box counts as whole if all of it was inside the picture that tested it.
  const inside=b=>view.planes.slice(0,4).every(({normal:n,constant})=>
    n.x*(n.x>0?b.min.x:b.max.x)+n.y*(n.y>0?b.min.y:b.max.y)+n.z*(n.z>0?b.min.z:b.max.z)+constant>0);

  function record(m){
    const b=boundsOf(m);if(!b||b.isEmpty()||!Number.isFinite(b.min.x+b.max.x))return null;
    b.min.sub(root.position);b.max.sub(root.position);b.getSize(size);b.getCenter(middle);
    if(Math.max(size.x,size.z)>HUGE)return null;
    let g;
    if(Math.max(size.x,size.z)>WIDE)g=group();
    else{
      const k=Math.floor(middle.x/CELL)+','+Math.floor(middle.z/CELL);
      g=cells.get(k);if(!g)cells.set(k,g=group());
    }
    g.answer=answer;
    // A newcomer has not been tested with the others.
    if(!g.box.containsBox(b)){g.box.union(b);g.empty=0;g.next=0}
    const e=m.matrixWorld.elements;
    return {group:g,geometry:m.geometry,x:e[12]-root.position.x,y:e[13]-root.position.y,z:e[14]-root.position.z};
  }
  hook.onBeforeRender=(renderer,scene,camera)=>{
    if(camera!==eye||!visited.length||!gl)return;
    // Whoever has waited longest goes first.
    const list=visited.filter(g=>!g.query&&g.next<=frame&&!g.sunny);
    if(list.length>BUDGET){list.sort((a,b)=>a.next-b.next);list.length=BUDGET}
    for(const g of list){
      const q=pool.pop()??gl.createQuery();if(!q)break;
      grown(g,box);box.getSize(size);box.getCenter(middle);
      cube.matrixWorld.makeScale(size.x,size.y,size.z).setPosition(middle);
      cube.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,cube.matrixWorld);
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,q);
      renderer.renderBufferDirect(camera,scene,cube.geometry,cube.material,cube,null);
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
      g.query=q;g.at.copy(at);g.dir.copy(axis);g.wholeNow=inside(box);pending.push(g);
    }
    stats.tests=list.length;visited.length=0;
  };
  function grown(g,out){
    out.copy(g.box);out.min.add(root.position);out.max.add(root.position);
    // While the eye moves, an edge close by uncovers what is behind it faster.
    const d=out.getCenter(middle).distanceTo(eye.position);
    return out.expandByScalar(d*Math.min(.25,.012+move*LATENCY/CLOSE));
  }
  return {hook,stats,
    /** Before the eye's picture: leaves out what was found hidden. */
    choose(renderer,lists,sun,hidden){
      gl=renderer.getContext();frame++;read();
      at.setFromMatrixPosition(eye.matrixWorld);place.copy(eye.matrixWorld);
      axis.setFromMatrixColumn(eye.matrixWorld,2);at.sub(root.position);
      const step=at.distanceTo(last);last.copy(at);
      move=Math.max(move*.9,Math.min(step,1));
      view.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse),eye.coordinateSystem,eye.reversedDepth);
      visited.length=0;stats.groups=stats.hidden=stats.meshes=0;let made=0;
      for(const list of lists)for(const m of list){
        if(!m.visible)continue;
        let r=records.get(m);
        if(r===undefined){
          if(!still(m)){records.set(m,null);continue}
          if(++made>NEW)continue;
          records.set(m,r=record(m));
        }
        if(!r)continue;
        const e=m.matrixWorld.elements,p=root.position;
        if(Math.abs(e[12]-p.x-r.x)+Math.abs(e[13]-p.y-r.y)+Math.abs(e[14]-p.z-r.z)>.02){records.set(m,null);continue}
        const g=r.group;
        // A loaded scan can replace a shape with a larger one.
        if(r.geometry!==m.geometry){records.delete(m);continue}
        if(g.frame!==frame){
          g.frame=frame;grown(g,box);
          const near=box.distanceToPoint(eye.position)<NEAR,out=!view.intersectsBox(box);
          g.sunny=near||!!sun?.intersectsBox(box);
          const fresh=g.empty>1&&at.distanceTo(g.seen)<move*(LATENCY+4)+.2&&(g.whole||axis.dot(g.way)>.99985);
          g.hide=fresh&&!near&&!out&&!g.sunny;
          if(near)g.empty=0;
          if(!out&&!near){visited.push(g);stats.groups++;if(g.hide)stats.hidden++;if(!fresh&&g.empty>1&&!g.query)g.next=0}
        }
        if(g.hide){hidden.push(m);m.visible=false;stats.meshes++}
      }
    },
    reset(){for(const g of cells.values())g.empty=0},
  };
}
