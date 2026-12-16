// All passes before presentation operate in scene-linear light. WebGLRenderer
// supplies GLSL ES 3, precision qualifiers and the output color transform.
export const fullscreen = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const geometry = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tDepth;
  uniform mat4 invProjection;
  uniform vec2 pixel;
  vec3 viewAt(vec2 uv) {
    float d = texture(tDepth,uv).r;
    vec4 p = invProjection * vec4(uv*2.0-1.0, d*2.0-1.0, 1.0);
    return p.xyz / max(1e-7,p.w);
  }
  // Log depth gives the same relative precision at the door and on the ridge.
  float encodeZ(float z) { return (log2(max(z,0.015625))+6.0)/22.0; }
  float decodeZ(float d) { return exp2(d*22.0-6.0); }
`;

// Optional survey readback. Quantize view depth to centimetres over
// 655 m. Use RGBA8 even on GPUs without floating-point colour targets.
export const surveyDepth=geometry+/* glsl */`
  void main(){
    float cm=clamp(floor(-viewAt(vUv).z*100.+.5),0.,65535.);
    gl_FragColor=vec4(floor(cm/256.),mod(cm,256.),0.,255.)/255.;
  }
`;

// One half-resolution buffer carries ambient occlusion, illuminated fog and
// surface depth. Both effects stop at the first solid surface along each ray.
export const atmosphere = geometry + /* glsl */`
  uniform float aoGain, focalPixels, phase, shaftGain;
  uniform mat4 viewToShadow;
  uniform highp sampler2DShadow tShadow;
  uniform vec3 sunView;
  float noise(vec2 p) {
    return fract(52.982 * fract(dot(p,vec2(0.06711056,0.00583715))) + phase);
  }
  vec3 difference(vec2 uv, vec2 stepUV, vec3 p) {
    vec3 a = viewAt(uv+stepUV)-p;
    vec3 b = p-viewAt(uv-stepUV);
    return abs(a.z) < abs(b.z) ? a : b;
  }
  float occlusion(vec2 uv, vec3 p, float jitter) {
    if (aoGain == 0.0 || p.z < -75.) return 0.0;
    // Use the depth-continuous side of each derivative at silhouettes.
    vec3 dx = difference(uv,vec2(pixel.x,0.),p);
    vec3 dy = difference(uv,vec2(0.,pixel.y),p);
    vec3 n = cross(dx,dy);
    n *= inversesqrt(max(dot(n,n),1e-16));
    float radius = clamp(-p.z*.065, .30, 1.05);
    float reach = clamp(radius*focalPixels/-p.z, 3., 64.);
    float angle = jitter*6.283185;
    vec2 dir = vec2(cos(angle),sin(angle));
    float total = 0.0;
    for (int i=0; i<10; i++) {
      float r = (float(i)+0.65)*.1;
      vec2 offset = round(dir*(1.25 + r*r*reach));
      vec2 q = uv + offset*pixel;
      if (all(greaterThan(q,vec2(0.))) && all(lessThan(q,vec2(1.)))) {
        vec3 delta = viewAt(q)-p;
        float l2 = max(dot(delta,delta), 1e-8);
        float cosine = (dot(delta,n)-.002)*inversesqrt(l2);
        // A thin pot foot or tread loses nearly all contrast at half
        // resolution. Favor the first 10 cm of each contact without
        // extending the dark fringe onto a wall behind it.
        float contact = 1.-smoothstep(.0016,.0169,l2);
        total += max(cosine-.055,0.)*(1.+.48*contact)*max(1.-l2/(radius*radius),0.);
      }
      dir = mat2(-.737369,.675490,-.675490,-.737369)*dir;
    }
    return min(.55, total*.204*aoGain)*(1.-smoothstep(35.,75.,-p.z));
  }
  float integrateAir(vec3 p, float jitter) {
    if (shaftGain <= 0.) return 0.;
    vec3 ray = normalize(p);
    // Directional light, so these increments are affine in shadow space.
    // March in metres, clipped by both the opaque scene and the local air volume.
    float ds = min(length(p),90.)/12.;
    vec3 stepS = (viewToShadow*vec4(ray*ds,0.)).xyz;
    vec3 s = viewToShadow[3].xyz + stepS*jitter;
    float transmittance = 1.;
    float perStep = exp(-.0032*ds);
    float scattering = 0.;
    for (int i=0; i<12; i++) {
      vec3 edge = min(s,1.-s);
      float fade = smoothstep(.0,.07,min(edge.x,min(edge.y,edge.z)));
      // PCF comparison is in the same [0,1] light depth as the city pass.
      float visible = texture(tShadow,s);
      scattering += visible*fade*transmittance;
      transmittance *= perStep;
      s += stepS;
    }
    float angle = .13 + .87*pow(max(0.,dot(ray,sunView)),7.);
    return shaftGain*angle*(1.-perStep)*scattering;
  }
  void main() {
    vec2 uv = (floor(vUv/pixel)+.5)*pixel;
    vec3 p = viewAt(uv);
    float j = noise(gl_FragCoord.xy);
    gl_FragColor = vec4(occlusion(uv,p,j),integrateAir(p,j),encodeZ(-p.z),1.);
  }
`;

// Reproject from the current view, using the previous *jittered* projection.
// History has a single extra channel for disocclusion, not another full texture.
export const resolve = geometry + /* glsl */`
  uniform sampler2D tScene, tAir, tPrevious;
  uniform mat4 oldClipFromView;
  uniform bool reuse;
  uniform vec3 sunlight;
  uniform float logTolerance;
  uniform float farPlane;
  vec2 reconstructAir(float depth) {
    ivec2 dims = textureSize(tAir,0);
    vec2 at = vUv*vec2(dims)-.5, f = fract(at);
    vec2 sum = vec2(0.);
    float norm = 0.;
    for(int y=0;y<2;y++) for(int x=0;x<2;x++) {
      ivec2 d = ivec2(x,y);
      vec3 tap = texelFetch(tAir,clamp(ivec2(floor(at))+d,ivec2(0),dims-1),0).rgb;
      vec2 k = mix(1.-f,f,vec2(d));
      float w = k.x*k.y*(1.-smoothstep(logTolerance,logTolerance+.007,abs(tap.b-depth)));
      sum += w*tap.rg;
      norm += w;
    }
    return sum/max(norm,.06);
  }
  vec3 resolveHistory(vec3 p,vec3 current,vec3 indirect,vec3 air) {
    vec4 clip = oldClipFromView * vec4(p,1.);
    if (clip.w < .01) return current;
    vec2 uv = .5 + .5*clip.xy/clip.w;
    if (any(greaterThan(abs(uv-.5),.5-.5*pixel))) return current;
    vec4 old = textureLod(tPrevious,uv,0.);
    float expected = min(clip.w,farPlane);
    float error = abs(decodeZ(old.a)-expected);
    if (error > .016 + expected*(.021+logTolerance*13.)) return current;
    // Bound history by the current neighbourhood, so a moving branch or an
    // opening door can replace its old colour even at identical depth.
    vec2 x = vec2(pixel.x,0.), y = vec2(0.,pixel.y);
    vec3 w = texture(tScene,vUv-x).rgb;
    vec3 e = texture(tScene,vUv+x).rgb;
    vec3 n = texture(tScene,vUv+y).rgb;
    vec3 s = texture(tScene,vUv-y).rgb;
    vec3 lo = min(current,min(min(w,e),min(n,s))*indirect+air);
    vec3 hi = max(current,max(max(w,e),max(n,s))*indirect+air);
    vec3 slack = .002 + .035*current;
    // A bilinear history lookup diffuses fine carving on every frame.
    // Undo its separable subpixel variance before clipping to the current
    // neighbourhood. At a pixel centre no compensation is necessary.
    vec2 f = fract(uv/pixel-.5);
    vec2 variance = f*(1.-f);
    vec3 hx = textureLod(tPrevious,uv-x,0.).rgb + textureLod(tPrevious,uv+x,0.).rgb;
    vec3 hy = textureLod(tPrevious,uv-y,0.).rgb + textureLod(tPrevious,uv+y,0.).rgb;
    vec3 corrected = old.rgb + .42*((2.*old.rgb-hx)*variance.x+(2.*old.rgb-hy)*variance.y);
    vec3 history = clamp(corrected,max(vec3(0.),lo-slack),hi+slack);
    float travel = length((uv-vUv)/pixel);
    float blend = mix(.868,.52,smoothstep(.6,9.,travel));
    float change = abs(luminance(history-current))/(.12+luminance(current+history));
    return mix(current,history,blend*(1.-smoothstep(.19,.61,change)));
  }
  void main() {
    vec3 p = viewAt(vUv);
    float d = encodeZ(-p.z);
    vec2 field = reconstructAir(d);
    vec3 ambient = vec3(1.-field.x);
    vec3 air = sunlight*field.y;
    vec3 rgb = max(vec3(0.),texture(tScene,vUv).rgb)*ambient + air;
    if(reuse) rgb = resolveHistory(p,rgb,ambient,air);
    gl_FragColor = vec4(rgb,d);
  }
`;

// Quarter-resolution highlights and a log luminance pyramid share the same
// texture. Bright pinpoints are limited before filtering, not in the scene.
export const pyramid = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tLinear;
  uniform vec2 pixel;
  uniform float threshold;
  void main() {
    vec2 a = pixel, b = vec2(-pixel.x,pixel.y);
    vec3 light = .25*(texture(tLinear,vUv-a).rgb + texture(tLinear,vUv+a).rgb +
                      texture(tLinear,vUv-b).rgb + texture(tLinear,vUv+b).rgb);
    float y = max(.00390625,luminance(light));
    vec3 glow = min(light,vec3(6.))*smoothstep(threshold*.47,threshold*1.55,y);
    gl_FragColor = vec4(glow,clamp((log2(y)+8.)/12.,0.,1.));
  }
`;

// Keep fractional stops even without color-buffer float support. A single
// byte stalls as soon as a frame's adaptation falls below half a code.
const meter = /* glsl */`
  float readEV(sampler2D source) {
    vec2 bytes = texture(source,vec2(.5)).rg * 255.;
    return (dot(bytes,vec2(256.,1.))-32768.)/8192.;
  }
`;

// A one-pixel GPU meter. Adapt in exposure stops. Dark adaptation is slower
// than bright adaptation, so walking under the portico is not a sudden cut.
export const adapt = meter + /* glsl */`
  uniform sampler2D tPyramid, tMeter;
  uniform float dt;
  uniform bool adaptive, metered;
  void main() {
    float ev = 0.;
    if(adaptive) {
      float sum = 0., norm = 0.;
      for(int y=0;y<6;y++) for(int x=0;x<8;x++){
        vec2 uv = (vec2(x,y)+.5)/vec2(8.,6.);
        vec2 d = (uv-vec2(.5,.44))*2.;
        float w = 1./(1.+2.8*dot(d,d));
        sum += w*textureLod(tPyramid,uv,4.).a;
        norm += w;
      }
      float meanEV = sum/norm*12.-8.;
      ev = clamp(.69*(log2(.23)-meanEV),-1.25,2.25);
      if(metered) {
        float previous = readEV(tMeter);
        float rate = ev > previous ? 1.16 : 3.24;
        ev = mix(previous,ev,1.-exp(-rate*dt));
      }
    }
    float code = round(32768.+ev*8192.);
    gl_FragColor = vec4(vec2(floor(code/256.),mod(code,256.))/255.,0.,1.);
  }
`;

export const present = meter + /* glsl */`
  #include <tonemapping_pars_fragment>
  varying vec2 vUv;
  uniform sampler2D tPyramid, tLinear, tExposure;
  uniform vec2 pixel;
  uniform float bloomGain, lens, exposure;
  uniform float focusDistance, focusBlend, inspectionLens;
  // The history alpha stores logarithmic view depth. Map a thin lens at
  // f/1.8 on a 36 mm gate to pixel radii, at most 9 px across a 1440 image.
  float blurRadius(float depth, float diameter) {
    float z = exp2(depth*22.-6.);
    return clamp(diameter*(1.-focusDistance/z),0.,.00045)/(.072*pixel.x);
  }
  vec3 inspected(vec2 uv, vec4 center) {
    float diameter = inspectionLens*inspectionLens/(1.8*max(.05,focusDistance-inspectionLens));
    float radius = blurRadius(center.a,diameter);
    if(radius<.48) return center.rgb;
    float weight = 1.;
    vec3 sum = center.rgb;
    vec2 dir = vec2(1.,0.);
    // A sharp foreground handle must not bleed into the street behind it.
    for(int i=0;i<20;++i) {
      float r = radius*sqrt((float(i)+.65)*.05);
      vec4 tap = textureLod(tLinear,uv+dir*r*pixel,0.);
      float w = smoothstep(-.32,.68,blurRadius(tap.a,diameter)-r);
      sum += w*tap.rgb;
      weight += w;
      dir = mat2(-.737369,.67549,-.67549,-.737369)*dir;
    }
    return mix(center.rgb,sum/weight,focusBlend);
  }
  // Restore only low-contrast surface detail in the presentation pass.
  // This never feeds back into history, bloom or the exposure meter. Use
  // the stored log depth to suppress halos at silhouettes and near objects.
  vec3 detailAt(vec2 uv,vec4 centre){
    vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
    vec4 a=texture(tLinear,uv-dx),b=texture(tLinear,uv+dx);
    vec4 c=texture(tLinear,uv-dy),d=texture(tLinear,uv+dy);
    vec4 gap=abs(vec4(a.a,b.a,c.a,d.a)-centre.a);
    float nearest=max(max(gap.x,gap.y),max(gap.z,gap.w));
    vec3 mean=(a.rgb+b.rgb+c.rgb+d.rgb)*.25;
    float base=luminance(centre.rgb);
    float local=(base-luminance(mean))/(.028+base);
    float weight=(1.-smoothstep(.0012,.005,nearest))*(1.-smoothstep(.17,.48,abs(local)));
    return centre.rgb*(1.+weight*clamp(.32*local,-.068,.068));
  }
  void main() {
    vec2 d = vUv-.5;
    vec2 diag = normalize(1./pixel);
    float radius2 = dot(d*diag,d*diag)*4.;
    vec2 uv = .5 + d*(1.-radius2*lens);
    vec4 center = texture(tLinear,uv);
    vec3 hdr = (focusBlend>0. && inspectionLens>0.) ? inspected(uv,center) : detailAt(uv,center);
    if (bloomGain > .0) {
      vec3 veil = textureLod(tPyramid,uv,.75).rgb*.48 +
                  textureLod(tPyramid,uv,2.2).rgb*.34 +
                  textureLod(tPyramid,uv,3.95).rgb*.18;
      hdr += bloomGain*veil;
    }
    float ev = readEV(tExposure);
    hdr *= exposure*exp2(ev)*(1.-.16*radius2*radius2);
    vec3 c = AgXToneMapping(hdr);
    float y = luminance(c);
    c = mix(vec3(y),c,1.115);
    c *= mix(vec3(.965,.997,1.047),vec3(1.017,1.003,.977),smoothstep(.06,.63,y));
    // A soft toe in display-linear space keeps shafts and pale marble
    // separated from the shaded side of the street without clipping black.
    c *= mix(.69,1.035,smoothstep(.005,.39,y));
    c *= 1.+.34*(y-.27)*(1.-y);
    gl_FragColor = linearToOutputTexel(vec4(clamp(c,0.,1.),1.));
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb += (grain-.5)/255.;
  }
`;
