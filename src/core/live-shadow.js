// Shadows that keep step with their owners. The sun's map of a whole quarter
// is dear, so the engine draws it a few times a second. A man walks nine
// centimetres in that time: his shadow limped after him, and his own back
// flickered between sun and shade because the map still had him a hand's
// breadth behind. Here the map of all that stands still is kept apart. In every
// picture whoever is alive is drawn over a copy of it, with three's own shadow
// step, so no material has to know.
import * as T from 'three';

/** Whose outline changes from one picture to the next. Flocks and other batches have counts of their own. */
export const alive=o=>!o.isInstancedMesh&&(!!o.isSkinnedMesh||!!o.morphTargetInfluences||!!o.userData.hasShadowCaster||!!o.userData.livingShadow||o.userData.role?.moves==='cart');
// A jar in a hand, a door, a kid that runs: small things near the eye count as
// living from the moment they move until they have lain still for a while.
const NEAR=45**2,SMALL=45000,REST=1500;

export function livingShadows(renderer,eye,sun,root=null){
  const map=renderer.shadowMap,draw=map.render,list=[],stage={visible:true,children:[],layers:eye.layers},rest=()=>{},stats={casters:0,still:0,living:0};
  let still=null,due=false,marked=false,stale=false,skip=3,now=0,x=0,y=0,z=0;
  let last=new Float64Array(4096),until=new Float64Array(4096); // by the number of the object
  function moves(o){
    const e=o.matrixWorld.elements,dx=e[12]-eye.position.x,dz=e[14]-eye.position.z;if(dx*dx+dz*dz>NEAR)return false;
    const g=o.geometry,id=o.id;if(id>=last.length){const n=Math.max(id+1,2*last.length),a=new Float64Array(n),b=new Float64Array(n);a.set(last);b.set(until);last=a;until=b}
    const h=1+e[0]+2.1*e[1]+3.3*e[2]+4.7*e[4]+5.9*e[6]+7.1*e[8]+8.3*e[9]+11*(e[12]-x)+13*(e[13]-y)+17*(e[14]-z),was=last[id],up=until[id]>0;last[id]=h;
    if(!skip&&was!==0&&Math.abs(h-was)>1e-3){
      // A ship is too much to draw twice: for her the engine renews its map more often.
      if((g.index??g.attributes.position)?.count>SMALL){api.swift=true;return false}
      until[id]=now+REST;
    }else if(up&&now>until[id])until[id]=0;
    // It leaves the kept map, or goes back into it: that map is drawn anew at once.
    if(up!==until[id]>0)stale=true;
    return until[id]>0;
  }
  const seen=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
  function copy(from,to){
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel();
    renderer.copyTextureToTexture(from.depthTexture,to.depthTexture);renderer.setRenderTarget(target,face,level);
  }
  map.render=function(lights,scene,camera){
    if(stale&&camera===eye&&lights.includes(sun)){stale=false;map.needsUpdate=true}
    const all=map.needsUpdate||map.autoUpdate,shadow=sun.shadow;
    if(camera!==eye||!due&&!all||!lights.includes(sun))return draw.call(map,lights,scene,camera);
    if(all){
      for(const o of list)o.castShadow=false;
      try{draw.call(map,lights,scene,camera)}finally{for(const o of list)o.castShadow=true}
      const {width,height}=shadow.map;
      if(still?.width!==width||still.height!==height){
        still?.dispose();still=new T.WebGLRenderTarget(width,height,{format:T.RedFormat,depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)});
        still.texture.name=still.depthTexture.name='sun map without the living';renderer.initRenderTarget(still);
      }
      copy(shadow.map,still);marked=false;stats.still++;
    }
    due=false;stage.children=list.filter(seen);stats.casters=stage.children.length;
    // Nobody here, and nobody's mark left in the map.
    if(!still||!stage.children.length&&!marked)return;
    const clear=renderer.clear,moving=Object.getOwnPropertyDescriptor(shadow,'updateMatrices');
    // In place of an empty map they get the still one, seen from the same sun.
    renderer.clear=()=>{if(marked)copy(still,shadow.map)};shadow.updateMatrices=rest;map.needsUpdate=true;
    try{draw.call(map,[sun],stage,eye)}
    finally{renderer.clear=clear;map.needsUpdate=false;if(moving)Object.defineProperty(shadow,'updateMatrices',moving);else delete shadow.updateMatrices}
    marked=stage.children.length>0;stats.living++;
  };
  const api={stats,swift:false,
    /** Before the scene is searched for casters. */
    begin(){
      list.length=0;due=true;api.swift=false;now=performance.now();
      // After a shift of the origin nothing has moved, though every matrix has.
      const p=root?.position;if(p&&(p.x!==x||p.y!==y||p.z!==z)){x=p.x;y=p.y;z=p.z;skip=3}else if(skip)skip--;
    },
    /** True for a caster that is drawn here, so the engine need not renew its map for it. */
    takes(o){if(o.isInstancedMesh||!alive(o)&&!moves(o))return false;list.push(o);return true},
    dispose(){still?.dispose();still=null;map.render=draw}};
  return api;
}
