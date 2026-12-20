import {getCoreGrid,heightAt} from './athens_heightfield.js';
import {eridanosBed} from './eridanos-bed.js';
import {terraceCut} from './house-terraces.js';
import {basinEdge,basinSurface,corePitch,coreVertex,rimStart} from './athens_terrain_mesh.js';

// Layout-only callers have the DEM but no central mesh. Outside the
// sculpted Acropolis grid, three regular samples define the same face.
function coreFace(x,z,vertex=coreVertex){
  const pitch=corePitch;
  const a=Math.floor(x/pitch)*pitch,b=Math.floor(z/pitch)*pitch;
  const t=(x-a)/pitch,u=(z-b)/pitch;
  const y=Math.fround(vertex(a+pitch,b)),h=Math.fround(vertex(a,b+pitch));
  if(t+u<=1)return Math.fround(vertex(a,b))*(1-t-u)+y*t+h*u;
  return Math.fround(vertex(a+pitch,b+pitch))*(t+u-1)+y*(1-u)+h*(1-t);
}

// Match writeCorePoint at the fitted industrial terrace. The cut is applied
// to each vertex before interpolation, never to the walker or the source DEM.
const cutVertex=(x,z)=>terraceCut(x,z,coreVertex(x,z));
export const industrialSurface=(x,z)=>coreFace(x,z,cutVertex);

// Only the overlap uses the higher of both terrain surfaces.
export function atticaGround(x,z,core=coreFace){
  const r=Math.max(Math.abs(x),Math.abs(z));
  if(r<=rimStart){
    if(core===heightAt&&z<-495&&z>-956&&eridanosBed().changed(x,z))return coreFace(x,z);
    return core(x,z);
  }
  if(!getCoreGrid().data)return core(x,z);
  if(r>1200)return basinSurface(x,z);
  const y=r===1200||core===heightAt?coreFace(x,z):core(x,z);
  return r<basinEdge?y:Math.max(y,basinSurface(x,z));
}
