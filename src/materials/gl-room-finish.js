import {brickCourse,mudbrickWidth,workshopBase} from './attic-earth.js';
// WebGL rendering of the local wall courses, fresco and pebble designs in
// marble.js. The architectural mesh supplies true metres, including after
// origin rebasing. Each room still uses the city photographs for its grain.
export const roomFunctions = /* glsl */ `
#if defined(AF_ROOM_WALL) || defined(AF_ROOM_MOSAIC)
uniform vec4 afRoomSize;
#ifdef AF_ROOM_WALL
uniform int afWallFinish;
uniform vec3 afDado;
#endif

// Six columns and seven rows, with blank margins along both rails.
float afFret(float run,float height) {
  int col=int(floor(fract(run)*6.));
  int row=int(floor(height*7.));
  if(row==1)return col>0?1.:0.;
  if(row==2)return (col==1||col==5)?1.:0.;
  if(row==3)return (col>0&&col!=4)?1.:0.;
  if(row==4)return (col==3||col==5)?1.:0.;
  if(row==5)return col!=4?1.:0.;
  return 0.;
}

#ifdef AF_ROOM_MOSAIC
vec2 afPebbleHash(vec2 c){
  vec3 h=fract(c.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.xx+h.yz)*h.zy);
}
// Select the pigment at the centre of the pebble, so that no stone is
// half painted and hairline mortar follows its own irregular outline.
vec3 afPattern(vec2 q){
  vec3 dark=vec3(.049,.055,.062),red=vec3(.332,.103,.052);
  vec3 blue=vec3(.066,.116,.153),ivory=vec3(.626,.552,.423);
  vec2 gap=.5*afRoomSize.xy-abs(q);
  float edge=min(gap.x,gap.y)/.62;
  float along=gap.x<gap.y?q.y:q.x;
  float fret=afFret(along/.3224,(edge-.26)/.52);
  vec3 stone=ivory;
  if(fret>.5||(edge>.16&&edge<.26)||(edge>.78&&edge<.88))stone=dark;
  if(edge>.92&&edge<1.02)stone=red;
  float radius=length(q)/max(.95,.28*min(afRoomSize.x,afRoomSize.y));
  float angle=atan(q.y,q.x+.00001);
  if(radius<1.){
    float wave=(radius-.70)/.22;
    float petals=afRoomSize.w==6.?6.:8.;
    float petal=.40+.18*cos(petals*angle);
    vec3 ochre=vec3(.5,.271,.064);
    stone=ivory;
    if(radius>.92||(radius>.64&&radius<.70))stone=dark;
    else if(wave>0.&&wave<.5+.32*sin(angle*12.+wave*2.4))stone=blue;
    else if(radius<.13)stone=ochre;
    else if(radius<.18||abs(radius-petal)<.036)stone=dark;
    else if(radius<petal)stone=cos(.5*petals*angle)<0.?(petals==6.?ochre:red):blue;
  }
  return stone;
}
#endif
#endif
`;

export const roomFinish = /* glsl */ `
#ifdef AF_ROOM_WALL
  // Local tangents keep the paint continuous over the separate sill,
  // reveal and lintel boxes. Never apply outdoor rain to these linings.
  water=0.;
  float along=mix(vAfLocal.z,vAfLocal.x,vAfDetail.z);
  float corner=mix(afRoomSize.y,afRoomSize.x,vAfDetail.z)-abs(along);
  float drop=afRoomSize.z-vAfLocal.y;
  float y=vAfLocal.y+.016*grain+.026*wash;
  float run=along+.011*pores+.021*wash;
  vec2 pixel=max(fwidth(vec2(along,vAfLocal.y)),vec2(.0005));
  float lowWear=1.-smoothstep(.01,.53,y+.14*grain);
  float smoke=(1.-smoothstep(.02,1.53,drop+.48*wash+.12*grain))*afRoomSize.w;
  float crease=max(1.-smoothstep(.0,.49,corner),1.-smoothstep(.0,.22,drop));
  if(afWallFinish==1){
    float dado=1.-smoothstep(1.04,1.06,y);
    float band=smoothstep(1.065,1.087,y)*(1.-smoothstep(1.211,1.235,y));
    float line=afFret(run/.19,(y-1.08)/.14);
    float clarity=1.-smoothstep(.008,.039,max(pixel.x,pixel.y));
    float scuff=smoothstep(.06,.39,grain+.33*wash+.12*lowWear);
    vec3 pigment=afDado*(1.04+.22*wash);
    pigment=mix(pigment,vec3(.439,.328,.219),(.075+.31*lowWear)*scuff);
    vec3 border=mix(vec3(.531,.366,.17),vec3(.067,.042,.021),
                    mix(.31,line,clarity)*(.74-.36*scuff));
    diffuseColor.rgb=mix(diffuseColor.rgb,pigment,dado);
    diffuseColor.rgb=mix(diffuseColor.rgb,border,band);
    roughnessFactor-=.14*dado;
    float rail=smoothstep(.153,.176,drop)*(1.-smoothstep(.25,.27,drop));
    colorScale*=1.-.23*rail;
  }else if(afWallFinish==2){
    // Thin washed clay over offset brick courses and a darker stone foot.
    float base=1.-smoothstep(${workshopBase}-.023,${workshopBase}+.023,y);
    float h=mix(${brickCourse},.281,base),w=mix(${mudbrickWidth},.668,base);
    float rise=y-${workshopBase};
    float row=floor(rise/h);
    float u=run+w*(.5*row+.13*sin(row*2.83));
    float gaps=max(afJoint(rise,h,.005,pixel.y),afJoint(u,w,.006,pixel.x));
    float openFace=.06+.37*stain+.38*base;
    float shade=fract(dot(floor(vec2(u/w,rise/h)),vec2(.61803,.48457)))-.5;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.166,.14,.113),base*.87);
    colorScale*=1.+openFace*(.31*shade-.42*gaps);
    // Height uses an unfiltered edge, never a derivative of fwidth.
    vec2 gap=abs(fract(vec2(u/w,rise/h)+.5)-.5)*vec2(w,h);
    relief-=.0036*openFace*(1.-smoothstep(.001,.017,min(gap.x,gap.y)));
    roughnessFactor+=.045*base;
  }else{
    // The oven and tavern fireplace darken the rafters at different rates.
    float rub=smoothstep(.12,.46,.12*lowWear-grain-.53*wash);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.196,.131),.32*rub);
  }
  colorScale*=vec3(1.)-vec3(.42,.49,.57)*smoke;
  colorScale*=(1.-.34*crease)*(1.-.29*lowWear);
#endif
#ifdef AF_ROOM_MOSAIC
  water=0.;
  vec2 q=(vAfUV-.5)*afRoomSize.xy;
  vec2 shift=afRoomSize.z*vec2(3.7,5.1);
  vec2 chart=q*31.+shift;
  vec2 cell=floor(chart);
  float nearest=9.,second=9.;
  vec2 centre=cell;
  float value=.5;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 c=cell+vec2(float(i),float(j));
    vec2 seed=afPebbleHash(c);
    vec2 s=c+.5+(seed-.5)*.63;
    float d=dot(s-chart,s-chart);
    if(d<nearest){
      centre=s;
      value=seed.y;
      second=nearest;
      nearest=d;
    }else second=min(second,d);
  }
  float seam=sqrt(second)-sqrt(nearest);
  float mortar=1.-smoothstep(.025,.15,seam);
  float clarity=1.-smoothstep(.31,1.22,length(fwidth(chart)));
  vec3 pattern=afPattern((centre-shift)/31.);
  vec3 bedding=mix(pattern*(.79+.32*value),vec3(.178,.151,.118),mortar);
  diffuseColor.rgb=mix(mix(diffuseColor.rgb,pattern,.44),bedding,clarity);
  float edge=min(.5*afRoomSize.x-abs(q.x),.5*afRoomSize.y-abs(q.y));
  colorScale*=1.-.26*(1.-smoothstep(.01,.22,edge+.045*grain));
  roughnessFactor+=.15*mortar;
  relief=.58*relief+.00125*(1.-mortar)-.00087*nearest;
#endif
`;
