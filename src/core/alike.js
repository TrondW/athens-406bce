// Whether a thing may share its shader with things that differ from it only in being one or many, coloured or not, open on
// one side or on two (renderer.alike, see tools/three-in-steps.mjs). Each change of shader costs as much as drawing dozens
// of things, and a street needed 150 of them. A shader that itself asks whether it draws one or many keeps its own.
const ASKS=/USE_INSTANCING|USE_COLOR|rain|bird|dust|potterShade|citizen-motion/;
// The place and the colour of one among many take five of the card's sixteen numbered inputs. Faces and hands fill twelve themselves.
const FREE=11,inputs=g=>{let n=0;for(const k in g.attributes)n++;return n};
const known=new Map();
export function alike(material,object){
  if(!material.isMeshStandardMaterial||material.wireframe||object.isSkinnedMesh||object.isBatchedMesh||object.morphTexture||object.geometry.morphAttributes?.position||material.userData.apart)return false;
  const key=material.customProgramCacheKey();
  let ok=known.get(key);
  if(ok===undefined)known.set(key,ok=!ASKS.test(key)&&inputs(object.geometry)<=FREE);
  return ok;
}
