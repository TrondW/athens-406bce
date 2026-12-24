// The season on a finished plant material (gl-finish.js): leaves turn and drop,
// flowers shut, dry blades green. All by uniforms of plants/year.js, so another
// day compiles nothing. In late summer one comparison is all it costs.
//
// Leaf, wood and flower lie in one picture or one set of vertex colours. They
// are told apart by hue: a leaf is greener than red, dead wood and dead leaves
// are browner, and what is neither is a petal or a fruit.
import {MeshDepthMaterial,DoubleSide} from 'three';
import {yearOf} from '../plants/year.js';

const functions=/* glsl */`
uniform vec4 yrState;uniform vec3 yrTint;
float yrDice(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
// 1 leaf, 2 petal or fruit, 0 wood and what is dead already.
int yrPart(vec3 c){
  if(c.g>c.r||(c.b<.45*c.g&&c.g>.8*c.r))return 1;
  return c.b>.8*c.g||max(c.r,c.g)>.55||c.r>2.6*c.g?2:0;
}
// What becomes of a point: x below nought, it is gone; y how far it has turned.
vec2 yrFate(vec3 c,vec3 spot){
  if(yrState.y<0.)return vec2(1.,-yrState.y);
  int part=yrPart(c);
  float a=yrDice(floor(spot)+11.),b=yrDice(floor(spot*.31)+3.);
  if(part==1){
    // Whole sprays go as well as single leaves.
    bool bare=.55*a+.45*b<yrState.x*1.002&&yrState.x>0.;
    if(bare)return yrState.w>0.&&a<.75*yrState.w?vec2(1.,1.):vec2(-1.);
    return vec2(1.,yrState.y*smoothstep(0.,.55,yrState.y*1.55-.55*b));
  }
  return vec2(part==2&&yrState.z>.5?-1.:1.,0.);
}
`;
const body=(map,after)=>/* glsl */`
if(yrState.x+abs(yrState.y)+yrState.z+yrState.w>0.){
  ${map?'vec3 yrC=sampledDiffuseColor.rgb,yrAt=vec3(vMapUv*38.,yrCard*61.);':'vec3 yrC=yrPaint,yrAt=yrPlace*vec3(11.);'}
  vec2 yrGo=yrFate(yrC,yrAt);
  if(yrGo.x<0.)discard;
  ${after}
}`;
const turnTo=/* glsl */`
  if(yrGo.y>0.){
    float light=dot(diffuseColor.rgb,vec3(.3,.59,.11)),tone=max(.02,dot(yrTint,vec3(.3,.59,.11)));
    // Leaves turn unevenly, from pale yellow to brown.
    vec3 to=yrTint*min(light/tone,2.4)*(yrState.w>0.?4.:mix(.82,1.22,yrDice(floor(yrAt*.6)+29.)));
    // Straw is paler than the blade that comes after it.
    if(yrState.y<0.)to*=.66;
    diffuseColor.rgb=mix(diffuseColor.rgb,to,clamp(yrGo.y,0.,1.)*.92);
  }`;
// The place of a painted leaf is its own, so nothing flickers when the world is
// laid out anew about the walker.
const place=/* glsl */`
  yrPaint=color.rgb;yrPlace=position;
  #ifdef USE_INSTANCING
    yrPlace+=fract(instanceMatrix[3].xyz*.37)*9.;
  #endif
`;
const spots=map=>map?'varying float yrCard;\n':'varying vec3 yrPaint,yrPlace;\n';

/** Wrap a finished material. species: whose leaves these are. */
export function installYear(material,name,{painted=false}={}){
  const map=!!material.map;if(!map&&!painted)return material;
  const {year,tint}=yearOf(name),before=material.onBeforeCompile,key=material.customProgramCacheKey.call(material);
  material.customProgramCacheKey=()=>key+'/year';
  material.onBeforeCompile=function(shader,renderer){
    before?.call(this,shader,renderer);
    shader.uniforms.yrState=year;shader.uniforms.yrTint=tint;
    // The finish may have named the canopy itself.
    const card=/attribute vec3 aCanopy/.test(shader.vertexShader);
    shader.vertexShader=shader.vertexShader.replace('void main() {',spots(map)+'void main() {')
      .replace('#include <project_vertex>','#include <project_vertex>\n'+(map?`yrCard=${card?'aCanopy.z+aCanopy.y':'0.'};\n`:place));
    shader.fragmentShader=shader.fragmentShader
      .replace('void main() {',spots(map)+functions+'void main() {')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+body(map,turnTo));
  };
  return material;
}

const depths=new WeakMap();
/** The shadow of a plant that sheds. One per source material, since each has its own picture. */
export function yearShade(source,name){
  let d=depths.get(source);if(d)return d;
  const {year}=yearOf(name),map=!!source.map;
  d=new MeshDepthMaterial({side:DoubleSide});d.name='plant shade';d.userData.still=true;
  d.customProgramCacheKey=()=>'plant-shade/'+(map?'map':'paint');
  d.onBeforeCompile=shader=>{
    shader.uniforms.yrState=year;shader.uniforms.yrTint={value:[0,0,0]};
    shader.vertexShader=shader.vertexShader.replace('void main() {',spots(map)+(map?'':'attribute vec3 color;\n')+'void main() {')
      .replace('#include <project_vertex>','#include <project_vertex>\n'+(map?'yrCard=0.;\n':place));
    shader.fragmentShader=shader.fragmentShader
      .replace('void main() {',spots(map)+functions+'void main() {')
      .replace('#include <map_fragment>','#include <map_fragment>\n'+body(map,''));
  };
  depths.set(source,d);return d;
}
