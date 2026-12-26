// The libation in the scene `vow`. He has filled the dish from the jug before the first picture; now he stands on the step of the
// altar and lets the wine run over its rim on to the stone, a little at a time, and keeps the empty dish in his hand for as long
// as nobody speaks to him. At the next cut he has come down, and the dish stands beside the jug again.
//   Jug, then dish, then altar is the way of the vases (oinochoe and phiale, docs/COURT_LIFE.md; docs/PEOPLE.md after Shapiro 1991);
//   to pour over an altar one stands at it. That this one has a step to stand on is as much ours as the altar itself (story-props.js).
//   const p=new Pour(game)   before he is placed: p.spot [x, z, yaw], p.y or null
//   p.update(dt)             every picture; p.end(): he stands before the altar, half turned to whoever speaks
import * as THREE from 'three/webgpu';
import {spots} from './story-acts.js';
const {Vector3,Matrix4,Quaternion}=THREE,smooth=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/** The dish of story-vessels.js: its rim, and its hollow, y = BOWL r²; how wide the wine lies in it; the stone where it lands and the step, over the foot of the altar. */
const RIM=.103,HIGH=.046,TOP=1.105,STEP=.22,BOWL=4.2,FULL=.078;
/** His place on the step, seen from the altar, clear of jug and dish. */
const STAND=[-.13,.625];
/** When he does what (seconds of the scene → seconds of the movement `libate`, which tilts in its first half): level, tilted, held, level again. */
const WAY=[[0,6.1],[.9,7],[2.1,7.28],[4.4,7.78],[4.9,8.2],[5.4,8.75],[6.4,10.4],[9.5,12.0],[14,12.8]];
const moment=t=>{for(let i=1;i<WAY.length;i++)if(t<WAY[i][0]||i===WAY.length-1){const [a,x]=WAY[i-1],[b,y]=WAY[i];return x+(y-x)*Math.min(1,(t-a)/(b-a))}};
const RINGS=12,ROUND=6,G=9.81;
/** A thread of wine or water from `lip` down through `drop` metres: the part of it between `from` and `to` seconds of its fall. out: where it leaves for, with so many metres a second; thick: r at the lip. */
export function strand(mesh,{lip,out,speed=.20,drop,from,to,on,thick=.0034,weak=1}){
  const fall=Math.sqrt(2*drop/G),P=mesh.geometry.attributes.position,N=mesh.geometry.attributes.normal;
  for(let i=0;i<RINGS;i++){const t=from+(to-from)*i/(RINGS-1),y=lip.y-G*t*t/2,x=lip.x+out.x*speed*t,z=lip.z+out.z*speed*t,r=thick*(1-.38*t/fall+.12*Math.sin(on*31-t*70))*weak;
    for(let j=0;j<=ROUND;j++){const a=j/ROUND*2*Math.PI,c=Math.cos(a),s=Math.sin(a),q=i*(ROUND+1)+j;P.setXYZ(q,x+c*r,y,z+s*r);N.setXYZ(q,c,0,s)}}
  P.needsUpdate=N.needsUpdate=true;
}
export const tube=()=>new THREE.CylinderGeometry(.003,.003,.1,ROUND,RINGS-1,true);
export class Pour{
  constructor(game){
    this.g=game;this.t=0;this.wide=FULL;this.on=0;this.off=null;this.v=new Vector3();const A=this.altar=game.props?.up.get('altar')??null,d=this.dish=A?.getObjectByName('dish')??null;
    [this.x,this.z,this.yaw]=spots.pourer;this.y=null;if(!d)return;
    A.updateMatrix();this.back=A.matrix.clone().invert();this.home=[d.position.clone(),d.quaternion.clone()];
    const p=new Vector3(STAND[0],STEP,STAND[1]).applyMatrix4(A.matrix);[this.x,this.y,this.z]=[p.x,p.y,p.z];this.yaw=A.rotation.y+Math.PI;
    ({wine:this.wine,thread:this.thread,spill:this.spill}=A.userData);
  }
  get spot(){return [this.x,this.z,this.yaw]}
  get man(){return this.g.cast.people?.get('lykos')?.p??null}
  update(dt){
    const p=this.man,{dish:d,altar:A}=this;if(!p||p.act!=='libate')return;this.t+=dt;p.rate=0;p.mix=0;p.time=moment(this.t)%7;if(!d)return;
    // Where the movement has the dish (folk-clips.js, `libate`: its things come after the bones), in the hand of whoever makes it.
    const S=this.g.cast.folk.sexes.men,k=S.clips.libate,w=S.texture.image.width,e=S.texture.image.data,f=p.time/k.seconds*k.frames,a=Math.floor(f),u=f-a,at=4*3*(S.rig.columns-3),M=this.M??=new Matrix4(),m=[];
    for(let i=0;i<12;i++){const x=e[4*(k.row+a)*w+at+i],y=e[4*(k.row+Math.min(a+1,k.frames))*w+at+i];m[i]=x+(y-x)*u}
    const h=this.g.hero,own=h?.scene,big=own?h.motion.scale:p.look?.tall??.955,turn=this.T??=new Matrix4();M.set(...m,0,0,0,1);
    if(own){const o=this.under??={at:new Vector3(),up:new Vector3()};o.at.setFromMatrixPosition(M);o.up.setFromMatrixColumn(M,1).normalize();own.dish=o}
    M.premultiply(turn.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z).multiply((this.K??=new Matrix4()).makeScale(big,big,big)));
    M.premultiply(this.back);M.decompose(d.position,d.quaternion,this.s??=new Vector3());
    this._wine(dt,A);
  }
  _wine(dt){
    const {dish:d,wine,thread,spill}=this;if(!wine)return;
    // The wine stays level while the dish does not, a little over the lowest place of the bowl; what does not find room there any more runs over the rim.
    const up=(this.up??=new Vector3()).set(0,1,0).applyQuaternion(d.quaternion),lean=Math.hypot(up.x,up.z),low=Math.min(RIM,lean/Math.max(.1,up.y)/(2*BOWL)),room=Math.max(0,RIM-low),runs=lean>.05&&this.wide>.012&&this.wide>room-.0004;
    if(runs)this.wide=Math.min(this.wide,room);const r=this.wide,out=(this.out??=new Vector3());if(lean>.02)out.set(up.x/lean,0,up.z/lean);
    wine.quaternion.copy(d.quaternion).invert();wine.visible=r>.012;wine.scale.setScalar(r);
    const v=this.v.copy(out).addScaledVector(up,-out.dot(up)).normalize().applyQuaternion(wine.quaternion);wine.position.copy(v).multiplyScalar(low);wine.position.y=BOWL*(low*low+r*r)+.004;
    // The lowest place of the rim, and from there down to the stone.
    const lip=(this.lip??=new Vector3());if(runs){this.on+=dt;this.off=null;lip.copy(out).addScaledVector(up,-out.dot(up)).normalize().multiplyScalar(RIM).addScaledVector(up,HIGH).add(d.position)}
    else if(this.on&&this.off===null)this.off=0;if(this.off!==null)this.off+=dt;
    const drop=Math.max(.01,lip.y-TOP),fall=Math.sqrt(2*drop/G),from=Math.min(fall,this.off??0),to=Math.min(fall,this.on);thread.visible=this.on>0&&to>from+.004;
    if(thread.visible)strand(thread,{lip,out,drop,from,to,on:this.on,weak:.6+.4*Math.min(1,r/.05)});
    if(this.on>fall){if(!spill.visible){spill.visible=true;spill.position.set(lip.x+out.x*.20*fall,TOP+.0016,lip.z+out.z*.20*fall)}spill.scale.setScalar(.016+.062*Math.sqrt(1-r*r/FULL/FULL))}
  }
  /** Somebody speaks: the dish is on the step, and he before it, on the grass. */
  end(){
    const {dish:d,g}=this;if(g.hero?.scene)g.hero.scene.dish=null;if(d){d.position.copy(this.home[0]);d.quaternion.copy(this.home[1]);this.wine.visible=this.thread.visible=false}
    const s=g.cast.people?.get('lykos'),[x,z]=spots.poured,yaw=spots.poured[2];if(!s)return null;s.x=x;s.z=z;s.yaw=yaw;s.fixedY=null;if(s.p)Object.assign(s.p,{x,z,y:g.cast.ground(x,z),yaw,rate:1});return [x,z];
  }
}
/** What belongs to it on the altar, unseen until it is wanted: made with it, so that no program has to be made in the scene. */
export function vessels(altar,dish){
  dish.name='dish';const mat=new THREE.MeshStandardMaterial({color:0x560e14,roughness:.55,side:THREE.DoubleSide});
  const flat=(n,rough)=>{const p=[0,0,0],i=[],N=[0,1,0];for(let k=0;k<n;k++){const a=k/n*2*Math.PI,r=1+rough*(.6*Math.sin(3*a+1)+.4*Math.sin(5*a+2.2)+.35*Math.sin(8*a));p.push(Math.cos(a)*r,0,Math.sin(a)*r);N.push(0,1,0);i.push(0,1+(k+1)%n,1+k)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(i);return g};
  const wine=new THREE.Mesh(flat(24,0),mat),spill=new THREE.Mesh(flat(40,.13),mat),thread=new THREE.Mesh(tube(),mat);
  thread.frustumCulled=false;for(const m of [wine,spill,thread]){m.castShadow=false;m.receiveShadow=true;m.visible=false}dish.add(wine);altar.add(spill,thread);Object.assign(altar.userData,{wine,thread,spill});return altar;
}
