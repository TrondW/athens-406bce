// Northern Agora. All coordinates are local metres and the open side is +Z.
// One continuous platform under the hall and returns. The joints of the
// paving never cut through a bearing or expose the terrain to the floor ray.
import {addBeatenFloor} from './stoa-floor.js';
import {Mesh} from 'three/webgpu';
import {MeshBuilder,boxC,lathe} from './geom.js';
import {pavingBlock} from './greek-dining.js';
import {royalBenches,royalPorch} from './agora-stoa.js';
import {ensureStoneUV} from './temple-distance.js';
import {carveLetters,pitch,lead} from './attic-lettering.js';
import {mulberry32} from '../core/rng.js';

// IG I³ 104, lines 1–2, dated 409/8. Secretary and archon, normalized
// to unspaced capitals including the restored E, ΥΕ of the first line.
// The decree names the stoa, not its exact position in front of it.
// https://epigraphy.packhum.org/text/106
function decreeHeading(m,x,z,h,width){
  const rows=['ΔΙΟΓΝΕΤΟΣΦΡΕΑΡΡΙΟΣΕΓΡΑΜΜΑΤΕΥΕ','ΔΙΟΚΛΕΣΕΡΧΕ'];
  const step=(width-.052)/50,scale=step/pitch,dy=lead*scale;
  const side=width/2-.005,rnd=mulberry32(409104);
  m.push().translate(x,.382,z).rotateY(Math.PI/2);
  const panel=(l,b,r,t)=>m.quadP([l,b,0],[r,b,0],[r,t,0],[l,t,0]);
  let y=h-.074;
  panel(-side,y,side,h-.005);
  for(const letters of rows){
    const half=step*letters.length/2;
    panel(-side,y-dy,-half,y);
    panel(half,y-dy,side,y);
    m.push().translate(0,y,0).scale(scale);
    carveLetters(m,letters,rnd);
    m.pop();
    y-=dy;
  }
  panel(-side,.005,side,y);
  m.pop();
}

const sections={
  royal:{courses:2,rise:.22,tread:.35,run:1.85},
  painted:{courses:3,rise:.245,tread:.317,run:4.65},
  zeus:{courses:4,rise:.24,tread:.36,run:2.6},
};

function laidCourse(b,x0,x1,z0,z1,top,h,n,stagger=false){
  const pitch=(x1-x0)/n;
  let left=x0;
  for(let j=0;j<n+Number(stagger);j++){
    const right=Math.min(x1,x0+(j+(stagger?.5:1))*pitch);
    pavingBlock(b,(left+right)/2,top,(z0+z1)/2,right-left,h,z1-z0);
    left=right;
  }
}

// Grade a compacted earth margin from the last riser back into the DEM.
// Consecutive rings share exactly the same vertices at every corner. The
// western end of the Painted Stoa starts one course lower (Shear 1984).
function footpath(b,outline,outer,y,ground,closed=true){
  for(let i=0;i<outline.length-(closed?0:1);i++){
    const j=(i+1)%outline.length;
    const [x0,z0,h0=0]=outline[i],[x1,z1,h1=0]=outline[j];
    const [u0,v0]=outer[i],[u1,v1]=outer[j];
    const count=Math.ceil(Math.hypot(x1-x0,z1-z0)/.87);
    const point=(k,r)=>{
      const f=k/count,t=r/6;
      const x=(x0+(x1-x0)*f)*(1-t)+(u0+(u1-u0)*f)*t;
      const z=(z0+(z1-z0)*f)*(1-t)+(v0+(v1-v0)*f)*t;
      const g=ground(x,z),bed=y+h0+(h1-h0)*f;
      const level=Math.max(g,bed);
      return [x,level+(g-level)*t+.018-.063*t*t,z];
    };
    const ring=k=>Array.from({length:7},(_,r)=>point(k,r));
    let a=ring(0);
    for(let k=0;k<count;k++){
      const c=ring(k+1);
      for(let r=0;r<6;r++){
        b.triP(a[r],c[r+1],a[r+1]);
        b.triP(a[r],c[r],c[r+1]);
      }
      a=c;
    }
  }
}

export function buildNorthTerrace(g,plan,{W,D},heightAt,materials){
  const {id,wing}=plan,{courses,rise,tread,run}=sections[id];
  const A=W/2,B=D/2,L=wing?.depth??0,C=A-(wing?.width??0);
  const light=new MeshBuilder(),grey=new MeshBuilder(),clay=new MeshBuilder();
  const base=new MeshBuilder(),bench=new MeshBuilder(),lithos=new MeshBuilder();
  function finish(b,material,label,floor=false){
    if(b.empty)return;
    const geo=b.geometry();ensureStoneUV(geo);
    const m=new Mesh(geo,material);
    m.name='monument:'+id+'-'+label;
    m.receiveShadow=true;
    m.castShadow=label!=='earthen-apron';
    if(floor)Object.assign(m.userData,{walkable:true,noMerge:true,walkableMaxLift:4});
    if(label==='bench')m.userData.noMerge=true;
    g.add(m);
  }
  for(let i=0;i<courses;i++){
    const b=wing&&i%2?grey:light;
    const extra=i*tread,top=.30-i*rise;
    const edge=B+extra,depth=i?tread+.045:1.23;
    const west=-A-(id==='painted'?extra:0);
    const h=rise;
    function row(x0,x1,z0,z1,n){
      if(i>0)return laidCourse(b,x0,x1,z0,z1,top,h,n,i%2===1);
      // Cut the top stones to the actual interaxes. A fixed two-metre
      // module otherwise puts a joint under the Poikile's middle shaft.
      const xs=plan.columns.filter(([x,z])=>z===B-.72&&x>x0&&x<x1).map(([x])=>x);
      let left=x0;
      for(let k=0;k<xs.length;k++){
        const right=k+1===xs.length?x1:(xs[k]+xs[k+1])/2;
        pavingBlock(b,(left+right)/2,top,(z0+z1)/2,right-left,h,z1-z0);
        left=right;
      }
    }
    // A solid bed behind the front stretchers.
    boxC(b,(A+west)/2,top-h/2,(edge-depth-B)/2,A-west,h,B+edge-depth);
    if(wing){
      const c=C-extra;
      row(-c,c,edge-depth,edge,11);
      for(const s of [-1,1]){
        // Place the ends in identical local frames, with their inner
        // margins mitred into the central court.
        b.push().scale(s,1,1);
        boxC(b,(A+c+depth)/2,top-h/2,edge-depth+L/2,A-c-depth,h,L);
        laidCourse(b,c,A,edge+L-depth,edge+L,top,h,6,i%2===1);
        const lo=edge-depth;
        for(let j=0;j<3;j++)
          pavingBlock(b,c+depth/2,top,lo+(j+.5)*L/3,depth,h,L/3);
        b.pop();
      }
    }else row(west,A,edge-depth,edge,id==='royal'?9:20);
  }
  // An additional western tread belongs only to the Poikile. On the
  // south face this is the rough levelling course and has no tread.
  const bed=.30-courses*rise,extra=(courses-1)*tread,front=B+extra;
  const west=-A-(id==='painted'?courses*tread:0);
  const bottom=-3.0;
  const footing=(x0,x1,z0,z1,y)=>boxC(base,(x0+x1)/2,(bottom+y)/2,(z0+z1)/2,x1-x0,y-bottom,z1-z0);
  footing(west+(id==='painted'?tread:0),A,-B,front,bed);
  if(id==='painted'){
    footing(west,west+tread,-B,front,bed-rise);
    for(let i=0;i<9;i++){
      const d=(B+front)/9;
      pavingBlock(light,west+tread/2,bed,-B+(i+.5)*d,tread,rise,d);
    }
  }
  if(wing)for(const side of [-1,1]){
    const mid=side*(A+C-extra)/2,half=(A-C+extra)/2;
    footing(mid-half,mid+half,front,front+L,bed);
  }
  // The interior surface stops behind the bare Doric stylobate. Carry
  // the same surface through the returns without overlapping polygons.
  const back=-B+.65,edge=B-1.23,deep=edge-back,floors=[{x0:-A+.65,x1:A-.65,z0:back,z1:edge,walls:'new',
    lines:[[edge-.24*deep,.95,.95],[back+.30*deep,.85,.7]]}];
  if(wing)for(const s of [-1,1]){
    const x=s*((C+A)/2+.29),half=(A-C-1.88)/2;
    floors.push({x0:x-half,x1:x+half,z0:edge,z1:edge+L,across:true,walls:'',lines:[[x,.9,.7]]});
  }
  addBeatenFloor(g,'monument:'+id+'-floor',floors,.325);
  const cos=Math.cos(g.rotation.y),sin=Math.sin(g.rotation.y);
  const ground=(x,z)=>heightAt(g.position.x+cos*x+sin*z,g.position.z-sin*x+cos*z)-g.position.y;
  function outline(t){
    const westEnd=id==='painted'?-rise:0;
    // On the narrow lane between the Basileios and the north wing of
    // Zeus the two banks must meet the ground before they reach the
    // neighbouring wall.
    const x0=west-(id==='royal'?.32:1)*t,x1=A+(wing?.38:1)*t;
    const pts=[[x0,-B-t,westEnd],[x1,-B-t],[x1,front+L+t]];
    if(wing){
      const c=C-extra-t;
      pts.push([c,front+L+t],[c,front+t],[-c,front+t],[-c,front+L+t]);
    }
    if(id==='painted')pts.push([west+tread,front+t]);
    pts.push([x0,front+L+t,westEnd]);
    return pts;
  }
  footpath(clay,outline(0),outline(run),bed,ground);
  if(id==='royal'){
    // The Lithos, just south of the later northern annex. A burnished
    // top carried on rough sides (Shear 1971 pp. 259–260). Its elevation
    // before the fourth-century changes cannot be recovered exactly.
    const x=1.59;
    boxC(lithos,x,-.03,B+.64,2.924,.25,.57,.012);
    pavingBlock(lithos,x,.154,B+.485,2.95,.074,.95);
    const rear=front,tip=6.916;
    // No continuous column-bearing stylobate at the north porch.
    boxC(clay,5.685,-.39,(rear+tip)/2,5.07,.94,tip-rear);
    footpath(clay,[[8.22,rear],[8.22,tip],[3.15,tip],[3.15,rear]],
      [[9.6,rear],[9.6,9.04],[1.88,9.04],[1.88,rear]],-.115,ground,false);
    const supports=new MeshBuilder(),timber=new MeshBuilder(),tile=new MeshBuilder();
    const marble=new MeshBuilder();
    for(const [u,v] of royalPorch.columns){
      const r=royalPorch.diameter/2;
      supports.push().translate(u,0,v);
      boxC(supports,0,.03,0,.486,.33,.486,.008);
      lathe(supports,[[r,.195],[r*.972,.46],[r*.814,2.645],
        [r*.846,2.660],[r*.846,2.69],[r*.945,2.71],[r*1.15,2.79]],24);
      boxC(supports,0,2.836,0,.411,.092,.411,.005);
      supports.pop();
    }
    // A light, single-pitched roof is a reconstruction. Bind the side
    // beams into the old architrave and carry rafters above the end tie.
    for(const u of [3.47,7.90])boxC(timber,u,3.016,4.94,.28,.268,3.61,.006);
    boxC(timber,5.685,3.016,6.55,4.15,.268,.29,.006);
    boxC(timber,5.685,3.34,3.744,4.76,.38,.354,.006);
    const angle=.146;
    for(const b of [timber,tile])b.push().translate(5.685,3.15,6.55).rotateX(angle);
    for(let j=-4;j<=4;j++)
      boxC(timber,j*.572,.083,-1.169,.139,.207,3.32,.005);
    boxC(timber,0,.219,-1.182,5.13,.065,3.35);
    for(let i=0;i<9;i++){
      for(let j=0;j<5;j++)
        boxC(tile,(i-4)*.574,.271,-2.525+j*.673,.574,.052,.672,.004);
    }
    for(let i=0;i<=9;i++)
      boxC(tile,(i-4.5)*.574,.304,-1.18,.119,.076,3.4,.026);
    timber.pop();tile.pop();
    // Common socket for adjacent stone tablets. Only the middle stele
    // bears an identifiable heading. Keep other fields as ruling.
    const {x:u,z:v,w,d,tabletWidth,tabletThickness}=royalPorch.lawBase;
    boxC(supports,u,.202,v,w,.244,d,.013);
    boxC(supports,u,.35,v,w-.05,.065,d-.04,.006);
    for(let i=-1;i<=1;i++){
      const z=v+i*tabletWidth,h=1.697+.014*i,face=u+tabletThickness/2;
      boxC(marble,u,.382+h/2,z,tabletThickness,h,tabletWidth,.005,null,{px:i!==0});
      boxC(marble,u,.411+h,z,tabletThickness+.03,.058,tabletWidth-.003,.006);
      if(i===0)decreeHeading(marble,face,z,h,tabletWidth);
      for(let j=0;j<48;j++){
        const x=face+.0006,y=.565+j*.027+(j>=21?.041:0)+(j>=35?.04:0);
        const length=.6+.052*Math.sin(i+17*j);
        supports.quadP([x,y,z+.334],[x,y,z+.334-length],
          [x,y+.006,z+.334-length],[x,y+.006,z+.334]);
      }
    }
    finish(supports,materials.poros,'porch-columns');
    finish(timber,materials.timber,'porch-roof-timber');
    finish(tile,materials.tile,'porch-roof-tile');
    finish(marble,materials.marble,'stelai');
    // Three courses of uncovered yellow limestone survived to 1.2 m
    // on the northern return. Continue the bond behind the benches.
    const dado=new MeshBuilder();
    function stretchers(width){
      const n=Math.round(width/1.28),pitch=width/n;
      for(let j=0;j<3;j++){
        let left=-width/2;
        for(let k=0;k<n+(j%2);k++){
          const right=Math.min(width/2,left+pitch*(k===0&&j===1?.5:1));
          boxC(dado,(left+right)/2,.50+.4*j,0,right-left,.4,.69,.006);
          left=right;
        }
      }
    }
    dado.push().translate(0,0,-B+.32);stretchers(W);dado.pop();
    for(const s of [-1,1]){
      dado.push().translate(s*(A-.32),0,.3325).rotateY(Math.PI/2);
      stretchers(D-.665);dado.pop();
    }
    finish(dado,materials.ochre,'ashlar');
    for(const {x,z,w,d} of royalBenches({W,D})){
      const along=w>d,span=along?w:d,n=Math.ceil(span/1.62);
      bench.push().translate(x,.325,z).rotateY(along?0:Math.PI/2);
      for(let i=0;i<n;i++){
        const pitch=span/n,u=-span/2+(i+.5)*pitch;
        pavingBlock(bench,u,.065,0,pitch,.065,.79);
        for(const s of [-1,1])
          boxC(bench,u+s*pitch*.32,.216,0,.188,.302,.412,.012);
        boxC(bench,u,.42,0,pitch-.005,.106,.558,.012);
      }
      bench.pop();
    }
  }
  finish(base,materials.poros,'foundation');
  finish(light,materials.stone,'stylobate',true);
  finish(grey,materials.grey,'hymettian-treads',true);
  finish(clay,materials.clay,'earthen-apron',true);
  finish(lithos,materials.ochre,'lithos',true);
  finish(bench,materials.poros,'bench');
}
