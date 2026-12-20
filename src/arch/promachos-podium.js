// The plinth supports the full footprint of the KAS255 casting.
// Only the proposed 5.254 m marble platform and the .16 m setback
// from the poros follow Raubitschek and Stevens (Hesperia 15,
// pp. 108–109 and 112 n. 6). The upper courses and ornament are
// scenic. Neither attribution of the inscription nor profile is secure.
import {MeshBuilder,box,lathe,tube} from './geom.js';
import {rosette} from './ornament.js';
import {pedestalGeometry} from '../sculpt/props.js';
import {promachosStep} from './summit-dedications.js';

export const promachosSeat=3.86;
export const bossHeight=1.08+1.33;
export const bossOffset=1.525+.006;
export const porosHalfWidth=(5.254+.32)/2;

function stoneBorder(m){
  // The lip of the ring returns into the stone at the outside and
  // captures the edge of the bronze on the inside.
  m.push().rotateX(Math.PI/2);
  lathe(m,[[.541,-.003],[.541,.012],[.535,.019],[.512,.019],
    [.506,.027],[.50,.043],[.486,.05],[.471,.046],[.46,.033],
    [.46,.011],[.469,-.003]],56);
  m.pop();
}

function ornament(m,side){
  const face=side?2.01:1.525;
  const last=side?6:8;
  // Each dentil is rooted in the cyma. The earlier boxes were
  // unsupported at their bottom corners.
  for(let j=-last;j<=last;j++){
    const x=j*.23;
    box(m,[x-.055,2.225,face+.044],[x+.055,2.369,face+.162],.0035);
  }
  if(!side){
    m.push().translate(0,1.33,face);
    stoneBorder(m);
    m.pop();
    return;
  }
  // A low relief on the lateral faces. Each leaf rises from the
  // block then returns to it under the neighbouring tip.
  for(const sign of [-1,1]){
    m.push().translate(sign*1.264,1.89,face-.001);
    rosette(m,.143,8,{detail:'low',depth:.052});
    m.pop();
  }
  const axis=(u,drop,rise)=>[1.26*u,1.89-.42*(1-u*u)+drop,face+rise];
  tube(m,(t,p)=>{
    const point=axis(2*t-1,0,.003);
    for(let j=0;j<3;j++)p[j]=point[j];
  },.014,34,6);
  for(let i=0;i<34;i++){
    const x=(i+.5)/17-1,s=x<0?-1:1;
    for(const k of [-1,1]){
      const root=axis(x-.039*s,0,-.001);
      const ridge=axis(x+.004*s,k*.031,.035+.005*k);
      const tip=axis(x+.047*s,k*.084,-.001);
      // A shallow four-facet carving shared by both side elevations.
      const corners=[root,axis(x+.021*s,k*.018,-.001),tip,axis(x-.024*s,k*.053,-.001)];
      if(k*s<0)corners.reverse();
      for(let n=0;n<4;n++)m.triP(corners[n],corners[(n+1)%4],ridge);
    }
  }
}

export function promachosPodium(){
  const bed=new MeshBuilder(),m=new MeshBuilder(),band=new MeshBuilder();
  // Recess the wide foundation below the sloping apron. The old
  // slab emerged 70 cm beyond the poros on the lower side.
  box(bed,[-3.5,-5.5,-3.5],[3.5,-.68,3.5],.01);
  const side=2*porosHalfWidth;
  for(const y of [-.68,-.34])for(let j=0;j<4;j++){
    box(bed,[-side*.5,y,side*(j/4-.5)],[side*.5,y+.34,side*((j+1)/4-.5)],.006);
  }
  for(let j=0;j<6;j++)
    box(bed,[side*(j/6-.5),0,-side*.5],[side*((j+1)/6-.5),.36,side*.5],.007);

  // The 4.30 m cast had been balanced on a 2.55 m square slab.
  // Leave both edges bearing, with a narrow lip around the bronze.
  box(m,[-2.36,.72,-2.20],[2.36,1.08,2.20],.01);
  m.push().translate(0,1.08,0);
  m.merge(pedestalGeometry({w:4.02,d:3.05,h:2.58}));
  for(let i=0;i<4;i++){
    m.push().rotateY(i*Math.PI/2);
    ornament(m,i%2===1);
    m.pop();
  }
  m.pop();
  box(m,[-2.22,3.66,-1.61],[2.22,promachosSeat+.007,1.61],.009);
  box(band,[-2.032,3.161,-1.547],[2.032,3.214,1.547],.005);
  return {
    bed:bed.geometry(),course:promachosStep().translate(0,.54,0),
    upper:m.geometry(),band:band.geometry(),
  };
}
