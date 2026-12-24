// The middle of the Parthenon's east gable: the birth of Athena. Zeus sits in his throne and looks back at his daughter, who
// stands armed and full grown; Victory flies in between them with the wreath; Hera, Hermes, Hephaistos with the axe and
// Poseidon look on. The whole middle is lost since antiquity (nothing of it was left to draw in 1674): each of these figures is
// conjectural. Zeus enthroned, Athena in arms and Victory follow the round altar in Madrid (Museo del Prado), which many hold
// for an echo of the gable; the rest is ours. Carved by pipeline/statues/gables.py in the gable's own metres, painted by gods.py.
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { gods, shade } from '../sculpt/gable-east.js';
// Each with the stretch of the shelf he takes up, metres from the axis. Farther out: Dionysos on his rock (figure D of the
// gable, British Museum 1816,0610.93: cast, with head, hands and feet restored; his cloak over the hips, ivy and cup are ours).
export const easternGods = [
  ...gods.map(([figure, x, left, right]) => ({ figure, finish: 'painted', x, left, right })),
  { figure: 'reclining', finish: 'marble', x: -9.4, z: 0.47, scale: 0.605, left: -10.25, right: -8.55 },
];

// The edge of the shade runs aslant over the grid: without this it would show as steps.
function soft(a, nx, ny) {
  for (let pass = 0; pass < 8; pass++) {
    const step = pass % 2 ? nx : 1, b = a.slice();
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, first = pass % 2 ? j === 0 : i === 0, last = pass % 2 ? j === ny - 1 : i === nx - 1;
      a[k] = (b[first ? k : k - step] + 2 * b[k] + b[last ? k : k + step]) / 4;
    }
  }
  return a;
}
// The painted wall of the gable in one piece, darker where the gods in front of it take the sky away.
export function shadedField(half, height, slope) {
  const { wide, nx, ny, data } = shade, open = soft(Float32Array.from(atob(data), c => c.charCodeAt(0)), nx, ny), top = open.reduce((m, a) => Math.max(m, a), 1);
  const position = [], normal = [], color = [], index = [], under = x => Math.max(0, (half - Math.abs(x)) * slope - 0.01);
  const corner = (x, y, k) => { position.push(x, Math.min(y, under(x)), 0); normal.push(0, 0, 1); color.push(k, k, k); return position.length / 3 - 1; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = open[j * nx + i] / top, side = Math.min(1, (nx / 2 - Math.abs(i - (nx - 1) / 2)) / 12);
    corner((i / (nx - 1) * 2 - 1) * wide, j / (ny - 1) * height, 1 - side * 0.55 * (1 - a));
  }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, x = (i + .5) / (nx - 1) * 2 - 1;
    if (j / (ny - 1) * height < under(x * wide)) index.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx);
  }
  for (const s of [-1, 1]) {
    const a = corner(s * wide, 0, 1), b = corner(s * half, 0, 1), c = corner(s * wide, height, 1);
    index.push(...(s > 0 ? [a, b, c] : [b, a, c]));
  }
  const g = new BufferGeometry();
  for (const [name, list] of [['position', position], ['normal', normal], ['color', color]]) g.setAttribute(name, new Float32BufferAttribute(list, 3));
  return g.setIndex(index);
}
