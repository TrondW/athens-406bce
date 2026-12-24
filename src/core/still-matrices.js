// Most of the city never moves. Three still composes every object's matrix and
// multiplies it by its parent's in every pass of every frame. Remember what each
// world matrix was made from (own position, turn and scale, the parent, and the
// parent's matrix) and do the work again only when one of these is different.
import {Object3D} from 'three';
const P=Object3D.prototype;
export const original={updateMatrixWorld:P.updateMatrixWorld,updateWorldMatrix:P.updateWorldMatrix};
let version=1;

function refresh(o,force){
  const {parent}=o;let known=o._stood;
  if(known===undefined)known=o._stood={t:new Float64Array(10).fill(NaN),parent:undefined,seen:0,made:0};
  if(o.matrixAutoUpdate){
    const {position:p,quaternion:q,scale:s}=o,t=known.t;
    // Cameras and pivots keep the plain route: their matrices are also set directly.
    if(o.isCamera||o.pivot||t[0]!==p.x||t[1]!==p.y||t[2]!==p.z||t[3]!==q._x||t[4]!==q._y||t[5]!==q._z||t[6]!==q._w||t[7]!==s.x||t[8]!==s.y||t[9]!==s.z){
      o.updateMatrix();
      t[0]=p.x;t[1]=p.y;t[2]=p.z;t[3]=q._x;t[4]=q._y;t[5]=q._z;t[6]=q._w;t[7]=s.x;t[8]=s.y;t[9]=s.z;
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
export function install(){
  P.updateMatrixWorld=function(force){
    if(refresh(this,force))force=true;
    const {children}=this;
    for(let i=0,l=children.length;i<l;i++)children[i].updateMatrixWorld(force);
  };
  P.updateWorldMatrix=function(updateParents,updateChildren,force=false){
    if(updateParents===true&&this.parent!==null)this.parent.updateWorldMatrix(true,false);
    if(refresh(this,force))force=true;
    if(updateChildren===true){
      const {children}=this;
      for(let i=0,l=children.length;i<l;i++)children[i].updateWorldMatrix(false,true,force);
    }
  };
}
export function uninstall(){Object.assign(P,original)}
install();
