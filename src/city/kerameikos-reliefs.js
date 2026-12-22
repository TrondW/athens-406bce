// A seated figure and a standing relative clasping hands. These are
// interpretive dexiosis groups, fitted to two sizes of marble field.
// Coordinates in millimetres from the centre of the lower ledge.
import * as T from 'three/webgpu';
import {filterStaticInstances} from '../world/tree-batches.js';

export function graveRelief(beard=false){
  const position=[],uv=[],indices=[];
  function endCap(start,n,flip){
    // Close both ends with a fan in the vertical section plane.
    for(let j=1;j<n;j++){
      if(flip)indices.push(start,start+j+1,start+j);
      else indices.push(start,start+j,start+j+1);
    }
  }
  const vertex=(x,y,z)=>{
    uv.push(x*.001,y*.001);
    return position.push(x*.001,y*.001,z*.001)/3-1;
  };
  // Each horizontal section records height, centre, half breadth and
  // projecting depth. Key the edges into the back. A changing number and
  // phase of pleats lets the cloth turn over the knee or bunch at a belt.
  function surface(rows,fold=0,n=12){
    let prev;
    for(const [y,x,r,z,phase=0] of rows){
      let start=position.length/3;
      for(let j=0;j<=n;j++){
        const a=Math.PI*(j/n-.5),b=Math.cos(a);
        const pleat=Math.cos(12*a+phase)+.32*Math.sin(22*a-phase);
        vertex(x+r*Math.sin(a),y,b*(z+7+fold*pleat)-7);
        if(j&&prev!=null)indices.push(prev+j-1,prev+j,start+j,start+j,start+j-1,prev+j-1);
      }
      if(prev==null)endCap(start,n,true);
      prev=start;
    }
    endCap(prev,n,false);
  }
  // Swept ridges for the mantle border, carved locks and limbs. Heights
  // are absolute to keep the clasp in front of the two cuffs.
  function ridge(points,n=7){
    let prev;
    for(let i=0;i<points.length;i++){
      const [x,y,z,r]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
      const u=(b[1]-a[1])/len,v=-(b[0]-a[0])/len;
      const start=position.length/3;
      for(let j=0;j<=n;j++){
        const angle=(j/n-.5)*Math.PI,w=r*Math.sin(angle);
        vertex(x+u*w,y+v*w,(z+6)*Math.cos(angle)-6);
        if(j&&prev!=null)indices.push(prev+j-1,prev+j,start+j,start+j,start+j-1,prev+j-1);
      }
      if(prev==null)endCap(start,n,true);
      prev=start;
    }
    endCap(prev,n,false);
  }
  function head(x,y,sign,male){
    const u=d=>x+d*sign;
    surface([[y-165,u(-13),55,52],[y-119,u(-16),42,59],[y-47,u(-16),35,58]]);
    surface([
      [y-92,u(31),11,37],[y-85,u(20),34,56],[y-65,u(9),47,73],
      [y-42,u(1),59,83],[y-11,u(-2),65,85],[y+17,u(-5),66,80],
      [y+43,u(-7),61,68],[y+60,u(-9),45,49],[y+70,u(-10),14,26],
    ]);
    const lock=p=>ridge(p.map(([a,b,d,r])=>[u(a),y+b,d,r*0.72]));
    lock([[47,26,55,7],[53,2,64,10],[59,-16,63,9],[64,-32,57,10],[59,-38,41,7]]);
    lock([[12,2,81,2],[26,4,87,4.5],[42,1,79,4.5],[54,-3,66,3]]);
    lock([[18,-13,82,1],[33,-14,81,3],[44,-16,77,3],[46,-11,71,2]]);
    lock([[30,-55,74,2],[43,-53,72,3.5],[56,-50,59,4],[59,-53,38,2]]);
    if(male){
      lock([[-30,-4,68,10],[-19,-49,74,18],[10,-80,74,22],[29,-94,70,22],[43,-115,52,12],[50,-121,27,5]]);
      for(let i=0;i<3;i++)lock([[-35+i*19,-38,79,5.5],[-16+i*18,-66,81,7.5],[8+i*12,-87,70,6],[34+i*7,-108,58,2.5]]);
    }else lock([[-50,27,55,13],[-77,-1,59,18],[-79,-28,72,18],[-60,-41,60,7]]);
    lock([[55,15,49,8],[29,50,67,15],[-9,63,73,19],[-44,54,75,20],[-63,18,74,17],[-59,-34,69,17],[-48,-59,56,9]]);
    for(let i=0;i<6;i++){
      const t=i/5;
      lock([[43-96*t,37+27*Math.sin(t*3),68,4],[29-96*t,27,79,9],[7-68*t,-3-22*t,76,4]]);
    }
  }
  // Splayed chair legs, rail, sandalled feet and falling cloth.
  ridge([[-335,5,38,12],[-309,133,42,16],[-300,350,44,14],[-333,700,37,10]]);
  ridge([[-153,5,44,14],[-168,173,48,14],[-184,361,51,24]]);
  ridge([[-348,355,50,20],[-260,355,56,26],[-133,355,54,24]]);
  surface([[1,-64,56,65],[17,-61,64,70],[38,-67,50,71],[60,-95,25,61],[110,-103,26,56]]);
  surface([[34,-106,39,46],[65,-110,56,73],[157,-129,65,81],[326,-146,79,87],
    [382,-174,126,81],[423,-160,123,89],[454,-162,106,83],[511,-201,82,65],[535,-225,40,61]],7,25);
  surface([[356,-230,48,71],[415,-216,92,84],[483,-226,96,78,1],[578,-241,74,68,2],
    [695,-258,73,78,5],[767,-248,95,74,4],[840,-244,84,66,3],[877,-230,44,49,2],[908,-222,18,24]],6,23);
  ridge([[-281,546,57,5],[-236,486,86,16],[-143,419,93,26],[-79,354,92,22],[-112,223,85,12],[-96,83,77,3]]);
  ridge([[-312,547,45,3],[-282,487,86,12],[-220,412,92,18],[-139,357,93,17],[-126,260,89,4]]);
  ridge([[-304,773,75,4],[-286,660,90,14],[-235,558,83,17],[-137,448,94,10],[-78,419,59,3]]);
  ridge([[-187,785,42,6],[-171,650,59,25],[-185,531,95,24],[-135,479,99,24],[-94,464,71,8]]);
  ridge([[-303,771,47,5],[-275,833,75,25],[-239,849,73,12],[-206,838,83,8],[-168,767,49,5]]);
  ridge([[-321,195,34,5],[-289,198,38,11],[-224,201,40,11],[-164,196,34,6]]);
  head(-230,987,1,false);

  // Standing figure, its feet staggered under the turn of the himation.
  for(const x of [106,250])surface([[1,x,50,58],[16,x,53,65],[31,x,40,59],[50,x+19,29,53],[82,x+24,24,38]]);
  surface([[38,210,132,61],[70,207,139,75],[136,211,123,82],[293,217,112,86,1],
    [460,223,95,89,2],[580,228,99,78,2.6],[716,226,109,76,3.1],[842,222,114,78,4],
    [956,221,87,74,4.3],[1060,210,94,81,6],[1138,200,111,88,7],[1192,192,89,69,6],
    [1224,184,46,55,4],[1238,175,34,43]],8,29);
  ridge([[276,1199,56,6],[279,1090,87,26],[242,962,88,42],[182,838,90,42],
    [111,756,70,25],[103,692,50,6]]);
  ridge([[302,1050,68,8],[266,889,87,22],[205,798,97,23],[130,743,81,11],[108,719,65,2]]);
  ridge([[316,898,49,3],[294,776,79,17],[206,652,92,22],[123,594,74,15],[121,565,53,5]]);
  ridge([[279,785,71,2],[217,675,92,13],[155,548,90,19],[114,298,80,12],[91,75,53,3]]);
  ridge([[242,604,85,2],[273,490,86,14],[242,292,90,13],[240,53,80,11],[245,42,68,2]]);
  ridge([[220,1090,68,12],[252,1010,94,31],[276,944,101,40],[238,881,97,30],[156,836,110,18]]);
  ridge([[131,831,106,9],[157,840,116,22],[175,852,104,15]]);
  ridge([[130,1188,74,6],[175,1168,96,15],[215,1150,96,17],[271,1141,82,9],[293,1121,64,5]]);
  ridge([[291,1008,62,5],[310,898,68,18],[300,686,70,26],[298,465,61,17],[342,82,29,4]]);
  ridge([[94,76,52,5],[144,57,83,10],[211,71,86,8],[270,57,77,8],[333,74,39,3]]);
  head(154,1339,-1,beard);
  // Bent elbows, gathered sleeves and the overlapping right hands.
  ridge([[-308,824,61,12],[-274,793,84,43],[-242,706,97,57],[-189,624,92,35],[-95,649,105,32],[-39,686,104,17]]);
  ridge([[164,1182,70,16],[141,1120,94,54],[112,994,98,53],[82,847,102,40],[56,777,109,31],[12,696,105,19]]);
  ridge([[234,1167,75,6],[182,1162,102,21],[128,1130,107,14],[90,1077,98,13],[85,1028,77,5]]);
  ridge([[215,1139,90,5],[172,1116,101,14],[108,1048,103,20],[78,993,91,7]]);
  ridge([[-44,676,94,14],[-14,683,117,30],[12,692,113,26],[21,709,101,10]]);
  ridge([[-52,686,101,11],[-38,705,115,9],[-9,706,124,6],[11,696,108,3]]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Interpretive Classical polychromy for Attic dexiosis grave reliefs
  // (Kerameikos Museum & Getty white-ground lekythos 103W60): warm Pentelic
  // ivory skin, golden-ochre seated himation, madder-red standing mantle, and
  // chestnut-brown hair/beards.
  const nrm=g.attributes.normal,cols=new Float32Array(position.length);
  const count=position.length/3;
  for(let i=0;i<count;i++){
    const x=position[i*3],y=position[i*3+1],z=position[i*3+2];
    const proud=Math.max(0,Math.min(1,(z+0.02)/0.095));
    const front=0.74+0.26*Math.max(0,nrm.getZ(i));
    const ao=(0.70+0.30*proud)*front;
    let rgb;
    if((y>0.92 && x<-0.06) || (y>1.27 && x>0.0)){
      // Faces & hair/beards (topmost crown hair slightly darker chestnut, warm ivory flesh)
      rgb=(y>1.03&&x<-0.06)||(y>1.37&&x>0.0)?[0.44,0.29,0.20]:[0.96,0.84,0.68];
    }else if(x<-0.05 && y>0.06 && y<0.92){
      // Seated relative: warm golden-ochre himation
      rgb=[0.84,0.66,0.36];
    }else if(x>0.04 && y>0.08 && y<1.26){
      // Standing relative: weathered madder-red mantle
      rgb=[0.74,0.34,0.28];
    }else{
      // Clasped hands, chair & plinth ledge
      rgb=[0.86,0.78,0.64];
    }
    cols[i*3]  =Math.min(1,rgb[0]*ao);
    cols[i*3+1]=Math.min(1,rgb[1]*ao);
    cols[i*3+2]=Math.min(1,rgb[2]*ao);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  return g;
}

// A tall stele has a shallow field on each face. A naiskos has a
// single deeper field inside its porch. Keep both formats in the same
// two near-range batches. All dimensions are in the monument frame.
export function mountReliefs(group,material,monuments){
  const dummy=new T.Object3D();
  const reliefMat=material?material.clone():material;
  if(reliefMat)reliefMat.vertexColors=true;
  for(let variant=0;variant<2;variant++){
    const frames=monuments.filter(f=>f.variant===variant);
    if(!frames.length)continue;
    const relief=new T.InstancedMesh(graveRelief(Boolean(variant)),reliefMat,frames.length);
    relief.name='neighborhoods:kerameikos-relief:'+variant;
    relief.receiveShadow=true;
    relief.userData.castShadow=false;
    relief.userData.streetDetailMaxDist=49;
    for(let i=0;i<frames.length;i++){
      const {x,y,z,yaw,scale,shrine,back}=frames[i];
      const face=(shrine?-.23:back?-.105:.105)*scale;
      dummy.position.set(x+face*Math.sin(yaw),y+(shrine?.516:.566)*scale,
        z+face*Math.cos(yaw));
      dummy.rotation.set(0,back?yaw+Math.PI:yaw,0);
      if(shrine)dummy.scale.set(1.94,1.53,2.35);
      else dummy.scale.set(1,1.053,.94);
      dummy.scale.multiplyScalar(scale);
      dummy.updateMatrix();
      relief.setMatrixAt(i,dummy.matrix);
      relief.setColorAt(i,frames[i].tint);
    }
    filterStaticInstances(relief,.08,false,49);
    group.add(relief);
  }
}
