import {Box3,Vector3} from 'three';

// The theatre spans a long arc. Its single bounding sphere can reach past
// the edge of the summit even with the whole audience behind the hillside.
export function audienceSightline(seats,terrain){
  const sectors=new Map();
  for(const {x,y,z,isTheatre} of seats){
    if(!isTheatre)continue;
    const key=Math.floor(x/9)+','+Math.floor(z/9);
    if(!sectors.has(key))sectors.set(key,new Box3());
    const box=sectors.get(key);
    box.expandByPoint(new Vector3(x-1.1,y-.6,z-1.1));
    box.expandByPoint(new Vector3(x+1.1,y+2.35,z+1.1));
  }
  const bounds=[...sectors.values()];
  function blocked(x,y,z,{min,max}){
    // Check an entire cross section, including the two upper corners
    // and both edges. A single gap keeps that section inconclusive.
    outer:for(const t of [.23,.43,.62]){
      const roof=y+(max.y-y)*t+1.0;
      for(let u=0;u<3;u++)for(let v=0;v<3;v++){
        const px=x+(min.x-x+(max.x-min.x)*u*.5)*t;
        const pz=z+(min.z-z+(max.z-min.z)*v*.5)*t;
        if(!(terrain(px,pz)>roof))continue outer;
      }
      return true;
    }
    return false;
  }
  return (x,y,z,frustum)=>{
    if(!bounds.length||!frustum||y<138||y-terrain(x,z)>12)return true;
    for(const box of bounds)if(frustum.intersectsBox(box)&&!blocked(x,y,z,box))return true;
    return false;
  };
}
