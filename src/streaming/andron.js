// The two fictional households share an architectural type. Keep the
// furnishings anchored to the rear wall as the depth of each court varies.
import {BufferGeometry,Float32BufferAttribute,Quaternion,CatmullRomCurve3, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3} from 'three';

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

// A folded mantle at the foot of the sponsor's couch. The first rows
// follow the stuffed mattress. The cloth turns out over the timber rail
// before the free folds open and gravity pulls the fringe down.
export function rehearsalMantle(){
  const rows=[];
  for(let j=0;j<=12;j++)rows.push([-.31+.05*j,null,0]);
  rows.push([.343,.844,.12],[.389,.831,.2],[.424,.802,.36],
    [.452,.764,.51],[.465,.716,.65],[.47,.666,.78],[.472,.62,.88],
    [.475,.564,1],[.476,.514,1],[.476,.453,1],[.475,.402,1],
    [.475,.388,1],[.475,.372,1],[.475,.334,1],[.475,.318,1],[.475,.304,1]);
  const across=42, points=[],uv=[],triangles=[[],[],[]];
  for(const [r,[z,y,fall]] of rows.entries()){
    for(let j=0;j<=across;j++){
      const u=j/across,phase=6.2831853*u;
      const pleat=.011*Math.sin(phase*3+.5*z)+.006*Math.sin(phase*5-1.8*z);
      const x=.127+.654*u+.043*z+.012*Math.cos(phase*2)*fall;
      const crown=.852-.0182*((x-.04)/.85)**2-.0234*(z/.36)**2
        +.007*Math.sin((x-.04)*5.2/.85+z*2.1/.36);
      const lift=.003+.014*Math.abs(Math.sin(phase*2.5+z*3))**5;
      const drop=.04*(u-.5)+.017*Math.sin(phase*1.5+.9)+.47*pleat;
      points.push(x,y===null?crown+lift:y+lift*(1-fall)+drop*fall,z+pleat*fall);
      uv.push(u,1-r/(rows.length-1));
      if(!j||!r)continue;
      const i=r*(across+1)+j,a=i-across-2;
      const edge=Math.min(j,across+1-j),hem=rows.length-r;
      const stripe=edge===2||hem===2||hem===4?1:hem===3?2:0;
      triangles[stripe].push(a,i-1,i,a,i,a+1);
    }
  }
  const result=triangles.map(indices=>{
    const geo=new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    return geo;
  });
  // Compute normals across all stripes before splitting by yarn colour.
  const surface=result[0].clone();
  surface.setIndex(triangles.flat());
  surface.computeVertexNormals();
  for(const g of result)g.setAttribute('normal',surface.getAttribute('normal'));
  const fringe=[];
  for(let j=1;j<across;j+=2){
    const tip=new Vector3().fromArray(points,3*((rows.length-1)*(across+1)+j));
    const down=tip.clone().add(new Vector3(.009*Math.sin(j),-.059-.009*Math.cos(2*j),.003));
    const axis=down.clone().sub(tip);
    const thread=new CylinderGeometry(.003,.006,axis.length(),5);
    thread.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()));
    const centre=tip.lerp(down,.5);
    fringe.push(thread.translate(centre.x,centre.y,centre.z));
  }
  return {blue:result[0],saffron:result[1],red:result[2],fringe};
}
