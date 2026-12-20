// Interpretive krene on the Agora and Theatre approaches. Keep both water
// lines level. Bond the steps into the hillside below the trough instead
// of tilting the basin or filling the low end with a single high plinth.
import {MeshBuilder,boxC} from './geom.js';
import {pavingBlock} from './greek-dining.js';
import {stoneGeometry} from './civic-stone.js';
import {stoaAntefix} from './agora-stoa.js';
import {springMouths} from '../city/civic-water.js';

export function springSteps(grade){
  const b=new MeshBuilder(),rise=.189,run=.235;
  for(let i=0;i<=6;i++){
    const top=.42-i*rise,rx=2.05+i*run,rz=1.45+i*run;
    let low=Infinity;
    for(const sign of [-1,1])for(let k=-4;k<=4;k++){
      low=Math.min(low,grade(sign*rx,k*rz/4),grade(k*rx/4,sign*rz));
    }
    const foot=top-low<=rise||i===6;
    const h=foot?Math.max(.17,top-low+.17):rise;
    // A pair of transverse returns and alternating side joints leave no
    // through cracks. All chamfers are shallow enough to carry a foot.
    const n=Math.round(2*rx/.92),m=Math.round((2*rz-1)/.85);
    const w=2*rx/n,d=(2*rz-1)/m;
    for(const side of [-1,1]){
      for(let j=0;j<n;j++){
        b.setAux([0,0,.950+.02*((j+i+side+1)%5)]);
        pavingBlock(b,(j+.5-n/2)*w,top,side*(rz-.25),w,h,.50);
      }
      for(let j=0;j<m;j++){
        b.setAux([0,0,.960+.021*((2*j+i+side+1)%4)]);
        pavingBlock(b,side*(rx-.25),top,(j+.5-m/2)*d,.50,h,d);
      }
    }
    if(i===0)pavingBlock(b.setAux([0,0,.98]),0,top,0,2*rx-1,h,2*rz-1);
    if(foot)break;
  }
  return stoneGeometry(b);
}

// Prismatic sections with plumb ends for the paired rakes, paint and
// clay pans. Their common datum is the top of the actual gable wall.
function rake(b,side,start,end,y,h,z,d){
  const x0=side===1?start:-end,x1=side===1?end:-start;
  const a=y+3.87-Math.abs(x0)/3,c=y+3.87-Math.abs(x1)/3;
  const p=z+d/2,q=z-d/2;
  b.quadP([x0,a,p],[x1,c,p],[x1,c+h,p],[x0,a+h,p]);
  b.quadP([x1,c,q],[x0,a,q],[x0,a+h,q],[x1,c+h,q]);
  b.quadP([x0,a+h,p],[x1,c+h,p],[x1,c+h,q],[x0,a+h,q]);
  b.quadP([x0,a,q],[x1,c,q],[x1,c,p],[x0,a,p]);
  if(x0!==0)b.quadP([x0,a,q],[x0,a,p],[x0,a+h,p],[x0,a+h,q]);
  if(x1!==0)b.quadP([x1,c,p],[x1,c,q],[x1,c+h,q],[x1,c+h,p]);
}

function pediment(stone,clay,red,blue,gilt){
  boxC(stone,0,2.99,-.9,4.06,.20,.66,.005);
  boxC(stone,0,3.14,-.88,4.24,.10,.80,.008);
  boxC(red,0,2.90,-.55,4.08,.038,.04,.002);
  for(const x of [-1.7,-.85,0,.85,1.7]){
    boxC(blue,x,3.005,-.549,.177,.17,.042,.002);
    for(const dx of [-.058,0,.058]){
      boxC(blue,x+dx,3.005,-.522,.043,.17,.012,.002);
      boxC(stone,x+dx,2.871,-.55,.021,.02,.023,.002);
    }
  }

  stone.triP([2.04,3.19,-1.16],[-2.04,3.19,-1.16],[0,3.87,-1.16]);
  stone.triP([-2.04,3.19,-.70],[2.04,3.19,-.70],[0,3.87,-.70]);
  blue.triP([-1.82,3.224,-.697],[1.82,3.224,-.697],[0,3.831,-.697]);
  const fan=stoaAntefix();
  for(const s of [-1,1]){
    rake(stone,s,0,2.04,0,.095,-.88,.86);
    rake(red,s,0,2.04,.026,.04,-.438,.024);
    rake(clay,s,0,2.04,.095,.043,-.88,.89);
    for(const z of [-1.28,-.88,-.48]){
      for(let j=0;j<4;j++){
        rake(clay,s,.51*j+.002,.51*(j+1)-.002,.138,.032,z,.076);
      }
    }
    boxC(stone,s*1.93,3.385,-.64,.19,.064,.20,.005);
    gilt.push().translate(s*1.93,3.417,-.64).scale(.81).merge(fan);
    gilt.pop();
  }
  boxC(clay,0,4.033,-.88,.17,.09,.93,.019);
  gilt.push().translate(0,4.078,-.64).merge(fan);
  gilt.pop();
  fan.dispose();
}

export function publicSpring(grade){
  const stone=new MeshBuilder(),clay=new MeshBuilder(),wet=new MeshBuilder();
  const red=new MeshBuilder(),blue=new MeshBuilder(),gilt=new MeshBuilder();
  const block=(x,y,z,w,h,d,t=1)=>boxC(stone,x,y,z,w,h,d,.005,[0,0,t]);
  // Stagger the backing stones. Seat the three metal masks on raised
  // plaques and keep the anta returns clear of the side parapets.
  for(let j=0;j<6;j++){
    const pitch=3.06/3,stagger=j%2;
    for(let i=0;i<3+stagger;i++){
      const left=Math.max(0,i-.5*stagger),right=Math.min(3,i+1-.5*stagger);
      block(-1.53+(left+right)*pitch/2,.62+.40*j,-.96,
        (right-left)*pitch,.40,.44,.952+.02*((3*i+j)%5));
    }
  }
  block(0,2.855,-.96,2.96,.07,.44);
  for(const x of springMouths)block(x,1.76,-.71,.42,.44,.06);
  for(const s of [-1,1]){
    block(s*1.7,1.605,-.90,.34,2.37,.62);
    block(s*1.7,2.84,-.90,.44,.10,.72);
    for(let i=0;i<2;i++){
      block(s*1.7,.7275,-.205+i*.77,.24,.615,.77,.963+i*.04);
      block(s*1.7,1.08,-.2175+i*.745,.34,.09,.745);
    }
    boxC(wet,s*1.56,.9675,.105,.04,.135,1.69);
  }
  for(let i=0;i<4;i++)block((i-1.5)*.915,.7275,1.06,.915,.615,.22,.96+.02*i);
  for(let i=-1;i<=1;i++)block(i*1.26,1.08,1.06,1.26,.09,.32);
  boxC(wet,0,.66,.105,3.16,.48,1.69);
  boxC(wet,0,.9875,-.725,3.08,.175,.03);
  boxC(wet,0,.9675,.935,3.08,.135,.03);

  pediment(stone,clay,red,blue,gilt);
  return {steps:springSteps(grade),stone:stoneGeometry(stone),clay:stoneGeometry(clay),
    wet:stoneGeometry(wet),red:stoneGeometry(red),blue:stoneGeometry(blue),gilt:stoneGeometry(gilt)};
}
