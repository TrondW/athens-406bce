// What the festival carried into the theatre and what the old temple held.
// Theatre-local metres, like dionysos-skene.js; temple-local for the room.
// Painted scenery: Arist. Poet. 1449a18 (Sophokles) and Vitr. 7 pref. 11
// (Agatharchos). The subjects follow plays staged before 406: the lonely cave
// of Philoktetes (409), the tents of Aias, a palace front, a grove. No panel
// survives, so size, place and drawing are conjectural.
// Masks cover the whole head and are carried by the hair or hung on the wall,
// as on the Pronomos vase, about 400 BCE. The rolling platform is inferred
// from Ar. Ach. 408-409. The altar in the dancing ground is conjectural.
// The image from Eleutherai was wooden: Paus. 1.2.5, 1.20.3, 1.38.8. Nobody
// describes it. This figure, a bearded head with ivy over dress and starred cloak,
// borrows from the Lenaia vases of the fifth century and is conjectural.
import {BufferGeometry,CircleGeometry,Float32BufferAttribute,Mesh,Shape,ShapeGeometry,TorusGeometry} from 'three';
import {kit,kitMaterial} from '../world/sanctuary-surface.js';
import {placeStatue} from '../sculpt/gallery.js';

const wood=[.20,.125,.066],pale=[.37,.265,.155],white=[.64,.61,.54],red=[.33,.065,.038],blue=[.055,.12,.27],ochre=[.47,.29,.075],
  soot=[.024,.021,.019],bronze=[.30,.19,.07],linen=[.56,.50,.38],leaf=[.085,.15,.05],poros=[.52,.44,.31],lime=[.40,.385,.35],plum=[.17,.035,.075],
  brown=[.36,.165,.075],sky=[.36,.45,.50],stone=[.45,.38,.28],dark=[.075,.06,.055],sea=[.10,.23,.29],straw=[.46,.36,.17];
const tau=2*Math.PI;

export const stageStore=Object.freeze({
  shelf:{x:6.5,z:23.12,w:6.6,d:.52},rail:{x:-5.1,z:22.96,w:3.2,d:.6},chest:{x:-8.6,z:22.95,w:1.5,d:.72},
  platform:{x:-4.35,z:20.75,w:2.3,d:1.7},flats:{x:8.9,z:20.15,w:2.3,d:.75},altar:{x:0,z:3.4,w:1.32,d:.98},
});

// The opening of an eye, w and h to either side, flatter below than above.
function almond(w,h){
  const q=new Shape(),n=7;for(let i=0;i<=n;i++){const u=i/n*2-1;q[i?'lineTo':'moveTo'](u*w,h*(1-Math.abs(u)**2.2))}
  for(let i=n-1;i>0;i--){const u=i/n*2-1;q.lineTo(u*w,-.62*h*(1-Math.abs(u)**2.2))}
  return new ShapeGeometry(q);
}
// A mask for the whole head: linen stiffened with glue, hair and beard.
export function mask(k,[x,y,z],turn=0,{who='man',s=1,tip=0}={}){
  const c=Math.cos(turn),n=Math.sin(turn),face=who==='woman'||who==='girl'?[.66,.60,.50]:who==='old'?[.45,.25,.13]:brown,
    hair=who==='old'?[.52,.49,.43]:who==='girl'?[.25,.12,.045]:[.05,.03,.02];
  const put=(u,v,w)=>[x+s*(u*c+w*n),y+s*(v-w*tip),z+s*(w*c-u*n)],rot=[tip,turn,0];
  k.as('coat',()=>{
    k.ball(.118*s,face,put(0,0,0),[.92,1.24,.94],rot,2);
    k.box(.022*s,.072*s,.05*s,face,put(0,.005,.112),[tip-.16,turn,0]);
    for(const e of [-1,1]){
      // Almond openings under a painted lid, as on the vases: a round open eye reads as a toy.
      const tilt=[tip,turn+e*.30,e*(who==='old'?.16:-.07)];
      k.add(almond(.0305*s,.0165*s),soot,put(e*.0445,.0335,.1100),tilt,1,.02);
      k.add(almond(.0262*s,.0120*s),white,put(e*.0445,.0325,.1112),tilt,1,.02);
      k.add(new CircleGeometry(.0098*s,12),soot,put(e*.0435,.0350,.1122),tilt,[1,.92,1],.02);
      k.box(.054*s,.009*s,.012*s,hair,put(e*.045,.067+(who==='woman'?.006:0),.107),[tip,turn+e*.3,e*(who==='woman'?.34:-.16)]);
    }
    k.add(new CircleGeometry(.030*s,16),soot,put(0,-.066,.108),[tip+.2,turn,0],[1,.74,1],.02);
    k.add(new TorusGeometry(.030*s,.0065*s,4,10),red,put(0,-.066,.109),[tip+.2,turn,0],[1,.78,1],.02);
  });
  k.as('hair',()=>{
    for(let i=0;i<15;i++){const a=(i/14-.5)*Math.PI*1.12;k.ball(.026*s,hair,put(.112*Math.sin(a),.082+.052*Math.cos(a),.056+.034*Math.cos(a)),[1,1,1],rot,0)}
    k.ball(.120*s,hair,put(0,.030,-.026),[.98,1.20,.94],rot,1);
    if(who==='man'||who==='old')for(let i=0;i<17;i++){const a=(i/16-.5)*2.5,low=i%2;k.ball(.028*s,hair,put(.094*Math.sin(a),-.082-.052*Math.cos(a)-.024*low,.030+.072*Math.cos(a)),[.8,1.4,.8],rot,0)}
    else for(const e of [-1,1])for(let i=0;i<5;i++)k.ball(.022*s,hair,put(e*(.106-.004*i),-.01-.040*i,.018),[.9,1.35,.9],rot,0);
    if(who==='woman')k.cord([put(-.108,.075,.045),put(-.05,.118,.088),put(.05,.118,.088),put(.108,.075,.045)],.010*s,red,10,5);
  });
}

// Scenery on boards: flat colour and a shaded edge, drawn as if in depth.
function picture(k,x,y,z,w,h,subject,facing=1){
  k.box(w+.13,h+.13,.045,wood,[x,y,z]);
  for(const s of [-1,1])k.box(.075,.36,.03,wood,[x+s*w*.36,y-h/2-.19,z]);
  let layer=0;const f=z+facing*.025;
  const poly=(c,...p)=>{
    const q=new Shape();p.forEach(([u,v],i)=>q[i?'lineTo':'moveTo'](x+facing*(u-.5)*w,y+(v-.5)*h));
    k.as('coat',()=>k.add(new ShapeGeometry(q),c,[0,0,f+facing*.0011*++layer],[],1,.03));
  };
  const rect=(c,a,b,u,v)=>poly(c,[a,b],[u,b],[u,v],[a,v]);
  const mound=(c,a,b,u,v,n=11,rough=.03)=>{const p=[[a,b]];for(let i=0;i<=n;i++){const t=i/n;p.push([a+(u-a)*t,b+(v-b)*Math.sin(Math.PI*t)**.62+rough*Math.sin(i*4.7)*Math.sin(Math.PI*t)])}p.push([u,b]);poly(c,...p)};
  rect(sky,0,0,1,1);rect([.45,.52,.52],0,.0,1,.50);rect([.33,.25,.14],0,0,1,.17);
  if(subject==='palace'){
    // Two rows of columns run back to one point, as Demokritos explained it.
    const v0=.46,far=t=>[.5+(t-.5)*.34,0];
    poly([.44,.37,.27],[0,.0],[1,0],[.67,.30],[.33,.30]);
    for(let i=0;i<6;i++){const t=i/6;poly(i%2?[.50,.43,.32]:[.38,.31,.22],[t,0],[t+1/6,0],[far(t+1/6)[0],.30],[far(t)[0],.30])}
    rect(dark,.34,.30,.66,.66);rect(red,.41,.30,.59,.60);rect(soot,.495,.30,.505,.60);
    for(const s of [0,1]){
      const m=q=>s?1-q:q;poly([.29,.045,.03],[m(.05),.02],[m(.33),.30],[m(.33),.66],[m(.05),.86]);
      for(let i=0;i<4;i++){const t=i/3.4,u=.04+.27*t*(1.6-.6*t),b=.02+.26*t*(1.6-.6*t),top=.86-.18*t*(1.6-.6*t),r=.036*(1-.58*t);
        poly(i%2?[.60,.55,.45]:[.64,.60,.51],[m(u-r),b],[m(u+r),b],[m(u+r*.8),top],[m(u-r*.8),top]);
        poly([.36,.31,.25],[m(u+r*.35),b],[m(u+r),b],[m(u+r*.8),top],[m(u+r*.28),top]);
        poly([.64,.60,.51],[m(u-r*1.5),top-.012],[m(u+r*1.5),top-.012],[m(u+r*1.5),top+.02],[m(u-r*1.5),top+.02])}
      poly([.60,.54,.42],[m(0),.88],[m(.34),.665],[m(.34),.71],[m(0),.985]);
      for(let i=0;i<6;i++){const t=i/6,u=.03+.30*t*(1.5-.5*t),q=.922-.215*(u/.34);poly(blue,[m(u),q],[m(u+.022*(1-.6*t)),q-.012],[m(u+.022*(1-.6*t)),q+.028-.015*t],[m(u),q+.038-.014*t])}
    }
    rect([.60,.54,.42],.33,.655,.67,.71);poly([.58,.51,.39],[.32,.71],[.68,.71],[.5,.83]);poly(red,[.375,.722],[.625,.722],[.5,.802]);
    rect([.55,.48,.36],.44,.12,.56,.235);rect([.62,.57,.47],.425,.225,.575,.25);poly(ochre,[.47,.25],[.53,.25],[.5,.33]);
    void v0;
  }else if(subject==='cave'){
    rect(sea,0,.17,1,.44);for(let i=0;i<9;i++)rect([.33,.43,.43],.05+.11*(i%8),.20+.026*i,.12+.11*(i%8),.206+.026*i);
    poly([.20,.115,.055],[.03,.30],[.27,.30],[.33,.40],[.30,.38],[.25,.335],[.06,.335],[.0,.41]);rect(wood,.145,.33,.153,.62);poly(linen,[.07,.58],[.23,.58],[.22,.42],[.08,.42]);
    mound([.36,.29,.21],.34,.10,1.0,.95,13,.035);mound([.46,.38,.27],.40,.10,.80,.80,11,.03);mound([.29,.225,.16],.62,.1,1,.66,9,.03);
    mound([.055,.045,.04],.47,.12,.75,.56,10,.02);mound([.13,.095,.065],.63,.12,.75,.44,7,.02);
    poly([.33,.25,.14],[0,0],[1,0],[1,.13],[.72,.15],[.40,.13],[.2,.17],[0,.15]);
    // The bow of Herakles leans at the cave mouth.
    for(let i=0;i<8;i++){const a=i/8*Math.PI-1.57,b=(i+1)/8*Math.PI-1.57,p=q=>[.44+.045*Math.cos(q),.24+.12*Math.sin(q)];const [u,v]=p(a),[r,s]=p(b);poly(red,[u,v],[r,s],[r+.012,s],[u+.012,v])}
    for(let i=0;i<7;i++)mound([.13,.19,.07],.36+.09*i,.14+(i%3)*.012,.40+.09*i,.22+(i%2)*.03,4,0);
  }else if(subject==='camp'){
    rect(sea,0,.40,1,.52);mound([.42,.44,.36],.45,.50,1.05,.68,9,.01);
    for(let i=0;i<3;i++){const u=.06+.27*i;poly([.16,.085,.04],[u,.42],[u+.18,.42],[u+.25,.55],[u+.215,.50],[u+.03,.475],[u-.03,.58]);rect(wood,u+.09,.47,u+.096,.78)}
    for(const [u,w,c] of [[.03,.34,linen],[.60,.38,[.50,.40,.25]],[.27,.44,white]]){
      poly(c,[u,.10],[u+w,.10],[u+w*.90,.36],[u+w*.5,.56],[u+w*.10,.36]);poly(c.map(v=>v*.62),[u+w*.62,.10],[u+w,.10],[u+w*.90,.36],[u+w*.5,.56]);
      poly(dark,[u+w*.36,.10],[u+w*.60,.10],[u+w*.49,.40]);for(let i=0;i<7;i++)poly(red,[u+w*(.10+.114*i),.355],[u+w*(.214+.114*i),.355],[u+w*(.157+.114*i),.32]);
      rect(wood,u+w*.495,.54,u+w*.505,.64)}
    const ring=(c,r,u,v)=>poly(c,...Array.from({length:20},(_,i)=>[u+r*Math.cos(i*tau/20)*h/w,v+r*Math.sin(i*tau/20)]));
    ring(bronze,.105,.86,.20);ring(red,.082,.86,.20);ring(white,.034,.86,.20);rect(wood,.72,.05,.728,.60);poly([.5,.46,.36],[.712,.60],[.736,.60],[.724,.68]);
  }else{
    mound([.36,.40,.28],-.1,.17,.7,.46,9,.01);mound([.30,.35,.22],.4,.17,1.15,.40,9,.01);
    for(const [u,v,s] of [[.14,.15,1],[.86,.14,1.1],[.33,.20,.72],[.70,.20,.74]]){
      poly([.17,.105,.055],[u-.022*s,v],[u+.022*s,v],[u+.012*s,v+.42*s],[u-.012*s,v+.42*s]);
      for(let i=0;i<9;i++){const a=i*2.4,r=.055*s*Math.sqrt(i),q=.075*s;poly([[.10,.17,.075],[.155,.23,.10],[.075,.13,.06]][i%3],...Array.from({length:9},(_,j)=>[u+r*Math.cos(a)*1.5+q*1.25*Math.cos(j*tau/9),v+.50*s+r*Math.sin(a)*1.1+q*(.8+.2*(j%2))*Math.sin(j*tau/9)]))}}
    rect([.55,.49,.38],.41,.13,.59,.30);rect([.62,.57,.47],.39,.29,.61,.325);rect([.62,.57,.47],.39,.11,.61,.14);poly(red,[.47,.325],[.53,.325],[.515,.41],[.485,.41]);
    for(let i=0;i<6;i++)poly(leaf,[.415+.03*i,.262-.02*Math.sin(i)],[.44+.03*i,.262],[.43+.03*i,.235]);
  }
}

// A garment over a rail: a sheet with folds that deepen towards the hem.
function hung(k,x,y,z,w,drop,colour,trim,seed){
  const nx=26,ny=7,p=[];const at=(i,j)=>{const u=i/nx,v=j/ny,f=.045*(.3+.7*v)*Math.sin(tau*u*(3+seed%3)+seed);return [x+(u-.5)*w*(1-.07*v)+.02*Math.sin(5*u+seed)*v,y-drop*v+.014*Math.cos(tau*u*3+seed)*v,z+.05+f]};
  const put=(c,r)=>{p.length=0;for(const j of r)for(let i=0;i<nx;i++){const a=at(i,j),b=at(i+1,j),d=at(i+1,j+1),e=at(i,j+1);p.push(...a,...e,...d,...a,...d,...b)}const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.computeVertexNormals();k.as('cloth',()=>k.add(g,c,[],[],1,.05))};
  put(colour,[0,1,2,3,4,5]);put(trim,[6]);k.as('cloth',()=>k.box(w*.96,.05,.12,colour,[x,y+.012,z]));
}

export function stageDressing(p){
  const k=kit('theatre-dressing'),{front,rear,floor,opening,bay}=p,at=i=>opening+bay*(i+.5);
  for(const [side,list] of [[-1,['cave','palace','grove']],[1,['palace','camp','cave']]])
    [0,2,3].forEach((b,i)=>picture(k,side*at(b),2.36,front-.17,1.86,2.32,list[i],-1));
  // The store. Shelves on the rear wall with the masks of three choruses.
  const {shelf,rail,chest,platform,flats,altar}=stageStore,f=floor;
  for(const y of [.36,.98,1.56,2.14])k.box(shelf.w,.045,shelf.d,pale,[shelf.x,f+y,shelf.z]);
  for(let i=0;i<5;i++)for(const s of [-1,1])k.box(.075,2.42,.075,wood,[shelf.x+(i/4-.5)*(shelf.w-.08),f+1.21,shelf.z+s*(shelf.d/2-.04)]);
  const cast=['woman','woman','man','old','woman','girl','man','woman','old','man','girl'];
  for(let row=0;row<2;row++)for(let i=0;i<11;i++){const u=shelf.x+(i-5)*.59+(i%2?.02:-.02);if((i+row*3)%7===3&&row)continue;mask(k,[u,f+1.165+.58*row,shelf.z-.03],Math.PI+.16*Math.sin(i*2.3+row),{who:cast[(i+row*4)%11],s:1.02})}
  for(let i=0;i<8;i++){const u=shelf.x+(i-3.5)*.8;
    if(i%3)k.basket(.19,.24,straw,[u,f+.385,shelf.z],{fill:i%2?[.42,.075,.06]:linen,lump:.06});
    else for(const s of [-1,1])k.as('hair',()=>{k.ball(.07,[.26,.11,.05],[u+s*.075,f+.435,shelf.z-.06],[.75,.62,1.75],[],2);k.turn([[.045,0],[.052,.11],[.068,.22],[.06,.22]],[.26,.11,.05],[u+s*.075,f+.43,shelf.z+.03],[],12)})}
  for(let i=0;i<5;i++)k.as('cloth',()=>k.box(.5,.10+.03*(i%2),.36,[plum,linen,blue,ochre,red][i],[shelf.x+(i-2)*1.25,f+2.215,shelf.z],[0,.05*(i-2),0]));
  for(const s of [-1,1]){k.box(.08,2.05,.08,wood,[rail.x+s*rail.w/2,f+1.02,rail.z]);k.box(.09,.08,.6,wood,[rail.x+s*rail.w/2,f+.04,rail.z])}
  k.rod([rail.x-rail.w/2-.1,f+2.02,rail.z],[rail.x+rail.w/2+.1,f+2.02,rail.z],.032,pale,9);
  [[plum,ochre],[ochre,red],[white,plum],[blue,white],[red,ochre]].forEach(([c,t],i)=>hung(k,rail.x+(i-2)*.60,f+2.05,rail.z-.10,.54,1.42+.12*(i%3),c,t,i+1));
  k.box(chest.w,.62,chest.d,pale,[chest.x,f+.35,chest.z]);k.box(chest.w+.06,.07,chest.d+.06,wood,[chest.x,f+.695,chest.z]);for(const s of [-1,1])k.box(.06,.66,chest.d+.03,wood,[chest.x+s*.55,f+.35,chest.z]);
  mask(k,[chest.x-.32,f+.88,chest.z-.05],Math.PI-.5,{who:'old'});mask(k,[chest.x+.26,f+.88,chest.z],Math.PI+.35,{who:'woman'});
  // Wooden swords, spears and a painted shield for messengers and kings.
  for(let i=0;i<5;i++)k.rod([-9.95+.12*i,f,22.6+.1*(i%2)],[-10.3+.07*i,f+2.3,23.36],.015,pale,6);
  k.turn([[0,.10],[.24,.075],[.40,.015],[.45,0],[.45,-.02],[0,-.02]],red,[-9.72,f+.47,23.22],[-Math.PI/2+.22,0,0],32);k.turn([[.18,.0],[.25,0]],white,[-9.72,f+.475,23.12],[-Math.PI/2+.22,0,0],28);
  // The low platform on wheels that shows what happened indoors.
  const q=platform;k.box(q.w,.09,q.d,pale,[q.x,f+.32,q.z]);for(const s of [-1,1]){k.box(q.w,.13,.10,wood,[q.x,f+.24,q.z+s*(q.d/2-.12)]);for(const e of [-1,1])k.turn([[0,-.035],[.15,-.035],[.15,.035],[0,.035]],wood,[q.x+e*.78,f+.15,q.z+s*(q.d/2-.02)],[Math.PI/2,0,0],18)}
  k.cord([[q.x+1.15,f+.28,q.z],[q.x+1.5,f+.05,q.z+.2],[q.x+1.7,f+.02,q.z-.25],[q.x+1.35,f+.02,q.z-.45]],.014,linen,18,5);
  // Panels waiting for the next play lean on the side wall.
  for(let i=0;i<3;i++){k.box(1.9,2.1,.04,wood,[flats.x-.09*i,f+1.03,flats.z+.17*(i-1)],[-.10,0,0]);k.as('coat',()=>k.box(1.78,1.98,.01,[sky,red,ochre][i],[flats.x-.09*i,f+1.03,flats.z+.17*(i-1)-.026],[-.10,0,0]))}
  // On the rear wall masks hang to dry, seen from the court below the terrace.
  k.box(6.9,.07,.05,wood,[6.45,2.62,rear+.145]);
  ['man','girl','old','woman','man','woman','old','girl'].forEach((who,i)=>{const u=3.35+.86*i+(i>0?.35:0);if(u<9.9){k.cord([[u-.07,2.36,rear+.24],[u,2.62,rear+.19],[u+.07,2.36,rear+.24]],.006,linen,8,4);mask(k,[u,2.24,rear+.26],.12*Math.sin(i*3),{who,s:1.12,tip:.08})}});
  // The altar of Dionysos, with room to dance round it.
  const a=altar,o=.225;k.box(a.w,.14,a.d,lime,[a.x,o+.04,a.z]);k.box(a.w-.26,.12,a.d-.26,poros,[a.x,o+.165,a.z]);k.box(a.w-.42,.58,a.d-.40,poros,[a.x,o+.51,a.z]);k.box(a.w-.36,.045,a.d-.34,red,[a.x,o+.77,a.z]);k.box(a.w-.26,.10,a.d-.24,poros,[a.x,o+.845,a.z]);
  for(const s of [-1,1])k.rod([a.x+s*.48,o+.93,a.z-.36],[a.x+s*.48,o+.93,a.z+.36],.05,poros,12);k.box(.78,.02,.56,[.30,.285,.265],[a.x,o+.90,a.z]);
  for(let i=0;i<18;i++)k.ball(.034,soot,[a.x+.28*Math.sin(i*2.4)*Math.sqrt(i/18),o+.92,a.z+.18*Math.cos(i*2.4)*Math.sqrt(i/18)],[1.3,.7,1],[i,i,0],0);
  for(const s of [-1,1])for(let i=0;i<15;i++){const t=i/14;k.as('leaf',()=>k.ball(.034,i%3?leaf:[.13,.19,.07],[a.x+(t-.5)*.86,o+.70-.13*Math.sin(Math.PI*t),a.z+s*(a.d/2-.185)],[1.25,.8,.4],[0,0,i*1.7],0))}
  return piece(k,'theatre:festival-dressing');
}

// The inner room of the old temple, seen from the porch over a low gate.
export function dionysosImage(p){
  const k=kit('dionysos-image'),z=-p.end+1.55,ax=p.ax-p.wall/2,back=-p.end+p.wall/2;
  k.box(2*ax-.02,p.height-.05,.05,[.56,.47,.36],[0,p.height/2,back+.03]);k.box(2*ax-.03,.92,.03,red,[0,.46,back+.07]);k.box(2*ax-.03,.05,.035,blue,[0,.94,back+.07]);
  for(const s of [-1,1]){const l=p.porchZ-p.wall/2-back;k.box(.05,p.height-.05,l,[.56,.47,.36],[s*(ax-.03),p.height/2,back+l/2]);k.box(.03,.92,l,red,[s*(ax-.07),.46,back+l/2])}
  for(let i=0;i<7;i++)k.box(2*ax,.16,.15,wood,[0,p.height-.10,back+.6+i*1.28]);k.box(2*ax,.05,p.porchZ-back,pale,[0,p.height+.01,(p.porchZ+back)/2]);
  k.box(1.5,.24,1.3,lime,[0,.12,z]);k.box(1.16,.46,.98,poros,[0,.47,z]);k.box(1.26,.09,1.08,poros,[0,.745,z]);k.box(1.18,.05,.01,red,[0,.60,z+.495]);
  // The dressed image itself comes from the gallery of statues (pipeline/statues, 'xoanon').
  // Lamps, a table of offerings and the wine jars.
  for(const s of [-1,1]){k.rod([s*1.45,0,z+.7],[s*1.45,1.36,z+.7],.022,bronze,9);for(let i=0;i<3;i++){const a=i*tau/3;k.rod([s*1.45,.16,z+.7],[s*1.45+.2*Math.cos(a),0,z+.7+.2*Math.sin(a)],.014,bronze,6)}k.turn([[0,0],[.10,0],[.13,.03],[.12,.055],[0,.045]],bronze,[s*1.45,1.36,z+.7],[],18);k.ball(.022,[.95,.62,.24],[s*1.45+.10,1.445,z+.7],[.7,1.7,.7],[],1)}
  k.box(1.25,.055,.52,pale,[0,.74,z+1.35]);for(const u of [-.52,.52])for(const v of [-.18,.18])k.box(.07,.72,.07,wood,[u,.36,z+1.35+v]);
  for(let i=0;i<5;i++)k.ball(.05,[.48,.30,.13],[-.42+.13*i,.80,z+1.30+.05*(i%2)],[1,.55,1],[],1);for(let i=0;i<14;i++)k.ball(.026,plum,[.36+.06*Math.sin(i*2.4)*Math.sqrt(i/6),.785+.022*(i%3),z+1.36+.05*Math.cos(i*2.4)*Math.sqrt(i/6)],[1,1,1],[],1);
  // Votive masks on the wall, and the low gate in the doorway.
  for(const s of [-1,1])for(let i=0;i<3;i++)mask(k,[s*(ax-.10),1.75,back+1.1+1.25*i],-s*Math.PI/2,{who:['old','woman','man'][i],s:1.1});
  for(const y of [.18,.98])k.box(1.72,.07,.06,wood,[0,y,p.porchZ]);for(let i=0;i<11;i++)k.box(.045,1.0,.035,pale,[(i-5)*.158,.55,p.porchZ]);
  const room=piece(k,'ArchaicTempleOfDionysus:cult-room');
  placeStatue({parent:room,figure:'xoanon',finish:'dressed',x:0,y:.79,z,scale:1.22,glow:[[-1.35,1.5,z+.7],[1.55,1.5,z+.7]]});
  return room;
}

function piece(k,name){
  const m=new Mesh(k.done(),kitMaterial());m.name=name;m.castShadow=m.receiveShadow=true;m.userData.noMerge=true;m.userData.walkable=false;m.userData.basis='conjectural';return m;
}
