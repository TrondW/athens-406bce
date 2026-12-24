// Two open bays at the edge of each gate yard. Offsets are measured
// inwards and across the approach, with the open side facing local +Z.
import {Float32BufferAttribute,Group,Mesh,TorusGeometry} from 'three/webgpu';
import {MeshBuilder,boxC,cylinder,quadOut,triOut} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {RNG} from '../core/rng.js';
import {itonianOffering} from '../world/field-reserves.js';
import {gateAxis} from './gate-parking.js';

// The plots immediately inside Dipylon and the Sacred Gate are already
// occupied by houses, trees and the paved approach to the cemetery.
const yards={
  // Behind the hero's plot (world/home-site.js), towards the road.
  dipylon:   [49.7,-26.1,-1.35],
  acharnian: [30,-24,0],
  diochares: [26,-20,0],
  phaleric:  [26,-20,0],
  piraeus:   [26,-21,0],
  sacred:    [37,6,0],
};
const posts=[-3.65,0,3.65],rear=-1.90,front=1.90,troughZ=3.08;

// The two Kerameikos yards were fitted on a line to the Acropolis. The rest
// are set square to the wall.
export {gateAxis};
export function gateYard(id,gx,gz){
  const [s,c]=gateAxis(id,gx,gz),[inward,across,turn]=yards[id];
  return {id,x:gx-inward*s+across*c,z:gz-inward*c-across*s,rotY:Math.atan2(-s,-c)+turn};
}

export function shelterObstacles(world,site,ground){
  const y=ground(site.x,site.z);
  const block=(u,v,w,d,h)=>world._addLocalOBB(site,u,v,w,d,y-1,y+h,'prop:gate-stable');
  block(0,rear,3.85,.20,3);
  for(const side of [-1,1])block(side*1.825,rear+.365,.905,.315,1.89);
  for(const x of posts){
    block(x,front,.19,.19,3.8);
    block(x,0,.075,1.80,1.64);
  }
  block(0,troughZ,1.06,.445,1.08);
  if(site.id==='phaleric'){
    const {x,z,halfW,halfD}=itonianOffering;
    const level=ground(x,z);
    world._addLocalOBB(itonianOffering,0,0,halfW,halfD,level-.5,level+1.4,'prop:itonian-offering');
  }
}

// The bin rests on brackets fixed into the back boards. The sloped
// lattice holds the hay in place but leaves room to pull a mouthful.
function manger(wood,feed,x,sill,rng){
  wood.push().translate(x,sill,rear);
  boxC(wood,0,.156,.232,1.782,.069,.38,.006);
  for(const side of [-1,1]){
    const u=.834*side;
    boxC(wood,u,.066,.196,.095,.142,.214,.007);
    boxC(wood,u,.413,.101,.094,.829,.095,.005);
    boxC(wood,u,.791,.366,.07,.069,.519,.005);
    boxC(wood,u,.477,.271,.059,.054,.349,.004);
  }
  boxC(wood,0,.794,.616,1.803,.079,.083,.006);
  for(let i=-5;i<=5;i++){
    wood.push().translate(i*.167,.477,.497).rotateX(.35);
    boxC(wood,0,0,0,.047,.666,.058,.004);
    wood.pop();
  }
  wood.pop();
  feed.push().translate(x,sill,rear);
  // Curled stems of differing lengths spread from the bottom of the bin,
  // with shorter bunches where the fodder has already been eaten.
  const peak=rng.range(-.56,.56),height=rng.range(.58,.88);
  for(let i=0;i<260;i++){
    const u=rng.range(-.784,.784),v=rng.range(.087,.349);
    const a=rng.range(-.123,.123),b=rng.range(-.03,.226);
    const h=height+rng.range(-.15,.13)-.17*Math.abs(u-peak);
    const width=rng.range(.007,.019);
    const hue=rng.range(.64,1.26);
    const p=(t,side)=>[u+a*t*t+side*width*(1-.72*t),.188+h*t,v+b*t*t];
    for(const [lo,hi,shade] of [[0,.68,.52],[.68,1,.94]]){
      const k=shade*hue;
      feed.quadP(p(lo,-1),p(lo,1),p(hi,1),p(hi,-1),[.46*k,.289*k,.095*k]);
    }
  }
  feed.pop();
}

// Dragged stems accumulate against the rails and below the racks. Bend
// each one over the terrain and press the broken end into the soil.
function scatteredHay(feed,soil,rng){
  for(const side of [-1,1])for(let i=0;i<145;i++){
    const [u,v]=i<71?[1.80+rng.range(-1.06,1.06),-1.17+rng.range(0,.93)]:
      i<111?[rng.pick([.46,3.19])+rng.range(-.23,.23),rng.range(-1.18,1.72)]:
        [rng.range(1.29,2.83),rng.range(.72,3.17)];
    const angle=rng.range(-1.38,1.45),s=Math.sin(angle),c=Math.cos(angle);
    const span=rng.range(.073,.284),width=rng.range(.002,.006),curl=rng.range(-.023,.023);
    const point=(t,w,h)=>{
      const bend=curl*t*t+w*width;
      const x=u*side+s*span*t+c*bend,z=v+c*span*t-s*bend;
      return [x,soil(x,z)+h,z];
    };
    const tip=point(1,0,rng.range(.001,.018)),rise=rng.range(.003,.011);
    const a=point(0,-1,-.001),b=point(0,1,-.001);
    const l=point(.55,-1,rise),r=point(.55,1,rise);
    const tone=rng.range(.61,1.19);
    feed.quadP(a,b,r,l,[.35*tone,.21*tone,.071*tone]);
    feed.triP(l,r,tip,[.51*tone,.34*tone,.128*tone]);
  }
}

// Closed hewn basin with a rounded coping, battered sides and a sloping
// inner wall. The water edge terminates inside that wall below the rim.
export function wateringTrough(stone,water,groundY=0,centre=0){
  const y=groundY+.68;
  const ring=(a,b,h)=>{
    const r=Math.min(.115,b*.35);
    return [[-a+r,b],[a-r,b],[a,b-r],[a,r-b],[a-r,-b],[r-a,-b],[-a,r-b],[-a,b-r]]
      .map(([x,z])=>[x,h,centre+z]);
  };
  const foot=ring(.94,.36,y-.96);
  const rim=ring(1.03,.417,y);
  const levels=[foot,ring(.94,.36,y-.48),ring(1.045,.43,y-.14),
    ring(1.055,.44,y-.115),ring(1.055,.44,y-.025),rim,
    ring(.93,.312,y),ring(.91,.292,y-.025),ring(.845,.236,y-.395),ring(.82,.215,y-.42)];
  const floor=levels.at(-1),wet=ring(.908,.291,y-.079);
  // Rings run counter-clockwise as seen from above.
  for(let i=0;i<foot.length;i++){
    const j=(i+1)%foot.length;
    for(let k=1;k<levels.length;k++){
      const a=levels[k-1],b=levels[k];
      stone.quadP(a[i],a[j],b[j],b[i]);
    }
    stone.triP([0,foot[0][1],centre],foot[j],foot[i]);
    stone.triP([0,floor[0][1],centre],floor[i],floor[j]);
    water.triP([0,wet[0][1],centre],wet[i],wet[j]);
  }
}

// The rear eave sheds rain behind the stable. Pans bed on the boarding,
// and the half-round covers project over the ends of the rafters.
const slope=.17;
function leanTo(wood,roof,y){
  const angle=-Math.atan(slope),span=2.48/Math.cos(angle);
  wood.push().translate(0,y,0).rotateX(angle);
  for(let i=-6;i<=6;i++)boxC(wood,i*.644,.068,0,.112,.158,2*span-.055,.008);
  for(let i=0;i<20;i++)boxC(wood,0,.17,(i-9.5)*span/10,8.25,.047,span/10-.003,.002);
  wood.pop();
  roof.push().translate(0,y,0).rotateX(angle);
  boxC(roof,0,.214,0,8.34,.046,2*span,.008);
  for(let row=-10;row<=10;row++){
    const x=row*.409,L=span+.023;
    const edge=(k,z)=>[x+.072*Math.cos(k*Math.PI/6),.235+.063*Math.sin(k*Math.PI/6),z];
    for(let j=0;j<6;j++){
      quadOut(roof,edge(j,-L),edge(j,L),edge(j+1,L),edge(j+1,-L),[0,1,0]);
      for(const z of [-L,L])triOut(roof,[x,.235,z],edge(j,z),edge(j+1,z),[0,0,z]);
    }
    roof.quadP(edge(0,L),edge(6,L),edge(6,-L),edge(0,-L));
  }
  roof.pop();
}

export function gateShelter(site,ground,materials){
  const group=new Group();
  group.name='gate-stable:'+site.id;
  const c=Math.cos(site.rotY),s=Math.sin(site.rotY),y=ground(site.x,site.z);
  group.position.set(site.x,y,site.z);
  group.rotation.y=site.rotY;
  const soil=(u,v)=>ground(site.x+c*u+s*v,site.z-s*u+c*v)-y;
  const stone=new MeshBuilder(),timber=new MeshBuilder(),iron=new MeshBuilder();
  const roof=new MeshBuilder(),water=new MeshBuilder();
  const feed=new MeshBuilder(),rng=new RNG('fodder-'+site.id);
  const beam=2.78+Math.max(...posts.map(x=>soil(x,rear)))-rear*slope;
  const ring=new TorusGeometry(.073,.012,6,16);
  for(const z of [rear,front]){
    const joint=beam+z*slope-.201;
    boxC(timber,0,joint+.101,z,8.04,.202,.219,.009);
    for(const x of posts){
      const base=soil(x,z),seat=base+.2;
      boxC(stone,x,base-.013,z,.38,.332,.38,.017);
      boxC(stone,x,seat-.026,z,.342,.054,.342,.007);
      boxC(timber,x,(seat+joint)/2,z,.194,joint-seat,.202,.009);
      // Knee braces are housed into the post and the underside of the tie.
      for(const side of [-1,1]){
        if(x*side>0)continue;
        timber.push().translate(x+side*.374,joint-.32,z).rotateZ(side*Math.PI/4);
        boxC(timber,0,0,0,.892,.122,.128,.006);
        timber.pop();
      }
      if(z===front){
        iron.push().translate(x,base+1.165,z+.165);
        iron.merge(ring);
        iron.translate(0,.046,0).rotateX(Math.PI/2);
        cylinder(iron,.016,.016,-.09,.038,10);
        cylinder(iron,.033,.033,.038,.055,10,{capTop:true,capBottom:true});
        iron.pop();
      }
    }
  }
  ring.dispose();
  // A low stone sill protects the back boards from soil and splash.
  for(const side of [-1,1]){
    const x=side*1.825,top=.55+Math.max(soil(0,rear),soil(2*x,rear));
    for(let i=-1;i<=1;i++){
      const u=x+i*1.09,base=Math.min(soil(u-.55,rear),soil(u+.55,rear))-.14;
      boxC(stone,u,(base+top)/2,rear,1.09,top-base,.302,.012);
    }
    const count=Math.floor((beam+rear*slope-top-.265)/.202);
    for(let i=0;i<count;i++)
      boxC(timber,x,top+.115+i*.202,rear,3.47,.174,.085,.006);
    manger(timber,feed,x,top,rng);
  }
  for(const x of posts){
    const high=Math.max(soil(x,rear),soil(x,front));
    for(const h of [.66,1.16])boxC(timber,x,high+h,0,.117,.15,3.62,.008);
  }
  leanTo(timber,roof,beam);
  wateringTrough(stone,water,soil(0,troughZ),troughZ);
  scatteredHay(feed,soil,rng);
  for(const [key,parts] of Object.entries({stone,timber,roof,iron,water,feed})){
    const geo=parts.geometry();
    ensureStoneUV(geo);
    if(key==='feed'){
      const a=geo.attributes.aux,rgb=new Float32Array(3*a.count);
      for(let i=0;i<a.count;i++){
        rgb[3*i]=a.getX(i);
        rgb[3*i+1]=a.getY(i);
        rgb[3*i+2]=a.getZ(i);
      }
      geo.setAttribute('color',new Float32BufferAttribute(rgb,3));
    }
    geo.deleteAttribute('aux');
    const mesh=new Mesh(geo,materials[key]);
    mesh.name='gate-stable-'+key;
    mesh.castShadow=mesh.userData.castShadow=key!=='water';
    mesh.receiveShadow=true;
    mesh.userData.streetDetailMaxDist=key==='iron'||key==='feed'?65:165;
    group.add(mesh);
  }
  return group;
}
