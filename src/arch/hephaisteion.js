// Hephaisteion, Kolonos Agoraios. Temple-local metres, east at +Z.
// The Athenian Agora, Hesperia 93 (Miles and Lynch, 2024), pp. 191–250.
// Compare Stevens' two-storey reconstruction via ?hephaisteion=stevens.
import {Matrix4} from 'three';
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {doorSwing,peripteralPlan,peripteralTemple} from './temple.js';
import {columnGeometry} from './orders.js';
import {box,hash3} from './geom.js';

const site=MONUMENTS_406BCE.hephaisteion;
const options={W:site.W,L:site.L,colH:site.colH,front:6,side:13,order:'doric',porch:2,
  steps:3,stepH:.36,tread:.48,pitch:13.5,gild:.35,variant:'pentelic',roofTint:0xe9deca,
  detail:.75,name:'Hephaisteion',solidBack:true,porchPlaques:false,walkableFloor:true,
  stylobateBed:-.0052,mitredRakes:true,
  // Plain echinus, with the flutes ending below four annulets. W. Jenkins
  // measured a capital of the rear porch in The Antiquities of Athens,
  // supplementary volume (London, 1830), Temple of Theseus, plate 2.
  // The outer order is assumed to match. No carved egg-and-dart.
  decoratedEchinus:false};
const mode=new URLSearchParams(globalThis.location?.search).get('hephaisteion');
export const interiorMode=mode==='stevens'?'stevens':'open';

// The coping projects 2.78 m beyond each stylobate edge. Allow for
// the 1.03 m from stylobate down to coping and 10 cm above the slope.
export function hephaisteionLevel(heightAt){
  const [x,z]=site.enu,angle=bearingToRotY(site.bearingDeg);
  const c=Math.cos(angle),s=Math.sin(angle);
  let y=heightAt(x,z)+1.2;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const a=i*(site.W+5.56),b=j*(site.L+5.56);
    y=Math.max(y,heightAt(x+a*c+b*s,z-a*s+b*c)+1.13);
  }
  return y;
}


// The stepped temple and the terraced hill have separate levels. Keep
// the two access flights, altar and basin aligned in temple coordinates.
export const hephaisteionCourt=Object.freeze({
  edge:site.L/2+2.5,halfWidth:site.W/2+2.5,stairWidth:6.8,
  altarX:8.5,altarZ:site.L/2+9.8,basinX:-2.93,basinZ:.65,
});

// Offer a full first tread at the high side of the sloping court.
export function hephaisteionAltarLevel(surface){
  const {altarX:x,altarZ:z}=hephaisteionCourt;
  let h=surface(x,z);
  for(const i of [-2.24,2.24])for(const j of [-1.74,1.74])h=Math.max(h,surface(x+i,z+j));
  return h-.03;
}

function terracePaving(m,p){
  const {W,L,D,zPorchF}=p;
  const flags=(a,b,z0,z1,across,offset)=>{
    const n=Math.ceil((b-a)/1.50),span=(b-a)/n;
    for(let k=0;k<n+offset;k++){
      const x=Math.max(a,a+(k-.5*offset)*span)+.004;
      const u=Math.min(b,a+(k+1-.5*offset)*span)-.004;
      const lo=across?[x,-1.07,z0]:[z0,-1.07,x];
      const hi=across?[u,-1.014,z1]:[z1,-1.014,u];
      box(m,lo,hi,.012,[.11+hash3(k,Math.round(z0*100),406)*.25,.15,0,0]);
    }
  };
  // Two staggered rows complete the exposed podium. Crosswise courses
  // take the four corners. The east courses stop at the stair mouth.
  for(const side of [-1,1])for(let row=0;row<2;row++){
    const inner=.95+row*.91,outer=inner+.901;
    const [lo,hi]=side<0?[-outer,-inner]:[inner,outer];
    const w=W/2+2.76;
    const iz=side*L/2;
    if(side>0&&row===1){
      flags(-w,-4.29,iz+lo,iz+hi,true,row);
      flags(4.29,w,iz+lo,iz+hi,true,row);
      flags(-4.29,4.29,iz+lo,iz+2.487,true,row);
    }else flags(-w,w,iz+lo,iz+hi,true,row);
    const edge=L/2+.947;
    flags(-edge,edge,side*W/2+lo,side*W/2+hi,false,row);
  }

  // Short central flights leave the full-height original courses visible
  // on either side. Both fit through the intercolumniations.
  for(let i=0;i<5;i++){
    const z=L/2+i*.32,y=-(i+1)*.169;
    box(m,[-.754,-1.065,z+.004],[.754,y-.173,z+.31],.006,[.22,.25,0,0]);
    box(m,[-.78,y-.194,z-.034],[.78,y,z+.32],.006,[.10+i*.018,.45,0,0]);
  }
  for(let i=0;i<2;i++){
    const z=zPorchF+.6*D+i*.32;
    if(i===0)box(m,[-.63,-.012,z],[.63,.142,z+.31],.006,[.2,.2,0,0]);
    box(m,[-.65,(1-i)*.15-.012,z-.026],[.65,(2-i)*.15,z+.32],.009,[.15,.45,0,0]);
  }
}

// Before the detailed meshes load the collision world still needs the
// retaining wall, approach cheeks and objects in the lower forecourt.
export function hephaisteionBounds(ground,level){
  const {edge,halfWidth,stairWidth,altarX,altarZ,basinX,basinZ}=hephaisteionCourt;
  const [x,z]=site.enu,angle=bearingToRotY(site.bearingDeg),c=Math.cos(angle),s=Math.sin(angle);
  const y=(a,b)=>ground(x+a*c+b*s,z-a*s+b*c);
  const bounds=[],half=stairWidth/2;
  const block=(tag,x,z,w,d,top)=>bounds.push({tag,x,z,w,d,top});
  // The side faces extend from the first tread to the last newel. Use
  // the same three ground samples and burial depth as the stair builder.
  const step=.35,rise=.19,top=level-1.04;
  let steps=0;
  for(;steps<60;steps++){
    const v=edge+(steps+.5)*step;
    if(top-steps*rise<=Math.min(y(-half,v),y(0,v),y(half,v))-.12)break;
  }
  const run=(steps+.28)*step;
  block('podium',0,0,halfWidth,edge,level-1.03);
  for(const side of [-1,1]){
    const u=side*(half+.32);
    for(let i=0;i<steps;i++){
      block('cheek',u,edge+(i+.5)*step,.34,step*.5,top-i*rise+.81);
    }
    block('newel',u,edge+.12,.43,.42,top+1.22);
    block('newel',u,edge+run+.06,.44,.46,top-(steps-.5)*rise+1.42);
    for(let i=0;i<4;i++){
      const a=side*(7.2+i*2.6),b=site.L*.5+2.8+i*.65,h=y(a,b);
      block('curb',a,b,1.29,.675,Math.max(h+1.15,level-2.2-i*.45)+.22);
      block('bench',a,b+1.15,1.24,.425,h+.47);
    }
  }
  const h=y(altarX,altarZ);
  block('altar',altarX,altarZ,2.24,1.74,hephaisteionAltarLevel(y)+2.25);
  block('basin',altarX+basinX,altarZ+basinZ,.74,0,h+1.36);
  return bounds;
}

export function hephaisteionPlan(interior=interiorMode){
  const p=peripteralPlan(options);
  // Dinsmoor, Hesperia, pp. 165–166, gives dimensions between
  // the wall planes and tabulates the small differences in Stevens' survey.
  const length=12.145,width=6.230,t=.64,cw=width+2*t;
  // Both pairs are between the antae. The eastern row and its continuous
  // frieze meet the third columns of the flanks (Thompson, Hesperia, p. 99).
  const zPorchF=p.zs.at(-3),zPorchB=-11.62;
  const z1=zPorchF-4.04,z0=z1-length-2*t;
  const frontAntae=zPorchF-z1+.40,backAntae=z0-zPorchB+.40;
  const pxs=[-(cw-t)/6,(cw-t)/6],doorW=2.78;
  const walls=[{x:0,z:z0+t/2,width:cw,depth:t}];
  const doors=[];
  const a=doorSwing.east;
  for(const side of [-1,1]){
    walls.push({x:side*(cw-t)/2,z:(zPorchF+zPorchB)/2,width:t,depth:zPorchF-zPorchB+.80},
      {x:side*(width+doorW)/4,z:z1-t/2,width:(width-doorW)/2,depth:t});
    doors.push({x:side*(doorW/2-Math.cos(a)*doorW/4+.07*Math.sin(a)),
      z:z1-t-.1-Math.sin(a)*doorW/4-.07*Math.cos(a),rotY:-side*a,width:doorW/2,depth:.18});
  }
  const inner=[],bay=1.553,rear=z1-t-1.36-6*bay;
  if(interior==='stevens'){
    for(const side of [-1,1]){
      for(let i=0;i<7;i++)inner.push([side*1.5*bay,rear+bay*i]);
      inner.push([side*.5*bay,rear]);
    }
  }
  const dais={x:0,z:rear+1.64,width:3.41,depth:1.63,height:1.15};
  return {...p,cw,t,z0,z1,zPorchF,zPorchB,frontAntae,backAntae,pxs,doorW,
    antaCapY:p.colH,spanFront:true,inner,innerD:.52,rear,bay,dais,walls,doors};
}

function innerOrder(B,p){
  const y=p.floorY+.012;
  const front=p.z1-p.t,axis=p.bay*1.5;
  for(const [key,d,foot,top,beam] of [
    ['innerLower',p.innerD,y,3.27,.31],['innerUpper',.405,3.58,5.16,.409],
  ]){
    const col=columnGeometry({order:'doric',height:top-foot,diameter:d,detail:.42}).geometry;
    for(const [x,z] of p.inner){
      B.addInstance(key,col,new Matrix4().makeTranslation(x,foot,z));
      B.occCyl(x,z,d/2,foot,top);
    }
    const r=d*.55;
    box(B.marble,[-axis-r,top,p.rear-r],[axis+r,top+beam,p.rear+r],.008);
    for(const sign of [-1,1]){
      const x=sign*axis;
      box(B.marble,[x-r,top,p.rear+r],[x+r,top+beam,front],.008);
    }
  }
}

// Resolve the actual contracted interaxes rather than centring the
// shafts on a generic course of short blocks. Joint spacing and surface
// wear are interpretive. The walking height and both bearings stay level.
function hephaisteionPaving(m,p){
  const {ax,az,xs,zs,pxs,D,pD,cw,zPorchF,zPorchB,floorY}=p;
  const half=p.W/2-ax,edgeX=ax-half,edgeZ=az-half;
  const seat=[0,.018,.13,.29,.5,.71,.87,.982,1],plain=[0,.013,.987,1];
  function stone(x0,z0,x1,z1,top,r=0){
    // At most a 3 mm drop at the joints. The broad slope at each
    // arris remains walkable even where it meets the next stone.
    const tone=.038+.135*hash3(Math.round(x0*100),Math.round(z0*100),406);
    const samples=r?seat:plain,n=samples.length;
    if(top===0&&(Math.abs(x0)>=p.W/2-.001||Math.abs(x1)>=p.W/2-.001||
        Math.abs(z0)>=p.L/2-.001||Math.abs(z1)>=p.L/2-.001))
      box(m,[x0,-options.stepH,z0],[x1,top-.003,z1],0,[tone+.14,0,0,0],{top:false,bottom:false});
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=samples[i],v=samples[j],x=x0+(x1-x0)*u,z=z0+(z1-z0)*v;
      const joint=i===0||j===0||i===n-1||j===n-1;
      const radius=Math.hypot(x-(x0+x1)/2,z-(z0+z1)/2);
      const contact=r ? Math.min(1,Math.max(0,1-(radius-r)/.131)) : 0;
      const k=m.v(x,top-(joint?.003:0),z,0,1,0,[tone+.54*contact+(joint?.63:0),.17,0,0]);
      if(i&&j)m.q(k-n-1,k-n,k,k-1);
    }
  }
  function fill(x0,z0,x1,z1,top){
    const cols=Math.ceil((x1-x0)/1.55),rows=Math.ceil((z1-z0)/1.12);
    const dx=(x1-x0)/cols,dz=(z1-z0)/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<cols+j%2;i++){
      const x=x0+(i-.5*(j%2))*dx,z=z0+j*dz;
      stone(Math.max(x0,x),z,Math.min(x1,x+dx),z+dz,top);
    }
  }
  for(const side of [-1,1]){
    const x=side*ax,z=side*az;
    for(const [i,a] of xs.entries()){
      stone(a-half,z-half,a+half,z+half,0,D/2);
      if(i)stone(xs[i-1]+half,z-half,a-half,z+half,0);
    }
    for(let i=1;i<zs.length;i++){
      const a=zs[i];
      stone(x-half,zs[i-1]+half,x+half,a-half,0);
      if(i<zs.length-1)stone(x-half,a-half,x+half,a+half,0,D/2);
    }
    // Each porch has its own setback. Carry the row past the drums
    // to the side walls, with no joint running through a column foot.
    const end=side>0?zPorchF:zPorchB,r=.6*D,span=cw/2+.20;
    let left=-span;
    for(const x of pxs){
      stone(left,end-r,x-r,end+r,floorY);
      stone(x-r,end-r,x+r,end+r,floorY,pD/2);
      left=x+r;
    }
    stone(left,end-r,span,end+r,floorY);
    // Meet the underside of the platform at its 20 mm lower bevel.
    // Ending at the outer face would expose the bedding at the toe.
    const apron=.8*D-.02,flank=cw/2+.60-.02;
    fill(-edgeX,side>0?zPorchF+apron:-edgeZ,edgeX,side>0?edgeZ:zPorchB-apron,0);
    fill(side>0?flank:-edgeX,zPorchB-apron,side>0?edgeX:-flank,zPorchF+apron,0);
  }
  const span=cw/2+.2;
  fill(-span,zPorchB+.6*D,span,p.z0,floorY);
  fill(-span,p.z1,span,zPorchF-.6*D,floorY);
  // The darker chamber floor sits over this unbroken bedding.
  stone(-span,p.z0,span,p.z1,floorY);
}

export function buildHephaisteion({interior=interiorMode,figure}={}){
  const p=hephaisteionPlan(interior);
  const B=peripteralTemple({...options,plan:p,stylobateDepth:p.W-2*p.ax});
  hephaisteionPaving(B.mb.paving,p);
  terracePaving(B.mb.paving,p);
  const floor=p.floorY+.012;
  // Marble toe and offset along the long walls, returned across the
  // antae. The moulded bases belong to the wall ends, not the shafts.
  for(const side of [-1,1]){
    const x=side*(p.cw-p.t)/2;
    for(const [bottom,top,lip] of [[0,.09,.106],[.09,.138,.077],[.138,.176,.041]]){
      const r=p.t/2+lip;
      box(B.marble,[x-r,p.floorY+bottom,p.zPorchB-.40-lip],
        [x+r,p.floorY+top,p.zPorchF+.40+lip],.008);
    }
  }
  // A recessed ceiling and cross members leave the east opening clear.
  const x=p.cw/2-p.t,west=p.z0+p.t,east=p.z1-p.t;
  box(B.mb.interior,[-x,5.79,west],[x,5.84,east],0);
  for(let i=0;i<8;i++){
    const z=west+(i+.5)*(east-west)/8;
    box(B.marble,[-x,5.569,z-.12],[x,5.79,z+.12],.009);
  }
  if(p.inner.length)innerOrder(B,p);
  // The two preserved die blocks support Dinsmoor's 3.086 by 1.303 m
  // restoration (Stevens, Hesperia). The mouldings and height are inferred.
  const d=p.dais;
  for(const [a,b,w,l] of [[0,.117,d.width,d.depth],[.117,.175,3.24,1.46],
    [.175,.973,3.086,1.303],[.973,1.023,3.18,1.41],[1.023,d.height,3.34,1.53]]){
    box(B.marble,[-w/2,floor+a,d.z-l/2],[w/2,floor+b,d.z+l/2],.008);
  }
  B.info.statues.length=0;
  // Reuse the interpretive bronze figures. Sit the lowest actual vertex
  // on the cap slab instead of burying the feet in an arbitrary origin.
  if(figure)for(const [id,u] of [['warrior',-.78],['athenaMini',.78]]){
    const g=figure(id);
    if(!g)continue;
    if(!g.boundingBox)g.computeBoundingBox();
    const scale=1.55,seat=floor+d.height-g.boundingBox.min.y*scale;
    B.addInstance('cult-'+id,g,new Matrix4().makeScale(scale,scale,scale).setPosition(u,seat,d.z),'patina');
  }
  return B;
}
