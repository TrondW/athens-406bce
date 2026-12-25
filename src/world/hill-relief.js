// Eroded slopes for the hills beyond the walls. The terrain grid there is
// 14 m or coarser, so gullies, scrub and bare ribs are drawn in the shader.
// Everything is a function of the position in metres and stays put when the
// camera moves. Detail smaller than about two pixels fades out.
// The pattern is invented. The hills' heights come from the elevation model.
export const hillFunctions=/* glsl */`
float ahHash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x*31.7);}
float ahNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(ahHash(i),ahHash(i+vec2(1.,0.)),f.x),mix(ahHash(i+vec2(0.,1.)),ahHash(i+vec2(1.,1.)),f.x),f.y);
}
// Spurs with sharp gullies between them, in metres. Each octave leans on
// the one before, so small gullies run into the large ones.
float ahSpurs(vec2 p,float px){
  float h=0.,lean=0.;
  vec2 q=p+38.*vec2(ahNoise(p*.0041),ahNoise(p*.0041+17.3));
  float size=230.,tall=27.;
  for(int i=0;i<4;i++){
    float keep=smoothstep(2.,5.,size/px);
    if(keep<=0.)break;
    float r=abs(2.*ahNoise(q/size+lean)-1.);
    h+=tall*r*keep;lean+=.22*r;
    q=mat2(.8,.6,-.6,.8)*q+7.1;
    size*=.46;tall*=.43;
  }
  return h;
}
`;
// Needs land, slopeDetail, matRelief, n, p, pos and basin in scope.
export const hillSurface=/* glsl */`
  float ahFar=smoothstep(720.,1250.,length(p-vec2(-100.,-160.)))*smoothstep(3.,12.,pos.y)*(1.-riverBed);
  // Close by, the ground layers show the real surface.
  ahFar*=smoothstep(45.,240.,length(vViewPosition));
  // Farmland has its own plots, see plain-layout.js.
  #ifndef ATTIC_TERRACE
  ahFar*=1.-smoothstep(.15,.8,plWorked);
  #endif
  if(ahFar>0.){
    float px=max(.3,length(fwidth(p))*.7);
    float steep=1.-n.y,rise=smoothstep(.006,.07,steep);
    float e=max(4.,px*1.6);
    float h0=ahSpurs(p,px);
    vec2 grade=vec2(ahSpurs(p+vec2(e,0.),px)-h0,ahSpurs(p+vec2(0.,e),px)-h0)/e;
    float gully=1.-smoothstep(5.,17.,h0);
    // Shade settles in the gullies, and so does the thick scrub.
    float wild=ahNoise(p*.021+3.1)+.55*ahNoise(p*.067)-.25*ahNoise(p*.0053);
    float maquis=smoothstep(.50,.92,wild+.45*gully*rise+.16*rise);
    float ribs=smoothstep(.72,1.06,ahNoise(p*.031+vec2(pos.y*.045,-pos.y*.031))*.75+.022*h0*rise+1.9*steep-.12*gully);
    vec3 stubble=mix(vec3(.33,.262,.142),vec3(.225,.205,.105),ahNoise(p*.0091+8.));
    // On the plain, plots with their own crop and tilth.
    vec2 plot=mat2(.93,.37,-.37,.93)*p/vec2(92.,61.);
    float crop=ahHash(floor(plot+.35*ahNoise(plot)));
    vec3 plain=mix(stubble,mix(vec3(.30,.215,.135),vec3(.16,.175,.085),step(.6,crop)),.62*step(.34,crop));
    vec3 hill=mix(plain,stubble*(.82+.3*ahNoise(p*.04)),rise);
    // Separate bushes near by, a closed dark cover far away.
    float speck=mix(maquis,smoothstep(.45,.62,ahNoise(p*.17)+.62*(maquis-.5)),smoothstep(9.,3.,px));
    // A hill just across a valley: a patch with one clean round edge reads as
    // camouflage there (B273). The scrub stands in single bushes with dry grass
    // between them, and the stone shows as broken ledges along the contour.
    float across=smoothstep(2.4,.8,px),stony=.72+.5*ahNoise(p*.093);
    if(across>0.){
      float fine=smoothstep(1.1,.35,px),grit=mix(.5,ahNoise(p*1.7+29.),fine),clump=ahNoise(p*.47+17.);
      // Bushes stand up, so seen from across the valley they are not foreshortened like the ground.
      vec2 way=normalize(p-cameraPosition.xz);
      float cover=smoothstep(.30,1.20,wild+.45*gully*rise+.5*(ahNoise(p*.19+41.)-.5)),bush=0.,lit=0.;
      for(int i=0;i<2;i++){
        float cell=i==0?3.1:1.9;vec2 q=p/cell+float(i)*vec2(5.3,2.7),home=floor(q);
        vec2 off=vec2(ahHash(home+3.7),ahHash(home+19.1))-.5,d=(q-home-.5-.5*off)*cell;
        float big=cell*(.13+.16*ahHash(home+31.3)),away=dot(d,way);d=vec2(dot(d,vec2(-way.y,way.x)),.55*away);
        float r=length(d)/big+.55*(grit-.5)+.5*(clump-.5);
        float here=smoothstep(1.+px/big,1.-.45-px/big,r)*step(ahHash(home+11.9),.12+.80*cover)*step(.02,cover);
        lit=mix(lit,smoothstep(-.9,.9,d.y/big),here);bush=max(bush,here);
      }
      speck=mix(speck,.80*bush*(1.-.45*lit),across);
      float bed=pos.y/1.7+1.6*ahNoise(p*.037+11.)+.5*ahNoise(p*.21+3.)+.22*grit,lie=fract(bed);
      float ledge=smoothstep(.0,.10,lie)*smoothstep(.62,.30,lie),broken=ahNoise(p*.16+7.3*floor(bed));
      float bare=smoothstep(.55,1.25,ahNoise(p*.031+vec2(pos.y*.045,-pos.y*.031))*.75+.022*h0*rise+1.9*steep-.12*gully+.3*(clump-.5));
      ribs=mix(ribs,smoothstep(.62,.86,.62*broken+.55*bare+.22*(grit-.5))*(.22+.78*ledge),across);
      // Under each ledge a line of shade, and tufts of dry grass everywhere.
      hill*=1.-across*(.20*smoothstep(.12,.0,lie)*smoothstep(.45,.75,broken)*rise-.26*(grit-.5)-.20*(clump-.5));
      stony*=mix(1.,.80+.4*grit,across);
    }
    // The bushes of Mounichia are planted (port-agora.js), so only a faint
    // broken tint of them is drawn there.
    float port=1.-smoothstep(430.,560.,length(p-vec2(-6222.,3424.)));
    float tuft=ahNoise(p*.41)*.5+ahNoise(p*.13)*.3+ahNoise(p*1.3)*.2;
    speck=mix(speck,.42*smoothstep(.34,.70,tuft),port);
    hill=mix(hill,vec3(.062,.082,.038)*(.75+.6*ahNoise(p*.11)),.84*speck*(.35+.65*rise));
    hill=mix(hill,vec3(.37,.335,.28)*stony,mix(.68,.68*smoothstep(.40,.72,tuft),port)*ribs*rise*(1.-.7*speck));
    // Pine and maquis on the lower slopes of Aigaleos and Parnes, where the
    // charcoal burners of Acharnai worked (Aristophanes, Acharnians 211-346).
    // Hymettos had less wood and more thyme for its bees (Plato, Kritias 111c;
    // Pausanias 1.32.1). Conjectural: where each stand begins and ends.
    float parnes=smoothstep(-4500.,-9000.,p.y),hymettos=smoothstep(3200.,5200.,p.x)*smoothstep(-3500.,-500.,p.y);
    float belt=smoothstep(34.,95.,pos.y)*(1.-smoothstep(330.+260.*parnes,560.+420.*parnes,pos.y))*smoothstep(2100.,3000.,length(p));
    float stand=ahNoise(p*.0024+5.)*.62+ahNoise(p*.0081+31.)*.38+.16*gully+.17*parnes-.12*hymettos;
    float pine=belt*smoothstep(.36,.58,stand)*smoothstep(.004,.03,steep);
    vec3 needles=mix(vec3(.040,.070,.026),vec3(.070,.104,.038),ahNoise(p*.036+9.));
    needles*=.80+.40*mix(ahNoise(p*.15),.5,smoothstep(2.5,7.,px));
    hill=mix(hill,vec3(.120,.138,.062),.55*belt*rise*(1.-pine));
    hill=mix(hill,needles,.90*pine);
    land=mix(land,hill*(1.-.34*gully*rise),ahFar);
    slopeDetail+=-grade*rise*ahFar*1.15;
    matRelief*=1.-ahFar;
  }
`;
