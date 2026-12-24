// A continuous sward around the walker: late-August wild oat, brome and
// melick gone to straw, green only where water stands. One chart, half a metre
// a texel, follows the eye and holds the height of the drawn soil, how densely
// grass can stand there and how damp it is. Three rings of tufts read it in the
// vertex shader and grow out of it, so nothing is placed or uploaded per plant.
//
// Attica in late August is dry grass with green on the watercourses
// (docs/coordination/verdure77-plants.md). The exact stands are conjectural.
import {declareRole} from '../core/roles.js';
import {frameShare} from '../core/frame-share.js';
import {hillFunctions} from '../world/hill-relief.js';
import {greenFunctions} from '../world/green-ground.js';
import * as T from 'three';

export const N=256,CELL=.5,RADIUS=N*CELL/2;
const mask=N-1,DEAD=-1e5;

// Cells sorted from the eye outwards, so the ground at one's feet comes first.
const spiral=(()=>{
  const list=[];
  for(let j=-N/2;j<N/2;j++)for(let i=-N/2;i<N/2;i++){const d=i*i+j*j;if(d<(N/2-1)**2)list.push([d,i,j])}
  list.sort((a,b)=>a[0]-b[0]);
  const out=new Int16Array(list.length*2);
  list.forEach(([,i,j],k)=>{out[2*k]=i;out[2*k+1]=j});
  return out;
})();

/** `sample(x,z,out)` writes height, cover 0–1, damp 0–1 and stature 0–1. */
export function grassChart(sample){
  const data=new Float32Array(N*N*4),owner=new Float64Array(N*N).fill(NaN),age=new Uint16Array(N*N),out=[0,0,0,0],read=new Float32Array(4);
  const map=new T.DataTexture(data,N,N,T.RGBAFormat,T.FloatType);
  map.name='Attica · living sward';
  map.needsUpdate=true;
  let ci=Infinity,cj=Infinity,next=0,epoch=0,dirty=false,wait=0,rush=0;
  return {map,data,
    get settled(){return next>=spiral.length},
    /** Read the ground again. The old grass stands until its cell is renewed. */
    refresh(){epoch=(epoch+1)&65535;next=0},
    /** Thickest cover any tuft of a square tile can find, edges included.
     *  Growth lower than `least` does not count: far off, the soil shows it. */
    thickest(x,z,tile,least=0){
      const a=Math.floor(x/CELL)-1,b=Math.floor(z/CELL)-1,n=Math.round(tile/CELL)+2;let most=0;
      for(let j=b;j<=b+n;j++)for(let i=a,row=(j&mask)*N;i<=a+n;i++){const k=4*(row+(i&mask)),c=data[k+1];if(c>most&&data[k+3]>=least)most=c}
      return most;
    },
    /** Height, cover, damp and stature at a point, or null while the cell is
        unknown. One list serves every call: read it before the next. */
    at(x,z){
      const i=Math.floor(x/CELL),j=Math.floor(z/CELL),k=(j&mask)*N+(i&mask);
      if(owner[k]!==i*65536+j)return null;
      for(let q=0;q<4;q++)read[q]=data[4*k+q];return read;
    },
    update(x,z,budget=1.6){
      const i=Math.round(x/CELL),j=Math.round(z/CELL);
      const jump=Math.max(Math.abs(i-ci),Math.abs(j-cj));
      if(jump>N/2){
        // A new place. Clear the chart so no grass from the old one is left.
        for(let k=0;k<N*N;k++){data[4*k]=DEAD;data[4*k+1]=0;owner[k]=NaN}
        rush=40;dirty=true;
      }
      if(jump>=2){ci=i;cj=j;next=0}
      if(next<spiral.length)frameShare.give('grass',rush>0?(rush-->30?14:4):budget,ms=>{
      const end=performance.now()+ms;let work=0;
      while(next<spiral.length){
        const a=ci+spiral[2*next],b=cj+spiral[2*next+1],k=(b&mask)*N+(a&mask),id=a*65536+b;
        next++;
        if(owner[k]===id&&age[k]===epoch)continue;
        owner[k]=id;age[k]=epoch;
        out[0]=DEAD;out[1]=out[2]=out[3]=0;
        sample((a+.5)*CELL,(b+.5)*CELL,out);
        data[4*k]=out[0];data[4*k+1]=out[1];data[4*k+2]=out[2];data[4*k+3]=out[3];
        dirty=true;
        if((++work&15)===0&&performance.now()>end)break;
      }});
      if(dirty&&(++wait>=5||next>=spiral.length)){map.needsUpdate=true;dirty=false;wait=0}
    },
  };
}

// side −1..1, height 0..1, blade number. The shader bends each into a blade.
function tuft(blades,joints){
  const p=[],index=[];
  for(let b=0;b<blades;b++){
    const k=p.length/3;
    for(let j=0;j<joints;j++)p.push(-1,j/joints,b,1,j/joints,b);
    p.push(0,1,b);
    for(let j=0;j<joints-1;j++){const q=k+2*j;index.push(q,q+1,q+2,q+2,q+1,q+3)}
    const q=k+2*(joints-1);index.push(q,q+1,q+2);
  }
  return {p,index};
}
function patch(blades,joints,tile,perMetre){
  const {p,index}=tuft(blades,joints),g=new T.InstancedBufferGeometry(),n=Math.round(tile*tile*perMetre);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(index);
  const root=new Float32Array(n*4);let s=48271;
  const r=()=>(s=s*48271%2147483647)/2147483647;
  // Jittered rows: even cover without clumps and holes.
  const side=Math.ceil(Math.sqrt(n));
  const slots=Array.from({length:side*side},(_,k)=>k);
  for(let k=slots.length-1;k>0;k--){const q=Math.floor(r()*(k+1));[slots[k],slots[q]]=[slots[q],slots[k]]}
  for(let k=0;k<n;k++){
    root[4*k]=(slots[k]%side+r())*tile/side;root[4*k+1]=(Math.floor(slots[k]/side)+r())*tile/side;
    root[4*k+2]=r();root[4*k+3]=r();
  }
  // By need of cover, so thin ground can stop after the tufts that will stand.
  const order=Array.from({length:n},(_,k)=>k).sort((a,b)=>root[4*a+2]-root[4*b+2]),sorted=new Float32Array(4*n);
  order.forEach((k,i)=>sorted.set(root.subarray(4*k,4*k+4),4*i));
  g.setAttribute('aRoot',new T.InstancedBufferAttribute(sorted,4));
  g.instanceCount=n;
  g.boundingSphere=new T.Sphere(new T.Vector3(tile/2,.3,tile/2),tile*.72+2);
  g.boundingBox=new T.Box3(new T.Vector3(0,-3,0),new T.Vector3(tile,4,tile));
  return g;
}

const vertex=/* glsl */`
attribute vec4 aRoot;
uniform sampler2D gMap;
uniform vec3 gOrigin,gWind;   // gWind: time, strength, blades per tuft
uniform vec4 gRing;           // fade in from, to, fade out from, to (metres)
uniform float gCount;         // blades per tuft of the turf
uniform vec2 gTile;           // tile, blade width factor
varying vec4 vGrass;          // colour, transmission
vec4 gTexel(ivec2 q){return texelFetch(gMap,q&${mask},0);}
// Whether anything within r metres of p can be in the picture. Most tufts of a
// tile stand behind the eye or outside their ring; they stop here.
bool gSeen(vec3 p,float r){
  vec4 q=projectionMatrix*viewMatrix*vec4(p,1.);
  return abs(q.x)<q.w+r*(1.+projectionMatrix[0][0])&&abs(q.y)<q.w+r*(1.+projectionMatrix[1][1]);
}
vec4 gHash(vec2 p){vec4 q=fract(p.xyxy*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
float gNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(gHash(i).x,gHash(i+vec2(1,0)).x,f.x),mix(gHash(i+vec2(0,1)).x,gHash(i+1.).x,f.x),f.y);
}
`;
const grow=/* glsl */`
vec3 transformed=vec3(0.,-9.,0.),gNormal=vec3(0.,1.,0.);
vGrass=vec4(0.);
{
  vec3 chunk=modelMatrix[3].xyz-gOrigin;
  vec4 h=gHash(floor(chunk.xz/gTile.x+.5)+7.);
  vec2 root=chunk.xz+mod(aRoot.xy+h.xy*gTile.x,gTile.x);
  vec4 dice=fract(vec4(aRoot.zw,aRoot.z*7.31,aRoot.w*5.17)+vec4(0.,h.yzw));
  vec2 q=root/${CELL.toFixed(2)}-.5;ivec2 c=ivec2(floor(q));vec2 f=q-vec2(c);
  vec4 a=gTexel(c),b=gTexel(c+ivec2(1,0)),d=gTexel(c+ivec2(0,1)),e=gTexel(c+ivec2(1,1));
  float low=min(min(a.x,b.x),min(d.x,e.x));
  vec4 m=mix(mix(a,b,f.x),mix(d,e,f.x),f.y);
  vec2 eye=root+gOrigin.xz-cameraPosition.xz;
  float dist=length(vec3(eye,m.x+gOrigin.y-cameraPosition.y));
  float ring=smoothstep(gRing.x,gRing.y,dist)*(1.-smoothstep(gRing.z,gRing.w,dist+dice.y*6.-3.));
  // Drifts: broad stands a few paces across, broken by a finer patchwork.
  float broad=0.,fine=0.,kind=0.,cover=0.,grown=0.;
  if(ring>0.&&m.y>0.&&low>${(DEAD/2).toFixed(1)}&&gSeen(vec3(root.x,m.x,root.y)+gOrigin,1.5)){
    broad=gNoise(root*.085+3.7);fine=gNoise(root*.43-11.);kind=gNoise(root*.061+41.);
    cover=m.y*smoothstep(.16,.62,broad*.62+fine*.38+.55*(m.y-.45)+.25*m.z);
    // Tussocks a hand's breadth across break the even sowing.
    cover*=.62+.62*gNoise(root*1.9+23.);
    // Poor ground carries short stems rather than lone tall ones.
    grown=smoothstep(dice.x-.10,dice.x+.16,sqrt(max(cover,0.)))*ring*mix(.5,1.,smoothstep(.05,.6,cover));
    // Cropped turf is a few centimetres high. Beyond a dozen paces the soil shows it.
    grown*=mix(1.,smoothstep(.10,.22,m.w),smoothstep(7.,12.,dist));
  }
  if(low>${(DEAD/2).toFixed(1)}&&grown>.02){
    float blade=position.z,side=position.x,t=position.y;
    vec4 r=gHash(root*13.7+blade*vec2(3.17,5.41));
    vec4 w=gHash(root*7.9);
    // Wild oat stands knee high in the lee of a drift. Trodden margins stay short.
    float tall=mix(.34,1.,m.w)*(.82+.95*broad)*(.70+.62*w.x);
    float head=step(.70,r.w)*smoothstep(.30,.55,broad)*(1.-.75*m.z);
    float lowSward=smoothstep(.58,.34,kind)*.34;
    float height=mix(mix(.20,.52,r.x*r.x)*tall,(.52+.30*r.x)*tall,head)*(1.-lowSward*(1.-.5*head))+.05*m.z;
    // Cropped and trodden turf lies flat: two to four centimetres.
    // Goats and feet leave it uneven.
    float crop=1.-smoothstep(.02,.24,m.w),bite=gNoise(root*1.15+17.);
    height*=mix(1.,.26+.46*bite*bite,crop);head*=smoothstep(.10,.24,m.w);
    // Last year's straw lies matted between the stems.
    float litter=step(blade,1.5)*(1.-.8*m.z);
    height*=mix(1.,.20,litter)*grown;head*=1.-litter;
    float ang=blade*2.39996+6.283*w.y+r.y*.9;
    vec2 out2=vec2(cos(ang),sin(ang)),across=vec2(-out2.y,out2.x);
    float spread=(.035+.075*sqrt(blade/gWind.z))*mix(1.,2.3,smoothstep(3.,40.,dist));
    float lean=(.22+.62*r.z)*(1.-.55*head)*height+litter*grown*(.12+.16*r.y);
    // Gusts run over the field as travelling waves.
    vec2 blow=vec2(.83,.56);
    float wave=sin(gWind.x*1.35-dot(root,blow)*.30+2.6*broad)*.6+sin(gWind.x*2.3-dot(root,blow.yx)*.71)*.25+.35;
    float shiver=sin(gWind.x*6.1+r.x*20.+root.x*3.)*.12;
    float t2=t*t;
    vec2 bend=out2*lean*t2+blow*(wave+shiver)*gWind.y*height*.34*t2;
    // Blades part for the walker.
    float near=1.-smoothstep(.15,.75,length(eye));
    bend+=normalize(eye+.001)*near*.34*t*height;
    // Narrow blades would thin to nothing far off, so they widen with distance.
    float wide=mix(.0032,.0058,r.y)*(1.+dist*gTile.y)*(1.-.42*lowSward+.4*m.z)*(1.+.5*crop);
    float taper=(1.-t*t)*(.75+.25*t);
    float ear=head*smoothstep(.70,.78,t)*(1.-smoothstep(.93,1.,t));
    wide=wide*(taper*mix(1.,.55,head)+ear*1.9);
    vec2 foot=root+out2*spread*(.35+.65*r.z);
    vec2 g=vec2(m.x*0.+mix(b.x-a.x,e.x-d.x,f.y),mix(d.x-a.x,e.x-b.x,f.x))/${CELL.toFixed(2)};
    float y=m.x+dot(clamp(g,-1.2,1.2),foot-root)-.015;
    float drop=.42*lean*t2*(1.-litter)+.10*head*height*t2*t2;
    vec3 at=vec3(foot.x,y,foot.y);
    at.xz+=bend+across*side*wide;
    at.y+=max(height*t-drop,0.);
    transformed=at-chunk;
    vec3 ground=normalize(vec3(-g.x,1.,-g.y));
    // The clump catches light like a low dome, each blade turned a little.
    gNormal=normalize(ground*1.25+vec3(out2.x,0.,out2.y)*(.42+.35*t)+vec3(across.x,0.,across.y)*side*.38);
    // Straw from pale gold to grey-brown, by the patch and by the blade.
    vec3 gold=mix(vec3(.60,.455,.215),vec3(.50,.345,.145),gNoise(root*.13+90.));
    vec3 ash=vec3(.40,.345,.235),green=mix(vec3(.215,.222,.095),vec3(.135,.168,.062),m.z);
    float live=clamp(m.z*1.15+.42*smoothstep(.58,.36,kind)*(1.-t)+.25*(r.x-.62)*step(.62,r.x),0.,1.);
    vec3 tone=mix(mix(gold,ash,smoothstep(.55,.95,r.z)*.75),green,live*(1.-.8*head));
    tone=mix(tone,vec3(.66,.52,.29),ear*.8);
    tone=mix(tone,ash*1.05,litter*.6);
    // Roots sit in their own shade, less so in thin cover.
    float shade=mix(1.,.30+.70*smoothstep(0.,.62,t),.35+.65*cover);
    vGrass=vec4(tone*shade*(.82+.36*r.y)*(1.+.16*wave*gWind.y*t),t*(.55+.45*(1.-live)));
    // Damp low turf carries mats of strawberry clover and, once the first
    // coolness comes, a few southern daisies. Only the tufts near the eye.
    float herb=step(10.5,gWind.z)*step(.40,m.z);
    float mat=herb*step(.555+.05*w.w,gNoise(root*.72+61.))*(1.-smoothstep(.30,.62,m.w));
    bool leaf=mat>.5&&blade<8.5,daisy=!leaf&&herb>.5&&blade>8.5&&w.z>.955-.10*step(.5,gNoise(root*.31+5.))&&m.w<.6;
    if(leaf||daisy){
      float n=daisy?blade:floor(blade/3.);
      vec4 s=gHash(root*9.1+n*vec2(4.7,2.9));
      float near2=1.+.055*dist,a=s.w*6.283+(daisy?0.:(blade-3.*n)*2.0944);
      vec2 dir=vec2(cos(a),sin(a)),side2=vec2(-dir.y,dir.x);
      vec2 stem=root+(s.xy-.5)*(daisy?.10:.15);
      float up=(daisy?.035+.035*s.z:.022+.034*s.z)*grown;
      float size=(daisy?.0105:.0088+.0052*s.x)*near2;
      vec3 at2;
      // Stalk, then a rhomb: a leaflet pointing out, or a head facing the sky.
      if(t<.1)at2=vec3(stem.x,0.,stem.y)+vec3(side2.x,0.,side2.y)*side*.0007*near2;
      else if(daisy)at2=vec3(stem.x,up,stem.y)+(t<.5?-.9:t<.9?0.:.9)*vec3(dir.x,.12,dir.y)*size+vec3(side2.x,0.,side2.y)*side*size*(t<.5?.06:1.05);
      else at2=vec3(stem.x,up,stem.y)+vec3(dir.x,.26-.22*t,dir.y)*size*(t<.5?.18:t<.9?1.05:1.55)+vec3(side2.x,0.,side2.y)*side*size*(t<.5?.10:.66);
      at2.y+=m.x+dot(clamp(g,-1.2,1.2),stem-root)-.004;
      transformed=at2-chunk;
      gNormal=normalize(ground+.30*vec3(dir.x,0.,dir.y));
      vec3 deep=mix(vec3(.080,.120,.042),vec3(.125,.165,.062),s.y);
      vGrass=vec4(t<.1?deep*.35:daisy?(t<.5?vec3(.30,.33,.14):t<.9?vec3(.74,.72,.62):vec3(.76,.74,.70)):deep*(t<.5?.62:t<.9?1.06:.92),daisy?.35:.42*t);
    }
  }
}`;

// Close-cropped turf: thousands of short single blades to the square metre,
// with the colour of the painted turf below (turfTone in green-ground.js), so
// that they melt into it with distance. Bitten to two to six centimetres.
const crop=/* glsl */`
vec3 transformed=vec3(0.,-9.,0.),gNormal=vec3(0.,1.,0.);
vGrass=vec4(0.);
{
  vec3 chunk=modelMatrix[3].xyz-gOrigin;
  vec4 h=gHash(floor(chunk.xz/gTile.x+.5)+19.);
  vec2 root=chunk.xz+mod(aRoot.xy+h.xy*gTile.x,gTile.x);
  float dice=aRoot.z;
  vec2 eye=root+gOrigin.xz-cameraPosition.xz;
  if(length(eye)+(aRoot.w-.5)*(gRing.w-gRing.z)<gRing.w){
  vec2 q=root/${CELL.toFixed(2)}-.5;ivec2 c=ivec2(floor(q));vec2 f=q-vec2(c);
  vec4 a=gTexel(c),b=gTexel(c+ivec2(1,0)),d=gTexel(c+ivec2(0,1)),e=gTexel(c+ivec2(1,1));
  // The nearest known ground carries the last tufts over the edge of a road.
  float low=min(min(a.x,b.x),min(d.x,e.x));
  vec4 m=mix(mix(a,b,f.x),mix(d,e,f.x),f.y);
  if(low<${(DEAD/2).toFixed(1)}){
    vec4 k=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)*step(${(DEAD/2).toFixed(1)},vec4(a.x,b.x,d.x,e.x));
    float sum=k.x+k.y+k.z+k.w;
    m=sum>.3?vec4((k.x*a+k.y*b+k.z*d+k.w*e).xyz/sum*vec3(1.,sum*sum,1.),.05):vec4(0.);
  }
  float dist=length(vec3(eye,m.x+gOrigin.y-cameraPosition.y));
  float ring=smoothstep(gRing.x,gRing.y,dist+aRoot.w-.5)*(1.-smoothstep(gRing.z,gRing.w,dist+(aRoot.w-.5)*(gRing.w-gRing.z)));
  float cover=2.*m.y*mix(.30,1.,m.z),grown=0.;
  if(ring>0.&&m.y>.02&&1.38*cover>dice-.01&&gSeen(vec3(root.x,m.x,root.y)+gOrigin,.5)){
    cover=clamp(cover*(.62+.76*turfThick(root)),0.,1.);
    grown=smoothstep(dice-.06,dice+.10,cover-.05)*ring;
  }
  if(grown>.03){
    float blade=position.z,side=position.x,t=position.y;
    vec4 r=gHash(root*13.7+blade*vec2(3.17,5.41));
    float bite=ahNoise(root*1.15+17.);
    float height=(.020+.036*bite+.020*m.z)*(.65+.7*r.x)*mix(.55,1.,cover)*grown;
    float ang=6.283*r.y+blade*2.4;
    vec2 out2=vec2(cos(ang),sin(ang)),across=vec2(-out2.y,out2.x);
    float reach=gTile.x*gWind.z*sqrt((blade+r.w)/gCount);
    vec2 foot=root+vec2(cos(blade*2.4+6.283*aRoot.w),sin(blade*2.4+6.283*aRoot.w))*reach;
    float wide=mix(.0024,.0042,r.w)*(1.+dist*gTile.y);
    vec2 bend=out2*height*(.35+.85*r.z)*t+vec2(.83,.56)*height*.10*gWind.y*sin(gWind.x*2.1-dot(root,vec2(.7,.5)))*t;
    vec2 g=vec2(mix(b.x-a.x,e.x-d.x,f.y),mix(d.x-a.x,e.x-b.x,f.x))/${CELL.toFixed(2)};
    if(low<${(DEAD/2).toFixed(1)})g=vec2(0.);
    float y=m.x+dot(clamp(g,-1.2,1.2),foot-root)-.006;
    transformed=vec3(foot.x,y+height*t*(1.-.25*r.z),foot.y);
    transformed.xz+=bend+across*side*wide*(1.-t);
    transformed-=chunk;
    gNormal=normalize(vec3(-g.x,1.,-g.y)*1.5+vec3(out2.x,0.,out2.y)*.40*t+vec3(across.x,0.,across.y)*side*.25);
    float live=m.z;
    vec3 tone=turfTone(root,live,smoothstep(.86,1.,m.z));
    // Dry blades among the green, and tips bleached by the sun.
    tone=mix(tone,vec3(.400,.325,.180),step(.86-.12*(1.-live),r.z)*.70);
    tone=mix(tone,vec3(.345,.310,.170),.24*t*t);
    vGrass=vec4(tone*mix(1.,.86+.34*t,1.-smoothstep(6.,20.,dist))*(.80+.40*r.x),.45*t);
  }
  }
}`;

// Tufts of a sorted patch that can stand where the cover is at most `most`: the
// shader above lets one grow while dice.x-.08 < sqrt(cover), and the tussocks
// raise the cover by 1.24 at most.
export function standing(roots,most){
  const limit=Math.sqrt(1.24*Math.max(0,most))+.085;let lo=0,hi=roots.length/4;
  while(lo<hi){const k=(lo+hi)>>1;if(roots[4*k+2]<limit)lo=k+1;else hi=k}
  return lo;
}
/** The same for the turf, whose cover the shader raises by 2.8 at most. */
export function lawn(roots,most){
  const limit=2.8*Math.max(0,most)+.01;let lo=0,hi=roots.length/4;
  while(lo<hi){const k=(lo+hi)>>1;if(roots[4*k+2]<limit)lo=k+1;else hi=k}
  return lo;
}
export function createGrassField({root,origin,clock,wind,sample}){
  const chart=grassChart(sample),group=new T.Group();group.name='attic-sward';
  declareRole(group,{mirrored:false});
  const uniforms={gMap:{value:chart.map},gOrigin:origin};
  // [blades, joints, tile, tufts per m², chunks each way, ring, widening]
  const rings=[
    {blades:11,joints:3,tile:5,density:20,reach:2,ring:[-1,0,7.5,11],widen:.05},
    {blades:8,joints:2,tile:10,density:9.5,reach:3,ring:[4,9,21,29],widen:.075,least:.10},
    {blades:5,joints:1,tile:20,density:4.4,reach:3,ring:[17,26,47,58],widen:.10,least:.10},
    // The cropped turf under them. Small tiles, so that what lies behind the eye is never sent.
    {turf:true,blades:18,joints:1,tile:1.8,density:160,reach:3,ring:[-1,0,3,4.5],widen:.10},
    {turf:true,blades:16,joints:1,tile:2.8,density:62,reach:3,ring:[2.6,4.2,5.4,7],widen:.10},
    {turf:true,blades:14,joints:1,tile:4.5,density:20,reach:4,ring:[4.5,6.5,12,16],widen:.13},
    {turf:true,blades:12,joints:1,tile:9,density:4.5,reach:4,ring:[11,15,18,31],widen:.17},
  ];
  const chunks=[];
  for(const [k,r] of rings.entries()){
    const g=patch(r.blades,r.joints,r.tile,r.density);
    const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.9,metalness:0});
    m.name='Attic sward '+k;
    m.userData.keepShader=true;
    const own={gRing:{value:new T.Vector4(...r.ring)},gTile:{value:new T.Vector2(r.tile,r.widen)},gWind:{value:new T.Vector3(0,1,r.turf?.78/Math.sqrt(r.density)/r.tile:r.blades)},gCount:{value:r.blades}};
    r.wind=own.gWind.value;
    m.customProgramCacheKey=()=>r.turf?'attic-turf-1':'attic-sward-1';
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms,own);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+(r.turf?hillFunctions+greenFunctions:'')+vertex)
        .replace('#include <beginnormal_vertex>',(r.turf?crop:grow)+'\nvec3 objectNormal=gNormal;')
        .replace('#include <begin_vertex>','');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vGrass;')
        // The normal belongs to the tuft, whichever face of the blade is seen.
        .replace('#include <normal_fragment_maps>','#ifdef DOUBLE_SIDED\nnormal*=faceDirection;\n#endif\ndiffuseColor.rgb=vGrass.rgb;')
        .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularF90=.12;')
        // Thin dry blades glow with the sun behind them.
        .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
          #if NUM_DIR_LIGHTS>0
          {
            float through=saturate(-dot(geometryViewDir,directLight.direction));
            through=.16+.95*through*through*through;
            reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*vec3(1.12,1.,.62)*RECIPROCAL_PI*through*vGrass.a;
          }
          #endif`);
    };
    for(let a=-r.reach;a<=r.reach;a++)for(let b=-r.reach;b<=r.reach;b++){
      // The same buffers, with a count of its own.
      const own=new T.InstancedBufferGeometry();own.index=g.index;Object.assign(own.attributes,g.attributes);
      own.instanceCount=g.instanceCount;own.boundingSphere=g.boundingSphere;own.boundingBox=g.boundingBox;
      const mesh=new T.Mesh(own,m);
      mesh.name='attic-sward-'+k;declareRole(mesh,{mirrored:false,whole:true});
      mesh.castShadow=false;mesh.userData.castShadow=false;mesh.receiveShadow=true;
      mesh.visible=false;
      chunks.push({mesh,a,b,r,last:r.ring[3]+(r.turf?.4:2)});
      group.add(mesh);
    }
  }
  root.add(group);
  const reads=[.15,.5,.85];let turn=0;
  return {group,chart,
    update(camera,time,dt,heightAt){
      const x=camera.position.x-root.position.x,z=camera.position.z-root.position.z;
      const up=camera.position.y-root.position.y-heightAt(x,z);
      group.visible=up<45;
      if(!group.visible)return;
      chart.update(x,z);
      const strength=.2+.45*(wind?.value??1);
      for(const r of rings){r.wind.x=time;r.wind.y=strength}
      // The chart fills over many frames, so every tile is counted again in turn.
      for(let i=0;i<24;i++){const {mesh,r}=chunks[turn=(turn+1)%chunks.length],{geometry:g}=mesh;
        if(mesh.visible)g.instanceCount=r.turf?lawn(g.attributes.aRoot.array,chart.thickest(mesh.position.x,mesh.position.z,r.tile)):standing(g.attributes.aRoot.array,chart.thickest(mesh.position.x,mesh.position.z,r.tile,r.least))}
      for(const {mesh,a,b,r,last} of chunks){
        const s=r.tile,X=(Math.floor(x/s)+a)*s,Z=(Math.floor(z/s)+b)*s;
        const dx=Math.max(X-x,0,x-X-s),dz=Math.max(Z-z,0,z-Z-s);
        let grass=false,y=0;
        if(dx*dx+dz*dz<last*last){
          for(const u of reads)for(const v of reads){
            const m=chart.at(X+u*s,Z+v*s);
            if(m&&m[0]>DEAD/2){y=m[0];grass||=m[1]>.03}
          }
          // The corners can hold a verge the middle does not.
          if(!grass)for(let u=.04;u<1&&!grass;u+=.115)for(let v=.04;v<1;v+=.115){
            const m=chart.at(X+u*s,Z+v*s);
            if(m&&m[1]>.03){y=m[0];grass=true;break}
          }
        }
        mesh.visible=grass;
        if(grass&&(mesh.position.x!==X||mesh.position.z!==Z||Math.abs(mesh.position.y-y)>.5)){
          mesh.geometry.instanceCount=mesh.geometry.attributes.aRoot.count;mesh.position.set(X,y,Z);
        }
      }
    },
    dispose(){root.remove(group);chart.map.dispose();for(const c of chunks){c.mesh.geometry.dispose();c.mesh.material.dispose()}},
  };
}
