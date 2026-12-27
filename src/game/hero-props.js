// What is in his hands while he pays, gives, takes, eats or drinks: small meshes, seen only
// so long as the gesture lasts that asks for them (thing() in hero-perform.js), fixed to the
// palm. Shapes are in metres; x lies to the thumb side, y out of the palm, z along the fingers.
// The owl of the coins is not on them: at arm's length it is a grain.
// Kinds are of the time (loaves, skyphos, wool-cloth bundle); how they look here is ours.
import {BUNDLE,CUP,FLASK,LEANS,LOAF} from './hero-hold.js';
import {GRIPS} from './hero-pinch.js';
import {Group,Matrix4,Mesh,MeshPhysicalMaterial,MeshStandardMaterial,Quaternion,Vector3} from 'three';

const crust=[.235,.098,.030],crumb=[.60,.385,.185],soot=[.030,.026,.023],clay=[.46,.20,.093],hide=[.17,.085,.036],linen=[.40,.235,.10],silver=[.40,.395,.366],wine=[.10,.012,.025],bone=[.62,.56,.43];
// 18 mm: a drachma. Smaller ones he has too, but nobody would see them.
const coin=(T,k,x,y,z,r=.009,tilt=0)=>{const g=new T.CylinderGeometry(r,r*.97,.0026,20),e=new T.TorusGeometry(r*.94,.0005,4,20).rotateX(Math.PI/2);for(const [q,h] of [[g,0],[e,.0013]])k.add(q,silver,[x,y+h,z],[tilt,0,tilt*.6],1,.05,.02)};
const PALM=[[.004,.0052,-.004,.06],[-.013,.0040,.010,-.20],[.014,.0050,.013,.24]];
/**
 * A round flat wheat loaf, scored before the oven into eight, so that it breaks by hand. from, to: which part of the round there
 * is, in radians; inner, outer: how far from the middle. Where it has been torn the crumb shows. Its middle is at 0, thin along y.
 */
function bread(T,{from=0,to=Math.PI*2,inner=0,outer=1,scale=1}={}){
  const pos=[],col=[],R=LOAF.r*scale,H=LOAF.half*scale,whole=to-from>6.28,N=Math.max(6,Math.round((to-from)*13)),M=9,noise=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
  const cut=a=>{const k=Math.abs(((a/(Math.PI/4)%1)+1.5)%1-.5)*Math.PI/4;return Math.exp(-((k/.085)**2))},wide=a=>R*(1-.035*cut(a)+.012*Math.sin(a*3+1));
  const high=(r,a)=>H*Math.sqrt(Math.max(0,1-r**5))*(1-.34*cut(a)*Math.min(1,r*3)*(1-r**6)+.07*Math.sin(a*5+r*7)*r),put=(r,a,top)=>[Math.cos(a)*wide(a)*r,top?high(r,a):-H*.86*Math.sqrt(Math.max(0,1-r**7)),Math.sin(a)*wide(a)*r];
  const tint=(r,a,top)=>{const k=top?cut(a)*Math.min(1,r*3)*(1-r**8):0,burnt=top?.86+.30*(1-r**3)*noise(Math.round(a*9),Math.round(r*6)):.62;return crust.map((c,i)=>(c*(1-k)+crumb[i]*.62*k)*burnt)};
  const tri=(a,b,c,x,y,z)=>{pos.push(...a,...b,...c);col.push(...x,...y,...z)},quad=(a,b,c,d,p,q,r,s)=>{tri(a,b,c,p,q,r);tri(a,c,d,p,r,s)},ragged=(r,a)=>r<=inner+1e-6||r>=outer-1e-6&&outer<1?r+(noise(Math.round(a*40),3)-.5)*.07:r;
  for(const top of [true,false])for(let i=0;i<N;i++)for(let j=0;j<M;j++){
    const a=from+(to-from)*i/N,b=from+(to-from)*(i+1)/N,r=ragged(inner+(outer-inner)*(1-(1-j/M)**1.7),a),q=ragged(inner+(outer-inner)*(1-(1-(j+1)/M)**1.7),a),r2=ragged(inner+(outer-inner)*(1-(1-j/M)**1.7),b),q2=ragged(inner+(outer-inner)*(1-(1-(j+1)/M)**1.7),b);
    const P=[put(r,a,top),put(q,a,top),put(q2,b,top),put(r2,b,top)],C=[tint(r,a,top),tint(q,a,top),tint(q2,b,top),tint(r2,b,top)];if(top)quad(P[0],P[3],P[2],P[1],C[0],C[3],C[2],C[1]);else quad(...P,...C);
  }
  // The torn sides, with holes in the crumb.
  const face=(A,B)=>{const K=7,L=5;for(let i=0;i<K;i++)for(let j=0;j<L;j++){const at=(u,v)=>{const p=A(u/K),q=B(u/K),w=v/L,rough=(u%K&&v%L?(noise(u,v*3+K)-.5)*.0045*scale:0);return [p[0]+(q[0]-p[0])*w+rough,p[1]+(q[1]-p[1])*w,p[2]+(q[2]-p[2])*w+rough]},t=()=>{const k=.72+.42*noise(i*3+j,j*7);return crumb.map(c=>c*k)},c=t();quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c,c,c,c)}};
  if(!whole)for(const a of [from,to]){const r=u=>ragged(inner+(outer-inner)*u,a);face(u=>put(r(u),a,true),u=>put(r(u),a,false))}
  if(inner>0||outer<1)for(const r of [inner>0?inner:null,outer<1?outer:null])if(r!==null)face(u=>{const a=from+(to-from)*u;return put(ragged(r,a),a,true)},u=>{const a=from+(to-from)*u;return put(ragged(r,a),a,false)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
// The piece lies where the other hand gets at it: away from the wrist, over the ends of the fingers.
const PIECE={from:1.62,to:2.40},lying=g=>g.translate(...LOAF.at);
const merged=(T,list)=>{const out=new T.BufferGeometry();for(const n of ['position','color']){const all=list.map(g=>g.attributes[n].array),a=new Float32Array(all.reduce((s,x)=>s+x.length,0));let i=0;for(const x of all){a.set(x,i);i+=x.length}out.setAttribute(n,new T.BufferAttribute(a,3))}out.computeVertexNormals();return out};
const vessel=(T,k,{at,outline},wall,colour)=>{const out=outline.map(([h,r])=>[r,h]),inn=outline.slice().reverse().map(([h,r],i,a)=>[Math.max(.001,r-wall),i===a.length-1?h+.008:h]);k.turn([[.001,outline[0][0]],...out,...inn,[.001,inn.at(-1)[1]]],colour,at,[0,0,-Math.PI/2],30)};
const shapes={
  coin:(T,k)=>coin(T,k,0,0,0),
  coins:(T,k)=>{for(const [x,y,z,t] of PALM)coin(T,k,x,y,z,.009,t)},
  one:(T,k)=>coin(T,k,...PALM[0].slice(0,3),.009,PALM[0][3]),
  two:(T,k)=>{for(const [x,y,z,t] of PALM.slice(0,2))coin(T,k,x,y,z,.009,t)},
  loaf:T=>lying(bread(T)),
  torn:T=>lying(merged(T,[bread(T,{from:PIECE.to,to:PIECE.from+Math.PI*2}),bread(T,{...PIECE,outer:.42})])),
  // The piece itself, between finger and thumb: crust on one side, crumb on the others.
  bite:T=>bread(T,{from:-.42,to:.42,inner:.55,scale:.62}).translate(-LOAF.r*.62*.76,0,0),
  // Whatever is bought by weight, tied up in a cloth.
  bundle(T,k){const [a,b,c]=BUNDLE.r,[x,y,z]=BUNDLE.at;k.ball(1,linen,[x,y,z],[a,b,c],[0,0,0],3);k.ball(.030,linen,[x+.010,y+.032,z+.004],[1,.7,1],[.1,.4,0],2);k.add(new T.TorusGeometry(.0125,.0042,6,14),hide,[x+.012,y+.050,z+.004],[Math.PI/2+.12,0,-.1]);
    // The four corners of the cloth stand up out of the knot, each its own way.
    for(const [a,l,d] of [[.3,.040,.55],[1.9,.034,.75],[3.5,.042,.45],[5.0,.030,.85]]){const c=Math.cos(a)*d,n=Math.sin(a)*d;k.ball(.012,linen,[x+.012+c*l*.55,y+.054+l*.38,z+.004+n*l*.55],[.55,1.75,1.1],[n*.9,a,-c*.9],2)}},
  // A deep cup with two handles at the rim (skyphos), black outside, a red line above the foot. Its axis lies to the thumb.
  cup(T,k){
    vessel(T,k,CUP,.0035,soot);const [x,y,z]=CUP.at,line=wideAt(CUP.outline,-.018)+.0004;k.turn([[line,-.0195],[line+.0010,-.0165]],clay,CUP.at,[0,0,-Math.PI/2],30);
    for(const s of [-1,1]){const r=wideAt(CUP.outline,.044)-.002;k.cord([[x+.044,y+s*r*.94,z-.019],[x+.047,y+s*(r+.018),z-.017],[x+.048,y+s*(r+.023),z],[x+.047,y+s*(r+.018),z+.017],[x+.044,y+s*r*.94,z+.019]],.0034,soot,14,6)}
  },
  // The same with wine in it.
  wine(T,k){shapes.cup(T,k);k.turn([[.001,CUP.rim-.026],[wideAt(CUP.outline,CUP.rim-.026)-.0035,CUP.rim-.026]],wine,CUP.at,[0,0,-Math.PI/2],24);},
  flask(T,k){k.turn([[.001,-.072],...FLASK.outline.map(([h,r])=>[r,h]),[.018,.072],[.019,.076],[.007,.066],[.001,.060]],clay,FLASK.at,[0,0,-Math.PI/2],24);const [x,y,z]=FLASK.at;k.cord([[x+.052,y+.010,z],[x+.050,y+.030,z+.004],[x+.030,y+.040,z+.006],[x+.012,y+.031,z+.005]],.0036,soot,10,6)},
  // A knucklebone, a ring, half an obol: what lies in the street.
  bit(T,k){k.ball(.0095,bone,[-.004,0,0],[1.35,.68,.85],[0,.3,0],2);k.ball(.0075,bone,[.007,0,.002],[1,.86,1.1],[],1)},
  sherd(T,k){k.box(.040,.0064,.032,clay,[-.008,0,-.004],[0,.5,0]);k.box(.026,.0062,.030,soot,[.008,.0003,.006],[0,1.1,0])},
};
const wideAt=(o,h)=>{for(let i=1;i<o.length;i++)if(h<=o[i][0]){const [a,A]=o[i-1],[b,B]=o[i];return A+(B-A)*(h-a)/(b-a)}return o.at(-1)[1]};
/** The word of his trade for what one buys and sells (src/life/goods.js): how it looks in the hand. */
export const looks=id=>({bread:'loaf',cup:'cup',painted:'cup',oil:'flask',flask:'flask',wine:'flask',jug:'flask',honey:'flask',perfume:'flask',knucklebone:'bit',ring:'bit',badowl:'one',baddrachma:'one',scrap:'sherd',lamp:'sherd'})[id]??'bundle';

const _m=new Matrix4(),_q=new Quaternion(),_x=new Vector3(),_y=new Vector3(),_z=new Vector3(),_a=new Vector3(),_b=new Vector3();
/** Where a pinched thing lies between finger and thumb (hero-pinch.js), in the body's own space. */
export function pinched(pose,side,name,out){
  const h=pose[side+'hand'],b=pose.list[pose.at[side+'_Hand']],[a,c,d]=GRIPS[name].at;_q.copy(b.Q).multiply(new Quaternion().copy(b.Q0).invert());
  _z.copy(h.along).applyQuaternion(_q);_y.copy(h.palm).applyQuaternion(_q);_x.crossVectors(_y,_z).normalize();_z.crossVectors(_x,_y).normalize();
  return pose.hold(side,out,.002).addScaledVector(_x,side==='L'?a:-a).addScaledVector(_y,c).addScaledVector(_z,d);
}
export class HeroProps{
  constructor(body){this.body=body;this.made=new Map();this.group=new Group();this.group.name='hero-props';this.loading=null;this.any=false;body?.root?.add?.(this.group)}
  /** The workshop comes when it is first wanted; until then his hand is empty. */
  load(){return this.loading??=Promise.all([import('three'),import('../world/small-kit.js'),import('../world/house-fronts.js')]).then(([T,{kit},{goodsMaterial}])=>{this.T=T;this.kit=kit;this.goods=goodsMaterial();this.metal=new MeshStandardMaterial({vertexColors:true,metalness:.76,roughness:.42});this.wet=new MeshPhysicalMaterial({color:0xd0dfdb,roughness:.09,metalness:0,ior:1.333,transparent:true,opacity:.25,clearcoat:.3,depthWrite:false})}).catch(e=>{this.loading=null;console.warn('[hero] his hands stay empty',e.message)})}
  _mesh(side,name){
    const key=side+name;let m=this.made.get(key);if(m||!this.kit)return m;
    if(name==='water'){
      // Wet skin carries the sheen. Escaping drops run off the palm
      // edges, leaving open air between the fingers.
      m=new Group();
      const d=new this.T.SphereGeometry(.0025,8,6).scale(.8,1.5,.8);
      for(let i=0;i<6;i++)m.add(new Mesh(d,this.wet));
      const film=this.wet.clone();
      film.opacity=.073;
      const pool=new Mesh(new this.T.SphereGeometry(1,28,12),film);
      m.add(pool);
    }
    else{const other=this.made.get((side==='L'?'R':'L')+name),geo=other?.geometry??(()=>{const k=this.kit('hero/'+name),own=shapes[name](this.T,k),g=own?.isBufferGeometry?own:k.done(),G=GRIPS[name];if(/^(cup|wine|flask)$/.test(name)){const [x,y,z]=(name==='flask'?FLASK:CUP).at;g.translate(-x,-y,-z).rotateY(-LEANS).translate(x,y,z)}if(G?.at)g.applyMatrix4(_m.compose(_a.set(...G.at),_q.setFromUnitVectors(_y.set(0,1,0),_z.set(...G.n)),_x.set(1,1,1)));return g})();m=new Mesh(geo,/^coin|^one|^two/.test(name)?this.metal:this.goods);m.castShadow=true;m.userData.castShadow=true}
    m.receiveShadow=true;m.frustumCulled=false;m.name='hero-'+name;m.visible=false;this.group.add(m);this.made.set(key,m);return m;
  }
  // For the untargeted practice pickup only. Authored objects and
  // their collection callbacks stay under the control of the story.
  groundPiece(h){
    const g=h.gesture,m=h.motion;
    if(!g?.piece||!h.embodied)return;
    if(g.t>1.32){
      if(g.t>=2.74&&g.t<=2.95)this.storePiece(h,g);
      return;
    }
    const piece=this._mesh('R','bit');
    if(!piece)return;
    const target=g.piece;
    m.toLocal(target,_a);_a.y-=.0095;
    if(_a.z<.1||_a.lengthSq()>.58*.58)return;
    if(!target.rotation){
      target.rotation=new Quaternion();
      piece.geometry.computeBoundingBox();
      target.floor=-piece.geometry.boundingBox.min.y;
    }
    // This geometry is authored in hand coordinates. Interpolate
    // its centre instead of sweeping round the origin at the wrist.
    _b.fromArray(GRIPS.bit.at);_b.x=-_b.x;
    _a.y+=target.floor+_b.y;
    // The thumb closes first. Let the piece turn into the pinch and
    // rise off its resting face over the following tenth of a second.
    const u=Math.max(0,Math.min(1,(g.t-1.02)/.13)),k=u*u*(3-2*u);
    if(g.t<=1.02){piece.position.copy(_a);piece.quaternion.identity();piece.scale.set(-1,1,1)}
    else{
      piece.position.add(_z.copy(_b).applyQuaternion(piece.quaternion)).lerp(_a,1-k);
      piece.quaternion.slerp(target.rotation,1-k);
    }
    piece.position.sub(_b.applyQuaternion(piece.quaternion));
    piece.visible=true;this.any=true;
  }
  storePiece(h,g){
    const bag=h.body.root.getObjectByName('hero-bag'),piece=this._mesh('R','bit');
    if(!bag?.visible||!piece)return;
    const target=g.piece;
    _b.fromArray(GRIPS.bit.at);_b.x=-_b.x;
    if(g.t<=2.80&&piece.visible){
      (target.last??=new Vector3()).copy(_b).applyQuaternion(piece.quaternion).add(piece.position);
      (target.rotation??=new Quaternion()).copy(piece.quaternion);
    }
    if(g.t<=2.80||!target.last)return;
    const u=Math.min(1,(g.t-2.80)/.15);
    piece.quaternion.copy(target.rotation);
    piece.position.copy(target.last).lerp(bag.position,u);
    piece.position.y+=u*((1-u)*.110-.047);
    piece.position.sub(_b.applyQuaternion(piece.quaternion));
    piece.visible=true;this.any=true;
  }
  /** His face has tilted his neck since then, and his arms hang on it: what is in his hands goes along with them. */
  again(pose){if(this.any){pose.things=this.last;this.draw(pose)}}
  /** After everything that moves him. asked: {L|R|both: name}, from the gestures of this picture. */
  draw(pose){
    const asked=pose.things;if(!asked){if(this.any)for(const m of this.made.values())m.visible=false;this.any=false;return}
    pose.things=null;this.last=asked;this.any=true;this.load();for(const m of this.made.values())m.visible=false;
    for(const [side,name] of Object.entries(asked)){
      const m=this._mesh(side,name);if(!m)continue;m.visible=true;
      if(side==='both'){
        const {full=1,t=0}=pose.water??{};pose.hold('L',_a,.004);pose.hold('R',_b,.004);m.position.copy(_a).add(_b).multiplyScalar(.5);const r=Math.sqrt(Math.max(.02,full));m.position.y+=.012*r-.004;m.quaternion.identity();m.scale.set(r,1,r);m.visible=full>.04;
        m.children.forEach((d,i)=>{
          if(i===6){
            // The raised outer edges hold a shallow sip. The near edge
            // drains first when the fingers tip towards the mouth.
            const tip=Math.max(0,Math.min(1,(t-1.32)/.8));
            d.scale.set(.040,.007*r,.033);
            d.position.set(0,-.021+.004*Math.sin(t*8),-.009+.014*tip);
            d.rotation.x=.08*Math.sin(7*t);
            d.visible=full>.14;
            return;
          }
          const u=(t*1.9+i*.381)%1,s=i%2?1:-1;d.scale.set(1/r,1,1/r);d.position.set((s*(.018+.013*(i%3)))/r,-.040-4.9*u*u*.27,(.020-.022*(i%3))/r);d.visible=full>.12||u>.3});continue;
      }
      const h=pose[side+'hand'],b=pose.list[pose.at[side+'_Hand']];_q.copy(b.Q).multiply(_m1.copy(b.Q0).invert());
      _z.copy(h.along).applyQuaternion(_q);_y.copy(h.palm).applyQuaternion(_q);_x.crossVectors(_y,_z).normalize();_z.crossVectors(_x,_y).normalize();
      // To the thumb on either hand: the left one is the mirror of the right.
      pose.hold(side,m.position,.002);m.quaternion.setFromRotationMatrix(_m.makeBasis(_x,_y,_z));m.scale.set(side==='L'?1:-1,1,1);
    }
  }
}
const _m1=new Quaternion();
