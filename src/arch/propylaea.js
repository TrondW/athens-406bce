// The five doorways and west Ionic aisle follow YSMA and the Acropolis
// Museum. Widths, levels and jamb profiles fit the existing game footprint.
// The front of this model faces west (+Z).
import {Float32BufferAttribute,Matrix4} from 'three';
import {MeshBuilder,box,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {mulberry32} from '../core/rng.js';
import {treadDepth} from '../world/gateway.js';

// Individual headers in the exposed centre of the ascent. Break the
// transverse joints between rows, and round the lip more where the
// passage sees most traffic. The stone cuts and wear are conjectural.
export function gatewayTrackRow(halfWidth,depth,y,z,drop,row,rgb,joint=null){
  const rng=mulberry32(406704+row+Math.round(halfWidth*1000));
  const top=y+.01,front=z+depth/2+.04,back=z-depth/2-.026;
  const m=new MeshBuilder();
  // Set the backing just inside the nosing. Even the narrow joints
  // have a solid bearing surface above the hillside.
  if(joint===null)box(m,[-halfWidth,top-drop-.57,back],[halfWidth,top-.009,front-.024],0,[0,0,0,.66]);
  else{
    box(m,[-halfWidth,top-drop-.57,back],[joint,top-.009,front-.024],0,[0,0,0,.66],{px:false});
    box(m,[joint,top-drop-.57,back],[halfWidth,top-.009,front-.024],0,[0,0,0,.66],{nx:false});
  }
  const cuts=row%2?[-.53,-.064,.467,1]:[-.34,.322,1];
  let start=-halfWidth;
  for(const cut of cuts){
    const cutX=(cut===1?1:cut+.038*(rng()-.5))*halfWidth;
    const end=joint!==null&&start===-halfWidth?joint:cutX;
    const wear=1-Math.abs((start+end)/2)/halfWidth;
    const bevel=.005+.009*wear+.003*rng();
    const tone=.936+.108*rng()+.035*wear;
    box(m,[start+.0025,top-drop-.063,back+.003],[end-.0025,top,front-.004*rng()],
      bevel,[0,0,0,tone],{bottom:false,nz:false});
    start=end;
  }
  const g=m.geometry(),{position,aux}=g.attributes;
  const colors=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    const foot=Math.min(1,Math.max(0,(top-position.getY(i))/drop));
    const rear=Math.min(1,Math.max(0,(front-position.getZ(i))/depth));
    const light=aux.getW(i)*(1-.29*foot-.094*rear+.026*aux.getY(i));
    colors[i*3]=rgb[0]*light;
    colors[i*3+1]=rgb[1]*light*(.985-.035*foot);
    colors[i*3+2]=rgb[2]*light*(.957-.074*foot);
  }
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  ensureStoneUV(g);
  return g;
}

// Give each run of paving a continuous seat just below the joints.
// Half stones at the ends of the second row break the bond. The two
// end pieces are cut from a single blank and share its colour.
export function gatewayLanding(halfWidth,z0,z1,y,tone){
  const m=new MeshBuilder(),pitch=2*halfWidth/7,depth=(z1-z0)/2;
  box(m,[-halfWidth,y-.19,z0],[halfWidth,y-.008,z1+.021],0,[0,0,0,.64]);
  const colours=[[1,.968,.912]];
  for(let row=0;row<2;row++){
    const left=-halfWidth-row*pitch/2;
    const bank=colours.length;
    for(let i=0;i<7;i++)colours.push(tone());
    const back=z0+depth*row;
    for(let i=0;i<7+row;i++){
      const x0=Math.max(-halfWidth,left+pitch*i);
      const x1=Math.min(halfWidth,left+pitch*(i+1));
      const front=row?z1+.032:back+depth-.003;
      box(m,[x0+.003,y-.24,back+.003],[x1-.003,y,front],.006,
        [0,0,bank+i%7,1],{bottom:false});
    }
  }
  return dressedMarble(m,y,.22,colours);
}

// Projecting top and foot courses frame an otherwise plain block.
// Preserve the bearings and the space beside the two flights.
export function gatewayPlinth({x,y,z,kind}){
  const m=new MeshBuilder().translate(x,y,z);
  // At the low approach angle a full-width pale lip hides both ankles
  // against the sunlit wall. Recess the darker bearing stone under each
  // statue. The joint height and colour are interpretive.
  const base=kind==='statue'?1.644:1.78;
  for(const [low,high,width,tone,bevel] of [
    [0,.22,1.65,.972,.015],[.22,.31,1.45,.906,.009],
    [.31,.36,1.34,.938,.005],[.36,1.49,1.28,.982,.008],
    [1.49,1.548,1.35,.934,.005],[1.548,1.58,1.425,.988,.005],
    [1.58,base,1.52,1.02,.012]
  ])boxC(m,0,(high+low)/2,0,width,high-low,width,bevel,[0,0,0,tone]);
  if(base<1.78)boxC(m,0,(base+1.78)/2,0,1.15,1.78-base,.96,.008,[0,0,1,1]);
  return dressedMarble(m,y+1.78,1.78,[[1,.983,.95],[.39,.38,.355]]);
}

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

// Keep the spacing at the western overlook. On the steeper ground
// below it, fit a closer flight into the same footprint. Work back
// from the highest edge of the path so the last stones meet the earth
// across its full width, including the downhill side. These profiles
// follow the project's terrain and are not archaeological dimensions.
export function westernFlights(from,landing,ground,surface){
  const width=6.2,track=2.05,rise=.19;
  const lower={from,width,track,depth:.44,rows:[]};
  const start=from+60*lower.depth,end=75.12;
  const nFoot=51;
  const foot={from:start,width,track,depth:(end-start)/nFoot,rows:[]};
  // At the foot the earth crowns under a joint near the centre track.
  // Span the two shoulders separately so no backing bridges that bend.
  foot.joint=-.42*track;
  const edges=[-width,-track,foot.joint,track,(track+width)/2,width];
  const target=Math.max(...edges.map(x=>surface(x,end)))+.145;
  foot.depths=edges.map(x=>{
    let lo=start+nFoot*.27,hi=end;
    for(let i=0;i<12;i++){
      const mid=(lo+hi)/2;
      if(surface(x,mid)>target-.145)lo=mid;
      else hi=mid;
    }
    return [x,(hi-start)/nFoot];
  });
  const steps=[];
  let y=landing;
  for(const [flight,n] of [[lower,60],[foot,nFoot]]){
    const {depth}=flight;
    for(let i=0;i<n;i++){
      const z=flight.from+(i+.5)*depth;
      const h=[-width,-width/2,0,width/2,width].map(x=>ground(x,flight.from+(i+.5)*treadDepth(flight,x)));
      const high=Math.max(...h)+.34;
      const top=flight===lower?Math.max(high,landing-(i+1)*.184):Math.min(high,target+(n-1-i)*rise);
      const next=Math.max(y-rise,Math.min(y-.11,top));
      flight.rows.push(next);
      steps.push({z,depth,y:next,drop:y-next,bottom:Math.min(...h)-1.45,flight,i});
      y=next;
    }
  }
  return {lower,foot,steps,rise,end};
}

export function fitWesternTread(geometry,{flight}){
  if(!flight.depths)return;
  for(const g of geometry){
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const ratio=treadDepth(flight,p.getX(j))/flight.depth;
      p.setZ(j,flight.from+(p.getZ(j)-flight.from)*ratio);
    }
    g.computeVertexNormals();
  }
}

// The wall and its coping meet along exactly the same sloping line.
// Shear the stones to retain vertical, flush joints between segments.
export function gatewayCoping(x,width,profile){
  const m=new MeshBuilder(),rng=mulberry32(x<0?406471:406472);
  for(let i=1;i<profile.length;i++){
    const [z,y]=profile[i-1],[z1,y1]=profile[i];
    const length=z1-z,slope=(y1-y)/length;
    m.push().translate(x,y,z).apply(new Matrix4().makeShear(0,0,0,0,0,slope));
    box(m,[-width/2,-.018,.002],[width/2,.15,length-.002],.009,[0,0,0,.969+.064*rng()]);
    m.pop();
  }
  return dressedMarble(m,profile[0][1]+.15,profile[0][1]-profile.at(-1)[1],[[1.01,.99,.95]]);
}

export function gatewayPlan(){
  // Tanoulas fig. 1. Seven transverse beams per aisle. The narrower
  // central aisle sits between the two Ionic architraves.
  const axis=5.47/2,west=9,z=-4.50,east=z-6.45,depth=.86,edge=9.325;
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

export function gatewayCrosswall({z,depth,openings,piers}){
  const m=new MeshBuilder(),top=11.28;
  for(const pier of piers){
    // Dressed marble courses. Full-height masonry returns into both jambs.
    for(let row=0;row<12;row++){
      const h=top/12;
      boxC(m,pier.x,(row+.5)*h,z,pier.w,h,depth,.004);
    }
  }
  for(const {x,w,h} of openings){
    // The lintel replaces the bottom course over each opening. Two
    // coincident soffits produce a black stripe in ray-traced views.
    boxC(m,x,(top+h+.296)/2,z,w,top-h-.296,depth,.005);
    for(const side of [-1,1]){
      boxC(m,x+side*(w/2+.105),h/2,z,.22,h,depth+.12,.012);
      for(const face of [-1,1]){
        boxC(m,x+side*(w/2+.048),h/2,z+face*(depth/2+.068),.065,h,.037,.006);
      }
    }
    boxC(m,x,h+.148,z,w+.51,.296,depth+.16,.013);
    boxC(m,x,h+.339,z,w+.625,.089,depth+.262,.009);
  }
  return m.geometry();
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
// flat stars follow the Acropolis Museum double-panel fragment.
// The exact lid spacing, star shape and color are interpretations.
function coffer(m,x,z,y,w,d){
  const v=(i,k,h)=>{
    const a=i===0||i===3?-1:1,b=i<2?-1:1;
    return [x+a*w*k,y+h,z+b*d*k];
  };
  for(let i=0;i<4;i++){
    const next=(i+1)%4;
    for(const [k1,h1,k2,h2] of [[.5,0,.426,0],[.426,0,.384,.049],[.384,.049,.32,.049],[.32,.049,.284,.105]])
      m.lip.quadP(v(i,k1,h1),v(next,k1,h1),v(next,k2,h2),v(i,k2,h2));
  }
  m.blue.quadP(...[0,1,2,3].map(i=>v(i,.284,.105)));
  const ray=i=>{
    const a=i*Math.PI/8,r=Math.min(w,d)*(i%2?.058:.207);
    return [x+Math.cos(a)*r,y+.103,z+Math.sin(a)*r];
  };
  for(let i=0;i<16;i++)m.stars.triP([x,y+.103,z],ray(i),ray(i+1));
}

export function gatewayCeiling(p){
  const m={beam:new MeshBuilder(),lip:new MeshBuilder(),blue:new MeshBuilder(),stars:new MeshBuilder()};
  const {axis,z,west,east,pitch}=p;
  const beams=[],panels=[];
  function panel(x0,x1,z0,z1,y,nx,nz){
    const w=(x1-x0)/nx,d=(z1-z0)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=x0+(i+.5)*w,u=z0+(j+.5)*d;
      coffer(m,x,u,y,w,d);
      panels.push({x,z:u,y});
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
      beams.push({x:(a+b)/2,z:u,length:b-a,aisle:i});
      boxC(m.beam,(a+b)/2,10.655,u,b-a,.43,2*half,.008);
    }
    for(let j=0;j<8;j++){
      const z0=z+j*pitch+(j===0?p.depth/2:half),z1=z+(j+1)*pitch-(j===7?.62:half);
      panel(a+(i===0?.085:.39),b-(i===2?.085:.39),z0,z1,10.87,i===1?9:11,2);
    }
  }
  const dx=18.20/11;
  for(let i=1;i<=10;i++){
    const x=-9.10+i*dx;
    beams.push({x,z:(east+z)/2,length:z-east,aisle:3});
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
  const {t,front,colX,partition,far,start,end,mid,top}=w;
  const innerStart=start+t,innerEnd=end-t,ceiling=top+.46;
  const high=top+1.56,low=.36;
  function masonry(x,z,sx,sz,y0=0,y1=ceiling){
    if(y0<low){
      boxC(m.band,x,(low+y0)/2,z,sx,low-y0,sz,.004);
      y0=low;
    }
    const n=Math.max(1,Math.round((y1-y0)/.62));
    const l=(y1-y0)/n;
    for(let i=0;i<n;i++)
      boxC(m.stone,x,y0+(i+.5)*l,z,sx,l,sz,.003);
  }
  for(const b of w.walls){
    if(b.x===-partition)continue;
    masonry(b.x,b.z,b.w,b.d);
  }
  let off=innerStart;
  for(const a of w.portals){
    const left=a.z-a.w/2,right=a.z+a.w/2;
    masonry(-partition,(left+off)/2,t,left-off);
    off=right;
    if(a.sill>0){
      masonry(-partition,a.z,t,a.w,0,a.sill-.096);
      boxC(m.stone,-partition,a.sill-.048,a.z,t+.21,.096,a.w+.3,.009);
    }
    const head=a.sill+a.h;
    masonry(-partition,a.z,t,a.w,head+.204,ceiling);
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
  masonry(-partition,(off+innerEnd)/2,t,innerEnd-off);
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
  return {m,roofPlans};
}

// Unsculpted metopes and an extra triglyph bay above the enlarged opening.
export function gatewayOrder(p){
  const m=Object.fromEntries(['stone','band','blue','red'].map(k=>[k,new MeshBuilder()]));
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
      const h=(top-level-.57)/15;
      for(let i=0;i<15;i++)boxC(m.stone,side*9.8,level+.57+(i+.5)*h,center,.95,h,run,.004);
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
    for(const x of xs){
      boxC(m.blue,x,y+1.395,face+dir*.047,.538,.96,.101,.006);
      for(let i=-1;i<=1;i++)boxC(m.blue,x+i*.178,y+1.395,face+dir*.118,.127,.935,.061,.006);
      boxC(m.stone,x,y+.764,face+dir*.079,.562,.084,.16,.004);
      for(let n=0;n<6;n++)boxC(m.blue,x+(n-2.5)*.086,y+.683,face+dir*.098,.056,.078,.056,.003);
    }
  }
  box(m.stone,[-9.46,11,p.z],[9.46,11.065,p.west]);
  box(m.stone,[-9.46,11.93,p.east],[9.46,12.06,p.z]);
  boxC(m.stone,0,11.835,p.z,19.46,1.11,.742);
  return {m,roofs};
}
