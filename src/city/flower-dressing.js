// Dressing for the northwest florist. All samples come from the existing
// seeded distributions. Small fragments follow the visible road surface.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {linenRoof} from './market-frames.js';
import {basketFill} from './market-wares.js';

const {sin,cos,PI}=Math;
const tau=2*PI;

export function floristShade(){
  // Top of the 10 cm beam plus 3 mm of cloth above the rail.
  return linenRoof(4,[3.8,2.4,3.073,2.673]);
}

// A lightly split reed with two valleys resting on the ground. Each
// transverse fold gets its own sunlit face, midrib and underside.
export function brokenReeds(x,z,ground,len,width,turn){
  const points=[],shades=[];
  function tri(a,b,c,shade){
    points.push(...a,...b,...c);
    for(let i=0;i<3;i++)shades.push(shade,shade*.965,shade*.83);
  }
  const count=width>.55?3:2;
  for(let j=0;j<count;j++){
    const angle=PI*turn+.37*j*sin(8*len+3*j);
    const size=(.084+.151*len)*(1-.19*j),r=.002+.0021*width;
    const cx=x+j*.016*cos(turn*4),cz=z+j*.018*sin(turn*4);
    let last;
    for(let i=0;i<6;i++){
      const t=i/5,k=(t-.5)*size,bow=.011*sin(t*PI)*(j-1.28);
      const u=cx+k*cos(angle)+bow*sin(angle),v=cz-k*sin(angle)+bow*cos(angle);
      const h=ground(u,v)+(i===1||i===4?0:.0025*(1+sin(width*7+i*4+j)));
      const span=r*(i===5 ? .28 : i===0 ? .64 : 1);
      const row=[-1,0,1].map(side=>[u+side*span*sin(angle),h+(side===0 ? .0026 : .0007),v+side*span*cos(angle)]);
      if(last)for(let k=0;k<2;k++){
        const shade=(k ? .81 : 1.19)*(.89+.19*cos(i*3+angle));
        tri(last[k],last[k+1],row[k],shade);
        tri(row[k],last[k+1],row[k+1],shade);
      }
      last=row;
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  g.computeVertexNormals();
  return g;
}

export function clayFragment(x,z,ground,len,width,turn){
  const a=tau*turn,positions=[];
  const edge=[[1,.17],[.65,-.72],[-.26,-.95],[-.79,-.59],[-.96,.43],[.26,.87]];
  const top=[],bottom=[];
  for(const [s,t] of edge){
    const u=s*(.026+.046*len),v=t*(.019+.029*width);
    const px=x+u*cos(a)+v*sin(a),pz=z-u*sin(a)+v*cos(a);
    const y=ground(px,pz)+.011*s*s;
    bottom.push([px,y,pz]);
    top.push([px,y+.006,pz]);
  }
  const y=ground(x,z);
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length;
    positions.push(x,y+.006,z,...top[i],...top[j], x,y,z,...bottom[j],...bottom[i]);
    positions.push(...top[i],...bottom[i],...top[j], ...bottom[i],...bottom[j],...top[j]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  return g;
}

const lathe=profile=>new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24);
const ring=(r,h,t)=>new T.TorusGeometry(r,t,5,28).rotateX(PI/2).translate(0,h,0);

export function floristBasket(kind){
  const vessel=lathe([[.001,0],[.156,0],[.164,.012],[.221,.216],[.216,.23],
    [.204,.221],[.152,.027],[.001,.025]]);
  const ribs=[vessel,ring(.16,.014,.007),ring(.215,.222,.009)];
  for(let i=1;i<=8;i++)ribs.push(ring(.162+.0067*i,.012+.0235*i,.0037));
  const basket=mergeGeometries(ribs,false);
  const crop=basketFill(kind);
  // Keep the supporting layer inside the basket and fruit just above the lip.
  crop.scale(.804,.804,.804).translate(0,-.199,0);
  return {basket,crop};
}

export function tiedSack(){
  const sack=lathe([[.001,0],[.176,0],[.23,.04],[.276,.12],[.29,.22],
    [.272,.309],[.224,.387],[.14,.46],[.069,.504],[.061,.528],
    [.113,.599],[.102,.603],[.049,.524],[.001,.50]]);
  const p=sack.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
    const pleat=sin(a*7+.82*sin(y*15))+.47*cos(a*11+7*y);
    const pinch=Math.min(1,Math.abs(y-.519)*36);
    const fold=1+pinch*pleat*(.025+.142*y*y);
    p.setXYZ(i,x*fold-.13*y*y,y+(y>.57 ? .016*pleat : 0),z*fold);
  }
  sack.computeVertexNormals();
  const tie=mergeGeometries([ring(.069,.510,.006),ring(.065,.521,.005)]).translate(-.035,0,0);
  return mergeGeometries([sack,tie]).toNonIndexed();
}
