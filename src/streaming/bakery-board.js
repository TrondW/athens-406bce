// Local metres on the kneading plank. Keep utensils inside its front edge,
// with the hopper scoop upright between loaves, away from the fruit.
import {CatmullRomCurve3,LatheGeometry,TorusGeometry,TubeGeometry,Vector2,Vector3,SphereGeometry,MathUtils} from 'three/webgpu';
const turn=profile=>new LatheGeometry(profile.map(p=>new Vector2(...p)),20);
export const board={x:1.92,y:.84*.88+.028,z:.65,w:.58,d:1.34,yaw:.06};

// The scanned chopping board has a shallow groove around a 39 mm
// working surface. The handle of the small utensil is its local origin.
export function cuttingBoard(x,y,z,ry,fruit){
  const c=Math.cos(ry),s=Math.sin(ry);
  const at=(u,v,rise)=>({x:x+c*u+s*v,y:y+rise,z:z-s*u+c*v});
  const result=[
    ['wooden_cutting_board',{x,y,z,ry}],
    ['fish_knife',{...at(-.128,fruit?.064:-.054,fruit?.0478:.0484),rx:Math.PI/2,rz:-Math.PI/2-ry,scale:.84}],
  ];
  if(fruit)result.push(
    ['food_pomegranate_01',{...at(-.126,-.036,.0386),ry:.4,scale:1.05}],
    ['food_apple_01',{...at(.076,-.046,.0408),ry:1.1,scale:1.05}],
  );
  else result.push(['wooden_spoon',{...at(.006,.043,.0392),ry:Math.PI/2+ry,scale:.95}]);
  return result;
}

// Fit the dough to the interior of wooden_bowl_01, leaving the rough
// rim exposed. The smooth crown has yet to be portioned and scored.
export function kneadingBowl(){
  const {x,y,z}=board;
  const bowl={x:x-.024,y,z:z-.53,ry:.25,scale:.55};
  const dough=turn([[0,.0187],[.014,.0198],[.039,.0238],[.06,.028],
    [.079,.034],[.089,.041],[.098,.05],[.106,.065],[.107,.082],
    [.1,.099],[.089,.112],[.071,.123],[.046,.132],[.018,.137],[0,.138]]);
  const p=dough.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const rise=Math.max(0,(y-.075)/.063);
    const lift=.004*Math.sin(38*x+6*z)+.002*Math.cos(70*z);
    p.setXYZ(i,x-.008*rise,y+rise*lift,z+.003*rise);
  }
  dough.computeVertexNormals();
  return {bowl,dough:dough.translate(bowl.x,bowl.y+.00025,bowl.z)};
}

// Match the flared, rounded corners of the woven reed tray. A folded
// linen lining runs continuously from beneath the loaves up to the rim.
export const linerHeight=.042;
export function basketLining(){
  const profile=[[0,.034],[.218,.034],[.241,.038],[.246,.054],
    [.256,.104],[.265,.152],[.269,.17],[.264,.175],[.259,.174],
    [.255,.154],[.247,.105],[.234,.052],[.219,linerHeight],[0,linerHeight]];
  const g=new LatheGeometry(profile.map(p=>new Vector2(...p)),64);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const a=2*Math.PI*uv.getX(i),c=Math.cos(a),s=Math.sin(a),y=p.getY(i);
    const roll=Math.max(0,(y-.05)/.125);
    const fold=1+roll*(.011*Math.sin(13*a)+.018*Math.cos(9*a));
    const k=fold/(c**6+s**6)**(1/6);
    p.setXYZ(i,p.getX(i)*k,y+roll*.009*Math.sin(7*a),p.getZ(i)*k*.75);
  }
  g.computeVertexNormals();
  return g;
}

// Hand-shaped loaves for the indoor bakery and the street oven.
export function buildRusticBreadGeo(x, y, z, rx, ryH, rz, rotY = 0, flat = false, close = false) {
  // The six loaves under the visitor's hands need several samples across
  // each split. Keep the distant shelf and basket meshes compact.
  const g = new SphereGeometry(1, close ? 40 : 14, close ? 24 : 10);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    if (py < 0) py *= 0.16;
    const bump = 1.0 + 0.06 * Math.sin(px * 4.1 + pz * 3.3 + rotY) + 0.035 * Math.cos(pz * 6.2);
    // Physical 3D diagonal baker's lamé expansion score grooves on upper dome (catches grazing hearth light!)
    let slashDip = 0.0;
    let earLift = 0.0;
    if (py > 0.30) {
      const topMask = MathUtils.smoothstep(py, 0.32, 0.72);
      const d1 = (px * 0.78 + pz * 0.62);
      const d2 = (px * 0.78 + pz * 0.62 - 0.38);
      const d3 = (px * 0.78 + pz * 0.62 + 0.38);
      const groove = (d) => Math.exp(-(d * d) / 0.011);
      const ear = (d) => Math.exp(-((d - 0.11) * (d - 0.11)) / 0.014);
      if (flat) {
        // Cross-scored Attic `maza` flatbread
        slashDip = topMask * 0.11 * Math.max(groove(px * 1.15), groove(pz * 1.15));
      } else {
        slashDip = topMask * 0.13 * Math.max(groove(d1), groove(d2) * 0.78, groove(d3) * 0.78);
        earLift = topMask * 0.09 * Math.max(ear(d1), ear(d2) * 0.65);
      }
    }
    const finalY = (py + 0.16) * ryH * (1.0 + earLift - slashDip);
    pos.setXYZ(i, px * rx * bump, finalY, pz * rz * bump);
    // Clean top-down planar UVs so golden crust, floury crown & diagonal slash scoring map squarely onto the top dome!
    uv.setXY(i, MathUtils.clamp(0.5 + px * 0.46, 0.02, 0.98), MathUtils.clamp(0.5 + pz * 0.46, 0.02, 0.98));
  }
  g.computeVertexNormals();
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g.toNonIndexed();
}

export function grainSack(open){
  const neck=open?[[.302,.422],[.267,.514],[.244,.565],[.267,.56],
    [.274,.572],[.269,.601],[.251,.616],[.226,.61],[.217,.591],
    [.225,.553],[.249,.505],[.238,.486],[0,.485]]:
    [[.298,.426],[.267,.516],[.23,.556],[.21,.564],[.216,.579],
    [.189,.595],[.109,.644],[.091,.661],[.091,.687],[.106,.715],
    [.143,.75],[.154,.774],[.141,.791],[.115,.787],[.097,.757],
    [.064,.728],[0,.719]];
  const profile=[[0,.006],[.166,0],[.247,0],[.28,.009],[.304,.044],
    [.323,.135],[.318,.192],[.305,.211],[.314,.237],[.31,.311],...neck];
  const cloth=new LatheGeometry(profile.map(p=>new Vector2(...p)),48);
  const {position:p,uv}=cloth.attributes;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=uv.getX(i)*Math.PI*2;
    const gather=Math.max(0,Math.min(1,(y-.54)/.10));
    const loose=open?gather:Math.min(1,Math.max(0,(y-.696)/.062));
    const crimp=Math.sin(11*a+.6*y)+.55*Math.cos(7*a-.8*y);
    const bulge=.026*Math.sin(3*a+y*4)+.009*Math.cos(13*a-8*y);
    const wave=.014*Math.sin(3*a)+.008*Math.cos(6*a-.3*y);
    const factor=1+bulge*(1-gather)+crimp*(open?.015*loose:.023*gather+.108*loose);
    const sag=Math.min(1,y*5)*(.23*(1-gather)+.86*loose);
    p.setXYZ(i,x*factor,y+wave*sag,z*factor);
  }
  cloth.computeVertexNormals();
  const rope=[];
  if(open){
    const flour=turn([[0,.486],[.221,.49],[.235,.518],[.229,.549],
      [.2,.555],[.159,.572],[.113,.584],[.063,.59],[0,.589]]);
    const p=flour.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)>.549){
      const x=p.getX(i),z=p.getZ(i);
      const scoop=.018*Math.exp(-((x+.061)**2+(z-.091)**2)*290);
      p.setY(i,p.getY(i)+.003*Math.sin(27*x-12*z)-scoop);
    }
    flour.computeVertexNormals();
    return {cloth,rope,flour};
  }
  for(const y of [.665,.681])rope.push(new TorusGeometry(.097,.008,6,30)
    .rotateX(Math.PI/2).translate(0,y,0));
  const lead=points=>new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),12,.008,6);
  rope.push(lead([[-.028,.666,.091],[.014,.688,.109],[.02,.666,.119],
    [.072,.607,.19],[.115,.526,.252],[.126,.461,.27]]),
    lead([[.023,.681,.092],[-.023,.664,.111],[-.017,.684,.121],
      [-.053,.613,.189],[-.073,.561,.24]]));
  return {cloth,rope};
}

export function bakeryBoard(){
  const {x,y,z}=board;
  const pin=turn([[0,-.18],[.009,-.18],[.011,-.172],[.011,-.14],[.017,-.135],
    [.023,-.13],[.024,-.125],[.024,.125],[.023,.13],[.017,.135],[.011,.14],[.011,.172],[.009,.18],[0,.18]])
    .scale(1,.856,1).rotateZ(Math.PI/2).rotateY(.015).translate(x-.065,y+.024,z+.54);
  // Turn the cup from a closed section, leaving a shallow recess. The
  // short handle enters the shoulder without extending through the bowl.
  const cup=turn([[0,0],[.032,0],[.039,.003],[.052,.016],[.057,.034],[.056,.037],
    [.05,.037],[.046,.024],[.037,.014],[.029,.01],[0,.01]])
    .translate(x+.115,y,z+.003);
  const handle=turn([[0,-.05],[.008,-.05],[.01,-.034],[.009,.029],[.013,.045],[.01,.05],[0,.05]])
    .rotateZ(-Math.PI/2+.07).rotateY(-.25).translate(x+.21,y+.025,z+.028);
  const flour=new SphereGeometry(.046,18,10).scale(1,.42,1).translate(x+.115,y+.029,z+.003);
  return {timber:[pin,cup,handle],flour};
}
