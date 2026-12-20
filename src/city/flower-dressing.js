// Dressing for the northwest florist. All samples come from the existing
// seeded distributions. Small fragments follow the visible road surface.
import * as T from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {merchantRoof} from './market-frames.js';
import {basketFill,produceBasket} from './market-wares.js';
import {finishTurned} from './threshold-crafts.js';

const {sin,cos,PI}=Math;
const tau=2*PI;

export function floristShade(){
  return merchantRoof('florist');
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

// Keep the step heights shared by both florist displays. Each group of
// three cedar planks sits across the same three transverse bearers.
export function floristShelves(){
  const parts=[];
  function plank(x,y,z,w,h,d){
    parts.push(new RoundedBoxGeometry(w,h,d,1,.006).translate(x,y,z));
  }
  for(const [y,z,d] of [[.55,.72,.76],[.91,.10,.70],[1.23,-.50,.64]]){
    for(const j of [-1,0,1])plank(0,y-.039,z+j*d/3,3.5,.078,d/3-.003);
    for(const x of [-1.55,0,1.55]){
      plank(x,y-.115,z,.102,.074,d-.055);
      plank(x,(y-.5)/2,z,.105,y+.196,.105);
    }
  }
  for(const x of [-1.55,0,1.55])plank(x,.234,.11,.076,.079,1.32);
  for(const z of [-.50,.72])plank(0,.31,z,3.2,.074,.069);
  return mergeGeometries(parts);
}

// Mark slip on the wheel profile before placing pots at different heights.
// The old world-height band missed all but the foot of the lowest vase.
export function flowerContainer(kind){
  if(kind==='basket'){
    const body=produceBasket().scale(.712,.46,.712);
    const bed=new T.CircleGeometry(.199,24).rotateX(-PI/2).translate(0,.232,0);
    bed.setAttribute('color',new T.BufferAttribute(new Float32Array(bed.attributes.position.count*3).fill(.24),3));
    return mergeGeometries([body,bed]);
  }
  const painted=kind==='painted';
  const profile=painted?[
    [0,.009],[.061,.008],[.073,0],[.092,0],[.096,.012],[.092,.018],[.077,.024],
    [.076,.033],[.099,.065],[.124,.113],[.131,.128],[.133,.132],[.136,.139],
    [.138,.144],[.141,.151],[.143,.155],[.153,.18],[.17,.239],[.177,.302],
    [.172,.353],[.166,.372],[.164,.376],[.16,.384],[.158,.387],[.155,.392],
    [.152,.396],[.136,.412],[.101,.434],[.086,.449],[.078,.472],[.078,.53],
    [.086,.548],[.105,.552],[.11,.562],[.108,.575],[.103,.58],[.087,.58],
    [.082,.569],[.075,.552],[0,.552],
  ]:[
    [0,.007],[.084,.007],[.099,0],[.119,0],[.123,.008],[.121,.019],[.11,.025],
    [.121,.036],[.158,.056],[.191,.082],[.214,.113],[.228,.15],[.23,.179],
    [.236,.195],[.236,.21],[.231,.217],[.221,.22],[.213,.215],[.209,.207],[.207,.19],[0,.19],
  ];
  const body=lathe(profile),c=[],slip=new T.Color(.06,.09,.17);
  const dark=painted ? new Set([3,4,5,6,7,11,12,14,15,21,22,24,25,27,28,29,30,32,33,34,35,36,37])
    :new Set([13,14]);
  for(let i=0;i<body.attributes.position.count;i++){
    const j=i%profile.length;
    if(j>=profile.length-2)c.push(.095,.16,.21);
    else if(dark.has(j))c.push(slip.r,slip.g,slip.b);
    else {
      const sheen=.78+.2*sin(profile[j][1]*7)+.044*cos(i/profile.length*PI/2);
      c.push(sheen,sheen,sheen);
    }
  }
  body.setAttribute('color',new T.Float32BufferAttribute(c,3));
  if(!painted)return body;
  const pieces=[body];
  for(const sign of [-1,1]){
    const path=[[.076,.528],[.12,.533],[.157,.517],[.179,.47],[.177,.42],[.153,.392]];
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x*sign,y,0)));
    const ear=new T.TubeGeometry(curve,14,.013,8);
    const color=[];
    for(let i=0;i<ear.attributes.position.count;i++)color.push(slip.r,slip.g,slip.b);
    ear.setAttribute('color',new T.Float32BufferAttribute(color,3));
    pieces.push(ear);
  }
  return mergeGeometries(pieces);
}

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

// Lay a tapered basket on its side. The wider mouth must rise above the
// foot by the difference in their radii, plus the fall of the street.
// A positive distance always runs from the base out through the mouth.
export function floorBasket({x,z,ry,figs,tipped},ground,rnd){
  const basket=produceBasket().scale(.81,.57,.81);
  const dirX=cos(ry),dirZ=-sin(ry);
  if(!tipped){
    const crop=basketFill(figs?'fig':'olive',{compact:true}).scale(.81,.81,.81).translate(0,-.123,0);
    const y=ground(x,z);
    for(const g of [basket,crop])g.rotateY(ry).translate(x,y,z);
    const p=basket.attributes.position;
    for(let i=0;i<p.count;i++){
      const h=p.getY(i)-y;
      if(h>.096)continue;
      const bed=ground(p.getX(i),p.getZ(i));
      p.setY(i,p.getY(i)+(bed-y-.001)*(1-h/.096));
    }
    basket.computeVertexNormals();
    return {basket,crop};
  }
  const along=d=>ground(x+d*dirX,z+d*dirZ);
  const run=Math.hypot(.81*(.33-.196),.57*(.511-.007));
  const rise=Math.atan2(.81*(.33-.200),.57*(.511-.007));
  const slope=Math.atan2(along(run+.06)-along(.06),run);
  basket.rotateZ(rise+slope-PI/2).rotateY(ry);
  const p=basket.attributes.position;
  let y=-Infinity;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)>-.07)continue;
    y=Math.max(y,ground(x+p.getX(i),z+p.getZ(i))-p.getY(i));
  }
  basket.translate(x,y-.001,z);
  const fruit=[];
  for(let k=0;k<9;k++){
    const d=.44+.132*Math.floor(k/3)+.039*rnd();
    const spread=(k%3-1)*(.098+.03*Math.floor(k/3))+.024*(rnd()-.5);
    const u=x+dirX*d-dirZ*spread,v=z+dirZ*d+dirX*spread;
    const r=(figs?.029:.015)*(.83+.25*rnd());
    const piece=new T.SphereGeometry(1,9,6),p=piece.attributes.position,tints=[];
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),h=p.getY(i),b=p.getZ(i),taper=figs?1-.26*a:1;
      p.setXYZ(i,a*r*(figs?1.22:1.34),h*r*taper,b*r*taper);
      const tint=.75+.19*h+.18*sin(k*1.7);
      tints.push(tint,tint*.96,tint*.91);
    }
    piece.computeVertexNormals();
    piece.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    piece.rotateY(ry+2.4*k);
    piece.computeBoundingBox();
    fruit.push(piece.translate(u,ground(u,v)-piece.boundingBox.min.y-.001,v));
  }
  return {basket,crop:mergeGeometries(fruit)};
}

export function tiedSack(indexed=false){
  const sack=lathe([[.001,0],[.176,0],[.23,.04],[.276,.12],[.29,.22],
    [.272,.309],[.224,.387],[.14,.46],[.069,.504],[.061,.528],
    [.113,.599],[.102,.603],[.049,.524],[.001,.50]]);
  const {position:p,uv}=sack.attributes,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
    const pleat=sin(a*7+.82*sin(y*15))+.47*cos(a*11+7*y);
    const pinch=Math.min(1,Math.abs(y-.519)*36);
    const fold=1+pinch*pleat*(.025+.142*y*y);
    p.setXYZ(i,x*fold-.13*y*y,y+(y>.57 ? .016*pleat : 0),z*fold);
    // Dust at the foot and the shaded return inside the gathered mouth
    // follow the original cloth when the filled bag leans against a post.
    const dirt=1-T.MathUtils.smoothstep(y,.008,.163+.033*sin(3*a));
    const lining=uv.getY(i)>.9 ? .28 : 1;
    const fibre=.99+.12*pinch*pleat+.043*sin(3*a+13*y)-.29*(1-pinch);
    const shade=lining*fibre*(1-.29*dirt);
    colors.push(shade,shade*(1-.078*dirt),shade*(.986-.114*dirt));
  }
  finishTurned(sack,sack.parameters.points);
  const tie=mergeGeometries([ring(.069,.510,.006),ring(.065,.521,.005)]).translate(-.035,0,0);
  const g=mergeGeometries([sack,tie]);
  for(let i=0;i<tie.attributes.position.count;i++){
    const twist=.55+.12*cos(tau*11*tie.attributes.uv.getX(i)+tau*tie.attributes.uv.getY(i));
    colors.push(twist,twist*.74,twist*.52);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return indexed?g:g.toNonIndexed();
}
