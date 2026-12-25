// The worked plain round the city: small plots of grain, fallow, vines, olives
// and pasture. The ground shader and the distant crops read the same rule, so
// a grove stands on its own plot.
//
// Known: the great olive ground of Athens lay west of the city along the
// Kephisos (Sophocles, OC 685-706; the modern name Eleonas keeps it), and
// Attic farms were small and mixed. In 406 the Spartans at Dekeleia had long
// spoiled the plain (Thucydides 7.27; Lysias 7.6-7), so much of it lies fallow
// here. Conjectural: every plot, its shape and what grows on it.
//
// Neighbouring plots lie along the nearest road or stream, as holdings do
// where land is reached by a lane and watered from a brook. Watered gardens
// and pulses keep to the banks (Theophrastos, HP 7.5.2, on watering greens;
// HP 8.1.4, on pulses sown in summer where there is water). Fallow is turned
// over in the dry months (Xenophon, Oikonomikos 16.10-15), hence the brown.
import {ANCIENT_ROADS,THEMISTOCLEAN_WALL_RING as ring,distToPolylineWithTangent,roadTrace} from '../city/athens_master_plan.js';
import {ATTIC_RIVERS,waterDistance} from '../geo/attic-waters.js';

export const REGION=430,LONG=74,WIDE=41;
export const GRAIN=0,FALLOW=1,PASTURE=2,VINES=3,OLIVES=4,GARDEN=5;

const fract=x=>x-Math.floor(x);
// Hoskins' hash without sine: the same figure here and on every card.
export function plotHash(x,y){
  let a=fract(x*.1031),b=fract(y*.1031),c=a;
  const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);
  a+=d;b+=d;c+=d;
  return fract((a+b)*c);
}
const step=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/** 0 east of the town, 1 on the river land in the west. */
const west=i=>step(-1.5,-5.5,i);

// Farm tracks wind between one neighbourhood and the next.
const winding=(x,z)=>[x+64*Math.sin(z*.0058)+26*Math.sin(z*.0147+1),z+64*Math.sin(x*.0053+2)+26*Math.sin(x*.0131)];
export const regionAt=(x,z)=>winding(x,z).map(c=>Math.floor(c/REGION));

// Which way the plots of a neighbourhood lie, for SPAN by SPAN of them round
// the town. Ten is added where a stream runs through or close by.
const SPAN=14,HALF=SPAN/2;
const streams=Object.values(ATTIC_RIVERS);
let table=null;
function lay(){
  const roads=ANCIENT_ROADS.map(r=>roadTrace(r)),out=new Float32Array(SPAN*SPAN);
  for(let j=0;j<SPAN;j++)for(let i=0;i<SPAN;i++){
    const X=(i-HALF+.5)*REGION,Z=(j-HALF+.5)*REGION;let x=X,z=Z;
    for(let n=0;n<8;n++){const [a,b]=winding(x,z);x+=.7*(X-a);z+=.7*(Z-b)}
    let best={dist:950},wet=1e9;
    for(const line of roads){const d=distToPolylineWithTangent(x,z,line);if(d.dist<best.dist)best=d}
    for(const {pts} of streams){const d=distToPolylineWithTangent(x,z,pts);wet=Math.min(wet,d.dist);if(d.dist*1.2<best.dist)best={...d,dist:d.dist*1.2}}
    let lean=best.tx===undefined?plotHash(i-HALF+11,j-HALF+29)*Math.PI:Math.atan2(-best.tz,best.tx);
    // Some holdings run back from the road, others lie along it.
    if(plotHash(i-HALF+41,j-HALF+3)<.45)lean+=Math.PI/2;
    out[j*SPAN+i]=((lean%Math.PI)+Math.PI)%Math.PI+(wet<REGION*.71+150?10:0);
  }
  return out;
}
export const plainTable=()=>table??=lay();
const lieOf=(i,j)=>{
  const a=i+HALF,b=j+HALF;
  return a<0||b<0||a>=SPAN||b>=SPAN?plotHash(i+11,j+29)*Math.PI:plainTable()[b*SPAN+a];
};
const leanOf=(i,j)=>lieOf(i,j)%10;

const middle=(u,v)=>[(u+.5-.5*(((v%2)+2)%2))*LONG,(v+.5)*WIDE];
const watered=(i,j,u,v)=>{
  if(lieOf(i,j)<10)return false;
  const lean=leanOf(i,j),c=Math.cos(lean),s=Math.sin(lean),[a,b]=middle(u,v);
  return waterDistance(c*a+s*b,-s*a+c*b)<118;
};
export function cropAt(i,j,u,v){
  const k=plotHash(u+i*17+301,v+j*17+517),r=plotHash(i+71,j+93),w=west(i);
  if(k>.965||k>.26&&watered(i,j,u,v))return GARDEN;
  // Whole neighbourhoods keep to one crop, with others let in.
  const olives=(r<.34+.26*w?.62:.10)+.12*w,vines=r>.74?.46:.13;
  return k<olives?OLIVES:k<olives+vines?VINES:k<olives+vines+(1-olives-vines)*.36?GRAIN:k<olives+vines+(1-olives-vines)*.66?PASTURE:FALLOW;
}
const wander=(x,z)=>[x+9*Math.sin(z*.021),z+9*Math.sin(x*.021)];

/** The plots of one region: centre, direction along the long side, crop. */
export function regionPlots(i,j){
  const lean=leanOf(i,j),c=Math.cos(lean),s=Math.sin(lean),out=[];
  // Corners of the region in plot space bound the search.
  const at=(x,z)=>[(c*x-s*z)/LONG,(s*x+c*z)/WIDE];
  const corners=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]].map(([a,b])=>at(a*REGION,b*REGION));
  const lo=[0,1].map(n=>Math.floor(Math.min(...corners.map(p=>p[n])))-3),hi=[0,1].map(n=>Math.ceil(Math.max(...corners.map(p=>p[n])))+3);
  for(let v=lo[1];v<=hi[1];v++)for(let u=lo[0];u<=hi[0];u++){
    const [a,b]=middle(u,v);
    const X=c*a+s*b,Z=-s*a+c*b;let x=X,z=Z;
    for(let n=0;n<4;n++){x=X-9*Math.sin(z*.021);z=Z-9*Math.sin(x*.021)}
    const own=regionAt(x,z);
    if(own[0]!==i||own[1]!==j)continue;
    out.push({x,z,dx:c,dz:-s,u,v,i,j,crop:cropAt(i,j,u,v),tone:plotHash(u+i*5+9,v+j*3+77)});
  }
  return out;
}
/** Which crop the ground shows at a point. */
export function cropUnder(x,z){
  const [i,j]=regionAt(x,z),lean=leanOf(i,j),c=Math.cos(lean),s=Math.sin(lean);
  const [X,Z]=wander(x,z),b=(s*X+c*Z)/WIDE,v=Math.floor(b),a=(c*X-s*Z)/LONG+.5*(((v%2)+2)%2);
  return cropAt(i,j,Math.floor(a),v);
}

const f=v=>v.toFixed(2);
// How far the city wall lies from a middle point, in every direction, for the
// ground shader. The town was once a circle there, and when the wall moved west
// (D34) country plots were painted between the houses and the wall. Every bend of
// the ring is seen from this point; test/inner-fields.test.mjs checks it.
const SPOKES=256;
export const townMiddle=[0,200];
let spokes=null;
export function townTable(){
  if(spokes)return spokes;
  spokes=new Float32Array(SPOKES);const [x,z]=townMiddle;
  for(let k=0;k<SPOKES;k++){
    const c=Math.cos(k/SPOKES*2*Math.PI),s=Math.sin(k/SPOKES*2*Math.PI);let far=1e9;
    ring.forEach(([a,b],i)=>{const [u,v]=ring[(i+1)%ring.length],e=u-a,g=v-b,det=c*g-s*e;if(!det)return;
      const t=((a-x)*g-(b-z)*e)/det,q=((a-x)*s-(b-z)*c)/det;if(t>0&&q>=-1e-9&&q<=1+1e-9)far=Math.min(far,t)});
    spokes[k]=1/far;
  }
  return spokes;
}
/** 1 inside the city wall, 0 some paces outside it: the same rule as plTown in the shader. */
export function townAt(x,z){
  const t=townTable(),u=x-townMiddle[0],v=z-townMiddle[1],a=(Math.atan2(v,u)/(2*Math.PI)+1)%1*SPOKES,i=Math.floor(a);
  return 1-step(4,16,Math.hypot(u,v)-1/(t[i%SPOKES]+(t[(i+1)%SPOKES]-t[i%SPOKES])*(a-i)));
}
// Squared distance to the streams, given up beyond 170 m.
const REACH=170;
function brook(pts){
  if(!pts.some(([x,z])=>Math.hypot(x,z)<HALF*REGION*1.5))return '';
  const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  const box=`if(p.x>${f(Math.min(...xs)-REACH)}&&p.x<${f(Math.max(...xs)+REACH)}&&p.y>${f(Math.min(...zs)-REACH)}&&p.y<${f(Math.max(...zs)+REACH)}){`;
  if(pts.length>4){const m=pts.length>>1;return box+brook(pts.slice(0,m+1))+brook(pts.slice(m))+'}\n'}
  return box+pts.slice(1).map(([x,z],k)=>`d=min(d,arReach2(p,vec2(${f(pts[k][0])},${f(pts[k][1])}),vec2(${f(x)},${f(z)})));`).join('')+'}\n';
}
export const plainUniforms=()=>({plLie:{value:plainTable()},plRing:{value:townTable()}});
export const plainFunctions=/* glsl */`
  uniform float plLie[${SPAN*SPAN}];
  uniform vec4 plRing[${SPOKES/4}];
  float plSpoke(int i){i&=${SPOKES-1};return plRing[i>>2][i&3];}
  float plTown(vec2 p){
    p-=vec2(${f(townMiddle[0])},${f(townMiddle[1])});float d=length(p);
    if(d>1500.)return 0.;
    float a=fract(atan(p.y,p.x)/6.2831853+1.)*${f(SPOKES)};int i=int(a);
    return 1.-smoothstep(4.,16.,d-1./mix(plSpoke(i),plSpoke(i+1),fract(a)));
  }
  float plHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float plWater(vec2 p){
    float d=${f(REACH*REACH)};
    ${streams.map(s=>brook(s.pts)).join('')}
    return sqrt(d);
  }`;
// Needs p, pos, n, land, town, tread, gtTurf, slopeDetail and arReach2 in
// scope. Sets plWorked, how much of the ground is farmland. The colours are
// flat within a plot: noise laid over them turned to camouflage from the air.
export const plainFields=/* glsl */`
  float plWorked=0.;
  {
    float slope=1.-n.y,range=length(vViewPosition);
    plWorked=(1.-town)*(1.-tread)*smoothstep(1.2,4.,pos.y)*(1.-smoothstep(150.,230.,pos.y))*(1.-smoothstep(6600.,8600.,length(p)))*(1.-smoothstep(.016,.055,slope));
    // The streets of Piraeus are not ploughed.
    plWorked*=smoothstep(1300.,1900.,length(p-vec2(-6222.,3424.)));
    // Nobody ploughed the grove and the drill ground of Apollo Lykeios.
    plWorked*=smoothstep(.82,1.12,length((p-vec2(1535.,-296.))/vec2(215.,165.)));
    if(plWorked>.01){
      vec2 wind=p+64.*sin(p.yx*vec2(.0058,.0053)+vec2(0.,2.))+26.*sin(p.yx*vec2(.0147,.0131)+vec2(1.,0.));
      vec2 region=floor(wind/${f(REGION)}),edge=fract(wind/${f(REGION)})*${f(REGION)};
      ivec2 cell=ivec2(region)+${HALF};
      float lie=all(greaterThanEqual(cell,ivec2(0)))&&all(lessThan(cell,ivec2(${SPAN})))?plLie[cell.y*${SPAN}+cell.x]:plHash(region+vec2(11.,29.))*3.14159;
      float brook=step(10.,lie),lean=lie-10.*brook,own=plHash(region+vec2(71.,93.)),w=smoothstep(1.5,5.5,-region.x);
      mat2 lay=mat2(cos(lean),sin(lean),-sin(lean),cos(lean));
      vec2 m=lay*(p+9.*sin(p.yx*.021)),size=vec2(${f(LONG)},${f(WIDE)});
      vec2 q=m/size;float odd=.5*mod(floor(q.y),2.);q.x+=odd;
      vec2 id=floor(q),inside=fract(q)*size,f=min(inside,size-inside);
      float k=plHash(id+region*17.+vec2(301.,517.)),tone=plHash(id+region*vec2(5.,3.)+vec2(9.,77.));
      float olives=(own<.34+.26*w?.62:.10)+.12*w,vines=own>.74?.46:.13,rest=1.-olives-vines;
      float px=max(length(dFdx(p)),length(dFdy(p)))+1e-3,far=smoothstep(60.,240.,range);
      // Seen aslant, crowns and rows hide the soil between them.
      float down=clamp((cameraPosition.y-pos.y-arRoot.y)/max(range,1.),0.,1.),hide=1.-smoothstep(.03,.45,down);
      float bank=${f(REACH)},wet=0.;
      if(brook>.5){
        bank=plWater(p);
        if(bank<166.)wet=1.-step(118.,plWater((id+.5-vec2(odd,0.))*size*lay));
      }
      vec3 crop;float furrow=0.;
      // Strips a dozen metres wide, as one team ploughs or reaps in a day.
      float strip=mix(plHash(vec2(floor(inside.y/13.67),id.x*7.+id.y*3.)),.5,smoothstep(3.,9.,px));
      if(k>.965||wet*step(.26,k)>.5){
        // Beds of greens and pulses, each with its own colour.
        float bed=plHash(vec2(floor(inside.x/9.25)+id.x*8.,floor(inside.y/13.67)+id.y*3.));
        bed=mix(bed,.5,smoothstep(3.,8.,px));
        crop=mix(vec3(.066,.122,.036),vec3(.150,.186,.052),bed);
        float row=smoothstep(.25,.45,abs(fract(inside.x/1.85)-.5));
        crop=mix(crop,vec3(.115,.080,.048),.45*row*(1.-smoothstep(.5,1.3,px)));
      }else if(k<olives){
        crop=mix(vec3(.150,.166,.062),vec3(.235,.190,.088),.2+.6*tone);
        // The trees themselves stand in far-plain.js, from 930 to 2500 m round the town. The
        // ground carries only the worn earth and thin shade under them, in uneven spots; a
        // painted crown without its tree is a dark coin on the grass. Beyond the last tree
        // the spots stand for the crowns.
        vec2 tree=floor(inside/9.),sway=vec2(plHash(tree+id*13.),plHash(tree+id*7.+31.));
        float stand=length(p-vec2(-100.,-160.)),spread=mix(1.5,2.9,sway.x)*step(.16,fract(7.*sway.x+3.*sway.y));
        vec2 c=(fract(inside/9.)-.5)*9.+2.4*(sway-.5);
        float crown=1.-smoothstep(spread*.35-px,spread*1.35+px,length(c)*(1.+.35*(ahNoise(p*.9)-.5)));
        float beyond=smoothstep(2300.,2600.,stand);
        crown*=mix(.26,.62,beyond);
        crop=mix(crop,mix(vec3(.105,.112,.056),vec3(.070,.092,.042),beyond),mix(crown,mix(.34,.78,hide)*mix(.6,1.,beyond),smoothstep(2.5,7.,px))*far);
      }else if(k<olives+vines){
        crop=vec3(.200,.140,.076);
        float row=1.-smoothstep(.62-px,.74+px,abs(fract(inside.y/2.6)-.5)*2.6);
        crop=mix(crop,vec3(.098,.170,.038)*(.8+.5*tone),.94*mix(row,mix(.56,.86,hide),smoothstep(.8,2.2,px)));
      }else if(k<olives+vines+.36*rest){
        // Barley stubble, gold where it was cut last.
        crop=mix(vec3(.420,.300,.098),vec3(.330,.262,.104),tone)*(.86+.28*strip);
        furrow=.5;
      }else if(k<olives+vines+.66*rest)crop=mix(vec3(.142,.156,.056),vec3(.262,.226,.096),tone);
      else{
        crop=mix(vec3(.186,.112,.054),vec3(.232,.160,.084),tone)*(.84+.32*strip);
        furrow=1.;
      }
      crop*=.90+.20*tone;
      if(furrow>0.){
        // Furrows close by, the lands between two dead furrows farther off.
        float fine=1.-smoothstep(.22,.6,px),wide=1.-smoothstep(1.2,3.,px),turn=6.28318*inside.y;
        crop*=1.+furrow*(.16*sin(turn/.95)*fine+.15*cos(turn/4.56)*wide);
        slopeDetail+=(vec2(0.,1.)*lay)*furrow*plWorked*far*(.30*cos(turn/.95)*fine+.14*sin(turn/4.56)*wide);
      }
      // A plot smaller than a pixel would flicker, so its neighbourhood stands
      // for it, and in the end the whole plain.
      vec3 mean=mix(vec3(.218,.196,.078),vec3(.120,.138,.054),clamp(1.25*olives+.9*vines*(1.-hide),0.,1.));
      crop=mix(crop,mix(mean*(.86+.28*own),vec3(.152,.160,.062),smoothstep(110.,260.,px)),smoothstep(17.,48.,px));
      // Between two plots a hedge of brambles and wild olive, a balk of dry
      // grass, or stones picked from the soil.
      // Neither has a ruled edge: the grass eats into it here and gives way there.
      float worn=mix(.62*ahNoise(p*.19)+.38*ahNoise(p*.67),.5,smoothstep(.7,2.8,px)),verge=max(0.,mix(-.7,3.6,worn)),grown=smoothstep(0.,.6,verge);
      float bound=plHash(id+region*3.+vec2(37.,5.)),seam=1.-smoothstep(.35*verge,1.15*verge+.35+px,min(f.x,f.y));
      seam*=grown*(1.-smoothstep(20.,45.,px))/(1.+.08*px);
      crop=mix(crop,bound<.52?vec3(.052,.080,.030):bound<.80?vec3(.300,.255,.130):vec3(.330,.300,.240),(bound<.52?.86:.62)*seam);
      float track=1.-smoothstep(.3*verge,verge+.35+px,min(min(edge.x,edge.y),${f(REGION)}-max(edge.x,edge.y)));
      crop=mix(crop,vec3(.365,.290,.185),.85*grown*track*(1.-smoothstep(30.,70.,px))/(1.+.05*px));
      // Planes, willows, reeds and wet meadow in a ribbon along the stream.
      float ribbon=(1.-smoothstep(26.,54.,bank+34.*(ahNoise(p*.031)-.5)))*brook;
      float reeds=mix(ahNoise(p*.085),.5,smoothstep(5.,14.,px));
      crop=mix(crop,mix(vec3(.050,.088,.030),vec3(.118,.158,.050),smoothstep(.25,.75,reeds)),.92*ribbon);
      land=mix(land,crop,plWorked*mix(.30,.97,far)*(1.-.55*gtTurf*(1.-far)));
    }
  }`;
