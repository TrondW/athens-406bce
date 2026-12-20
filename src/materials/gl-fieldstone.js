// House templates share one draw across lintels, footings and jambs.
// Measure on the built face after scaling the plot. Keep absolute local
// coordinates along the cap, so its joints turn from fascia to top.
export const fieldstoneLayout=['attribute vec4 hew;','vec4(0.)',`
  vec3 metres=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec2 faceSize=hew.xy*(abs(normal.y)>.7?metres.xz:
    vec2(abs(normal.x)>abs(normal.z)?metres.z:metres.x,metres.y));
  vec2 plan=position.xz*metres.xz;
  float along=abs(normal.y)>.7?(faceSize.x>faceSize.y?plan.x:plan.y):
    (abs(normal.x)>abs(normal.z)?plan.y:plan.x);
  vAfLocal=vec3(hew.zw,along);
  vAfUV=(uv-.5)*faceSize;
  vAfDetail=vec4(faceSize,fract(mat2(.317,.173,-.143,.467)*instanceMatrix[3].xz));`];

// Each pair of stones shares exactly one head joint. Vary its position
// within a bounded interval, then measure both edges of the stone. This
// avoids hairline slivers and lets long stones alternate with pinning stones.
export const fieldstoneSurface=/* glsl */`
  vec2 masonrySlope;
  {
    vec2 seed=vAfDetail.zw;
    float bed=.268+.121*seed.x, run=.581+.25*seed.y;
    float span=vAfDetail.x, drop=vAfDetail.y;
    float body=side, heads=side, coping=0., rim=0., under=0.;
    #ifdef AF_FIELDSTONE
      float kind=vAfLocal.x;
      vec2 extent=vAfDetail.xy;
      vec2 endDistance=max(vec2(0.),.5*extent-abs(vAfUV));
      float edge=min(endDistance.x,endDistance.y);
      float width=abs(N.y)>.7?max(extent.x,extent.y):extent.x;
      span=vAfLocal.z;
      drop=.5*extent.y-vAfUV.y;
      // Short lintels and sills remain whole. A jamb has horizontal
      // beds, while the long coping has only transverse joints.
      float foundation=step(.5,kind)*(1.-step(1.5,kind));
      // The small stones closing a gap have their own physical edges.
      // Suppress the procedural wall bond on them and the large blocks.
      float fitted=step(4.5,kind);
      float jamb=step(2.5,kind)*(1.-fitted);
      float dryTone=fract(kind)-.5;
      colorScale*=vec3(1.)+fitted*(vec3(.48,.41,.33)*dryTone-.17*vAfLocal.y);
      roughnessFactor+=.048*fitted;
      coping=step(1.5,kind)*(1.-jamb)*(1.-fitted)*step(2.58,width);
      body=(foundation+jamb)*side;
      heads=max(coping,foundation*side*step(.38,width));
      bed=mix(bed,.49+.14*seed.x,jamb);
      bed=extent.y/max(1.,floor(extent.y/bed+.5));
      bed=max(.17,bed);
      // The physical bevel casts a silhouette. Feather its transition
      // into the face with small shell fractures and scuffed chalk.
      rim=step(.5,kind)*max(vAfLocal.y,1.-smoothstep(.002,.047,edge+.039*grain));
      under=body*(1.-smoothstep(0.,.095,drop+.044*grain));
    #elif defined(AF_RETAINING)
      // Carry the joint across the coping and over its outer arris.
      // On the top use the nearest edge, in the original plot frame.
      vec2 reach=abs(vAfUV);
      if(up>.7)span=reach.x>reach.y?vAfLocal.z:vAfLocal.x;
      float margin=smoothstep(.396,.488,max(reach.x,reach.y));
      coping=(1.-smoothstep(-.037,-.007,drop))*margin;
      body=side*(1.-coping);
      heads=max(body,coping);
      rim=coping*smoothstep(.505,.518,max(reach.x,reach.y));
      under=body*(1.-smoothstep(.01,.21,drop+.056*grain));
    #elif defined(AF_CHEEK)
      // Centre each pair of risers on one stone below its coping.
      bed=clamp(.37*vAfLocal.y,.22,.43);
      run=.565+.232*seed.y;
      body=side*smoothstep(-.04,.02,drop);
      heads=body;
      drop-=.137*vAfLocal.y;
      float rail=abs(abs(vAfLocal.x)-1.03);
      rim=up*(1.-smoothstep(.006,.034,abs(rail-.09)+.027*grain));
      // Exposed return corners wear faster than the long protected
      // inside edge against the stair. Read their true cross distance.
      rim=max(rim,body*vAfUV.x*(1.-smoothstep(.002,.041,vAfUV.y+.034*grain)));
      // Distance back along a tread and down its riser. The bevel
      // interpolates both, so wear follows even a chipped nosing.
      float tread=1.-step(-.5,vAfLocal.z);
      float reach=vAfUV.x+vAfUV.y;
      float traffic=tread*(1.-smoothstep(.19,.86,abs(vAfLocal.x+.19*wash)));
      float nose=tread*(1.-smoothstep(.009,.036+.012*traffic,reach+.013*grain+.018*wash));
      rim=max(rim,nose);
      under=tread*side*smoothstep(.126,.193,vAfUV.y+.022*grain);
    #endif
    vec2 footprint=max(vec2(.001),fwidth(vec2(span,drop)));
    float pixel=max(footprint.x,footprint.y);
    float resolve=detail*(1.-smoothstep(.051,.21,pixel));
    float looseness=mix(.63,1.31,seed.x);
    // The bed undulates over a whole stone. The high-frequency grain
    // can notch its edge by millimetres, never by the full joint width.
    float face=drop+looseness*(.006*grain+.024*wash+.021*sin(3.2*span+4.61*seed.y));
    float row=floor(face/bed);
    float toBed=(fract(face/bed+.5)-.5)*bed;
    float dy=abs(toBed);
    #ifdef AF_FIELDSTONE
      // The upper and lower ends already carry a physical bevel.
      row=clamp(row,0.,max(0.,floor(extent.y/bed+.5)-1.));
      if(face<.5*bed||face>extent.y-.5*bed)dy=bed;
    #endif
    // A cap's top and front share one stone pattern even when they
    // have different texture coordinates and point in different directions.
    float cap=step(.5,coping);
    row=mix(row,-3.,cap);
    float shift=fract(row*.569+1.83*seed.x);
    float spacing=mix(run*(.77+.44*fract(shift*6.73+seed.y)),.82+.35*seed.y,cap);
    float pos=(span+looseness*(.007*grain+.022*wash+.014*sin(8.9*drop+2.7*span)))/spacing+shift;
    float line=floor(pos+.5);
    float bias=fract(18.327*fract(.193*line+.749*shift+seed.y));
    float offset=pos-line-.49*(bias-.5);
    float next=line+(offset<0.?-1.:1.);
    float other=fract(18.327*fract(.193*next+.749*shift+seed.y));
    float adjacent=pos-next-.49*(other-.5);
    float toHead=abs(offset)<abs(adjacent)?offset:adjacent;
    float dx=abs(toHead)*spacing;
    float block=(line-step(offset,0.))*step(.5,heads);
    float cut=fract(21.367*fract(block*.193+row*.761+seed.y))-.5;
    float hue=fract(.137*block+.348*row+5.371*cut)-.5;
    // Blunt corners where a head meets a bed. Material lost to a
    // spall broadens the joint locally, with a shallow light-catching lip.
    // A battered wall still has full-depth joints. Attenuate contrast
    // on inclined faces only after measuring the distance in metres.
    dx=mix(.45,dx,step(.5,heads));
    dy=mix(.45,dy,step(.5,body));
    float chip=smoothstep(.073,.29,-.13*pores-.32*tone-.61*wash);
    float corner=.707*(dx+dy)-.017-.016*chip;
    float joint=min(min(dx,dy),corner);
    float w=.007+.003*stain+.004*chip;
    float seam=(1.-smoothstep(max(0.,w-.5*pixel),w+.5*pixel,joint))*min(1.,2.*w/pixel);
    float lip=(1.-smoothstep(.004,.038+.017*chip+.26*pixel,joint))*min(1.,.054/pixel);
    float masonry=resolve*max(body,heads);
    seam*=masonry;
    lip*=masonry;
    float nick=rim*chip*resolve;
    float salt=clamp(.86*wash+1.27*grain,-.44,.44);
    float earth=body*smoothstep(.51,2.09,drop+.55*wash+.23*grain);
    colorScale=mix(vec3(1.),colorScale,.76);
    colorScale*=1.+salt*.14*masonry+cut*.33*masonry-.14*under;
    colorScale*=1.-.29*seam-.15*lip;
    colorScale*=vec3(1.)+vec3(.13,-.05,-.23)*hue*masonry-vec3(.14,.19,.25)*earth;
    colorScale*=1.+rim*resolve*(.075+.17*grain)-.17*nick;
    // Differentiate the smooth metric chart, not the discontinuous
    // stone IDs or the noisy seam. This keeps a narrow strip of raking
    // light without sparkling on grazing views of a stair return.
    vec2 along=vec2(dFdx(span),dFdy(span))*sign(toHead);
    vec2 down=vec2(dFdx(drop),dFdy(drop))*sign(toBed);
    vec2 grade=corner<min(dx,dy)?.707*(along+down):(dx<dy?along:down);
    masonrySlope=grade*(.205*lip*smoothstep(.002,.016,joint)*(1.-smoothstep(.012,.056,pixel)));
    relief=.65*relief+.001*salt*masonry-.0011*nick-.0028*rim*resolve;
    #ifdef AF_CHEEK
      float polish=traffic*up*(1.-smoothstep(.04,.26,reach+.035*wash))*detail;
      float spall=nose*chip*(1.-.53*traffic)*resolve;
      colorScale*=1.+.083*polish-.178*spall;
      roughnessFactor-=.092*polish;
      relief=relief*(1.-.34*polish)-.0014*spall;
    #endif
    roughnessFactor+=.081*lip+.065*earth+.061*nick;
    water=clamp(water+afWet*(.24*lip+.16*earth),0.,1.);
  }
`;
