// Interpretations for the catalogue in data/survey/agora.json. Site fits,
// chosen entrance positions and phase limits are in docs/AGORA_QUARTERS.md.
import {Group,Mesh,MeshStandardMaterial,Float32BufferAttribute} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {buildSocle} from './house-socle.js';
import {RectIndex} from './lots.js';
import {quarterPoint,quarterPlans,quarterApproaches,pipeEnds} from './agora-layout.js';
export {quarterPoint,quarterPlans,quarterApproaches};

const tints={fieldstone:0xa69c8a,'ashlar-poros':0xc7a777,'mudbrick-plaster':0xe5d4b5,
  timber:0x865937,terracotta:0xba6745,'beaten-earth':0xb98c67,'forged-iron':0x534736,pottery:0xc37856};
const tone=value=>[value,0,0,0];
const walls=([x,z,u,v])=>[[x,z,u,z],[u,z,u,v],[u,v,x,v],[x,v,x,z]];
const corners=rect=>walls(rect).map(([x,z])=>[x,z]);
const bounds=(p,x,z,w,d,yaw=0)=>{
  const [cx,cz]=quarterPoint(p,x,z);
  return {cx,cz,halfW:w/2,halfD:d/2,rotY:p.rotY+yaw};
};
function footprint(p){
  const result=p.wings.map(({rect:[l,n,r,s]})=>bounds(p,(l+r)/2,(n+s)/2,r-l+.44,s-n+.44));
  for(const [x,z,u,v] of p.edges)result.push(bounds(p,(x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)+.18,.45,Math.atan2(z-v,u-x)));
  if(p.well)result.push(bounds(p,p.well[0],p.well[1],1.26,1.26));
  if(p.vat)result.push(bounds(p,1.85,2.175,3.25,3.90));
  return result;
}
const reserve=new RectIndex();
for(const p of quarterPlans){
  for(const {cx,cz,halfW,halfD,rotY} of footprint(p))
    reserve.add(cx,cz,halfW+2.4,halfD+2.4,rotY);
  // Even an open yard beside the main building needs to stay free of
  // random sheds and stair flights.
  const xx=p.outline.map(v=>v[0]),zz=p.outline.map(v=>v[1]);
  const l=Math.min(...xx),r=Math.max(...xx),n=Math.min(...zz),s=Math.max(...zz);
  const [x,z]=quarterPoint(p,(l+r)/2,(n+s)/2);
  reserve.add(x,z,(r-l)/2+1.1,(s-n)/2+1.1,p.rotY);
}
for(const {pts,width} of quarterApproaches)for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j-1],[u,v]=pts[j];
  reserve.add((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)/2+1,width/2+1.35,Math.atan2(z-v,u-x));
}
export function reservesQuarters(x,z,rotY,halfW,halfL){
  const r=Math.hypot(halfW,halfL);
  if(x< -515-r||x> -148+r||z< -536-r||z> -125+r)return false;
  return reserve.overlaps(x,z,halfW,halfL,rotY);
}
export function quarterBases(ground){
  return quarterPlans.flatMap(p=>footprint(p).map(b=>{
    const c=Math.cos(b.rotY),s=Math.sin(b.rotY);
    const heights=corners([-b.halfW,-b.halfD,b.halfW,b.halfD]).map(([u,v])=>ground(b.cx+u*c+v*s,b.cz-u*s+v*c));
    return {...b,id:'quarter-'+p.id,findId:p.id,minY:Math.min(...heights)-.49,maxY:Math.max(...heights)+4.47};
  }));
}

function finish(group,parts,random){
  for(const [key,m] of Object.entries(parts)){
    if(m.empty)continue;
    const g=m.geometry(),{aux}=g.attributes,tint=[];
    const strength=.94+.10*random();
    for(let i=0;i<aux.count;i++){
      const k=(aux.getX(i)||1)*strength;
      tint.push(k,.988*k,.96*k);
    }
    g.setAttribute('color',new Float32BufferAttribute(tint,3));
    g.deleteAttribute('aux');
    ensureStoneUV(g);
    const material=new MeshStandardMaterial({name:'quarter-'+key,color:tints[key],
      roughness:key==='forged-iron'?.67:.92,vertexColors:true});
    const mesh=new Mesh(g,material);
    mesh.name=group.name+':'+key;
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
}

// Vary the burial depth along the slope. Individual panel bases have a
// level top. The two sides of a retaining wall need not expose equal stone.
function wall(parts,grade,random,[x,z,u,v],openings,high,options={}){
  const L=Math.hypot(u-x,v-z),angle=Math.atan2(z-v,u-x);
  const elevation=s=>grade(x+(u-x)*s/L,z+(v-z)*s/L);
  const plaster=parts['mudbrick-plaster'],wood=parts.timber,stone=parts.fieldstone;
  const dressed=parts['ashlar-poros'],metal=parts['forged-iron'];
  const T=options.thickness??.45,colour=.919+.11*random();
  for(const m of Object.values(parts))m.push().translate(x,0,z).rotateY(angle);
  function solid(start,end){
    const count=Math.max(1,Math.ceil((end-start)/(options.poros?.96:2.18)));
    for(let j=0;j<count;j++){
      const a=start+j*(end-start)/count,b=start+(j+1)*(end-start)/count;
      if(b<=a+.018)continue;
      const first=elevation(a),last=elevation(b);
      const toe=Math.min(first,last)-.29;
      const seat=Math.max(first,last)+(options.socle??.35);
      const mid=(a+b)/2;
      if(options.bearing)
        boxC(stone,mid,toe+.053,0,b-a,.201,options.bearing,.012,tone(.87));
      if(options.poros){
        // Individually jointed yellow poros uprights on a lower bearing.
        const joint=seat-options.socle;
        boxC(dressed,mid,(toe+joint)/2,0,b-a-.004,joint-toe,T+.052,.007,tone(.81));
        boxC(dressed,mid,(joint+seat)/2,0,b-a-.005,seat-joint,T,.009,tone(.88+.15*random()));
      }else if(options.corner&&b>=L-1.6){
        // Two courses at the northeast jamb of A, with substantially
        // larger blocks than the adjacent rubble. The old corner was
        // trimmed for the later drain, which this phase omits.
        for(const f of [.25,.75])
          boxC(stone,mid,toe+(seat-toe)*f,0,b-a-.003,(seat-toe)*.5-.005,T+.012,.015,tone(.94+random()*.11));
      }else{
        buildSocle({min:[a,toe,-T/2],max:[b,seat,T/2+.001]},random,
          (p,q,r,k,edge)=>stone.triP(p.toArray(),q.toArray(),r.toArray(),tone(.83+.25*k-.13*edge)));
      }
      boxC(plaster,mid,(high+seat)/2,0,b-a,high-seat,T-.022,.009,tone(colour));
    }
  }
  let start=-.04;
  for(const [s,width] of openings.sort((a,b)=>a[0]-b[0])){
    const l=s-width/2,r=s+width/2,foot=elevation(s)+.095;
    solid(start,l);
    const crown=foot+1.93;
    boxC(dressed,s,foot-.143,0,width,.286,T+.104,.012);
    for(const t of [l+.051,r-.051])boxC(wood,t,(foot+crown)/2,0,.102,crown-foot,T-.04,.008);
    boxC(wood,s,crown+.09,0,width+.36,.18,T+.032,.008);
    boxC(plaster,s,(crown+.178+high)/2,0,width,high-crown-.178,T-.022,.011,tone(colour));
    if(!options.partition){
      const step=(width-.204)/6;
      for(let i=0;i<6;i++){
        const centre=l+.102+step*(i+.5);
        boxC(wood,centre,(foot+crown)/2,.016,step-.003,crown-foot,.085,.006,tone(.84+random()*.22));
        for(const y of [.32,1.65])boxC(metal,centre,foot+y,-.034,.026,.026,.019,.004);
      }
      for(const y of [.32,1.65])boxC(wood,s,foot+y,.097,width-.204,.101,.074,.003);
      boxC(metal,r-.21,foot+1.02,-.053,.066,.11,.044,.006);
    }
    start=r;
  }
  solid(start,L+.04);
  boxC(wood,L/2,high+.034,0,L+.09,.088,T-.03,.009);
  for(const m of Object.values(parts))m.pop();
}

// Pitched roof with actual sloping rafters, overlapping rounded cover
// courses and a capped ridge. Pitch and all timber sections are inferred.
function roof(parts,random,{rect:[l,t,r,b],turn,ridge},level){
  const wood=parts.timber,clay=parts.terracotta,plaster=parts['mudbrick-plaster'];
  const width=(turn?b-t:r-l)+.62,run=(turn?r-l:b-t)/2+.31;
  const rise=ridge??Math.min(1.08,.31*run),len=Math.hypot(run,rise);
  const pitch=Math.atan2(rise,run),bays=Math.ceil(width/.496),step=width/bays;
  const count=Math.ceil(len/.575);
  for(const m of [wood,clay,plaster])m.push().translate((l+r)/2,level+.15,(t+b)/2).rotateY(turn?Math.PI/2:0);
  for(const sign of [-1,1]){
    const x=sign*(width/2-.31);
    const a=[x,-.14,run-.32],c=[x,-.14,-run+.32],p=[x,rise-.04,0];
    plaster.triP(a,p,c);plaster.triP(c,p,a);
    for(const m of [wood,clay])m.push().rotateY(sign<0?Math.PI:0).translate(0,rise/2,run/2).rotateX(pitch);
    boxC(clay,0,0,0,width,.082,len,.009,tone(.85+.16*random()));
    boxC(wood,0,-.07,len/2-.031,width,.124,.095,.008);
    for(let i=0;i<=bays;i++){
      const x=(i-bays/2)*step;
      if(i%2===0)boxC(wood,x,-.11,0,.1,.137,len-.085,.008,tone(.9));
      const rad=.068+.009*random();
      for(let row=0;row<count;row++){
        const z=-len/2+len*row/count,shade=.84+.25*random();
        const pt=(j,k)=>[x+Math.cos(k*Math.PI/4)*(rad+j*.009),.035+(rad+j*.009)*Math.sin(k*Math.PI/4),z+len*j/count+j*.027];
        for(let k=0;k<4;k++)clay.quadP(pt(0,k),pt(0,k+1),pt(1,k+1),pt(1,k),tone(shade));
      }
    }
    for(const m of [wood,clay])m.pop();
  }
  const n=Math.ceil(width/.58);
  for(let i=0;i<n;i++)boxC(clay,(i+.5)*width/n-width/2,rise+.085,0,width/n-.006,.133,.236,.026,tone(.98+random()*.12));
  for(const m of [wood,clay,plaster])m.pop();
}

function well(parts,grade,[x,z,r],lined){
  const h=grade(x,z),m=lined?parts.pottery:parts.fieldstone;
  m.push().translate(x,h,z);
  if(lined){
    lathe(m,[[r,-.24],[r,.333],[r-.011,.36],[r-.062,.36],[r-.07,.342],[r-.07,-.24]],24);
    for(let i=0;i<3;i++){
      m.push().rotateY(i*2*Math.PI/3);
      boxC(m,0,.05,r,.022,.59,.026,.002);
      m.pop();
    }
  }else{
    for(let i=0;i<10;i++){
      m.push().rotateY(i*Math.PI/5);
      boxC(m,0,.048,r,.334,.61,.199,.018,tone(.8+.04*(i%5)));
      m.pop();
    }
  }
  // The ground remains uncut. Occlude the shaft below its curb.
  const dark=parts['beaten-earth'];
  dark.push().translate(x,h+.186,z);
  for(let i=0;i<24;i++){
    const at=j=>[Math.cos(j*Math.PI/12)*(r-.058),0,Math.sin(j*Math.PI/12)*(r-.058)];
    dark.triP([0,0,0],at(i+1),at(i),tone(.08));
  }
  dark.pop();m.pop();
}

function trough(parts,grade,[x,z,u,v]){
  const floor=grade((x+u)/2,(z+v)/2)+.36;
  const clay=parts['beaten-earth'],white=parts['mudbrick-plaster'];
  boxC(clay,(x+u)/2,floor-.48,(z+v)/2,u-x,.96,v-z,.009);
  for(const a of [z+.07,v-.07])boxC(white,(x+u)/2,floor+.20,a,u-x,.40,.14,.009);
  boxC(white,u-.07,floor+.20,(z+v)/2,.14,.40,v-z,.009);
  for(const a of [z+.50,v-.50])boxC(white,(x+u-.48)/2,floor+.20,a,u-x-.48,.4,.09,.009);
  boxC(white,u-.50,floor+.20,(z+v)/2,.09,.40,v-z-.94,.009);
}

export function buildQuarters(ground){
  const root=new Group();
  root.name='Agora: fitted quarters';
  for(const [index,p] of quarterPlans.entries()){
    const group=new Group(),level=ground(...p.origin),random=mulberry32(40627+index);
    group.name=p.id;
    group.position.set(p.origin[0],level,p.origin[1]);
    group.rotation.y=p.rotY;
    group.userData.archaeology={id:p.id,placement:'fitted',plan:p.note};
    const parts=Object.fromEntries(Object.keys(tints).map(k=>[k,new MeshBuilder()]));
    const grade=(x,z)=>ground(...quarterPoint(p,x,z))-level;
    for(const wing of p.wings){
      const [l,t,r,b]=wing.rect;
      const high=Math.max(...corners(wing.rect).map(q=>grade(...q)))+2.62+.18*random();
      for(const [i,side] of walls(wing.rect).entries()){
        const openings=wing.doors.filter(d=>d[0]===i).map(([,s,w])=>[s,w]);
        const options=p.id==='agora-industrial-a'&&i===0?{...wing,corner:true}
          :p.id==='agora-industrial-b'&&i===1?{...wing,socle:1.2,thickness:.50}:wing;
        wall(parts,grade,random,side,openings,high,options);
      }
      for(const [x,z,u,v,door] of wing.partitions??[]){
        const d=Math.abs(door-(x===u?z:x));
        const width=p.id==='agora-strategeion'?{thickness:.43,bearing:.60}:{thickness:.33};
        wall(parts,grade,random,[x,z,u,v],door===undefined?[]:[[d,.92]],high,{socle:.19,partition:true,...width});
      }
      // Packed clay bed follows the slope inside the closed shell.
      const nx=Math.ceil((r-l)/2),nz=Math.ceil((b-t)/2);
      const q=(i,j)=>{
        const x=l+i*(r-l)/nx,z=t+j*(b-t)/nz;
        return [x,grade(x,z)+.078,z];
      };
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
        parts['beaten-earth'].quadP(q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j),tone(.96));
      roof(parts,random,wing,high);
    }
    for(const [x,z,u,v,s,width] of p.edges){
      const high=Math.max(grade(x,z),grade(u,v))+(s===undefined?1.94:2.36);
      const options=p.id==='agora-industrial-b'&&x===12.16?{socle:1.2,thickness:.50}:{};
      wall(parts,grade,random,[x,z,u,v],s===undefined?[]:[[Math.abs(s-(x===u?z:x)),width]],high,options);
    }
    if(p.well)well(parts,grade,p.well,p.id==='agora-industrial-k');
    if(p.vat)trough(parts,grade,p.vat);
    finish(group,parts,random);
    root.add(group);
  }
  root.add(paintedSupply(ground));
  return root;
}

// Shear 1984, 48–49, pl. 14. Twenty 65 cm pipes overlap along 12 m.
// Conjectural burial level, collar profiles, overlap and slab layout.
// The 4th-century branch does not belong in this horizon.
function paintedSupply(ground){
  const [[x,z],[u,v]]=pipeEnds,group=new Group();
  const length=Math.hypot(u-x,v-z),pitch=(length-.65)/19;
  const grade=Math.min(...Array.from({length:31},(_,i)=>ground(x+(u-x)*i/30,z+(v-z)*i/30)));
  group.name='agora-poikile-water';
  group.userData.archaeology={id:group.name,placement:'fitted',buried:true,sections:20};
  group.position.set(x,grade-.95,z);
  group.rotation.y=Math.atan2(z-v,u-x);
  const pottery=new MeshBuilder(),stone=new MeshBuilder();
  // The last two metres turn west across the street. A half-metre
  // descent is reported by the time the pipe reaches the crossing.
  const bend=2.4,angle=-group.rotation.y,fall=.50/(length-1.4);
  const at=t=>[t,Math.max(0,t-1.4)*fall,angle*Math.max(0,bend-t)**2/(2*bend)];
  // Continuous bore with stepped spigots. Keep the oval inspection
  // closures on the uphill (east) ends, under the ancient walking level.
  for(let i=0;i<20;i++){
    const a=at(i*pitch),b=at(i*pitch+.65);
    pottery.push().translate(...a).rotateY(Math.atan2(a[2]-b[2],.65)).rotateZ(Math.atan2(b[1]-a[1],.65));
    pottery.push().rotateZ(-Math.PI/2);
    lathe(pottery,[[.111,0],[.111,.054],[.121,.056],[.121,.064,.33],[.121,.075,.33],
      [.121,.077],[.125,.30],[.125,.301,.37],[.125,.319,.37],[.125,.32],
      [.121,.57],[.121,.571,.36],[.121,.581,.36],[.121,.582],[.142,.593],
      [.142,.644],[.138,.65],[.112,.65],[.112,pitch],[.095,pitch-.004],[.095,0],[.111,0]],16);
    pottery.pop();
    pottery.push().translate(.483,.126,0).scale(1,1,.7);
    lathe(pottery,[[.065,-.016,.54],[.067,.001,.47],[.052,.008],[0,.011]],12);
    pottery.pop();pottery.pop();
  }
  for(let i=0;i<3;i++){
    const s=.24+i*.48;
    stone.push().translate(...at(s)).rotateY(angle*(1-s/bend));
    boxC(stone,0,.224,0,.474,.13,.66,.008);
    for(const sign of [-1,1])boxC(stone,0,-.031,sign*.242,.476,.38,.151,.007);
    stone.pop();
  }
  finish(group,{pottery,'ashlar-poros':stone},mulberry32(40684));
  return group;
}
