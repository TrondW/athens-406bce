// The rock round the Klepsydra: the cliff behind the Paved Court and the cave
// whose roof covered the draw basin. Much of it has fallen since.
// Parsons 1943, figs. 32-34, gives the back of the cave. The brow, the top of
// the roof and the face of the cliff are ours. Parsons says only that the
// overhang was once greater than now (p. 206, on the early cave).
import {BufferAttribute,BufferGeometry} from 'three';
import {fbm3,smooth} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {court,heights,house,inSpring,klepsydraDistance,level,openings,origin,spring,within} from './klepsydra-plan.js';

const line=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];return (u,v)=>(u-a[0])*n[0]+(v-a[1])*n[1]};
const cliff=[court.floor[2],court.floor[3],court.floor[4]];
const north=line(court.northWall.to,court.northWall.from);
const east=line(court.eastWall.to,court.eastWall.from),foot=[line(cliff[1],cliff[0]),line(cliff[2],cliff[1])];
const top0=line(court.steps.top[0],court.steps.top[1]);

// Height of the cave roof over the platform (figs. 32 and 33). It lifts over the
// foot of the stair, and the cave stays open to the north and west (p. 208).
export function caveRoof(e,s){
  const back=4.75+.55*(1-smooth(.9,1.7,s)),d=back-e;
  return Math.min(d*1.5,3.55+(d-2.37)*.44)+6*Math.max(0,-1.75-s)+5*Math.max(0,-2.1-e);
}
const blend=(a,b,k=1.6)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.max(a,b)+h*h*k/4};
// Depth inside the hollowed space, negative in the rock. y counts from the platform.
function hollow(u,v,y){
  const [e,s]=inSpring(u,v),g=y-(level-heights.platform);
  const edge=e+(g>-.02?2.7:.75); // the brow, and the back of the west wall
  const cave=Math.min(caveRoof(e,s)-y,(y<0?5.1:5.3)-e,6.02-s,s+(g>.4||e<4.5?2.6:.95),edge,y+.2);
  const basin=Math.min(-y+.5,y+4.5,5.1-e,e-1.9,6.02-s,s-1.1);
  // Rock-cut terrace before the parapet, running out to the slope.
  const out=Math.max(0,-4-e);
  const terrace=Math.min(g+.12-.3*out,6.2-s+.2*g-1.1*out,-2.0-e+.05*g);
  // The court and its walls, battered back a little to the south and east.
  const up=Math.max(0,g);
  const yard=Math.min(y+.35,Math.min(foot[0](u,v),foot[1](u,v))+.45+.16*(y+.2),
    east(u,v)+.25+.7*up,north(u,v)+.3,g>0?20:top0(u,v)+.1,g>.4?-2.0-s+2.5*Math.max(0,e-4.6):-1.45-s+2.5*Math.max(0,e-5.6)); // the wall between runs into the rock (fig. 30)
  // Over the wall between court and spring there was only sky.
  const between=Math.min(-1.8-s+.12*g,y+.2,e+(g>-.02?6:.75),5.0-e+.1*y);
  // Rounded where they meet, or a thin blade of rock is left standing.
  return Math.max(g>.4||e<4||e>6.5?blend(blend(cave,yard),between):Math.max(cave,yard,between),basin,terrace);
}

// Broken limestone: thick beds that dip a little north-west, open joints across
// them and a finer roughness. Between nothing and about a metre deep.
function relief(x,y,z){
  const warp=fbm3(x*.23,y*.3,z*.23),bed=(y+.10*x+.07*z+1.5*warp)/1.35,t=bed-Math.floor(bed);
  const ledge=Math.min(1,t*5)*(1-t*.62),shelf=.5+.5*Math.sin(Math.floor(bed)*2.4);
  const joint=Math.max(0,1-Math.abs(((x*.83+z*.41+2.2*warp)/2.7%1+1)%1-.5)*9);
  return .3*ledge*(.5+shelf)+.26*joint+.42*fbm3(x*.55,y*1.1,z*.55)+.36*fbm3(x*1.9+9,y*2.7,z*1.9);
}
// Metres a point of the world stands out in the hollowed space, zero in the
// rock and wherever the hill is whole.
export function hollowAt(x,y,z){
  const u=x-origin[0],v=z-origin[1];
  return openings.some(p=>within(p,u,v))?Math.max(0,hollow(u,v,y-heights.platform)):0;
}
// Tucks a point that hangs in the hollowed space into the rock behind it.
export function tuck(x,y,z,depth=.6){
  const p=[x-origin[0],y-heights.platform,z-origin[1]],f=q=>hollow(q[0],q[2],q[1])+depth,h=.02;
  // Across the cave everything goes up into the roof, or a triangle could
  // reach from the roof to the floor.
  const [e,s]=inSpring(p[0],p[2]);
  if(e>-8&&e<5.3&&s>-6&&s<7){
    // What reached past the brow is drawn in behind it.
    const draw=(t,lo)=>t<lo?lo+(t-lo)*.06:t,a=draw(e,.7),b=draw(s,-1),[u,v]=spring(a,b),roof=caveRoof(a,b)+.7;
    if(a!==e||b!==s||p[1]<roof)return [u+origin[0],Math.max(roof,Math.min(p[1],roof+1))+heights.platform,v+origin[1]];
    return [x,y,z];
  }
  if(!hollowAt(x,y,z))return [x,y,z];
  for(let n=0;n<40;n++){
    const d=f(p);
    if(d<=.01)break;
    const g=[0,1,2].map(i=>{const a=[...p],b=[...p];a[i]+=h;b[i]-=h;return (f(a)-f(b))/(2*h)}),l=g[0]**2+g[1]**2+g[2]**2;
    if(l<1e-6)break;
    const k=Math.min(d/l,.8/Math.sqrt(l));
    g.forEach((c,i)=>p[i]-=c*k);
  }
  return [p[0]+origin[0],p[1]+heights.platform,p[2]+origin[1]];
}

// Metres in from the edge of the opened ground, zero outside it.
function rimAt(x,z){
  let best=0;
  for(const p of openings){
    const u=x-origin[0],v=z-origin[1];if(!within(p,u,v))continue;
    best=Math.max(best,Math.min(...p.map((a,i)=>Math.abs(line(a,p[(i+1)%p.length])(u,v)))));
  }
  return best;
}
export function klepsydraRock(ground,pitch=.32){
  const [x0,x1,z0,z1]=[-181.5,-144.5,-84.5,-53.5],y0=heights.basin-.5,y1=135;
  const nx=Math.ceil((x1-x0)/pitch),nz=Math.ceil((z1-z0)/pitch),ny=Math.ceil((y1-y0)/pitch);
  const X=nx+1,Z=nz+1,Y=ny+1,field=new Float32Array(X*Y*Z).fill(-1),near=new Uint8Array(X*Z),tops=new Float32Array(X*Z);
  for(let k=0;k<Z;k++)for(let i=0;i<X;i++){
    const x=x0+i*pitch,z=z0+k*pitch;
    // A little beyond the opening, tucked under the drawn soil.
    const far=klepsydraDistance(x,z);
    if(far>1.5)continue;
    near[k*X+i]=1;
    const u=x-origin[0],v=z-origin[1],[e,s]=inSpring(u,v),natural=ground(x,z);
    // Swell of the roof over the cave, met by the hill behind.
    const over=Math.max(0,-2.0-e,e-5,-1.7-s,s-6.4);
    // Past the edge of the opening the hill is whole, so its cut side is closed.
    // Rock breaks through the soil there in patches, so that no straight edge shows.
    const open=far===0,crop=open?0:-.06+.3*Math.max(0,.12+fbm3(x*.8,7,z*.8))*Math.max(0,1-far/1.15);
    const top=Math.max(natural+crop,heights.platform+8.6+.5*fbm3(x*.4,3,z*.4)-2.4*over-.12*Math.max(0,1-e)**2);
    tops[k*X+i]=top;
    for(let j=0;j<Y;j++){
      const y=y0+j*pitch;let f=top-y;
      if(f>-1&&open){
        const h=hollow(u,v,y-heights.platform);
        // Beds of limestone, only ever cut deeper than the plan so that no
        // rock comes through a wall.
        const rough=h>-1.6&&y>heights.court+.2?relief(x,y,z):0;
        const local=y-heights.platform,flat=h>0||local<2.7&&local>2?0:rough*(e>-3&&e<3&&s>-3?.5:1);
        f=Math.min(f,-h-flat*.8);
      }
      field[(k*Y+j)*X+i]=Math.max(-1,Math.min(1,f));
    }
  }
  // Surface nets: one vertex in each cell the surface crosses.
  const at=(i,j,k)=>field[(k*Y+j)*X+i],ids=new Int32Array(X*Y*Z).fill(-1),pos=[],col=[],idx=[];
  const corners=[0,1,2,3,4,5,6,7].map(c=>[c&1,c>>1&1,c>>2&1]);
  const edges=[];for(let a=0;a<8;a++)for(const b of [1,2,4])if(!(a&b))edges.push([a,a|b]);
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    if(!(near[k*X+i]&&near[k*X+i+1]&&near[(k+1)*X+i]&&near[(k+1)*X+i+1]))continue;
    for(let j=0;j<ny;j++){
      const f=corners.map(([a,b,c])=>at(i+a,j+b,k+c));
      let mask=0;f.forEach((v,n)=>{if(v>0)mask|=1<<n});
      if(!mask||mask===255)continue;
      const p=[0,0,0];let n=0;
      for(const [a,b] of edges)if(mask>>a&1^mask>>b&1){
        const t=f[a]/(f[a]-f[b]);for(let c=0;c<3;c++)p[c]+=corners[a][c]+(corners[b][c]-corners[a][c])*t;n++;
      }
      ids[(k*Y+j)*X+i]=pos.length/3;
      pos.push(x0+(i+p[0]/n)*pitch,y0+(j+p[1]/n)*pitch,z0+(k+p[2]/n)*pitch);
    }
  }
  const id=(i,j,k)=>ids[(k*Y+j)*X+i];
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
  for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){
    if(!near[k*X+i])continue;
    const f=at(i,j,k)>0;
    if(f!==at(i+1,j,k)>0)quad(id(i,j-1,k-1),id(i,j,k-1),id(i,j,k),id(i,j-1,k),f);
    if(f!==at(i,j+1,k)>0)quad(id(i-1,j,k-1),id(i-1,j,k),id(i,j,k),id(i,j,k-1),f);
    if(f!==at(i,j,k+1)>0)quad(id(i-1,j-1,k),id(i,j-1,k),id(i,j,k),id(i-1,j,k),f);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));
  g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<pos.length;i+=3){
    const [x,y,z]=pos.slice(i,i+3),[e,s]=inSpring(x-origin[0],z-origin[1]),up=n.getY(i/3);
    // Soil settles on flat tops, damp and lichen darken the back of the cave.
    const rim=smooth(1.4,.2,rimAt(x,z)),soil=Math.max(rim*.9,smooth(.72,.95,up)*(y>level-1?1:0));
    const deep=smooth(-1,3.6,e)*smooth(-1.6,.6,s)*smooth(8,3,y-heights.platform);
    const tone=(1+.34*(fbm3(x*.8,y*1.6,z*.8)-.5))*(1-.42*deep);
    // Dust from the slope lies on the outer edge and takes its colour.
    const dust=1-.14*rim;
    col.push(tone*dust*(1+.10*soil),tone*dust*(.985-.04*soil+.015*deep),tone*dust*(.94-.26*soil-.03*deep));
  }
  g.setAttribute('color',new BufferAttribute(new Float32Array(col),3));
  ensureStoneUV(g);
  return g;
}
