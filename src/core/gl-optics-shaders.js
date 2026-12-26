// All passes before presentation operate in scene-linear light. WebGLRenderer
// supplies GLSL ES 3, precision qualifiers and the output color transform.
import {moversGLSL,plainGLSL,rimGLSL} from './gl-movers.js';
import {lampsGLSL} from './night-lights.js';
import {hairMark,readNormal} from './gl-own-normal.js';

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
export const atmosphere = geometry + lampsGLSL + readNormal + /* glsl */`
  uniform sampler2D tScene;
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
    vec2 lamps = vec2(0.);
    if(lampCount>0){
      vec3 n=vec3(0.,0.,1.);
      if(p.z>-120.){
        n=cross(difference(uv,vec2(pixel.x,0.),p),difference(uv,vec2(0.,pixel.y),p));
        n*=inversesqrt(max(dot(n,n),1e-16));
        if(p.z>-24.)n=ownNormalOr(n,texelFetch(tScene,ivec2(vUv/pixel),0).a);
      }
      lamps=lampField(p,n);
      if(n==vec3(0.))lamps.x=-lamps.x; // hair says so, for the pixels beside it
    }
    // Shafts by day, the glow round the lamps by night, in one channel.
    gl_FragColor = vec4(occlusion(uv,p,j),lampCount>0?lamps.y:integrateAir(p,j),encodeZ(-p.z),lamps.x);
  }
`;

// Reproject from the current view, using the previous *jittered* projection.
// History has a single extra channel for disocclusion, not another full texture.
export const resolve = geometry + moversGLSL + 'uniform sampler2D tScene;' + plainGLSL + rimGLSL + hairMark + /* glsl */`
  uniform sampler2D tAir, tPrevious;
  uniform mat4 oldClipFromView;
  uniform vec2 sampleShift,sourcePixel;
  uniform bool reuse;
  uniform vec3 sunlight;
  uniform vec3 skyFill, viewUp, sunView;
  uniform float airGain;
  uniform float lampMix;
  uniform vec3 lampHue,lampShade;
  uniform float logTolerance;
  uniform float farPlane;
  vec3 shadeNear; // the least, the mean and the most shade on this surface within a texel or so
  vec3 reconstructAir(float depth,bool hair) {
    ivec2 dims = textureSize(tAir,0), mid = ivec2(vUv*vec2(dims));
    vec2 at = vUv*vec2(dims)-.5;
    vec3 sum = vec3(0.);
    float norm = 0., all = 0.;
    // Lamps on hair and on what lies beside it, a brow or an ear, which this pass lights and which is ten times as bright: neither takes from the other.
    vec2 lit = vec2(0.);float least = 1e4,floor_ = .06;
    shadeNear = vec3(1.,0.,0.);
    for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) {
      ivec2 d = mid+ivec2(x,y);
      vec4 tap = texelFetch(tAir,clamp(d,ivec2(0),dims-1),0);
      vec2 k = max(vec2(0.),1.-abs(vec2(d)-at));
      float same = 1.-smoothstep(logTolerance,logTolerance+.007,abs(tap.b-depth)), w = k.x*k.y*same;
      sum += w*vec3(tap.rg,0.);
      bool strand = tap.a<0.;
      float mine = hair?strand?.02+k.x*k.y:0.:strand?.03*w:w;
      lit += mine*vec2(abs(tap.a),1.);
      if(strand)floor_ = .001;
      least = min(least,abs(tap.a));
      norm += w;
      shadeNear.x = min(shadeNear.x,mix(1.,tap.r,same));
      shadeNear.y += same*tap.r;
      shadeNear.z = max(shadeNear.z,same*tap.r);
      all += same;
    }
    shadeNear.y /= max(all,.06);
    // A lone hair before skin finds no other: a sixth of what the skin gets is about right for it.
    return vec3(sum.xy/max(norm,.06),hair&&lit.y<=0.?.16*least:lit.x/max(lit.y,floor_));
  }
  // Light bounces again inside a corner. On warm stone and earth the
  // deepest contact turns brown and slightly lighter instead of black.
  vec3 shaded(float shade) {
    float open = 1.-shade;
    const vec3 warm = vec3(.46,.38,.29);
    return max(vec3(open),((open*(2.0404*warm-.3324)-4.7951*warm+.6417)*open+2.7552*warm+.6903)*open);
  }
  // By starlight the eye loses colour. Pale marble turns silver, while whatever a lamp lights keeps its own hue.
  // The pixels beside this one have to go the same way before they are compared with it or stand in for it: taken
  // as they were drawn, they gave his lids the full colour of his skin, orange in a silver face, as long as they moved.
  float rods=0.;
  vec3 byNight(vec3 seen){return rods>0.?mix(seen,dot(seen,vec3(.2126,.7152,.0722))*vec3(.82,1.,1.34),rods):seen;}
  vec3 resolveHistory(vec3 p,vec3 current,vec3 indirect,vec3 air,float shadeNow,bool fresh) {
    // A walker's pixels come from where the walker was, not the street.
    vec2 toIt;
    bool plain = plainAt(vUv);
    int his = rimAt(p,plain,toIt);
    vec3 was = wasAt(p,plain);
    vec4 clip = oldClipFromView * vec4(was,1.);
    if (clip.w < .01) return current;
    vec2 uv = .5 + .5*clip.xy/clip.w + sampleShift - toIt;
    float travel = length((uv-vUv)/pixel);
    // A still camera should never diffuse detail into adjacent pixels.
    // This also removes numerical drift after a long, shallow projection.
    if(travel<.001)uv=vUv;
    if (any(greaterThan(abs(uv-.5),.5-.5*pixel))) return current;
    vec4 old = textureLod(tPrevious,uv,0.);
    float expected = min(clip.w,farPlane);
    float error = abs(decodeZ(old.a)-expected);
    bool occluded = his<2 && error > .016 + expected*(.021+logTolerance*13.);
    vec3 w = byNight(texture(tScene,vUv-vec2(sourcePixel.x,0.)).rgb);
    vec3 e = byNight(texture(tScene,vUv+vec2(sourcePixel.x,0.)).rgb);
    vec3 n = byNight(texture(tScene,vUv+vec2(0.,sourcePixel.y)).rgb);
    vec3 s = byNight(texture(tScene,vUv-vec2(0.,sourcePixel.y)).rgb);
    // Where somebody stood a moment ago there is no history yet, only the grain of one frame's shadow samples.
    // Its neighbours have the other samples: together they are smooth. A dot of light among them counts no more than they do.
    if (fresh || occluded && travel>.55) {
      vec3 even = indirect*shaded(shadeNear.y)/max(vec3(.05),shaded(shadeNow));
      vec3 around = (w+e+n+s)*.25*even+air, low = min(min(w,e),min(n,s))*even+air, high = max(max(w,e),max(n,s))*even+air;
      return mix(clamp(current,low,high),around,.62);
    }
    // Bound history by the current neighbourhood, so a moving branch or an
    // opening door can replace its old colour even at identical depth.
    // The shade is sampled anew in every frame and differs from one texel to the next. Where the
    // surface itself is smooth, as skin is, these bounds would throw that history out and leave the
    // dots of one frame standing: so they reach as far as the shade does round about.
    vec3 here = max(vec3(.05),shaded(shadeNow)), dim = indirect*min(vec3(1.),shaded(shadeNear.z)/here), bright = indirect*max(vec3(1.),shaded(shadeNear.x)/here);
    vec2 x = vec2(pixel.x,0.), y = vec2(0.,pixel.y);
    vec3 lo = min(current,min(min(w,e),min(n,s))*dim+air);
    vec3 hi = max(current,max(max(w,e),max(n,s))*bright+air);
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
    // His own way is known, limb by limb: strap, hem and sleeve keep what the pictures before had of them, however light stands
    // against dark. On his rim the old picture is half him, half street. The bounds above hold both.
    if(his>0&&!occluded)return mix(current,history,mix(.86,.62,smoothstep(8.,40.,travel)));
    return mix(current,history,blend*accept*(occluded?stable:1.));
  }
  void main() {
    vec3 p = viewAt(vUv);
    float d = encodeZ(-p.z);
    float mark = texture(tScene,vUv).a;
    vec3 field = reconstructAir(d,isHair(mark));
    // A statue that carries its own sun map and hollows (src/sculpt/gallery.js) marks its pixels with
    // alpha .25: the coarse contact shade of this pass would only draw grey teeth along its folds.
    float coarse = isHair(mark) ? 0. : smoothstep(.04,.10,abs(mark-.25));
    field.x *= coarse;
    shadeNear *= coarse;
    vec3 ambient = shaded(field.x);
    vec3 air = mix(sunlight*field.y,lampHue*field.y*.0042,lampMix);
    // The local shaft march ends at the shadow map. The middle distance
    // needs a softer layer of air before the terrain's long-range fog.
    // This band fades out before the mountains and excludes the backdrop.
    float rangeM=length(p);
    if(airGain>0. && rangeM>12. && rangeM<3200.){
      vec3 ray=p/rangeM;
      // Dust lies low. A ray that climbs out of it, or looks down into it
      // from a hill or the air, crosses less than one along the street.
      float rise=abs(dot(ray,viewUp));
      float slant=1./(1.+rise*rangeM*.0017);
      float forward=pow(max(0.,dot(ray,sunView)),6.);
      float dust=airGain*.00036*(rangeM-12.)*slant;
      float opacity=dust/(1.+2.1*dust)*(1.-smoothstep(1100.,3200.,rangeM));
      ambient*=1.-opacity;
      air=mix(air,skyFill*vec3(.98,1.02,1.07)+sunlight*(.24*forward),opacity);
    }
    vec3 seen = max(vec3(0.),texture(tScene,vUv).rgb);
    if(field.z>.0005){
      // The city was drawn under a known sky light. Dividing by it leaves
      // roughly the colour of the surface, which the lamps then light.
      vec3 body = seen/lampShade;
      body *= min(1.,.72/max(.001,max(body.r,max(body.g,body.b))));
      // Part of the direct contact term belongs to the moon, not the lamp.
      ambient += lampHue*body*field.z*3.4/max(seen,vec3(.0008));
    }
    if(lampMix>0.&&-p.z<7000.){
      float dim=dot(seen,vec3(.2126,.7152,.0722));
      rods=.62*(1.-smoothstep(.16,.42,dot(lampShade,vec3(.2126,.7152,.0722))))*(1.-smoothstep(.10,.45,dim))*(1.-smoothstep(.004,.06,field.z));
      seen=byNight(seen);
    }
    vec3 rgb = seen*ambient + air;
    if(reuse) rgb = resolveHistory(p,rgb,ambient,air,field.x,mark<0.);
    gl_FragColor = vec4(rgb,d);
  }
`;

// Half-resolution screen velocity, in fractions of the picture. Static
// surfaces move with the camera. Walkers and carts add their own speed.
export const motion = geometry + moversGLSL + 'uniform sampler2D tScene;' + plainGLSL + /* glsl */`
  uniform mat4 oldClipFromView;
  uniform vec2 sampleShift;
  uniform float shutter, frameTime;
  void main() {
    vec3 p = viewAt(vUv);
    vec3 way = wayAt(p,plainAt(vUv),frameTime);
    bool body = dot(way,way)>0.;
    p-=way;
    vec4 clip = oldClipFromView*vec4(p,1.);
    vec2 v = clip.w>.01 ? (vUv-(.5+.5*clip.xy/clip.w+sampleShift))*shutter : vec2(0.);
    // At most two percent of the picture width.
    vec2 shape = vec2(1.,pixel.x/pixel.y);
    v *= min(1.,.02/max(1e-6,length(v*shape)));
    gl_FragColor = vec4(v,body?1.:0.,1.);
  }
`;

// How far each point has moved on the screen since the picture before, in full,
// for the picture between the two (show in gl-optics.js). Then its log depth, and whether it is the man we walk with.
export const flow = geometry + moversGLSL + 'uniform sampler2D tScene;' + plainGLSL + rimGLSL + /* glsl */`
  uniform mat4 oldClipFromView;
  uniform vec2 sampleShift;
  void main() {
    vec3 p = viewAt(vUv);
    vec2 toIt;
    bool plain = plainAt(vUv);
    float his = rimAt(p,plain,toIt)>0?1.:0.;
    float d = clamp((log2(max(-p.z,.0157))+6.)/22.,0.,1.);
    p=wasAt(p,plain);
    vec4 clip = oldClipFromView*vec4(p,1.);
    vec2 v = clip.w>.01 ? vUv+toIt-(.5+.5*clip.xy/clip.w+sampleShift) : vec2(0.);
    gl_FragColor = vec4(v,d,his);
  }
`;

// The picture that lies between two finished ones. Each pixel looks for the
// point of the newer picture that passes through it at this moment. Of several
// the nearest hides the others. What the newer picture does not show, because
// Lykos stands before it or it has just left the edge, the older one does.
export const between = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tNow, tBefore, tFlow;
  uniform vec2 pixel;
  uniform float share;
  uniform mat4 invProjection, oldClipFromView;
  uniform vec2 sampleShift;
  // What stands still at log depth d and is seen here in the newer picture: how far it has come, as in flow above.
  // Worked out from the eye alone, so that neighbours agree to a hair where nothing near them can be asked.
  vec2 stands(vec2 uv, float d){
    vec4 q = invProjection*vec4(uv*2.-1.,1.,1.);
    vec3 p = q.xyz/q.w; p *= exp2(d*22.-6.)/max(1e-6,-p.z);
    vec4 clip = oldClipFromView*vec4(p,1.);
    return clip.w>.01 ? uv-(.5+.5*clip.xy/clip.w+sampleShift) : vec2(0.);
  }
  bool within(vec2 uv){return all(lessThan(abs(uv-.5),vec2(.5)));}
  // The nearest that lies here or right beside. The alpha is log depth.
  float nearby(sampler2D map, vec2 uv){
    vec2 q = 1.6*pixel;
    return min(texture(map,uv).a,min(min(texture(map,uv+q).a,texture(map,uv-q).a),min(texture(map,uv+vec2(q.x,-q.y)).a,texture(map,uv+vec2(-q.x,q.y)).a)));
  }
  bool touched(sampler2D map, vec2 uv, float d){return nearby(map,uv)<d-.004;}
  // Five taps of a sharp filter: a moved picture must not be softer than a finished one.
  vec4 sharp(sampler2D map, vec2 uv){
    vec2 size=1./pixel, at=uv*size, c=floor(at-.5)+.5, f=at-c;
    vec2 a=f*(-.5+f*(1.-.5*f)), b=1.+f*f*(-2.5+1.5*f), d=f*(.5+f*(2.-1.5*f)), e=f*f*(-.5+.5*f);
    vec2 m=b+d, o=(c+d/m)*pixel, l=(c-1.)*pixel, r=(c+2.)*pixel;
    vec4 mid=texture(map,o);
    vec3 sum=mid.rgb*m.x*m.y+texture(map,vec2(o.x,l.y)).rgb*m.x*a.y+texture(map,vec2(l.x,o.y)).rgb*a.x*m.y+
      texture(map,vec2(r.x,o.y)).rgb*e.x*m.y+texture(map,vec2(o.x,r.y)).rgb*m.x*e.y;
    float w=m.x*m.y+m.x*a.y+a.x*m.y+e.x*m.y+m.x*e.y;
    return vec4(max(sum/w,vec3(0.)),mid.a);
  }
  void main() {
    float rest = 1.-share;
    vec3 here = texture(tFlow,vUv).xyz, back = here, deep = vec3(0.); // deep: the farthest of him round about, his back behind his arm
    vec2 found = vec2(-1.), left = vec2(-1.);
    float nearest = 2., front = here.z, leaving = 2.;
    float ring = clamp(rest*length(here.xy/pixel),3.,14.), stir = 0.; // stir: the most that anything moves here or right beside
    // A second, wider circle: someone he runs past goes thirty pixels from picture to picture, and beside a street that
    // hardly moves the first circle never reached him. His face and hands were eaten away from the edge.
    for(int i=0;i<9;i++){
      if(i==5)ring = max(2.*ring,30.*rest);
      vec2 to = i==0 ? vec2(0.) : i==1 ? vec2(.8,.6) : i==2 ? vec2(-.6,.8) : i==3 ? vec2(-.8,-.6) : i==4 ? vec2(.6,-.8) :
        i==5 ? vec2(.96,-.28) : i==6 ? vec2(.28,.96) : i==7 ? vec2(-.96,.28) : vec2(-.28,-.96);
      vec4 first = texture(tFlow,vUv+to*ring*pixel);
      vec3 f = first.xyz;
      stir = max(stir,length(f.xy/pixel));
      if(first.a>.5&&f.z>deep.z)deep = f;
      vec2 at = vUv+rest*f.xy;
      f = texture(tFlow,at).xyz; at = vUv+rest*f.xy;
      f = texture(tFlow,at).xyz;
      vec2 off = (at-rest*f.xy-vUv)/pixel;
      if(f.z>back.z)back = f;
      front = min(front,f.z);
      if(f.z>=nearest-.0004)continue;
      if(within(at)&&dot(off,off)<2.6){nearest = f.z; found = at-off*pixel;continue;}
      // Two ways that meet here leave a crack, and along his outline the coarse map of ways has steps. So the way is taken as it
      // is if it leads to something of the same depth in the finished picture, which is as fine as the screen.
      at = vUv+rest*f.xy;
      if(dot(off,off)<16.&&within(at)&&abs(texture(tNow,at).a-f.z)<.0014){nearest = f.z; found = at;continue;}
      // His back, before his arm swings across it: hidden in the newer picture, it goes with him in the older one.
      at = vUv-share*f.xy;
      if(f.z<leaving&&within(at)&&abs(texture(tBefore,at).a-f.z)<.0014){leaving = f.z; left = at;}
    }
    if(nearest<1.5){
      // Ground that touched his outline in the newer picture has a little of him in it, and would keep a hair of it.
      // Under a still eye too: there a passer-by drew a dotted line before himself.
      if(stir*rest<.7||!touched(tNow,found,nearest)){gl_FragColor = sharp(tNow,found); return;}
      vec2 old = vUv-share*texture(tFlow,found).xy;
      if(!within(old)||touched(tBefore,old,nearest)){gl_FragColor = sharp(tNow,found); return;}
    }
    // He hides it in one of the two pictures. Only something much nearer than the ground behind counts as him.
    // How deep the ground lies is asked of the older picture, where each blade has its own way to go.
    float him = mix(front,back.z,.5), d = back.z;
    if(leaving<him){gl_FragColor = sharp(tBefore,left); return;}
    // Before it and after it he covers this place: then he covers it now too, and no street shines through a seam of his cloth.
    if(deep.z>0.){
      vec2 then = vUv-share*deep.xy, soon = vUv+rest*deep.xy;
      if(within(then)&&within(soon)&&texture(tNow,soon).a<deep.z+.0003&&texture(tBefore,then).a<deep.z+.0003){gl_FragColor = sharp(tNow,soon); return;}
    }
    vec2 v = stands(vUv,d);
    for(int i=0;i<3;i++){
      v = stands(vUv+rest*v,d);
      float t = texture(tBefore,vUv-share*v).a;
      if(t>him)d = t;
    }
    vec2 old = vUv-share*v, now = vUv+rest*v;
    float a = within(old) ? nearby(tBefore,old) : -1., b = within(now) ? nearby(tNow,now) : -1.;
    if(b<0.&&a>=0.&&a<him)gl_FragColor = sharp(tNow,vUv); // at the edge of the picture: not his foot of a moment ago
    else if(a>=him||a>=b)gl_FragColor = a<0. ? texture(tNow,clamp(now,pixel,1.-pixel)) : sharp(tBefore,old);
    else gl_FragColor = sharp(tNow,now);
  }
`;

// Open shutter. Each pixel follows the fastest motion nearby, so a walker's
// edge spreads over the street behind it. A still surface in front stays sharp.
export const streak = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tLinear, tMotion;
  uniform vec2 pixel;
  void main() {
    vec4 centre = texture(tLinear,vUv);
    vec2 own = texture(tMotion,vUv).xy, v = own;
    float best = dot(own/pixel,own/pixel);
    float turn = 6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    for(int i=0;i<5;i++){
      float a = turn+float(i)*2.399963;
      vec2 near = texture(tMotion,vUv+vec2(cos(a),sin(a))*(2.+2.6*float(i))*pixel).xy;
      float speed = dot(near/pixel,near/pixel);
      if(speed>best*1.2){best=speed;v=near;}
    }
    if(best<.36){gl_FragColor=centre;return;}
    float jitter = fract(turn*1.618)-.5, reach = sqrt(best), still = length(own/pixel);
    vec3 sum = centre.rgb;
    float weight = 1.;
    for(int i=0;i<8;i++){
      float t = (float(i)+.5+jitter)/8.-.5;
      vec2 at = vUv+v*t;
      if(any(greaterThan(abs(at-.5),vec2(.5))))continue;
      vec4 tap = texture(tLinear,at);
      float moving = length(texture(tMotion,at).xy/pixel);
      // The alpha is log depth. A tap counts if it lies in front and sweeps
      // across this pixel, or if this pixel itself is moving over it.
      float nearer = smoothstep(.0035,-.0035,tap.a-centre.a);
      float across = abs(t)*reach;
      float w = nearer*smoothstep(-1.,1.,moving-across)+(1.-nearer)*smoothstep(-1.,1.,still-across);
      sum += tap.rgb*w;
      weight += w;
    }
    gl_FragColor = vec4(sum/weight,centre.a);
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
  uniform float focusBlend;
  void main() {
    float ev = 0.;
    if(adaptive) {
      float sum = 0., norm = 0., bright = 0.;
      for(int y=0;y<6;y++) for(int x=0;x<8;x++){
        vec2 uv = (vec2(x,y)+.5)/vec2(8.,6.);
        vec2 d = (uv-vec2(.5,.44))*2.;
        float w = 1./(1.+2.8*dot(d,d));
        float stop = textureLod(tPyramid,uv,4.).a*12.-8.;
        sum += w*stop;
        bright += w*exp2(2.*stop);
        norm += w;
      }
      float meanEV = sum/norm;
      ev = clamp(.62*(log2(.25)-meanEV),-1.25,2.25);
      // The lens on a face in the dark, by a fire or a lamp: it opens for the face and not for the night behind it.
      ev = mix(ev,min(ev,max(0.,log2(.25)-.5*log2(bright/norm))),focusBlend);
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
  uniform float bloomGain, lens, exposure, contrastGain, punch, glowTexel;
  uniform float focusDistance, focusBlend, inspectionLens;
  // The history alpha stores logarithmic view depth. Map a thin lens at
  // f/1.8 on a 36 mm gate to pixel radii, at most 9 px across a 1440 image.
  float blurRadius(float depth, float diameter) {
    float z = exp2(depth*22.-6.);
    // The lens stands on the face; ear, neck and the hair at the back of the head lie a span behind it (a sixth of the way to him) and belong to him. Blurred by that little, his cheek was
    // wax, the loose hairs were gone and his outline stood in the street as a comb.
    return clamp(diameter*(1.-1.16*focusDistance/z),0.,.00045)/(.072*pixel.x);
  }
  // One point as it is, not a mixture of four: half his depth and half that of the street is a place between them, and what was
  // drawn there, half his skin, was laid round him as thin parallel lines, red by lamplight.
  vec4 tapAt(vec2 uv){return textureLod(tLinear,(floor(uv/pixel)+.5)*pixel,0.);}
  vec3 inspected(vec2 uv, vec4 center) {
    float diameter = inspectionLens*inspectionLens/(1.8*max(.05,focusDistance-inspectionLens));
    float radius = blurRadius(center.a,diameter);
    bool own = radius<.48;
    vec3 him = vec3(0.), sum = own ? vec3(0.) : center.rgb;
    float his = 0., weight = own ? 0. : 1., far = 0.;
    vec2 dir = vec2(1.25,0.);
    // Close by first: is this the outline of somebody who stands sharp before the street?
    for(int i=0;i<4;++i) {
      vec4 tap = tapAt(uv+dir*pixel);
      float soft_ = blurRadius(tap.a,diameter), edge = step(soft_,.4799);
      him += edge*tap.rgb;
      his += edge;
      far = max(far,soft_);
      dir = vec2(-dir.y,dir.x);
    }
    if(own){if(far<.48) return center.rgb; radius = far;}
    him *= .78; his *= .78;
    dir = vec2(1.,0.);
    // A sharp foreground handle must not bleed into the street behind it.
    for(int i=0;i<20;++i) {
      float r = radius*sqrt((float(i)+.65)*.05);
      vec4 tap = tapAt(uv+dir*r*pixel);
      float soft_ = blurRadius(tap.a,diameter);
      float w = smoothstep(-.32,.68,soft_-r);
      sum += w*tap.rgb;
      weight += w;
      float edge = step(soft_,.4799)*exp2(-.16*r*r);
      him += edge*tap.rgb;
      his += edge;
      dir = mat2(-.737369,.67549,-.67549,-.737369)*dir;
    }
    vec3 seen = center.rgb;
    if(weight>.05){
      vec3 street = sum/weight;
      seen = own ? center.rgb : street;
      // The depth knows no half pixels, the picture does: on his outline a pixel of the street is part him, one of his part
      // street, and a loose hair is thinner than a pixel. How much of him is in it is read from its colour, between his beside
      // it and that of the blurred street. Without this his edge is a stair and his hair is cut out with scissors.
      if(his>.05){
        him /= his;
        vec3 way = him-street;
        float part = clamp(dot(center.rgb-street,way)/max(dot(way,way),1e-6),0.,1.);
        if(own) seen = mix(mix(street,him,part),center.rgb,smoothstep(.55,.95,part));
        else seen = mix(street,him,part*smoothstep(.05,.45,his));
      }
    }
    return mix(center.rgb,seen,focusBlend);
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
      // Four half-texel taps round off the squares of the smallest mips.
      vec2 g=vec2(1.,pixel.y/pixel.x)*pixel.x*glowTexel;
      vec4 broad=.25*(textureLod(tPyramid,uv+g*vec2(4.,1.5),3.95)+textureLod(tPyramid,uv+g*vec2(-1.5,4.),3.95)+
                      textureLod(tPyramid,uv+g*vec2(-4.,-1.5),3.95)+textureLod(tPyramid,uv+g*vec2(1.5,-4.),3.95));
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
    if(punch>0.){
      // The film curve leaves sunlit marble near 65% of display white and
      // drains its colour. Give highlights the full range over a soft
      // shoulder, deepen the toe and restore the weaker colours most.
      vec3 g=pow(max(c,vec3(0.)),vec3(1.+.24*punch))*(1.+.52*punch);
      g=mix(g,.6+.4*(1.-exp(-(g-.6)/.4)),step(.6,g));
      float l=luminance(g),hi=max(g.r,max(g.g,g.b)),lo=min(g.r,min(g.g,g.b));
      // Grey stone keeps its grey. Only a colour that is there grows.
      float hue=(hi-lo)/max(hi,.02);
      c=max(mix(vec3(l),g,1.+punch*(.42-.34*hue)*smoothstep(.03,.24,hue)),vec3(0.));
    }
    gl_FragColor = linearToOutputTexel(vec4(clamp(c,0.,1.),1.));
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor.rgb += (grain-.5)/255.;
  }
`;
