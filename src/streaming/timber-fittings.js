import {CylinderGeometry, DataTexture, LinearFilter, LinearMipmapLinearFilter, Matrix4, RGBAFormat, SRGBColorSpace} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const block=(w,h,d,x,y,z,r=.003)=>new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z);

// Shared by exposed log ends and the pin on the oil press. Vary the
// latewood width, medullary rays and chopped surface independently.
export function endGrain(){
  const n=192,pixels=new Uint8ClampedArray(n*n*4);
  let seed=919;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=2*(i+.5)/n-1,y=2*(j+.5)/n-1;
    const u=x+.047+.025*Math.sin(5*y),v=y-.027;
    const r=Math.hypot(u,v),a=Math.atan2(v,u);
    const phase=r*(15+.58*Math.sin(3*a)+.36*Math.sin(5*a+.9*r))+.22*Math.sin(11*r);
    const band=Math.cos(phase*2*Math.PI);
    const ring=7*band-26*((1-band)*.5)**5;
    const ray=Math.sin(a*38+.31*Math.cos(9*a)+1.8*r);
    const grain=((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)-.5;
    // The deep split is modelled. Stain the exposed edge and draw two
    // hairline checks that peter out as they approach the centre.
    const check=(across,along,start)=>Math.max(0,1-108*Math.abs(across+.006*Math.sin(39*along)))*
      Math.min(1,Math.max(0,(along-start)*14));
    const cracks=check(x,y,.33)+check(.71*x+.7*y,x,-.01)*.53+check(.4*x-.92*y,-x,.55);
    const tool=4*Math.sin(97*x+9*y+2*Math.sin(5*x));
    const shade=ring+ray*6+grain*37+tool+9*r-13*Math.exp(-r*4)-68*cracks;
    const p=(j*n+i)*4;
    pixels[p]=143+shade;
    pixels[p+1]=107+shade*.89;
    pixels[p+2]=71+shade*.64;
    pixels[p+3]=255;
  }
  const map=new DataTexture(new Uint8Array(pixels.buffer),n,n,RGBAFormat);
  map.colorSpace=SRGBColorSpace;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Lay the vertical fibres in rough_wood along a board's longest axis
// before it is pitched, raked or turned. A whole-tile offset in U lets
// this chart share the ordinary furniture draw with uncharted turnings.
export function timberBoard(w,h,d,x,y,z,r=.003,seed=0){
  const g=new RoundedBoxGeometry(w,h,d,1,r);
  const {position:p,uv}=g.attributes;
  const axis=w>=h&&w>=d?0:h>=d?1:2;
  const length=Math.max(w,h,d),across=w+h+d-length;
  const phase=7.92*x+14.15*y+11.17*z+seed;
  // Even a long press lever comes from one continuous piece. Leave
  // room at both ends of the image for the texture filter footprint.
  const along=Math.min(.43,.92/Math.max(length,across));
  const u=-3.5+(.46-.2*across)*Math.sin(phase-.31);
  const v=.5+(.47-along*.5*Math.max(length,across))*Math.sin(1.3*phase);
  for(let i=0;i<p.count;i++){
    const b=p.getComponent(i,(axis+1)%3),c=p.getComponent(i,(axis+2)%3);
    // The six faces of a rounded box are in +X,-X,+Y,-Y,+Z,-Z
    // order. Unfold the end faces separately to keep a finite texel area.
    const end=Math.floor(i*3/p.count)===axis;
    uv.setXY(i,u+.4*(b+c),v+along*(end?b-c:p.getComponent(i,axis)));
  }
  return g.translate(x,y,z);
}

const board=timberBoard;

// Keep the straight top face against the shelf while the lower edge
// tapers toward its nose. Carry the round-over normals through that cut.
function corbel(x,y){
  const height=.207,depth=.313,slope=(height-.036)/depth;
  const g=board(.072,height,depth,x,-height/2,depth/2,.004);
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
    const factor=1-p.getZ(i)*slope/height;
    const nx=n.getX(i),ny=n.getY(i)/factor,nz=n.getZ(i)+ny*p.getY(i)*slope/height;
    const len=Math.hypot(nx,ny,nz);
    n.setXYZ(i,nx/len,ny/len,nz/len);
    p.setY(i,y+p.getY(i)*factor);
  }
  return g.translate(0,0,.056);
}

export function wallShelves(w,decks){
  const end=w/2-.061;
  // The extra bay on the two long wine and pottery racks leaves room
  // for the shoulders and handles of the mixing bowls below.
  const posts=w>4?[-end,-.82,1,end]:[-end,0,end];
  const wood=[],dark=[];
  let base=0;
  for(const top of decks){
    const underside=top-.055;
    wood.push(board(w,.055,.47,0,top-.0275,.225,.005));
    for(const x of posts){
      dark.push(board(.072,underside-base,.066,x,(underside+base)/2,.023),
        corbel(x,underside));
    }
    base=top;
  }
  for(const x of posts)dark.push(board(.072,.18,.066,x,base+.09,.023));
  return {wood,dark};
}

// A shallow cupboard sits against continuous plaster. Stock bears on
// the sill at y=0, clear of the vertical boards behind it.
export function wallCupboard(w,h){
  const sill=board(w+.10,.048,.275,0,-.024,.1375,.004);
  const cap=board(w+.16,.061,.238,0,h+.0305,.119,.005);
  const n=Math.ceil(w/.17);
  const back=Array.from({length:n},(_,i)=>board(w/n,h,.028,(i-(n-1)/2)*w/n,h/2,.014));
  const cheeks=[-1,1].map(sign=>board(.037,h,.185,sign*(w+.037)/2,h/2,.0925));
  return {wood:back,dark:[sill,cap,...cheeks]};
}

// The outside slats fit between the posts. Twelve narrow air gaps allow
// the undersides of the vessels to dry alongside their walls.
export function dryingFrame(){
  const posts=[],rails=[],slats=[];
  for(const x of [-.64,.64])for(const z of [-.26,.26])
    posts.push(board(.068,.78,.068,x,.39,z));
  for(const top of [.13,.67]){
    for(const z of [-.253,.253])rails.push(board(1.28,.052,.062,0,top-.056,z));
    for(let i=-3;i<=3;i++)slats.push(board(.155,.03,.62,i*.174,top-.015,0));
  }
  return {posts,rails,slats};
}

// Coordinates run along the tavern's right wall. End blocks rise from
// the stone base on either side of the seat, one carrying the oil lamp.
export function banquette(hw){
  const x=hw-.34,z=-1.68,height=.5,length=2.68,clear=length-.24;
  const stone=[block(.672,.08,length+.08,x-.044,.04,z,.007),
    block(.60,.36,length,x-.014,.26,z,.006)];
  const wood=[],dark=[];
  for(const sign of [-1,1]){
    stone.push(block(.628,.25,.12,x-.028,height+.065,z+sign*(length/2-.06),.009));
    wood.push(board(.324,.06,clear,x-.036+sign*.162,height-.03,z,.004));
    wood.push(board(.068,.153,clear,x+.258,height+.23+sign*.0765,z,.004));
    for(const offset of [-.98,0,.98])dark.push(new CylinderGeometry(.009,.01,.012,10)
      .rotateZ(Math.PI/2).translate(x+.221,height+.23+sign*.0765,z+offset));
  }
  const throwEdge={x:x-.36,z:z-.32,ry:-Math.PI/2};
  const pillows={x:x+.072,y:height,z:z+.62,ry:-Math.PI/2-.20,scale:.72};
  return {x,z,height,length,stone,wood,dark,throwEdge,pillows};
}

// The cut at each end remains horizontal even when the legs rake out.
// x and z describe the mortise at the upper end of the post.
function raked(leg,len,x,z,dx,dz){
  return leg.applyMatrix4(new Matrix4().set(
    1,-dx/len,0,x+dx/2,
    0,1,0,len/2,
    0,-dz/len,1,z+dz/2,
    0,0,0,1));
}

export function threeLegTable(w,d,h){
  const top=[],len=h-.115;
  for(const i of [-1,0,1])top.push(board(w,.06,d/3,0,h-.03,i*d/3,.002));
  const apron=board(.84*w,.055,.79*d,0,len+.0275,0);
  const legs=[];
  for(const [u,v] of [[-.327,-.287],[-.327,.287],[.355,0]]){
    legs.push(raked(new CylinderGeometry(.036,.024,len,10),len,u*w,v*d,
      Math.sign(u)*.093*len,Math.sign(v)*.072*len));
  }
  return {wood:top,dark:[apron,...legs]};
}

export function squareStool(h){
  const seat=board(.42,.05,.34,0,h-.025,0,.006);
  const len=h-.05,dark=[];
  for(const side of [-1,1]){
    const z=side*.105;
    for(const sign of [-1,1]){
      dark.push(raked(board(.048,len,.048,0,0,0),len,
        sign*.139,z,sign*.031,side*.028));
    }
    const t=1-.34*h/len;
    dark.push(board(2*(.139+.031*t),.034,.031,0,h*.34,z+side*.028*t));
  }
  return {wood:[seat],dark};
}

export function cedarChest(w,h,d){
  const foot=.09,lid=.06,body=h-foot-lid;
  const wood=[board(w-.06,body,d-.06,0,foot+body/2,0)];
  const dark=[board(w+.06,lid,d+.06,0,h-lid/2,0,.006)];
  for(const x of [-w*.44,w*.44])for(const z of [-d*.42,d*.42])
    dark.push(board(.075,h-lid,.075,x,(h-lid)/2,z));
  const rail=h-lid-.049;
  for(const y of [foot+.049,rail])
    dark.push(board(w*.88,.044,.034,0,y,d/2-.016));
  const bronze=[
    block(.084,.058,.011,0,rail,d/2+.006,.002),
    block(.03,.076,.009,0,rail+.042,d/2+.015,.002),
    new CylinderGeometry(.007,.009,.011,10).rotateX(Math.PI/2).translate(0,rail,d/2+.024),
  ];
  return {wood,dark,bronze};
}
