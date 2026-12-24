// A static outer cascade in absolute survey coordinates. Rendering the
// gameplay scene a second time would inherit the street streamer's draw
// distance. Instead use its original pre-cull house volumes and hill grid.
import * as T from 'three';

const radius=1170,range=3800;
const centre=new T.Vector3(-104,87,-148);
const bias=new T.Matrix4().makeScale(.5,.5,.5).setPosition(.5,.5,.5);

export function cityShadow(size=2048){
  const scene=new T.Scene();
  const depth=new T.DepthTexture(size,size,T.UnsignedIntType);
  depth.compareFunction=T.LessEqualCompare;
  // A dusk boot can sample this binding before its first cascade render.
  // Request allocation on first use, even with the cascade weight at zero.
  depth.needsUpdate=true;
  depth.minFilter=depth.magFilter=T.LinearFilter;
  const map=new T.WebGLRenderTarget(size,size,{format:T.RedFormat,depthTexture:depth});
  map.texture.name='Attica · distant sunlight';
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,1,range+1);
  const previous=new T.Vector3(),transform=new T.Matrix4(),matrix=new T.Matrix4();
  const material=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
  const uniforms={acDistant:{value:depth},acClip:{value:transform},
    acEnabled:{value:0},acBias:{value:2*radius/size/range}};
  let terrain,houses,canopies,trunks,dirty=true;
  function collect(o){
    const crowns=o.userData?.crowns;
    if(!canopies&&crowns?.length){
      // At a metre per texel the silhouette of a whole crown matters
      // more than individual leaf sprays. Keep these in the cached pass
      // only. Nearby crowns still use the actual alpha-tested geometry.
      canopies=new T.InstancedMesh(new T.IcosahedronGeometry(1),material,crowns.length/7);
      const scale=new T.Vector3();
      for(let i=0;i<canopies.count;i++){
        const k=7*i;
        matrix.makeRotationY(crowns[k+6]).scale(scale.fromArray(crowns,k+3));
        canopies.setMatrixAt(i,matrix.setPosition(crowns[k],crowns[k+1],crowns[k+2]));
      }
      canopies.frustumCulled=false;
      scene.add(canopies);dirty=true;
      // At low sun a pine's crown can land forty metres from its root.
      // Use the planted trunk to bridge that gap. The small lower bound
      // on radius conserves coverage in a single coarse shadow texel.
      const roots=o.userData.treeColliders;
      if(roots?.length===canopies.count){
        trunks=new T.InstancedMesh(new T.CylinderGeometry(.78,1,1,6,1,true),material,roots.length);
        trunks.name='Attica · distant trunks';
        for(let i=0;i<roots.length;i++){
          const {x,y,z,r}=roots[i],k=i*7;
          const width=Math.max(r,.52*2*radius/size);
          const bottom=y-.28,top=crowns[k+1];
          matrix.makeScale(width,top-bottom,width).setPosition(x,.5*(top+bottom),z);
          trunks.setMatrixAt(i,matrix);
        }
        trunks.frustumCulled=false;
        scene.add(trunks);
      }
    }
    const blocks=o.userData?.houseColliders;
    if(!houses&&blocks?.length){
      houses=new T.InstancedMesh(new T.BoxGeometry(),material,blocks.length);
      for(const [i,{cx,cz,halfW,halfD,minY,maxY,rotY}] of blocks.entries()){
        // Inset the hull so its own sunward walls stay clear of the
        // coarse sample. Reserve detailed roof silhouettes for near PCF.
        const h=Math.max(.1,maxY-minY-.15);
        matrix.makeRotationY(rotY).scale(new T.Vector3(halfW*1.95,h,halfD*1.95));
        houses.setMatrixAt(i,matrix.setPosition(cx,minY+.5*h,cz));
      }
      houses.frustumCulled=false;
      scene.add(houses);dirty=true;
    }
    if(!terrain&&o.name?.startsWith('terrain-core-')){
      const points=o.geometry.attributes.position,n=points.corePatch?.stride??Math.sqrt(points.count);
      if(!Number.isInteger(n)||n<3)return;
      const side=Math.floor((n-1)/2)+1;
      const coords=new Float32Array(3*side*side),index=[];
      for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const a=side*j+i,k=2*(i+j*n);
        coords[3*a]=points.getX(k);
        coords[3*a+1]=points.getY(k)-.38;
        coords[3*a+2]=points.getZ(k);
        if(j&&i)index.push(a-side-1,a-1,a-side,a-side,a-1,a);
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(coords,3));
      g.setIndex(index);
      terrain=new T.Mesh(g,material);terrain.frustumCulled=false;
      scene.add(terrain);dirty=true;
    }
  }
  function update(renderer,dir,strength){
    uniforms.acEnabled.value=scene.children.length?T.MathUtils.smoothstep(strength,.35,3.2):0;
    if(!uniforms.acEnabled.value||(!dirty&&dir.distanceToSquared(previous)<.000004))return;
    camera.position.copy(centre).addScaledVector(dir,range*.5);
    camera.up.set(0,Math.abs(dir.y)>.999?0:1,Math.abs(dir.y)>.999?1:0);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    transform.multiplyMatrices(bias,camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    const sm=renderer.shadowMap,needs=sm.needsUpdate;
    try{
      sm.needsUpdate=false;
      renderer.setRenderTarget(map);
      renderer.render(scene,camera);
      previous.copy(dir);
      dirty=false;
    }finally{
      renderer.setRenderTarget(target,face,mip);
      sm.needsUpdate=needs;
    }
  }
  function dispose(){
    trunks?.dispose();
    trunks?.geometry.dispose();
    canopies?.dispose();
    canopies?.geometry.dispose();
    houses?.dispose();
    houses?.geometry.dispose();
    terrain?.geometry.dispose();
    material.dispose();
    map.dispose();
  }
  return {collect,uniforms,update,dispose};
}

export const citySunGLSL=/* glsl */`
uniform highp sampler2DShadow acDistant;
uniform mat4 acClip;
uniform float acEnabled,acBias;
float acCitySun(vec3 p,vec3 n,vec3 sun){
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    vec2 nearUV=vDirectionalShadowCoord[0].xy/vDirectionalShadowCoord[0].w;
    float edge=max(abs(nearUV.x-.5),abs(nearUV.y-.5));
    // In the elevated view the sun map covers 570 m, but detailed
    // trees stop casting at 72 m. Bring in the distant crowns before
    // that transition, even when the ground is central in the frame.
    vec3 delta=p+acOrigin-cameraPosition;
    float radial=smoothstep(56.*56.,70.*70.,dot(delta,delta));
    float amount=max(radial,smoothstep(.43,.51,edge));
    if(amount<=0. || acEnabled<=0. || !receiveShadow)return 1.;
    vec3 uv=(acClip*vec4(p,1.)).xyz;
    vec2 margin=min(uv.xy,1.-uv.xy);
    float cover=smoothstep(0.,.044,min(margin.x,margin.y));
    // The outer filter spans about a metre. Bias grazing surfaces by
    // more than the sun-facing ones. Only attenuate direct radiance.
    uv.z-=acBias*mix(2.25,.66,clamp(dot(n,sun),0.,1.));
    float lit=texture(acDistant,uv);
    return 1.-.76*acEnabled*amount*cover*(1.-lit);
  #else
    return 1.;
  #endif
}
`;
