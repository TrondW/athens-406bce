// The six roadside family memorials retain their existing sites, deck
// heights and outer extents. The masonry, gable and anonymous farewell
// are a reconstruction. No name is assigned to these reliefs.
import {MeshBuilder,box,boxC,extrudeOutline} from './geom.js';
import {palmetteOutline,rosette} from './ornament.js';
import {graveRelief} from '../city/kerameikos-reliefs.js';
import {mulberry32} from '../core/rng.js';

export const precinctHeight=1.66;

export function precinctPlatform(){
  const m=new MeshBuilder(),cap=new MeshBuilder(),rand=mulberry32(406420);
  box(m,[-3.75,-2.65,-2.45],[3.75,-.31,2.45]);
  // A continuous backing closes the drafts at the top and bottom of
  // each course. Stagger the vertical joints through the corners.
  function course(w,d,y0,y1,n){
    box(m,[-w+.01,y0,-d+.01],[w-.01,y1,d-.01]);
    for(let side=0;side<4;side++){
      const half=side%2?d:w,depth=side%2?w:d;
      m.push().rotateY(side*Math.PI/2).translate(0,0,depth-.01);
      let x=-half+.01;
      for(let j=0;x<half-.01;j++){
        let end=x+1.06+rand()*.34-(!j&&n%2?.41:0);
        if(half-end<.54)end=half-.01;
        const y=y0+.002,t=y1-.002,r=end-.002,l=x+.002;
        const s=.009+.004*rand(),z=.007+.003*rand();
        const bed=[[l,y,0],[r,y,0],[r,t,0],[l,t,0]];
        const face=[[l+s,y+s,z],[r-s,y+s,z],[r-s,t-s,z],[l+s,t-s,z]];
        m.quadP(...face);
        for(let i=0;i<4;i++){
          const k=(i+1)%4;
          m.quadP(bed[i],bed[k],face[k],face[i]);
        }
        x=end;
      }
      m.pop();
    }
  }
  course(3.75,2.45,-.31,.02,0);
  course(3.75,2.45,.02,.35,1);
  course(3.5,2.2,.35,.74,0);
  course(3.58,2.28,.74,.90,1);
  course(3.50,2.2,.90,1.16,0);
  course(3.50,2.2,1.16,1.42,1);
  // Keep one unbroken strip of bearing stone under the three beds.
  for(const sign of [-1,1])for(let i=0;i<6;i++){
    const x=(i-3)*1.23;
    box(cap,[x,1.42,sign<0?-2.39:1.07],[x+1.23,precinctHeight,sign<0?-1.07:2.39],.006);
  }
  const ends=[-3.69,-3.03,-2.07,.36,3.03,3.69];
  for(let i=1;i<ends.length;i++){
    box(cap,[ends[i-1],1.42,-1.07],[ends[i],precinctHeight,1.07],.006);
  }
  return {support:m.geometry(),deck:cap.geometry()};
}

export function precinctStele(){
  const m=new MeshBuilder(),back=new MeshBuilder();
  box(m,[-.89,0,-.45],[.89,.24,.45],.008);
  box(m,[-.77,.24,-.37],[.77,.46,.37],.007);
  box(m,[-.51,.46,-.2],[.51,2.73,-.006],.003);
  box(back,[-.51,.46,-.006],[.51,2.73,.03]);
  // The cuffs, pleats and chair all return into the same shallow
  // niche. The soles rest on the ledge, clear of the antae.
  m.push().translate(0,.458,.03).scale(1.29,1.437,1.92);
  m.merge(graveRelief(true));
  m.pop();
  for(const s of [-1,1]){
    const x=.62*s;
    boxC(m,x,1.526,.06,.22,2.132,.52,.005);
    boxC(m,x,2.62,.06,.25,.056,.57,.004);
    boxC(m,x,2.689,.06,.30,.082,.60,.005);
    m.push().translate(s*.36,2.86,.389);
    rosette(m,.103,8,{depth:.021,detail:'low'});
    m.pop();
  }
  boxC(m,0,2.86,.08,1.66,.26,.62,.005);
  boxC(m,0,3.016,.08,1.78,.052,.66,.004);
  boxC(m,0,3.088,.10,1.88,.092,.72,.005);
  // The soffit of the raking cornice follows the same slope as the
  // tympanum. Carry all three palmettes on small stone pads.
  m.push().translate(0,3.134,-.22);
  extrudeOutline(m,[[-.884,0],[.884,0],[0,.485]],.58);
  m.translate(0,0,-.04);
  extrudeOutline(m,[[-.884,0],[0,.485],[.884,0],[.884,.083],[0,.568],[-.884,.083]],.685);
  for(const s of [-1,0,1]){
    const x=s*.804,bottom=s?.083:.521;
    boxC(m,x,bottom+.039,.323,s?.169:.225,.078,.209,.004);
    m.push().translate(x,bottom+.078,.265);
    extrudeOutline(m,palmetteOutline(s?.167:.31,7,32),.116);
    m.pop();
  }
  return {frame:m.geometry(),recess:back.geometry()};
}
