// Shared wall UVs for the 18 house templates. One visibility field serves
// all scales, tints and rotations of an archetype. No new triangles or draws.
import {Float32BufferAttribute, Vector3} from 'three/webgpu';

export const sheetSize = 2048;
const resolution = 18; // texels per metre
export const gutter = 4;

export function neutralWall(geometry) {
  const a = new Float32Array(2 * geometry.attributes.position.count);
  // The atlas reserves an unoccluded strip for gables and distant proxies.
  a.fill(8 / sheetSize);
  geometry.setAttribute('uv1', new Float32BufferAttribute(a, 2));
  return geometry;
}

export function houseCharts(houses) {
  const charts = [];
  for (const [id, house] of houses.entries()) {
    const {position, normal} = neutralWall(house.wall).attributes;
    const point = i => new Vector3().fromBufferAttribute(position, i);
    // The non-indexed BoxGeometry order is A B D, B C D. Skip the
    // triangular gables, caps, round masonry and narrow parapet ends.
    for (let i=0; i+5<position.count; i+=3) {
      if (Math.abs(normal.getY(i)) > .01 ||
          !point(i+1).equals(point(i+3)) || !point(i+2).equals(point(i+5))) continue;
      const a = point(i);
      const u = point(i+2).sub(a), v = point(i+1).sub(a);
      const w = u.length(), h = v.length();
      if (w*h < .7 || Math.abs(u.dot(v)) > 1e-5 ||
          point(i+4).sub(a).sub(u).sub(v).lengthSq() > 1e-9) continue;
      charts.push({id, i, a:a.toArray(), u:u.toArray(), v:v.toArray(),
        nx:Math.ceil(w * resolution), ny:Math.ceil(h * resolution)});
      i+=3;
    }
  }
  charts.sort((a,b) => b.ny-a.ny || b.nx-a.nx);
  let x = gutter, y = 32, row = 0;
  for (const chart of charts) {
    const {id, i, nx, ny} = chart;
    if (x + nx + gutter > sheetSize) {
      x = gutter;
      y += row + 2*gutter;
      row = 0;
    }
    if (y + ny + gutter > sheetSize) throw Error('House light atlas is full');
    chart.x = x;
    chart.y = y;
    const uv = houses[id].wall.attributes.uv1;
    for (let j=0; j<6; j++) {
      const right = j===2 || j===4 || j===5;
      const bottom = j===1 || j===3 || j===4;
      uv.setXY(i+j, (x + (right ? nx-.5 : .5))/sheetSize,
        (y + (bottom ? ny-.5 : .5))/sheetSize);
    }
    row = Math.max(row, ny);
    x += nx + 2*gutter;
  }
  return charts;
}
