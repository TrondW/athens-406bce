// The Eridanos within the walls at the end of a dry summer: a hand of water that
// winds between banks of silt and pebbles inside the walled bed, and steps let
// into the wall where a street comes down to it without a bridge.
//
// The walled channel is Themistoclean and later (Knigge, Der Kerameikos, 56-67);
// that it ran low in Boedromion follows from the climate. Kallimachos called its
// water unfit even for cattle (in Strabo 9.1.19, a later witness), so what people
// fetch here is for washing, clay and gardens. Banks and steps are conjectural.
import {BufferAttribute,BufferGeometry,IcosahedronGeometry,OctahedronGeometry} from 'three';
import {ANCIENT_STREAMS} from '../city/athens_master_plan.js';
import {cityPlan} from '../city/city-plan.js';
import {streetFootbridges} from '../city/street-footbridges.js';
import {atticaGround} from './attica-ground.js';
import {heightAt} from './athens_heightfield.js';
import {eridanosBed,openChannel} from './eridanos-bed.js';
import {kit} from './sanctuary-surface.js';
import {mulberry32} from '../core/rng.js';

const {pts,width}=ANCIENT_STREAMS.eridanos,WALL=width/2-.05,WEST=-800,EAST=330;
const large=new IcosahedronGeometry(1,0).attributes.position.array,small=new OctahedronGeometry(1,0).attributes.position.array;
// Stones the water has rolled: radial normals round off the few faces, and the large
// one is a ball with an uneven swell.
const rolled=a=>{const g=new Float32Array(a);return {at:g,n:g}};
const boulder=(()=>{const g=new IcosahedronGeometry(1,1),p=g.attributes.position.array,at=new Float32Array(p.length),n=new Float32Array(p);
  for(let i=0;i<p.length;i+=3){const [x,y,z]=[p[i],p[i+1],p[i+2]],s=.93+.11*Math.sin(2.3*x+1.7*z+.6)+.07*Math.sin(3.1*z-2.2*y+x);at[i]=x*s;at[i+1]=y*s;at[i+2]=z*s}
  return {at,n}})();
const gravel=rolled(small),cobble=rolled(large);
export const rolledStone=r=>r>.1?boulder:r>.036?cobble:gravel;
const dry=[.285,.235,.165],mid=[.185,.150,.105],wet=[.085,.072,.050],poros=[.50,.42,.30],stone=[[.42,.39,.34],[.33,.30,.26],[.47,.40,.31],[.25,.235,.215]];
// The run of the bed inside the walls, a station every pace and a half.
let line0=null;const stations=()=>line0??=walk();
function walk(){
  const out=[];
  for(const run of openChannel([pts])){
    const line=[];
    for(let i=1;i<run.length;i++){const [a,b]=run[i-1],[c,d]=run[i],l=Math.hypot(c-a,d-b),n=Math.max(1,Math.ceil(l/1.5));for(let j=i>1?1:0;j<=n;j++)line.push([a+(c-a)*j/n,b+(d-b)*j/n])}
    const live=line.map(([x,z],i)=>{const p=line[Math.max(0,i-1)],q=line[Math.min(line.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1;return {x,z,tx:(q[0]-p[0])/l,tz:(q[1]-p[1])/l}}).filter(s=>s.x>WEST&&s.x<EAST);
    if(live.length>4)out.push(live);
  }
  return out;
}
/** How far the bank reaches from the wall, on the left (-1) or right (1), `d` metres along. */
export function bankWidth(d,side){
  // The stream swings from wall to wall; where it runs against one, that bank is a mere rim.
  const swing=Math.sin(d*.118+1.7*Math.sin(d*.031))+.45*Math.sin(d*.31+2),w=1.28+side*.86*swing+.16*Math.sin(d*.83+side);
  return Math.max(.14,Math.min(2.55,w));
}
export const bankTop=(d,side,w)=>.05+.13*Math.min(1,w/1.6)+.03*Math.sin(d*.53+side*2);
/** Spots where a street ends at the water and nobody has laid a bridge: steps go down. */
export function drawingSteps(bridges=[]){
  const out=[],level=eridanosBed().stage;
  for(const street of cityPlan().streets)for(const [x,z] of [street.pts[0],street.pts.at(-1)]){
    let best={d:7};
    for(const run of stations())for(const [i,s] of run.entries()){const d=Math.hypot(s.x-x,s.z-z);if(d<best.d&&i>4&&i<run.length-5)best={d,s}}
    if(!best.s||bridges.some(b=>Math.hypot(b.x-best.s.x,b.z-best.s.z)<9)||out.some(o=>Math.hypot(o.x-best.s.x,o.z-best.s.z)<24))continue;
    const {tx,tz}=best.s,side=Math.sign((x-best.s.x)*-tz+(z-best.s.z)*tx)||1;
    out.push({...best.s,side,level:level(best.s.x),street:street.id});
  }
  return out;
}
/** Merged geometry of banks, pebbles and steps in stretches of about 120 m, and the spots for weed. */
let made=null;
export const eridanosLowWater=()=>made??=lay(streetFootbridges(heightAt));
function lay(bridges){
  const level=eridanosBed().stage,random=mulberry32(40609),chunks=[],weed=[];let along=0;
  const steps=drawingSteps(bridges);
  for(const run of stations())for(let from=0;from<run.length-1;from+=80){
    const part=run.slice(from,from+81);if(part.length<2)continue;
    const loose=[],round=[],hues=[],pebble=(x,y,z,r,a,c)=>{
      const u=Math.cos(a)*r,v=Math.sin(a)*r,form=r>.1?boulder:r>.036?cobble:gravel,f=form.at,m=form.n;for(let i=0;i<f.length;i+=3){
        const p=f[i]*1.35,q=f[i+2],a=m[i]/1.35,b=m[i+1]/.55,c0=m[i+2],l=r*Math.hypot(a,b,c0);
        loose.push(x+u*p+v*q,y+f[i+1]*r*.55,z-v*p+u*q);round.push((u*a+v*c0)/l,b*r/l,(u*c0-v*a)/l);hues.push(...c)}};
    const k=kit('eridanos/low/'+Math.round(part[0].x)),middle=part[part.length>>1];
    for(const side of [-1,1]){
      const rows=part.map((s,i)=>{
        const d=along+(from+i)*1.5,w=bankWidth(d,side),h=bankTop(d,side,w),y=level(s.x),n=[-s.tz*side,s.tx*side];
        const at=(off,up)=>[s.x+n[0]*off,y+up,s.z+n[1]*off],r=.05*Math.sin(d*2.3);
        return [[WALL+.12,h+.03,dry],[WALL-.34*w,h+r*.4,dry],[WALL-.72*w+r,.045+.25*h,mid],[WALL-w,-.035,wet]].map(([off,up,c])=>[at(off,up),c,up]);
      });
      const pos=[],col=[],above=[];
      for(let i=1;i<rows.length;i++)for(let j=1;j<4;j++){
        const A=rows[i-1][j-1],B=rows[i-1][j],C=rows[i][j-1],D=rows[i][j],q=side>0?[A,B,C,B,D,C]:[A,C,B,B,C,D];
        for(const [p,c,up] of q){pos.push(...p);col.push(...c);above.push(up)}
      }
      const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.computeVertexNormals();
      if(g.attributes.normal.getY(0)<0){const p=g.attributes.position;for(let i=0;i<p.count;i+=3){[above[i+1],above[i+2]]=[above[i+2],above[i+1]];for(let a=0;a<3;a++){const t=p.array[3*(i+1)+a];p.array[3*(i+1)+a]=p.array[3*(i+2)+a];p.array[3*(i+2)+a]=t;const u=col[3*(i+1)+a];col[3*(i+1)+a]=col[3*(i+2)+a];col[3*(i+2)+a]=u}}g.computeVertexNormals()}
      const done=k.as('earth',()=>k.add(g,[1,1,1],[],[],1,0));done.attributes.color.array.set(col);
      // The finish reads how high the silt stands over the water: 3 less that height.
      {const p=g.attributes.position,s=done.attributes.surf;for(let i=0;i<p.count;i++)s.setY(i,3-above[i])}
      // Pebbles gather at the water's edge, a few larger stones at the wall.
      for(let i=1;i<part.length;i++){
        const s=part[i],d=along+(from+i)*1.5,w=bankWidth(d,side),h=bankTop(d,side,w),n=[-s.tz*side,s.tx*side],y=level(s.x);
        const rim=[[WALL-w,-.035],[WALL-.72*w,.045+.25*h],[WALL-.34*w,h],[WALL+.12,h+.03]],
          lies=off=>{if(off<rim[0][0])return -.035-(rim[0][0]-off)*.1;for(let j=1;j<4;j++)if(off<=rim[j][0]){const [p,q]=rim[j-1],[u,v]=rim[j];return q+(v-q)*(off-p)/(u-p)}return h};
        const put=(off,r,keep=true)=>{const up=lies(off)+r*.12;const t=(random()-.5)*1.5,c=stone[Math.floor(random()*4)],e=.72+.4*random();const turn=random()*6;if(keep)pebble(s.x+n[0]*off+s.tx*t,y+up,s.z+n[1]*off+s.tz*t,r,turn,c.map(v=>v*e))};
        for(let j=0;j<9;j++)if(random()<.68)put(WALL-w*(.62+.46*random()*random()+.06*Math.sin(d*3)),.022+.062*random()*random(),j%3<2&&j<7);
        if(random()<.16)put(WALL-.2-.5*w*random(),.10+.12*random());
        if(w>.8&&random()<.42)weed.push({x:s.x+n[0]*(WALL-w*(.3+.5*random())),z:s.z+n[1]*(WALL-w*(.3+.5*random())),y:y+h*.55,scale:.38+.5*random(),rotY:random()*6.28,light:.72+.36*random(),radius:.2});
      }
    }
    for(const s of steps)if(part.some((p,i)=>i&&p.x===s.x&&p.z===s.z)){
      const n=[-s.tz*s.side,s.tx*s.side],yaw=Math.atan2(-s.tz,s.tx),out=atticaGround(s.x+n[0]*4,s.z+n[1]*4),lip=out+.82,down=lip-s.level;
      // Down along the wall inside, and two blocks to climb over the coping from the street.
      const count=Math.max(2,Math.round(down/.24));
      k.as('poros',()=>{
        for(let i=0;i<count;i++){const top=lip-(i+1)*down/(count+.35),t=(i-count/2)*.34;k.box(.36,top-s.level+.35,.86,poros,[s.x+s.tx*t+n[0]*(WALL-.40),(top+s.level-.35)/2,s.z+s.tz*t+n[1]*(WALL-.40)],[0,yaw,0])}
        for(let i=0;i<3;i++){const top=out+.21*(3-i);k.box(1.25,top-out+.3,.34,poros,[s.x-s.tx*count*.17+n[0]*(3.55+.33*i),(top+out-.3)/2,s.z-s.tz*count*.17+n[1]*(3.55+.33*i)],[0,yaw,0])}
        k.box(1.5,.12,.9,poros,[s.x+s.tx*(count*.17+.8)+n[0]*(WALL-.5),s.level+.10,s.z+s.tz*(count*.17+.8)+n[1]*(WALL-.5)],[0,yaw,0]);
      });
    }
    if(loose.length){
      const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(loose),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(round),3));
      k.as('rock',()=>k.add(g,[1,1,1],[],[],1,0)).attributes.color.array.set(hues);
    }
    // Written round a middle of its own, so that a stretch far off is left out of the picture.
    const geometry=k.done(),y=level(middle.x);geometry.translate(-middle.x,-y,-middle.z);chunks.push({geometry,at:[middle.x,y,middle.z]});
    if(from+80>=run.length-1)along+=run.length*1.5+17;
  }
  return {chunks,weed,steps};
}
