// The drawn soil round the southern terraces of the Agora. The city's grid has
// a vertex every 4.7 m and cannot follow a wall 40 cm thick. Take the grid out
// here and lay a finer one along the axes of South Stoa I, with a line on each
// face of its walls. Where nothing was cut it lies exactly in the old faces.
import {BufferAttribute} from 'three';
import {cutTerrain} from './terrain-holes.js';
import {southGround,southWindow,underSouthFloor,stoaFrame,southFrames,terraceLocal,terraceWorld} from './south-terraces.js';

const spaced=(a,b,d)=>Array.from({length:Math.round((b-a)/d)},(_,i)=>a+i*(b-a)/Math.round((b-a)/d));
function lines(){
  const {u:[u0,u1],v:[v0,v1]}=southWindow,{w,d}=stoaFrame,{edge}=southFrames.stoa;
  return {
    u:[...spaced(u0,-41.77,.5),-41.77,-41.73,-w-.02,-w+.06,...spaced(-w+.6,w-.4,1.3),w-.06,w+.02,...spaced(w+.5,u1,.6),u1],
    v:[...spaced(v0,-d-.02,.5),-d-.02,-d+.06,...spaced(-d+.5,d-.4,.5),d-.06,d+.02,...spaced(d+.4,edge-.5,.6),edge-.02,edge+.02,...spaced(edge+.5,v1,.6),v1],
  };
}
// The fountain house and the Mint stand on axes of their own. A corner of the
// grid that falls near one of their faces, or near the wall between their
// courts, moves onto that line, so no cell leans through masonry.
const NEAR=.56,IN=.32;
export function toFaces(x,z){
  for(const s of [southFrames.mint,southFrames.fountain]){
    let [u,v]=terraceLocal(s,x,z),moved=false;
    const pull=(q,half)=>{const over=Math.abs(q)-half;if(Math.abs(over)>NEAR)return q;moved=true;return Math.sign(q)*(half+(over>0?.02:-IN))};
    const a=u,b=v;
    if(Math.abs(b)<s.d+NEAR)u=pull(a,s.w);
    if(Math.abs(a)<s.w+NEAR)v=pull(b,s.d);
    if(!moved&&s===southFrames.fountain&&b>s.d&&b<18){
      const over=a-southFrames.mint.wall;
      if(Math.abs(over)<NEAR){u=southFrames.mint.wall+(over>0?.15:-.15);moved=true}
      // The same for the course across the front of the fountain's court.
      const out=b-s.edge;
      if(a>-1.5&&a<12.4&&Math.abs(out)<NEAR){v=s.edge+(out>0?.15:-.15);moved=true}
    }
    if(moved)return terraceWorld(s,u,v);
  }
  return [x,z];
}
export const southCorners=()=>{const {u:[a,b],v:[c,d]}=southWindow;return [[a,c],[b,c],[b,d],[a,d]].map(p=>terraceWorld(stoaFrame,...p))};
export function layGround(geo,surface,half=1200){
  cutTerrain(geo,[southCorners()]);
  const {u,v}=lines(),nu=u.length,names=Object.keys(geo.attributes),first=geo.attributes.position.count;
  const pos=[],uv=[],soil=[];
  for(const q of v)for(const p of u){
    const edge=p===u[0]||p===u.at(-1)||q===v[0]||q===v.at(-1),at=terraceWorld(stoaFrame,p,q),[x,z]=edge?at:toFaces(...at),old=surface(x,z);
    // Under a floor the soil drops only behind the inner face of the wall.
    const near=Math.abs(p)<stoaFrame.w+1&&Math.abs(q)<stoaFrame.d+1;
    const y=southGround(x,z,old,near?.03:0);
    pos.push(x,y,z);uv.push((x+half)/(2*half),(z+half)/(2*half));soil.push(underSouthFloor(x,z,near?.05:IN-.05)?1:0);
  }
  const index=Array.from(geo.index.array),n=pos.length/3,normal=new Float32Array(3*n);
  for(let j=0;j<v.length-1;j++)for(let i=0;i<nu-1;i++){
    const a=j*nu+i,b=a+1,c=a+nu,d=c+1;
    if(soil[a]&&soil[b]&&soil[c]&&soil[d])continue;
    // The frame is turned half round, so this winding faces the sky.
    index.push(first+a,first+c,first+b,first+b,first+c,first+d);
  }
  // Slopes without the vertical faces, which stand behind masonry.
  const y=k=>pos[3*k+1],slope=(p,q,l)=>{const t=(y(q)-y(p))/l;return Math.abs(t)>2?0:t};
  for(let j=0;j<v.length;j++)for(let i=0;i<nu;i++){
    const k=j*nu+i;let du=0,dv=0,m=0;
    if(i){du+=slope(k-1,k,u[i]-u[i-1]);m++}if(i<nu-1){du+=slope(k,k+1,u[i+1]-u[i]);m++}du/=m;m=0;
    if(j){dv+=slope(k-nu,k,v[j]-v[j-1]);m++}if(j<v.length-1){dv+=slope(k,k+nu,v[j+1]-v[j]);m++}dv/=m;
    const l=Math.hypot(du,1,dv),{c,s}=stoaFrame;
    normal.set([-(du*c+dv*s)/l,1/l,-(-du*s+dv*c)/l],3*k);
  }
  const more={position:pos,uv,normal};
  for(const name of names){
    const old=geo.attributes[name],size=old.itemSize,array=new old.array.constructor(old.array.length+n*size);
    array.set(old.array);if(more[name])array.set(more[name],old.array.length);
    const next=new BufferAttribute(array,size);if(old.corePatch)next.corePatch=old.corePatch;
    geo.setAttribute(name,next);
  }
  geo.attributes.position.southLaid=true;
  geo.setIndex(index);
  geo.userData.refinedTerrainVertices+=n;
  return geo;
}
