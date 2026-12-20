import {BoxGeometry,CatmullRomCurve3,CylinderGeometry,PlaneGeometry,TorusGeometry,TubeGeometry,Vector3} from 'three';

// Keep the midrib on the existing olive atlas. Bend each blade along
// its length and lift its margins so it reads in profile as well.
function leaf(root,yaw,seed,scale){
  const blade=new PlaneGeometry(1,1,4,2),{position:p,uv}=blade.attributes;
  const roll=.92*Math.cos(2.84*seed);
  const length=(.073+.018*Math.sin(seed*4.6))*scale;
  const lift=(.009+.007*Math.cos(seed*1.28))*scale;
  for(let i=0;i<p.count;i++){
    const t=p.getX(i)+.5,j=p.getY(i)*2,swell=Math.sin(t*Math.PI);
    const w=j*(.00026+.011*swell)*scale;
    const bend=.006*Math.sin(seed)*swell*scale;
    p.setXYZ(i,t*length,w*Math.cos(roll)+bend,
      lift*t+w*Math.sin(roll)+.002*Math.abs(j)*swell+.006*Math.sin(2*t)*scale);
    uv.setXY(i,.078+t*.844,.5+.056*(t-.5)-j*(.012+.217*swell));
  }
  blade.computeVertexNormals();
  return blade.rotateZ(yaw).translate(root.x,root.y,root.z);
}

// Opposite leaves start at a common node. Alternate their tilt along
// the twig, and keep the stems continuous beneath the bindings.
function shoot(points,radius,n,seed,scale=1){
  const path=new CatmullRomCurve3(points.map(p=>new Vector3(...p)));
  const stem=new TubeGeometry(path,n*2,radius,6);
  const leaves=[];
  for(let i=0;i<n;i++){
    const t=(i+.25)/n,root=path.getPointAt(t),axis=path.getTangentAt(t);
    const yaw=Math.atan2(axis.y,axis.x);
    for(const s of [-1,1]){
      const a=seed+i*2.71+s;
      leaves.push(leaf(root,yaw+s*(.72+.36*Math.cos(a)),a,scale));
    }
  }
  return {stem,leaves};
}

// Retain a woven strip's two faces and turned edges when viewed
// from the stairs. Let its free end twist away from the support.
function fillet(root,length,sign,seed){
  const tie=new TorusGeometry(.012,.004,5,10).rotateY(Math.PI/2)
    .translate(root.x,root.y,root.z);
  const cloth=new BoxGeometry(.021,length,.002,2,13,1),p=cloth.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=.5-p.getY(i)/length,x=p.getX(i),z=p.getZ(i);
    const a=.57*Math.sin(seed+7*t);
    p.setXYZ(i,root.x+sign*(.032*t+.008*Math.sin(t*8))+x*Math.cos(a)-z*Math.sin(a),
      root.y-length*t+x*t*.5,
      root.z+.012+.007*Math.sin(t*11)+x*Math.sin(a)+z*Math.cos(a));
  }
  cloth.computeVertexNormals();
  return [tie,cloth];
}

export function pinaxSprig(seed){
  // The cap's top is y=.2875. The twig rests on it in two places.
  const twig=shoot([[-.231,.299,.071],[-.182,.2917,.065],[-.095,.307,.072],
    [.013,.316,.069],[.116,.2917,.065],[.172,.301,.072]],.005,15,seed,.94);
  // The outer leaves fold over the short projecting lip.
  for(const blade of twig.leaves){
    const p=blade.attributes.position;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),z=p.getZ(i);
      const t=Math.max(0,.294-y);
      p.setY(i,y+t*.32);
      p.setZ(i,z+t*.62);
    }
    blade.computeVertexNormals();
  }
  return twig;
}

export function shoulderGarland(seed){
  // Wrap the ends over the projecting shoulders and carry the arc
  // across the flared stone front. Its edges stop inside the plinth.
  const hooks=[],sprigs=[],ribbons=[];
  for(const s of [-1,1]){
    const start=[s*.138,1.075,.119];
    const points=[[s*.158,1.036,-.047],[s*.157,1.088,-.05],[s*.156,1.106,-.031],
      [s*.151,1.106,.028],[s*.149,1.086,.066],start];
    hooks.push(new TubeGeometry(new CatmullRomCurve3(points.map(p=>new Vector3(...p))),20,.006,6));
    const twig=shoot([start,[s*.101,1.048,.119],[s*.046,1.029,.115],[0,1.022,.115]],
      .006,6,seed+s,.85);
    sprigs.push(twig);
    ribbons.push(...fillet(twig.stem.parameters.path.getPointAt(.27),.184+.019*s,s,seed+s));
  }
  return {hooks,sprigs,ribbons};
}

export function oliveWreath(seed){
  // Two bent shoots meet behind the hook. The central ring bears
  // on the bronze pin and the retaining eye prevents it sliding off.
  const sprigs=[],ribbons=[];
  for(const s of [-1,1]){
    const points=[];
    for(let i=0;i<=12;i++){
      const a=Math.PI*i/12;
      const r=.21+.007*Math.sin(4*a+seed+s)*Math.sin(a);
      points.push([s*r*Math.sin(a),-r*Math.cos(a),.06+.006*Math.sin(a*3)*s]);
    }
    const twig=shoot(points,.011,24,seed+2*s,1.22);
    sprigs.push(twig);
    ribbons.push(fillet(twig.stem.parameters.path.getPointAt(.051),.208-s*.026,s,seed-s));
  }
  const pin=new CylinderGeometry(.014,.018,.103,10).rotateX(Math.PI/2).translate(0,.1855,.05);
  const eye=new TorusGeometry(.026,.006,6,14).translate(0,.193,.096);
  return {sprigs,ribbons,pin,eye};
}
