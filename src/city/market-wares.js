// Small market counters. Work locally from the top of a board or basket,
// then apply the very same pose and scale used by the timber frame.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';

export const harvest={olive:0x5c6e32,pomegranate:0xb64a30,bread:0xc99c52,fig:0x623f58};
const tau=2*Math.PI;

// Recompute the deformed profile while preserving the shared lighting on
// both sides of the lathe's UV seam.
function finishLathe(g,count){
  g.computeVertexNormals();
  const n=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<count;i++){
    const j=n.count-count+i;
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
    n.setXYZ(j,a.x,a.y,a.z);
  }
}

// Wool flattened by the next bolt in the stack. The stepped end grain
// follows the wrapped cloth, with two narrow ties drawn into the pile.
export function foldedBolt(length,height,width){
  const end=[[0,.92,.3],[.14,.94,.43],[.16,1,.84],[.31,1,.98],[.35,.966,.55],
    [.4,1,.84],[.56,1,.98],[.61,.973,.64],[.66,1,.9],[.88,.993,1],[.97,.954,1.04],
    [1,.88,1],[1,.66,.97],[.96,.635,.72],[.99,.622,1.29],[.99,.58,1.25],
    [.96,.57,.73],[1,.55,.95],[1,.23,1.02]];
  const profile=[...end.map(([r,u,l])=>[r,-u,l]),...end.slice().reverse()];
  const g=new T.LatheGeometry(profile.map(([r,u])=>new T.Vector2(r,u)),24);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const [r,u,light]=profile[i%profile.length];
    const angle=tau*Math.floor(i/profile.length)/24;
    const round=v=>Math.sign(v)*Math.abs(v)**.56;
    p.setXYZ(i,-length*.5*u,height*.5*r*round(Math.sin(angle)),width*.5*r*round(Math.cos(angle)));
    const tint=light*(.965+.035*Math.cos(3*angle+u));
    colors.push(tint,tint,tint);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  finishLathe(g,profile.length);
  return g;
}

// Flared woven kalathos for the produce stands. The rows swell alternately
// across the upright stakes, between a bound foot and a rolled double rim.
export function produceBasket(){
  const profile=[[0,0,.42],[.185,0,.65],[.196,.007,.98],[.198,.018,1.14],[.195,.024,.72]];
  for(let i=0;i<10;i++){
    const y=.024+.047*i,r=.19+.25*y;
    profile.push([r+.013,y+.019,1.21],[r+.0115,y+.044,.74]);
  }
  profile.push([.324,.496,.80],[.33,.511,1.17],[.326,.523,.78],[.33,.541,1.19],
    [.324,.555,1.08],[.309,.56,1.21],[.279,.548,.81],[.257,.495,.56],
    [.237,.43,.51],[.177,.14,.38],[0,.14,.34]);
  const n=32,g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n);
  const p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const j=i%profile.length,k=Math.floor(i/profile.length);
    const weave=j>=4&&j<=24?Math.cos((Math.floor(j/2)+k)*Math.PI):0;
    const bend=Math.cos(tau*k/n*3+.14*j);
    const light=profile[j][2]*(1+.107*weave+.074*bend);
    colors.push(light*1.25,light*1.39,light*1.28);
    const scale=1+.012*weave+.006*bend;
    p.setXYZ(i,p.getX(i)*scale,p.getY(i)*(1+.006*bend),p.getZ(i)*scale);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  finishLathe(g,profile.length);
  return g;
}

// Fill the basket to the shoulder, then nest the exposed crop in decreasing
// courses. Vary the flattening, bloom and colour of each individual piece.
export function basketFill(kind,{compact=false}={}){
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
  // Many stalls share the same crop in a single instanced draw.
  const small=kind==='olive'||compact;
  const bulb=new T.SphereGeometry(1,small?6:10,small?4:7);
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

// A pinned beam with each shallow pan hung from three points on its lip.
// Model in the plane of the beam before turning the whole instrument.
export function marketBalance(){
  const parts=[];
  function turned(profile,x,y,n=16){
    parts.push(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n).translate(x,y,0));
  }
  function rod(a,b,r,n=6){
    const d=b.clone().sub(a);
    const wire=new T.CylinderGeometry(r,r,d.length(),n,1,true);
    wire.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
    parts.push(wire.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2));
  }
  turned([[0,0],[.115,0],[.122,.009],[.111,.026],[.072,.032],[.051,.044],[.032,.078],
    [.020,.086],[.014,.39],[.023,.395],[.017,.423],[.005,.43],[0,.43]],0,0);
  const axis=.408,angle=.055,half=.235;
  parts.push(new T.BoxGeometry(half*2,.022,.014).rotateZ(angle).translate(0,axis,0),
    new T.CylinderGeometry(.012,.012,.067,10).rotateX(Math.PI/2).translate(0,axis,0));
  for(const side of [-1,1]){
    const x=side*half*Math.cos(angle),y=axis+side*half*Math.sin(angle);
    const pin=new T.Vector3(x,y,0);
    parts.push(new T.SphereGeometry(.014,8,5).translate(x,y,0));
    turned([[0,-.036],[.029,-.036],[.064,-.026],[.087,-.007],[.093,.001],
      [.091,.004],[.084,-.003],[.06,-.022],[.028,-.031],[0,-.031]],x,y-.179);
    for(let i=0;i<3;i++){
      const a=i*tau/3;
      rod(pin,new T.Vector3(x+Math.sin(a)*.09,y-.179,Math.cos(a)*.09),.0026);
    }
  }
  return mergeGeometries(parts).rotateY(.22).translate(1.010,.98,.55);
}

// Low round loaves with a flat baked base, a scored crown and darker crust
// at the heel. Keep distinct footprints on the board between jug and fruit.
export function marketBread(){
  const parts=[];
  for(const [x,z,r,phase] of [[-1.25,.34,.166,.35],[-.878,.39,.169,1.17],[-1.098,.69,.158,2.1]]){
    const profile=[[0,0],[.68,0],[.91,.012],[1,.038],[.96,.062],[.79,.09],[.55,.106],[.26,.113],[0,.116]];
    const loaf=new T.LatheGeometry(profile.map(([u,y])=>new T.Vector2(u*r,y)),32);
    const p=loaf.attributes.position,colors=[];
    for(let i=0;i<p.count;i++){
      const u=p.getX(i)/r,v=p.getZ(i)/r,h=p.getY(i);
      const slash=Math.exp(-48*u*u)*Math.max(0,1-v*v)*Math.max(0,(h-.052)/.064);
      const puff=1+.031*Math.sin(v*7+phase)*Math.cos(u*5+phase);
      p.setXYZ(i,p.getX(i)*puff,h*puff-.013*slash,p.getZ(i)*puff);
      const shade=(.54+4.6*h+.5*slash)*(1+.09*Math.sin(phase+u*11)*Math.cos(v*14));
      colors.push(shade,shade*(.74+.26*shade),shade*(.70+.32*shade));
    }
    loaf.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    finishLathe(loaf,profile.length);
    parts.push(loaf.rotateY(phase).translate(x,.98,z));
  }
  return mergeGeometries(parts);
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
