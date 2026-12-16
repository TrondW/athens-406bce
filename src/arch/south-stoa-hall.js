// Geometry for South Stoa I. All supports and clearances are temple-local
// metres on the shared stoa platform. The portico opens toward +Z.
import {Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {MeshBuilder,boxC,ellipsoid,lathe} from './geom.js';
import {doricCapital} from './orders.js';
import {stoaInterior} from './agora-stoa.js';
import {ensureStoneUV} from './temple-distance.js';

function plainDoric({height,diameter}){
  const shaft=new MeshBuilder(),r=diameter/2,neck=height-.458*diameter;
  // Smooth lower drums. A slight entasis carries to the annulets.
  lathe(shaft,[[r-.005,0],[r,.007],[.997*r,.13],[r*.946,height*.32],
    [r*.885,height*.60],[r*.804,neck-.09],[r*.80,neck-.082],
    [r*.79,neck-.076],[r*.80,neck-.069],[r*.79,neck]],32);
  doricCapital(shaft,diameter,.79*r,neck,{detail:.32});
  return shaft.geometry();
}

export function buildSouthStoaHall(p,materials={}){
  const hall=new Group(),{W,D,floor,wallH,doorH}=p;
  hall.name='South Stoa I · dining rooms and portico';
  const top=floor+wallH,mb={};
  for(const k of ['poros','plaster','lintels','boards','ochre','linen','clay','pavement','bronze'])
    mb[k]=new MeshBuilder();
  const {poros,plaster,lintels,boards,ochre,linen,clay,pavement,bronze}=mb;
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
  boxC(boards,0,top-.026,0,W-1,.052,D-.76);
  for(const {x,z,width,depth} of p.walls){
    const horizontal=width>depth;
    const n=Math.ceil(Math.max(width,depth)/1.18);
    for(let j=0;j<n;j++){
      const k=(j+.5)/n-.5;
      boxC(poros,x+(horizontal?k*width:0),.59,z+(horizontal?0:k*depth),
        horizontal?width/n:width+.022,.58,horizontal?depth+.022:depth/n,.005);
    }
    boxC(plaster,x,(top+.88)/2,z,width,top-.88,depth,.005);
  }
  for(const {x,z,across,t,span} of p.doors){
    for(const b of [plaster,boards,lintels,bronze])b.push().translate(x,floor,z).rotateY(across?Math.PI/2:0);
    const h=doorH+.19;
    boxC(plaster,0,(h+wallH)/2,0,span+.16,wallH-h,t,.006);
    boxC(lintels,0,doorH+.095,0,span+.29,.19,t+.048,.008);
    boxC(lintels,0,.032,0,span+.156,.064,t+.026,.005);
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
    for(const b of [plaster,boards,lintels,bronze])b.pop();
  }
  // Brown clay floors. Only Room V has the reinforced, raised border
  // with its central break for draining wash water below the threshold.
  for(const r of p.rooms){
    const mat=r.number===5?pavement:clay;
    boxC(mat,r.x,floor-.018,(r.south+r.north)/2,r.west-r.east,.036,r.north-r.south);
  }
  for(const b of p.borders)boxC(pavement,b.x,floor+.025,b.z,b.width,.05,b.depth,.005);
  // The frame and textile choices are conjectural. Seven low couches
  // leave the central space and the door to the portico open.
  for(const {x,z,width,depth,angle} of p.couches){
    for(const b of [boards,linen,ochre])b.push().translate(x,floor+.05,z).rotateY(angle);
    for(const u of [-1,1])for(const v of [-1,1]){
      const a=u*(width/2-.062),b=v*(depth/2-.062);
      boards.push().translate(a,0,b);
      lathe(boards,[[.046,0],[.05,.031],[.034,.075],[.026,.24],[.052,.275],[.046,.32],[.046,.42]],12);
      boards.pop();
    }
    boxC(boards,0,.364,0,width,.103,depth,.012);
    boxC(linen,0,.475,0,width-.03,.136,depth-.025,.043);
    boxC(ochre,-.57,.536,0,.26,.026,depth-.053,.008);
    linen.push().translate(.644,.601,0);
    ellipsoid(linen,.194,.079,.313,14,8);
    linen.pop();
    for(const b of [boards,linen,ochre])b.pop();
  }
  for(const [key,b] of Object.entries(mb)){
    const mesh=add(key,b.geometry(),key);
    if(key==='clay'||key==='pavement')mesh.userData.walkable=true;
  }
  return hall;
}
