// Worker code stays independent of three.js. A module worker cannot use
// the main page's import map. All coordinates are absolute ENU metres.
import {ANCIENT_ROADS, ANCIENT_STREAMS, roadWidthAt, distToPolylineWithTangent, isCivicOrWaterExcluded} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';

export const TILE = 20;

// The south end of Tripods turns into the Peripatos steps. Preserve the
// entire corridor for clearance, but dress only the paved road.
const segments = ANCIENT_ROADS.flatMap(road => {
  const {id,pts,style}=road;
  return pts.slice(1).map(([bx,bz], i) => {
    const [x,z] = pts[i], len = Math.hypot(bx-x,bz-z);
    return {id,i,x,z,tx:(bx-x)/len,tz:(bz-z)/len,len,road,
      verge:style==='ceremonial' ? .72 : style==='lane' ? .45 : .54,
      x0:Math.min(x,bx), x1:Math.max(x,bx), z0:Math.min(z,bz), z1:Math.max(z,bz)};
  });
});

function clearance(x,z,s) {
  const along = Math.max(0,Math.min(s.len,(x-s.x)*s.tx+(z-s.z)*s.tz));
  return Math.hypot(x-s.x-s.tx*along,z-s.z-s.tz*along)-roadWidthAt(s.road,x,z)*.5;
}

function atEntrance(x,z,h) {
  const c = Math.cos(h.rotY), s = Math.sin(h.rotY);
  const u = Math.abs((x-h.x)*c-(z-h.z)*s), v = (x-h.x)*s+(z-h.z)*c;
  return (u<h.w/2+.25 && Math.abs(v)<h.d/2+.4) ||
    (u<1.95 && v>h.d/2 && v<h.d/2+3.6);
}

const byTrade = {pottery_workshop:'sherd', tavern:'sherd', sculptor_atelier:'chip',
  olive_press:'leaf', bakery:'straw'};

function driftType(x,z,road,houses,rng) {
  // A pot breaks in one place. Keep fragments in related groups, with
  // the same slip colour, instead of tinting every particle at random.
  let nearest=11, kind;
  for(const h of houses) {
    const d=Math.hypot(x-h.x,z-h.z);
    if(d<nearest && byTrade[h.archetype]){kind=byTrade[h.archetype]; nearest=d}
  }
  if(kind && rng.chance(.84)) return kind;
  if(road.id==='street_of_marble_workers' && rng.chance(.73)) return 'chip';
  if(x < -530 && z < -430 && rng.chance(.42)) return 'sherd';
  if(road.id==='street_of_tripods') return rng.pick(['chip','sherd','leaf','leaf']);
  return rng.pick(['chip','chip','sherd','leaf','leaf','straw','straw']);
}

// Return a small number of windrows. Their origins own the tile. A
// windrow may cross the boundary, but it will never be generated twice.
export function planGroundTile({ix,iz,seed,houses=[]}) {
  const x0=ix*TILE,z0=iz*TILE;
  const nearby=segments.filter(s=>s.x1>x0-14 && s.z1>z0-14 && s.x0<x0+TILE+14 && s.z0<z0+TILE+14);
  const pieces=[];
  for(const s of nearby) {
    if(s.id==='street_of_tripods' && s.i===0)continue;
    const count=Math.max(1,Math.floor(s.len/4.3)), spacing=s.len/count;
    const project=(x0+TILE/2-s.x)*s.tx+(z0+TILE/2-s.z)*s.tz;
    const start=Math.max(0,Math.floor((project-TILE)/spacing));
    for(let k=start; k<count && k*spacing<=project+TILE; k++) {
      for(const side of [-1,1]) {
        const rng=new RNG([seed,s.id,s.i,k,side].join('/'));
        if(rng.chance(.29))continue;
        const along=(k+rng.range(.14,.86))*spacing;
        const half=roadWidthAt(s.road,s.x+s.tx*along,s.z+s.tz*along)*.5;
        const across=side*(half+s.verge+rng.range(.22,1.53));
        const x=s.x+s.tx*along-s.tz*across, z=s.z+s.tz*along+s.tx*across;
        if(x<x0 || x>=x0+TILE || z<z0 || z>=z0+TILE)continue;
        if(Math.max(Math.abs(x),Math.abs(z))>1125 || isCivicOrWaterExcluded(x,z,1.7))continue;
        if(distToPolylineWithTangent(x,z,ANCIENT_STREAMS.greatDrain.pts).dist<3)continue;
        const kind=driftType(x,z,s,houses,rng), tone=rng.random();
        const n=rng.int(5,13);
        for(let j=0;j<n;j++) {
          const [a,b]=rng.disk();
          const px=x+a*s.tx*.95-b*s.tz*.35,pz=z+a*s.tz*.95+b*s.tx*.35;
          if(nearby.some(edge=>clearance(px,pz,edge)<edge.verge+.12)) continue;
          if(houses.some(h=>atEntrance(px,pz,h))) continue;
          if(pieces.some(p=>(p.x-px)**2+(p.z-pz)**2<.010))continue;
          pieces.push({x:px,z:pz,kind:j===0||rng.chance(.81)?kind:'chip',
            tone,yaw:Math.atan2(s.tz,s.tx)+rng.gauss(0,kind==='straw' ? .49 : 1.3),
            size:rng.range(.62,1.12)*(1-.25*Math.abs(a)),seed:rng.int(1,0x7fffffff)});
        }
      }
    }
  }
  return pieces;
}

// Linear albedo. Each colour is varied within a single fracture or leaf.
function sculpt(piece,points,colours) {
  const {kind,tone,yaw,size}=piece, rng=new RNG(piece.seed);
  const c=Math.cos(yaw)*size,s=Math.sin(yaw)*size;
  const vertex=(u,y,v)=>[u*c-v*s,y*size,u*s+v*c];
  function face(a,b,d,rgb,light=1) {
    points.push(...a,...b,...d);
    const r=rgb[0]*light,g=rgb[1]*light,b0=rgb[2]*light;
    colours.push(r,g,b0,r,g,b0,r,g,b0);
  }
  if(kind==='leaf') {
    const half=rng.range(.022,.043), w=rng.range(.0045,.0085);
    const tip=vertex(half,rng.range(.003,.011),.002), stem=vertex(-half,.001,0);
    const rib=vertex(-.003,.003,0), left=vertex(-.003,-.0005,-w), right=vertex(-.003,-.0005,w);
    const leaf=tone<.4?[.17,.17,.069]:tone<.74?[.28,.197,.076]:[.23,.238,.138];
    face(stem,right,rib,leaf,.84); face(rib,right,tip,leaf,.94);
    face(stem,rib,left,leaf,.99); face(rib,tip,left,leaf,1.13);
  } else if(kind==='straw') {
    // Broken, folded blades. A common lean suggests a prevailing breeze.
    for(let i=0;i<4;i++) {
      const u=rng.range(-.02,.02),v=rng.range(-.026,.026);
      const h=rng.range(.024,.081), dx=rng.range(-.014,.044), dz=rng.range(-.016,.016);
      const heel=vertex(u,-.004,v), ankle=vertex(u,-.004,v+.003);
      const knee=vertex(u+dx*.43,h*.67,v+dz), edge=vertex(u+dx*.43,h*.67,v+dz+.0026);
      const straw=rng.pick([[.32,.215,.092],[.45,.327,.142],[.249,.20,.069]]);
      face(heel,ankle,knee,straw,.58); face(knee,ankle,edge,straw,.82);
      face(knee,edge,vertex(u+dx,h,v+dz*1.7),straw,1.18);
    }
  } else {
    const clay=kind==='sherd', r=clay?rng.range(.023,.055):rng.range(.01,.038);
    const h=clay ? .0065 : r*.53, sides=rng.int(4,6);
    const colour=clay?(tone>.72?[.081,.039,.024]:[.358,.116,.043]):
      rng.pick([[.44,.365,.269],[.255,.207,.153],[.56,.489,.374]]);
    const edge=clay?[.442,.207,.088]:colour;
    // Concave slip and a lighter broken section for pots. A stone chip
    // instead has a raised, irregular central facet and tapered sides.
    const center=vertex(0,h*(clay ? .82 : 1.28),0),top=[],bottom=[];
    const band=clay && tone<.23 && rng.chance(.63);
    for(let i=0;i<sides;i++) {
      const angle=(i+rng.range(-.14,.14))*2*Math.PI/sides;
      const u=r*Math.cos(angle)*rng.range(.7,1.13), v=r*Math.sin(angle)*rng.range(.5,.86);
      const lip=clay ? h+u*u*3.8 : h*rng.range(.32,.77);
      top.push(vertex(u,lip,v)); bottom.push(vertex(u*1.12,-.002,v*1.12));
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides;
      const light=rng.range(.86,1.03);
      if(band && i<2) {
        // Broken arc of a black slip line. Split faces so the line lies
        // on the curved ceramic, with no coplanar overlay to shimmer.
        const inset=(p,t)=>p.map((v,k)=>center[k]+t*(v-center[k]));
        const a=inset(top[i],.62), b=inset(top[j],.62);
        const d=inset(top[i],.79), e=inset(top[j],.79);
        const slip=[.048,.033,.026];
        face(center,b,a,colour,light);
        face(a,b,d,slip); face(d,b,e,slip);
        face(d,e,top[i],colour,light); face(top[i],e,top[j],colour,light);
      } else face(center,top[j],top[i],colour,light);
      face(top[i],top[j],bottom[i],edge,.82);
      face(top[j],bottom[j],bottom[i],edge,.57);
    }
  }
}

export function buildGroundTile(options) {
  const points=[],colours=[],anchors=[];
  for(const piece of planGroundTile(options)) {
    sculpt(piece,points,colours);
    anchors.push(piece.x,piece.z,points.length);
  }
  return {points:new Float32Array(points),colours:new Float32Array(colours),anchors:new Float64Array(anchors)};
}
