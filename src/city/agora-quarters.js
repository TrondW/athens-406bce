// Interpretations for the catalogue in data/survey/agora.json. Site fits,
// chosen entrance positions and phase limits are in docs/AGORA_QUARTERS.md.
import {declareWare} from '../materials/finish.js';
import {BufferAttribute,Group,Mesh,MeshStandardMaterial} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';
import {MeshBuilder,boxC,lathe} from '../arch/geom.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {buildSocle} from './house-socle.js';
import {RectIndex} from '../core/rect-index.js';
import {quarterPoint,quarterPlans,quarterApproaches,pipeEnds,forkPlots} from './agora-layout.js';
import {furnish,fittingSize} from './home-fittings.js';
import {paintHouse} from './room-paint.js';
import {homeFittings} from './home-plans.js';
import {clayFloorMaterial,tintFloor} from '../materials/mortar.js';
import {fittedPlots,planFloors,floorHeight,finishRooms,roomAt,rankOf} from './quarter-rooms.js';
export {quarterPoint,quarterPlans,quarterApproaches};
// The excavated properties stand open to a visitor. Plots borrowed by the
// city planner through buildCourt keep their closed doors.
const fitted=new Set(fittedPlots);

export const tints={fieldstone:0xa69c8a,'ashlar-poros':0xc9b48f,'mudbrick-plaster':0xe5d4b5,
  timber:0x865937,terracotta:0xb27c5e,'beaten-earth':0xb98c67,'clay-floor':0xb98c67,'forged-iron':0x534736,pottery:0xc37856};
const tone=value=>[value,0,0,0];
// Washes for plaster, as linear factors on the plain clay colour. The first
// means unpainted. White, ochre, rose, red earth, blue-grey and green.
export const washes=[[1,.988,.96],[1.22,1.36,1.74],[1.16,1.28,1.6],[1.14,1.06,.84],[1.04,.80,.50],[.84,.50,.42],[.60,.18,.12],[.58,.84,1.22]];
const walls=([x,z,u,v])=>[[x,z,u,z],[u,z,u,v],[u,v,x,v],[x,v,x,z]];
const corners=rect=>walls(rect).map(([x,z])=>[x,z]);
const bounds=(p,x,z,w,d,yaw=0)=>{
  const [cx,cz]=quarterPoint(p,x,z);
  return {cx,cz,halfW:w/2,halfD:d/2,rotY:p.rotY+yaw};
};
export function footprint(p){
  const result=p.wings.map(({rect:[l,n,r,s]})=>bounds(p,(l+r)/2,(n+s)/2,r-l+.44,s-n+.44));
  for(const [x,z,u,v] of p.edges)result.push(bounds(p,(x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)+.18,.45,Math.atan2(z-v,u-x)));
  if(p.well)result.push(bounds(p,p.well[0],p.well[1],1.26,1.26));
  if(p.vat)result.push(bounds(p,1.85,2.175,3.25,3.90));
  return result;
}
// Every wall of a plot with its openings. In an excavated plot a doorway
// also cuts any wall that doubles it on the same line.
export function planWalls(p){
  const list=[];
  p.wings.forEach((wing,i)=>{
    for(const [side,seg] of walls(wing.rect).entries()){
      if(side===wing.openSide)continue;
      const openings=wing.doors.filter(d=>d[0]===side).map(([,s,w])=>[s,w]);
      const options=p.id==='agora-industrial-a'&&side===0?{...wing,corner:true}
        :p.id==='agora-industrial-b'&&side===1?{...wing,socle:1.2,thickness:.50}:wing;
      list.push({wing:i,seg,openings,options,swing:1});
    }
    for(const [x,z,u,v,door] of wing.partitions??[]){
      const d=Math.abs(door-(x===u?z:x));
      const width=p.id==='agora-strategeion'?{thickness:.43,bearing:.60}:{thickness:.33};
      list.push({wing:i,seg:[x,z,u,v],openings:door===undefined?[]:[[d,.92]],options:{socle:.19,partition:true,...width},swing:1});
    }
  });
  // Planner plots come without an outline; only fitted yard doors need it.
  const ring=p.outline??[[0,0]];
  const cx=ring.reduce((t,q)=>t+q[0],0)/ring.length,cz=ring.reduce((t,q)=>t+q[1],0)/ring.length;
  (p.edges??[]).forEach(([x,z,u,v,s,width],edge)=>{
    const options=p.id==='agora-industrial-b'&&x===12.16?{socle:1.2,thickness:.50}:p.yard??{};
    const angle=Math.atan2(z-v,u-x);
    list.push({edge,seg:[x,z,u,v],openings:s===undefined?[]:[[Math.abs(s-(x===u?z:x)),width]],options,
      door:s!==undefined,swing:Math.sin(angle)*(cx-(x+u)/2)+Math.cos(angle)*(cz-(z+v)/2)<0?-1:1});
  });
  if(!fitted.has(p))return list;
  const doors=list.flatMap(({seg:[x,z,u,v],openings})=>openings.map(([s,w])=>{
    const t=s/Math.hypot(u-x,v-z);
    return [x+(u-x)*t,z+(v-z)*t,w];
  }));
  for(const item of list){
    const [x,z,u,v]=item.seg,L=Math.hypot(u-x,v-z),a=(u-x)/L,b=(v-z)/L;
    for(const [dx,dz,w] of doors){
      const s=(dx-x)*a+(dz-z)*b,off=Math.abs((dx-x)*b-(dz-z)*a);
      if(off>.05||s<w/2-.05||s>L-w/2+.05||item.openings.some(o=>Math.abs(o[0]-s)<(o[1]+w)/2))continue;
      item.openings.push([s,w,true]);
    }
  }
  return list;
}
// Wall faces as boxes with the doorways left clear. The walker is 0.84 m
// across, so a narrower cut opens to 1.04 m for collision only.
function wallBoxes(p,{seg:[x,z,u,v],openings,options}){
  const L=Math.hypot(u-x,v-z),a=(u-x)/L,b=(v-z)/L,T=options.thickness??.45,out=[];
  let start=-T/2;
  for(const [s,w] of [...openings].sort((p,q)=>p[0]-q[0]).concat([[L+T/2,0]])){
    const half=w?Math.max(w/2,.52):0,end=s-half;
    if(end>start+.02){
      const mid=(start+end)/2;
      out.push(bounds(p,x+a*mid,z+b*mid,end-start,T,Math.atan2(z-v,u-x)));
    }
    start=Math.max(start,s+half);
  }
  return out;
}
export function quarterColliders(p){
  const all=footprint(p),list=planWalls(p),n=p.wings.length;
  const parts=all.map((box,i)=>i<n?list.filter(w=>w.wing===i).flatMap(w=>wallBoxes(p,w))
    :i<n+p.edges.length?wallBoxes(p,list.find(w=>w.edge===i-n))
      :p.well&&i===n+p.edges.length?[bounds(p,p.well[0],p.well[1],2*p.well[2],2*p.well[2])]:[box]);
  p.wings.forEach((w,i)=>{if(w.openSide===2)parts[i].push(bounds(p,(w.rect[0]+w.rect[2])/2,w.rect[3],.3,.3))});
  for(const [kind,u,v,turn=0] of homeFittings[p.id]?.items??[]){
    const size=fittingSize[kind];
    if(size)parts[0]?.push(bounds(p,u,v,size[0]*2,size[1]*2,turn));
  }
  return parts;
}
const reserve=new RectIndex();
// The same setbacks as plain boxes, for the city planner.
export const quarterReserve=[];
const hold=(cx,cz,halfW,halfD,rotY)=>{reserve.add(cx,cz,halfW,halfD,rotY);quarterReserve.push({cx,cz,halfW,halfD,rotY})};
for(const p of quarterPlans){
  for(const {cx,cz,halfW,halfD,rotY} of footprint(p))
    hold(cx,cz,halfW+2.4,halfD+2.4,rotY);
  // Even an open yard beside the main building needs to stay free of
  // random sheds and stair flights.
  const xx=p.outline.map(v=>v[0]),zz=p.outline.map(v=>v[1]);
  const l=Math.min(...xx),r=Math.max(...xx),n=Math.min(...zz),s=Math.max(...zz);
  const [x,z]=quarterPoint(p,(l+r)/2,(n+s)/2);
  hold(x,z,(r-l)/2+1.1,(s-n)/2+1.1,p.rotY);
}
for(const {pts,width} of quarterApproaches)for(let j=1;j<pts.length;j++){
  const [x,z]=pts[j-1],[u,v]=pts[j];
  hold((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)/2+1,width/2+1.35,Math.atan2(z-v,u-x));
}

// The Painted Stoa lies north of the legacy parcel bounds. Protect the
// fitted walls and the passage to the rear plane independently. Extending
// the full quarter setbacks here displaces two homes and their landings.
const paintedRear=new RectIndex();
const rear=quarterPlans.find(p=>p.id==='agora-poikile-rubble');
for(const b of footprint(rear)){
  paintedRear.add(b.cx,b.cz,b.halfW,b.halfD,b.rotY);
}
const alley=quarterApproaches.find(r=>r.pts[0]===pipeEnds[0]&&r.pts.length===3);
for(let i=1;i<alley.pts.length;i++){
  const [x,z]=alley.pts[i-1],[u,v]=alley.pts[i];
  // The centreline is 0.84 m from the rear plane. Allow a walker at each end.
  paintedRear.add((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)/2+.42,.84,Math.atan2(z-v,u-x));
}
export function reservesQuarters(x,z,rotY,halfW,halfL){
  if(paintedRear.overlaps(x,z,halfW,halfL,rotY))return true;
  const r=Math.hypot(halfW,halfL);
  if(x< -515-r||x> -148+r||z< -536-r||z> -125+r)return false;
  return reserve.overlaps(x,z,halfW,halfL,rotY);
}
export function quarterBases(ground){
  return quarterPlans.flatMap(p=>{
    const parts=quarterColliders(p);
    return footprint(p).map((b,i)=>{
      const c=Math.cos(b.rotY),s=Math.sin(b.rotY);
      const heights=corners([-b.halfW,-b.halfD,b.halfW,b.halfD]).map(([u,v])=>ground(b.cx+u*c+v*s,b.cz-u*s+v*c));
      const span={minY:Math.min(...heights)-.49,maxY:Math.max(...heights)+4.47};
      return {...b,id:'quarter-'+p.id,findId:p.id,...span,
        ...(parts[i].length?{collisionParts:parts[i].map(q=>({...q,...span}))}:{})};
    });
  });
}

export const quarterParts=()=>Object.fromEntries(Object.keys(tints).map(k=>[k,new MeshBuilder()]));
export function finish(group,parts,random){
  for(const [key,m] of Object.entries(parts)){
    if(m.empty)continue;
    const g=m.geometry(),{aux}=g.attributes,tint=new Float32Array(aux.count*3);
    const strength=.94+.10*random();
    for(let i=0;i<aux.count;i++){
      const k=(aux.getX(i)||1)*strength;
      // Washes are stored one higher than their index: boxC marks every
      // chamfer with 1 in this channel, which must not read as whitewash.
      // What is over the whole number says how far the wash has gone from the clay.
      const y=aux.getY(i),wash=washes[Math.max(0,(y|0)-1)]??washes[0],bare=y-(y|0);
      for(let c=0;c<3;c++)tint[3*i+c]=(wash[c]+(washes[0][c]-wash[c])*bare)*k;
    }
    g.setAttribute('color',new BufferAttribute(tint,3));
    g.deleteAttribute('aux');
    ensureStoneUV(g);
    if(key==='clay-floor')tintFloor(g,tints[key]);
    const material=key==='clay-floor'?clayFloorMaterial():declareWare(new MeshStandardMaterial({name:'quarter-'+key,color:tints[key],
      roughness:key==='forged-iron'?.67:.92,vertexColors:true}),
      // Every tile here is modelled. A photograph of a tiled roof laid over them
      // prints a second set, and drawn out along the slope it looks like planks (B206).
      key==='terracotta'?'pottery':key);
    const mesh=new Mesh(g,material);
    mesh.name=group.name+':'+key;
    mesh.castShadow=mesh.receiveShadow=mesh.userData.castShadow=true;
    group.add(mesh);
  }
}

// Vary the burial depth along the slope. Individual panel bases have a
// level top. The two sides of a retaining wall need not expose equal stone.
export function wall(parts,grade,random,[x,z,u,v],openings,high,options={}){
  const L=Math.hypot(u-x,v-z),angle=Math.atan2(z-v,u-x);
  const elevation=s=>grade(x+(u-x)*s/L,z+(v-z)*s/L);
  const plaster=parts['mudbrick-plaster'],wood=parts.timber,stone=parts.fieldstone;
  const dressed=parts['ashlar-poros'],metal=parts['forged-iron'];
  const T=options.thickness??.45,colour=.919+.11*random();
  // Dressed blocks lie in level courses. On a slope a long run of them keeps
  // its height until the ground has fallen by a hand's breadth or two, then
  // the whole course goes down a step. Rubble follows the ground more closely.
  const runs=[];
  if(options.poros)for(let s=0,from=0,lo=Infinity,hi=-Infinity;s<=L+.24;s+=.24){
    const y=elevation(Math.min(s,L));
    if(Math.max(hi,y)-Math.min(lo,y)>.26){runs.push([from,s-.24,hi]);from=s-.24;lo=Infinity;hi=-Infinity}
    lo=Math.min(lo,y);hi=Math.max(hi,y);
    if(s>=L)runs.push([from,L+1,hi]);
  }
  const seatOf=(a,b)=>(options.poros?Math.max(...runs.filter(([p,q])=>q>a+.02&&p<b-.02).map(r=>r[2]),elevation(a),elevation(b)):Math.max(elevation(a),elevation(b)))+(options.socle??.35);
  // The painter's line over the band at the foot runs straight from corner to
  // corner. It rises with the street and clears the stone everywhere.
  const slope=(elevation(L)-elevation(0))/L,ends=Array.from({length:Math.ceil(L/.5)+1},(_,i)=>i/Math.ceil(L/.5)*L);
  const band=Math.max(...ends.map(s=>elevation(s)-elevation(0)-slope*s))+elevation(0)+(options.socle??.35)+(options.poros?.72:.56);
  for(const m of Object.values(parts))m.push().translate(x,0,z).rotateY(angle);
  function solid(start,end){
    // Short panels on a slope, so that the foot steps by a course at a time.
    const drop=Math.abs(elevation(end)-elevation(start));
    const count=Math.max(1,Math.ceil((end-start)/(options.poros?.96:2.18)),options.poros?1:Math.min(Math.floor((end-start)/.7),Math.ceil(drop/.13)));
    for(let j=0;j<count;j++){
      const a=start+j*(end-start)/count,b=start+(j+1)*(end-start)/count;
      if(b<=a+.018)continue;
      const first=elevation(a),last=elevation(b);
      const toe=Math.min(first,last)-.29;
      const seat=seatOf(a,b);
      const mid=(a+b)/2;
      if(options.bearing)
        boxC(stone,mid,toe+.053,0,b-a,.201,options.bearing,.012,tone(.87));
      if(options.poros){
        // Individually jointed yellow poros uprights on a lower bearing.
        const joint=seat-options.socle;
        boxC(dressed,mid,(toe+joint)/2,0,b-a-.004,joint-toe,T+.052,.007,tone(.92+.10*random()));
        boxC(dressed,mid,(joint+seat)/2,0,b-a-.005,seat-joint,T,.009,tone(.96+.24*random()));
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
      // Each panel's coat starts at its own seat, so no stone stands through
      // it. The panels are cut square and meet in one face: with a bevel each
      // the wall stood there like a row of cast concrete slabs.
      boxC(plaster,mid,(high+seat)/2,0,b-a,high-seat,T-.022,0,[colour,(options.wash??0)+1,0,0]);
      // A painted band along the foot of the wall, where carts splash it.
      if(options.dado){
        const h=T/2-.004,p=(s,y,o)=>[s,y,o],up=s=>band+slope*s,paint=[colour,options.dado+1,0,0];
        for(const o of [h,-h]){
          const q=[p(a,seat,o),p(b,seat,o),p(b,up(b),o),p(a,up(a),o)],lip=[p(a,up(a),o),p(b,up(b),o),p(b,up(b),o*.97),p(a,up(a),o*.97)];
          if(o<0){q.reverse();lip.reverse()}
          plaster.quadP(...q,paint);plaster.quadP(...lip,paint);
        }
      }
    }
  }
  let start=-.04;
  // A door between level floors brings the height of its sill and how deep
  // the stone reaches: [along, width, doubled, foot, base].
  for(const [s,width,bare,foot=elevation(s)+.095,base=foot-.286] of openings.sort((a,b)=>a[0]-b[0])){
    const l=s-width/2,r=s+width/2;
    solid(start,l);
    const crown=foot+1.93;
    boxC(dressed,s,(foot+Math.min(base,foot-.286))/2,0,width,foot-Math.min(base,foot-.286),T+.104,.012);
    for(const t of [l+.051,r-.051])boxC(wood,t,(foot+crown)/2,0,.102,crown-foot,T-.04,.008);
    boxC(wood,s,crown+.09,0,width+.36,.18,T+.032,.008);
    boxC(plaster,s,(crown+.178+high)/2,0,width,high-crown-.178,T-.022,0,[colour,(options.wash??0)+1,0,0]);
    if(!options.partition&&!bare&&options.swing){
      // The leaf stands open against the inside, hung on its left jamb,
      // with its two ledges, iron studs and a ring pull.
      const step=(width-.204)/6,z=options.swing*(T/2-.06);
      for(const m of [wood,metal])m.push().translate(l+.108,0,z).rotateY(-options.swing*1.62);
      for(let i=0;i<6;i++){
        const centre=step*(i+.5);
        boxC(wood,centre,(foot+crown)/2,0,step-.003,crown-foot,.07,.006,tone(.84+random()*.22));
        for(const y of [.32,1.65])for(const side of [-1,1])boxC(metal,centre,foot+y,side*.038,.026,.026,.012,.004);
      }
      for(const y of [.32,1.65])boxC(wood,(width-.204)/2,foot+y,options.swing*.054,width-.214,.101,.04,.003);
      boxC(metal,width-.31,foot+1.02,-options.swing*.048,.066,.11,.026,.006);
      for(const m of [wood,metal])m.pop();
    }else if(!options.partition&&!bare){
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
  // Small shuttered windows high under the eaves, on the outer face alone:
  // the rooms behind have painted walls. Their places are restored.
  for(const s of options.windows??[]){
    const w=.52,h=.50,y=high-.62,o=-T/2;
    boxC(wood,s,y+h/2+.05,o-.012,w+.30,.10,.09,.008,tone(.86));
    boxC(wood,s,y-h/2-.04,o-.022,w+.20,.075,.11,.008,tone(.92));
    for(const k of [-1,1]){
      boxC(wood,s+k*(w/2+.035),y,o-.006,.075,h,.066,.006,tone(.84));
      boxC(wood,s+k*w/4,y,o-.004,w/2-.012,h-.01,.034,.005,tone(.60+.12*random()));
      for(const v of [-.15,.15])boxC(wood,s+k*w/4,y+v,o-.028,w/2-.05,.055,.02,.003,tone(.72));
    }
  }
  boxC(wood,L/2,high+.034,0,L+.09,.088,T-.03,.009);
  for(const m of Object.values(parts))m.pop();
}

// Pitched roof with actual sloping rafters, overlapping rounded cover
// courses and a capped ridge. Pitch and all timber sections are inferred.
export function roof(parts,random,{rect:[l,t,r,b],turn,ridge},level){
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

export function well(parts,grade,[x,z,r],lined){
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
  for(const [index,p] of quarterPlans.entries())root.add(buildCourt(p,ground,mulberry32(40627+index)));
  root.add(paintedSupply(ground));
  return root;
}
// One plot: roofed ranges, partitions, yard walls and what stands in the yard.
export function buildCourt(p,ground,random){
    const group=new Group(),level=ground(...p.origin);
    group.name=p.id;
    group.position.set(p.origin[0],level,p.origin[1]);
    group.rotation.y=p.rotY;
    group.userData.archaeology={id:p.id,placement:'fitted',plan:p.note};
    const parts=Object.fromEntries(Object.keys(tints).map(k=>[k,new MeshBuilder()]));
    const grade=(x,z)=>ground(...quarterPoint(p,x,z))-level;
    const open=fitted.has(p),list=planWalls(p);
    const plan=open&&p.wings.length?planFloors(p,grade):null,tops=[];
    const floor=plan?floorHeight(p,plan,grade):(u,v)=>grade(u,v)+.078;
    const sill=([x,z,u,v],[s,w,bare])=>{
      const k=s/Math.hypot(u-x,v-z),a=x+(u-x)*k,b=z+(v-z)*k;
      const d=plan?.doors.find(d=>Math.hypot(d.at[0]-a,d.at[1]-b)<.08);
      return d?[s,w,bare,d.foot,d.base]:[s,w,bare];
    };
    // Windows light the outer walls of the roofed ranges, clear of doors and
    // corners, and only where a man outside could not look in.
    const windows=({wing,seg:[x,z,u,v],openings,options},high)=>{
      if(wing===undefined||options.partition)return [];
      const L=Math.hypot(u-x,v-z),n=Math.floor(L/2.7),a=(u-x)/L,b=(v-z)/L;
      return Array.from({length:n},(_,i)=>L*(i+.5)/n).filter(s=>{
        const e=x+a*s+b*.6,f=z+b*s-a*.6;
        return openings.every(([d,w])=>Math.abs(d-s)>w/2+.62)&&grade(e,f)+1.35<high-.87&&
          !p.wings.some(({rect:[l,t,r,q]})=>e>l-.3&&e<r+.3&&f>t-.3&&f<q+.3);
      });
    };
    const draw=(item,high)=>wall(parts,grade,random,item.seg,item.openings.map(o=>sill(item.seg,o)),high,
      {...item.options,windows:windows(item,high),...(open?{swing:item.swing}:{})});
    for(const [i,wing] of p.wings.entries()){
      const [l,t,r,b]=wing.rect;
      const high=Math.max(...corners(wing.rect).map(q=>grade(...q)))+2.62+.18*random();
      tops[i]=high;
      for(const item of list)if(item.wing===i)draw(item,high);
      // Behind closed doors the clay bed follows the slope. Rooms that can be
      // entered have level floors (quarter-rooms.js).
      const nx=Math.ceil((r-l)/2),nz=Math.ceil((b-t)/2);
      const q=(i,j)=>{
        const x=l+i*(r-l)/nx,z=t+j*(b-t)/nz;
        return [x,grade(x,z)+.078,z];
      };
      if(!plan)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)
        parts['clay-floor'].quadP(q(i,j),q(i,j+1),q(i+1,j+1),q(i+1,j),tone(.96));
      roof(parts,random,wing,high);
      // An open shed carries its south eaves on a beam and posts.
      if(wing.openSide===2)for(const [x,w] of [[(l+r)/2,.2],[l+.2,.17],[r-.2,.17]]){
        const y=plan?Math.max(grade(x,b),floor(x,b)):grade(x,b);
        boxC(parts['ashlar-poros'],x,y,b,w+.16,.3,w+.16,.02);
        boxC(parts.timber,x,(y+.14+high)/2,b,w,high-y-.14,w,.012);
        if(w===.2)boxC(parts.timber,x,high-.06,b,r-l+.2,.24,.2,.01);
      }
    }
    for(const item of list)if(item.edge!==undefined){
      const [x,z,u,v]=item.seg;
      draw(item,Math.max(grade(x,z),grade(u,v))+(item.door?2.36:1.94));
    }
    if(p.well)well(parts,grade,p.well,p.id==='agora-industrial-k');
    if(p.vat)trough(parts,grade,p.vat);
    if(plan)group.add(finishRooms(p,plan,parts,tops));
    finish(group,parts,random);
    const home=open&&homeFittings[p.id];
    if(home)group.add(furnish(p.id,home.items,floor,9001+p.id.length*97,home.pots));
    if(home){
      // Every room its own painted wall, by its rank (city/wall-schemes.js).
      const painted=paintHouse(p.id,list.filter(w=>w.wing!==undefined).map(({wing,seg,openings,options})=>{
        const [x,z,u,v]=seg,[l,t,r,b]=p.wings[wing].rect;
        return {a:[x,z],b:[u,v],half:(options.thickness??.45)/2,top:tops[wing],openings:openings.map(o=>{const [s,w,,foot]=sill(seg,o),k=s/Math.hypot(u-x,v-z);return [s,w,(foot??grade(x+(u-x)*k,z+(v-z)*k)+.095)+2.108]}),
          sides:options.partition?[1,-1]:[((l+r)/2-x)*(z-v)+((t+b)/2-z)*(u-x)>0?1:-1]};
      }),floor,(u,v)=>{const i=roomAt(p,u,v);return i<0?null:{id:'room-'+i,rank:rankOf(p,i)}},{house:p.id,gables:p.wings.flatMap(({rect:[l,t,r,b],turn,ridge},i)=>{
        const run=(turn?r-l:b-t)/2+.31,rise=ridge??Math.min(1.08,.31*run),w=run-.32,y=tops[i]+.01,up=rise+.10;
        return (turn?[t,b]:[l,r]).map((at,k)=>{const n=turn?[0,k?-1:1]:[k?-1:1,0],mid=turn?(l+r)/2:(t+b)/2,P=s=>turn?[mid+s*w,at]:[at,mid+s*w],flip=(k===1)!==!!turn;
          return {n,a:P(flip?-1:1),b:P(flip?1:-1),foot:y,gable:[[0,0],[2*w,0],[w,up]]}});
      })});
      if(painted)group.add(painted);
    }
    return group;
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
