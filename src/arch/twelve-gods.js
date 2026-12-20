// Gadbery, Hesperia 61 (1992), pp. 459–463, fig. 11. Late fifth-century
// renovation with the lower sill retained. +X points NNW, +Z points ENE.
// The coping, height, east opening and altar above ground are restorations.
import {stoneGeometry} from './civic-stone.js';
import {MeshBuilder,boxC,triOut} from './geom.js';
import {mulberry32} from '../core/rng.js';
import {bearingToRotY} from '../geo/enu.js';

export const twelveGodsBasin={x:-354,z:-463.36};

export function twelveGodsPlan({W,L,enu:[cx,cz],bearingDeg},heightAt){
  const rot=bearingToRotY(bearingDeg),c=Math.cos(rot),s=Math.sin(rot);
  // Clear the soil under the paving without a monumental podium. Both
  // thresholds are a single low step onto the same level stone surface.
  let floor=-Infinity;
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    const x=W*i/10,z=L*j/10;
    floor=Math.max(floor,heightAt(cx+c*x+s*z,cz-s*x+c*z)+.02);
  }
  const sill=.456,opening=2.64,top=1.146;
  const xRail=(W-sill)/2,zRail=(L-sill)/2;
  const wing=(W-2*sill-opening)/2,solids=[];
  for(const sign of [-1,1]){
    solids.push({x:sign*xRail,z:0,w:sill,d:L,h:top,tag:'parapet'});
    for(const side of [-1,1])solids.push({
      x:side*(opening+wing)/2,z:sign*zRail,w:wing,d:sill,h:top,tag:'parapet',
    });
  }
  const altar={x:0,z:0,w:2.24,d:1.37,h:1.084,tag:'altar'};
  solids.push(altar);
  return {floor,W,L,sill,opening,top,xRail,zRail,wing,altar,solids};
}

export function twelveGodsMeshes(plan){
  const {W,L,sill,opening,top,xRail,zRail,wing,altar}=plan;
  const paving=new MeshBuilder(),base=new MeshBuilder(),uprights=new MeshBuilder();
  const screens=new MeshBuilder(),table=new MeshBuilder(),ash=new MeshBuilder();
  const innerW=W-2*sill,innerL=L-2*sill;
  // Yellow poros flags of mixed widths and lengths, 18–32 cm thick. A
  // continuous recessed bed keeps the raycast floor stable at the joints.
  boxC(paving,0,-.134,0,innerW,.244,innerL,0,[0,0,.44,0]);
  let z=-innerL/2;
  const courses=[.91,1.14,.82,.94,1.06,1.15,.72,.84,1.01];
  const sum=courses.reduce((s,d)=>s+d,0);
  for(let j=0;j<courses.length;j++){
    const d=courses[j]*innerL/sum,count=[6,7,5,6,7][j%5];
    let x=-innerW/2;
    for(let i=1;i<=count;i++){
      const end=innerW*(i/count-.5)+(i===count?0:.17*Math.sin(7.3*i+13.5*j));
      const h=.252+.05*Math.sin(i+j);
      const tone=.964+.064*Math.sin(i*77.31+j*16.09);
      boxC(paving,(x+end)/2,-h/2,z+d/2,end-x-.004,h,d-.004,.006+.002*Math.sin(i*j),[0,0,tone,0]);
      x=end;
    }
    z+=d;
  }
  const seat=.052,cap=.108,post=.222;
  // Six separate runs. The corner posts and their caps belong to the
  // longer unbroken sides, so the returned coping meets them only once.
  function fence(x,z,angle,length,bays,returning){
    const builders=[uprights,screens];
    for(const m of builders)m.push().translate(x,0,z).rotateY(angle);
    const step=length/bays;
    for(let i=0;i<=bays;i++){
      const u=i*step;
      if(i<bays||!returning){
        boxC(uprights,u,(seat+top-cap)/2,0,post,top-cap-seat,post,.011);
      }
      if(i===bays)break;
      const tone=.944+.078*Math.cos(u*6.7+x*13+z*3.41);
      boxC(screens,u+step/2,(seat+top-cap)/2,0,step-post-.002,top-cap-seat,.116,.008,[0,0,tone,0]);
      const a=u-(i===0 ? .147 : 0);
      const b=u+step+(i===bays-1 ? (returning ? -.147 : .147) : 0);
      boxC(uprights,(a+b)/2,top-cap/2,0,b-a-.003,cap,.294,.013);
    }
    for(const m of builders)m.pop();
  }
  for(const sign of [-1,1]){
    let p=-L/2;
    for(let i=1;i<=6;i++){
      const end=L*(i/6-.5)+(i===6?0:.079*Math.sin(i*3.5+sign));
      const h=.363+.028*Math.cos(i+sign);
      boxC(base,sign*xRail,seat-h/2,(p+end)/2,sill,h,end-p-.003,.01);
      p=end;
    }
    fence(sign*xRail,-zRail,-Math.PI/2,zRail*2,6,false);
    for(const side of [-1,1]){
      const split=wing/2+side*.052;
      for(const [from,to] of [[0,split],[split,wing]]){
        const h=.36+sign*.021;
        boxC(base,side*(opening+from+to)/2,seat-h/2,sign*zRail,to-from-.003,h,sill,.01);
      }
      const start=opening/2+.15;
      fence(side*start,sign*zRail,side>0?0:Math.PI,xRail-start,2,true);
    }
    boxC(paving,0,-.118,sign*zRail,opening-.004,.242,sill-.004,.012);
  }

  // No projecting stair, Roman relief panels or roof. The central altar
  // is an inferred stepped block with a shallow, soot-darkened hearth.
  boxC(table,0,.064,0,altar.w,.128,altar.d,.016);
  boxC(table,0,.186,0,2.02,.116,1.15,.012);
  boxC(table,0,.271,0,1.888,.054,1.032,.009);
  for(const sign of [-1,1]){
    boxC(table,sign*.438,.588,0,.873,.58,.916,.009);
    boxC(table,sign*.877,1.039,0,.186,.09,1.106,.014);
  }
  boxC(table,0,.896,0,1.846,.036,1.006,.006);
  boxC(table,0,.954,0,1.94,.08,1.106,.012,null,{top:false});
  hearth(table,ash);
  return {
    'poros-paving':stoneGeometry(paving),'poros-sill':stoneGeometry(base),
    'limestone-posts':stoneGeometry(uprights),'poros-screens':stoneGeometry(screens),
    'limestone-altar':stoneGeometry(table),'altar-ash':stoneGeometry(ash,true),
  };
}

// Two fields on the same hearth. Soot stains the stone beyond the loose
// ash. The low pile itself has a rough edge which sinks back into the slab.
// Use the actual drawn triangles for the fragments, including at the lip.
function hearth(table,ash){
  const rnd=mulberry32(406012),up=[0,1,0],bed=.994;
  const radius=(x,z)=>Math.hypot(x/.671,z/.355)
    +.047*Math.cos(24*x+17*z)+.058*Math.sin(32*z-8*x)+.045*Math.cos(59*x-31*z);
  const ink=t=>[0,0,t,0];
  const nx=22,nz=14;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=.958*(2*i/nx-1),z=.541*(2*j/nz-1);
    const soot=Math.max(0,Math.min(1,(1.40-radius(x,z)-.12*rnd())*2.1));
    const k=table.v(x,bed,z,0,1,0,ink(1-.62*soot));
    if(i&&j)table.q(k-nz-2,k-nz-1,k,k-1);
  }
  const a=.779,b=.44,cols=44,rows=26,dx=2*a/cols,dz=2*b/rows;
  const data=[];
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
    const x=i*dx-a,z=j*dz-b,r=radius(x,z);
    const depth=.078*(1-r*r)+.012*Math.cos(22*x+5*z)+.017*(rnd()-.5);
    const h=bed+Math.max(-.035,depth);
    data.push(h);
    const tint=.59+.88*rnd()+.28*Math.cos(x*14-z*12);
    const k=ash.v(x,h,z,0,1,0,ink(tint));
    if(i&&j)ash.q(k-rows-2,k-rows-1,k,k-1);
  }
  function top(x,z){
    const u=(x+a)/dx,v=(z+b)/dz,i=Math.floor(u),j=Math.floor(v),t=u-i,q=v-j;
    const k=i*(rows+1)+j;
    return Math.max(bed,data[k]*(1-Math.max(t,q))+data[k+rows+2]*Math.min(t,q)
      +(q>t ? data[k+1]*(q-t) : data[k+rows+1]*(t-q)));
  }
  // Flakes of pale, burnt-through wood mixed with dark cracked splinters.
  // The feet of every face bite into the ash or the surrounding stone.
  for(let i=0;i<216;i++){
    const angle=rnd()*2*Math.PI,r=Math.sqrt(rnd())*(i<22?.89:1.17);
    const x=.618*r*Math.cos(angle),z=.343*r*Math.sin(angle);
    const length=i<22?.034+.055*rnd():.004+.019*rnd();
    const width=length*(.20+.49*rnd()),yaw=rnd()*Math.PI;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const point=(u,v,h)=>{
      const px=x+u*length*c-v*width*s,pz=z+u*length*s+v*width*c;
      return [px,top(px,pz)+h,pz];
    };
    const lift=width*(.55+.62*rnd()),tone=i<22?.13+.18*rnd():.18+1.85*rnd();
    const rim=[[-1,-.33],[-.76,.77],[.41,1],[1,.14],[.68,-.88],[-.31,-.79]]
      .map(([u,v])=>point(u,v,-Math.min(.006,width*.35)));
    const l=point(-.58,0,lift*.74),h=point(.48,.04,lift);
    for(let j=0;j<6;j++){
      const v=j===2||j===3?h:l;
      triOut(ash,rim[j],rim[(j+1)%6],v,up,ink(tone*(.67+rnd()*.59)));
    }
    triOut(ash,rim[2],l,h,up,ink(tone*1.24));
    triOut(ash,rim[4],l,h,up,ink(tone*.81));
  }
}
