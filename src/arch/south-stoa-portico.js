// Daylight enters the portico from the outer colonnade. Add its broad
// loss to the same transparent draw as the room's doorway penumbra.
// The platform's sky AO still handles the sharp contacts at the feet.
export function porticoShade(plan,builder,roomBytes,n){
  const {rooms,inner,stands,W,D,floor}=plan;
  const edge=rooms[0].north+.41,depth=D/2-1.04-edge,span=W-1;
  const width=2048,pad=5,start=n+2*pad,w=width-start;
  const bytes=new Uint8Array(width*n*4);
  for(let j=0;j<n;j++)bytes.set(roomBytes.subarray(4*n*j,4*n*(j+1)),4*width*j);
  const loss=(i,j,k)=>{
    const off=4*(start+i+j*width);
    bytes[off]=11;bytes[off+1]=8;bytes[off+2]=6;
    bytes[off+3]=Math.round(255*k+(1-k)*bytes[off+3]);
  };
  const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  for(let i=0;i<w;i++){
    const x=span*((i+.5)/w-.5);
    const room=rooms.find(r=>x<r.west+.2)??rooms.at(-1);
    const door=room.door==null?2:Math.abs(x-room.door);
    for(let j=0;j<n;j++){
      const z=depth*(j+.5)/n;
      const scuff=.035*Math.sin(x*39+z*4)+.013*Math.sin(87*z-19*x);
      const jamb=smooth((door+scuff-.29+.31*z)/.44);
      const traffic=.88+.075*Math.cos(13*x+z)+.05*Math.cos(29*x+7*z);
      const side=.25*Math.exp(-3*(span/2-Math.abs(x)));
      loss(i,j,(side+(.15+.36*jamb)*Math.exp(-1.65*z)*traffic)*(1-smooth(z-depth+1)));
    }
  }
  function patch(x,z,a,b,shade){
    const u=w*(x/span+.5),v=n*(z-edge)/depth;
    const du=a*w/span,dv=b*n/depth;
    for(let j=Math.max(0,Math.floor(v-dv));j<Math.min(n,v+dv);j++)
      for(let i=Math.max(0,Math.floor(u-du));i<Math.min(w,u+du);i++)
        loss(i,j,shade((i+.5-u)*span/w,(j+.5-v)*depth/n));
  }
  for(const x of inner.xs){
    patch(x,inner.z,1,1.7,(a,b)=>{
      const foot=Math.max(Math.abs(a),Math.abs(b));
      const base=.31*(1-smooth((foot-inner.radius+.015)/.115));
      const shaft=.34*Math.exp(-4.8*a*a-1.45*(b+.24)**2);
      return base+shaft;
    });
  }
  for(const s of stands)if(!s.angle){
    patch(s.x,s.z,1.15,.84,(a,b)=>{
      const dx=Math.max(0,Math.abs(a)-s.width/2+.11);
      const dz=Math.max(0,Math.abs(b+.08)-s.depth/2+.12);
      const leg=(Math.abs(a)-.59)**2+(Math.abs(b)-.237)**2;
      return .51*Math.exp(-16*dx*dx-20*dz*dz)+.41*Math.exp(-125*leg);
    });
  }
  for(const {x,z,kind} of porticoPegs(rooms))if(kind==='mantle'||kind==='ochre'){
    patch(x+.085,z+.231,.36,.32,(a,b)=>.57*Math.exp(-30*a*a-43*b*b));
  }
  const x=span/2,y=floor+.0006;
  builder.quadP([-x,y,edge+depth],[x,y,edge+depth],[x,y,edge],[-x,y,edge]);
  return {bytes,width,start,w,x,edge,depth};
}

// Guests leave their outdoor shoes and mantle against the wall outside
// selected rooms. Keep the clear sill and the long public aisle untouched.
export function porticoPegs(rooms){
  return [[2,-1.45,1.87,'mantle'],[3,1.12,1.75,'wreath'],[5,-1.29,1.93,'cups'],
    [7,-1.47,1.79,'ochre'],[10,-1.43,1.94,'cups'],[13,.99,1.84,'wreath']]
    .map(([number,offset,height,kind])=>{
      const r=rooms.find(r=>r.number===number);
      return {x:r.door+offset,z:r.north+.41,height,kind};
    });
}

// The public side of the wall is shaded where pegs, garments or a
// service stand interrupt its view of the open aisle. Unoccupied faces
// retain their full mid-height visibility.
export function porticoWall({rooms,stands,wallH,doorH}){
  const pegs=porticoPegs(rooms),tables=stands.filter(s=>!s.angle);
  return (room,x,y)=>{
    const door=Math.abs(x-room.door);
    const jamb=room.door==null?1:Math.hypot(Math.abs(door-.652),Math.max(0,y-doorH));
    const lintel=room.door==null?1:Math.hypot(Math.max(0,door-.735),y-doorH-.082);
    let light=1-.49*Math.exp(-4.8*(wallH-y))-.36*Math.exp(-6*y)
      -.31*Math.exp(-125*jamb*jamb)-.36*Math.exp(-52*lintel*lintel);
    for(const peg of pegs){
      const u=Math.abs(x-peg.x),v=y-peg.height;
      if(u>.81||v< -1.51||v>.42)continue;
      const fall=peg.kind==='cups'?.239:peg.kind==='wreath'?.39:1.0;
      const dx=Math.max(0,u-(peg.kind==='wreath'?.184:.298));
      const dy=Math.max(v,0,-v-fall);
      light*=1-.52*Math.exp(-41*(dx*dx+dy*dy));
    }
    for(const s of tables)if(Math.abs(x-s.x)<1.24){
      const dx=Math.max(0,Math.abs(x-s.x)-.61);
      light*=1-.36*Math.exp(-15*dx*dx-9*(y-s.height)**2);
    }
    return Math.max(.24,light);
  };
}
