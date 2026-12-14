// Classical west front, looking from the Pandroseion. Shear, Hesperia,
// p. 414 and Perseus aa_44. The spacing and dimensions of the supports are
// independent of the reconstructed grille pattern and the scenic recess.
import { Group, Mesh, InstancedMesh, Matrix4 } from 'three';
import { MeshBuilder, box } from './geom.js';
import { columnGeometry } from './orders.js';

export const westOrder = Object.freeze({
  height:5.61, diameter:.62, pitch:1.97, engaged:2, recess:2.8,
});

export function erechtheionWest(width, height, {marble, bronze, shade}) {
  const g = new Group();
  g.name = 'erechtheion:west';
  // The old solid core now stops at the back of this shallow chamber.
  // z = 0 is the parapet's outer face. West is negative Z.
  const { height:h, diameter, pitch, engaged, recess } = westOrder;
  const floor = height - h, sill = floor + engaged, w = width / 2;
  const wall = new MeshBuilder(), grille = new MeshBuilder(), room = new MeshBuilder();

  // Continuous plinth and lower parapet. The shafts are half embedded up
  // to the parapet cap. Above it they stand clear all the way to the beam.
  box(wall, [-w,0,0], [w,floor-.18,.63], .005);
  box(wall, [-w-.025,floor-.18,-.06], [w+.025,floor-.05,.65], .007);
  box(wall, [-w-.045,floor-.05,-.12], [w+.045,floor,.67], .004);
  for (let i=0; i<3; ++i) {
    const y = floor + i*(engaged-.10)/3;
    box(wall, [-w,y,0], [w,y+(engaged-.10)/3,.55], .003);
  }
  box(wall, [-w,sill-.10,-.041], [w,sill,.61], .006);
  const xs = Array.from({length:4}, (_,i) => (i-1.5)*pitch);
  for (const x of xs) {
    // Keep the projecting half of each torus fully seated on the moulding.
    box(wall, [x-.39,0,-.34], [x+.39,floor-.18,0], .004);
    box(wall, [x-.42,floor-.18,-.4], [x+.42,floor-.05,-.06], .006);
    box(wall, [x-.45,floor-.05,-.45], [x+.45,floor,-.12], .004);
  }
  const {geometry} = columnGeometry({order:'ionic',height:h,diameter,detail:.6});
  const columns = new InstancedMesh(geometry,marble,xs.length);
  columns.name = 'erechtheion:west-ionic-columns';
  columns.castShadow = columns.receiveShadow = true;
  xs.forEach((x,i) => columns.setMatrixAt(i,new Matrix4().makeTranslation(x,floor,0)));
  g.add(columns);

  // Retain the full wall width at floor level, with real depth behind
  // the grille. Side returns meet the existing antae and painted ashlar.
  for (const s of [-1,1]) {
    const x=s*(w-.22);
    box(wall, [x-.22,0,.45], [x+.22,height,recess+.005], .002);
  }
  box(room, [-w+.44,0,.58], [w-.44,.08,recess], 0);
  box(room, [-w+.44,.08,recess-.06], [w-.44,height,recess-.01], 0);

  // Four columns in antis create five openings. Flat narrow bars set
  // behind the axes leave the rounded shaft and capital profiles visible.
  const limits = [-w+.45,...xs,w-.45];
  for (let i=0; i<5; ++i) {
    const x0 = limits[i] + (i ? .217 : 0);
    const x1 = limits[i+1] - (i<4 ? .217 : 0);
    const n = Math.round((x1-x0)/.195);
    for (let j=1; j<n; ++j) {
      const x = x0 + j*(x1-x0)/n;
      box(grille, [x-.012,sill,.091], [x+.012,height,.128]);
    }
    for (const y of [sill+.034, sill+.32*(h-engaged), sill+.68*(h-engaged), height-.045]) {
      box(grille, [x0-.015,y-.022,.057], [x1+.015,y+.022,.1]);
    }
  }
  for (const [builder,mat,name] of [[wall,marble,'parapet'],[grille,bronze,'grille'],[room,shade,'recess']]) {
    const mesh = new Mesh(builder.geometry(),mat);
    mesh.name = 'erechtheion:west-'+name;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}
