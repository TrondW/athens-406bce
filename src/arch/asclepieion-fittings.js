// Furnishing study for the four rooms west of the sanctuary. Positions
// follow the shared plan. The textiles and table settings are conjectural.
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,surface,tube,lathe} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {bowl,couchFrame,diningTable,pebbleFloor,pebbleGeometry,pitcher} from './greek-dining.js';
import {diningContacts,pillowContacts,serviceContacts} from './dining-contacts.js';
import {layPebbles} from './pebble-floor.js';
import {WovenGoods} from './woven-goods.js';
import {westernPebbles,bedDyes,roomWash,roomEffects} from './asclepieion-rooms.js';
export {pebbleFloor};

// Personal effects remain inside the depth of the couch below. A strap,
// sponge and oil flask occur together on fifth-century Attic cups.
// Their use here, the textiles and the form of the rack are conjectural.
function hangingGoods(mb,x,z,yaw,variant){
  const {boards,linen,bronze,slip,clay,blue,red,damp}=mb;
  const pieces=[boards,linen,bronze,slip,clay,blue,red,damp];
  for(const m of pieces)m.push().translate(x,1.879,z).rotateY(yaw);
  if(variant!==0)boxC(boards,0,0,.028,1.236,.114,.063,.007);
  else boxC(boards,.484,0,.023,.119,.126,.056,.009);
  for(const x of variant===0?[.484]:[-.509,.031,.484]){
    boards.push().translate(x,0,.05).rotateX(Math.PI/2);
    lathe(boards,[[.03,0],[.028,.026],[.022,.107],[.03,.114],[.029,.135],[.024,.14]],
      12,{capTop:true});
    boards.pop();
  }
  if(variant!==0){
    // A rolled top bends round the support. Small folds open toward
    // the free end, and two narrow woven bands follow that same curve.
    tube(boards,(u,p)=>{p[0]=-.552+.63*u;p[1]=0;p[2]=.143;},.016,1,10);
    const base=variant===1?linen:blue,edge=variant===1?red:linen;
    const length=variant===1?.842:.694;
    for(const [a,b,m] of [[0,.82,base],[.82,.836,edge],[.836,.872,base],
      [.872,.915,edge],[.915,.936,base],[.936,.944,edge],[.944,1,base]]){
      surface(m,(u,v,out)=>{
        const t=a+v*(b-a),angle=Math.PI*Math.min(1,t/.083);
        const w=Math.max(0,t-.083)/.917;
        const flutes=Math.sin(29*u+Math.sin(w*3+variant)*.53)+.47*Math.cos(42*u+2*w);
        out[0]=-.241+(u-.5)*(.436+.068*w)+.019*Math.sin(3*w);
        out[1]=.02*Math.sin(angle)-w*(length+.048*u+.015*flutes+.018*Math.sin(9*u));
        out[2]=.143-.02*Math.cos(angle)+.016*flutes*(1-Math.exp(-6*w))-.028*w;
      },32,a===0?22:2,{flip:true});
    }
  }
  if(variant!==2){
    const peg=.484;
    for(const s of [-1,1]){
      // Twinned cords pass over the peg and tie to the neck or sponge.
      const end=peg+s*.108,drop=s===1?.343+.058*variant:.438-.053*variant;
      for(const q of [-1,1])tube(damp,(t,out)=>{
        out[0]=peg+(s*.108+q*.021)*t+.026*q*(1-t);
        out[1]=.012-(drop+.012)*t;
        out[2]=.133-.022*t;
      },.004,3,5);
      if(s>0){
        // Dimpled, irregular sponge.
        surface(linen,(u,v,out)=>{
          const phi=Math.PI*v,theta=2*Math.PI*u;
          const r=Math.sin(phi)*(.084+.007*Math.cos(7*theta+phi)+.009*Math.sin(12*theta+21*phi));
          out[0]=end+r*Math.sin(theta);
          out[1]=-drop-.038-.091*Math.cos(phi);
          out[2]=.107+.81*r*Math.cos(theta);
        },26,13,{closedU:true});
      }else{
        clay.push().translate(end,-drop-.115,.11);
        lathe(clay,[[.014,0],[.035,.008],[.056,.035],[.062,.061],[.052,.09],
          [.026,.109],[.019,.114],[.018,.136],[.032,.138],[.031,.15],[.009,.15],[.009,.137]],18,
          {capBottom:true});
        clay.pop();
        slip.push().translate(end,-drop-.115,.11);
        lathe(slip,[[.0605,.052],[.063,.061],[.061,.068]],18);
        lathe(slip,[[.021,.113],[.02,.121]],18);
        slip.pop();
      }
    }
    tube(bronze,(t,out)=>{
      const a=t*Math.PI;out[0]=peg+.027*Math.cos(a);
      out[1]=.027*Math.sin(a);out[2]=.133;
    },.005,9,5);
  }
  for(const m of pieces)m.pop();
}

function offerings(mb,p){
  const {bronze,damp,linen}=mb;
  const a=p.trapeza,pool=p.spring,front=pool.z+pool.depth/2;
  // A small cake in the larger of the two cups, with a pale, scored
  // top. The offering type is attested, the shape is interpretive.
  linen.push().translate(a.x-.214,a.height-p.lift,a.z+.05);
  lathe(linen,[[.038,.04104],[.092,.061],[.113,.083],[.112,.111],[.106,.118]],29,{capBottom:true});
  surface(linen,(u,v,o)=>{
    const angle=u*2*Math.PI,r=.106*v;
    o[0]=r*Math.sin(angle); o[2]=r*Math.cos(angle);
    const score=Math.exp(-Math.min(o[0]**2,o[2]**2)*50000);
    o[1]=.118+(1-v*v)*(.016-.005*score+.0015*Math.cos(11*angle)*v);
  },32,7,{closedU:true,flip:true});
  linen.pop();
  // A small bronze dipper set on the lip. The curved handle returns
  // above the bowl so the centre of mass stays inside its base.
  bronze.push().translate(pool.x+.48,pool.height-p.lift,front-.07).rotateY(-.23);
  lathe(bronze,[[.026,0],[.031,.003],[.046,.012],[.056,.025],[.062,.043],
    [.062,.051],[.059,.052],[.054,.027],[.043,.015],[.025,.006],[.001,.005]],24,
    {capBottom:true,capTop:true});
  tube(bronze,(t,o)=>{
    const a=Math.max(0,t-.715)/.285*Math.PI;
    o[0]=.056+.014*t-.029*(1-Math.cos(a));
    o[1]=.033+.168*Math.min(1,t/.715)+.024*Math.sin(a);
    o[2]=0;
  },t=>.005+.003*Math.exp(-25*t)+.002*Math.pow(t,5),22,8);
  bronze.translate(.012,.2,0);
  ellipsoid(bronze,.012,.009,.008,9,5);bronze.pop();
  // Fresh runs below the coping. The irregular edge stays inside
  // the front slab, with each rivulet continuing across the top lip.
  for(const [dx,width,length] of [[.492,.108,.207],[.586,.036,.127],[.657,.055,.105],[-.33,.081,.148]]){
    surface(damp,(u,v,o)=>{
      const reach=length*(.68+.19*Math.sin(u*12)+.12*Math.sin(u*27));
      o[0]=pool.x+dx+width*(u-.5)*(.65+.35*v)+.007*Math.sin(9*v)*(1-v);
      o[1]=pool.height-p.lift-.005-reach*(1-v);
      o[2]=front+.001;
    },18,5);
    surface(damp,(u,v,o)=>{
      o[0]=pool.x+dx+width*(u-.5);
      o[1]=pool.height-p.lift+.001;
      o[2]=front-.006-.126*v;
    },2,1);
  }
}

// Keep the rippled edge below the coping. A shallow meniscus catches
// light even when the animated normal map is unavailable offline.
export function drawWater(spring){
  const width=spring.width-.278,depth=spring.depth-.278;
  const geometry=new T.PlaneGeometry(width,depth,72,30);
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=-pos.getY(i),r=Math.hypot(x-.72,z-.21);
    const edge=Math.min(width/2-Math.abs(x),depth/2-Math.abs(z));
    const h=.0023*Math.exp(-r)*Math.cos(39*r)+.0015*Math.sin(19*x-11*z)
      +.0011*Math.cos(37*z-5*x)+.0045*Math.exp(-100*edge);
    pos.setZ(i,h);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function precinctFittings(g,p,materials){
  const mb=Object.fromEntries(Object.keys(materials).map(key=>[key,new MeshBuilder()]));
  const {bronze,pavement,damp}=mb;
  const goods=new WovenGoods();Object.defineProperty(mb,'goods',{value:goods});
  const beds=p.couches.map((f,i)=>{
    const first=mb.linen.count;
    const pillow=couchFrame(mb,f,i),after=mb.linen.count;
    if(pillow)pillow.after=after;
    return {first,after,pillow};
  });
  g.add(goods.mesh('Asclepieion:shrine:covers'));
  const tables=p.tables.map((t,i)=>diningTable(mb,t,i%2===0));
  const {soles,support}=roomEffects(mb,p,tables);
  const plaster=g.getObjectByName('Asclepieion:plaster');
  if(plaster)roomWash(plaster,p,support);
  const back=p.rooms[0].z-p.span/2;
  hangingGoods(mb,p.rooms[1].x+.15,back,0,1);
  hangingGoods(mb,p.rooms[1].x-p.span/2,p.rooms[1].z+.06,Math.PI/2,0);
  hangingGoods(mb,p.rooms[2].x-1.54,back,0,2);
  hangingGoods(mb,p.rooms[0].x+p.span/2,p.rooms[0].z,-Math.PI/2,0);
  for(const {door} of p.rooms)for(const side of [-1,1]){
    // Flush bronze fixings set into the timber jamb and the two rail ends.
    for(const y of [.42,1.94]){
      for(const [x,z] of [[door+side*p.doorW/2,p.division+.268],
        [door+side*(p.doorW/2+.112),p.division-.35],
        [door+side*(p.doorW/2+.708),p.division-.35]]){
        bronze.push().translate(x,y,z);
        ellipsoid(bronze,.019,.019,.009,8,5);
        bronze.pop();
      }
    }
  }
  const a=p.trapeza;
  const base=-p.lift;
  for(const sign of [-1,1]){
    boxC(pavement,a.x+.403*sign,base+.01,a.z,.245,.154,.564,.009);
    boxC(pavement,a.x+.403*sign,base+.403,a.z,.134,.632,.48,.006);
  }
  boxC(pavement,a.x,base+.7695,a.z,a.width,.101,a.depth,.009);
  bowl(mb,a.x-.214,base+a.height,a.z+.05,1.14);
  bowl(mb,a.x+.237,base+a.height,a.z-.01,.87);
  offerings(mb,p);
  // A stone for setting down a jug beside the reconstructed draw basin.
  const s=p.stand;
  boxC(pavement,s.x,base+s.height-.1175,s.z,s.width,.235,s.depth,.012);
  pitcher(mb,s.x,base+s.height,s.z);
  // The wet margin climbs a few centimetres above the water. Keep the
  // stain against the inner stone surfaces, under the top arrises.
  const pool=p.spring,level=base+pool.height-.083;
  const w=pool.width-.28,d=pool.depth-.28;
  for(let i=0;i<4;i++){
    const breadth=i%2?d:w,reach=(i%2?w:d)/2;
    damp.push().translate(pool.x,level,pool.z).rotateY(i*Math.PI/2);
    surface(damp,(u,v,out)=>{
      const x=(u-.5)*breadth;
      const edge=.026+.005*Math.cos(x*31+i)+.003*Math.sin(x*78);
      out[0]=x;
      out[1]=-.025+v*(edge+.025);
      out[2]=-reach+.002;
    },i%2?27:63,1);
    damp.pop();
  }
  for(const [name,builder] of Object.entries(mb)){
    const geo=builder.geometry();
    ensureStoneUV(geo);
    const mesh=new T.Mesh(geo,materials[name]);
    if(name==='linen'){
      pillowContacts(mesh,beds.map(b=>b.pillow).filter(Boolean));
      bedDyes(mesh,beds);
    }
    if(name==='boards')serviceContacts(mesh,tables,0);
    // Preserve the shrine prefix through spatial batching so the street
    // walk sampler excludes furniture, including the tops of the klinai.
    mesh.name='Asclepieion:shrine:'+name;
    mesh.userData.noMerge=true;
    mesh.castShadow=mesh.receiveShadow=true;
    g.add(mesh);
  }
  // Each pebble spans about 3 cm. Preserve the shared relief in UV0,
  // with each room’s colour and contacts on a matching UV1 chart.
  const floor=new MeshBuilder();
  for(const r of p.rooms)boxC(floor,r.x,-.0125,r.z,p.span,.025,p.span);
  const mesh=new T.Mesh(pebbleGeometry(floor),pebbleFloor());
  diningContacts([mesh],p);
  westernPebbles(mesh,p,soles);
  mesh.name='Asclepieion:pebble';
  mesh.receiveShadow=true;
  mesh.userData.walkable=mesh.userData.noMerge=true;
  g.add(mesh);
  // A picture floor in the middle of each room, between the couches: the
  // god's snake, his hounds, the cock he is owed, a star. OUR CONJECTURE in
  // the manner of Corinth; only the plain pebble bed below is attested.
  // The bed itself comes in single stones too as soon as one is near.
  p.rooms.forEach((r,i)=>g.add(layPebbles({indoor:1,file:'court',tile:true,width:p.span-.02,depth:p.span-.02,name:`Asclepieion:room${i+1}-pebble-bed`,x:r.x,y:.003,z:r.z,under:mesh}),layPebbles({indoor:1,file:['asklepios-snake','asklepios-hounds','asklepios-cock','asklepios-star'][i%4],
    name:`Asclepieion:room${i+1}-pebble-mosaic`,x:r.x,y:.006,z:r.z+.12,under:mesh})));
}
