// Hephaisteion, Kolonos Agoraios. Temple-local metres, east at +Z.
// The Athenian Agora, Hesperia 93 (Miles and Lynch, 2024), pp. 191–250.
// Compare Stevens' two-storey reconstruction via ?hephaisteion=stevens.
import {Matrix4} from 'three';
import {bearingToRotY} from '../geo/enu.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {doorSwing,peripteralPlan,peripteralTemple} from './temple.js';
import {columnGeometry} from './orders.js';
import {box} from './geom.js';

const site=MONUMENTS_406BCE.hephaisteion;
const options={W:site.W,L:site.L,colH:site.colH,front:6,side:13,order:'doric',porch:2,
  steps:3,stepH:.36,tread:.48,pitch:13.5,gild:.35,variant:'pentelic',roofTint:0xe9deca,
  detail:.75,name:'Hephaisteion',solidBack:true,porchPlaques:false,walkableFloor:true};
const mode=new URLSearchParams(globalThis.location?.search).get('hephaisteion');
export const interiorMode=mode==='stevens'?'stevens':'open';

// Use the same nine terrain samples as sampleFootprintTerrain in the
// monument assembly (2.8 m wider podium plus 60 cm margin per side).
export function hephaisteionLevel(heightAt){
  const [x,z]=site.enu,angle=bearingToRotY(site.bearingDeg);
  const c=Math.cos(angle),s=Math.sin(angle);
  let y=heightAt(x,z)+1.2;
  for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
    const a=i*(site.W+4),b=j*(site.L+4);
    y=Math.max(y,heightAt(x+a*c+b*s,z-a*s+b*c)+.55);
  }
  return y;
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

export function buildHephaisteion({interior=interiorMode,figure}={}){
  const p=hephaisteionPlan(interior);
  const B=peripteralTemple({...options,plan:p});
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
