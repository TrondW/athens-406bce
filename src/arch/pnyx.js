// Pnyx I. Local +Z is downhill toward the Agora. Kourouniotes and
// Thompson (Hesperia 1, pp.100–104) describe the angle of the returns,
// block beddings, terrace width and trampled filling. The timberwork is
// hypothetical. Nothing survives of the speaker's platform itself.
import {MeshBuilder,boxC,lathe,surface,tube} from './geom.js';
import {pitcher,pavingBlock} from './greek-dining.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {mulberry32} from '../core/rng.js';
import {BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,Vector3} from 'three';

const half=28,wing=11,end=half+wing/2,wall=22,rows=31;
const edge=x=>wall-Math.sqrt(3)*Math.max(0,Math.abs(x)-half);
const ramp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>ramp(t)**2*(3-2*ramp(t));

export function pnyxPlan(heightAt){
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.pnyx_phase_1;
  const y=heightAt(x,z),a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const ground=(u,v)=>heightAt(x+u*c+v*s,z-u*s+v*c)-y;
  const floor=ground(0,wall)+1.68;
  function soil(x,z){
    const natural=ground(x,z),side=Math.max(0,Math.abs(x)-6.75);
    // A level front terrace, rising toward the wings. Taper the fill
    // into the rock slope uphill, leaving the east shoulder accessible.
    const top=floor+side*side*.0022;
    const blend=smooth((z-7)/8)*smooth((end-Math.abs(x))/3.4);
    const ridge=.015*Math.sin(1.55*x+z)*Math.cos(z*.79-x*.83);
    // Break the join between the levelled fill and the hillside. The
    // band narrows toward the stone returns and dies out before the dais.
    const lip=smooth((z-8)/2)*smooth((14-z)/2)*smooth((half-Math.abs(x))/4);
    const erosion=.047*Math.sin(x*1.39+z*.51)+.028*Math.cos(3.79*x-.77*z)
                  -.021*Math.sin(x*4.87+.59*z);
    const trampled=Math.abs(x)<6.7 && z>=15;
    return (natural-.082)*(1-blend)+Math.max(top,natural+.04)*blend+lip*erosion+(trampled?0:ridge);
  }
  const benches=[
    {x:-4.81,z:19.44,yaw:.132,width:2.91},
    {x:4.67,z:19.87,yaw:-.163,width:3.32},
  ];
  const bema={x:0,z:17.98,width:4.32,depth:2.82,step:.174};
  const runs=[
    {x:-half-wing/4,z:(wall+edge(end))/2,yaw:-Math.PI/3,length:wing},
    {x:0,z:wall,yaw:0,length:half*2},
    {x:half+wing/4,z:(wall+edge(end))/2,yaw:Math.PI/3,length:wing},
  ];
  const point=(run,u,v=0)=>[run.x+Math.cos(run.yaw)*u+Math.sin(run.yaw)*v,
    run.z-Math.sin(run.yaw)*u+Math.cos(run.yaw)*v];
  return {ground,soil,edge,point,floor,benches,bema,runs,half,wing,end,wall};
}

function terrace(m,p){
  // The end of every column of fill follows the two angled returns.
  const pos=(x,i)=>{
    const z=7+(p.edge(x)-7)*i/rows;
    return [x,p.soil(x,z),z];
  };
  // Share normals across the terrace. Sample its slope in
  // metres so the taper at the returns does not distort the normals.
  // The vertical face behind the wall keeps its own hard edge.
  const column=x=>Array.from({length:rows+1},(_,i)=>{
    const [u,y,z]=pos(x,i),h=.39;
    return m.v(u,y,z,p.soil(u-h,z)-p.soil(u+h,z),2*h,p.soil(u,z-h)-p.soil(u,z+h));
  });
  let left=column(-end);
  for(let x=-end;x<end;x+=.5){
    const right=column(x+.5);
    for(let i=0;i<rows;i++)m.q(left[i],left[i+1],right[i+1],right[i]);
    const a=pos(x,rows),b=pos(x+.5,rows);
    m.quadP(a,[a[0],a[1]-2.6,a[2]],[b[0],b[1]-2.6,b[2]],b);
    left=right;
  }
}

// Two informal approaches merge at the lowest tread. The cross traffic
// rounds the corners on its way to the officials' benches.
function approachX(z){
  return .21*Math.sin(z*1.33)+.16*(z-15);
}

// The thinner margins of the fill mix with pale local dust. Derive the
// transition from the vertical section, including where it turns uphill
// at the two returns. The traffic across the platform compacts the soil.
export function pnyxEarthTint(p,x,y,z){
  const loose=1-smooth((y-p.ground(x,z)-.043)/.43);
  const dust=Math.sin(x*1.29+z*.77)*Math.cos(.87*x-1.23*z);
  const {bema:b}=p;
  const front=b.z-b.depth/2-.416;
  const approach=smooth((z-10.7)/2.5)*(1-smooth((Math.abs(x-approachX(z)-.21*dust)-.32)/1.16));
  const across=(1-smooth(Math.abs(z-front+.66+.34*dust)/1.15))
    *(1-smooth((Math.abs(x)-4)/6));
  const bend=Math.abs(x)-3.4-.21*dust-.26*(z-front);
  const sides=smooth((z-13)/3)*(1-smooth((z-18.7)/1.4))*(1-smooth(Math.abs(bend)/1.13));
  const wear=Math.max(approach,.78*across,.73*sides);
  const dx=Math.max(0,Math.abs(x)-b.width/2-.416);
  const dz=Math.max(0,Math.abs(z-b.z)-b.depth/2-.416);
  const lip=1-smooth(Math.hypot(dx,dz)/.56);
  let shade=0;
  for(const bench of p.benches){
    const c=Math.cos(bench.yaw),s=Math.sin(bench.yaw);
    const u=Math.abs((x-bench.x)*c-(z-bench.z)*s);
    const v=Math.abs((x-bench.x)*s+(z-bench.z)*c);
    shade=Math.max(shade,(1-smooth((u-bench.width*.5+.22)/.52))*(1-smooth(v/.69)));
  }
  const dustRim=.115*Math.sin(Math.PI*Math.min(1,wear*1.67))*(1-loose);
  const value=1+.215*loose+.061*dust-.30*wear*(1-loose)
    -.39*lip-.34*shade+dustRim;
  return [value,value+.036*loose-.033*wear,value+.023*loose-.062*wear];
}

// The terrace vertices are half a metre apart. Store the contact of the
// eight splayed feet and the thin line beneath the tread at 24 mm instead.
// Red modulates ambient light, green records lighter polish in walked
// areas. Leave the surveyed walk surface and its baked lighting intact.
export function pnyxFootfall(p,geometry,material){
  const w=768,h=512,ppm=w/18;
  const data=new Uint8Array(w*h*4).fill(255),rand=mulberry32(406714);
  const {position}=geometry.attributes,uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    uv[2*i]=.5+position.getX(i)/18;
    uv[2*i+1]=(position.getZ(i)-10)/12;
  }
  geometry.setAttribute('uv1',new BufferAttribute(uv,2));
  // A rotated rectangle with a feathered margin, in local metres.
  function mark(x,z,a,b,yaw,margin,depth,polish=0){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const rx=(a*Math.abs(c)+b*Math.abs(s)+margin)*ppm;
    const rz=(a*Math.abs(s)+b*Math.abs(c)+margin)*ppm;
    const cx=(x+9)*ppm-.5,cz=(z-10)*ppm-.5;
    for(let j=Math.max(1,Math.ceil(cz-rz));j<Math.min(h-1,cz+rz);j++){
      for(let i=Math.max(1,Math.ceil(cx-rx));i<Math.min(w-1,cx+rx);i++){
        const u=Math.max(0,Math.abs((i-cx)*c-(j-cz)*s)/ppm-a);
        const v=Math.max(0,Math.abs((i-cx)*s+(j-cz)*c)/ppm-b);
        const t=1-smooth(Math.sqrt(u*u+v*v)/margin);
        if(!t)continue;
        const k=4*(j*w+i);
        data[k]=Math.min(data[k],255*(1-depth*t));
        data[k+1]=Math.min(data[k+1],255*(1-polish*t));
      }
    }
  }
  const b=p.bema,front=b.z-b.depth/2-.416;
  mark(0,b.z,b.width/2+.394,b.depth/2+.394,0,.23,.86);
  // Partial impressions where people break stride, turn or sit.
  function scuff(x,z,yaw){
    const depth=.095+rand()*.22;
    mark(x,z,.012,.041,yaw,.058,depth,.22);
    if(rand()<.57)mark(x-.13*Math.sin(yaw),z-.13*Math.cos(yaw),.005,.012,yaw,.044,depth*.84,.13);
  }
  for(const bench of p.benches){
    mark(bench.x,bench.z,bench.width/2-.24,.14,bench.yaw,.38,.44);
    for(const sign of [-1,1])for(const t of [-.147,.147]){
      const [x,z]=p.point(bench,sign*(bench.width/2-.27+.185*Math.tan(.083)),t);
      mark(x,z,.054,.054,bench.yaw,.139,.96);
    }
    for(let k=0;k<23;k++){
      const [x,z]=p.point(bench,(rand()-.5)*bench.width,-.28-rand()*.66);
      scuff(x,z,bench.yaw+rand()*1.8-.9);
    }
  }
  for(let i=0;i<12;i++){
    const centre=(rand()-.5)*1.35;
    let z=11.68+rand(),side=1;
    while(z<front-.1){
      const x=approachX(z)+centre+side*.115+(rand()-.5)*.18;
      if(rand()<.74)scuff(x,z,.21+.69*(rand()-.5));
      side*=-1;
      z+=.42+rand()*.32;
    }
  }
  for(let i=0;i<89;i++){
    const x=(rand()-.5)*13;
    scuff(x,front-.2-rand()**1.6*1.15,Math.PI*.5+.89*(rand()-.5));
  }
  const texture=new DataTexture(data,w,h);
  texture.channel=1;
  texture.name='Pnyx trampled fill';
  texture.generateMipmaps=true;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.magFilter=LinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  material.aoMap=material.roughnessMap=texture;
}

// Sample the triangles drawn in the straight central section of the
// terrace. The 50 cm grid follows a diagonal from (0,0) to (1,1).
function surfaceY(p,x,z){
  const step=(wall-7)/rows;
  const a=Math.floor(2*x)/2,b=7+Math.floor((z-7)/step)*step;
  const u=2*(x-a),v=(z-b)/step;
  return p.soil(a,b)*(1-Math.max(u,v))+p.soil(a+.5,b+step)*Math.min(u,v)
    +(u>=v?p.soil(a+.5,b)*(u-v):p.soil(a,b+step)*(v-u));
}

// Rough picked local limestone, approximately 0.22 by 0.50 m, with
// irregular lengths and a worn top arris. Each course recedes uphill.
function fieldstone(m,w,h,d,rand,exposedBack){
  const x=w/2,z=d/2;
  const outline=[[-x,-z],[-x,z-.036],[-x+.027+rand()*.034,z],
    [x-.045,z-.005*rand()],[x,z-.027],[x,-z]];
  const top=outline.map(([a,b])=>[a*.95,h,b*.94]);
  const shoulder=outline.map(([a,b])=>[a,h-.009-rand()*.016,b]);
  const toe=outline.map(([a,b])=>[a*.985,0,b*.991]);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    if(i!==5 || exposedBack){ // the two highest courses can rise above the fill
      m.quadP(toe[i],toe[j],shoulder[j],shoulder[i]);
      m.quadP(shoulder[i],shoulder[j],top[j],top[i]);
    }
    m.triP([0,h,0],top[i],top[j]);
  }
}

function retainingWall(m,p,rand){
  for(const run of p.runs){
    m.push().translate(run.x,0,run.z).rotateY(run.yaw);
    for(let row=0;row<11;row++){
      const setback=row*.114;
      const join=setback/Math.sqrt(3);
      const r=run.length/2;
      const end=r+(run.yaw>0?0:join);
      let start=-r-(run.yaw<0?0:join);
      while(start<end){
        let stop=Math.min(start+.24+rand()*.55,end);
        if(end-stop<.205)stop=end;
        const u=(start+stop)/2;
        const [x,z]=p.point(run,Math.max(-r,Math.min(r,u)));
        const top=p.soil(x,z)+.106-row*.22+(rand()-.5)*.018;
        const d=.47+rand()*.074;
        // Backfill below the stepped outer face reaches the true grade.
        const [gx,gz]=p.point(run,u,setback+.21);
        if(top>p.ground(gx,gz)-.27){
          m.push().translate(u,top-.221,setback+(rand()-.5)*.027);
          fieldstone(m,stop-start-.006,.221,d,rand,row<2);
          m.pop();
          if(row>2)boxC(m,u,top-.116,(setback-.31)/2,stop-start+.001,.235,setback-.07,
            0,null,{bottom:false,nz:false,px:stop===end,nx:start<=-r});
        }
        start=stop;
      }
    }
    m.pop();
  }
}

// The vertical fibres of rough_wood run along each timber, including
// the splayed legs. Store the cuts separately from the irradiance mesh.
function boardCharts(){
  const cuts=[];
  function board(m,shape,x,y,z,w,h,d,bevel){
    const first=m.count;
    shape(m,x,y,z,w,h,d,bevel);
    const axis=w>=h&&w>=d?0:h>=d?1:2;
    cuts.push({m,first,end:m.count,axis,toLocal:m.m.clone().invert()});
  }
  function chart(m,g){
    const {position,normal,uv}=g.attributes;
    const p=new Vector3(),n=new Vector3(),origin=new Vector3();
    for(const [i,cut] of cuts.entries()){
      if(cut.m!==m)continue;
      const {first,end,axis,toLocal}=cut;
      origin.fromBufferAttribute(position,first).applyMatrix4(toLocal);
      // A whole tile offset distinguishes the cut boards from the
      // tablet and small fittings in the same draw.
      const u=-3.65+.3*Math.sin(i*2.141),v=.67*Math.sin(i*1.709);
      for(let j=first;j<end;j++){
        p.fromBufferAttribute(position,j).applyMatrix4(toLocal).sub(origin);
        n.fromBufferAttribute(normal,j).transformDirection(toLocal);
        const b=p.getComponent((axis+1)%3),c=p.getComponent((axis+2)%3);
        const cap=Math.abs(n.getComponent(axis))>.85;
        uv.setXY(j,u+.4*(b+.73*c),v+.43*(cap?b-c:p.getComponent(axis)));
      }
    }
  }
  return {board,chart};
}

// Small relieved edges distinguish the deck planks in raking light.
// Their shallow slope is still traversable at the joints.
function deckBoard(m,center,y,z,width,height,depth){
  const left=center-width/2,right=center+width/2,back=z+depth;
  const shoulder=y-.014;
  boxC(m,center,(shoulder+y-height)/2,z+depth/2,width,height-.014,depth,0,null,{top:false});
  m.quadP([right,shoulder,z],[right,y,z+.022],[right,y,back-.022],[right,shoulder,back]);
  m.quadP([left,shoulder,back],[left,y,back-.022],[left,y,z+.022],[left,shoulder,z]);
  const lip=[[z,shoulder],[z+.022,y],[back-.022,y],[back,shoulder]];
  for(let i=1;i<lip.length;i++){
    const [a,lo]=lip[i-1],[b,hi]=lip[i];
    m.quadP([left,lo,a],[left,hi,b],[right,hi,b],[right,lo,a]);
  }
}

function platform(m,p,board){
  const {z,width,depth,step}=p.bema;
  const floor=p.floor,front=z-depth/2;
  // The two steps have continuous top surfaces. Bevel the faces below
  // those surfaces so a capsule cannot fall through a plank joint.
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      const x=i*.971;
      board(m.cedar,boxC,x,floor+step-.064,z+side*(depth/2-.116),.165,step*2-.032,.175,.008);
    }
    board(m.cedar,boxC,0,floor+2*step-.135,z+side*(depth/2-.079),width-.045,.145,.119,.006);
    board(m.cedar,boxC,side*(width/2-.11),floor+step-.02,z,.145,step*2-.099,depth-.287,.01);
    for(let k=-2;k<=2;k++)
      boxC(m.pins,k*.971,floor+2*step-.138,z+side*(depth/2-.017),.041,.039,.024,.003);
  }
  // Mortise three bearers into the crosspieces beneath the deck. The
  // planks then span about one metre between supports.
  for(let k=-1;k<=1;k++){
    board(m.cedar,boxC,k*.971,floor+step*2-.13,z,.12,.124,depth-.277,.005);
  }
  // Low perimeter tread. Shallow arrises distinguish the two planks
  // without exposing a vertical edge to the foot sampler.
  const tread=floor+step;
  for(const sign of [-1,1]){
    const rise=step-.054;
    for(let i=-2;i<=2;i++){
      const span=(width+.77)/5;
      board(m.cedar,boxC,i*span,floor+rise/2-.015,z+sign*(depth/2+.205),span,rise+.03,.391,.005);
    }
    for(let i=-1;i<=1;i++)
      board(m.cedar,boxC,sign*(width/2+.205),floor+rise/2-.015,z+i*depth/3,.391,rise+.03,depth/3,.005);
    for(let i=0;i<2;i++){
      const off=(i+.5)*.208;
      board(m.worn,pavingBlock,0,tread,z+sign*(depth/2+off),width+.832,.054,.208);
      board(m.worn,pavingBlock,sign*(width/2+off),tread,z,.208,.054,depth);
    }
    for(const k of [-2,-1,0,1,2]){
      m.pins.push().translate(k*.971,floor+rise*.54,z+sign*(depth/2+.4005)).rotateX(sign*Math.PI/2);
      lathe(m.pins,[[.016,-.009],[.016,.003],[.014,.005]],10,{capTop:true});
      m.pins.pop();
    }
  }
  const pitch=depth/11;
  for(let i=0;i<11;i++){
    const y=floor+2*step;
    board(i===2||i===7?m.cedar:m.worn,deckBoard,0,y,front+i*pitch,width,.068,pitch);
  }
}

function seat(m,p,b,board){
  const {x,z,yaw,width}=b;
  for(const mb of [m.cedar,m.worn,m.pins])mb.push().translate(x,p.floor,z).rotateY(yaw);
  for(const sign of [-1,1]){
    const u=sign*(width/2-.27);
    for(const t of [-.147,.147]){
      m.cedar.push().translate(u,.185,t).rotateZ(sign*.083);
      board(m.cedar,boxC,0,0,0,.086,.421,.086,.005);
      m.cedar.pop();
    }
    board(m.cedar,boxC,u,.355,0,.107,.098,.461,.006);
    board(m.worn,boxC,0,.435,sign*.115,width,.068,.228,.005);
    board(m.cedar,boxC,0,.331,sign*.186,width-.31,.105,.063,.003);
    for(const k of [-1,1])boxC(m.pins,k*(width/2-.25),.333,sign*.222,.03,.031,.026,.003);
  }
  for(const mb of [m.cedar,m.worn,m.pins])mb.pop();
}

// A folded writing tablet and stylus set aside at one end of the bench.
function papers(m,p){
  const b=p.benches[0];
  for(const mb of [m.wax,m.worn,m.pins])
    mb.push().translate(b.x,p.floor+.469,b.z).rotateY(b.yaw).translate(.86,0,-.013).rotateY(.14);
  // Set the wax into a shallow well. The stylus rests on the wax
  // within the frame, its wider end flattened for smoothing.
  for(const u of [-.097,.097]){
    boxC(m.worn,u,.005,0,.188,.010,.262,.0015);
    boxC(m.wax,u,.012,0,.158,.004,.23);
    for(const k of [-1,1]){
      boxC(m.worn,u+k*.0865,.014,0,.015,.008,.262,.001);
      boxC(m.worn,u,.014,k*.123,.158,.008,.016,.001);
    }
  }
  for(const k of [-1,1]){
    tube(m.pins,(t,q)=>{
      q[0]=.011*Math.cos(Math.PI*t);
      q[1]=.016+.007*Math.sin(Math.PI*t);
      q[2]=k*.094;
    },.0018,10,6);
  }
  m.pins.push().translate(-.104,.018,.01).rotateY(-.44).rotateX(Math.PI/2);
  lathe(m.pins,[[.0006,-.093],[.0036,-.075],[.004,-.072],
    [.004,.064],[.003,.071],[.003,.083]],12,{capBottom:true});
  boxC(m.pins,0,.086,0,.014,.018,.004,.001);
  m.pins.pop();
  for(const mb of [m.wax,m.worn,m.pins])mb.pop();
}

function waterJug(m,p){
  const b=p.benches[1];
  // The black band belongs to the thrown wall and shares both rings.
  // Keep the pinched mouth across from the handle, angled up the bench.
  for(const mb of [m.clay,m.wax])mb.push().translate(b.x-.994,p.floor+.469,b.z-.103)
    .rotateY(Math.PI-.65).scale(1.06,1.22,1.06);
  pitcher({clay:m.clay,slip:m.wax},0,0,0);
  m.clay.pop();m.wax.pop();
}

// A single seat pad set down by the water jug. In Aristophanes' Knights
// the sausage seller offers Demos a cushion he has sewn for the Pnyx.
// A pinched seam joins the stuffed upper face and compressed underside.
function cushion(m,p){
  const b=p.benches[1];
  for(const mb of [m.cloth,m.linen])
    mb.push().translate(b.x,p.floor+.469,b.z).rotateY(b.yaw).translate(.329,0,-.003).rotateY(-.05);
  const ends=[0,.058,.092,.113,.125,.875,.887,.908,.942,1];
  for(let i=0;i<ends.length-1;i++){
    const mb=i%2?m.linen:m.cloth;
    const from=ends[i],to=ends[i+1],warp=t=>from+(to-from)*t;
    for(const upper of [true,false]){
      const sample=(t,v,q)=>{
        const u=warp(t),x=u*2-1,z=v*2-1;
        const round=Math.sqrt(Math.max(0,(1-x**4)*(1-z**4)));
        const seam=.031+.006*Math.sin(9*x+3*z)+.009*(x*z)**4;
        const pinch=.007*round*(1-round)*Math.sin(32*x+5*z)*Math.cos(11*z);
        const hollow=.011*Math.exp(-6*((x-.18)**2+(z+.21)**2));
        q[0]=.283*x*(1-.056*z**8)+.004*Math.sin(5*z+6*x);
        q[1]=upper?seam+(.058-hollow)*round+pinch:seam*Math.max(0,1-round*1.38);
        q[2]=.205*z*(1-.059*x**8)+.004*Math.sin(9*x+2*z);
      };
      const aux=(t,v)=>[warp(t)*.566,v*.41,0,0];
      surface(mb,sample,i===4?20:2,16,{flip:upper,aux});
    }
  }
  for(const mb of [m.cloth,m.linen])mb.pop();
}

function scatteredStone(m,p,rand){
  // Irregular exposed rock and pressed-in limestone chips cluster at the
  // sides, leaving a worn approach through the middle of the assembly.
  for(let i=0;i<990;i++){
    const x=(rand()<.5?-1:1)*(2.45+rand()**.76*29.7);
    const z=4+rand()*(p.edge(x)-4.51);
    const big=Math.abs(x)>10 && rand()<.062;
    const radius=big ? .15+rand()*.48 : .017+rand()**3*.082;
    const h=radius*(big ? .34 : .52);
    const y=Math.max(p.ground(x,z),p.soil(x,z))-h*.49;
    const n=big?8:5;
    const verts=[];
    for(let j=0;j<n;j++){
      const a=(j+.43*rand())*Math.PI*2/n;
      verts.push([x+radius*Math.sin(a),y-h*.54,z+radius*Math.cos(a)*.68]);
    }
    const top=[x+radius*.12,y+h*(.77+rand()*.43),z];
    for(let j=0;j<n;j++)m.triP(verts[j],verts[(j+1)%n],top);
  }

  // Small patches of limestone in the compacted fill either side of
  // the worn approach. Each edge is pressed into the actual triangle,
  // including where the grade changes beneath a single fragment.
  for(let i=0;i<92;i++){
    const wing=i>=26;
    const x=(i%2?1:-1)*(wing?3.04+rand()*15:1.13+rand()*5.2);
    const z=wing?11.2+rand()*7.52:11.35+rand()*4;
    const n=3+Math.floor(rand()*7);
    for(let j=0;j<n;j++){
      const u=x+(rand()-.5)*.85,v=z+(rand()-.5)*.58;
      const y=surfaceY(p,u,v);
      if(Math.abs(u)<.95||y<p.ground(u,v)+.07)continue;
      const r=.011+rand()**2*(wing?.088:.064),angle=rand()*Math.PI;
      const rise=.003+r*(.17+.13*rand());
      const top=[u,y+rise,v],ring=[];
      for(let k=0;k<5;k++){
        const q=(k+.4*rand())*Math.PI*.4;
        const a=r*Math.cos(q),b=r*.66*Math.sin(q);
        const ex=u+a*Math.cos(angle)+b*Math.sin(angle);
        const ez=v+a*Math.sin(angle)-b*Math.cos(angle);
        ring.push([ex,surfaceY(p,ex,ez)-rise*.55,ez]);
      }
      for(let k=0;k<5;k++)m.triP(ring[k],ring[(k+1)%5],top);
    }
  }
}

// Input heightAt(east,south) is the production DEM in metres ASL.
// All batches are site-local. Rotate about Y by bearingToRotY(bearingDeg),
// then translate by [east,heightAt(east,south),south] from pnyx_phase_1.
export function buildPnyx(heightAt){
  const plan=pnyxPlan(heightAt),rand=mulberry32(4061223);
  const mb=Object.fromEntries(['earth','limestone','rock','cedar','worn','pins','clay','wax','cloth','linen'].map(k=>[k,new MeshBuilder()]));
  terrace(mb.earth,plan);
  retainingWall(mb.limestone,plan,rand);
  const {board,chart}=boardCharts();
  platform(mb,plan,board);
  for(const bench of plan.benches)seat(mb,plan,bench,board);
  papers(mb,plan);
  waterJug(mb,plan);
  cushion(mb,plan);
  scatteredStone(mb.rock,plan,rand);
  return {plan,mb,chart};
}
