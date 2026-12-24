// The city's shadow map has a cell of five centimetres: too coarse for the shadow
// of a nose on a cheek, or of a carved arm on the ground of its relief. Each of the
// few statues within reach of the eye therefore gets a depth picture of its own,
// taken from the sun, one or two millimetres to the cell. It is drawn again only
// when the sun has moved. The same picture tells how much stone the light has
// crossed, and so how far it glows through a finger or the edge of a fold.
import {DepthTexture,DoubleSide,Matrix4,Mesh,NearestFilter,OrthographicCamera,RedFormat,Scene,ShaderMaterial,UnsignedByteType,UnsignedShortType,Vector3,Vector4,WebGLRenderTarget,DataTexture} from 'three';

const none=new DataTexture(new Uint8Array([255,255,255,255]),1,1);none.needsUpdate=true;
/** The values one statue's material reads. */
export const sunValues=()=>({
  ctSunMap:{value:none},ctSunMatrix:{value:new Matrix4()},ctSunInfo:{value:new Vector4(0,1,1,1)},   // on, metres deep, cells, offset
  ctCell:{value:0},ctToSun:{value:new Vector3(0,1,0)},ctLow:{value:new Vector3()},ctHigh:{value:new Vector3()},
});

export function createSunDepth(engine,{places=6,size=1536}={}){
  const scene=new Scene(),camera=new OrthographicCamera(-1,1,1,-1,0,1),place={value:new Matrix4()};
  const mesh=new Mesh(undefined,new ShaderMaterial({uniforms:{place},side:DoubleSide,
    vertexShader:'uniform mat4 place;void main(){gl_Position=vec4((place*vec4(position,1.)).xyz*2.-1.,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'}));
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;scene.add(mesh);scene.matrixWorldAutoUpdate=false;
  const free=[],held=new Map(),asked=new Map(),right=new Vector3(),up=new Vector3(),dir=new Vector3(),p=new Vector3(),M=new Matrix4(),back=new Matrix4();
  let made=0;
  const target=()=>{
    if(free.length)return free.pop();
    if(made>=places)return null;made++;
    const depthTexture=new DepthTexture(size,size,UnsignedShortType);depthTexture.minFilter=depthTexture.magFilter=NearestFilter;
    return new WebGLRenderTarget(size,size,{depthTexture,format:RedFormat,type:UnsignedByteType,minFilter:NearestFilter,magFilter:NearestFilter,generateMipmaps:false});
  };
  function draw(h){
    const {statue:s,values:v,map}=h,g=s.mesh.geometry,{min,max}=g.boundingBox,m=s.mesh.matrix;
    h.sun.copy(engine.sunDir);dir.copy(h.sun).normalize();
    right.set(dir.z,0,-dir.x);if(right.lengthSq()<1e-9)right.set(1,0,0);right.normalize();up.crossVectors(dir,right);
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],axes=[right,up,dir];
    for(let i=0;i<8;i++){
      p.set(i&1?max.x:min.x,i&2?max.y:min.y,i&4?max.z:min.z).applyMatrix4(m);
      axes.forEach((a,k)=>{const d=a.dot(p);lo[k]=Math.min(lo[k],d);hi[k]=Math.max(hi[k],d)});
    }
    for(let k=0;k<3;k++){const e=(hi[k]-lo[k])*.012+.004;lo[k]-=e;hi[k]+=e}
    const [a,b,c]=[0,1,2].map(k=>1/(hi[k]-lo[k]));
    // Nought is the side of the sun.
    M.set(right.x*a,right.y*a,right.z*a,-lo[0]*a, up.x*b,up.y*b,up.z*b,-lo[1]*b, -dir.x*c,-dir.y*c,-dir.z*c,hi[2]*c, 0,0,0,1).multiply(m);
    place.value.copy(M);v.ctSunMatrix.value.copy(M);mesh.geometry=g;
    const size_=Math.cbrt(Math.abs(m.determinant()))||1;
    const cell=Math.max(hi[0]-lo[0],hi[1]-lo[1])/size;
    // The eye stands a cell and a half off the stone, so a face that the sun only grazes looks past its own edge.
    v.ctSunInfo.value.set(1,hi[2]-lo[2],size,1.5*cell/size_);v.ctCell.value=cell;
    // The way out of the statue's own box, in its own measures, for each metre towards the sun.
    v.ctToSun.value.copy(dir).applyMatrix4(back.copy(m).invert().setPosition(0,0,0));
    v.ctLow.value.copy(min);v.ctHigh.value.copy(max);
    const r=engine.renderer,was=r.getRenderTarget(),face=r.getActiveCubeFace(),mip=r.getActiveMipmapLevel(),sm=r.shadowMap,needs=sm.needsUpdate;
    try{sm.needsUpdate=false;r.setRenderTarget(map);r.clear();r.render(scene,camera)}finally{r.setRenderTarget(was,face,mip);sm.needsUpdate=needs}
    v.ctSunMap.value=map.depthTexture;h.drawn=true;
  }
  return {
    /** Who asks for a map now: [{statue, values, away}], away in metres for a piece of size one.
        Each caller (statues, reliefs) hands in its own list, empty when it needs none; the nearest of all get the maps. */
    choose(mine,from='statues'){
      asked.set(from,mine);
      const list=[...asked.values()].flat().sort((a,b)=>a.away-b.away).slice(0,places),keep=new Set(list.map(q=>q.statue));
      for(const [s,h] of held)if(!keep.has(s)||h.geometry!==s.mesh?.geometry){free.push(h.map);h.values.ctSunInfo.value.x=0;h.values.ctSunMap.value=none;held.delete(s)}
      for(const {statue:s,values} of list)if(!held.has(s)){
        const map=target();if(!map)break;
        held.set(s,{statue:s,values,map,geometry:s.mesh.geometry,sun:new Vector3(9,9,9),drawn:false});
      }
    },
    /** One picture a frame at most. */
    update(){
      let worst=null,off=6e-6;   // a fifth of a degree
      for(const h of held.values()){const d=h.drawn?h.sun.distanceToSquared(engine.sunDir):1e3;if(d>off){off=d;worst=h}}
      if(worst)draw(worst);return !!worst;
    },
    get size(){return held.size},
    has:s=>held.has(s),
  };
}

/** Uniforms and functions of the statue shader. */
export const sunDepthGLSL={
vertex:/* glsl */`
uniform mat4 ctSunMatrix;uniform vec4 ctSunInfo;varying vec3 vSun,vBody;varying float vCityDeep;`,
place:/* glsl */`
vBody=position;vSun=(ctSunMatrix*vec4(position+normal*ctSunInfo.w,1.)).xyz;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  // How much of the city map's depth one metre takes.
  vCityDeep=length(vec3(directionalShadowMatrix[0][0].z,directionalShadowMatrix[0][1].z,directionalShadowMatrix[0][2].z));
#endif`,
fragment:/* glsl */`
uniform highp sampler2D ctSunMap;uniform vec4 ctSunInfo;uniform float ctCell;uniform vec3 ctToSun,ctLow,ctHigh;varying vec3 vSun,vBody;varying float vCityDeep;
// Metres from here to where the sun's ray enters the statue's box: the city's coarse map answers from there on.
float ctLeave(){
  vec3 t=(mix(ctLow,ctHigh,step(0.,ctToSun))-vBody)/(ctToSun+vec3(lessThan(abs(ctToSun),vec3(1e-4)))*1e-4);
  return ctSunInfo.x*(max(0.,min(t.x,min(t.y,t.z)))+.02);
}
// How much of the sun is seen over the statue itself, and what comes through the stone:
// marble lets red light pass about twice as far as blue (H. W. Jensen and others, A Practical
// Model for Subsurface Light Transport, 2001; a little further here).
// The map shows the same plain mesh. Each cell is therefore compared with the plane of the
// triangle carried on to that cell; a slanting face does not throw shade on itself.
float ctOwnSun(out vec3 through){
  through=vec3(0.);
  vec3 dx=dFdx(vSun),dy=dFdy(vSun);
  if(ctSunInfo.x<.5)return 1.;
  float det=dx.x*dy.y-dx.y*dy.x;vec2 lean=abs(det)<1e-14?vec2(0.):vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det/ctSunInfo.z*ctSunInfo.y;
  float most=9.*ctCell,steep=length(lean);lean*=min(1.,most/max(steep,1e-9));
  vec2 st=vSun.xy*ctSunInfo.z-.5,base=floor(st),f=st-base;ivec2 at=ivec2(base),end=ivec2(ctSunInfo.z)-1;
  vec4 wx=vec4(1.-f.x,1.,1.,f.x)/3.,wy=vec4(1.-f.y,1.,1.,f.y)/3.;float lit=0.,slack=.0004+.22*min(steep,most);
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){
    ivec2 o=ivec2(i-1,j-1);
    float w=wx[i]*wy[j],deep=(vSun.z-texelFetch(ctSunMap,clamp(at+o,ivec2(0),end),0).r)*ctSunInfo.y,flat_=deep+dot(lean,vec2(o)-f);
    lit+=w*(1.-smoothstep(slack,slack+.0012,flat_));
    through+=w*exp(-max(flat_-slack,0.)*vec3(82.,122.,190.));
  }
  return lit;
}`,
};
