// A few shared occupations around the lane. Sit the board on the
// house's existing stone cap, or let brackets into the plaster above it.
import {declareWare} from '../materials/finish.js';
import * as T from 'three/webgpu';
import {MeshBuilder,boxC} from '../arch/geom.js';
import {hashString,mulberry32} from '../core/rng.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {ANCIENT_ROADS,classifyDeme} from './athens_master_plan.js';
import {paint,vessel,paintedMesh} from './household-objects.js';
import {streetSide} from './house-margins.js';
import {clearDoorsteps} from './threshold-crafts.js';

const trades={
  industrial_district:['stone','stone','bench','clay'],
  inner_kerameikos:['clay','bench','clay'],
  melite_koile:['stone','bench','clay','loom'],
  kollytos:['bench','loom','bench','clay'],
  kydathenaion:['loom','bench','loom','clay'],
  skambonidai:['bench','loom','clay'],
};

// The pier survey already avoids shutter arcs and the doorway. Exclude
// architectural projections such as ovens, gallery posts and stair cheeks.
// Project each triangle to the wall's own horizontal and vertical axes.
function clearPier(house,b){
  if(b.y>1.24||b.height<1.69)return false;
  const c=Math.cos(b.a),s=Math.sin(b.a);
  for(const part of [house.wood,house.socle,house.wall,house.roof]){
    const p=part.attributes.position;
    for(let i=0;i<p.count;i+=3){
      let excluded=63;
      for(let j=i;j<i+3;j++){
        const dx=p.getX(j)-b.x,dz=p.getZ(j)-b.z,y=p.getY(j)-b.y;
        const u=c*dx-s*dz,v=s*dx+c*dz;
        excluded&=(y<.004?1:y>1.66?2:0)|(u<-.9?4:u>.9?8:0)|(v<.008?16:v>.49?32:0);
        if(!excluded)return false;
      }
    }
  }
  return true;
}

export function workSites(archetypes,placements,{beds,occupied},clear,goods=[],stairs=[]){
  const candidates=[],pose=new T.Matrix4(),local=new T.Matrix4(),scale=new T.Vector3();
  for(const [i,house] of archetypes.entries()){
    // The open-front shops have counters of their own.
    if(i===8)continue;
    const piers=beds[i].filter(b=>clearPier(house,b));
    if(!piers.length)continue;
    for(const p of placements[i]){
      const choices=trades[classifyDeme(p.x,p.z)];
      if(!choices)continue;
      const rng=mulberry32(hashString('home-work:'+p.x.toFixed(2)+','+p.z.toFixed(2)));
      const lane=streetSide(p.x,p.z,p.rotY);
      if(rng()>(lane ? .89 : .27))continue;
      const ivy=occupied.get(p),ranked=[];
      for(const b of piers){
        if(ivy&&Math.hypot(ivy.x-b.x,ivy.z-b.z)<1.94)continue;
        const face=lane?(lane.u*Math.sin(b.a)+lane.v*Math.cos(b.a))/Math.max(.01,Math.hypot(lane.u,lane.v)):0;
        if(face<-.05)continue;
        ranked.push({b,score:face+.23*rng()});
      }
      if(!ranked.length)continue;
      ranked.sort((a,b)=>b.score-a.score);
      const first=Math.floor(rng()*choices.length);
      const width=.85+.15*rng(),tint=.76+.38*rng(),dye=Math.floor(5*rng());
      pose.makeRotationY(p.rotY).scale(scale.set(p.scaleX,p.scaleY,p.scaleZ)).setPosition(p.x,p.y,p.z);
      for(const {b} of ranked.slice(0,3)){
        local.makeRotationY(b.a).scale(scale.set(width,1,1)).setPosition(b.x,b.y,b.z);
        const matrix=local.premultiply(pose).clone(),e=matrix.elements;
        const depth=Math.hypot(e[8],e[10]),radius=.9*Math.hypot(e[0],e[2])+.09;
        const x=e[12]+e[8]*.17,z=e[14]+e[10]*.17,y=e[13];
        if(depth*.341>.39)continue;
        candidates.push({choices,first,p,b,x,y,z,matrix,radius,tint,depth,dye});
      }
    }
  }
  const open=clearDoorsteps(candidates,stairs,[],ANCIENT_ROADS),placed=new Set(),sites=[];
  // Work within a short length of street. Do not repeat the same
  // arrangement immediately next door, or occupy the existing pots.
  const nearby=new Map(),cell=x=>Math.floor(x/17);
  function mark(q,reach){
    for(let i=cell(q.x-reach);i<=cell(q.x+reach);i++)for(let j=cell(q.z-reach);j<=cell(q.z+reach);j++){
      const key=i+256*j;
      if(!nearby.has(key))nearby.set(key,[]);
      nearby.get(key).push(q);
    }
  }
  for(const q of goods)mark(q,2);
  for(const item of open){
    const {p,b,x,y,z,radius,depth,choices,first}=item;
    if(placed.has(p))continue;
    const local=nearby.get(cell(x)+256*cell(z))??[];
    if(local.some(q=>Math.abs(y-q.y)<1&&Math.hypot(x-q.x,z-q.z)<radius+.28))continue;
    for(let k=0;k<choices.length;k++){
      const kind=choices[(first+k)%choices.length];
      if(local.some(q=>q.matrix&&q.kind===kind&&(x-q.x)**2+(z-q.z)**2<17**2))continue;
      item.kind=kind;
      break;
    }
    if(!item.kind)continue;
    if(!clear(p,x,z,p.rotY+b.a,radius,.2*depth,y-.18*p.scaleY,y+1.67*p.scaleY))continue;
    placed.add(p);
    mark(item,17);
    sites.push(item);
  }
  return sites;
}

const walnut=paint(0x694127),pine=paint(0xa97143),oak=paint(0x885735);
function board(m,y,span){
  // Darker turned-under edge and separate planks on two oak corbels.
  for(const side of [-1,1]){
    const x=side*span*.35;
    boxC(m,x,y-.122,.14,.087,.091,.345,0,walnut);
    if(y){
      m.push().translate(x,y-.279,.104).rotateX(.68);
      boxC(m,0,0,0,.063,.39,.065,0,oak);
      m.pop();
    }
  }
  boxC(m,0,y-.035,.074,span,.07,.171,0,oak);
  boxC(m,0,y-.035,.245,span+.016,.07,.166,0,pine);
  boxC(m,0,y-.057,.329,span,.019,.004,0,walnut);
}

// The turned lip, dark interior and slip bands follow a single profile.
function jug(m,x,y,scale=1){
  const clay=0xbd6339,dark=0x42281e,rim=0xe19757;
  m.push().translate(x,y,.164).scale(scale);
  vessel(m,[[.067,0,dark],[.075,.019,clay],[.057,.033,dark],[.102,.074,clay],
    [.128,.159,rim],[.13,.18,dark],[.129,.201,dark],[.111,.255,clay],
    [.063,.296,rim],[.045,.321,dark],[.047,.371,clay],[.069,.38,dark],
    [.069,.401,rim],[.045,.401,dark],[.039,.365,0x211710],[.042,.308,0x180d08]],12);
  const path=new T.CatmullRomCurve3([[.044,.362],[.114,.355],[.15,.317],[.143,.264],[.107,.246]]
    .map(([x,y])=>new T.Vector3(x,y,0)));
  m.merge(new T.TubeGeometry(path,9,.016,6),null,walnut);
  m.pop();
}

function throwCloth(m,x,y,width,drop,over,dye){
  // A fold returns over the rod on the back of the hanging warp.
  const profile=over?[[.087,-drop*.49],[.101,0],[.135,.039],[.184,.038],[.208,-.006]]:
    [[.024,.01],[.21,.012],[.302,.012],[.327,-.012]];
  const z=over ? .214 : .332;
  for(const f of [.25,.66,.77,.847,.89,.925,1])profile.push([z,-drop*f]);
  function point(i,j){
    const u=i/12-.5,[v,h]=profile[j],t=Math.max(0,-h/drop);
    const wobble=Math.sin(24*u+t*.58)+.39*Math.cos(37*u-2*t);
    return [x+width*u+.031*t*t,h+y+t*(.064*u+.009*wobble),
      v+(.38+.62*t)*wobble*(over ? .021 : .004)];
  }
  for(let j=1;j<profile.length;j++)for(let i=0;i<12;i++){
    const hem=profile.length-j;
    const border=hem===2||hem===4||i===0||i===11;
    const gain=.84+.13*Math.sin(i*1.89+.16*j);
    m.quadP(point(i,j-1),point(i,j),point(i+1,j),point(i+1,j-1),paint(border?0xe0bc78:dye,gain));
  }
  for(let i=0;i<12;i++){
    const a=point(i,profile.length-1);
    boxC(m,a[0],a[1]-.026,a[2],.011,.066+.02*Math.sin(i*9),.009,0,paint(0xcda36c));
  }
}

function bench(m){
  // The coping forms a narrow seat. A heavy folded throw spills down
  // in front, with the drinking cup and a painted jug at the far end.
  m.push().translate(0,.07,0);
  board(m,0,1.72);
  throwCloth(m,-.355,0,.65,.31,false,0x944335);
  jug(m,.56,0,.95);
  m.push().translate(.29,0,.214);
  vessel(m,[[.041,0,0x3c231a],[.047,.018,0x8d4125],[.082,.085,0x381911],
    [.084,.1,0xd58341],[.073,.1,0x3a221c],[.032,.032,0x1e120c]],10);
  m.pop().pop();
}

function clay(m){
  board(m,.489,1.69);
  jug(m,-.65,.489,1.06);
  jug(m,-.323,.489,.78);
  for(const [x,count] of [[.016,2],[.371,4],[.68,1]]){
    for(let i=0;i<count;i++){
      m.push().translate(x,.489+.047*i,.164);
      vessel(m,[[.061,0,0x643725],[.066,.024,0x914728],[.121,.073,0xc67248],
        [.132,.096,0x442519],[.125,.105,0xe3a060],[.112,.093,0xac5126],[.05,.042,0x552718]],10);
      m.pop();
    }
  }
}

// A stoneworker has set a floral relief beside an unfinished blank.
// A wooden square and three differently dressed punches hang above.
function stone(m){
  board(m,.52,1.61);
  const pale=paint(0xd6c4a8),iron=paint(0x4c423a);
  for(const [x,w,y] of [[-.483,.47,.52],[-.475,.392,.597],[.342,.476,.52]]){
    boxC(m,x,y+.036,.171,w,.072,.241,0,paint(0xb6a588));
  }
  boxC(m,-.474,.844,.117,.351,.351,.152,0,pale);
  m.push().translate(-.474,.844,.194);
  for(let i=0;i<8;i++){
    m.rotateZ(Math.PI/4);
    const a=[0,.015,0],b=[.037,.092,.001],c=[0,.161,.003],d=[-.037,.092,.001],e=[0,.084,.046];
    m.triP(a,b,e,pale);m.triP(b,c,e,pale);m.triP(c,d,e,pale);m.triP(d,a,e,pale);
  }
  m.pop();
  m.push().translate(.354,.639,.17).rotateY(-.173);
  boxC(m,0,0,0,.507,.052,.05,0,pine);
  boxC(m,.15,.004,0,.11,.101,.168,0,walnut);
  m.pop();
  boxC(m,.045,1.454,.034,1.338,.098,.081,0,walnut);
  for(const x of [-.393,.138,.291,.444])boxC(m,x,1.454,.108,.04,.04,.124,0,pine);
  m.push().translate(-.393,1.495,.11).rotateZ(-.814);
  boxC(m,0,-.215,0,.051,.497,.04,0,oak);
  boxC(m,.19,.007,0,.344,.052,.04,0,pine);
  m.pop();
  for(const [x,len] of [[.138,.29],[.291,.391],[.444,.32]]){
    boxC(m,x,1.33,.118,.043,.193,.046,0,oak);
    boxC(m,x,1.23,.118,.05,.035,.05,0,iron);
    boxC(m,x,1.23-len*.5,.118,.027,len,.03,0,iron);
    boxC(m,x,1.23-len,.118,.053,.046,.022,0,iron);
  }
}

function loom(m){
  // Three lengths of dyed wool air over a round beam. A weighted end
  // and a loose corner leave the rails visible between the folds.
  for(const side of [-1,1]){
    boxC(m,.733*side,1.423,.08,.066,.082,.23,0,walnut);
    boxC(m,.733*side,1.461,.057,.095,.16,.086,0,oak);
  }
  m.push().translate(0,1.479,.151).rotateZ(Math.PI/2)
    .merge(new T.CylinderGeometry(.029,.029,1.71,8),null,pine).pop();
  throwCloth(m,-.452,1.479,.415,1.16,true,0x98402c);
  throwCloth(m,.032,1.479,.417,.82,true,0xd8bb89);
  throwCloth(m,.504,1.479,.312,1.32,true,0x436475);
}

export function addHouseWork(root,archetypes,placements,piers,clear,goods,stairs){
  const sites=workSites(archetypes,placements,piers,clear,goods,stairs);
  const tone=new T.Color(),dyes=[0xfff2d8,0xcadee6,0xffceac,0xf5ddbd,0xaba9bc];
  for(const [kind,build] of Object.entries({bench,clay,loom,stone})){
    const list=sites.filter(s=>s.kind===kind);
    if(!list.length)continue;
    const m=new MeshBuilder();
    build(m);
    const finish=kind==='loom'?'linen':kind==='clay'?'pottery':'timber';
    const mat=declareWare(new T.MeshStandardMaterial({name:'Household '+finish+' work',
      side:T.DoubleSide,vertexColors:true,roughness:.83}),finish);
    const {geometry}=paintedMesh(m,kind,mat);
    const mesh=new T.InstancedMesh(geometry,mat,list.length);
    mesh.name='neighborhoods:house-work-'+kind;
    mesh.receiveShadow=true;
    // Small brackets, dyed cloth and the shelf edge project onto the
    // plaster. Keep the light-facing instances even behind the player.
    mesh.castShadow=mesh.userData.castShadow=true;
    mesh.userData.streetDetailMaxDist=57;
    for(const [i,{matrix,tint,dye}] of list.entries()){
      mesh.setMatrixAt(i,matrix);
      if(kind==='loom')tone.setHex(dyes[dye]).multiplyScalar(tint);
      else tone.setRGB(tint,Math.sqrt(tint),1.87-tint);
      mesh.setColorAt(i,tone);
    }
    filterStaticInstances(mesh,.05,true,55,true);
    root.add(mesh);
  }
  return sites;
}
