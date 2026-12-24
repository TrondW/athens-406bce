// The leaves of the thirteen gates: where each hangs, which way it turns, and
// how far it stands closed at this moment. The builders of the gates hang the
// boards here, the collision world asks here what is solid, crowds and carts
// ask whether the way is open. src/life/gates/ turns them.
//
// Lengths are metres in the frame of the gate, as in athens_master_plan.js:
// x along the wall, z towards the city. A leaf hangs on its pivot (x,z) and
// lies along +z when it is open. Its bronze faces the passage, so that it
// faces the country when it is shut.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DIPYLON,HISTORIC_GATES,SACRED_GATE,THEMISTOCLEAN_WALL_RING,isInsideThemistocleanWall} from './athens_master_plan.js';
import {declareRole} from '../core/roles.js';
import {heightAt} from '../world/athens_heightfield.js';

/** The leaf of a road gate reaches from its pivot to the middle of the passage. */
export const roadLeaf=width=>({x:width*.48-.12,z:.12,length:width*.48-.125});

function plan(gate){
  const c=gate.id==='dipylon'?DIPYLON:gate.id==='sacred'?SACRED_GATE:null,g={id:gate.id,width:gate.width,leaves:[],openings:[],shut:false,cart:0};
  const leaf=(x,z,length,way)=>{const l={gate:g,x,z,length,way,p:0,rate:0,angle:0,solid:false,door:null,pivot:null};g.leaves.push(l);return l};
  if(c){
    Object.assign(g,{x:c.x,z:c.z,rotY:c.rotY,head:c.head});
    const doors=[...c.doors].sort((a,b)=>a.x-b.x);
    for(let i=0;i<doors.length;i+=2)g.openings.push({leaves:[0,1].map(k=>{const d=doors[i+k],l=leaf(d.x,d.z-d.d/2+.08,d.d-.08,d.opens);l.door=d;return l})});
  }else{
    const [x,z]=THEMISTOCLEAN_WALL_RING[gate.idx],[a,b]=THEMISTOCLEAN_WALL_RING[(gate.idx+1)%THEMISTOCLEAN_WALL_RING.length],r=roadLeaf(gate.width);
    Object.assign(g,{x,z,rotY:-Math.atan2(b-z,a-x),head:5.6});
    g.openings.push({leaves:[-1,1].map(s=>leaf(s*r.x,r.z,r.length,-s))});
  }
  for(const o of g.openings){const [a,b]=o.leaves;Object.assign(o,{a:a.x,b:b.x,z:a.z,mid:(a.x+b.x)/2,reach:a.length,bar:0,fall:0})}
  g.cos=Math.cos(g.rotY);g.sin=Math.sin(g.rotY);
  g.world=(u,v)=>[g.x+u*g.cos+v*g.sin,g.z-u*g.sin+v*g.cos];
  g.local=(x,z)=>[(x-g.x)*g.cos-(z-g.z)*g.sin,(x-g.x)*g.sin+(z-g.z)*g.cos];
  return g;
}
/** All of them, one set for the whole page. */
export const gates=HISTORIC_GATES.map(plan);
export const gateOf=id=>gates.find(g=>g.id===id);

/** On the city side of the doors? The two courts at the Kerameikos lie within the ring, but before the doors. */
export function cityside(x,z){
  if(!isInsideThemistocleanWall(x,z))return false;
  for(const g of gates)if(g.openings[0].leaves[0].door){const [u,v]=g.local(x,z);if(Math.abs(u)<13&&v<g.openings[0].z&&v>-26)return false}
  return true;
}

// ---- the boards ----
const plain=g=>{const out=g.index?g.toNonIndexed():g.clone();if(!out.attributes.normal)out.computeVertexNormals();
  if(!out.attributes.uv)out.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*out.attributes.position.count),2));
  for(const k of Object.keys(out.attributes))if(!['position','normal','uv'].includes(k))out.deleteAttribute(k);return out};
function joined(parts,name){
  const by=new Map();
  for(const {geometry,material} of parts)by.set(material,[...(by.get(material)??[]),geometry]);
  return [...by].map(([material,list])=>{const m=new T.Mesh(mergeGeometries(list,false),material);m.name=name;m.castShadow=m.userData.castShadow=false;m.receiveShadow=true;return declareRole(m,{moves:'door'})});
}
/** Take what was added to `group` since `from` off the wall and hang it on the pivot of this leaf. */
export function hang(group,from,leaf){
  const parts=group.children.slice(from).map(m=>{m.updateMatrix();const geometry=plain(m.geometry);geometry.applyMatrix4(m.matrix);geometry.translate(-leaf.x,0,-leaf.z);group.remove(m);return {geometry,material:m.material}});
  const pivot=new T.Group();pivot.name='gate-leaf';pivot.position.set(leaf.x,0,leaf.z);pivot.add(...joined(parts,'gate-leaf:'+leaf.gate.id));
  leaf.pivot=pivot;return pivot;
}
/**
 * One group with every leaf of a gate, its bars, and the boards that fill the
 * slope under a leaf when it is shut. bottoms: the lower edge of each leaf, in the order of gate.leaves.
 */
export function gateLeaves(gate,pivots,{wood,bottoms}){
  const root=new T.Group(),y=heightAt(gate.x,gate.z),rel=(u,v)=>heightAt(...gate.world(u,v))-y;
  root.name='gate-leaves:'+gate.id;root.position.set(gate.x,y,gate.z);root.rotation.y=gate.rotY;root.add(...pivots);
  for(const o of gate.openings){
    const z=o.z+.27,low=Math.max(...o.leaves.map(l=>bottoms[gate.leaves.indexOf(l)])),width=o.b-o.a,beam=new T.BoxGeometry(width-.1,.26,.17);
    o.barMesh=joined([{geometry:plain(beam),material:wood}],'gate-bar:'+gate.id)[0];o.barMesh.position.set(o.mid,0,z);o.barAt=low+1.32;o.barFrom=gate.head+.24;
    // Below a level leaf the road falls away: a board on edge closes the gap.
    const feet=o.leaves.map(l=>{
      const n=6,x0=l.x,x1=l.x+l.way*l.length,top=bottoms[gate.leaves.indexOf(l)]+.06,parts=[];
      for(let i=0;i<n;i++){const x=x0+(x1-x0)*(i+.5)/n,h=top-rel(x,z)+.12;if(h>.14){const b=new T.BoxGeometry(l.length/n-.01,h,.09);b.translate(x,top-h/2,o.z+.13);parts.push({geometry:plain(b),material:wood})}}
      return parts;
    }).flat();
    o.footMesh=feet.length?joined(feet,'gate-foot-boards:'+gate.id)[0]:null;
    for(const m of [o.barMesh,o.footMesh])if(m){m.visible=false;root.add(m)}
  }
  gate.root=root;show(gate);return root;
}
const smooth=t=>t*t*(3-2*t);
/** Put the boards where the state says. Costs nothing unless it is called. */
export function show(gate){
  for(const l of gate.leaves){l.angle=l.way*smooth(l.p)*Math.PI/2;if(l.pivot)l.pivot.rotation.y=l.angle}
  for(const o of gate.openings){
    if(o.barMesh){o.barMesh.visible=o.bar>0;o.barMesh.position.y=o.barFrom+(o.barAt-o.barFrom)*smooth(o.bar)}
    if(o.footMesh){const p=Math.min(o.leaves[0].p,o.leaves[1].p),t=smooth(Math.max(0,(p-.72)/.28));o.footMesh.visible=t>0;o.footMesh.position.y=-.9*(1-t)}
  }
}

// ---- what stops a body ----
/** One slab for each half of a passage. It is solid while that leaf is shut. */
export function leafSolids(world){
  for(const g of gates){
    const y=heightAt(g.x,g.z);
    for(const l of g.leaves){
      const over=.45,from=l.x-l.way*over,to=l.x+l.way*l.length;
      world._addLocalOBB(g,(from+to)/2,l.z,Math.abs(to-from)/2+.02,.19,y-3,y+g.head,'gate-leaf:'+g.id,{blocksCamera:true,isPassable:()=>!l.solid});
    }
    // While the townspeople ask, `crowd` says where. They stop, and turn back, where the leaves cannot
    // reach them; whoever is already nearer than that may go on and walks out on either side.
    for(const o of g.openings)for(const [v,s] of [[o.z-.8,-1],[o.z+o.reach+.7,1]])
      world._addLocalOBB(g,o.mid,v+s*.4,(o.b-o.a)/2+.6,.4,y-3,y+g.head,'gate-line:'+g.id,{blocksCamera:false,
        isPassable:()=>{const p=world.crowd;return !p||!g.shut||((p.x-g.x)*g.sin+(p.z-g.z)*g.cos-v)*s<0}});
  }
}
/** An open leaf of the two courts is in the way where it stands; a turning one is not. */
export const doorStands=door=>{let l=null;return ()=>{l??=gates.flatMap(g=>g.leaves).find(l=>l.door===door);return !!l&&l.p>.02}};

/** For the carts: does one here, going this way, have to halt before a gate? (x,z) is the axle; the ox reaches 3.8 m further. */
export function haltsCart(x,z,tx,tz){
  let halt=false;
  for(const g of gates){
    if(!g.shut||Math.abs(x-g.x)>22||Math.abs(z-g.z)>22)continue;
    const [u,v]=g.local(x,z),dv=tx*g.sin+tz*g.cos,du=tx*g.cos-tz*g.sin,s=Math.sign(dv);if(Math.abs(dv)<.3)continue;
    for(const o of g.openings){
      const near=s>0?o.z-.9:o.z+o.reach+.8,far=s>0?o.z+o.reach+.8:o.z-.9,left=(near-v)/dv,at=u+du*Math.max(0,left);
      if(at<o.a-1||at>o.b+1)continue;
      if(left>3.7&&left<5.6)halt=true;            // the nose is just before the passage
      else if(left<=3.7&&(far-v)*s>-1.5)g.cart=.3; // it is in it, and goes on
    }
  }
  return halt;
}
