// Classical west front, looking from the Pandroseion. Shear, Hesperia,
// p. 414 and Perseus aa_44. The spacing and dimensions of the supports are
// independent of the reconstructed grille pattern and the scenic recess.
import { Group, Mesh, InstancedMesh, Matrix4, BufferGeometry, Float32BufferAttribute } from 'three';
import { MeshBuilder, box, boxC, ellipsoid, lathe, tube } from './geom.js';
import { columnGeometry } from './orders.js';

import {maidenHeight} from './erechtheion-plan.js';
export {maidenHeight,erechtheionPlan} from './erechtheion-plan.js';

export const westOrder = Object.freeze({
  height:5.61, diameter:.62, pitch:1.97, engaged:2, recess:2.8,
});

export function erechtheionWest(width, height, {marble, bronze, shade}) {
  const g = new Group();
  g.name = 'erechtheion:west';
  // The old solid core now stops at the back of this shallow chamber.
  // z = 0 is the parapet's outer face. West is negative Z.
  const { height:h, diameter, pitch, engaged, recess } = westOrder;
  const floor = height - h, sill = floor + engaged, w = width / 2;
  const wall = new MeshBuilder(), grille = new MeshBuilder(), room = new MeshBuilder();

  // Continuous plinth and lower parapet. The shafts are half embedded up
  // to the parapet cap. Above it they stand clear all the way to the beam.
  box(wall, [-w,0,0], [w,floor-.18,.63], .005);
  box(wall, [-w-.025,floor-.18,-.06], [w+.025,floor-.05,.65], .007);
  box(wall, [-w-.045,floor-.05,-.12], [w+.045,floor,.67], .004);
  for (let i=0; i<3; ++i) {
    const y = floor + i*(engaged-.10)/3;
    box(wall, [-w,y,0], [w,y+(engaged-.10)/3,.55], .003);
  }
  box(wall, [-w,sill-.10,-.041], [w,sill,.61], .006);
  const xs = Array.from({length:4}, (_,i) => (i-1.5)*pitch);
  for (const x of xs) {
    // Keep the projecting half of each torus fully seated on the moulding.
    box(wall, [x-.39,0,-.34], [x+.39,floor-.18,0], .004);
    box(wall, [x-.42,floor-.18,-.4], [x+.42,floor-.05,-.06], .006);
    box(wall, [x-.45,floor-.05,-.45], [x+.45,floor,-.12], .004);
  }
  const {geometry} = columnGeometry({order:'ionic',height:h,diameter,detail:.6});
  const columns = new InstancedMesh(geometry,marble,xs.length);
  columns.name = 'erechtheion:west-ionic-columns';
  columns.castShadow = columns.receiveShadow = true;
  xs.forEach((x,i) => columns.setMatrixAt(i,new Matrix4().makeTranslation(x,floor,0)));
  g.add(columns);

  // Retain the full wall width at floor level, with real depth behind
  // the grille. Side returns meet the existing antae and painted ashlar.
  for (const s of [-1,1]) {
    const x=s*(w-.22);
    box(wall, [x-.22,0,.45], [x+.22,height,recess+.005], .002);
  }
  box(room, [-w+.44,0,.58], [w-.44,.08,recess], 0);
  box(room, [-w+.44,.08,recess-.06], [w-.44,height,recess-.01], 0);

  // Four columns in antis create five openings. Flat narrow bars set
  // behind the axes leave the rounded shaft and capital profiles visible.
  const limits = [-w+.45,...xs,w-.45];
  for (let i=0; i<5; ++i) {
    const x0 = limits[i] + (i ? .217 : 0);
    const x1 = limits[i+1] - (i<4 ? .217 : 0);
    const n = Math.round((x1-x0)/.195);
    for (let j=1; j<n; ++j) {
      const x = x0 + j*(x1-x0)/n;
      box(grille, [x-.012,sill,.091], [x+.012,height,.128]);
    }
    for (const y of [sill+.034, sill+.32*(h-engaged), sill+.68*(h-engaged), height-.045]) {
      box(grille, [x0-.015,y-.022,.057], [x1+.015,y+.022,.1]);
    }
  }
  for (const [builder,mat,name] of [[wall,marble,'parapet'],[grille,bronze,'grille'],[room,shade,'recess']]) {
    const mesh = new Mesh(builder.geometry(),mat);
    mesh.name = 'erechtheion:west-'+name;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}


// Carved cushions and spreading basket-shaped capitals. Two rings of
// relief meet a square abacus, which carries the edge of the soffit.
export function maidenCapitals(south,marble){
  const m=new MeshBuilder();
  for(const [x,z] of south.supports){
    m.push().translate(x,south.top+maidenHeight,z);
    lathe(m,[[.132,-.012],[.177,.002],[.198,.019],[.196,.035],
      [.193,.045],[.201,.055],[.222,.077],[.234,.115],[.248,.139],
      [.26,.143],[.26,.158],[.247,.164]],32,{capBottom:true,capTop:true});
    for(let i=0;i<18;i++){
      m.push().rotateY(2*Math.PI*i/18).translate(0,.104,.232);
      ellipsoid(m,.031,.041,.018,8,5);
      m.pop().push().rotateY(2*Math.PI*(i+.5)/18).translate(0,.042,.199);
      ellipsoid(m,.023,.011,.010,7,4);
      m.pop();
    }
    boxC(m,0,(south.capital+.164)/2,0,.56,south.capital-.164,.56,.006);
    m.pop();
  }
  const capitals=new Mesh(m.geometry(),marble);
  capitals.name='erechtheion:caryatid-capitals';
  capitals.castShadow=capitals.receiveShadow=true;
  return capitals;
}

function carved(builder,material,part,walkable=false){
  const mesh=new Mesh(builder.geometry(),material);
  mesh.name='erechtheion:'+part;
  mesh.castShadow=mesh.receiveShadow=true;
  if(walkable)Object.assign(mesh.userData,{walkable:true,walkableMaxLift:7,noMerge:true});
  return mesh;
}

// Keep the east stylobate and the south approach above the west court.
// A rectangular podium here would block both doors beneath the north porch.
export function upperTerrace({cella,north},poros,marble){
  const terrace=new Group(),base=new MeshBuilder(),steps=new MeshBuilder();
  const west=cella.back,east=12.25,turn=north.end;
  box(base,[-7.75,-10,west],[north.wall,-.90,east]);
  box(base,[north.wall,-10,turn],[7.75,-.90,east]);
  box(steps,[-7.75,-.90,west],[north.wall,-.76,east],.003);
  box(steps,[north.wall,-.90,turn],[7.75,-.76,east],.003);
  box(base,[-11.125,-10,west],[-7.75,-.85,11.55]);
  for(let i=0;i<4;i++){
    const edge=5.95+i*.34,end=10.45+i*.34,top=-i*.19;
    for(const [offset,y0,y1] of [[-.03,top-.19,top-.052],[.03,top-.052,top]]){
      box(steps,[-edge-offset,y0,west],[north.wall,y1,end+offset],.004);
      box(steps,[north.wall,y0,turn],[edge+offset,y1,end+offset],.004);
    }
  }
  // Seat the south approach against the sloping ground. Successive
  // treads disappear under the rock towards the higher eastern end.
  for(let i=0;i<6;i++){
    const x=-11.125-.36*i,y=-.71-.18*(i+1);
    box(steps,[x-.36,y-.27,west],[x,y-.046,.30],.003);
    box(steps,[x-.375,y-.046,west-.005],[x,y,.305],.004);
    box(base,[x-.36,-6,west],[x,y-.27,.30]);
  }
  // The exposed courses continue around the corner at the lower level.
  const blocks=new MeshBuilder();
  for(let i=0;i<5;i++){
    const h=(-.76-north.floor)/5,y=north.floor+i*h;
    for(const [northFace,len] of [[false,cella.w],[true,north.end-west]]){
      let a=0;
      while(a<len-.001){
        const b=Math.min(len,a+((i%2 && a===0) ? .78 : 1.56));
        if(northFace)box(blocks,[north.wall-.02,y,west+a],[north.wall+.033,y+h-.003,west+b-.003],.005);
        else box(blocks,[a-north.wall,y,west-.033],[b-north.wall-.003,y+h-.003,west+.02],.005);
        a=b;
      }
    }
  }
  terrace.add(carved(base,poros,'retaining-embankment'),carved(blocks,marble,'lower-ashlar'),
    carved(steps,marble,'upper-steps',true));
  return terrace;
}

// Closed shutters are an interpretation of the two openings either side
// of the door. Recessed panel edges catch light from the east colonnade.
export function eastWindows(z,stone,wood,bronze){
  const frames=new MeshBuilder(),shutters=new MeshBuilder(),fittings=new MeshBuilder();
  for(const x of [-3.36,3.36]){
    for(const b of [frames,shutters,fittings])b.push().translate(x,2.42,z);
    for(const s of [-1,1]){
      boxC(frames,s*.645,1.03,.094,.18,2.06,.21,.007);
      boxC(shutters,s*.278,1.03,.035,.551,2.06,.082,.004);
      for(const y of [.31,1.74]){
        boxC(fittings,s*.34,y,.091,.434,.059,.031,.003);
        for(const xx of [.19,.48])boxC(fittings,s*xx,y,.109,.034,.034,.017,.003);
      }
    }
    boxC(frames,0,-.085,.113,1.65,.17,.265,.009);
    boxC(frames,0,2.154,.095,1.55,.188,.225,.007);
    boxC(frames,0,2.286,.115,1.69,.076,.28,.005);
    for(const b of [frames,shutters,fittings])b.pop();
  }
  const g=new Group();
  g.add(carved(frames,stone,'east-windows'),carved(shutters,wood,'shutters'),
    carved(fittings,bronze,'shutter-hinges'));
  return g;
}

export function northSoffit(n,stone,blue,ochre,open){
  const ribs=new MeshBuilder(),panels=new MeshBuilder(),fillets=new MeshBuilder();
  const h=n.floor+n.height,x0=n.x-n.w/2,z0=n.z-n.d/2;
  const dx=(n.w-.61)/3,dz=(n.d-1.33)/5;
  for(const b of [ribs,panels,fillets])b.push().translate(x0,h,z0);
  for(const x of [.24,n.w-.375])boxC(ribs,x,.17,n.d/2,.75,.34,n.d-.42,.007);
  for(const z of [.665,n.d-.665])boxC(ribs,(.615+n.w-.75)/2,.17,z,n.w-.75-.615,.34,.78,.007);
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    const x=.24+dx*(i+.5),z=.665+dz*(j+.5);
    for(const s of [-1,1]){
      boxC(ribs,x+s*(dx-.206)/2,.187,z,.201,.285,dz-.009,.008);
      boxC(ribs,x,.187,z+s*(dz-.206)/2,dx-.414,.285,.201,.008);
    }
    if(open && i===0 && j===3)continue;
    boxC(ribs,x,.251,z,dx-.40,.16,dz-.40,.01);
    boxC(fillets,x,.164,z,dx-.52,.026,dz-.52,.005);
    boxC(panels,x,.145,z,dx-.614,.032,dz-.614,.008);
  }
  const g=new Group();
  g.add(carved(ribs,stone,'north-soffit'),carved(panels,blue,'north-coffer-lids'),
    carved(fillets,ochre,'north-coffer-borders'));
  return g;
}

// The leaf and bronze hardware are conjectural. Recessed rosettes on the
// marble jambs follow the surviving surround, without the later inner frame.
export function northPortal({north:n,cella},stone,wood,bronze){
  const frame=new MeshBuilder(),doors=new MeshBuilder(),metal=new MeshBuilder();
  const h=4.882,half=2.427/2;
  const flower=(x,y)=>{
    frame.push().translate(x,y,.341);
    for(let j=0;j<8;j++){
      frame.push().rotateZ(j*Math.PI/4).translate(.053,0,0);
      ellipsoid(frame,.039,.017,.018,7,4);
      frame.pop();
    }
    ellipsoid(frame,.028,.028,.023,8,5);
    frame.pop();
  };
  boxC(frame,0,.055,.205,3.31,.11,.58,.009);
  for(const sign of [-1,1]){
    boxC(frame,sign*(half+.19),h/2,.165,.38,h,.35,.009);
    for(const u of [.021,.078,.31,.373]){
      boxC(frame,sign*(half+u),h/2,.346,.029,h,.04,.006);
    }
    for(let i=0;i<13;i++)flower(sign*(half+.194),.28+i*(h-.50)/12);
    // Narrow seams between the vertically set boards. Straps terminate
    // before the astragal so the two exposed faces never coincide.
    for(let i=0;i<6;i++){
      boxC(doors,sign*(i+.5)*half/6,h/2,.075,half/6-.004,h,.16,.005);
    }
    for(const y of [.36,1.78,3.13,h-.28]){
      boxC(doors,sign*half/2,y,.173,half-.025,.188,.062,.007);
      boxC(metal,sign*half/2,y,.211,half-.12,.068,.027,.003);
      for(let j=0;j<6;j++){
        metal.push().translate(sign*(.118+j*(half-.236)/5),y,.224);
        ellipsoid(metal,.022,.022,.014,8,4);
        metal.pop();
      }
    }
    const x=sign*.24;
    metal.push().translate(x,1.44,.161);
    ellipsoid(metal,.077,.077,.039,12,6);
    boxC(metal,0,0,.064,.045,.045,.092,.009);
    tube(metal,(t,p)=>{
      p[0]=.083*Math.sin(2*Math.PI*t);
      p[1]=.083*(Math.cos(2*Math.PI*t)-1);
      p[2]=.081;
    },.013,24,7);
    metal.pop();
  }
  boxC(metal,0,h/2,.192,.077,h,.09,.007);
  boxC(frame,0,h+.165,.165,3.38,.33,.35,.01);
  for(let i=-4;i<=4;i++)flower(i*.352,h+.165);
  for(const [w,offset,height,d] of [[3.49,.375,.09,.445],[3.57,.47,.1,.49],[3.73,.593,.146,.645]]){
    boxC(frame,0,h+offset,d/2,w,height,d,.007);
  }
  const g=new Group();
  g.position.set(n.wall+.041,n.floor,n.z);
  g.rotation.y=Math.PI/2;
  g.add(carved(frame,stone,'north-surround'),carved(doors,wood,'north-doors'),
    carved(metal,bronze,'north-fittings'));
  // Continue the facing over the visible end of the inner wall.
  const courses=new MeshBuilder();
  for(let i=0;i<12;i++){
    const y=i*.547;
    let z=cella.back;
    while(z<cella.front-.001){
      const end=Math.min(cella.front,z+((i%2 && z===cella.back) ? .82 : 1.64));
      box(courses,[n.wall-.005,y,z],[n.wall+.032,y+.544,end-.004],.004);
      z=end;
    }
  }
  const result=new Group();
  result.add(g,carved(courses,stone,'north-ashlar'));
  return result;
}

// The crossing members butt at their edges. Overlapping soffit faces
// produce black squares at the corners when traced from underneath.
export function maidenSoffit(south,stone,poly){
  const ribs=new MeshBuilder(),lids=new MeshBuilder(),ochre=new MeshBuilder(),stars=new MeshBuilder();
  const width=south.w-.45,depth=south.d-.45;
  const x0=-width/2+.46,x1=width/2-.46,z0=-depth/2+.46,z1=depth/2-.46;
  for(const s of [-1,1]){
    boxC(ribs,s*(width/2-.23),.11,0,.46,.22,depth,.007);
    boxC(ribs,0,.11,s*(depth/2-.23),x1-x0,.22,.46,.007);
  }
  boxC(ribs,0,.11,0,.26,.22,z1-z0,.006);
  const span=(z1-z0-.48)/3;
  for(const side of [-1,1]){
    const w=x1-.13,x=side*(x1+.13)/2;
    for(let i=0;i<3;i++){
      const z=z0+span/2+i*(span+.24);
      if(i<2)boxC(ribs,x,.11,z+span/2+.12,w,.22,.24,.006);
      boxC(ribs,x,.153,z,w-.006,.078,span-.006,.006);
      boxC(ochre,x,.1,z,w-.12,.032,span-.12,.003);
      boxC(lids,x,.085,z,w-.20,.029,span-.20,.003);
      for(let j=0;j<8;j++){
        stars.push().translate(x,.069,z).rotateY(j*Math.PI/4).translate(.064,0,0);
        ellipsoid(stars,.058,.019,.022,8,4);
        stars.pop();
      }
    }
  }
  const g=new Group();
  g.position.set(south.x,south.top+maidenHeight+south.capital,south.z);
  g.add(carved(ribs,stone,'caryatid-soffit'),carved(lids,poly.pedimentBlue,'caryatid-coffer-lids'),
    carved(ochre,poly.atticOchre,'caryatid-coffer-ochre'),carved(stars,poly.weatheredGilt,'caryatid-coffer-stars'));
  return g;
}

// Remove a rectangular shaft from the triangles of one porch layer.
// Pass the still-inside polygon to the next edge. The outside fragments
// are disjoint and retain the source UVs, normals and material.
function cutShaft(mesh,x,z,half){
  const source=mesh.geometry;
  if(!source.boundingBox)source.computeBoundingBox();
  const {min,max}=source.boundingBox;
  if(min.x>=x+half||max.x<=x-half||min.z>=z+half||max.z<=z-half)return;
  const attrs=Object.entries(source.attributes);
  const output=attrs.map(()=>[]);
  const p=attrs.findIndex(([name])=>name==='position');
  const vertex=i=>attrs.map(([,a])=>Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize)));
  const mix=(a,b,t)=>a.map((v,i)=>v.map((n,j)=>n+(b[i][j]-n)*t));
  const emit=poly=>{
    for(let i=2;i<poly.length;i++)for(const v of [poly[0],poly[i-1],poly[i]]){
      v.forEach((a,j)=>output[j].push(...a));
    }
  };
  const planes=[[0,x-half,1],[0,x+half,-1],[2,z-half,1],[2,z+half,-1]];
  const n=source.index?.count??source.attributes.position.count;
  for(let i=0;i<n;i+=3){
    let poly=[i,i+1,i+2].map(k=>vertex(source.index?source.index.getX(k):k));
    for(const [axis,value,sign] of planes){
      if(poly.length<3)break;
      const inside=[],outside=[];
      let a=poly.at(-1),u=(a[p][axis]-value)*sign;
      for(const b of poly){
        const v=(b[p][axis]-value)*sign;
        if(u*v<0){
          const edge=mix(a,b,u/(u-v));
          inside.push(edge);
          outside.push(edge);
        }
        if(v>=0)inside.push(b);
        if(v<=0)outside.push(b);
        a=b;u=v;
      }
      emit(outside);
      poly=inside;
    }
  }
  const geo=new BufferGeometry();
  attrs.forEach(([name,a],i)=>geo.setAttribute(name,new Float32BufferAttribute(output[i],a.itemSize)));
  mesh.geometry=geo;
  source.dispose();
}

// The well head and grate are conjectural. The narrow reveal terminates
// at shallow bedrock in the game, without modelling an underground route.
export function openNorthPorch(n,steps,courses,roof,stone,bronze,dark){
  const {x,z,roofHalf:r,floorHalf:a,rim}=n.well;
  const u=x-n.x,v=z-n.z;
  cutShaft(steps,u,v,a);
  for(const mesh of courses)cutShaft(mesh,u,v,r+.047);
  // The ridge runs along the north axis. Its local X points west.
  for(const mesh of roof.children)if(mesh.isMesh)cutShaft(mesh,-v,u,r+.047);

  const frame=new MeshBuilder(),curb=new MeshBuilder(),bars=new MeshBuilder(),rock=new MeshBuilder();
  const ring=(builder,x0,z0,x1,z1,inner,y0,y1,b)=>{
    for(const side of [-1,1]){
      const lo=side<0?x0:inner,hi=side<0?-inner:x1;
      box(builder,[lo,y0,z0],[hi,y1,z1],b);
      box(builder,[-inner,y0,side<0?z0:inner],[inner,y1,side<0?-inner:z1],b);
    }
  };
  const y=n.height;
  const top=y+1.68+1.25*(1-(v-r-.1)/(n.d/2+.42))+.085;
  ring(frame,-1.07,-.73,.46,.73,r,y+.16,y+.331,.006);
  ring(frame,-r-.068,-r-.068,r+.068,r+.068,r,y+.33,top,.003);
  ring(frame,-r-.092,-r-.092,r+.092,r+.092,r-.006,top,top+.052,.005);
  ring(curb,-rim,-rim,rim,rim,a,-.119,.084,.005);
  ring(curb,-rim+.021,-rim+.021,rim-.021,rim-.021,a,.084,.39,.004);
  ring(curb,-rim,-rim,rim,rim,a-.012,.39,.46,.006);
  box(rock,[-a,-.135,-a],[a,-.113,a],0);
  for(let i=-5;i<=5;i++)boxC(bars,i*.10,.076,0,.021,.032,2*a,.003);
  for(const dz of [-.39,0,.39])boxC(bars,0,.049,dz,2*a,.024,.033,.003);
  const g=new Group();
  g.position.set(x,n.floor,z);
  g.add(carved(frame,stone,'north-shaft'),carved(curb,stone,'north-wellhead'),
    carved(bars,bronze,'north-grate'),carved(rock,dark,'north-recess'));
  return g;
}
