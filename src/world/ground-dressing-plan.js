// Worker code stays independent of three.js. A module worker cannot use
// the main page's import map. All coordinates are absolute ENU metres.
import {ANCIENT_ROADS, ANCIENT_STREAMS, CIVIC_EXCLUSIONS, THEMISTOCLEAN_WALL_RING, roadWidthAt,
  distToPolylineWithTangent, isCivicOrWaterExcluded, isInsideThemistocleanWall} from '../city/athens_master_plan.js';
import {agraiAbutment} from '../city/agrai.js';
import {nearFieldPath} from '../city/field-paths.js';
import {insideWorkshop} from '../city/kiln-plots.js';
import {agraiApproach,isInsideKerameikosFarmOrKilns,nearItonianOffering} from './field-reserves.js';
import {RNG} from '../core/rng.js';
import {atMeliteFork,residentialShoulders,residentialStreet,streetGrass,waysideHerb} from './street-herbs.js';
import {alleyPlanting} from '../city/alley-planting.js';
import {coastDistance} from '../geo/attic-coast.js';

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

function nearbySegments(x,z){
  return segments.filter(s=>s.x1>x-14&&s.z1>z-14&&s.x0<x+TILE+14&&s.z0<z+TILE+14);
}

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
  const nearby=nearbySegments(x0,z0);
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

// On top of the small accidental spills, chips and short grass gather
// right against the outer kerb and at the toes of the retaining walls.
// A single station owns a whole clump, even where it spans a tile seam.
export function planEdgeDrifts({ix,iz,seed,houses=[],footings=[]}){
  const x0=ix*TILE,z0=iz*TILE,nearby=nearbySegments(x0,z0),out=[];
  if(!nearby.length)return out;
  function clump(x,z,nx,nz,rng){
    if(x<x0||x>=x0+TILE||z<z0||z>=z0+TILE||Math.max(Math.abs(x),Math.abs(z))>1125||
       isCivicOrWaterExcluded(x,z,1.7))return;
    if(distToPolylineWithTangent(x,z,ANCIENT_STREAMS.greatDrain.pts).dist<3)return;
    const span=rng.range(.55,1.36),tone=rng.random(),green=rng.chance(.45);
    const spread=.22+.55*tone;
    const count=rng.int(13,26);
    for(let j=0;j<count;j++){
      const a=rng.range(-1,1),size=(1-.42*Math.abs(a))*rng.range(.74,1.22);
      const roll=rng.random(),kind=green&&roll<.18?'tuft':roll<.55?'grit':roll<.84?'chip':tone<.35?'sherd':'leaf';
      const radius=size*(kind==='tuft' ? .13 : kind==='grit' ? .107 : .069);
      const d=radius+rng.range(.018,.066)+rng.random()**1.5*spread*(1-.62*Math.abs(a));
      const px=x+a*span*nz+nx*d,pz=z-a*span*nx+nz*d;
      if(nearby.some(s=>clearance(px,pz,s)<.34+radius)||houses.some(h=>atEntrance(px,pz,h)))continue;
      if(out.some(p=>(px-p.x)**2+(pz-p.z)**2<(.58*(radius+p.radius))**2))continue;
      out.push({x:px,z:pz,kind,tone,size,radius,yaw:rng.range(-Math.PI,Math.PI),seed:rng.int(1,0x7fffffff)});
    }
  }
  for(const s of nearby){
    if(s.road.interurban||s.id==='street_of_tripods'&&s.i===0)continue;
    const count=Math.floor(s.len/2.8),spacing=s.len/Math.max(1,count);
    const mid=(x0+TILE/2-s.x)*s.tx+(z0+TILE/2-s.z)*s.tz;
    const reach=s.id==='street_of_tripods' ? .415 : s.road.style==='ceremonial' ? .64 :
      s.road.style==='lane' ? .385 : .475;
    for(let k=Math.max(0,Math.floor((mid-TILE)/spacing));k<count&&k*spacing<=mid+TILE;k++){
      for(const side of [-1,1]){
        const rng=new RNG([seed,'edge',s.id,s.i,k,side].join('/'));
        const shelter=rng.random();
        if(shelter<.22)continue;
        const a=spacing*(k+rng.range(.16,.84)),x=s.x+s.tx*a,z=s.z+s.tz*a;
        // In lived-in streets, some detritus collects well back from
        // the kerb, interrupted by broad expanses of swept ground.
        const residential=residentialStreet(s)&&!atMeliteFork(s,x,z);
        if(residential&&shelter<.44)continue;
        const bend=s.id==='street_of_tripods'&&z< -94&&z> -139;
        if(bend&&shelter<.53)continue;
        const setback=bend?rng.range(.14,2.35):residential?Math.max(0,shelter-.63)*11:0;
        const nx=-s.tz*side,nz=s.tx*side,d=roadWidthAt(s.road,x,z)*.5+reach+setback;
        clump(x+nx*d,z+nz*d,nx,nz,rng);
      }
    }
  }
  // Fragments collect behind the pottery counter and at the returns
  // of the two trestles, away from the clear run along their fronts.
  if(ix>=10&&ix<=11&&iz===-6){
    for(const [x,z,side] of [[237.75,-106.98,1],[219.67,-115.96,-1]]){
      const nx=.85166*side,nz=-.5241*side;
      for(const [u,v] of [[-1.36,1.51],[1.51,.08],[.58,1.69]]){
        clump(x+nx*v-nz*u,z+nz*v+nx*u,nx,nz,new RNG([seed,'vendor',x,u].join('/')));
      }
    }
  }
  for(const {cx,cz,rotY,halfW,halfD} of footings){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(let face=0;face<4;face++){
      const rng=new RNG([seed,'plinth',cx.toFixed(2),cz.toFixed(2),face].join('/'));
      const sign=face<2?1:-1;
      const [nx,nz,edge,half]=face%2?[c*sign,-s*sign,halfD,halfW]:[s*sign,c*sign,halfW,halfD];
      const along=(edge-.68)*rng.range(-1,1);
      const x=cx+half*nx+along*nz,z=cz+half*nz-along*nx;
      if(nearby.some(r=>clearance(x,z,r)<12))clump(x,z,nx,nz,rng);
      // Short drifts in the lee of the opposite return, away from the
      // middle of the wall where a landing is more likely to lie.
      if(edge>3.2&&nearby.some(r=>clearance(x,z,r)<8)){
        const end=-Math.sign(along)*(edge-.78);
        clump(cx+half*nx+end*nz,cz+half*nz-end*nx,nx,nz,rng);
      }
    }
  }
  return out;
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
  if(kind==='herb'){
    waysideHerb(rng,tone,vertex,face);
  } else if(kind==='leaf') {
    const half=rng.range(.022,.043), w=rng.range(.0045,.0085);
    const tip=vertex(half,rng.range(.003,.011),.002), stem=vertex(-half,.001,0);
    const rib=vertex(-.003,.003,0), left=vertex(-.003,-.0005,-w), right=vertex(-.003,-.0005,w);
    const leaf=tone<.4?[.17,.17,.069]:tone<.74?[.28,.197,.076]:[.23,.238,.138];
    face(stem,right,rib,leaf,.84); face(rib,right,tip,leaf,.94);
    face(stem,rib,left,leaf,.99); face(rib,tip,left,leaf,1.13);
  } else if(kind==='tuft'){
    for(let i=0;i<11;i++){
      const angle=i*2.4,u=Math.sin(angle),v=Math.cos(angle);
      const h=rng.range(.059,.183),spread=rng.range(.058,.132),w=rng.range(.005,.012);
      const leaf=tone<.35?[.072,.237,.043]:tone<.78?[.148,.286,.051]:[.293,.341,.116];
      const a=vertex(u*.021-w*v,-.009,v*.021+w*u),b=vertex(u*.021+w*v,-.009,v*.021-w*u);
      const x=spread*.49*u,z=spread*.49*v;
      const k=vertex(x-w*v,h*.63,z+w*u),l=vertex(x+w*v,h*.63,z-w*u);
      face(a,b,k,leaf,.43);face(b,l,k,leaf,.71);
      face(k,l,vertex(spread*u,h,spread*v),leaf,rng.range(.8,1.4));
    }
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
    const clay=kind==='sherd',grit=kind==='grit';
    const r=clay?rng.range(.023,.055):grit?rng.range(.023,.084):rng.range(.01,.038);
    const h=clay ? .0065 : grit?r*.38:r*.53, sides=rng.int(4,6);
    const colour=clay?(tone>.72?[.081,.039,.024]:[.358,.116,.043]):
      grit?rng.pick([[.195,.149,.104],[.39,.32,.24],[.55,.453,.315],[.34,.29,.205]]):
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
      top.push(vertex(u,lip,v)); bottom.push(vertex(u*1.12,grit?-.013:-.002,v*1.12));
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

// The taller, persistent oats leave large gaps when viewed at eye level.
// Sow shorter stems in swathes around them. Each four-metre cell can seed
// into its neighbours. Only the tile containing a root emits the plant.
// Packing x,z,spread,height,bearing,R,G,B keeps the worker free of Three.
export function planStubble({ix,iz,seed,edges=false,footings=[]}){
  const x0=ix*TILE,z0=iz*TILE,cx=x0+TILE/2,cz=z0+TILE/2;
  const dist=(x,z,river)=>distToPolylineWithTangent(x,z,river.pts).dist;
  // The beach ridge continues beyond the old square cut at 3.85 km.
  // Bound worker cost to the Phaleric flats. Actual faces and swash
  // height filter the roots in fieldStubble once the mesh is present.
  const strand=cx>-5410&&cx< -2700&&cz>2920&&cz<4800&&Math.abs(coastDistance(cx,cz))<195;
  if((!strand&&Math.max(Math.abs(cx),Math.abs(cz))>3860)||
      (!edges&&isInsideThemistocleanWall(cx,cz)&&
       distToPolylineWithTangent(cx,cz,THEMISTOCLEAN_WALL_RING,true).dist>15))return new Float32Array();
  const nearby=nearbySegments(x0,z0);
  const {ilissos,eridanos}=ANCIENT_STREAMS;
  const nearRiver=dist(cx,cz,ilissos)<42,nearCanal=dist(cx,cz,eridanos)<32;
  const sites=CIVIC_EXCLUSIONS.filter(p=>Math.abs(cx-p.cx)<p.rx+12&&Math.abs(cz-p.cz)<p.rz+12);
  const out=[],cells=TILE/4,room=alleyPlanting(footings);
  for(let i=ix*cells-1;i<=(ix+1)*cells;i++)for(let j=iz*cells-1;j<=(iz+1)*cells;j++){
    const rng=new RNG([seed,'stubble',i,j].join('/'));
    const px=(i+rng.random())*4,pz=(j+rng.random())*4;
    const angle=rng.range(-1.25,.35),c=Math.cos(angle),s=Math.sin(angle);
    const length=rng.range(1.34,3.7),breadth=rng.range(.49,1.53);
    // Patches of uncut stems follow the long contours of the fields.
    // Blend a second, shorter wave into them so neighbouring clumps
    // share a height and colour without lining up on the sampling grid.
    const pasture=.5+.31*Math.sin(.19*px+.29*pz+1.42*Math.sin(.32*pz))
      +.19*Math.sin(.72*pz-.45*px);
    const age=.71*rng.random()+.29*(1-pasture);
    const growth=rng.range(.84,1.49)*(.85+.64*pasture),count=rng.int(15,35);
    for(let k=0;k<count;k++){
      const [a,b]=rng.disk();
      // Quantize positions before the ownership test so a submillimetre
      // rounding difference cannot move an instance across a seam.
      const x=Math.fround(px+a*c*length-b*s*breadth),z=Math.fround(pz+a*s*length+b*c*breadth);
      const size=growth*(1-.52*(a*a+b*b))*rng.range(.56,1.17);
      const tall=size*rng.range(.69,1.26)*(.95+.42*pasture),yaw=rng.random()*Math.PI*2;
      const tone=rng.range(.68,1.22),maturity=age+rng.range(-.18,.18);
      if(x<x0||z<z0||x>=x0+TILE||z>=z0+TILE||(!strand&&Math.max(Math.abs(x),Math.abs(z))>3850))continue;
      const town=isInsideThemistocleanWall(x,z);
      // The roadside stream owns the first four metres. In the open
      // ground beyond it, the same long waves as the turf shader make
      // short green islands between the swept paths and exposed stone.
      if(town&&(!edges||pasture<.39))continue;
      if(nearby.some(r=>clearance(x,z,r)<(town?4:1.31))||nearFieldPath(x,z,.51))continue;
      if(sites.some(p=>((x-p.cx)/(p.rx+1))**2+((z-p.cz)/(p.rz+1))**2<1))continue;
      // Reserve the cultivated rows and yard, canal banks and the dry
      // footpath on the upper Ilissos bank. Leave all bridge seats bare.
      if(isInsideKerameikosFarmOrKilns(x,z,2.5)||insideWorkshop(x,z,.5))continue;
      if(room(x,z)<.44*1.12*size)continue;
      if(nearCanal&&dist(x,z,eridanos)<14)continue;
      const water=nearRiver?dist(x,z,ilissos):Infinity;
      if(water<8.1||agraiAbutment(x,z,1)||agraiApproach(x,z)||nearItonianOffering(x,z))continue;
      if(x>470&&x<670&&Math.abs(water-13)<1.96)continue;
      if(town&&(water<22||nearCanal&&dist(x,z,eridanos)<15||
        dist(x,z,ANCIENT_STREAMS.greatDrain)<3.5))continue;
      const dry=Math.min(1,Math.max(0,maturity-(water<18 ? .41 : .06)-(town?.26:.11)));
      out.push(x,z,1.12*size,town?.77*tall:tall,yaw,(.079+.335*dry)*tone,(.177+.136*dry)*tone,(.032+.073*dry)*tone);
    }
  }
  return new Float32Array(out);
}

export function buildGroundTile(options) {
  const points=[],colours=[],anchors=[];
  const pieces=planGroundTile(options);
  let spring,firstHerb;
  if(options.edges){
    pieces.push(...planEdgeDrifts(options));
    const nearby=nearbySegments(options.ix*TILE,options.iz*TILE);
    const patches=residentialShoulders(options,TILE,nearby,clearance,atEntrance);
    // One contiguous run for the double-sided flowering crowns. The
    // stone fragments keep their own face normals and material.
    for(const p of patches)if(p.kind!=='herb')pieces.push(p);
    firstHerb=pieces.length;
    for(const p of patches)if(p.kind==='herb')pieces.push(p);
    if(options.stubble)spring=streetGrass(options,TILE,nearby,clearance,atEntrance);
  }
  for(const piece of pieces) {
    sculpt(piece,points,colours);
    anchors.push(piece.x,piece.z,points.length);
  }
  return {points:new Float32Array(points),colours:new Float32Array(colours),anchors:new Float64Array(anchors),firstHerb,
    spring:spring??new Float32Array(),
    stubble:options.stubble?planStubble(options):new Float32Array()};
}
