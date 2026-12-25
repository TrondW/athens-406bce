// The eleven gates outside the Kerameikos. Their roads and rough places are
// known, their buildings are not (Theocharaki, Hesperia 80 (2011), pp. 86-88,
// 104-112). What they share follows the evidence for walls of this date: a
// foot of trimmed limestone, sun-dried brick above it under lime plaster,
// timber lintels and floors, and a tiled roof. Heights, windows, roofs and the
// differences between them are conjectural.
import * as T from 'three/webgpu';
import {heightAt} from '../world/athens_heightfield.js';
import {chamferBox} from '../arch/geom.js';
import {gateFoot,gatePlan} from './athens_master_plan.js';
import {stoneFaces,coreWidth} from './kerameikos-stone.js';
import {courtTower} from './kerameikos-gates.js';
import {gateLeaves,gateOf,hang,roadLeaf} from './gate-leaves.js';

// tops: height of the two towers. stone: how far the masonry goes up them.
// roofs: over each tower. hall: what crosses the passage.
export const roadGateStyles={
  eriai:     {tops:[14.6,13.9],stone:2.2,roofs:['gable','open'],hall:'walk',head:4.7},
  acharnian: {tops:[15.4,15.4],stone:3.6,roofs:['gable','gable'],hall:'room',head:5.6,hoist:1},
  northeast: {tops:[15,13.7],stone:1.9,roofs:['hip','open'],hall:'walk',head:4.4},
  diochares: {tops:[14.6,14.6],stone:5.4,roofs:['open','open'],hall:'room',head:5.4},
  olympieion:{tops:[14.4,14.4],stone:2.6,roofs:['gable','gable'],hall:'walk',head:4.9},
  itonian:   {tops:[14,15.2],stone:2.1,roofs:['open','hip'],hall:'room',head:4.7},
  phaleric:  {tops:[15.2,14.2],stone:4.2,roofs:['hip','open'],hall:'room',head:5.4,hoist:1},
  south:     {tops:[13.9,14.5],stone:2,roofs:['gable','gable'],hall:'room',head:4.4},
  melitides: {tops:[14.8,13.9],stone:2.9,roofs:['hip','open'],hall:'walk',head:4.7},
  koile:     {tops:[14.2,14.2],stone:2.4,roofs:['open','open'],hall:'walk',head:4.9},
  piraeus:   {tops:[15.6,15],stone:3.2,roofs:['gable','hip'],hall:'room',head:5.6,hoist:-1},
};

export function gableRoof(quad,beam,boxG,w,d,h,over,along){
  // The ridge runs along x, or along z when `along` is set.
  const [a,b]=along?[d/2+over,w/2+over]:[w/2+over,d/2+over],S=Math.hypot(b,h),parts=[],t=.16;
  for(const s of [-1,1]){
    const p=[[-a*s,t,b*s],[a*s,t,b*s],[a*s,h+t,0],[-a*s,h+t,0]];
    parts.push(quad(...p,[0,0],[2*a,0],[2*a,S],[0,S]));
    parts.push(quad([-a*s,0,b*s],[a*s,0,b*s],p[1],p[0],[0,0],[2*a,0],[2*a,t],[0,t]));
    parts.push(quad([a*s,0,b*s],[-a*s,0,b*s],[-a*s,h,0],[a*s,h,0],[0,0],[2*a,0],[2*a,S],[0,S]));
    const n=Math.round(2*a/.62);
    for(let i=0;i<=n;i++){const x=-a+.08+(2*a-.16)*i/n;parts.push(beam([x,t+.03,b*s],[x,h+t+.02,0],.15,.09))}
    parts.push(beam([a*s,t+.05,b],[a*s,h+t+.07,0],.24,.2),beam([a*s,t+.05,-b],[a*s,h+t+.07,0],.24,.2));
  }
  parts.push(boxG(2*a+.1,.17,.3,0,h+t+.05,0));
  return parts.map(g=>along?g.rotateY(Math.PI/2):g);
}

export function roadGate(gs,mats,{quadG,triG,beamBetweenG,boxG,merge,hipRoof,saddle}){
  const {id,width:gw}=gs.gate,style=roadGateStyles[id],{tw,td,offset}=gatePlan(gs.gate),head=style.head;
  const {mudbrickMat:clay,socleMat:socle,porosMat:ashlar,timberMat:wood,roofMat:tile,bronzeMat:bronze,darkSlitMat:dark}=mats;
  const g=new T.Group(),y=heightAt(gs.x,gs.z),c=Math.cos(gs.rotY),s=Math.sin(gs.rotY);
  g.name='gate-'+id;g.position.set(gs.x,y,gs.z);g.rotation.y=gs.rotY;
  const world=(u,v)=>[gs.x+u*c+v*s,gs.z-u*s+v*c],rel=(u,v)=>heightAt(...world(u,v))-y;
  const put=(geometry,material,x=0,Y=0,z=0,shadow=true)=>{
    const m=new T.Mesh(geometry,material);m.position.set(x,Y,z);m.castShadow=m.userData.castShadow=shadow;m.receiveShadow=true;g.add(m);return m;
  };
  const box=(material,w,h,d,x,Y,z,shadow=true)=>put(new T.BoxGeometry(w,h,d),material,x,Y,z,shadow);
  const stone=stoneFaces(95000+gs.gate.idx*100);
  // Merlons round an open platform, each under its own tiled saddle.
  function battlements(cx,w,d,base,h=1.25){
    const run=(L,place)=>{const n=Math.max(2,Math.round(L/1.95)),p=L/n;for(let i=0;i<n;i++)place(-L/2+(i+.5)*p,p*.66)};
    for(const e of [-1,1]){
      box(clay,w+.02,.7,.46,cx,base+.35,e*(d/2-.22));box(clay,.46,.7,d-.9,cx+e*(w/2-.22),base+.35,0);
      run(w,(u,l)=>{box(clay,l,h,.46,cx+u,base+.7+h/2,e*(d/2-.22));put(saddle(l+.12).scale(1,.8,.62),tile,cx+u,base+.72+h,e*(d/2-.22),false)});
      run(d-.9,(u,l)=>{box(clay,.46,h,l,cx+e*(w/2-.22),base+.7+h/2,u);put(saddle(l+.12).scale(1,.8,.62).rotateY(Math.PI/2),tile,cx+e*(w/2-.22),base+.72+h,u,false)});
    }
    box(wood,w-.7,.16,d-.7,cx,base+.02,0);
  }
  let gap=0;
  for(const [k,side] of [-1,1].entries()){
    const x=side*offset,th=style.tops[k];
    const {low,lower,upper}=gateFoot(gs.gate,side,rel),bot=Math.min(-3.8,low-2.6);
    if(bot>low)gap=Math.max(gap,bot-low);
    stone.plinth(x,tw/2+.81,td/2+.81,Math.max(bot,low-.45),lower,world,y);
    stone.plinth(x,tw/2+.42,td/2+.42,lower,upper,world,y);
    box(socle,coreWidth(tw+1.62),lower-bot,coreWidth(td+1.62),x,(bot+lower)/2,0);
    box(socle,coreWidth(tw+.84),upper-lower,coreWidth(td+.84),x,(lower+upper)/2,0);
    put(chamferBox(tw+1.02,.2,td+1.02,.045,2),ashlar,x,upper+.07,0);
    // Dressed blocks as far as stone could be found, then brick.
    const spring=Math.max(upper+.17,style.stone);
    if(spring>upper+.4){
      box(ashlar,tw+.1,spring-upper,td+.1,x,(upper+spring)/2,0);
      put(chamferBox(tw+.26,.16,td+.26,.04,1),ashlar,x,spring+.05,0);
    }
    const roof=style.roofs[k];
    // The crew work from windows on the upper floor, or from the platform.
    courtTower(g,mats,x,tw,td,spring,th,tw>7?[-1.8,1.8]:[-1.35,1.35]);
    // The city face carries the beam ends of the two floors.
    for(const f of [5.6,th-4.7])for(let i=-2;i<=2;i++)box(wood,.17,.19,td+.34,x+i*tw*.2,f,0,false);
    if(roof==='open'){battlements(x,tw+.24,td+.24,th);box(ashlar,tw+.44,.16,td+.44,x,th-.05,0)}
    else{
      box(wood,tw+.95,.2,td+.95,x,th+.08,0);
      for(let i=-3;i<=3;i++)box(wood,.13,.16,td+1.4,x+i*tw*.155,th-.05,0,false);
      if(roof==='hip')put(hipRoof(tw,td,1.35,.6),tile,x,th+.18,0);
      else{
        // The gable faces along the wall and shows its rafters.
        for(const part of gableRoof(quadG,beamBetweenG,boxG,tw,td,1.5,.6,true))put(part,tile,x,th+.18,0);
        // Plaster closes the gable up to the slope of the tiles.
        const w=tw/2,eave=1.5*.6/(w+.6);
        for(const e of [-1,1]){
          const a=e*(td/2+.02),q=e*w;
          put(quadG([-q,0,a],[q,0,a],[q,eave,a],[-q,eave,a],[0,0],[1,0],[1,.2],[0,.2]),clay,x,th+.18,0,false);
          put(triG([-q,eave,a],[q,eave,a],[0,1.5,a],[0,0],[1,0],[.5,.4]),clay,x,th+.18,0,false);
        }
      }
    }
  }
  // Timber lintels bridge the passage from tower to tower. Every baulk is a
  // single trunk, squared, and rests on a corbel.
  const span=gw+.7,deep=td*.62,floor=head+.52;
  const n=Math.round(deep/.5);
  for(let i=0;i<n;i++)box(wood,span,.46,deep/n-.05,0,head+.23,-deep/2+(i+.5)*deep/n);
  for(const side of [-1,1])for(const e of [-1,1])box(ashlar,.62,.5,.8,side*(gw/2-.34),head-.25,e*(deep/2-.5));
  const crown=10.55;
  if(style.hall==='room'){
    courtTower(g,mats,0,span,deep,floor,crown,gw>7?[-2.5,0,2.5]:[-1.35,1.35]);
    box(wood,span,.18,deep+.8,0,crown+.09,0);
    for(let i=0;i*.7<gw;i++)box(wood,.12,.15,deep+1.3,-gw/2+.2+i*.7,crown-.03,0,false);
    for(const part of gableRoof(quadG,beamBetweenG,boxG,span-1.1,deep,1.25,.55,false))put(part,tile,0,crown+.18,0);
  }else{
    box(clay,span,crown-floor-.8,deep,0,(floor+crown-.8)/2,0);
    box(ashlar,span,.18,deep+.3,0,crown-.75,0);
    battlements(0,span,deep,crown-.72,1.3);
    // Beam ends and a small shrine-like recess break the outer face.
    for(let i=0;i*.9<gw-.4;i++)box(wood,.16,.18,deep+.5,-gw/2+.45+i*.9,crown-1.1,0,false);
  }
  // A painted band in red ochre under the hall, where the plaster is kept.
  for(const e of [-1,1])box(wood,span,.12,.06,0,floor+.05,e*(deep/2+.03),false);

  if(style.hoist){
    const hx=style.hoist*offset,hz=td/2,th=style.tops[style.hoist>0?1:0];
    put(merge([boxG(.2,.22,3,hx,th-1.9,hz+1.35),beamBetweenG([hx,th-3.6,hz+.1],[hx,th-1.95,hz+2],.15,.15),
      boxG(.045,5.6,.045,hx,th-4.8,hz+2.7),boxG(1.05,.8,.95,hx,th-7.9,hz+2.7,0,.22)]),wood,0,0,0,false);
  }

  // Limestone paving through the passage. All blocks are cut to one worn floor, `top`, which rises
  // to the sill and runs out level with the street at both ends. Two shallow rounded grooves run
  // on through all the joints where the wheels go.
  const RUT=.72,LONG=5.13,rises=[[0,.238],[1.15,.215],[2.85,.15],[4.45,.05],[LONG,.012]];
  const top=(x,z)=>{
    const v=Math.abs(z),i=Math.max(1,rises.findIndex(r=>r[0]>=v-1e-6)),[a,p]=rises[i-1],[b,q]=rises[i];
    return rel(x,z)+p+(q-p)*Math.min(1,(v-a)/(b-a))-.026*Math.exp(-(((Math.abs(x)-RUT)/.08)**2))-.004*(1+Math.sin(x*3.1+z*1.7));
  };
  const block=(x0,x1,z0,z1)=>{
    const cuts=(a,b,fine)=>{const out=[a,a+.03],n=Math.max(1,Math.ceil((b-a-.06)/fine));for(let i=1;i<n;i++)out.push(a+.03+(b-a-.06)*i/n);return [...out,b-.03,b]};
    const wheel=[-RUT,RUT].some(r=>x1>r-.2&&x0<r+.2),X=cuts(x0,x1,wheel?.04:.3),Z=cuts(z0,z1,.3),pos=[],uv=[],index=[],W=X.length,D=Z.length;
    for(const [j,z] of Z.entries())for(const [i,x] of X.entries()){pos.push(x,top(x,z)-(!i||!j||i===W-1||j===D-1?.011:0),z);uv.push(x,z)}
    for(let j=1;j<D;j++)for(let i=1;i<W;i++){const a=(j-1)*W+i-1;index.push(a,a+W,a+1,a+1,a+W,a+W+1)}
    const rim=[];for(let i=0;i<W;i++)rim.push(i);for(let j=1;j<D;j++)rim.push(j*W+W-1);for(let i=W-2;i>=0;i--)rim.push((D-1)*W+i);for(let j=D-2;j>0;j--)rim.push(j*W);
    for(let k=0;k<rim.length;k++){
      const n=pos.length/3;for(const v of [rim[k],rim[(k+1)%rim.length]])for(const d of [0,.5]){pos.push(pos[3*v],pos[3*v+1]-d,pos[3*v+2]);uv.push(pos[3*v]+pos[3*v+2],d)}
      index.push(n,n+2,n+1,n+1,n+2,n+3);
    }
    const form=new T.BufferGeometry();form.setAttribute('position',new T.Float32BufferAttribute(pos,3));form.setAttribute('uv',new T.Float32BufferAttribute(uv,2));form.setIndex(index);form.computeVertexNormals();
    return form;
  };
  const across=gw+.36,cols=Math.max(4,Math.round(across/.78)),courses=14;
  for(let r=0;r<courses;r++){
    // Stones of uneven length in broken courses, as they came from the quarry.
    const cut=k=>k<=0?-LONG:k>=courses?LONG:-LONG+2*LONG*k/courses+.09*Math.sin(k*2.4+gs.gate.idx),z0=cut(r),z1=cut(r+1),at=[-across/2];
    for(let i=1;i<cols+(r%2);i++)at.push(-across/2+across*(i-(r%2)*.5)/cols+.07*Math.sin(i*3.7+r*1.9));
    at.push(across/2);
    for(let i=1;i<at.length;i++)put(block(at[i-1]+.006,at[i]-.006,z0+.006,z1-.006),socle);
  }
  // The drop bolt falls into a small square hole in the sill.
  box(dark,.075,.03,.075,0,top(0,0)-.012,0,false);
  // Boulders set at the corners keep hubs off the masonry.
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=a*(gw*.48-.34),z=b*3.55;
    const post=put(new T.CylinderGeometry(.2,.32,1.25,9,3),socle,x,rel(x,z)+.44,z);
    post.rotation.set(b*.05,a*1.3+b,-a*.1);const p=post.geometry.attributes.position;
    for(let i=0;i<p.count;i++){const k=1+.13*Math.sin(p.getX(i)*17+p.getY(i)*7+a*3+b);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*(2-k))}
    post.geometry.computeVertexNormals();
  }
  // The leaves stand open against the towers, on the city side.
  // They hang on their pivots, apart from the masonry, and are shut at dusk.
  const {x:hinge,length}=roadLeaf(gw),leaf=length+.02,gate=gateOf(id),pivots=[],bottoms=[];
  for(const a of [-1,1]){
    const from=g.children.length,x=a*hinge,z=.1+leaf/2,by=Math.max(rel(x,.1),rel(x,.1+leaf))+.27,h=head-.2-by,boards=Math.round(leaf/.3);
    for(let i=0;i<boards;i++)box(wood,.1,h+.03*Math.sin(i*4),leaf/boards-.012,x,by+h/2,.1+(i+.5)*leaf/boards);
    for(const f of [.12,.5,.87]){
      box(wood,.09,.22,leaf-.05,x+a*.085,by+h*f,z,false);
      box(bronze,.03,.1,leaf-.12,x-a*.06,by+h*f,z,false);
      for(let i=0;i<7;i++)put(new T.SphereGeometry(.045,7,4),bronze,x-a*.078,by+h*f,z+(i-3)*leaf*.14,false);
    }
    box(wood,.16,h+.3,.16,x,by+h/2-.05,.12,false);
    put(new T.CylinderGeometry(.13,.15,.08,12),bronze,x,by-.05,.12,false);
    put(new T.TorusGeometry(.12,.022,6,16).rotateY(Math.PI/2),bronze,x-a*.12,by+1.2,.1+leaf*.86,false);
    pivots.push(hang(g,from,gate.leaves[(a+1)/2]));bottoms.push(by);
  }
  const leaves=gateLeaves(gate,pivots,{wood,bottoms});
  const limestone=stone.finish(id,mats.limestone);limestone.name='gate-foot:'+id;
  return {group:g,leaves,limestone,audit:{id,worstCornerGap:+gap.toFixed(3),hasThreshold:true,bollards:4,pivotSockets:2}};
}
