import * as T from 'three/webgpu';

// The shed rod belongs between the two banks of free warp, below the web.
export const shedRod = {y:.835, z:.017, radius:.019};

// An imagined two-colour weft pattern on madder-red wool. Each face belongs
// to one yarn colour, so the design follows the ripples without overlay cards.
function weft(i,j) {
  const edge = Math.min(j,82-j);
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
    const col = Math.abs((i+8*row+16)%16-7.5);
    const d = col+Math.abs(j-41-18*row);
    if (d===4.5) return 'saffronCloth';
    if (d===.5 || (d===1.5 && col<1)) return 'linenSack';
  }
  return 'tapestryCloth';
}

export function loomWeb(z) {
  const rows = 83, cols = 112, stride = cols+1, wrap = 24;
  const p = [], uv = [];
  const faces = {tapestryCloth:[], saffronCloth:[], linenSack:[]};
  for (let j=0; j<=rows+wrap; j++) {
    const t = Math.min(j/rows,1), a = Math.max(0,j-rows)*Math.PI*1.6/wrap;
    for (let i=0; i<=cols; i++) {
      const u = i/cols;
      // Leave the first row flat where the warp tips enter the web.
      const tension = Math.sin(Math.PI*Math.max(0,j-1)/(rows-1));
      const wave = .012*Math.sin(34*u+1.3*t)+.005*Math.sin(87*u-.6*t);
      const x = (u-.5)*2.26;
      if (j<=rows) {
        p.push(x,.94+1.66*t,z+.02+.058*t+wave*tension);
      } else {
        // Curl onto the beam, with the free end tucked under the roll.
        const r = .078-.018*Math.max(0,(j-rows-wrap+4)/4);
        p.push(x,2.60+r*Math.sin(a),z+r*Math.cos(a));
      }
      uv.push(u,t+a*.078/1.66);
      if (!j || !i) continue;
      const k = j*stride+i;
      faces[weft(i-1,j-1)].push(k-stride-1,k-stride,k,k-stride-1,k,k-1);
    }
  }
  // Share normals across colour changes, then pack for the room's material batches.
  const grid = new T.BufferGeometry();
  grid.setAttribute('position',new T.Float32BufferAttribute(p,3));
  grid.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  grid.setIndex(Object.values(faces).flat());
  grid.computeVertexNormals();
  const cloth = {};
  for (const [name,indices] of Object.entries(faces)) {
    grid.setIndex(indices);
    cloth[name]=grid.toNonIndexed();
  }
  return cloth;
}

// One tie collects a narrow band of warp at the unfinished edge. The two
// banks hang on opposite sides of the shed, staggered to avoid touching.
export function loomWarp(z){
  const ties=[];
  for(let i=0;i<22;i++){
    const x=(i-10.5)*.1;
    const top=.772+.038*(i%2)+.012*Math.sin(4.12*i);
    const plane=z+(i%2?.075:-.039);
    const ends=[];
    for(let j=0;j<6;j++)ends.push([x+(j-2.5)*.016,.944,z+.02]);
    ties.push({knot:[x,top-.006,plane],foot:[x,top-.124,plane],ends});
  }
  return ties;
}
