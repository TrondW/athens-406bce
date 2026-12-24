// The north door of the Erechtheion, and the rock under the open coffer beside it.
//
// Known. The frame carries rosettes with a separate centre of metal; the lintel,
// its brackets and the cornice that stand today are later repairs (Schultz and
// Gardner, JHS 12, 1891, 1-16). A bracket is 2 ft 3 in high (British Museum,
// Smith 1892, no. 419). Through an opening in the pavement of the porch marks are
// seen in the rock, and the roof above them was left open too (Elderkin, Hesperia
// 10, 1941, 113-115; Pausanias 1.26.5; Strabo 9.1.16).
// Ours: the frame of 406 is drawn like its repair; the count of the rosettes, the
// line of the bracket, the palmette on it, and the depth and shape of the marks:
// three small hollows on a curve and one larger and rougher beside them.
import {Float32BufferAttribute,ShapeUtils,Vector2} from 'three';
import {MeshBuilder,surface,tube,lerp,box} from './geom.js';
import {rosette} from './coffers.js';

/** Frame of the door: half width and height of its opening, middle of the band of rosettes. */
export const doorway=Object.freeze({half:2.427/2,h:4.882,band:.174,front:.341});
/** The bracket: where it hangs, its thickness and height, and its two scrolls [out, down, radius]. */
export const bracket=Object.freeze({x:1.767,thick:.145,height:.686,head:[.26,.125,.125],foot:[.085,.606,.08]});

// Its front, from the wall over the head, down through the hollow and round the foot: [out, down].
let hollow;
const front=(()=>{
  const {head:[a,b,r],foot:[c,d,q],height}=bracket,line=[[0,0],[a*.5,0]];
  const arc=(x,y,k,from,to,n)=>{for(let i=0;i<=n;i++){const t=(from+(to-from)*i/n)*Math.PI/180;line.push([x+k*Math.cos(t),y-k*Math.sin(t)]);}};
  arc(a,b,r,90,-60,14);
  const p=line.at(-1),e=[c+q*.5,d-q*.866],u=[p[0]-.139,p[1]+.08],v=[e[0]-.087,e[1]-.05];
  hollow=[line.length,line.length+8];
  for(let i=1;i<9;i++){const t=i/9,s=1-t;line.push([0,1].map(k=>s*s*s*p[k]+3*s*s*t*u[k]+3*s*t*t*v[k]+t*t*t*e[k]));}
  arc(c,d,q,60,-90,12);
  line.push([0,height]);
  return line;
})();
// Distance run along the front, 0 to 1.
const run=(()=>{const r=[0];for(let i=1;i<front.length;i++)r.push(r[i-1]+Math.hypot(front[i][0]-front[i-1][0],front[i][1]-front[i-1][1]));return r.map(v=>v/r.at(-1));})();
/** Point of the front at t, 0 at the wall above and 1 at the wall below, with its outward direction. */
export function bracketFront(t){
  let i=1;while(i<run.length-1&&run[i]<t)i++;
  const k=(t-run[i-1])/(run[i]-run[i-1]),[a,b]=[front[i-1],front[i]],way=j=>{
    const p=front[Math.max(0,j-1)],q=front[Math.min(front.length-1,j+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,(p[0]-q[0])/l];};
  const m=way(i-1),n=way(i),o=[lerp(m[0],n[0],k),lerp(m[1],n[1],k)],l=Math.hypot(...o);
  return {z:lerp(a[0],b[0],k),y:-lerp(a[1],b[1],k),out:[o[0]/l,-o[1]/l]};
}

/** One bracket, its top at y0 and its back against z0. x: its middle. scroll: how finely the fillets on its sides are wound, 0 without them. */
export function doorBracket(mb,x,y0,z0,scroll=1){
  const h=bracket.thick/2,n=front.length;
  surface(mb,(u,v,o)=>{const p=bracketFront(v);o[0]=x+(2*u-1)*h*.985;o[1]=y0+p.y;o[2]=z0+p.z;},1,run.length-1,{vs:run,flip:true,aux:[.05,.4,.2,0]});
  const faces=ShapeUtils.triangulateShape(front.map(([z,y])=>new Vector2(z,-y)),[]);
  for(const s of [-1,1]){
    const ids=front.map(([z,y])=>mb.v(x+s*h*.985,y0-y,z0+z,s,0,0,[.25,0,.2,0]));
    for(const [a,b,c] of faces){
      const turn=(front[b][0]-front[a][0])*(front[a][1]-front[c][1])-(front[a][1]-front[b][1])*(front[c][0]-front[a][0]);
      if((turn>0)===(s<0))mb.t(ids[a],ids[b],ids[c]);else mb.t(ids[a],ids[c],ids[b]);
    }
    if(!scroll)continue;
    // The scrolls on its sides: a fillet along the front that winds into both eyes.
    const side=x+s*h,inset=.013,tail=[];
    const wind=(z,y,r,from,turns,way)=>Array.from({length:37},(_,i)=>{const t=i/36,q=lerp(r-inset,.013,t**.8),a=(from+way*360*turns*t)*Math.PI/180;return [z+q*Math.cos(a),y-q*Math.sin(a)];});
    const {head,foot}=bracket;
    tail.push(...wind(head[0],head[1],head[2],-60,2.2,1).reverse());
    for(let i=hollow[0];i<hollow[1];i++){const {out}=bracketFront(run[i]);tail.push([front[i][0]-out[0]*inset,front[i][1]+out[1]*inset]);}
    tail.push(...wind(foot[0],foot[1],foot[2],60,1.8,-1));
    tube(mb,(t,p)=>{const i=Math.min(tail.length-2,Math.floor(t*(tail.length-1))),k=t*(tail.length-1)-i;
      p[0]=side;p[1]=y0-lerp(tail[i][1],tail[i+1][1],k);p[2]=z0+lerp(tail[i][0],tail[i+1][0],k);},.0062,Math.round(tail.length*2*scroll),scroll<1?3:5);
  }
}

/** A round spot of one colour on the frame. */
function disc(b,[x,y,z],r,colour,lift){
  b.patch(colour,(u,v)=>{const a=-2*Math.PI*u;return [x+r*(1-v)*Math.sin(a),y+r*(1-v)*Math.cos(a),z+lift];},b.coarse?6:b.light?10:20,1);
}

/** Rosettes of the frame and the paint of the brackets, in the frame of the door (x along the wall, z out of it). */
export function doorDress(b,top){
  const {half,h,band,front:z}=doorway,x=half+band;
  const flower=(u,y)=>{
    const o={at:[u,y,z],t:[1,0,0],up:[0,1,0],out:[0,0,1]};
    if(b.coarse){disc(b,o.at,.081,'red',.001);disc(b,o.at,.066,'marble',.010);disc(b,o.at,.024,'gold',.018);return;}
    const fine=(nu,nv)=>b.light?{nu:2,nv:2}:{nu,nv};
    disc(b,o.at,.081,'red',.0012);
    rosette(b,{...o,r:.077,depth:.021,petals:12,colour:'marble',...fine(4,5),boss:0,round:true,ao:1.22,hollow:.45});
    rosette(b,{...o,at:[u,y,z+.010],r:.052,depth:.019,petals:8,phase:.5,colour:'marble',...fine(3,4),boss:0,round:true,ao:1.25,hollow:.5});
    // The metal centre.
    if(b.light)disc(b,[u,y,z+.021],.022,'gold',.010);
    else rosette(b,{...o,at:[u,y,z+.021],r:.024,depth:.012,petals:6,nu:2,nv:3,boss:.52,round:true,ao:1.1});
  };
  for(const s of [-1,1])for(let i=0;i<13;i++)flower(s*x,.28+i*(h-.50)/12);
  for(let i=-4;i<=4;i++)flower(i*.352,h+band);
  // The two lower courses of the cornice, returned to the wall.
  for(const s of [-1,1]){
    const o=s>0?{start:1}:{end:1};
    b.run('egg',s*1.85,h+.332,.2232,s*Math.PI/2,.4465,.088,{shape:'ovolo',depth:.024,...o});
    b.run('kyma',s*1.87,h+.421,.2457,s*Math.PI/2,.4915,.098,{shape:'cyma',depth:.03,...o});
  }
  if(b.coarse)return;
  const {thick,head,foot}=bracket,leaf=b.light?[2,3]:[4,6],eye=b.light?{petals:5,nu:1,nv:2}:{petals:6,nu:2,nv:3};
  for(const s of [-1,1]){
    const cx=s*bracket.x;
    // Pearl strings down the two edges of the front.
    for(const e of [-1,1])b.along('bead',t=>{
      const p=bracketFront(.10+.80*t);
      return {at:[cx+e*(thick/2-.012)-.0095,top+p.y,p.z],up:[1,0,0],out:[0,p.out[1],p.out[0]]};
    },30,.019,{shape:'pearl',depth:.008,count:18});
    // A palmette standing in the hollow above the foot.
    b.patch('blue',(u,v)=>{const p=bracketFront(.765-.30*v),e=.0015;return [cx+(u-.5)*(thick-.046),top+p.y+p.out[1]*e,p.z+p.out[0]*e];},1,10,()=>.92);
    for(let k=-3;k<=3;k++){
      const turn=k*.34,long=.150-.012*k*k;
      b.patch('marble',(u,v)=>{
        const a=(2*u-1)*.0115*Math.sin(Math.PI*Math.min(1,.12+.84*v)**1.3),l=.012+long*v;
        const across=Math.sin(turn)*l+Math.cos(turn)*a,along=Math.cos(turn)*l-Math.sin(turn)*a;
        const p=bracketFront(.735-along/1.12),lift=.006+.011*Math.sin(Math.PI*v)*(1-(2*u-1)**2);
        return [cx+across*.62,top+p.y+p.out[1]*lift,p.z+p.out[0]*lift];
      },...leaf,(u,v)=>.85+.3*v);
    }
    // Gilt eyes.
    for(const w of [-1,1])for(const [z0,y0,r] of [head,foot])
      rosette(b,{at:[cx+w*(thick/2+.002),top-y0,z0],t:[0,0,-w],up:[0,1,0],out:[w,0,0],r:r*.17,depth:.010,...eye});
  }
}

const smooth=t=>{const v=Math.min(1,Math.max(0,t));return v*v*(3-2*v);};
// Hollows in the rock: middle, half axes, turn, depth. In half widths of the opening.
const marks=[[-.50,-.18,.19,.125,.9,.24],[-.12,.06,.18,.12,.6,.26],[.18,.42,.185,.125,.3,.23],[.50,-.36,.29,.17,.8,.18]];

/** Height of the living rock at (u,v), from -1 to 1 across the opening. */
export function rockAt(u,v){
  let y=.034*Math.sin(2.3*u+.7*v+.6)+.022*Math.sin(3.1*v-1.4*u+2.1)+.011*Math.sin(7.3*u+4.7*v)+.008*Math.sin(5.1*u-9.2*v+1.3)+.004*Math.sin(17*u+13*v);
  // A ledge along a bedding plane.
  y+=.045*smooth((u*.55-v+.25+.10*Math.sin(4*u+1))/.12);
  for(const [a,b,p,q,turn,deep] of marks){
    const c=Math.cos(turn),s=Math.sin(turn),x=((u-a)*c+(v-b)*s)/p,w=((v-b)*c-(u-a)*s)/q,ang=Math.atan2(w,x);
    const r=Math.hypot(x,w)*(1+.13*Math.sin(3*ang+a*9)+(p>.15?.16*Math.sin(5*ang+1):.05*Math.sin(5*ang)));
    y-=deep*(1-smooth((r-.52)/.62));
  }
  return y;
}

/** The pit under the pavement: walls of footing blocks and, as the result, the rock at depth y below the floor. */
export function markedRock(walls,a,y){
  const n=56,rock=new MeshBuilder();
  surface(rock,(u,v,o)=>{const p=2*u-1,q=2*v-1;o[0]=p*(a+.03);o[1]=y+rockAt(p,q);o[2]=q*(a+.03);},n,n,{flip:true,
    aux:(u,v)=>{const p=2*u-1,q=2*v-1,e=.06,m=(rockAt(p+e,q)+rockAt(p-e,q)+rockAt(p,q+e)+rockAt(p,q-e))/4-rockAt(p,q);return [Math.min(1,.25+Math.max(0,m)*14),Math.max(0,-m)*10,.4,0];}});
  // Two courses of the footing, their joints broken.
  const t=.12;
  for(const [k,[low,high]] of [[y-.12,-.40],[-.40,-.119]].entries())for(let side=0;side<4;side++){
    const cut=k?-.14:.20;
    for(const [lo,hi] of [[-a-(side%2?0:t),cut-.002],[cut+.002,a+(side%2?0:t)]]){
      const w=side<2?-1:1,near=w*a,far=w*(a+t),z=[Math.min(near,far),Math.max(near,far)];
      if(side%2)box(walls,[z[0],low+.002,lo],[z[1],high-.002,hi],.006,[.35,0,.4,0]);
      else box(walls,[lo,low+.002,z[0]],[hi,high-.002,z[1]],.006,[.35,0,.4,0]);
    }
  }
  // Grey stone with rusty veins, dark in the hollows and along the walls.
  const g=rock.geometry(),p=g.attributes.position,colour=[];
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)/(a+.03),v=p.getZ(i)/(a+.03),sunk=Math.max(0,-.045-rockAt(u,v)),edge=Math.max(Math.abs(u),Math.abs(v));
    const open=(1-.88*Math.min(1,sunk/.11))*(1-.35*smooth((edge-.72)/.28)),vein=Math.max(0,1-Math.abs(u*.8+v*.5-.12+.09*Math.sin(5*v+1))/.035);
    colour.push(...[1+.10*vein,1-.16*vein,1-.30*vein].map(c=>open*c));
  }
  g.setAttribute('color',new Float32BufferAttribute(colour,3));
  return g;
}
