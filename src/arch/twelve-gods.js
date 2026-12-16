// Gadbery, Hesperia 61 (1992), pp. 459–463, fig. 11. Late fifth-century
// renovation with the lower sill retained. +X points NNW, +Z points ENE.
// The coping, height, east opening and altar above ground are restorations.
import {BufferAttribute} from 'three';
import {MeshBuilder,boxC,triOut,quadOut} from './geom.js';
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

// Keep a full two-dimensional map even on the horizontal flags and narrow
// chamfers. Each face of a dressed block has its own vertices.
function stoneGeometry(builder){
  const g=builder.geometry(),{position:p,normal:n,aux}=g.attributes;
  const uv=new Float32Array(2*p.count),color=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    uv[i*2]=(x>y&&x>z?p.getZ(i):p.getX(i))*.5;
    uv[i*2+1]=(y>=x&&y>=z?p.getZ(i):p.getY(i))*.5;
    // Closed blocks retain one quarry tone across all faces. The bottom
    // arris takes on a faint, earthier tint near the dust line.
    const tint=aux.getZ(i)||1;
    aux.setZ(i,0); // The live stone shader reserves this channel for streaks.
    const foot=Math.max(0,1-Math.max(0,p.getY(i))/.19)*Math.min(1,1-y);
    color[i*3]=tint*(1-.095*foot);
    color[i*3+1]=tint*(1-.13*foot);
    color[i*3+2]=tint*(1-.16*foot);
  }
  g.setAttribute('uv',new BufferAttribute(uv,2));
  g.setAttribute('color',new BufferAttribute(color,3));
  return g;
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
  boxC(table,0,.954,0,1.94,.08,1.106,.012);
  // Irregular bed of cold ash, with a few half-buried charcoal splinters.
  const peak=[-.066,1.064,.008],up=[0,1,0];
  function point(i,k){
    const t=i*Math.PI/12,r=k*(1+.063*Math.sin(t*7)+.058*Math.cos(t*3));
    return [r*.674*Math.cos(t),1.06-k*k*.072+.004*Math.cos(11*t),r*.355*Math.sin(t)];
  }
  for(let i=0;i<24;i++){
    const a=point(i,.6),b=point(i+1,.6);
    triOut(ash,peak,a,b,up);
    quadOut(ash,a,b,point(i+1,1),point(i,1),up);
  }
  for(let i=0;i<15;i++){
    const [x,y,z]=point(i*1.59,.29+.46*(i%3)/2);
    ash.push().translate(x,y,z).rotateY(i*2.25).rotateZ(.12*Math.cos(i));
    boxC(ash,0,0,0,.11+.045*Math.sin(i),.034,.045,.008,[0,0,.21+.09*Math.cos(i),0]);
    ash.pop();
  }
  return {
    'poros-paving':stoneGeometry(paving),'poros-sill':stoneGeometry(base),
    'limestone-posts':stoneGeometry(uprights),'poros-screens':stoneGeometry(screens),
    'limestone-altar':stoneGeometry(table),'altar-ash':stoneGeometry(ash),
  };
}
