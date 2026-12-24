// Young, Hesperia 20 (1951), pp. 202–209, 217–219 and fig. 11, upper.
// Metres from the NW corner of C. Coordinates are fitted, see
// docs/INDUSTRIAL_HOUSES.md for the measurements and interpolations.
import {declareWare} from '../materials/finish.js';
import {Group,Mesh,MeshStandardMaterial,Float32BufferAttribute} from 'three/webgpu';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {mulberry32} from '../core/rng.js';
import {RectIndex} from '../core/rect-index.js';
import {buildSocle} from './house-socle.js';
import {furnish,fittingSize} from './home-fittings.js';
import {industrialGoods} from './home-plans.js';
import {pictureGoods} from './picture-rooms.js';
import {clayFloorMaterial,tintFloor} from '../materials/mortar.js';
import {paintHouse} from './room-paint.js';
import {c4South,c6Pans,layCStones,panFall,panRise,panHalf,panLimits} from './industrial-masonry.js';

const rotY=-.49,c=Math.cos(rotY),s=Math.sin(rotY);
export const industrialPoint=(x,z)=>[-474.5+x*c+z*s,-205-x*s+z*c];
function site(name,l,r,n,b){
  const [cx,cz]=industrialPoint((l+r)/2,(n+b)/2);
  return {name,id:'agora-industrial-'+name.toLowerCase(),cx,cz,rotY,halfW:(r-l)/2,halfD:(b-n)/2};
}
const sites=[site('C',-.31,17.37,-1.58,17.28),site('D',5.42,19.54,-11.42,-.18)];
const reserve=new RectIndex();
// A returning external stair on a nearby domestic template otherwise
// runs into the SE corner. Reserve its approach as well as the roof.
const [apronX,apronZ]=industrialPoint(15,20);
reserve.add(apronX,apronZ,2.8,3.15,rotY);
for(const {cx,cz,halfW,halfD} of sites)
  reserve.add(cx,cz,halfW+2,halfD+2.8,rotY);
export function reservesIndustrial(x,z,yaw,halfW,halfL){
  return Math.hypot(x+469,z+199)<25+Math.hypot(halfW,halfL)&&
    reserve.overlaps(x,z,halfW,halfL,yaw);
}

function courts(ground){
  const datum=ground(...industrialPoint(5.45,-.4))+1.58;
  return sites.map((site,i)=>{
    const floorY=datum-(i?.16:0);
    return {...site,floorY,minY:floorY-3.5,maxY:floorY+4.73};
  });
}

// Room numbers are those of the first-period plan. Openings are given as
// distance to centre from the start of the wall, clear cut, connected spaces,
// and level above the corresponding court. Only C3 and C9 have measured
// 1.10 m openings. C12 retains a separate street entrance.
const north=x=>-.073*x,south=x=>15.90+.073*x;
const west=5.73,east=12.43,front=4.95,back=10.4;
const nw=[0,0],ne=[17.05,north(17.05)],se=[14.36,south(14.36)],sw=[0,15.9];
const bend=[16.48,front];
const eastAt=z=>bend[0]+(se[0]-bend[0])*(z-front)/(se[1]-front);
const cut=([x,z],[u,v])=>Math.hypot(u-x,v-z);
const lerp=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));

export const industrialPlans=[
  {name:'C',id:'agora-industrial-c',court:[[west,front],[east,front],[east,back],[west,back]],
    outline:[nw,ne,bend,se,sw],
    outer:[
      [nw,ne,[[1.61,1.28,'12/street',.68],[4.50,1.35,'1/street',0]]],
      [ne,bend],[bend,se],[se,sw],[sw,nw],
    ],
    inner:[
      // C12 is closed to the house. Rooms 11 and 10 open off the passage.
      [[3.28,north(3.28)],[3.28,12.28],[[9.03,.95,'1/11']]],
      [[0,5.38],[3.28,5.38]],[[0,12.28],[west,12.28],[[4.5,1,'1/10',.24]]],
      [[west,north(west)],[west,south(west)],[[8.18,1.48,'1/2']]],
      [[west,front],bend,[[2.91,1.1,'2/3'],[5.97,.94,'2/5']]],
      // C5 has its own court door past a tapered partition (Young p. 206).
      // The taper is fitted so a person can pass; no traced line survives here.
      [[13.31,north(13.31)],[13.31,1.86]],[[13.31,1.86],[10.9,4.0]],[[10.9,4.0],[10.9,front]],
      [[13.31,c4South],[16.76,c4South],[[1.78,.9,'5/4']]],
      // Two narrow eastern rooms drain toward the old roadway.
      [[east,front],[east,back],[[1.26,.94,'2/6'],[4.05,.94,'2/7']]],
      [[east,7.65],[eastAt(7.65),7.65]],
      [[west,back],[eastAt(back),back],[[2.14,1.1,'2/9',.24],[5.85,.94,'2/8',.24]]],
      [[10.68,back],[10.68,south(10.68)]],
    ],
  },
  {name:'D',id:'agora-industrial-d',court:[[8.8,-6.06],[13.55,-6.06],[13.55,north(13.55)],[8.8,north(8.8)]],
    outline:[[west,north(west)],[west,-6.06],[8,-6.06],[8,-11.11],[18.23,-11.11],
      [18.23,-6.06],[19.23,-6.06],[19.23,-2.56],[13.55,-2.56],[13.55,north(13.55)]],
    outer:[
      [[west,north(west)],[west,-6.06]],[[west,-6.06],[8,-6.06],[[1.12,1.05,'1/street']]],
      [[8,-6.06],[8,-11.11]],[[8,-11.11],[18.23,-11.11]],
      [[18.23,-11.11],[18.23,-6.06]],[[18.23,-6.06],[19.23,-6.06]],
      [[19.23,-6.06],[19.23,-2.56]],[[19.23,-2.56],[13.55,-2.56]],
      // No south wall across the passage. The north wall of C is shared.
    ],
    inner:[
      [[8,-6.06],[18.23,-6.06],[[3.08,1.05,'2/3']]],
      [[13.65,-11.11],[13.65,-6.06],[[2.71,.94,'3/4']]],
      [[13.55,-6.06],[13.55,-2.56],[[1.74,.96,'2/5']]],
      [[west,-4.41],[8.8,-4.41]],
      [[8.8,-4.41],[8.8,north(8.8)],[[1.95,.96,'2/6']]],
    ],
  },
];

const colors={
  'fieldstone':0xb9ac91,'ashlar-poros':0xc9b493,'mudbrick-plaster':0xe5d5b6,
  'timber':0x765238,'forged-iron':0x54433b,'beaten-earth':0xb48c5f,'clay-floor':0xb48c5f,
  'terracotta':0xca7650,'pottery':0xa85432,'poros-bedding':0xc8b18c,
  'pottery-body':0xa85432,
};
const tint=k=>[k,0,0,0];
function finish(group,parts){
  for(const [key,m] of Object.entries(parts)){
    if(m.empty)continue;
    const g=m.geometry(),tones=g.attributes.aux,values=[];
    for(let i=0;i<tones.count;i++){
      const k=tones.getX(i)||1;
      values.push(k,.985*k+.015,.93*k+.07);
    }
    g.setAttribute('color',new Float32BufferAttribute(values,3));
    g.deleteAttribute('aux');
    ensureStoneUV(g);
    if(key==='clay-floor')tintFloor(g,colors[key]);
    const mat=key==='clay-floor'?clayFloorMaterial():declareWare(new MeshStandardMaterial({name:'industrial-'+key,color:colors[key],
      vertexColors:true,roughness:key==='forged-iron'?.66:.91,metalness:key==='forged-iron'?.54:0}),key);
    const mesh=new Mesh(g,mat);
    mesh.name=group.name+':'+key;
    // The existing ashlar batch contains thresholds and entry treads only.
    // Keep the opt-in local to these stones, including their 13 mm bevels.
    if(key==='ashlar-poros')Object.assign(mesh.userData,{walkable:true,walkableChamfers:true});
    if(group.userData.archaeology.id==='agora-industrial-d'&&(key==='beaten-earth'||key==='clay-floor'||key==='pottery'))
      mesh.userData.walkable=true;
    if(group.userData.archaeology.id==='agora-industrial-d'&&key==='beaten-earth')
      mesh.userData.industrialPassage={west:13.26,east:19.46,north:-2.56,south:north(13.55)};
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
}

// A strip is either a roof bed or a clay floor. Wind the top upwards.
// Return the edges to a solid soffit, visible below the eaves.
function slab(m,a,b,d,e,depth,shade=1){
  const points=[a,b,d,e];
  if((b[2]-a[2])*(e[0]-a[0])<(b[0]-a[0])*(e[2]-a[2]))points.reverse();
  const lower=points.map(([x,y,z])=>[x,y-depth,z]);
  m.quadP(...points,tint(shade));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quadP(points[i],lower[i],lower[j],points[j],tint(shade*.76));
  }
  m.quadP(...lower.reverse(),tint(shade*.56));
}

// A timber or tile course following a sloped 3D line.
function rail(m,[x,y,z],[u,h,v],width,depth,light,bevel=0){
  const run=Math.hypot(u-x,v-z);
  m.push().translate((u+x)/2,(h+y)/2,(v+z)/2).rotateY(Math.atan2(z-v,u-x)).rotateZ(Math.atan2(h-y,run));
  boxC(m,0,0,0,Math.hypot(run,h-y),depth,width,bevel,tint(light));
  m.pop();
}

function roof(parts,plan,random){
  const clay=parts.terracotta,wood=parts.timber,base=3.39;
  const at=([x,z],rise=0)=>[x,base+rise,z];
  function wing(a,b,d,e,rise,ends=false){
    const left=at(lerp(a,e,.5),rise),right=at(lerp(b,d,.5),rise);
    const lift=([x,y,z],h)=>[x,y+h,z];
    for(const [p,q] of [[at(a),at(b)],[at(e),at(d)]]){
      slab(clay,p,q,right,left,.103,.95);
      rail(wood,lift(p,-.14),lift(q,-.14),.13,.13,.85);
      const n=Math.ceil(Math.max(cut(a,b),cut(d,e))/.49);
      for(let i=0;i<=n;i++){
        const l=lerp(p,q,i/n),h=lerp(left,right,i/n);
        rail(wood,lift(l,-.153),lift(h,-.153),.093,.113,.77+random()*.25);
        // Lapped semicircular covers. Shape each run in a local frame
        // parallel to the rafter, with the outer throat slightly flared.
        const length=Math.hypot(...l.map((v,j)=>v-h[j]));
        const count=Math.max(1,Math.round(length/.56));
        clay.push().translate(...l).rotateY(Math.atan2(l[2]-h[2],h[0]-l[0])).rotateZ(Math.asin(rise/length));
        for(let j=0;j<count;j++){
          const color=.83+random()*.28;
          for(let k=0;k<5;k++){
            const pt=(end,t)=>[(j+end)*length/count-.024*(1-end),
              (.077-.015*end)*Math.sin(t*Math.PI/5),(.084-.015*end)*Math.cos(t*Math.PI/5)];
            clay.quadP(pt(0,k),pt(1,k),pt(1,k+1),pt(0,k+1),tint(color));
          }
        }
        clay.pop();
      }
    }
    rail(clay,lift(left,.066),lift(right,.066),.235,.142,1.05,.043);
    if(ends){
      const m=parts['mudbrick-plaster'];
      for(const [u,v,p] of [[a,e,left],[d,b,right]]){
        m.triP(at(u,-.13),at(v,-.13),lift(p,-.1));
        m.triP(at(v,-.13),at(u,-.13),lift(p,-.1));
      }
    }
  }
  if(plan.name==='C'){
    // Shared valley lines meet at the four corners of the open court.
    const outer=[[-.41,-.36],[17.49,-1.69],[14.74,17.39],[-.41,16.26]];
    const inner=plan.court.map(([x,z],i)=>[x+(i===0||i===3?.37:-.37),z+(i<2?.38:-.38)]);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      wing(outer[i],outer[j],inner[j],inner[i],.78);
    }
  }else{
    wing([7.66,-11.47],[18.58,-11.47],[18.58,-5.72],[7.66,-5.72],.77,true);
    wing([5.4,-6.39],[5.4,-.69],[9.13,-.98],[9.13,-6.39],.5,true);
    wing([13.22,-5.82],[13.22,-2.23],[19.57,-2.23],[19.57,-5.82],.7,true);
  }
}

const wallTurn=([a,b])=>Math.atan2(a[1]-b[1],b[0]-a[0]);
function indoors(plan,edge){
  const n=plan.outline.length,[a]=edge,r=wallTurn(edge);
  const cx=plan.outline.reduce((t,p)=>t+p[0],0)/n,cz=plan.outline.reduce((t,p)=>t+p[1],0)/n;
  return Math.sin(r)*(cx-a[0])+Math.cos(r)*(cz-a[1])<0?-1:1;
}

// Floor level under a point of the plan, above the house datum, as laid in
// floors(). The D southeast passage is left to the exposed soil.
function floorLevel(name,x,z){
  const n=north(x);
  if(name==='C'){
    if(z<n||z>south(x))return null;
    if(x>=0&&x<3.28)return z<5.38?.68:z<12.28?.18:.24;
    if(x>=3.28&&x<west)return z<12.28?.006:.24;
    if(x<west)return null;
    if(z<front)return x<13.31?-.23:x<16.52?-.11:null;
    if(z>back)return x<se[0]?.24:null;
    return x<east?.017-(x-west)*.006:x<eastAt(z)?0:null;
  }
  if(x>=west&&x<8.8&&z>=-6.06&&z<n)return z<-4.41?.003:.03;
  if(x>=8&&x<13.65&&z>=-11.11&&z<-6.06)return -.22;
  if(x>=13.65&&x<18.23&&z>=-11.11&&z<-6.06)return .004;
  if(x>=8.8&&x<13.55&&z>=-6.06&&z<n)return 0;
  if(x>=13.55&&x<19.23&&z>=-6.06&&z<-2.56)return .04;
  return null;
}
// Colours by room, all conjectural.
function roomWash(name,x,z){
  if(name==='C'){
    if(x>west&&x<east&&z>front&&z<back)return 'white';// court
    if(x<west)return x<3.28&&z<5.38?'ochre':z>12.28?'plain':'white';
    if(z<front)return x<10.9||x<13.31&&(x-10.9)*2.14+(z-4)*2.41<0?'red':'blue'; // C2 ends at the slanting wall
    return z>back?(x<10.68?'ochre':'plain'):'plain';
  }
  if(z<-6.06)return x<13.65?'red':'ochre';
  return x>=13.55?'blue':'white';
}
// The rooms by name, and how richly each was done: the room behind the anteroom of C
// and the back room of D had couches.
function roomOf(name,x,z){
  const colour=roomWash(name,x,z);if(floorLevel(name,x,z)===null)return null;
  if(name==='C'){
    if(x>west&&x<east&&z>front&&z<back)return {id:'court',rank:1,colour:'yard'};
    const id=x<west?(x<3.28&&z<5.38?'w1':z>12.28?'w3':'w2'):z<front?(colour==='red'?'f1':'f2'):z>back?(x<10.68?'b1':'b2'):'e';
    return {id,rank:{f1:3,w1:2,f2:2,b1:2}[id]??1,colour};
  }
  const id=z<-6.06?(x<13.65?'d1':'d2'):x>=13.55?'d3':x<8.8?'d4':'d5';
  return {id,rank:{d1:3,d2:2,d3:2}[id]??1,colour};
}
let datums,corner;
// The same floor in the world, for the walker's feet. Null outside C and D.
export function industrialFloor(x,z,ground){
  corner??=industrialPoint(0,0);const dx=x-corner[0],dz=z-corner[1];
  if(dx<-10||dx>30||dz<-22||dz>30)return null;
  const u=dx*c-dz*s,v=dx*s+dz*c;
  for(let i=0;i<industrialPlans.length;i++){
    const level=floorLevel(industrialPlans[i].name,u,v);
    if(level===null)continue;
    datums??=courts(ground).map(b=>b.floorY);
    return datums[i]+level;
  }
  return null;
}

function flights(ground,bases){
  const result=[];
  for(const [i,{outer}] of industrialPlans.entries())for(const [a,b,doors=[]] of outer){
    const length=cut(a,b),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
    for(const [u,w,,rise=0] of doors){
      const [x,z]=lerp(a,b,u/length),top=bases[i].floorY+rise+.045;
      const at=(v,side=0)=>[x+dz*v+dx*side,z-dx*v+dz*side];
      const grade=v=>Math.min(...[-1,1].map(s=>ground(...industrialPoint(...at(v,s*w*.55)))));
      let n=1;
      while(n<25&&top-grade(.27+n*.265)>.184*n)n++;
      const run=n*.265,foot=grade(.27+run),step=(top-foot)/n;
      const [cx,cz]=industrialPoint(...at(.27+run/2)),yaw=-Math.atan2(dz,dx);
      result.push({i,x,z,n,yaw,top,foot,step,w,base:{id:bases[i].id,cx,cz,rotY:rotY+yaw,
        halfW:w*.5+.15,halfD:run/2,minY:foot-.26,maxY:top}});
    }
  }
  return result;
}

// Split the previous seed stream at the five faces so a change to one
// footing never rearranges unrelated walls, doors, tiles or House D.
const cWallSeeds=[0x04064344,0x2a42c6c6,0x5dc1b63a,0x1085483a,0x2804b286];

// The buried line passes beneath the partition between the court and C6.
// Restored supports only. No measured opening or court inlet survives here.
function panReturn(rock,u,v,centre){
  const {bottom,top}=panLimits(c6Pans[0]);
  const half=panHalf+.020,bearing=.105,cap=top+.127;
  const l=centre-half,r=centre+half;
  function stone(a,b,y0,y1){
    boxC(rock,(a+b)/2,(y0+y1)/2,-.001,b-a,y1-y0,.45,.005,tint(.87));
  }
  stone(u,l,bottom,top);
  stone(r,v,bottom,top);
  stone(u,l-bearing,top,cap);
  stone(l-bearing,r+bearing,top,cap);
  stone(r+bearing,v,top,cap);
  return [bottom,cap];
}
function wallRuns(parts,plan,houseRandom,grade){
  const rock=parts.fieldstone,brick=parts['mudbrick-plaster'],wood=parts.timber;
  const sill=parts['ashlar-poros'],iron=parts['forged-iron'],top=3.27;
  for(const exterior of [true,false])for(const [i,edge] of (exterior?plan.outer:plan.inner).entries()){
    const [a,b,openings=[]]=edge;
    const face=exterior&&plan.name==='C'?i:-1;
    const random=face<0?houseRandom:mulberry32(cWallSeeds[face]);
    const length=cut(a,b),rotation=Math.atan2(a[1]-b[1],b[0]-a[0]);
    for(const m of Object.values(parts))m.push().translate(a[0],0,a[1]).rotateY(rotation);
    function solid(u,v){
      if(v<=u)return;
      const seat=exterior?.41:.15+.05*random();
      const toe=exterior?Math.min(-.6,grade(...lerp(a,b,u/length))-.34,grade(...lerp(a,b,v/length))-.34):-.48;
      // Fit courses below the stone socle on the exposed downslope face.
      // Internal bases stand only 15–20 cm above the common floor.
      if(face===1||face===2||face===4)layCStones(parts,face,edge,u,v,toe,seat);
      else{
        const lifts=Math.max(1,Math.ceil((seat-toe)/.58));
        const axis=c6Pans[0].z-a[1];
        const opening=plan.name==='C'&&!exterior&&a[0]===east&&b[0]===east&&u<axis&&axis<v
          ?panReturn(rock,u,v,axis):null;
        for(let j=0;j<lifts;j++){
          const bottom=opening?(j===0?toe:opening[1]):toe+(seat-toe)*j/lifts;
          const high=opening?(j===0?opening[0]:seat):toe+(seat-toe)*(j+1)/lifts;
          buildSocle({min:[u,bottom,-.226],max:[v,high,.224]},random,
            (x,y,z,k,edge)=>rock.triP(x.toArray(),y.toArray(),z.toArray(),tint(.72+k*.38-edge*.08)));
        }
      }
      // Cut square: a chamfered coat leaves a bright groove at every joint.
      boxC(brick,(u+v)/2,(top+seat)/2,0,v-u,top-seat,.437,0,tint(.94+random()*.095));
      boxC(wood,(u+v)/2,top+.017,0,v-u,.098,.411,.008);
    }
    let start=-.2;
    for(const [u,w,path,level=0] of openings){
      solid(start,u-w/2);
      start=u+w/2;
      const door=path.includes('street'),y=level+.078,head=y+1.94;
      if(door){
        const toe=Math.min(-.62,grade(...lerp(a,b,u/length))-.28);
        boxC(rock,u,(y+toe)/2,0,w,y-toe,.435,.009,tint(.73));
      }
      boxC(sill,u,y-.13,0,w+.035,.26,.604,.014);
      for(const sign of [-1,1])
        boxC(wood,u+sign*(w/2-.046),(y+head)/2,0,.092,head-y,.334,.007);
      boxC(wood,u,head+.091,0,w+.41,.182,.481,.011);
      boxC(brick,u,(head+.177+top)/2,0,w,top-head-.177,.437,0);
      if(!door)continue;
      // Street doors stand open inward, ledged and studded.
      const span=w-.184,swing=indoors(plan,edge);
      for(const m of [wood,iron])m.push().translate(u-w/2+.11,0,swing*.13).rotateY(-swing*1.62);
      for(let j=0;j<6;j++)
        boxC(wood,span*(j+.5)/6,(y+head)/2,0,span/6-.003,head-y,.08,.006,tint(.73+random()*.31));
      for(const k of [.28,1.61]){
        boxC(wood,span/2,y+k,swing*.072,span-.01,.11,.05,.006);
        for(let j=0;j<6;j++)
          boxC(iron,span*(j+.5)/6,y+k,-swing*.048,.029,.031,.022,.003);
      }
      boxC(iron,span*.81,y+1,-swing*.055,.068,.126,.04,.007);
      for(const m of [wood,iron])m.pop();
    }
    solid(start,length+.2);
    for(const m of Object.values(parts))m.pop();
  }
}

// Two runs of inverted clay roof pans east of C2. Only the lower run
// is buried. The original roadway beyond the outlet remains unresolved.
function conduit(m,x0,x1,z,y,support=null){
  const count=Math.ceil((x1-x0)/.56);
  for(let j=0;j<count;j++){
    const p=(i,k)=>{
      const t=(j+i)/count;
      return [x0+(x1-x0)*t,y-panFall*t+panRise*(k/3-1)**2,z+(panHalf/3)*(k-3)];
    };
    for(let k=0;k<6;k++){
      m.quadP(p(0,k),p(0,k+1),p(1,k+1),p(1,k),tint(.81+.05*(j%3)));
      if(!support)continue;
      // Keep the original seven tile profiles. Show a thin clay body
      // and a shaped earth seat beneath them, down to the local bed.
      const solid=(layer,a,b,shade)=>{
        layer.quadP(...b.slice().reverse(),tint(shade));
        for(const side of [0,1,2,3]){
          if((side===0&&j)||(side===2&&j<count-1)||(side===1&&k<5)||(side===3&&k))continue;
          const next=(side+1)%4;
          layer.quadP(a[side],b[side],b[next],a[next],tint(shade));
        }
      };
      const surface=[p(0,k),p(0,k+1),p(1,k+1),p(1,k)];
      const underside=surface.map(([x,h,v])=>[x,h-.012,v]);
      const base=surface.map(([x,,v])=>[x,support.bottom,v]);
      solid(support.body,surface,underside,.77);
      support.earth.quadP(...underside,tint(.86));
      solid(support.earth,underside,base,.82);
    }
  }
}

function floors(parts,plan){
  // Clay rubbed smooth under a roof, trodden earth in courts and passages.
  const dirt=parts['beaten-earth'],smooth=parts['clay-floor'];
  const fill=(l,r,z,u,h,shade=1,to=smooth)=>{
    const p=(x,z)=>[x,h,typeof z==='function'?z(x):z];
    slab(to,p(l,z),p(r,z),p(r,u),p(l,u),.23,shade);
  };
  if(plan.name==='C'){
    fill(0,3.28,north,5.38,.68,.85);
    fill(0,3.28,5.38,12.28,.18);
    fill(0,west,12.28,south,.24,.94);
    fill(3.28,west,north,12.28,.006);
    fill(west,13.31,north,front,-.23,.89);
    fill(13.31,16.52,north,front,-.11,.94);
    // Eastward fall of an earthen courtyard, with no later pebble floor.
    const [low,upper]=c6Pans;
    const court=(l,r,n,s,depth)=>{
      const point=(x,z)=>[x,.017-(x-west)*.006,z];
      slab(dirt,point(l,n),point(r,n),point(r,s),point(l,s),depth);
    };
    // Bound the west end below the intact court. The cut under the clay
    // is an accommodation for the pan, not evidence of a surface inlet.
    const from=low.start-.035,northLip=low.z-panHalf-.02,southLip=low.z+panHalf+.02;
    court(west,from,front,back,.27);
    court(from,east,front,northLip,.27);
    court(from,east,northLip,southLip,.10);
    court(from,east,southLip,back,.27);
    const room=(n,s,h=0,depth=.16)=>{
      slab(smooth,[east,h,n],[eastAt(n),h,n],[eastAt(s),h,s],[east,h,s],depth,.93);
    };
    const recess=panLimits(upper).bottom;
    room(front,upper.z-panHalf);
    room(upper.z-panHalf,upper.z+panHalf,recess,.16+recess);
    room(upper.z+panHalf,northLip);
    room(northLip,southLip,0,.12);
    room(southLip,back);
    fill(west,10.68,back,south,.24);
    slab(smooth,[10.68,.24,back],[eastAt(back),.24,back],[se[0],.24,se[1]],
      [10.68,.24,south(10.68)],.29,.95);
    for(const pan of c6Pans)conduit(parts.pottery,pan.start,pan.end,pan.z,pan.y,
      {body:parts['pottery-body'],earth:dirt,bottom:panLimits(pan).bottom});
  }else{
    fill(west,8.8,-6.06,-4.41,.003);
    fill(west,8.8,-4.41,north,.03,.97);
    fill(8,13.65,-11.11,-6.06,-.22,.91);
    fill(13.65,18.23,-11.11,-6.06,.004);
    fill(8.8,13.55,-6.06,north,0,1,dirt);
    fill(13.55,19.23,-6.06,-2.56,.04);
    fill(13.55,17.05,-2.56,north,-.03,.93,dirt);
    conduit(parts.pottery,13.26,17.14,-1.82,.024);
  }
}

export function buildIndustrial(ground){
  const root=new Group(),bases=courts(ground),steps=flights(ground,bases);
  root.name='Industrial district: Houses C and D';
  for(const [i,plan] of industrialPlans.entries()){
    const random=mulberry32(i===0?0x08a41ca2:0xeb64a1db);
    const group=new Group(),level=bases[i].floorY;
    group.name='Industrial house '+plan.name;
    group.userData.archaeology={id:plan.id,placement:'fitted',plan:'first period, Young fig. 11 upper'};
    const [x,z]=industrialPoint(0,0);
    group.position.set(x,level,z);
    group.rotation.y=rotY;
    const parts=Object.fromEntries(Object.keys(colors).map(k=>[k,new MeshBuilder()]));
    const grade=(x,z)=>ground(...industrialPoint(x,z))-level;
    floors(parts,plan);
    wallRuns(parts,plan,random,grade);
    roof(parts,plan,random);
    const stone=parts['ashlar-poros'];
    for(const p of steps)if(p.i===i){
      stone.push().translate(p.x,0,p.z).rotateY(p.yaw);
      for(let j=0;j<p.n;j++){
        const y=p.top-p.step*j,low=p.foot-.26;
        const zMid=-.27-(j+.5)*.265;
        boxC(stone,0,(low+y)/2-level,zMid,p.w+.3,y-low,.267,.013,tint(.84+random()*.19));
        if(p.n>=3){
          // Stepped flanking cheek walls (parotids) enclose steep industrial door flights.
          const cheekTop=y+(j===p.n-1?.14:.22);
          const halfX=(p.w+.3)*.5+.08;
          for(const side of [-1,1]){
            boxC(stone,side*halfX,(low+cheekTop)/2-level,zMid,.16,cheekTop-low,.267,.012,tint(.82+random()*.16));
          }
        }
      }
      stone.pop();
    }
    finish(group,parts);
    const home=industrialGoods[plan.name];
    group.add(furnish('house-'+plan.name,home.items,(x,z)=>floorLevel(plan.name,x,z)??0,7301+i,home.pots));
    const middle=plan.outline.reduce(([x,z],[u,v],_,o)=>[x+u/o.length,z+v/o.length],[0,0]);
    const paintable=[...plan.outer.map(w=>[w,true]),...plan.inner.map(w=>[w,false])].map(([[a,b,openings=[]],outside])=>({a,b,half:.2185,top:3.27,openings:openings.map(([u,w,,level=0])=>[u,w,level+2.20]),
      sides:outside?[indoors(plan,[a,b])]:[1,-1]}));
    // The outer walls of the two houses are seen from the street on one side only.
    const painted=paintHouse('house-'+plan.name,paintable,(x,z)=>floorLevel(plan.name,x,z)??NaN,(x,z)=>roomOf(plan.name,x,z));
    if(painted)group.add(painted);
    root.add(group);
  }
  return root;
}

export function industrialBases(ground){
  const bases=courts(ground);
  // D3 stands farther north than the passage door. Keep the approach
  // beside its projecting wall open to a walker from the square.
  const wing=(west,east,front)=>({...bases[1],...site('D',west,east,front,-.18)});
  const plots=[bases[0],wing(7.76,19.54,-11.42),wing(5.42,7.76,-6.29)];
  const steps=flights(ground,bases);
  // Leave the plot envelopes untouched. The terrain cut, neighbouring
  // parcels and tree reservations also use these exact rectangles.
  const [houseC,houseD,entryD]=plots.map(p=>p.collisionParts=[]);
  const block=(l,r,n,b,i=1)=>{
    const {cx,cz,halfW,halfD}=site('',l,r,n,b);
    return {cx,cz,halfW,halfD,rotY,minY:bases[i].minY,maxY:bases[i].maxY};
  };
  // Every wall is its own box, with the doorways left clear for a visitor.
  // D's open southeast return reaches the court between D5 and C.
  function walls(parts,plan,edge,i){
    const [a,b,doors=[]]=edge,length=cut(a,b),yaw=rotY+wallTurn(edge);
    const solid=(u,v)=>{
      if(v-u<.02)return;
      const [cx,cz]=industrialPoint(...lerp(a,b,(u+v)/(2*length)));
      parts.push({cx,cz,halfW:(v-u)/2,halfD:.226,rotY:yaw,minY:bases[i].minY,maxY:bases[i].maxY});
    };
    let start=-.2;
    for(const [u,w] of [...doors].sort((p,q)=>p[0]-q[0])){
      const half=Math.max(w/2,.52);
      solid(start,u-half);
      start=u+half;
    }
    solid(start,length+.2);
  }
  const [c0,d0]=industrialPlans;
  for(const edge of [...c0.outer,...c0.inner])walls(houseC,c0,edge,0);
  for(const edge of d0.inner)walls(houseD,d0,edge,1);
  for(const edge of d0.outer)walls(entryD,d0,edge,1);
  for(const [name,home] of Object.entries(industrialGoods))for(const [kind,x,z,turn=0] of [...home.items,...pictureGoods('house-'+name)]){
    const size=fittingSize[kind];
    if(!size)continue;
    const [cx,cz]=industrialPoint(x,z),i=name==='C'?0:1;
    (i?houseD:houseC).push({cx,cz,halfW:size[0],halfD:size[1],rotY:rotY+turn,minY:bases[i].minY,maxY:bases[i].maxY});
  }
  for(const {i,base,n,step,top} of steps){
    base.walkableSteps=true;
    // Keep the exposed stone sides solid even below the uppermost tread.
    // A single full-height blocker here would stop the walker at the toe.
    const cos=Math.cos(base.rotY),sin=Math.sin(base.rotY);
    for(let j=0;j<n;j++)for(const sign of [-1,1]){
      const u=(base.halfW-.013)*sign,v=base.halfD-(j+.5)*.265;
      (i?entryD:houseC).push({cx:base.cx+cos*u+sin*v,cz:base.cz-sin*u+cos*v,
        halfW:.013,halfD:.1335,rotY:base.rotY,minY:base.minY,maxY:top-j*step});
    }
  }
  return [...plots,...steps.map(p=>p.base)];
}
