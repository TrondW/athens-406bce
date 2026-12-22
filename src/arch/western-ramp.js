// The Periclean ramp to the Propylaea. The marble stairs that visitors know are
// Roman, of 41-54 CE. In 406 a single broad ramp, over 21 m wide and some 80 m
// long, rose between the wings (Hollinshead 2015, p. 47, pl. 8a; Shear, JHS 119
// (1999), p. 105). Its north retaining wall survives, laid in courses of equal
// height, and rock cuttings mark the south edge. The road surface is lost: the
// limestone courses, their cleats and the low parapets are conjecture.
import {MeshBuilder} from './geom.js';
import {tinted} from './ramp-forecourt.js';
import {mulberry32} from '../core/rng.js';
import {rampEdges,rampHeight,rampTop,rampFoot} from '../world/way-grading.js';

const wall=.72,parapet=.62,course=.5;
const grey=(v,w=1)=>[v,v*(1-.02*w),v*(1-.065*w),1];

function paving(m,base,random){
  const y=v=>rampHeight(v)-base,[left,right]=rampEdges;
  let v=rampTop,k=0;
  while(v<rampFoot-.05){
    // Between the wings the road is narrower and stands clear of their steps.
    const narrow=v<20.6,a=narrow?-7.2:left,b=narrow?7.2:right;
    const end=Math.min(rampFoot,narrow?Math.min(20.6,v+.68):v+.68);
    // A climber looks along the paving at three or four degrees. Any higher
    // lip hides the stone behind it and the road turns to dark bands.
    const fade=Math.min(1,Math.max(.12,(v-30)/24));
    const track=2.1,cells=[];
    for(let x=a-(k%2?.75:0);x<b;){
      const w=1.15+random()*.75;
      let x0=Math.max(a,x),x1=Math.min(b,x+w);
      if(b-x1<.45)x1=b;
      // The middle strip belongs to the animals and carts.
      if(x0<-track&&x1>-track)x1=-track;
      if(x0>=-track&&x0<track&&x1>track)x1=track;
      if(x1-x0>.02)cells.push([x0,x1]);
      x=x1;if(x>=b)break;
    }
    for(const [x0,x1] of cells){
      const mid=(x0+x1)/2,rows=!narrow&&Math.abs(mid)<track&&v>38?2:1,t=.82+.15*random();
      for(let r=0;r<rows;r++){
        const v0=v+(end-v)*r/rows,v1=v+(end-v)*(r+1)/rows,g=.005;
        // Each stone stands a finger proud of the next one down.
        const lip=(rows>1?.0035:.007+.002*random())*fade,h0=y(v0)-.006,h1=y(v1)+lip,c=grey(t*(.98+.04*random()),.7+.8*random());
        const e=.012,dark=c.map((q,i)=>i<3?q*.94:q);
        m.quadP([x0+g,h1,v1-e],[x1-g,h1,v1-e],[x1-g,h0,v0],[x0+g,h0,v0],c);
        m.quadP([x0+g,h1-e,v1],[x1-g,h1-e,v1],[x1-g,h1,v1-e],[x0+g,h1,v1-e],c);
        m.quadP([x0+g,y(v1)-.16,v1],[x1-g,y(v1)-.16,v1],[x1-g,h1-e,v1],[x0+g,h1-e,v1],dark);
      }
    }
    // Bedding just below the joints.
    m.quadP([a,y(end)-.022,end],[b,y(end)-.022,end],[b,y(v)-.022,v],[a,y(v)-.022,v],[.5,.47,.42,1]);
    v=end;k++;
  }
}

// One retaining wall. `s` is -1 on the north and 1 on the south. Level courses
// run into the hill and the coping follows the road.
function retaining(m,base,s,from,foot,random){
  const x0=s<0?rampEdges[0]:rampEdges[1],inner=x0,outer=x0+s*wall;
  const line=v=>rampHeight(v)-base+parapet,cap=.2,end=rampFoot-.35;
  const face=(x,dir,low)=>{
    // The solid core, a finger behind the faces of the blocks.
    const n=24,c=[.6,.57,.52,1];
    for(let i=0;i<n;i++){
      const a=from+(end-from)*i/n,b=from+(end-from)*(i+1)/n,q=x-dir*.03;
      const p=[[q,low(a),a],[q,low(b),b],[q,line(b)-cap,b],[q,line(a)-cap,a]];
      m.quadP(...(dir>0?p.reverse():p),c);
    }
    const top=line(from);
    const lowest=Math.min(...Array.from({length:13},(_,i)=>low(from+(end-from)*i/12)));
    for(let k=0,y=Math.floor(lowest/course)*course;y<top;y+=course,k++){
      for(let a=from-(k%2?.7:0);a<end;a+=1.4){
        const z0=Math.max(from,a),z1=Math.min(end,a+1.4);
        if(z1-z0<.12||y+course<Math.min(low(z0),low(z1)))continue;
        const t=.84+.14*random(),c=grey(t,.8+random()),e=.014,y0=y+.004,g=.004;
        // The block stops at the slope of the coping.
        const h0=Math.min(y+course-.004,line(z0)-cap),h1=Math.min(y+course-.004,line(z1)-cap);
        if(h0<y0+.02)continue;
        const X=x,Q=x-dir*e;
        const quad=(p)=>m.quadP(...(dir>0?p.reverse():p),c);
        const b1=Math.max(h1,y0);
        quad([[X,y0+e,z0+g+e],[X,y0+e,z1-g-e],[X,Math.max(y0+e,b1-e),z1-g-e],[X,h0-e,z0+g+e]]);
        quad([[X,h0-e,z0+g+e],[X,Math.max(y0+e,b1-e),z1-g-e],[Q,b1,z1-g],[Q,h0,z0+g]]);
        quad([[Q,y0,z0+g],[Q,y0,z1-g],[X,y0+e,z1-g-e],[X,y0+e,z0+g+e]]);
        quad([[Q,y0,z0+g],[X,y0+e,z0+g+e],[X,h0-e,z0+g+e],[Q,h0,z0+g]]);
      }
    }
  };
  face(inner,-s,v=>rampHeight(v)-base-.3);
  face(outer,s,v=>foot(outer+s*.4,v)-.6);
}

function copings(m,base,s,from,random){
  const line=v=>rampHeight(v)-base+parapet,end=rampFoot-.35,cap=.2;
  const x0=s<0?rampEdges[0]-wall-.07:rampEdges[1]-.07,x1=x0+wall+.14;
  const n=Math.round((end-from)/1.5);
  for(let i=0;i<n;i++){
    const a=from+(end-from)*i/n+.004,b=from+(end-from)*(i+1)/n-.004,e=.03,c=grey(.93+.07*random(),.6);
    const y=(v,d)=>line(v)-d,mid=(x0+x1)/2;
    // Weathered top, falling to both sides, and a plain face.
    m.quadP([x0,y(b,e),b],[mid,y(b,0),b],[mid,y(a,0),a],[x0,y(a,e),a],c);
    m.quadP([mid,y(b,0),b],[x1,y(b,e),b],[x1,y(a,e),a],[mid,y(a,0),a],c);
    m.quadP([x0,y(a,cap),a],[x0,y(b,cap),b],[x0,y(b,e),b],[x0,y(a,e),a],c);
    m.quadP([x1,y(b,cap),b],[x1,y(a,cap),a],[x1,y(a,e),a],[x1,y(b,e),b],c);
    m.quadP([x0,y(a,cap),a],[x1,y(a,cap),a],[x1,y(b,cap),b],[x0,y(b,cap),b],c);
    m.quadP([x0,y(b,cap),b],[x1,y(b,cap),b],[x1,y(b,e),b],[x0,y(b,e),b],c);
    m.quadP([x1,y(a,cap),a],[x0,y(a,cap),a],[x0,y(a,e),a],[x1,y(a,e),a],c);
  }
  // A plain end block on two steps.
  const X=(x0+x1)/2,z=rampFoot+.12,y0=rampHeight(rampFoot)-base-1;
  for(const [w,h,t] of [[.62,1.2,.88],[.53,1.38,.93],[.46,2.02,.95],[.53,2.18,.99]]){
    const c=grey(t,.7),[a,b,p,q]=[X-w,X+w,z-w,z+w],Y=y0+h;
    m.quadP([a,Y,q],[b,Y,q],[b,Y,p],[a,Y,p],c);
    m.quadP([a,y0,q],[b,y0,q],[b,Y,q],[a,Y,q],c);m.quadP([b,y0,p],[a,y0,p],[a,Y,p],[b,Y,p],c);
    m.quadP([b,y0,q],[b,y0,p],[b,Y,p],[b,Y,q],c);m.quadP([a,y0,p],[a,y0,q],[a,Y,q],[a,Y,p],c);
  }
  return {x:X,z,w:1.24,top:y0+2.18};
}

export const parapetFrom={north:21.2,south:33.6};
export function westernRamp({base,ground}){
  const road=new MeshBuilder(),walls=new MeshBuilder(),caps=new MeshBuilder(),random=mulberry32(4370432);
  paving(road,base,random);
  const obstacles=[];
  for(const [s,from] of [[-1,parapetFrom.north],[1,parapetFrom.south]]){
    retaining(walls,base,s,from,ground,random);
    const end=copings(caps,base,s,from,random),x=(s<0?rampEdges[0]:rampEdges[1])+s*wall/2;
    for(let v=from;v<rampFoot-.4;v+=6){
      const w=Math.min(rampFoot-.35,v+6);
      obstacles.push({x,z:(v+w)/2,w:wall+.14,d:w-v,top:rampHeight(v)-base+parapet});
    }
    obstacles.push({x:end.x,z:end.z,w:end.w,d:end.w,top:end.top});
  }
  return {road:tinted(road.geometry()),walls:tinted(walls.geometry()),caps:tinted(caps.geometry()),obstacles};
}
