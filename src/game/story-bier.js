// The empty bier, carried spread for those who were not found, and the ten
// cypress chests for the ten tribes (Thucydides 2.34). The stone with the
// names follows the surviving casualty lists: tribe headings, plain names in
// columns, no fathers and no trades (IG I3 1144-1193). Its names are ours.
import * as THREE from 'three/webgpu';
import {kit,boxC,cylinder} from '../world/port-kit.js';
import {people as names} from './story-text.js';
export const way=[[-882,-987],[-896,-1003],[-907,-1021],[-919,-1036],[-925.2,-1043]];
const shape=parts=>{const g=new THREE.Group();for(const p of parts){const m=new THREE.Mesh(p.geometry,p.material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;g.add(m)}return g};
const cloth=(w,l,drop,colour,edge)=>{
  // Woven wool that hangs over the sides in slow folds.
  const nx=36,nz=44,p=[],c=[],idx=[],a=new THREE.Color(colour),b=new THREE.Color(edge),W=w+2*drop,L=l+2*drop*.6;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const u=(i/nx-.5)*W,v=(j/nz-.5)*L,ox=Math.max(0,Math.abs(u)-w/2),oz=Math.max(0,Math.abs(v)-l/2),wave=Math.sin(v*17+Math.sin(v*5)*2)*.018*Math.min(1,ox/.1)+Math.sin(u*19)*.014*Math.min(1,oz/.1);
    p.push(Math.sign(u)*(Math.min(Math.abs(u),w/2)+.02*Math.min(1,ox/.05))+(ox>0?wave:0),-Math.max(ox,oz)+.012*Math.sin(u*7+v*3)*(ox+oz?0:1),Math.sign(v)*(Math.min(Math.abs(v),l/2)+.02*Math.min(1,oz/.05))+(oz>0?wave:0));
    const border=Math.min(W/2-Math.abs(u),L/2-Math.abs(v)),q=border>.05&&border<.12?b:a,s=.92+.12*Math.sin(u*91)*Math.sin(v*83);c.push(q.r*s,q.g*s,q.b*s);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}));m.castShadow=m.receiveShadow=true;return m;
};
export function bier(){
  const g=shape(kit(({timber})=>{
    for(const x of [-.36,.36])boxC(timber,x,0,0,.07,.07,3.1,.015);
    for(let i=0;i<7;i++)boxC(timber,0,.03,-.9+i*.3,.74,.03,.10,.006);
  }));
  const c=cloth(.78,1.9,.30,0xe4dac3,0x7a2430);c.position.y=.075;g.add(c);return g;
}
export function chests(){
  const g=shape(kit(({timber})=>{
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.98,z=.10*Math.cos(i*1.7);
      for(const s of [-1,1])boxC(timber,x+s*.24,.11,z,.09,.22,.52,.012);
      boxC(timber,x,.46,z,.74,.46,.50,.012);
      // The lid: a low gable on a frame.
      boxC(timber,x,.715,z,.80,.05,.56,.010);
      for(const s of [-1,1]){timber.push().translate(x,.79,z+s*.135).rotateX(s*.42);boxC(timber,0,0,0,.76,.03,.31,.006);timber.pop()}
      for(const s of [-1,1])boxC(timber,x+s*.33,.46,z+.256,.05,.44,.016,.004);
    }
  }));
  for(let i=0;i<10;i+=3){const c=cloth(.24,.60,.16,[0xb4452f,0xe4dac3,0x39506b,0xc7983c][i/3|0],0xe4dac3);c.position.set((i-4.5)*.98,.90,.10*Math.cos(i*1.7));g.add(c)}
  return g;
}
const greek=['ΕΝΤΟΙΠΟΛΕΜΟΙ','ΑΠΕΘΑΝΟΝ','','ΕΡΕΧΘΕΙΔΟΣ','ΑΜΕΙΝΙΑΣ','ΚΕΦΙΣΟΔΟΡΟΣ','ΘΕΟΔΟΡΟΣ','','ΑΚΑΜΑΝΤΙΔΟΣ','ΣΟΣΙΑΣ','ΝΙΚΟΣΤΡΑΤΟΣ','ΦΙΛΟΝ','','ΚΕΚΡΟΠΙΔΟΣ','ΤΙΜΟΝ','ΛΥΣΙΜΑΧΟΣ'];
export function stele(){
  const g=shape(kit(({stone})=>{boxC(stone,0,.14,0,1.5,.28,.72,.02);boxC(stone,0,.40,.02,1.16,.24,.46,.015);boxC(stone,0,1.60,0,1.02,2.16,.24,.012);boxC(stone,0,2.74,0,1.14,.14,.32,.012)}));
  const c=document.createElement('canvas');c.width=512;c.height=1024;const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  g.carve=one=>{
    const q=c.getContext('2d');q.clearRect(0,0,512,1024);q.font='600 40px "Gill Sans","Avenir Next",sans-serif';q.textAlign='center';q.textBaseline='middle';
    // Each letter on its own square, stoichedon, reddened.
    const row=(t,y,k=1,dx=0)=>[...t].forEach((l,i)=>{const x=44+dx+i*36*k;q.save();q.translate(x,y);q.scale(k,k);q.fillStyle='rgba(60,28,18,.55)';q.fillText(l,1.6,1.8);q.fillStyle='rgba(150,48,30,.92)';q.fillText(l,0,0);q.restore()});
    greek.forEach((t,i)=>row(t,46+i*53,1,i>2&&!t.endsWith('ΔΟΣ')?20:0));if(one)row('ΣΑΝΝΙΟΝ',952,.82);map.needsUpdate=true;
  };g.carve(false);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.94,1.92),new THREE.MeshStandardMaterial({map,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}));face.position.set(0,1.62,.1235);face.receiveShadow=true;g.add(face);
  // What Lykos may leave on the ledge: one knucklebone of a sheep.
  const bone=g.bone=new THREE.Group(),ivory=new THREE.MeshStandardMaterial({color:0xd8cbaa,roughness:.55});for(const [x,z,r] of [[-.009,-.005,.0075],[.009,-.005,.0075],[-.008,.006,.0068],[.008,.006,.0068],[0,0,.0085]]){const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),ivory);m.position.set(x,r*.9,z);m.castShadow=true;bone.add(m)}bone.position.set(-.18,.52,.19);bone.visible=false;g.add(bone);
  return g;
}
/** Four men, the bier on their shoulders, and a few who walk behind. */
export class Procession{
  constructor(story,there=false){
    this.story=story;this.root=bier();this.root.name='story:empty bier';story.xp.engine.addWorld(this.root);this.length=way.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-way[i][0],p[1]-way[i][1]),0);this.d=there?this.length:33;this.y=null;
    this.crew=[['bearer-1',-.36,1.35],['bearer-2',.36,1.35],['bearer-3',-.36,-1.35],['bearer-4',.36,-1.35],['mourner-1',-.7,-3.0],['mourner-2',.35,-3.3],['mourner-3',1.2,-4.1]];this.now=0;
    for(const [id,s,b] of this.crew){const [x,z,yaw]=this._at(s,b);story.cast.place(id,{x,z,yaw,clip:/bearer/.test(id)?'restLoad':'idle',who:names[id].who,ghost:true})}
  }
  _at(side,back){
    let d=Math.max(0,this.d+back),k=0;while(k<way.length-2){const l=Math.hypot(way[k+1][0]-way[k][0],way[k+1][1]-way[k][1]);if(d<l)break;d-=l;k++}
    const [ax,az]=way[k],[bx,bz]=way[k+1],l=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/l,uz=(bz-az)/l;return [ax+ux*d+uz*side,az+uz*d-ux*side,Math.atan2(ux,uz)];
  }
  update(dt){
    const S=this.story,C=S.cast,me=S.xp.walker.worldPos,[x,z,yaw]=this._at(0,0),going=this.d<this.length&&!S.holds.size;
    // They wait for whoever walks with them.
    const gap=Math.hypot(me.x-x,me.z-z);this.v=(this.v??0)+((going&&gap<16?.80:0)-(this.v??0))*(1-Math.exp(-1.6*dt));this.d=Math.min(this.length,this.d+this.v*dt);
    const moving=this.v>.12&&this.d<this.length,folk=C.folk,clips=folk?.sexes;
    for(const [id,s,b] of this.crew){
      const h=C.people?.get(id),p=h?.p;if(!p)continue;const [px,pz,py]=this._at(s,b),bearer=/bearer/.test(id);
      p.x=h.x=px;p.z=h.z=pz;const y=C.ground(px,pz);p.y+=Math.max(-1.4*dt,Math.min(1.4*dt,y-p.y));p.yaw=h.yaw=py;
      const act=moving?(bearer?'shoulder':'walk'):(bearer?'restLoad':'idle');if(p.act!==act)C.clip(id,act);
      // The feet keep time with the ground.
      if(moving&&clips){const sex=clips[p.look.sex];p.time+=dt*(this.v/(sex.speed*p.look.tall)-1)}
    }
    const y=(this._y(1.35)+this._y(-1.35))/2+1.47;this.y=this.y===null?y:this.y+(y-this.y)*(1-Math.exp(-6*dt));
    this.root.position.set(x,this.y+.012*Math.sin(this.d*8.2),z);let a=yaw-(this.turn??yaw);a=Math.atan2(Math.sin(a),Math.cos(a));this.turn=(this.turn??yaw)+a*(1-Math.exp(-2.2*dt));this.root.rotation.set(-Math.atan2(this._y(1.35)-this._y(-1.35),2.7),this.turn,0,'YXZ');
  }
  _y(b){const [x,z]=this._at(0,b);return this.story.cast.ground(x,z)}
  end(){if(this.over)return;this.over=true;this.root.removeFromParent();this.root.traverse(o=>o.geometry?.dispose?.());for(const [id] of this.crew)this.story.cast.remove(id)}
}
