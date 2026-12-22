// Small market counters. Work locally from the top of a board or basket,
// then apply the very same pose and scale used by the timber frame.
import * as T from 'three/webgpu';
import {species} from '../plants/species.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {mulberry32} from '../core/rng.js';

export const harvest={olive:species.olive.cured,pomegranate:species.pomegranate.basket,bread:0xc99c52,fig:species.fig.fruit};
// Fixed seeds, so a new colour does not rearrange the fruit.
const seeds={olive:0x5c6e32,pomegranate:0xb64a30,bread:0xc99c52,fig:0x623f58};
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

// One repeatable packing per crop. The same centres, angles and colours
// serve both detail levels. None of these draws advance a stall's generator.
// The base and highest point are the extents of the old fills in metres.
const fruitLots={
  olive:{count:240,r:.014,limit:.222,top:.610994756},
  fig:{count:54,r:.0292,limit:.211,top:.664499700},
  pomegranate:{count:20,r:.0442,limit:.193,top:.695588887},
};

function fruitLot(kind){
  const lot=fruitLots[kind],{count,r,limit,top}=lot;
  if(lot.items)return lot;
  const rnd=mulberry32(seeds[kind]),turn=tau*rnd(),items=[];
  for(let i=0;i<count;i++){
    // Golden angle spacing starts with an even disk and leaves no rows.
    const a=turn+2.39996323*i,d=limit*Math.sqrt((i+.35)/count);
    const radius=r*(.883+.211*rnd());
    items.push({
      x:d*Math.sin(a)+r*(rnd()-.5),z:d*Math.cos(a)+r*(rnd()-.5),radius,
      yaw:tau*rnd(),roll:tau*rnd(),lean:kind==='olive'?.58+1.88*rnd():.09+1.92*rnd()**1.25,
      pigment:rnd(),light:.84+.36*rnd(),lift:.16*(rnd()-.5),
    });
  }
  // Ease the neighbours apart on the curved heap. The small overlap at
  // each contact keeps the simplified outlines from opening into cracks.
  const rise=(top-.525-r)/(limit*limit);
  for(let pass=0;pass<5;pass++){
    for(let i=0;i<count;i++){
      const a=items[i];
      for(let j=i+1;j<count;j++){
        const b=items[j],dx=a.x-b.x,dz=a.z-b.z,reach=(a.radius+b.radius)*.977;
        if(Math.abs(dx)>reach||Math.abs(dz)>reach)continue;
        const dy=(b.x*b.x+b.z*b.z-a.x*a.x-a.z*a.z)*rise;
        const d2=dx*dx+dz*dz+dy*dy;
        if(d2>=reach*reach||d2===0)continue;
        const f=.48*(reach/Math.sqrt(d2)-1);
        a.x+=dx*f;a.z+=dz*f;b.x-=dx*f;b.z-=dz*f;
      }
      const scale=Math.min(1,limit/Math.hypot(a.x,a.z));
      a.x*=scale;a.z*=scale;
    }
  }
  lot.items=items;
  return lot;
}

// Dimensions and mixes are conjectural. The figures are sections from
// basal scar to stalk (or calyx), in units of the fruit's equatorial radius.
const fruitSections={
  olive:[
    [[-.76,.771],[0,1.029],[.72,.79]],
    [[-.67,.881],[.59,.915]],
  ],
  fig:[
    [[-.89,.15],[-.748,.67],[-.34,1.01],[.13,.94],[.62,.615],[.797,.32],[1.032,.107]],
    [[-.665,.862],[-.078,1.046],[.661,.545]],
  ],
  pomegranate:[
    [[-.493,.853],[.234,1.01],[.69,.744],[.905,.169],[1.027,.144]],
    [[-.46,.893],[.385,1.035],[.911,.218]],
  ],
};

function fruitHeap(kind,compact){
  const olive=kind==='olive',fig=kind==='fig',pome=kind==='pomegranate';
  const {r,limit,top,items}=fruitLot(kind);
  const tones=species[kind],palette=olive?tones.brined:fig?tones.skins:tones.harvest;
  const sides=compact?5:(olive?6:fig?8:10);
  const p=[],rgb=[],uv=[],indices=[],tint=new T.Color(),skin=new T.Color(),accent=new T.Color();
  // Materials and instance colours multiply these linear vertex colours.
  const base=new T.Color(harvest[kind]),neck=fig?new T.Color(tones.neck):null;
  const point=(x,y,z,c,light=1)=>{
    const id=p.length/3;
    p.push(x,y,z);
    rgb.push(c.r*light/base.r,c.g*light/base.g,c.b*light/base.b);
    uv.push(.5+x*2,.5+z*2);
    return id;
  };
  function join(a,b,n){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      indices.push(a+i,a+j,b+i,a+j,b+j,b+i);
    }
  }
  function cap(ring,centre,n,up){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(up)indices.push(ring+i,ring+j,centre);
      else indices.push(ring+j,ring+i,centre);
    }
  }
  const floor=.4465,edge=.52+r*.33,depth=(olive?.39:.54)*r;
  const level=(x,z)=>edge+(top-edge-r*1.07)*(1-(x*x+z*z)/(limit*limit))+.020*x-.013*z;
  // The dark lower layer reaches into the underside of every visible
  // fruit. Keep it down in the gaps and below the woven rim at the edge.
  // Anchor the fill just inside the weave in both high vessels.
  const courses=[.229,.2545,limit,limit*.72,limit*.37];
  const n=compact&&pome?12:16;
  const bottom=point(0,floor,0,base,.16);
  for(const [row,d] of courses.entries()){
    const first=p.length/3;
    for(let i=0;i<n;i++){
      const a=tau*i/n,x=d*Math.sin(a),z=d*Math.cos(a);
      const y=row===0?floor:row===1?.482:level(x,z)-depth;
      point(x,y,z,base,.037+.025*Math.sin(i*3.71+row));
    }
    if(row)join(first-n,first,n);
    else cap(first,bottom,n,false);
  }
  cap(p.length/3-n,point(0,level(0,0)-depth,0,base,.126),n,true);

  // Second layer. Only the shaded shoulders of these pieces can be
  // seen around the rim and through the larger gaps in the top layer.
  const under=mulberry32(seeds[kind]),outer=olive?56:fig?23:14,inner=olive?0:5;
  const m=compact&&pome?4:5;
  for(let i=0;i<outer+inner;i++){
    // Pick a gap under this part of the rim. Lower the piece if
    // a piece above occupies the same space.
    const rim=i<outer,width=r*(.91+.095*under());
    let x,z,y,best=-1;
    for(let k=0;k<4;k++){
      const a=tau*(i+(rim?.49:.31)*under())/(rim?outer:inner);
      const d=rim?.249-width-.26*r*under():limit*(.475+.26*under());
      const u=d*Math.sin(a),v=d*Math.cos(a);
      let gap=1;
      for(const b of items){
        const dx=u-b.x,dz=v-b.z;
        gap=Math.min(gap,(dx*dx+dz*dz)/(b.radius*b.radius));
      }
      if(gap>best){
        x=u;z=v;best=gap;
        y=level(Math.min(limit,d),0)-((rim?.478:.58)+.79*(1-gap))*r;
      }
    }
    skin.setHex(palette[Math.floor(under()*palette.length)]);
    const start=p.length/3,roll=under()*tau;
    for(let u=0;u<2;u++){
      for(let j=0;j<m;j++){
        const b=tau*j/m+roll,off=width*(u?.902:1);
        const h=u?.446:olive?-1.52:-.85;
        point(x+off*Math.sin(b),Math.max(floor+.003,y+r*h),z+off*Math.cos(b),skin,u?.52:.135);
      }
    }
    join(start,start+m,m);
    cap(p.length/3-m,point(x,y+r*.862,z,skin,.645),m,true);
  }
  for(const [id,item] of items.entries()){
    // The smallest fruit at the rim can use its short cross-section even up close.
    const short=compact||(olive&&id>=.78*items.length);
    const path=fruitSections[kind][short?1:0];
    const {x,z,radius,yaw,lean,roll,pigment,lift}=item;
    const s=Math.sin(yaw),c=Math.cos(yaw),sl=Math.sin(lean),cl=Math.cos(lean);
    const y=level(x,z)+r*lift;
    const tone=Math.floor(pigment*palette.length);
    skin.setHex(palette[tone]);
    if(pome)accent.setHex(tones.unripe[tone%tones.unripe.length]);
    if(fig)accent.setHex(tone>=6?tones.neck:tones.wax);
    const local=(h,width,a,colour,light)=>{
      const u=width*Math.sin(a)+(fig?.124*Math.max(0,h)**2:0);
      const v=width*Math.cos(a),dy=cl*h-sl*v,w=sl*h+cl*v;
      return point(x+radius*(c*u+s*w),y+radius*dy,z+radius*(-s*u+c*w),colour,
        item.light*light*(.78+.27*dy));
    };
    const foot=local(olive?-1.21:fig?-.84:-.993,0,0,fig?tint.setHex(tones.eye):skin,.66);
    let ring;
    for(const [k,[h,width]] of path.entries()){
      ring=p.length/3;
      for(let j=0;j<sides;j++){
        const a=tau*j/sides+roll;
        const fleck=Math.sin(7*a+h+roll),sun=.5+.5*Math.cos(a-yaw);
        tint.copy(skin);
        if(fig){
          tint.lerp(accent,.063+.179*sun+.062*fleck);
          if(h>.59)tint.lerp(neck,.088+.56*(h-.59));
          if(h>1)tint.setHex(tones.stem);
          if(h<-.82)tint.setHex(tones.eye);
        }else if(pome){
          tint.lerp(accent,.044+.305*sun*sun);
          if(h>.85)tint.setHex(h>1?tones.crown:tones.calyx);
        }
        if(pome&&!compact&&k===path.length-1&&j%2===1){
          local(1.291+.072*Math.sin(a*4+roll),.315,a,tint.setHex(tones.calyx),.93);
          continue;
        }
        const rib=fig?.048*Math.cos(5*a+roll):.021*fleck;
        local(h,width*(1+rib),a,tint,.94+.093*fleck+.074*sun);
      }
      if(k)join(ring-sides,ring,sides);
      else cap(ring,foot,sides,false);
    }
    const end=tint.setHex(olive?tones.scar:fig?tones.stem:tones.crown);
    const centre=local(olive?1.18:fig?1.105:(compact?.921:.94),0,0,end,pome?.28:.98);
    // Each dry sepal has both a sunlit outer face and a return into
    // the dark cup. On the five-sided version insert the missing tips.
    if(compact&&pome){
      for(let j=0;j<sides;j++){
        const a=roll+tau*(j+.5)/sides,left=ring+j,right=ring+(j+1)%sides;
        const tip=local(1.248+.045*Math.sin(a*4+roll),.271,a,tint.setHex(tones.calyx),.93);
        indices.push(left,right,tip,left,tip,centre,tip,right,centre);
      }
    }else cap(ring,centre,sides,true);
  }
  let highest=floor;
  for(let i=1;i<p.length;i+=3)highest=Math.max(highest,p[i]);
  for(let i=1;i<p.length;i+=3)p[i]=floor+(p[i]-floor)*(top-floor)/(highest-floor);
  const g=new T.BufferGeometry();
  for(const [name,array,n] of [['position',p,3],['color',rgb,3],['uv',uv,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function basketFill(kind,{compact=false}={}){
  if(kind!=='bread')return fruitHeap(kind,compact);
  const rnd=mulberry32(seeds[kind]);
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
  // The bread lot retains its shallow, flattened profiles.
  const bulb=new T.SphereGeometry(1,compact?6:10,compact?4:7);
  const rim=new T.CylinderGeometry(.25,.229,.073,20);
  piece(rim,.55,(x,y,z)=>({x,y:y+.483,z}));
  function fruit(x,y,z,r){
    const angle=tau*rnd(),s=Math.sin(angle),c=Math.cos(angle);
    const wide=r*(.94+.105*rnd());
    rnd(); // retain the former height draw before drawing the bread tint
    const shade=.75+rnd()*.55;
    piece(bulb,shade,(u,v,w)=>{
      const dx=wide*u,dz=r*w,dy=.028*v*(1+.12*u*w);
      return {x:x+c*dx+s*dz,y:y+dy,z:z-s*dx+c*dz};
    });
  }
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    fruit(Math.sin(a)*.129,.541,Math.cos(a)*.129,.11);
  }
  fruit(.011,.587,-.019,.122);
  const g=new T.BufferGeometry();
  for(const [name,array,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]])
    g.setAttribute(name,new T.Float32BufferAttribute(array,n));
  g.setIndex(indices);
  g.computeVertexNormals();
  bulb.dispose();rim.dispose();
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
