// Reconstructed orders for the late fifth-century Agora. All axes use local
// metres. The registry selects the plan independently of the display name.
// Excavation reports and the limits of each restoration are in ARCHITECTURE_AUDIT.
import { MeshBuilder, boxC, lathe } from './geom.js';
import {lionHeadRelief} from './ornament.js';
import {ensureStoneUV} from './temple-distance.js';
import { atticBase, buildColumn, ionicCapital } from './orders.js';
import { bearingToRotY } from '../geo/enu.js';

const axes = (n, pitch) => Array.from({length:n}, (_,i) => (i - (n - 1) / 2) * pitch);

// Keep the paving 60 mm clear of the highest point at the actual rear
// wall. The former bounding rectangle sampled several metres uphill of
// Zeus's rear wall and put the stylobate two metres above the square.
export function northStoaBase({enu:[x,z],bearingDeg,W,D},heightAt){
  const a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  let max=-Infinity;
  const n=Math.ceil(W/1.5);
  for(let i=0;i<=n;i++)for(const v of [-D/2,0,D/2]){
    const u=W*(i/n-.5);
    max=Math.max(max,heightAt(x+c*u+s*v,z-s*u+c*v));
  }
  return max-.24;
}

// Shear 1971, pp. 244, 248. Poros strips 0.79 m wide along three sides.
// The surviving supports are a later repair. Seat profile is provisional.
export function royalBenches({W,D}){
  return [
    {x:0,z:-D/2+1.045,w:W-1.30,d:.79},
    ...[-1,1].map(s=>({x:s*(W/2-1.045),z:-.07,w:.79,d:D-3.02})),
  ];
}

// Northern porch only, probably in place by 406. The measured spacings
// between the front piers are unequal. Position and return length fitted
// to Shear 1971 fig. 1. The southern porch belongs to the next phase.
export const royalPorch={
  columns:[[3.47,6.55],[5.737,6.55],[7.90,6.55],[3.47,4.77],[7.90,4.77]],
  diameter:.33,
  // Shear 1971, p. 251 n. 18. The 1.90 m remnant was recut, so the
  // original length is estimated from three adjacent tablets.
  lawBase:{x:3.98,z:5.10,w:.54,d:2.33,tabletWidth:.72,tabletThickness:.19},
};

export function agoraStoa({ stoaPlan, W, D }) {
  if (!stoaPlan) return null;
  let front, inner, exterior, wing;
  const z = D / 2 - .72;
  if (stoaPlan === 'royal') {
    // Shear 1971, pp. 243–245, the four-column rebuild following the Persian sack.
    front = axes(8, 1.9205);
    exterior = { diameter:.58, flutes:16 };
    inner = { xs:axes(4, 3.20), order:'doric', diameter:.42, radius:.25 };
  } else if (stoaPlan === 'painted') {
    // Shear 1984, pp. 9–12. Here fitted to the existing 40 m footprint.
    front = axes(19, 1.998);
    exterior = { diameter:.76, flutes:20 };
    inner = { xs:axes(9, 3.996), order:'ionic', diameter:.59, radius:.44 };
  } else if (stoaPlan === 'zeus') {
    // Thompson 1937, pp. 31–36. Ends contracted at the returns. Six columns
    // across each wing, two intermediate columns on its courtyard side.
    wing = { width:10.6, depth:5.86, xs:[-4.855, ...axes(4, 2.012), 4.855] };
    const corner = (W - wing.width) / 2 - wing.xs.at(-1);
    front = [-corner, ...axes(7, 3.018), corner];
    exterior = { diameter:.786, flutes:24 };
    const outer = (W / 2 + 2 * 6.036 - .36) / 2;
    inner = { xs:[-outer, ...axes(5, 6.036), outer], order:'ionic', diameter:.686, radius:.47 };
  } else throw Error('Unknown stoa plan ' + stoaPlan);

  // Front and wing columns are all part of the same instanced order. The
  // physics pass uses these exact centres including the contracted corners.
  const columns = front.map(x => [x,z]);
  if (wing) {
    const tip = z + wing.depth;
    for (const s of [-1,1]) {
      for (const x of wing.xs) columns.push([s * (W - wing.width) / 2 + x, tip]);
      for (const d of [2.012, 4.024]) columns.push([s * front.at(-1), z + d]);
    }
  }
  const pitch = stoaPlan === 'zeus' ? 1.006 : (front[1] - front[0]) / 2;
  const triglyphs = axes(stoaPlan === 'zeus' ? 25 : 2 * front.length + 3, pitch);
  return { id:stoaPlan, columns, exterior, inner, wing, triglyphs };
}

// Bare Ionic shafts are deliberate. Both stoas have evidence for smooth
// drums. At the Poikile a simple marble cylinder survives above the plinth.
export function stoaInterior(plan, height) {
  const mb = new MeshBuilder();
  const { diameter:D } = plan.inner;
  if (plan.inner.order === 'doric') {
    // Two tiers are Shear's proposed restoration. The bearing block and
    // narrow timber between tiers are interpretive.
    const lower = (height - .26) * .57;
    boxC(mb, 0,.04,0, .49,.08,.49, .008);
    mb.translate(0,.08,0);
    buildColumn(mb, { order:'doric', diameter:D, height:lower, flutes:16, circularFlutes:true, detail:.38 });
    boxC(mb, 0,lower+.09,0, .45,.18,.45, .008);
    mb.translate(0,lower+.18,0);
    buildColumn(mb, { order:'doric', diameter:D*.79, height:height-lower-.26, flutes:16, circularFlutes:true, detail:.38 });
  } else {
    let base;
    if (plan.id === 'painted') {
      // The 0.30 m limestone block is mostly below the walking surface.
      boxC(mb, 0,-.08,0, .88,.30,.88, .01);
      lathe(mb, [[.386,.07],[.395,.079],[.395,.24],[.385,.25,0,0,true],[.28,.25]], 40);
      base = .25;
    } else {
      base = atticBase(mb, D, { detail:.38 });
    }
    const r = D / 2, top = height - .38 * D;
    lathe(mb, [[r,base],[r*.98,base+.04],[r*.939,base+.11],[r*.909,base+.30],
      [r*.827,top-.16],[r*.827,top-.07],[r*.847,top]], 40, {streak:.32, masonry:1});
    ionicCapital(mb, D, r*.847, top, {detail:.38});
  }
  return mb.geometry();
}

export function stoaGutterHead(){
  const b=new MeshBuilder();
  boxC(b,0,0,0,.294,.274,.126,.008);
  b.push().translate(0,.014,.056).scale(.638,.575,.71);
  lionHeadRelief(b,24);
  b.pop();
  // The short lip sits inside the animal's open jaw. Return the dark
  // bore into the backing instead of closing its mouth with a solid bar.
  b.push().translate(0,-.045,.226).rotateX(Math.PI/2+.08);
  lathe(b,[[.039,-.17],[.033,-.031],[.036,-.013],[.035,-.004],[.03,0],
    [.022,0],[.020,-.008],[.019,-.092]],14);
  b.pop();
  const g=b.geometry();
  ensureStoneUV(g);
  return g;
}

// Unpainted interpretive relief at the foot of a cover tile. A raised
// central fold and a scalloped outline catch light along the eave.
// From afar the same outline stands there as a plain leaf of stone.
export function stoaAntefix(flat=false){
  const b=new MeshBuilder();
  if(!flat)boxC(b,0,.024,0,.165,.048,.10,.003);
  const centre=[0,.042,.052],rear=[0,.042,-.047];
  const rim=(i,z)=>{
    const a=Math.PI*i/28;
    const lobe=[.79,.972,1,.972][i%4];
    return [.09*lobe*Math.cos(a),.042+.218*lobe*Math.sin(a),z];
  };
  if(flat){
    const foot=[[-.082,0,.05],[.082,0,.05],[.082,.045,.05],[-.082,.045,.05]];
    b.quadP(...foot);
    for(let i=0;i<28;i+=4){
      b.triP(centre,rim(i,.05),rim(i+4,.05));
      b.triP(rear,rim(i+4,-.047),rim(i,-.047));
    }
  }else for(let i=0;i<28;i++){
    const lip=i=>rim(i,[.040,.046,.055,.046][i%4]);
    const a=lip(i),c=lip(i+1),d=rim(i,-.047),e=rim(i+1,-.047);
    b.triP(centre,a,c);
    b.triP(rear,e,d);
    b.quadP(a,d,e,c);
  }
  const g=b.geometry();
  ensureStoneUV(g);
  return g;
}
