// Three feasts that one can walk into. Each is one table entry: a few dozen
// people at the most, drawn by the city's own crowd, and a handful of things
// from its own hands. They are made when he comes near on the day and in the
// hours, and are gone behind him; on every other day this file is not even read.
//   jugs   the twelfth of Anthesterion in his own street: jars open, wreaths
//          on them, everybody with his own jug (Thucydides 2.15; the jugs of
//          the children with their wreaths are in every museum).
//   race   the runners of the torch race come in by the Dipylon, and the
//          potters stand there and slap the slow ones (Frogs 1089 to 1098).
//   ring   choruses danced at the altar of the Twelve Gods in the Agora at the
//          Dionysia (Xenophon, Cavalry Commander 3.2). The steps are ours.
import * as T from 'three';
import {homeAt,homeYaw} from '../../world/home-site.js';
import {Crowd} from '../sets/crowd.js';
import {tread} from '../../living/folk-gait.js';
import {sound} from '../sets/sound.js';
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const man={sex:'men',dress:'tunic',age:'adult'},to=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
const H=(u,v,ry,act,more={})=>{const [x,z]=homeAt(u,v);return {x,z,yaw:homeYaw(ry),act,who:man,things:[],...more}};
/** In by the outer court, through the eastern passage and round to the open place behind the gate. */
export const run=[[-741,-858],[-727,-845],[-714,-831],[-706.5,-817],[-701.5,-803],[-690,-791.5],[-683,-784.5],[-675,-771],[-667.4,-763],[-667.6,-757.6],[-672,-753]];
export const altar=[-348.6,-468.1],RING=8.4;
const ring=Array.from({length:20},(_,i)=>{const a=i/20*Math.PI*2;return [altar[0]+Math.cos(a)*RING,altar[1]+Math.sin(a)*RING]});
const table=[6.6,1.05],side=(u,v)=>Math.atan2(table[0]-u,table[1]-v);
export const stages={
  jugs:{at:homeAt(6.6,1),sound:.02,things:true,
    plan:()=>[
      ...[[5.5,.55],[6.3,.35],[7.1,.35],[7.9,.75],[7.3,1.85],[6.0,1.85]].map(([u,v],i)=>H(u,v,side(u,v),i%3===1?'idle':'drink',{things:i%3===1?['hand-jug']:['cup'],who:{...man,age:i%3===2?'elder':'adult'}})),
      ...[[2.7,.8],[3.3,1.3],[10.2,1.2],[10.8,.8]].map(([u,v],i)=>H(u,v,side(u,v),'idle',{things:['hand-jug'],who:{sex:i%2?'women':'men',age:'child',dress:'tunic'}})),
      ...[[12.2,.7],[12.9,1.0],[13.4,.55]].map(([u,v],i)=>H(u,v,i-1.2,i?'idle':'hip',{who:{sex:'women',age:'adult'}})),
    ]},
  race:{at:[-684,-766],sound:.12,path:run,
    plan:()=>[
      ...Array.from({length:7},(_,i)=>({x:run[0][0],z:run[0][1],yaw:to(run[0],run[1]),act:'run',who:{...man,age:i===6?'elder':i%2?'youth':'adult'},things:['torch'],way:i})),
      ...[[-664.6,-764,0],[-664.4,-761.8,1],[-664.6,-759.6,2],[-669.9,-760.6,3],[-670.6,-759.2,4],[-665.6,-755.6,5],[-672.6,-767.4,6],[-677.2,-777.2,7],[-679.6,-775.4,8],[-673.0,-776.0,9],[-680.6,-787.6,10],[-686.3,-784.6,11],[-674.5,-750.2,12],[-676.7,-751.4,13]].map(([x,z,i])=>{const p=run.reduce((a,b)=>Math.hypot(b[0]-x,b[1]-z)<Math.hypot(a[0]-x,a[1]-z)?b:a);return {x,z,yaw:to([x,z],p),act:['handUp','shout','hip','idle'][i%4],who:{...man,sex:i%6===4?'women':'men',age:i%5===3?'elder':'adult'},things:[]}}),
    ]},
  ring:{at:altar,sound:.03,path:ring,tune:true,
    plan:()=>[
      ...Array.from({length:14},(_,i)=>({x:ring[0][0],z:ring[0][1],yaw:0,act:'walk',way:i*.026,who:{sex:'men',dress:'tunic',age:'adult',cloth:0xe6d8b4,border:0x7a3b2a},things:[]})),
      {x:altar[0]-10.2,z:altar[1]+1.2,yaw:Math.PI/2,act:'pipes',who:{sex:'women',age:'youth',cloth:0xb9604c,cap:false},things:['pipes']},
      ...[[10.6,2,0],[10.4,-1.2,1],[9.4,5.0,2],[3.9,10.2,3],[.4,10.8,4],[-3.6,10.2,5]].map(([a,b,i])=>({x:altar[0]+a,z:altar[1]+b,yaw:Math.atan2(-a,-b),act:['idle','hip','folded'][i%3],who:{sex:i%3===1?'women':'men',age:i===2?'elder':'adult'},things:[]})),
    ]},
};
/** Runners do not go round. They come in one after another, stop, get their breath, and later the next team comes. */
export class Race extends Crowd{
  constructor(host,o){super(host,o);this.path=o.path;this.cheer=o.cheer}
  _start(m){m.along=0;m.left=.4+m.a.way*2.3+1.4*m.q;m.pace=(m.a.way===6?2.5:3.1+.8*m.s);m.speed=0;m.shown=false}
  _walk(m,dt){
    if(m.left===undefined)this._start(m);const L=this._round()-this.close,S=this.host.cast.folk.sexes[m.look.sex];
    if(m.left>0){m.left-=dt;if(m.left<=0){m.shown=true;m.act=m.was=m.base='run';m.mix=0;m.run=1;m.yaw=m.home}return}
    const end=L-1.1*m.a.way,d=end-m.along;
    if(d>.06){m.speed+=(Math.min(m.pace,.5+d*1.1)-m.speed)*(1-Math.exp(-3*dt));const slow=m.speed<1.7;m.run=slow?0:1;const act=slow?'walk':'run';if(act!==m.act){m.was=m.act;m.wasTime=m.time;m.act=m.base=act;m.mix=1}
      this._along(m,m.along+Math.min(d,m.speed*dt),1-Math.exp(-7*dt));m.y=this.host.ground(m.x,m.z);tread(m,m.speed*dt,dt,S);m.phase=m.time/S.clips.walk.seconds;return}
    if(m.speed){m.speed=0;m.was=m.act;m.wasTime=m.time;m.act=m.base=m.q<.5?'hip':'idle';m.mix=1;m.rested=0;this.cheer?.()}m.time+=dt;m.rested+=dt;
  }
  /** The way back to the first corner is no part of it. */
  get close(){const a=this.path[0],b=this.path.at(-1);return Math.hypot(a[0]-b[0],a[1]-b[1])}
  update(dt){super.update(dt);const all=this.men.filter(m=>m.a.way!==undefined);if(this.ready&&all.length&&all.every(m=>m.rested>14)){const w=this.who;if(!w||Math.hypot(w.x-this.path.at(-1)[0],w.z-this.path.at(-1)[1])>26||all.every(m=>m.rested>50))for(const m of all){m.rested=undefined;this._start(m)}}}
}
/** Jars with a wreath round the neck, the table, and jugs on it: one shape. */
export function dress(){
  const P=[],C=[],col=new T.Color(),add=(g,c,x,y,z,i=0)=>{const f=g.index?g.toNonIndexed():g;f.translate(x,y,z);col.set(c).multiplyScalar(.88+.24*grain(i,17));const a=f.attributes.position;for(let k=0;k<a.count;k++){P.push(a.getX(k),a.getY(k),a.getZ(k));C.push(col.r,col.g,col.b)}g.dispose();if(f!==g)f.dispose()};
  const lathe=(l,s,n=32)=>new T.LatheGeometry(l.map(p=>new T.Vector2(p[0]*s,p[1]*s)),n),jar=[[0,.0],[.09,0],[.13,.06],[.31,.42],[.34,.62],[.28,.84],[.17,.95],[.17,1.0],[.215,1.03],[.20,1.05],[.14,1.0],[0,.97]],jug=[[0,0],[.075,0],[.08,.012],[.125,.09],[.118,.15],[.06,.20],[.05,.225],[.068,.255],[.055,.25],[0,.21]];
  const wreath=(x,y,z,r,k)=>{for(let i=0;i<34;i++){const a=i/34*6.283,g=new T.OctahedronGeometry(.034,0).scale(.5,.35,1.25).rotateY(-a+.5*(i%2?1:-1)).rotateZ((grain(i,k)-.5)*.6);add(g,i%9===4?0xc9b2e0:i%2?0x4f6b33:0x67833f,x+Math.cos(a)*(r+.02*(i%2)),y+.018*Math.sin(i*2.1),z+Math.sin(a)*(r+.02*(i%2)),i)}};
  for(const [i,[x,z,s]] of [[-2.4,-.62,1],[-1.7,-.72,.86],[2.6,-.66,.95],[4.4,-.60,1]].entries()){add(lathe(jar,s),[0xb0623a,0xa85a36,0xbb6c42][i%3],x,0,z,i);wreath(x,.955*s,z,.20*s,i)}
  add(new T.BoxGeometry(1.9,.05,.68),0x7d5637,0,.70,0);for(const x of [-.82,.82])for(const z of [-.26,.26])add(new T.BoxGeometry(.06,.69,.06),0x6b4a30,x,.345,z);
  for(let i=0;i<6;i++)add(lathe(jug,1,14),i%2?0x2a1a14:0xb0623a,-.72+i*.29,.725,(i%2-.5)*.32,i);wreath(.80,.745,0,.10,9);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide}));m.name='story:the day of the jugs';m.castShadow=m.receiveShadow=m.userData.castShadow=true;return m;
}
const D5=587,E5=659,F5=698,A4=440,G5=784,tune=[[A4,1],[D5,1],[E5,1],[F5,2],[E5,1],[D5,2],[E5,1],[G5,2],[F5,1],[E5,1],[D5,1],[E5,1],[A4,3]];
export class Stage{
  constructor(life,id){
    this.life=life;this.id=id;const s=this.s=stages[id],host=this.host=life.host;this.t=0;this.note=this.when=0;
    const C=id==='race'?Race:Crowd;this.crowd=new C(host,{id:'feast-'+id,plan:s.plan(),moods:{on:m=>[m.a.act,0]},sound:s.sound,path:s.path,clear:id==='race'?[-670,-760,11]:id==='ring'?[...altar,12.5]:[...s.at,4.5],cheer:()=>{const w=host.xp?.walker?.worldPos;if(w&&Math.hypot(w.x-s.at[0],w.z-s.at[1])<45)for(let i=0;i<5;i++)sound(host.audio,'clap',{at:i*.17,gain:.7})}});
    this.crowd.path=s.path;this.crowd.set('on');
    if(s.things&&host.world){const m=this.mesh=dress(),[x,z]=homeAt(...table),E=host.engine;m.position.set(x,host.ground(x,z),z);m.rotation.y=homeYaw(0);const show=()=>{if(!this.over)(E?.addWorld?o=>E.addWorld(o):o=>host.world.add(o))(m)};E?.linkMeshes?E.linkMeshes([m]).then(show,show):show()}
  }
  update(dt){
    this.t+=dt;const w=this.host.xp?.walker?.worldPos;if(w)this.crowd.shy(w);this.crowd.update(dt);
    if(this.s.tune&&w&&this.t>this.when){const [hz,n]=tune[this.note++%tune.length],r=Math.hypot(w.x-altar[0],w.z-altar[1]),long=.27*n;this.when=this.t+long;if(r<60&&!this.life.busy)sound(this.host.audio,'pipe',{hz,long:long*.88,gain:.8*Math.min(1,8/(5+r))})}
  }
  end(){this.over=true;this.crowd.end();if(this.mesh){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh=null}}
}
