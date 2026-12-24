// Things that stand under a roof mirror pale walls and a dim ceiling, not the
// blue sky the city is lit by: without this, black glaze indoors looks navy.
// `source.userData.indoor` 0..1 asks for it, on the material as built.
export function indoorWares(target,amount){
  const compile=target.onBeforeCompile,key=target.customProgramCacheKey.bind(target),k=amount.toFixed(2);
  target.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
      {float warm=dot(reflectedLight.indirectSpecular,vec3(.3,.5,.2));
      reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,warm*vec3(.52,.42,.31),${k});}`);
  };
  target.customProgramCacheKey=()=>key()+'/indoor'+k;
}
// A picture that arrives after the renderer has made its own copy of a
// material: the copies wait in `source.userData.late`.
export function pictureCame(source){
  for(const t of source.userData.late??[]){t.map=source.map;t.color.copy(source.color);t.needsUpdate=true}
  source.userData.late=null;
}
