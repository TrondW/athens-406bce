// Geometry for South Stoa I. All supports and clearances are temple-local
// metres on the shared stoa platform. The portico opens toward +Z.
import {texture,uv} from 'three/tsl';
import {Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,boxC,disk,ellipsoid,lathe,surface} from './geom.js';
import {doricCapital} from './orders.js';
import {stoaInterior} from './agora-stoa.js';
import {ensureStoneUV} from './temple-distance.js';
import {couchFrame,diningTable,pavingBlock,pebbleGeometry,pebbleFloor} from './greek-dining.js';
import {roomSupper,roomDoorShadow,porticoService} from './south-stoa-supper.js';
import {servingStand,tablePottery} from './south-stoa-service.js';
import {pillowContacts,serviceContacts,diningContacts,southStoaPorticoContacts,southStoaWallContacts} from './dining-contacts.js';
import {makeMosaicInlayMesh} from './pebble-mosaic.js';

// A separate stylobate block under each outer shaft. Alternate the
// joints below it and carry the five courses down to the coping.
export function southStoaPlatform(plan,stone){
  const {W,D,columns,inner,floor,rooms}=plan;
  const b=new MeshBuilder(),pitch=columns[1][0]-columns[0][0];
  for(let level=0;level<5;level++){
    const w=W+level*.68,d=D+level*.68,y=.30-.19*(level+.5);
    const depth=level===0?1.04:.63;
    boxC(b,0,y,-depth/2,w,.19,d-depth);
    const offset=level%2===0?0:.5;
    let start=-w/2;
    for(let i=-24;i<=25;i++){
      const end=Math.min(w/2,(i+offset+.5)*pitch);
      if(end<=start)continue;
      const x=(start+end)/2,z=(d-depth)/2;
      boxC(b,x,y-.026,z-.011,end-start,.138,depth-.022);
      pavingBlock(b,x,y+.095,z,end-start,.052,depth);
      start=end;
    }
  }
  const start=rooms[0].north+.41,end=D/2-1.04;
  const edge=i=>i<=4?start+i*(inner.z-.48-start)/4:inner.z+.48+(i-5)*(end-inner.z-.48)/4;
  // The internal paving is 25 mm above the stylobate. Align one course
  // with the Ionic bases and let the adjoining joints break bond.
  for(let row=0;row<9;row++){
    const depth=edge(row+1)-edge(row);
    const offset=row%2===0 ? 0 : .5,half=(W-1)/2;
    let left=-half;
    for(let i=-24;i<=25;i++){
      const right=Math.min(half,(i+offset+.5)*pitch);
      if(right<=left)continue;
      pavingBlock(b,(left+right)/2,floor,edge(row)+depth/2,
        right-left,floor-.30,depth);
      left=right;
    }
  }
  const g=b.geometry();
  ensureStoneUV(g);
  const platform=new Mesh(g,stone);
  platform.name='monument:stepped-crepidoma';
  platform.castShadow=platform.receiveShadow=true;
  platform.userData.walkable=true;
  platform.userData.noMerge=true;
  southStoaPorticoContacts(platform,plan);
  return platform;
}

function plainDoric({height,diameter}){
  const shaft=new MeshBuilder(),r=diameter/2,neck=height-.458*diameter;
  // Smooth lower drums. A slight entasis carries to the annulets.
  lathe(shaft,[[r-.005,0],[r,.007],[.997*r,.13],[r*.946,height*.32],
    [r*.885,height*.60],[r*.804,neck-.09],[r*.80,neck-.082],
    [r*.79,neck-.076],[r*.80,neck-.069],[r*.79,neck]],32);
  doricCapital(shaft,diameter,.79*r,neck,{detail:.32});
  return shaft.geometry();
}

function hearthFloor(mb,r,h,floor){
  const {clay,ash,pottery}=mb;
  for(const b of [clay,ash,pottery])b.push().translate(h.x,floor,h.z);
  // A pierced floor lets the jar shoulder turn into a shallow bed of
  // ash. The older terrace slab lies 25 mm below this floor.
  surface(clay,(u,v,o)=>{
    const x=Math.sin(u*2*Math.PI),z=Math.cos(u*2*Math.PI);
    const k=(1-v)/(2*Math.max(Math.abs(x),Math.abs(z)));
    o[0]=(k*(r.west-r.east)+v*h.radius)*x;
    o[1]=0;
    o[2]=(k*(r.north-r.south)+v*h.radius)*z;
  },64,1,{closedU:true});
  if(h.room===10){
    lathe(pottery,[[h.radius+.002,-.017],[h.radius+.002,.01],
      [.191,.023],[.18,.021],[.171,.009],[.17,-.021]],64);
    disk(ash,.172,-.014,64,true);
    for(let i=0;i<37;i++){
      const a=i*2.39996,d=.144*Math.sqrt(i/37);
      ash.push().translate(d*Math.sin(a),-.014,d*Math.cos(a)).rotateY(a);
      ellipsoid(ash,.021,.006+.006*(i%4)/3,.012,6,4);
      ash.pop();
    }
  }else{
    lathe(clay,[[h.radius,0],[.121,-.012],[.094,-.015]],64,{capTop:true});
  }
  for(const b of [clay,ash,pottery])b.pop();
}

export function buildSouthStoaHall(p,materials={}){
  const hall=new Group(),{W,D,floor,wallH,doorH}=p;
  hall.name='South Stoa I · dining rooms and portico';
  const top=floor+wallH,mb={};
  const plain=(name,color,roughness)=>new MeshStandardMaterial({name,color,roughness});
  materials={...materials,pebble:pebbleFloor(),red:materials.ochre,
    pottery:plain('pottery:clay',0xb66034,.74),
    slip:plain('pottery:black-slip',0x211a15,.26),
    blue:plain('linen:blue',0x405765,.94),
    ash:plain('wood ash',0x605551,.98)};
  for(const k of ['poros','plaster','lintels','boards','ochre','clay','pavement','bronze','ash','pottery'])
    mb[k]=new MeshBuilder();
  const {poros,plaster,lintels,boards,ochre,clay,pavement,bronze}=mb;
  function add(name,geometry,finish,locations){
    ensureStoneUV(geometry);
    const material=materials[finish]??new MeshStandardMaterial({name:finish});
    const mesh=locations?new InstancedMesh(geometry,material,locations.length):new Mesh(geometry,material);
    if(locations)locations.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,y,z)));
    mesh.name='South Stoa I:'+name;
    mesh.receiveShadow=true;
    mesh.castShadow=true;
    mesh.userData.noMerge=true;
    hall.add(mesh);
    return mesh;
  }
  add('exterior-columns',plainDoric(p.exterior),'poros',p.columns.map(([x,z])=>[x,.3,z]));
  add('interior-columns',stoaInterior(p,p.inner.height),'poros',p.inner.xs.map(x=>[x,floor,p.inner.z]));

  // The outer order carries a plain Doric frieze. Repeated carved
  // reliefs, gilded finials and lion spouts would overstate the evidence.
  const front=p.columns[0][1],bearing=.30+p.exterior.height;
  boxC(poros,0,bearing+.186,front,W-.995,.372,.64,.008);
  boxC(ochre,0,bearing+.389,front+.03,W-.97,.034,.71,.004);
  boxC(poros,0,bearing+.606,front,W-.995,.4,.60,.005);
  boxC(poros,0,bearing+.89,front+.086,W-.93,.17,.92,.009);
  const step=(p.columns[1][0]-p.columns[0][0])/2;
  for(let i=-45;i<=45;i++){
    const x=i*step;
    boxC(boards,x,bearing+.606,front+.314,.253,.39,.042);
    for(const dx of [-.086,0,.086])boxC(boards,x+dx,bearing+.595,front+.341,.058,.36,.028,.003);
    boxC(ochre,x,bearing+.34,front+.326,.276,.042,.073);
    for(let j=0;j<6;j++)boxC(poros,x+(j-2.5)*.042,bearing+.304,front+.337,.024,.032,.03);
  }

  // A high timber plate over the second order carries short joists in
  // each aisle. The ceiling has no transverse gaps over the partitions.
  boxC(lintels,0,top-.26,p.inner.z,W-1,.26,.38,.008);
  const rear=p.rooms[0].north+.205;
  boxC(lintels,0,top-.26,rear,W-1,.26,.40,.008);
  for(const [x] of p.columns)boxC(lintels,x,top-.12,0,.125,.22,D-.68,.003);
  const plank=(D-.76)/48;
  for(let i=0;i<48;i++)boxC(boards,0,top-.026,(i-23.5)*plank,W-1,.052,plank,.004);
  // The lime render beds flush onto the socle. Bury the top chamfer
  // inside it so only vertical joints show between the poros blocks.
  // Square plaster returns avoid a daylight slit at each partition.
  const bed=.88,bevel=.005;
  for(const {x,z,width,depth} of p.walls){
    const horizontal=width>depth;
    const n=Math.ceil(Math.max(width,depth)/1.18);
    for(let j=0;j<n;j++){
      const k=(j+.5)/n-.5;
      boxC(poros,x+(horizontal?k*width:0),(.30+bed+bevel)/2,z+(horizontal?0:k*depth),
        horizontal?width/n:width,bed+bevel-.30,horizontal?depth:depth/n,bevel);
    }
    boxC(plaster,x,(top+bed)/2,z,width,top-bed,depth);
  }
  for(const {x,z,across,t,span,drain} of p.doors){
    for(const b of [plaster,boards,lintels,bronze,clay])b.push().translate(x,floor,z).rotateY(across?Math.PI/2:0);
    const h=doorH+.19;
    boxC(plaster,0,(h+wallH)/2,0,span+.16,wallH-h,t);
    boxC(lintels,0,doorH+.095,0,span+.29,.19,t+.048,.008);
    boxC(clay,0,-.0125,0,span+.16,.025,t);
    if(drain){
      // A timber sill bridges the gap through its bedding.
      const shoe=(span+.156-drain)/2;
      for(const sign of [-1,1])boxC(boards,sign*(shoe+drain)/2,.018,0,shoe,.036,t,.002);
      boxC(lintels,0,.050,0,span+.156,.028,t+.026,.003);
    }else boxC(lintels,0,.032,0,span+.156,.064,t+.026,.005);
    for(const sign of [-1,1]){
      boxC(boards,sign*(span/2+.04),doorH/2,0,.08,doorH,t+.02,.006);
      if(across)continue;
      // Both leaves shown open and folded back. No hinged door is
      // assumed in the transverse opening of the central suite.
      const u=sign*(span/2+.026);
      for(let j=0;j<4;j++)boxC(lintels,u,1.107,-t/2-(j+.5)*span/8,.049,2.064,span/8-.003,.003);
      for(const y of [.32,1.87]){
        boxC(boards,u+sign*.042,y,-t/2-span/4,.035,.107,span/2-.012,.004);
        for(const dz of [.08,span/2-.08])boxC(bronze,u+sign*.064,y,-t/2-dz,.015,.027,.027,.004);
      }
    }
    for(const b of [plaster,boards,lintels,bronze,clay])b.pop();
  }
  // Brown clay floors. Only Room V has the reinforced, raised border
  // with its central break for draining wash water below the threshold.
  for(const r of p.rooms){
    const hearth=p.hearths.find(h=>h.room===r.number);
    if(hearth){hearthFloor(mb,r,hearth,floor);continue;}
    const mat=r.number===5?pavement:clay;
    boxC(mat,r.x,floor-.018,(r.south+r.north)/2,r.west-r.east,.036,r.north-r.south);
  }
  const border=new MeshBuilder();
  for(const b of p.borders)pavingBlock(border,b.x,floor+.05,b.z,b.width,.05,b.depth);
  const borderMesh=add('pebble',pebbleGeometry(border),'pebble');
  borderMesh.userData.walkable=true;
  // Classical pebble mosaic panel inside South Stoa I Room V (raised klinai border).
  // Conjectural ornament informed by late 5th-c. BCE Olynthos & Thompson (Hesperia).
  if (typeof document !== 'undefined' && p.rooms[4]) {
    const r5 = p.rooms[4];
    const rw = (r5.west - r5.east) - 1.72;
    const rd = (r5.north - r5.south) - 1.72;
    if (rw > 1.2 && rd > 1.2) {
      hall.add(makeMosaicInlayMesh({
        name: 'South Stoa I:room5-pebble-mosaic',
        width: rw, depth: rd,
        x: r5.x, y: floor + 0.007, z: (r5.south + r5.north) * 0.5,
        style: 'meander-panel', seed: 5,
      }));
    }
  }
  const setting=Object.fromEntries(['boards','linen','blue','red','clay','slip'].map(k=>[k,new MeshBuilder()]));
  const pillows=p.couches.map((f,i)=>{
    const pillow=couchFrame(setting,f,i,floor+.05,f.width,f.depth);
    if(pillow)pillow.after=setting.linen.count;
    return pillow;
  }).filter(Boolean);
  const tables=p.tables.map(t=>diningTable(setting,t,t.jug,floor));
  for(const [key,part] of [['supper',roomSupper(p,setting,tables)],['shade',roomDoorShadow(p)]]){
    materials[key]=part.material;
    const mesh=add('bench:'+key,part.geometry,key);
    mesh.userData.walkable=false;
    mesh.userData.castShadow=mesh.castShadow=false;
  }
  const charts={pots:[],stands:[]};
  for(const s of p.stands)servingStand(setting,s,floor,charts);
  const service=porticoService(p,setting,bronze,charts.stands);
  materials.portico=service.material;
  const effects=add('bench:portico',service.geometry,'portico');
  effects.userData.walkable=false;
  effects.userData.castShadow=effects.castShadow=false;
  // Keep tableware out of the floor batch. The walk sampler excludes
  // the bench meshes even where the entire ensemble spans a large room.
  for(const [key,b] of Object.entries(setting)){
    const geometry=b.geometry();
    if(key==='clay')materials.painted=tablePottery(geometry,charts.pots);
    const mesh=add('bench:'+key,geometry,key==='clay'?'painted':key);
    if(key==='linen')pillowContacts(mesh,pillows);
    if(key==='boards')serviceContacts(mesh,[...charts.stands,...tables],floor);
  }
  const walls=[];
  for(const [key,b] of Object.entries(mb)){
    const mesh=add(key,b.geometry(),key);
    if(['clay','pavement','pottery','ash'].includes(key))mesh.userData.walkable=true;
    if(key==='plaster'||key==='poros')walls.push(mesh);
    if(key==='pavement'){
      const {x,south,north}=p.rooms[4];
      diningContacts([mesh,borderMesh],{
        rooms:[{x,z:(south+north)/2}],span:north-south,couches:p.couches,tables:p.tables,
      });
    }
  }
  southStoaWallContacts(walls,p);
  // The same two-cut limewash used on the residential walls, with the
  // hall's own visibility field. Share the contact budget between the
  // limewash's shelter term and the material's ordinary AO response.
  const render=hall.getObjectByName('South Stoa I:plaster').material;
  if(render.isNodeMaterial){
    render.name='athens-lime-plaster-pbr';
    render.userData.stoneTint=0xcbb696;
    render.aoMap.name='house-wall-visibility';
    render.aoNode=texture(render.aoMap,uv(1)).r;
    render.aoMapIntensity=.27;
  }
  return hall;
}
