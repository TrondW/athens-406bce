// What a jar in the street is made of. The jars by the house doors are drawn as
// sets, several in one piece (src/world/house-front-kit.js). Here a set is made
// once more with an ear on the kit, so that each jar knows which corners of the
// set are its own, how it stands and what outline it was thrown to.
//
// And its sherds: the wall of the jar cut along cracks, with the thickness of
// the wall and the raw clay in the break. Foot and neck stay whole, as they do
// in every heap of sherds that has been dug up.
import {BufferAttribute,BufferGeometry,CylinderGeometry,Euler,Matrix4,Vector3} from 'three';
import {standing,kit} from '../house-front-kit.js';
import {RNG} from '../../core/rng.js';

/** Sets with jars that stand free, and how many of them, counted from the end of the drawing. */
export const LOOSE={jars:5,pithos:1,washing:1};
/** From the points it was turned to: the outside only, foot to rim. */
export function outside(profile){
  let top=-1e9,at=0;profile.forEach(([,y],i)=>{if(y>top+1e-6){top=y;at=i}});
  const out=[];for(const [r,y] of profile.slice(0,at+1))if(r>1e-4||!out.length)out.push([Math.max(r,.004),y]);return out;
}
const count=(points,sides)=>6*sides*(points-1);
const cuts=new Map();
/** {geometry, jars:[{from,count,pose,outline,handles,colour,kind,lid}]} of one set. The numbers are those of live-fronts.js. */
export function cut(name,seed){
  const key=name+seed;if(cuts.has(key))return cuts.get(key);
  const k=kit(`front/${name}/${seed}`),log=[],{turn,cord}=k;
  k.turn=(profile,c,p=[0,0,0],r=[],sides=14)=>{log.push({turn:true,n:count(profile.length,sides),profile,c,p,r});return turn(profile,c,p,r,sides)};
  k.cord=(pts,r,c,n=14,sides=5)=>{log.push({n:6*n*sides,pts,r});return cord(pts,r,c,n,sides)};
  for(const f of ['box','rod','ball','basket'])if(k[f]){const old=k[f];k[f]=(...a)=>{log.push(null);return old(...a)}}
  standing[name].at(-1)(k);const geometry=k.done(),jars=[];let end=geometry.attributes.position.count,tail=[];
  for(const e of log.reverse()){
    if(!e||jars.length>=LOOSE[name])break;end-=e.n;tail.push(e);
    // A handle belongs to the body before it, and so does a lid that lies over the same foot.
    if(!e.turn||e.p[1]>.1)continue;
    const pose=new Matrix4().makeRotationFromEuler(new Euler(e.r[0]??0,e.r[1]??0,e.r[2]??0)).setPosition(...e.p),back=pose.clone().invert(),cords=tail.filter(t=>!t.turn);
    const handles=cords.map(t=>new Vector3(...t.pts[2]).applyMatrix4(back).toArray()),outline=outside(e.profile),h=outline.at(-1)[1];
    jars.push({from:end,count:tail.reduce((s,t)=>s+t.n,0),pose,outline,handles,cords:cords.map(t=>({r:t.r,pts:t.pts.map(p=>new Vector3(...p).applyMatrix4(back).toArray())})),colour:e.c,
      kind:handles.length?'amphora':h<.32?'pot':'jar',lid:tail.some(t=>t.turn&&t!==e),h});tail=[];
  }
  jars.reverse();const o={geometry,jars};cuts.set(key,o);return o;
}
/** The amphorae of the main streets: one geometry for all, thrown to an outline that can be read off its first row. */
export function reading(geometry){
  const p=geometry.attributes.position,profile=[];for(let i=0;i<p.count&&Math.abs(p.getX(i))<1e-5&&p.getZ(i)>-1e-6;i++)profile.push([p.getZ(i),p.getY(i)]);
  const handles=[1,-1].map(s=>[s*.190,.816,0]);
  return {outline:outside(profile),handles,cords:[1,-1].map(s=>({r:.018,pts:[[.167,.675],[.193,.733],[.190,.816],[.165,.845],[.13,.856],[.08,.847]].map(([x,y])=>[s*x,y,0])}))};
}

// ---- sherds ----
const mixed=(c,o,k)=>c.map((v,i)=>v+(o[i]-v)*k),RAW=[.50,.255,.125],CORE=[.30,.20,.14];
const forms=new Map();
/** Rings of points become faces. */
function net(){
  const at=[],col=[],nor=[],A=new Vector3(),B=new Vector3(),N=new Vector3();
  return {at,col,tri(a,b,c,k){
    A.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);B.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);N.crossVectors(A,B);if(N.lengthSq()<1e-14)return;N.normalize();
    for(const p of [a,b,c]){at.push(...p);const n=p.n??N.toArray();nor.push(...n);col.push(...k)}},
  done(centre){for(let i=0;i<at.length;i+=3){at[i]-=centre[0];at[i+1]-=centre[1];at[i+2]-=centre[2]}
    const g=new BufferGeometry();for(const [name,l] of [['position',at],['normal',nor],['color',col]])g.setAttribute(name,new BufferAttribute(new Float32Array(l),3));g.computeBoundingSphere();return g}};
}
/**
 * The pieces of one jar, each {geometry, at (its middle in the jar), points (corners for jar-body.js), size}.
 * A generator: one piece a step, so that nobody waits for it.
 */
export function* shatter({outline,cords=[],colour,h=outline.at(-1)[1]},seed='sherds'){
  const rng=new RNG(seed),thick=Math.max(.0055,Math.min(.013,h*.0165)),len=[0];for(let i=1;i<outline.length;i++)len.push(len[i-1]+Math.hypot(outline[i][0]-outline[i-1][0],outline[i][1]-outline[i-1][1]));
  const L=len.at(-1),belly=Math.max(...outline.map(p=>p[0])),find=s=>{let i=1;while(i<len.length-1&&len[i]<s)i++;const k=Math.max(0,Math.min(1,(s-len[i-1])/(len[i]-len[i-1]||1)));return [outline[i-1],outline[i],k]};
  const inner=mixed(colour,RAW,.35).map(v=>v*.82),edge=mixed(RAW,CORE,.30);
  // A point of the wall: s along the outline, t round it, `in` metres below the skin.
  const point=(s,t,below=0)=>{const [a,b,k]=find(s),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nr=(b[1]-a[1])/l,ny=-(b[0]-a[0])/l,r=Math.max(.001,a[0]+(b[0]-a[0])*k-nr*below),y=a[1]+(b[1]-a[1])*k-ny*below,p=[r*Math.sin(t),y,r*Math.cos(t)];p.n=[(below?-1:1)*nr*Math.sin(t),(below?-1:1)*ny,(below?-1:1)*nr*Math.cos(t)];return p};
  const flat=p=>{const o=[p[0],p[1],p[2]];return o};
  const finish=(g,corners)=>{const c=corners.reduce((s,p)=>[s[0]+p[0],s[1]+p[1],s[2]+p[2]],[0,0,0]).map(v=>v/corners.length),points=corners.map(p=>[p[0]-c[0],p[1]-c[1],p[2]-c[2]]);return {geometry:g.done(c),at:c,points,size:Math.max(...points.map(p=>Math.hypot(...p)))}};
  // The narrowest place above the belly is where a neck breaks off, a little unevenly.
  const wide=outline.findIndex(p=>p[0]===belly);let neck=wide;for(let i=wide;i<outline.length;i++)if(outline[i][0]<outline[neck][0]-1e-4&&outline[i][1]<h*.93)neck=i;
  let under=wide;while(under>0&&outline[under-1][0]>Math.max(outline[0][0]*1.25,belly*.40))under--;
  const s0=Math.max(L*.03,len[Math.max(0,under-1)]*.8+len[under]*.2),cutAt=neck>wide?len[neck]-(len[neck]-len[wide])*.30:L*.86;
  const ring=(from,to,jag,name)=>{ // a whole ring of the jar, broken on one side
    const g=net(),n=18,rows=Math.max(2,Math.min(7,Math.round((to-from)/.03))),j=Array.from({length:n},()=>rng.range(-1,1)*jag),line=[];
    for(let i=0;i<=rows;i++){const u=i/rows,row=[];for(let k=0;k<n;k++){const t=k/n*2*Math.PI,loose=name==='foot'?u:1-u,s=Math.max(.0001,Math.min(L,from+(to-from)*u+j[k]*loose));row.push([point(s,t),point(s,t,thick)])}line.push(row)}
    for(let i=0;i<rows;i++)for(let k=0;k<n;k++){const a=line[i][k],b=line[i][(k+1)%n],c=line[i+1][k],d=line[i+1][(k+1)%n];g.tri(a[0],b[0],d[0],colour);g.tri(a[0],d[0],c[0],colour);g.tri(a[1],d[1],b[1],inner);g.tri(a[1],c[1],d[1],inner)}
    for(const [row,up] of [[line[0],-1],[line[rows],1]]){const c=(up>0)===(name==='foot')?edge:colour;for(let k=0;k<n;k++){const a=row[k],b=row[(k+1)%n],p=[a[0],b[0],b[1],a[1]].map(flat);if(up>0){g.tri(p[0],p[1],p[2],c);g.tri(p[0],p[2],p[3],c)}else{g.tri(p[0],p[2],p[1],c);g.tri(p[0],p[3],p[2],c)}}}
    if(name==='foot'){const row=line[0],m=[0,row[0][0][1]+.002,0];for(let k=0;k<n;k++){g.tri(m,flat(row[(k+1)%n][0]),flat(row[k][0]),colour);g.tri([0,m[1]+thick,0],flat(row[k][1]),flat(row[(k+1)%n][1]),inner)}}
    else for(const c of cords)handle(g,c);
    const corners=[];for(const i of [0,rows])for(let k=0;k<n;k+=3)corners.push(line[i][k][0]);return finish(g,corners);
  };
  const handle=(g,{r,pts})=>{
    const n=9,m=6,line=[],T=new Vector3(),A=new Vector3(),B=new Vector3(0,0,1),at=u=>{const f=u*(pts.length-1),i=Math.min(pts.length-2,Math.floor(f)),k=f-i;return [0,1,2].map(j=>pts[i][j]+(pts[i+1][j]-pts[i][j])*k)};
    for(let i=0;i<=n;i++){const p=at(i/n),q=at(Math.min(1,(i+.5)/n)),o=at(Math.max(0,(i-.5)/n));T.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]).normalize();A.crossVectors(B,T).normalize();line.push(Array.from({length:m},(_,k)=>{const t=k/m*2*Math.PI,c=Math.cos(t),s=Math.sin(t),v=[p[0]+r*(A.x*c),p[1]+r*(A.y*c),p[2]+r*s];v.n=[A.x*c,A.y*c,s];return v}))}
    for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=line[i][k],b=line[i][(k+1)%m],c=line[i+1][k],d=line[i+1][(k+1)%m];g.tri(a,b,d,colour);g.tri(a,d,c,colour)}
  };
  yield ring(0,s0,Math.min(.012,s0*.2),'foot');yield ring(cutAt,L,.013,'neck');
  // The wall between them: cells about scattered points, cut out against each other.
  const H=cutAt-s0,R=belly*.86,N=Math.max(7,Math.min(12,Math.round(2*Math.PI*R*H/(.0105+h*.012)))),seeds=[];
  for(let i=0;i<N;i++){let best=null,far=-1;for(let k=0;k<14;k++){const p=[s0+H*rng.range(.06,.94),rng.range(0,2*Math.PI)];let near=1e9;for(const q of seeds){const t=Math.abs(((p[1]-q[1]+3*Math.PI)%(2*Math.PI))-Math.PI);near=Math.min(near,Math.hypot(p[0]-q[0],t*R))}if(near>far){far=near;best=p}}seeds.push(best)}
  for(const [s,t] of seeds){
    let cell=[[s0-s,-2.4*R],[cutAt-s,-2.4*R],[cutAt-s,2.4*R],[s0-s,2.4*R]];
    for(const [a,b] of seeds)for(const turn of [-2*Math.PI,0,2*Math.PI]){
      const x=a-s,y=(b-t+turn)*R;if(Math.hypot(x,y)<1e-6)continue;const k=(x*x+y*y)/2,next=[];
      for(let i=0;i<cell.length;i++){const p=cell[i],q=cell[(i+1)%cell.length],u=p[0]*x+p[1]*y-k,v=q[0]*x+q[1]*y-k;if(u<=0)next.push(p);if(u*v<0){const f=u/(u-v);next.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}}
      cell=next;if(cell.length<3)break;
    }
    if(cell.length<3)continue;
    // The cracks are not drawn with a ruler.
    const rim=[];for(let i=0;i<cell.length;i++){const p=cell[i],q=cell[(i+1)%cell.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<.004)continue;const n=Math.max(1,Math.round(l/.052));for(let k=0;k<n;k++){const f=k/n,j=k?rng.range(-.0055,.0055):0;rim.push([p[0]+(q[0]-p[0])*f+(q[1]-p[1])/l*j,p[1]+(q[1]-p[1])*f-(q[0]-p[0])/l*j])}}
    const mx=rim.reduce((o,p)=>o+p[0],0)/rim.length,my=rim.reduce((o,p)=>o+p[1],0)/rim.length,g=net(),K=2,rows=[];
    for(let k=1;k<=K;k++)rows.push(rim.map(([x,y])=>{const u=k/K,S=s+mx+(x-mx)*u,T=t+(my+(y-my)*u)/R;return [point(S,T),point(S,T,thick)]}));
    const mid=[point(s+mx,t+my/R),point(s+mx,t+my/R,thick)],n=rim.length;
    // Which way round the cell runs decides which side is out.
    let area=0;for(let i=0;i<n;i++){const p=rim[i],q=rim[(i+1)%n];area+=p[0]*q[1]-q[0]*p[1]}
    const face=(a,b,c,k)=>area>0?g.tri(a,c,b,k):g.tri(a,b,c,k);
    for(let i=0;i<n;i++){const j=(i+1)%n;face(mid[0],rows[0][i][0],rows[0][j][0],colour);face(mid[1],rows[0][j][1],rows[0][i][1],inner);
      for(let k=1;k<K;k++){const a=rows[k-1][i],b=rows[k-1][j],c=rows[k][i],d=rows[k][j];face(a[0],c[0],d[0],colour);face(a[0],d[0],b[0],colour);face(a[1],d[1],c[1],inner);face(a[1],b[1],d[1],inner)}
      const a=rows[K-1][i],b=rows[K-1][j],p=[a[0],b[0],b[1],a[1]].map(flat);face(p[0],p[3],p[2],edge);face(p[0],p[2],p[1],edge)}
    const corners=rows[K-1].filter((_,i)=>i%Math.max(1,Math.floor(n/6))===0).map(p=>p[0]);yield finish(g,corners);
  }
}
/** All of them at once, for whoever has no time to wait. */
export const pieces=(jar,seed)=>[...shatter(jar,seed)];

// ---- what was in it ----
const tiny=(name,make)=>{let g=forms.get(name);if(!g){const k=kit('jar/'+name);make(k);g=k.done();forms.set(name,g)}return g};
export const small={
  crumb:()=>tiny('crumb',k=>{k.ball(.011,RAW,[0,0,0],[1.2,.5,.9],[.3,.4,0],0)}),
  olive:()=>tiny('olive',k=>{k.ball(.0095,[.085,.075,.03],[0,0,0],[1,1.35,1],[],1)}),
  // A handful of grain that has run out into a flat heap, and single grains round it.
  grain:()=>tiny('grain',k=>{const c=[.55,.40,.17];k.ball(.17,c,[0,.002,0],[1.15,.20,.85],[0,.4,0],2);k.ball(.10,c,[.12,.0,.06],[1.2,.18,.9],[0,1,0],2);
    for(let i=0;i<150;i++){const a=i*2.4,d=.13+.20*Math.sqrt(k.rng.random());k.ball(.0042,i%4?c:[.42,.29,.11],[Math.cos(a)*d*1.15,.003,Math.sin(a)*d*.9],[1.8,.8,.9],[0,i,0],0)}}),
  figs:()=>tiny('figs',k=>{for(let i=0;i<7;i++)k.ball(.019,[.17,.095,.05],[.030*Math.cos(i*.9)*(i?1:0),.011,.030*Math.sin(i*.9)*(i?1:0)],[1.1,.55,1],[0,i,0],1);k.cord([[-.04,.012,0],[0,.026,.01],[.05,.006,.02]],.0016,[.30,.23,.12],8,4)}),
  olives:()=>tiny('olives',k=>{for(let i=0;i<9;i++)k.ball(.0098,[.085,.075,.03],[.024*Math.sqrt(i)*Math.cos(i*2.4),.009,.024*Math.sqrt(i)*Math.sin(i*2.4)],[1,1,1.3],[0,i,0],1)}),
  obol:()=>tiny('obol',k=>{k.turn([[0,0],[.0052,0],[.0060,.0010],[.0052,.0021],[0,.0024]],[.50,.50,.47],[0,0,0],[],10)}),
  // The ankle bone of a sheep, two of its four sides hollow.
  knucklebone:()=>tiny('knucklebone',k=>{const c=[.62,.53,.38];for(const [x,z] of [[-1,-1],[-1,1],[1,-1],[1,1]])k.ball(.0085,c,[x*.009,.008,z*.005],[1,1,.9],[],1);k.ball(.009,c,[0,.0075,0],[1.3,.7,.8],[],1)}),
  // A pyramid of baked clay with a hole for the warp.
  weight:()=>tiny('weight',k=>{k.add(new CylinderGeometry(.012,.026,.062,4),RAW,[0,.031,0],[0,.6,0]);k.ball(.0045,[.05,.04,.03],[0,.050,.0135],[1,1,.4],[],0)}),
  ring:()=>tiny('ring',k=>{k.cord(Array.from({length:9},(_,i)=>[.0095*Math.cos(i*Math.PI/4),.0016,.0095*Math.sin(i*Math.PI/4)]),.0016,[.42,.27,.09],24,5);k.ball(.0036,[.42,.27,.09],[.0095,.0028,0],[1,.6,1.3],[],1)}),
  ribbon:()=>tiny('ribbon',k=>{k.cord([[-.06,.004,0],[-.02,.007,.022],[.02,.005,-.012],[.05,.009,.018],[.08,.004,-.004]],.0045,[.30,.05,.045],22,3)}),
  scrap:()=>tiny('scrap',k=>{k.ball(.030,[.40,.19,.09],[0,.004,0],[1.2,.14,.85],[0,.3,0],1);for(let i=0;i<4;i++)k.box(.0016,.0006,.011,[.62,.50,.36],[-.015+.010*i,.0088,0],[0,.5*(i%2?1:-1),0])}),
  mouse:()=>tiny('mouse',k=>{const c=[.17,.13,.095];k.ball(.021,c,[0,.017,0],[.85,.8,1.55],[],1);k.ball(.012,c,[0,.018,.034],[.8,.8,1.25],[],1);for(const s of [-1,1])k.ball(.006,[.26,.17,.14],[s*.008,.029,.030],[.9,1,.4],[],0);k.cord([[0,.012,-.03],[.006,.006,-.055],[-.006,.004,-.085]],.0017,[.24,.16,.13],7,4)}),
  lizard:()=>tiny('lizard',k=>{const c=[.17,.17,.075];k.ball(.011,c,[0,.009,0],[.9,.55,2.6],[],1);k.ball(.008,c,[0,.010,.036],[.95,.6,1.5],[],1);k.cord([[0,.009,-.02],[.010,.006,-.055],[-.004,.004,-.095],[.006,.003,-.125]],.0035,c,10,4);for(const [x,z] of [[1,.016],[-1,.010],[1,-.016],[-1,-.022]])k.rod([x*.006,.007,z],[x*.022,.001,z+.007],.0022,c,4)}),
};
