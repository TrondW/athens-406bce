import {stallBearings,produceDisplays,stripedCounter} from './market-pitches.js';
// Temporary pitches in the Agora. One set of bearings drives the timber,
// stitched awning, lashings and stakes. All coordinates are in metres.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const {PI,sin,cos}=Math;
// The sloping rails are rigid. Allow the cloth to belly between them and
// turn *over* each outer beam, with gathers along the unsupported hems.
// trimmed: threads, woven borders and the wind (potterShade in gl-finish-shader.js).
// gathered: the long front edge is drawn up in pleats. Needs a deep front hem.
export function linenRoof(type,bearings=stallBearings[type],rail=0,trimmed=false,gathered=trimmed){
  const [width,depth,rear,front]=bearings,phase=type*1.76;
  const positions=[],colors=[],uv=[],indices=[],selvage=[];
  const nx=36,nz=20;
  const bend=(f,n)=>rail?Math.max(0,sin((f*n-1)*PI/(n-2))):sin(f*PI);
  function sample(u,v){
    const gathered=.010*sin(27*u+6*v+phase)+.006*sin(44*v-18*u);
    const tension=bend(u,nx)*bend(v,nz);
    // Add a narrow bearing strip so the cloth cannot sag through the
    // sloped rail on a short span. The longer roofs keep their old grid.
    if(rail){
      if(u>0&&u<1)u=rail/width+(1-2*rail/width)*(u*nx-1)/(nx-2);
      if(v>0&&v<1)v=rail/depth+(1-2*rail/depth)*(v*nz-1)/(nz-2);
    }
    const sag=.26+.05*sin(phase)+.07*sin(4*u+3*v+phase);
    const seam=.010*(cos(8*PI*u)**16);
    return [(u-.5)*width,rear+(front-rear)*v-.020+tension*(gathered-sag+seam),(v-.5)*depth];
  }
  function grid(cols,rows,point,hem=false){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,u,v,tint]=point(i/cols,j/rows,j);
      const ix=positions.length/3;
      positions.push(x,y,z);
      colors.push(tint,tint,tint);
      uv.push(u,v);
      // A separate thread chart keeps the two inset borders continuous
      // round the corners, even where the side and end drops differ.
      if(trimmed)selvage.push(hem?j/rows:0,i/cols);
      if(i&&j)indices.push(ix-cols-2,ix-1,ix-cols-1,ix-cols-1,ix-1,ix);
    }
  }
  grid(nx,nz,(u,v)=>[...sample(u,v),u,v,.97+.03*cos(8*PI*u)]);
  const light=trimmed?[.97,1.04,1.16,1.36,1.6,1.61,1.55,1.23]:[.94,.98,.95,.99,.72,.94,.68,.84];
  for(const [side,sign] of [[false,1],[false,-1],[true,-1],[true,1]]){
    const edge=(sign+1)/2;
    grid(side?nz:nx,7,(t,f,j)=>{
      const u=side?edge:t,v=side?t:edge;
      const [x,y,z]=sample(u,v);
      const ripple=sin(26*t+phase+f+sign)+.42*sin(49*t-2*f+phase);
      const loose=sin(PI*t);
      const arc=Math.min(1,f*4);
      // A few gathers draw the potter's long front edge upwards. Let
      // each pleat fan out as it leaves the rail, vanishing at the posts.
      const free=gathered&&!side&&sign>0&&j>1?loose*f:0;
      const fold=free?sin(43*t+1.6*sin(9*t)-1.7*f)+.52*sin(68*t+f):0;
      const tuck=free?(.5+.5*sin(22*t+sin(8*t)))**3:0;
      // Keep even the innermost gathered fold outside the beam face.
      const out=Math.max(rail ? .06*arc : 0,.103*arc+.053*ripple*f*loose+.052*free*fold);
      // On the short spans the side and front hems turn down together
      // around the top of each post. Both corners share their full seam.
      const corner=rail?(2*t-1)**8:0;
      const turn=(2*t-1)*corner*out;
      const sideDrop=.20+corner*(t>.5?.07:-.08);
      const length=(side?sideDrop:sign<0?.12:.27)+.03*sin(phase)
        +loose*(.044*sin(7*t+phase+sign)+.018*ripple);
      // The first row shares the roof coordinates and UVs exactly.
      // The two narrow, darker rows read as woven edge stripes in WebGL too.
      const dz=side?turn:sign*out;
      const roll=rail?Math.max(0,(arc-.57)/.43):arc;
      const dy=length*Math.max(0,f-.17)/.83+.016*roll+free*(.032-.13*tuck+.014*fold);
      return [x+(side?sign*out:turn),y-dy+(rail?dz*(front-rear)/depth:0),z+dz,
        side?u-sign*f*.11:u,side?v:v-sign*f*.21,light[j]*(1+.12*free*fold)];
    },true);
  }
  const g=new T.BufferGeometry();
  for(const [name,array,stride] of [['position',positions,3],['uv',uv,2],['color',colors,3]]){
    g.setAttribute(name,new T.Float32BufferAttribute(array,stride));
  }
  if(trimmed)g.setAttribute('selvage',new T.Float32BufferAttribute(selvage,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const floristPosts=[3.8,2.4,3.06,2.66];

// Upper frame in stall coordinates. Return unindexed parts so the bench,
// shelves or hanging rails join the frame in a single existing draw.
export function merchantFrame(type){
  const flowers=type==='florist';
  const [w,d,rear,front]=flowers?floristPosts:stallBearings[type];
  const pitch=Math.atan2(rear-front,d);
  const parts=[];
  for(const [z,h] of [[-d/2,rear],[d/2,front]])for(const x of [-w/2,w/2]){
    parts.push(new T.CylinderGeometry(.068,.084,h+.35,flowers?14:9).translate(x,(h-.35)*.5,z));
    if(flowers)parts.push(
      new T.TorusGeometry(.084,.013,6,20).rotateX(PI*.5).translate(x,h*.44,z),
      new T.TorusGeometry(.077,.013,6,20).rotateX(PI*.5).translate(x,h-.14,z));
  }
  for(const [z,h] of [[-d/2,rear],[d/2,front]]){
    parts.push(flowers?new RoundedBoxGeometry(w+.30,.10,.10,1,.008).translate(0,h-.06,z)
      :new RoundedBoxGeometry(w+.22,.09,.09,1,.008).translate(0,h-.08,z));
  }
  for(const x of [-w/2,w/2]){
    const rail=flowers?new RoundedBoxGeometry(.072,.069,Math.hypot(rear-front,d),1,.007)
      :new RoundedBoxGeometry(.08,.08,d+.18,1,.007);
    parts.push(rail.rotateX(pitch).translate(x,(rear+front)/2-(flowers ? .046 : .06),0));
  }
  return parts.map(g=>g.toNonIndexed());
}

// Take the cloth over the full crossbar, including the ends that project
// past the posts. The main pitches and the two stepped florists' displays
// use different horizontal seats. Both have pitched side rails.
export function merchantRoof(type){
  const flowers=type==='florist';
  const [w,d,rear,front]=flowers?floristPosts:stallBearings[type];
  const cloth=linenRoof(flowers?4:type,[w,d,rear,front],.092,true);
  // linenRoof places its surface 20 mm below the post datum. Put the
  // stretched linen 3 mm above each crossbar and the pitched side rail.
  return fitEaves(cloth,w,d,rear,front,{
    sideLift:flowers ? .013 : .003, endLift:flowers ? .013 : -.012,
    cornerRadius:flowers ? .095 : .132, beamEnd:flowers ? .10 : .06, postLift:.024,
  });
}

function fitEaves(cloth,w,d,rear,front,{sideLift,endLift,cornerRadius,beamEnd,postLift}){
  const p=cloth.attributes.position;
  // Cup the hem outwards so the gathered edge clears the timber below.
  function hem(a,span,corner,tip){
    const over=Math.abs(a)-span*.5;
    if(over<.001)return a;
    const puff=.032*(1-T.MathUtils.smoothstep(over,.036,.11));
    return a+Math.sign(a)*((1-corner)*puff+corner*tip);
  }
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),z=p.getZ(j);
    const dx=Math.max(0,w*.5-Math.abs(x)),dz=Math.max(0,d*.5-Math.abs(z));
    const corner=1-T.MathUtils.smoothstep(Math.hypot(dx,dz),cornerRadius,.25);
    const side=1-T.MathUtils.smoothstep(dx,.094,.28);
    const end=1-T.MathUtils.smoothstep(dz,.094,.24);
    // Lift the roof 4 mm over each round post. Ease back down onto the
    // horizontal end beams and follow the pitch between those supports.
    const level=(z<0?rear:front)-(rear+(front-rear)*(.5+z/d));
    const post=Math.max(sideLift,level+postLift);
    const rail=side*sideLift+(1-side)*end*(level+endLift);
    p.setXYZ(j,hem(x,w,corner,beamEnd),
      p.getY(j)+rail*(1-corner)+post*corner,hem(z,d,corner,.06));
  }
  cloth.computeVertexNormals();
  return cloth;
}

export function guyPoints({x,y,z,type,rotY},ground){
  const [width,depth,rear,front]=stallBearings[type];
  const s=sin(rotY),c=cos(rotY),points=[];
  const point=(u,v)=>new T.Vector3(x+c*u+s*v,y,z-s*u+c*v);
  for(const i of [-1,1])for(const j of [-1,1]){
    const top=point(i*width/2,j*depth/2);
    top.y+=(j>0?front:rear)-.13;
    const foot=point(i*(width/2+.52),j*(depth/2+.45));
    foot.y=ground(foot.x,foot.z);
    points.push({top,foot});
  }
  return points;
}

function winding(radius,spacing,turns){
  const n=turns*10;
  const points=Array.from({length:n+1},(_,i)=>{
    const a=PI*i/5;
    return new T.Vector3(radius*cos(a),spacing*(i/10-turns/2),radius*sin(a));
  });
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),n,spacing*.54,5,false);
}

// One repeat along the rope turns all three strands through 360 degrees.
// Sample the ridges in metres so they keep their pitch as the texture
// filters down to a single thread across a distant stall.
function guyRope(){
  const n=128,albedo=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
  const pitch=.10,circumference=2*PI*.011;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n,v=(j+.5)/n,at=4*(j*n+i);
    const strand=6*PI*(u-v),yarn=2*PI*(21*u-25*v)+.4*sin(4*PI*(u+v));
    const crest=cos(strand),fibre=cos(yarn);
    const tone=Math.round(232-91*((1-crest)*.5)**4+11*fibre+7*cos(11*strand+yarn));
    albedo[at]=albedo[at+1]=albedo[at+2]=tone;
    albedo[at+3]=255;
    const slope=.0018*6*PI*sin(strand),fine=.00007*2*PI*sin(yarn);
    const a=(slope+21*fine)/circumference,b=-(slope+25*fine)/pitch;
    const scale=127/Math.hypot(a,b,1);
    normal[at]=Math.round(128+a*scale);
    normal[at+1]=Math.round(128+b*scale);
    normal[at+2]=Math.round(128+scale);
    normal[at+3]=255;
  }
  function repeat(data){
    const map=new T.DataTexture(data,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(1,25);
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=map.needsUpdate=true;
    return map;
  }
  return new T.MeshStandardNodeMaterial({
    color:0xa37c53,roughness:.94,map:repeat(albedo),normalMap:repeat(normal),
  });
}

export function rigStalls(stalls,ground,timber){
  const group=new T.Group();
  const rope=new T.MeshStandardNodeMaterial({color:0x967049,roughness:.93});
  const lines=stalls.flatMap(s=>guyPoints(s,ground));
  const up=new T.Vector3(0,1,0),d=new T.Object3D();
  function add(name,geo,mat,pose){
    const im=new T.InstancedMesh(geo,mat,lines.length);
    im.name=name;
    im.receiveShadow=true;
    im.userData.streetDetailMaxDist=95;
    d.quaternion.identity();
    d.scale.set(1,1,1);
    lines.forEach(({foot,top},i)=>{
      pose(foot,top);
      d.updateMatrix();
      im.setMatrixAt(i,d.matrix);
    });
    group.add(im);
  }
  add('agora-peg-timber',new T.CylinderGeometry(.036,.028,.32,7),timber,foot=>{
    d.position.copy(foot);
    d.position.y-=.024;
  });
  add('agora-peg-rope',winding(.036,.015,2),rope,foot=>{
    d.position.copy(foot);
    d.position.y+=.078;
  });
  add('agora-post-rope',winding(.073,.018,3),rope,(_,top)=>d.position.copy(top));
  add('agora-canopy-guys',new T.CylinderGeometry(.011,.011,1,10,1,true),guyRope(),(foot,top)=>{
    const end=foot.clone();
    end.y+=.078;
    const axis=top.clone().sub(end);
    d.position.lerpVectors(end,top,.5);
    d.scale.y=axis.length();
    d.quaternion.setFromUnitVectors(up,axis.normalize());
  });
  return group;
}

// Timber and cloth share rail centres. A dropped end on each side
// carries the lower bar of skeins. The counter sits inside the original
// collision rectangle, with its feet continuing down into the slope.
const dyerRails={rear:2.55,side:2.15,bar:1.88,z:-1.25};
export function dyerStand(){
  const parts=[],[w,d]=stallBearings[1];
  const {rear,side,bar,z}=dyerRails;
  function plank(x,y,z,w,h,d,bevel=.004){
    parts.push(new RoundedBoxGeometry(w,h,d,1,bevel).translate(x,y,z));
  }
  plank(0,rear,z,4.4,.09,.09);
  plank(0,bar,-.55,w+.09,.09,.09);
  for(const sign of [-1,1]){
    plank(2.05*sign,(rear-.35)/2,z,.12,rear+.35,.12);
    plank(w/2*sign,side,0,.09,.09,d+.08);
    plank(w/2*sign,(side+bar)/2,-.55,.081,side-bar,.081);
    const x=sign*1.45;
    for(const end of [-1,1])plank(x,.249,.62+end*.39,.096,1.198,.094);
    plank(x,.21,.62,.072,.065,.78);
    plank(0,.799,.62+sign*.39,2.9,.097,.055);
  }
  for(let i=0;i<4;i++)plank(0,.879,.62+(i-1.5)*1.05/4,3.2,.062,1.05/4-.002);
  return mergeGeometries(parts);
}

// A short return hangs behind the rail. The face lies over its two top
// edges, then gathers in vertical folds that open out towards the hem.
function woolPanel(x,z,width,drop,side,phase){
  const y=side?dyerRails.side:dyerRails.rear;
  const nx=15,points=[],colors=[],uv=[],tri=[];
  const path=[[-.24,-.056],[-.02,-.049],[.042,-.047],
    [.047,-.042],[.047,.042],[.042,.047],[0,.049]];
  for(const v of [.055,.16,.31,.52,.74,.87,.92,.945,.971,1])path.push([-drop*v,.054,v]);
  for(const [j,[h,d,v=0]] of path.entries())for(let i=0;i<=nx;i++){
    const u=i/nx,t=phase+u*6*PI+.45*v*sin(8*u+phase);
    const gather=Math.min(1,v*3.7);
    const fold=.043*sin(t)+.011*sin(2*t+.4)+.02*v*sin(6*u+phase);
    const along=(u-.5)*width*(1-.025*gather)+.017*v*sin(phase+3*v);
    const across=d+gather*fold;
    const bottom=v*v*(.019*sin(8*u+phase)+.013*cos(3*t)+.023*(u-.5));
    points.push(x+(side?-side*across:along),y+h+bottom,z+(side?along:across));
    const shade=(.925+.068*cos(t)*gather)*(v===.945?.60:v===.971?1.18:1);
    colors.push(shade,shade,shade);
    uv.push(u,(j<6?j*.02:.12+.88*v));
    if(i&&j){
      const k=points.length/3-1;
      tri.push(k-nx-2,k-1,k,k-nx-2,k,k-nx-1);
    }
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',points,3],['color',colors,3],['uv',uv,2]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}

export function dyerStock(accent){
  const {z,bar}=dyerRails,edge=stallBearings[1][0]/2;
  const parts=accent?[woolPanel(0,z,1.12,1.52,0,2.1),woolPanel(edge,.31,.92,1.18,1,.6)]
    :[woolPanel(-1.25,z,1.05,1.48,0,1.3),woolPanel(1.18,z,1.08,1.42,0,4.9),
      woolPanel(-edge,.21,.96,1.24,-1,3.3)];
  // Keep the woven rugs in the separate ground-following batch.
  const add=(g,light)=>{
    const c=new Float32Array(g.attributes.position.count*3).fill(light);
    g.setAttribute('color',new T.BufferAttribute(c,3));
    parts.push(g);
  };
  let base=.91;
  for(let i=0;i<(accent?2:3);i++){
    const h=.14-.01*i;
    const bolt=new RoundedBoxGeometry((accent?.64:.68)-.06*i,h,.46-.025*i,1,.042);
    add(bolt.rotateY((i%2?-.064:.09)*(accent?-1:1)).translate(accent?.88:-.95,base+h/2,.62),.82+.083*i);
    base+=h;
  }
  if(accent)for(const x of [-1.3,-.85,-.4,.4,.85,1.3]){
    const drop=.49+.062*sin(9*x);
    const loop=new T.CatmullRomCurve3([[0,.075],[.077,.047],[.084,-.04],
      [.044,-.22],[.048,-drop],[0,-drop-.044],[-.048,-drop],[-.044,-.22],
      [-.084,-.04],[-.077,.047]].map(([u,h])=>new T.Vector3(x+.029*Math.max(0,-h),bar+h,u-.55)),true);
    add(new T.TubeGeometry(loop,22,.028,6,true),.82+.11*sin(7*x));
  }
  return mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
}

// The two shorter display stands take the weight of a loaded basket apiece.
// Extend all four sets of legs through the steepest site at the theatre.
export function produceBench(displays=produceDisplays){
  const parts=[];
  function plank(x,y,z,w,h,d){
    parts.push(new RoundedBoxGeometry(w,h,d,1,.005).translate(x,y,z));
  }
  for(const [x,z,w,d,y] of displays){
    const boards=Math.round(d/.245),end=w/2-.103,rail=d/2-.12;
    for(let i=0;i<boards;i++)plank(x,y-.029,z+d*((i+.5)/boards-.5),w,.058,d/boards-.003);
    for(const side of [-1,1]){
      const u=x+side*end;
      plank(x,y-.105,z+side*rail,2*end,.094,.064);
      plank(u,y-.098,z,.072,.080,d-.062);
      for(const j of [-1,1])plank(u,(y-.688)*.5,z+j*rail,.087,y+.412,.089);
      if(w>1)plank(u,y-.44,z,.071,.073,2*rail);
    }
  }
  return mergeGeometries(parts);
}

export function stripedStand(stall){
  const {w,d,hF,hB,dye}=stall;
  const frame=[produceBench([stripedCounter(stall)])];
  const angle=Math.atan2(hB-hF,d);
  const beam=(w,h,d,x,y,z,rx=0,rz=0)=>{
    frame.push(new RoundedBoxGeometry(w,h,d,1,.007).rotateX(rx).rotateZ(rz).translate(x,y,z));
  };
  for(const sign of [-1,1]){
    const x=sign*w/2,z=sign*d/2,h=sign>0?hF:hB;
    beam(w+.112,.094,.092,0,h-.049,z,angle);
    beam(.083,.086,Math.hypot(d,hB-hF)-.072,x,(hB+hF)/2-.045,0,angle);
    for(const side of [-1,1]){
      const top=h-.09;
      beam(.111,top+.28,.111,side*w/2,(top-.28)/2,z);
      beam(.072,.47,.065,side*(w/2-.18),h-.266,z,0,side*PI/4);
    }
  }
  const canopy=linenRoof(dye,[w,d,hB+.02,hF+.02],.075,true,false);
  return {frame:mergeGeometries(frame),canopy};
}

// A wattle screen at the back of a booth. Demosthenes (18.169) names the gerra
// of the booths in the Agora, which the clerks had cleared away one evening.
// Height, posts and the gaps between rods are ours.
export function boothScreen(type,seed=type){
  const [w,d,rear]=stallBearings[type],parts=[],width=w-.22,height=Math.min(1.62,rear-.9);
  const z=-d/2+.03,rows=11,cols=16;
  // Rods woven in and out of the uprights: a rippled sheet in two halves,
  // one hung a little lower than the other.
  for(const side of [-1,1]){
    const g=new T.PlaneGeometry(width/2-.05,height,cols,rows),p=g.attributes.position,drop=.05+.07*((seed*3+side+1)%3)/2;
    for(let i=0;i<p.count;i++){
      const col=i%(cols+1),row=Math.floor(i/(cols+1));
      p.setZ(i,.013*(((col>>1)+row)%2?1:-1)+.02*sin(col*.8+seed));
      if(row===0)p.setY(i,p.getY(i)+.022*sin(col*2.3+seed*2));
    }
    parts.push(g.translate(side*(width/4+.01),height/2+.10-drop+.05,z));
  }
  const cloth=mergeGeometries(parts.map(g=>g.toNonIndexed()));cloth.computeVertexNormals();
  const uv=cloth.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.7,uv.getY(i)*2.6);
  return cloth;
}

// Split canes bound over and under upright stakes, painted once into a small
// picture. Plain colour until a page exists to paint on.
let wattle;
export function wattleMaterial(){
  if(wattle)return wattle;
  wattle=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,side:T.DoubleSide});
  wattle.name='booth-wattle';wattle.userData.keepShader=true;
  if(typeof document==='undefined'||!document.createElement)return wattle;
  const e=document.createElement('canvas');e.width=e.height=256;const c=e.getContext('2d');
  if(!c?.fillRect)return wattle;
  const grain=(i,j)=>{const v=sin(i*127.1+j*311.7)*43758.5;return v-Math.floor(v)};
  c.fillStyle='#2c2013';c.fillRect(0,0,256,256);
  // Sixteen canes high, eight stakes across; it tiles both ways.
  for(let j=0;j<16;j++)for(let i=0;i<8;i++){
    const front=(i+j)%2===0,tone=.70+.42*grain(3,j)+.14*grain(i,j);
    for(let y=0;y<14;y++){
      const round=sin((y+1)/15*PI)**.6;
      for(let x=0;x<32;x+=2){
        const arch=front?.62+.38*sin((x+1)/32*PI):.34+.10*Math.abs(x/16-1),k=tone*round*arch*(.93+.14*grain(x+i*32,j*16+y));
        c.fillStyle=`rgb(${Math.min(255,196*k)|0},${Math.min(255,154*k)|0},${Math.min(255,98*k)|0})`;c.fillRect(i*32+x,j*16+y+1,2,1);
      }
    }
    if(!front){c.fillStyle='rgba(104,74,42,.92)';c.fillRect(i*32+13,j*16,6,16);c.fillStyle='rgba(168,126,78,.55)';c.fillRect(i*32+14,j*16,2,16)}
  }
  const map=new T.CanvasTexture(e);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  wattle.map=map;return wattle;
}

// A changer's table: boards on two trestles with a low skirting in front, so
// that light passes under it. His Greek name came from the table (trapeza).
export function changersTable(){
  const parts=[];
  const plank=(x,y,z,w,h,d,tilt=0)=>parts.push(new RoundedBoxGeometry(w,h,d,1,.006).rotateZ(tilt).translate(x,y,z));
  for(let i=0;i<4;i++)plank(0,.905,.35+1.10*((i+.5)/4-.5),3.35,.058,.271);
  for(const x of [-1.22,0,1.22]){
    plank(x,.845,.35,.10,.062,1.0);
    for(const j of [-1,1])parts.push(new RoundedBoxGeometry(.085,.98,.085,1,.006).rotateX(-j*.19).translate(x,.38,.35+j*.40));
    plank(x,.34,.35,.065,.06,.86);
  }
  for(const [y,h] of [[.735,.15],[.575,.15]])plank(0,y,.35+.47,3.02,h,.026);
  plank(0,.955,-.19,3.36,.05,.034);
  // Chest with a coped lid on two runners, and the open pigeonholes behind.
  for(const j of [-1,1])plank(-1.18,.045,-.92+j*.19,.86,.09,.07);
  plank(-1.18,.31,-.92,.92,.44,.56);
  plank(-1.18,.56,-.92,.97,.07,.61);plank(-1.18,.615,-.92,.95,.06,.42);
  for(const x of [.055,.60,1.10,1.645])plank(x,.68,-1.12,.045,1.35,.42);
  for(const y of [.09,.50,.91,1.33])plank(.85,y,-1.12,1.62,.036,.42);
  return mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g));
}

// Use the existing solid planes for the shop counter, with wood grain
// along each plank. The second chart shades the narrow joints between
// them without adding a second surface or affecting the ground bake.
export function districtStand(){
  const frame=[];
  function post(x,z,h,y){
    const g=new T.CylinderGeometry(.06,.075,h,8).translate(x,y,z).toNonIndexed();
    const {position,uv}=g.attributes;
    const uv1=new T.BufferAttribute(new Float32Array(position.count*2),2);
    for(let i=0;i<position.count;i++){
      uv.setXY(i,-3.5+.21*uv.getX(i)+.17*x,.37*position.getY(i));
      uv1.setXY(i,.5,.5);
    }
    frame.push(g.setAttribute('uv1',uv1));
  }
  function panel(w,h,d,x,y,z,tilt=0,boards=1){
    const g=new T.BoxGeometry(w,h,d);
    const {position,normal,uv}=g.attributes;
    const uv1=new T.BufferAttribute(new Float32Array(position.count*2),2);
    const axis=w>h&&w>d?0:h>d?1:2;
    const across=h>d?1:2,span=across===1?h:d;
    const phase=.13*sin(9*x+11*y+7*z);
    for(let i=0;i<position.count;i++){
      const b=position.getComponent(i,(axis+1)%3),c=position.getComponent(i,(axis+2)%3);
      const end=Math.abs(normal.getComponent(i,axis))>.5;
      uv.setXY(i,-3.5+phase+.47*(b+c),.5+.33*(end?b-c:position.getComponent(i,axis)));
      const joined=boards>1&&Math.abs(normal.getComponent(i,across))<.5;
      uv1.setXY(i,joined?boards*(.5+position.getComponent(i,across)/span):.5,.5);
    }
    g.setAttribute('uv1',uv1);
    if(tilt)g.rotateX(tilt);
    frame.push(g.translate(x,y,z).toNonIndexed());
  }
  for(const side of [-1,1])post(side*1.55,-1.05,3.65,.98);
  for(const side of [-1,1])post(side*1.55,1.05,3.25,.78);
  panel(3.30,.09,.09,0,2.68,-1.05);
  panel(3.30,.09,.09,0,2.28,1.05);
  for(const side of [-1,1])panel(.08,.08,2.24,side*1.55,2.48,0,.19);
  panel(2.75,.10,.96,0,.86,.22,0,4);
  panel(2.58,.78,.09,0,.44,.64,0,4);
  for(const side of [-1,1])panel(.12,1.40,.84,side*1.18,.14,.22,0,3);
  const strip=Uint8Array.from({length:64},(_,i)=>[57,143,229][Math.min(i,63-i)]??255);
  const joints=new T.DataTexture(strip,64,1,T.RedFormat);
  joints.channel=1;
  joints.wrapS=T.RepeatWrapping;
  joints.minFilter=T.LinearMipmapLinearFilter;
  joints.magFilter=T.LinearFilter;
  joints.generateMipmaps=joints.needsUpdate=true;

  // Heap a little cloth over the four proud post ends. The side hems
  // follow the same fold as the top, down to the last pendant row.
  const frameSize=[3.10,2.10,2.746,2.346];
  const canopy=fitEaves(linenRoof(2,frameSize,.09,true),...frameSize,{
    sideLift:0,endLift:.002,cornerRadius:.132,beamEnd:.06,postLift:.083,
  });
  return {frame:mergeGeometries(frame),joints,canopy};
}

// Measured centres of the four feet on WoodenTable_01 and wooden_table_02.
// Fit a rigid plane through their average grades, then take up the remaining
// twist in the soil. The vase must share the resulting slope of the boards.
export function marketTable({x,z,ry,sc,small,u,v},ground){
  const a=sc*(small?.486:1.2765),b=sc*(small?.271:.3925);
  const c=cos(ry),s=sin(ry),up=new T.Vector3(0,1,0);
  const feet=[];
  let du=0,dv=0;
  for(const i of [-1,1])for(const j of [-1,1]){
    const y=ground(x+c*i*a+s*j*b,z-s*i*a+c*j*b);
    du+=i*y/(4*a);
    dv+=j*y/(4*b);
    feet.push(new T.Vector3(i*a,0,j*b));
  }
  const normal=new T.Vector3(-c*du-s*dv,1,s*du-c*dv).normalize();
  const quaternion=new T.Quaternion().setFromUnitVectors(up,normal)
    .multiply(new T.Quaternion().setFromAxisAngle(up,ry));
  const y=Math.min(...feet.map(p=>{
    p.applyQuaternion(quaternion);
    return ground(x+p.x,z+p.z)-p.y;
  }))-.003;
  const table={x,y,z,sc,quaternion};
  if(u==null)return {table};
  const p=new T.Vector3(.215,.84,-.102).multiplyScalar(sc).applyQuaternion(quaternion);
  const turn=quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(up,.6));
  const vase={x:x+p.x,y:y+p.y,z:z+p.z,sc:.78,quaternion:turn};
  return {table,vase,foot:[x+c*u+s*v,z-s*u+c*v]};
}

export const produceBaskets=[
  [-.36,produceDisplays[0][4],.46,.85], [.32,produceDisplays[0][4],.44,.92],
  ...produceDisplays.slice(2).map(([x,z,,,y],i)=>[x,y,z,i?.96:1]),
];

// Tables are built from narrow boards with a leg at each corner. Extend
// the legs into the soil so a level work surface can stand on a grade.
export function potteryBench(){
  const parts=[];
  function plank(x,y,z,w,h,d,angle=0){
    parts.push(new RoundedBoxGeometry(w,h,d,1,.006).rotateZ(angle).translate(x,y,z));
  }
  function board(x,y,z,w,d,n){
    for(let i=0;i<n;i++)plank(x,y-.031,z+d*((i+.5)/n-.5),w,.062,d/n-.004);
  }
  for(const [level,depth,z] of [[.61,.62,-1.18],[1.23,.54,-1.28],[1.83,.46,-1.36]]){
    board(0,level,z,3.9,depth,3);
    for(const x of [-1.85,0,1.85]){
      plank(x,level-.082,z,.09,.04,depth-.01);
    }
  }
  for(const x of [-1.85,0,1.85]){
    for(const z of [-1.52,-1.10])plank(x,.772,z,.10,2.0,.095);
  }
  const rise=.88,run=1.78;
  for(const sign of [-1,1]){
    plank(.91*sign,.78,-1.595,Math.hypot(rise,run),.077,.06,sign*Math.atan2(rise,run));
  }
  for(const [x,y,z,w,d,n] of [[.25,.89,.65,2.80,.95,4],[-1.78,.52,.15,.75,1.96,6]]){
    board(x,y,z,w,d,n);
    for(const i of [-1,1]){
      const sx=x+i*(w/2-.117);
      plank(sx,y-.103,z,.103,.083,d-.08);
      for(const j of [-1,1])plank(sx,(y-.30)/2,z+j*(d/2-.134),.105,y+.061,.105);
      plank(x,y-.108,z+i*(d/2-.134),w-.30,.092,.074);
    }
  }
  return mergeGeometries(parts);
}

// Attic black-glazed skyphos. The Met, 74.51.5875, c.450–400 BCE,
// gives a height of 76 mm, width of 140 mm and clay reserved at the foot.
export function skyphos(distant=false){
  const profile=[
    [.002,.005],[.021,.004],[.023,.000],[.029,.000],[.029,.005],
    [.025,.007],[.029,.014],[.037,.027],[.043,.044],[.046,.065],
    [.047,.071],[.047,.074],[.047,.076],[.043,.076],[.042,.067],
    [.039,.045],[.033,.029],[.023,.015],[.002,.011],
  ];
  // Even below one pixel of height, retain the open rim, reserved foot
  // and projecting handles. Only simplify the curves between them.
  const rings=distant?[0,3,4,8,10,12,13,16,18].map(i=>profile[i]):profile;
  const sides=distant?8:20;
  const parts=[new T.LatheGeometry(rings.map(p=>new T.Vector2(...p)),sides),
    new T.CylinderGeometry(.0023,.0023,.006,sides).translate(0,.008,0)];
  for(const side of [-1,1]){
    const path=[[-.016,.055,.039],[-.019,.061,.054],[-.014,.065,.065],
      [0,.066,.068],[.014,.065,.065],[.019,.061,.054],[.016,.055,.039]]
      .map(([z,y,x])=>new T.Vector3(side*x,y,z));
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),distant?4:12,.0035,distant?4:6,false));
  }
  const g=mergeGeometries(parts);
  const p=g.attributes.position,tint=new T.Color(),colors=[];
  for(let i=0;i<p.count;i++){
    const h=p.getY(i);
    tint.set(h<.006||(h>.070&&h<.075)?0xb9693c:0x30241f);
    colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

// Mix ochre and russet clay by stall. The second firing is always at
// least a third of the palette away without fixing which side is lighter.
const redClay=new T.Color(0xac5d3f),buffClay=new T.Color(0xd38c5e);
export function jarTone(x,z,second=false){
  const t=(x*17.13-z*43.25)%1;
  const offset=second?.5+.14*cos(x*71-z*32):0;
  const tint=redClay.clone().lerp(buffClay,(1+t+offset)%1);
  const ash=.094*sin(x*23+z*51+offset*4.1);
  tint.r*=1-ash*.47;
  tint.b*=1+ash;
  return tint;
}

// Shoulder and neck receive the two ends of each raised handle. The dark
// return inside the neck and the flared ring-foot remain visible close up.
export function handledAmphora(shaded=false,footY=0){
  const profile=[
    // Radius, height and relative light at each turn.
    [.098,.013,.37],[.127,footY,.49],[.159,footY,.57],[.159,.023,.81],[.113,.055,.77],[.109,.110,.86],
    [.135,.197,.92],[.211,.413,1],[.228,.501,1],[.228,.581,.98],[.202,.653,.94],
    [.158,.703,.94],[.099,.737,.86],[.086,.773,.83],[.085,.848,.94],[.092,.887,.82],
    [.121,.904,.96],[.122,.936,1.08],[.083,.936,.92],[.069,.89,.55],[.067,.77,.31],
    [.085,.72,.23],[.147,.68,.16],[.190,.62,.15],[.196,.54,.13],[.098,.22,.11],
  ];
  const parts=[new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),
    new T.CylinderGeometry(.105,.105,.01,20).translate(0,.219,0)];
  for(const side of [-1,1]){
    const path=[[.167,.675],[.193,.733],[.190,.816],[.165,.845],[.13,.856],[.08,.847]]
      .map(([x,y])=>new T.Vector3(side*x,y,0));
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.018,7,false));
  }
  if(shaded){
    // Light falls off rapidly inside the narrow opening. Wheel marks on
    // the wall follow its true height even at the closely spaced lip.
    for(const [part,geo] of parts.entries()){
      const {position,uv}=geo.attributes,col=[];
      for(let i=0;i<position.count;i++){
        let tone;
        if(part===0){
          const y=position.getY(i),a=uv.getX(i)*2*PI;
          const scorch=.15*Math.max(0,sin(2*a+7*y))**3;
          tone=profile[i%profile.length][2]*(1-scorch+.047*cos(4*a-8*y));
          uv.setY(i,y/.936);
        }else if(part===1)tone=.1;
        else tone=.57+.43*sin(uv.getX(i)*PI);
        col.push(tone,tone*.97,tone*.945);
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    }
  }
  return mergeGeometries(parts);
}

// Each entry gives the source mesh, local support point and scale.
// Allow hand-set rotation and scale variation without striking the board above.
export const potteryStock=[
  ['ceramicVase2',-1.35,.61,-1.16,.58],
  ['ceramicVase3',-.55,.61,-1.16,.52],
  ['antiqueVases',.41,.61,-1.16,.59],
  ['ceramicVase4',1.25,.61,-1.16,.78],
  ['smallVases',-1.25,1.23,-1.26,.74],
  ['jugs',-.48,1.23,-1.26,.88],
  ['ceramicPot',.53,1.23,-1.26,.63],
  ['ceramicVase2',1.30,1.23,-1.26,.56],
  ['jugs',-1.10,1.83,-1.35,.82],
  ['ceramicVase4',.08,1.83,-1.35,.74],
  ['ceramicPot',1.05,1.83,-1.35,.66],
  ['ceramicVase3',-.45,.89,.58,.82],
  ['ceramicVase2',.35,.89,.66,.78],
  ['jugs',1.02,.89,.62,.95],
  ['antiqueVases',1.91,0,-.29,.68],
  ['ceramicPot',1.94,0,1.09,.93],
  ['ceramicPot',-1.52,0,1.54,.64],
];

// The smaller two-handled vessel sits on the inspection bench.
export const potteryAmphorae=[
  [-1.78,.52,.55,.81],
  [2.17,0,.37,1.04],
];

export const cupPositions=[
  [-.96,.89,.951],[.03,.89,.973],[.84,.89,.94],[1.07,.89,.92],[1.31,.89,.942],
  [-.66,1.83,-1.34],[.52,1.83,-1.32],
];
