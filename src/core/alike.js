// Whether a thing may share its shader with things that differ from it only in being one or many, coloured or not, open on
// one side or on two (renderer.alike, see tools/three-in-steps.mjs). Each change of shader costs as much as drawing dozens
// of things, and a street needed 150 of them. A shader that itself asks whether it draws one or many keeps its own.
const ASKS=/USE_INSTANCING|USE_COLOR|rain|bird|dust|potterShade|citizen-motion/;
const known=new Map();
export function alike(material,object){
  if(!material.isMeshStandardMaterial||material.wireframe||object.isSkinnedMesh||object.isBatchedMesh||object.morphTexture||object.geometry.morphAttributes?.position||material.userData.apart)return false;
  const key=material.customProgramCacheKey();
  let ok=known.get(key);
  if(ok===undefined)known.set(key,ok=!ASKS.test(key));
  return ok;
}
