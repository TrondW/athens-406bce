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
import {afloat} from './boats-afloat.js';
import {portTown,townRuns,townDoors,treadTop,FLIGHT,PORT_CIRCUIT,HILL_ROAD} from '../geo/port-town.js';
import {finish,pigment,portMaterial,trodden} from './port-model.js';
import {at,scatter,spread,kit,shedPair,shedEnd,shedFar,curtain,tower,SPAN,boxC} from './port-kit.js';
import {declareRole} from '../core/roles.js';

const hash=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
const pick=(list,h)=>new Color(list[Math.floor(h*list.length)]);
const limewash=[0xf0ebdf,0xe9e4d8,0xf1eee6,0xe8dfce,0xf3e9d2,0xeadfc6,0xe8d3a8,0xe6cfa6,0xe9d8bd,0xecc9a8,0xdfe3df,0xf4ede0];
const kiln=[0x9c3e26,0xb0482e,0xa6422a,0xba5234,0xc2623a,0xb65632,0xc86c42,0xaa4c2c,0xb66254,0x8c5a44];
const doors=[0x6e4a2c,0x7c4e2e,0x2f5a80,0x567444,0x8a3a2a,0x805738,0x3f6b74];
const cloths=[0xe2d4b8,0x9e4434,0xccae8a,0x46663c,0x345573,0xc99a3e];
const NEAR=165;

const COURSE=.17;
// One tread of a flight, k treads deep, its top at 0: a slab with a worn edge that overhangs a little, on a course of
// cut blocks. The lowest one goes on down into the ground. The joints of one course lie over the blocks of the next.
const stoneTread=(k,foot)=>kit(({stone})=>{
  const W=FLIGHT.width,D=FLIGHT.tread*k,hid={bottom:false,top:false},tone=(i,j)=>[.93+.11*hash(3.7*i+k,j+.5),0,0,0];
  const cuts=(j,size)=>{const m=Math.max(1,Math.round(D/size)),l=[D/2];for(let i=1;i<m;i++)l.push(D/2-(i-(j%2?.32:0)+.07*hash(i+k,j))*D/m);return [...l,-D/2]};
  const slabs=cuts(k,.92);
  for(let i=1;i<slabs.length;i++){const a=slabs[i-1]-(i>1?.004:0),b=slabs[i];boxC(stone,0,-.026,(a+b)/2+(i>1?0:.007),W+.028,.052,a-b+(i>1?0:.014),.007,tone(i,9),null)}
  for(let j=0;j<(foot?5:1);j++){
    const top=j?-COURSE-(j-1)*.3:-.052,high=j?.3:COURSE-.052,z=cuts(k+j,.62),x=(j+k)%2?.17:-.21;
    for(let i=1;i<z.length;i++)for(const [l,r,q] of [[-W/2,x-.004,0],[x+.004,W/2,1]]){
      const a=z[i-1]-(i>1?.004:0),b=z[i]+(i<z.length-1?.004:0);boxC(stone,(l+r)/2,top-high/2,(a+b)/2,r-l,high-.006,a-b,.009,tone(i+4*q,j),null);
    }
  }
  // What one sees in the joints.
  const deep=foot?COURSE+1.2:COURSE;boxC(stone,0,-.03-(deep-.03)/2,0,W-.05,deep-.03,D-.05,0,[.45,0,0,0],hid);
});
/** How a house type stands on its plot: origin, scales and floor. The trees ask this too (tree-room.js). */
export function houseSeat(p,wall,ground){
  const [x,z]=p.at,o=townDoors(ground).plots.get(p),{c,s}=o;
  if(!wall.boundingBox)wall.computeBoundingBox();
  const {min,max}=wall.boundingBox,sx=p.width/(max.x-min.x),sz=p.depth/(max.z-min.z);
  const cx=-(min.x+max.x)/2*sx,cz=-(min.z+max.z)/2*sz,sy=.93+.16*hash(x,z);
  return {x:x+c*cx+s*cz,y:o.floor-.72*sy,z:z-s*cx+c*cz,sx,sy,sz,max,o};
}
function* houses(root,close,city,ground){
  const {houseKit:{archetypes,recessMat}}=city.userData,parts=new Map();
  city.traverse(m=>{
    const [,arch,part]=/^neighborhoods:arch(\d+)-(\w+):/.exec(m.name)??[];
    if(arch!==undefined&&!m.name.endsWith(':kollytos'))parts.set(arch+part,m);
    if(m.name.startsWith('neighborhoods:lod-roofs-'))parts.set('far-roof',m);
  });
  const {plots}=portTown(),byType=new Map(),far=[],farWall=[],farRoof=[],steps=new Map();
  for(const p of plots){
    yield;
    const {x:px,y,z:pz,sx,sy,sz,max,o}=houseSeat(p,archetypes[p.arch].wall,ground),[x,z]=p.at,{c,s,floor}=o;
    p.floor=floor;p.low=o.low;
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
    for(const f of o.flights)for(let i=0;i<f.n;i++){
      const {door,n,side}=f,rise=treadTop(f,1)-treadTop(f,0),y=treadTop(f,i),colour=new Color(0xd6cab2).multiplyScalar(.93+.1*hash(x,z));
      const lay=(k,foot,place)=>{const key=(foot?'foot-':'')+k;if(!steps.has(key))steps.set(key,{places:[],colors:[]});const l=steps.get(key);l.places.push(place);l.colors.push(colour)};
      if(side){ // along the wall: six treads' depth of landing, then the flight
        const k=6+n-1-i,u=door+side*(FLIGHT.tread*k-FLIGHT.landing)/2,v=p.depth/2+FLIGHT.narrow/2,seat=y=>at(x+c*u+s*v,y,z-s*u+c*v,p.yaw+side*Math.PI/2,{sx:FLIGHT.narrow/FLIGHT.width,sy:rise/COURSE});
        lay(k,!i,seat(y));
        // Under the landing the ground lies lower still.
        if(!i)for(let deep=1.3;deep<f.drop-(f.floor-y);deep+=1.3)lay(k,true,seat(y-deep*rise/COURSE));
        continue;
      }
      const reach=FLIGHT.tread*(n-i);
      lay(n-i,!i,at(x+c*door+s*(p.depth/2+reach/2),y,z-s*door+c*(p.depth/2+reach/2),p.yaw,{sy:rise/COURSE}));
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
  for(const [key,{places,colors}] of steps){
    const foot=key.startsWith('foot-'),[tread]=stoneTread(+key.replace('foot-',''),foot);
    close.add(scatter('port-town:doorsteps-'+key,tread.geometry,tread.material,places,{colors,max:70}));
  }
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
    // Closed below and at the ends, or the sky shows between the coping and the wall.
    roof.quadP([-.5,-.02,-.33],[.5,-.02,-.33],[.5,-.02,.33],[-.5,-.02,.33],[.55,0,0,0]);
    for(const s of [-1,1])roof.quadP([s*.5,-.02,s*.33],[s*.5,-.02,-s*.33],[s*.5,.17,0],[s*.5,.17,0],[.9,0,0,0]);
  });
  for(const p of parts)close.add(scatter('port-town:yards-'+p.key,p.geometry,p.material,p.key==='roof'?cap:wall,{colors:tone,max:330}));
}

function* paving(root,close,ground){
  const cells=new Map(),near=new Map(),lift=.047;
  const strip=(pts,width)=>{
    for(let k=1;k<pts.length;k++){
      const [x,z]=pts[k-1],[u,v]=pts[k],len=Math.hypot(u-x,v-z),tx=(u-x)/len,tz=(v-z)/len;let n=Math.ceil(len/3.9);
      // Pieces short enough to lie on the ground, not to bridge its hollows.
      const off=n=>{let most=0;for(let i=0;i<n;i++)for(const o of [-width/2,0,width/2]){const g=t=>ground(x+tx*t-tz*o,z+tz*t+tx*o);most=Math.max(most,Math.abs(g(len*(i+.5)/n)-(g(len*i/n)+g(len*(i+1)/n))/2))}return most};
      while(n<len/1.2&&off(n)>.012)n*=2;
      const key=Math.floor(x/420)+','+Math.floor(z/420);
      if(!cells.has(key))cells.set(key,new MeshBuilder());
      const b=cells.get(key),lanes=width>7?4:2,cross=[-width/2-.3,...Array.from({length:lanes+1},(_,i)=>width*(i/lanes-.5)),width/2+.3];
      const row=t=>cross.map((o,i)=>{
        const a=x+tx*t-tz*o,c=z+tz*t+tx*o;
        return [a,ground(a,c)+(i===0||i===cross.length-1?-.12:lift),c];
      });
      trodden(b,n,i=>row(len*i/n));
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
    const long=rows?i1-i0:s1-s0,parts=Math.max(1,Math.round(long/2.4));
    for(let q=0;q<parts;q++){
      const u=q/parts,v=(q+1)/parts,at=rows?[i0+long*u,i0+long*v,s0-.02,s1+.02]:[i0,i1,s0-.02+(long+.04)*u,s0-.02+(long+.04)*v];
      quad(...at,.072,[.6,0,0,0]);
      quad(...at,.05,[1.16,0,.2,0],cells.get(key));
    }
  };
  for(const f of portTown().fronts){yield;flags(f,false)}
  for(const f of portTown().flanks){yield;flags(f,true)}
  // The bed of a street is trodden earth and gravel, the flags before the houses are stone.
  for(const [list,group,max] of [[cells,root],[near,close,260]])for(const [key,b] of list){
    yield;
    const [name,color,rough]=list===cells?finish.street:finish.flags;
    const mesh=new Mesh(pigment(b.geometry(),color),portMaterial(name,rough));
    mesh.name='port-town:paving-'+key;
    mesh.receiveShadow=true;
    mesh.castShadow=mesh.userData.castShadow=false;
    if(max){mesh.name='port-town:flags-'+key;mesh.userData.streetDetailMaxDist=max}
    group.add(mesh);
  }
}

/** What a household or a workshop keeps by its door, beside the way in and clear of the steps up to it. */
export function doorGoods(ground){
  const sets=['jars','bench','timberBench','drying','wool','washing','woodPile','sacks','mill','pots','baskets','cookStand','pithos','nets','ladder'],out=[],{plots}=townDoors(ground);
  for(const p of portTown().plots){
    const h=hash(p.at[0]*3.1,p.at[1]);
    if(h>(p.main?.62:.40))continue;
    const kind=sets[Math.floor(hash(p.at[1]*1.7,p.at[0])*sets.length)],c=Math.cos(p.yaw),s=Math.sin(p.yaw),half=standing[kind][0]+.08;
    // Along the front, from the middle: where each flight of steps begins and ends.
    const flights=(plots.get(p)?.flights??[]).map(f=>f.side?[f.door-f.side*FLIGHT.landing/2,f.door+f.side*(FLIGHT.landing/2+FLIGHT.tread*(f.n-1))].sort((a,b)=>a-b):[f.door-FLIGHT.width/2,f.door+FLIGHT.width/2]);
    const wish=(p.arch===14||p.arch===17?-1:1)*(p.width/2-1.15),most=p.width/2-half-.1,free=u=>Math.abs(u)<=most+.4&&flights.every(([a,b])=>u+half<a||u-half>b);
    // Its own place if that is free; else the nearest along the wall that is, hard by a step or at the corner.
    const u=free(wish)?wish:[-most,most,...flights.flatMap(([a,b])=>[a-half-.02,b+half+.02])].filter(v=>Math.abs(v)<=most&&free(v)).sort((a,b)=>Math.abs(a-wish)-Math.abs(b-wish))[0];
    if(u===undefined)continue; // no room at this door
    const v=p.depth/2+.03,x=p.at[0]+c*u+s*v,z=p.at[1]-s*u+c*v;
    out.push({kind,x,y:ground(x+.4*s,z+.4*c)+.085,z,yaw:p.yaw,u,half,flights});
  }
  return out;
}
function doorways(close,ground){
  const lists=new Map(),material=kitMaterial();
  for(const g of doorGoods(ground)){if(!lists.has(g.kind))lists.set(g.kind,[]);lists.get(g.kind).push(at(g.x,g.y,g.z,g.yaw))}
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
  const here={x:0,y:0,z:0};
  root.userData.update=(eye,origin,time)=>{
    const x=eye.x-origin.x,y=eye.y-origin.y,z=eye.z-origin.z;
    const d=Math.hypot(Math.max(-8500-x,0,x+5500),Math.max(2350-z,0,z-4300));
    root.visible=d<2800||y>95;
    close.visible=d<450;
    craft.visible=d<450||Math.hypot(Math.max(-4000-x,0,x+2800),Math.max(3600-z,0,z-4500))<450;
    if(craft.visible){here.x=x;here.y=y;here.z=z;afloat().update(time,here)}
    if(d<60&&y<130)lay(x,z);
    if(close.visible){harbour(time);beach(time,x,z);if(older.loads)(carry??=portLoads(close))(time,x,z);if(older.animals&&d<120&&y<130)flock()}
  };
  return root;
}
