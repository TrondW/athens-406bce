// How green the open ground is, in one place. The soil shader, the grass and
// the herbs all read greenness(x,z), so turf seen from the air is the turf one
// walks on.
//
// What the sources give: grass to lie on by the Ilissos in summer, under a
// plane beside a cold spring (Plato, Phaedrus 229-230); Kolonos with shaded
// glades, ivy and springs that never fail (Sophocles, OC 668-719); Kimon's
// planes in the Agora and his well-watered grove at the Academy (Plutarch,
// Kimon 13); an unmown meadow as the ideal of holy ground (Euripides, Hippolytos
// 73-81, set in Troizen). Mown lawns are not attested in antiquity.
//
// Plausible, not attested: a low natural turf of dog's-tooth grass (Cynodon
// dactylon). It grows in the hot months, keeps green where it finds moisture or
// shade, and goats and geese crop it. Every amount below is a choice for this
// scene, and the drifts are conjectural.
import {bare as lyceumBare,fromLine,lyceumFrame,lyceumLocal,lyceumPoint} from '../city/lyceum-plan.js';
import {DataTexture,RGFormat,LinearFilter,LinearMipmapLinearFilter} from 'three';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {publicWells,fountainHouses} from '../city/civic-fixtures.js';
import {gardens} from './garden-plan.js';
import {fields as wayside} from './wayside-plan.js';
import {farms} from './farmstead-plan.js';
import {plotLocal as innerLocal,plots as innerPlots} from './inner-fields-plan.js';
import {orchard as fruit} from './fruit-plan.js';
import {orchard,vineyard,pointOf} from '../data/farm-plots.js';
import {tilledSward} from './tilled-land.js';
import {heightAt,getCoreGrid} from './athens_heightfield.js';
import {treeStands} from './grove-contact.js';
import {onCrown} from '../materials/ground-layers.js';
import {anchors,cityPlan,contains,edgeDistance} from '../city/city-plan.js';
import {openGround} from '../data/open-ground.js';
import {isInsideThemistocleanWall} from '../city/athens_master_plan.js';

// The town, the Academy, Kolonos and the Lyceum, at 3.5 m a cell.
export const CELL=3.5,COLS=1000,ROWS=1200,LEFT=-1950,TOP=-2800;
const clamp=v=>Math.min(1,Math.max(0,v));
const step=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
function hash(i,j){
  let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b;
}

// Water that rises, spills or is drawn: middle, reach in metres, how green.
export const waters=[
  {name:'Klepsydra',at:[-198,-82],r:26,green:.95},
  {name:'spring of the Asklepieion',at:[-64,72],r:26,green:.95},
  {name:'Kallirrhoe',at:[505,505],r:62,green:1},
  ...[[103,-36.5],[88,-36.2],[72,-35.8],[50,-29]].map(([u,v],i)=>({name:'spring and runnel of the Lyceum',at:lyceumPoint(u,v),r:i?15:22,green:.95})),
  ...fountainHouses.map(f=>({name:'fountain house',at:[f.x,f.z],r:20,green:.85})),
  ...publicWells.map(f=>({name:'public well',at:[f.x,f.z],r:17,green:.75})),
  ...gardens.map(g=>({name:'watered garden '+g.id,at:g.at,r:Math.hypot(g.w,g.d)*.62,green:.85})),
];
// Groves and precincts that people watered, or at least did not plough.
export const precincts=[
  {name:'Academy',at:[-1600,-2290],r:[300,270],green:.92},
  {name:'Kolonos Hippios',at:[-1025,-2500],r:[230,220],green:.9},
  {name:'Lyceum',at:[1530,-300],r:[250,190],green:.92},
  {name:'Asklepieion',at:[-31,71],r:[42,28],green:.8},
  {name:'sanctuary of Dionysos',at:[104,172],r:[58,36],green:.62},
  {name:'Hephaisteion hill',at:[-465,-456],r:[72,72],green:.8},
  {name:'foot of the Areopagus',at:[-316,-150],r:[88,52],green:.5},
  {name:'north foot of the Acropolis',at:[-40,-128],r:[190,46],green:.66},
  {name:'south foot of the Acropolis',at:[-70,92],r:[150,34],green:.55},
  {name:'Olympieion',at:[579,242],r:[104,76],green:.16},
  {name:'Delphinion',at:[552,325],r:[52,44],green:.7},
  {name:'Artemis Agrotera',at:[768,436],r:[70,60],green:.85},
  // Kimon's planes shade the square and drink from its drains.
  {name:'Agora',at:[-332,-398],r:[96,128],green:.46},
  // Run-off from the paved road waters both verges among the tombs.
  {name:'tomb road by the gate',at:[-728,-832],r:[74,74],green:.62},
  {name:'tomb road farther out',at:[-846,-951],r:[96,96],green:.5},
  {name:'hill of the Nymphs',at:[-600,-170],r:[70,58],green:.5},
];
/** Metres from the water within which a bank stays green. */
export const BANK=28;

const trodden=new Set(['building','wood','pen','play','washing','dump','drying']);
let field=null,season=1;
export const seasonUniform={value:1};
/** 1 in late summer. About 1.5 once the first autumn rain has fallen. */
export function setSeason(k){season=seasonUniform.value=k;for(const f of listeners)f(k)}
export const seasonNow=()=>season;
const listeners=new Set();
export const onSeason=f=>{listeners.add(f);return ()=>listeners.delete(f)};

function lay(){
  const dry=new Float32Array(COLS*ROWS).fill(1);   // what is left of 1 after every source
  const wet=new Float32Array(COLS*ROWS);
  const stamp=(x,z,rx,rz,f)=>{
    const a=Math.max(0,Math.ceil((x-rx-LEFT)/CELL-.5)),b=Math.min(COLS-1,(x+rx-LEFT)/CELL-.5);
    const c=Math.max(0,Math.ceil((z-rz-TOP)/CELL-.5)),d=Math.min(ROWS-1,(z+rz-TOP)/CELL-.5);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
      const u=(LEFT+(i+.5)*CELL-x)/rx,v=(TOP+(j+.5)*CELL-z)/rz;f(j*COLS+i,Math.sqrt(u*u+v*v));
    }
  };
  for(const {at,r,green} of waters)stamp(...at,r,r,(k,d)=>{const g=green*(1-step(.35,1,d));dry[k]*=1-g;wet[k]=Math.max(wet[k],g)});
  for(const {at,r,green} of precincts)stamp(...at,...r,(k,d)=>{dry[k]*=1-green*(1-step(.55,1,d))});
  // Banks. A covered drain keeps only its own edge moist.
  for(const [name,s] of Object.entries(ANCIENT_STREAMS)){
    const reach=(name==='greatDrain'?9:BANK)+s.width/2;
    for(let n=1;n<s.pts.length;n++){
      const [x,z]=s.pts[n-1],[u,v]=s.pts[n],dx=u-x,dz=v-z,len=dx*dx+dz*dz;
      const mx=(x+u)/2,mz=(z+v)/2,rx=Math.abs(dx)/2+reach,rz=Math.abs(dz)/2+reach;
      stamp(mx,mz,rx,rz,k=>{
        const px=LEFT+(k%COLS+.5)*CELL,pz=TOP+(Math.floor(k/COLS)+.5)*CELL;
        const t=clamp(((px-x)*dx+(pz-z)*dz)/len),d=Math.hypot(px-x-t*dx,pz-z-t*dz);
        const g=.96*(1-step(s.width/2+3,reach,d));
        dry[k]=Math.min(dry[k],1-g);wet[k]=Math.max(wet[k],g*g);
      });
    }
  }
  // Shade: the ground under a crown and a step beyond it, on the north side.
  for(const [spots,radius] of treeStands())for(const s of spots){
    const r=Math.max(2.4,1.75*radius*s.sx);
    stamp(s.x,s.z-.18*r,r,r,(k,d)=>{dry[k]*=1-.62*(1-step(.45,1,d))});
  }
  // Slopes that face north keep their moisture, and so do hollows.
  const relief=getCoreGrid().data?4:0,w=COLS/4,h=ROWS/4,slope=new Float32Array(w*h),ridge=new Float32Array(w*h);
  if(relief)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=LEFT+(i+.5)*4*CELL,z=TOP+(j+.5)*4*CELL,m=heightAt(x,z);
    const n=heightAt(x,z-14),s=heightAt(x,z+14),e=heightAt(x+14,z),q=heightAt(x-14,z);
    ridge[j*w+i]=step(.35,2.2,m-(n+s+e+q)/4);
    slope[j*w+i]=clamp(.55*step(.04,.24,(s-n)/28)+.5*step(.15,1.6,(n+s+e+q)/4-m));
  }
  // Between the houses nobody lets turf grow: feet, hens, goats, slops and
  // carts keep the ground bare, and what is left stands in tufts along the
  // edges. This also holds for the banks of the Eridanos inside the walls.
  // Hills, precincts and slopes farther than a few paces from a house keep theirs.
  const lived=new Float32Array(COLS*ROWS);
  for(const h of [...cityPlan().lots,...anchors])if(h.w>2.4&&h.d>2.4&&h.w<16&&isInsideThemistocleanWall(h.x,h.z)){
    const r=Math.hypot(h.w,h.d)+15;stamp(h.x,h.z,r,r,(k,d)=>{lived[k]=Math.max(lived[k],1-step(.62,1,d))});
  }
  // The middle of a market is farther from the houses than that, and is trodden most
  // of all. So are the yards between the houses where people build, saw, play and wash.
  for(const {polygon:p,use} of cityPlan().squares)if(use==='market'||use==='stable'||use==='palaistra'){
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
    stamp((a+b)/2,(c+d)/2,(b-a)/2+4,(d-c)/2+4,k=>{const at=[LEFT+(k%COLS+.5)*CELL,TOP+(Math.floor(k/COLS)+.5)*CELL],e=edgeDistance(p,at);
      if(contains(p,at)||e<4)lived[k]=Math.max(lived[k],contains(p,at)?1:1-step(0,4,e))});
  }
  for(const o of openGround)if(o&&trodden.has(o[0]))stamp(o[1],o[2],15,15,(k,d)=>{lived[k]=Math.max(lived[k],1-step(.62,1,d))});
  // A spring, a fountain and the overflow of a well still have their patch.
  for(const {name,at,r} of waters)if(!name.startsWith('watered'))stamp(...at,r*.62,r*.62,(k,d)=>{lived[k]*=step(.55,1,d)});
  // Holy ground is walked less than a yard: its middle keeps half of its green.
  for(const {at,r} of precincts)stamp(...at,...r,(k,d)=>{lived[k]*=.35+.65*step(.25,.8,d)});
  const out=new Uint8Array(COLS*ROWS*2);
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
    const k=j*COLS+i,x=LEFT+(i+.5)*CELL,z=TOP+(j+.5)*CELL;
    const moist=slope[Math.min(h-1,j>>2)*w+Math.min(w-1,i>>2)];
    // Broken drifts on every plot that nobody treads.
    const broad=noise(x*.019+3,z*.019-8),near=noise(x*.071-5,z*.071+2),tuft=noise(x*.17+9,z*.17+4);
    const drift=.82*step(.24,.58,.46*broad+.36*near+.18*tuft);
    const left=dry[k]*(1-drift)*(1-.6*moist);
    // The crown of a hill dries first.
    const g=clamp((1-left)*(.80+.34*tuft)*(1-.55*ridge[Math.min(h-1,j>>2)*w+Math.min(w-1,i>>2)]*(.4+broad))*(1-.75*onCrown(x,z)));
    // Beside water and in deep shade a little more holds on.
    const bare=1-lived[k]*(.90-.34*step(.55,.85,near)*step(.3,.9,wet[k]));
    out[2*k]=Math.round(255*g*bare);
    out[2*k+1]=Math.round(255*clamp(Math.max(wet[k],.5*moist)));
  }
  // Round the bare grounds of the Lyceum feet stray, and the turf thins over a few
  // paces. It used to stand like a cut mat against the earth of the wash place.
  stamp(lyceumFrame.x+75,lyceumFrame.z-45,150,150,k=>{
    const [a,b]=lyceumLocal(LEFT+(k%COLS+.5)*CELL,TOP+(Math.floor(k/COLS)+.5)*CELL);let keep=1;
    for(const [name,line,width] of lyceumBare){
      const d=fromLine(a,b,line)-width/2,least=name==='wash-place'?.26:.55;
      if(d<9)keep=Math.min(keep,least+(1-least)*step(-1,9,d+5*(noise(a*.21,b*.21)-.5)));
    }
    out[2*k]=Math.round(out[2*k]*keep);
  });
  // Worked soil is hoed clean between its rows, and a floor is swept.
  for(const f of worked)stamp(...f,(k)=>{
    const x=LEFT+(k%COLS+.5)*CELL,z=TOP+(Math.floor(k/COLS)+.5)*CELL,t=tilledSward(x,z);
    if(t!==undefined)out[2*k]=Math.round(out[2*k]*(t<=0?.10:.62+.38*t));
  });
  // Hurdled grazing inside the wall stays green after the harvest: the flock is
  // moved on before it is bare, and its dung feeds the turf.
  for(const f of innerPlots)if(f.use==='pasture')stamp(f.x,f.z,f.w+f.d,f.w+f.d,k=>{
    const [u,v]=innerLocal(f,LEFT+(k%COLS+.5)*CELL,TOP+(Math.floor(k/COLS)+.5)*CELL),e=Math.min(f.w-Math.abs(u),f.d-Math.abs(v));
    if(e>-1)out[2*k]=Math.max(out[2*k],Math.round(255*(.50+.22*noise(u*.3+f.i,v*.3))));
  });
  return out;
}
// Rough boxes round the farms; tilledSward says what lies in them.
const worked=[[...pointOf(orchard,105,50),165,165],[...pointOf(vineyard,100,72),165,165],[680,-100,190,190],
  ...gardens.map(g=>[...g.at,26,26]),[...fruit.at,42,42],...wayside.map(g=>[...g.at,58,58]),...innerPlots.filter(f=>f.use!=='pasture').map(f=>[f.x,f.z,f.w+f.d,f.w+f.d]),...farms.map(f=>[f.x,f.z,46,46])];

function chart(){return field??=lay()}
const at=(x,z,c)=>{
  const u=(x-LEFT)/CELL-.5,v=(z-TOP)/CELL-.5,i=Math.floor(u),j=Math.floor(v);
  if(i<0||j<0||i>=COLS-1||j>=ROWS-1)return c?0:.3;
  const d=chart(),k=2*(j*COLS+i)+c,a=u-i,b=v-j,n=2*COLS;
  return ((d[k]*(1-a)+d[k+2]*a)*(1-b)+(d[k+n]*(1-a)+d[k+n+2]*a)*b)/255;
};
/** 0 dry earth, 1 lush turf, for open ground. Feet, walls and roads come on top. */
export const greenness=(x,z)=>Math.min(1,at(x,z,0)*(.35+.65*season));
/** 0 dry, 1 fed by water: darker loam, taller growth. */
export const dampness=(x,z)=>at(x,z,1);

// The chart lies in the blue and alpha texels of the field atlas, below the
// civic charts, as a northern and a southern half side by side. Each half
// repeats six rows and columns of the other, for the filter.
const HALF=ROWS/2,RIM=6,ROW=1430;
let atlas=null;
export function drawGreen(data,n,after){
  if(data){if(n<2048)return;atlas={data,n,after}}
  if(!atlas)return;
  const d=chart(),{data:out,n:w}=atlas;
  for(let half=0;half<2;half++)for(let j=-RIM;j<HALF+RIM;j++){
    const row=ROW+RIM+j;if(row>=w)break;
    const from=Math.min(ROWS-1,Math.max(0,j+half*HALF));
    for(let i=-RIM;i<COLS+RIM;i++){
      const k=2*(from*COLS+Math.min(COLS-1,Math.max(0,i))),p=4*(row*w+half*(COLS+2*RIM)+RIM+i);
      out[p+2]=d[k];out[p+3]=d[k+1];
    }
  }
  atlas.after?.();
}
// The same chart by itself, for the streets.
let own=null;
export function greenTexture(){
  if(!own){
    own=new DataTexture(chart(),COLS,ROWS,RGFormat);
    Object.assign(own,{name:'Athens · turf and moisture',magFilter:LinearFilter,minFilter:LinearMipmapLinearFilter,generateMipmaps:true,unpackAlignment:1,needsUpdate:true});
  }
  return own;
}
/** Read the trees again, once they stand. */
export function regrow(){
  field=null;drawGreen();
  if(own){own.image.data=chart();own.needsUpdate=true}
}

// Turf over the soil of ground-layers.js. Seen from above it is a tone, at the
// feet a mat of short blades. Needs the scope of those layers, clover and fine.
// arYear, from plants/year.js: how green the season is, its wild flowers, the
// height of the grass, snow on the mountains.
export const greenFunctions=/* glsl */`
uniform vec4 arYear;
// Thick and thin places in the turf, a few paces across, 0..1.
float turfThick(vec2 p){return .60*ahNoise(p*.23+13.)+.40*ahNoise(p*.81+29.);}
// One colour for the soil under the turf and for its blades: straw-bleached
// olive in August, greener only by water and in the shade of trees.
vec3 turfTone(vec2 p,float live,float damp){
  float k=.55*ahNoise(p*.17+51.)+.45*ahNoise(p*1.27+7.);
  vec3 c=mix(vec3(.330,.268,.140),vec3(.160,.178,.068),smoothstep(.10,.80,live+.75*(k-.5)+.55*arYear.x));
  // New blades after the rains are a clearer green than what outlived August.
  c=mix(c,c*vec3(.74,1.06,.62),arYear.x);
  return mix(c,vec3(.112,.148,.056),.8*damp);
}
`;
// Turf over the soil of ground-layers.js. Real blades (grass-field.js) stand on
// it near the eye. Where it thins out, thatch and dust come first, then earth.
// Needs the scope of those layers, clover and fine.
export const greenTurf=/* glsl */`
  float gtOpen=(1.-smoothstep(.20,.56,walked))*(1.-cliff)*(1.-.8*summit)*(1.-gdRock)*smoothstep(.5,2.6,pos.y);
  float gtThick=turfThick(p)-.5,gtTuft=ahNoise(p*5.3+29.);
  // Turf cannot hold on a bank much steeper than one in two. Its upper edge is
  // broken into tussocks; above it only pockets of thatch lie between the stones.
  gtOpen*=1.-gdCut;
  gtOpen*=1.-smoothstep(.07,.17,gdSteep+.10*(gdNear-.5)+.10*(gtTuft-.5)-.10*gtThick);
  // Roots of a shade tree keep the square green where nobody walks a line.
  float gtShade=.13*smoothstep(.62,.95,lush.x);
  gtOpen*=1.-agora*(1.-.35*smoothstep(.1,.5,zone.r))*smoothstep(.42+gtShade,.80+gtShade,zone.g-.30*gtThick+.06*(gtTuft-.5));
  // Goats walk a slope along its contours, and wear narrow steps into it.
  float gtRise=gdSteep>.0004?sqrt(2.*gdSteep):.03,gtWay=pos.y/2.3+1.5*ahNoise(p*.031+3.)+.22*gdNear;
  float gtGoat=1.-smoothstep(.10,.38,abs(fract(gtWay)-.5)*2.3/max(gtRise,.05)+.22*(gdNear-.5));
  gtGoat*=smoothstep(.03,.07,gdSteep)*smoothstep(.40,.60,ahNoise(p*.043+vec2(5.*floor(gtWay),2.)))*(1.-smoothstep(.10,.5,fwidth(gtWay)));
  gtOpen*=1.-.88*gtGoat;
  float gtLive=lush.x+.26*smoothstep(.015,.22,chart.r)*(1.-smoothstep(.75,1.,chart.r))-.16*smoothstep(.03,.12,gdSteep)*smoothstep(.46,.68,gdWide*.6+ahNoise(p*.17+77.)*.4)+.42*gtThick+.10*(gdMid-.5)+.12*(gtTuft-.5)*(1.-smoothstep(20.,60.,gdRange));
  float gtTurf=gtOpen*smoothstep(.20,.56,gtLive);
  // Watered earth is a dark, warm loam.
  land*=mix(vec3(1.),vec3(.60,.55,.49),lush.y*(1.-.6*tread)*(1.-cliff));
  land*=mix(vec3(1.),vec3(.88,.86,.82),lush.x*(1.-tread)*(1.-cliff)*(1.-summit));
  float gtThatch=sqrt(gtOpen)*smoothstep(.02,.32,gtLive);
  if(gtThatch>.01){
    vec4 gtSod=gdTake(3.,p,2.7,.93,gdPick+8.3,gdDx,gdDy,gdOther);
    float gtTone=clamp(dot(gtSod.rgb,vec3(.3,.6,.1))/.16,.55,1.55);
    // Dust of the tone of the worn ground beside it, under last year's straw.
    vec3 gtDust=dot(land,vec3(.30,.59,.11))*vec3(1.17,1.,.77);
    gtDust=mix(gtDust,vec3(.300,.245,.150)*mix(1.,gtTone,.5),.55*smoothstep(.30,.75,gtTuft+.5*(clover.g-.4)*fine));
    land=mix(land,gtDust,.88*gtThatch);
    vec3 gtHue=turfTone(p,smoothstep(.18,.56,lush.x),lush.y);
    // Single dry stalks lie in it at the feet, and it shades itself.
    gtHue*=mix(1.,gtTone,.40)*mix(1.,.72+.50*clover.g,fine)*(.80+.14*gdMix+.20*gtTuft);
    // Close by the blades break up the green. Farther off the ground has to: crowns
    // gone to straw, a foot across, and dark gaps between the clumps.
    float gtClump=ahNoise(p*3.3+61.),gtPile=.52*gtClump+.48*gtTuft;
    gtHue=mix(gtHue,vec3(.345,.290,.150)*(.80+.34*gdMix),.42*smoothstep(.50,.76,gtPile+.10*gdMid-.05)*(1.-.75*lush.y)*(1.-.8*arYear.x));
    gtHue*=1.-.24*smoothstep(.46,.24,gtPile);
    float g=smoothstep(.0,.9,gtTurf+.30*(gtTuft-.5)*(1.-gtTurf)*step(.02,gtTurf));
    land=mix(land,gtHue,g*.94);
    slopeDetail=mix(slopeDetail,gdOther*.55*(1.-smoothstep(28.,75.,gdRange)),max(g,.6*gtThatch));
    matRelief+=g*.0025*clover.g*fine;
    gdRelief+=g*.008;
    // Anemones, daisies and stocks in drifts, single heads close by and a bloom of colour far off.
    if(arYear.y>0.){
      float drift=smoothstep(.36,.62,ahNoise(p*.071+17.))*g*arYear.y,far=smoothstep(10.,34.,gdRange);
      vec2 cell=floor(p*7.5),in2=fract(p*7.5)-.5;float d=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453),e=fract(d*57.31),kind=ahNoise(p*.043+71.);
      vec3 petal=kind<.42?vec3(.62,.60,.54):kind<.60?vec3(.62,.44,.06):e<.6?vec3(.42,.035,.030):vec3(.30,.17,.42);
      float head=step(1.-.42*drift,d)*(1.-smoothstep(.13,.21,length(in2-.5*(vec2(e,fract(e*31.7))-.5))));
      land=mix(land,petal,mix(head*.95,.24*drift,far));
    }
    turf=max(turf,g);
  }`;

// The open country after the rains: winter grain and grass over the brown of
// August, plot by plot. In a cold spell snow lies on the heads of the mountains,
// never lower. Needs the whole scope of the soil shader.
export const yearSurface=/* glsl */`
  #ifndef ATTIC_TERRACE
  if(arYear.x>0.){
    float open2=(1.-cliff)*(1.-.9*tread)*(1.-riverBed)*(1.-outcrop)*(1.-town)*smoothstep(1.2,3.,pos.y)*(1.-smoothstep(420.,760.,pos.y));
    if(open2>.01){
      float dry=smoothstep(1.02,1.34,land.r/max(.004,land.g)),lit=dot(land,vec3(.30,.59,.11));
      float grow=smoothstep(.18,.74,arYear.x*.92+.62*(ahNoise(p*.0113+47.)-.5)+.30*(ahNoise(p*.061+9.)-.5));
      vec3 blade2=mix(vec3(.80,1.13,.40),vec3(.62,1.18,.34),ahNoise(p*.0071+83.));
      land=mix(land,lit*blade2,.86*grow*dry*open2);
    }
  }
  if(arYear.w>0.&&pos.y>430.){
    float line=1010.-420.*arYear.w,lies=smoothstep(line-60.,line+150.,pos.y+150.*(ahNoise(p*.0031+5.)-.5)+70.*(ahNoise(p*.017)-.5));
    land=mix(land,vec3(.78,.82,.88),lies*smoothstep(.42,.80,n.y));
  }
  #endif`;

const f=v=>v.toFixed(3);
// Grass comes in over the shoulders of an earth road, where no wheel runs, and
// along the foot of a wall. Needs the scope of a street-surface.js body.
export const greenVerge=/* glsl */`
  vec2 gvLush=texture2D(arGreen,(p-vec2(${f(LEFT)},${f(TOP)}))/vec2(${f(COLS*CELL)},${f(ROWS*CELL)})).rg;
  float gvLive=(gvLush.x*(.35+.65*arSeason)+.12)*verge+.14*(k.z-.5)+.16*(fine-.5);
  float gvTurf=smoothstep(.14,.60,gvLive)*smoothstep(.02,.60,verge);
  if(gvTurf>.01){
    vec4 sod=gdTake(3.,p,2.7,.93,pick+8.3,dx,dy,other);
    // The tones of turfTone(), above.
    vec3 hue=mix(vec3(.330,.268,.140),vec3(.160,.178,.068),smoothstep(.05,.70,gvLush.x+.6*(k.x-.5)+.4*(k.y-.5)));
    hue=mix(hue,hue*vec3(.74,1.06,.62),clamp((arSeason-1.)*1.25,0.,1.));
    hue=mix(hue,vec3(.112,.148,.056),.8*gvLush.y);
    hue*=mix(1.,clamp(dot(sod.rgb,vec3(.3,.6,.1))/.16,.5,1.6),.45)*(.86+.24*k.w);
    // Thatch and dust before the bare road.
    top.rgb=mix(top.rgb,vec3(.30,.245,.15),.5*smoothstep(.12,.36,gvLive)*smoothstep(.0,.2,verge));
    float w=gdOver(gvTurf,sod.a+.1,top.a);
    top.rgb=mix(top.rgb,hue,.9*w);lean=mix(lean,other*.6,w);
  }`;
// Needs p in scope. Gives `lush`, turf and damp, both 0..1.
export const greenChart=/* glsl */`
  vec2 lush=vec2(.40,0.);
  #ifndef ATTIC_TERRACE
  {
    vec2 g=(p-vec2(${f(LEFT)},${f(TOP)}))/${f(CELL)},rim=min(g,vec2(${f(COLS)},${f(ROWS)})-g);
    float inside=smoothstep(0.,24.,min(rim.x,rim.y));
    float lod=clamp(log2(max(length(dFdx(g)),length(dFdy(g)))+1e-5),0.,2.);
    if(inside>0.){
      float south=step(${f(HALF)},g.y);
      vec2 at=vec2(g.x+${f(RIM)}+south*${f(COLS+2*RIM)},g.y-south*${f(HALF)}+${f(ROW+RIM)});
      lush=mix(lush,textureLod(arFields,at/vec2(textureSize(arFields,0)),lod).ba,inside);
    }
  }
  #endif
  lush.x=min(1.,lush.x*(.35+.65*arSeason));`;
