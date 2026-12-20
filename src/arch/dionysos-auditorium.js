// South slope, local metres. +Z points to the stage. Pöhlmann (2020),
// p. 128 reports Papastamati's posthole grid. The later timber phase,
// precise splay, floor levels and fittings are interpretive. Keeping the
// straight runs inside the old arc leaves the neighbouring slope intact.
import {MeshBuilder,boxC} from './geom.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {mulberry32} from '../core/rng.js';

import {dionysosSeatingPlan,dionysosTerrace as apron} from './dionysos-plan.js';
export {dionysosSeatingPlan};
const {bowlCenterZ,axes,cos,halfStair,orchestraY,half}=dionysosSeatingPlan();
const tan=Math.tan(half);
const smooth=x=>{
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
};

// On the two side approaches feet compact the clay and kick lighter
// fines out onto the shoulders. Ease the tracks out before they reach
// the open playing floor or the joint with the stage apron.
export function orchestraTint(x,z){
  const u=Math.abs(x);
  const approach=smooth((u-11.6)/2.6)*smooth((27-u)/4.5);
  const drift=Math.sin(.78*x-.52*z)*Math.cos(.94*z+.36*x);
  const path=6.4+.43*Math.max(0,u-17)+.26*Math.sin(.65*x)+.31*drift;
  const offset=Math.abs(z-path);
  const edge=smooth((apron.front-z)/1.2)+smooth((u-apron.half)/1.8);
  const track=approach*Math.min(1,edge);
  const tread=track*(1-smooth((offset-.46)/1.35));
  const dust=track*(1-smooth(Math.abs(offset-1.96)/1.35));
  // A soft dark margin along the three banks. Keep this linear along
  // the shared splayed edge where the strips meet the coarse floor fan.
  const shade=Math.max(0,Math.min(1,(9.1-z)/6))*smooth(u/5)*(1-smooth((u-11.6)/3));
  const tone=1-.12*shade-.17*tread+.085*dust+.046*drift*track;
  return [tone,tone-.023*tread+.014*dust,tone-.042*tread+.029*dust];
}

// Each strip is a plank or a stone course. Cut the ends to the actual
// aisle lines and chamfer just the exposed nose instead of every edge.
function strip(mb,x0,x1,u1,u0,z0,z1,top,depth,wear=.007,front=true){
  const b=top-depth;
  const a=[x0,b,-z0],c=[x1,b,-z0],d=[u1,b,-z1],e=[u0,b,-z1];
  const f=[x0,top-wear,-z0],g=[x1,top-wear,-z0];
  // Keep a shallow bevel. The ground sampler discards faces steeper
  // than 39 degrees and a square-cut lip would expose the lower face.
  const inset=1.6*wear,t=inset/(z1-z0);
  const h=[x0+(u0-x0)*t,top,-z0-inset],i=[x1+(u1-x1)*t,top,-z0-inset];
  const j=[u1,top,-z1],k=[u0,top,-z1];
  mb.quadP(h,i,j,k);
  mb.quadP(f,g,i,h);
  if(front)mb.quadP(a,c,g,f);
  mb.quadP(a,e,d,c);
  mb.quadP(d,e,k,j);
  mb.quadP(e,a,f,k);
  mb.triP(f,h,k);
  mb.quadP(c,d,j,g);
  mb.triP(g,j,i);
}

function playingFloor(mb,p,ground,drawn){
  // The open south edge meets the stage apron at z=10.52 with a 35 mm
  // change of level. The side returns carry the two entrances to the slope.
  const r=p.tiers[0].rInner;
  const corner=a=>[r*Math.cos(a),orchestraY,bowlCenterZ-r*Math.sin(a)];
  const corners=[axes[0]-half,axes[1],axes[3],axes[4]+half].map(corner);
  corners.push([-11.36,orchestraY,9.1],[-11.36,orchestraY,apron.front+.02],
    [11.36,orchestraY,apron.front+.02],[11.36,orchestraY,9.1]);
  for(let i=0;i<corners.length;i++){
    const a=corners[i],b=corners[(i+1)%corners.length];
    mb.triP([0,orchestraY,bowlCenterZ],a,b);
    mb.quadP(a,[a[0],-1.20,a[2]],[b[0],-1.20,b[2]],b);
  }
  // The two side entrances cross the slope between the ends of the
  // stands and the stage terrace. Feather the fill into the hillside
  // over five metres, leaving a nearly level mouth beside the stage.
  for(const sign of [-1,1]){
    const [cornerX,,cornerZ]=corners[0];
    function surface(x,z){
      const dem=ground(sign*x,z),face=drawn(sign*x,z);
      // Match the actual sloping edge of the polygon rather than
      // approximating its end with a constant width.
      const inside=cornerX+(11.36-cornerX)*Math.min(1,Math.max(0,(z-cornerZ)/(9.1-cornerZ)));
      const u=x===11.36?inside:x;
      // Turn the north edge under the wing trestles. The walking line
      // immediately outside their rails crosses two coarse DEM triangles.
      const margin=Math.min(smooth((22.5-x)/5.6),smooth((z-1)/2),smooth((15.6-z)/5.1));
      // Beyond the paths let the outer field roll into the existing hill.
      // A short taper made a steep, dark crease behind the east entrance.
      const verge=Math.min(smooth((30-x)/6.5),smooth((z-1)/1.25),smooth((15.6-z)/2));
      const crown=.177+.014*Math.sin(1.27*x+.9*z);
      const base=Math.min(dem,face)-.09;
      // Ease the steep diagonals on each bank. The raw grid exceeds
      // the walker's slope limit at the upper ends of the paths.
      const run=Math.min(x,23.5);
      const grade=sign>0 ? 1.68+.45*(run-19.75)-.59*(z-5.25)
                         : 3.51+.47*(run-21.25)-.62*(z-3.1);
      // Leave enough fill above the ridge where the two diagonal grids
      // cross between sampled vertices.
      const path=Math.max(dem,face,grade)+.12;
      const y=base+(path-base)*verge+Math.max(0,crown-path)*margin;
      return [sign*u,x===11.36&&z>=cornerZ?orchestraY:y,z];
    }
    const xs=[11.36,12,13,14,15,16,apron.half,17.02,17.5,18.25,19,19.75,20.5,21.25,22,22.5,23,23.5,24,24.5,25,25.5,26,27,28,29,30];
    const zs=[1,1.65,2.25,2.7,cornerZ,3.55,4,4.65,5.25,6,7,8,9.1,9.9,apron.front,11,11.6,12.2,12.8,13.4,14,14.6,15.1,15.6];
    // Use the same normal on either side of each join in the fill.
    // The first column follows the splayed orchestra edge, so account
    // for its shift in X when taking the slope along Z.
    const grid=xs.map(x=>zs.map(z=>surface(x,z)));
    function vertex(i,j){
      const [x,y,z]=grid[i][j];
      if(i===0&&z>=cornerZ)return mb.v(x,y,z,0,1,0);
      const l=grid[Math.max(i-1,0)][j],r=grid[Math.min(i+1,xs.length-1)][j];
      const a=grid[i][Math.max(j-1,0)],b=grid[i][Math.min(j+1,zs.length-1)];
      const dx=(r[1]-l[1])/(r[0]-l[0]);
      const dz=(b[1]-a[1]-dx*(b[0]-a[0]))/(b[2]-a[2]);
      return mb.v(x,y,z,-dx,1,-dz);
    }
    for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
      if(zs[j-1]>=apron.front && xs[i-1]<apron.half)continue;
      // Split along the same diagonal as the core terrain. The reverse
      // cut dips below the ridge across the east entrance.
      if(sign>0)mb.q(vertex(i,j-1),vertex(i-1,j-1),vertex(i-1,j),vertex(i,j));
      else mb.q(vertex(i,j-1),vertex(i,j),vertex(i-1,j),vertex(i-1,j-1));
    }
  }
}

function staircase(m,rows,leg){
  const w=halfStair;
  let previous=orchestraY;
  for(const row of rows){
    const count=row.kind==='landing'?4:3,step=cos*row.depth/count;
    for(let n=0;n<count;n++){
      const y=previous+(row.seatTopY-previous)*(n+1)/count;
      const start=cos*row.rInner+n*step;
      strip(m.stairs,-w,w,w,-w,start,start+step,y,.09);
      for(const sign of [-1,1])leg(sign*(w-.112),start+step*.5,y-.216,step-.005);
      if(row.kind!=='landing')boxC(m.frame,0,y-.153,-start-.059,2*w,.126,.088);
    }
    previous=row.seatTopY;
  }
}

// At a change in bank direction the two flights meet on a shared
// centreline. The treads are cut in two so each nose follows its own row.
function elbow(m,rows,sign,leg){
  const w=halfStair/cos;
  let previous=orchestraY;
  for(const row of rows){
    const count=row.kind==='landing'?4:3,step=cos*row.depth/count;
    for(let n=0;n<count;n++){
      const y=previous+(row.seatTopY-previous)*(n+1)/count;
      const a=cos*row.rInner+n*step,b=a+step,f=sign*a*tan,g=sign*b*tan;
      const lo=sign>0?-w:0,hi=sign>0?0:w;
      strip(m.stairs,f+lo,f+hi,g+hi,g+lo,a,b,y,.09);
      leg((f+g-sign*w)*.5,(a+b)/2,y-.216,step-.005);
      if(row.kind!=='landing')strip(m.frame,f+lo,f+hi,g+hi-sign*(step-.08)*tan,
        g+lo-sign*(step-.08)*tan,a,a+.08,y-.09,.126,.001);
    }
    previous=row.seatTopY;
  }
}

// The ends of the pegs are pared from four sides. Leave the crown
// 3 mm proud and bury the edges just below the surface of the board.
function dowel(m,x,y,z){
  const d=.017,l=z-.0005,tip=[x,y,z+.003];
  const a=[x-d,y-d,l],b=[x+d,y-d,l],c=[x+d,y+d,l],e=[x-d,y+d,l];
  m.triP(a,b,tip);m.triP(b,c,tip);m.triP(c,e,tip);m.triP(e,a,tip);
}

// Trestles are cut to the hillside under each row. Their feet disappear
// into the ground. End boards meet above the flat heads of the bearers.
function bank(m,p,theta,index,ground,rnd){
  const ct=Math.cos(theta),st=Math.sin(theta);
  const localGround=(x,t)=>ground(x*st+t*ct,bowlCenterZ+x*ct-t*st);
  const A=halfStair;
  function leg(x,t,end,depth){
    // At the upper break in slope the drawn 4.69 m grid can sit over
    // a metre below the finer DEM. Extend those posts past both.
    const low=localGround(x,t)-(end>8 ? 1.25 : .62);
    if(end>low)boxC(m.frame,x,(low+end)*.5,-t,.135,end-low,.141,0,null,{top:false,bottom:false});
    boxC(m.frame,x,end+.063,-t,.16,.126,depth);
    return low;
  }
  staircase(m,p.rows,leg);
  for(const sign of [-1,1]){
    const corner=!(index===0&&sign===1||index===2&&sign===-1);
    if(corner)elbow(m,p.rows,sign,leg);
    for(const row of p.rows){
      const a=row.rInner*cos,b=a+row.depth*cos,top=row.seatTopY;
      const edge=t=>t*tan-(corner?A/cos:0);
      const length=edge(a)-A,centre=(a+b)*.5;
      const n=Math.ceil(length/(row.idx===0?1.32:2.31));
      const bearing=[A];
      for(let i=1;i<n;i++)bearing.push(A+length*i/n+(rnd()-.5)*.178);
      bearing.push(edge(a));

      if(row.idx){
        let lastX,lastLow;
        for(let i=0;i<=n;i++){
          const x=sign*(bearing[i]+(i===0 ? .076 : i===n ? -.068 : 0));
          const end=top-.202;
          const low=leg(x,centre,end,b-a-.028);
          if(row.kind!=='landing'){
            // A short batten behind each joint carries the footboard
            // up to the bearer. The end battens serve a single plank.
            const w=i===0||i===n?.144:.235;
            boxC(m.frame,x,top-.286,-a-.085,w,.214,.064,0,null,{top:false});
          }
          if(i>0 && end-lastLow>1.21){
            // Both ends must land on actual posts. Anchor to the front
            // face so the strut is visible through the lower opening.
            const span=Math.abs(x-lastX),rise=Math.min(end-lastLow-.81,1.09);
            const angle=Math.atan2(rise,span)*sign;
            m.frame.push().translate((x+lastX)/2,end-rise/2,-centre+.108).rotateZ(angle);
            boxC(m.frame,0,0,0,Math.hypot(span,rise),.083,.091);
            m.frame.pop();
          }
          lastX=x;
          lastLow=low;
        }
      }
      const count=row.idx===0?1:row.kind==='landing'?5:4;
      for(let i=0;i<n;i++){
        const left=bearing[i],right=bearing[i+1],terminal=i===n-1;
        const rightAt=t=>terminal?edge(t):right;
        for(let d=0;d<count;d++){
          const start=a+(b-a)*d/count,stop=a+(b-a)*(d+1)/count;
          const x=sign*left,u=sign*rightAt(start),v=sign*rightAt(stop);
          const [x0,x1,u1,u0]=sign>0?[x,u,v,x]:[u,x,x,v];
          if(!row.idx){
            strip(m.stone,x0,x1,u1,u0,start,stop,top,.195,.012);
            strip(m.base,x0,x1,u1,u0,start+.028,stop,top-.195,.78,.006);
            continue;
          }
          const finish=rnd()<.088?m.repair:rnd()<.42?m.worn:m.planks;
          // Neighbouring planks share a face beneath the chamfer.
          strip(finish,x0,x1,u1,u0,start,stop,top,.076,.005+.005*rnd(),d===0);
        }
        if(row.idx){
          // Front edge of the row and dark square end grain at the tenons.
          const x=sign*(left+right)/2;
          boxC(m.frame,x,top-.148,-a-.038,right-left-.006,.144,.076);
          if(row.kind!=='landing'){
            // Separate footboard held on the underframe, open below.
            // A staggered joint and a worn arris catch light at eye level.
            const mb=i%3===0?m.repair:m.frame;
            const w=(right-left-.012)/2;
            strip(mb,x-w,x+w,x+w,x-w,a+.006,a+.058,top-.2215,.201,.005);
            for(const peg of [left+.09,right-.09])
              dowel(m.pins,sign*peg,top-.309,-a-.006);
          }
          for(const peg of [left+.09,right-.09])
            dowel(m.pins,sign*peg,top-.142,-a);
        }
      }
    }
  }
}

function buildRail(m,{x,z,length,yaw,from,to,terminal}){
  const n=Math.ceil(length/2.19),span=length/n,rise=(to-from)/n;
  m.push().translate(x,0,z).rotateY(yaw);
  for(let i=0;i<n;i++){
    const start=i*span-length/2,level=from+rise*i;
    const height=rise ? 1.8 : 1.2;
    boxC(m,start,level-height/2,0,.108,height,.108);
    m.push().translate(start+span/2,level+rise/2,0).rotateZ(Math.atan2(rise,span));
    boxC(m,0,0,0,Math.hypot(span,rise),.093,.136,.009);
    m.pop();
  }
  if(terminal)boxC(m,length/2,to-.596,0,.108,1.20,.108);
  m.pop();
}

// Pass heightAt(east,south) returning metres above sea level. Nine batches
// in mb share site-local coordinates and can be iterated as MeshBuilders
// for the renderer or the bake. To place a vertex [u,v,w] in world space,
// rotate about Y by bearingToRotY(spec.bearingDeg) then translate by
// [spec.enu[0],heightAt(...spec.enu),spec.enu[1]].

export function buildDionysosAuditorium(heightAt){
  const p=dionysosSeatingPlan(),rnd=mulberry32(4060812);
  const mb=Object.fromEntries(['earth','stone','base','planks','worn','repair','frame','stairs','pins'].map(key=>[key,new MeshBuilder()]));
  const {enu:[x,z],bearingDeg}=MONUMENTS_406BCE.theatre_dionysus;
  const y=heightAt(x,z),yaw=bearingToRotY(bearingDeg),c=Math.cos(yaw),s=Math.sin(yaw);
  const ground=(u,v)=>heightAt(x+u*c+v*s,z-u*s+v*c)-y;
  // At the east entrance the coarse surface can be 45 cm above the
  // bilinear DEM. Reproduce the core mesh's actual NE–SW triangle split
  // here without requiring a second terrain buffer in the light bake.
  const drawn=(u,v)=>{
    const step=2400/512;
    const a=(x+u*c+v*s)/step,b=(z-u*s+v*c)/step;
    const i=Math.floor(a),j=Math.floor(b),t=a-i,w=b-j;
    const h=(dx,dz)=>heightAt((i+dx)*step,(j+dz)*step)-y;
    return t+w<=1 ? h(0,0)*(1-t-w)+h(1,0)*t+h(0,1)*w
      : h(1,1)*(t+w-1)+h(1,0)*(1-w)+h(0,1)*(1-t);
  };
  playingFloor(mb.earth,p,ground,drawn);
  for(let i=0;i<3;i++){
    const theta=axes[i*2];
    for(const m of Object.values(mb))m.push().translate(0,0,bowlCenterZ).rotateY(theta-Math.PI/2);
    bank(mb,p,theta,i,ground,rnd);
    for(const m of Object.values(mb))m.pop();
  }
  for(const rail of p.rails)buildRail(mb.frame,rail);
  return {mb,plan:p};
}
