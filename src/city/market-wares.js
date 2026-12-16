// Small market counters. Work locally from the top of a board or basket,
// then apply the very same pose and scale used by the timber frame.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';

export const harvest={olive:0x5c6e32,pomegranate:0xb64a30,bread:0xc99c52,fig:0x623f58};
const tau=2*Math.PI;

// Fill the basket to the shoulder, then nest the exposed crop in decreasing
// courses. Vary the flattening, bloom and colour of each individual piece.
export function basketFill(kind){
  const rnd=mulberry32(harvest[kind]);
  const colors=[],positions=[],uv=[],indices=[];
  const tint=new T.Color();
  function piece(geometry,shade,place){
    const p=geometry.attributes.position,n=positions.length/3;
    for(let i=0;i<p.count;i++){
      const {x,y,z}=place(p.getX(i),p.getY(i),p.getZ(i));
      positions.push(x,y,z);
      const light=shade*(.88+.16*p.getY(i));
      tint.set(0xffffff).multiplyScalar(light);
      colors.push(tint.r,tint.g*(.93+.1*y),tint.b*.89);
      uv.push(geometry.attributes.uv.getX(i),geometry.attributes.uv.getY(i));
    }
    for(const i of geometry.index.array)indices.push(n+i);
  }
  const bulb=new T.SphereGeometry(1,kind==='olive'?6:10,kind==='olive'?4:7);
  const rim=new T.CylinderGeometry(.25,.229,.073,20);
  piece(rim,.55,(x,y,z)=>({x,y:y+.483,z}));
  const crown=new T.CylinderGeometry(.010,.005,.016,5,1,true);
  function fruit(x,y,z,r){
    const angle=tau*rnd(),s=Math.sin(angle),c=Math.cos(angle);
    const wide=r*(.94+.105*rnd()),tall=r*(.92+.1*rnd());
    const shade=.75+rnd()*.55;
    piece(bulb,shade,(u,v,w)=>{
      const taper=kind==='fig'?1-.32*v:1;
      const dx=wide*u*taper*(kind==='olive'?1.25:1);
      const dz=r*w*taper;
      const dy=kind==='bread'?.028*v*(1+.12*u*w):tall*v;
      return {x:x+c*dx+s*dz,y:y+dy,z:z-s*dx+c*dz};
    });
    if(kind==='pomegranate')piece(crown,shade*.72,(a,b,c)=>({x:x+a,y:y+tall+b,z:z+c}));
  }
  if(kind==='bread'){
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      fruit(Math.sin(a)*.129,.541,Math.cos(a)*.129,.11);
    }
    fruit(.011,.587,-.019,.122);
  }else{
    const r=kind==='olive'?.014:kind==='fig'?.029:.044;
    const radius=.239-r;
    const rise=kind==='olive'?.075:.109;
    // This buried section supports the fruit beneath the visible layer.
    const shaped=new T.SphereGeometry(1,14,6,0,tau,0,Math.PI/2);
    piece(shaped,.45,(x,y,z)=>({x:radius*x,y:.508+rise*y*y,z:radius*z}));
    shaped.dispose();
    const rows=Math.max(1,Math.round(radius/(1.85*r)));
    for(let row=0;row<rows;row++){
      const d=radius*(1-row/rows);
      const n=Math.max(1,Math.floor(tau*d/(2.03*r)));
      for(let i=0;i<n;i++){
        const a=tau*(i+.49*row+.07*rnd())/n;
        const y=.516+.42*r+rise*(1-(d/radius)**2)+r*.09*rnd();
        fruit(d*Math.sin(a),y,d*Math.cos(a),r);
      }
    }
    // Close the narrow central gap left by the last concentric row.
    fruit(.002,.516+.42*r+rise,-.004,r);
  }
  const g=new T.BufferGeometry();
  for(const [name,array,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  g.setIndex(indices);
  g.computeVertexNormals();
  bulb.dispose();rim.dispose();crown.dispose();
  return g;
}

// A fifth-century Attic oil lamp, after Met 244722 (23 x 90 x 110 mm).
// The open wick nozzle projects from the wall of the wheel-thrown body.
export function marketLamp(){
  const profile=[[.001,.002],[.020,.002],[.021,0],[.026,0],[.029,.004],
    [.043,.010],[.045,.017],[.044,.020],[.038,.023],[.024,.023],
    [.022,.020],[.024,.017],[.037,.015],[.035,.010],[.021,.006],[.001,.006]];
  const body=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20);
  const parts=[body,new T.CylinderGeometry(.0012,.0012,.004,12).translate(0,.004,0)];
  const spout=[[.011,.005],[.014,.011],[.014,.019],[.011,.021],[.006,.021],
    [.005,.018],[.006,.010],[.009,.006],[.011,.005]];
  parts.push(new T.LatheGeometry(spout.map(p=>new T.Vector2(...p)),14)
    .scale(1,1,1.5).translate(0,0,.044));
  const g=mergeGeometries(parts);
  const p=g.attributes.position,tint=new T.Color(),colors=[];
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i);
    const dark=Math.hypot(p.getX(i),z)<.034&&y<.017;
    tint.set(z>.05||dark?0x492c1d:y>.02?0xcb7f4e:0xa55f39);
    colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}

export function onCounter({x,z,ry,sc},ground,u,v,angle,scale){
  return {
    x:x+sc*(Math.cos(ry)*u+Math.sin(ry)*v),
    z:z+sc*(-Math.sin(ry)*u+Math.cos(ry)*v),
    y:ground(x,z)+sc*.91,
    ry:ry+angle,
    sc:sc*scale,
  };
}
