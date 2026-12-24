// The five doorways and west Ionic aisle follow YSMA and the Acropolis
// Museum. Widths, levels and jamb profiles fit the existing game footprint.
// The front of this model faces west (+Z).
import {Float32BufferAttribute,Matrix4} from 'three';
import {MeshBuilder,box,boxC,hash3} from './geom.js';
import {Ashlar} from './ashlar.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';

function dressedMarble(m,top,drop,colours){
  const g=m.geometry(),{position,normal,aux}=g.attributes;
  const rgb=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    const t=Math.min(1,(top-position.getY(i))/drop);
    const [r,v,b]=colours[aux.getZ(i)];
    const light=aux.getW(i)*(1-.16*t-.10*Math.max(0,-normal.getY(i))+.032*aux.getY(i));
    rgb[3*i]=r*light;
    rgb[3*i+1]=v*light*(1-.021*t);
    rgb[3*i+2]=b*light*(1-.052*t);
  }
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  ensureStoneUV(g);
  return g;
}




export function gatewayPlan(){
  // The three colonnade lines are measured on Stevens 1936, fig. 66: 14.6 m
  // from the west front to the gate wall and 7.8 m on to the east front.
  // Tanoulas fig. 1. Seven transverse beams per aisle. The narrower
  // central aisle sits between the two Ionic architraves.
  const axis=5.47/2,west=9,z=-5.60,east=z-7.80,depth=.86,edge=9.325;
  const facades=[-8.54,-5.62,-axis,axis,5.62,8.54];
  const pitch=(west-z)/8,rise=1.435;
  const ionic=[2,4,6].map(i=>west-i*pitch);
  const openings=facades.slice(1).map((right,i)=>{
    const rank=Math.abs(i-2);
    return {x:(facades[i]+right)/2,w:[4.65,2.12,1.64][rank],h:rise+[6.84,4.87,3.82][rank]};
  });
  const piers=[];
  let left=-edge;
  for(const {x,w} of openings){
    const end=x-w/2;
    piers.push({x:(left+end)/2,w:end-left});
    left=x+w/2;
  }
  piers.push({x:(left+edge)/2,w:edge-left});
  const wing=wingPlan();
  return {z,west,east,axis,edge,depth,facades,ionic,openings,piers,rise,pitch,wing};
}

// Heights of the courses, tall stones first. All walls share the lines of the gate wall, one of which
// runs along the cornice of the middle door. The height of a course is near that of the Erechtheion
// (.49 m); that of this building has not been looked up.
const course=.4925;
const courses=(from,to,tall=1.05)=>{
  const lines=[from],first=8.659+Math.ceil((from+tall-8.659)/course)*course;
  for(let y=first;y<to-.2;y+=course)lines.push(y);
  return [...lines,to];
};

// The building was left unfinished in 432. The lifting bosses still stand
// on the outer faces of its side walls (Tanoulas; Dinsmoor, The Propylaia),
// and the last skin of stone was never taken off between the drafted margins.
// The size and spacing of the bosses are estimates.
export function gatewayBosses(bosses,plain){
  const m=new MeshBuilder(),c=.74,shape=plain?[[1,1],[-1,1],[-1,-1],[1,-1]]
    :[[1,c],[c,1],[-c,1],[-1,c],[-1,-c],[-c,-1],[c,-1],[1,-c]],n=shape.length;
  // A foot, a shoulder and a head: how far out, half width, half height, and how much each faces outwards.
  const rings=plain?[[0,.12,.095,.3],[.080,.095,.070,.8]]:[[0,.128,.102,.25],[.050,.113,.088,.62],[.080,.080,.057,.95]];
  for(const [axis,face,y,s,out] of bosses){
    // Cut by eye, worn round by the ropes: no two alike.
    const v=k=>hash3(y*31,s*17,k)-.5,wide=1+.30*v(1),tall=1+.26*v(2),deep=1+.45*v(3),turn=.16*v(4),lean=.030*v(5);
    const put=(d,a,b,na,nb,no)=>{
      const u=wide*(a+turn*b)+lean*d/.08,w=tall*(b-turn*a)+.022*v(6+(a>0?1:0))*d/.08,l=Math.hypot(na,nb,no);
      return axis===2?m.v(s+u,y+w,face+out*d*deep,na/l,nb/l,out*no/l):m.v(face+out*d*deep,y+w,s+u,out*no/l,nb/l,na/l);
    };
    const all=rings.map(([d,w,h,f])=>shape.map(([c,e])=>put(d,w*c,h*e,c**5*(1-f),e**5*(1-f),f)));
    all.push(Array(n).fill(put(plain?.082:.086,0,0,0,0,1)));
    const flip=(axis===2?out:-out)<0;
    for(let k=1;k<all.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n,quad=[[all[k-1][i],all[k-1][j],all[k][j]],...(k<all.length-1?[[all[k-1][i],all[k][j],all[k][i]]]:[])];
      for(const [p,q,r] of quad)flip?m.t(p,r,q):m.t(p,q,r);
    }
  }
  return m.geometry();
}
/** A face as the masons left it: rough inside the margins, with a boss on every stone that a crane set. */
function unfinished(wall,bosses,axis,side,face,from,to,lines){
  for(const [a,b,y0,y1,row] of wall.wall(axis,side,face,from,to,lines,{rough:true})){
    // Too low for a dressing scaffold, too high for passing hands.
    if(row<1||y1>lines.at(-1)-.3||b-a<.8)continue;
    bosses.push([axis,face-side*.004,(y0+y1)/2-.02,(a+b)/2+((row*7)%3-1)*.05,side]);
  }
}

export function gatewayCrosswall({z,depth,openings,piers,edge,rise}){
  const wall=new Ashlar(),top=11.28;
  // Dressed marble courses on both faces, from the level of the threshold. The lintels end on the
  // architraves below: two coincident soffits produce a black stripe in ray-traced views.
  const voids=openings.map(({x,w,h})=>({a:x-w/2,b:x+w/2,sill:-1,head:h+.296}));
  for(const side of [-1,1])wall.wall(2,side,z+side*depth/2,-edge,edge,courses(rise,top),{openings:voids});
  for(const {x,w} of piers)wall.core(x,top/2,z,w,top,.3);
  for(const {x,w,h} of openings)wall.core(x,(top+h+.3)/2,z,w,top-h-.3,.3);
  for(const s of [-1,1])wall.core(s*(edge+.2),top/2,z,.4,top,.3);
  wall.plain(m=>{for(const {x,w,h} of openings){
    for(const side of [-1,1]){
      boxC(m,x+side*(w/2+.105),h/2,z,.22,h,depth+.12,.012);
      for(const face of [-1,1]){
        boxC(m,x+side*(w/2+.048),h/2,z+face*(depth/2+.068),.065,h,.037,.006);
      }
    }
    boxC(m,x,h+.148,z,w+.51,.296,depth+.16,.013);
    boxC(m,x,h+.339,z,w+.625,.089,depth+.262,.009);
  }});
  return wall.geometry();
}

// The Acropolis Museum identifies rail sockets in the c. 410 BCE parapet
// slabs. Rail height, section, spacing and metal finish remain conjectural.
export function nikeRail(){
  const m=new MeshBuilder(),base=.325,rise=.29;
  function run(length,segments,shareLast=false){
    boxC(m,0,base+rise,0,length,.039,.045,.007);
    for(let i=0;i<=segments-(shareLast?1:0);i++){
      const u=length*(i/segments-.5);
      boxC(m,u,base+rise/2,0,.036,rise,.036,.004);
      boxC(m,u,base+.017,0,.07,.034,.07,.005);
    }
  }
  m.push().translate(0,0,-6.5);
  run(11.2,8);
  m.pop();
  for(const s of [-1,1]){
    m.push().translate(s*5.6,0,.125).rotateY(Math.PI/2);
    run(13.25,10,true);
    m.pop();
  }
  return m.geometry();
}

// The west hall falls towards the approach. A continuous ramp carries
// the central passage while five marble treads approach each side pair.
// Stair widths and the eastern transition to the game terrain are fitted.
export function gatewayPaving(p){
  const m=new MeshBuilder(),lip=p.z+p.depth/2;
  const high=p.rise,end=p.east-.93;
  const slab=(x1,x2,z1,z2,y,cols=1,rows=1)=>{
    // A continuous bed under the bevels prevents a floor ray falling
    // through at the exact centreline or at a transverse joint.
    const bed=y-.006;
    m.quadP([x1,bed,z2],[x2,bed,z2],[x2,bed,z1],[x1,bed,z1]);
    // A solid plinth under the much higher east hall and its return
    // steps. Leave the perimeter joints clear of overlapping faces.
    box(m,[x1+.006,-1.16,z1+.006],[x2-.006,y-.22,z2-.006]);
    const w=(x2-x1)/cols,d=(z2-z1)/rows;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)
      boxC(m,x1+(i+.5)*w,y-.15,z1+(j+.5)*d,w,.3,d,.0035);
  };
  const run=6.65,width=1.84,tread=.425;
  slab(-10.2,10.2,end,lip,high,11,4);
  for(let i=0;i<11;i++)slab(-10.2,10.2,end-(i+1)*.348,end-i*.348,high-(i+1)*.189,11);
  slab(-10.2,10.2,run,10,0,11,2);
  slab(-10.2,10.2,10,10.45,-.14,11);
  for(const s of [-1,1]){
    const a=s<0?-10.2:width,b=s<0?-width:10.2;
    for(let i=0;i<5;i++)slab(a,b,lip+i*tread,lip+(i+1)*tread,high-i*high/5,5);
    slab(a,b,lip+5*tread,run,0,5,5);
  }
  const slope=Math.atan2(high,run-lip),len=Math.hypot(high,run-lip);
  m.push().translate(0,high,lip).rotateX(slope);
  m.quadP([-width,-.006,len],[width,-.006,len],[width,-.006,0],[-width,-.006,0]);
  for(let j=0;j<22;j++)for(const s of [-1,1])
    boxC(m,s*width/2,-.15,(j+.5)*len/22,width,.30,len/22,.004);
  m.pop();
  // An inclined stone cheek carries each raised edge of the ramp.
  for(const s of [-1,1]){
    const x=s*width;
    const face=[[x,high-.02,lip],[x,-.18,lip],[x,-.18,run],[x,-.02,run]];
    m.quadP(...(s<0?face:face.reverse()));
  }
  return m.geometry();
}

// Tanoulas, Exploring Modernity, p. 55, fig. 5. The hall dimensions
// and timber arrays follow his section. Window, door and porch locations
// are local estimates. The west end of the south porch opens to Nike.
function wingPlan(){
  const t=.68,front=9.64,colX=10.18,partition=14.53,far=partition+t/2+9.40+t;
  const start=8.36,end=start+2*t+10.73,mid=(start+end)/2,top=5.92;
  const columns=[mid-3.02,mid,mid+3.02];
  const portals=[
    {z:10.91,w:1.22,sill:1.36,h:1.98},
    {z:14.91,w:2.07,sill:0,h:3.91},
    {z:18.03,w:1.22,sill:1.36,h:1.98},
  ];
  const walls=[];
  const wall=(x,z,w,d)=>walls.push({x,z,w,d});
  for(const side of [-1,1]){
    const tip=side<0?far:partition+t/2;
    wall(side*(tip+front)/2,start+t/2,tip-front,t);
    // The south-west corner is a free-standing anta, not a return wall.
    if(side<0)wall(-(tip+front)/2,end-t/2,tip-front,t);
    for(const z of [start+t/2,end-t/2])wall(side*colX,z,.98,.82);
  }
  wall(-(far-t/2),mid,t,end-start-2*t);
  wall(partition,mid,t,end-start-2*t);
  const door=portals[1];
  for(const [a,b] of [[start+t,door.z-door.w/2],[door.z+door.w/2,end-t]])
    wall(-partition,(a+b)/2,t,b-a);
  return {t,front,colX,partition,far,start,end,mid,top,columns,portals,walls};
}

// Each ceiling has its own bearing plane. The side beams span 6.45 m
// and the central ones span 5.47 m. Recessed marble faces, blue lids and
// flat stars follow the Acropolis Museum double-panel fragment; the coffers
// themselves are drawn by coffers.js. Their number is an interpretation.
export function gatewayCeiling(p){
  const m={beam:new MeshBuilder()};
  const {axis,z,west,east,pitch}=p;
  const beams=[],panels=[];
  function panel(x0,x1,z0,z1,y,nx,nz){
    const w=(x1-x0)/nx,d=(z1-z0)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      panels.push({x:x0+(i+.5)*w,z:z0+(j+.5)*d,y,w,d});
    }
  }
  // Each epistyle bears directly on the three Ionic capitals, at 9.8 m.
  const half=.32;
  for(const side of [-1,1]){
    const x=side*axis;
    for(let j=0;j<4;j++){
      const u=z+(2*j+1)*pitch;
      boxC(m.beam,x,10.066,u,.682,.532,2*pitch,.008);
      boxC(m.beam,x,10.386,u,.782,.108,2*pitch,.007);
    }
  }
  const coords=[-axis-6.45,-axis,axis,axis+6.45];
  for(let i=0;i<3;i++){
    const a=coords[i],b=coords[i+1];
    for(let j=1;j<8;j++){
      const u=z+j*pitch;
      beams.push({x:(a+b)/2,z:u,length:b-a,aisle:i,half,top:10.87});
      boxC(m.beam,(a+b)/2,10.655,u,b-a,.43,2*half,.008);
    }
    for(let j=0;j<8;j++){
      // The last bay ends at the ledge inside the west entablature, with one row.
      const z0=z+j*pitch+(j===0?p.depth/2:half),z1=z+(j+1)*pitch-(j===7?1.055:half);
      panel(a+(i===0?.085:.39),b-(i===2?.085:.39),z0,z1,10.87,i===1?9:11,j===7?1:2);
    }
  }
  const dx=18.20/11;
  for(let i=1;i<=10;i++){
    const x=-9.10+i*dx;
    beams.push({x,z:(east+z)/2,length:z-east,aisle:3,half,top:11.80});
    boxC(m.beam,x,11.54,(east+z)/2,2*half,.52,z-east,.009);
  }
  for(let i=0;i<11;i++){
    const x=-9.10+i*dx;
    panel(x+(i?half:0),x+dx-(i===10?0:half),east+.62,z-p.depth/2,11.80,2,10);
  }
  return {m,beams,panels};
}

// Wall openings are voids through the partition. The asymmetrical door
// and two windows belong to the porch wall only. Timber window frames,
// shutter positions and threshold mouldings are conjectural.
export function gatewayWings(p){
  const w=p.wing;
  const m=Object.fromEntries(['stone','band','wood','bronze','floor','beam','blue','red'].map(k=>[k,new MeshBuilder()]));
  const wall=m.wall=new Ashlar(),bosses=[];
  const {t,front,colX,partition,far,start,end,mid,top}=w;
  const innerStart=start+t,innerEnd=end-t,ceiling=top+.46;
  const high=top+1.56,low=.36;
  const lines=courses(low,ceiling,.9);
  // Each wall shows four faces. The outer ones of both wings were never dressed down.
  for(const {x,z,w:sx,d:sz} of w.walls){
    boxC(m.band,x,low/2,z,sx,low,sz,.004);
    if(Math.abs(x)!==colX&&x!==-partition)wall.core(x,(low+ceiling)/2,z,sx<sz?.24:sx-.4,ceiling-low,sx<sz?sz+.4:.24);
    const side=Math.sign(x);
    for(const s of [-1,1]){
      const outerX=s===side&&Math.abs(x)+sx/2>partition+t/4&&(side>0||Math.abs(x)+sx/2>far-.01);
      const outerZ=(s<0?z<start+t:z>end-t)&&Math.abs(Math.abs(x)-colX)>.1;
      const across=[0,s,x+s*sx/2,z-sz/2,z+sz/2,lines],along=[2,s,z+s*sz/2,x-sx/2,x+sx/2,lines];
      if(x===-partition)continue;
      if(outerX)unfinished(wall,bosses,...across);else wall.wall(...across);
      if(outerZ)unfinished(wall,bosses,...along);else wall.wall(...along);
    }
  }
  // The wall between porch and chamber, with its door and two windows.
  const voids=w.portals.map(a=>({a:a.z-a.w/2,b:a.z+a.w/2,sill:a.sill>0?a.sill-.096:-1,head:a.sill+a.h+.204}));
  for(const s of [-1,1])wall.wall(0,s,-partition+s*t/2,innerStart,innerEnd,lines,{openings:voids,bear:.28});
  [...voids,null].forEach((o,i)=>{
    const from=i?voids[i-1].b:innerStart-.2,to=o?o.a:innerEnd+.2;
    wall.core(-partition,(low+ceiling)/2,(from+to)/2,.24,ceiling-low,to-from);
    if(!o)return;
    wall.core(-partition,(o.head+ceiling)/2,(o.a+o.b)/2,.24,ceiling-o.head,o.b-o.a);
    if(o.sill>0)wall.core(-partition,o.sill/2,(o.a+o.b)/2,.24,o.sill,o.b-o.a);
  });
  for(const a of w.portals){
    if(a.sill>0){
      boxC(m.band,-partition,low/2,a.z,t,low,a.w,.004);
      boxC(m.stone,-partition,a.sill-.048,a.z,t+.21,.096,a.w+.3,.009);
    }
    const head=a.sill+a.h;
    for(const s of [-1,1]){
      const z=a.z+s*(a.w/2+.051);
      boxC(m.stone,-partition,a.sill+a.h/2,z,t+.14,a.h,.114,.008);
      boxC(m.stone,-partition+t/2+.085,a.sill+a.h/2,z-.03*s,.03,a.h,.035,.004);
      if(a.sill>0){
        // Rebated open shutter against the inner wall.
        const face=-partition-t/2-.051;
        for(let board=0;board<4;board++)
          boxC(m.wood,face,a.sill+a.h/2,a.z+s*(a.w/2+.09+(board+.5)*a.w/8),.053,a.h-.028,a.w/8-.003,.004);
        for(const dy of [.32,a.h-.32]){
          boxC(m.wood,face-.047,a.sill+dy,a.z+s*(.75*a.w+.09),.042,.099,a.w/2,.003);
          boxC(m.bronze,face-.077,a.sill+dy,a.z+s*(a.w/2+.18),.021,.03,.036,.004);
        }
      }
    }
    boxC(m.stone,-partition,head+.102,a.z,t+.16,.204,a.w+.29,.009);
    boxC(m.stone,-partition,head+.243,a.z,t+.245,.078,a.w+.397,.006);
  }
  // Nine joists above the unobstructed chamber, eighteen closer-spaced
  // members above the portico. Only the edge pieces have reduced widths.
  const roofPlans=[];
  for(const side of [-1,1]){
    const tip=side<0?far:partition+t/2;
    const width=tip-front,d=end-start,cx=side*(tip+front)/2;
    const hallW=side<0?far-partition:0;
    roofPlans.push({x:cx,z:mid,width,depth:d,base:high});
    const columns=w.columns.map(z=>[side*colX,z]);
    const ends=[start+t/2,...columns.map(c=>c[1]),end-t/2];
    // The subfloor runs up to the bottom of each 3 mm paving joint.
    boxC(m.floor,cx,-1.883,mid,width,3.754,d);
    const count=Math.ceil(width/1.35);
    for(let j=0;j<8;j++)for(let i=0;i<count;i++)
      boxC(m.floor,side*(front+width*(i+.5)/count),-.08,start+d*(j+.5)/8,width/count,.16,d/8,.003);
    if(side===-1){
      // Both end beams are seated in sockets. Centre the published
      // lengths and gaps over the clear span, burying the ends in stone.
      const cx=-(far-t+partition+t/2)/2;
      let z=mid-(.42+7*.7+.54+7*.7+.54)/2;
      for(let i=0;i<9;i++){
        const size=i===0?.42:i===8?.54:.7;
        const gap=i===7?.54:.7;
        boxC(m.beam,cx,ceiling+.22,z+size/2,9.70,.44,size,.005);
        // Tanoulas infers timber coffers. Divider spacing is conjectural.
        if(i<8)for(let k=1;k<13;k++)
          boxC(m.wood,cx+9.4*(k/13-.5),ceiling+.349,z+size+gap/2,.095,.19,gap,.004);
        z+=size+gap;
      }
      for(const side of [-1,1])boxC(m.stone,cx+side*4.59,ceiling-.097,mid,.33,.194,d-2*t,.006);
      boxC(m.wood,-(partition+far-t/2)/2,ceiling+.49,mid,hallW-t/2,.10,d-2*t);
    }
    let z=mid-(.25+16*.465+.29+17*.17)/2;
    for(let j=0;j<18;j++){
      const size=j===0?.25:j===17?.29:.465;
      boxC(m.beam,side*(partition+colX)/2,ceiling+.135,z+size/2,4.45,.27,size,.004);
      z+=size+.17;
    }
    boxC(m.wood,side*(partition+colX)/2,ceiling+.32,mid,4.47,.1,d-2*t);
    // A continuous architrave and square blank metopes interrupted by
    // painted triglyphs. The roof return behind the last anta stays open.
    boxC(m.stone,side*colX,top+.23,mid,.94,.46,d,.006);
    boxC(m.stone,side*colX,ceiling+.47,mid,.9,.94,d,.006);
    boxC(m.red,side*(colX-.464),ceiling,mid,.072,.064,d,.004);
    for(let i=0;i<ends.length*2-1;i++){
      const u=(ends[i>>1]+ends[(i+1)>>1])/2;
      boxC(m.blue,side*(colX-.48),ceiling+.38,u,.064,.645,.36,.004);
      for(const k of [-1,0,1])boxC(m.blue,side*(colX-.532),ceiling+.38,u+.127*k,.044,.625,.084,.003);
    }
    for(const edge of [start+t/2,end-t/2]){
      const h=side===1&&edge>mid?1.40:.94;
      boxC(m.stone,side*(tip+colX+.47)/2,ceiling+.94-h/2,edge,width-.47-colX+front,h,t,.006);
    }
    boxC(m.stone,side*(tip-t/2),ceiling+.47,mid,t,.94,d-2*t,.006);
    boxC(m.stone,cx,high-.08,mid,width+.62,.16,d+.62,.005);
  }
  return {m,roofPlans,bosses};
}

// Unsculpted metopes and an extra triglyph bay above the enlarged opening.
export function gatewayOrder(p){
  const m=Object.fromEntries(['stone','band','blue','red'].map(k=>[k,new MeshBuilder()]));
  const wall=m.wall=new Ashlar(),bosses=[];
  const ends=[p.west,p.east];
  const roofs=[];
  for(const z of ends){
    const front=z>0,dir=front?1:-1,level=front?0:p.rise;
    const y=level+8.81,top=y+2.43;
    const outer=z+dir*1.17,inner=p.z;
    roofs.push({z:(outer+inner)/2,length:Math.abs(outer-inner),base:top});
    // Divide the two full-height wall plates at the rise in the roof.
    const end=z-dir*1.54,back=p.z;
    const run=Math.abs(end-back),center=(end+back)/2;
    for(const side of [-1,1]){
      boxC(m.band,side*9.8,level+.285,center,.95,.57,run,.004);
      // Smooth within, on the anta and towards the hall; outside as the masons left it.
      const lines=courses(level+.57,top),lo=Math.min(end,back),hi=Math.max(end,back);
      wall.wall(0,-side,side*(9.8-.475),lo,hi,lines);
      wall.wall(2,dir,end,side*9.8-.475,side*9.8+.475,lines);
      unfinished(wall,bosses,0,side,side*(9.8+.475),lo,hi,lines);
      wall.core(side*9.8,(level+.57+top)/2,center,.4,top-level-.57,run-.2);
      boxC(m.stone,side*9.8,y-.124,end,1.086,.248,1.03,.008);
      boxC(m.stone,side*9.8,y+(top-y)/2,(end+z)/2,.95,top-y,1.54,.004);
    }
    const face=z+dir*.70;
    boxC(m.stone,0,y+.441,z,19.46,.882,1.4,.008);
    boxC(m.stone,0,y+1.385,z,19.46,1.006,1.4,.006);
    boxC(m.stone,0,top-.271,z,20.55,.542,2.07,.006);
    boxC(m.red,0,y+.867,face+dir*.035,19.52,.073,.088,.005);
    const xs=[];
    for(let i=0;i<5;i++){
      const a=p.facades[i],b=p.facades[i+1],n=i===2?3:2;
      for(let j=0;j<n;j++)xs.push(a+(b-a)*j/n);
    }
    xs.push(p.facades[5]);
    // Mutules over every triglyph and every metope.
    xs.forEach((x,i)=>{
      boxC(m.blue,x,y+1.858,face+dir*.245,.538,.056,.165,.003);
      if(i)boxC(m.blue,(x+xs[i-1])/2,y+1.858,face+dir*.17,.538,.056,.31,.003);
    });
    for(const x of xs){
      boxC(m.blue,x,y+1.395,face+dir*.047,.538,.96,.101,.006);
      for(let i=-1;i<=1;i++)boxC(m.blue,x+i*.178,y+1.395,face+dir*.118,.127,.935,.061,.006);
      boxC(m.stone,x,y+.764,face+dir*.079,.562,.084,.16,.004);
      for(let n=0;n<6;n++)boxC(m.blue,x+(n-2.5)*.086,y+.683,face+dir*.098,.056,.078,.056,.003);
    }
  }
  // Over the lids of the coffers.
  box(m.stone,[-9.46,11.075,p.z],[9.46,11.14,p.west]);
  box(m.stone,[-9.46,12.0,p.east],[9.46,12.12,p.z]);
  boxC(m.stone,0,11.835,p.z,19.46,1.11,.742);
  return {m,roofs,bosses};
}
