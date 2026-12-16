// The five doorways and west Ionic aisle follow YSMA and the Acropolis
// Museum. Widths, levels and jamb profiles fit the existing game footprint.
// The front of this model faces west (+Z).
import {MeshBuilder,boxC} from './geom.js';

export function gatewayPlan(){
  const facades=[-8.6,-5.2,-1.9,1.9,5.2,8.6];
  const ionic=[5.78,2.23,-1.32];
  const z=-4.36,depth=.86,edge=9.325;
  const openings=facades.slice(1).map((right,i)=>{
    const rank=Math.abs(i-2);
    return {x:(facades[i]+right)/2,w:[3.86,2.12,1.64][rank],h:[6.84,4.87,3.82][rank]};
  });
  const piers=[];
  let left=-edge;
  for(const {x,w} of openings){
    const end=x-w/2;
    piers.push({x:(left+end)/2,w:end-left});
    left=x+w/2;
  }
  piers.push({x:(left+edge)/2,w:edge-left});
  return {z,depth,facades,ionic,openings,piers};
}

export function gatewayCrosswall({z,depth,openings,piers}){
  const m=new MeshBuilder(),top=8.82;
  for(const pier of piers){
    // Dressed marble courses. Full-height masonry returns into both jambs.
    for(let row=0;row<12;row++){
      const h=top/12;
      boxC(m,pier.x,(row+.5)*h,z,pier.w,h,depth,.004);
    }
  }
  for(const {x,w,h} of openings){
    boxC(m,x,(top+h)/2,z,w,top-h,depth,.005);
    for(const side of [-1,1]){
      boxC(m,x+side*(w/2+.111),h/2,z,.22,h,depth+.12,.012);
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
