import {getCoreGrid,heightAt} from './athens_heightfield.js';
import {brookside,eridanosBed} from './eridanos-bed.js';
import {terraceCut} from './house-terraces.js';
import {slopeSurface} from '../city/peripatos-stone.js';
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

// The bank south of the Parthenon is cut within a single terrain triangle.
// Along its crest the drawn face lies up to 46 cm below the DEM.
let bank;
const onBank=(x,z)=>x>-45&&x<76&&z>33&&z<44;

// Only the overlap uses the higher of both terrain surfaces.
export const atticaGround=(x,z,core=coreFace)=>z<-495&&z>-990?brookside(x,z,drawnSoil(x,z,core)):drawnSoil(x,z,core);
function drawnSoil(x,z,core){
  const r=Math.max(Math.abs(x),Math.abs(z));
  if(r<=rimStart){
    if(core===heightAt&&z<-495&&z>-990&&eridanosBed().changed(x,z))return coreFace(x,z);
    if(core===heightAt&&onBank(x,z)&&getCoreGrid().data)return (bank??=slopeSurface())(x,z);
    return core(x,z);
  }
  if(!getCoreGrid().data)return core(x,z);
  if(r>1200)return basinSurface(x,z);
  const y=r===1200||core===heightAt?coreFace(x,z):core(x,z);
  return r<basinEdge?y:Math.max(y,basinSurface(x,z));
}
