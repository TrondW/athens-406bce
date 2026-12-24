// Movable serving stands for South Stoa I. The linen, vessels and their
// decoration are interpretive, separate from the excavated room fittings.
import {declareFinish} from '../materials/finish.js';
import {BufferAttribute,Color} from 'three/webgpu';
import {boxC,ellipsoid,lathe,surface,tube} from './geom.js';
import {pitcher,bowl} from './greek-dining.js';
import {paintedSlip,offerings} from '../living/offerings.js';

function mixingBowl({slip,clay},x,y,z,charts,style){
  for(const m of [clay,slip])m.push().translate(x,y,z);
  const n=64;
  lathe(slip,[[.108,0],[.112,.006],[.112,.019],[.095,.033],[.075,.051],[.089,.075]],n,{capBottom:true});
  const a=[.197,.264],b=[.1982,.271],c=[.2,.281],d=[.2012,.288];
  const belly=[[.089,.075],[.117,.087],[.139,.102],[.158,.123],
    [.171,.145],[.180,.174],[.186,.199],[.192,.231],a];
  charts.push({first:clay.count,belly,n,style});
  lathe(clay,belly,n);
  lathe(slip,[a,b],n);
  lathe(clay,[b,c],n);
  lathe(slip,[c,d],n);
  lathe(clay,[d,[.21,.343]],n);
  lathe(slip,[[.21,.343],[.219,.38],[.24,.418],[.242,.428],[.241,.435],[.233,.44],
    [.225,.43],[.201,.386],[.188,.326],[.168,.216],[.146,.155],[.109,.117],[.074,.099]],n,{capTop:true});
  for(const side of [-1,1]){
    tube(slip,(u,o)=>{
      const a=u*Math.PI;
      o[0]=side*(.162+.109*Math.sin(a));
      o[1]=.227+.044*Math.sin(a);
      o[2]=.091*Math.cos(a);
    },t=>.014+.005*(2*t-1)**4,22,10);
    for(const end of [-1,1]){
      slip.push().translate(side*.166,.227,end*.091).rotateY(side*end*1.07);
      ellipsoid(slip,.026,.029,.013,12,6);
      slip.pop();
    }
  }
  for(const m of [clay,slip])m.pop();
}

// Use the same wheel painting in both renderers. The turning angle
// wraps once per ring. The undecorated jugs and cups sample bare clay.
export function tablePottery(geometry,charts){
  const count=geometry.attributes.position.count;
  const uv=new BufferAttribute(new Float32Array(count*2),2);
  const earth=new BufferAttribute(new Float32Array(count*3),3),slip=earth.clone();
  const clay=new Color(0xb66034),glaze=new Color(0x211a15);
  for(let i=0;i<count;i++){
    uv.setXY(i,.5,2.4/offerings.length);
    earth.setXYZ(i,clay.r,clay.g,clay.b);
    slip.setXYZ(i,glaze.r,glaze.g,glaze.b);
  }
  for(const {first,belly,n,style} of charts){
    for(const [row,[,y]] of belly.entries()){
      const v=style+.535+(y-.17)*1.42;
      for(let k=0;k<=n;k++)uv.setXY(first+row*(n+1)+k,k/n,v/offerings.length);
    }
  }
  geometry.setAttribute('uv',uv);
  geometry.setAttribute('earth',earth);
  geometry.setAttribute('slip',slip);
  const material=paintedSlip();
  material.name='pottery:clay';
  declareFinish(material,{kind:'pottery'});
  material.color.copy(clay);
  return material;
}

// One folded cloth falls over the front arris and clears the leg below.
// Join the woven stripes edge to edge to avoid a second, floating surface.
function serviceLinen({linen,blue},s,floor){
  const path=[[-.22,.004],[-.04,.004],[.132,.004],[.26,.004],[.301,.005],
    [.318,.003],[.325,-.004],[.329,-.016],[.333,-.048],[.34,-.117],[.35,-.209],[.362,-.281]];
  const bands=[[0,.075,linen],[.075,.119,blue],[.119,.835,linen],[.835,.924,blue],[.924,1,linen]];
  for(const [a,b,m] of bands){
    m.push().translate(s.x,floor+s.height,s.z).rotateY(s.angle);
    surface(m,(u,v,p)=>{
      const t=a+(b-a)*u,i=v*(path.length-1),k=Math.min(path.length-2,Math.floor(i)),f=i-k;
      const [z0,y0]=path[k],[z1,y1]=path[k+1];
      const y=y0+(y1-y0)*f,z=z0+(z1-z0)*f,fall=Math.max(0,-y/.281);
      const fold=Math.sin(t*19+v+s.angle)+.33*Math.sin(t*31+v);
      p[0]=-.572+(t-.5)*.182+.007*Math.sin(v*5);
      p[1]=y+.0015*fold+fall*(.024*(t-.5)+.005*Math.sin(t*7));
      p[2]=z+fall*(.012*fold+.011*t);
    },b-a>.3?17:3,path.length-1,{flip:true});
    m.pop();
  }
}

export function servingStand(mb,s,floor,charts){
  const {boards,clay,slip}=mb;
  for(const m of [boards,clay,slip])m.push().translate(s.x,floor,s.z).rotateY(s.angle);
  const h=s.height,feet=[];
  const first=boards.count;
  for(const sign of [-1,1]){
    boxC(boards,0,h-.022,sign*s.depth/4,s.width,.044,s.depth/2,.004);
    boxC(boards,0,h-.092,sign*.237,1.18,.096,.034,.003);
    boxC(boards,sign*.59,.166,0,.04,.058,.48,.004);
    for(const end of [-1,1]){
      boxC(boards,sign*.59,(h-.044)/2,end*.237,.071,h-.044,.074,.005);
      // Rounded tenons visible in the end of the cross stretcher.
      for(const y of [.166,h-.089]){
        boards.push().translate(sign*.59,y,end*.272).rotateX(end*Math.PI/2);
        lathe(boards,[[.012,-.012],[.012,.004],[.010,.006]],10,{capTop:true});
        boards.pop();
      }
    }
  }
  function jug(x,z){
    pitcher(mb,x,h,z);
    feet.push([x,z,.078]);
  }
  function cup(x,z,scale){
    bowl(mb,x,h,z,scale);
    feet.push([x,z,.054*scale]);
  }
  if(s.setting==='mixing'){
    mixingBowl(mb,-.184,h,0,charts.pots,s.angle?3:0);
    feet.push([-.184,0,.112]);
    jug(.358,-.072);
    cup(.177,.18,.75);
    serviceLinen(mb,s,floor);
  }else if(s.setting==='water'){
    jug(.407,.09);
    jug(-.21,-.11);
    cup(-.48,.156,.86);
  }else{
    for(let i=0;i<5;i++)cup((i-2)*.255,i%2===0 ? .136 : -.142,.82+.05*i);
  }
  charts.stands.push({s,first,end:boards.count,feet});
  for(const m of [boards,clay,slip])m.pop();
}
