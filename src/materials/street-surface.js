// Stone streets, their joints and yards, and the earth roads. They use the
// scans and the pattern of the open ground, so a road and the soil beside it
// are one material and meet without a line.
// Ruts at the gauge of an ox cart, dust along walls and polished middles are
// ordinary wear. Their pattern is conjectural.
import {greenTexture,greenVerge,seasonUniform,CELL,COLS,ROWS,LEFT,TOP} from '../world/green-ground.js';
import {MeshStandardMaterial,Vector3} from 'three';
import {hillFunctions} from '../world/hill-relief.js';
import {groundLayerFunctions} from './ground-layers.js';
import {wayFunctions} from './way-relief.js';
import {approachTexture,originX,originZ,planSpan} from '../city/house-approaches.js';
import {HALF_TRACK} from '../city/cart-routes.js';
import {WEATHER_UNIFORMS as weather} from '../core/weather_system.js';
import {roleOf} from '../core/roles.js';
import {finishOf} from './finish.js';
import {declareFinish} from './finish.js';

export function streetMode(mesh,source){
  const {kind,variant}=finishOf(source,mesh);
  // Gravel laid round a public building is the soil of the square.
  if(kind==='earth'&&variant==='gravel')return 'SQUARES';
  if(variant==='streetStone'){
    const {look}=roleOf(mesh);
    return look==='bed'||look==='squares'?look.toUpperCase():'STONE';
  }
  if(variant!=='track'||source.transparent)return null;
  const a=mesh.geometry.attributes;
  if(!a.cartOffset||!a.uv)return null;
  return 'ROAD'+(a.bedrock?'_ROCK':'')+(a.marbleFines?'_FINES':'');
}

const head=/* glsl */`
  vec3 pos=cameraPosition-arRoot-vViewPosition*mat3(viewMatrix);
  vec2 plan=pos.xz,p=plan,lean,other;
  float level=1.;vec2 upright=vec2(0.);
  #if defined(STONE)||defined(SQUARES)
    // The front of a step takes its grain from the upright, not from above.
    vec3 face=normalize(cross(dFdx(pos),dFdy(pos)));
    if(abs(face.y)<.55){level=0.;upright=vec2(1.,step(abs(face.z),abs(face.x)));p=upright.y>.5?pos.zy:pos.xy;}
  #endif
  vec2 dx=dFdx(p),dy=dFdy(p);
  float range=length(vViewPosition);
  vec4 k=gdPatches(plan);
  float pick=gdChoice(plan,k);
  vec2 chart=texture2D(arPlan,(plan-arBounds.xy)/arBounds.z).rg;
  float wall=chart.r,rough=.9,fine=ahNoise(p*3.1+5.),shade=1.;
  vec4 top;
`;
const grit=/* glsl */`
  vec4 gritty(vec2 p,float pick,vec2 dx,vec2 dy,out vec2 lean){
    vec4 g=gdTake(1.,p,2.1,2.24,pick+3.7,dx,dy,lean);
    float v=dot(g.rgb,vec3(.3,.6,.1));
    g.rgb=mix(g.rgb*vec3(2.35,2.3,2.2)+vec3(.045,.032,.019),v*vec3(3.7,3.4,2.95)+vec3(.075,.062,.046),.28);
    return g;
  }
`;
const stone=/* glsl */`
  float wear=vSurf.x,crown=vSurf.y;
  // A hewn step hands over other things: how far along its block a point lies
  // (0 to 1) and, from 3 downwards, how many metres below the tread. Its front was
  // once taken for the rubbed flank of a cobble and drawn out into brown smears.
  bool hewn=crown>1.5;float drop=0.,seam=0.,arris=0.;
  if(hewn){
    drop=max(0.,3.-crown);
    float det=dx.x*dy.y-dx.y*dy.x;det=abs(det)<1e-14?1e-14:det;
    vec2 a=vec2(dFdx(wear),dFdy(wear));
    vec2 on=vec2(a.x*dy.y-a.y*dx.y,a.y*dx.x-a.x*dy.x)/det;
    float edge=min(wear,1.-wear)/max(length(on),.05),px=max(length(dx),length(dy));
    seam=(1.-smoothstep(.003,.007+px,edge+.004*(fine-.5)))*min(1.,.011/(.004+px));
    // The nose is rounded and paler where feet strike it, most in the middle of a block.
    arris=(1.-smoothstep(.004,.030+.018*fine,drop))*smoothstep(0.,.0015,drop+level*0.);
    // Dirt gathers in the angle where the front stands on the tread below.
    crown=1.-.62*smoothstep(.135,.178,drop+.02*(fine-.5))*(1.-level)-.75*seam;
    wear=level>.5?.62:.05;
  }
  // The rounded side of a stone is steep. Seen along the street it would draw the
  // grain out into bristles, like dry grass in every joint. It is rubbed smooth instead.
  float flank=hewn?0.:1.-smoothstep(.72,.98,crown);
  vec2 sx=dx*(1.+9.*flank),sy=dy*(1.+9.*flank);
  vec4 lime=gdTake(2.,p,1.5,.4,pick,sx,sy,lean);
  // Every block keeps the tone it was given when it was laid.
  vec3 own=vColor.rgb/vec3(.41,.352,.272);
  own=mix(own,vec3(1.),1.-smoothstep(0.,.7,crown));
  vec3 rock=lime.rgb*mix(vec3(.80,.78,.77),vec3(1.,.96,.90),k.w)*own;
  // Soles and wheels rub the middle of the street smooth and a shade darker.
  float rubbed=wear*smoothstep(.45,1.,crown)*smoothstep(.2,.7,.55*fine+.45*lime.a+.25*wear);
  rock=mix(rock,vec3(dot(rock,vec3(.33)))*vec3(1.04,.99,.92),.35*rubbed)*(1.-.13*rubbed);
  rough=.90-.40*rubbed;
  if(hewn&&level<.5){
    // Struck with a point: short slanting strokes, not deeper than the grain.
    float stroke=ahNoise(vec2(p.x*46.+p.y*30.,p.y*17.))*(1.-smoothstep(5.,14.,range));
    rock*=(.93+.16*stroke)*(1.+.20*arris);
  }
  lean*=1.15*(1.-.62*rubbed)*(1.-.75*flank);
  // Earth packs the joints. Dust drifts to the kerbs and the foot of walls.
  vec4 soil=gdSoil(p,k,pick,.35,sx,sy,other);
  float joint=1.-smoothstep(.16,.52,crown+.55*(lime.a-soil.a)*(1.-flank)+.14*(fine-.5));
  float film=clamp((.62*smoothstep(.45,.75,k.z*.55+k.y*.45)+.5*smoothstep(.04,.4,wall))*(1.-.85*wear),0.,.85);
  float laid=smoothstep(.35,.75,film+.45*(soil.a-lime.a)+.1);
  float earth=max(joint,.72*laid);
  shade=1.-.42*joint*(1.-laid);
  top=vec4(mix(rock,soil.rgb,earth),mix(lime.a,soil.a,earth));
  lean=mix(lean,other,earth);rough=mix(rough,.95,earth);
  top.rgb*=mix(1.,gdBreak(p,k,range,dx,dy),.55);
`;
const floor=/* glsl */`
  float feet=.40+.5*smoothstep(.36,.6,k.y*.6+k.z*.4)-.55*smoothstep(.05,.4,wall);
  float bend=ahNoise(plan*.13+71.),lay=ahNoise(plan*.21+vec2(3.,57.)),spot=ahNoise(plan*.62+vec2(17.,5.));
  if(range<10.&&level>.5){
    vec3 eye=vViewPosition*mat3(viewMatrix);
    // A blurred height: with the sharp one neighbouring pixels jump apart.
    vec2 E=eye.xz/max(eye.y,.34*range)*(1.-smoothstep(6.,10.,range))*.018;
    p=plan+E*(gdTake(5.,p,2.3,1.17,pick+2.6,7.*dx,7.*dy,other).a-.39);
  }
  top=gdSoil(p,k,pick,clamp(feet,0.,1.),dx,dy,lean);
  float loose=clamp(.70*smoothstep(.05,.4,wall+.25*(k.z-.5))+.62*smoothstep(.56,.68,k.y+.3*(k.z-.5)),0.,1.);
  if(loose>.01){vec4 g=gritty(p,pick,dx,dy,other);float grey=dot(g.rgb,vec3(.33));g.rgb=mix(g.rgb,vec3(grey)*vec3(1.30,.99,.68),.68);
    float w=gdOver(loose,g.a,top.a);top=mix(top,g,w);lean=mix(lean,other,w);}
  top.rgb*=gdLoads(plan,k,bend,lay);
  float dust=smoothstep(.34,.66,k.z*.45+spot*.55)*(1.-.6*wall);
  top.rgb=mix(top.rgb,vec3(.520,.435,.325)*(.86+.28*top.a),dust*(.58-.40*smoothstep(.35,.75,top.a)));
  lean+=gdHumps(plan,range);
  float blown=smoothstep(.40,.72,wall+.24*(k.z-.5)+.10*(fine-.5));
  top.rgb=mix(top.rgb,vec3(.485,.400,.292)*(.82+.36*top.a),.66*blown*(1.-smoothstep(.52,.82,top.a)));lean*=1.-.4*blown;
  float verge=clamp(smoothstep(.04,.30,wall+.12*(k.z-.5))*(1.-.5*feet),0.,1.);
  ${greenVerge}
  if(range<18.&&level>.5){
    float px=max(length(dx),length(dy))*.7,foot,fall=1.-smoothstep(11.,18.,range),few=smoothstep(.42,.72,k.y*.5+k.z*.5),leaf=.7*smoothstep(.30,.7,gvLush.x);
    vec4 bit=gdLitter(p,.29,vec4(.10+.40*few,.13+.42*few,.18+.45*few,.18+.45*few),px,foot);
    top.rgb=mix(top.rgb*(1.-.30*foot*fall),bit.rgb,bit.a*fall);
    bit=gdLitter(p+7.,.71,vec4(.10,.10+leaf,.16+leaf,.16+leaf),px,foot);
    top.rgb=mix(top.rgb*(1.-.35*foot*fall),bit.rgb,bit.a*fall);
  }
  top.rgb*=gdBreak(p,k,range,dx,dy);
`;
const bed=/* glsl */`
  top=gdSoil(p,k,pick,.3,dx,dy,lean);
  top.rgb*=gdBreak(p,k,range,dx,dy)*.62;
  // Far off no single stone is drawn. The bed takes their colour.
  float away=smoothstep(52.,82.,range);
  top.rgb=mix(top.rgb,vec3(.335,.285,.222)*(.80+.40*k.w),away);
`;
const road=/* glsl */`
  // How the ribbon runs: metres across it, along it, and in from its edge.
  float det=dx.x*dy.y-dx.y*dy.x;det=abs(det)<1e-14?1e-14:det;
  vec4 run=vec4(dFdx(vSurf.y),dFdy(vSurf.y),dFdx(vRoad.y),dFdy(vRoad.y));
  vec2 side=vec2(run.x*dy.y-run.y*dx.y,run.y*dx.x-run.x*dy.x)/det;
  vec2 on=vec2(run.z*dy.y-run.w*dx.y,run.w*dx.x-run.z*dy.x)/det;
  vec2 span=vec2(dFdx(vSurf.x),dFdy(vSurf.x));
  span=vec2(span.x*dy.y-span.y*dx.y,span.y*dx.x-span.x*dy.x)/det;
  float across=abs(vSurf.x*2.-1.),half_=.44/max(length(span),1e-4),brink=(.44-abs(vSurf.x-.5))/max(length(span),1e-4);
  bool cart=abs(vSurf.y)<11.&&length(side)>.3;
  float edge=across+.34*(k.z-.5)+.18*(fine-.5);
  // Slow, middle and near drifts that decide what lies where.
  float bend=ahNoise(plan*.13+71.),lay=ahNoise(plan*.21+vec2(3.,57.)),spot=ahNoise(plan*.62+vec2(17.,5.));
  WayForm w;
  w.side=cart?side:vec2(0.);w.pick=pick+2.6;
  float wander=.07*(k.z-.5)+.34*(bend-.5)+.025*(fine-.5);
  w.at=cart?vSurf.y+wander:9.;
  // The deep pair is where the carts go now. Older ones are half filled.
  w.open=cart?.05+.95*smoothstep(.34,.60,.46*k.y+.34*spot+.20*k.z):0.;
  w.old=cart?smoothstep(.40,.66,bend*.6+k.z*.4)*(1.-smoothstep(.72,.9,across)):0.;
  // Water stands where it is drawn and spilt. Elsewhere a hollow is rare.
  float spilt=texture2D(arGreen,greenAt(plan)).g;
  w.hollow=smoothstep(0.,.16,lay*.34+spot*.66-mix(.775,.665,smoothstep(.15,.6,spilt)))*(1.-smoothstep(.70,.95,across));
  float broad=half_>2.1&&length(on)>.3?1.:0.;
  // Loose earth at the sides has stones of its own, so the packed grain fades.
  w.hard=1.-.8*smoothstep(.62,1.05,edge);
  w.lod=log2(max(length(dx),length(dy))*1024./2.3+1e-6)-.6;
  float near=1.-smoothstep(9.,14.,range),lift=0.,sunlit=1.;
  vec2 off=vec2(0.);
  vec3 toEye=vViewPosition*mat3(viewMatrix),lie=normalize(cross(dFdy(pos),dFdx(pos)));lie*=sign(lie.y);
  vec2 rise=-lie.xz/max(lie.y,.3);
  if(near>0.){
    vec2 E=toEye.xz/max(toEye.y-dot(rise,toEye.xz),.12*length(toEye))*near;
    float jig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    // Down to the ruts and stones, then once more for the grain.
    float a=.060,b=a,form=0.;
    for(int i=0;i<9;i++){
      b=.060-.148*(float(i)+1.)/9.;form=wyForm(w,E*b);
      if(form>=b)break;a=b;
    }
    for(int i=0;i<3;i++){float m=.5*(a+b);form=wyForm(w,E*m);if(form>=m)b=m;else a=m;}
    form=wyForm(w,E*b);
    // The grain stands 12 mm at most above it. Between two steps the ray is
    // cut with the line that joins their heights, so no steps show.
    float c=form+.014,over=c-form-wyGrain(w,plan+E*c);
    for(int i=0;i<6;i++){
      float n=c-.0042,left=n-wyForm(w,E*n)-wyGrain(w,plan+E*n);
      if(left<=0.){c=mix(c,n,clamp(over/max(over-left,1e-5),0.,1.));break;}
      c=n;over=left;
    }
    lift=c;off=E*c;
    #if NUM_DIR_LIGHTS>0
    vec3 sun=directionalLights[0].direction*mat3(viewMatrix);
    float climb=sun.y-dot(rise,sun.xz);
    if(climb>.02){
      vec2 S=sun.xz/max(climb,.13);float dark=0.;
      for(int i=0;i<6;i++){
        float t=.0035*pow(1.85,float(i))*(.85+.3*jig);
        float h=wyForm(w,off+S*t);if(i<4)h+=wyGrain(w,plan+off+S*t);
        dark=max(dark,(h-lift-t)/(.0022+.16*t));
      }
      sunlit=1.-.82*near*clamp(dark,0.,1.);
    }
    #endif
  }
  p=plan+off;
  float c0=w.at+dot(w.side,off);
  float d1=abs(abs(c0)-${HALF_TRACK.toFixed(2)}),d2=abs(abs(c0+4.35)-${HALF_TRACK.toFixed(2)});
  float rut=(1.-smoothstep(.03,.15,d1))*w.open,past=(1.-smoothstep(.03,.16,d2))*w.old;
  float lip=smoothstep(.10,.18,d1)*(1.-smoothstep(.20,.42,d1))*w.open;
  // Between and beside the wheels feet and hooves keep it hard. The gravel is
  // thrown to the sides and raked back there.
  float feet=clamp((1.-smoothstep(.40,1.0,edge))*1.1+rut,.25,1.);
  top=gdSoil(p,k,pick,feet,dx,dy,lean);
  // Menders' loads: fresh gravel in a deep place, paler and coarser.
  float mend=smoothstep(.60,.66,ahNoise(vec2(vRoad.y*.115+.3*(k.z-.5),vRoad.x*.30+40.))+.16*(k.z-.5)+.10*(fine-.5))*broad;
  float loose=clamp(.72*smoothstep(.42,.80,edge)*smoothstep(.30,.58,k.y*.5+k.z*.5)+.62*mend+.60*lip*smoothstep(.3,.6,spot)+.22*smoothstep(.55,.75,spot),0.,1.)*(1.-.85*rut);
  if(loose>.01){vec4 g=gritty(p,pick,dx,dy,other);float o=gdOver(loose,g.a,top.a);
    float grey=dot(g.rgb,vec3(.33));
    g.rgb=mix(mix(g.rgb,vec3(grey)*vec3(1.30,.99,.68),.68),mix(g.rgb,vec3(grey)*vec3(1.22,1.,.74),.75)*1.08,mend);
    top=mix(top,g,o);lean=mix(lean,other*1.15,o);}
  #ifdef ROAD_ROCK
    // The road through Koile is cut in the rock.
    float cut=smoothstep(.30,.80,vExtra.x+.5*(k.z-.5)+.25*(fine-.5))*smoothstep(.015,.28,vExtra.x);
    if(cut>.01){vec4 lime=gdTake(2.,p,3.1,.7,pick+1.3,dx,dy,other);
      lime.rgb*=mix(vec3(.82,.79,.74),vec3(1.,.95,.86),k.w)*(1.-.35*vExtra.y);
      float o=gdOver(cut,lime.a+.15-.4*rut,top.a);top=mix(top,lime,o);lean=mix(lean,other*1.3,o);rough=mix(rough,.78,o);}
  #endif
  // Beds of ochre, grey marl and pinkish clay, brought by different loads.
  top.rgb*=gdLoads(plan,k,bend,lay);
  // Dust lies white on the crown between the wheels, and fills between stones.
  float crown=(1.-smoothstep(.18,.60,edge))*(1.-rut)*(1.-.8*past);
  float dust=clamp(crown*smoothstep(.30,.62,k.z*.45+spot*.55)+.55*lip,0.,1.);
  top.rgb=mix(top.rgb,vec3(.520,.435,.325)*(.84+.32*top.a),dust*(.62-.42*smoothstep(.35,.75,top.a)));
  // Feet polish the middle. What they kick aside lies darker at the margins.
  float aside=smoothstep(.44,.84,edge+.24*(k.z-.5))*(1.-rut);
  top.rgb*=1.-.17*aside;lean*=1.-.35*crown;
  // Fine dust blows against a wall or a step and buries the smaller stones.
  float blown=smoothstep(.40,.72,wall+.24*(k.z-.5)+.10*(fine-.5));
  top.rgb=mix(top.rgb,vec3(.485,.400,.292)*(.82+.36*top.a),.66*blown*(1.-smoothstep(.52,.82,top.a)));lean*=1.-.4*blown;
  // Wheels grind the bed fine and dark, and the floor of a rut stays damp.
  float ground=max(rut,.6*past);
  top.rgb=mix(top.rgb,mix(vec3(dot(top.rgb,vec3(.33))),top.rgb,.6)*vec3(.80,.70,.58),.80*ground);
  // Rain stood here. The silt dried pale and split; the middle is still dark.
  float pool=w.hollow;
  if(pool>.02){
    vec3 silt=mix(vec3(.455,.365,.262),vec3(.300,.225,.150),smoothstep(.40,.95,pool+.4*(fine-.5)))*(.80+.40*top.a);
    float cracks=0.;
    if(range<18.){
      vec2 g=p*7.5+.5*vec2(spot,lay),i0=floor(g),f0=g-i0;float m1=9.,m2=9.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+vec2(ahHash(i0+o),ahHash(i0+o+31.7))-f0;float q=dot(r,r);if(q<m1){m2=m1;m1=q;}else m2=min(m2,q);}
      cracks=(1.-smoothstep(.0,.075+6.*length(dx),sqrt(m2)-sqrt(m1)))*(1.-smoothstep(9.,18.,range));
    }
    float o=smoothstep(.12,.75,pool+.55*(.5-top.a)+.25*(fine-.5));
    top.rgb=mix(top.rgb,silt*(1.-.55*cracks),.88*o);lean*=1.-.75*o;
  }
  #ifdef ROAD_FINES
    // Chips and dust from the marble yards, trodden into the street.
    float powder=smoothstep(.15,.75,vExtra.z+.5*(k.z-.5)+.2*(fine-.5))*smoothstep(.005,.18,vExtra.z);
    top.rgb=mix(top.rgb,vec3(.58,.545,.48)*(.55+.75*top.a),.72*powder);
  #endif
  top.rgb*=gdBreak(p,k,range,dx,dy);
  // Wheels and feet leave nothing alive but a hand's breadth in the lee of the
  // kerb, and there only in clumps. grass-ground.js sets its tufts in the same strip.
  float clump=smoothstep(.40,.62,ahNoise(plan*.83+vec2(9.,41.))*.62+fine*.38);
  float verge=.72*(1.-smoothstep(.02,.34,brink+.26*(k.z-.5)+.20*(fine-.5)));
  verge=clamp(max(verge,.30*smoothstep(.05,.3,wall))*mix(clump,1.35,smoothstep(0.,-.25,brink)),0.,1.);
  // No turf where a paved street or a footpath comes in.
  verge*=1.-smoothstep(.04,.30,chart.g);
  ${greenVerge}
  // Straw from the carts, leaves from the planes, sherds, droppings.
  if(range<20.){
    float px=max(length(dx),length(dy))*.7,foot,fall=1.-smoothstep(12.,20.,range),few=smoothstep(.40,.70,k.y*.4+k.z*.6),leaf=.75*smoothstep(.30,.7,gvLush.x);
    vec4 bit=gdLitter(p,.29,vec4(.09+.42*few,.12+.44*few,.17+.47*few,.17+.47*few),px,foot);
    top.rgb=mix(top.rgb*(1.-.30*foot*fall),bit.rgb,bit.a*fall);
    bit=gdLitter(p+7.,.71,vec4(.12,.12+leaf,.18+leaf,.18+leaf+(cart?.10*smoothstep(1.6,.4,abs(c0)):0.)),px,foot);
    top.rgb=mix(top.rgb*(1.-.35*foot*fall),bit.rgb,bit.a*fall);
  }
  // Water spilt round wells and fountain houses.
  float wet=smoothstep(.42,.85,gvLush.y+.35*(k.z-.5));
  top.rgb*=mix(vec3(1.),vec3(.70,.63,.54),wet);
  // The slopes of the ruts, near and far.
  float h0=wyForm(w,off+w.side*.02),h1=wyForm(w,off-w.side*.02);
  vec2 fallen=-(h0-h1)/.04*w.side;
  lean+=fallen*1.1+gdHumps(plan,range);
  shade=1.-.16*rut-.08*past+.05*lip;
  waySun=sunlit;
  // The gravel was not laid to a line. It frays out over the soil beside it, in
  // tongues of an arm's length with loose crumbs along them. The sides of the
  // ribbon go down into the ground there, so the ground itself shows between.
  float fray=.46*smoothstep(.22,.80,ahNoise(plan*.55+vec2(23.,6.))*.45+ahNoise(plan*1.9+vec2(4.,31.))*.55)
    +.20*(ahNoise(plan*7.3+19.)-.45)+.10*(ahNoise(plan*23.+7.)-.5);
  if(brink<fray)discard;
`;

export function streetSurface(textures,origin,mode,source){
  const m=new MeshStandardMaterial({roughness:.9,vertexColors:mode==='STONE',
    polygonOffset:source.polygonOffset,polygonOffsetFactor:source.polygonOffsetFactor,polygonOffsetUnits:source.polygonOffsetUnits});
  const isRoad=mode.startsWith('ROAD');
  m.name='Athens · '+(isRoad?'earth road':mode==='STONE'?'street stones':'street earth');declareFinish(m,{kind:mode==='STONE'||mode==='SQUARES'?'stone':'earth'});
  const defines=isRoad?{ROAD:1}:{[mode]:1};
  if(mode.includes('_ROCK'))defines.ROAD_ROCK=1;
  if(mode.includes('_FINES'))defines.ROAD_FINES=1;
  Object.assign(m.defines,defines);
  const body=isRoad?road:{STONE:stone,BED:bed,SQUARES:floor}[mode];
  m.customProgramCacheKey=()=>'athens-street-'+mode;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{arGround:{value:textures.ground},arRelief:{value:textures.relief},arPlan:{value:approachTexture()},
      arGreen:{value:greenTexture()},arSeason:seasonUniform,arRoot:origin,arWet:weather.wetness,arBounds:{value:new Vector3(originX,originZ,planSpan)}});
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      varying vec2 vSurf;varying vec3 vExtra;
      #ifdef ROAD
        varying vec2 vRoad;
        attribute vec2 roadStation;
        attribute float cartOffset;
      #endif
      #ifdef ROAD_ROCK
        attribute vec2 bedrock;
      #endif
      #ifdef ROAD_FINES
        attribute float marbleFines;
      #endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
      vSurf=uv;vExtra=vec3(0.);
      #ifdef ROAD
        vSurf.y=cartOffset;vRoad=roadStation;
      #endif
      #ifdef ROAD_ROCK
        vExtra.xy=bedrock;
      #endif
      #ifdef ROAD_FINES
        vExtra.z=marbleFines;
      #endif`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      ${hillFunctions}
      ${groundLayerFunctions}
      ${grit}
      uniform sampler2D arPlan,arGreen;uniform vec3 arRoot,arBounds;uniform float arWet,arSeason;
      varying vec2 vSurf;varying vec3 vExtra;float waySun=1.;
      vec2 greenAt(vec2 p){return (p-vec2(${LEFT.toFixed(1)},${TOP.toFixed(1)}))/vec2(${(COLS*CELL).toFixed(1)},${(ROWS*CELL).toFixed(1)});}
      #ifdef ROAD
        varying vec2 vRoad;
        ${wayFunctions}
      #endif`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        ${head}
        ${body}
        // Walls keep the sky off the ground at their foot.
        shade*=(1.-.34*wall-.24*smoothstep(.45,1.,wall))*(.80+.40*top.a);
        diffuseColor.rgb=top.rgb*shade*(1.-.34*arWet);
        roughnessFactor=mix(rough,.42,arWet*(1.-.5*top.a));
        vec2 raised=lean*1.1*(1.-smoothstep(28.,75.,range));
        lean*=level*1.25*(1.-smoothstep(28.,75.,range))*(1.-.5*arWet);
        vec3 detail=vec3(lean.x,0.,lean.y);
        #ifdef STONE
          // On the front of a step the grain leans along the front.
          if(vSurf.y>1.5&&upright.x>.5)detail=upright.y>.5?vec3(0.,raised.y,raised.x):vec3(raised.x,raised.y,0.);
        #endif
        detail=mat3(viewMatrix)*detail;
        normal=normalize(normal+detail-normal*dot(normal,detail));
      }`)
      .replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
      // Ruts and stones throw their own short shadows.
      reflectedLight.directDiffuse*=waySun;reflectedLight.directSpecular*=waySun;`);
  };
  return m;
}
