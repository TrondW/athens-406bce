// Piraeus behind its harbours: the houses, yards, paving, circuit walls and
// ship-sheds set out by geo/port-town.js and geo/port-layout.js. The houses are
// the city's own, with its materials, in one batch per type and part.
import {declareFinish} from '../materials/finish.js';
import {Color,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {sections,cutStones} from '../city/stone-streets.js';
import {harbourWorks} from './port-harbour.js';
import {zeaBeach} from './zea-beach.js';
import {MeshBuilder} from '../arch/geom.js';
import {PORT_FEATURES,bay,back,grid} from '../geo/port-layout.js';
import {slippedShips} from '../geo/port-fleet.js';
import {trireme} from './port-trireme.js';
import {portPlaces} from './port-agora.js';
import {portAnimals} from './port-animals.js';
import {portLoads} from './port-loads.js';
import {frontModel,standing} from './house-front-kit.js';
import {kitMaterial,surfaced} from './sanctuary-surface.js';
import {portTown,townRuns,PORT_CIRCUIT,HILL_ROAD} from '../geo/port-town.js';
import {finish,pigment,portMaterial} from './port-model.js';
import {at,scatter,spread,kit,shedPair,shedEnd,shedFar,curtain,tower,SPAN,boxC} from './port-kit.js';
import {declareRole} from '../core/roles.js';

const hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
const pick=(list,h)=>new Color(list[Math.floor(h*list.length)]);
const limewash=[0xf0ebdf,0xe9e4d8,0xf1eee6,0xe8dfce,0xf3e9d2,0xeadfc6,0xe8d3a8,0xe6cfa6,0xe9d8bd,0xecc9a8,0xdfe3df,0xf4ede0];
const kiln=[0x9c3e26,0xb0482e,0xa6422a,0xba5234,0xc2623a,0xb65632,0xc86c42,0xaa4c2c,0xb66254,0x8c5a44];
const doors=[0x6e4a2c,0x7c4e2e,0x2f5a80,0x567444,0x8a3a2a,0x805738,0x3f6b74];
const cloths=[0xe2d4b8,0x9e4434,0xccae8a,0x46663c,0x345573,0xc99a3e];
const NEAR=165;

function* houses(root,close,city,ground){
  const {houseKit:{archetypes,recessMat}}=city.userData,parts=new Map();
  city.traverse(m=>{
    const [,arch,part]=/^neighborhoods:arch(\d+)-(\w+):/.exec(m.name)??[];
    if(arch!==undefined&&!m.name.endsWith(':kollytos'))parts.set(arch+part,m);
    if(m.name.startsWith('neighborhoods:lod-roofs-'))parts.set('far-roof',m);
  });
  const {plots}=portTown(),byType=new Map(),far=[],farWall=[],farRoof=[],steps=[],stone=[];
  for(const p of plots){
    yield;
    const [x,z]=p.at,c=Math.cos(p.yaw),s=Math.sin(p.yaw),w=p.width/2-.2,d=p.depth/2-.2;
    const h=(u,v)=>ground(x+c*u+s*v,z-s*u+c*v),corners=[h(-w,-d),h(w,-d),h(-w,d),h(w,d)];
    const wall=archetypes[p.arch].wall;
    if(!wall.boundingBox)wall.computeBoundingBox();
    const {min,max}=wall.boundingBox,sx=p.width/(max.x-min.x),sz=p.depth/(max.z-min.z);
    const door={0:-2.12,1:-2.04,2:-1.92,4:-2.04,5:-1.84,12:-2,13:-1.89,14:2.1,16:-1.73,17:.8}[p.arch]??0;
    const sill=h(door*sx,d+.7),floor=Math.max(sill+.3,Math.min(Math.max(...corners)+.1,sill+1.25));
    p.floor=floor;p.low=Math.min(...corners);
    const cx=-(min.x+max.x)/2*sx,cz=-(min.z+max.z)/2*sz,sy=.93+.16*hash(x,z);
    const px=x+c*cx+s*cz,pz=z-s*cx+c*cz,y=floor-.72*sy;
    const place=at(px,y,pz,p.yaw,{sx,sy,sz});
    if(!byType.has(p.arch))byType.set(p.arch,[]);
    const shade=(k,amount)=>1-amount/2+amount*hash(x*k,z+k);
    const wallC=pick(limewash,hash(z,x)).multiplyScalar(shade(3,.10)),roofC=pick(kiln,hash(z*2,x)).multiplyScalar(shade(5,.22));
    byType.get(p.arch).push({place,wallC,roofC,woodC:pick(doors,hash(z*3,x)),clothC:pick(cloths,hash(z*5,x)),stoneC:new Color(0xdccfb6).multiplyScalar(shade(7,.16))});
    // The plain twin keeps the same origin, which decides the exchange.
    const roof=archetypes[p.arch].roof;if(!roof.boundingBox)roof.computeBoundingBox();
    const eave=Math.min(max.y,roof.boundingBox.max.y-.9);
    far.push(at(px,y,pz,p.yaw,{sx:p.width,sy:eave*sy,sz:p.depth}));
    farWall.push(wallC);farRoof.push(roofC);
    const rise=floor-sill,n=Math.max(1,Math.ceil(rise/.19)-1);
    for(let i=0;i<n;i++){
      const v=p.depth/2+.02+.31*(n-i)/2,top=rise*(n-i<1?1:(i+1)/(n+1));
      const reach=.31*(n-i);
      steps.push(at(x+c*door*sx+s*(p.depth/2+reach/2),sill+top-.75,z-s*door*sx+c*(p.depth/2+reach/2),p.yaw,{sx:1.72,sy:1.5,sz:reach}));
      stone.push(new Color(0xc9b797).multiplyScalar(.9+.12*hash(x+i,z)));
    }
  }
  const get=(arch,part)=>parts.get(arch+part);
  for(const [arch,list] of byType){
    const places=list.map(h=>h.place);
    const add=(part,color,options)=>{
      const from=get(arch,part);
      if(from)close.add(scatter(`port-town:${part}-${arch}`,from.geometry,from.material,places,{colors:color&&list.map(h=>h[color]),...options}));
    };
    add('socle','stoneC',{tier:'near',reach:NEAR,cast:true});
    add('wall','wallC',{tier:'near',reach:NEAR,cast:true});
    add('roof','roofC',{tier:'near',reach:NEAR,cast:true});
    add('wood','woodC',{max:112});
    add('cloth','clothC',{max:100});
    add('covers','roofC',{max:40});
    add('shutters','woodC',{max:28});
    if(archetypes[arch].recess)close.add(scatter('port-town:recess-'+arch,archetypes[arch].recess,recessMat,places,{max:150}));
  }
  yield;
  const roof=parts.get('far-roof');
  // Base of the walls 45% below the threshold, for the falling ground.
  // Doors and shutters keep the distant fronts from reading as bare boxes.
  const [block]=kit(({wall:b})=>{
    boxC(b,0,.275,0,1,1.45,1,0,[1.16,0,0,0],{bottom:false,top:false});
    const patch=(x,y,w,h,k,tone)=>{
      const s=Math.sin(k*Math.PI/2),c=Math.cos(k*Math.PI/2),z=.504,p=(u,v)=>[c*u+s*z,v,c*z-s*u];
      b.quadP(p(x-w/2,y-h/2),p(x+w/2,y-h/2),p(x+w/2,y+h/2),p(x-w/2,y+h/2),[tone,0,0,0]);
    };
    patch(-.2,.31,.11,.36,0,.30);patch(.14,.62,.09,.15,0,.34);patch(.34,.62,.09,.15,0,.34);
    patch(.05,.68,.08,.14,1,.34);patch(-.1,.68,.08,.14,3,.34);patch(.2,.66,.08,.14,2,.34);
  });
  const gable=roof.geometry.clone().scale(1.05,.27,1.04).translate(0,.985,0);
  // Plain boxes for the distance: nothing is hung on them.
  root.add(...[scatter('port-town:far-walls',block.geometry,block.material,far,{colors:farWall,tier:'far',reach:NEAR}),
    scatter('port-town:far-roofs',gable,roof.material,far,{colors:farRoof,tier:'far',reach:NEAR})].map(mesh=>declareRole(mesh,{front:'own'})));
  yield;
  const slab=kit(({stone})=>boxC(stone,0,0,0,1,1,1,0,null,{bottom:false}))[0];
  close.add(scatter('port-town:doorsteps',slab.geometry,slab.material,steps,{colors:stone,max:70}));
}

function* yards(close,ground){
  const wall=[],cap=[],tone=[];
  for(const [[x,z],[u,v]] of portTown().walls){
    if(wall.length%64<2)yield;
    const len=Math.hypot(u-x,v-z),yaw=Math.atan2(z-v,u-x),n=Math.max(1,Math.ceil(len/6)),step=len/n;
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,a=x+(u-x)*t,b=z+(v-z)*t,dx=(u-x)/len*step/2,dz=(v-z)/len*step/2;
      const g0=ground(a-dx,b-dz),g1=ground(a+dx,b+dz),low=Math.min(g0,g1)-.4,top=Math.max(g0,g1)+1.95+.3*hash(x,z);
      wall.push(at(a,(low+top)/2,b,yaw,{sx:step+.04,sy:top-low}));
      cap.push(at(a,top,b,yaw,{sx:step+.06}));
      tone.push(new Color(0xffffff).multiplyScalar(.9+.1*hash(u,v)));
    }
  }
  yield;
  const parts=kit(({wall,roof})=>{
    boxC(wall,0,0,0,1,1,.42,0,[1.32,0,0,0],{bottom:false,top:false});
    for(const s of [-1,1])roof.quadP([-s*.5,-.02,s*.33],[s*.5,-.02,s*.33],[s*.5,.17,0],[-s*.5,.17,0],[1,0,0,0]);
  });
  for(const p of parts)close.add(scatter('port-town:yards-'+p.key,p.geometry,p.material,p.key==='roof'?cap:wall,{colors:tone,max:330}));
}

function* paving(root,close,ground){
  const cells=new Map(),near=new Map(),lift=.047;
  const strip=(pts,width)=>{
    for(let k=1;k<pts.length;k++){
      const [x,z]=pts[k-1],[u,v]=pts[k],len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len,n=Math.ceil(len/3.9);
      const key=Math.floor(x/420)+','+Math.floor(z/420);
      if(!cells.has(key))cells.set(key,new MeshBuilder());
      const b=cells.get(key),lanes=width>7?4:2,cross=[-width/2-.3,...Array.from({length:lanes+1},(_,i)=>width*(i/lanes-.5)),width/2+.3];
      const row=t=>cross.map((o,i)=>{
        const a=x+tx*t-tz*o,c=z+tz*t+tx*o;
        return [a,ground(a,c)+(i===0||i===cross.length-1?-.12:lift),c];
      });
      let prev=row(0);
      for(let i=1;i<=n;i++){
        const next=row(len*i/n);
        for(let j=1;j<cross.length;j++){
          const edge=j===1||j===cross.length-1;
          b.quadP(prev[j-1],prev[j],next[j],next[j-1],[edge?.7:.95+.08*hash(x+i,j),0,0,0]);
        }
        prev=next;
      }
    }
  };
  for(const s of portTown().streets){yield;strip([grid(...s.from),grid(...s.to)],s.width)}
  strip(HILL_ROAD.pts,HILL_ROAD.width);
  // Flags from the kerb to the wall, before every house and down the side of
  // those that stand on a corner.
  const flags=({i0,i1,s0,s1},rows)=>{
    const [x,z]=grid(i0,s0),key=Math.floor(x/420)+','+Math.floor(z/420);
    if(!cells.has(key))cells.set(key,new MeshBuilder());
    const spot=Math.floor(x/150)+','+Math.floor(z/150);
    if(!near.has(spot))near.set(spot,new MeshBuilder());
    const fine=near.get(spot),n=Math.max(1,Math.round((i1-i0)/(rows?1.25:.8))),m=Math.max(1,Math.round((s1-s0)/(rows?.8:1.25)));
    const p=(i,s,o)=>{const [a,c]=grid(i,s);return [a,ground(a,c)+o,c]};
    const quad=(i,j,s,t,o,aux,b=fine)=>b.quadP(p(i,s,o),p(i,t,o),p(j,t,o),p(j,s,o),aux);
    for(let q=0;q<n;q++)for(let k=0;k<m;k++){
      const shift=(hash(k+q*7,x)-.5)*.2,I=(i1-i0)/n,S=(s1-s0)/m,g=.012;
      quad(i0+I*(q+(q&&!rows?shift:0))+g,i0+I*(q+1+(q<n-1&&!rows?shift:0))-g,s0+S*k+g,s0+S*(k+1)-g,.088,[1.08+.26*hash(k+q*3,z),0,.5*hash(z,k),0]);
    }
    // Dark joints near by; from afar one plain slab under them.
    quad(i0,i1,s0-.02,s1+.02,.072,[.6,0,0,0]);
    quad(i0,i1,s0-.02,s1+.02,.05,[1.16,0,.2,0],cells.get(key));
  };
  for(const f of portTown().fronts){yield;flags(f,false)}
  for(const f of portTown().flanks){yield;flags(f,true)}
  const [name,color,rough]=finish.street;
  for(const [list,group,max] of [[cells,root],[near,close,260]])for(const [key,b] of list){
    yield;
    const mesh=new Mesh(pigment(b.geometry(),color),portMaterial(name,rough));
    mesh.name='port-town:paving-'+key;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    if(max){mesh.name='port-town:flags-'+key;mesh.userData.streetDetailMaxDist=max}
    group.add(mesh);
  }
}

// What a household or a workshop keeps by its door, beside the way in.
function doorways(close,ground){
  const sets=['jars','bench','timberBench','drying','wool','washing','woodPile','sacks','mill','pots','baskets','cookStand','pithos','nets','ladder'],lists=new Map();
  for(const p of portTown().plots){
    const h=hash(p.at[0]*3.1,p.at[1]);
    if(h>(p.main?.62:.40))continue;
    const kind=sets[Math.floor(hash(p.at[1]*1.7,p.at[0])*sets.length)],c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    const side=p.arch===14||p.arch===17?-1:1,u=side*(p.width/2-1.15),v=p.depth/2+.03,x=p.at[0]+c*u+s*v,z=p.at[1]-s*u+c*v;
    if(!lists.has(kind))lists.set(kind,[]);
    lists.get(kind).push(at(x,ground(x+.4*s,z+.4*c)+.085,z,p.yaw));
  }
  const material=kitMaterial();
  for(const [kind,list] of lists)close.add(scatter('port-town:door-'+kind,surfaced(frontModel(standing,kind,1)),material,list,{max:62,cast:true}));
}

// The city's cobbles and kerbs, cut a section at a time around the walker.
function cobbles(root,ground){
  const all=townRuns(),parts=sections(all),built=new Map(),cells=new Map(),near=new Map();
  for(const p of parts){const k=Math.floor(p.x/90)+','+Math.floor(p.z/90);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)}
  for(const r of all)near.set(r,all.filter(o=>o!==r&&Math.abs(o.origin[0]-r.origin[0])+Math.abs(o.origin[1]-r.origin[1])<o.length+r.length+30));
  const material=declareFinish(new MeshStandardMaterial({name:'stone:street-limestone',vertexColors:true,roughness:.86}),{kind:'stone',variant:'streetStone',tinted:true});
  return (x,z)=>{
    for(const [p,mesh] of built)if(Math.hypot(p.x-x,p.z-z)>94){root.remove(mesh);mesh.geometry.dispose();built.delete(p)}
    let best,least=74;
    const a=Math.floor(x/90),b=Math.floor(z/90);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(const p of cells.get(i+','+j)??[]){
      const d=Math.hypot(p.x-x,p.z-z);
      if(d<least&&!built.has(p)){least=d;best=p}
    }
    if(!best)return;
    const mesh=new Mesh(cutStones(best,near.get(best.run),ground),material);
    mesh.name='stone-street:'+best.id;
    mesh.receiveShadow=true;mesh.castShadow=mesh.userData.castShadow=false;
    root.add(mesh);built.set(best,mesh);
  };
}

// Stretches of wall in level steps, with a tower about every sixty metres.
export function circuitPlan(ground){
  const walls=[],towers=[];
  for(const {pts,id} of PORT_CIRCUIT)for(let k=1;k<pts.length;k++){
    const [x,z]=pts[k-1],[u,v]=pts[k],len=Math.hypot(u-x,v-z),n=Math.max(1,Math.round(len/SPAN)),yaw=Math.atan2(z-v,u-x);
    // The circuits run with the town on the left hand or on the right.
    const side=/north/.test(id)?1:id==='circuit-east'?0:1,face=yaw+side*Math.PI;
    const every=Math.max(1,Math.round(len/60));
    for(let i=0;i<=every;i++)if(i||k===1){
      const a=x+(u-x)*i/every,b=z+(v-z)*i/every;
      towers.push([a,Math.min(ground(a-3,b),ground(a+3,b),ground(a,b-3),ground(a,b+3)),b,face]);
    }
    for(let i=0;i<n;i++){
      const p=t=>[x+(u-x)*t/n,z+(v-z)*t/n],[a,b]=p(i+.5);
      walls.push([a,Math.max(.4,(ground(...p(i))+ground(...p(i+1)))/2),b,face,len/n/SPAN]);
    }
  }
  return {walls,towers};
}

function* sheds(root,close,ground){
  const pairs=[],ends=[];
  for(const f of PORT_FEATURES)if(f.kind==='shipsheds'){
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),put=(list,u,v,y=0,o)=>list.push(at(f.shore[0]+c*u+s*v,y,f.shore[1]-s*u+c*v,f.yaw,o));
    for(let i=0;i<f.count/2;i++)put(pairs,(2*i+1)*bay-f.span/2,0);
    put(ends,f.span/2,0);
  }
  for(const m of spread('port:shed',shedPair(),pairs,{tier:'near',reach:150,cast:true}))close.add(m);
  yield;
  for(const m of spread('port:shed-end',shedEnd(),ends,{max:260}))close.add(m);
  yield;
  for(const m of spread('port:shed-far',shedFar(),pairs,{tier:'far',reach:150}))root.add(m);
  // Oars and masts were kept in stores, apart from the drawn-up hulls.
  yield;
  const slips=slippedShips().map(o=>at(o.x,o.y,o.z,o.yaw,{pitch:Math.atan(1/12)}));
  const hull=[trireme(true)];yield;hull.push(trireme(false));yield;
  for(const m of spread('port:slipped-trireme',hull[0],slips,{tier:'near',reach:34,cast:true}))close.add(m);
  yield;
  for(const m of spread('port:slipped-far',hull[1],slips,{tier:'far',reach:34,max:150,cast:true}))close.add(m);
  return hull;
}

/**
 * Yields after each part, so that it can be built while the picture moves.
 * older: {loads,animals}, asked each frame. True where the older crowd walks the
 * wharves, whose porters need their loads drawn here, and where no animals move.
 */
export function* portTownSteps(city,ground,older={loads:true,animals:true}){
  const root=new Group(),close=new Group(),craft=new Group();
  root.name='Piraeus · town and circuit';
  close.name='near detail';
  // Small craft also lie on the open strand of Phaleron, outside the town.
  craft.name='small craft';
  root.add(close,craft);
  yield* houses(root,close,city,ground);yield;
  yield* yards(close,ground);yield;
  yield* paving(root,close,ground);yield;
  doorways(close,ground);yield;
  yield* portPlaces(root,close,ground);yield;
  const hull=yield* sheds(root,close,ground);yield;
  const lay=cobbles(close,ground);yield;
  const harbour=yield* harbourWorks(root,close,craft,ground);yield;
  const beach=yield* zeaBeach(close,ground,hull);yield;
  let carry=null;
  const flock=portAnimals(close,ground);yield;
  const {walls,towers}=circuitPlan(ground);yield;
  for(const m of spread('port:circuit',curtain(),walls.map(([x,y,z,yaw,sx])=>at(x,y,z,yaw,{sx})),{cast:true}))root.add(m);
  yield;
  for(const m of spread('port:tower',tower(),towers.map(([x,y,z,yaw])=>at(x,y,z,yaw)),{cast:true}))root.add(m);
  yield;
  root.userData.counts={houses:portTown().plots.length,walls:walls.length,towers:towers.length};
  // Nothing of this shows from a street in Athens, and only its outline from
  // the Acropolis or the road.
  root.userData.update=(eye,origin,time)=>{
    const x=eye.x-origin.x,y=eye.y-origin.y,z=eye.z-origin.z;
    const d=Math.hypot(Math.max(-8500-x,0,x+5500),Math.max(2350-z,0,z-4300));
    root.visible=d<2800||y>95;
    close.visible=d<450;
    craft.visible=d<450||Math.hypot(Math.max(-4000-x,0,x+2800),Math.max(3600-z,0,z-4500))<450;
    if(d<60&&y<130)lay(x,z);
    if(close.visible){harbour(time);beach(time,x,z);if(older.loads)(carry??=portLoads(close))(time,x,z);if(older.animals&&d<120&&y<130)flock()}
  };
  return root;
}
