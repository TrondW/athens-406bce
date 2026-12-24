// The breach itself: the wall's own shapes with a piece taken out (gap.js), the
// broken courses, the heaps, the tools, the people in file and the girls who
// play for it. It stands only while the mission `w-walls` is under way and he is
// in that part of the country. Afterwards the wall is as it was, to the last
// triangle, and so are the shapes that he can bump into.
import * as T from 'three';
import {place,facing,yaw,steps,ledge,footing,cut,solid,S,file,bays} from './gap.js';
import {sound} from '../sets/sound.js';
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const mud=0x9a7a54,mud2=0x86683f,stone=0xa79f8c,wood=0x6b4a30,tile=0xa9573a,iron=0x3b3a38,rope=0xa58a55,straw=0xb39250;
/** Flat-sided lumps, written straight into two lists: a thousand small boxes as one shape. */
export class Lumps{
  /** up: how high the ground, or the foot of the wall, is at d, v. */
  constructor(up=()=>0){this.up=up;this.p=[];this.c=[];this.m=new T.Matrix4();this.e=new T.Euler();this.q=new T.Quaternion();this.s=new T.Vector3();this.t=new T.Vector3();this.n=0;this.v=Array.from({length:8},()=>new T.Vector3())}
  /** At d, height, v. ry turns about the upright, on top of the run of the wall. */
  box(d,y,v,w,h,l,col,{rx=0,ry=0,rz=0,rough=0}={}){
    const i=this.n++,[x,z]=place(d,v),C=this.col??=new T.Color();this.m.compose(this.t.set(x,y+this.up(d,v),z),this.q.setFromEuler(this.e.set(rx,yaw+ry,rz,'YXZ')),this.s.set(1,1,1));
    C.set(col).multiplyScalar(.84+.30*grain(i,17));
    this.v.forEach((a,k)=>{a.set((k&1?.5:-.5)*w*(1-rough*grain(i*8+k,2)),(k&2?.5:-.5)*h*(1-rough*grain(i*8+k,3)),(k&4?.5:-.5)*l*(1-rough*grain(i*8+k,4))).applyMatrix4(this.m)});
    for(const [a,b,c,e] of [[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]])for(const k of [a,b,c,a,c,e]){const q=this.v[k];this.p.push(q.x,q.y,q.z);this.c.push(C.r,C.g,C.b)}
  }
  /** Any finished shape in the wall's own metres. */
  add(g,d,y,v,col,ry=0){const [x,z]=place(d,v),f=g.index?g.toNonIndexed():g,C=new T.Color(col),a=f.attributes.position,i=this.n++;C.multiplyScalar(.9+.2*grain(i,17));f.rotateY(yaw+ry).translate(x,y+this.up(d,v),z);for(let k=0;k<a.count;k++){this.p.push(a.getX(k),a.getY(k),a.getZ(k));this.c.push(C.r,C.g,C.b)}g.dispose();if(f!==g)f.dispose()}
  mesh(name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide}));m.name=name;m.castShadow=m.receiveShadow=m.userData.castShadow=true;return m}
}
/** The broken faces: bricks as wide as a forearm in the upper part, field stones in clay below. */
export function* faces(l){
  // The lowest course goes on into the ground: it falls away under the width of the wall.
  for(let i=0;i<steps.length-3;i++){
    const [low,Y,a,b,hard]=steps[i],y=Math.max(low,Y-1.1),next=steps[i+1],H=Y-y,W=hard?2.02:1.74;
    for(const [d,above,s] of [[a,next[2],-1],[b,next[3],1]]){
      const deep=Math.abs(above-d);
      l.box(d+s*(deep/2+.42),y+H/2-.05,0,W*2-.1,H-.02,deep+.55,hard?0x8f8167:mud2);
      if(hard)for(let r=0;r<Math.ceil(deep/.55)+1;r++)for(let k=0;k<8;k++){const e=.42+.2*grain(k+r*9+i*31,5);l.box(d+s*(.12+r*.5+.1*grain(k+i*7+r,6)),r?Y-.10+.07*grain(k+r+i,8):y+H*.5,(k-3.5)*.5+(grain(k+i,7)-.5)*.16,e,r?.34:H*.98,.52,stone,{rx:(grain(k+i*5,8)-.5)*.3,ry:(grain(k+i*3+r,9)-.5)*.6,rz:(grain(k+r*3,10)-.5)*.2,rough:.36})}
      else{
        // Five courses to a step; along the edge some of the bricks are gone already.
        const rows=Math.round(H/.098);
        for(let r=0;r<rows;r++)for(let k=0;k<8;k++){const g=grain(k+r*11+i*53,s+4);if(r>rows-3&&g<.30)continue;l.box(d+s*(.20+.11*g),y+(r+.5)*H/rows,(k-3.5)*.435+(r%2?.07:-.07),.41,.082,.40,mud,{ry:(g-.5)*.10})}
        for(let q=1;q*.42<deep+.3;q++)for(let k=0;k<8;k++){const g=grain(k+q*13+i*29,s+6);if(g<.22)continue;l.box(d+s*(.2+q*.42),Y-.05+.045*g,(k-3.5)*.435,.40,.085,.39,mud,{ry:(g-.5)*.35,rx:(g-.5)*.08})}
      }
      if(i%3===0)yield;
    }
  }
}
const mound=(l,[d,v],r,h,col,n,seed)=>{const c=new T.RingGeometry(.001,r,26,7).rotateX(-Math.PI/2),q=c.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),k=Math.hypot(x,z)/r;q.setY(i,k>.98?-.15:h*(1-k)**.8*(.82+.36*grain(Math.round(x*7)+Math.round(z*7)*31,seed)))}l.add(c,d,0,v,col);
  for(let i=0;i<n;i++){const a=grain(i,seed+1)*6.283,k=Math.sqrt(grain(i,seed+2)),e=col===stone;l.box(d+Math.cos(a)*k*r*1.05,h*(1-Math.min(1,k))**.8*.95+.05,v+Math.sin(a)*k*r*1.05,e?.5:.41,e?.32:.09,e?.42:.40,e?stone:mud,{rx:(grain(i,seed+3)-.5)*1.1,ry:grain(i,seed+4)*3,rz:(grain(i,seed+5)-.5)*1.0,rough:e?.4:.12})}
};
/** What lies about: heaps, tiles, poles, a ladder, baskets, ropes and bars. */
export function* clutter(l){
  mound(l,S.heap,3.0,1.35,mud2,150,40);yield;mound(l,S.stones,2.1,1.0,stone,64,50);yield;
  for(let i=0;i<150;i++){const d=steps[0][2]-.6+grain(i,21)*(steps[0][3]-steps[0][2]+1.2),v=(grain(i,22)-.5)*9,e=i%4===0;if(Math.abs(d-105.6)<1.5||(Math.abs(d-S.work[0])<.9&&Math.abs(v-S.work[1])<.9))continue;l.box(d,.03+.02*grain(i,23),v,.12+.26*grain(i,24),.05+.06*grain(i,25),.10+.22*grain(i,26),e?stone:mud,{ry:grain(i,27)*3,rx:(grain(i,28)-.5)*.4,rough:.3})}yield;
  // The tiles of the coping come off first and are worth keeping: stacked on edge, and a few that fell.
  for(let r=0;r<2;r++)for(let i=0;i<22;i++)l.box(S.tiles[0]-1+i*.085,.24+r*.44,S.tiles[1]+(r?.04:0),.62,.42,.035,tile,{rx:.10});
  for(let i=0;i<26;i++)l.box(S.tiles[0]+2.6*(grain(i,31)-.2),.04+.03*grain(i,32),S.tiles[1]-.9-1.6*grain(i,33),.2+.3*grain(i,34),.03,.14+.24*grain(i,35),tile,{ry:grain(i,36)*3,rx:(grain(i,37)-.5)*.3,rough:.25});yield;
  // A ladder to the ledge, and the poles and planks of the walk behind the battlements.
  {const [d,v]=S.ladder,h=4.75,lean=.24,len=h/Math.cos(lean);for(const s of [-.24,.24])l.box(d+s,h/2,v+.62,.07,len,.075,wood,{ry:Math.PI/2,rz:0,rx:0});for(let i=1;i<14;i++)l.box(d,i*.33,v+.62,.045,.045,.5,wood)}
  for(let i=0;i<7;i++)l.box(96.6+i*.16,.10+.13*(i%2),-6.6-.5*grain(i,41),.16,.13,3.1+1.2*grain(i,42),wood,{ry:1.42+.24*grain(i,43)});yield;
  const basket=(d,v,full)=>{const pts=[[0,.01],[.17,0],[.20,.03],[.245,.27],[.232,.275],[.19,.05],[0,.05]].map(p=>new T.Vector2(...p));l.add(new T.LatheGeometry(pts,14),d,0,v,straw);if(full)for(let i=0;i<5;i++)l.box(d+(grain(i,44)-.5)*.2,.20+.05*grain(i,45),v+(grain(i,46)-.5)*.2,.24,.09,.2,mud,{ry:grain(i,47)*3,rx:.4*(grain(i,48)-.5),rough:.2})};
  basket(103.2,-3.9,true);basket(103.9,-5.0,false);basket(110.0,-3.4,true);basket(110.5,-2.7,false);basket(100.6,9.6,true);
  for(const [d,v] of [[101.2,-4.2],[111.0,-4.3]])for(let i=0;i<5;i++)l.add(new T.TorusGeometry(.26-.012*i,.021,6,20).rotateX(Math.PI/2),d+.01*i,.025+.036*i,v,rope,i);
  l.add(new T.TubeGeometry(new T.CatmullRomCurve3([[0,4.3,0],[.1,2.4,.24],[.3,.5,.5],[.6,.03,.7],[1.3,.03,.9],[1.6,.03,1.5]].map(p=>new T.Vector3(...p))),26,.02,6),100.3,0,-2.3,rope,-Math.PI/2);
  for(const [d,v,r] of [[102.1,-4.4,.3],[102.4,-4.5,.5],[109.4,-4.1,2.2]])l.add(new T.CylinderGeometry(.017,.024,1.5,7).rotateZ(Math.PI/2),d,.05,v,iron,r);
}
const G4=392,A4=440,H4=494,D5=587,E5=659,tune=[[D5,1],[H4,1],[A4,1],[H4,1],[D5,2],[E5,1],[D5,1],[H4,2],[A4,1],[H4,1],[G4,2],[A4,1],[H4,1],[D5,1],[H4,1],[A4,3],[0,1]];
const tunic={sex:'men',dress:'tunic',age:'adult'},at=(d,v,to,act,more={})=>{const [x,z]=place(d,v);return {x,z,yaw:facing([d,v],to),act,who:tunic,things:[],...more}};
/** Twenty-six: ten with baskets in file, two on the ledge, four at the foot, two at the heap, five who play, three who watch. */
export const people=(foot=()=>0)=>{
  const out=[],e=(ledge.from+ledge.to)/2,h=S.heap;
  for(let i=0;i<10;i++)out.push(at(...file[0],file[1],'shoulder',{way:i/10,who:{...tunic,sex:i%4===3?'women':'men',...(i%4===3?{dress:undefined}:{})},things:['shoulderBasket']}));
  out.push(at(e+.25,-.75,[e-3,-.75],'hoe',{y:foot(e)+ledge.y+.02,things:['mattock']}),at(e+.35,.85,[e-3,.85],'hoe',{y:foot(e)+ledge.y+.02,things:['mattock']}));
  out.push(at(110.9,-2.9,[110.2,-1.2],'scoop',{things:['groundBasket']}),at(103.6,-2.9,[102.4,-1.4],'scoop',{things:['groundBasket']}),at(108.9,2.6,[110.4,1.6],'hoe',{things:['mattock']}),at(101.6,2.7,[101.0,1.0],'draw'));
  out.push(at(h[0]-3.2,h[1]-1.4,h,'tip',{things:['tipBasket']}),at(h[0]+2.2,h[1]+2.7,h,'hip'));
  for(let i=0;i<5;i++)out.push(at(107.6+i*.95,-8.0-(i%2)*.7,[104.5,1],'pipes',{who:{sex:'women',age:'youth',cloth:[0xd98f4a,0x9fb3a0,0xe4d3a6,0xb9604c,0x7f9db5][i],border:0x3f6f78,cap:false},things:['pipes']}));
  out.push(at(93.6,-9.4,[104,0],'handUp',{who:{sex:'men',dress:'himation',age:'elder'}}),at(94.6,-10.3,[104,0],'folded',{who:{sex:'men',dress:'himation',age:'adult'}}),at(92.5,-10.6,[104,0],'shout',{who:{sex:'men',dress:'himation',age:'adult'}}));
  return out;
};
const moods={work:m=>[m.a.act,0]};
export class Breach{
  constructor(life){
    this.life=life;this.host=life.host;this.on=true;this.swap=[];this.group=new T.Group();this.group.name='story:the breach';this.t=0;this.note=0;this.when=0;
    this.done=this.build().catch(e=>{console.error('[grain] the breach',e);this.end()});
  }
  /** A few milliseconds at a time; nothing is shown before all of it is ready. */
  async build(){
    const {host}=this,E=host.engine,rest=()=>new Promise(r=>setTimeout(r,4)),run=async it=>{let t=performance.now();for(const _ of it)if(performance.now()-t>3){await rest();t=performance.now()}},root=E?.worldRoot??host.world,walls=[];
    root.traverse(o=>{if(o.isMesh&&/^long-wall-south:/.test(o.name))walls.push(o)});
    this.foot=footing(walls.map(m=>m.geometry));
    for(const m of walls){await rest();if(!this.on)return;const r=cut(m.geometry,this.foot);if(!r)continue;const list=[r.rest,r.ends].filter(Boolean).map(g=>{const c=m.clone(false);c.geometry=g;c.visible=false;if(g!==r.rest)g.computeBoundingSphere();return c});this.swap.push([m,list])}
    const l=new Lumps(d=>this.foot(d)),k=new Lumps((d,v)=>host.ground(...place(d,v)));await run(faces(l));await run(clutter(k));if(!this.on)return;
    this.solid=[l.mesh('story:broken wall'),k.mesh('story:rubble and tools')];await rest();this.group.add(...this.solid,this.makeDust());
    if(E?.linkMeshes)await Promise.race([E.linkMeshes([...this.solid,this.dust,...this.swap.flatMap(s=>s[1])]),new Promise(r=>setTimeout(r,8000))]);if(!this.on){this.drop();return}
    (E?.addWorld?o=>E.addWorld(o):o=>host.world.add(o))(this.group);
    for(const [m,list] of this.swap){for(const c of list){m.parent.add(c);c.visible=true}m.visible=false}
    this.doors();this.open=true;if(E)E._shadowsDirty=true;
    const {Crowd}=await import('../sets/crowd.js');if(!this.on)return;
    this.crowd=new Crowd(host,{id:'breach',plan:people(this.foot),moods,sound:.05,clear:[...place(104,-2),20]});this.crowd.path=file.map(p=>place(...p));this.crowd.set('work');
  }
  /** What stood in the gap can be walked through while it is open, and what is left of it cannot. */
  doors(){
    const w=this.host.collision;if(!w?.grid)return;const open=w.breach??=(()=>{const f={open:false},seen=new Set(),shut=()=>f.open;
      const [x,z]=place((bays[0]+bays[1])/2,0);for(const c of w._collect(x-24,x+24,z-24,z+24)){if(c.tag!=='wall:long-south'||seen.has(c))continue;seen.add(c);const d=(c.cx-place(0,0)[0])*Math.sin(yaw)+(c.cz-place(0,0)[1])*Math.cos(yaw);if(d+c.halfD>solid[0][1]&&d-c.halfD<solid[1][0]||d>bays[0]&&d<bays[1]){c.isPassable=shut;f.from=Math.min(f.from??1e9,d-c.halfD);f.to=Math.max(f.to??-1e9,d+c.halfD)}}
      const add=(a,b,h,H,v=0)=>{const [cx,cz]=place((a+b)/2,v),foot=this.foot((a+b)/2);w.addOBB({cx,cz,halfW:h,halfD:(b-a)/2,rotY:yaw,minY:foot-3,maxY:foot+H,tag:'story:broken wall',isPassable:()=>!f.open})};
      add(Math.min(f.from??bays[0],bays[0]),solid[0][1],solid[0][2],12);add(solid[1][0],Math.max(f.to??bays[1],bays[1]),solid[1][2],12);
      add(S.heap[0]-2,S.heap[0]+2,2,1.4,S.heap[1]);add(S.stones[0]-1.5,S.stones[0]+1.5,1.5,1.1,S.stones[1]);return f})();
    open.open=true;
  }
  makeDust(){
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#ffffff88');r.addColorStop(.5,'#ffffff33');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const m=this.dust=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,color:0xcdb48a,transparent:true,opacity:.42,depthWrite:false}),14);m.name='story:dust';m.frustumCulled=false;m.castShadow=m.userData.castShadow=false;m.renderOrder=20;m.raycast=()=>{};this.M=new T.Matrix4();this.P=new T.Vector3();this.Q=new T.Quaternion();this.Z=new T.Vector3();return m;
  }
  update(dt){
    if(!this.open)return;this.t+=dt;this.crowd?.update(dt);const cam=this.host.engine?.camera??this.host.xp?.camera,w=this.host.xp?.walker?.worldPos;
    if(cam){cam.getWorldQuaternion(this.Q);for(let i=0;i<14;i++){const life=6+3*grain(i,61),u=(this.t/life+grain(i,62))%1,n=Math.floor(this.t/life+grain(i,62)),s=i%3===0,d=s?S.heap[0]+3*(grain(i+n*17,63)-.5):[ledge.from,steps[8][3]][i%2]+2.4*(grain(i+n*17,64)-.4),v=(s?S.heap[1]:0)+3.6*(grain(i+n*17,65)-.5),[x,z]=place(d+1.6*u,v+.8*u),k=(1.0+3.4*u)*Math.sin(Math.PI*Math.min(1,u*1.02))**.6;this.M.compose(this.P.set(x,this.foot(d)+(s?.9:i%2?4.4:1.2)+1.5*u,z),this.Q,this.Z.set(k,k,1));this.dust.setMatrixAt(i,this.M)}this.dust.instanceMatrix.needsUpdate=true}
    if(w){this.crowd?.shy?.(w);const [x,z]=place(...S.piper),r=Math.hypot(w.x-x,w.z-z);if(this.t>this.when){const [hz,n]=tune[this.note++%tune.length],long=.205*n;this.when=this.t+long;if(hz&&r<70&&!this.life.busy){const gain=.85*Math.min(1,9/(6+r));sound(this.host.audio,'pipe',{hz,long:long*.86,gain});sound(this.host.audio,'pipe',{hz:hz/2,long:long*.9,gain:gain*.5})}}}
  }
  drop(){
    for(const [m,list] of this.swap){m.visible=true;for(const c of list){c.removeFromParent();
      // The long lists belong to the wall. Only the short one of the gap is thrown away.
      if(c.geometry.attributes.position===m.geometry.attributes.position)for(const k of Object.keys(c.geometry.attributes))c.geometry.deleteAttribute(k);c.geometry.dispose()}}
    this.swap.length=0;this.group.removeFromParent();for(const m of [...(this.solid??[]),this.dust])if(m){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}this.solid=null;this.dust=null;
  }
  end(){
    if(!this.on)return;this.on=false;this.crowd?.end();const b=this.host.collision?.breach;if(b)b.open=false;if(this.open||this.group.parent)this.drop();this.open=false;if(this.host.engine)this.host.engine._shadowsDirty=true;
  }
}
