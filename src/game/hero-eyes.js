// Lykos' eyes, lashes and brows. The ball has a true bulge at the cornea; under it lies an iris with depth and fibres (made
// here by rule, no picture) and a dark rim; the lids' edges are read from the face itself whenever it moves, so shade,
// lash shadow and the line of tears lie where the lids are. The red flesh in the corner is modelled. Lashes and brows are single hairs
// that stand on the skin and go along with it. A lash hangs on the edge of its lid: its root is a place between two points of that
// edge, and it turns with the edge itself (which way the edge runs there, which way it faces), so that shut lids close in one row.
//
//   await heroEyes(ctx, H, face, {hair, level}) → {eyes, hairs, gaze, anchors, moved(), detail(n)}
//       face     the geometry of the head whose points the expressions move
//       gaze     {value: Vector3(shut 0..1, yaw to his left, pitch down)} radians
//       anchors  points of the head that lids' edges, lashes and brows are read from: they must move with every version of it
//       moved()  after the face or the lids have moved: a few numbers for each lash and brow hair go to the graphics card
//
// Sizes: a person's eye measures 24 mm, its iris 11.7 mm, the chamber before it 3 mm (Gray's Anatomy; Rüfer et al., Cornea 24, 2005);
// upper lashes 90 to 160, 8 to 12 mm, lower ones 75 to 80, 6 to 8 mm (Na et al., J. Korean Med. Sci. 21, 2006), shorter here as in his
// pictures. Number and place of each hair are chance, the same every time.
import * as T from 'three';
import {eyeGeometry} from './hero-head-data.js';
import {FRESH} from '../core/gl-own-normal.js';
import {lampsBelow,lampValues,sunAhead} from './hero-face-skin.js';

const {clamp,lerp,smoothstep:smooth}=T.MathUtils,half=T.DataUtils.toHalfFloat;
const chance=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// ---- the iris: round is across, pupil to rim is up. red: fibres, green: how deep, blue: how amber ----
let irisPicture=null;
function iris(){
  if(irisPicture)return irisPicture;
  const W=512,H=128,a=new Uint8Array(4*W*H),r=chance(5),grid=Float32Array.from({length:4096},r);
  // Noise that closes round the pupil: n waves to a turn.
  const at=(i,j,n)=>grid[((i%n+n)%n*31+j*57+n)%4096],noise=(u,v,n)=>{const x=u*n,i=Math.floor(x),j=Math.floor(v),f=x-i,g=v-j,s=f*f*(3-2*f),t=g*g*(3-2*g);return lerp(lerp(at(i,j,n),at(i+1,j,n),s),lerp(at(i,j+1,n),at(i+1,j+1,n),s),t)};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const v=y/(H-1),u=x/W+.010*(noise(x/W,v*3+40,14)-.5)*(1+v),ring=.27+.07*(noise(x/W,3,26)-.5)+.05*(noise(x/W,9,9)-.5);
    // Threads run outwards, thick ones made of thin ones; at the ring they knot, beyond it some part and leave a dark gap.
    const coarse=1-Math.abs(2*noise(u,v*1.6+7,58)-1),thin=1-Math.abs(2*noise(u,v*3+21,150)-1),hairs=noise(u,v*5+60,256);
    let fibre=.50*coarse**2+.34*thin**1.6+.16*hairs;
    const gap=smooth(noise(u*1,v*3.2+90,34),.60,.80)*smooth(v,ring-.02,ring+.06)*(1-smooth(v,.60,.86)),knot=Math.exp(-(((v-ring)/.045)**2)),bows=.5+.5*Math.sin((v*34+2.2*noise(x/W,2,11))*1.0);
    fibre=fibre*(1-.55*gap)+.30*knot*(.5+thin*.5)-.10*bows*smooth(v,.62,.78)*(1-smooth(v,.92,1));
    const o=4*(y*W+x);a[o]=255*clamp(fibre,0,1);a[o+1]=255*clamp(.62+.30*(coarse-.5)-.5*gap+.25*knot,0,1);a[o+2]=255*clamp((1-smooth(v,ring,ring+.30))*.9+.28*noise(u,v*2+130,17)*(1-v),0,1);a[o+3]=255;
  }
  const t=irisPicture=new T.DataTexture(a,W,H,T.RGBAFormat);t.wrapS=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}

// ---- where the lids stand: 48 places from corner to corner for each eye, height of the upper and the lower edge in radians ----
const PLACES=48,REACH=1.25;
function lidEdges(H,face){
  const p=face.attributes.position.array,data=new Uint16Array(4*PLACES*2),t=new T.DataTexture(data,PLACES,2,T.RGBAFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;
  // The upper edge is the front one, with the lashes; the lower is the inner one, a millimetre behind them: there the white ends and the tears stand.
  const loop=(list,e)=>({list,c:H.eyes[e].centre,az:new Float32Array(list.length),el:new Float32Array(list.length),far:new Float32Array(list.length)}),rings=['L','R'].map((s,e)=>[loop(H.loops['lidRing'+s],e),loop(H.loops['lidWet'+s],e)]);
  // A lid's edge is one soft line: the net that carries it has a point every millimetre and a half, and every one of them stood out as a corner in the tears.
  const rows=[0,1,2].map(()=>new Float32Array(PLACES)),even=(v,q)=>{let s=0,n=0;for(let k=-3;k<=3;k++){const j=q+k;if(j<0||j>=PLACES)continue;const w=4-Math.abs(k);s+=w*v[j];n+=w}return s/n},[tops,lows,fars]=rows;
  return {texture:t,rings,read(){
    for(const [e,[front,inner]] of rings.entries()){
      for(const {list,c,az,el,far} of [front,inner])for(let i=0;i<list.length;i++){const k=3*list[i],x=p[k]-c[0],y=p[k+1]-c[1],z=p[k+2]-c[2],f=x*x+z*z;az[i]=Math.atan2(x,z);el[i]=Math.atan2(y,Math.sqrt(f));far[i]=Math.sqrt(f+y*y)}
      for(let q=0;q<PLACES;q++){
        const a=(q+.5)/PLACES*2*REACH-REACH;let top=-9,low=9,r=0;
        for(const [{az,el,far},up] of [[front,true],[inner,false]])for(let i=0,n=az.length;i<n;i++){
          const j=i+1<n?i+1:0,u=az[i],v=az[j];if((u<=a)===(v<=a))continue;
          const w=(a-u)/(v-u),h=el[i]+(el[j]-el[i])*w;if(up){if(h>top)top=h}else if(h<low){low=h;r=far[i]+(far[j]-far[i])*w}
        }
        if(top<-8||low>8){const {az,el,far}=inner;let near=0;for(let i=1;i<az.length;i++)if(Math.abs(az[i]-a)<Math.abs(az[near]-a))near=i;top=low=el[near];r=far[near]}
        tops[q]=top;lows[q]=Math.min(low,top);fars[q]=r;
      }
      for(let q=0;q<PLACES;q++){const o=4*(e*PLACES+q),top=tops[q];data[o]=half(top);data[o+1]=half(Math.min(even(lows,q),top));data[o+2]=half(even(fars,q)*100);data[o+3]=0}
    }
    t.needsUpdate=true;
  }};
}

const eyeBody=/* glsl */`
  varying vec3 vBall,vHeadX,vHeadZ,vGaze;varying float vFlesh,vEye;uniform sampler2D irisMap,lidEdge;
  float eyeRough=.2,eyeShade=1.,eyeIris=0.,eyeWet=0.;vec3 eyeBump,eyeFlat,eyeAxis,eyeGlow=vec3(0.);
  float eHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float eNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eHash(i),eHash(i+vec2(1,0)),f.x),mix(eHash(i+vec2(0,1)),eHash(i+vec2(1,1)),f.x),f.y);}
  vec3 headward(vec3 v){vec3 x=normalize(vHeadX),z=normalize(vHeadZ);return vec3(dot(v,x),dot(v,cross(z,x)),dot(v,z));}
  vec3 lensward(vec3 v){vec3 x=normalize(vHeadX),z=normalize(vHeadZ);return x*v.x+cross(z,x)*v.y+z*v.z;}
  vec3 eyeColour(){
    vec3 s=normalize(vBall),v=headward(normalize(vViewPosition));
    float yaw=vGaze.y,down=vGaze.z,sy=sin(yaw),cy=cos(yaw),sp=sin(down),cp=cos(down),side=vEye<.5?1.:-1.;
    #define EYE_BACK(p) vec3(cy*p.x-sy*p.z,cp*p.y+sp*(sy*p.x+cy*p.z),cp*(sy*p.x+cy*p.z)-sp*p.y)
    #define EYE_ON(p) vec3(cy*p.x+sy*(cp*p.z+sp*p.y),cp*p.y-sp*p.z,cy*(cp*p.z+sp*p.y)-sy*p.x)
    vec3 d=EYE_BACK(s),e=EYE_BACK(v);
    float at=acos(clamp(d.z,-1.,1.))/IRIS_SIZE,w=clamp(fwidth(at),.004,.4),cornea=1.-smoothstep(.86,1.10,at);
    eyeAxis=lensward(EYE_ON(vec3(0.,0.,1.)));
    // The lids where this point of the ball lies.
    vec2 lid=texture2D(lidEdge,vec2(atan(s.x,s.z)/${(2*REACH).toFixed(2)}+.5,vEye*.5+.25)).rg;
    float el=asin(clamp(s.y,-1.,1.)),up=max(lid.x-el,0.),low=max(el-lid.y,0.),gap=max(lid.x-lid.y,0.);
    // The clear cap is steeper than the ball: its mirror runs ahead of the white's. Where it meets the white there is a shallow groove.
    vec3 n=normalize(vec3(d.xy*(1.+.70*cornea-.55*exp(-pow((at-1.06)/.10,2.))),max(d.z,.05)));
    float rim=sin(IRIS_SIZE),deep=.52*rim*max(0.,1.-.8*at*at);
    vec3 r=refract(-e,n,1./1.336);
    vec2 q=(d.xy+r.xy*deep/max(-r.z,.35))/rim;float a=length(q),turn=atan(q.y,q.x);
    float wide=.40;
    #if NUM_DIR_LIGHTS>0
      wide=mix(.44,.30,clamp(.4*dot(directionalLights[0].color,vec3(.333)),0.,1.));
    #endif
    float across=clamp((a-wide)/(1.-wide),0.,1.);
    // The seam behind the head of the angle would show as a line: the step from point to point is taken from q itself.
    vec2 uv=vec2(turn/6.2831853+.5+vEye*.37,across);float step_=length(fwidth(q))/max(a,.05);
    vec3 f=textureGrad(irisMap,uv,vec2(step_*.16,0.),vec2(0.,step_*a*.8)).rgb;
    vec3 colour=mix(vec3(.0200,.0080,.0042),vec3(.0520,.0205,.0092),clamp(f.r*f.r*1.5,0.,1.));
    colour=mix(colour,colour*vec3(1.30,1.14,.98)+vec3(.003,.001,0.),f.b*.75)*(.62+.55*f.g);
    colour*=mix(1.,.10,smoothstep(.72,1.0,a))*mix(.45,1.,smoothstep(0.,.10,across)); // the dark rim; the ruff of the pupil
    // Light that enters on one side is gathered on the other.
    #if NUM_DIR_LIGHTS>0
      vec3 sun=EYE_BACK(headward(directionalLights[0].direction));colour*=1.+.9*clamp(-dot(q,sun.xy),-.45,1.);
    #endif
    vec3 above=EYE_BACK(vec3(0.,.85,.5));colour*=1.+.65*clamp(-dot(q,above.xy),-.6,.8);
    colour*=smoothstep(wide-w*1.5,wide+w*1.5+.035,a);
    // The white is warm ivory, bluish where it is thin beside the iris, veined and red towards the corners.
    float corner=smoothstep(.20,.80,abs(s.x)),out_=s.x*side;
    vec2 k=vec2(s.y*9.+eNoise(s.xy*14.+vEye*9.)*1.6,s.x*4.);
    float vein=pow(1.-abs(2.*eNoise(k*vec2(2.1,1.))-1.),9.)+.7*pow(1.-abs(2.*eNoise(k*vec2(4.6,1.8)+7.)-1.),11.)+.5*pow(1.-abs(2.*eNoise(k*vec2(9.,3.)+17.)-1.),12.);
    vec3 white=mix(vec3(.262,.224,.196),vec3(.285,.166,.124),clamp(.42*corner*corner+.40*vein*(.15+corner),0.,.75));
    white*=mix(vec3(1.),vec3(.56,.48,.44),smoothstep(.20,.84,abs(s.x))); // it curves away into the corners
    white=mix(white,vec3(.242,.236,.230),.30*exp(-pow((at-1.12)/.10,2.)));
    // Towards the nose the white runs out into the red flesh of the corner, without a border.
    vec3 off=(s*BALL-vec3(CORNER.x*side,CORNER.yz))/CORNER_WIDE;white=mix(white,FLESH,max(.75*smoothstep(.50,.80,-out_),1.-smoothstep(.95,2.5,length(off))));
    white=mix(white,vec3(.38,.165,.125),.50*exp(-low/.026)+.42*exp(-up/.05)); // the lids' red through the wet edge
    eyeIris=1.-smoothstep(1.-w,1.08+w,at);
    vec3 c=mix(white,colour,eyeIris);
    // The lid and its lashes keep the light of the sky from the ball: a soft shade, deep under the upper lid.
    eyeShade=(1.-.70*exp(-pow(up/.135,1.35)))*(1.-.22*exp(-low/.050))*mix(.62,1.,smoothstep(.02,.36,gap));
    eyeWet=1.-smoothstep(.014,.050,low);
    float ripple=eNoise(s.xy*vec2(70.,55.))-.5;
    vec3 bump=EYE_ON(n);bump=normalize(bump+(1.-cornea)*.10*vec3(ripple,eNoise(s.yx*60.+9.)-.5,0.));
    // Tears stand along the lower lid, a round bead that catches the light from above.
    bump=normalize(mix(bump,normalize(vec3(s.x*.5,.85-9.*low,.60)),.85*eyeWet));
    eyeRough=mix(mix(.24,.095,cornea),.13,eyeWet);
    eyeBump=lensward(bump);eyeFlat=lensward(normalize(mix(s,vec3(0.,.08,1.),.35)));
    // The strip of tears itself: from the ball, whose way it faces there, it climbs up the lid's edge and faces the sky.
    if(vFlesh>1.5){float climb=length(vBall)/BALL-1.;eyeWet=smoothstep(.12,.42,climb)*smoothstep(.88,.55,climb);eyeRough=mix(eyeRough,.12,eyeWet);eyeBump=lensward(normalize(mix(s,vec3(0.,1.,.42),smoothstep(0.,.9,climb))));c=mix(c,vec3(.300,.135,.100),smoothstep(.12,.70,climb));}
    return c;
  }
`;
/** Tears stand along the lower lid from corner to corner: a strip a third of a millimetre high that hides where ball and lid cut into each other. Its points find the lid's edge in the picture of the edges. */
const tears=/* glsl */`
  if(flesh>1.5){ // a tenth of a millimetre clear of the flat faces of the ball
    vec4 edge_=texture2D(lidEdge,vec2(ball.x/${(2*REACH).toFixed(2)}+.5,eye*.5+.25));float open_=smoothstep(.03,.16,edge_.x-edge_.y),r_=.0127;
    float el_=edge_.y+(ball.y<.5?.030*open_:-.012),far_=ball.y<.5?r_+.00011:max(edge_.z*.01,r_)+.00004;vec3 to_=vec3(sin(ball.x)*cos(el_),sin(el_),cos(ball.x)*cos(el_));
    transformed=position+to_*far_;vBall=to_*r_*(1.+ball.y);
  }
`;
const eyeDirect=/* glsl */`
  void RE_Direct_Eye(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
    vec3 l=directLight.direction,body=material.diffuseContribution*RECIPROCAL_PI;
    // The white is lit from within like skin; the iris lies flat behind its window.
    vec3 round_=pow(saturate((vec3(dot(eyeFlat,l))+vec3(.34,.24,.20))/vec3(1.34,1.24,1.20)),vec3(1.25));float flat_=saturate(dot(eyeAxis,l)*1.1+.05);
    reflectedLight.directDiffuse+=directLight.color*body*mix(round_,vec3(flat_),eyeIris)*mix(1.,eyeShade,.85);
    float nl=saturate(dot(geometryNormal,l)),nv=saturate(dot(geometryNormal,geometryViewDir))+.001;vec3 h=normalize(l+geometryViewDir);
    float nh=saturate(dot(geometryNormal,h)),a=max(material.roughness*material.roughness,.004);
    // The moon leaves the mirror of the eye to a lamp that is near.
    float alone=1.;if(lampCount>0){Fire f=fireAt(0,geometryPosition);alone=1.-smoothstep(.02,.25,dot(f.colour*f.under,vec3(.333)));}
    reflectedLight.directSpecular+=alone*directLight.color*nl*min(D_GGX(a,nh)*V_GGX_SmithCorrelated(a,nl,nv),46.)*F_Schlick(vec3(.028),1.,saturate(dot(geometryViewDir,h)))*smoothstep(.10,.45,eyeShade+eyeWet*.3);
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Eye
`;

/** Where the red flesh in the corner of an eye lies, from the middle of the ball, and how large it is. */
const CORNER=[.0034,.0028,.0018],corner=(H,e)=>new T.Vector3().fromArray(H.position,3*H.marks['eyeIn'+(e?'R':'L')]).sub(new T.Vector3().fromArray(H.eyes[e].centre)).add(new T.Vector3((e?-1:1)*.0034,-.0002,-.0024));
/** Both balls and the flesh in their inner corners as one mesh. The balls stand still; the shader turns the iris on them. */
function balls(H){
  const one=eyeGeometry(H),n=one.attributes.position.count,P=[],N=[],B=[],F=[],E=[],I=[],v=new T.Vector3();
  for(const [e,eye] of H.eyes.entries()){
    const base=P.length/3,q=one.attributes.position.array,m=one.attributes.normal.array;
    for(let i=0;i<n;i++){for(let k=0;k<3;k++){B.push(q[3*i+k]);P.push(q[3*i+k]+eye.centre[k]);N.push(m[3*i+k])}F.push(0);E.push(e)}
    // The back of the ball is never seen; what is saved there pays for the tears.
    const back=i=>q[3*i+2]<-.10*eye.r,ix=one.index.array;for(let t=0;t<ix.length;t+=3)if(!(back(ix[t])&&back(ix[t+1])&&back(ix[t+2])))I.push(base+ix[t],base+ix[t+1],base+ix[t+2]);
    // The caruncle: a small red swelling where the lids meet at the nose.
    const s=e?-1:1,at=corner(H,e),R=CORNER,start=P.length/3,U=8,V=4;
    for(let j=0;j<=V;j++)for(let i=0;i<U;i++){
      const t=j/V*Math.PI,f=i/U*2*Math.PI,x=Math.sin(t)*Math.cos(f),y=Math.sin(t)*Math.sin(f),z=Math.cos(t),l=1+.10*Math.sin(5*f+2*t)*Math.sin(t);
      v.set(at.x+R[0]*x*l,at.y+R[1]*y*l,at.z+R[2]*z);B.push(v.x,v.y,v.z);P.push(v.x+eye.centre[0],v.y+eye.centre[1],v.z+eye.centre[2]);v.set(x/R[0],y/R[1],z/R[2]).normalize();N.push(v.x,v.y,v.z);F.push(1);E.push(e);
      if(j<V){const a=start+j*U+i,b=start+j*U+(i+1)%U;I.push(a,a+U,b,b,a+U,b+U)}
    }
  }
  for(const [e,eye] of H.eyes.entries()){
    const start=P.length/3,U=56;for(let i=0;i<=U;i++)for(const k of [0,1]){P.push(...eye.centre);N.push(0,0,1);B.push((i/U*2-1)*1.12,k,0);F.push(2);E.push(e);if(i<U&&k){const a=start+2*i;I.push(a,a+1,a+2,a+2,a+1,a+3)}}
  }
  // From nine metres on a cap of forty triangles is an eye: the shader lays iris, white and the lid's shade on it as on the round ball.
  const near=I.length,U=8;
  for(const [e,eye] of H.eyes.entries()){
    const start=P.length/3,add=(t,f)=>{v.set(Math.sin(t)*Math.cos(f),Math.sin(t)*Math.sin(f),Math.cos(t));N.push(v.x,v.y,v.z);v.multiplyScalar(eye.r);B.push(v.x,v.y,v.z);P.push(v.x+eye.centre[0],v.y+eye.centre[1],v.z+eye.centre[2]);F.push(0);E.push(e)};
    add(0,0);for(const t of [.45,.85,1.25])for(let i=0;i<U;i++)add(t,i/U*2*Math.PI);
    for(let i=0;i<U;i++){const a=start+1+i,b=start+1+(i+1)%U;I.push(start,a,b);for(const q of [0,U])I.push(a+q,a+q+U,b+q,b+q,a+q+U,b+q+U)}
  }
  one.dispose();const g=new T.BufferGeometry(),k=F.length,set=(name,a,w,A=Float32Array,norm=false)=>g.setAttribute(name,new T.BufferAttribute(A.from(a),w,norm));
  set('position',P,3);set('normal',N,3);set('ball',B,3);set('flesh',F,1);set('eye',E,1);set('skinIndex',new Uint8Array(4*k),4,Uint8Array);const W=new Uint8Array(4*k);for(let i=0;i<k;i++)W[4*i]=255;set('skinWeight',W,4,Uint8Array,true);g.setIndex(I);g.setDrawRange(0,near);g.userData.near=near;return g;
}

// ---- lashes and brows ----
const BLOCK=64;
/** One edge of a lid, from the corner at the nose outwards: at each of its points which way it runs (X), which way it faces, away from the ball (O), and what is up for it (Y). */
class Edge{
  constructor(list,centre,upper){this.list=list;this.c=centre;this.upper=upper;const n=list.length;this.x=new Float32Array(3*n);this.o=new Float32Array(3*n)}
  read(p){
    const {list,c,x,o}=this,n=list.length;
    // Over two points to each side: the edge is a curve, not a row of straight pieces, and the lashes on it must not part in tufts.
    for(let i=0;i<n;i++){let l=0,m=0;for(let k=0;k<3;k++){let d=0;for(const w of [1,2])d+=p[3*list[Math.min(n-1,i+w)]+k]-p[3*list[Math.max(0,i-w)]+k];x[3*i+k]=d;l+=d*d;o[3*i+k]=d=p[3*list[i]+k]-c[k];m+=d*d}l=Math.sqrt(l)||1;m=Math.sqrt(m)||1;for(let k=0;k<3;k++){x[3*i+k]/=l;o[3*i+k]/=m}}
    return this;
  }
  frame(j,f,X,O,Y){
    const {x,o}=this,i=3*j;X.set(lerp(x[i],x[i+3],f),lerp(x[i+1],x[i+4],f),lerp(x[i+2],x[i+5],f)).normalize();O.set(lerp(o[i],o[i+3],f),lerp(o[i+1],o[i+4],f),lerp(o[i+2],o[i+5],f));
    O.addScaledVector(X,-O.dot(X)).normalize();Y.crossVectors(O,X);if(Y.y<0)Y.negate();
  }
}
/** Every hair: its root on the skin (two points of the head and the share between them), its line in the resting face, its width. */
async function growHairs(H,face,breath){
  const r=chance(23),out=[],edges_=out.edges=[],p=H.position,V=()=>new T.Vector3(),pt=i=>V().fromArray(p,3*i),gauss=()=>(r()+r()+r()+r()-2)*.9;
  for(const [e,eye] of H.eyes.entries()){
    const side=e?'R':'L',s=e?-1:1,c=V().fromArray(eye.centre),ring=[...H.loops['lidRing'+side]],n=ring.length,az=ring.map(i=>s*Math.atan2(p[3*i]-c.x,p[3*i+2]-c.z)),inner=az.indexOf(Math.min(...az)),outer=az.indexOf(Math.max(...az));
    const way=(a,b,d)=>{const l=[];for(let i=a;;i=(i+d+n)%n){l.push(ring[i]);if(i===b)return l}},mid=l=>l.reduce((a,i)=>a+p[3*i+1],0)/l.length,A=way(inner,outer,1),B=way(inner,outer,-1),[top,low]=mid(A)>mid(B)?[A,B]:[B,A];
    for(const [edge,upper] of [[top,true],[low,false]]){
      const q=edge.map(pt),len=[0];for(let i=1;i<q.length;i++)len.push(len[i-1]+q[i].distanceTo(q[i-1]));
      const all=len.at(-1),count=upper?250:84,E=new Edge(edge,eye.centre,upper).read(p),X=V(),O=V(),Y=V(),group=edges_.push(E)-1;let clump=null;
      for(let k=0;k<count;k++){
        // None at the pouch of the tears; there and at the outer end they are short.
        const t=clamp((k+.5+.8*(r()-.5))/count,0,1),u=lerp(upper?.205:.26,upper?.945:.94,t),d=u*all;let j=0;while(j<len.length-2&&len[j+1]<d)j++;const f=(d-len[j])/(len[j+1]-len[j]);
        const root=q[j].clone().lerp(q[j+1],f);E.frame(j,f,X,O,Y);if(X.x*s<0)X.negate(); // X along the edge outwards, O away from the ball, Y up
        // Longest a little outside the middle; two or three rows, and hairs that lean a little to a neighbour.
        const long=(upper?.0074:.0034)*(.50+.50*Math.sin(Math.PI*clamp(u*.86+.10,0,1)))*(upper?(.74+.36*r())*(.42+.58*smooth(u,.20,.48))*(1-.42*smooth(u,.74,.95)):.5+.6*r()),fan=(u-.46)*(upper?u<.46?.34:.26:.8)+(upper?.055:.20)*gauss();
        if(!clump||r()<.36)clump={u:u+.009,fan};const lean=lerp(fan,clump.fan+(clump.u-u)*5,upper?.22:.35),lift=upper?.52+.08*gauss():-.40+.18*gauss(),dip=upper?-.20:-.12,row=r()*r();
        const from=root.clone().addScaledVector(O,upper?.00004+.00016*row:.00008).addScaledVector(Y,upper?.00002+.00021*row:-.00004-.00019*row),line=[];
        for(let i=0;i<5;i++){const w=i/4,b=w*w;line.push(from.clone().addScaledVector(O,long*(w*.94-.20*b)).addScaledVector(Y,long*(dip*w+lift*b)).addScaledVector(X,long*lean*(.35*w+.65*b)))}
        out.push({kind:upper?0:1,eye:e,a:edge[j],b:edge[j+1],f,edge:group,j,root,line,wide:upper?.000100:.000050,n:O.clone(),tone:.75+.5*r()});
      }
    }
  }
  // Brows: along `grow`, lying on the skin, tips a little off it; thick at the nose, thin at the temple, a few strays.
  // The stubble is grown with his hair (hero-hair.js); what is finer lies in the picture of the skin.
  const skin=H.tier.near.parts[0],ix=H.a.index,normal=i=>V().fromArray(H.normal,3*i);
  function spread(weight,power){
    const areas=[],used=new Set();let sum=0;
    for(let i=skin.start;i<skin.start+skin.count;i+=3){const t=[ix[i],ix[i+1],ix[i+2]],w=(weight(t[0])+weight(t[1])+weight(t[2]))/3;if(w<.12)continue;const [a,b,c]=t.map(pt);sum+=b.clone().sub(a).cross(c.clone().sub(a)).length()*w**power;areas.push([sum,t]);t.forEach(j=>used.add(j))}
    return {areas,used,pick(){
      const x=r()*sum;let lo=0,hi=areas.length-1;while(lo<hi){const m=lo+hi>>1;areas[m][0]<x?lo=m+1:hi=m}
      const t=areas[lo][1];let a=r(),b=r();if(a+b>1){a=1-a;b=1-b}return {t,root:pt(t[0]).multiplyScalar(1-a-b).addScaledVector(pt(t[1]),a).addScaledVector(pt(t[2]),b),w:weight(t[0])*(1-a-b)+weight(t[1])*a+weight(t[2])*b};
    }};
  }
  const brow=spread(i=>H.a.brow[i]/255,1.1),near=[],seen=brow.used;
  for(let i=skin.start;i<skin.start+skin.count;i++){const k=ix[i];if(!seen.has(k)&&Math.abs(p[3*k+1]-1.704)<.022&&p[3*k+2]>.05)seen.add(k)}near.push(...seen);
  const close=v=>{let best=near[0],d=1e9;for(const i of near){const e=(p[3*i]-v.x)**2+(p[3*i+1]-v.y)**2+(p[3*i+2]-v.z)**2;if(e<d){d=e;best=i}}return best};
  await breath();
  for(let k=0;k<2100&&brow.areas.length;k++){
    if(k%200===199)await breath();
    const {t,root,w}=brow.pick(),g=V().fromArray(H.a.grow,3*t[0]).normalize(),m=normal(t[0]),x2=V().crossVectors(m,g).normalize(),turn=.18*gauss()+(r()<.03?.4*gauss():0),along=clamp((Math.abs(root.x)-.012)/.045,0,1),long=(.0070-.0012*along)*(.60+.5*r())*(.45+.55*w)*(.58+.42*smooth(along,.02,.22));g.addScaledVector(x2,turn).normalize();
    const line=[];let at=root.clone();const lift=.00016+.0005*r();
    for(let i=0;i<4;i++){const w=i/3;if(i)at.addScaledVector(g,long/3);const j=close(at),nn=normal(j),h=at.clone().sub(pt(j)).dot(nn),want=.00005+lift*Math.sin(Math.min(1,w*1.25)*Math.PI*.62)+.0002*w;at.addScaledVector(nn,want-h);g.addScaledVector(nn,-g.dot(nn)).addScaledVector(V().set(0,-.10,0),w*.4).normalize();line.push(at.clone())}
    out.push({kind:2,eye:0,a:t[0],b:t[1],f:.5,root,line,wide:.000074*(.7+.5*r())*(.7+.3*Math.min(1,2*w)),n:m,tone:.62+.66*r()});
  }
  // In any order, so that a part of the list is a thinner growth of all of them.
  for(let i=out.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out;
}
const Z_=new T.Vector3();
function hairMesh(H,face,hairs){
  let points=0,quads=0;for(const h of hairs){points+=2*h.line.length;quads+=h.line.length-1}
  const P=new Float32Array(3*points),D=new Float32Array(3*points),N=new Float32Array(3*points),R=new Float32Array(3*points),K=new Float32Array(4*points),W=new Uint8Array(4*points),I=new Uint16Array(6*quads),d=new T.Vector3();let v=0,q=0;const ends=[];
  for(const [id,h] of hairs.entries()){
    const n=h.line.length;
    for(let i=0;i<n;i++){
      const a=h.line[Math.max(0,i-1)],b=h.line[Math.min(n-1,i+1)],w=i/(n-1),taper=h.wide*(1-w**1.6*.88);d.copy(b).sub(a).normalize();
      for(const s of [-1,1]){h.line[i].toArray(P,3*v);d.toArray(D,3*v);h.n.toArray(N,3*v);h.root.toArray(R,3*v);K[4*v]=s;K[4*v+1]=taper;K[4*v+2]=id;K[4*v+3]=h.tone*(h.kind>1?1:.55)*(1+(h.kind>1?.35:0)*w);W[4*v]=255;v++}
      if(i<n-1){const o=v-2;I.set([o,o+1,o+2,o+2,o+1,o+3],q);q+=6}
    }
    ends.push(q);
  }
  const g=new T.BufferGeometry();for(const [k,a,w] of [['position',P,3],['along',D,3],['normal',N,3],['root',R,3],['strand',K,4]])g.setAttribute(k,new T.BufferAttribute(a,w));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(4*points),4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4,true));g.setIndex(new T.BufferAttribute(I,1));
  // Two points of this picture for each hair: how far its root has gone (mm), and how it has turned (a quaternion).
  const rows=Math.ceil(hairs.length/BLOCK),data=new Uint16Array(8*BLOCK*rows),t=new T.DataTexture(data,2*BLOCK,rows,T.RGBAFormat,T.HalfFloatType);t.needsUpdate=true;
  const p=face.attributes.position.array,p0=H.position,lashes=[],X=new T.Vector3(),O=new T.Vector3(),Y=new T.Vector3(),M=new T.Matrix4(),q0=new T.Quaternion(),q1=new T.Quaternion(),ONE=half(1),height=o=>Math.atan2(o.y,o.z);
  for(let i=0;i<hairs.length;i++){const h=hairs[i];data[8*i+7]=ONE;if(h.kind>1)continue;hairs.edges[h.edge].frame(h.j,h.f,X,O,Y);const back=new T.Quaternion().setFromRotationMatrix(M.makeBasis(X,Y,Z_.crossVectors(X,Y))).conjugate();lashes.push({h,i,back,high:height(O),fell:0})}
  // About which line in the head a lash swings: across its own way, or those at the outer end, which point to the side, would only turn on the spot and stand out behind the corner.
  for(const l of lashes){const {line}=l.h,d=line.at(-1).clone().sub(line[0]);l.axis=new T.Vector3(d.z,0,-d.x).normalize().applyQuaternion(l.back)}
  const fell=hairs.edges.map(()=>0),many=hairs.edges.map((_,k)=>Math.max(1,lashes.filter(l=>l.h.edge===k).length));
  const went=new Float32Array(3*hairs.length).fill(9);
  const move=(lids=true)=>{
    let any=false;
    for(let i=0;i<hairs.length;i++){const h=hairs[i],a=3*h.a,b=3*h.b,f=h.f;if(!lids&&h.kind<2)continue;for(let k=0;k<3;k++){const d=((p[a+k]-p0[a+k])*(1-f)+(p[b+k]-p0[b+k])*f)*1000;if(Math.abs(d-went[3*i+k])>.01){went[3*i+k]=d;data[8*i+k]=half(d);any=true}}}
    if(!lids){if(any)t.needsUpdate=true;return}
    fell.fill(0);for(const e of hairs.edges)e.read(p);
    for(const l of lashes){const {h}=l;hairs.edges[h.edge].frame(h.j,h.f,X,O,Y);l.now??=new T.Quaternion();l.now.setFromRotationMatrix(M.makeBasis(X,Y,Z_.crossVectors(X,Y)));(l.x??=new T.Vector3()).copy(l.axis).applyQuaternion(l.now);l.fell=l.high-height(O);fell[h.edge]+=l.fell/many[h.edge]}
    for(const l of lashes){
      // The lid's edge rolls over as it comes down, most on the first half of its way: when he looks to the ground the lashes hang before the eye as a fringe and
      // are not seen end-on as one black line. Near the corners, where the edge hardly falls, they go with their neighbours.
      const {h,i}=l,way=h.kind===0?lerp(l.fell,fell[h.edge],.8):0,roll=.66*smooth(way,.05,.36)+Math.max(0,1.0*(way-l.fell));q1.copy(l.now).multiply(l.back);if(h.kind===0&&roll)q1.premultiply(q0.setFromAxisAngle(l.x,roll));
      data[8*i+4]=half(q1.x);data[8*i+5]=half(q1.y);data[8*i+6]=half(q1.z);data[8*i+7]=half(q1.w);
    }
    t.needsUpdate=true;
  };
  return {g,texture:t,move,ends};
}

export async function heroEyes(ctx,H,face,{hair,level='high',map,quick={value:0}}){
  const eye=H.eyes[0],size=Math.asin(eye.iris/eye.r),gaze={value:new T.Vector3()},edges=lidEdges(H,face),head=ctx.bone('Head'),bones=()=>new T.Skeleton([head],[ctx.inverse(head)]);
  const material=new T.MeshStandardMaterial({name:'eyes',roughness:.2});
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{eyeGaze:gaze,irisMap:{value:iris()},lidEdge:{value:edges.texture},eyeQuick:quick},lampValues());
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 eyeGaze;uniform sampler2D lidEdge;attribute vec3 ball;attribute float flesh,eye;varying vec3 vBall,vHeadX,vHeadZ,vGaze;varying float vFlesh,vEye;'+sunAhead.declare)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvBall=ball;'+tears+'vFlesh=flesh;vEye=eye;vGaze=eyeGaze;vHeadX=normalMatrix*vec3(skinMatrix[0]);vHeadZ=normalMatrix*vec3(skinMatrix[2]);').replace('#include <shadowmap_vertex>','#include <shadowmap_vertex>\n'+sunAhead.write);
    const at=corner(H,0);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nuniform float eyeQuick;\n#define IRIS_SIZE ${size.toFixed(4)}\n#define BALL ${eye.r.toFixed(5)}\n#define CORNER vec3(${at.toArray().map(q=>q.toFixed(5))})\n#define CORNER_WIDE vec3(${CORNER})\n#define FLESH vec3(.355,.128,.092)`)
      .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+eyeBody)
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+lampsBelow+eyeDirect)
      .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+sunAhead.read)
      .replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb=eyeColour();
        if(vFlesh>.5&&vFlesh<1.5){diffuseColor.rgb=FLESH*mix(.62,1.,smoothstep(.1,.8,normalize(vNormal).z));eyeIris=0.;eyeRough=.34;eyeShade=mix(.66,eyeShade,.5);eyeWet=0.;}`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vFlesh>.5&&vFlesh<1.5){eyeBump=normal;eyeFlat=eyeAxis=normalize(normal+lensward(normalize(vBall)));}normal=normalize(eyeBump);')
      .replace('#include <lights_physical_fragment>','roughnessFactor=eyeRough;\n#include <lights_physical_fragment>')
      .replace('#include <lights_fragment_end>',`vec3 eyeKeep=normal;normal=normalize(mix(eyeFlat,eyeAxis,eyeIris));
        #include <lights_fragment_end>
        normal=eyeKeep;
        // Clouds, walls and bright ground stand as a soft window in every cornea, in the shade as well; lashes hang into it from above.
        // Four neighbouring points know more of the light round about than one (see hero-face-skin.js).
        vec3 eyeRound=reflectedLight.indirectDiffuse/max(material.diffuseContribution,vec3(.006));vec2 eyeCorner=.5-mod(floor(gl_FragCoord.xy),2.);
        eyeRound+=eyeCorner.x*dFdx(eyeRound);eyeRound+=eyeCorner.y*dFdy(eyeRound);eyeRound=max(eyeRound,vec3(0.));reflectedLight.indirectDiffuse=eyeRound*material.diffuseContribution;
        vec3 eyeUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,eyeSide=normalize(cross(eyeUp,vec3(0.,0.,1.))+vec3(1e-4)),eyeBright=vec3(0.),m=reflect(-geometryViewDir,normal);
        float high=dot(m,eyeUp),aside=dot(m,eyeSide),mirror=.028+.6*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
        // There is sky on both sides of him: the window stands on the one to which the eye is turned, so that no look is without its light.
        // It lies beside the pupil, a little above its middle, where neither lid nor lash reaches.
        float window_=smoothstep(1.18,.62,length(vec2((aside-clamp(.42+1.6*min(0.,dot(eyeAxis,eyeSide)+.05),-.42,.42))/.25,(high-.28)/.27)));
        float still_=1.-vGaze.x,alone=1.;if(lampCount>0){Fire f=fireAt(0,-vViewPosition);alone=1.-smoothstep(.02,.25,dot(f.colour*f.under,vec3(.333)));}
        reflectedLight.indirectDiffuse*=eyeShade*mix(mix(vec3(2.55,2.30,2.06),vec3(3.3,2.75,2.25),eyeIris),vec3(2.2,1.3,.95),(step(.5,vFlesh)-step(1.5,vFlesh))); // lids and socket throw warm light on the ball
        // In the sun the cheek below, the nose and the bright ground throw light into the socket: as much as falls on his cheek at this moment.
        #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
          eyeBright=directionalLights[0].color*sunOnCheek(vSunAhead);reflectedLight.indirectDiffuse+=eyeBright*material.diffuseContribution*eyeShade*vec3(.150,.105,.076);
        #endif
        // Brow and lid stand before most of the sky: a blue half of it in a brown iris would be a blue eye.
        const vec3 eyeSees=vec3(.2126,.7152,.0722);eyeRound=mix(vec3(dot(eyeRound,eyeSees)),eyeRound,.45);
        reflectedLight.indirectSpecular=mix(vec3(dot(reflectedLight.indirectSpecular,eyeSees)),reflectedLight.indirectSpecular,.40)*eyeShade*eyeShade*mix(.8,.42,eyeIris)*(1.-.75*(step(.5,vFlesh)-step(1.5,vFlesh)));
        reflectedLight.indirectSpecular+=still_*eyeBright*vec3(.084,.081,.076)*window_*smoothstep(.17,.11,eyeRough)*smoothstep(.12,.45,eyeShade);
        reflectedLight.indirectSpecular+=eyeRound*still_*(window_*.52*smoothstep(.17,.11,eyeRough)*smoothstep(.12,.45,eyeShade)+mirror*.55*smoothstep(-.05,.45,high)*eyeShade+eyeWet*mix(.13,.03+.15*pow(eNoise(normalize(vBall).xz*vec2(26.,9.)),1.6),smoothstep(1.4,1.6,vFlesh))*smoothstep(.1,.7,high));
        // A flame stands in the eye, and by its light the soft window of the sky does not: that later pass would light it up as a second point, and the bead of tears as a row of sparks.
        reflectedLight.indirectSpecular*=mix(.10,1.,alone);
        // One, the strongest: two points of light in an eye are the eye of a doll.
        Fire flame;float most=0.;
        for(int i=0;i<3;i++){if(i>=lampCount)break;Fire f=fireAt(i,-vViewPosition);float s_=dot(f.colour*f.under,vec3(.333))*smoothstep(-.1,.4,dot(eyeAxis,f.way));if(s_>most){most=s_;flame=f;}}
        if(most>0.){
          float nl=saturate(dot(normal,flame.way)),nv=saturate(dot(normal,geometryViewDir))+.001;vec3 h=normalize(flame.way+geometryViewDir);
          float a=max(material.roughness*material.roughness,.012);
          reflectedLight.directSpecular+=still_*flame.colour*flame.under*nl*min(D_GGX(a,saturate(dot(normal,h)))*V_GGX_SmithCorrelated(a,nl,nv),40.)*.03*smoothstep(.10,.45,eyeShade+eyeWet*.3)*(1.-eyeWet)*(1.-step(1.5,vFlesh));
        }`)
      .replace('#include <opaque_fragment>','outgoingLight*=lampEase;\n#include <opaque_fragment>')
      .replace('#include <dithering_fragment>',`#include <dithering_fragment>\nif(eyeQuick>.5){${FRESH}}`);
  };
  material.customProgramCacheKey=()=>'hero-eyes';
  const eyes=ctx.put(balls(H),material,'hero-eyes',bones()),plain=level==='light';
  // ---- the hairs: ribbons that turn to the lens, never thinner than a point of the picture, but then as faint as they are thin
  await ctx.breath();const list=plain?[]:await growHairs(H,face,ctx.breath);await ctx.breath();const made=plain?null:hairMesh(H,face,list),tall={value:1/1000};let hairs=null;await ctx.breath();
  if(made){
    const m=new T.MeshStandardMaterial({name:'lashes',color:0xffffff,roughness:.6,transparent:true,depthWrite:false,side:T.DoubleSide,
      // The fourth channel of the picture carries the slope of the skin below for the lamps (gl-own-normal.js): a hair leaves it alone, or the lamplight breaks up into sparks along brow and lid.
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{hairMove:{value:made.texture},hairTint:hair,hairTall:tall});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform highp sampler2D hairMove;uniform float hairTall;attribute vec3 along,root;attribute vec4 strand;varying vec2 vStrand;varying float vCover;varying vec3 vHeadWay;')
        .replace('#include <begin_vertex>',`vHeadWay=normalMatrix*vec3(skinMatrix[2]);int hairAt=int(strand.z+.5);ivec2 hairOf=ivec2(2*(hairAt%${BLOCK}),hairAt/${BLOCK});vec3 go=texelFetch(hairMove,hairOf,0).xyz;vec4 hq=texelFetch(hairMove,hairOf+ivec2(1,0),0);hq/=length(hq);
          vec3 off=position-root,way_=along;off+=2.*cross(hq.xyz,cross(hq.xyz,off)+hq.w*off);way_+=2.*cross(hq.xyz,cross(hq.xyz,way_)+hq.w*way_);
          vec3 transformed=root+off+go*.001;`)
        .replace('#include <project_vertex>',`#include <project_vertex>
          vec3 wayV=normalize((modelViewMatrix*vec4((bindMatrixInverse*skinMatrix*bindMatrix*vec4(way_,0.)).xyz,0.)).xyz),across=normalize(cross(wayV,-mvPosition.xyz)+vec3(1e-6));
          float point=-mvPosition.z*hairTall/projectionMatrix[1][1],own=.5*strand.y,shown=max(own,.62*point);
          mvPosition.xyz+=across*strand.x*shown;gl_Position=projectionMatrix*mvPosition;vStrand=vec2(strand.x,strand.w);vCover=min(1.,own/shown*1.25);`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 hairTint;varying vec2 vStrand;varying float vCover;varying vec3 vHeadWay;')
        .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=hairTint*vStrand.y*.42;diffuseColor.a*=vCover*(1.-.35*vStrand.x*vStrand.x);')
        // A ribbon has two sides, a hair has none: it is lit as the skin it lies on, never as if turned round.
        .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
        .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor*=.35;material.specularF90*=.3;')
        // His own head lies in the sun's map a hand's breadth too coarse: with a sun behind him his forehead was dark and the hairs of the brows on it, a hair higher, shone like straw. What comes from
        // behind the plane of his face does not reach them, and what grazes the skin only a little.
        .replace('#include <lights_physical_pars_fragment>',`#include <lights_physical_pars_fragment>
          void RE_Direct_Brow(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
            IncidentLight l=directLight;l.color*=smoothstep(.05,.42,dot(l.direction,normalize(vHeadWay)))*smoothstep(.02,.30,dot(geometryNormal,l.direction));
            RE_Direct_Physical(l,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          }
          #undef RE_Direct
          #define RE_Direct RE_Direct_Brow`)
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=.12;');
    };
    m.customProgramCacheKey=()=>'hero-lashes';
    hairs=ctx.put(made.g,m,'hero-lashes',bones());hairs.renderOrder=3;hairs.receiveShadow=true;hairs.userData.strands={list,moves:made.texture};const size_=new T.Vector2();
    hairs.onBeforeRender=renderer=>{const t=renderer.getRenderTarget();tall.value=2/(t?t.height:renderer.getDrawingBufferSize(size_).y)};
  }
  // Most of what a face does in talk leaves the lids alone: their table and the lashes on them are worked out again only when they have moved.
  const rims=['lidRingL','lidRingR','lidWetL','lidWetR'].flatMap(k=>[...H.loops[k]]),stood=new Float32Array(3*rims.length).fill(9),place=face.attributes.position;
  const stirred=()=>{const p=place.array;let far=0;for(let j=0;j<rims.length;j++){const i=3*rims[j];for(let k=0;k<3;k++)far=Math.max(far,Math.abs(stood[3*j+k]-p[i+k]))}if(far<2e-5)return false;for(let j=0;j<rims.length;j++)for(let k=0;k<3;k++)stood[3*j+k]=p[3*rims[j]+k];return true}; // a fiftieth of a millimetre
  return {eyes,hairs,gaze,count:list.length,anchors:[...new Set([...rims,...list.flatMap(h=>[h.a,h.b])])],moved(){const lids=stirred();if(lids)edges.read();made?.move(lids)},
    detail(n){const g=eyes.geometry,{near}=g.userData;n<2?g.setDrawRange(0,near):g.setDrawRange(near,g.index.count-near);if(hairs){hairs.visible=n<2;hairs.geometry.setDrawRange(0,made.ends[n===0?list.length-1:list.length>>1])}}};
}
