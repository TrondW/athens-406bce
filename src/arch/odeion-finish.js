// Element sizes below are a study of joinery, shadow and wear. No original
// door, floor pattern or wall course is claimed for this reconstruction.
import {TorusGeometry} from 'three';
import {MeshBuilder,boxC,lathe} from './geom.js';
import {mulberry32} from '../core/rng.js';

// Only the dressed face and arrises show. The five quads meet a continuous
// recessed bed. +Z is outward and the orthogonal courses use the same cut.
function face(m,x0,x1,y0,y1,depth,b,base=0){
  const front=[[x0+b,y0+b,depth],[x1-b,y0+b,depth],[x1-b,y1-b,depth],[x0+b,y1-b,depth]];
  const edge=[[x0,y0,base],[x1,y0,base],[x1,y1,base],[x0,y1,base]];
  m.quadP(...front);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quadP(edge[i],edge[j],front[j],front[i]);
  }
}

// The upper course belongs to the stylobate itself. Each shaft is centred
// on one block. There are no independent pads or bases under the Doric order.
export function odeionSteps(p){
  const {W,L,back,bay}=p;
  const m=new MeshBuilder(),rand=mulberry32(438);
  for(let i=3;i>=0;i--){
    const w=W+.86+i*.68,l=L+.86+i*.68,y=-.19*i;
    boxC(m,0,y-.122,0,w-.09,.136,l-.09);
    if(i)boxC(m,0,y-.027,0,w,.054,l,.004);
    else{
      boxC(m,0,-.027,(back-l/2)/2,w,.054,l/2+back);
      boxC(m,0,-.035,(back+l/2)/2,w,.038,l/2-back);
      m.push().rotateX(-Math.PI/2);
      const n=6,d=(p.axis-.76-back)/n;
      for(let j=0;j<=n;j++){
        const z0=back+j*d,z1=j===n?l/2:z0+d;
        const pitch=bay/4;
        for(let k=-21;k<=21;k++){
          const x=(k+(j%2)*.5)*pitch;
          const a=Math.max(-w/2,x-pitch/2),b=Math.min(w/2,x+pitch/2);
          if(b-a<.01)continue;
          const bearing=j===n&&k%4===0;
          const high=bearing?0:-rand()*.0018;
          face(m,a+.002,b-.002,-z1+.002,-z0-.002,high,.004+rand()*.004,-.016);
        }
      }
      m.pop();
    }
  }
  return m.geometry();
}

function wallFinish(m,width,openings,rng){
  let from=-width/2;
  const bay=end=>{
    const span=end-from;
    if(span<=0)return;
    const blocks=Math.max(1,Math.round(span/1.46));
    for(let j=0;j<blocks;j++){
      const a=from+span*j/blocks,b=a+span/blocks;
      face(m.poros,a+.002,b-.002,.006,1.082,.11+rng()*.004,.009+rng()*.005,.086);
    }
    boxC(m.poros,(from+end)/2,.548,.04,span,1.09,.092);
    boxC(m.trim,(from+end)/2,1.146,.055,span,.123,.18,.008);
    boxC(m.trim,(from+end)/2,1.227,.068,span,.043,.182,.005);
  };
  for(const [x,w] of openings){
    bay(x-w/2-.32);
    from=x+w/2+.32;
  }
  bay(width/2);
}

function entry(m,{x,z,angle,w,h}){
  const {trim,boards,frame,bronze}=m;
  const half=w/2;
  for(const b of [trim,boards,frame,bronze])b.push().translate(x,0,z).rotateY(angle);
  // Two independent timber leaves between deep rebated jambs. Inset
  // planks are closed at the back. Rails stop on either side of the seam.
  const sill=.14;
  boxC(trim,0,sill/2,.243,w+.78,sill,.546,.012);
  boxC(boards,0,(sill+h)/2,.019,w,h-sill,.046);
  for(const s of [-1,1]){
    const side=s*(half+.16);
    boxC(trim,side,(sill+h)/2,.209,.32,h-sill,.462,.012);
    boxC(trim,s*(half+.224),(sill+h)/2,.456,.153,h-sill,.042,.006);
    boxC(trim,s*(half+.104),(sill+h)/2,.446,.041,h-sill,.021,.004);
    const pitch=(half-.012)/6;
    for(let j=0;j<6;j++){
      boxC(boards,s*((j+.5)*pitch+.006),(sill+h)/2,.088,pitch-.004,h-sill-.018,.104,.004);
    }
    for(const u of [.112,half-.112])
      boxC(frame,s*u,(sill+h)/2,.161,.20,h-sill-.02,.056,.009);
    for(const y of [sill+.17,1.995,3.72,h-.17]){
      boxC(frame,s*half/2,y,.164,half-.414,.246,.062,.008);
      boxC(bronze,s*half/2,y,.204,half-.095,.075,.034,.004);
      for(const t of [.103,.50,half-.50,half-.103]){
        bronze.push().translate(s*t,y,.219).rotateX(Math.PI/2);
        lathe(bronze,[[.029,0],[.026,.013],[.012,.024]],8,{capTop:true});
        bronze.pop();
      }
    }
    // A suspended bronze ring hooks over the top of its projecting pin.
    const u=s*.346,y=1.45;
    bronze.push().translate(u,y,.137).rotateX(Math.PI/2);
    lathe(bronze,[[.106,0],[.106,.012],[.077,.02],[.033,.023],[.028,.068]],16,{capTop:true});
    bronze.pop();
    bronze.merge(new TorusGeometry(.091,.013,6,24).translate(u,y-.050,.191));
  }
  boxC(trim,0,h+.175,.211,w+.71,.35,.486,.012);
  boxC(trim,0,h+.402,.23,w+.815,.104,.556,.008);
  boxC(trim,0,h+.51,.244,w+1.018,.114,.628,.008);
  for(const b of [trim,boards,frame,bronze])b.pop();
}

export function odeionFinish(p){
  const m=Object.fromEntries(['poros','trim','boards','frame','bronze'].map(k=>[k,new MeshBuilder()]));
  const {W,L,back,thickness,doors}=p,rng=mulberry32(406);
  const front=doors.filter(d=>!d.angle).map(d=>[d.x,d.w]);
  // Return the base course to the back of each anta. The upper fillet
  // wraps all four corners below the projecting stone course.
  const inset=thickness+.12,depth=L-inset;
  for(const s of [-1,1]){
    boxC(m.trim,0,8.335,s*(L/2+.055),W+.29,.13,.18,.009);
    boxC(m.trim,s*(W/2+.055),8.335,0,.18,.13,L-.07,.009);
  }
  for(const [x,z,angle,width,openings] of [
    [0,back,0,W-2*thickness,front],
    [0,-L/2,Math.PI,W,[]],
    [-W/2,-inset/2,-Math.PI/2,depth,[[inset/2,3.2]]],
    [W/2,-inset/2,Math.PI/2,depth,[[-inset/2,3.2]]],
  ]){
    for(const b of [m.poros,m.trim])b.push().translate(x,0,z).rotateY(angle);
    wallFinish(m,width,openings,rng);
    for(const b of [m.poros,m.trim])b.pop();
  }
  for(const door of doors)entry(m,door);
  return m;
}
