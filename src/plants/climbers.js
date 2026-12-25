// Climbing and flowering growth for walls, doors and lanes, made of the painted
// sprays of leaf-atlas.js so that a wall of roses costs about a thousand
// triangles. Frame: x along the wall, y up, z out toward the street.
//
//   wall   a climber on a house front, rooted at the foot
//   slim   the same on a narrow pier beside a door
//   spill  growth from inside a yard, heaped on the wall top and hanging over it
//   bush   a free shrub
//   spire  mallow or hollyhock stalks
//   swag   a vine led across a lane on a rope between two houses
//
// Rose, ivy, vine, myrtle, caper, mallow and pomegranate are in Theophrastus
// (Enquiry into Plants). Oleander is in Dioscorides (4.82 in one edition),
// centuries later. For honeysuckle (periklymenon) his entry was not found. Which wall carried which, and
// flowers this late in the summer, are invented.
import {declareFinish} from '../materials/finish.js';
import {grows} from './year.js';
import * as T from 'three';
import {RNG} from '../core/rng.js';
import {leafAtlas} from './leaf-atlas.js';
import {bladeBuilder,vineShoot} from './leaf-blades.js';

const V=T.Vector3,TAU=Math.PI*2,up=new V(0,1,0);
/** Leading size of a spray in metres, and how far it stands off the wall. */
export const climbing={
  vine:{card:.62,loose:.30},ivy:{card:.46,loose:.16},rose:{card:.50,loose:.34},honeysuckle:{card:.50,loose:.30},
  oleander:{card:.60,loose:.4},pomegranate:{card:.52,loose:.4},caper:{card:.46,loose:.3},mallow:{card:.40,loose:.2},myrtle:{card:.40,loose:.3},
};

function builder(){
  const pos=[],nor=[],uv=[],can=[],index=[],n=new V(),p=new V();
  return {
    // A spray bent along its middle, so it never narrows to a line.
    spray(at,axis,face,size,cell,shade,tone,hue,fine){
      const side=new V().crossVectors(axis,face).normalize(),out=new V().crossVectors(side,axis).normalize(),k=pos.length/3,cols=fine?2:1;
      for(let j=0;j<2;j++)for(let e=0;e<=cols;e++){
        const u=e/cols,mid=cols===2&&e===1?1:0;
        p.copy(at).addScaledVector(axis,(j-.06)*size).addScaledVector(side,(u-.5)*size).addScaledVector(out,mid*.17*size-.10*j*size);
        pos.push(p.x,p.y,p.z);
        n.copy(out).addScaledVector(side,(u-.5)*1.1).addScaledVector(up,.35).normalize();nor.push(n.x,n.y,n.z);
        uv.push(((cell%2)+.008+u*.984)/2,((cell>>1)+.992-j*.984)/2);can.push(shade,tone,hue);
        if(j&&e){const a=k+(cols+1)+e;index.push(a-cols-2,a-cols-1,a-1,a-cols-1,a,a-1)}
      }
    },
    // Wood takes its colour from the bark painted in the last cell.
    stem(points,r,sides=4){
      const first=pos.length/3;let run=0;
      points.forEach((q,i)=>{
        const t=(points[i+1]??q).clone().sub(points[i-1]??q).normalize(),a=new V().crossVectors(t,Math.abs(t.y)>.8?new V(0,0,1):up).normalize(),b=new V().crossVectors(t,a);
        if(i)run+=q.distanceTo(points[i-1]);
        const w=r*(1-.6*i/(points.length-1));
        for(let s=0;s<=sides;s++){
          const c=Math.cos(s/sides*TAU),d=Math.sin(s/sides*TAU);
          n.copy(a).multiplyScalar(c).addScaledVector(b,d);pos.push(q.x+n.x*w,q.y+n.y*w,q.z+n.z*w);nor.push(n.x,n.y,n.z);
          uv.push(.56+.36*s/sides,.56+.36*Math.abs((run*.8)%2-1));can.push(.75,1,.5);
          if(i&&s){const k=first+i*(sides+1)+s;index.push(k-sides-2,k-1,k-sides-1,k-sides-1,k-1,k)}
        }
      });
    },
    done(){
      const g=new T.BufferGeometry();
      for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['aCanopy',can,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
      g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();return g;
    },
  };
}

export const COPING=2.2; // height of the tiles in `spill` and `lean`
export const SWAG=1; // a swag is one metre wide and is stretched to its lane
// What stands off its cane hangs on a side shoot: no tuft floats on the plaster.
// Low down, where the wall shows between the leaves, every spray has one.
const shootTo=(stem,from,to,t)=>{const d=to.distanceTo(from);if(d>(t<.55?.06:.27))stem(t<.55&&d>.2?[from,from.clone().lerp(to,.55).add(new V(0,.03,0)),to.clone()]:[from,to.clone()],.008,3)};
const plans={
  wall(r,c,put,stem){
    const wide=.95,high=2.9;
    for(let s=0;s<4;s++){
      const reach=(s/3-.5)*2*wide*r.range(.75,1),top=high*r.range(.80,1),bow=r.range(-.16,.16);
      const at=t=>new V(reach*Math.pow(t,.8)+bow*Math.sin(t*6),top*t,.06+.05*Math.sin(t*9+s));
      stem([0,.2,.4,.6,.8,1].map(at),.021);
      for(let i=0;i<50;i++){
        // Growth thickens toward the light under the eaves.
        const t=.10+.90*Math.pow(r.random(),.66),q=at(t),w=.20+.34*t;
        q.x+=r.range(-w,w);q.y+=r.range(-.16,.16);q.z+=c.loose*Math.pow(r.random(),1.6);
        shootTo(stem,at(t),q,t);
        put(q,new V(r.range(-.8,.8),r.range(-.35,.9),r.range(.15,.7)),new V(r.range(-.3,.3),.35,1),(q.z-.03)/c.loose,.55+.5*t);
      }
    }
  },
  slim(r,c,put,stem){
    // Both canes rise from one stock.
    const at=(s,t)=>new V(((s?.16:-.12)*Math.sin(t*7+s*2)+(s-.5)*.12)*Math.min(1,.12+t*3.5),2.7*t*(s?1:.86),.06);
    for(const s of [0,1]){
      stem([0,.08,.18,.3,.42,.56,.7,.85,1].map(t=>at(s,t)),.019);
      for(let i=0;i<42;i++){
        const t=.12+.88*Math.pow(r.random(),.72),q=at(s,t);q.x+=r.range(-.30,.30);q.z+=c.loose*Math.pow(r.random(),1.6);
        shootTo(stem,at(s,t),q,t);
        put(q,new V(r.range(-.7,.7),r.range(-.3,.9),r.range(.1,.6)),new V(r.range(-.3,.3),.35,1),q.z/c.loose,.6+.45*t);
      }
    }
  },
  // Origin on the ground under the middle of a yard wall whose tiles lie at COPING.
  // The wood comes up out of the earth behind it, lies along the tiles and hangs down its face.
  spill(r,c,put,stem){
    const lobes=Array.from({length:5},(_,i)=>({x:(i-2)*.52+r.range(-.15,.15),h:r.range(.10,.24),fall:r.range(.35,1.25)}));
    for(const [i,l] of lobes.entries())if(i%2===0){
      // Old wood winds up behind the wall, no two alike, and rounds the tiles in a bow.
      const k=i/2,bend=t=>new V(l.x*(.34+.5*t)+.075*Math.sin(5.1*t+2.3*k)*Math.min(1,3*t)+.028*Math.sin(13*t+k*4),-.70+(COPING+.52)*t,-.45-.035*Math.sin(6.5*t+1.7*k)-.012*Math.sin(17*t+k));
      const low=Array.from({length:9},(_,j)=>bend(j/8)),top=low.at(-1);
      stem([...low,new V(l.x*.88,COPING+.03,-.37),new V(l.x*.95,COPING+.12,-.22),new V(l.x,COPING+.13,-.04),new V(l.x+.03,COPING+.09,.17),new V(l.x+.04,COPING-.05,.31),new V(l.x-.03,COPING-l.fall*.7,.33)],[.026,.018,.022][k],4);
      // Side shoots with leaves on the garden side: few near the ground, more towards the light.
      for(let j=0;j<9;j++){
        const t=.26+.70*Math.sqrt((j+.6)/9),a=bend(t),side=(j%2?1:-1)*r.range(.10,.27),tip=new V(a.x+side,a.y+r.range(.05,.20),a.z-r.range(.02,.10));
        stem([a,a.clone().lerp(tip,.55).add(new V(0,-.02,-.02)),tip],.006,3);
        put(tip,new V(Math.sign(side)*.6,r.range(-.35,.5),-.35),new V(r.range(-.3,.3),.35,-1),.5+.4*t,.62+.3*t,r.range(.6,.9));
      }
    }
    stem([-1.2,-.4,.4,1.2].map((x,i)=>new V(x,COPING+.06+.02*(i%2),-.05+.05*(i%2))),.016,3);
    for(let i=0;i<160;i++){
      const l=r.pick(lobes),t=r.random();
      if(i%5<2){const a=r.range(0,TAU),m=Math.sqrt(r.random());put(new V(l.x+Math.cos(a)*m*.5,COPING+.02+l.h*(1-m*m)*r.range(.5,1),-.05+Math.sin(a)*m*.36),new V(Math.cos(a)*.7,r.range(-.15,.45),Math.sin(a)*.7),new V(Math.cos(a)*.4,1,.5+Math.sin(a)*.4),.55+.45*m,1)}
      else put(new V(l.x+r.range(-.30,.30)*(1.1-.6*t),COPING-l.fall*t,.27+.20*Math.sin(Math.PI*Math.min(1,.25+t))*r.range(.5,1.2)),new V(r.range(-.5,.5),-.75+.5*r.random(),r.range(.2,.7)),new V(r.range(-.3,.3),.45,1),.45+.55*r.random(),1-.25*t);
    }
  },
  // The head of a shrub that stands behind the wall and leans out over it.
  lean(r,c,put,stem){
    const wood=[];
    for(let s=0;s<9;s++){
      const a=s*2.4,far=.35+.65*Math.sqrt(s/9),x=1.15*Math.cos(a)*far,z=.42*Math.sin(a)*far+.05,h=r.range(.55,1.15)*(1.1-.45*far),rise=t=>1.95+(h+.12)*t;
      // The wood climbs behind the wall and bends over only above its tiles.
      const at=t=>{const k=Math.min(1,Math.max(0,(rise(t)-2.22)/.34));return new V(x*(.4+.6*t),rise(t),-.38+(z+.38)*k*k*(3-2*k))};
      // From the garden one sees the whole bush: every stem comes up out of the earth,
      // old wood and young, each with its own lean.
      const thick=[.036,.019,.028,.015,.031,.017,.024,.014,.021][s],foot=x*.26+.09*Math.sin(s*5),sway=.13*Math.sin(s*3.7+1),back=-.44-.07*(s%3);
      const low=[new V(foot,-.70,-.42),new V(x*.27+sway*.5,.55+.22*(s%3),back),new V(x*.36+sway,1.25+.12*(s%4),back+.03)],line=[...low,at(.12+.1*(s%2)),at(.55),at(1)];
      stem(line,thick,s%3===1?3:4);wood.push(line);
      for(let i=0;i<14;i++){
        const t=.25+.8*Math.pow(r.random(),.7),q=at(t),b=r.range(0,TAU),w=.30*Math.sqrt(r.random());q.x+=w*Math.cos(b);q.z+=w*Math.sin(b);q.y-=.12*r.random();
        const o=new V(q.x*.6,.35,q.z+.2).normalize();put(q,o.clone().multiplyScalar(.7).add(new V(r.range(-.4,.4),r.range(-.1,.9),r.range(-.4,.4))),o.add(new V(0,.55,.2)),.35+.65*t,.65+.35*t);
      }
    }
    // Side shoots clothe the garden side from the knee up; none reaches into the wall.
    for(let i=0;i<60;i++){
      const line=wood[i%9],y=.34+1.70*Math.pow((i*.618+.13)%1,.85),j=y<line[1].y?1:y<line[2].y?2:3,a=line[j-1],b=line[j],q=a.clone().lerp(b,Math.min(1,(y-a.y)/(b.y-a.y)));
      const away=r.range(-1,1),out=r.range(.12,1),o=new V(away*1.1+q.x*.6,.25,-out).normalize(),tip=q.clone().addScaledVector(o,r.range(.10,.34)*(.75+.35*y));tip.y+=.10;tip.z=Math.min(tip.z,-.46);
      if(i%10===3)stem([q,q.clone().lerp(tip,.55).add(new V(0,-.02,0)),tip],.009,3);
      put(tip,o.clone().multiplyScalar(.7).add(new V(r.range(-.3,.3),r.range(.05,.85),-.1)),o.clone().add(new V(0,.55,-.2)),.30+.5*out,.62+.12*y,r.range(.72,.98));
    }
  },
  bush(r,c,put,stem){
    const n=7;
    for(let s=0;s<n;s++){
      const a=s*2.4+r.range(-.3,.3),lean=r.range(.25,.62),h=r.range(1.55,2.15),at=t=>new V(Math.cos(a)*(.06+lean*t*t),h*t-.05,Math.sin(a)*(.06+lean*t*t));
      stem([0,.35,.7,1].map(at),.017,3);
      for(let i=0;i<17;i++){
        const t=.22+.78*Math.pow(r.random(),.7),q=at(t),b=r.range(0,TAU);q.x+=.24*Math.cos(b)*r.random();q.z+=.24*Math.sin(b)*r.random();
        const o=new V(q.x,.25,q.z).normalize();put(q,o.clone().multiplyScalar(.6).add(new V(r.range(-.3,.3),r.range(.3,1),r.range(-.3,.3))),o.add(new V(0,.5,0)),Math.min(1,Math.hypot(q.x,q.z)/.6+.2*t),.6+.4*t);
      }
    }
  },
  spire(r,c,put,stem){
    for(let s=0;s<4;s++){
      const a=s*1.9+r.range(-.3,.3),h=r.range(1.25,1.95),d=.07+.05*s,at=t=>new V(Math.cos(a)*(d+.10*t*t),h*t-.04,Math.sin(a)*(d+.10*t*t));
      stem([0,.5,1].map(at),.012,3);
      for(let i=0;i<13;i++){
        const t=.06+.94*i/13,b=i*2.4+s,o=new V(Math.cos(b),.2,Math.sin(b)),q=at(t);
        put(q,o.clone().multiplyScalar(.7).add(up.clone().multiplyScalar(.35+.5*t)),o.add(new V(0,.6,0)),.7+.3*t,.75+.3*t,1.15-.62*t);
      }
    }
  },
  // A flat roof of leaves, three metres by two and a bit. A larger court is
  // roofed with several (court-green.js): stretching one would stretch its
  // leaves. The poles and the old stock at the corner post are built there.
  arbor(r,c,put,stem){
    const w=1.5,d=1.1,y=2.28;
    for(let s=0;s<4;s++){const z=-d+.2+s*.62+r.range(-.12,.12);stem([0,.33,.66,1].map(t=>new V(-w+.1+t*2.7,y+.03+.03*Math.sin(t*7+s),-d+.15+(z+d-.15)*Math.min(1,t*2.2)+.08*Math.sin(5*t+s))),.013,3)}
    for(let s=0;s<128;s++){
      const a=r.range(0,TAU),x=r.range(-w-.12,w+.12),z=r.range(-d-.12,d+.12),rim=Math.max(Math.abs(x)/w,Math.abs(z)/d);
      // Shoots hang over the rim; within it the leaves turn to the sky.
      const fall=rim>.93&&r.chance(.62)?r.range(.7,1.6):r.range(-.05,.28);
      const out=new V(Math.abs(x)/w>Math.abs(z)/d?Math.sign(x):.2*x,0,Math.abs(x)/w>Math.abs(z)/d?.2*z:Math.sign(z));
      const axis=fall>.6?new V(out.x*.5+r.range(-.3,.3),-fall,out.z*.5+r.range(-.3,.3)):new V(Math.cos(a),-fall,Math.sin(a));
      put(new V(x,y+r.range(.02,.17),z),axis,fall>.6?out.clone().add(new V(0,.4,0)):new V(r.range(-.4,.4),1,r.range(-.4,.4)),fall>.6?.75:r.range(.7,1),r.range(.86,1.08),r.range(.90,1.10));
    }
  },
  swag(r,c,put,stem,span=4,n=74){
    const at=t=>new V((t-.5)*span,-.34*Math.sin(Math.PI*t),0);
    stem([0,.17,.33,.5,.67,.83,1].map(at),.016);
    for(let i=0;i<n;i++){
      const t=(i+r.random())/n,q=at(t);q.y+=r.range(-.12,.10);q.z+=r.range(-.34,.34);
      put(q,new V(r.range(-.8,.8),r.range(-.85,.25),r.range(-.7,.7)),new V(r.range(-.3,.3),1,r.range(-.4,.4)),.6+.4*r.random(),.95);
    }
  },
};

// Field vines. The low bush without support and the vine on a forked or plain
// prop (charax) are both named by later farm writers (Geoponica, Columella
// 5.4-5), and vases show vines on props. Angles and leaf counts are invented.
// Four short arms spring from an old head; bunches hang close beneath them.
const armOf=(r,i,n)=>i*TAU/n+r.range(-.25,.25);
const tie=(put,q,out,t,r)=>put(q,out.clone().multiplyScalar(.75).add(new V(r.range(-.55,.55),r.range(-.25,.75),r.range(-.55,.55))),out.clone().multiplyScalar(.6).add(new V(r.range(-.3,.3),.8,r.range(-.3,.3))),.25+.75*t,.62+.42*t,.62+.12*t);
Object.assign(plans,{
  // For a wider lane: six metres of the same, not the same stretched.
  longswag:(r,c,put,stem)=>plans.swag(r,c,put,stem,6,111),
  gobelet(r,c,put,stem){
    const lean=r.range(-.07,.07),head=new V(lean,.36,r.range(-.06,.06));
    stem([new V(-lean*.6,-.14,0),new V(.02,.10,.015),new V(lean*.3-.015,.23,-.02),head,head.clone().add(new V(.02,.06,.01))],.078,9);
    for(let i=0;i<5;i++){
      const a=armOf(r,i,5),d=new V(Math.cos(a),0,Math.sin(a)),tip=head.clone().addScaledVector(d,r.range(.17,.26)).add(new V(0,r.range(.10,.20),0));
      stem([head,head.clone().lerp(tip,.55).add(new V(0,-.025,0)),tip],.036,6);
      for(let j=0;j<3;j++){
        const b=a+(j-1)*.62+r.range(-.2,.2),o=new V(Math.cos(b),0,Math.sin(b)),far=r.range(.42,.80),top=r.range(.38,.62),fall=r.range(.22,.66);
        // Up first, then over with the weight of the leaves.
        const at=t=>tip.clone().addScaledVector(o,far*(.25*t+.75*t*t)).add(new V(0,top*Math.sin(Math.min(1,t*1.25)*Math.PI/2)-fall*t*t*t,0));
        stem([0,.35,.7,1].map(at),.0085,3);
        for(let k=0;k<6;k++){const t=.10+.90*(k+r.random())/6,q=at(t);q.x+=r.range(-.10,.10);q.y+=r.range(-.09,.06);q.z+=r.range(-.10,.10);tie(put,q,o,t,r)}
      }
    }
  },
  // Led up a prop of 1.5 m, with the shoots tied in and falling from the top.
  staked(r,c,put,stem){
    const bow=r.range(-.10,.10),line=t=>new V(.09+bow*Math.sin(3*t),1.18*t-.10,.05*Math.sin(5*t+1));
    stem([0,.2,.4,.6,.8,1].map(line),.052,8);
    for(let i=0;i<9;i++){
      const s=.42+.58*i/8,root=line(s),a=i*2.4+r.range(-.3,.3),o=new V(Math.cos(a),0,Math.sin(a)),far=r.range(.30,.58),rise=r.range(.12,.46),fall=r.range(.35,.85);
      const at=t=>root.clone().addScaledVector(o,far*Math.pow(t,.8)).add(new V(0,rise*Math.sin(Math.min(1,t*1.5)*Math.PI/2)-fall*t*t,0));
      stem([0,.4,.7,1].map(at),.010,3);
      for(let k=0;k<9;k++){const t=.08+.92*(k+r.random())/9,q=at(t);q.x+=r.range(-.09,.09);q.y+=r.range(-.08,.08);q.z+=r.range(-.09,.09);tie(put,q,o,t,r)}
    }
  },
  // Shrub that goats have bitten into a tight, uneven cushion.
  cushion(r,c,put,stem){
    const lobes=[[0,0,.34,.44],[.30,.12,.27,.34],[-.27,.17,.29,.38],[.05,-.31,.28,.30],[-.22,-.20,.22,.25]];
    for(const [x,z,w,h] of lobes)for(let i=0;i<5;i++){const a=i*2.4+x*9,q=new V(x+Math.cos(a)*w*.7,h*.75,z+Math.sin(a)*w*.7);stem([new V(x*.25,-.06,z*.25),new V(x*.7,h*.3,z*.7),q],.013,4)}
    for(let i=0;i<150;i++){
      const [x,z,w,h]=lobes[i%5],a=i*2.4,t=Math.sqrt(r.random()),o=new V(Math.cos(a)*t,Math.sqrt(1-t*t)+.12,Math.sin(a)*t).normalize(),q=new V(x+o.x*w,.03+o.y*h*r.range(.80,1.04),z+o.z*w);
      put(q,o.clone().multiplyScalar(.7).add(new V(r.range(-.6,.6),r.range(-.1,.6),r.range(-.6,.6))),o.clone().add(new V(0,.3,0)),.35+.65*Math.max(0,q.y/h),.55+.5*q.y/h,.40);
    }
  },
  // A cutting in its first or second summer, set by the last owner's stump.
  cutting(r,c,put,stem){
    const at=t=>new V(.05*Math.sin(4*t),.55*t-.06,.04*t);stem([0,.4,.8,1].map(at),.012,4);
    for(let k=0;k<7;k++){const a=k*2.4,o=new V(Math.cos(a),.2,Math.sin(a));tie(put,at(.35+.65*k/6),o,k/6,r)}
  },
});
/** Forms that also have a third, very light form for the far side of a field. */
const fields=new Set(['gobelet','staked','cutting','cushion']);

const made=new Map();
/** Near and far geometry of one climber; both share the atlas of its species. */
export function climberShape(kind,shape,seed=0){
  const key=[kind,shape,seed].join('/');
  if(made.has(key))return made.get(key);
  const c=climbing[kind],out={};
  for(const [name,skip,grow] of [['near',1,1],['far',4,1.62],...(fields.has(shape)?[['hill',shape==='cutting'?7:15,shape==='cutting'?2:2.6]]:[])]){
    const far=skip>1,r=new RNG('climber/'+key),b=builder();let n=0;
    plans[shape](r,c,(at,axis,face,depth,light,scale=1)=>{
      // One draw of the dice for both forms, so they share an outline.
      const size=c.card*scale*r.range(.78,1.2),cell=r.int(0,2),tone=r.range(.88,1.12),hue=r.random();
      if(far&&n++%skip)return;
      b.spray(at,axis.normalize(),face.normalize(),size*grow,cell,Math.min(1,(.38+.62*Math.max(0,Math.min(1,depth)))*Math.min(1.1,light)),tone,hue,!far);
    },(points,w,sides)=>{if(!far)b.stem(points,w,sides)});
    out[name]=b.done();
  }
  made.set(key,out);return out;
}
// The same vine with every leaf a surface of its own, for the last few metres.
// It draws the dice as climberShape does, so each shoot lies where its card lay.
const wood=[.085,.045,.022],petiole=[.24,.20,.07];
/** plain: each leaf folded once and without its stalk, for 4 to 10 metres. */
export function closeVine(shape,seed=0,plain=false){
  const key=['vine',shape,seed,'close',plain].join('/');if(made.has(key))return made.get(key);
  const c=climbing.vine,r=new RNG('climber/'+['vine',shape,seed].join('/')),m=bladeBuilder(),stems=builder(),side=new V(),out=new V(),shoots=[0,1,2].map(vineShoot);
  plans[shape](r,c,(at,axis,face,depth,light,scale=1)=>{
    const size=c.card*scale*r.range(.78,1.2),cell=r.int(0,2),tone=r.range(.88,1.12),hue=r.random(),shade=Math.min(1,(.38+.62*Math.max(0,Math.min(1,depth)))*Math.min(1.1,light)),canopy=[shade,tone,hue];
    axis.normalize();face.normalize();side.crossVectors(axis,face).normalize();out.crossVectors(side,axis).normalize();
    const put=(x,y,h=0)=>at.clone().addScaledVector(axis,(y-.06)*size).addScaledVector(side,(x-.5)*size).addScaledVector(out,((1-Math.abs(2*x-1))*.17-.10*y+h)*size);
    for(const {pts,w} of shoots[cell].twigs)for(const [a,b] of plain?[[0,6]]:[[0,3],[3,6]])m.stalk(put(...pts[a].slice(0,2)),put(...pts[b].slice(0,2)),w*.42*size,petiole,canopy,plain?1:2);
    for(const q of shoots[cell].leaves){
      const foot=put(q.x,q.y,q.lift),dir=side.clone().multiplyScalar(Math.sin(q.turn)).addScaledVector(axis,Math.cos(q.turn)),look=out.clone().addScaledVector(side,q.tilt+(q.x-.5)*.6).addScaledVector(up,.35);
      if(!plain)m.stalk(put(...q.from),foot,.0036*size,petiole,canopy,1);
      m.leaf(q.name,foot,dir,look,q.len*size,{fine:false,plain:true,bare:plain,droop:.30,cup:-.22,fold:.16,wave:.035,turn:q.turn*9,color:[q.light,q.light,q.light],canopy});
    }
  },(points,w,sides)=>{stems.stem(points,w,plain?3:sides)});
  // Old wood comes over as a coloured part.
  const g=stems.done(),n=g.attributes.position.count,color=new Float32Array(3*n),b=g.attributes.uv;for(let i=0;i<n;i++)for(let k=0;k<3;k++)color[3*i+k]=wood[k]*(1+.45*Math.sin(b.getX(i)*260)*Math.cos(b.getY(i)*31));
  g.setAttribute('color',new T.BufferAttribute(color,3));m.add(g);g.dispose();
  const done=m.done('close vine');made.set(key,done);return done;
}
export function climberMaterial(kind){
  const m=new T.MeshStandardMaterial({map:leafAtlas(kind,512),alphaTest:.36,side:T.DoubleSide,roughness:.8});
  m.name='lush-'+kind+'-fol-0';return grows(declareFinish(m,{kind:'leaf'}),kind);
}
