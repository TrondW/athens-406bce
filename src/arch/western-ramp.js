// The Periclean ramp to the Propylaea. The marble stairs that visitors know are
// Roman, of 41-54 CE. In 406 a single broad ramp, over 21 m wide and some 80 m
// long, rose between the wings (Hollinshead 2015, p. 47, pl. 8a; Shear, JHS 119
// (1999), p. 105). Its north retaining wall survives, laid in courses of equal
// height, and rock cuttings mark the south edge. The road surface is lost: the
// limestone courses, their cleats, the worn wheel lines, the gutter along the
// north side and the low parapets are conjecture. So are the grooves across the
// middle lane, which gave the hooves of the victims a hold: ramps of other
// sanctuaries are roughened so, but nothing of this one tells. Litter at the sides
// is what the animals of a summer leave.
import {MeshBuilder} from './geom.js';
import {soiled,tinted} from './ramp-forecourt.js';
import {mulberry32} from '../core/rng.js';
import {rampEdges,rampHeight,rampTop,rampFoot} from '../world/way-grading.js';

const wall=.72,parapet=.62,course=.5;
const grey=(v,w=1)=>[v,v*(1-.02*w),v*(1-.065*w),1];
// Two lines of wheels, a cubit and a half either side of the middle, and the hooves
// between them. No two carts keep quite to one line, so the wear wanders.
const rut=.71,gutter={w:.52,lip:.13,deep:.085},cut=[-.36,-.24,-.13,-.04,.04,.13,.24,.36];
const wear=(x,v)=>{const line=rut+.045*Math.sin(v*.37)+.025*Math.sin(v*1.13+1),d=(Math.abs(x)-line)/(.16+.03*Math.sin(v*.21));
  // Here and there the line dies out for a few metres, on each side in its own place.
  const s=x<0?2:0,live=Math.min(1,Math.max(0,.62+.55*Math.sin(v*.31+s)+.35*Math.sin(v*.83+2.3*s)));
  return Math.exp(-d*d)*live};

// One length of the gutter: two lips and a trough cut in a single block, open at the
// joints, with the silt of the summer in its bed.
function channel(m,y,x,v0,v1,c){
  const g=.004,a=v0+g,b=v1-g,{w,lip,deep}=gutter,foot=.045,wet=c.map((q,i)=>i<3?q*[.47,.43,.37][i]:q),wall=c.map((q,i)=>i<3?q*.62:q);
  const strip=(p,q,hp,hq,k)=>m.quadP([p,y(b)-hp,b],[q,y(b)-hq,b],[q,y(a)-hq,a],[p,y(a)-hp,a],k);
  strip(x,x+lip,-.004,-.004,c);strip(x+w-lip,x+w-.006,-.004,0,c);
  strip(x+lip,x+lip+foot,-.004,deep,wall);strip(x+w-lip-foot,x+w-lip,deep,-.004,wall);
  strip(x+lip+foot,x+w-lip-foot,deep,deep,wet);
  strip(x,x+w,deep+.015,deep+.015,[.30,.27,.23,1]);
}

function paving(m,base,random){
  const y=v=>rampHeight(v)-base,[left,right]=rampEdges;
  let v=rampTop,k=0;
  while(v<rampFoot-.05){
    // Between the wings the road is narrower and stands clear of their steps.
    const narrow=v<20.6,a=narrow?-7.2:left,b=narrow?7.2:right;
    const end=Math.min(rampFoot,narrow?Math.min(20.6,v+.68):v+.68);
    // A climber looks along the paving at three or four degrees. Any higher
    // lip hides the stone behind it and the road turns to dark bands.
    const fade=Math.min(1,Math.max(.12,(v-30)/24));
    // No joint runs on from course to course, or the road would fall into three lanes.
    const track=2.1,cells=[],inside=narrow?a:a+gutter.w,step=[1.31,2.03,1.62,2.24,1.47,1.86],west=-1.05-step[k%6]*.55,east=1.05+step[(k*5+2)%6]*.55;
    for(let x=inside-(k%2?.75:0);x<b;){
      const w=1.15+random()*.75;
      let x0=Math.max(inside,x),x1=Math.min(b,x+w);
      if(b-x1<.45)x1=b;
      // The middle strip belongs to the animals and carts.
      if(x0<west&&x1>west)x1=west-x0<.4&&x1-west>.3?x1:west;
      if(x0>=west&&x0<east&&x1>east)x1=east-x0<.4&&x1-east>.3?x1:east;
      if(x1-x0>.02)cells.push([x0,x1]);
      x=x1;if(x>=b)break;
    }
    for(const [x0,x1] of cells){
      // One stone in four is hard and hardly marked, one here and there was replaced and is fresh.
      const h=Math.sin(k*12.99+x0*78.23)*437.585,own=h-Math.floor(h),worn=own<.25?.25:.6+.5*own;
      const mid=(x0+x1)/2,lane=!narrow&&Math.abs(mid)<track,rows=lane?2:1,t=(.37+.25*random()-(random()<.16?.09:0))*(lane?1.02:.72+.16*Math.max(0,1-Math.abs(Math.abs(mid)-2.8)/2));
      for(let r=0;r<rows;r++){
        const v0=v+(end-v)*r/rows,v1=v+(end-v)*(r+1)/rows,g=.0075;
        // Each stone stands a finger proud of the next one down.
        const lip=(rows>1?.0035:.007+.002*random())*fade,h0=y(v0)-.006,h1=y(v1)+lip,c=grey(t*(.98+.04*random()),.7+.8*random());c[3]=worn;
        const e=.012,dark=c.map((q,i)=>i<3?q*.86:q);
        // Where the wheels ran a stone is cut across its wear, in strips.
        const cuts=[x0+g,x1-g];
        if(!narrow&&Math.abs(mid)<track)for(const s of [-1,1])for(const d of cut){const q=s*rut+d;if(q>x0+.03&&q<x1-.03)cuts.push(q)}
        cuts.sort((p,q)=>p-q);
        // A groove across the head of each length in the lane. Dust fills it nearly to the brim,
        // or a climber would never see it.
        const rib=lane?.078:0,sunk=.004,dust=c.map((q,i)=>i<3?q*[.42,.36,.28][i]:0);
        if(rib){m.quadP([x0+g,h0-sunk,v0+rib],[x1-g,h0-sunk,v0+rib],[x1-g,h0-sunk,v0],[x0+g,h0-sunk,v0],dust);
          m.quadP([x0+g,h0,v0+rib+.006],[x1-g,h0,v0+rib+.006],[x1-g,h0-sunk,v0+rib],[x0+g,h0-sunk,v0+rib],dark)}
        const vs=v0+(rib?rib+.006:0);
        for(let i=0;i+1<cuts.length;i++){
          const p=cuts[i],q=cuts[i+1],k=cuts.length>2?.008*fade*worn:0,P=k*wear(p,v0),Q=k*wear(q,v0),P1=k*wear(p,v1),Q1=k*wear(q,v1);
          m.quadP([p,h1-P1,v1-e],[q,h1-Q1,v1-e],[q,h0-Q,vs],[p,h0-P,vs],c);
          m.quadP([p,h1-e-P1,v1],[q,h1-e-Q1,v1],[q,h1-Q1,v1-e],[p,h1-P1,v1-e],c);
        }
        m.quadP([x0+g,y(v1)-.16,v1],[x1-g,y(v1)-.16,v1],[x1-g,h1-e,v1],[x0+g,h1-e,v1],dark);
      }
    }
    // Bedding just below the joints.
    m.quadP([inside,y(end)-.022,end],[b,y(end)-.022,end],[b,y(v)-.022,v],[inside,y(v)-.022,v],[.25,.21,.16,1]);
    if(!narrow)channel(m,y,a,v,end,grey(.80+.14*random(),1));
    v=end;k++;
  }
}

// Dung and spilt straw, mostly beside the lane, where nobody sweeps before the feast.
function litter(m,base){
  const random=mulberry32(77031),y=v=>rampHeight(v)-base;
  const side=()=>{const s=random()<.42?-1:1;return s<0?-3-random()*7.6:3+random()*5.6};
  for(let i=0;i<46;i++){
    const x=random()<.16?(random()-.5)*4:side(),v=24+random()*56,r=.05+.075*random(),n=7,h=.018+.022*random(),turn=random()*6,old=random();
    const c=[.20+.16*old,.155+.13*old,.085+.09*old,0],ring=k=>Array.from({length:n},(_,j)=>{const a=turn+j/n*Math.PI*2,q=r*k*(.82+.3*Math.sin(j*2.7+turn));const V=v+q*Math.sin(a);return [x+q*Math.cos(a)*1.2,y(V)+(k<1?h:-.004),V]});
    const low=ring(1),high=ring(.6),top=[x,y(v)+h*1.12,v];
    for(let j=0;j<n;j++){const k=(j+1)%n;m.quadP(low[k],low[j],high[j],high[k],c.map((q,i)=>i<3?q*.8:q));m.triP(high[k],high[j],top,c)}
  }
  for(let i=0;i<34;i++){
    const x=side(),v=23+random()*58,wide=.25+.55*random();
    for(let j=0;j<16;j++){
      const a=random()*Math.PI,l=.05+.09*random(),q=(random()+random()-1)*wide,p=(random()+random()-1)*wide*.7,X=x+q,V=v+p,t=.62+.35*random(),dx=Math.cos(a)*l,dv=Math.sin(a)*l,e=.0035,up=.006+.008*random();
      const P=(s,o)=>{const w=V+s*dv+o*Math.cos(a)*e;return [X+s*dx-o*Math.sin(a)*e,y(w)+up,w]};
      m.quadP(P(-1,1),P(1,1),P(1,-1),P(-1,-1),[t,t*.80,t*.42,0]);
    }
  }
}

// One retaining wall. `s` is -1 on the north and 1 on the south. Level courses
// run into the hill and the coping follows the road.
function retaining(m,base,s,from,foot,random){
  const x0=s<0?rampEdges[0]:rampEdges[1],inner=x0,outer=x0+s*wall;
  const line=v=>rampHeight(v)-base+parapet,cap=.2,end=rampFoot-.35;
  const face=(x,dir,low)=>{
    // The solid core, a finger behind the faces of the blocks.
    const n=24,c=[.6,.57,.52,1];
    for(let i=0;i<n;i++){
      const a=from+(end-from)*i/n,b=from+(end-from)*(i+1)/n,q=x-dir*.03;
      const p=[[q,low(a),a],[q,low(b),b],[q,line(b)-cap,b],[q,line(a)-cap,a]];
      m.quadP(...(dir>0?p.reverse():p),c);
    }
    const top=line(from);
    const lowest=Math.min(...Array.from({length:13},(_,i)=>low(from+(end-from)*i/12)));
    for(let k=0,y=Math.floor(lowest/course)*course;y<top;y+=course,k++){
      for(let a=from-(k%2?.7:0);a<end;a+=1.4){
        const z0=Math.max(from,a);let z1=Math.min(end,a+1.4);
        if(z1-z0<.12||y+course<Math.min(low(z0),low(z1)))continue;
        // The slope of the coping may meet the bed of this course within the block: there the block ends.
        const bed=y+.004+.032;
        if(line(z0)-cap<bed)continue;
        if(line(z1)-cap<bed){let p=z0,q=z1;for(let i=0;i<14;i++){const c=(p+q)/2;if(line(c)-cap<bed)q=c;else p=c}z1=p;if(z1-z0<.07)continue}
        const t=.84+.14*random(),c=grey(t,.8+random()),e=.014,y0=y+.004,g=.004;
        // The block stops at the slope of the coping: level as far as its course, then cut to the fall.
        const flat=y+course-.004,top=z=>Math.min(flat,line(z)-cap),nodes=[z0,z1];
        if(top(z0)<y0+.02)continue;
        if(line(z0)-cap>flat&&line(z1)-cap<flat){let p=z0,q=z1;for(let i=0;i<14;i++){const c=(p+q)/2;if(line(c)-cap<flat)q=c;else p=c}nodes.splice(1,0,p)}
        const X=x,Q=x-dir*e;
        const quad=(p)=>m.quadP(...(dir>0?p.reverse():p),c);
        for(let i=0;i+1<nodes.length;i++){
          const last=i+2===nodes.length,a=nodes[i]+(i?0:g),b=nodes[i+1]-(last?g:0),A=a+(i?0:e),B=b-(last?e:0);
          const ha=top(nodes[i]),hb=Math.max(top(nodes[i+1]),y0),HA=Math.max(y0+e,ha-e),HB=Math.max(y0+e,hb-e);
          quad([[X,y0+e,A],[X,y0+e,B],[X,HB,B],[X,HA,A]]);
          quad([[X,HA,A],[X,HB,B],[Q,hb,b],[Q,ha,a]]);
          quad([[Q,y0,a],[Q,y0,b],[X,y0+e,B],[X,y0+e,A]]);
          if(!i)quad([[Q,y0,a],[X,y0+e,A],[X,HA,A],[Q,ha,a]]);
        }
      }
    }
  };
  face(inner,-s,v=>rampHeight(v)-base-.3);
  face(outer,s,v=>foot(outer+s*.4,v)-.6);
}

function copings(m,base,s,from,random){
  const line=v=>rampHeight(v)-base+parapet,end=rampFoot-.35,cap=.2;
  const x0=s<0?rampEdges[0]-wall-.07:rampEdges[1]-.07,x1=x0+wall+.14;
  const n=Math.round((end-from)/1.5);
  for(let i=0;i<n;i++){
    const a=from+(end-from)*i/n+.004,b=from+(end-from)*(i+1)/n-.004,e=.03,c=grey(.93+.07*random(),.6);
    const y=(v,d)=>line(v)-d,mid=(x0+x1)/2;
    // Weathered top, falling to both sides, and a plain face.
    m.quadP([x0,y(b,e),b],[mid,y(b,0),b],[mid,y(a,0),a],[x0,y(a,e),a],c);
    m.quadP([mid,y(b,0),b],[x1,y(b,e),b],[x1,y(a,e),a],[mid,y(a,0),a],c);
    m.quadP([x0,y(a,cap),a],[x0,y(b,cap),b],[x0,y(b,e),b],[x0,y(a,e),a],c);
    m.quadP([x1,y(b,cap),b],[x1,y(a,cap),a],[x1,y(a,e),a],[x1,y(b,e),b],c);
    m.quadP([x0,y(a,cap),a],[x1,y(a,cap),a],[x1,y(b,cap),b],[x0,y(b,cap),b],c);
    m.quadP([x0,y(b,cap),b],[x1,y(b,cap),b],[x1,y(b,e),b],[x0,y(b,e),b],c);
    m.quadP([x1,y(a,cap),a],[x0,y(a,cap),a],[x0,y(a,e),a],[x1,y(a,e),a],c);
    // The two gables under the ridge, or the sky shows through each joint.
    m.triP([x0,y(b,e),b],[x1,y(b,e),b],[mid,y(b,0),b],c);m.triP([x1,y(a,e),a],[x0,y(a,e),a],[mid,y(a,0),a],c);
  }
  // A plain end block on two steps.
  const X=(x0+x1)/2,z=rampFoot+.12,y0=rampHeight(rampFoot)-base-1;
  for(const [w,h,t] of [[.62,1.2,.88],[.53,1.38,.93],[.46,2.02,.95],[.53,2.18,.99]]){
    const c=grey(t,.7),[a,b,p,q]=[X-w,X+w,z-w,z+w],Y=y0+h;
    m.quadP([a,Y,q],[b,Y,q],[b,Y,p],[a,Y,p],c);
    m.quadP([a,y0,q],[b,y0,q],[b,Y,q],[a,Y,q],c);m.quadP([b,y0,p],[a,y0,p],[a,Y,p],[b,Y,p],c);
    m.quadP([b,y0,q],[b,y0,p],[b,Y,p],[b,Y,q],c);m.quadP([a,y0,p],[a,y0,q],[a,Y,q],[a,Y,p],c);
  }
  return {x:X,z,w:1.24,top:y0+2.18};
}

// The full sun of noon draws all pale stone together, so the tones lie well apart.
// Dust lies in the wheel lines; between and beside them hooves and feet keep the stone pale.
function trodden(g){
  // The fourth number of a stone says how far it is worn.
  const p=g.attributes.position,c=g.attributes.aux;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),v=p.getZ(i);if(v<20.6||Math.abs(x)>4)continue;
    const w=wear(x,v)*c.getW(i),t=(1-.27*w)*(1+.10*Math.exp(-((x/.45)**2))+.06*Math.exp(-(((Math.abs(x)-1.5)/.6)**2)));
    c.setXYZ(i,c.getX(i)*t,c.getY(i)*t*(1-.012*w),c.getZ(i)*t*(1-.035*w));
  }
  return g;
}

export const parapetFrom={north:21.2,south:33.6};
export function westernRamp({base,ground}){
  const road=new MeshBuilder(),walls=new MeshBuilder(),caps=new MeshBuilder(),random=mulberry32(4370432);
  paving(road,base,random);litter(road,base);
  const obstacles=[];
  for(const [s,from] of [[-1,parapetFrom.north],[1,parapetFrom.south]]){
    retaining(walls,base,s,from,ground,random);
    const end=copings(caps,base,s,from,random),x=(s<0?rampEdges[0]:rampEdges[1])+s*wall/2;
    for(let v=from;v<rampFoot-.4;v+=6){
      const w=Math.min(rampFoot-.35,v+6);
      obstacles.push({x,z:(v+w)/2,w:wall+.14,d:w-v,top:rampHeight(v)-base+parapet});
    }
    obstacles.push({x:end.x,z:end.z,w:end.w,d:end.w,top:end.top});
  }
  return {road:tinted(soiled(trodden(road.geometry()),x=>Math.min(1,Math.max(0,(Math.abs(x)-5)/4)))),walls:tinted(walls.geometry()),caps:tinted(caps.geometry()),obstacles};
}
