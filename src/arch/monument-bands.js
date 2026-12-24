// Where the running ornament of ornament-bands.js sits on each building.
// The carved mouldings of the Erechtheion follow Paton et al., The Erechtheum
// (1927). Its accounts pay for painted kyma and for gold leaf (IG I3 474-476).
// Doric positions follow Penrose (1888). Every colour here is conjectural.
import {Matrix4,Vector3} from 'three';
import {Bands} from './ornament-bands.js';
import {Ashlar} from './ashlar.js';
import {MeshBuilder,box,sweep} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {columnInfo} from './orders.js';
import {abacusPath,baseSection,capital,capitalCushions,capitalEyes,capitalFaces,cushion,cushionEdge} from './ionic.js';
import {baseSpread,maidenHeight} from './erechtheion-plan.js';
import {maidenMoulding} from './erechtheion.js';
import {coffers,field,lining,rosette,steps} from './coffers.js';
import {doorDress,doorway} from './erechtheion-door.js';
import {eastFront} from './erechtheion-cella.js';
import {eastPorchCeiling,maidenPorchCeiling,northAntae,northBack,northPorchCeiling,northRoom} from './erechtheion-porches.js';

/**
 * Paint and gilding of one Ionic column, laid on the marble of ionic.js. yaw turns its faces,
 * corner tells the capital with the diagonal volute. rich: the order of the Erechtheion, with
 * pearls, plait and gilt roses; neck: height of the anthemion collar in diameters.
 */
export function ionic(b,x,z,foot,height,D,{neck=0,plait=false,rich=false,corner=false,yaw=0,spread}={}){
  const {shaftTop,Dtop}=columnInfo({order:'ionic',height,diameter:D}),r=Dtop/2/D;
  const {pearl,egg,plait:cord}=capital[rich?'rich':'plain'];
  b.within(new Matrix4().makeRotationY(yaw).scale(new Vector3(D,D,D)).setPosition(x,foot,z),()=>{
    if(plait){
      const s=baseSection(spread);
      b.drum('guilloche',0,s.foot-.003,0,s.upper,2*s.high+.006,{shape:'torus',depth:s.high+.004,segments:48});
    }
    const y=shaftTop/D,round={segments:36};
    if(neck){
      b.drum('anthemion',0,y-neck,0,r*1.045+.005,neck,{...round,count:6,taper:-.006});
      b.drum('bead',0,y-neck-.045,0,r*1.045+.002,.045,{...round,shape:'pearl',depth:.018});
    }
    const wide=cord?.598:.625,string={...round,shape:'pearl'};
    b.drum('egg',0,y+egg[0]+.002,0,r*1.03,egg[1]-egg[0]-.002,{...round,shape:'ovolo',depth:wide-r*1.03,count:16,ao:[.86,.98]});
    if(!rich)return;
    b.drum('bead',0,y+pearl[0],0,r*1.01+.003,pearl[1]+.002,{...string,depth:.024});
    b.drum('guilloche',0,y+cord[0],0,.553,cord[1]-cord[0],{...string,depth:.037,ao:[.80,.92]});
    if(b.coarse)return;
    // A gilt bronze rose in each eye (Smith 1892, under no. 445).
    for(const {at,out} of capitalEyes({corner}))
      rosette(b,{at:[at[0]+out[0]*.002,y+at[1],at[2]+out[2]*.002],t:[out[2],0,-out[0]],up:[0,1,0],out,r:.036,depth:.020,petals:b.light?5:8,nu:b.light?1:2,nv:b.light?2:3});
    // Eggs on the abacus.
    b.girdle('egg',abacusPath(corner,.036),y+capital.top+.0005,capital.abacus[2]*.86,{shape:'ovolo',depth:.037,ao:[.86,1]});
    // Pearl strings between the flutes of the cushions.
    for(const {place,hand} of capitalCushions({corner}))for(const m of cushion.rich)b.along('bead',u=>{
      const e=cushionEdge(.45+4.9*(hand>0?u:1-u),m,.004);
      return {at:place(e.x,y+e.y,m+.018),up:place(0,0,-1),out:place(e.n[0],e.n[1],0)};
    },18,.036,{shape:'pearl',depth:.013,count:13});
    if(b.light)return;
    // Small palmettes where the whorls meet the eggs, lying on the bell or on the face, whichever stands further out.
    const bell=q=>q>egg[1]?wide:r*1.03+(wide-r*1.03)*Math.sin(Math.PI/2*Math.max(0,(q-egg[0])/(egg[1]-egg[0])))**.9;
    for(const {at,eyes,hand} of capitalFaces({corner}))for(const eye of eyes){
      const s=Math.sign(eye);
      for(const [k,[turn,long]] of [[.20,.18],[.62,.16],[1.02,.13],[1.42,.10]].entries()){
        const go=[-s*Math.cos(turn),-Math.sin(turn)],over=[go[1]*hand,-go[0]*hand],half=.020-.0015*k;
        b.patch('marble',(u,v)=>{
          const a=(2*u-1)*half*Math.sin(Math.PI*Math.min(1,.10+.86*v)**1.25),l=long*v;
          const q=eye-s*.148+go[0]*l+over[0]*a,py=.186+go[1]*l+over[1]*a;
          const [px,pz]=at(q,0),far=Math.hypot(px,pz),lift=.010+.012*Math.sin(Math.PI*v)*(1-(2*u-1)**2);
          const out=Math.max(far+lift*.5,bell(py)+lift)/far;
          return [px*out,y+py,pz*out];
        },2,4,(u,v)=>.70+.30*v);
      }
    }
  });
}

/** part: 'walls', 'east', 'north' or 'south', to give each its own near and far view; all without it. view: see Bands. */
export function erechtheionBands(plan,dims,open=false,{part,view}={}){
  const b=new Bands({view});
  for(const [k,draw] of Object.entries(erechtheion))if(!part||part===k)draw(b,plan,dims,open);
  return b.mesh('erechtheion');
}

const erechtheion={walls(b,{cella},{W,L,H}){
  // Epikranitis round the cella and its antae: bead, lotus and palmette,
  // egg and dart, Lesbian leaf.
  const crown=(x,z,w,d,sides)=>{
    b.around('bead',x,5.875,z,w,d,.05,{shape:'torus',depth:.02,sides});
    b.around('anthemion',x,5.925,z,w+.004,d+.004,.40,{sides});
    b.around('egg',x,6.325,z,w+.006,d+.006,.13,{shape:'ovolo',depth:.07,sides});
    b.around('kyma',x,6.455,z,w+.146,d+.146,H-6.455,{shape:'cyma',depth:.05,sides});
  };
  crown(0,cella.z,cella.w+.11,cella.d+.11,'nwe');
  for(const s of [-1,1])for(const k of [-1,1])
    crown(s*(cella.w/2-.12),cella.z+k*(cella.d/2-.12),.70,.70,'nswe');
  // Crowning mouldings of the main entablature.
  b.around('bead',0,H+.487,0,W-.28,L-.08,.045,{shape:'torus',depth:.014});
  b.around('egg',0,H+.532,0,W-.276,L-.076,.066,{shape:'ovolo',depth:.035});
  b.around('egg',0,H+1.165,0,W-.178,L-.018,.09,{shape:'ovolo',depth:.03});
  b.around('kyma',0,H+1.53,0,W+.682,L+.802,.098,{shape:'cyma',depth:.03});
},north(b,plan,_,open){
  // The capitals and bases of the north porch carry the richest carving.
  const n=plan.north;
  for(const [x,z,D,yaw,corner] of n.columns)
    ionic(b,x,z,n.floor,n.height,D,{rich:true,neck:.40,plait:true,yaw,corner,spread:baseSpread.north});
  northPorchCeiling(b,plan,open);
  const beam=n.floor+n.height;
  // e: how far a course stands out from the axes of the columns. It turns the
  // west corner too and runs back to the wall of the cella.
  const belt=(kind,y,e,h,o)=>{
    const {x0,x1,z0,z1}=northRoom(n,-e),xb=northBack(n)(e),end=plan.cella.back;
    b.run(kind,(x0+x1)/2,beam+y,z1,0,x1-x0,h,{...o,end:1});
    b.run(kind,x1,beam+y,n.z,Math.PI/2,z1-z0,h,{...o,start:1,end:1});
    b.run(kind,(xb+x1)/2,beam+y,z0,Math.PI,x1-xb,h,{...o,start:1,end:1});
    b.run(kind,xb,beam+y,(z0+end)/2,-Math.PI/2,end-z0,h,{...o,start:1});
  };
  belt('bead',.575,.507,.043,{shape:'torus',depth:.018});
  belt('egg',.618,.567,.114,{shape:'ovolo',depth:.03});
  belt('egg',1.299,.627,.102,{shape:'ovolo',depth:.03});
  belt('kyma',1.578,.787,.10,{shape:'cyma',depth:.03});
  for(const {x0,x1,z0,z1,sides} of northAntae(plan)){
    const at=[(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0],crown=(kind,y,h,e,o)=>
      b.around(kind,at[0],beam+y,at[1],at[2]+2*e,at[3]+2*e,h,{...o,sides});
    crown('bead',-.605,.045,.001,{shape:'torus',depth:.018});
    crown('anthemion',-.56,.345,.003);
    crown('egg',-.215,.115,.004,{shape:'ovolo',depth:.06});
    crown('kyma',-.10,.098,.064,{shape:'cyma',depth:.045});
  }
  // The north door: beads along the frame and three carved crowns.
  const door=new Matrix4().makeRotationY(Math.PI/2).setPosition(n.wall+.041,n.floor,n.z);
  b.within(door,()=>{
    const {h,half}=doorway;
    b.frame('bead',half,h,.3445,.036,.03);
    b.frame('kyma',half,h,.3415,.255,.044);
    b.run('egg',0,h+.332,.4465,0,3.70,.088,{shape:'ovolo',depth:.024,start:1,end:1});
    b.run('kyma',0,h+.421,.4915,0,3.74,.098,{shape:'cyma',depth:.03,start:1,end:1});
    b.run('anthemion',0,h+.521,.6465,0,3.78,.143);
    for(const s of [-1,1])b.run('anthemion',s*1.8915,h+.521,.323,s*Math.PI/2,.645,.143);
    doorDress(b,h+.33);
  });
},east(b,plan,{H}){
  for(const [x,z,D,yaw,corner] of plan.east)ionic(b,x,z,0,H,D,{rich:true,neck:.40,yaw,corner});
  eastPorchCeiling(b,plan,H);
},south(b,plan){
  // Porch of the maidens.
  const {x,z,w,d,top,capital:head,podium:p}=plan.south;
  maidenPorchCeiling(b,plan);
  b.around('egg',p.x-.011,2.112,z,p.w+.022,d+.044,.090,{shape:'ovolo',depth:.11,sides:'nsw'});
  // Its beads lie within arm's reach of the terrace: close by they are real ones.
  if(b.light)b.around('bead',p.x-.01,2.067,z,p.w+.02,d+.04,.046,{shape:'torus',depth:.02,sides:'nsw'});
  else b.add(maidenMoulding({z,d,...p}),'marble');
  const roof=top+maidenHeight+head;
  b.around('egg',x,roof+.5525,z,w+.022,d+.022,.074,{shape:'ovolo',depth:.03,sides:'nsw'});
  b.around('bead',x,roof+.505,z,w-.098,d-.098,.045,{shape:'torus',depth:.018,sides:'nsw'});
  b.around('kyma',x,roof+.90,z,w+.422,d+.422,.066,{shape:'cyma',depth:.03,sides:'nsw'});
}};

/** Pentelic ashlar of the cella: east and south wall, the north flank and the west return of the porch. */
export function erechtheionAshlar({cella,north,room}){
  const wall=new Ashlar(),t=.03,block=wall.blockC.bind(wall);
  const course=(y,h,row,length,place)=>{
    const n=Math.max(1,Math.round(length/1.29)),l=length/n;
    for(let a=-(row%2)*l/2;a<length-.01;a+=l){
      const lo=Math.max(0,a),hi=Math.min(length,a+l);
      place((lo+hi)/2-length/2,y+h/2,hi-lo,h);
    }
  };
  const flank=(a,y,l,h)=>block(0,1,cella.w/2+.018,y,cella.z-a,t,h,l);
  eastFront(wall,{cella,room});
  // Close the north face between the lower ashlar and the wall above,
  // where the ends of the inner steps showed.
  for(let i=0;i<2;i++)course(-.76+i*.38,.38,i,cella.d,flank);
  // The west return of the north porch, on both faces and round its end.
  const {wall:side,passage,portal,z:middle,d,height}=north;
  const start=middle-d/2,head=north.floor+2.72,roof=north.floor+height;
  for(const [face,out] of [[side,1],[side-.64,-1]]){
    const slab=(z0,z1,y0,y1)=>{
      const rows=Math.max(1,Math.round((y1-y0)/.547)),h=(y1-y0)/rows;
      for(let i=0;i<rows;i++)course(y0+i*h,h,i,z1-z0,(a,y,l,k)=>
        block(0,out,face+out*.004,y,(z0+z1)/2+a,.03,k,l));
    };
    slab(start,cella.back,head,roof);
    // Inside, behind the epistyle, the wall goes on up to the ceiling.
    if(out>0)slab(middle-4.695+.36,cella.back,roof,roof+1.14);
    slab(start,passage-portal/2-.22,north.floor,head);
    if(cella.back-passage-portal/2>.5)slab(passage+portal/2+.22,cella.back,north.floor,head);
  }
  for(let i=0,h=height/14;i<14;i++)block(2,-1,side-.32,north.floor+(i+.5)*h,start-.004,.64,h,t);
  // The south wall: tall orthostates, then nine courses with half a stone's bond.
  const from=cella.back+.04,span=cella.d-.08,face=-cella.w/2-.0435;
  const south=(y,h,n,half)=>{
    const l=span/n;
    for(let i=0,z=from;i<n+half;i++){
      const next=half&&(i===0||i===n)?z+l/2:z+l;
      wall.block(0,-1,[face,y,z],[face+.06,y+h,next]);z=next;
    }
  };
  south(.30,1.08,Math.round(span/1.65),0);
  for(let i=0;i<9;i++)south(1.38+i*.4995,.4995,Math.round(span/1.28),i%2);
  // Solid ground for the crowning band, left open over the eastern cella.
  wall.plain(m=>{
    const x=cella.w/2+.053,[y0,y1]=[5.875,6.58],z0=cella.z+.34-(cella.d-.58)/2,z1=cella.z+.34+(cella.d-.58)/2,{half,back,front}=room;
    box(m,[-x,y0,z0],[x,y1,back-.01]);
    for(const s of [-1,1])box(m,[s>0?half+.01:-x,y0,back-.01],[s>0?x:-half-.01,y1,z1]);
    box(m,[-half-.01,y0,front+.01],[half+.01,y1,z1]);
  });
  return wall.geometry();
}

/** The podium of the Maidens: three courses on its three open sides, run back to the cella. */
export function maidenPodium({south:{x,z,w,d},cella}){
  const wall=new Ashlar(),out=.0435,a=(w-.30)/2+out,b=(d-.30)/2+out,back=-cella.w/2-.02;
  const course=(from,length,n,half,place)=>{
    const l=length/n;
    for(let i=0,s=from;i<n+half;i++){const e=half&&(i===0||i===n)?s+l/2:s+l;place(s,e);s=e;}
  };
  [.64,.46,.46].forEach((h,i,all)=>{
    const y=.48+all.slice(0,i).reduce((sum,v)=>sum+v,0);
    course(z-b,2*b,4,i%2,(s,e)=>wall.block(0,-1,[x-a,y,s],[x-a+.09,y+h,e]));
    for(const side of [-1,1])course(x-a,back-x+a,3,i%2,(s,e)=>
      wall.block(2,side,[s,y,side>0?z+b-.09:z-b],[e,y+h,side>0?z+b:z-b+.09]));
  });
  return wall.geometry();
}

/** Attic base at the foot of the south and the east wall, left open for the door. */
export function cellaBase({cella,room}){
  const m=new MeshBuilder(),half=cella.w/2+.0435,front=room.face,door=room.door.half+.142,round=(o,y,r,n)=>
    Array.from({length:n+1},(_,i)=>{const a=Math.PI*(i/n-.5);return [o+r*Math.cos(a),y+r*Math.sin(a),i===0||i===n?.5:.05,0,i===n];});
  const profile=[...round(.055,.06,.06,8),[.085,.126,.4,.2,true],
    ...Array.from({length:6},(_,i)=>{const t=(i+1)/6;return [.085-.021*t-.022*Math.sin(Math.PI*t),.126+.082*t,.6*Math.sin(Math.PI*t),0,i===5];}),
    ...round(.043,.254,.043,7),[0,.30,.3,0]];
  sweep(m,profile,[[-door,front],[-half,front],[-half,cella.back+.04]],0,{caps:true});
  sweep(m,profile,[[half,front],[door,front]],0,{caps:true});
  const g=m.geometry();
  ensureStoneUV(g);
  return g;
}

/** Painted bands of a Doric peristyle, all given as measured by its builder. */
export function doricBands(b,{x,z,taenia,crown,geison,sima}){
  b.around('key',0,taenia.y,0,2*(x+taenia.out),2*(z+taenia.out),taenia.h);
  b.around('bead',0,crown.y,0,2*(x+crown.out),2*(z+crown.out),crown.h,{shape:'torus',depth:crown.h*.35});
  b.around('leaf',0,geison.y,0,2*(x+geison.out),2*(z+geison.out),geison.h,{shape:'beak',depth:geison.h*.12});
  // Lotus and palmette along both raking simas.
  const {half,y,slope,h,out}=sima,l=Math.hypot(half,half*slope);
  const c=half/l,s=c*slope;
  for(const end of [-1,1])for(const side of [-1,1]){
    // Each slope is drawn from left to right as its viewer sees it.
    const rise=-side*end;
    b.strip('sima',[side*half/2,y+half*slope/2-h/2/c,end*out],
      [end*c,rise*s,0],[0,1,0],[0,0,end],l,h/c);
  }
}

/** Carved bands of a stoa front. Each run faces yaw, with the lower edge of the one band it names. */
export function stoaBands(runs){
  const b=new Bands();
  for(const {x,z,yaw=0,length,key,h,bead,leaf,ends=0} of runs){
    if(key!==undefined)b.run('key',x,key,z,yaw,length,h??.127);
    if(bead!==undefined)b.run('bead',x,bead,z,yaw,length,.046,{shape:'torus',depth:.016});
    if(leaf!==undefined)b.run('leaf',x,leaf,z,yaw,length,h??.128,{shape:'beak',depth:.016,start:ends,end:ends});
  }
  return b.mesh('stoa');
}

/** Ceilings of the gateway: painted coffers, and eggs along the head of each beam. */
export function gatewayCoffers({panels,beams},view){
  const b=new Bands({view});
  coffers(b,panels,steps.gate);
  if(!b.coarse)for(const {x,z,length,aisle,half,top} of beams)for(const s of [-1,1]){
    const o={shape:'egg',depth:.03,ao:[.78,.90]};
    if(aisle<3)b.run('eggblue',x,top-.06,z+s*half,s>0?0:Math.PI,length,.06,o);
    else b.run('eggblue',x+s*half,top-.06,z,s*Math.PI/2,length,.06,o);
  }
  return b.mesh('propylaea-ceiling');
}

/** Painted order of the gateway, eggs of its Ionic capitals and door crowns. */
export function propylaeaBands(p){
  const b=new Bands();
  for(const z of [p.west,p.east]){
    const dir=z>0?1:-1,yaw=z>0?0:Math.PI,y=(z>0?0:p.rise)+8.81;
    b.run('key',0,y+.833,z+dir*.7805,yaw,19.52,.068);
    b.run('bead',0,y+1.79,z+dir*.701,yaw,19.46,.045,{shape:'torus',depth:.016});
    b.run('leaf',0,y+2.30,z+dir*1.0365,yaw,20.55,.128,{shape:'beak',depth:.016,start:1,end:1});
    for(const s of [-1,1])b.run('leaf',s*10.2765,y+2.30,z,s*Math.PI/2,2.07,.128,{shape:'beak',depth:.016,start:1,end:1});
  }
  for(const side of [-1,1]){
    const x=side*p.axis;
    for(const z of p.ionic)ionic(b,x,z,0,9.8,1.01);
    for(const s of [-1,1])b.run('egg',x+s*.3925,10.334,p.z+4*p.pitch,s*Math.PI/2,8*p.pitch-p.depth,.104,{shape:'ovolo',depth:.025});
  }
  for(const {x,w,h} of p.openings)for(const s of [-1,1]){
    const z=p.z+s*(p.depth/2+.132),yaw=s>0?0:Math.PI;
    b.run('egg',x,h+.297,z,yaw,w+.625,.085,{shape:'ovolo',depth:.02});
    b.run('kyma',x,h+.215,p.z+s*(p.depth/2+.0815),yaw,w+.51,.076);
  }
  return b.mesh('propylaea');
}

/** Temple of Athena Nike and the cornice of its terrace. */
export function nikeBands({W,L,colH},{xs,zP,z0,z1}){
  const b=new Bands(),D=columnInfo({order:'ionic',height:colH}).D,abacus=1.36*D;
  const fA=abacus*.5*.97,x=xs.at(-1)+fA,z=zP+fA,top=colH+.6*D;
  for(const u of xs)for(const v of [-zP,zP])ionic(b,u,v,0,colH,D);
  // Ceilings of the two porches. Two rows of eight; the number is ours.
  const thick=abacus*.9,xi=x-thick,zi=z-thick,y=colH+.5*D;
  for(const [a,c] of [[z1,zi],[-zi,z0]]){
    lining(b,{x0:-xi,x1:xi,z0:a,z1:c,y0:y-.05,y1:y,crown:.05,kind:'egg',ao:[.95,.9]});
    field(b,{x0:-xi,x1:xi,z0:a,z1:c,y,nx:8,nz:2,opening:[.40,.40],list:steps.nike,lid:'sky'});
  }
  b.around('kyma',0,top-.079*D,0,2*(x+.02*D)+.004,2*(z+.02*D)+.004,.077*D);
  b.around('egg',0,top+.551*D,0,2*x,2*z,.068*D,{shape:'ovolo',depth:.045*D});
  b.around('egg',0,-.849,0,12.264,14.664,.138,{shape:'ovolo',depth:.03});
  return b.mesh('nike');
}

/** Star lids set edge to edge in one ceiling field. */
export function starField(b,x,y,z,w,d,size=.5){
  const nx=Math.max(1,Math.round(w/size)),nz=Math.max(1,Math.round(d/size));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
    b.lid(x+((i+.5)/nx-.5)*w,y,z+((j+.5)/nz-.5)*d,w/nx-.03,d/nz-.03,(i*3+j*5)%8);
}
