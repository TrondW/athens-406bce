// The two fictional households share an architectural type. Keep the
// furnishings anchored to the rear wall as the depth of each court varies.
import {CatmullRomCurve3, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3} from 'three';

export function andronPlan(id){
  if(id==='choragos-house-south')return {
    rehearsal:true, wall:'choragos', tableX:-.53, lampX:-2.08, lampDepth:1.62, couchX:-.41,
    hangings:[[-1.11,.77,1.96],[1.11,.77,1.96]],
  };
  return {
    rehearsal:false, wall:'andron_courtyard', tableX:-.06, lampX:1.81, lampDepth:2.13, couchX:.04,
    hangings:[[.06,1.52,1.92]],
  };
}

// A wooden lyre between paired hangings. Modelled on the silhouette of
// the festival relief. Measurements are local to the house, with the back
// plaster at wallZ. The instrument hangs by its yoke from two bronze pegs.
export function wallLyre(wallZ){
  const wood=[],bronze=[],strings=[];
  const point=(x,y,d)=>new Vector3(x,y,wallZ+d);
  const shell=(rx,ry,rz,x,y,z)=>new SphereGeometry(1,22,14).scale(rx,ry,rz).translate(x,y,z);
  wood.push(shell(.317,.192,.097,0,2.084,wallZ+.114));
  bronze.push(shell(.277,.146,.026,0,2.086,wallZ+.19));
  for(const side of [-1,1]){
    const path=new CatmullRomCurve3([
      point(side*.213,2.065,.115),point(side*.332,2.254,.116),
      point(side*.329,2.54,.12),point(side*.274,2.786,.129),point(side*.33,3.049,.145),
    ]);
    wood.push(new TubeGeometry(path,22,.035,10));
    bronze.push(shell(.041,.056,.041,side*.33,3.049,wallZ+.145));
    bronze.push(new CylinderGeometry(.014,.014,.166,10).rotateX(Math.PI/2)
      .translate(side*.168,2.888,wallZ+.08));
  }
  wood.push(new CylinderGeometry(.026,.026,.787,14).rotateZ(Math.PI/2)
    .translate(0,2.925,wallZ+.14));
  wood.push(new CylinderGeometry(.019,.019,.351,12).rotateZ(Math.PI/2)
    .translate(0,2.089,wallZ+.213));
  for(let i=-3;i<=3;i++){
    const a=point(i*.036,2.089,.232),b=point(i*.064,2.925,.183);
    const axis=b.clone().sub(a);
    const string=new CylinderGeometry(.0026,.0026,axis.length(),5);
    const slope=Math.hypot(axis.x,axis.y);
    string.rotateX(Math.atan2(axis.z,slope)).rotateZ(-Math.atan2(axis.x,axis.y));
    strings.push(string.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2));
    bronze.push(new CylinderGeometry(.012,.012,.089,7).rotateX(Math.PI/2)
      .translate(b.x,b.y,wallZ+.145));
  }
  return {wood,bronze,strings};
}
