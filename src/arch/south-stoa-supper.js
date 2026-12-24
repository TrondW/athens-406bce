// An imagined meal in South Stoa I, room V. The wash, rack and contents
// are movable or painted details. No new room, floor or door is assumed.
import {declareFinish} from '../materials/finish.js';
import {BufferAttribute,Color,DataTexture,LinearFilter,LinearMipmapLinearFilter,MeshBasicMaterial,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder,disk,ellipsoid,lathe,surface,tube} from './geom.js';
import {bowl} from './greek-dining.js';
import {porticoShade,porticoPegs} from './south-stoa-portico.js';
import {sandals} from '../streaming/andron.js';

const tau=2*Math.PI;
const rgb=hex=>new Color(hex).toArray();

// The lower wash turns the corners, with a double line struck on the
// plaster. Leave the stone foundation, open sill and central cement plain.
function dado(m,r,floor){
  const z=(r.south+r.north)/2,d=r.north-r.south,w=r.west-r.east;
  const courses=[[.56,.977,0x994c38],[.977,.997,0x5f3027],[.997,1.014,0xe7bb74],
    [1.014,1.048,0x633124],[1.076,1.09,0x8a4534]];
  for(const [x,v,a,span] of [[r.x,r.south,0,w],[r.east,z,Math.PI/2,d],[r.west,z,-Math.PI/2,d]]){
    m.push().translate(x,floor,v).rotateY(a);
    for(const [lo,hi,tint] of courses){
      const dye=rgb(tint);
      surface(m,(u,t,p)=>{
        p[0]=(u-.5)*(span-.007);
        p[1]=lo+(hi-lo)*t+.002*Math.sin(u*33+.5*x);
        p[2]=.0035;
      },56,hi-lo>.2?5:1,{aux:(u,t)=>{
        const light=.81+.16*Math.sin(17*u+lo+t)+.08*Math.cos(u*84+t*5);
        const corner=1-.29*Math.pow(2*u-1,8);
        return dye.map(c=>c*light*corner);
      }});
    }
    m.pop();
  }
}

// The mantle hangs over two pegs. The gathered middle drops below
// the supports, the free corners splay, and the bands share every fold.
function mantle(m,x,tone=0x446585){
  for(const [a,b,tint] of [[0,.06,0xb36238],[.06,.09,0xeac592],[.09,.14,0x653736],
    [.14,.86,tone],[.86,.91,0x653736],[.91,.94,0xeac592],[.94,1,0xb36238]]){
    const dye=rgb(tint);
    surface(m,(u,v,p)=>{
      const t=a+(b-a)*u,h=t-.5;
      const sag=.137*(1-4*h*h)*(1-.8*v);
      const waves=Math.sin(32*t-2*v)+.51*Math.sin(57*t+3*v);
      p[0]=x+h*(.492+.297*v)+.073*v*v;
      p[1]=.023-sag-v*(.955+.083*h+.012*Math.cos(11*t)+.004*waves);
      p[2]=.128+.033*waves*(.23+v)+.014*v;
    },b-a>.2?32:3,14,{flip:true,aux:(u,v)=>{
      const t=a+(b-a)*u;
      return dye.map(c=>c*(.85+.13*Math.sin(32*t-2*v)+.04*Math.cos(61*t+v)));
    }});
  }
}

function wreath(m,x){
  const rad=.196;
  m.push().translate(x,-.167,.145);
  tube(m,(t,p)=>{
    p[0]=Math.sin(t*tau)*rad;p[1]=Math.cos(t*tau)*rad;p[2]=.008*Math.sin(9*t*tau);
  },.013,48,6,{aux:rgb(0x75502d)});
  for(let i=0;i<72;i++){
    const a=tau*i/72,side=i%2?1:-1;
    const tint=rgb([0x5f6e37,0x858349,0x6d8049,0xa09f68,0x526337][i%5]);
    const size=.074+.016*Math.cos(i*17);
    m.push().translate(rad*Math.sin(a),rad*Math.cos(a),.008*Math.sin(9*a)).rotateZ(-a+.63*side);
    surface(m,(u,v,p)=>{
      const f=Math.sin(Math.PI*u);
      p[0]=u*size;p[1]=.016*(v*2-1)*f;p[2]=.023*u+.006*f*(1-Math.abs(v*2-1));
    },4,2,{aux:tint});
    m.pop();
  }
  m.pop();
}

function rail(m,{boards,clay,slip},r,floor){
  const y=floor+2.055;
  for(const b of [m,boards,clay,slip])b.push().translate(r.x,y,r.south);
  boxC(boards,-.286,0,.032,3.178,.113,.064,.006);
  for(const x of [-1.54,-.92,-.428,.227,.83,1.119]){
    boards.push().translate(x,0,.057).rotateX(Math.PI/2);
    // The cup handles admit a much finer pin than the garment hooks.
    if(x>.8)cylinder(boards,.0075,.0075,0,.103,10,{capTop:true});
    else cylinder(boards,.019,.017,0,.136,9,{capTop:true});
    boards.pop();
  }
  mantle(m,-.674);
  wreath(m,-1.54);
  // Each cup hangs by a handle. The flat base faces the plaster.
  for(const [x,s] of [[.83,.81],[1.119,.71]]){
    for(const b of [clay,slip])b.push().translate(x,-.157*s+.0074,.065)
      .rotateZ(Math.PI/2).rotateX(Math.PI/2);
    bowl({clay,slip},0,0,0,s);
    clay.pop();slip.pop();
  }
  for(const b of [m,boards,clay,slip])b.pop();
}

function supper(m,slip,{s,feet},i,floor){
  for(const b of [m,slip])b.push().translate(s.x,floor+s.height,s.z).rotateY(s.angle);
  // The wine surface reaches the inside profile of the existing cup.
  if(i!==2){
    const depth=[.057,.076,0,.051][i];
    const radius=depth<.054?.039+(depth-.036)*.056/.018:
      depth<.073?.095+(depth-.054)*.020/.019:.115+(depth-.073)*.010/.020;
    m.push().translate(-.127,0,.028).scale(.94);
    disk(m,radius+.0003,depth,24,true,rgb(0x59172a));
    m.pop();
  }
  if(!s.jug){
    // The base is narrower than the plate. Feed its foot into the same
    // contact chart as the jug and cup, in tabletop coordinates.
    const x=.225,z=.089;
    feet.push([x,z,.043]);
    slip.push().translate(x,0,z);
    lathe(slip,[[.043,0],[.044,.009],[.058,.014],[.097,.025],[.099,.031],
      [.096,.034],[.09,.029],[.066,.021]],24,{capTop:true,capBottom:true});
    slip.pop();
    m.push().translate(x,0,z);
    if(i===1){
      for(let j=0;j<12;j++){
        const a=j*2.4,d=Math.sqrt(j/12)*.065;
        m.push().translate(Math.sin(a)*d,.037+.003*(j%2),Math.cos(a)*d).rotateY(a);
        ellipsoid(m,.016,.016,.019,8,4,rgb([0x747136,0x4d392c,0x959746][j%3]));
        m.pop();
      }
    }else{
      ellipsoidLoaf(m);
    }
    m.pop();
  }
  // Seeds and broken crumbs left on the near edge of the board.
  for(let j=0;j<5+i;j++){
    const x=.067+.119*Math.sin(4.9*j+i),z=.15+.026*Math.cos(j*2.73+i);
    if(!s.jug&&x>.107)continue;
    m.push().translate(x,.003,z).rotateY(j*1.2);
    ellipsoid(m,.006,.003,.004,5,3,rgb(j%3?0xba8144:0xebc27e));
    m.pop();
  }
  m.pop();slip.pop();
}

function ellipsoidLoaf(m){
  m.push().translate(0,.054,0);
  ellipsoid(m,.079,.034,.07,18,10,(u,v)=>rgb(0xc58b49)
    .map(c=>c*(.9+.18*Math.sin(tau*4*u)+.25*v)));
  m.pop();
}

// One locally bounded colour batch. The timber, slipped vessels and
// table shadows continue to use the corresponding hall batches.
export function roomSupper(p,setting,tables){
  const m=new MeshBuilder(),r=p.rooms.find(r=>r.number===5);
  dado(m,r,p.floor);
  rail(m,setting,r,p.floor);
  tables.forEach((t,i)=>supper(m,setting.slip,t,i,p.floor));
  return paintedEffects(m,'textile:South Stoa supper');
}

function paintedEffects(m,name){
  const geometry=m.geometry(),aux=geometry.attributes.aux;
  const colors=new BufferAttribute(new Float32Array(aux.count*3),3);
  for(let i=0;i<aux.count;i++)colors.setXYZ(i,aux.getX(i),aux.getY(i),aux.getZ(i));
  geometry.deleteAttribute('aux');
  geometry.setAttribute('color',colors);
  return {geometry,material:declareFinish(new MeshStandardMaterial({
    name,vertexColors:true,roughness:.87,
  }),{kind:'cloth'})};
}

// The ordinary sky integral misses the bright doorway, the principal
// diffuse source in this room. Weight its visibility separately. Offset
// the penumbra away from the opening as each board rises off the ground.
// The shared angular AO chart still resolves the exact leg positions.
export function roomDoorShadow(plan){
  const {floor,borders,couches,tables}=plan;
  const r=plan.rooms.find(r=>r.number===5);
  const width=r.west-r.east,depth=r.north-r.south;
  const n=160,bytes=new Uint8Array(n*n*4);
  for(const board of [...couches,...tables]){
    const couch=couches.includes(board),h=couch?.337:board.height-.044;
    const cross=Math.abs(Math.sin(board.angle))>.5;
    const w=.5*(cross?board.depth:board.width),d=.5*(cross?board.width:board.depth);
    const k=h/(plan.doorH-h),penumbra=.094+.5*k;
    const x=board.x+.20*k*(board.x-r.door);
    const z=board.z+.20*k*(board.z-r.north);
    const left=Math.max(0,Math.floor((x-w-penumbra-r.east)*n/width));
    const top=Math.max(0,Math.floor((z-d-penumbra-r.south)*n/depth));
    const right=Math.min(n,Math.ceil((x+w+penumbra-r.east)*n/width));
    const bottom=Math.min(n,Math.ceil((z+d+penumbra-r.south)*n/depth));
    for(let v=top;v<bottom;v++)for(let u=left;u<right;u++){
      const dx=Math.abs(r.east+(u+.5)*width/n-x)-w;
      const dz=Math.abs(r.south+(v+.5)*depth/n-z)-d;
      const dist=Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz));
      const t=Math.max(0,Math.min(1,.5-.5*dist/penumbra));
      const loss=t*t*(3-2*t)*(couch?.32:.37);
      const j=4*(u+n*v);
      bytes.set([15,12,10,255*loss+(1-loss)*bytes[j+3]],j);
    }
  }
  const shade=new MeshBuilder();
  function panel(x,z,w,d,y){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    shade.quadP([a,y,e],[b,y,e],[b,y,c],[a,y,c]);
  }
  // Match the change in level at the raised border. The lower layer
  // continues through the drainage break without shading any risers.
  panel(r.x,(r.north+r.south)/2,width,depth,floor+.0006);
  for(const b of borders)panel(b.x,b.z,b.width-.018,b.depth-.018,floor+.0506);
  const first=shade.count,aisle=porticoShade(plan,shade,bytes,n);
  const map=new DataTexture(aisle.bytes,aisle.width,n);
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.needsUpdate=true;
  const geometry=shade.geometry(),p=geometry.attributes.position;
  const uv=new BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<first;i++)uv.setXY(i,(p.getX(i)-r.east)/width*n/aisle.width,(p.getZ(i)-r.south)/depth);
  for(let i=first;i<p.count;i++)uv.setXY(i,(aisle.start+aisle.w*(.5+p.getX(i)/(2*aisle.x)))/aisle.width,
    (p.getZ(i)-aisle.edge)/aisle.depth);
  geometry.setAttribute('uv',uv);
  return {geometry,material:new MeshBasicMaterial({
    name:'South Stoa V · doorway shade',map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  })};
}

// The placement of the hooks and the serving utensils is interpretive.
// Reuse the actual room peg, cup and garment dimensions on the outside.
export function porticoService(p,{boards,clay,slip},bronze,stands){
  const m=new MeshBuilder();
  for(const {x,z,height,kind} of porticoPegs(p.rooms)){
    for(const b of [m,boards,clay,slip])b.push().translate(x,p.floor+height,z);
    const cups=kind==='cups',single=kind==='wreath';
    const hooks=cups?[-.286,0,.283]:single?[0]:[-.246,.246];
    boxC(boards,0,0,.026,single?.145:.79,.109,.053,.005);
    for(const u of hooks){
      boards.push().translate(u,0,.044).rotateX(Math.PI/2);
      cylinder(boards,cups?.007:.018,cups?.007:.016,0,cups?.117:.137,9,{capTop:true});
      boards.pop();
    }
    if(cups){
      for(const u of hooks){
        if(u===0&&x>0)continue;
        const s=u===0?.67:.78;
        for(const b of [clay,slip])b.push().translate(u,-.157*s+.007,.065)
          .rotateZ(Math.PI/2).rotateX(Math.PI/2);
        bowl({clay,slip},0,0,0,s);
        clay.pop();slip.pop();
      }
    }else if(single)wreath(m,0);
    else{
      mantle(m,0,kind==='mantle'?0x43637c:0x9f432a);
      const shoes=sandals(.085,-height,.231,kind==='mantle'?-.77:.32);
      for(const g of shoes.sole)m.merge(g,null,rgb(0x5c371f));
      for(const g of shoes.straps)m.merge(g,null,rgb(0x955329));
    }
    for(const b of [m,boards,clay,slip])b.pop();
  }
  for(const {s,feet} of stands)if(!s.angle){
    for(const b of [m,slip,bronze])b.push().translate(s.x,p.floor+s.height,s.z);
    if(s.setting==='mixing'){
      // At 310 mm the inner wall runs from 168 to 188 mm radius.
      m.push().translate(-.184,0,0);
      disk(m,.1855,.31,48,true,rgb(0x591d26));
      m.pop();
      // A bronze ladle rests in the wine with its hook turned over
      // the rim. The bowl is submerged and the handle clears the lip.
      bronze.push().translate(-.184,0,0).rotateY(.96);
      tube(bronze,(u,q)=>{
        const a=Math.max(0,u-.72)/.28*Math.PI;
        q[0]=-.128-.086*Math.min(.72,u)/.72-.022*(1-Math.cos(a));
        q[1]=.286+.143*Math.min(.72,u)/.72+.022*Math.sin(a);
        q[2]=0;
      },u=>.009+.003*u,22,8);
      bronze.push().translate(-.083,.252,0);
      lathe(bronze,[[.018,0],[.038,.009],[.053,.03],[.054,.042],[.048,.042],
        [.047,.032],[.031,.014],[.014,.006]],18,{capTop:true,capBottom:true});
      bronze.pop();bronze.pop();
      m.push().translate(.177,0,.18);
      disk(m,.083,.052,24,true,rgb(0x4f1724));
      m.pop();
    }
    if(s.setting==='cups'){
      for(const i of [0,1,3]){
        m.push().translate((i-2)*.255,0,i%2===0?.136:-.142).scale(.82+.05*i);
        disk(m,.103,.061,22,true,rgb(0x59172a));
        m.pop();
      }
    }else{
      const mixing=s.setting==='mixing',x=mixing?-.571:.046,z=mixing?-.032:.135;
      const lift=mixing?.005:0;
      feet.push([x,z,.04]);
      slip.push().translate(x,lift,z);
      lathe(slip,[[.039,0],[.039,.009],[.076,.016],[.087,.029],[.086,.033],
        [.081,.033],[.069,.021],[.037,.016]],22,{capBottom:true,capTop:true});
      slip.pop();
      m.push().translate(x,lift+.016,z);
      for(let j=0;j<11;j++){
        const a=j*2.4,d=.057*Math.sqrt(j/10);
        m.push().translate(d*Math.cos(a),.014+.005*d/.057,d*Math.sin(a)).rotateY(a);
        ellipsoid(m,.013,.014,.018,8,5,rgb([0x909345,0x6b602b,0x472922,0x989045][j%4]));
        m.pop();
      }
      m.pop();
    }
    for(const b of [m,slip,bronze])b.pop();
  }
  return paintedEffects(m,'textile:South Stoa portico');
}
