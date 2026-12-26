// Living eyes, drawn by rule on the ball instead of from a picture: the iris
// lies under a clear cornea, so it shifts as you walk past; lids and lashes
// shade the white; tears stand along the lower lid; and gaze, blink and the
// small jumps of attention move them. A person's eye measures 24 mm across, its
// iris 11.7 mm, its chamber 3 mm deep (Gray's Anatomy; Rüfer et al., "White-to-
// white corneal diameter", Cornea 24, 2005).
import * as T from 'three';

const clamp=T.MathUtils.clamp;
const body=/* glsl */`
  varying vec3 vHeadX,vHeadZ,vGaze; // the head's axes as the lens sees them; blink, yaw, pitch down
  float eyeShade=1.,eyeRough=.2;vec3 eyeBump=vec3(0.,0.,1.),eyeFlat=vec3(0.,0.,1.);
  float eyeHash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float eyeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(eyeHash(i),eyeHash(i+vec2(1,0)),f.x),mix(eyeHash(i+vec2(0,1)),eyeHash(i+vec2(1,1)),f.x),f.y);}
  vec3 headward(vec3 v){vec3 x=normalize(vHeadX),z=normalize(vHeadZ);return vec3(dot(v,x),dot(v,cross(z,x)),dot(v,z));}
  vec3 lensward(vec3 v){vec3 x=normalize(vHeadX),z=normalize(vHeadZ);return x*v.x+cross(z,x)*v.y+z*v.z;}
  /**
   * ball: from the middle of the eye to the point, in the head's axes. side: +1 on the wearer's left.
   * size: angle from pupil to rim of the iris. edge: how far above and below (radians) the lids stand here.
   */
  vec3 eyeLook(vec3 ball,float side,float size,vec2 edge,vec3 iris,float seed){
    vec3 s=normalize(ball),v=headward(normalize(vViewPosition));
    float yaw=vGaze.y,down=vGaze.z,sy=sin(yaw),cy=cos(yaw),sp=sin(down),cp=cos(down);
    #define EYE_BACK(p) vec3(cy*p.x-sy*p.z,cp*p.y+sp*(sy*p.x+cy*p.z),cp*(sy*p.x+cy*p.z)-sp*p.y)
    vec3 d=EYE_BACK(s),e=EYE_BACK(v);
    float at=acos(clamp(d.z,-1.,1.))/size,cornea=1.-smoothstep(.90,1.12,at),w=clamp(fwidth(at),.004,.4);
    // The cornea bulges out of the ball, so its sheen runs ahead of the white's.
    vec3 n=normalize(vec3(d.xy*(1.+.62*cornea),max(d.z,.05)));
    // Light bends going in; the iris lies behind its window.
    float rim=sin(size),deep=.50*rim*max(0.,1.-at*at);
    vec3 r=refract(-e,n,1./1.336);
    vec2 q=(d.xy+r.xy*deep/max(-r.z,.35))/rim;
    float a=length(q),turn=atan(q.y,q.x);
    float fibre=.55*eyeNoise(vec2(turn*13.+seed*50.,a*2.4))+.45*eyeNoise(vec2(turn*31.-seed*20.,a*5.));
    float frill=.45+.05*sin(turn*7.+seed*30.)+.03*sin(turn*13.);
    vec3 colour=iris*(.40+1.15*fibre*fibre*1.7);
    colour=mix(colour,iris*1.55+vec3(.030,.013,.002),.55*smoothstep(frill+.10,frill-.02,a));
    colour*=mix(1.,.16,smoothstep(.76,1.02,a));
    #if NUM_DIR_LIGHTS>0
      // The cornea gathers light on the far side of the iris.
      vec3 sun=headward(directionalLights[0].direction),l=EYE_BACK(sun);
      colour*=1.+.75*clamp(-dot(q,l.xy),-.45,1.);
    #endif
    // Pupils are small in the sun and wide by lamplight.
    float wide=.46;
    #if NUM_DIR_LIGHTS>0
      wide=mix(.46,.27,clamp(.4*dot(directionalLights[0].color,vec3(.333)),0.,1.));
    #endif
    wide*=.93+.14*eyeHash(vec2(seed,3.));
    colour*=mix(.02,1.,smoothstep(wide-w,wide+w+.03,a));
    // The white is never white: warm, blue where it is thin, veined to the corners, red flesh at the nose.
    float out_=s.x*side,corner=smoothstep(.22,.80,abs(s.x));
    vec2 k=vec2(s.y*9.+eyeNoise(s.xy*14.+seed*9.)*1.6,s.x*4.);
    float vein=pow(1.-abs(2.*eyeNoise(k*vec2(2.1,1.))-1.),7.)+.6*pow(1.-abs(2.*eyeNoise(k*vec2(4.3,1.7)+7.)-1.),9.);
    vec3 white=mix(vec3(.385,.332,.287),vec3(.355,.180,.125),clamp(.42*corner*corner+.42*vein*corner,0.,.85));
    white=mix(white,vec3(.300,.315,.330),.34*exp(-pow((at-1.10)/.12,2.)));
    white=mix(white,vec3(.36,.120,.085),smoothstep(.40,.62,-out_));
    float iris_=1.-smoothstep(1.-w,1.05+w,at);
    vec3 c=mix(white,colour,iris_);
    // Lids and lashes keep the sky from the ball; above more than below.
    float up=max(edge.x,0.),low=max(edge.y,0.);
    eyeShade=(1.-.70*exp(-up/.105))*(1.-.42*exp(-low/.055))*(1.-.55*smoothstep(.38,.80,abs(s.x)));
    eyeRough=mix(.23,.055,cornea);
    // A line of tears stands where the lower lid touches the ball.
    float tear=(1.-smoothstep(.012,.050,low))*(1.-vGaze.x);
    vec3 bump=vec3(cy*n.x+sy*(cp*n.z+sp*n.y),cp*n.y-sp*n.z,cy*(cp*n.z+sp*n.y)-sy*n.x);
    #undef EYE_BACK
    bump=normalize(mix(bump,normalize(vec3(s.x*.4,.80,.62)),.75*tear));eyeRough=mix(eyeRough,.14,tear);
    eyeBump=lensward(bump);eyeFlat=lensward(normalize(mix(s,vec3(0.,.10,1.),.42)));
    return c;
  }
`;
/**
 * Call before skinLight, which then needs wet:the same condition as on.
 * on: a GLSL float, 1 on the ball of the eye. ball, side, size, edge, iris, seed: see eyeLook above.
 * gaze: vertex GLSL vec3, blink, yaw and pitch down. rest: the normal the pose started from. A mesh with tangents cannot use this.
 * axes: vertex GLSL that sets vHeadX and vHeadZ, for heads that folk.js does not pose.
 */
export function eyeLight(shader,{on='1.',ball,side,size,edge,iris,seed='.5',gaze='vec3(folk(12).x,folk(13).zw)',rest='normal',axes=null}){
  // A head turns as one piece: from where its x axis and this normal went, z follows.
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHeadX,vHeadZ,vGaze;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      ${axes??`{vec3 r=${rest};float k=1./max(r.y*r.y+r.z*r.z,1e-3);
      vHeadX=normalMatrix*ft;vHeadZ=normalMatrix*(k*(r.z*(fn-r.x*ft)+r.y*cross(ft,fn)));}`}
      vGaze=${gaze};`);
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <lights_pars_begin>','#include <lights_pars_begin>\n'+body)
    .replace('#include <color_fragment>',`#include <color_fragment>
      float eyeOn=${on};if(eyeOn>.5)diffuseColor.rgb=eyeLook(${ball},${side},${size},${edge},${iris},${seed});`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      if(eyeOn>.5){normal=normalize(eyeBump);slSoft=normalize(eyeFlat);}`)
    .replace('#include <lights_physical_fragment>','if(eyeOn>.5)roughnessFactor=eyeRough;\n#include <lights_physical_fragment>')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(eyeOn>.5){
        // Bright ground, walls and clouds stand as a small window in every cornea, in the shade as well.
        vec3 eyeWindow=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz*.60+vec3(.30,0.,.74)),eyeRound=reflectedLight.indirectDiffuse/max(material.diffuseContribution,vec3(.02));
        float glint=smoothstep(.950,.985,dot(reflect(-geometryViewDir,normal),eyeWindow))*smoothstep(.30,.10,eyeRough)*(1.-vGaze.x);
        reflectedLight.indirectDiffuse*=eyeShade;reflectedLight.indirectSpecular*=eyeShade*eyeShade;
        reflectedLight.directDiffuse*=mix(1.,eyeShade,.45);reflectedLight.directSpecular*=smoothstep(.10,.45,eyeShade);
        reflectedLight.indirectSpecular+=glint*eyeRound*.42*smoothstep(.05,.40,eyeShade);
      }`);
}

/** Above and below the ball, radians: the lids' edges on the crowd's four heads, measured on the models. */
export const crowdLids=woman=>woman
  ?'vec2(.279-.390*(eyeAz-.21)*(eyeAz-.21),-.349+.258*(eyeAz-.21)*(eyeAz-.21))'
  :'vec2(.236-.487*(eyeAz-.14)*(eyeAz-.14),-.314+.258*(eyeAz-.26)*(eyeAz-.26))';

/** The balls of the eyes on the map of the crowd's four heads. */
export const eyeDisc='step(length(vMapUv-vec2(.2631,.9319)),.0580)';
/**
 * The same eyes on a skinned head of the crowd's kind, such as the hero's. Call it before skinLight and
 * give that one wet:eyeDisc. gaze is a uniform: how far shut, yaw to the wearer's left, pitch down (radians).
 */
export function skinnedEyes(shader,{woman=false,iris='vec3(.055,.023,.009)',seed='.5',gaze={value:new T.Vector3()}}={}){
  const [x,y,z]=woman?[.030,1.6121,.0294]:[.0319,1.686,.094];
  shader.uniforms.eyeGaze=gaze;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 eyeGaze;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      float eyeSide=sign(vSkinRest.x);vec3 eyeBall=vSkinRest-vec3(eyeSide*${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)});
      float eyeAz=atan(eyeBall.x*eyeSide,eyeBall.z),eyeEl=atan(eyeBall.y,eyeBall.z);
      vec2 lids=${crowdLids(woman)};lids.x=mix(lids.x,lids.y+.02,vGaze.x);
      #include <color_fragment>`);
  eyeLight(shader,{on:eyeDisc,ball:'eyeBall',side:'eyeSide',size:woman?'.372':'.325',edge:'vec2(lids.x-eyeEl,eyeEl-lids.y)',iris,seed,gaze:'eyeGaze',
    axes:'vHeadX=normalMatrix*vec3(skinMatrix[0]);vHeadZ=normalMatrix*vec3(skinMatrix[2]);'});
}

/**
 * The opening of the left eye of any head: for the upper and the lower lid the
 * height at its middle, its bend and where that middle lies, all in radians.
 */
export function opening(points,eye){
  const [cx,cy,cz,r]=eye,bins=Array.from({length:23},()=>[]),deg=Math.PI/180,step=5*deg;
  for(let i=0;i<points.length;i+=3){
    const x=points[i]-cx,y=points[i+1]-cy,z=points[i+2]-cz;if(z<=0||Math.hypot(x,y,z)>r*1.25)continue;
    const el=Math.atan2(y,z),b=Math.round(Math.atan2(x,z)/step)+11;if(Math.abs(el)<48*deg)for(const k of [b-1,b,b+1])bins[k]?.push(el);
  }
  const top=[],low=[];
  bins.forEach((b,k)=>{
    b.sort((a,c)=>a-c);let gap=0,at=0;for(let i=1;i<b.length;i++)if(b[i]-b[i-1]>gap){gap=b[i]-b[i-1];at=i}
    if(gap>9*deg){top.push([(k-11)*step,b[at]]);low.push([(k-11)*step,b[at-1]])}
  });
  const fit=list=>{
    const M=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];for(const [x,y] of list){const q=[1,x,x*x];for(let i=0;i<3;i++){for(let j=0;j<3;j++)M[i][j]+=q[i]*q[j];M[i][3]+=q[i]*y}}
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(j!==i){const f=M[j][i]/M[i][i];for(let k=i;k<4;k++)M[j][k]-=f*M[i][k]}
    const [a,b,c]=M.map((m,i)=>m[3]/m[i]),at=Math.abs(c)>.02?clamp(-b/(2*c),-.6,.6):0;return new T.Vector3(a+b*at+c*at*at,c,at);
  };
  return {top:fit(top),low:fit(low)};
}
/** The two lines of the lids as eyeLight wants them, from uniforms lidTop and lidLow. Needs eyeAz and eyeEl. */
export const lidLines='float eyeHigh=lidTop.x+lidTop.y*(eyeAz-lidTop.z)*(eyeAz-lidTop.z),eyeDeep=lidLow.x+lidLow.y*(eyeAz-lidLow.z)*(eyeAz-lidLow.z);eyeHigh=mix(eyeHigh,eyeDeep+.02,vGaze.x);';

/**
 * Lids and lashes for a head of the crowd. The lid's share of a blink comes from
 * the model's own lid joints. Lashes are strips of quads along the lid's edge,
 * marked by map coordinates beyond 1; the shader draws the hairs on them.
 */
export function lidsAndLashes(g,rig,{woman,lashes=true}){
  const p=g.attributes.position,J=g.attributes.bi.array,W=g.attributes.bw.array,count=p.count,lid=new Float32Array(count),names=new Map(rig.names.map((k,i)=>[k,i]));
  const share=(i,name)=>{const b=names.get(name);let s=0;for(let k=0;k<4;k++)if(J[4*i+k]===b)s+=W[4*i+k];return s};
  const out=new T.BufferGeometry(),eyes=['LEye','REye'].map(k=>new T.Vector3().setFromMatrixPosition(rig.rest[names.get(k)]));
  const rows=[[],[]],low=[[],[]];
  for(let i=0;i<count;i++)for(const [k,[top,under]] of [['LEyeBlinkTop','LEyeBlinkBottom'],['REyeBlinkTop','REyeBlinkBottom']].entries()){
    const a=share(i,top),b=share(i,under);if(a<=.001&&b<=.001)continue;
    lid[i]=a>b?a:-b;const d=new T.Vector3().fromBufferAttribute(p,i).sub(eyes[k]);
    (a>b?rows:low)[k].push({i,az:Math.atan2(d.x,d.z),el:Math.atan2(d.y,Math.hypot(d.x,d.z)),r:d.length(),w:Math.abs(lid[i]),d});
  }
  const add={position:[],normal:[],uv:[],lid:[],from:[]},index=[...g.index.array];
  const strip=(list,k,up)=>{
    // The edge is the lowest (or highest) row of points on the lid's outer face.
    const side=k?-1:1,mid=list.reduce((s,a)=>s+a.r,0)/list.length,face=list.filter(q=>q.r>mid-.0002),way=up?1:-1;
    const row=face.filter(q=>!face.some(o=>Math.abs(o.az-q.az)<.12&&way*(q.el-o.el)>.02)).sort((a,b)=>side*(a.az-b.az)),edge=[];
    if(row.length<3)return;
    const from=side*row[0].az,to=side*row.at(-1).az;
    for(let j=0;j<=26;j++){
      const az=from+(to-from)*j/26;let i=0;while(i<row.length-2&&side*row[i+1].az<az)i++;
      const a=row[i],b=row[i+1],t=clamp((az-side*a.az)/Math.max(1e-4,side*(b.az-a.az)),0,1),mix=k=>a[k]+(b[k]-a[k])*t;
      edge.push({az:az*side,el:mix('el'),r:mix('r'),w:mix('w')});
    }
    let first=-1;
    edge.forEach((q,j)=>{
      const t=j/(edge.length-1),long=(up?(woman?.0092:.0078):.0036)*(.55+.45*Math.sin(Math.PI*Math.min(1,t*.72+.16)))*(.45+.55*Math.min(1,Math.min(t,1-t)*7)),steps=up?3:2;
      const c=Math.cos(q.el),base=new T.Vector3(Math.sin(q.az)*c,Math.sin(q.el),Math.cos(q.az)*c),tip=new T.Vector3(Math.sin(q.az)*.75+side*.22*(t-.35),0,Math.cos(q.az));
      for(let s=0;s<=steps;s++){
        const u=s/steps,at=base.clone().multiplyScalar(q.r-.0002).add(eyes[k]).addScaledVector(tip,long*u*(1-.18*u)).add(new T.Vector3(0,(up?-.12*u+.62*u*u:-.55*u+.18*u*u)*long,0));
        add.position.push(at.x,at.y,at.z);add.normal.push(0,.3,.95);add.uv.push(2+t*.98,up?u:-u);add.lid.push(up?q.w:-q.w);add.from.push(k);
      }
      if(first>=0)for(let s=0;s<steps;s++){const a=first+s,b=first+steps+1+s;index.push(a,b,a+1,a+1,b,b+1)}
      first=count+add.lid.length-steps-1;
    });
  };
  if(lashes)for(const k of [0,1]){strip(rows[k],k,true);strip(low[k],k,false)}
  const more=add.lid.length,total=count+more;
  for(const [k,a] of Object.entries(g.attributes)){
    const w=a.itemSize,o=new a.array.constructor(total*w);o.set(a.array.subarray(0,count*w));
    for(let j=0;j<more;j++)for(let c=0;c<w;c++)o[(count+j)*w+c]=add[k]?add[k][w*j+c]:k==='bi'?(c?0:names.get('Head')):k==='bw'?(c?0:1):k==='turn'?1:0;
    out.setAttribute(k,new T.BufferAttribute(o,w,a.normalized));
  }
  const all=new Float32Array(total);all.set(lid);all.set(add.lid,count);out.setAttribute('lid',new T.BufferAttribute(all,1));
  out.setIndex(new T.BufferAttribute(new Uint32Array(index),1));out.boundingSphere=g.boundingSphere;
  return out;
}

// Vertex code for folkPose: the lid turns about the middle of the eye.
export const lidPose=/* glsl */`
  #ifdef FOLK_LIDS
    if(lid!=0.){
      vec3 eyeAt=vec3(sign(p.x)*EYE_X,EYE_Y,EYE_Z);
      float shut=folk(12).x*(lid>0.?.742*lid:.18*lid);
      p=eyeAt+about(p-eyeAt,0.,shut);n=about(n,0.,shut);
    }
  #endif
`;
/** Fragment code on a head with lash strips; put it after the colour of skin. */
export const lashPaint=(woman)=>/* glsl */`
  if(vMapUv.x>1.5){
    float along=(vMapUv.x-2.)*${woman?'44.':'38.'},far=abs(vMapUv.y),lean=(vMapUv.x-2.42)*far*5.;
    float n=floor(along+lean),h=eyeHash(vec2(n,vMapUv.y<0.?5.:1.)),x=abs(fract(along+lean)-.5-.22*(h-.5));
    float thick=(vMapUv.y<0.?.085:.27)*(1.-.82*far/(.62+.38*h)),wide=fwidth(along);
    float cover=far>.62+.38*h?0.:clamp((thick-x)/max(wide,.02)+.5,0.,1.)*mix(1.,.5,smoothstep(.5,2.,wide));
    if(cover<mix(.08,.94,fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*folkGrain,vec2(.06711056,.00583715))))))discard;
    diffuseColor.rgb=mix(vHair*(vMapUv.y<0.?.9:.35),vec3(.10,.09,.08),vAge.z*.6);slBare=0.;hairCover=1.;
  }
`;

/**
 * What the eyes of a passer-by do on their own: rest on what he watches, jump
 * a little, look down with the lids, blink some fifteen times a minute (Bentivoglio
 * et al., "Analysis of blink rate patterns in normal subjects", Mov. Disord. 12, 1997).
 * Everything follows from the person's number and the clock, so nothing is stored.
 */
export function crowdEyes(p,seed,clock,o,data){
  const roll=n=>{const v=Math.sin(n*12.9898+seed*78.233)*43758.5453;return v-Math.floor(v)};
  if(p.base==='sleep'){data[o]=1;return}
  // Blinks come at uneven times: one in each stretch of four seconds, now and then a double.
  const beat=clock/3.9+seed*17,stretch=Math.floor(beat),since=(beat-stretch-.12-.7*roll(stretch))*3.9,again=roll(stretch+.5)<.16?since-.30:-1;
  const close=t=>t<0||t>.21?0:t<.075?t/.075:1-(t-.075)/.135;
  // The eye goes first and the head follows. Between jumps it is still.
  const jump=clock/(.55+.9*roll(7))+seed*31,n=Math.floor(jump);
  const aside=roll(n>>2)<.22&&p.watching?.24*(roll((n>>2)+.3)-.5):0;
  const lead=clamp((p.wantGaze??0)-(p.gaze??0)-(p.twist??0),-.35,.35);
  const yaw=clamp(lead+aside+.07*(roll(n)-.5),-.5,.5),down=clamp((p.watching?0:.05)+.05*(roll(n+.7)-.5)+.3*Math.abs(aside),-.25,.35);
  data[o]=Math.min(1,Math.max(close(since),close(again),.03+.10*roll(3)+.70*Math.max(0,down)));
  data[o+6]=yaw;data[o+7]=down;
  // A face at rest is never empty: each has its temper, which comes and goes a little, and warms towards
  // whoever is being looked at.
  const swell=(k,rate)=>.5+.5*Math.sin(clock*rate+seed*k),warm=roll(11)**1.5,stern=roll(12)*(1-.7*warm);
  let open=0,round=0,smile=.04+.24*warm+(p.watching?.20*(.3+.7*warm)*swell(41,.37):0);
  // Whoever has the word moves his lips: short runs of syllables with a breath between them.
  if(p.post?.talk&&p.post.speaker===p||p.act==='talk'){
    const q=clock*5.1+seed*40,run=Math.min(1,Math.max(0,(Math.sin(clock*1.3+seed*9)+.62)*4));
    open=run*(.07+.36*Math.abs(Math.sin(q*1.7))*(.6+.4*Math.sin(q*.63)));round=run*.35*Math.max(0,Math.sin(q*.9+1));smile+=run*.12*Math.max(0,Math.sin(q*.7));
  }
  // A joke that all of them have heard (sets/crowd.js): the mouth opens and shuts with the laughing, and nothing is left of the frown.
  const mirth=p.laughs??0;if(mirth>.02){smile+=(.95-smile)*mirth;open=Math.max(open,mirth*(.12+.24*Math.abs(Math.sin(clock*5.6+seed*30))*swell(23,.9)));round*=1-mirth}
  data[o+1]=open;data[o+2]=smile;data[o+3]=round;data[o+4]=(.20*roll(13)*swell(29,.21)-.05)*(1-mirth)+(open>.05?.10*swell(17,1.9):0);data[o+5]=.34*stern*swell(53,.26)*(1-mirth);
}
