import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {atticaGround} from './attica-ground.js';
import {ANCIENT_STREAMS,ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {eridanosBed,openChannel} from './eridanos-bed.js';
import {DataTexture,Float32BufferAttribute,RGFormat,RedFormat,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three/webgpu';
import {mulberry32} from '../core/rng.js';

// The bank UVs fold around both shoulders. V advances one unit every
// two metres of channel, even through a bend. Cut six metres of coping
// and stagger the vertical joints in the courses under the cap.
export function channelJoints(){
  const n=1024,data=new Uint8Array(n*n),random=mulberry32(7553);
  const cut=[.31,1.55,2.61,3.9,5.07];
  const axis=Array.from({length:n},(_,j)=>{
    const a=(j+.5)*Math.PI*2/n;
    const stone=[],heads=[0,.54].map(offset=>{
      const x=6*(j+.5)/n+offset;
      let d=Infinity;stone.push(cut.filter(at=>at<x%6).length%cut.length);
      for(const at of cut){
        const r=x-at;
        if(Math.abs(r)<Math.abs(d))d=r;
        if(Math.abs(r-6)<Math.abs(d))d=r-6;
      }
      return d;
    });
    return {heads,stone,bed:.279+.003*Math.sin(a*27),wash:.23+.046*Math.sin(11*a),
      chip:Math.sin(57*a)};
  });
  for(let i=0;i<n;i++){
    const u=(i+.5)/n;
    const depth=(.24-Math.min(u,1-u))*12.25; // 2.94 m from shoulder to toe
    const drift=.002*Math.sin(83*u)+.002*Math.sin(372*u);
    const wear=Math.sin(226*u);
    for(let j=0;j<n;j++){
      const a=axis[j],chips=random()-.5;
      const bed=depth-a.bed+.004*chips;
      const row=Math.max(0,Math.floor(bed/.417)+1);
      const bedGap=bed<0?-bed:Math.abs(bed-.417*Math.round(bed/.417));
      const endGap=Math.abs(a.heads[row%2]+drift+.004*chips);
      const bevel=Math.min(bedGap,endGap);
      const chip=Math.max(0,a.chip*wear);
      const t=Math.min(1,Math.max(0,(bevel-.005)/(.017+.014*chip)));
      const face=t*t*(3-2*t);
      // Mineral stain and shade collect under the first course.
      const wash=Math.min(1,Math.max(0,(depth-a.wash)/.32));
      // Two generations of rain have rounded the edges and filled the joints with
      // silt: a groove, never a black line. Each block has its own tone.
      const tone=(Math.sin((a.stone[row%2]+1)*12.9898+row*78.233+(row&&u>.5?37.7:0))*43758.5453%1)*13;
      const silt=72+13*Math.sin(19*a.bed*n/7+j*.0613)*Math.sin(j*.021+u*31);
      data[j*n+i]=Math.round(Math.min(255,(silt+(232+tone-silt)*face+7*chips))*(1-.24*wash));
    }
  }
  const map=new DataTexture(data,n,n,RedFormat);
  map.name='Eridanos · dressed coping and staggered courses';
  map.wrapT=RepeatWrapping;
  map.repeat.y=1/3;
  map.anisotropy=4;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Two lintels bear on three piers. The staggered coping joints miss
// those below and the short cheek returns disappear into the bank.
export function portalStones(stone,caps){
  crossingParapets(stone,caps);
  const runs=openChannel([ANCIENT_STREAMS.eridanos.pts]);
  for(let k=1;k<runs.length;k++)for(const side of [1,-1]){
    const run=side>0?runs[k-1]:runs[k];
    const [x,z]=side>0?run.at(-1):run[0];
    const [a,b]=side>0?run.at(-2):run[1];
    const yaw=-Math.atan((b-z)/(a-x));
    const stage=eridanosBed().stage(x);
    function block(group,u,y,v,w,h,d){
      const g=new RoundedBoxGeometry(w,h,d,1,.016);
      group.push(g.translate(side*u,y,v).rotateY(yaw).translate(x,stage,z));
    }
    block(stone,-.33,-.4,0,.86,2.24,6.63);
    for(const v of [-2.89,0,2.89]){
      const width=v===0?.54:.98;
      block(stone,1.08,-.51,v,2.28,1.24,width+.08);
      block(stone,1.11,.284,v,2.31,.348,width);
      block(stone,1.14,.526,v,2.41,.136,width+.068);
    }
    for(let i=0;i<3;i++)for(const v of [-1.67,1.67])
      block(stone,.39+.78*i,.747,v,.782,.306,3.341);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++)
      block(caps,.29+.6*i,.968,(j-2)*1.36,.602,.136,1.361);
  }
}

// The processional road cuts the stream at a shallow angle. The two
// rail centres are almost nineteen metres apart along the road axis.
// Find each one by intersecting the edge of the road with the river.
function crossingParapets(stone,caps){
  const road=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  const river=ANCIENT_STREAMS.eridanos.pts;
  const i=road.pts.findIndex(p=>p[0]>-454),j=river.findIndex(p=>p[0]<-454);
  const [a,b]=road.pts[i-1],[c,d]=road.pts[i];
  const [x,z]=river[j-1],[u,v]=river[j];
  const yaw=Math.atan2(c-a,d-b),co=Math.cos(yaw),si=Math.sin(yaw);
  const slope=(v-z)/(u-x);
  for(const side of [-1,1]){
    const off=side*(road.width*.5+.65);
    const q=a+co*off,r=b-si*off;
    const t=(z-r+slope*(q-x))/(co-slope*si);
    const X=q+t*si,Z=r+t*co,Y=atticaGround(X,Z);
    function course(parts,y,h,w,start,len,n){
      const pitch=len/n;
      for(let k=0;k<n;k++){
        const g=new RoundedBoxGeometry(w,h,pitch,1,.014);
        parts.push(g.translate(0,y,start+(k+.5)*pitch).rotateY(yaw).translate(X,Y,Z));
      }
    }
    course(stone,-.32,.64,.71,-4.35,8.7,1);
    course(stone,.15,.30,.69,-4.35,8.7,8);
    course(stone,.45,.30,.69,-4.35,8.7,7);
    course(caps,.68,.16,.84,-4.35,8.7,9);
    for(const start of [-5.4,4.35]){
      course(stone,.067,1.414,.89,start,1.05,1);
      course(caps,.852,.156,1.01,start,1.05,1);
    }
  }
}

// The same masonry profile can stand 15 cm or more than a metre
// above the stream. Add two stations to the wet face only. The first
// chart retains the staggered courses. The second follows the tide mark
// independently of the height of the retaining wall or its footing.
export function wetCourse(offset){
  const left=offset>0,colors=[],chart=[];
  const outline=left?[0,6,7,1,2,3,4,5]:[0,1,2,3,4,7,6,5];
  return {
    outline,
    section(pos,uv,level,foot,shoulder,dist){
      const i=pos.length-18+(left?0:15);
      const x=pos[i],z=pos[i+2],lip=shoulder-level;
      const patch=.5+.29*Math.cos(dist*.58+x*.23)+.21*Math.sin(z*1.2);
      // The moss reaches as high as the stream stands in winter.
      const upper=Math.min(.34+.17*patch,lip*.74);
      const lower=Math.min(.05+.05*patch,upper*.28);
      const joint=h=>.24*(level+h-foot)/(shoulder-foot);
      const low=joint(lower),high=joint(upper);
      pos.push(x,level+lower,z,x,level+upper,z);
      uv.push(left?low:1-low,dist*.5,left?high:1-high,dist*.5);
      const station=(dist+offset)/8.6;
      for(let k=0;k<6;k++){
        const toe=k===(left?0:5);
        const heel=k===(left?5:0);
        if(toe)colors.push(.24,.295,.253);
        else if(heel)colors.push(.63,.58,.51);
        else colors.push(1,1,1);
        chart.push(toe?0:1,station);
      }
      colors.push(.44-.15*patch,.46-.10*patch,.37-.14*patch,
        .66-.20*patch,.74-.13*patch,.50-.20*patch);
      chart.push(.17,station,.84,station);
    },
    finish(g){
      g.setAttribute('color',new Float32BufferAttribute(colors,3));
      g.setAttribute('uv1',new Float32BufferAttribute(chart,2));
    },
  };
}

// Darker seams hold moisture above the stream. Keep the upper shoulder
// matte and vary the reach of the wet band within each course.
export function wetStoneRoughness(){
  const w=64,h=512,data=new Uint8Array(w*h*2);
  const random=mulberry32(13638);
  for(let j=0;j<h;j++){
    const a=2*Math.PI*j/h;
    const y=.42+.084*Math.sin(a*3)+.056*Math.sin(a*13)+.033*Math.cos(a*27);
    for(let i=0;i<w;i++){
      const t=Math.min(1,Math.max(0,((i+.5)/w-y+.146+.072*(random()-.5))/.46));
      data[(j*w+i)*2+1]=Math.round(119+136*t*t*(3-2*t));
    }
  }
  const map=new DataTexture(data,w,h,RGFormat);
  map.name='Eridanos · damp limestone';
  map.channel=1;
  map.wrapT=RepeatWrapping;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
