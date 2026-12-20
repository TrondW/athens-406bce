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
  uniform float aoGain, focalPixels, phase, shaftGain, contactGain;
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
  // Resolve the foot of a pot, a roof tile or a grazing fold of cloth
  // below the sun map's filter width. Project a short segment in metres
  // from the actual receiver towards the sun. Use its perspective depth
  // at each tap, including on an oblique surface. A ray crossing a nearer
  // silhouette does not by itself establish a local blocker.
  float sunContact(vec2 uv, vec3 p, vec3 n, float jitter) {
    float facing = dot(n,sunView);
    if(contactGain<=0. || facing<=.06 || p.z< -42.) return 0.;
    vec3 sc = (viewToShadow*vec4(p,1.)).xyz;
    vec3 edge = min(sc,1.-sc);
    if(min(edge.x,min(edge.y,edge.z))<=.0) return 0.;
    float key = texture(tShadow,sc);
    if(key<=0.) return 0.;
    vec2 scale = .5/vec2(invProjection[0][0],invProjection[1][1]);
    vec2 bearing = (sunView.xy-p.xy*(sunView.z/p.z))*scale;
    float footprint = -p.z/focalPixels;
    float bias = max(.0025,footprint*.62);
    float lengthM = clamp(footprint*46.,.14,.62);
    float hit=0.;
    for(int i=0;i<8;i++){
      float f=(float(i)+.45+.52*jitter)*.125;
      float t=lengthM*f*(.45+.55*f);
      float depth=-p.z-sunView.z*t;
      if(depth<=.12) break;
      vec2 q=uv+bearing*(t/depth);
      if(any(greaterThan(abs(q-.5),.5-.5*pixel))) break;
      vec3 obstacle=viewAt((floor(q/pixel)+.5)*pixel);
      float gap=depth+obstacle.z;
      // Reject coplanar texels and taper the screen-space thickness
      // limit. This also keeps foreground posts off a distant wall.
      float lift=dot(n,obstacle-p);
      float thickness=.054+1.6*footprint+.18*t;
      float fits=smoothstep(bias,2.*bias,min(gap,lift))*
        (1.-smoothstep(.48*thickness,thickness,gap));
      hit=max(hit,fits*(1.-f*f));
    }
    return hit*contactGain*key*smoothstep(.06,.42,facing)*(1.-smoothstep(20.,42.,-p.z));
  }
  float occlusion(vec2 uv, vec3 p, float jitter) {
    if ((aoGain == 0.0 && contactGain == 0.0) || p.z < -75.) return 0.0;
    // Use the depth-continuous side of each derivative at silhouettes.
    vec3 dx = difference(uv,vec2(pixel.x,0.),p);
    vec3 dy = difference(uv,vec2(0.,pixel.y),p);
    vec3 n = cross(dx,dy);
    n *= inversesqrt(max(dot(n,n),1e-16));
    float direct=sunContact(uv,p,n,jitter);
    if(aoGain==0.)return direct;
    float radius = clamp(-p.z*.083, .35, 1.48);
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
    float ambient=min(.62,total*.252*aoGain)*(1.-smoothstep(35.,75.,-p.z));
    return ambient+(1.-ambient)*direct;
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
  uniform vec2 sampleShift,sourcePixel;
  uniform bool reuse;
  uniform vec3 sunlight;
  uniform vec3 skyFill, viewUp, sunView;
  uniform float airGain;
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
    vec2 uv = .5 + .5*clip.xy/clip.w + sampleShift;
    float travel = length((uv-vUv)/pixel);
    // A still camera should never diffuse detail into adjacent pixels.
    // This also removes numerical drift after a long, shallow projection.
    if(travel<.001)uv=vUv;
    if (any(greaterThan(abs(uv-.5),.5-.5*pixel))) return current;
    vec4 old = textureLod(tPrevious,uv,0.);
    float expected = min(clip.w,farPlane);
    float error = abs(decodeZ(old.a)-expected);
    bool occluded = error > .016 + expected*(.021+logTolerance*13.);
    if (occluded && travel>.55) return current;
    // Bound history by the current neighbourhood, so a moving branch or an
    // opening door can replace its old colour even at identical depth.
    vec2 x = vec2(pixel.x,0.), y = vec2(0.,pixel.y);
    vec3 w = texture(tScene,vUv-vec2(sourcePixel.x,0.)).rgb;
    vec3 e = texture(tScene,vUv+vec2(sourcePixel.x,0.)).rgb;
    vec3 n = texture(tScene,vUv+vec2(0.,sourcePixel.y)).rgb;
    vec3 s = texture(tScene,vUv-vec2(0.,sourcePixel.y)).rgb;
    vec3 lo = min(current,min(min(w,e),min(n,s))*indirect+air);
    vec3 hi = max(current,max(max(w,e),max(n,s))*indirect+air);
    vec3 slack = .002 + .035*current;
    // A bilinear history lookup diffuses fine carving on every frame.
    // Undo its separable subpixel variance before clipping to the current
    // neighbourhood. At a pixel centre no compensation is necessary.
    vec3 corrected = old.rgb;
    if(travel>.03){
      vec2 f = fract(uv/pixel-.5);
      vec2 variance = f*(1.-f);
      vec3 hx = textureLod(tPrevious,uv-x,0.).rgb + textureLod(tPrevious,uv+x,0.).rgb;
      vec3 hy = textureLod(tPrevious,uv-y,0.).rgb + textureLod(tPrevious,uv+y,0.).rgb;
      corrected+=.42*((2.*old.rgb-hx)*variance.x+(2.*old.rgb-hy)*variance.y);
    }
    // Clip towards the current colour as a vector. Clamping each channel
    // independently stains thin edges when warm columns pass a blue sky.
    vec3 delta = corrected-current;
    vec3 limits = max(hi-current,current-lo);
    vec3 bound = mix(current-lo,hi-current,step(vec3(0.),delta));
    vec3 ratio = abs(delta)/(bound+slack+.05*limits);
    vec3 history = max(vec3(0.),current+delta/max(1.,max(ratio.x,max(ratio.y,ratio.z))));
    float blend = mix(.88,.46,smoothstep(.9,10.,travel));
    float change = abs(luminance(history-current))/(.12+luminance(current+history));
    // At subpixel motion a depth change is also the expected result of
    // sampling alternate sides of a fluted column or a thin olive leaf.
    // Keep bounded coverage in that case. Reject true motion quickly.
    float stable=1.-smoothstep(.04,.55,travel);
    float accept=1.-smoothstep(.19,.61,change)*(1.-.90*stable);
    return mix(current,history,blend*accept*(occluded?stable:1.));
  }
  void main() {
    vec3 p = viewAt(vUv);
    float d = encodeZ(-p.z);
    vec2 field = reconstructAir(d);
    vec3 ambient = vec3(1.-field.x);
    vec3 air = sunlight*field.y;
    // The local shaft march ends at the shadow map. The middle distance
    // needs a softer layer of air before the terrain's long-range fog.
    // This band fades out before the mountains and excludes the backdrop.
    float rangeM=length(p);
    if(airGain>0. && rangeM>12. && rangeM<3200.){
      vec3 ray=p/rangeM;
      float rise=max(0.,dot(ray,viewUp));
      float slant=1./(1.+rise*rangeM*.0017);
      float forward=pow(max(0.,dot(ray,sunView)),6.);
      float dust=airGain*.00055*(rangeM-12.)*slant;
      float opacity=dust/(1.+2.1*dust)*(1.-smoothstep(1100.,3200.,rangeM));
      ambient*=1.-opacity;
      air=mix(air,skyFill*vec3(.98,1.02,1.07)+sunlight*(.24*forward),opacity);
    }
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
      ev = clamp(.62*(log2(.25)-meanEV),-1.25,2.25);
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
  uniform float bloomGain, lens, exposure, contrastGain;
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
    if (bloomGain > .0 || contrastGain > .0) {
      vec4 fine=textureLod(tPyramid,uv,.75);
      vec4 medium=textureLod(tPyramid,uv,2.2);
      vec4 broad=textureLod(tPyramid,uv,3.95);
      vec3 veil = fine.rgb*.48 + medium.rgb*.34 + broad.rgb*.18;
      // Recover the mid-scale modelling of plaster and stone compressed
      // by the film curve. The band-pass works in stops. Suppress high
      // contrast borders (the roof/skyline and sunlit doorways).
      float band=(fine.a-broad.a)*12.;
      float transition=abs(log2(max(.00390625,luminance(hdr)))-(medium.a*12.-8.));
      float guard=(1.-smoothstep(.6,2.25,transition))*(1.-focusBlend);
      hdr*=exp2(.135*contrastGain*guard*clamp(band,-.82,.82));
      hdr += bloomGain*veil;
    }
    float ev = readEV(tExposure);
    hdr *= exposure*exp2(ev)*(1.-.16*radius2*radius2);
    vec3 c = AgXToneMapping(hdr);
    float y = luminance(c);
    c = mix(vec3(y),c,1.135);
    c *= mix(vec3(.921,.996,1.087),vec3(1.025,1.006,.965),smoothstep(.035,.55,y));
    // A soft toe in display-linear space keeps shafts and pale marble
    // separated from the shaded side of the street without clipping black.
    c *= mix(.62,1.045,smoothstep(.005,.39,y));
    c *= 1.+.46*(y-.27)*(1.-y);
    gl_FragColor = linearToOutputTexel(vec4(clamp(c,0.,1.),1.));
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb += (grain-.5)/255.;
  }
`;
