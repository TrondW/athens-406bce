// Late fifth-century house fronts. Young (Hesperia 20, pp. 191, 207)
// describes stone socles under mudbrick and bedding for reused sills.
// Derive all relief from the solved openings rather than imposing a new grid.
import {declareFinish,declareWare,IRON} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {addArcadeStock} from './arcade-stock.js';
import {doorLeaf} from './house-shutters.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {marbleMaterial} from '../materials/marble.js';
import {mulberry32,hashString} from '../core/rng.js';
import {declareRole} from '../core/roles.js';

const streets=[
  [-647,-278,27],[-489,-184,24],[-460,-292,25],[-530,-120,31],[-197,-215,18],
  // Kollytos and the outer Koile terraces, then the eastern and northern
  // residential streets. Keep separate batches so distant sectors cull.
  [-207,321,22],[5,329,23],[-563,111,21],[-710,235,18],
  [244,-337,22],[285,55,23],[-204,-595,19,true],[-266,-662,20],
  // Continue the fitted street around the bend beyond the bread seller.
  [-183,-596,16,true],
];
const finishes={
  foundation:['limestone',0xb3a78e], timber:['timber',0x62432b],
  iron:['forged-iron',0x45362a], pottery:['pottery',0xb36140],
  linen:['linen',0xd4b88c],
  marble:['pentelic',0xe9dec7], straw:['timber',0xc5965e],
};
function addBatch(root,parts,station){
  for(const [kind,m] of Object.entries(parts)){
    if(m.empty)continue;
    const [variant,tint]=finishes[kind];
    // The live renderer classifies these by material name. A vessel
    // and a roof tile need different surface scale and porosity.
    const small=kind==='pottery'||kind==='iron'||kind==='linen';
    const mat=small ? declareWare(new T.MeshStandardMaterial({
      name:'Melite:'+variant,color:tint,vertexColors:true,
      side:kind==='linen' ? T.DoubleSide : T.FrontSide,
      roughness:kind==='linen' ? .95 : .65,metalness:kind==='iron' ? .62 : 0,
    }),variant) : marbleMaterial({variant,tint,vertexColors:true});
    const g=m.geometry();
    ensureStoneUV(g);
    const p=g.attributes.position,c=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){
      const k=g.attributes.aux.getX(i)||.90;
      if(kind==='linen'&&k<.4)c.set([.40,.11,.084],i*3);
      else if(kind==='pottery'&&k<.2)c.set([k,k*.87,k*.89],i*3);
      else c.set([k,k*.98+.02,k*.94+.06],i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(c,3));
    const mesh=new T.Mesh(g,mat);
    mesh.name='Melite:'+kind+':'+station;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=kind!=='iron';
    mesh.userData.streetDetailMaxDist=86;
    root.add(mesh);
  }
}

function batches(...names){
  return Object.fromEntries(names.map(name=>[name,new MeshBuilder()]));
}

// Read the six vertices of each planar recess. The same UV marker used by
// the window shader separates windows from doors and dark roof openings.
export function houseFittings({recess,socle,wood}){
  const openings=[],beds=[];
  function faces(g,visit){
    if(!g)return;
    const {position:p,normal:n,uv}=g.attributes;
    for(let i=0;i+5<p.count;i+=6){
      const nx=n.getX(i),nz=n.getZ(i);
      if(Math.max(Math.abs(nx),Math.abs(nz))<.999)continue;
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(let j=i;j<i+6;j++){
        x0=Math.min(x0,p.getX(j));x1=Math.max(x1,p.getX(j));
        y0=Math.min(y0,p.getY(j));y1=Math.max(y1,p.getY(j));
        z0=Math.min(z0,p.getZ(j));z1=Math.max(z1,p.getZ(j));
      }
      if(Math.min(x1-x0,z1-z0)>.0001)continue;
      const x=(x0+x1)/2,z=(z0+z1)/2;
      if(nx*x+nz*z<3)continue;
      visit({x,y:y0,z,w:Math.max(x1-x0,z1-z0),h:y1-y0,a:Math.atan2(nx,nz)},uv?.getX(i)>1.5);
    }
  }
  function closed(o){
    const p=wood?.attributes.position,c=Math.cos(o.a),s=Math.sin(o.a);
    // A closed leaf ends within a centimetre of the centre line.
    for(let i=0;i<(p?.count??0);i++){
      if(Math.abs(p.getY(i)-o.y-.0175)>.001)continue;
      const x=p.getX(i)-o.x,z=p.getZ(i)-o.z;
      if(Math.abs(c*x-s*z)<.025&&Math.abs(s*x+c*z-.151)<.03)return true;
    }
    return false;
  }
  faces(recess,(o,isWindow)=>{
    if(isWindow&&o.w>.65&&o.w<1.45&&o.h>.5&&o.h<1.45&&!closed(o))openings.push({...o,isWindow});
    else if(!isWindow&&o.w>1.2&&o.w<2.2&&o.h>1.8&&o.h<3.1)openings.push({...o,isWindow});
  });
  faces(socle,b=>{
    // Exclude the projecting shop counter alongside the lower courses.
    if(b.y<.45||b.y>.9||b.w<.72||b.h<.26||b.h>.38)return;
    beds.push(b);
  });
  // A high opening can share its axis with an entrance. Leave the
  // window clear of furnishings where a door lintel crosses its sill.
  const clear=openings.filter(b=>!b.isWindow||!openings.some(door=>!door.isWindow&&
    door.y+door.h+.18>b.y&&Math.hypot(door.x-b.x,door.z-b.z)<door.w*.5));
  return {openings:clear,beds};
}

function local(parts,b,callback){
  for(const m of Object.values(parts))m.push().translate(b.x,b.y,b.z).rotateY(b.a);
  callback();
  for(const m of Object.values(parts))m.pop();
}

// Hand-dressed outer faces with staggered joints. Faces terminate at
// the existing door cutouts. Vary depth as well as surface colour.
function footing(m,{w,h},rng){
  const count=Math.max(2,Math.round(w/.62));
  const corner=(x,y,j)=>[x,y,.012+.006*Math.sin(x*41+y*22+j)];
  for(let row=0;row<2;row++){
    const n=count+row;
    const edge=i=>w*(i/n-.5)+((i>0&&i<n) ? .073*Math.sin(11*i+row) : 0);
    for(let j=0;j<n;j++){
      const low=row*h*.5+.004,hi=low+h*.5-.009;
      const a=edge(j)+.006,b=edge(j+1)-.006;
      const first=corner(a,low,j),second=corner(b,low,j),third=corner(b-.01,hi,j),last=corner(a+.008,hi,j);
      m.setAux([.59+.45*rng(),0,0,0]);
      m.quadP(first,second,third,last);
      for(const [u,v] of [[first,last],[third,second],[last,third],[second,first]]){
        const back=k=>[k[0],k[1],-.001];
        m.quadP(u,v,back(v),back(u));
      }
    }
  }
}

const knocker=new T.TorusGeometry(.061,.011,6,14);
function fitDoor({iron,foundation},b,random){
  const {width,face,rail,lower}=doorLeaf(b);
  for(const sign of [-1,1])for(const t of [lower,.72]){
    const y=b.h*t;
    for(const f of [.11,.36])boxC(iron,sign*width*f,y,rail+.008,.035,.034,.023,.006);
  }
  const side=random()<.5?1:-1;
  const x=side*width*.132;
  const y=Math.min(1.15,b.h*.49);
  boxC(iron,x,y,face+.017,.09,.105,.04,.012);
  iron.push().translate(x,y-.054,face+.041).merge(knocker).pop();
  if(!foundation)return;
  for(const sign of [-1,1]){
    boxC(foundation,sign*(b.w*.5-.034),.025,.147,.158,.083,.196,.009);
    boxC(iron,sign*(b.w*.5-.078),.067,.122,.058,.009,.048);
  }
}

// Share one set of fittings per leaf construction beyond the dressed
// street fronts. Each frame follows the original opening's width, height
// and normal. The attachment depth stays fixed when the boards widen.
function doorIronwork(root,sites){
  const pose=new T.Object3D(),local=new T.Matrix4(),size=new T.Vector3(),rgb=new T.Color();
  const material=declareFinish(new T.MeshStandardMaterial({
    name:'Household forged-iron',color:0x514336,metalness:.62,roughness:.58,
  }),IRON);
  for(const [kind,list] of Object.entries(sites)){
    if(!list.length)continue;
    const sample=list[0].b,width=doorLeaf(sample).width;
    const iron=new MeshBuilder();
    fitDoor({iron},sample,()=>kind==='wicket'?0:1);
    const geo=iron.geometry();
    geo.deleteAttribute('aux');
    ensureStoneUV(geo);
    const mesh=new T.InstancedMesh(geo,material,list.length);
    mesh.name='neighborhoods:door-ironwork-'+kind;declareRole(mesh,{front:'opening'});
    mesh.receiveShadow=true;
    mesh.userData.castShadow=false;
    mesh.userData.streetDetailMaxDist=31;
    for(const [i,{p,b}] of list.entries()){
      pose.position.set(p.x,p.y,p.z);
      pose.rotation.set(0,p.rotY,0);
      pose.scale.set(p.scaleX,p.scaleY,p.scaleZ);
      pose.updateMatrix();
      local.makeRotationY(b.a).setPosition(b.x,b.y,b.z);
      local.scale(size.set(doorLeaf(b).width/width,b.h/sample.h,1));
      mesh.setMatrixAt(i,pose.matrix.multiply(local));
      mesh.setColorAt(i,rgb.setScalar(.83+.23*Math.sin(p.x*4.1+p.z*2.9+b.x)));
    }
    filterStaticInstances(mesh,.05,false,30);
    root.add(mesh);
  }
}

function dryingCloth(m,b,random){
  const w=b.w*(.41+.19*random()),x=(random()-.5)*(b.w-w-.11);
  const drop=.30+random()*.34,phase=random()*6,skew=(random()-.5)*.12;
  // Rest the upper edge on the actual timber sill. Increase fold depth
  // below the rounded turn and let the weighted hem hang at an angle.
  const profile=[[.016,0],[.255,0],[.29,.01],[.309,.037],[.315,.066],
    [.32,.58*drop],[.321,drop-.086],[.322,drop-.074],[.322,drop-.061],
    [.324,drop-.029],[.325,drop]];
  function pt(i,j){
    const u=i/16-.5,[z,d]=profile[j],v=d/drop;
    const fold=Math.sin(phase+u*25)+.34*Math.cos(41*u-2*v);
    return [x+w*u,.011-d+u*skew*v+.003*fold,z+.026*fold*v];
  }
  for(let j=0;j<profile.length-1;j++)for(let i=0;i<16;i++){
    const tone=j===6||j===8 ? .23 : .82+.13*Math.cos(i*.78);
    m.quadP(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),[tone,0,0,0]);
  }
}

// A bracketed ledge beneath the shop's side shutter. Pieces are inverted
// to expose the trimmed foot. Leave a hand's width below the timber sill.
function displayShelf(timber,pottery,iron,random){
  const top=-.55;
  for(const z of [.10,.344])boxC(timber,0,top-.032,z,1.75,.064,.238,.006);
  for(const x of [-.61,.61]){
    boxC(timber,x,top-.109,.16,.095,.09,.57,.006);
    timber.push().translate(x,top-.237,.153).rotateX(-.63);
    boxC(timber,0,0,0,.069,.065,.47,.004);
    timber.pop();
    boxC(iron,x,top+.002,.124,.031,.009,.027);
  }
  for(let i=0;i<4;i++){
    const scale=.88+random()*.18;
    pottery.push().translate(-.658+i*.326,top,.221+(i%2 ? -.038 : .066)).scale(scale);
    lathe(pottery,[[.129,0],[.139,.008],[.135,.018],[.107,.075],[.062,.094],
      [.058,.111,.068],[.068,.117,.068],[.068,.128],[.053,.128],[.049,.117],[0,.115]],16);
    pottery.pop();
  }
  pottery.push().translate(.643,top,.231);
  lathe(pottery,[[.079,0],[.081,.026],[.146,.145],[.127,.217],[.075,.249],
    [.071,.256,.082],[.068,.272,.082],[.064,.28],[.048,.337],
    [.067,.353],[.064,.369],[.042,.368],[.032,.307],[0,.26]],20);
  pottery.push().translate(.098,.275,0).rotateZ(.53).scale(.76,1.12,.76).merge(knocker).pop();
  pottery.pop();
}

// Taper the timber lining from the recess backing to the existing jambs.
// Keep the sill free for pottery and the cloth that hangs over its edge.
function windowLining(timber,{w,h}){
  const top=h-.008;
  for(const sign of [-1,1]){
    const profile=[[.052,.001,.23],[.044,.048,.46],[.033,.105,.68],[.025,.129,.97]];
    for(let i=1;i<profile.length;i++){
      const [a,z]=profile[i-1],[b,t,k]=profile[i];
      const x=sign*(w*.5-a),y=sign*(w*.5-b);
      const strip=[[x,.007,z],[y,.007,t],[y,top,t],[x,top,z]];
      if(sign<0)strip.reverse();
      timber.quadP(...strip,[k,0,0,0]);
    }
  }
  boxC(timber,0,top-.026,.004,w-.087,.054,.016,.003,[.49,0,0,0]);
}

function window({timber,iron,pottery,linen},b,random,workshop){
  if(workshop&&Math.sin(b.a)>.99&&b.z<-3){
    displayShelf(timber,pottery,iron,random);
    return true;
  }
  const furnishing=random();
  // The ground-floor rear opening of an artisan's workshop doubles as
  // a drying sill. Keep the wider serving window free for a small jug.
  const rear=workshop&&b.y<2.1&&Math.cos(b.a)<-.99;
  const counter=workshop&&b.w>1.20;
  if(rear||(!counter&&furnishing<.19)){
    dryingCloth(linen,b,random);
    return;
  }
  const grille=!counter&&furnishing<.46;
  if(grille){
    for(let i=-2;i<=2;i++)boxC(timber,b.w*i/5.9,b.h/2,.027,.018,b.h-.055,.022);
    for(const y of [.27,.72])boxC(iron,0,b.h*y,.042,b.w-.06,.018,.016);
  }
  if(counter||random()<.17){
    pottery.push().translate(b.w*(random()-.5)*.38,.007,.158);
    lathe(pottery,[[.066,0],[.07,.022],[.092,.078],[.087,.125],[.049,.16],[.047,.198],
      [.058,.204],[.057,.213],[.041,.212],[.031,.174],[0,.159]],12);
    pottery.pop();
    return;
  }
  return !grille;
}

// A piece of cloth or a pair of inverted bowls in occasional open
// windows outside the more extensively fitted workshop streets. Derive
// their support and orientation from the same actual sill as the shutters.
function sillItems(root,sites){
  const pose=new T.Object3D(),tone=new T.Color();
  for(const [kind,list] of Object.entries(sites)){
    if(!list.length)continue;
    const linen=kind==='linen',m=new MeshBuilder();
    if(linen)dryingCloth(m,{w:1},mulberry32(932));
    else for(const [x,z,r] of [[-.116,.16,1],[.115,.138,.84]]){
      m.push().translate(x,0,z).scale(r);
      lathe(m,[[.096,0,.28],[.099,.006,.59],[.097,.013,.84],
        [.095,.017,.14],[.082,.046,.12],[.054,.071,.91],
        [.033,.079,.95],[.032,.084,.71],[.038,.09,.88],
        [.038,.095,.93],[.029,.095,.69],[.028,.087,.38],[.001,.087,.48]],14);
      m.pop();
    }
    const g=m.geometry(),weights=g.attributes.aux,pigment=new Float32Array(weights.count*3);
    for(let i=0;i<weights.count;i++){
      const k=weights.getX(i);
      if(linen&&k<.4)tone.setRGB(.36,.094,.068);
      else tone.setRGB(k,k*.97,k*.93);
      tone.toArray(pigment,i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(pigment,3));
    g.deleteAttribute('aux');
    ensureStoneUV(g);
    const mat=declareWare(new T.MeshStandardMaterial({name:'Household '+kind,vertexColors:true,
      roughness:linen ? .94 : .58,side:linen?T.DoubleSide:T.FrontSide}),kind);
    const mesh=new T.InstancedMesh(g,mat,list.length);
    mesh.name='neighborhoods:sill-'+kind;
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=44;
    for(const [i,{p,b,w,h,tint}] of list.entries()){
      pose.position.set(p.x,p.y,p.z);
      pose.rotation.set(0,p.rotY,0);
      pose.scale.set(p.scaleX,p.scaleY,p.scaleZ);
      pose.updateMatrix();
      const local=new T.Matrix4().makeRotationY(b.a).setPosition(b.x,b.y+(linen?0:.007),b.z);
      local.scale(new T.Vector3(w,h,1));
      mesh.setMatrixAt(i,pose.matrix.multiply(local));
      mesh.setColorAt(i,tone.setHex(tint));
    }
    filterStaticInstances(mesh,.05,false,42);
    root.add(mesh);
  }
}

// Light rush mats hung under the lintel. Treat these as movable
// furnishings, independently of the colour or kit of the house.
function shadeOpening(list,empty,p,b,frontage=false,lined=false){
  const random=mulberry32(hashString('rush:'+p.x.toFixed(2)+','+p.z.toFixed(2)+
    '/'+b.x.toFixed(1)+','+b.y.toFixed(1)+','+b.z.toFixed(1)));
  // Shade low east and west light more often. Fitted shop streets
  // also have a larger share of occupied windows.
  const a=p.rotY+b.a;
  const chance=.048+.115*Math.abs(Math.sin(a))+.125*Math.max(0,Math.cos(a));
  const awning=lined&&b.y>4 ? .51 : frontage ? .26 : 0;
  if(random()>chance+awning){
    // Leave a clear recess for a drawn linen panel. The lined shop
    // windows have their own carpentry against the inside of the jamb.
    if(empty&&!lined&&b.h>.8&&b.w<=1.07){
      if(!empty.has(p))empty.set(p,[]);
      empty.get(p).push(b);
    }
    return;
  }
  const dyes=[0xc5a471,0xaf8850,0xbca073,0xb29a68,0xd7b989,0x9e7d52];
  list.push({p,b,width:b.w-.10,drop:b.h*(.41+.40*random()),
    tint:dyes[Math.floor(random()*dyes.length)]});
}

function rushScreens(root,list){
  if(!list.length)return;
  const m=new MeshBuilder();
  // Leave thin slits between courses. A binding darkens the back
  // of each rush and picks up the light on its forward edge.
  const count=18;
  for(let i=0;i<count;i++){
    const top=-i/count,low=top-.923/count;
    const z=.039-.008*top+.0014*Math.cos(i*7),width=.496+.003*Math.sin(i*2.5);
    const k=.69+.12*Math.sin(i*37.4);
    m.quadP([-width,low,z],[width,low,z],[width,top,z-.006],[-width,top,z-.006],
      [k,0,0,0]);
    m.quadP([-width,low,z-.006],[width,low,z-.006],[width,low,z],[-width,low,z],
      [k*.62,0,0,0]);
  }
  boxC(m,0,-.016,.037,1.026,.051,.048,0,[.39,0,0,0]);
  boxC(m,0,-.992,.042,1.01,.051,.047,0,[.43,0,0,0]);
  for(const x of [-.349,0,.349]){
    boxC(m,x,-.501,.048,.011,1.01,.019,0,[.29,0,0,0],{nz:false,top:false,bottom:false});
    boxC(m,x,-.992,.047,.015,.056,.045,0,[.34,0,0,0],{nz:false,px:false,nx:false});
  }
  const g=m.geometry(),{aux}=g.attributes,color=new Float32Array(aux.count*3);
  for(let i=0;i<aux.count;i++){
    const value=aux.getX(i);
    color.set([value,value*.966,value*.91],3*i);
  }
  g.setAttribute('color',new T.BufferAttribute(color,3));
  g.deleteAttribute('aux');
  ensureStoneUV(g);
  const mat=declareFinish(new T.MeshStandardMaterial({name:'Woven rush shade',vertexColors:true,
    roughness:.91,side:T.DoubleSide}),{kind:'cloth'});
  const mesh=new T.InstancedMesh(g,mat,list.length),pose=new T.Matrix4(),local=new T.Matrix4();
  const scale=new T.Vector3(),tone=new T.Color();
  mesh.name='neighborhoods:rush-screens';
  mesh.receiveShadow=true;
  mesh.castShadow=mesh.userData.castShadow=false;
  mesh.userData.streetDetailMaxDist=52;
  for(const [i,{p,b,width,drop,tint}] of list.entries()){
    pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
    local.makeRotationY(b.a).scale(scale.set(width,drop,1)).setPosition(b.x,b.y+b.h,b.z);
    mesh.setMatrixAt(i,pose.multiply(local));
    mesh.setColorAt(i,tone.setHex(tint));
  }
  filterStaticInstances(mesh,.05,false,50);
  root.add(mesh);
}

export function addMeliteFrontages(root,archetypes,placements,empty){
  const templates=archetypes.map(houseFittings);
  const doors=templates.map(({openings})=>openings.filter(b=>!b.isWindow));
  const ironwork={house:[],villa:[],wicket:[]};
  const windows=templates.map(({openings})=>openings.filter(b=>b.isWindow&&b.y>1.62));
  const sills={linen:[],pottery:[]},screens=[];
  const linen=[0xdac69b,0xd2b074,0xdeceb1,0xb56f45,0x96734a,0xe6dcc7];
  const clay=[0xc47545,0x8f492d,0xb56e42,0xb0815a];
  const sectors=streets.map(()=>batches('foundation','timber','iron','pottery','linen'));
  for(const [arch,entries] of placements.entries())for(const p of entries){
    const sector=streets.findIndex(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r);
    if(sector<0){
      for(const b of doors[arch])ironwork[doorLeaf(b).kind].push({p,b});
      const candidates=windows[arch];
      if(!candidates.length)continue;
      const random=mulberry32(hashString('sill:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
      const b=random()>.38 ? null : candidates[Math.floor(random()*candidates.length)];
      for(const bay of candidates)if(bay!==b)shadeOpening(screens,empty,p,bay);
      if(!b)continue;
      const fabric=random()<.59,palette=fabric?linen:clay;
      const w=fabric?b.w*(.69+.3*random()):.86+.18*random();
      const h=fabric ? .72+.53*random():w;
      const tint=palette[Math.floor(random()*palette.length)];
      sills[fabric?'linen':'pottery'].push({p,b,w,h,tint});
      continue;
    }
    const parts=sectors[sector],{openings,beds}=templates[arch];
    const rng=mulberry32(hashString('Melite:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
    for(const m of Object.values(parts))
      m.push().translate(p.x,p.y,p.z).rotateY(p.rotY).scale(p.scaleX,p.scaleY,p.scaleZ);
    // The current domestic templates have their own volumetric stones.
    // Preserve the older face dressing only for plain foundation meshes.
    if(!archetypes[arch].socle.userData.houseCourses?.length)
      for(const bed of beds)local(parts,bed,()=>footing(parts.foundation,bed,rng));
    for(const b of openings)local(parts,b,()=>{
      if(!b.isWindow)fitDoor(parts,b,rng);
      else{
        const lined=streets[sector][3];
        if(lined)windowLining(parts.timber,b);
        if(window(parts,b,rng,arch===2))shadeOpening(screens,empty,p,b,true,lined);
      }
    });
    for(const m of Object.values(parts))m.pop();
  }
  sectors.forEach((parts,i)=>addBatch(root,parts,'frontage-'+i));
  sillItems(root,sills);
  rushScreens(root,screens);
  addArcadeStock(root,placements[8]);
  doorIronwork(root,ironwork);
  return doors;
}

// Set out the morning's wares directly on the existing planked counter.
// The batch shares its exact yaw, post spacing, grade and nonuniform scale.
export function addWorkshopTables(root,matrices){
  const parts=batches('pottery','timber','straw','marble','iron');
  for(const [index,matrix] of matrices.entries()){
    const rng=mulberry32(49726+index);
    for(const m of Object.values(parts))m.push().apply(matrix).translate(0,.93,.18);
    const {pottery,timber,straw,marble,iron}=parts;
    if(index%2===0){
      // Nested bowls and partially thrown shapes. Open lips and a thicker
      // turned foot retain their silhouettes against the shadowed table.
      for(let j=0;j<5;j++){
        const x=-1.10+j*.34,z=(j%2 ? .14 : -.15)+.045*rng(),scale=.86+.07*j;
        for(let k=0;k<(j===0?3:j===2?4:1);k++){
          const slip=(k+j)%3===0 ? .068 : .84;
          pottery.push().translate(x,k*.070*scale,z).scale(scale);
          lathe(pottery,[[.077,0,.55],[.077,.028,.63],[.058,.038],[.111,.061],[.148,.115],
            [.149,.116,.088],[.153,.127,.088],[.154,.128],[.158,.142],[.152,.148],
            [.143,.145,slip],[.131,.118,slip],[.095,.079,slip],[.047,.055,slip],[0,.055,slip]],20);
          pottery.pop();
        }
      }
      for(const [x,z,k] of [[.66,-.11,1.2],[1.11,.098,.94],[-.04,.19,.73]]){
        pottery.push().translate(x,0,z).scale(k);
        lathe(pottery,[[.095,0],[.092,.035],[.15,.126],[.178,.267],[.169,.29],
          [.168,.292,.08],[.165,.301,.08],[.164,.303],[.153,.33],[.079,.37],
          [.065,.496],[.097,.51,.1],[.095,.538,.1],[.073,.536],[.051,.47],[.059,.385],[.081,.35],[0,.30]],20);
        pottery.push().translate(-.109,.375,0).rotateZ(-.52)
          .scale(.90,1.44,.86).merge(knocker).pop();
        pottery.pop();
      }
    }else{
      // Two rough blanks beside a shallow mortar and a footed basin.
      // Return each rolled lip into the hollow and darken the undercut.
      for(let j=0;j<2;j++){
        const x=-1.10+j*.295;
        marble.push().translate(x,0,j%2 ? .083 : -.068).rotateY((rng()-.5)*.25);
        boxC(marble,0,.075,0,.245,.15,.44,.022);
        if(j===0)boxC(marble,0,.207,0,.223,.114,.38,.016);
        marble.pop();
      }
      marble.push().translate(-.386,0,-.113);
      lathe(marble,[[.117,0,.55],[.133,.028,.68],[.189,.118,.88],[.202,.148,1],
        [.197,.164,.95],[.168,.165,.91],[.131,.094,.68],[.076,.064,.55]],18,
        {capTop:true,capBottom:true});
      marble.pop();
      marble.push().translate(.157,0,.064);
      lathe(marble,[[.153,0,.56],[.159,.027,.87],[.142,.043,1],[.127,.049,.68],
        [.118,.078,.91],[.082,.123,.84],[.068,.236,.78],[.082,.261,.96],
        [.079,.277,.50],[.126,.307,.60],[.221,.362,.87],[.25,.407,.93],
        [.252,.438,1],[.262,.447,.82],[.264,.468,1],[.24,.472,.96],
        [.22,.423,.76],[.181,.382,.69],[.128,.359,.59],[.057,.348,.52]],24,
        {capTop:true,capBottom:true});
      marble.pop();
      for(let i=0;i<2;i++){
        timber.push().translate(.74,0,.017+i*.18).rotateY(-.09+.2*i);
        boxC(timber,0,.033,0,.43,.066,.055,.008);
        timber.pop();
        boxC(iron,.948,.0315,.033+i*.14,.081,.063,.163,.009);
      }
    }
    for(const x of [-1.65,1.65])for(let i=0;i<6;i++){
      straw.push().translate(x,1.61+.018*i,.92).rotateX(Math.PI/2).scale(1.48,1.48,.89).merge(knocker).pop();
    }
    for(const m of Object.values(parts))m.pop();
  }
  addBatch(root,parts,'counter');
}
