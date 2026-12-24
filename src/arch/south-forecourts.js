// Before South Stoa I, the Southeast Fountain House and the Mint: what daily
// work leaves.
//
// The terrace of the stoa. Sellers sat under awnings and behind wicker screens
// in the square (Dem. 18.169). Officials posted what they had to say on
// whitened boards. The gutter of cut poros under the eaves, the outlets through
// the retaining course, the benches, booths and boards here are conjectural.
//
// The fountain. Women set down their jars in line and waited (black-figured
// hydriai of about 510 BCE; Ar. Lys. 327-331 has the crush at the spout before
// dawn). Paving, kerb, the wet and the number of jars are conjectural.
//
// The Mint. J. McK. Camp II and J. H. Kroll, "The Agora Mint and Athenian Bronze
// Coinage", Hesperia 70 (2001) 127-162: furnaces, water basins, slag and bronze
// blanks cut from rods; its use begins about the end of the fifth century.
// The article was not read again for this. Whether silver was struck in this
// building is not known. What lies outside the door, and that a watch stood
// there, is conjectural.
import {BoxGeometry,BufferAttribute,BufferGeometry,Group,LOD,Mesh,Object3D,MeshStandardMaterial} from 'three';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {head} from '../living/film-loads.js';
import {RNG} from '../core/rng.js';
import {noticeUV} from '../city/civic-notices.js';

const poros=[.31,.255,.18],earth=[.30,.225,.145],soot=[.035,.031,.029],slag=[.10,.095,.09],bronze=[.36,.215,.07],
  oak=[.20,.125,.066],rush=[.24,.20,.085],water=[.05,.07,.07],hide=[.20,.10,.045],clay=[.46,.20,.093];

// In the frame of each building: +v out of the door, +u to its west.
export const jarLine=Array.from({length:8},(_,i)=>({u:-3.15+.17*Math.sin(i*1.7),v:4.15+i*.52,turn:i*2.1,kind:i%3===1?'darkHydria':'hydria'}));
export const mintGoods={charcoal:[-6.35,8.35,.95],slag:[6.15,8.75,.72],basin:[4.55,8.05],stump:[-4.25,8.15]};
// Benches along the course look over the square. A booth is 3 m by 2.2 m.
export const terraceSeats=[-4.6,2.9,17.2,33.4].map(u=>({u,v:16.1}));
export const terraceBooths=[{u:22.4,v:14.9,kind:'greens'},{u:27.6,v:14.75,kind:'pots'}];
export const terraceBoards=[{u:4.35,v:11.4},{u:-16.8,v:11.4}];
const outlets=[-6.4,30.6];
export const southGoodsSolids={
  stoa:[...terraceSeats.map(({u,v})=>({u,v,w:.95,d:.23,h:.46})),...terraceBooths.map(({u,v})=>({u,v:v+.45,w:1.05,d:.36,h:.8})),
    ...terraceBooths.flatMap(({u,v})=>[-1.5,1.5].flatMap(a=>[-1.1,1.1].map(b=>({u:u+a,v:v+b,w:.07,d:.07,h:2.2})))),
    ...terraceBoards.map(({u,v})=>({u,v,w:1.0,d:.10,h:2}))],
  fountain:[{u:-3.12,v:5.97,w:.28,d:2.05,h:.5}],
  mint:[{u:-6.35,v:8.35,w:.95,d:.8,h:.6},{u:6.15,v:8.75,w:.7,d:.6,h:.45},{u:4.55,v:8.05,w:.55,d:.36,h:.5},{u:-4.25,v:8.15,w:.27,d:.27,h:.75}],
};

export const shade=(c,by)=>c.map(v=>v*by);
const finish=(g,name,cast)=>{const m=new Mesh(g,kitMaterial());m.name=name;m.castShadow=m.userData.castShadow=cast;m.receiveShadow=true;
  Object.assign(m.userData,{noMerge:true,walkable:false});return m};
// Small things are drawn within `reach` metres of (x, z) and cost nothing beyond.
export function nearOnly(mesh,reach,x=0,z=0){
  const l=new LOD();l.name=mesh.name+':near';l.position.set(x,0,z);l.addLevel(mesh,0);l.addLevel(new Object3D(),reach);return l;
}
// One jar, turned and set down.
function put(parts,x,y,z,turn=0,scale=1){
  const l=kit(parts.seed);parts.make(l);const g=l.done();g.scale(scale,scale,scale);g.rotateY(turn);g.translate(x,y,z);return g;
}
// Edge blocks set in the ground, worn and parted in places.
function kerb(k,ground,u0,u1,v,gaps,rng){
  for(let u=u0;u<u1-.3;){
    const len=Math.min(u1-u,rng.range(.72,1.25)),mid=u+len/2;u+=len;
    if(gaps.some(([a,b])=>mid>a&&mid<b))continue;
    const y=ground(mid,v),sink=rng.range(0,.045);
    k.box(len-.018,.34,.30,shade(poros,rng.range(.9,1.06)),[mid,y-.105-sink,v+rng.range(-.02,.02)],[rng.range(-.02,.02),rng.range(-.015,.015),rng.range(-.012,.012)]);
  }
}

export function fountainForecourt(ground){
  const rng=new RNG('fountain/forecourt'),k=kit('fountain forecourt');
  // Old flags beyond the laid landing: whole near the steps, then fewer and
  // sunk deeper, until bare trodden earth takes over.
  for(let j=0;j<5;j++)for(let i=0,u=-8.9+.45*(j%2);u<9.1;i++){
    const w=rng.range(.78,1.18),v=5.72+j*.66,mid=u+w/2;u+=w;
    if(rng.random()<.10+.19*j+.05*Math.abs(mid)/9)continue;
    k.box(w-.05-.02*j,.12,.61-.03*j,shade(poros,rng.range(.82,1.02)),[mid,ground(mid,v)-.036-.007*j,v+rng.range(-.02,.02)],
      [rng.range(-.012,.012),rng.range(-.03,.03)*(1+j*.5),rng.range(-.012,.012)]);
  }
  kerb(k,ground,-8.6,9.3,9.05,[[-3.9,.2],[4.8,6.1]],rng);
  // A broken jar swept to the end of the kerb, and the pads some left behind.
  for(let i=0;i<17;i++){const a=i*2.4,d=.05+.40*Math.sqrt(rng.random()),x=7.6+d*Math.cos(a),z=8.55+d*.6*Math.sin(a);
    k.box(rng.range(.05,.15),.011,rng.range(.04,.11),clay,[x,ground(x,z)+.012+.01*(i%3),z],[rng.range(-.25,.25),a,rng.range(-.25,.25)])}
  const out=[k.done()];
  for(const [i,j] of jarLine.entries())
    out.push(put({seed:'waiting jar '+i,make:head[j.kind]},j.u,ground(j.u,j.v)+.004,j.v,j.turn,.97+.05*(i%3)));
  // Full jars set on the parapet's step by those who have drawn.
  for(const [u,v,t] of [[-1.1,3.72,.4],[2.55,3.74,2.2]])out.push(put({seed:'full jar '+u,make:head.hydria},u,ground(u,v)+.005,v,t));
  return nearOnly(finish(merge(out),'Agora:fountain-forecourt',true),130);
}
export function mintForecourt(ground){
  const rng=new RNG('mint/forecourt'),k=kit('mint forecourt');
  kerb(k,ground,-7.6,8.0,10.35,[[-1.7,1.7],[5.0,5.9]],rng);
  // Worn flags from the landing out to the opening in the kerb.
  for(let j=0;j<4;j++)for(let i=0;i<3;i++){
    if(j>1&&rng.random()<.3)continue;
    const u=(i-1)*1.02+.2*(j%2)-.1,v=8.45+j*.60;k.box(.95,.12,.55,shade(poros,rng.range(.8,1)),[u,ground(u,v)-.04-.004*j,v],[0,rng.range(-.035,.035),rng.range(-.012,.012)]);
  }
  // Charcoal in a heap that has slid, with a basket and a rake.
  {const [u,v,r]=mintGoods.charcoal,y=ground(u,v);
    k.as('ash',()=>{
      k.ball(1,soot,[u,y-.10,v],[r*.92,.56,r*.72],[0,.4,0],2);
      for(let i=0;i<230;i++){const a=i*2.4,q=Math.sqrt(rng.random()),d=q*r*1.12,h=.46*Math.max(0,1-(q*1.1)**2);
        k.box(rng.range(.035,.13),rng.range(.03,.055),rng.range(.03,.06),shade(soot,rng.range(.7,1.9)),[u+d*Math.cos(a),y+h+.012,v+d*.78*Math.sin(a)],[rng.range(-.6,.6),a*3,rng.range(-.6,.6)])}});
    k.basket(.24,.26,rush,[u+1.25,ground(u+1.25,v+.35),v+.35],{fill:soot,lump:.045});
    k.rod([u+.95,y+.03,v-.55],[u-.2,y+1.38,v-1.06],.017,oak,7);k.box(.34,.05,.05,oak,[u+.95,y+.04,v-.55],[0,.4,0]);}
  // Slag and broken furnace lining, thrown by the wall.
  {const [u,v,r]=mintGoods.slag,y=ground(u,v);
    k.as('ash',()=>{for(let i=0;i<120;i++){const a=i*2.4,q=Math.sqrt(rng.random()),d=q*r,h=.26*(1-q*q),s=rng.range(.028,.085);
      k.ball(s,i%6===0?[.16,.075,.042]:shade(slag,rng.range(.45,1.15)),[u+d*Math.cos(a),y+h+s*.35,v+d*.8*Math.sin(a)],[1.5,rng.range(.35,.8),.9],[i,i*2,i],0)}});}
  // A stone tub for quenching, and a block for cutting blanks from rods.
  {const [u,v]=mintGoods.basin,y=ground(u,v),W=1.06,D=.68,H=.46;
    for(const s of [-1,1]){k.box(W,H,.10,poros,[u,y+H/2-.03,v+s*(D/2-.05)]);k.box(.10,H,D-.2,poros,[u+s*(W/2-.05),y+H/2-.03,v])}
    k.as('water',()=>k.box(W-.18,.02,D-.18,water,[u,y+H-.13,v]));}
  {const [u,v]=mintGoods.stump,y=ground(u,v);
    k.turn([[0,-.05],[.25,-.05],[.235,.2],[.225,.61],[.21,.63],[0,.63]],oak,[u,y,v],[],18);
    k.box(.15,.05,.12,[.055,.05,.047],[u-.04,y+.655,v]);
    k.as('bronze',()=>{
      for(let i=0;i<4;i++)k.rod([u-.42+.05*i,y+.02,v+.33+.045*i],[u+.35+.03*i,y+.024,v+.47+.03*i],.012,bronze,8);
      for(let i=0;i<9;i++)k.turn([[0,0],[.0105,0],[.0105,.004],[0,.004]],bronze,[u+.06+.05*Math.cos(i*2.4)*Math.sqrt(i/9),y+.631+.0005*i,v+.05+.06*Math.sin(i*2.4)*Math.sqrt(i/9)],[],10)});
    k.rod([u+.07,y+.66,v-.10],[u+.33,y+.70,v-.17],.013,oak,7);k.box(.05,.045,.10,[.055,.05,.047],[u+.06,y+.66,v-.10],[0,-.27,0]);}
  return nearOnly(finish(k.done(),'Agora:mint-forecourt',true),130);
}

// The level ground before South Stoa I.
export function stoaForecourt(ground,edge){
  const rng=new RNG('stoa/forecourt'),k=kit('stoa forecourt'),linen=[.50,.43,.31];
  // Rain from the eaves falls in a channel of cut stones, let in flush.
  for(let u=-39.4;u<39.6;){
    const len=Math.min(39.7-u,rng.range(1.05,1.5)),mid=u+len/2,v=8.12,y=ground(mid,v);u+=len;
    const c=shade(poros,rng.range(.84,1.04)),w=len-.012;
    // Slabs bridge it on the lines where people cross.
    if([-12,9.3].some(q=>Math.abs(mid-q)<2.2)){k.box(w,.12,.50,shade(c,1.05),[mid,y-.034,v]);continue}
    for(const s of [-1,1])k.box(w,.12,.13,c,[mid,y-.036,v+s*.185]);
    k.box(w,.05,.26,shade(c,.52),[mid,y-.085,v]);
  }
  for(const u of outlets){
    for(let v=8.6;v<edge-.4;v+=.62)k.box(.46,.10,.60,shade(poros,rng.range(.86,1.02)),[u+rng.range(-.01,.01),ground(u,v)-.035,v],[0,rng.range(-.02,.02),0]);
    // The mouth: a trough of stone that throws the water clear of the course.
    const y=ground(u,edge-.4)-.34;
    k.box(.30,.07,1.05,poros,[u,y,edge+.22]);for(const s of [-1,1])k.box(.07,.13,1.05,poros,[u+s*.115,y+.07,edge+.22]);
  }
  for(const {u,v} of terraceSeats){const y=ground(u,v);
    k.box(1.9,.13,.44,[.60,.57,.50],[u,y+.395,v]);
    for(const s of [-1,1]){k.box(.24,.34,.36,[.60,.57,.50],[u+s*.68,y+.165,v]);k.box(.30,.05,.40,[.60,.57,.50],[u+s*.68,y+.02,v])}}
  for(const {u,v} of terraceBoards){const y=ground(u,v);
    for(const s of [-1,1])k.box(.075,2.0,.075,oak,[u+s*.96,y+.95,v]);
    for(const h of [.86,1.84])k.box(1.92,.055,.05,oak,[u,y+h,v]);
    k.box(2.1,.035,.24,oak,[u,y+1.96,v+.02],[.22,0,0])}
  for(const [n,{u,v,kind}] of terraceBooths.entries()){
    const y=ground(u,v),dye=n?[.40,.13,.075]:linen;
    const tops=[-1.5,1.5].flatMap(a=>[-1.1,1.1].map(b=>[u+a,v+b,2.28-(b>0?.34:0)+rng.range(-.03,.03)]));
    for(const [a,b,h] of tops)k.rod([a+rng.range(-.03,.03),y-.1,b],[a,y+h,b],.042,oak,8,.033);
    // The awning hangs between its corners, in seven widths laid edge to edge.
    k.as('cloth',()=>{const sag=(p,q)=>.20*(1-p*p)*(1-q*q*.6),N=7,H=3;
      for(let i=0;i<N;i++)for(let j=0;j<H;j++){
        const f=(a,b)=>[u+a*1.62,y+2.13-.17*b-sag(a,b),v+b*1.24],a0=-1+2*i/N,a1=a0+2/N,b0=-1+2*j/H,b1=b0+2/H;
        const p=f((a0+a1)/2,b0),q=f((a0+a1)/2,b1),l=f(a0,(b0+b1)/2),r=f(a1,(b0+b1)/2);
        k.box(Math.hypot(r[0]-l[0],r[1]-l[1])+.012,.012,Math.hypot(q[2]-p[2],q[1]-p[1])+.012,shade(dye,i%2?1:.86),
          [(l[0]+r[0])/2,(l[1]+r[1]+p[1]+q[1])/4,(p[2]+q[2])/2],[Math.atan2(p[1]-q[1],q[2]-p[2]),0,Math.atan2(r[1]-l[1],r[0]-l[0])]);
      }
      for(const [a,b,h] of tops)k.cord([[a,y+h-.05,b],[a+Math.sign(a-u)*.35,y+h*.5,b+Math.sign(b-v)*.35],[a+Math.sign(a-u)*.62,y+.02,b+Math.sign(b-v)*.62]],.009,[.42,.34,.22],6,4)});
    // A board on trestles, and a wicker screen to the sun.
    const w=v+.45;
    for(const s of [-1,1]){for(const t of [-1,1])k.rod([u+s*.78,y,w+t*.30],[u+s*.78,y+.72,w+t*.06],.024,oak,6);k.box(.06,.06,.42,oak,[u+s*.78,y+.71,w])}
    for(const t of [-1,0,1])k.box(2.1,.035,.225,shade([.27,.175,.078],rng.range(.8,1.1)),[u,y+.755,w+t*.232]);
    for(let i=0;i<11;i++)k.rod([u-1.35+i*.27,y,v-1.13],[u-1.35+i*.27+rng.range(-.02,.02),y+1.35,v-1.13],.013,rush,5);
    for(let j=0;j<9;j++)k.box(2.9,.10,.03,shade(rush,rng.range(.75,1.1)),[u,y+.17+j*.14,v-1.13+.022*(j%2?1:-1)]);
    if(kind==='greens'){
      for(const [a,fill,l] of [[-.66,[.13,.17,.05],.062],[-.1,[.11,.05,.10],.026],[.5,[.33,.24,.06],.04]])k.basket(.20,.15,rush,[u+a,y+.775,w],{fill,lump:l});
      for(const [a,b] of [[-1.1,-.55],[1.05,-.6]])k.basket(.25,.30,rush,[u+a,y,v+b],{fill:a<0?[.13,.17,.05]:[.30,.23,.11],lump:.05});
    }else for(const [a,b,h,s] of [[-.7,0,.775,.8],[-.28,.05,.775,.62],[.14,-.04,.775,.72],[.62,.04,.775,.55],[-1.05,-.6,0,1.5],[1.05,-.55,0,1.7],[.75,-.8,0,1.2]])
      k.turn([[0,0],[.075,0],[.13,.10],[.145,.19],[.10,.28],[.062,.31],[.066,.36],[.082,.375],[.066,.375],[.05,.33],[0,.30]].map(q=>q.map(t=>t*s)),shade(clay,.8+.5*rng.random()),[u+a,y+h,b?(h?w:v)+b:w],[],14);
  }
  // What a morning's trade leaves: leaves, straw, husks, and a few sherds.
  for(let i=0;i<150;i++){
    const at=terraceBooths[i%2],a=i*2.4,d=.5+2.9*Math.sqrt(rng.random()),u=at.u+d*Math.cos(a),v=Math.min(edge-.4,at.v+1.0+d*.55*Math.sin(a)),y=ground(u,v)+.008;
    if(i%7===3)k.box(rng.range(.03,.08),.009,rng.range(.03,.06),clay,[u,y,v],[rng.range(-.2,.2),a,rng.range(-.2,.2)]);
    else if(i%5<2)k.as('leaf',()=>k.ball(rng.range(.03,.06),[.14,.17,.06],[u,y,v],[1.5,.12,.9],[rng.range(-.2,.2),a,0],1));
    else k.box(rng.range(.10,.24),.005,.006,[.40,.30,.13],[u,y,v],[0,a,0]);
  }
  const mesh=finish(k.done(),'Agora:stoa-forecourt',true);
  return nearOnly(mesh,150);
}
export const stoaBoards=(ground,material)=>{const g=new Group();g.name='Agora:terrace-notices';
  terraceBoards.forEach(({u,v},n)=>{for(let i=0;i<3;i++){const m=new Mesh(noticeUV(new BoxGeometry(.016,.88,.58),(3*n+i+4)%10),material);
    m.name='Agora:terrace-notice';m.rotation.y=-Math.PI/2;m.position.set(u-.61+.61*i,ground(u,v)+1.35,v);m.receiveShadow=true;g.add(m)}});return g};
export const stoaWet=(ground,edge)=>stains('stoa-outlet-stains',outlets.map(u=>[u,edge+1.7,.62,1.7,.7,mud]),ground);

// Ground darkened by spilt water or by soot: a thin sheet laid on the soil
// whose edge fades out, wetter in the hollows.
export function stains(name,spots,ground,{rough=.8,step=.32}={}){
  const pos=[],col=[],idx=[],hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s)};
  const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
    return (hash(i,j)*(1-a)+hash(i+1,j)*a)*(1-b)+(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a)*b};
  for(const [u,v,ru,rv,strength,[r,g,b]] of spots){
    const nu=Math.ceil(2*ru/step),nv=Math.ceil(2*rv/step),first=pos.length/3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const p=2*i/nu-1,q=2*j/nv-1,x=u+p*ru,z=v+q*rv,d=Math.hypot(p,q)+.55*(noise(x*1.7,z*1.7)-.5)+.25*(noise(x*4.1,z*4.1)-.5);
      const t=Math.min(1,Math.max(0,(1-Math.max(d,Math.hypot(p,q)))/.55));
      pos.push(x,ground(x,z)+.006,z);col.push(r,g,b,strength*t*t*(3-2*t));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=first+j*(nu+1)+i,c=a+nu+1;idx.push(a,c,a+1,a+1,c,c+1)}
  }
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),4));g.setIndex(idx);g.computeVertexNormals();
  const m=new MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:rough,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
  m.name=name;m.userData.keepShader=true;
  const mesh=new Mesh(g,m);mesh.name='Agora:'+name;mesh.receiveShadow=true;mesh.renderOrder=2;
  Object.assign(mesh.userData,{noMerge:true,walkable:false,castShadow:false});return mesh;
}
const mud=[.045,.030,.018],black=[.022,.018,.015];
export const fountainWet=ground=>stains('fountain-wet-ground',[
  // Jars slop over on the way out: a damp trail down the path.
  [-.6,9.6,.8,1.5,.55,mud],[-.9,12.1,.55,1.2,.42,mud],[-.5,14.9,.42,1.0,.3,mud],
  [0,5.0,8.6,1.7,.80,mud],[-3.0,6.3,1.5,3.0,.84,mud],[2.6,6.6,2.3,1.9,.74,mud],[7.4,7.2,1.9,2.6,.7,mud],
],ground);
export const mintSoot=ground=>stains('mint-soot',[
  [-6.2,8.7,2.1,1.6,.74,black],[6.1,8.9,1.7,1.4,.52,black],[-2.9,8.7,2.4,1.1,.34,black],[4.5,8.6,1.2,.9,.55,mud],
],ground,{rough:.95});

function merge(list){
  const names=['position','normal','color','uv','surf'],g=new BufferGeometry();
  for(const n of names){const size=list[0].attributes[n].itemSize,a=new Float32Array(list.reduce((s,o)=>s+o.attributes[n].count*size,0));let at=0;
    for(const o of list){a.set(o.attributes[n].array,at);at+=o.attributes[n].count*size}g.setAttribute(n,new BufferAttribute(a,size))}
  for(const o of list)o.dispose();return g;
}
