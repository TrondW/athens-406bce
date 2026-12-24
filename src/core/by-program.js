// three.js draws solid things in the order of their materials. Neighbours in
// that order rarely share a program, so a frame changed programs 440 times for
// 220 of them, and each change sends the camera and the lights again. Things
// with one program are drawn one after the other here.
export function sortByProgram(renderer,every=30){
  let n=0;
  renderer.setOpaqueSort((a,b)=>{
    if(a.groupOrder!==b.groupOrder)return a.groupOrder-b.groupOrder;
    if(a.renderOrder!==b.renderOrder)return a.renderOrder-b.renderOrder;
    const m=a.material,w=b.material;
    if(m!==w){
      const p=m._program??0,q=w._program??0;
      return p!==q?p-q:m.id-w.id;
    }
    if(a.materialVariant!==b.materialVariant)return a.materialVariant-b.materialVariant;
    return a.z!==b.z?a.z-b.z:a.id-b.id;
  });
  /** Looks up now and then which program each material has got. An old number costs a little time, no more. */
  return scene=>{
    if(n++%every)return;
    const {opaque}=renderer.renderLists.get(scene,0);
    for(const item of opaque){const m=item.material;if(m)m._program=renderer.properties.get(m).currentProgram?.id??0}
  };
}
