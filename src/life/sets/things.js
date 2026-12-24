// Things that lie about for the length of a step or two. Each is one or two
// merged meshes, made when he comes near and taken away behind him. None of
// them is solid: nobody shall trip over a prop.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {homeAt,homeYaw} from '../../world/home-site.js';
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const paint=(g,col,i=0)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,k=new Float32Array(n*3),c=new T.Color(col).multiplyScalar(.88+.24*grain(i,17));for(let j=0;j<n;j++)k.set([c.r,c.g,c.b],j*3);g.setAttribute('color',new T.BufferAttribute(k,3));return g};
const box=(w,h,d,x,y,z,col,{rx=0,ry=0,rz=0,i=0}={})=>paint(new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z),col,i);
const turned=(pts,x,y,z,col,i=0,s=1)=>paint(new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0]*s,p[1]*s)),18).translate(x,y,z),col,i);
const whole=(parts,flat=false)=>{const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.92,flatShading:flat,side:T.DoubleSide}));m.castShadow=m.receiveShadow=m.userData.castShadow=true;return m};
const mud=0x9a7a54,wood=0x6b4a30,clay=0xb0623a;
const bowl=[[0,.004],[.045,0],[.05,.012],[.10,.035],[.135,.075],[.128,.078],[.09,.042],[0,.022]],jug=[[0,0],[.075,0],[.08,.012],[.125,.09],[.118,.15],[.06,.20],[.05,.225],[.068,.255],[.055,.25],[0,.21]];
/** Where the two words stand on the wall, in the frame of the plot: along the street, how high, how far out. */
export const words={x:6.9,y:1.36,z:.03};
const make={
  heap:()=>{const p=[];for(let i=0;i<78;i++){const r=Math.sqrt(grain(i,1)),a=grain(i,2)*6.283,h=Math.max(0,.62*(1-r)*grain(i,3)*1.3);p.push(box(.44,.10,.30,Math.cos(a)*r*1.35,.05+h,Math.sin(a)*r*.62,mud,{ry:grain(i,4)*3.1,rx:(grain(i,5)-.5)*.9*(h>.06),rz:(grain(i,6)-.5)*.8*(h>.06),i}))}return whole(p,true)},
  stack:()=>{const p=[];for(let r=0;r<8;r++)for(let i=0;i<5;i++)p.push(box(.43,.095,.42,-.92+i*.46+(r%2)*.12,.05+r*.105,(grain(i+r*5,2)-.5)*.02,mud,{i:i+r*5}));return whole(p,true)},
  boards:()=>{const p=[];for(let i=0;i<3;i++){const x=(i-1)*.95;p.push(box(.86,1.15,.035,x,1.22,0,0xefe9da,{rx:-.10,i}));for(let k=0;k<11;k++)p.push(box(.30+.40*grain(k+i*11,3),.022,.006,x-.36+(.30+.40*grain(k+i*11,3))/2,1.68-k*.088,.02+(k-5)*.0088,0x2a2420,{rx:-.10}));p.push(box(.05,1.75,.05,x-.40,.87,-.09,wood,{rx:-.06}),box(.05,1.75,.05,x+.40,.87,-.09,wood,{rx:-.06}))}return whole(p)},
  heads:()=>{const p=[];for(let r=0;r<2;r++)for(let i=0;i<12;i++){const x=(i-5.5)*.36,z=(r-.5)*.40,n=i+r*12,s=.9+.16*grain(n,2),y=.17*s,at=(g,c)=>p.push(paint(g.rotateY((grain(n,3)-.5)*.3).translate(x,y,z),c,n));at(new T.SphereGeometry(.125*s,14,10).scale(.86,1.18,.92),clay);at(new T.ConeGeometry(.022,.075,6).rotateX(-1.1).translate(0,.015,.115*s),clay);at(new T.SphereGeometry(.040,10,8).scale(1.25,.95,.5).translate(0,-.060,.098*s),0x2a1510);for(const e of [-.042,.042]){at(new T.SphereGeometry(.018,8,6).translate(e,.040,.098*s),0x2a1510);at(new T.TorusGeometry(.028,.007,5,9,2.6).rotateZ(.27).translate(e,.052,.104*s),clay)}}return whole(p)},
  table:()=>{const p=[box(1.7,.05,.66,0,.70,0,0x7d5637)];for(const x of [-.72,.72])for(const z of [-.24,.24])p.push(box(.06,.69,.06,x,.345,z,wood));for(let i=0;i<5;i++){p.push(turned(jug,-.62+i*.31,.725,(i%2-.5)*.26,i%2?0x2a1a14:clay,i));p.push(turned(bowl,-.48+i*.30,.725,(.5-i%2)*.20,clay,i+7,.62))}p.push(paint(new T.CylinderGeometry(.15,.16,.06,20).translate(.68,.755,.12),0xc99a4e));return whole(p)},
  // Lykos. Whose? In charcoal on a patch of plaster: capitals, a hand and a half high.
  scrawl:()=>{
    const g=new T.Group(),mat=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide,...o}),flat=(parts,name,m)=>{const q=mergeGeometries(parts);parts.forEach(p=>p.dispose());const o=new T.Mesh(q,m);o.name=name;o.receiveShadow=true;o.castShadow=o.userData.castShadow=false;g.add(o)};
    // Trowelled on by hand: its edge wanders.
    const edge=new T.Shape(Array.from({length:44},(_,i)=>{const a=i/44*6.2832,c=Math.cos(a),s=Math.sin(a),k=1+.05*(grain(i,5)-.5),r=1/Math.max(Math.abs(c)/.70,Math.abs(s)/.34);return new T.Vector2(c*Math.min(r,.74)*k,s*Math.min(r,.40)*k)}));
    const rim=edge.getPoints(1),R=[],N=rim.length;for(let i=0;i<N;i++){const a=rim[i],b=rim[(i+1)%N],o=q=>[q.x*1.022,q.y*1.03,-.016];R.push(a.x,a.y,0,...o(a),...o(b),a.x,a.y,0,...o(b),b.x,b.y,0)}
    const side=new T.BufferGeometry();side.setAttribute('position',new T.Float32BufferAttribute(R,3));side.computeVertexNormals();side.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(R.length/3*2),2));
    flat([paint(new T.ShapeGeometry(edge),0xe4d9c2),paint(side,0xcdbf9f)],'plaster',mat());
    const stroke=(a,b,c,d,i)=>{const l=Math.hypot(c-a,d-b),n=Math.max(2,Math.round(l/.03)),p=[];for(let j=0;j<n;j++){const u=(j+.5)/n;p.push(box(l/n*1.25,.0155+.006*grain(i*9+j,2),.002,a+(c-a)*u+.0035*(grain(i*7+j,3)-.5),b+(d-b)*u+.0035*(grain(i*5+j,4)-.5),.005,0x26211e,{rz:Math.atan2(d-b,c-a),i:i*3+j}))}return p};
    // Each letter in a square of one: pairs of points.
    const abc={Λ:[[0,0,.42,1],[.42,1,.84,0]],Υ:[[0,1,.38,.45],[.76,1,.38,.45],[.38,.45,.38,0]],Κ:[[0,0,0,1],[.62,1,0,.48],[.12,.55,.68,0]],Ο:Array.from({length:8},(_,i)=>[.40+.38*Math.cos(i*.7854),.46+.38*Math.sin(i*.7854),.40+.38*Math.cos((i+1)*.7854),.46+.38*Math.sin((i+1)*.7854)]),Σ:[[.72,.98,0,1],[0,1,.42,.52],[.42,.52,0,.02],[0,.02,.76,0]],Τ:[[0,1,.8,.98],[.4,1,.4,0]],Ι:[[.1,0,.1,1]],Ν:[[0,0,0,1],[0,1,.70,0],[.70,0,.70,1]]},wide={Ι:.34,Σ:.94};
    const parts=[],size=.165;let n=0;for(const [word,x0,y0] of [['ΛΥΚΟΣ',-.50,.075],['ΤΙΝΟΣ',-.38,-.165]]){let x=x0;for(const ch of word){const s=size*(.94+.12*grain(n,6)),y=y0+.012*(grain(n,7)-.5);for(const [a,b,c,d] of abc[ch])parts.push(...stroke(x+a*s,y+b*s,x+c*s,y+d*s,n++));x+=((wide[ch]??.92)+.16)*size}}
    flat(parts,'letters',mat({transparent:true,opacity:.92}));
    // What the sleeve leaves: strokes that are darkest in the middle and end in nothing.
    const pos=[],col=[],put=(x,y,z,a)=>{pos.push(x,y,z);col.push(.105,.086,.074,a)};
    for(let i=0;i<9;i++){const w=.34+.13*grain(i,2),h=.050+.022*grain(i,3),cx=.09*(grain(i,4)-.5),cy=.17-i*.042,t=.16*(grain(i,5)-.5),z=.004+.0002*i,c=Math.cos(t),s=Math.sin(t),at=(k,r)=>{const a=k/20*6.2832,x=Math.cos(a)*w*r*(1+.10*(grain(i*21+k%20,6)-.5)),y=Math.sin(a)*h*r;return [cx+x*c-y*s,cy+x*s+y*c,z]};
      for(let k=0;k<20;k++){put(cx,cy,z,.62);put(...at(k,.55),.46);put(...at(k+1,.55),.46);put(...at(k,.55),.46);put(...at(k,1),0);put(...at(k+1,1),0);put(...at(k,.55),.46);put(...at(k+1,1),0);put(...at(k+1,.55),.46)}}
    const smear=new T.BufferGeometry();smear.setAttribute('position',new T.Float32BufferAttribute(pos,3));smear.setAttribute('color',new T.Float32BufferAttribute(col,4));smear.computeVertexNormals();
    flat([smear],'smear',mat({transparent:true,opacity:0,depthWrite:false}));
    return g;
  },
  bowls:()=>{const p=[];for(let i=0;i<4;i++){p.push(turned(bowl,(i-1.5)*.42+(i===2?.05:0),0,(i===2?.13:0),clay,i));p.push(paint(new T.SphereGeometry(.085,12,6,0,6.3,0,1.3).scale(1,.42,1).translate((i-1.5)*.42+(i===2?.05:0),.030,(i===2?.13:0)),0x8a6a3e,i))}return whole(p)},
};
// [thing, quest, first step, last step, x, z, yaw, how high above the street]
const H=(x,z)=>homeAt(x,z);
export const places=[
  ['heap','b2-wall','heap','chain',...H(6.9,.62),homeYaw(0)],['stack','b2-wall','soup','soup',...H(6.9,.45),homeYaw(0)],
  ['boards','b2-claim','juror','board',-374,-291.1,0],['heads','b3-cloth','sail','look',...H(4.9,.55),homeYaw(0)],
  ['scrawl','b2-fire','scrawl','scrawl',...H(words.x,words.z),homeYaw(0),words.y],
  ['table','b3-jugs','table','drink',...H(-2.3,1.35),homeYaw(0)],['bowls','b3-jugs','sit','out',...H(-.1,.42),homeYaw(0)],
];
export class Things{
  constructor(host){this.host=host;this.up=new Map();this.i=0}
  notice(p,Q){
    // One place a time: making several in one frame would be felt.
    const a=places[this.i=(this.i+1)%places.length],[id,quest,from,to,x,z,yaw,up=0]=a,q=Q.byId?.get(quest),s=q&&Q.state.step[quest]!==undefined&&!Q.done(quest)?Q.state.step[quest]:-1,k=n=>q.steps.findIndex(s=>s.id===n),on=s>=0&&s>=k(from)&&s<=k(to)&&Math.hypot(p.x-x,p.z-z)<(this.up.has(id)?90:70);
    if(on&&!this.up.has(id)){const g=new T.Group();g.name='story:'+id;g.add(make[id]());g.position.set(x,(up?this.host.ground(...H(words.x,.9)):this.host.ground(x,z))+up,z);g.rotation.y=yaw;(this.host.engine?.addWorld?o=>this.host.engine.addWorld(o):o=>this.host.world.add(o))(g);this.up.set(id,g)}
    else if(!on&&this.up.has(id)){this._drop(id)}
  }
  _drop(id){const g=this.up.get(id);g.removeFromParent();g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.up.delete(id)}
  clear(){for(const id of [...this.up.keys()])this._drop(id)}
}
export {make};
