import * as T from 'three/webgpu';

// The shed rod belongs between the two banks of free warp, below the web.
export const shedRod = {y:.716, z:.017, radius:.019};

// An imagined two-colour weft pattern on madder-red wool. Each face belongs
// to one yarn colour, so the design follows the ripples without overlay cards.
function weft(i,j) {
  const edge = Math.min(j,82-j);
  // Keep each lozenge complete between the two woven selvedges. The
  // staggered rows have one fewer motif than the row at the centre.
  const margin=Math.min(i,111-i);
  // The weaver has finished the last diamond band and is closing the
  // weave from left to right. The remaining cream ground is still open.
  if(j<5 && i>=69+j*4)return 'linenSack';
  if(margin===1)return 'saffronCloth';
  if(margin===2&&edge>15&&Math.abs(j-41)%6===3)return 'linenSack';
  if (edge===3 || edge===14) return 'saffronCloth';
  if (edge===5 || edge===12) return 'linenSack';
  if (edge>=6 && edge<=11) {
    const d = Math.abs((i%8)-3.5)+Math.abs(edge-8.5);
    if (d===3) return 'linenSack';
    if (d<3) return 'saffronCloth';
  }
  if (edge>15) {
    // Staggered lozenges in the field, with a sparse central eye.
    const row = Math.round((j-41)/18);
    if(row&&margin<5)return 'crimsonCloth';
    const col = Math.abs((i+8*row+16)%16-7.5);
    const d = col+Math.abs(j-41-18*row);
    if (d===4.5) return 'saffronCloth';
    if (d===.5 || (d===1.5 && col<1)) return 'linenSack';
  }
  return 'crimsonCloth';
}

export function loomWeb(z) {
  const rows = 83, cols = 112, stride = cols+1, wrap = 24;
  const p = [], uv = [], yarn = [];
  const faces = {crimsonCloth:[], saffronCloth:[], linenSack:[]};
  for (let j=0; j<=rows+wrap; j++) {
    const t = Math.min(j/rows,1), a = Math.max(0,j-rows)*Math.PI*1.6/wrap;
    for (let i=0; i<=cols; i++) {
      const u = i/cols;
      // Leave the first row flat where the warp tips enter the web.
      const tension = Math.sin(Math.PI*Math.max(0,j-1)/(rows-1));
      const wave = .024*Math.sin(31*u+1.6*t)+.008*Math.sin(87*u-.6*t)
        +.017*Math.sin(13*u-1.3*t)*Math.cos(4*t);
      const x = (u-.5)*2.26;
      if (j<=rows) {
        const sag=.015*Math.sin(13*u+.9*t)+.007*Math.cos(38*u-2*t);
        p.push(x,.94+1.66*t+sag*tension,z+.02+.058*t+wave*tension);
      } else {
        // Curl onto the beam, with the free end tucked under the roll.
        const r = .078-.018*Math.max(0,(j-rows-wrap+4)/4);
        p.push(x,2.60+r*Math.sin(a),z+r*Math.cos(a));
      }
      uv.push(u,t+a*.078/1.66);
      // Adjacent weft passes take slightly different amounts of dye.
      // Carry the same value across colour joins and over the roller.
      const across=.044*Math.sin(j*7.491+j*j*.872)+.026*Math.cos(j*.364+u);
      const warp=.036*Math.sin(i*i+2.2*t)+.025*Math.cos(i*.71+t);
      const shift=.063*Math.sin(i*.126+3.23*t)*Math.cos(j*.183);
      const shade=.994+across+warp+shift;
      yarn.push(shade,shade+.19*shift,shade+.36*shift);
      if (!j || !i) continue;
      const k = j*stride+i;
      faces[weft(i-1,j-1)].push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  // One set of vertices keeps the normals and dye continuous across
  // colour changes. Only the index lists differ between yarns.
  const grid = new T.BufferGeometry();
  grid.setAttribute('position',new T.Float32BufferAttribute(p,3));
  grid.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  grid.setAttribute('color',new T.Float32BufferAttribute(yarn,3));
  grid.setIndex(Object.values(faces).flat());
  grid.computeVertexNormals();
  const cloth = {};
  for (const [name,indices] of Object.entries(faces)) {
    const layer=new T.BufferGeometry();
    for(const [key,attribute] of Object.entries(grid.attributes))layer.setAttribute(key,attribute);
    layer.setIndex(indices);
    cloth[name]=layer;
  }
  return cloth;
}

// One tie collects a narrow band of warp at the unfinished edge. The two
// banks hang on opposite sides of the shed, staggered to avoid touching.
export function loomWarp(z){
  const ties=[];
  for(let i=0;i<22;i++){
    const x=(i-10.5)*.1;
    const top=.521+.042*(i%2)+.026*Math.sin(4.12*i)+.019*Math.sin(i*.77);
    const plane=z+(i%2?.105:-.072);
    const ends=[];
    for(let j=0;j<6;j++)ends.push([x+(j-2.5)*.016,.944,z+.02]);
    ties.push({knot:[x,top-.006,plane],foot:[x,top-.124,plane],ends});
  }
  return ties;
}

// Gather the six free ends in pairs. The thicker cords stay continuous
// across the shed in direct sun and enter the binding at separate points.
export function warpBundles(knot,ends){
  const up=new T.Vector3(0,1,0),pieces=[];
  function strand(a,b,lower,upper,sides){
    const d=b.clone().sub(a);
    const g=new T.CylinderGeometry(upper,lower,d.length()+.002,sides,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()));
    pieces.push(g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2));
  }
  for(let i=0;i<3;i++){
    const a=new T.Vector3(...ends[2*i]),b=new T.Vector3(...ends[2*i+1]);
    const low=new T.Vector3(...knot);
    low.x+=(i-1)*.0098;
    low.y-=.004;
    const join=low.clone().lerp(a.clone().lerp(b,.5),.80);
    strand(low,join,.0046,.004,6);
    strand(join,a,.0028,.0025,4);
    strand(join,b,.0028,.0025,4);
  }
  return pieces;
}

// Wool waiting for the loom. The four hanks turn around real pegs rather
// than crossing a support. Their lower ends relax into different lengths.
export function hangingYarn(wallZ){
  const rack=[new T.BoxGeometry(1.56,.104,.06).translate(-2.92,2.49,wallZ+.03)];
  const hanks=[];
  for(const [i,length] of [.61,.79,.73,.65].entries()){
    const x=-3.49+i*.372,y=2.49;
    const peg=new T.CylinderGeometry(.018,.019,.18,10)
      .rotateX(Math.PI/2).translate(x,y,wallZ+.128);
    rack.push(peg);
    const strands=[];
    for(let n=0;n<9;n++){
      const phase=2.4*n+1.1*i;
      const s=.017*Math.sin(phase);
      const d=wallZ+.13+.034*Math.cos(phase);
      const bend=.026+.009*(n%3);
      const len=length+.035*Math.sin(1.62*n);
      const path=[[0,bend],[bend,.003],[.044+s,-.17],[.058+s,-len*.73],
        [.072-s,-len+.045],[.02,-len],[-.049,-len+.011],[-.065+s,-len+.068],
        [-.046+s,-len*.64],[-.036-s,-.12],[-bend,0]]
        .map(([dx,dy],j)=>new T.Vector3(x+dx,y+dy,d+.009*Math.cos(j+phase)));
      strands.push(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),32,.009,4,true));
    }
    hanks.push(strands);
  }
  return {rack,hanks};
}

// Coordinates in the scan before its instance rotation. The centre of the
// open basket is left of the scan centre because its lid leans against it.
export function basketWool(dyed){
  const raw=[],madder=[];
  for(const [i,[dx,y,dz,rad]] of [[0,.185,0,.123],[-.037,.313,.015,.098],
      [.052,.326,-.024,.079],[.058,.389,.054,.067],[-.014,.406,-.025,.076]].entries()){
    const g=new T.IcosahedronGeometry(rad,2);
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=p.getX(j),v=p.getY(j),z=p.getZ(j);
      const loft=1+.088*Math.sin(69*x+44*z)*Math.cos(85*v-2*i)+.038*Math.cos(150*z+25*x);
      p.setXYZ(j,x*loft,v*loft*(i===0?1.21:.83),z*loft);
    }
    g.computeVertexNormals();
    (dyed&&i!==1?madder:raw).push(g.translate(-.117+dx,y,.017+dz));
  }
  const spindle=new T.CylinderGeometry(.005,.008,.401,7);
  const whorl=new T.CylinderGeometry(.024,.035,.029,14).translate(0,-.062,0);
  const turn=g=>g.rotateZ(-.54).rotateY(.26).translate(-.122,.474,.094);
  return {raw,madder,spindle:turn(spindle),whorl:turn(whorl)};
}
