import {BoxGeometry,CatmullRomCurve3,CylinderGeometry,LatheGeometry,TorusGeometry,
  TubeGeometry,Vector2,Vector3} from 'three';

// The building and the streamed room use the same truss centres. These
// measurements start at the shell, before the room lining is inset.
export function tieBeams(spec){
  const tavern=spec.archetype==='tavern',pottery=spec.archetype==='pottery_workshop';
  const y=spec.h-(tavern?.22:pottery?.12:.10);
  const height=tavern||pottery?.22:.20,depth=tavern?.20:.18,width=spec.w-.42*1.9;
  const beams=[];
  for(let z=-spec.d/2+1.45;z<=spec.d/2-1.45;z+=tavern?1.75:1.95)
    beams.push({y,z,height,depth,width});
  return beams;
}

// Both diagonal ends are cut from their actual bearings. In particular
// the taller tavern posts have to reach down to the lowered tie.
export function trussFrame(spec,beam,ridgeBottom){
  const {y,z,height,depth,width}=beam;
  const timber=(w,h,d,x,v)=>new BoxGeometry(w,h,d).translate(x,v,z);
  const tie=timber(width,height,depth,0,y),braces=[];
  const up=(a,b,w,x)=>braces.push(timber(w,b-a,w,x,(a+b)/2));
  const brace=(x0,y0,x1,y1,h,d)=>braces.push(new BoxGeometry(Math.hypot(x1-x0,y1-y0),h,d)
    .rotateZ(Math.atan2(y1-y0,x1-x0)).translate((x0+x1)/2,(y0+y1)/2,z));
  const top=y+height/2;
  if(spec.archetype==='pottery_workshop'){
    braces.push(timber(width*.58,.14,.14,0,spec.h+.62));
    for(const sign of [-1,1]){
      up(top-.014,spec.h+.58,.14,sign*1.65);
      brace(sign*(width/2-.018),top-.03,sign*.023,ridgeBottom+.008,.142,.124);
    }
  }else{
    const tavern=spec.archetype==='tavern';
    up(top-.022,ridgeBottom+.02,tavern?.14:.16,0);
    for(const s of [-1,1]){
      if(tavern)brace(s*width/2,spec.h-.814,s*(width/2-.725),y-.06,.13,.14);
      else brace(s*1.44,top-.022,s*.042,spec.h+.81,.11,.11);
    }
  }
  return {tie,braces};
}

const cargo={
  pottery_workshop:[
    ['basket',1,-2.25,.42],['herbs',1,.35,.44],['dipper',0,-.95,.42],['herbs',0,1.45,.46],
  ],
  bakery:[
    ['onions',1,-2.05,.4],['basket',1,.95,.42],['herbs',1,2.45,.44],['herbs',0,-1.93,.44],
  ],
  tavern:[
    ['herbs',1,-1.95,.34],['onions',1,-1.28,.38],['vine',1,1.55,.34],['onions',1,-.28,.36],
    ['basket',1,2.85,.4],['herbs',0,-2.55,.42],['dipper',0,.75,.4],['herbs',2,-.85,.42],
  ],
};
export function rafterLoads(spec){
  const beams=tieBeams(spec);
  return (cargo[spec.archetype]??[]).map(([kind,i,x,drop])=>({kind,beam:beams[i],x,drop}));
}

const rope=(pts,r,n=16)=>new TubeGeometry(new CatmullRomCurve3(pts.map(p=>new Vector3(...p))),n,r,5);
const ring=(r,w,y)=>new TorusGeometry(r,w,5,24).rotateX(Math.PI/2).translate(0,y,0);

// Lay the rope along the four faces, around the corners and into a knot
// beneath the tie. A circular loop would pass through a square beam.
export function suspension({beam,drop,x}){
  const a=beam.height/2+.009,b=beam.depth/2+.009;
  const knot=-a-.039,points=[[0,knot,0]];
  for(const s of [1,-1]){
    const side=[[0,-a-.01,s*.056],[0,-a,s*(b-.01)],[0,-a+.01,s*b],[0,0,s*b],
      [0,a-.01,s*b],[0,a,s*(b-.01)],[0,a,s*.032]];
    points.push(...(s>0?side:side.reverse()));
  }
  points.push([0,knot,0]);
  const band=rope(points,.009,48);
  const cord=new CylinderGeometry(.009,.0095,knot+drop,7).translate(0,(knot-drop)/2,0);
  return [band,cord,ring(.012,.007,knot),ring(.011,.006,knot-.012)]
    .map(g=>g.translate(x,beam.y,beam.z));
}

// The normalized onion scan has a narrow stem slightly off centre.
// Aim each stem at the central braid and bind the neck independently.
export function onionBraid(phase){
  const onions=[],cords=[];
  for(let i=0;i<3;i++){
    const path=[];
    for(let j=0;j<=24;j++){
      const a=phase+j*.71+i*2.0944;
      path.push([.008*Math.cos(a),-.016*j,.008*Math.sin(a)]);
    }
    cords.push(rope(path,.008,32));
  }
  for(let i=0;i<5;i++){
    const a=phase+i*2.4,c=Math.cos(a),s=Math.sin(a),scale=1+.102*Math.sin(3*i+phase);
    const y=-.177-.067*i;
    const x=.058*c,z=.058*s,ry=Math.atan2(-.0194,.01)+Math.PI-a;
    onions.push({x,y,z,ry,scale});
    const h=y+.093*scale;
    const u=x+scale*(.01*Math.cos(ry)-.0194*Math.sin(ry));
    const v=z+scale*(-.01*Math.sin(ry)-.0194*Math.cos(ry));
    cords.push(rope([[0,h+.046,0],[u*.76,h+.026,v*.76],[u,h,v]],.006,6));
  }
  return {onions,cords};
}

export function hangingBasket(){
  const body=new LatheGeometry([[0,-.52],[.126,-.52],[.166,-.489],[.197,-.436],[.214,-.336],
    [.219,-.26],[.203,-.26],[.196,-.346],[.174,-.437],[.127,-.503],[0,-.503]]
    .map(p=>new Vector2(...p)),24);
  const hoops=[ring(.214,.013,-.26),ring(.211,.007,-.279),ring(.129,.009,-.514)];
  const cords=[];
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3+.4,x=Math.cos(a),z=Math.sin(a);
    cords.push(rope([[0,0,0],[x*.111,-.13,z*.111],[x*.214,-.251,z*.214]],.009,9));
  }
  return {body,hoops,cords};
}
