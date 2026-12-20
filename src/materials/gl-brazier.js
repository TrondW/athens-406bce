// The two processional fires have different crossed vanes. Six overlapping
// additive vanes carry the large tripod. Two alpha-blended vanes sit over
// the smaller charcoal bed. Each uses its existing geometry and UVs.
export function brazierFinish(source,mesh){
  if(mesh.name==='acropolis:brazier-flames-theatre'&&source.name==='brazier-tsl-flames')return 'tripodFire';
  if(source.name==='sanctuary-brazier-flame')return 'coalFire';
  return '';
}

const bend=/* glsl */ `
  vec4 seat=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
    seat=instanceMatrix[3];
  #endif
  vec2 root=(modelMatrix*seat).xz-fireOrigin.xz;
  float phase=dot(root,vec2(1.347,2.163));
  float vane=dot(normal.xz,vec2(3.42,-2.87));
  float h=uv.y;
  float gust=.61*sin(fireTime*4.5+phase-3.7*h)+.39*sin(fireTime*8.7-5.8*h+vane);
  transformed.xz+=h*h*vec2(.092*gust+.031,.046*sin(fireTime*5.1+phase+h*6.));
  transformed.y+=.063*h*h*sin(fireTime*6.9+vane+phase-4.2*h);
  vFire=vec4(uv,phase,vane);
`;

const burn=/* glsl */ `
  float u=vFire.x*2.-1.,h=vFire.y;
  float phase=vFire.z,slice=vFire.w;
  float pixel=clamp(fwidth(u)+fwidth(h),.001,.24);
  float fine=1.-smoothstep(.065,.23,pixel);
  // Advect the smaller folds upward faster than the tall column bends.
  float wave=h*9.3-fireTime*6.4+phase;
  float curl=.17*sin(wave)+.118*sin(1.68*wave+slice+1.5*u);
  float eddy=sin(27.*h-12.3*fireTime+6.4*u+slice)
      +.58*sin(44.*h-18.7*fireTime-12.*u+phase);
  float x=u-h*(curl+.094*fine*eddy);
  float pulse=sin(fireTime*5.7+phase+slice);
  float lift=h+.049*sin(wave+slice+u*8.)+.027*eddy*fine;
  // Let adjacent tongues rise and separate. A common hot foot stays
  // inside the rim while the tips brighten, thin and break away.
  float centre=.85+.083*pulse;
  float left=.48+.135*sin(4.3*fireTime+slice-phase);
  float right=.56+.134*cos(6.2*fireTime+phase);
  vec3 levels=max(vec3(0.),vec3(lift)/vec3(centre,left,right));
  vec3 radius=vec3(.42,.246,.208)*(1.-levels*.89);
  vec3 offset=abs(x+vec3(0.,.39+.11*curl,-.45+.14*curl));
  vec3 rim=radius-offset;
  vec3 inside=min(rim,1.-levels);
  float edge=max(inside.x,max(inside.y,inside.z));
  float glow=max(0.,edge+.16);
  float sheath=smoothstep(-.078-pixel*.38,.095+pixel*.31,edge);
  float core=smoothstep(.035,.27,inside.x-.09*h);
  float skirt=smoothstep(0.,.092,h)*(1.-smoothstep(.875,1.,h));
  vec3 heat=mix(vec3(2.36,.127,.008),vec3(4.6,1.04,.034),sheath*(1.-.75*h));
  heat=mix(heat,vec3(6.2,3.36,.82),core);
  float intensity=(.84+.095*pulse+.066*eddy*fine)*skirt;
  float alpha=min(.98,(.89*sheath+.39*glow)*intensity);
  // A single fleck per vane follows the rising gas, fading completely
  // before its cycle wraps. Conserve energy as it becomes subpixel.
  float age=fract(fireTime*.91+slice*.37+phase*.13);
  vec2 ash=vec2(u-.61*sin(phase+slice*1.4)-.15*sin(age*6.3+phase),h-.16-.78*age);
  float radiusPx=max(.029,pixel*.64);
  float spark=1.-smoothstep(.1,1.,length(ash*vec2(1.,1.62))/radiusPx);
  spark*=smoothstep(.21,.48,age)*(1.-smoothstep(.73,.98,age))*.029/radiusPx;
  heat=mix(heat,vec3(7.9,2.36,.16),spark);
  alpha=max(alpha,spark);
  alpha*=1.-smoothstep(.87,1.,abs(u));
  diffuseColor=vec4(heat,alpha*fireGain*opacity);
`;

export function installBrazier(material,kind,clock,origin){
  const gain={value:kind==='tripodFire'?.274:1};
  material.forceSinglePass=true;
  material.customProgramCacheKey=()=>'athens/brazier/'+kind;
  material.onBeforeCompile=shader=>{
    const common='uniform float fireTime;\nvarying vec4 vFire;\n';
    Object.assign(shader.uniforms,{fireTime:clock,fireOrigin:origin,fireGain:gain});
    shader.vertexShader=common+'uniform vec3 fireOrigin;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n'+bend);
    shader.fragmentShader=common+'uniform float fireGain;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>','#include <color_fragment>\n'+burn);
  };
}
