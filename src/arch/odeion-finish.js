// Element sizes below are a study of joinery, shadow and wear. No original
// door, floor pattern or wall course is claimed for this reconstruction.
import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,RedFormat,TorusGeometry} from 'three';
import {MeshBuilder,boxC,lathe} from './geom.js';
import {mulberry32} from '../core/rng.js';

// Cut the ashlar to the raking cap and the two newels already in the
// built flight. Only the exposed outer face needs dressing. The unbroken
// wall behind it forms the recessed bed and still carries the coping.
export function odeionCheekCourses(wall,{lx,lz,dirX,dirZ,width,cheekWidth,topY,riserH,treadD},grade){
  const {position:p,normal:n,color}=wall.attributes;
  const edge=width/2+cheekWidth;
  let end=0,bottom=0;
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)-lx,v=p.getZ(i)-lz;
    if(Math.abs(Math.abs(u*dirZ-v*dirX)-edge)>.0001)continue;
    if(Math.abs(n.getX(i)*dirZ-n.getZ(i)*dirX)<.999)continue;
    end=Math.max(end,u*dirX+v*dirZ);
    bottom=Math.min(bottom,p.getY(i));
    color.setXYZ(i,.37,.33,.29);
  }
  const m=new MeshBuilder(),rgb=[],uv=[],rng=mulberry32(406077);
  const pitch=riserH/treadD,crest=topY+.72-.079;
  const rise=.94,span=2.24;
  for(const sign of [-1,1]){
    const nx=dirZ*sign,nz=-dirX*sign;
    const at=(u,y,d)=>[lx+dirX*u+nx*d,y,lz+dirZ*u+nz*d];
    const ground=u=>{const [x,,z]=at(u,0,edge);return grade(x,z)};
    for(let row=0;crest-row*rise>bottom;row++){
      const high=crest-row*rise-.012,low=high-rise+.024;
      const last=Math.min((crest-low)/pitch,end-.46);
      const shift=(row%2)*span*.5;
      let left=.52;
      for(let col=1;left<last;col++){
        const right=Math.min(last,col*span-shift+(rng()-.5)*.24);
        const a=left+.008,b=right-.008;
        left=right;
        if(b-a<.016||high<Math.min(ground(a),ground(b),ground((a+b)*.5))-.17)continue;
        // A clipped header can be a triangle, a trapezoid or a pentagon.
        const points=[[a,low],[b,low],[b,Math.min(high,crest-b*pitch)]];
        const turn=(crest-high)/pitch;
        if(turn>a&&turn<b)points.push([turn,high]);
        points.push([a,Math.min(high,crest-a*pitch)]);
        const depth=edge+.016+rng()*.006,light=.83+.24*rng(),warm=(rng()-.5)*.07;
        const ids=[];
        for(const [u,y] of points){
          const exposure=Math.min(1,Math.max(0,(y-ground(u))*.92));
          const v=light*(.79+.21*exposure)*(y===low?.94:1);
          rgb.push(v+warm,v,v-warm);
          uv.push(u*.35,y*.35);
          ids.push(m.v(...at(u,y,depth),nx,0,nz));
        }
        for(let i=2;i<ids.length;i++){
          if(sign<0)m.t(ids[0],ids[i-1],ids[i]);
          else m.t(ids[0],ids[i],ids[i-1]);
        }
      }
    }
  }
  const geometry=m.geometry();
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new Float32BufferAttribute(rgb,3));
  return geometry;
}

// The two slopes fall away at different rates on either side of a hip.
// A flat underside leaves daylight through both edges. Follow the actual
// planes below every overlap and taper all four runs to the same summit.
// The lap, course length and small profile changes are conjectural.
export function odeionHips(halfW,halfL,rise){
  const m=new MeshBuilder(),uv=[],rng=mulberry32(443);
  const run=Math.hypot(halfW,halfL),slope=Math.hypot(run,rise);
  const courses=Math.round(slope/.72),step=(1-.29/run)/courses;
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const start=m.count;
    function section(t,height,half){
      const point=(u,edge)=>{
        const x=sx*halfW*(1-t)+sz*halfL*u/run;
        const z=sz*halfL*(1-t)-sx*halfW*u/run;
        const bed=rise*(1-Math.max(Math.abs(x)/halfW,Math.abs(z)/halfL));
        return [x,edge?bed-.009:rise*t+height,z];
      };
      return [point(-.215,true),point(-half),point(half),point(.215,true)];
    }
    function span(a,b){
      for(let i=0;i<3;i++)m.quadP(a[i],a[i+1],b[i+1],b[i]);
    }
    let previous;
    for(let i=0;i<courses;i++){
      const a=section(i*step,.181+.008*rng(),.108+.005*rng());
      const b=section((i+1)*step-.016/slope,.153+.006*rng(),.098);
      if(previous)span(previous,a);
      else m.quadP(a[3],a[2],a[1],a[0]);
      span(a,b);
      previous=b;
    }
    const tip=[0,rise+.174,0];
    for(let i=0;i<3;i++)m.triP(previous[i],previous[i+1],tip);
    const coordinates=m.P.array;
    for(let i=start;i<m.count;i++){
      const x=coordinates[3*i],z=coordinates[3*i+2];
      uv.push((sz*x*halfL-sx*z*halfW)/run*.24,(sx*x*halfW+sz*z*halfL)/run*.24);
    }
  }
  // Close the small wedges between the four laps where the axial
  // cover tiles end. The edge of this clay cap follows both pitches.
  const start=m.count;
  const edge=(i,r)=>{
    const a=i*Math.PI/8,x=r*Math.sin(a),z=r*Math.cos(a);
    const y=r>.15 ? rise*(1-Math.max(Math.abs(x)/halfW,Math.abs(z)/halfL))-.007 : rise+.107;
    return [x,y,z];
  };
  for(let i=0;i<16;i++){
    m.quadP(edge(i,.173),edge(i+1,.173),edge(i+1,.14),edge(i,.14));
    m.triP(edge(i,.14),edge(i+1,.14),[0,rise+.196,0]);
  }
  for(let i=start;i<m.count;i++)uv.push(m.P.array[3*i]*.24,m.P.array[3*i+2]*.24);
  const g=m.geometry();
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  return g;
}

// Only the dressed face and arrises show. The five quads meet a continuous
// recessed bed. +Z is outward and the orthogonal courses use the same cut.
function face(m,x0,x1,y0,y1,depth,b,base=0){
  const front=[[x0+b,y0+b,depth],[x1-b,y0+b,depth],[x1-b,y1-b,depth],[x0+b,y1-b,depth]];
  const edge=[[x0,y0,base],[x1,y0,base],[x1,y1,base],[x0,y1,base]];
  m.quadP(...front);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    m.quadP(edge[i],edge[j],front[j],front[i]);
  }
}

// The deep porch receives very little direct sun. Bake ambient visibility
// against the actual column bases, sills and wall returns. Leave directional
// lighting and the worn, stepped profile to the normal shadow pass.
function porchContact({W,L,back,thickness,doors,columns,axis},geometry,bed){
  const span=W+.86,depth=L/2+.43-back;
  const width=Math.ceil(span*24),height=Math.ceil(depth*24);
  const pixels=new Uint8Array(width*height),front=doors.filter(d=>!d.angle);
  for(let i=0;i<width;i++){
    const x=span*((i+.5)/width-.5);
    let column=Infinity,sill=Infinity;
    for(const u of columns)column=Math.min(column,Math.abs(x-u));
    for(const d of front)sill=Math.min(sill,Math.max(0,Math.abs(x-d.x)-d.w/2-.39));
    const side=Math.max(0,W/2-thickness-Math.abs(x));
    for(let j=0;j<height;j++){
      const z=depth*(j+.5)/height;
      const dz=Math.max(0,z-.516),end=Math.max(0,back+z-L/2),shaft=back+z-axis;
      const gap=Math.max(0,Math.min(z-.11,Math.sqrt(side*side+end*end),
        Math.sqrt(column*column+shaft*shaft)-.522,Math.sqrt(sill*sill+dz*dz)));
      const shade=.6*Math.exp(-gap/.069)+.18*Math.exp(-gap/.31);
      pixels[j*width+i]=Math.round(255*(1-shade));
    }
  }
  const {position:p}=geometry.attributes;
  const chart=new Float32Array(2*p.count);
  // Park the outer steps on a neutral sample in the middle of the aisle.
  chart.fill(.5,0,bed*2);
  for(let i=bed;i<p.count;i++){
    chart[2*i]=p.getX(i)/span+.5;
    chart[2*i+1]=(p.getZ(i)-back)/depth;
  }
  geometry.setAttribute('uv1',new Float32BufferAttribute(chart,2));
  const contact=new DataTexture(pixels,width,height,RedFormat);
  contact.name='Odeion porch contact';
  contact.channel=1;
  contact.generateMipmaps=true;
  contact.minFilter=LinearMipmapLinearFilter;
  contact.magFilter=LinearFilter;
  contact.needsUpdate=true;
  return contact;
}

// The upper course belongs to the stylobate itself. Each shaft is centred
// on one block. There are no independent pads or bases under the Doric order.
export function odeionSteps(p,material){
  const {W,L,back,bay}=p;
  const m=new MeshBuilder(),rand=mulberry32(438),tint=mulberry32(447);
  const blocks=[];
  let bed;
  for(let i=3;i>=0;i--){
    const w=W+.86+i*.68,l=L+.86+i*.68,y=-.19*i;
    boxC(m,0,y-.122,0,w-.09,.136,l-.09);
    if(i)boxC(m,0,y-.027,0,w,.054,l,.004);
    else{
      boxC(m,0,-.027,(back-l/2)/2,w,.054,l/2+back);
      bed=m.count;
      boxC(m,0,-.035,(back+l/2)/2,w,.038,l/2-back);
      m.push().rotateX(-Math.PI/2);
      const n=6,d=(p.axis-.76-back)/n;
      for(let j=0;j<=n;j++){
        const z0=back+j*d,z1=j===n?l/2:z0+d;
        const pitch=bay/4;
        for(let k=-21;k<=21;k++){
          const x=(k+(j%2)*.5)*pitch;
          const a=Math.max(-w/2,x-pitch/2),b=Math.min(w/2,x+pitch/2);
          if(b-a<.01)continue;
          const bearing=j===n&&k%4===0;
          const high=bearing?0:-rand()*.0018;
          blocks.push({first:m.count,tone:.939+.086*tint(),warmth:(tint()-.5)*.041});
          face(m,a+.002,b-.002,-z1+.002,-z0-.002,high,.004+rand()*.004,-.016);
        }
      }
      m.pop();
    }
  }
  // Keep a common quarry tone through the face and all four arrises.
  // A warm band of dust accumulates against the hall and in the joints.
  const g=m.geometry(),position=g.attributes.position;
  const rgb=new Float32Array(m.count*3).fill(1);
  rgb.fill(.72,bed*3,blocks[0].first*3);
  for(const [j,{first,tone,warmth}] of blocks.entries()){
    const end=blocks[j+1]?.first??m.count;
    for(let i=first;i<end;i++){
      const atWall=Math.max(0,1-(position.getZ(i)-back)/.74);
      const dust=atWall*(.79+.13*Math.sin(1.57*position.getX(i)));
      const stone=tone-(position.getY(i)<-.012 ? .17 : 0);
      rgb[i*3]=stone+warmth-.086*dust;
      rgb[i*3+1]=stone-.122*dust;
      rgb[i*3+2]=stone-warmth-.174*dust;
    }
  }
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  if(material)material.aoMap=porchContact(p,g,bed);
  return g;
}

function wallFinish(m,width,openings,rng){
  let from=-width/2;
  const bay=end=>{
    const span=end-from;
    if(span<=0)return;
    const blocks=Math.max(1,Math.round(span/1.46));
    for(let j=0;j<blocks;j++){
      const a=from+span*j/blocks,b=a+span/blocks;
      face(m.poros,a+.002,b-.002,.006,1.082,.11+rng()*.004,.009+rng()*.005,.086);
    }
    boxC(m.poros,(from+end)/2,.548,.04,span,1.09,.092);
    boxC(m.trim,(from+end)/2,1.146,.055,span,.123,.18,.008);
    boxC(m.trim,(from+end)/2,1.227,.068,span,.043,.182,.005);
  };
  for(const [x,w] of openings){
    bay(x-w/2-.32);
    from=x+w/2+.32;
  }
  bay(width/2);
}

function entry(m,{x,z,angle,w,h}){
  const {trim,boards,frame,bronze}=m;
  const half=w/2;
  for(const b of [trim,boards,frame,bronze])b.push().translate(x,0,z).rotateY(angle);
  // Two independent timber leaves between deep rebated jambs. Inset
  // planks are closed at the back. Rails stop on either side of the seam.
  const sill=.14;
  boxC(trim,0,sill/2,.243,w+.78,sill,.546,.012);
  boxC(boards,0,(sill+h)/2,.019,w,h-sill,.046,0,null,{nz:false,bottom:false,top:false,px:false,nx:false});
  for(const s of [-1,1]){
    const side=s*(half+.16);
    boxC(trim,side,(sill+h)/2,.209,.32,h-sill,.462,.012,null,{top:false,bottom:false,nz:false});
    boxC(trim,s*(half+.224),(sill+h)/2,.456,.153,h-sill,.042,.006);
    boxC(trim,s*(half+.104),(sill+h)/2,.446,.041,h-sill,.021,.004);
    const pitch=(half-.012)/6;
    for(let j=0;j<6;j++){
      boxC(boards,s*((j+.5)*pitch+.006),(sill+h)/2,.088,pitch-.004,h-sill-.018,.104,.004,null,{nz:false});
    }
    for(const u of [.112,half-.112])
      boxC(frame,s*u,(sill+h)/2,.161,.20,h-sill-.02,.056,.009,null,{nz:false});
    for(const y of [sill+.17,1.995,3.72,h-.17]){
      boxC(frame,s*half/2,y,.164,half-.414,.246,.062,.008,null,{nz:false});
      boxC(bronze,s*half/2,y,.204,half-.095,.075,.034,.004);
      for(const t of [.103,.50,half-.50,half-.103]){
        bronze.push().translate(s*t,y,.219).rotateX(Math.PI/2);
        lathe(bronze,[[.029,0],[.026,.013],[.012,.024]],8,{capTop:true,capBottom:false});
        bronze.pop();
      }
    }
    // A suspended bronze ring hooks over the top of its projecting pin.
    const u=s*.346,y=1.45;
    bronze.push().translate(u,y,.137).rotateX(Math.PI/2);
    lathe(bronze,[[.106,0],[.106,.012],[.077,.02],[.033,.023],[.028,.068]],16,{capTop:true});
    bronze.pop();
    bronze.merge(new TorusGeometry(.091,.013,6,24).translate(u,y-.050,.191));
  }
  boxC(trim,0,h+.175,.211,w+.71,.35,.486,.012);
  boxC(trim,0,h+.402,.23,w+.815,.104,.556,.008);
  boxC(trim,0,h+.51,.244,w+1.018,.114,.628,.008);
  for(const b of [trim,boards,frame,bronze])b.pop();
}

// One continuous bedding surface behind the visible blocks keeps a
// narrow shaded V at each horizontal joint. The upper wall has the
// same module as the orthostates beneath it. Offset the joints in
// every other course and carry the colour of a stone up its face.
export function odeionCourses({W,L,thickness,back}){
  const m=new MeshBuilder(),colour=[],rand=mulberry32(406308);
  const start=1.245,h=(8.28-start)/10,projection=.019;
  const side=L-thickness+projection;
  for(const [x,z,angle,width] of [
    [0,-L/2,Math.PI,W+2*projection],
    [W/2,-(thickness+projection)/2,Math.PI/2,side],
    [-W/2,-(thickness+projection)/2,-Math.PI/2,side],
    [0,back,0,W-2*thickness]
  ]){
    m.push().translate(x,0,z).rotateY(angle);
    const n=Math.round(width/1.46),pitch=width/n;
    for(let row=0;row<10;row++){
      const a=row*h+start,b=a+h,d=projection;
      for(let i=0;i<n+row%2;i++){
        const l=Math.max(0,i-row%2*.5)*pitch-width/2;
        const r=Math.min(n,i+1-row%2*.5)*pitch-width/2;
        const k=.0028;
        m.quadP([l+k,a+.009,d],[r-k,a+.009,d],[r-k,b-.009,d],[l+k,b-.009,d]);
        const tone=.933+rand()*.137,warmth=(rand()-.5)*.052;
        for(const v of [1,1,.973,.973]){
          const shade=tone*v*(row===9?.91:1);
          colour.push(shade+warmth,shade,shade-warmth);
        }
      }
      const l=-width/2,r=width/2;
      // The 9 mm lips turn 21 mm into the joint. Roll the normals from
      // the block into the recess, so a single sample of the underside
      // cannot switch a whole pixel from full sun to complete shade.
      function lip(x,y,z,ny,shade){
        colour.push(shade,shade*.97,shade*.92);
        return m.v(x,y,z,0,ny,1);
      }
      m.q(lip(l,a,-.002,-.14,.79),lip(r,a,-.002,-.14,.79),
        lip(r,a+.009,d,-.058,.955),lip(l,a+.009,d,-.058,.955));
      m.q(lip(l,b-.009,d,.058,.978),lip(r,b-.009,d,.058,.978),
        lip(r,b,-.002,.14,.79),lip(l,b,-.002,.14,.79));
    }
    m.pop();
  }
  const g=m.geometry();
  g.setAttribute('color',new Float32BufferAttribute(colour,3));
  return g;
}

// Exterior only. Seat the grilles in the jambs and sill, forward of the
// shaded backing. Openings use the existing side bays, not the porch.
function clerestory(m,p){
  const {trim,bronze,recess}=m;
  for(const side of [-1,1])for(const n of [-4,-3,-2,-1,1,2,3,4]){
    for(const b of [trim,bronze,recess])b.push().translate(side*p.W/2,5.45,n*p.bay).rotateY(side*Math.PI/2);
    const e=.825,w=.775;
    const seated={nz:false},between={nz:false,top:false,bottom:false};
    for(const s of [-1,1]){
      boxC(trim,s*(w+.08),0,.135,.20,2*e,.28,0,null,between);
      boxC(bronze,s*.41,0,.143,.042,2*e,.044,0,null,{top:false,bottom:false});
      boxC(bronze,0,s*.264,.123,1.536,.04,.048,0,null,{px:false,nx:false});
    }
    boxC(trim,0,-e-.08,.155,1.99,.18,.34,0,null,seated);
    boxC(trim,0,e+.10,.175,2.05,.20,.38,0,null,seated);
    boxC(trim,0,e+.24,.215,2.19,.10,.46,0,null,seated);
    boxC(trim,0,0,.095,.14,2*e,.20,0,null,between);
    recess.quadP([-w,-e,.095],[w,-e,.095],[w,e,.095],[-w,e,.095]);
    for(const b of [trim,bronze,recess])b.pop();
  }
}

export function odeionFinish(p){
  const m=Object.fromEntries(['poros','trim','boards','frame','bronze','recess'].map(k=>[k,new MeshBuilder()]));
  const {W,L,back,thickness,doors}=p,rng=mulberry32(406);
  const front=doors.filter(d=>!d.angle).map(d=>[d.x,d.w]);
  // Return the base course to the back of each anta. The upper fillet
  // wraps all four corners below the projecting stone course.
  const inset=thickness+.12,depth=L-inset;
  for(const s of [-1,1]){
    boxC(m.trim,0,8.335,s*(L/2+.055),W+.29,.13,.18,.009);
    boxC(m.trim,s*(W/2+.055),8.335,0,.18,.13,L-.07,.009);
  }
  for(const [x,z,angle,width,openings] of [
    [0,back,0,W-2*thickness,front],
    [0,-L/2,Math.PI,W,[]],
    [-W/2,-inset/2,-Math.PI/2,depth,[[inset/2,3.2]]],
    [W/2,-inset/2,Math.PI/2,depth,[[-inset/2,3.2]]],
  ]){
    for(const b of [m.poros,m.trim])b.push().translate(x,0,z).rotateY(angle);
    wallFinish(m,width,openings,rng);
    for(const b of [m.poros,m.trim])b.pop();
  }
  for(const door of doors)entry(m,door);
  clerestory(m,p);
  return m;
}
