// Cult images and statues for the shrines, from scans of ancient sculpture
// (casts in the SMK, Copenhagen, public domain; see ATTRIBUTIONS.md).
// Greek marble was painted: warm skin, dark hair, coloured cloth and borders.
// The types stand in for images nobody has seen. Which one stood in which
// shrine is conjecture. Their colours are too.
import {delivered} from '../core/in-steps.js';
import {at as addressOf} from '../core/address.js';
import {BufferAttribute,BufferGeometry,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MADE,kit} from './sanctuary-surface.js';

const base='/external_assets/scans/',stone=[.62,.585,.52],skin=[.66,.49,.36],hair=[.16,.070,.028],red=[.36,.075,.045],blue=[.055,.11,.21],saffron=[.58,.39,.13],white=[.64,.61,.54],
  green=[.13,.23,.13],gold=[.55,.36,.09],bronze=[.30,.19,.07],plum=[.26,.075,.12];
// Colour by place on the figure: y and x, z are shares of its height.
const woman=(cloth,over,trim,crown=gold)=>(x,y,z,ny)=>{
  if(y<.036)return [stone,MADE.marble];
  if(y>.925)return [Math.abs(y-.952)<.012?trim:crown,crown===gold?MADE.gold:MADE.coat];
  if(y>.80&&(z<.028||Math.abs(x)>.047&&z<.075||y>.905))return [hair,MADE.hair];
  if(y>.775||Math.abs(x)>.125&&y<.74&&y>.40)return [skin,MADE.marble];
  if(y<.075&&y>.052||y<.045&&y>.038)return [trim,MADE.coat];
  if(y<.60&&y>.52&&ny<-.25)return [trim,MADE.coat];
  return [y>.545?over:cloth,MADE.coat];
};
const kore=(cloth,over,trim)=>(x,y,z)=>{
  if(y<.075)return [stone,MADE.marble];
  if(y>.86)return z<.01||y>.955?[hair,MADE.hair]:[skin,MADE.marble];
  if(y<.13&&y>.10)return [trim,MADE.coat];
  return [y>.52?over:cloth,MADE.coat];
};
const man=(cloth,trim)=>(x,y,z)=>{
  if(y<.03)return [stone,MADE.marble];
  if(y>.87)return y>.955||z<0||y<.905&&z>.03?[hair,MADE.hair]:[skin,MADE.marble];
  if(y>.80&&x<-.0)return [skin,MADE.marble];
  if(y<.15)return [skin,MADE.marble];
  return [Math.abs(y-.165)<.008?trim:cloth,MADE.coat];
};
// A goddess on a throne: the maiden of the porch, bent at hip and knee, so that
// the folds of her peplos lie over the lap and fall from the knees as carved.
// Shares of her standing height: where hip and knee are, how long each bend is.
const hip=.485,knee=.262,atHip=.13,atKnee=.10,lap=1.50;
const bent=(()=>{
  const n=240,at=[[hip+atHip/2,0,0]],ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};let y=at[0][0],z=0;
  for(let i=1;i<=n;i++){const s=(hip+atHip/2)*i/n,h=hip+atHip/2-s,a=lap*ease(s/atHip)*(1-1.03*ease((knee+atKnee/2-h)/atKnee));y-=(hip+atHip/2)/n*Math.cos(a);z+=(hip+atHip/2)/n*Math.sin(a);at.push([y,z,a])}
  return at;
})();
/** The place and lean of a point that stands `t` high and `d` before the middle of the body. */
export function sitDown(t,d){
  const top=hip+atHip/2;if(t>=top)return [t,d,0];
  const i=Math.min(bent.length-1,Math.max(0,(top-t)/top*(bent.length-1))),j=Math.min(bent.length-2,Math.floor(i)),f=i-j,[y,z,a]=bent[j].map((v,k)=>v+(bent[j+1][k]-v)*f);
  return [y+d*Math.sin(a),z+d*Math.cos(a),a];
}
const stool=sitDown(0,0)[0]-.030,seatedHeight=1-stool;
// The throne is built round her, with a stool under her feet. Demeter holds ears of
// corn, as on the vases.
function throned(cloth,over,trim,gift){return {file:'caryatid.glb',sits:true,
  // At the hem only a darker edge, and bare toes: a bright border would be torn along the coarse folds.
  paint:(x,y,z,n)=>y>.036&&y<.056&&z>.045?[skin,MADE.marble]:woman(cloth,over,y>.5?trim:cloth.map(v=>v*.62))(x,y,z,n),
  body(k,h){const f=h/seatedHeight,wood=[.21,.115,.055],pale=[.40,.27,.12],w=.41*f,seat=.215*f,back=-.135*f,front=.165*f,mid=(back+front)/2;
    k.box(w,.036*f,front-back,wood,[0,seat-.018*f,mid]);k.box(w-.05*f,.026*f,front-back-.04*f,red,[0,seat+.012*f,mid],[],.01*f);
    for(const e of [-1,1]){
      k.turn([[.026*f,0],[.019*f,.03*f],[.024*f,.10*f],[.015*f,.13*f],[.023*f,seat-.02*f],[.023*f,seat],[.016*f,.25*f],[.020*f,.275*f],[0,.28*f]],wood,[e*w/2,0,front],[],10);
      k.box(.036*f,.70*f,.036*f,wood,[e*w/2,.35*f,back]);k.ball(.024*f,gold,[e*w/2,.722*f,back],[1,1.15,1],[],2);
      k.box(.042*f,.020*f,front-back+.03*f,pale,[e*w/2,.288*f,mid+.01*f]);k.ball(.022*f,gold,[e*w/2,.288*f,front+.03*f],[1,1,.6],[],1);
      k.box(.014*f,.040*f,front-back,blue,[e*w/2,seat-.055*f,mid]);for(let i=0;i<5;i++)k.ball(.008*f,gold,[e*(w/2+.007*f),seat-.055*f,mid+(i-2)*.05*f],[.4,1,1],[],1);
    }
    k.box(w,.030*f,.024*f,pale,[0,.675*f,back]);k.box(w-.03*f,.26*f,.012*f,wood,[0,.53*f,back]);k.box(w-.03*f,.020*f,.022*f,gold,[0,.395*f,back]);
    // The stool under her feet.
    k.box(.40*f,.030*f,.24*f,wood,[0,.015*f,.262*f]);
    if(gift==='corn')k.as('gold',()=>{for(let i=0;i<7;i++){const a=(i-3)*.12-.10,x=-.150*f,y=.300*f,l=.17*f,o=(.095+.012*(i%3))*f;k.rod([x,y-.03*f,.085*f],[x+Math.sin(a)*l,y+Math.cos(a)*l,o],.0024*f,gold,4);k.ball(.0085*f,gold,[x+Math.sin(a)*(l+.02*f),y+Math.cos(a)*(l+.02*f),o],[.8,2.8,.8],[0,0,-a],1)}});
  }}}
export const statues={
  // Demeter, and Kore beside her: a tall crown, a heavy peplos.
  demeter:{file:'caryatid.glb',h:1.9,paint:woman(plum,saffron,gold)},
  persephone:{file:'caryatid.glb',h:1.62,paint:woman(white,white,red,red)},
  // Apollo the singer wears a long robe too, here with a crown of laurel.
  apollo:{file:'caryatid.glb',h:1.75,paint:woman(white,saffron,plum,[.09,.17,.05])},
  robed:{file:'caryatid.glb',h:1.45,paint:woman(plum,plum,gold,plum)},
  bendis:{file:'caryatid.glb',h:1.55,paint:woman(red,saffron,blue,saffron)},
  aphrodite:{file:'caryatid.glb',h:1.5,paint:woman(white,blue,gold)},
  mother:{...throned(green,saffron,red),h:1.72},
  // A second type of goddess, on a throne. Demeter sat so on the vases and
  // reliefs, with her daughter standing by; Hestia too (Paus. 1.18.3 only says
  // that her image stood in the Prytaneion). Figure and throne: see above.
  demeterSeated:{...throned(plum,saffron,gold,'corn'),h:1.62},
  hestia:{...throned(white,red,plum),h:1.3},
  // A third: the belted peplos of the Lemnian Athena, without her arms.
  artemis:{file:'athena_lemnia.glb',h:1.42,paint:(x,y,z)=>y<.03?[stone,MADE.marble]:y>.955||y>.875&&z<.012?[hair,MADE.hair]:y>.86||x>.165&&y>.77?[skin,MADE.marble]:[y<.09?red:saffron,MADE.coat]},
  athena:{file:'athena_armed.glb',h:1.55,paint:(x,y,z)=>y<.03?[stone,MADE.marble]:y>.845?[bronze,MADE.bronze]:y>.775?[skin,MADE.marble]:x>.10&&y>.33?[bronze,MADE.bronze]:Math.abs(y-.065)<.012?[red,MADE.coat]:[y>.5?saffron:white,MADE.coat]},
  kore:{file:'kore_acropolis.glb',h:1.2,paint:kore(white,blue,red)},
  koreRed:{file:'kore_acropolis.glb',h:1.0,paint:kore(white,red,blue)},
  hero:{file:'sophocles_theatre.glb',h:1.75,paint:man(white,red)},
  heroBronze:{file:'sophocles_theatre.glb',h:1.8,paint:()=>[bronze,MADE.bronze]},
  lykos:{file:'sophocles_theatre.glb',h:.95,paint:man(red,gold)},
  // One of the three herms for Eion: a bearded head on a squared shaft that
  // bears the verses (Aeschin. 3.183-185).
  herm:{file:'sophocles_theatre.glb',h:.44,from:.845,at:1.36,paint:(x,y,z)=>[stone,MADE.marble],body(k){
    k.box(.40,1.36,.33,stone,[0,.68,0]);k.box(.43,.08,.36,stone,[0,.04,0]);k.box(.74,.13,.13,stone,[0,1.20,0]);k.box(.40,.10,.31,stone,[0,1.40,0]);
    for(let i=0;i<8;i++)for(let j=0;j<6;j++)if((i*5+j*3)%7)k.box(.036,.014,.002,red,[-.14+.056*j,1.02-.055*i,.166]);
    for(let i=0;i<14;i++){const a=i/14*2*Math.PI;k.ball(.024,[.085,.15,.05],[.21*Math.sin(a),1.30+.035*Math.cos(a),.20-.05*Math.cos(a)],[1.5,.6,.8],[0,0,a],0)}
  }},
};
const loaded=new Map();
const load=file=>{if(!loaded.has(file))loaded.set(file,new GLTFLoader().loadAsync(addressOf(base+file)));return delivered(loaded.get(file))};
export async function statueGeometry(name){
  const s=statues[name],{scene}=await load(s.file),P=[],N=[],C=[],S=[],U=[],v=new Vector3(),n=new Vector3();let lo=1e9,hi=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=g.attributes.position,q=g.attributes.normal,ao=g.attributes.color;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(q,i).transformDirection(o.matrixWorld);
      P.push(v.x,v.y,v.z);N.push(n.x,n.y,n.z);C.push(ao?ao.getX(i):1);
      lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);z0=Math.min(z0,v.z);z1=Math.max(z1,v.z)}
  });
  // Only the head, for a herm.
  if(s.from){const cut=lo+s.from*(hi-lo),keep=[];for(let i=0;i<P.length;i+=9)if(Math.min(P[i+1],P[i+4],P[i+7])>cut)keep.push(i);
    for(const a of [P,N])a.splice(0,a.length,...keep.flatMap(i=>a.slice(i,i+9)));C.splice(0,C.length,...keep.flatMap(i=>C.slice(i/3,i/3+3)));
    lo=cut;x0=z0=1e9;x1=z1=-1e9;for(let i=0;i<P.length;i+=3){x0=Math.min(x0,P[i]);x1=Math.max(x1,P[i]);z0=Math.min(z0,P[i+2]);z1=Math.max(z1,P[i+2])}}
  // The capital a maiden of the porch carries becomes a tall crown.
  if(s.file==='caryatid.glb')for(let i=0;i<P.length;i+=3){const t=(P[i+1]-lo)/(hi-lo);if(t>.925){const q=1-.40*Math.min(1,(t-.925)/.03);P[i]=(x0+x1)/2+(P[i]-(x0+x1)/2)*q;P[i+2]=(z0+z1)/2+(P[i+2]-(z0+z1)/2)*q}}
  const f=(s.sits?s.h/seatedHeight:s.h)/(hi-lo),tall=f*(hi-lo),cx=(x0+x1)/2,cz=(z0+z1)/2,colours=[];
  for(let i=0;i<P.length;i+=3){P[i]=(P[i]-cx)*f;P[i+1]=(P[i+1]-lo)*f;P[i+2]=(P[i+2]-cz)*f}
  const stand=s.sits?P.slice():P;
  if(s.sits)for(let i=0;i<P.length;i+=3){
    const [y,z,a]=sitDown(P[i+1]/tall,P[i+2]/tall),p=N[i+1],q=N[i+2],c=Math.cos(a),e=Math.sin(a);
    P[i+1]=(y-stool)*tall;P[i+2]=z*tall;N[i+1]=p*c+q*e;N[i+2]=q*c-p*e;
  }
  for(let i=0;i<P.length;i+=9){
    // One colour to a face, so that borders are painted lines.
    const m=k=>(stand[i+k]+stand[i+3+k]+stand[i+6+k])/3/tall,[c,kind]=s.paint(m(0),m(1),m(2),(N[i+1]+N[i+4]+N[i+7])/3),side=Math.abs(N[i])>Math.abs(N[i+2]);
    for(let j=0;j<3;j++){const a=.42+.66*C[i/3+j];colours.push(...c.map(t=>t*Math.min(1.06,a)));S.push(kind,.31);U.push(P[i+3*j+(side?2:0)],P[i+3*j+1])}
  }
  let g=new BufferGeometry();for(const [k,a,w] of [['position',P,3],['normal',N,3],['color',colours,3],['uv',U,2],['surf',S,2]])g.setAttribute(k,new BufferAttribute(new Float32Array(a),w));
  if(s.body){const k=kit('statue/'+name);s.body(k,s.h);const b=k.done();g.translate(0,s.at??0,0);g=mergeGeometries([g,b])}
  g.computeBoundingSphere();return g;
}
// The model once its scan has arrived, or null while it is on the way.
const made=new Map();
export function statueModel(name){
  if(!made.has(name)){made.set(name,null);statueGeometry(name).then(g=>made.set(name,g)).catch(e=>console.warn('statue',name,e.message))}
  return made.get(name);
}
