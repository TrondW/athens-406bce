// Altars, walls, boundary stones and gifts of the sanctuaries, courts and
// graves in src/city/lost-sites.js. Measured sizes are cited where they are
// used. Sources and labels: docs/coordination/MISSING-SANCTUARIES-406.md and
// MISSING-SUBURBS-PIRAEUS-406.md. Everything without a citation is conjecture.
// Metres, ground at y = 0, front towards +z. Linear colours.
import {poles as awningPoles,sag} from './awning-shape.js';
import {BufferAttribute,BufferGeometry,CircleGeometry,CylinderGeometry,PlaneGeometry} from 'three';
import {atticStroke} from '../arch/attic-lettering.js';
import {polygonCell,polygonSeeds} from '../arch/polygonal.js';
import {hash3,vnoise3} from '../arch/geom.js';
import {coarse,oinochoe,spun,tripod as bronzeTripod} from '../sculpt/wares.js';

const marble=[.66,.63,.57],island=[.70,.69,.66],poros=[.52,.44,.31],lime=[.40,.385,.35],hard=[.27,.285,.29],rock=[.41,.325,.255],
  reddish=[.40,.265,.20],plaster=[.68,.64,.55],wood=[.20,.125,.066],pale=[.37,.265,.155],bark=[.115,.083,.055],clay=[.46,.20,.093],
  buff=[.52,.36,.20],soot=[.024,.021,.019],ash=[.30,.285,.265],bronze=[.30,.19,.07],earth=[.30,.225,.145],sand=[.46,.37,.25],water=[.05,.075,.07],clear=[.255,.265,.205],
  red=[.33,.065,.038],blue=[.055,.12,.27],ochre=[.47,.29,.075],linen=[.56,.50,.38],wool=[.42,.075,.06],leaf=[.085,.15,.05],gold=[.55,.36,.09],gore=[.13,.016,.010],white=[.64,.61,.54],flesh=[.42,.20,.10];
const tau=2*Math.PI;

// ---- shared parts

// Letters in rows of equal columns, painted red in the cut.
export function write(k,text,[x,y,z],{size=.03,columns=text.length,gap=1.28,row=1.55,colour=red}={}){
  [...text].forEach((c,i)=>{
    const strokes=c!==' '&&atticStroke(c);if(!strokes)return;
    const u=x+((i%columns)-(columns-1)/2)*size*gap,v=y-Math.floor(i/columns)*size*row;
    for(const path of strokes.split(' '))for(let j=2;j<path.length;j+=2){
      const p=[path[j-2],path[j-1],path[j],path[j+1]].map(n=>(Number(n)-5)/8*size),l=Math.hypot(p[2]-p[0],p[3]-p[1]);
      k.add(new PlaneGeometry(l+size*.05,size*.11),colour,[u+(p[0]+p[2])/2,v+(p[1]+p[3])/2,z+.0018],[0,0,Math.atan2(p[3]-p[1],p[2]-p[0])]);
    }
  });
}
// Lines of small text on the part `host`: sales lists, or men's names. No
// historical person is added to a list that is known.
export function lines(k,w,h,[x,y,z],pitch=.021,cols=1,{host,page='laws'}={}){
  if(k.text){
    const cell=pitch*.88,wide=Math.floor((w/cols-.03)/cell)*cell,high=Math.ceil(h/pitch)*pitch;
    for(let c=0;c<cols;c++)k.text(page,{pitch,wide,high,host:host?.userData,first:k.rng.int?.(0,31)??Math.floor(k.rng.random()*32)},()=>
      k.add(new PlaneGeometry(wide,high),host?.userData.colour??marble,[x-w/2+(c+.5)*w/cols,y+pitch/2-high/2,z+.0012]));
    return;
  }
  for(let r=0;r*pitch<h;r++)for(let c=0;c<cols;c++){
    const full=w/cols-.03;let u=x-w/2+c*w/cols+.015;const end=u+full*k.rng.range(.62,1);
    while(u<end){const l=Math.min(end-u,k.rng.range(.03,.075));k.add(new PlaneGeometry(l,.0062),red,[u+l/2,y-r*pitch,z+.0015]);u+=l+.008}
  }
}
// A block with a moulded foot and crown: slices following an S curve.
export function moulded(k,w,d,h,y,c,[x=0,z=0]=[],{foot=.09,crown=.1,out=.055,paint}={}){
  k.box(w,h-foot-crown,d,c,[x,y+foot+(h-foot-crown)/2,z]);
  const wave=t=>t<.18?1:.5+.5*Math.cos(Math.PI*(t-.18)/.82);
  for(const [size,from,up] of [[foot,y,1],[crown,y+h,-1]])for(let i=0;i<7;i++){
    const t=(i+.5)/7,e=2*out*wave(t),v=from+up*size*t;
    k.box(w+e,size/7+.0015,d+e,paint&&i===2?paint:c,[x,v,z]);
  }
}
export function fluted(k,x,z,h,r,c,y=0,n=20){
  const g=new CylinderGeometry(r*.8,r,h,n*4,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getZ(i),l=Math.hypot(u,v);if(l<.01)continue;
    const a=Math.atan2(v,u)*n/tau,t=a-Math.floor(a),s=1-.085*Math.sin(Math.PI*t),e=1+.02*Math.sin(Math.PI*(p.getY(i)/h+.5));
    p.setX(i,u*s*e);p.setZ(i,v*s*e);
  }
  g.computeVertexNormals();k.add(g,c,[x,y+h/2,z],[],1,.03);
}
export function doric(k,x,z,h,r,c,y=0){
  fluted(k,x,z,h-r*1.1,r,c,y);
  k.turn([[r*.8,0],[r*.82,.03],[r*1.25,r*.5],[r*1.28,r*.58],[0,r*.6]],c,[x,y+h-r*1.12,z],[],28);
  k.box(r*2.7,r*.5,r*2.7,c,[x,y+h-r*.27,z]);
}
// Solid prism from an outline in x and y, for polygonal stones.
function prism(outline,front,back){
  const v=[],n=outline.length,cx=outline.reduce((s,p)=>s+p[0],0)/n,cy=outline.reduce((s,p)=>s+p[1],0)/n;
  const inner=outline.map(([x,y])=>{const l=Math.hypot(x-cx,y-cy)||1,e=Math.min(.011,l*.2);return [x-(x-cx)/l*e,y-(y-cy)/l*e]});
  for(const [z,s] of [[front,1],[back,-1]])for(let i=0;i<n;i++){
    const a=i,b=(i+1)%n,[p,q]=s>0?[a,b]:[b,a],z0=z-s*.03;
    v.push(cx,cy,z+s*.006,inner[p][0],inner[p][1],z,inner[q][0],inner[q][1],z);
    v.push(inner[p][0],inner[p][1],z,outline[p][0],outline[p][1],z0,outline[q][0],outline[q][1],z0,inner[p][0],inner[p][1],z,outline[q][0],outline[q][1],z0,inner[q][0],inner[q][1],z);
  }
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();return g;
}
// A precinct wall of close-jointed polygonal stones, both faces dressed,
// under a flat coping. It runs along x and is bedded deep enough for a slope.
// Stones of many sizes, fitted to each other: the joints bend a little, and
// both neighbours follow the same bend. Each face swells out of its joints.
export function polygonalWall(k,L,H,tone=lime,t=.45,at=[0,0]){
  const [x0,z0]=at,step=.44,rise=.31,rows=Math.ceil(H/rise)+1,seeds=polygonSeeds(()=>k.rng.random(),L,rows,step,rise).filter(()=>k.rng.random()>.27),salt=k.rng.range(0,50);
  const bend=([x,y])=>{const a=.075*Math.min(1,y/.12,(H-y)/.12,x/.12,(L-x)/.12);return [x+a*(vnoise3(x*2.3,y*2.3,salt)-.5)*2,y+a*(vnoise3(x*2.3+40,y*2.3,salt)-.5)*2]};
  k.box(L-.02,H+2.55,t-.05,tone.map(c=>c*.42),[x0,H/2-1.3,z0]);
  // Squared blocks close both ends.
  for(const s of [-1,1])for(let y=0,i=0;y<H-.02;i++){const h=Math.min(H-y,.5),w=i%2?.34:.56;k.box(w,h-.008,t+.03,tone.map(c=>c*(i%2?.92:1.06)),[x0+s*(L/2-w/2),y+h/2,z0]);y+=h}
  for(const s of seeds){
    const cell=polygonCell(seeds.filter(q=>Math.abs(q[0]-s[0])<1.6),s,L,[0,H],.0028);if(!cell||cell.length<3)continue;
    const rim=[];cell.forEach((p,i)=>{const q=cell[(i+1)%cell.length],n=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/.17));for(let j=0;j<n;j++)rim.push(bend([p[0]+(q[0]-p[0])*j/n,p[1]+(q[1]-p[1])*j/n]))});
    const mx=rim.reduce((a,p)=>a+p[0],0)/rim.length,my=rim.reduce((a,p)=>a+p[1],0)/rim.length,size=Math.sqrt(Math.max(.02,(Math.max(...rim.map(p=>p[0]))-Math.min(...rim.map(p=>p[0])))*(Math.max(...rim.map(p=>p[1]))-Math.min(...rim.map(p=>p[1])))));
    const v=k.rng.range(.78,1.2),warm=k.rng.range(-.03,.04),swell=k.rng.range(.006,.022)+.03*size,colour=[tone[0]*v+warm,tone[1]*v,tone[2]*v-warm*.6];
    const at=[],index=[],n=rim.length;
    for(const e of [1,-1]){
      const ring=(f,out)=>rim.map(([x,y],i)=>[mx+(x-mx)*f-L/2+x0,my+(y-my)*f,z0+e*(t/2-.012+out+(f<1?.012*(vnoise3(x*7,y*7,salt+e)-.5):0))]);
      const a=ring(1,0),b=ring(1-Math.min(.2,.045/size),swell*.72),m=[mx-L/2+x0,my,z0+e*(t/2-.012+swell*1.05)],o=at.length/3;
      at.push(...a.flat(),...b.flat(),...m);
      const tri=(p,q,r)=>e>0?index.push(o+p,o+q,o+r):index.push(o+p,o+r,o+q);
      for(let i=0;i<n;i++){const j=(i+1)%n;tri(i,j,n+i);tri(j,n+j,n+i);tri(n+i,n+j,2*n)}
    }
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(at),3));g.setIndex(index);g.computeVertexNormals();k.add(g,colour,[],[],1,.03);
  }
  for(let y=-.22;y>-2.5;y-=.4)for(let s=-L/2;s<L/2-.1;){const l=Math.min(L/2-s,k.rng.range(.8,1.3));k.box(l-.012,.388,t+.05,lime,[x0+s+l/2,y,z0]);s+=l}
  for(let s=-L/2;s<L/2-.05;){const l=Math.min(L/2-s,k.rng.range(.9,1.35));const up=k.rng.range(-.012,.014),c=k.rng.range(.88,1.12);k.box(l-.009,.13+up,t+k.rng.range(.10,.16),tone.map(q=>q*c),[x0+s+l/2,H+.06+up/2,z0+k.rng.range(-.012,.012)],[0,k.rng.range(-.006,.006),k.rng.range(-.007,.007)]);s+=l}
}
// Boundary stone with its text down the front.
function boundary(k,text,columns,{h=.95,w=.34,size=.05,c=marble}={}){
  k.box(w,h+.5,w*.5,c,[0,h/2-.25,0]);k.box(w-.05,.035,w*.5-.05,c,[0,h+.015,0]);
  k.box(w+.1,.12,w*.5+.12,lime,[0,-.03,0]);
  write(k,text,[0,h-.11,w*.25+.002],{size,columns});
}
// One upright stone, a little narrower at the top.
function tapered(k,w0,w1,h,t,c,[x,y,z]){
  const g=new CylinderGeometry(w1*Math.SQRT1_2,w0*Math.SQRT1_2,h,4,1).toNonIndexed(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const w=p.getY(i)>0?w1:w0,u=p.getX(i),v=p.getZ(i);const a=(u+v)*Math.SQRT1_2,b=(v-u)*Math.SQRT1_2;p.setX(i,a);p.setZ(i,b/w*t)}
  g.computeVertexNormals();return k.add(g,c,[x,y+h/2,z]);
}
// An upright marble slab in a socketed base.
export function slab(k,w,h,t,[x=0,z=0]=[],{c=marble,base=true,taper=.03,cols=1,head,page}={}){
  if(base)k.box(w+.22,.2,t+.26,lime,[x,.05,z]);
  const host=tapered(k,w,w*(1-taper*2),h,t,c,[x,.13,z]);
  k.box(w+.02,.05,t+.05,c,[x,.13+h+.02,z]);k.box(w+.05,.022,t+.075,red,[x,.13+h+.052,z]);k.box(w+.06,.03,t+.08,c,[x,.13+h+.075,z]);
  const top=.13+h-.09;if(head)write(k,head,[x,top,z+t/2+.002],{size:.028});
  lines(k,w-.1,h-.42,[x,top-(head?.07:0),z+t/2+.002],.022,cols,{host,page});
}
export function bowl(k,x,y,z,r=.1,c=clay){k.add(spun([[0,.004],[r*.42,.004,1],[r*.46,0,1],[r*.47,.010],[r*.41,.017,1],[r*.70,r*.22],[r*.94,r*.42],[r,r*.50],[r*.985,r*.525,1],[r*.95,r*.52,1],[r*.88,r*.42],[r*.62,r*.25],[0,r*.19]],{sides:32,step:2}),c,[x,y,z])}
export function jug(k,x,y,z,h=.2,c=clay){
  k.add(oinochoe(h*.95,{sides:32}),c,[x,y,z],[0,-Math.PI/2,0]);
}
// The tall two-handled water jar given by brides, with its painted bands.
function loutrophoros(k,x,z,h,fall=0,turn=0){
  const r=h*.13,p=[[0,0],[r*.55,0],[r*.35,h*.05],[r,h*.32],[r*.95,h*.46],[r*.36,h*.6],[r*.3,h*.86],[r*.8,h],[r*.7,h]],tip=fall?[Math.PI/2-.06,0,turn]:[0,turn,0];
  k.turn(p,clay,[x,fall?r*.9:0,z],tip,16);
  if(!fall)for(const [y,q,c] of [[.34,1.012,soot],[.40,1.012,soot],[.62,.40,soot],[.98,.79,soot]])k.turn([[r*q,0],[r*q,h*.025]],c,[x,h*y,z],[],16);
}
// The small images of clay on these shelves and rocks are carved pieces (small-places.js).
export function wreath(k,x,y,z,r=.13,tilt=0){for(let i=0;i<16;i++){const a=i/16*tau;k.ball(.026,leaf,[x+Math.cos(a)*r,y+Math.sin(a)*r*Math.cos(tilt),z+Math.sin(a)*r*Math.sin(tilt)],[1.5,.55,.7],[0,0,a+1.9],0)}}
export function swag(k,a,b,sag=.12){
  const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];
  k.cord([0,.25,.5,.75,1].map(p),.012,leaf,14,5);for(let i=0;i<14;i++)k.ball(.028,i%4===3?ochre:leaf,p((i+.5)/14),[1.3,.7,.8],[0,0,i],0);
}
// What is left after a morning's offering.
export function embers(k,x,y,z,r=.3){
k.turn([[0,.012],[r*.6,.012],[r*.92,.003],[r*.95,0]],[.075,.068,.062],[x,y,z],[],20);k.ball(r*.72,ash,[x,y-.01,z],[1,.13,.86],[0,.4,0],2);k.ball(r*.4,ash.map(v=>v*1.25),[x+r*.2,y+.015,z-r*.1],[1.2,.2,.9],[0,1,0],2);
  for(let i=0;i<5;i++){const a=i*2.1+.5;k.rod([x+Math.cos(a)*r*.6,y+.05,z+Math.sin(a)*r*.5],[x+Math.cos(a+.5)*r*.35,y+.075,z+Math.sin(a+.5)*r*.3],.009,plaster,5)}
  for(let i=0;i<6;i++){const a=i*1.9;k.rod([x+Math.cos(a)*r*.75,y+.03,z+Math.sin(a)*r*.6],[x-Math.cos(a+.6)*r*.25,y+.09,z-Math.sin(a+.6)*r*.2],.016,i%2?soot:bark,5)}
}
export function tripod(k,x,z,h,y=0){
  k.as('bronze',()=>k.add(bronzeTripod(h*.80),bronze,[x,y,z],[0,.5,0]));
}
// A small shrine: two columns between short walls, moulded and painted.
function naiskos(k,W,D,H,{open=true}={}){
  const base=.42,t=.34,y=base,face=D/2-1.25;
  for(let i=0;i<2;i++)k.box(W+.72-.6*i,.21,D+.72-.6*i,i?poros:lime,[0,.105+.21*i,0]);
  // Rough courses below, for ground that falls away.
  for(let i=0;i<4;i++)k.box(W+.80+.05*(i%2),.40,D+.80+.05*(i%2),lime,[0,-.20-.41*i,0]);
  k.box(W,.02,D,marble,[0,y,0]);
  // Rubble foot, plastered brick above, a red dado line outside.
  const wall=(x,z,w,d)=>{k.box(w+.04,.62,d+.04,poros,[x,y+.31,z]);k.box(w,H-.62,d,plaster,[x,y+.62+(H-.62)/2,z]);k.box(w+.012,.07,d+.012,red,[x,y+.7,z])};
  wall(0,-D/2+t/2,W,t);for(const s of [-1,1])wall(s*(W/2-t/2),t/2,t,D-t);
  const door=Math.min(1.3,W*.32),h=H*.74;
  for(const s of [-1,1])wall(s*(door/2+(W/2-t-door/2)/2),face,W/2-t-door/2,.28);
  k.box(door+.02,H-h,.28,plaster,[0,y+(H+h)/2,face]);
  for(const s of [-1,1])k.box(.15,h,.36,marble,[s*(door/2+.05),y+h/2,face]);k.box(door+.5,.19,.38,marble,[0,y+h+.09,face]);k.box(door+.62,.06,.46,marble,[0,y+h+.21,face]);
  // Panelled leaves with bronze studs, folded back when the shrine is open.
  for(const s of [-1,1]){
    const a=open?s*1.25:0,l=door/2-.03,cx=s*door/2,put=(u,v,w,hh,dd,c)=>k.box(w,hh,dd,c,[cx-s*Math.cos(a)*u,y+v,face-.02-Math.abs(Math.sin(a))*u],[0,a,0]);
    put(l/2,h/2,l,h-.04,.045,wood);for(const v of [.26,.74])put(l/2,h*v,l*.66,h*.36,.06,pale);
    for(const v of [.06,.5,.94])for(let i=0;i<4;i++)put(l*(.14+.24*i),h*v,.04,.04,.085,bronze);
  }
  for(const s of [-1,1]){doric(k,s*W*.17,D/2-.26,H,.155,marble,y);k.box(.42,.16,.5,marble,[s*(W/2-t/2),y+H-.08,D/2-.2])}
  // Architrave, triglyphs and painted metopes, cornice.
  const top=y+H;
  k.box(W+.08,.26,D+.08,poros,[0,top+.13,0]);k.box(W+.13,.05,D+.13,red,[0,top+.27,0]);
  frieze(k,W+.07,D+.07,.24,top+.29);
  // Inside, a dado and hangings in the old colours, a floor of slabs and a
  // table before the image. A wreath hangs over the door.
  k.box(W-2*t,H*.42,.015,red,[0,y+H*.24,-D/2+t+.01]);k.box(W-2*t,.05,.02,gold,[0,y+H*.46,-D/2+t+.012]);
  for(let i=0;i<9;i++)k.box((W-2*t)/9*.5,.07,.02,i%2?blue:ochre,[-(W-2*t)/2+(W-2*t)*(i+.5)/9,y+H*.53,-D/2+t+.012]);
  wreath(k,0,y+h+.42,face+.17,.15);
  if(W>3.1)for(const s of [-1,1]){const u=s*(door/2+.42);if(Math.abs(u)<W/2-t-.1){plaque(k,u,y+1.5,face+.16,.3,.36,s);plaque(k,u,y+1.05,face+.16,.24,.26,s+3)}}
  k.box(W+.44,.1,D+.44,marble,[0,top+.58,0]);
  // Gable and roof: flat tiles with a cover tile over every joint.
  const pitch=.29,half=W/2+.24,ry=top+.62,len=half/Math.cos(pitch),rise=half*Math.tan(pitch);
  for(const e of [-1,1]){
    const g=new BufferGeometry(),z=e*(D/2-.06),tri=e>0?[-half,0,z,half,0,z,0,rise,z]:[half,0,z,-half,0,z,0,rise,z];
    g.setAttribute('position',new BufferAttribute(new Float32Array(tri),3));g.computeVertexNormals();k.add(g,blue,[0,ry,0],[],1,0);
    for(const s of [-1,1]){k.box(len+.06,.11,.2,marble,[s*half/2,ry+rise/2+.03,e*(D/2+.1)],[0,0,-s*pitch]);k.box(len+.06,.035,.21,red,[s*half/2,ry+rise/2-.045,e*(D/2+.1)],[0,0,-s*pitch])}
    k.turn([[0,0],[.16,0],[.2,.03],[.17,.05],[0,.05]],gold,[0,ry+rise*.45,z+e*.02],[e*Math.PI/2,0,0],24);
    palmette(k,0,ry+rise+.08,e*(D/2+.12),.36);for(const s of [-1,1])palmette(k,s*half,ry+.08,e*(D/2+.12),.24);
  }
  const rows=Math.round((D+.4)/.46);
  for(const s of [-1,1]){
    for(let r=0;r<5;r++)k.box(len/5+.05,.035,D+.36,clay,[s*(len*(r+.5)/5)*Math.cos(pitch),ry+rise-(len*(r+.5)/5)*Math.sin(pitch)+.05+.006*(r%2),0],[0,0,-s*(pitch-.02)]);
    for(let i=0;i<=rows;i++){const z=-D/2-.18+(D+.36)*i/rows;k.rod([0,ry+rise+.08,z],[s*half,ry+.07,z],.052,clay,7);if(i<rows)palmette(k,s*(half+.01),ry+.05,z,.15,s*Math.PI/2)}
  }
  k.rod([0,ry+rise+.1,-D/2-.2],[0,ry+rise+.1,D/2+.2],.085,clay,9);
}
// Triglyphs and painted metopes round the four sides of a small building.
export function frieze(k,W,D,h,y){
  k.box(W,h,D,white,[0,y+h/2,0]);
  for(const [L,off,turn] of [[W,D/2,0],[W,D/2,Math.PI],[D,W/2,Math.PI/2],[D,W/2,-Math.PI/2]]){
    const n=Math.max(4,Math.round(L/(h*2.45))),c=Math.cos(turn),s=Math.sin(turn),at=(u,v,e)=>[c*u+s*(off+e),v,-s*u+c*(off+e)];
    for(let i=0;i<=n;i++){const u=-L/2+h*.31+(L-h*.62)*i/n;
      for(const e of [-1,0,1])k.box(h*.16,h*.92,.03,blue,at(u+e*h*.205,y+h*.46,.008),[0,turn,0]);k.box(h*.64,h*.1,.034,blue,at(u,y+h*.95,.01),[0,turn,0]);
      k.box(h*.64,h*.09,.03,red,at(u,y-h*.13,.034),[0,turn,0]);
      if(i<n){const w=(L-h*.62)/n;k.add(new CircleGeometry(h*.27,16),i%2?ochre:red,at(u+w/2,y+h*.47,.004),[0,turn,0]);k.add(new CircleGeometry(h*.13,12),i%2?blue:gold,at(u+w/2,y+h*.47,.007),[0,turn,0])}
    }
  }
}
// A small painted board, hung up as a gift: a worshipper before the god.
export function plaque(k,x,y,z,w,h,n=0){
  k.box(w,h,.022,wood,[x,y,z]);k.box(w*.86,h*.86,.006,white,[x,y,z+.013]);const u=w*.2;
  for(const s of [-1,1]){const t=h*(s>0?.62:.46)*.5,c=[red,blue,ochre,plumColour][(Math.abs(n)+s+1)%4];
    k.box(w*.15,t*1.05,.003,c,[x+s*u,y-h*.4+t*.55,z+.018]);k.add(new CircleGeometry(w*.052,10),s>0?flesh:white,[x+s*u,y-h*.4+t*1.25,z+.019]);k.box(w*.2,h*.025,.003,flesh,[x+s*u*.45,y-h*.4+t*.85,z+.019],[0,0,-s*.35])}
  k.rod([x-w*.3,y+h/2,z],[x,y+h/2+.07,z-.005],.003,linen,3);k.rod([x+w*.3,y+h/2,z],[x,y+h/2+.07,z-.005],.003,linen,3);
}
const plumColour=[.26,.075,.12];
// Blood run down the face of an altar from the morning's victim, and the
// spatter on the step. The face is turned towards +z.
function blood(k,x,y,z,w,drop,step){
  for(let i=0;i<9;i++){const l=drop*k.rng.range(.18,1)*(i%3?.6:1),u=x+w*(k.rng.random()-.5);k.box(k.rng.range(.010,.030),l,.0025,gore,[u,y-l/2,z]);if(l>drop*.5)k.add(new CircleGeometry(.014,8),gore,[u,y-l,z+.002])}
  if(step!==undefined)for(let i=0;i<12;i++)k.add(new CircleGeometry(k.rng.range(.012,.05),9),gore,[x+w*k.rng.range(-.7,.7),step,z+k.rng.range(.03,.30)],[-Math.PI/2,0,0]);
}
// Cakes, figs, grapes and a pomegranate, laid out on a table or a step.
function food(k,x,y,z,s=1){
  for(let i=0;i<3;i++)k.turn([[0,0],[.055,0],[.06,.02],[.035,.035],[0,.032]].map(p=>p.map(v=>v*s)),[.40,.24,.09],[x-.17*s+.09*s*i,y,z+.04*s*(i%2)],[],12);
  k.as('leaf',()=>{for(let i=0;i<15;i++)k.ball(.017*s,[.12,.035,.09],[x+.16*s+.05*s*Math.sin(i*2.4)*(1-i/18),y+.014*s+.012*s*(i%3),z+.05*s*Math.cos(i*2.4)],[1,1,1],[],1);
    k.ball(.043*s,[.33,.05,.03],[x+.29*s,y+.04*s,z-.02*s],[1,.95,1],[],2);k.turn([[.011*s,0],[.017*s,.02*s]],[.33,.05,.03],[x+.29*s,y+.078*s,z-.02*s],[],7);for(let i=0;i<5;i++)k.ball(.022*s,[.14,.06,.10],[x-.05*s+.045*s*i,y+.017*s,z-.09*s],[1,.85,1],[],1)});
}
// A hall open to its yard, with Doric columns between the ends of the walls.
// The pictures on its walls are hung by src/city/pictures.js.
function hall(k,W,D,H){
  const y=.40,t=.40;
  for(let i=0;i<2;i++)k.box(W+.7-.6*i,.2,D+.7-.6*i,i?poros:lime,[0,.1+.2*i,0]);for(let i=0;i<5;i++)k.box(W+.78+.05*(i%2),.40,D+.78+.05*(i%2),lime,[0,-.20-.41*i,0]);
  const n=Math.round(W/1.05),m=Math.round(D/1.05);for(let i=0;i<n;i++)for(let j=0;j<m;j++)k.box(W/n-.008,.03,D/m-.008,(i+j)%3?marble:island,[-W/2+W/n*(i+.5),y+.006,-D/2+D/m*(j+.5)]);
  const wall=(x,z,w,d)=>{k.box(w+.05,.8,d+.05,poros,[x,y+.4,z]);k.box(w,H-.8,d,plaster,[x,y+.8+(H-.8)/2,z]);k.box(w+.014,.07,d+.014,red,[x,y+.86,z])};
  wall(0,-D/2+t/2,W,t);for(const s of [-1,1]){wall(s*(W/2-t/2),t/2-.12,t,D-t-.24);k.box(t+.12,H,.42,marble,[s*(W/2-t/2),y+H/2,D/2-.26]);k.box(t+.2,.14,.5,marble,[s*(W/2-t/2),y+H-.07,D/2-.26])}
  const c=W>9?4:2;for(let i=0;i<c;i++)doric(k,(W-1.1)*((i+1)/(c+1)-.5),D/2-.3,H,W>9?.24:.23,marble,y);
  // Seats along the walls under the pictures.
  const zb=-D/2+t,iw=W-2*t;
  k.box(iw,.42,.38,marble,[0,y+.21,zb+.19]);k.box(iw,.05,.44,marble,[0,y+.44,zb+.2]);
  const top=y+H;for(let i=0;i<Math.round(iw/.3);i++)k.box(iw/Math.round(iw/.3)-.006,.03,D-t-.5,i%3?pale:wood.map(v=>v*1.4),[-iw/2+iw*(i+.5)/Math.round(iw/.3),top-.02,-.1]);for(let i=0;i<Math.round(W/1.2);i++)k.box(.14,.16,D-t-.5,wood,[-iw/2+iw*(i+.5)/Math.round(W/1.2),top-.11,-.1]);
  k.box(W+.1,.32,.62,marble,[0,top+.16,D/2-.28]);k.box(W+.08,.32,D-.4,poros,[0,top+.16,-.2]);k.box(W+.14,.05,D+.14,red,[0,top+.345,0]);
  frieze(k,W+.08,D+.08,.36,top+.37);k.box(W+.5,.12,D+.5,marble,[0,top+.79,0]);
  roof(k,W+.46,D+.4,top+.84,.27);
}
// Low gabled roof with the ridge along x. Flat tiles, a cover tile over each
// joint, and a painted palmette at the end of every row.
export function roof(k,W,D,y,pitch){
  const len=D/2/Math.cos(pitch),rise=D/2*Math.tan(pitch),n=Math.round(W/.5);
  for(const s of [-1,1]){
    for(let r=0;r<6;r++)k.box(W,.035,len/6+.06,clay,[0,y+rise-len*(r+.5)/6*Math.sin(pitch)+.05+.007*(r%2),s*len*(r+.5)/6*Math.cos(pitch)],[s*(pitch-.02),0,0]);
    for(let i=0;i<=n;i++){const x=-W/2+W*i/n;k.rod([x,y+rise+.07,0],[x,y+.065,s*D/2],.055,clay,7);if(i<n)palmette(k,x+W/n/2,y+.05,s*(D/2+.01),.17,s>0?0:Math.PI)}
    const v=[];for(const e of [-1,1]){const x=e*(W/2-.12);e*s>0?v.push(x,y,0,x,y,s*D/2,x,y+rise,0):v.push(x,y,s*D/2,x,y,0,x,y+rise,0)}
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();k.add(g,plaster,[],[],1,0);
  }
  k.rod([-W/2-.03,y+rise+.09,0],[W/2+.03,y+rise+.09,0],.09,clay,10);for(const e of [-1,1])palmette(k,e*(W/2-.03),y+rise+.12,0,.38,Math.PI/2);
}
// Fan ornament in fired and painted clay.
export function palmette(k,x,y,z,h,turn=0){
  const c=Math.cos(turn),s=Math.sin(turn);
  for(let i=-3;i<=3;i++){const a=i*.36,l=h*(.5-.045*Math.abs(i)),u=Math.sin(a)*l,v=h*.3+Math.cos(a)*l;k.ball(h*.21,i%2?red:ochre,[x+c*u*.8,y+v*.8,z-s*u*.8],[.34,1.25,.3],[0,turn,-a],h>.2?1:0)}
  k.box(h*.5,h*.28,h*.14,clay,[x,y+h*.1,z],[0,turn,0]);
}
// An outcrop with a face cut by hand, closed over the top and down the back.
// carve(x,y) gives the depth taken away, or -1 where the face is dressed flat.
function cliff(k,W,H,carve,{depth=1.2,bulge=.5,step=.05,seed=1,c=rock,at=[0,0],turn=0,deep=.6}={}){
  const nx=Math.round(W/step),ny=Math.round((H+deep)/step),nb=16,pos=[],idx=[];
  const rough=(x,y)=>(vnoise3(x*.7+seed*9,y*.8,seed)-.5)*bulge+(vnoise3(x*2.6,y*2.9,seed+3)-.5)*bulge*.34+(vnoise3(x*8,y*9,seed+5)-.5)*.05+.2*Math.floor(3*vnoise3(x*.9+3,y*.8+x*.3,seed+11))/3;
  for(let j=0;j<=ny+nb;j++)for(let i=0;i<=nx;i++){
    const x=(i/nx-.5)*W,q=Math.abs(2*x/W),end=Math.sqrt(1-q**5),crest=H*end*(.8+.4*vnoise3(x*.75,seed*3,seed+7));
    const y=j<=ny?-deep+(H+deep)*j/ny:H,low=H*.62,h=j<=ny?(y<low?Math.min(y,crest):low+(y-low)*Math.max(0,crest-low)/(H-low)):crest;
    const cut=j<=ny&&carve?.(x,y)||0,back=-.35*depth*(1-end)-.5*depth*Math.max(0,y/H-.7)**2*4;
    if(j<=ny)pos.push(x,Math.min(h,Math.max(-deep,crest)),cut<0?-.12:rough(x,y)+back-cut);
    else{const t=(j-ny)/nb,a=t*Math.PI/2;pos.push(x,-deep+(crest+deep)*Math.cos(a)**.8+(vnoise3(x*1.9,t*5,seed+13)-.5)*.3*Math.sin(2*a),rough(x,H)+back-depth*(1.1+.7*end)*Math.sin(a))}
  }
  for(let j=0;j<ny+nb;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+1,a+nx+2,a,a+nx+2,a+nx+1)}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setIndex(idx);g.computeVertexNormals();
  k.add(g,c,[at[0],0,at[1]],[0,turn,0],1,.09);
}
// A plank seat on short uprights.
const benchRow=(k,L,x,y,z,turn=0)=>{k.box(L,.07,.36,pale,[x,y+.42,z],[0,turn,0]);const c=Math.cos(turn),s=Math.sin(turn);for(let u=-L/2+.3;u<L/2;u+=1.15)k.box(.09,.44,.3,wood,[x+c*u,y+.2,z-s*u],[0,turn,0])};

// ---- the pieces, by name

export const sanctuaryTrades={
  // The common altar: dressed blocks, scroll ends, and the leavings of a
  // sacrifice. Knife, basket of barley and water jug are the usual kit.
  altar(k){
    k.box(2.1,.18,1.5,lime,[0,.02,0]);k.box(1.7,.16,1.1,poros,[0,.19,0]);moulded(k,1.3,.8,.84,.27,poros,[0,0],{paint:red});
    for(const x of [-.6,.6]){k.rod([x,1.17,-.42],[x,1.17,.42],.075,poros,14);for(const z of [-.425,.425]){k.add(new CircleGeometry(.055,14),red,[x,1.17,z*1.004],[0,z<0?Math.PI:0,0]);k.add(new CircleGeometry(.024,10),gold,[x,1.17,z*1.01],[0,z<0?Math.PI:0,0])}}
    embers(k,0,1.11,0,.33);blood(k,.12,1.08,.462,.7,.62,.275);swag(k,[-.66,1.04,.46],[.66,1.04,.46],.16);
    k.basket(.17,.12,[.27,.175,.078],[.92,.11,.4],{fill:[.52,.39,.17],lump:.02});k.rod([.80,.24,.36],[1.0,.25,.48],.011,wood,6);k.box(.17,.004,.03,bronze,[1.08,.255,.53],[0,-.54,0]);jug(k,-.92,.11,.42,.3,bronze);
  },
  smallAltar(k){
    k.box(.9,.12,.76,lime,[0,.03,0]);moulded(k,.56,.46,.74,.09,marble,[0,0],{paint:blue,foot:.07,crown:.08,out:.045});
    embers(k,.06,.83,0,.15);bowl(k,-.17,.83,.05,.085);wreath(k,0,.5,.245,.13);food(k,.05,.09,.33,.55);k.box(.012,.2,.002,gore,[.12,.68,.236]);k.box(.018,.11,.002,gore,[.06,.74,.236]);
  },
  // An open gate: stone sill and jambs, a timber lintel under a tiled ridge,
  // both leaves folded back, and branches tied up for the feast.
  gateway(k,width){
    const h=width/2;k.box(width+.9,.24,.72,lime,[0,-.05,0]);for(let i=0;i<4;i++)k.box(width+.86,.4,.68,lime,[0,-.36-.41*i,0]);
    for(const s of [-1,1]){
      for(let i=0,y=.07;i<5;i++){k.box(.40,.448,.60,i%2?poros:marble.map(v=>v*.94),[s*(h+.2),y+.224,0]);y+=.45}
      k.box(.50,.12,.70,marble,[s*(h+.2),2.38,0]);k.box(.41,.05,.61,red,[s*(h+.2),2.27,0]);
      for(let i=0;i<4;i++)k.box(.05,2.05,h/4-.010,pale,[s*(h-.10),1.12,-.33-h/4*(i+.5)]);
      for(const y of [.4,1.12,1.85]){k.box(.06,.12,h-.04,wood,[s*(h-.14),y,-.33-h/2]);for(let i=0;i<3;i++)k.ball(.022,bronze,[s*(h-.18),y,-.33-h*(.2+.3*i)],[.6,1,1],[],1)}
      k.turn([[.05,0],[.062,.008],[.05,.016]],bronze,[s*(h-.19),1.12,-.33-h*.86],[Math.PI/2,0,Math.PI/2],16);
      wreath(k,s*(h+.2),1.75,.32,.13);
    }
    k.box(width+1,.22,.5,wood,[0,2.55,0]);for(let i=0;i<Math.round(width/.22);i++)k.box(.09,.09,.72,wood,[-width/2-.2+(width+.4)*(i+.5)/Math.round(width/.22),2.7,0]);
    k.cord([[-h-.3,2.5,.28],[-h*.5,2.32,.3],[0,2.42,.3],[h*.5,2.32,.3],[h+.3,2.5,.28]],.016,leaf,20,5);for(let i=0;i<22;i++){const t=i/21*2-1;k.ball(.034,i%5===2?ochre:leaf,[t*(h+.3),2.40+.1*Math.abs(t)**2-.05*Math.sin(Math.abs(t)*Math.PI),.31],[1.5,.6,.8],[0,0,i*1.7],0)}
    roof(k,width+1.24,1.0,2.74,.36);
  },
  horos(k){boundary(k,'ΗΟΡΟΣΤΕΜΕΝΟΣ',4,{h:.92,w:.36,size:.056})},
  stele(k){
    k.box(1,.22,.6,lime,[0,.05,0]);slab(k,.56,1.42,.13,[0,0],{base:false,head:'ΕΔΟΧΣΕΝ'});
    // A small gable with its three ornaments, and a relief of two figures.
    palmette(k,0,1.66,0,.17);for(const s of [-1,1])palmette(k,s*.26,1.63,0,.11);wreath(k,0,.4,.085,.13);
  },
  // Pavement of the crossroads shrine by the Royal Stoa: a poros parapet of
  // slabs between posts round an outcrop of rock, thick with gifts of the
  // later fifth century (Hesperia 42, 1973, pp. 126-134 and 360-369). Loom
  // weights, oil flasks, kraters and small gilded pebbles lay on the rock.
  parapet(k){
    k.box(4.0,.18,4.0,lime,[0,-.05,0]);for(let i=0;i<3;i++)k.box(3.9,.4,3.9,lime,[0,-.34-.41*i,0]);
    for(const s of [-1,1])for(const t of [-1,0,1]){const post=(x,z)=>{k.box(.30,1.14,.30,poros,[x,.58,z]);k.box(.36,.06,.36,poros,[x,1.17,z])};post(s*1.72,t*1.72);if(t===0)post(0,s*1.72)}
    for(const s of [-1,1])for(const t of [-.86,.86]){k.box(.15,.88,1.41,poros,[s*1.72,.48,t]);k.box(1.41,.88,.15,poros,[t,.48,s*1.72])}
    for(const s of [-1,1]){k.box(.38,.13,3.84,poros,[s*1.72,1.12,0]);k.box(3.05,.13,.38,poros,[0,1.12,s*1.72]);k.box(3.46,.035,.012,red,[0,.98,s*1.804]);k.box(.012,.035,3.46,red,[s*1.804,.98,0])}
    // The rock itself, worn smooth where hands have touched it.
    k.ball(.95,rock,[.12,.02,-.15],[1.15,.46,.9],[.05,.4,.03],3);k.ball(.6,rock,[-.7,.0,.35],[1,.5,.8],[.1,1,0],3);k.ball(.45,rock,[.85,.02,.55],[1.1,.55,.9],[0,2,.1],3);
    for(let i=0;i<18;i++){const a=i*2.4,r=1.12+.32*((i*7)%5)/5,x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%4===0)k.turn([[0,0],[.028,.004],[.034,.03],[.012,.07],[0,.072]],[buff,clay][i%2],[x,.05,z],[],9);else if(i%4===1)lekythos(k,x,.05,z,.20+.04*(i%3));else if(i%4===2)continue;else bowl(k,x,.05,z,.075,i%3?soot:clay)}
    for(let i=0;i<12;i++)k.ball(.017,i%2?gold:island,[.1+.5*Math.cos(i*2.4)*Math.sqrt(i/12),.425-.05*(i/12),-.15+.4*Math.sin(i*2.4)*Math.sqrt(i/12)],[1,.7,1],[],1);
    // Fillets and garlands the girls of the city tie to the posts.
    for(const [x,z] of [[-1.72,1.72],[0,1.72],[1.72,1.72],[1.72,0],[-1.72,0]]){const c=[wool,linen,[.42,.30,.10]][Math.abs(Math.round(x*2+z))%3];k.box(.318,.045,.318,c,[x,.90,z]);const e=z>1?1:0,q=e?0:Math.sign(x);k.box(e?.045:.012,.34,e?.012:.045,c,[x+q*.16+(e?.07:0),.74,z+e*.16],[0,0,.06]);k.box(e?.045:.012,.25,e?.012:.045,c,[x+q*.165-(e?.03:0),.78,z+e*.165+(e?0:.09)],[0,0,-.08])}
    swag(k,[-1.5,1.05,1.92],[-.22,1.05,1.92],.2);swag(k,[.22,1.05,1.92],[1.5,1.05,1.92],.2);
    // Relief of the three daughters on the front, conjectural.
    k.box(.86,.52,.05,marble,[.86,.55,1.81]);k.box(.80,.46,.006,blue,[.86,.55,1.836]);for(let i=0;i<3;i++){const x=.62+.24*i;k.turn([[0,0],[.062,0],[.052,.12],[.036,.2],[.05,.255],[.018,.285],[0,.29]],white,[x,.345,1.838],[],12);k.ball(.032,white,[x,.665,1.842],[.9,1.15,.8],[],2);k.box(.075,.02,.03,[red,ochre,red][i],[x,.42,1.88])}
    food(k,-.86,1.185,1.72,.9);bowl(k,1.4,1.185,1.70,.09);jug(k,-1.45,1.2,1.7,.19);
  },
  // Portico of the three Herms for Eion. Aeschin. 3.183-185. The herms
  // themselves are statues (src/world/sanctuary-statues.js).
  hermStoa(k){
    const y=.38,H=3.0;for(const [i,w,d] of [[0,11.8,4.6],[1,11.4,4.2]])k.box(w,.2,d,i?poros:lime,[0,.0+.2*i,0]);k.box(11.7,1.6,4.5,lime,[0,-.9,0]);
    for(let i=0;i<9;i++)for(let j=0;j<3;j++)k.box(1.18,.03,1.16,(i+j)%3?marble:island,[-4.76+1.19*i,.31,-.95+1.17*j]);
    k.box(11,.9,.44,poros,[0,.75,-1.75]);k.box(10.96,2.2,.4,plaster,[0,2.28,-1.75]);for(const s of [-1,1]){k.box(.44,.9,3.3,poros,[s*5.3,.75,-.25]);k.box(.4,2.2,3.26,plaster,[s*5.3,2.28,-.25]);k.box(.5,H,.44,marble,[s*5.3,.3+H/2,1.45])}
    k.box(10.2,1.0,.014,red,[0,1.72,-1.541]);k.box(10.2,.05,.02,gold,[0,2.25,-1.54]);for(let i=0;i<34;i++)k.box(.15,.08,.02,i%2?blue:ochre,[-4.95+.3*i,2.36,-1.54]);
    for(let i=0;i<4;i++)doric(k,-3.3+2.2*i,1.45,H,.22,marble,.3);
    k.box(11.1,.32,.56,marble,[0,3.46,1.45]);k.box(11.1,.32,3.5,poros,[0,3.46,-.4]);k.box(11.16,.05,4.1,red,[0,3.645,-.1]);frieze(k,11.1,4.05,.34,3.67);k.box(11.6,.11,4.5,marble,[0,4.06,0]);
    for(let i=0;i<14;i++)k.box(.12,.14,3.2,wood,[-5+.77*i,3.2,-.1]);for(let i=0;i<34;i++)k.box(.306,.03,3.2,i%3?pale:wood.map(v=>v*1.4),[-5.05+.306*i,3.285,-.1]);roof(k,11.7,4.5,4.12,.27);
    for(const s of [-1,1]){k.box(2,.1,.42,marble,[s*4,.76,-1.2]);for(const e of [-.75,.75])k.box(.2,.42,.36,marble,[s*4+e,.52,-1.2])}
    for(const x of [-2.2,0,2.2]){k.box(.74,.22,.66,marble,[x,.43,-.9]);food(k,x-.02,.325,-.42,.8)}
  },
  // Offering table for gods and heroes, with the day's cakes and fruit.
  offeringTable(k){
    for(const s of [-1,1]){k.box(.2,.3,.56,lime,[s*.5,-.14,0]);k.box(.14,.72,.5,marble,[s*.5,.40,0]);k.box(.22,.09,.6,marble,[s*.5,.045,0]);k.box(.2,.07,.56,marble,[s*.5,.74,0])}
    k.box(1.36,.08,.68,marble,[0,.81,0]);k.box(1.37,.02,.69,red,[0,.785,0]);food(k,-.3,.85,.06,1.15);food(k,.22,.85,-.14,.9);bowl(k,.05,.85,.18,.1,soot);jug(k,.56,.85,-.12,.21,soot);k.ball(.001,marble,[0,0,0]);
    for(const [x,c] of [[-.46,clay],[.4,buff]]){k.turn([[0,0],[.05,0],[.016,.02],[.018,.05],[.085,.085],[.09,.1],[.08,.1],[.02,.06]],c,[x,.85,.22],[],16)}
  },
  // What people bring and leave at the wall: cloak, sandals, staff, basket.
  worshippers(k){
    k.box(.52,.09,.36,linen,[-.5,.045,0],[0,.2,0]);k.box(.46,.06,.32,wool,[-.49,.115,.01],[0,.32,0]);k.box(.12,.015,.33,ochre,[-.42,.15,.01],[0,.3,0]);
    for(const [x,z,a] of [[.02,.12,.2],[.15,.16,.05],[.32,.05,-.4],[.44,.1,-.25]]){k.box(.085,.016,.235,[.17,.085,.035],[x,.012,z],[0,a,0]);k.cord([[x-.035,.02,z+.03],[x,.055,z+.045],[x+.035,.02,z+.03]],.006,[.12,.06,.025],6,4);k.cord([[x-.035,.02,z-.05],[x,.06,z-.07],[x+.035,.02,z-.05]],.006,[.12,.06,.025],6,4)}
    k.rod([.66,0,.2],[.74,1.42,-.25],.015,pale,6);k.basket(.18,.17,[.27,.175,.078],[-.98,.0,.08],{});k.add(new CylinderGeometry(.19,.17,.05,16),linen,[-.98,.185,.08],[.05,0,.04]);jug(k,-.72,0,.36,.27);
  },
  // A cloth on four poles for the heat of the day.
  awning(k){
    for(const [x,z,h] of awningPoles){k.rod([x,-.3,z],[x,h,z],.034,wood,7);k.rod([x*1.42,-.02,z*1.5],[x,h-.05,z],.007,linen,4)}
    // One sagging cloth in woven stripes, its front edge hanging as a hem.
    const n=9,f=sag;
    k.as('cloth',()=>{for(let i=0;i<n;i++){const c=i%3===1?[.42,.14,.07]:[.58,.52,.40];
      for(const hem of [0,1]){const g=new PlaneGeometry(1,1,3,hem?1:10),p=g.attributes.position,N=g.attributes.normal;
        for(let q=0;q<p.count;q++){const u=(i+.5+p.getX(q))/n,t=.5-p.getY(q),v=hem?1:t,e=.01,a=-(f(u+e,v)-f(u-e,v))/(2*e*3.3),b=-(f(u,v+e)-f(u,v-e))/(2*e*2.4),l=Math.hypot(a,1,b);
          p.setXYZ(q,u*3.3-1.65,f(u,v)-(hem?t*(.17+.02*Math.sin(u*40)):0),v*2.4-1.2+(hem?.012*Math.sin(u*25)*t:0));hem?N.setXYZ(q,0,.1,.995):N.setXYZ(q,a/l,1/l,b/l)}
        k.add(g,c,[0,0,0])}}});
  },
  // Painted boards and small reliefs on a rail, given for favours received.
  plaques(k){
    for(const x of [-1.15,1.15])k.box(.09,1.75,.09,wood,[x,.75,0]);for(const y of [1.55,.98])k.box(2.5,.07,.07,wood,[0,y,0]);k.box(2.7,.05,.3,wood,[0,1.68,0],[.08,0,0]);
    for(let i=0;i<9;i++)plaque(k,-.98+.245*i,(i%2?1.27:1.30),.05,.2,.26,i);for(let i=0;i<7;i++)i%3===1?wreath(k,-.9+.3*i,.72,.05,.1):plaque(k,-.9+.3*i,.72,.05,.22,.25,i*2+1);
  },
  // The cleft of the Venerable Goddesses under the Areopagus, and the images
  // that had nothing terrible about them (Paus. 1.28.6). Oedipus came here.
  semnaiCleft(k){
    cliff(k,8.2,3.7,(x,y)=>{const w=.66-.15*Math.max(0,y-.2)+.07*Math.sin(y*3.1),t=Math.min(1,Math.max(0,(w-Math.abs(x-.1*Math.sin(y*2)))/.34+.3));return y<3?1.5*t*t*(3-2*t):0},{step:.075,bulge:.55,depth:1.7,seed:21});k.box(1.5,3,.05,soot,[0,1.2,-.95]);
    k.box(1.5,.03,1.1,soot,[0,.02,-.7]);for(let i=0;i<9;i++)k.ball(k.rng.range(.1,.24),rock,[(i%2?1:-1)*k.rng.range(.8,3.6),.05,k.rng.range(.25,.6)],[1.2,.7,1],[i,i*2,0],2);
    for(const s of [-1,1]){lekythos(k,s*.75,.02,.5,.3);k.ball(.04,[.75,.17,.03],[s*1.0,.36,.44],[.7,1.5,.7],[],1);k.turn([[0,0],[.1,0],[.04,.05],[.04,.26],[.09,.31],[.08,.32]],clay,[s*1.0,.02,.44],[],14)}
  },
  // Three plain bases for robed images of the goddesses, or for a pair.
  statueBase(k){moulded(k,.78,.66,.62,0,marble,[0,0],{paint:red});wreath(k,0,.33,.345,.14);k.box(1.0,.6,.9,lime,[0,-.27,0])},
  // A ledge for one painted board, 2.6 m wide (src/city/pictures.js).
  marriagePicture(k){k.box(2.8,.06,.10,wood,[0,.93,-.01]);for(const x of [-1,0,1])k.box(.08,.16,.07,wood,[x,.83,-.02])},
  // A low double step for a seated image.
  throneBase(k){k.box(1.5,.6,1.6,lime,[0,-.20,0]);k.box(1.4,.18,1.5,marble,[0,.17,0]);k.box(1.22,.16,1.32,marble,[0,.34,0]);k.box(1.23,.03,1.33,red,[0,.29,0]);swag(k,[-.52,.36,.68],[.52,.36,.68],.10)},
  // Flagstones laid in front of a step on sloping ground.
  shrineApron(k){for(let j=0;j<3;j++)for(let i=0;i<4;i++)k.box(.74+.05*((i+j)%2),.62,.50,(i+j)%3?lime:poros,[-1.14+.76*i+(j%2?.05:-.05),-.215+.004*((i*3+j)%4),-.5+.51*j],[0,.012*((i+j)%3-1),0])},
  // A paved way of worn slabs across the hero's yard, and a reed roof on
  // posts for those who wait on the benches. Both conjectural.
  yardPaving(k){for(let j=-3;j<17;j++){let x=-1.35;for(let i=0;x<1.3;i++){const w=Math.min(1.35-x,k.rng.range(.62,1.0));k.box(w-.018,.20,.615,(i+j)%4===1?poros:lime,[x+w/2,-.055+k.rng.range(-.006,.006),-5.04+.63*j],[0,k.rng.range(-.012,.012),0]);x+=w}}},
  waitingShade(k){
    for(let i=0;i<5;i++)for(const s of [-1,1]){const x=-6+3*i;k.box(.34,.24,.34,lime,[x,.04,s*1.05]);k.rod([x,.14,s*1.05],[x,s>0?2.42:2.78,s*1.05],.068,bark,9,.056)}
    for(const s of [-1,1])k.rod([-6.35,s>0?2.46:2.82,s*1.05],[6.35,s>0?2.46:2.82,s*1.05],.062,wood,9);
    for(let i=0;i<14;i++)k.rod([-6.2+.954*i,2.95,-1.42],[-6.2+.954*i,2.40,1.55],.034,pale,7);
    k.as('leaf',()=>{for(let i=0;i<84;i++){const x=-6.4+.154*i;k.rod([x,2.995+.012*(i%3),-1.5-.05*(i%4)],[x+k.rng.range(-.05,.05),2.42+.012*(i%3),1.68+.07*(i%5)],.05,(i%4?[.36,.28,.14]:[.27,.21,.10]),5,.036)}});
    for(const z of [-.9,.1,1.1])k.rod([-6.45,2.90-.177*(z+1),z],[6.45,2.90-.177*(z+1),z],.014,[.32,.24,.12],5);
  },
  tallBase(k){k.box(1.7,.2,1.6,lime,[0,.02,0]);k.box(1.35,.2,1.25,marble,[0,.2,0]);moulded(k,.98,.86,.86,.3,marble,[0,0],{paint:blue});write(k,'ΑΝΕΘΕΚΕΝ',[0,.66,.432],{size:.055});swag(k,[-.44,1.05,.47],[.44,1.05,.47],.14);food(k,0,.3,.52,.9)},
  // Statue of the hero Lykos beside the courts, with mats of reed round it
  // (Ar. Wasps 389-394 and 819-821). The lawsuits' own patron.
  lykosShrine(k){moulded(k,.56,.5,.5,0,poros,[0,0],{paint:red});for(let i=0;i<16;i++)k.rod([-.75+.1*i,0,-.44],[-.75+.1*i,1.75+.03*(i%3),-.42],.026,[.42,.32,.15],5);for(const y of [.4,1.0,1.55])k.rod([-.8,y,-.4],[.82,y,-.4],.012,linen,5);bowl(k,.42,.02,.3,.1);wreath(k,0,.27,.27,.1)},
  // Yard of Aiakos, open to the sky: a low altar in a kerb, and boards beside
  // it with the names in coming suits (P. Oxy. 2087). Hdt. 5.89.
  aiakosAltar(k){
    k.box(5.2,.18,4,poros,[0,.04,0]);k.box(4.4,.18,3.2,lime,[0,.2,0]);moulded(k,2.5,1.3,1.0,.28,marble,[0,0],{paint:red});embers(k,-.35,1.28,0,.4);embers(k,.6,1.28,.05,.25);
    blood(k,.2,1.24,.72,1.4,.8,.295);swag(k,[-1.2,1.18,.72],[0,1.18,.72],.2);swag(k,[0,1.18,.72],[1.2,1.18,.72],.2);write(k,'ΑΙΑΚΟ',[0,.62,.655],{size:.11});
    k.basket(.2,.14,[.27,.175,.078],[1.75,.29,.9],{fill:[.52,.39,.17],lump:.022});jug(k,-1.7,.29,.95,.34,bronze);tripod(k,-1.75,-.9,1.05,.29);tripod(k,1.75,-.9,1.05,.29);
  },
  // City Eleusinion. Hesperia 29 (1960), pp. 334-338 and fig. 3.
  // Altar 1.10 by 2.70 m in reddish limestone, about three metres east.
  eleusinionAltar(k){
    k.box(1.7,.2,3.3,lime,[0,.02,0]);moulded(k,1.1,2.7,1.02,.12,reddish,[0,0],{paint:red});
    for(const s of [-1,1])k.box(1.16,.2,.16,reddish,[0,1.22,s*1.24]);embers(k,0,1.14,.1,.42);
    blood(k,.1,1.1,1.41,.7,.7,.125);swag(k,[-.62,1.06,1.38],[.62,1.06,1.38]);for(const z of [-.7,.7])swag(k,[-.62,1.06,z-.6],[-.62,1.06,z+.6]);
    k.basket(.2,.16,[.27,.175,.078],[-1.15,.1,.9],{fill:[.52,.39,.17],lump:.025});jug(k,-1.1,.12,-.6,.3,bronze);
  },
  // Long poros base, about 2 by 15 m. What stood on it is not known, so it
  // carries only small offering bowls.
  longBase(k){
    for(let i=0;i<12;i++){k.box(1.235,.34,2,poros,[-6.875+1.25*i,.1,0]);k.box(1.235,.3,1.7,poros,[-6.875+1.25*i,.42,0])}
    for(let i=0;i<9;i++){const x=-6+1.5*i;if(i%3)bowl(k,x,.57,.4-.2*(i%2),.12,i%2?clay:buff);else kernos(k,x,.57,.2)}
  },
  // The Attic Stelai: the sale of the goods of the men condemned in 415,
  // carved on marble slabs and set up here from 414.
  atticStelai(k){
    k.box(9.4,.24,.75,lime,[0,.04,0]);
    for(let i=0;i<8;i++)slab(k,1,1.75+.12*hash3(i,2,1),.15,[-4.06+1.16*i,0],{base:false,cols:2,taper:.015,page:'sales'});
  },
  // Two blocks with rules for sacrifice, cut about 510-480.
  ritesBlocks(k){
    for(const x of [-.62,.62]){moulded(k,.98,.55,.86,0,marble,[x,0],{foot:.05,crown:.06,out:.03});lines(k,.8,.6,[x,.75,.279],.036)}
    bowl(k,-.62,.86,.05,.13);kernos(k,.62,.86,0);
  },
  // Open ground north of the wall: one round and two rectangular bases.
  openBases(k){
    k.turn([[0,0],[.62,0],[.62,.12],[.54,.14],[.54,.52],[.6,.56],[.6,.62],[0,.62]],marble,[-1.9,0,0],[],32);
    for(const [x,w] of [[.1,1.1],[2,.9]])moulded(k,w,.8,.66,0,poros,[x,0]);
    slab(k,.46,.78,.1,[.1,0],{base:false});tripod(k,-1.9,0,1.1,.62);
  },
  torches(k){
    // Racks of torches and the many-cupped vessels carried in the rite.
    for(const x of [-.8,.8])for(const z of [-.12,.12])k.rod([x,-.1,z],[x,1.2,0],.026,wood,6);k.rod([-.9,1.16,0],[.9,1.16,0],.024,pale,6);
    for(let i=0;i<9;i++){const x=-.7+.175*i;k.rod([x,0,.34],[x+.02,1.72,-.08],.024,pale,6,.032);k.cord([[x-.03,1.35,.03],[x+.03,1.3,.05],[x+.02,1.24,.03]],.008,wool,5,4);k.ball(.036,soot,[x+.02,1.72,-.08],[1,1.5,1])}
    k.box(1.7,.05,.42,pale,[0,.5,-.45]);for(const x of [-.7,.7])k.box(.06,.5,.36,wood,[x,.25,-.45]);for(let i=0;i<4;i++)kernos(k,-.6+.4*i,.525,-.45);
  },
  // Artemis of the Best Counsel, founded by Themistocles. Plut. Them. 22.
  aristobouleImage(k){moulded(k,.72,.6,.62,0,marble,[0,0],{paint:red});write(k,'ΑΡΤΕΜΙΔΟΣ',[0,.36,.303],{size:.05});k.rod([.36,.62,.16],[.40,1.62,.08],.012,bronze,6);k.cord([[.36,.62,.16],[.43,1.12,.22],[.40,1.62,.08]],.006,soot,8,4)},
  porosAltar(k){k.box(1.56,.18,2.1,lime,[0,.02,0]);moulded(k,1,1.55,.94,.1,poros,[0,0],{paint:red});embers(k,0,1.05,0,.34);blood(k,-.05,1.02,.835,.6,.65,.115);swag(k,[-.55,.95,.8],[.55,.95,.8]);jug(k,.72,.11,.5,.22);bowl(k,.7,.11,.15,.1)},
  // Eros and Aphrodite. Hesperia 1 (1932), pp. 31-55: niches .17 to .80 m
  // high in the rock, two mid fifth-century texts and slots for plaques.
  loveNiches(k){
    const niches=[[-3.9,1.5,.34,.46],[-3.2,1.9,.5,.8],[-2.35,1.55,.26,.34],[-1.7,2.05,.42,.55],[-1.05,1.4,.3,.36],[.35,1.95,.62,.76],[1.25,1.5,.28,.4],[1.8,2.1,.44,.6],[2.65,1.6,.36,.5],[3.4,1.95,.3,.42],[3.95,1.45,.22,.3]];
    const panel=[[-.95,.9,.86,.3],[2.2,.98,.8,.28]];
    cliff(k,10.4,4.4,(x,y)=>{
      for(const [u,v,w,h] of niches){const a=Math.abs(x-u),b=y-v;if(a<w/2&&b>0&&b<h-(a>w*.28&&w>.4?w*.16:0))return .24}
      for(const [u,v,w,h] of panel)if(Math.abs(x-u)<w/2&&Math.abs(y-v)<h/2)return -1;
      return 0;
    },{step:.055,bulge:.42,depth:1.5,seed:4});
    write(k,'ΤΟΙΕΡΟΤΙΗΕΗΕΟΡΤΕ',[-.95,.98,-.115],{size:.072,columns:8});write(k,'ΑΦΡΟΔΙΤΕΣ',[2.2,.98,-.115],{size:.07});
    for(const [i,[u,v,w,h]] of niches.entries())if(i%3!==2){k.box(w*.7,h*.7,.035,marble,[u,v+h*.36,-.05],[-.08,0,0]);k.box(w*.5,.02,.006,i%2?red:blue,[u,v+h*.6,-.03])}
    k.box(3,.2,.5,rock,[-2.6,1.1,.32]);for(let i=0;i<9;i++)if(i%4)k.box(.24,.34,.03,i%2?marble:clay,[-3.9+.32*i,1.36,.34],[-.06,0,0]);
  },
  loveAltar(k){k.box(1.3,.3,1,rock,[0,.05,0],[0,.06,0]);k.box(.9,.5,.62,rock,[0,.44,0],[0,.04,0]);embers(k,0,.69,0,.24);for(const [x,z] of [[-.5,.3],[.46,.34],[.5,-.2]])dove(k,x,.2,z,x*3);swag(k,[-.46,.62,.33],[.46,.62,.33],.09)},
  // The shrine of the Nymph, an oval yard full of wedding jars.
  nymphe(k){
    const a=4.7,b=3.7,n=24;
    for(let i=0;i<n;i++){
      const t=(i+.5)/n*tau,x=Math.cos(t)*a,z=Math.sin(t)*b;if(Math.abs(t-Math.PI/2)<.17)continue;
      const l=1.17*Math.hypot(Math.sin(t)*a,Math.cos(t)*b)*tau/n/1.1,turn=Math.atan2(-Math.cos(t)*b,-Math.sin(t)*a);
      for(let r=0;r<4;r++){let s=-l/2;while(s<l/2-.05){const w=Math.min(l/2-s,k.rng.range(.34,.62)),v=k.rng.range(.82,1.15);k.box(w-.012,.335,.46+k.rng.range(-.03,.03),lime.map(c=>c*v),[x+Math.cos(turn)*(s+w/2),.02+.34*r,z-Math.sin(turn)*(s+w/2)],[0,turn,k.rng.range(-.02,.02)]);s+=w}}
      k.box(l,.1,.58,lime,[x,1.24,z],[0,turn,0]);k.box(l,1.6,.4,soot,[x,-.7,z],[0,turn,0]);
    }
    // The old altar of small unworked stones.
    for(let i=0;i<46;i++){const r=i<24?0:i<38?1:2,q=i*2.4,d=(.82-.2*r)*Math.sqrt(k.rng.range(.15,1));k.ball(k.rng.range(.13,.2),rock,[Math.cos(q)*d*1.2,.1+.2*r,Math.sin(q)*d*.8-.7],[1.2,.75,1],[q,q,0],1)}
    embers(k,0,.62,-.7,.3);
    for(let i=0;i<34;i++){const t=Math.PI*(1.02+.96*i/33),d=k.rng.range(.78,.86);loutrophoros(k,Math.cos(t)*a*d,Math.sin(t)*b*d,k.rng.range(.42,.88),i%5===4?1:0,k.rng.range(-1,1))}
    for(let i=0;i<26;i++){const t=k.rng.range(-.6,3.8),d=k.rng.range(.7,.84);k.box(k.rng.range(.05,.13),.014,k.rng.range(.05,.1),i%3?clay:soot,[Math.cos(t)*a*d,.02,Math.sin(t)*b*d],[k.rng.range(-.2,.2),t*3,0])}
  },
  nympheHoros(k){boundary(k,'ΗΟΡΟΣΗΙΕΡΟΝΥΜΦΕΣ',5,{h:1.02,w:.4,size:.052})},
  // Amynos the healer. Athenische Mitteilungen 21 (1896), pp. 287-290:
  // a well 4.10 m deep, a plastered basin and a table with two snakes.
  amynosWell(k){
    k.turn([[.62,-.1],[.78,-.1],[.78,.62],[.84,.66],[.84,.78],[.58,.78],[.55,.6],[.55,-.1]],poros,[0,0,0],[],28);k.add(new CylinderGeometry(.55,.55,.02,24),soot,[0,.08,0]);
    for(const s of [-1,1])k.rod([s*.95,0,0],[s*.8,1.95,0],.05,wood,7);k.rod([-.95,1.9,0],[.95,1.9,0],.045,wood,7);k.cord([[0,1.9,0],[.02,1.2,0],[0,.86,.02]],.013,linen,8,5);
    k.turn([[0,0],[.12,0],[.17,.22],[.16,.24],[.1,.02]],pale,[.02,.62,.02],[],14);
    k.box(1.9,.5,1.2,plaster,[-2.15,.12,0]);k.as('water',()=>k.box(1.6,.03,.9,clear,[-2.15,.345,0]));for(const [x,z,w,d] of [[0,.53,1.9,.14],[0,-.53,1.9,.14],[.88,0,.14,1.2],[-.88,0,.14,1.2]])k.box(w,.16,d,plaster,[-2.15+x,.42,z]);
    k.cord([[-1.2,.44,.1],[-.95,.5,.1],[-.72,.62,.05]],.06,poros,6,8);
  },
  snakeTable(k){
    k.box(1.5,.12,.72,marble,[0,.84,0]);k.box(1.56,.05,.78,marble,[0,.91,0]);for(const s of [-1,1]){k.box(.16,.8,.6,marble,[s*.6,.4,0]);k.box(.26,.1,.7,marble,[s*.6,.02,0])}
    for(const s of [-1,1]){const p=[];for(let i=0;i<=18;i++){const t=i/18,a=t*9;p.push([s*(.3+.13*Math.cos(a)*(1-t*.7)),.05+t*.62,.12+.13*Math.sin(a)*(1-t*.7)])}k.cord(p,.028,hard,44,7);const e=p.at(-1);k.ball(.042,hard,[e[0],e[1]+.02,e[2]+.03],[.8,.7,1.4])}
    bowl(k,-.4,.94,.05,.11);for(let i=0;i<4;i++)k.ball(.05,[.45,.3,.14],[.1+.12*i,.96,.03*(i%2)],[1.2,.55,1]);jug(k,.55,.94,-.1,.2);
  },
  healing(k){
    // Marble slabs and clay limbs, given in thanks, on posts along the wall.
    for(let i=0;i<5;i++){const x=-2.2+1.1*i;k.box(.16,1.0,.14,marble,[x,.475,0]);k.box(.24,.055,.19,marble,[x,1.002,0]);
      // The slabs on the posts are carved ones (base-reliefs.js); a clay limb hangs under some.
      if(i%2)k.rod([x-.02,.62,.085],[x+.02,.86,.085],.022,buff,8,.016)}
  },
  // Aphrodite Pandemos and Persuasion, below the Nike bastion. Paus. 1.22.3.
  pandemosAltar(k){k.box(2.2,.16,1.6,lime,[0,.02,0]);moulded(k,1.5,.9,.96,.1,marble,[0,0],{paint:blue});embers(k,0,1.07,0,.3);for(const [x,y,z] of [[-.66,1.07,.32],[.62,1.07,-.3],[.9,.1,.55],[1.05,.1,.2],[-1.0,.1,.6]])dove(k,x,y,z,x*4);swag(k,[-.8,1.0,.48],[.8,1.0,.48],.16)},
  // Ge and Demeter of the Green Shoots shared a precinct with no building.
  greenAltar(k){k.box(1.5,.14,1.2,lime,[0,.02,0]);moulded(k,.95,.7,.62,.09,poros);bowl(k,-.2,.72,.05,.14);k.basket(.16,.14,[.27,.175,.078],[.22,.71,0],{fill:[.52,.39,.17],lump:.02});for(let i=0;i<22;i++){const x=-1.1-.3*k.rng.random(),z=k.rng.range(-.4,.4);k.rod([x,0,z],[x+k.rng.range(-.08,.08),k.rng.range(.45,.75),z],.006,[.42,.35,.1],3)}wreath(k,0,.45,.37,.15)},
  geHoros(k){boundary(k,'ΗΟΡΟΣΓΕΣ',5,{h:.8})},
  // Altar of Aphrodite Ourania. Hesperia 53 (1984), pp. 24-33: sill 5.08 by
  // 2.40 m, a broad step on the west for the priest, body 4.42 by 1.585 m
  // of island marble, painted palmettes on the gabled ends.
  ouraniaAltar(k){
    k.box(5.08,.5,2.4,hard,[0,.02,0]);for(let i=1;i<4;i++)k.box(.008,.005,2.4,soot,[-2.54+1.27*i,.272,0]);
    // The model stands with its long side along x. The priest's step is at +z.
    const z=-.29;moulded(k,4.31,1.475,1.28,.27,island,[0,z],{foot:.15,crown:.16,out:.055,paint:blue});
    for(let i=1;i<4;i++){k.box(.006,.95,.006,soot,[-2.155+1.077*i,.9,z+.739]);k.box(.006,.95,.006,soot,[-2.155+1.077*i,.9,z-.739])}
    k.box(4.1,.06,1.3,ash,[0,1.55,z]);embers(k,-.4,1.57,z,.5);embers(k,1.1,1.57,z+.1,.36);
    for(const s of [-1,1]){
      const x=s*2.07;k.box(.17,.72,1.5,island,[x,1.9,z]);
      const g=new BufferGeometry(),h=.36,w=.82,v=[];
      for(const e of [-1,1]){const q=x+e*.085;e>0?v.push(q,2.26,z+w,q,2.26,z-w,q,2.26+h,z):v.push(q,2.26,z-w,q,2.26,z+w,q,2.26+h,z)}
      g.setAttribute('position',new BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();k.add(g,island);
      for(const e of [-1,1])k.box(.2,.06,Math.hypot(h,w)+.05,island,[x,2.26+h/2+.02,z+e*w/2],[e*Math.atan2(h,w),0,0]);
      palmette(k,x,2.26+h,z,.32,Math.PI/2);for(const e of [-1,1])palmette(k,x,2.24,z+e*w,.22,Math.PI/2);
      for(let i=0;i<5;i++)k.box(.012,.07,.16,i%2?red:blue,[x+s*.086,2.2,z-.6+.3*i]);
    }
    swag(k,[-1.8,1.5,z+.8],[0,1.5,z+.8],.2);swag(k,[0,1.5,z+.8],[1.8,1.5,z+.8],.2);
  },
  // The ancestors' ground that no one may enter, Kerameikos. IG I3 1066.
  tritoHoros(k){boundary(k,'ΗΟΡΟΣΗΙΕΡΟΤΡΙΤΟΠΑΤΡΕΟΝΑΒΑΤΟΝ',6,{h:1.05,w:.42,size:.048})},
  ancestors(k){
    // Untouched ground: a pit for poured offerings and stones from the field.
    k.turn([[.3,.02],[.52,.02],[.55,.1],[.42,.14],[.3,.1]],lime,[0,0,0],[],18);k.add(new CylinderGeometry(.31,.31,.02,16),soot,[0,.03,0]);
    for(let i=0;i<13;i++){const a=i*2.4,d=1+.2*i;k.ball(k.rng.range(.09,.2),rock,[Math.cos(a)*d,.03,Math.sin(a)*d*.8],[1.2,.6,1],[a,a,0],1)}
    jug(k,.7,0,.35,.24);jug(k,-.62,0,.44,.2,soot);bowl(k,.3,0,.72,.1);
  },
  // Pythion. The altar of the younger Peisistratus still stood with its text
  // (Thuc. 6.54, IG I3 948). The crown block is .59 deep and .185 high.
  pythionAltar(k){
    for(let i=0;i<2;i++)k.box(5.4-.6*i,.22,3.2-.6*i,poros,[0,.02+.22*i,0]);
    moulded(k,4,1.72,1.1,.35,marble,[0,0],{crown:.185,foot:.12,out:.06,paint:blue});
    const text=['ΜΝΕΜΑΤΟΔΕΗΕΣΑΡΧΕΣΠΕΙΣΙΣΤΡΑΤΟΣΗΙΠΠΙΟΗΥΙΟΣ','ΘΕΚΕΝΑΠΟΛΛΟΝΟΣΠΥΘΙΟΕΝΤΕΜΕΝΕΙ'];
    text.forEach((t,i)=>write(k,t,[i?-.42:0,1.36-.052*i,.924],{size:.034,gap:2.3}));
    embers(k,0,1.46,0,.5);blood(k,.9,1.22,.93,.7,.8,.355);for(const x of [-1.5,1.5])wreath(k,x,.95,.87,.16);
  },
  // Tripods won by choruses at the Thargelia, each on its own base.
  tripodRow(k){for(let i=0;i<6;i++){const x=-5+2*i,h=1.5+.35*hash3(i,3,7);moulded(k,.9,.9,.62+.3*hash3(i,1,2),0,i%3?marble:poros,[x,0]);const y=.62+.3*hash3(i,1,2);coarse(()=>tripod(k,x,0,h,y),.6);lines(k,.62,.1,[x,y-.22,.452],.036)}},
  // Four columns on a base: the open shrine of Herakles seen on Attic reliefs.
  heraklesShrine(k){
    for(let i=0;i<3;i++)k.box(3.6-.5*i,.24,3.2-.5*i,i?marble:poros,[0,.02+.24*i,0]);
    for(const s of [-1,1])for(const e of [-1,1])doric(k,s*1.02,e*.82,2.75,.16,marble,.62);
    for(const e of [-1,1])k.box(2.5,.28,.36,marble,[0,3.51,e*.82]);for(const s of [-1,1])k.box(.36,.28,1.3,marble,[s*1.02,3.51,0]);k.box(2.56,.05,2.06,red,[0,3.67,0]);
    // The club and lion skin on the base, as at a table laid for the hero.
    k.box(1.1,.5,.75,marble,[0,.86,0]);k.rod([-.32,1.12,.1],[.4,1.75,-.12],.035,wood,8,.085);for(let i=0;i<8;i++)k.ball(.03,wood,[-.1+.06*i,1.32+.055*i,-.02],[1,1,1.3]);
    k.box(.8,.04,.62,ochre,[0,1.13,0]);k.box(.34,.4,.04,ochre,[-.12,.94,.39]);k.ball(.1,ochre,[.42,1.2,.12],[1.1,.8,1.2],[],2);bowl(k,.05,1.16,.2,.12,bronze);
    write(k,'ΑΛΕΧΣΙΚΑΚΟ',[0,.75,.378],{size:.055});
  },
  // Rock-cut corner for the Mother at Agrai, with an image of Pan.
  motherRock(k){
    cliff(k,7,3.1,(x,y)=>Math.abs(x+1.7)<.42&&y>1&&y<1.95-(Math.abs(x+1.7)>.28?.12:0)?.28:Math.abs(x-1.2)<.3&&y>1.1&&y<1.7?.2:0,{seed:8,bulge:.35,depth:1,deep:1.5});
    cliff(k,4.4,2.7,null,{seed:12,bulge:.35,depth:.9,at:[-3.3,2],turn:Math.PI/2,deep:1.9});
    k.box(.5,.62,.05,marble,[-1.7,1.33,-.05],[-.05,0,0]);k.turn([[0,0],[.07,0],[.055,.12],[.045,.2],[.055,.24],[.02,.27]],marble,[-1.7,1.1,.02],[],12);k.ball(.036,marble,[-1.7,1.4,.02]);
    k.box(1.1,.09,.5,rock,[1.2,.96,.2]);
    k.ball(.62,rock,[-.2,-.42,1.2],[1.1,.7,.95],[0,.6,0],3);k.turn([[0,0],[.3,.01],[.34,.05],[.3,.075],[0,.06]],pale,[-.2,.02,1.2],[],22);k.turn([[0,0],[.29,.005],[.29,.01]],linen,[-.2,.08,1.2],[],22);
  },
  // Rock altar and marker of the Nymphs and the People. IG I3 1065.
  demosRock(k){
    cliff(k,4.6,1.7,(x,y)=>Math.abs(x)<.95&&y>.62&&y<1.16?-1:0,{seed:15,bulge:.3,depth:.9,deep:1.1});
    write(k,'ΗΙΕΡΟΝΝΥΜΦΟΝΔΕΜΟ',[0,1,-.115],{size:.1,columns:8});
    k.box(2.3,.8,1.3,rock,[0,-.33,1.7]);moulded(k,1.9,.95,.72,.07,lime,[0,1.7]);embers(k,.1,.79,1.7,.3);bowl(k,-.7,.79,1.7,.1);
  },
  // The spring under the plane tree, with small images. Plato, Phaedrus 230.
  spring(k){
    for(let i=0;i<20;i++){const a=i/20*tau;k.ball(k.rng.range(.2,.42),rock,[Math.cos(a)*1.55,.02,Math.sin(a)*1.1],[1.25,.7,1],[a,a*2,0],2)}
    k.add(new CylinderGeometry(1.45,1.45,.02,36),water,[0,.09,0],[],[1,1,.72]);
    k.box(.42,.5,.05,marble,[1.7,.34,-.9],[-.08,-.4,0]);
    for(let i=0;i<70;i++){const a=k.rng.random()*tau,d=k.rng.range(1.6,2.7),x=Math.cos(a)*d,z=Math.sin(a)*d*.8;k.rod([x,-.02,z],[x+k.rng.range(-.14,.14),k.rng.range(.16,.5),z+k.rng.range(-.1,.1)],.007,leaf,3,.001)}
  },
  // Public graves of the war dead on the Academy road (Thuc. 2.34), and the
  // lists beside them. Two poros courses under slabs, as found at Salaminos 35.
  warGrave(k){
    for(const s of [-1,1])for(let r=0;r<2;r++)for(let i=0;i<8;i++)k.box(1.24,.44,.42,poros,[-4.38+1.25*i,.45*r,s*.95]);
    for(const s of [-1,1])for(let r=0;r<2;r++)k.box(.42,.44,1.5,poros,[s*4.8,.45*r,0]);
    for(let i=0;i<9;i++)k.box(1.1,.2,2.5,lime,[-4.44+1.11*i,.77,0],[0,0,k.rng.range(-.004,.004)]);
    const pos=[],idx=[],nx=64,nz=18;
    const top=(x,z)=>{const e=Math.max(0,1-(x/4.75)**6),w=Math.max(0,1-(z/1.2)**2);return .84+.52*Math.sqrt(e*w)*(1+.35*(vnoise3(x*.8,z*1.3,3)-.5))+(vnoise3(x*3.1,z*3.3,7)-.5)*.09*e*w};
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=(i/nx-.5)*9.5,z=(j/nz-.5)*2.4;pos.push(x,top(x,z),z)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
    const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setIndex(idx);g.computeVertexNormals();k.add(g,earth,[],[],1,.09);
    for(let i=0;i<260;i++){const x=k.rng.range(-4.6,4.6),z=k.rng.range(-1.05,1.05),h=k.rng.range(.08,.26);k.rod([x,top(x,z)-.02,z],[x+k.rng.range(-.07,.07),top(x,z)+h,z+k.rng.range(-.06,.06)],.006,i%3?[.40,.33,.12]:leaf,3,.001)}
    for(let i=0;i<7;i++){const x=-3.9+1.3*i;i%2?lekythos(k,x,.88,1.18):wreath(k,x,.6,1.18,.17)}
  },
  // Ten slabs side by side, one to a tribe, tapering, on a common base.
  // Letters 12-17 mm, slabs 135-185 mm thick: Hesperia 33 (1964), pp. 16-21.
  warLists(k){
    const names=['ΕΡΕΧΘΕΙΔΟΣ','ΑΙΓΕΙΔΟΣ','ΠΑΝΔΙΟΝΙΔΟΣ','ΛΕΟΝΤΙΔΟΣ','ΑΚΑΜΑΝΤΙΔΟΣ','ΟΙΝΕΙΔΟΣ','ΚΕΚΡΟΠΙΔΟΣ','ΗΙΠΠΟΘΟΝΤΙΔΟΣ','ΑΙΑΝΤΙΔΟΣ','ΑΝΤΙΟΧΙΔΟΣ'];
    k.box(7,.3,1.3,poros,[0,.02,0]);k.box(6.5,.3,.62,marble,[0,.3,0]);
    for(let i=0;i<10;i++){
      const x=-2.835+.63*i,host=tapered(k,.62,.55,1.52,.14,marble,[x,.445,0]);
      write(k,names[i],[x,1.79,.072],{size:.026});lines(k,.5,1.02,[x,1.72,.072],.024,2,{host,page:'names'});
    }
    // A carved band of arms along the top: shields, helmets and spears.
    k.box(6.36,.5,.15,marble,[0,2.2,0]);k.box(6.5,.09,.22,marble,[0,2.49,0]);k.box(6.38,.4,.012,blue,[0,2.2,.074]);
    for(let i=0;i<13;i++){const x=-2.88+.48*i;if(i%2){k.turn([[0,.035],[.12,.03],[.16,.008],[.175,0]],marble,[x,2.19,.078],[Math.PI/2,0,0],24);k.ball(.03,gold,[x,2.19,.11],[1,1,.5])}
      else{k.ball(.085,marble,[x,2.18,.09],[.9,1.05,.5],[],2);k.box(.03,.12,.05,marble,[x,2.12,.115]);k.cord([[x-.1,2.24,.1],[x,2.33,.11],[x+.11,2.21,.1]],.022,red,8,5)}
      k.rod([x+.2,2.0,.085],[x+.27,2.41,.085],.009,marble,5)}
    for(const x of [-2.2,.4,2.5])wreath(k,x,.35,.36,.15);for(const x of [-1.3,1.4])lekythos(k,x,.17,.5);
  },
  demosHoros(k){boundary(k,'ΣΕΜΑ',4,{h:.8,w:.42,size:.07})},
  // The pit of the condemned: a fenced quarry cleft (Xen. Hell. 1.7.20).
  quarryCleft(k){
    // One rock shoulder with a cut through it, squared where stone was taken.
    const nx=96,nz=104,pos=[],idx=[],W=9.4,D=10.4;
    const top=(x,z)=>{
      const e=1-Math.hypot(x/(W/2)+.12*(vnoise3(z*.7,1,29)-.5),(z+.6)/(D/2)+.12*(vnoise3(x*.7,2,29)-.5));if(e<=0)return -.7;
      // Slabs that dip one way, broken across at uneven steps.
      const dip=x*.33+z*.16+vnoise3(x*.5,z*.5,31)*2.4,slab=Math.floor(dip*1.25)/1.25*.75+dip*.25;
      const y=-.6+Math.min(1,e*3)*(.6+.95+.62*slab+vnoise3(x*2.3,z*2.3,33)*.42+vnoise3(x*6,z*6,35)*.12);
      const side=1.25+.34*Math.floor(vnoise3(z*.9,x>0?1:7,39)*3)/3,t=Math.min(1,Math.max(0,(Math.abs(x)-side)/.16)),back=Math.min(1,Math.max(0,(-z-3.7)/.25));
      return -.2+Math.max(t,back)*(y+.2);
    };
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=(i/nx-.5)*W,z=(j/nz-.5)*D;pos.push(x,top(x,z),z)}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)}
    let g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals();k.add(g,rock,[],[],1,.06);
    k.box(2.2,.03,7.2,soot,[0,.03,-.2]);
    for(let i=0;i<24;i++){const x=k.rng.range(-1,1),z=k.rng.range(-3.4,3.4);k.ball(k.rng.range(.07,.2),rock,[x,.04,z],[1.3,.7,1],[i,i*2,0],0)}
    for(let i=0;i<7;i++)k.rod([-1.5+.5*i,-.2,4.6],[-1.5+.5*i,1.6+.1*(i%2),4.6],.05,bark,6);for(const y of [.5,1.25])k.rod([-1.8,y,4.66],[1.8,y,4.66],.045,wood,6);
  },
  // A panel's court: benches, two speakers' stones, the voting table.
  jury(k){
    for(const [i,z] of [-5.4,-4.3,-3.2,-2.1].entries())for(const s of [-1,1])benchRow(k,6.2,s*3.8,.22*(3-i),z);
    for(const s of [-1,1])for(let i=0;i<4;i++)benchRow(k,5.2,s*(7.3-.95*i),0,2.4,Math.PI/2);
    for(let i=0;i<3;i++)k.box(15,.22,1.1,earth,[0,.0+.22*(2-i)-.02,-5.4+1.1*i]);
    for(const s of [-1,1]){k.box(1.5,.36,1.2,lime,[s*1.9,.12,1.6]);k.box(1.1,.1,.4,lime,[s*1.9,.02,2.4])}
    k.box(3,.4,1.3,poros,[0,.12,5]);k.box(1.5,.07,.6,pale,[0,.98,4.9]);for(const x of [-.6,.6])k.box(.08,.65,.5,wood,[x,.64,4.9]);k.box(.6,.46,.5,wood,[-1.05,.55,5.3]);k.box(.6,.7,.08,wood,[-1.05,1,5.5]);
    // Two urns, one bronze, one of wood, and the ballots beside them.
    for(const [x,c] of [[-.4,bronze],[.35,wood]]){k.turn([[0,0],[.13,0],[.2,.18],[.19,.32],[.12,.4],[.14,.44],[.1,.44]],c,[x,1.015,4.9],[],18)}
    for(let i=0;i<14;i++)k.turn([[0,0],[.028,.002],[.028,.008],[0,.01]],bronze,[-.05+.04*(i%4),1.017+.01*(i%3),5.05-.05*(i>>2)],[],9);
    // The water clock: a filled jar above, an empty one below.
    k.box(.4,.55,.4,lime,[2.9,.24,3.6]);k.turn([[0,0],[.13,0],[.19,.24],[.18,.26],[.1,.02]],clay,[2.9,.52,3.6],[],16);k.turn([[0,0],[.13,0],[.19,.24],[.18,.26],[.1,.02]],clay,[2.9,0,3.98],[],16);k.cord([[2.9,.56,3.8],[2.9,.5,3.92],[2.9,.26,3.98]],.006,water,8,4);
    // Reed mats and cushions on the benches, staves and cloaks left at a place,
    // and the rail that keeps the public back (Ar. Wasps 386, 552, 830).
    for(const [i,z] of [-5.4,-4.3,-3.2,-2.1].entries())for(const s of [-1,1])for(let j=0;j<5;j++)if((i*3+j*5+(s>0))%4){const x=s*3.8-2.5+1.24*j,y=.22*(3-i)+.462,c=[linen,[.42,.32,.15],wool,ochre,[.30,.33,.30]][(i+j+(s>0))%5];k.as('cloth',()=>k.box(.95,.022,.38,c,[x,y,z],[0,k.rng.range(-.05,.05),0]));if((i+j)%3===0){k.as('cloth',()=>k.box(.36,.09,.28,[wool,blue,linen][(i+j)%3],[x+.2,y+.05,z],[0,.3,.04]));k.rod([x-.35,.22*(3-i)-.2,z+.26],[x-.28,.22*(3-i)+.78,z+.16],.014,pale,6)}}
    for(const s of [-1,1]){for(let i=0;i<5;i++)k.box(.07,.98,.07,wood,[s*(1.25+1.35*i),.45,6.15]);for(const y of [.50,.92])k.box(5.5,.06,.05,wood,[s*3.95,y,6.15]);for(let i=0;i<4;i++)for(const e of [-1,1])k.rod([s*(1.29+1.35*i),e>0?.5:.92,6.15],[s*(2.56+1.35*i),e>0?.92:.5,6.15],.016,pale,5)}
    // Sealed jars that hold the papers of a case, by the clerk's seat.
    for(const [x,z] of [[-1.72,4.75],[-1.86,5.12],[1.62,4.55]]){k.turn([[0,0],[.10,0],[.17,.16],[.16,.28],[.11,.33],[.13,.36],[0,.37]],clay,[x,.02,z],[],16);k.box(.1,.012,.1,linen,[x,.385,z],[0,.4,0])}
    for(let i=0;i<4;i++)k.rod([.62+.05*i,1.045,4.72+.02*i],[.64+.05*i,1.045,5.02],.018,linen,8);
  },
  // Academy: a boundary stone of the sixth century, found in its place.
  akademosHoros(k){boundary(k,'ΗΟΡΟΣΤΕΣΗΕΚΑΔΕΜΕΙΑΣ',5,{h:1.1,w:.42,size:.055})},
  prometheusAltar(k){k.turn([[0,0],[1.1,0],[1.1,.16],[.84,.18],[.84,.3],[.7,.36],[.68,1],[.8,1.08],[.82,1.2],[0,1.2]],marble,[0,0,0],[],40);embers(k,0,1.2,0,.45);for(let i=0;i<4;i++){const a=i*tau/4+.4;k.rod([Math.cos(a)*1.3,0,Math.sin(a)*1.3],[Math.cos(a)*.86,1.15,Math.sin(a)*.86],.022,pale,6,.03);k.ball(.034,soot,[Math.cos(a)*.85,1.17,Math.sin(a)*.85],[1,1.4,1])}},
  marbleAltar(k){k.box(2.3,.18,1.6,lime,[0,.02,0]);k.box(2.2,.62,1.5,poros,[0,-.36,0]);moulded(k,1.6,.9,.98,.1,marble,[0,0],{paint:blue});for(const s of [-1,1])k.rod([s*.76,1.13,-.45],[s*.76,1.13,.45],.075,marble,14);embers(k,0,1.08,0,.32);blood(k,.1,1.06,.507,.8,.7,.115);swag(k,[-.85,1.02,.48],[.85,1.02,.48],.17);bowl(k,1,.12,.5,.1,bronze)},
  // Start of a running track: a grooved sill, posts and raked sand.
  trackStart(k){k.box(7.4,.14,.5,marble,[0,-.02,0]);for(const z of [-.09,.09])k.box(7.2,.006,.035,soot,[0,.053,z]);for(let i=0;i<6;i++)k.rod([-3.6+1.44*i,-.1,-.3],[-3.6+1.44*i,1.15,-.3],.035,pale,7);k.box(8.4,.3,2.6,sand,[0,-.12,1.5])},
  trackLane(k){k.box(8.4,.3,5,sand,[0,-.12,0]);for(const s of [-1,1])for(let i=0;i<3;i++)k.box(.18,.34,.18,lime,[s*4.3,0,-1.68+1.68*i])},
  // Water led in a stone channel between the trees. Plut. Cim. 13.8.
  channel(k){for(let i=0;i<9;i++)for(const s of [-1,1])k.box(1.16,.24,.2,poros,[-4.7+1.17*i,.04,s*.3]);k.as('water',()=>k.box(10.5,.03,.42,clear,[0,.075,0]));k.box(10.5,.3,.8,poros,[0,-.2,0]);for(let i=0;i<40;i++){const x=k.rng.range(-5,5),s=k.rng.random()<.5?-1:1;k.rod([x,0,s*.46],[x+k.rng.range(-.08,.08),k.rng.range(.1,.3),s*.5],.006,leaf,3,.001)}},
  lykeiosImage(k){moulded(k,.9,.8,.95,0,marble,[0,0],{paint:red});k.rod([-.38,.95,.1],[-.42,2.5,.06],.02,wood,7);for(let i=0;i<14;i++)k.ball(.04,leaf,[-.42+.07*Math.cos(i*2),2.1+.045*i,.06+.07*Math.sin(i*2)],[1.5,.5,.8],[0,0,i],0);write(k,'ΑΠΟΛΛΟΝΟΣ',[0,.55,.402],{size:.05})},
  // Turning post of an open race ground.
  turningPost(k){k.box(1.5,.3,1.5,lime,[0,.05,0]);k.turn([[0,0],[.34,0],[.34,.14],[.27,.18],[.21,2.6],[.31,2.72],[.3,2.84],[.1,3.1],[0,3.12]],marble,[0,.2,0],[],26);for(const y of [.9,1.7])k.turn([[.26,0],[.265,.1]],red,[0,y,0],[],26)},
  // Timber seats on the slope, for the theatre at Mounichia.
  stand(k){benchRow(k,3.9,0,0,0);k.box(4,.12,.8,earth,[0,-.02,.1])},
  scene(k){k.box(12,.1,4,earth,[0,0,0]);for(const [x,w] of [[-3.9,3.9],[3.9,3.9]])k.box(w,3,.14,pale,[x,1.5,0]);k.box(3.9,.8,.14,pale,[0,2.6,0]);for(let i=0;i<7;i++)k.box(.16,3.2,.2,wood,[-5.8+1.933*i,1.6,.06]);k.box(12.2,.2,.3,wood,[0,3.1,.02]);for(let i=0;i<4;i++)k.box(1.5,1.5,.02,[red,ochre,blue,red][i],[-4.85+(i>1?6.45:0)+1.93*(i%2),1.3,.085]);for(const s of [-1,1])k.box(.9,2.1,.06,wood,[s*.5,1.05,.02]);k.box(11.4,.16,3.6,clay,[0,3.35,-1.9],[-.1,0,0]);for(const s of [-1,1])k.box(.14,3,3.4,pale,[s*5.9,1.5,-1.8]);k.box(11.8,3,.14,pale,[0,1.5,-3.5])},
  // Bendis, the Thracian huntress, with her two spears. IG I3 136.
  bendisImage(k){moulded(k,.76,.66,.7,0,marble,[0,0],{paint:blue});for(const e of [0,.09])k.rod([.38+e,.7,.12],[.42+e,2.45,.04],.012,wood,6)},
  bendisDecree(k){slab(k,.62,1.35,.13,[0,0],{head:'ΒΕΝΔΙΔΟΣ'});wreath(k,0,.6,.09,.12)},
  // Small two-handled cups on a foot, given by girls to Artemis Mounichia.
  krateriskoi(k){k.box(3,.1,.5,lime,[0,.42,0]);for(const x of [-1.2,0,1.2])k.box(.24,.45,.4,lime,[x,.18,0]);for(let i=0;i<15;i++){const x=-1.36+.195*i,z=.09*(i%2?1:-1),h=.17+.04*(i%3);k.turn([[0,0],[h*.3,0],[h*.12,h*.25],[h*.34,h*.5],[h*.36,h*.75],[h*.44,h],[h*.38,h]],i%3?buff:clay,[x,.47,z],[],14);k.turn([[h*.365,0],[h*.37,h*.1]],soot,[x,.47+h*.6,z],[],14)}},
  sacredBasin(k){k.box(1.2,.16,1.2,lime,[0,.02,0]);k.turn([[0,0],[.3,0],[.27,.09],[.12,.18],[.105,.72],[.2,.8],[.52,.92],[.56,1],[.52,1.02],[.42,.94],[0,.88]],marble,[0,.1,0],[],32);k.add(new CylinderGeometry(.47,.47,.01,32),water,[0,1.075,0]);k.cord([[-.3,1.12,.4],[-.1,1.16,.5],[.2,1.1,.48]],.02,leaf,8,5)},
  piraeusHoros(k){boundary(k,'ΑΓΟΡΑΣΗΟΡΟΣ',6,{h:.9,w:.36,size:.042})},
  amazonStele(k){slab(k,.6,1.8,.16,[0,0],{head:'ΑΝΤΙΟΠΕΣ'});k.turn([[.24,0],[.25,.02],[0,.03]],marble,[0,1.12,.085],[Math.PI/2,0,0],24);k.rod([-.2,.75,.1],[.2,1.55,.1],.012,red,5)},
  zeusHearth(k){k.box(2,.12,1.4,rock,[0,.0,0]);embers(k,0,.06,0,.62);for(let i=0;i<12;i++){const a=i/12*tau;k.ball(.13,rock,[Math.cos(a)*.78,.1,Math.sin(a)*.6],[1.2,.8,1],[a,a,0],1)}},
};
function kernos(k,x,y,z){
  k.turn([[0,0],[.075,0],[.05,.05],[.1,.11],[.105,.14],[.07,.17],[.075,.2],[.06,.2]],buff,[x,y,z],[],16);
  for(let i=0;i<9;i++){const a=i/9*tau;k.turn([[0,0],[.014,0],[.021,.024],[.017,.026]],buff,[x+Math.cos(a)*.118,y+.12,z+Math.sin(a)*.118],[],8)}
}
function lekythos(k,x,y,z,h=.38){k.turn([[0,0],[h*.13,0],[h*.12,h*.04],[h*.06,h*.07],[h*.16,h*.16],[h*.17,h*.58],[h*.15,h*.62],[h*.05,h*.7],[h*.045,h*.88],[h*.09,h*.97],[h*.07,h]],plaster,[x,y,z],[],16);for(const v of [.17,.55])k.turn([[h*.172,0],[h*.172,h*.03]],soot,[x,y+h*v,z],[],16);k.turn([[h*.093,0],[h*.1,h*.08],[0,h*.08]],soot,[x,y+h*.9,z],[],14)}
function dove(k,x,y,z,turn=0){const c=Math.cos(turn),s=Math.sin(turn);k.ball(.075,island,[x,y+.085,z],[.8,.72,1.35],[0,turn,0],2);k.ball(.036,island,[x+s*.085,y+.155,z+c*.085],[1,1,1.1],[],2);k.box(.05,.012,.13,island,[x-s*.13,y+.085,z-c*.13],[.12,turn,0]);k.box(.012,.012,.03,ochre,[x+s*.125,y+.152,z+c*.125],[0,turn,0])}

// Pieces with a size in their name, such as 'wall12x2.2' or 'shrine4x4.2x2.8'.
export function sized(name){
  const m=/^(wall|shrine|closed|solid|hall)([\d.]+)x([\d.]+)(?:x([\d.]+))?(?::([\w+-]+))?$/.exec(name);
  return m&&{what:m[1],a:+m[2],b:+m[3],c:+m[4],subjects:m[5]?.split('+')};
}
export function sizedModel(k,{what,a,b,c}){
  if(what==='wall')polygonalWall(k,a,b);
  else if(what==='hall')hall(k,a,b,c);
  else if(what==='shrine'||what==='closed')naiskos(k,a,b,c||2.7,{open:what==='shrine'});
  else k.box(.02,.02,.02,rock,[0,-.6,0]);
}
// Half sizes on the ground, for collisions and planting.
export const sanctuarySolid={marriagePicture:[1.4,.08],throneBase:[.75,.8],offeringTable:[.68,.34],worshippers:[1.15,.35],awning:[1.6,1.15],plaques:[1.25,.12],semnaiCleft:[4.1,1.1],statueBase:[.45,.4],tallBase:[.85,.8],lykosShrine:[.8,.45],aiakosAltar:[2.6,2],eleusinionAltar:[.85,1.65],longBase:[7.5,1],atticStelai:[4.7,.38],ritesBlocks:[1.15,.3],openBases:[2.6,.6],torches:[.9,.6],
  aristobouleImage:[.35,.3],porosAltar:[.78,1.05],loveNiches:[5.2,.8],loveAltar:[.65,.5],nympheHoros:[.25,.16],amynosWell:[1,.9],snakeTable:[.78,.4],healing:[2.5,.12],
  pandemosAltar:[1.1,.8],greenAltar:[.75,.6],geHoros:[.22,.14],ouraniaAltar:[2.54,1.2],tritoHoros:[.26,.17],ancestors:[.6,.6],pythionAltar:[2.7,1.6],tripodRow:[5.5,.46],
  heraklesShrine:[1.8,1.6],motherRock:[3.4,.7],demosRock:[2.2,.7],spring:[1.7,1.3],warGrave:[5.05,1.25],warLists:[3.5,.65],demosHoros:[.26,.17],quarryCleft:[3.8,4.8],
  jury:[7.4,5.8],akademosHoros:[.26,.17],prometheusAltar:[1.1,1.1],marbleAltar:[1.15,.8],trackStart:[3.7,.25],trackLane:[4.2,2.5],channel:[5.3,.42],lykeiosImage:[.45,.4],
  turningPost:[.75,.75],stand:[2,.24],scene:[6,1.9],bendisImage:[.4,.35],bendisDecree:[.42,.2],krateriskoi:[1.5,.25],sacredBasin:[.6,.6],piraeusHoros:[.24,.15],amazonStele:[.41,.21],zeusHearth:[1,.7]};
// Read from farther off than a market stall.
export const sanctuaryReach={healing:110,parapet:200,hermStoa:260,semnaiCleft:190,aiakosAltar:200,worshippers:55,offeringTable:80,plaques:85,longBase:190,atticStelai:190,loveNiches:210,nymphe:190,ouraniaAltar:220,pythionAltar:200,tripodRow:200,heraklesShrine:230,motherRock:190,
  warGrave:240,warLists:240,quarryCleft:240,jury:190,trackLane:220,trackStart:220,stand:240,scene:300,turningPost:320};
// These lie on the ground or are walked into, and do not block the way.
export const sanctuaryOpen=new Set(['shrineApron','yardPaving','waitingShade','awning','worshippers','nymphe','jury','trackLane','trackStart','ancestors','quarryCleft','motherRock','demosRock','spring','channel']);
