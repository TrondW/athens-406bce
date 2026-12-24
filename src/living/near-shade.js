// Fine sunlight on the faces nearest to the lens. One texel of the sun's map of
// a street is five centimetres wide, broader than a nose: a lock of hair leaves
// square patches on a forehead, and nose, brow and chin cast nothing at all.
// The few nearest people get a small map of their own, about a millimetre to
// the texel, for head and shoulders. There the street's map only counts what
// stands farther off than a hand's breadth.
import * as T from 'three';

export const PLACES=4;
const SIZE=1024,SPAN=.62,DEEP=1.1,REACH=.34,FAR=5.5,BUST=1.2;

/** For every vertex shader of folk.js: where a point lies in its owner's own map. */
export const nearVertex=/* glsl */`
  uniform mat4 nearAt[${PLACES}];
  #ifdef NEAR_CAST
    varying vec2 vNearCut;
    void nearCast(vec3 p){
      float own=folk(4).a;int k=int(own)-1;
      vec4 c=own>=1.?nearAt[k]*vec4(p,1.):vec4(9.);vNearCut=c.xy;
      gl_Position=vec4(c.xy*.5-.5+vec2(k&1,k>>1),c.z,1.);
    }
  #else
    varying vec4 vNear;varying vec2 vNearEdge;varying vec3 vNearSkin; // place in the map and share; place in the tile; the place without the lift
    void nearPlace(vec3 p,vec3 n){
      float own=folk(4).a;vNear=vec4(0.);vNearEdge=vec2(2.);vNearSkin=vec3(0.);
      if(own>=1.){
        int k=int(own)-1;mat4 m=nearAt[k];
        // The flatter the sun strikes, the farther a texel of the map reaches along the skin.
        float s=dot(n,normalize(vec3(m[0].z,m[1].z,m[2].z)));vec4 c=m*vec4(p+n*(.0010+.0024*sqrt(max(0.,1.-s*s))),1.);
        vNearEdge=c.xy;vNear=vec4((c.xy*.5+.5+vec2(k&1,k>>1))*.5,c.z*.5+.5,fract(own)*1.0102);
        c=m*vec4(p+n*.0012,1.);vNearSkin=vec3((c.xy*.5+.5+vec2(k&1,k>>1))*.5,c.z*.5+.5);
      }
    }
  #endif
`;
const fragment=/* glsl */`
  uniform highp sampler2DShadow nearShade;uniform float nearReach;
  varying vec4 vNear;varying vec2 vNearEdge;varying vec3 vNearSkin;
  float nearOwn=0.;
  float nearFour(vec3 p,float r,float deep){
    float z=p.z-deep;vec2 a=vec2(r,r*.42)/${SIZE}.,b=vec2(-a.y,a.x);
    return .25*(texture(nearShade,vec3(p.xy+a,z))+texture(nearShade,vec3(p.xy-a,z))+texture(nearShade,vec3(p.xy+b,z))+texture(nearShade,vec3(p.xy-b,z)));
  }
  void nearBegin(){vec2 e=abs(vNearEdge);nearOwn=vNear.w*(1.-smoothstep(.80,.96,max(e.x,e.y)));}
  // Red light creeps a few millimetres into a shadow on skin; blue hardly at all.
  vec3 nearSun(bool skin){
    if(nearOwn<=0.)return vec3(1.);
    float a=nearFour(vNear.xyz,.85,.0013);vec3 v=vec3(a);
    if(skin){float b=nearFour(vNear.xyz,2.9,.0013);v=vec3(mix(a,b,.74),mix(a,b,.52),mix(a,b,.40));v.r=pow(v.r,.90);}
    return mix(vec3(1.),v,nearOwn);
  }
`;
const through=/* glsl */`
  // How much sun comes through from behind: is the lit side less than 2.5 or 6 mm away?
  // Ears and nostrils answer by their own shape. After Dachsbacher and Stamminger,
  // "Translucent Shadow Maps" (EGSR 2003); the shares follow the profile in skin-light.js.
  vec3 nearGlow(){
    float a=nearFour(vNearSkin,1.6,${(.0025/DEEP).toFixed(5)}),b=nearFour(vNearSkin,2.6,${(.006/DEEP).toFixed(5)});
    a*=a*a;b*=b*b; // a pinhole between two shapes is not a thin place
    return vec3(.20*a+.08*b,.10*a+.02*b,.08*a);
  }
`;
const sunCall='getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;';
/** Call after a lit material's own hooks. kind: skin, hair or anything else. */
export function nearLight(shader,kind){
  let s=shader.fragmentShader.replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin);
  if(!s.includes(sunCall))throw Error('Missing Three sun shadow hook');
  const own=sunCall.replace('directionalLightShadow.shadowBias','directionalLightShadow.shadowBias-nearOwn*nearReach');
  const after=kind==='skin'?'slPen=nearSun(true);if(nearOwn>0.)slThru=mix(slThru,nearGlow()*(1.-slWet),nearOwn);':kind==='hair'?'directLight.color*=mix(vec3(.26,.24,.22),vec3(1.),nearSun(false));':'directLight.color*=nearSun(false);';
  s=s.replace('directionalLightShadow = directionalLightShadows[ i ];','directionalLightShadow = directionalLightShadows[ i ];\n\t\tnearBegin();').replace(sunCall,own+'\n\t\t'+after);
  shader.fragmentShader=s.replace('#include <common>','#include <common>\n'+fragment+(kind==='skin'?through:''));
}

/** One small map, shared by up to four people. */
export class NearShade{
  constructor(){
    const depth=this.depth=new T.DepthTexture(SIZE,SIZE,T.UnsignedIntType);
    depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true;
    this.map=new T.WebGLRenderTarget(SIZE,SIZE,{format:T.RedFormat,depthTexture:depth});this.map.texture.name='Faces · fine sunlight';
    this.uniforms={nearShade:{value:depth},nearReach:{value:0},nearAt:{value:Array.from({length:PLACES},()=>new T.Matrix4())}};
    this.scene=new T.Scene();this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
    this.places=Array.from({length:PLACES},()=>({p:null,share:0,slot:-1}));
    this.twins=new Map();this.materials=new Map();this.offers=[];this.sun=new T.Vector3(0,1,0);this.on=false;this.pending=null;
    this.stats={people:0,triangles:0,draws:0};
  }
  /** build: makes the depth material of a lit one; instanced: as in folk.js. */
  use(build,instanced){this.build=build;this.instanced=instanced}
  begin(){this.offers.length=0}
  offer(p,d,slot){if(d<FAR)this.offers.push({p,d,slot})}
  /** Who gets a place this frame. Writes it into the rows, in the free alpha of the cloth colour. */
  settle(data,columns,place){
    const {places,offers}=this;
    offers.sort((a,b)=>a.d-b.d);
    const want=this.on&&!this.pending?offers.slice(0,PLACES):[];
    for(const s of places){
      if(!s.p)continue;
      const o=offers.find(o=>o.p===s.p);
      if(!o){s.p=null;s.share=0;continue}
      s.slot=o.slot;const stay=want.includes(o);
      s.share=stay?Math.min(1-T.MathUtils.smoothstep(o.d,FAR-1.2,FAR-.1),s.share+.09):s.share-.09;
      if(s.share<=0&&!stay){s.p=null;s.share=0}
    }
    for(const o of want)if(!places.some(s=>s.p===o.p)){const s=places.find(s=>!s.p);if(s)Object.assign(s,{p:o.p,slot:o.slot,share:.02})}
    places.forEach((s,k)=>{
      if(!s.p)return;
      data[4*columns*s.slot+19]=k+1+.989*Math.max(.001,s.share);
      this._frame(this.uniforms.nearAt.value[k],place(s.p,4*columns*s.slot),s.p.look.tall);
    });
  }
  _frame(m,c,tall){
    const l=this.sun,x=X.set(l.z,0,-l.x);if(x.lengthSq()<1e-6)x.set(1,0,0);x.normalize();const y=Y.copy(l).cross(x),a=2/(SPAN*Math.max(.8,tall)),b=-2/DEEP;
    m.set(x.x*a,x.y*a,x.z*a,-x.dot(c)*a, y.x*a,y.y*a,y.z*a,-y.dot(c)*a, l.x*b,l.y*b,l.z*b,-l.dot(c)*b, 0,0,0,1);
  }
  twin(part){
    let t=this.twins.get(part);if(t!==undefined)return t;
    const hair=/hair|beard/.test(part.key),mesh=(/hair|beard|^limbs/.test(part.key)&&part.levels[1])||part.levels[0],pose=mesh?.material.userData.pose;
    if(!pose||/^sandals|lashes|eyes/.test(part.key)){this.twins.set(part,null);return null}
    let m=this.materials.get(mesh.material);if(!m)this.materials.set(mesh.material,m=this.build(mesh.material,hair));
    let g=mesh.geometry;
    if(/^limbs/.test(part.key))g=only(g,(x,y)=>y>.5); // hands, not feet
    else if(/^body/.test(part.key))g=only(g,(x,y)=>y>BUST||Math.abs(x)>.28); // a raised arm must shade itself, or it seems thin and glows
    else if(/^(tunic|exomis|himation|peplos|chiton|veil|mantle|chlamys)/.test(part.key))g=only(g,(x,y)=>y>BUST);
    else if(g.userData.shade)g=cut(g,g.userData.shade);
    t=new T.Mesh(this.instanced(g,PLACES),m);t.name='near:'+part.key;t.frustumCulled=false;t.count=0;t.visible=false;
    this.scene.add(t);this.twins.set(part,t);this.fresh=true;return t;
  }
  /** After the rows are written and before the picture is drawn. */
  render(renderer,light,parts){
    this.on=light.intensity>.05&&light.castShadow;
    this.sun.copy(light.position).sub(light.target.position).normalize();
    const c=light.shadow.camera;this.uniforms.nearReach.value=REACH/(c.far-c.near);
    if(!this.warm){this.warm=true;for(const p of parts.values())if(p.head||!/^(prop:|whole)/.test(p.key))this.twin(p)}
    for(const t of this.twins.values())if(t)t.count=0;
    let people=0;
    for(const s of this.places)if(s.p){
      people++;
      for(const part of [...s.p.look.parts,...s.p.look.parts.map(q=>q.also).filter(Boolean),...s.p.things]){const t=(!/^prop:/.test(part.key)||part.head)&&this.twin(part);if(t)t.geometry.attributes.slot.array[t.count++]=s.slot}
    }
    if(this.fresh&&!this.pending){
      // New shapes are made ready beside the picture, not in the middle of it.
      // A program depends on the target, so ask for the ones the map itself will use.
      this.fresh=false;const was=renderer.getRenderTarget(),side=renderer.getActiveCubeFace(),step=renderer.getActiveMipmapLevel();
      try{renderer.setRenderTarget(this.map);this.pending=renderer.compileAsync(this.scene,this.camera).catch(()=>{}).then(()=>{this.pending=null})}
      finally{renderer.setRenderTarget(was,side,step)}
    }
    const S=this.stats;S.people=people;S.draws=S.triangles=0;
    if(!people||this.pending)return;
    for(const t of this.twins.values())if(t){
      t.visible=t.count>0;t.geometry.instanceCount=t.count;if(!t.count)continue;
      const a=t.geometry.attributes.slot;a.needsUpdate=true;S.draws++;S.triangles+=t.count*(t.geometry.index??t.geometry.attributes.position).count/3; // a hat may come without an index
    }
    const target=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),sm=renderer.shadowMap,needs=sm.needsUpdate,clear=renderer.autoClear;
    try{sm.needsUpdate=false;renderer.autoClear=true;renderer.setRenderTarget(this.map);renderer.render(this.scene,this.camera)}
    finally{renderer.setRenderTarget(target,face,mip);sm.needsUpdate=needs;renderer.autoClear=clear}
  }
}
const X=new T.Vector3(),Y=new T.Vector3();
/** Only what can shade a head or a raised hand. keep: does this point of the resting body count? */
function only(g,keep){
  const s=g.index.array,p=g.attributes.position,o=[],k=i=>keep(p.getX(i),p.getY(i));
  for(let i=0;i<s.length;i+=3)if(k(s[i])||k(s[i+1])||k(s[i+2]))o.push(s[i],s[i+1],s[i+2]);
  return cut(g,o);
}
function cut(g,index){
  const c=new T.BufferGeometry();for(const [k,a] of Object.entries(g.attributes))if(k!=='slot')c.setAttribute(k,a);
  c.setIndex(index);c.boundingSphere=g.boundingSphere;return c;
}
