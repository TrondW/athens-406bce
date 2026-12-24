// Most of the city never moves. Three still composes every object's matrix and
// multiplies it by its parent's in every pass of every frame. Remember what each
// world matrix was made from (own position, turn and scale, the parent, and the
// parent's matrix) and do the work again only when one of these is different.
import {Frustum,Object3D,Sphere} from 'three';
const P=Object3D.prototype;
const F=Frustum.prototype;
export const original={updateMatrixWorld:P.updateMatrixWorld,updateWorldMatrix:P.updateWorldMatrix};
const intersectsObject=F.intersectsObject;
let version=1;
// What has stood for REST pictures is asked every time whether it has moved, but
// only every fourth picture whether it has turned or grown on the spot.
export const REST=60;

function refresh(o,force,glance=false){
  const {parent}=o;let known=o._stood;
  if(known===undefined)known=o._stood={t:new Float64Array(10).fill(NaN),parent:undefined,seen:0,made:0,rests:0};
  if(o.matrixAutoUpdate){
    const p=o.position,t=known.t,went=o.isCamera||o.pivot||t[0]!==p.x||t[1]!==p.y||t[2]!==p.z;
    if(went||!glance||known.rests<REST||(o.id+turn&3)===0){
      const {quaternion:q,scale:s}=o;
      // Cameras and pivots keep the plain route: their matrices are also set directly.
      if(went||t[3]!==q._x||t[4]!==q._y||t[5]!==q._z||t[6]!==q._w||t[7]!==s.x||t[8]!==s.y||t[9]!==s.z){
        o.updateMatrix();known.rests=0;
        t[0]=p.x;t[1]=p.y;t[2]=p.z;t[3]=q._x;t[4]=q._y;t[5]=q._z;t[6]=q._w;t[7]=s.x;t[8]=s.y;t[9]=s.z;
      }else if(glance)known.rests++;
    }
  }
  const made=parent===null?0:parent._stood===undefined?-1:parent._stood.made;
  if(!(o.matrixWorldNeedsUpdate||force||parent!==known.parent||made!==known.seen||made===-1||!o.matrixWorldAutoUpdate))return false;
  if(o.matrixWorldAutoUpdate===true){
    if(parent===null)o.matrixWorld.copy(o.matrix);
    else o.matrixWorld.multiplyMatrices(parent.matrixWorld,o.matrix);
  }
  o.matrixWorldNeedsUpdate=false;
  known.parent=parent;known.seen=made;known.made=version++;
  return true;
}
/** One walk through all that is to be seen instead of two: places every object and hands it to `see`.
 *  What is hidden is placed when it is new, when it is shown again, and now and then in between. */
export function placeVisible(o,see,force=false){
  if(!o.visible){if(o._stood===undefined||(o.id+turn&31)===0)o.updateMatrixWorld(force);return}
  if(o.parent===null)turn++;
  // Skinned bodies, cameras and the like have more to do.
  if(o.updateMatrixWorld!==placed)o.updateMatrixWorld(force);
  else if(refresh(o,force,true))force=true;
  see(o);
  const {children}=o;
  for(let i=0,l=children.length;i<l;i++)placeVisible(children[i],see,force);
}
/** The same in pieces of about half a millisecond, see between.js. Long groups are opened. */
export function* placeSteps(o,see,clock=()=>performance.now(),since={t:clock()},force=false){
  if(!o.visible||o.updateMatrixWorld!==placed||o.children.length<(o.parent===null?1:12)){placeVisible(o,see,force);return}
  if(o.parent===null)turn++;
  if(refresh(o,force,true))force=true;
  see(o);
  // Whoever is added or taken away in a pause comes in the next picture.
  for(const child of o.children.slice()){
    if(child.parent!==o)continue;
    if(clock()-since.t>.5){yield 'place';since.t=clock()}
    if(child.children.length>=12)yield* placeSteps(child,see,clock,since,force);else placeVisible(child,see,force);
  }
}
// Every picture, the sun and each reflection ask of all of them whether they can
// be seen, and three carries the sphere of each into the world anew every time.
// Keep the sphere as long as the object and its own sphere stay the same.
export function sphereInWorld(o){
  let b=o.boundingSphere;
  if(b===undefined){const g=o.geometry;if(g.boundingSphere===null)g.computeBoundingSphere();b=g.boundingSphere}
  else if(b===null){o.computeBoundingSphere();b=o.boundingSphere}
  const known=o._stood,e=o.matrixWorld.elements,c=b.center;let w=known.ball;
  if(w===undefined)w=known.ball={world:new Sphere(),k:new Float64Array(9).fill(NaN)};
  const k=w.k;
  // Some set a world matrix by hand: a second look at place and size.
  if(k[0]!==known.made||k[1]!==b.radius||k[2]!==c.x||k[3]!==c.y||k[4]!==c.z||k[5]!==e[12]||k[6]!==e[13]||k[7]!==e[14]||k[8]!==e[0]){
    w.world.copy(b).applyMatrix4(o.matrixWorld);
    k[0]=known.made;k[1]=b.radius;k[2]=c.x;k[3]=c.y;k[4]=c.z;k[5]=e[12];k[6]=e[13];k[7]=e[14];k[8]=e[0];
  }
  return w.world;
}
let placed=null,turn=0;
export function install(){
  P.updateMatrixWorld=function(force){
    if(refresh(this,force))force=true;
    const {children}=this;
    for(let i=0,l=children.length;i<l;i++)children[i].updateMatrixWorld(force);
  };
  placed=P.updateMatrixWorld;
  F.intersectsObject=function(o){return o._stood===undefined?intersectsObject.call(this,o):this.intersectsSphere(sphereInWorld(o))};
  P.updateWorldMatrix=function(updateParents,updateChildren,force=false){
    if(updateParents===true&&this.parent!==null)this.parent.updateWorldMatrix(true,false);
    if(refresh(this,force))force=true;
    if(updateChildren===true){
      const {children}=this;
      for(let i=0,l=children.length;i<l;i++)children[i].updateWorldMatrix(false,true,force);
    }
  };
}
export function uninstall(){Object.assign(P,original);F.intersectsObject=intersectsObject;placed=null}
install();
