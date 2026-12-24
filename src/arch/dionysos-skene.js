// Theatre-local metres. The orchestra looks south (+Z) towards the skene.
// A timber frame with earthen infill follows the Periclean phase described
// by Diazoma. Bay sizes, doors and paint are reconstructions for 406 BCE.
import {Matrix4,Quaternion,Vector3} from 'three';
import {MeshBuilder,box,boxC,cylinder,hash3,tube} from './geom.js';
import {dionysosTerrace as apron} from './dionysos-plan.js';
import {stageStore} from './dionysos-dressing.js';

export function dionysosSkenePlan(){
  const front=18.4,rear=23.6,half=10.8,opening=1.5,floor=.19;
  const bay=(half-opening)/4;
  const pivot={x:4.4,z:24.72,y:5.58};
  const barriers=[];
  for(const sign of [-1,1]){
    for(const z of [front,rear]){
      barriers.push({x:sign*(half+opening)/2,z,w:half-opening+.27,d:.31});
    }
    barriers.push({x:sign*half,z:(front+rear)/2,w:.31,d:rear-front});
    barriers.push({x:sign*1.33,z:front+.84,w:.17,d:1.46}); // open leaf
  }
  barriers.push({x:pivot.x,z:pivot.z,w:2.06,d:.76});
  barriers.push({x:-7.7,z:24.34,w:3.37,d:.69}); // costume rail
  // Shelves, chests, the rolling platform and the altar of the dancers.
  barriers.push(...Object.values(stageStore));
  const retaining=[{x:0,z:apron.rear,w:2*(apron.half+apron.endOverlap),d:.46}];
  for(const sign of [-1,1])retaining.push({
    x:sign*apron.half,z:(apron.front+apron.rear)/2,
    w:apron.sideThickness,d:apron.rear-apron.front,
  });
  return {front,rear,half,opening,floor,bay,pivot,barriers,retaining,apron};
}

function spar(mb,a,b,w,d=w){
  const delta=new Vector3(...b).sub(new Vector3(...a)),length=delta.length();
  const q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),delta.normalize());
  mb.push();
  mb.translate(...a).apply(new Matrix4().makeRotationFromQuaternion(q));
  boxC(mb,0,length/2,0,w,length,d,Math.min(.009,w*.16));
  mb.pop();
}

function terrace(m,p){
  // The south lip of the orchestra used to float 3 m above the slope.
  // A bed of fill carries it, with a clear 35 mm step down to packed earth.
  const {half,front,rear,base,endOverlap,sideThickness}=p.apron;
  box(m.fill,[-half,base,front],[half,p.floor-.12,rear]);
  box(m.earth,[-half,p.floor-.12,front],[half,p.floor,rear],.014);
  // The courses return down both paths beside the stage. A deep crack
  // between separate boxes exposes sunlit ledges even in a shaded wall.
  // Instead cut every joint back to the same continuous recessed bed.
  const stone=m.poros,colour=[];
  const paint=(value,warmth=0)=>{
    while(colour.length<3*stone.count)colour.push(value+warmth,value,value-warmth);
  };
  const cap=p.floor-.53;
  for(const side of [-1,0,1]){
    const width=side ? rear-front+endOverlap : 2*(half+endOverlap);
    const depth=side ? sideThickness/2-.013 : endOverlap;
    stone.push().translate(side*half,0,side ? (front+rear+endOverlap)/2 : rear)
      .rotateY(side*Math.PI/2);
    box(stone,[-width/2,base,-.11],[width/2,cap,depth],0,[.7,0,0,0]);
    paint(.42,.02);
    for(let row=0;row<12;row++){
      const top=p.floor-row*.53,bottom=Math.max(base,top-.53);
      // Coping extends over the joint between the two wall runs.
      const start=-width/2+(side===1&&row===0 ? endOverlap+.18 : 0);
      const end=width/2-(side===-1&&row===0 ? endOverlap+.18 : 0);
      let a=start;
      for(let i=0;a<end;i++){
        const n=hash3(406+side,i,row);
        let b=a+1.08+n*.92;
        if(i===0 && row%2)b-=.45;
        if(end-b<.55)b=end;
        const tone=.897+.153*hash3(441+side,i,row);
        const ochre=.023*(2*hash3(418+side,i,row)-1);
        if(!row){
          box(stone,[a+.001,bottom,-.18],[b-.001,top-.003,side ? .205 : .23],.006);
          paint(tone,ochre);
        }else{
          const l=a+.002,r=b-.002,t=top-.002,h=bottom+.002;
          const d=depth+.006+.003*n,s=.013+.006*hash3(412+side,i,row);
          const face=[[l+s,h+s,d],[r-s,h+s,d],[r-s,t-s,d],[l+s,t-s,d]];
          const bed=[[l,h,depth],[r,h,depth],[r,t,depth],[l,t,depth]];
          stone.quadP(...face);
          paint(tone,ochre);
          for(let k=0;k<4;k++){
            const j=(k+1)%4;
            stone.quadP(bed[k],bed[j],face[j],face[k],[.24,.46,0,0]);
            for(const v of [.46,.46,.88,.88]){
              const c=v*tone;
              colour.push(c+ochre,c,c-ochre);
            }
          }
        }
        a=b;
      }
    }
    stone.pop();
  }
  return colour;
}

function stage(m,p){
  const {front,rear,floor,half,bay,opening}=p;
  const zMid=(rear+front)/2;
  const post=(x,z)=>{
    boxC(m.poros,x,floor+.105,z,.36,.21,.36,.014);
    boxC(m.frame,x,(floor+.21+4.31)/2,z,.265,4.31-floor-.21,.265,.012);
  };
  for(const z of [front,rear]){
    for(const s of [-1,1]){
      for(let i=0;i<=4;i++)post(s*(opening+i*bay),z);
      for(let i=0;i<4;i++){
        const x=s*(opening+bay*(i+.5));
        boxC(m.poros,x,.33,z,bay-.27,.28,.245,.008);
        boxC(m.plaster,x,2.39,z,bay-.263,3.84,.195,.009);
        // Distemper colour on the orchestra face only. Keep the rear
        // framing and plaster visible to a visitor walking backstage.
        if(z===front){
          const w=bay-.277;
          boxC(m.red,x,.77,z-.101,w,.56,.012);
          boxC(m.blue,x,1.095,z-.102,w,.072,.013);
          boxC(m.blue,x,3.885,z-.103,w,.52,.014);
          for(const dy of [-.28,.28])boxC(m.red,x,3.885+dy,z-.104,w,.036,.014);
          for(let k=0;k<5;k++){
            const u=x+(.2*k-.4)*w;
            // Shallow painted lozenges. The motif is conjectural.
            m.ochre.quadP([u-.156,3.885,z-.112],[u,4.035,z-.112],
              [u+.156,3.885,z-.112],[u,3.735,z-.112]);
          }
        }
      }
    }
    boxC(m.frame,0,4.45,z,2*half+.74,.28,.30,.012);
    boxC(m.frame,0,3.58,z,3.7,.32,.36,.015);
    boxC(m.plaster,0,4.023,z,2.736,.57,.19,.012);
    for(const s of [-1,1]){
      const x=s*1.5;
      for(const y of [.53,3.49,4.41]){
        m.pegs.push(); m.pegs.translate(x,y,z).rotateX(Math.PI/2);
        cylinder(m.pegs,.034,.034,-.195,.195,8,{capTop:true,capBottom:true}); m.pegs.pop();
      }
    }
  }
  for(const s of [-1,1]){
    const x=s*half;
    post(x,zMid);
    for(const k of [-1,1]){
      const z=zMid+k*(rear-front)/4;
      boxC(m.poros,x,.33,z,.245,.28,2.334,.01);
      boxC(m.plaster,x,2.39,z,.195,3.84,2.336,.012);
      spar(m.cedar,[x-s*.16,.45,z-k*1.09],[x-s*.16,4.30,z+k*1.09],.108);
    }
    // Inner knee braces meet the head beams without crossing either exit.
    for(const z of [front+.16,rear-.16]){
      for(let i=1;i<4;i++){
        const u=s*(opening+i*bay);
        for(const k of [-1,1])spar(m.cedar,[u,3.47,z],[u+k*.78,4.4,z],.112);
      }
    }
    // Two open leaves turn inwards off the performance area.
    const u=s*1.33;
    for(let i=0;i<7;i++){
      boxC(m.cedar,u,1.832,front+.24+i*.204,.075,3.146,.201,.006);
    }
    for(const y of [.48,1.64,3.18]){
      boxC(m.frame,u+s*.065,y,front+.852,.068,.14,1.436,.006);
      boxC(m.bronze,u-s*.05,y,front+.852,.024,.086,1.42,.006);
      for(const k of [-1,0,1])boxC(m.pegs,u-s*.068,y,front+.85+k*.59,.024,.044,.044,.008);
    }
  }
  // Flat timber deck with exposed underside, usable in roof scenes.
  for(let i=0;i<=24;i++){
    const x=half*(i/12-1);
    boxC(m.frame,x,4.70,zMid,.15,.22,6.14,.009);
  }
  for(let i=0;i<21;i++)for(const s of [-1,1]){
    const x=s*5.54;
    const batch=hash3(847,i,s)>.27?m.cedar:m.frame;
    boxC(batch,x,4.855,zMid+(i-10)*.295,11.076,.09,.292,.005);
  }
  for(const s of [-1,1]){
    boxC(m.cedar,0,4.752,zMid+s*3.102,22.26,.294,.075,.005);
    boxC(m.red,0,4.831,zMid+s*3.145,22.23,.057,.016);
  }
}

function mechane(m,p){
  // A rested counterweighted beam, pivoting behind the stage. Its exact
  // layout is lost. See Viewing the Mēchanē (Cambridge, 2025), ch. 1.
  const {x,y,z}=p.pivot;
  boxC(m.frame,x,p.floor+.115,z,2.06,.23,.76,.014);
  for(const s of [-1,1]){
    boxC(m.frame,x+s*.215,(y+.16+.42)/2,z,.175,y+.16-.42,.32,.012);
    spar(m.cedar,[x+s*.89,.4,z],[x+s*.215,2.52,z],.15);
  }
  m.bronze.push(); m.bronze.translate(x,y,z).rotateZ(Math.PI/2);
  cylinder(m.bronze,.068,.068,-.36,.36,16,{capTop:true,capBottom:true});m.bronze.pop();
  const tip=z-8.6;
  boxC(m.cedar,x,y,z-3.56,.215,.268,10.08,.014);
  // Suspended ballast on the short end, hemp bindings and a slack loop.
  boxC(m.poros,x,y-.448,z+1.11,.534,.564,.565,.022);
  for(const dz of [.96,1.26]){
    for(const s of [-1,1]){
      spar(m.rope,[x+s*.115,y+.142,z+dz],[x+s*.282,y-.742,z+dz],.033);
    }
    boxC(m.rope,x,y-.742,z+dz,.59,.032,.032);
    boxC(m.rope,x,y+.14,z+dz,.254,.032,.032);
  }
  for(let i=0;i<5;i++)boxC(m.rope,x,y,tip+.19+i*.033,.237,.291,.026,.005);
  tube(m.rope,(t,v)=>{
    const a=t*2*Math.PI;
    v[0]=x+.127*Math.sin(a);v[1]=y-.108-.37*(1-Math.cos(a));v[2]=tip+.25;
  },()=>.014,24,6);
}

function costumes(m,p){
  // Rear rail with folded fabrics, pinned over the crossbar. Two draping
  // faces per fold pick up raking light from the west.
  const cx=-7.7,z=24.34;
  for(const side of [-1,1]){
    const x=cx+side*1.59;
    boxC(m.frame,x,p.floor+.063,z,.17,.126,.69,.008);
    boxC(m.cedar,x,1.42,z,.118,2.22,.118,.009);
    spar(m.frame,[x,.35,z+.306],[x,.9,z],.07);
  }
  boxC(m.frame,cx,2.41,z,3.37,.108,.098,.007);
  for(let i=0;i<3;i++){
    const mat=[m.red,m.ochre,m.blue][i];
    const px=cx-1.31+i*.902;
    const w=[.82,.766,.852][i];
    const point=(u,v,side)=>{
      const phase=Math.PI*2*(u*(4+i)+.04*Math.sin(v*4));
      const fold=.059*Math.cos(phase)*(.37+v*.62);
      return [px+u*w+.035*Math.sin(u*7)*v,
        2.488-v*(side<0?.57:1.64+i*.137)+.028*Math.sin(phase)*v,
        z+side*(.085+fold+.04*v)];
    };
    for(let k=0;k<28;k++){
      const a=k/28,b=(k+1)/28;
      mat.quadP(point(a,0,-1),point(a,0,1),point(b,0,1),point(b,0,-1));
      for(const side of [-1,1])for(let j=0;j<7;j++){
        const u=side>0?b:a,v=side>0?a:b;
        mat.quadP(point(u,j/7,side),point(v,j/7,side),
          point(v,(j+1)/7,side),point(u,(j+1)/7,side));
      }
    }
  }
}

export function buildDionysosSkene(){
  const plan=dionysosSkenePlan();
  const mb=Object.fromEntries(['earth','fill','poros','plaster','frame','cedar',
    'red','ochre','blue','bronze','pegs','rope'].map(k=>[k,new MeshBuilder()]));
  const shades=terrace(mb,plan);
  stage(mb,plan);
  mechane(mb,plan);
  costumes(mb,plan);
  const porosColour=new Float32Array(3*mb.poros.count).fill(1);
  porosColour.set(shades);
  return {mb,plan,porosColour};
}
