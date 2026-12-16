// Late fifth-century house fronts. Young (Hesperia 20, pp. 191, 207)
// describes stone socles under mudbrick and bedding for reused sills.
// Derive all relief from the solved openings rather than imposing a new grid.
import * as T from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {marbleMaterial} from '../materials/marble.js';
import {mulberry32,hashString} from '../core/rng.js';

const streets=[
  [-647,-278,27],[-489,-184,24],[-460,-292,25],[-530,-120,31],[-197,-215,18],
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
    const mat=small ? new T.MeshStandardMaterial({
      name:'Melite:'+variant,color:tint,vertexColors:true,
      side:kind==='linen' ? T.DoubleSide : T.FrontSide,
      roughness:kind==='linen' ? .95 : .65,metalness:kind==='iron' ? .62 : 0,
    }) : marbleMaterial({variant,tint,vertexColors:true});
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
  return {openings,beds};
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
function fitDoor({iron,timber,foundation},b,random){
  const grand=b.h>2.6,width=b.w-(grand ? .27 : .205);
  const front=grand ? .089 : .054;
  // Board edges go behind the original cross rails. The centre stile
  // remains exposed. Studs and a hanging ring belong to the leaf.
  for(let j=1;j<8;j++){
    if(j===4)continue;
    boxC(timber,width*(j/8-.5),b.h*.5,front,.012,b.h-.16,.012);
  }
  for(const sign of [-1,1])for(const t of [grand ? .28 : .26,.72]){
    const y=b.h*t;
    const rail=grand ? .115 : .09;
    for(const f of [.11,.36])boxC(iron,sign*width*f,y,rail+.008,.035,.034,.023,.006);
  }
  const side=random()<.5?1:-1;
  const x=side*width*.132;
  boxC(iron,x,1.15,front+.012,.09,.105,.04,.012);
  iron.push().translate(x,1.096,front+.037).merge(knocker).pop();
  for(const sign of [-1,1]){
    boxC(foundation,sign*(b.w*.5-.034),.025,.147,.158,.083,.196,.009);
    boxC(iron,sign*(b.w*.5-.078),.067,.122,.058,.009,.048);
  }
}

function dryingCloth(m,b,random){
  const w=b.w*(.41+.19*random()),x=(random()-.5)*(b.w-w-.11);
  const drop=.30+random()*.34,phase=random()*6,skew=(random()-.5)*.12;
  // Rest the upper edge on the actual stone sill. Increase fold depth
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
// to expose the trimmed foot. Leave a hand's width below the stone sill.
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

function window({timber,iron,pottery,linen},b,random,workshop){
  if(workshop&&Math.sin(b.a)>.99&&b.z<-3){
    displayShelf(timber,pottery,iron,random);
    return;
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
  if(!counter&&furnishing<.46){
    for(let i=-2;i<=2;i++)boxC(timber,b.w*i/5.9,b.h/2,.027,.018,b.h-.055,.022);
    for(const y of [.27,.72])boxC(iron,0,b.h*y,.042,b.w-.06,.018,.016);
  }
  if(counter||random()<.17){
    pottery.push().translate(b.w*(random()-.5)*.38,.007,.158);
    lathe(pottery,[[.066,0],[.07,.022],[.092,.078],[.087,.125],[.049,.16],[.047,.198],
      [.058,.204],[.057,.213],[.041,.212],[.031,.174],[0,.159]],12);
    pottery.pop();
  }
}

export function addMeliteFrontages(root,archetypes,placements){
  const templates=archetypes.map(houseFittings);
  const sectors=streets.map(()=>batches('foundation','timber','iron','pottery','linen'));
  for(const [arch,entries] of placements.entries())for(const p of entries){
    const sector=streets.findIndex(([x,z,r])=>Math.hypot(p.x-x,p.z-z)<r);
    if(sector<0)continue;
    const parts=sectors[sector],{openings,beds}=templates[arch];
    const rng=mulberry32(hashString('Melite:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
    for(const m of Object.values(parts))
      m.push().translate(p.x,p.y,p.z).rotateY(p.rotY).scale(p.scaleX,p.scaleY,p.scaleZ);
    for(const bed of beds)local(parts,bed,()=>footing(parts.foundation,bed,rng));
    for(const b of openings)local(parts,b,()=>b.isWindow?window(parts,b,rng,arch===2):fitDoor(parts,b,rng));
    for(const m of Object.values(parts))m.pop();
  }
  sectors.forEach((parts,i)=>addBatch(root,parts,'frontage-'+i));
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
      // In-progress marble offcuts and a pair of smaller dressing tools.
      for(let j=0;j<5;j++){
        const x=-1.10+j*.295;
        marble.push().translate(x,0,j%2 ? .083 : -.068).rotateY((rng()-.5)*.25);
        boxC(marble,0,.075,0,.245,.15,.44,.022);
        if(j<2)boxC(marble,0,.207,0,.223,.114,.38,.016);
        marble.pop();
      }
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
