// The pebble beds and couch arrangement follow the western rooms. Sorting
// stones by colour and the choice of loose personal effects are conjectural.
import {declareFinish} from '../materials/finish.js';
import {BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,
  SRGBColorSpace} from 'three/webgpu';
import {texture,uv} from 'three/tsl';
import {boxC,lathe,tube} from './geom.js';
import {bowl,pitcher} from './greek-dining.js';
import {sandals} from '../streaming/andron.js';

function chart(data,w,h,format){
  const map=new DataTexture(data,w,h,format);
  map.channel=1;
  map.magFilter=LinearFilter;
  map.minFilter=LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// Retain the centimetre-scale relief and align the colour of each pebble
// with its exact location in the room. The bed continues below the couches.
// No extra floor geometry or blended overlays enter the walking surface.
export function westernPebbles(mesh,{rooms,span},soles){
  const {map:source,aoMap}=mesh.material;
  const {width:w,data:rock}=source.image;
  const {width,height:tile,data:sky}=aoMap.image;
  const size=tile*2,out=new Uint8Array(4*size*size*rooms.length);
  const pixel=span/(tile-6);
  for(const [i,r] of rooms.entries()){
    const center=tile*i+tile/2;
    for(let v=0;v<size;v++)for(let u=0;u<size;u++){
      const x=((u+.5-size/2)*.5)*pixel,z=((v+.5-size/2)*.5)*pixel;
      const a=Math.floor((r.x+x)*w/1.53)&(w-1),b=Math.floor((r.z+z)*w/1.53)&(w-1);
      const value=rock[4*(b*w+a)+1];
      // Each colour change follows a course of small stones. Use the same
      // borders on all four beds but reserve the inner pair for Room II.
      const edge=span/2-Math.max(Math.abs(x),Math.abs(z));
      const d=edge+.00023*(value-145);
      const dark=(d>.705&&d<.785)||(d>.928&&d<.96)||
        (i===1&&((d>1.193&&d<1.24)||(d>1.286&&d<1.32)));
      const pale=d>.785&&d<.92;
      const clay=d>.825&&d<.884;
      // Soft light from the open door reaches farther across the bare
      // centre. Sample the board field again toward the source to cast
      // a penumbra slightly beyond the furniture, with no new rays at draw.
      const tx=center+x/pixel,ty=tile/2+z/pixel;
      const sx=(r.door-r.x-x)*.041/pixel,sz=(span*.5-z)*.041/pixel;
      const k=Math.floor(tx+sx)+width*Math.floor(ty+sz);
      const shade=.68+.32*sky[k]/255;
      const chips=(value-143)*(dark?.39:.56);
      const drift=.051*Math.sin(2*x+3*z+i)+.042*Math.cos(4*z-x)+.025*Math.sin(9*x+4*z);
      const wear=.94+drift-.16*Math.exp(-5*Math.max(0,edge));
      const level=(dark?87:clay?125:pale?206:170)+chips;
      const light=shade*wear;
      const j=4*((v*rooms.length+i)*size+u);
      out[j]=Math.min(255,light*(level+(clay?49:dark?-3:11)));
      out[j+1]=Math.min(255,light*level);
      out[j+2]=Math.min(255,light*(level+(dark?3:clay?-32:-16)));
      out[j+3]=255;
    }
  }
  // The toes are turned away from one another. Project each footprint
  // onto the floor chart using the precise rotation of its own straps.
  const room=rooms[1];
  for(const [x,,z,w,d,yaw] of soles){
    const u=tile/2+(x-room.x)/pixel,v=tile/2+(z-room.z)/pixel;
    const c=Math.cos(yaw),s=Math.sin(yaw),reach=Math.ceil(d*.65/pixel);
    for(let j=Math.floor(v)-reach;j<v+reach;j++)for(let i=Math.floor(u)-reach;i<u+reach;i++){
      const dx=(i+.5-u)*pixel,dz=(j+.5-v)*pixel;
      const distance=((c*dx-s*dz)/w)**2+((s*dx+c*dz)/d)**2;
      const k=tile+i+j*width;
      sky[k]=Math.round(sky[k]*(1-.75*Math.exp(-8*distance)));
    }
  }
  mesh.material.map=chart(out,width*2,size);
  mesh.material.map.colorSpace=SRGBColorSpace;
  mesh.material.aoMapIntensity=.94;
}

// Bedding is dyed in small lots and worked into the frame. Darken the
// pinched seam and vary the selected pillow case separately from the pad.
export function bedDyes(mesh,beds){
  const {position,normal}=mesh.geometry.attributes;
  const colors=new BufferAttribute(new Float32Array(position.count*3).fill(1),3);
  const cases=[[.35,.51,.71],[.83,.52,.36],[1,.93,.83],[.69,.63,.54],[.97,.99,1]];
  for(const [i,{first,after,pillow}] of beds.entries()){
    const pad=.82+.16*Math.cos(1.62*i);
    const dye=cases[(3*i+2)%cases.length];
    for(let k=first;k<after;k++){
      const tone=.82+.18*Math.max(0,normal.getY(k));
      if(pillow&&k>=pillow.end){
        const dx=position.getX(k)-pillow.f.x,dz=position.getZ(k)-pillow.f.z;
        if(dx*Math.cos(pillow.f.angle)-dz*Math.sin(pillow.f.angle)>.2){
          colors.setXYZ(k,tone*dye[0],tone*dye[1],tone*dye[2]);
          continue;
        }
      }
      colors.setXYZ(k,pad*tone,pad*tone*(.95+.06*Math.sin(i)),pad*tone*(.87+.12*Math.sin(i)));
    }
  }
  mesh.geometry.setAttribute('color',colors);
  mesh.material.vertexColors=true;
}

// Use the same projected limewash as the city houses. Each face receives
// a height profile, including skylight loss at the foot and ceiling.
export function roomWash(mesh,{rooms,span,W,D,division,wallH},support){
  const {position:p,normal:n}=mesh.geometry.attributes;
  const shape=new BufferAttribute(new Float32Array(2*p.count),2);
  // The back wall spans the entire hall. Chart it continuously across
  // all partitions. The returns share a depth strip, except for the
  // support shelf, which blocks some sky from the lime immediately below.
  const width=384,rows=96,pad=3,height=3*rows;
  const data=new Uint8Array(width*height);
  const corner=d=>1-.41*Math.exp(-Math.max(0,d)*2.9);
  const back=rooms[0].z-span/2,front=division-.23;
  for(let i=0;i<width;i++){
    const x=W*((i+.5)/width-.5),z=x*D/W;
    const edge=span/2-Math.min(...rooms.map(r=>Math.abs(r.x-x)));
    const along=corner(edge),side=corner(Math.min(z-back,front-z));
    const dx=Math.max(0,Math.abs(z-support.z)-.735);
    for(let j=0;j<rows;j++){
      const y=Math.max(0,Math.min(1,(j+.5-pad)/(rows-2*pad)));
      const level=255*(1-.34*(1-y)**4-.54*y**8);
      const dy=y*wallH-support.height;
      const shelf=1-.5*Math.exp(-dx*dx*110-dy*dy*(dy<0?18:94));
      const k=i+width*j;
      data[k]=Math.round(level*along);
      data[k+width*rows]=Math.round(level*side);
      data[k+2*width*rows]=Math.round(level*side*shelf);
    }
  }
  for(let k=0;k<p.count;k++){
    const x=p.getX(k),z=p.getZ(k),nx=n.getX(k),nz=n.getZ(k);
    const v=pad+p.getY(k)/wallH*(rows-2*pad);
    if((nz>.6&&Math.abs(z-back)<.01)||(nz<-.6&&Math.abs(z-front)<.01)){
      shape.setXY(k,.5+x/W,v/height);
    }else if(rooms.some(r=>Math.abs(x+nx*span/2-r.x)<.01&&Math.abs(nx)>.6)){
      const row=Math.abs(x-support.x)<.01&&nx>.6?2:1;
      shape.setXY(k,.5+z/D,(row*rows+v)/height);
    }else{
      shape.setXY(k,.5,.5);
    }
  }
  const ao=chart(data,width,height,RedFormat);
  ao.name='house-wall-visibility';
  mesh.geometry.setAttribute('uv1',shape);
  const m=mesh.material=mesh.material.clone();
  m.name='athens-lime-plaster-pbr';declareFinish(m,{kind:'plaster',variant:'lime'});
  m.userData.stoneTint=0xe1d1b4;
  m.aoMap=ao;
  m.aoMapIntensity=.27;
  m.aoNode=texture(ao,uv(1)).r;
  mesh.userData.noMerge=true;
}

// A shallow wall shelf over a couch, a dish with a small cake, and
// sandals set aside well short of the central lane. All loose objects
// use the existing room batches and never enter the collision surface.
export function roomEffects(mb,p,tables){
  const r=p.rooms[1],wall=r.x-p.span/2;
  const {boards,linen,clay,slip,blue,red,damp}=mb;
  const shelf=[boards,clay,slip,linen,blue,red];
  const support={x:wall,z:r.z-1.585,height:1.486,angle:Math.PI/2};
  const first=boards.count;
  for(const b of shelf)b.push().translate(wall,support.height,support.z).rotateY(support.angle);
  boxC(boards,0,-.029,.187,1.47,.058,.374,.004);
  for(const x of [-.562,.562]){
    boxC(boards,x,-.179,.027,.071,.264,.054,.005);
    boards.push().translate(x,-.157,.172).rotateX(.938);
    boxC(boards,0,0,0,.06,.361,.057,.004);
    boards.pop();
  }
  pitcher(mb,-.462,0,.173);
  bowl(mb,-.077,0,.232,.86);
  for(const [i,b] of [blue,linen,red].entries()){
    // The folded edge bulges where each course of wool turns over.
    b.push().translate(.39,.023+i*.046,.182).rotateY(.031+i*.062);
    boxC(b,0,0,0,.447-.023*i,.046,.279,.015);
    tube(b,(u,v)=>{v[0]=(u-.5)*(.414-.023*i);v[1]=.002*Math.sin(u*11);v[2]=.132;},.018,16,8);
    b.pop();
  }
  for(const b of shelf)b.pop();
  tables.push({s:support,first,end:boards.count,feet:[[-.462,.173,.078],[-.077,.232,.054*.86]]});

  const {s,feet}=tables[1],x=.188,z=-.007;
  feet.push([x,z,.054*.88]);
  const place=[clay,slip,linen];
  for(const b of place)b.push().translate(s.x,s.height,s.z).rotateY(s.angle);
  bowl(mb,x,0,z,.88);
  linen.push().translate(x,0,z);
  lathe(linen,[[.031,.032],[.075,.054],[.081,.078],[.077,.094],[.069,.102]],21,{capTop:true});
  linen.pop();
  for(const b of place)b.pop();

  const shoes=sandals(wall+1.01,0,r.z-.91,.76);
  for(const g of shoes.sole)boards.merge(g);
  for(const g of shoes.straps)damp.merge(g);
  return {soles:shoes.shadows,support};
}
