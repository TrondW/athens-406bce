import {CatmullRomCurve3,CylinderGeometry,LatheGeometry,Quaternion,
  TubeGeometry,Vector2,Vector3} from 'three';

const turn=(points,n=32)=>new LatheGeometry(points.map(p=>new Vector2(...p)),n);

// Support the foot on the cut face of a clay chuck. The painted roundel
// is the hollow of the cup itself, with its edge at the rolled lip.
export function paintersCup(x,y,z){
  const tilt=.38,yaw=.31,height=.036;
  const mount=g=>g.rotateZ(tilt).rotateY(yaw).translate(x,y+height,z);
  const chuck=turn([[0,0],[.072,0],[.074,.006],[.061,height],[0,height]]);
  const p=chuck.attributes.position;
  for(let i=0;i<p.count;i++){
    if(p.getY(i)>.02)p.setY(i,height+Math.tan(tilt)*p.getX(i));
  }
  chuck.computeVertexNormals();
  chuck.rotateY(yaw).translate(x,y,z);
  return {chuck,...cupParts(mount,.158)};
}

function cupParts(mount,tip){
  const body=mount(turn([[0,0],[.048,0],[.048,.006],[.038,.012],[.023,.016],
    [.018,.027],[.018,.045],[.025,.054],[.058,.064],[.092,.075],
    [.117,.087],[.131,.103],[.136,.114],[.135,.118],[.131,.118],[.128,.114]]));
  const tondo=turn([[.128,.114],[.119,.103],[.106,.091],[.082,.083],
    [.058,.074],[.026,.069],[0,.068]]);
  const {position,uv}=tondo.attributes;
  for(let i=0;i<position.count;i++)
    uv.setXY(i,.5+position.getX(i)/.256,.5-position.getZ(i)/.256);
  mount(tondo);
  const handles=[];
  for(const s of [-1,1]){
    const curve=new CatmullRomCurve3([[-.04,.087,.109],[-.041,.093,.138],
      [0,.108,tip],[.041,.093,.138],[.04,.087,.109]]
      .map(([x,y,z])=>new Vector3(x,y,z*s)));
    handles.push(mount(new TubeGeometry(curve,16,.006,7)));
  }
  return {body,tondo,handles};
}

// The loop of a hanging cup needs a little more space above the rim.
// Rest its inside edge on the peg, with the foot against the plaster.
export function hangingCup(x,pinRadius){
  const tip=.171,scale=.88,centre=pinRadius-(tip-.006)*scale;
  return cupParts(g=>g.scale(scale,scale,scale).rotateX(Math.PI/2).translate(x,centre,.0004),tip);
}

// Keep the binding and bristles on the same axis as the reed. Three
// brushes lean out against the lip. The others lie flat on the bench.
export function paintersBrushes(x,y,z){
  const cx=x+.16,cz=z+.14,base=.018;
  const rinse=turn([[0,0],[.043,0],[.058,.041],[.054,.095],
    [.053,.1],[.044,.1],[.043,.091],[.038,.026],[.031,base],[0,base]],24)
    .translate(cx,y,cz);
  function brush(start,axis,length,red){
    axis.normalize();
    const turn=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis);
    const place=(g,h)=>g.translate(0,h,0).applyQuaternion(turn).translate(...start.toArray());
    const reed=place(new CylinderGeometry(.0055,.0055,length,8),length/2);
    const binding=place(new CylinderGeometry(.006,.006,.014,8),length-.001);
    const hair=place(new LatheGeometry([[.0052,0],[.0057,.008],[.004,.019],[.0008,.033],[0,.034]]
      .map(p=>new Vector2(...p)),8),length+.004);
    return {reed,binding,hair,red};
  }
  const brushes=[];
  for(const [i,a] of [.47,2.54,4.77].entries()){
    const u=Math.cos(a),v=Math.sin(a);
    brushes.push(brush(new Vector3(cx+.019*u,y+base+.001,cz+.019*v),
      new Vector3(.237*u,1,.237*v),[.271,.302,.248][i],i===2));
  }
  for(const [i,[u,v,slope,len]] of [[-.064,.048,-.038,.204],[-.036,.054,-.016,.219],
    [-.009,.061,.053,.209]].entries())
    brushes.push(brush(new Vector3(x+u,y+.0055,z+v),new Vector3(slope,.002,1),len,i===1));
  return {rinse,brushes};
}
