// What makes the hero's plot look lived in: the trodden court with its damp,
// its paths and its gutter, the walls of the ruin, shutters and doors, washing,
// herbs, the dung heap and the mess of building. Used by home-build.js, in the
// frame of the plot (home-site.js). Every colour is a linear colour in the
// vertices, so all of it is two meshes.
//
// Known: courts of beaten earth or cobbles, a drain that takes the rain through
// the street wall (Olynthus VIII; Thompson and Wycherley, Agora XIV), mudbrick
// of about 45 x 45 x 9 cm on a rubble socle under lime, small high windows
// closed with wooden shutters or a lattice, dung kept for the fields. The
// colours of the doors and where each thing stands are conjecture.
import {Mesh,MeshStandardMaterial,DoubleSide,BackSide,BufferAttribute} from 'three';
import {boxC} from '../arch/geom.js';
import {clayFloorMaterial} from '../materials/mortar.js';
import {ensureStoneUV} from '../arch/temple-distance.js';
import {brickCourse,mudbrickWidth} from '../materials/attic-earth.js';
import {declareFinish} from '../materials/finish.js';
import {gardenCrop} from '../plants/garden-crops.js';
import {yardHerb} from '../city/yard-herbs.js';
import {pellitory} from './civic-plants.js';

const dyes={blue:[.035,.125,.30],red:[.30,.045,.025],white:[.78,.75,.68],green:[.06,.17,.09],wood:[.24,.125,.060],dark:[.012,.010,.009],
  iron:[.045,.040,.036],lime:[.80,.78,.72],brick:[.42,.285,.175],straw:[.55,.41,.17],ash:[.34,.33,.31],dung:[.085,.055,.030],clay:[.40,.185,.095],saffron:[.62,.34,.06],stone:[.42,.39,.33]};
const c=(name,k=1)=>{const d=dyes[name];return [d[0]*k,d[1]*k,d[2]*k,0]};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),ease=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const block=(m,x,y,z,w,h,d,colour)=>{
  const [a,b,e,f,g,i]=[x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2];
  m.quadP([a,e,i],[b,e,i],[b,f,i],[a,f,i],colour);m.quadP([b,e,g],[a,e,g],[a,f,g],[b,f,g],colour);
  m.quadP([b,e,i],[b,e,g],[b,f,g],[b,f,i],colour);m.quadP([a,e,g],[a,e,i],[a,f,i],[a,f,g],colour);
  m.quadP([a,f,i],[b,f,i],[b,f,g],[a,f,g],colour);m.quadP([a,e,g],[b,e,g],[b,e,i],[a,e,i],colour);
};
// A round stick or cord along points.
const rod=(m,line,R,colour,n=6)=>{
  const ring=line.map((p,i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t);for(const k of [0,1,2])t[k]/=l;
    const u=Math.abs(t[1])>.9?[1,0,0]:[0,1,0],x=[u[1]*t[2]-u[2]*t[1],u[2]*t[0]-u[0]*t[2],u[0]*t[1]-u[1]*t[0]],h=Math.hypot(...x);for(const k of [0,1,2])x[k]/=h;
    const y=[t[1]*x[2]-t[2]*x[1],t[2]*x[0]-t[0]*x[2],t[0]*x[1]-t[1]*x[0]];
    return Array.from({length:n},(_,j)=>{const q=j*2*Math.PI/n,c=Math.cos(q)*R,s=Math.sin(q)*R;return [p[0]+x[0]*c+y[0]*s,p[1]+x[1]*c+y[1]*s,p[2]+x[2]*c+y[2]*s]})});
  for(let i=1;i<ring.length;i++)for(let j=0;j<n;j++)m.quadP(ring[i-1][j],ring[i-1][(j+1)%n],ring[i][(j+1)%n],ring[i][j],colour);
};
const span=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const frame=(list,x,z,yaw,draw)=>{for(const m of list)m.push().translate(x,0,z).rotateY(yaw);draw();for(const m of list)m.pop()};
// Two octaves of smooth noise on the floor of the plot.
const spot=(i,j)=>{let h=Math.imul(i*374761393+j*668265263|0,1274126177);h^=h>>>15;h=Math.imul(h,2246822519);return ((h^h>>>13)>>>0)/4294967296};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return (spot(i,j)*(1-a)+spot(i+1,j)*a)*(1-b)+(spot(i,j+1)*(1-a)+spot(i+1,j+1)*a)*b};

/** A mesh of one of the two builders. */
let paint;
export function joinery(name,m,kind){
  const g=m.geometry(),a=g.attributes.aux.array,color=new Float32Array(a.length/4*3);
  for(let i=0,j=0;i<a.length;i+=4){color[j++]=a[i];color[j++]=a[i+1];color[j++]=a[i+2]}
  g.setAttribute('color',new BufferAttribute(color,3));g.deleteAttribute('aux');ensureStoneUV(g);
  const mesh=new Mesh(g,kind==='earth'?clayFloorMaterial():paint??=declareFinish(new MeshStandardMaterial({name:'home joinery',roughness:.84,vertexColors:true,side:DoubleSide,shadowSide:BackSide}),{kind:'plain'}));
  mesh.name=name;mesh.castShadow=mesh.userData.castShadow=kind!=='earth';mesh.receiveShadow=true;return mesh;
}

// ---- the floor of the court ----
const W=-8.09,E=8.09,B=-12.32,F=-.03,STEP=.28;
const near=(x,z,line)=>{let d=9;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[u,v]=line[i],p=u-a,q=v-b,t=Math.max(0,Math.min(1,((x-a)*p+(z-b)*q)/(p*p+q*q)));d=Math.min(d,Math.hypot(x-a-p*t,z-b-q*t))}return d};
export function yardFloor(m,stage,choice){
  const paths=[[[0,0],[.7,-2.2],[1.5,-4.4],[stage<2?4.0:3.4,-6.35]]];
  if(stage>=3)paths.push([[1.5,-4.9],[.2,-5.5],[-2.1,-5.9]],[[3.2,-6.6],[1.6,-6.9],[-.1,-6.0]]);
  if(stage>=4)paths.push([[.5,-2],[-1.4,-3.2],[-4.5,-3.3]]);if(stage>=6)paths.push([[1.4,-6],[1.3,-9],[-.4,-10.8]]);
  const nx=Math.round((E-W)/STEP),nz=Math.round((F-B)/STEP),ids=[];
  const base=[.27,.192,.120],pale=[.56,.465,.335],damp=[.085,.062,.044],dust=[.33,.25,.165],moss=[.17,.17,.085];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=W+(E-W)*i/nx,z=B+(F-B)*j/nz,n=noise(x*.8+40,z*.8+40)*.65+noise(x*2.7,z*2.7)*.35,fine=noise(x*6.1+9,z*6.1);
    let k=mix(base,dust,ease(.35,.75,n));
    const d=Math.min(...paths.map(p=>near(x,z,p)))+.34*(n-.5);
    if(stage)k=mix(k,pale,.85*(1-ease(.22,.78,d)));
    // The broom reaches the walls: a paler strip, and a dark line where the rain drips and moss holds on.
    const edge=Math.min(x-W,E-x,z-B,F-z);
    k=mix(k,moss,(stage?.55:.85)*(1-ease(.05,.42,edge+.3*(n-.5))));if(stage)k=mix(k,pale,.28*(1-ease(.15,.35,Math.abs(edge-.75))));
    if(stage>=3){const q=Math.hypot(x+3.02,z+6.55)+.7*(n-.5);k=mix(k,damp,.9*(1-ease(.75,1.75,q)));
      // What is spilled runs towards the drain.
      k=mix(k,damp,.55*(1-ease(.06,.34,near(x,z,[[-3.4,-5.6],[-4.0,-3.4],[-4.15,-.8]])+.2*(n-.5))));}
    if(stage)k=mix(k,damp,.7*(1-ease(.05,.35,Math.abs(z+.62)+.12*(n-.5))));
    if(stage)k=mix(k,[.13,.095,.06],.8*(1-ease(.35,1.15,Math.hypot(x+7.2,z+6.25)+.5*(n-.5))));
    if(!stage)k=mix(k,[.20,.19,.09],.6*ease(.52,.72,noise(x*.55+7,z*.55+3)));
    if(choice==='kiln'&&stage>=4)k=mix(k,[.10,.075,.06],.7*(1-ease(.9,2.1,Math.hypot(x+5.6,z+2.5)+.6*(n-.5))));
    const s=.90+.20*fine;ids.push(m.v(x,.004+.008*(n-.5)*Math.max(0,Math.min(1,edge*2)),z,0,1,0,[k[0]*s,k[1]*s,k[2]*s,0]));
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=ids[j*(nx+1)+i],b=ids[(j+1)*(nx+1)+i];m.q(a,b,b+1,a+1)}
}
/** Rain and slops along the foot of the street wall, out through a hole into the street. */
export function gutter(parts,random,stage){
  const s=parts.fieldstone,m=parts.joinery;
  // Grit and straw that the broom has missed, most of it along the walls.
  for(let i=0;i<260;i++){
    const e=random()**2*3.2,q=random(),side=i%4,x=side===0?W+.3+e:side===1?E-.3-e:W+.3+(E-W-.6)*q,z=side===2?B+.3+e:side===3?F-.9-e:B+.3+(F-B-1.2)*q;
    m.push().translate(x,.016,z).rotateY(random()*6.28);
    if(i%3)block(m,0,0,0,.03+.05*random(),.02,.03+.03*random(),c('stone',.6+.6*random()));else block(m,0,0,0,.10+.12*random(),.006,.007,c('straw',.7+.5*random()));m.pop();
  }
  if(!stage)return;
  for(const z of [-.47,-.77])for(let x=-7.7;x<7.4;x+=.42){
    if(Math.abs(x)<.85||x>2.2&&x<3.9&&z<-.7)continue;
    s.push().translate(x+.05*random(),.02,z).rotateY((random()-.5)*.14);boxC(s,0,0,0,.36+.05*random(),.10+.03*random(),.11+.03*random(),.02,[.92+.2*random(),0,0,0]);s.pop();
  }
  for(let i=0;i<4;i++)boxC(parts['ashlar-poros'],-.63+i*.42,.03,-.62,.40,.08,.46,.012,[1.2+.1*random(),0,0,0]);   // one steps in over a bridge of slabs
  block(m,-4.15,.10,-.02,.26,.20,.02,c('dark'));block(m,-4.15,.12,.215,.24,.18,.012,c('dark'));
}

// ---- the ruin ----
// Rubble, then courses of mudbrick that the rain has eaten from the top, a coat
// of lime a finger thick that has come away from the edges, and at the foot a
// slope of melted clay with broken brick and tile. keep: [along, half, height,
// half] of a piece of the coat on the street side that is still whole.
export function ruinWall(parts,random,{at:[x,z,u,v],h,keep=null}){
  const L=Math.hypot(u-x,v-z),n=h.length-1,T=mudbrickWidth,m=parts.joinery,coat=parts['mudbrick-plaster'],mud=parts['beaten-earth'],raw=k=>[.84*k,0,0,0],yaw=Math.atan2(z-v,u-x),inner=L<4.2;
  const top=s=>{const t=Math.max(0,Math.min(n-1e-6,s/L*n)),j=Math.floor(t),q=t-j;return h[j]+(h[j+1]-h[j])*(q*q*(3-2*q))};
  frame([m,mud,coat,parts.fieldstone],x,z,yaw,()=>{
    const s=parts.fieldstone,SEAT=.36;
    for(const side of [-1,1])for(let a=0;a<L-.05;){
      const w=Math.min(L-a,.24+.26*random());for(let y=0,k=0;k<2;k++){const t=.16+.05*random();if(top(a+w/2)>y+.12)boxC(s,a+w/2,y+t/2-.02,side*(T/2-.10+.02*random()),w-.012,t,.22+.03*random(),.035,[.80+.32*random(),0,0,0]);y+=t}
      a+=w;
    }
    const bricks=Math.round(L/mudbrickWidth),w=L/bricks;
    for(let row=0;row<24;row++){
      const y=SEAT+(row+.5)*brickCourse,shift=row%2?w/2:0;
      for(let i=-1;i<bricks;i++){
        const a=Math.max(0,i*w+shift),b=Math.min(L,(i+1)*w+shift);if(b-a<.06)continue;
        const left=top((a+b)/2)-y+.10*(random()-.5);if(left<0)continue;
        // The higher and the more alone a brick lies, the rounder it is.
        const worn=1-ease(0,.35,left),k=.78+.34*random(),e=.03+.07*worn,H=brickCourse-.010-.02*worn*random(),d=T/2-.012*random()-.06*worn,cc=raw(k),lit=raw(k*1.12);
        const p=[[a+.004,-d],[b-.004,-d],[b-.004,d],[a+.004,d]],q=[[a+e,-d+e],[b-e,-d+e],[b-e,d-e],[a+e,d-e]],lo=y-H/2,hi=y+H/2,md=y+H/2-.02-.03*worn;
        for(let j=0;j<4;j++){const g=p[j],f=p[(j+1)%4],g2=q[j],f2=q[(j+1)%4];mud.quadP([f[0],lo,f[1]],[g[0],lo,g[1]],[g[0],md,g[1]],[f[0],md,f[1]],cc);mud.quadP([f[0],md,f[1]],[g[0],md,g[1]],[g2[0],hi,g2[1]],[f2[0],hi,f2[1]],lit)}
        mud.quadP(...[3,2,1,0].map(j=>[q[j][0],hi,q[j][1]]),lit);
      }
    }
    // Dark mortar in the joints.
    for(let i=0;i<bricks*2;i++){const a=i*w/2,b=a+w/2,y=Math.min(top(a),top(b))-.10;if(y>SEAT+.05)block(mud,(a+b)/2,(SEAT+y)/2,0,w/2,y-SEAT,T-.035,raw(.42))}
    // The coat of lime and clay that still holds: a finger thick, whole in the
    // middle of the wall, eaten back from the top and from the wet foot. Its
    // edge stands proud, and behind it one sees the courses.
    const G=.125,proud=.024,rows=Math.ceil(2.1/G),cols=Math.ceil(L/G);
    for(const side of [-1,1]){
      const o=side*(T/2-.004),out=o+side*proud,n1=(s,y,k,q)=>noise(s*k+x*3.1+side*11,y*k+z*2.3+q);
      const field=(s,y)=>{
        const h=top(s),near=keep&&side>0?Math.max(Math.abs(s-keep[0])-keep[1],Math.abs(y-keep[2])-keep[3]):1;
        let d=Math.min(h-.07-.30*n1(s,y,1.7,0)-y,y-.24-.42*n1(s,y,1.3,7),(n1(s,y,1.15,3)-(inner?.52:.36))*1.1)+.07*(n1(s,y,7.5,5)-.5);
        if(near<.25)d=Math.max(d,Math.min(.25-near,h-.05-y));return Math.min(d,s,L-s);
      };
      const F=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)F.push(field(i*G,j*G));
      const on=(i,j)=>F[j*(cols+1)+i];
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const Q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],p=[],cut=[];
        for(let e=0;e<4;e++){const [a,b]=Q[e],[u1,v1]=Q[(e+1)%4],f=on(a,b),g=on(u1,v1);if(f>0)p.push([a*G,b*G]);if(f>0!==g>0){const t=f/(f-g);const q=[(a+(u1-a)*t)*G,(b+(v1-b)*t)*G];cut.push([p.length,f>0]);p.push(q)}}
        if(p.length<3)continue;
        // White above, where the lime still holds; towards the wet foot and the broken edge the clay shows through.
        const P=p.map(([a,b])=>{
          const edge=Math.min(1,Math.max(0,field(a,b))/.22),wet=Math.min(.95,ease(.95,.30,b)*.55+.30*(1-edge)+.30*n1(a,b,2.6,9));
          return coat.v(a,b,out,0,0,side,[(.72+.16*n1(a,b,3.4,2))*(1-.18*wet),2+wet,0,0]);
        });for(let k=2;k<P.length;k++)side>0?coat.t(P[0],P[k-1],P[k]):coat.t(P[0],P[k],P[k-1]);
        // The broken edge, back to the brick: rough and in its own shade.
        if(cut.length===2){const a=p[cut[0][0]],b=p[cut[1][0]],[A,B]=cut[0][1]?[a,b]:[b,a],rim=c('straw',.52+.2*random());const q=[[A[0],A[1],out],[A[0],A[1],o-side*.004],[B[0],B[1],o-side*.004],[B[0],B[1],out]];if(side<0)q.reverse();m.quadP(...q,rim)}
      }
    }
    // Clay that came down with the rain and lies against the stones.
    for(const side of [-1,1]){
      const k=Math.max(3,Math.round(L/.34)),prof=i=>{const s=i/k*L,q=noise(s*1.3+x*7,side*5+z)*.7+noise(s*4,side*9+x)*.3,wide=(.18+.75*q)*(side>0&&z>-1&&yaw===0?.45:1),high=(.05+.42*q)*Math.min(1,top(s)),z0=side*(T/2-.04);
        return [[s,high,z0],[s,high*.62,z0+side*wide*.30],[s,high*.22,z0+side*wide*.68],[s,-.02,z0+side*wide]]};
      let last=prof(0);for(let i=1;i<=k;i++){const next=prof(i);for(let j=0;j<3;j++){const q=[last[j],next[j],next[j+1],last[j+1]];if(side>0)q.reverse();mud.quadP(...q.reverse(),raw(.66+.10*j+.10*random()))}last=next}
    }
    // What fell: brick broken in two and three, and here and there a tile. Most
    // of it lies where the wall is lowest.
    for(const side of [-1,1])for(let i=0,N=Math.round(L*(inner?3:5));i<N;i++){
      const a=.15+random()*(L-.3),low=1-Math.min(1,top(a)/1.9);if(random()>.30+low*.9)continue;
      const lane=side>0&&z>-1&&yaw===0,r=random(),off=(.06+(lane?.30:.62)*r*r)*side,y=.05+Math.max(0,.24*(1-r*1.5))*(.4+low),tile=random()<.2;
      const at=tile?m:mud;at.push().translate(a,y,side*T/2+off).rotateY(random()*6.28).rotateZ((random()-.5)*.8).rotateX((random()-.5)*.6);
      if(tile){const w=.13+.10*random(),d=.12+.10*random(),k=c('clay',.75+.4*random());block(m,0,0,0,w,.022,d,k);block(m,w/2-.012,.018,0,.024,.034,d,k)}
      else{const w=.13+.20*random(),h=brickCourse*(.75+.2*random()),d=.12+.16*random();const k=.72+.40*random(),lit=raw(k*1.1),e=.02+.02*random(),P=(q,y)=>[[-w/2+q,y,-d/2+q],[-w/2+q,y,d/2-q],[w/2-q,y,d/2-q],[w/2-q,y,-d/2+q]],A=P(.006,-h/2),B=P(0,h/2-e),D=P(e,h/2); // worn round on top
        for(let j=0;j<4;j++){const n=(j+1)%4;mud.quadP(A[j],A[n],B[n],B[j],raw(k));mud.quadP(B[j],B[n],D[n],D[j],lit)}mud.quadP(...D,lit)}
      at.pop();
    }
  });
}

// ---- openings ----
// Small, high and dark. The leaf is of planks on two battens; open: how far the
// second leaf stands out from the wall, in radians, 0 for a window that is shut.
export function shutters(parts,x,y,z,yaw,w,h,dye='blue',open=0,hatch=false){
  const m=parts.joinery;
  frame([m],x,z,yaw,()=>{
    block(m,0,y,.004,w,h,.014,c('dark'));
    for(const s of [-1,1])block(m,s*(w/2+.045),y,.03,.09,h+.02,.11,c('wood',.9));
    block(m,0,y+h/2+.055,.035,w+.34,.11,.13,c('wood'));block(m,0,y-h/2-.04,.05,w+.26,.075,.17,c('wood',1.1));
    const wide=w/2-.004,leaf=()=>{for(let i=0;i<3;i++)block(m,(i+.5)*wide/3,0,0,wide/3-.006,h-.02,.026,c(dye,.86+.14*((i*2)%3)));for(const q of [-.30,.30]){block(m,wide/2,q*h,.024,wide-.02,.055,.022,c(dye,.68));block(m,.05,q*h,.040,.09,.020,.008,c('iron'))}};
    for(const s of [-1,1]){
      if(hatch){if(s>0)continue;   // over a counter one board swings up
        m.push().translate(-w/2,y+h/2,.06).rotateX(-1.15).translate(0,-h/2,0);for(let i=0;i<5;i++)block(m,(i+.5)*w/5,0,0,w/5-.006,h-.02,.026,c(dye,.86+.07*(i%3)));for(const q of [-.3,.3])block(m,w/2,q*h,.024,w-.03,.055,.022,c(dye,.68));m.pop();continue}
      const a=s<0?(open>2?.35:0):open;m.push().translate(s*w/2,y,.060).rotateY(s<0?-a:Math.PI+a);if(s>0)m.scale(1,1,-1);leaf();m.pop();
    }
  });
}
/** Turned bars in a small opening, dark behind. */
export function lattice(parts,x,y,z,yaw,w,h){
  const m=parts.joinery;
  frame([m],x,z,yaw,()=>{
    block(m,0,y,.004,w,h,.014,c('dark'));block(m,0,y+h/2+.05,.035,w+.30,.10,.13,c('wood'));block(m,0,y-h/2-.035,.05,w+.22,.07,.16,c('wood',1.1));
    for(const s of [-1,1])block(m,s*(w/2+.04),y,.03,.08,h+.02,.10,c('wood',.9));
    const n=Math.round(w/.095);for(let i=1;i<n;i++)block(m,-w/2+i*w/n,y,.045,.024,h,.024,c('red',1.1));
    for(const q of [-.22,.22])block(m,0,y+q*h,.052,w,.030,.018,c('red',.8));
  });
}
const HINGE=.09,OPEN=1.66,FLAT=2.98;
// Out in the porch a leaf at right angles and the post before the door leave half a metre between them, and whoever walks straight out of bed
// was caught there. So those two lie back flat on the wall.
/** Where the open leaf of the door at s stands: its middle along the wall and behind it, half its width, and how far it is turned from the wall. */
export const leafAt=(s,wide,flat=false)=>{const half=(wide-.2)/2,turn=flat?FLAT:OPEN;return {along:s-wide/2+HINGE+Math.cos(turn)*half,back:-(flat?.265:.20)-Math.sin(turn)*half,half,turn}};
/** A door of upright planks with ledges, studs and a ring, standing open against the wall behind it. */
export function plankLeaf(parts,w,s,wide,dye,flat=false,foot=.05,high=1.98){
  const [x,z,u,v]=w.at,m=parts.joinery,W=wide-.2,n=5;
  frame([m],x,z,Math.atan2(z-v,u-x),()=>{
    m.push().translate(s-wide/2+HINGE,0,flat?-.265:-.20).rotateY(flat?FLAT:OPEN);
    for(let i=0;i<n;i++)block(m,(i+.5)*W/n,(foot+high)/2,0,W/n-.006,high-foot,.048,c(dye,.88+.10*((i*3)%4)/2));
    block(m,W/2,(foot+high)/2,0,W-.01,high-foot-.01,.034,c(dye,.35));   // no light between the planks
    for(const y of [foot+.16,foot+1.0,high-.18])for(const d of [-1,1]){block(m,W/2,y,d*.036,W-.02,.12,.028,c(dye,.62));for(let i=0;i<n;i++)block(m,(i+.5)*W/n,y,d*.054,.034,.034,.014,c('iron'))}
    for(const d of [-1,1])rod(m,span(12,t=>[W-.13+.05*Math.sin(t*6.2832),foot+1.13+.05*Math.cos(t*6.2832),d*.050]),.008,c('iron',1.6),5);
    m.pop();
  });
}
/** Two brackets, a beam and four rows of tiles over the way in, and a painted band beside it: so one knows the house from the corner. */
export function porchHood(parts,random,stage){
  const m=parts.joinery,t=parts.terracotta;
  // The surround: blue on white, with a red line, as painted doors on vases have it.
  for(const s of [-1,1]){block(m,s*.80,1.22,.232,.20,1.72,.012,c('blue',1.35));block(m,s*.93,1.22,.232,.045,1.72,.014,c('red',1.2))}
  if(stage<2)return;
  for(const s of [-1,1]){block(m,s*.98,2.10,.44,.09,.10,.52,c('wood'));m.push().translate(s*.98,1.90,.34).rotateX(-.78);block(m,0,0,0,.07,.07,.46,c('wood',.9));m.pop()}
  block(m,0,2.17,.66,2.35,.09,.09,c('wood',1.1));
  t.push().translate(0,2.30,.46).rotateX(.30);boxC(t,0,0,0,2.42,.05,.62,.008,[.95,0,0,0]);
  for(let i=0;i<=6;i++){const x=-1.14+i*.38;for(let r=0;r<2;r++){const a=-.30+r*.30,k=.88+.25*random();for(let j=0;j<5;j++){const p=(q,z,o)=>[x+Math.cos(q*Math.PI/5)*(.062+o),.022+Math.sin(q*Math.PI/5)*(.062+o),z];t.quadP(p(j,a,0),p(j+1,a,0),p(j+1,a+.33,.008),p(j,a+.33,.008),[k,0,0,0])}}}
  t.pop();
  for(let i=0;i<=6;i++){const x=-1.14+i*.38;m.push().translate(x,2.275,.765);const N=7;for(let j=0;j<N;j++){const a=Math.PI*(j)/(N-1),b=Math.PI*(j+.8)/(N-1),R=.095;if(j<N-1)m.triP([0,-.02,.0],[Math.cos(a)*R,Math.sin(a)*R*1.2,0],[Math.cos(b)*R,Math.sin(b)*R*1.2,0],c(j%2?'red':'white',j%2?1.2:1))}m.pop()}
}

// ---- what lies and hangs about ----
const cloth=(m,x,y,z,w,h,seed,dye,band)=>{
  const nx=14,ny=7,p=(i,j)=>{const u=i/nx,v=j/ny,fold=.030+.045*v;return [x+(u-.5)*w*(1-.05*v),y-.05*Math.sin(u*Math.PI)-v*h-.03*Math.sin(u*9+seed)*v,z+fold*Math.sin(u*17+seed+v*1.3)+.05*v*Math.sin(seed*3)]};
  const col=v=>band&&(v>.80&&v<.92||v>.08&&v<.14)?c(band):c(dye);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)m.quadP(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),col((j+.5)/ny).map((k,q)=>q<3?k*(.88+.14*Math.sin(i*1.9+seed)):0));
};
/** A line between two poles. The more people live here, the more hangs on it. */
export function washing(parts,random,stage){
  const m=parts.joinery;
  frame([m],-2.55,-2.45,-.12,()=>{
    for(const s of [-1,1]){rod(m,[[s*1.15,-.05,0],[s*1.15,2.02,.01]],.030,c('wood',1.1),7);block(m,s*1.15,1.99,.0,.16,.03,.03,c('wood'))}
    rod(m,span(10,t=>[-1.15+2.3*t,1.97-.07*Math.sin(t*Math.PI),0]),.007,c('straw'),5);
    cloth(m,-.62,1.92,0,.82,1.12,1,'white','blue');if(stage>=2)cloth(m,.22,1.90,0,.60,.74,4,'saffron','red');if(stage>=4)cloth(m,.80,1.92,0,.42,.95,7,'white','red');
  });
}
/** Dung for the garden, ash for the soap, a fork stuck in it. */
export function midden(parts,random){
  const m=parts.joinery;
  const heap=(x,z,R,H,dye,seed)=>{const N=16,p=(i,j)=>{const a=i*2*Math.PI/N,r=R*j/4*(1+.16*Math.sin(a*3+seed)+.08*Math.sin(a*7+seed));return [x+Math.cos(a)*r,H*(1-(j/4)**1.6)*(1+.10*Math.sin(i*2.3+j*4+seed))-.012,z+Math.sin(a)*r]};
    for(let i=0;i<N;i++)for(let j=0;j<4;j++)m.quadP(p(i+1,j),p(i+1,j+1),p(i,j+1),p(i,j),c(dye,.8+.45*random()))};
  heap(-7.25,-6.35,.62,.34,'dung',1);heap(-7.42,-5.45,.34,.15,'ash',4);
  for(let i=0;i<46;i++){const a=random()*6.28,r=.72*Math.sqrt(random());m.push().translate(-7.25+Math.cos(a)*r,.36*(1-r)+.01,-6.35+Math.sin(a)*r).rotateY(random()*6.28).rotateZ((random()-.5)*.5);block(m,0,0,0,.22,.007,.010,c('straw',.7+.5*random()));m.pop()}
  m.push().translate(-7.35,.62,-6.45).rotateZ(.22).rotateX(-.12);block(m,0,.1,0,.032,1.25,.032,c('wood',1.2));m.pop();
}
/** Thyme, sage, mint and dill inside a row of stones, by the gate where one brushes past. */
export function herbBed(parts,random){
  const s=parts.fieldstone;
  for(let i=0;i<9;i++)for(const z of [-1.52,-.86]){if(z>-1&&i%2)continue;s.push().translate(-3.62+i*.295,.05,z).rotateY((random()-.5)*.3);boxC(s,0,0,0,.27,.17+.04*random(),.13,.03,[1+.25*random(),0,0,0]);s.pop()}
  for(const x of [-3.76,-1.13])for(const z of [-1.36,-1.06]){s.push().translate(x,.05,z).rotateY(1.57);boxC(s,0,0,0,.27,.18,.13,.03,[1+.25*random(),0,0,0]);s.pop()}
  block(parts.joinery,-2.44,.045,-1.19,2.55,.05,.60,[.10,.070,.045,0]);
}
export const herbs=()=>[['sage',yardHerb('sage'),[[-3.45,-1.2,.9],[-3.12,-1.05,.7]]],['mint',gardenCrop('mint',0,'mid'),[[-2.7,-1.25,1],[-2.45,-1.08,1.1],[-2.55,-1.35,.9]]],['dill',gardenCrop('dill',0,'mid'),[[-2.05,-1.15,.9],[-1.86,-1.32,.8]]],['marrow',yardHerb('sage'),[[-1.45,-1.2,.62]]]];
export const nettles=()=>pellitory();
/** While a stage is being built: bricks drying, a pit of lime, sand, a trestle, a cord, chips and white spots. */
export function siteOfWork(parts,random,stage){
  const m=parts.joinery,x0=stage<5?-.6:-.9,z0=-3.9;
  for(let r=0;r<4;r++)for(let i=0;i<5-r%2;i++)for(let k=0;k<2;k++)block(m,x0-.2+i*.47+.2*(r%2),.045+r*.092,-10.4+k*.47,.44,.085,.44,c('brick',.9+.3*random()));
  const pit=(x,z,R,dye,y)=>{const N=18;for(let i=0;i<N;i++){const p=j=>{const a=j*2*Math.PI/N;return [x+Math.cos(a)*R*(1+.1*Math.sin(a*3)),y,z+Math.sin(a)*R*.8]};m.triP([x,y,z],p(i+1),p(i),c(dye))}};
  pit(-.2,z0,.52,'lime',.018);for(let i=0;i<13;i++){const a=i*2*Math.PI/13;block(m,-.2+Math.cos(a)*.58,.05,z0+Math.sin(a)*.47,.24,.12,.15,c('brick',.8+.3*random()))}
  for(let i=0;i<150;i++){const a=random()*6.28,r=.7+2.6*random()*random()*1.4,x=-.2+Math.cos(a)*r,z=z0+Math.sin(a)*r*.9;if(z>-1||z<-9||x<-4.2||x>2.3)continue;
    if(i%2)pit(x,z,.02+.05*random()*random(),'lime',.014);else{m.push().translate(x,.012,z).rotateY(random()*6.28);block(m,0,0,0,.05+.07*random(),.008,.02+.02*random(),c(i%4?'straw':'wood',1.3));m.pop()}}
  for(const s of [-1,1])for(const q of [-1,1]){m.push().translate(-.4+s*.75,.36,-8.5+q*.18).rotateX(q*.30);block(m,0,0,0,.06,.76,.06,c('wood',1.2));m.pop()}
  for(let i=0;i<3;i++)block(m,-.4,.74+i*.035,-8.5,2.5-.2*i,.03,.24-.02*i,c('wood',1.5+.2*i));
  rod(m,[[2.42,.34,-4.7],[2.42,.33,-8.2]],.006,c('red',2),5);
}
