import {Vector3} from 'three/webgpu';

// A branch shed years ago leaves a hollow inside an uneven lip of living
// wood. Follow the actual trunk triangles, including their diagonal. The
// outer rim runs into the bark and only the middle ridges stand proud.
export function woundWood({axis,positions,vertex,indices,x,z}){
  const read=i=>new Vector3().fromArray(positions,i*3).sub(new Vector3(x,0,z));
  const sides=44,stride=sides+1;
  function sample(u,v){
    const col=Math.floor(u),row=Math.floor(v);
    const du=u-col,dv=v-row;
    const i=row*stride+((col%sides)+sides)%sides;
    const b=read(i+1),c=read(i+stride);
    if(du+dv<=1)return read(i).multiplyScalar(1-du-dv).addScaledVector(b,du).addScaledVector(c,dv);
    return read(i+stride+1).multiplyScalar(du+dv-1).addScaledVector(b,1-dv).addScaledVector(c,1-du);
  }
  function scar(row,bearing,w,h,tilt){
    let at=0,best=-Infinity;
    const direction=new Vector3(Math.sin(bearing),0,-Math.cos(bearing));
    for(let k=0;k<sides;k++){
      const radius=read(row*stride+k).sub(axis[row]);
      const facing=radius.normalize().dot(direction);
      if(facing>best){at=k;best=facing;}
    }
    const point=(u,v,rise)=>{
      const p=sample(at+u+v*tilt,row+v);
      const centre=axis[Math.floor(row+v)].clone().lerp(axis[Math.ceil(row+v)],(row+v)%1);
      return p.addScaledVector(p.clone().sub(centre).normalize(),rise);
    };
    const loops=[
      [1.10,-.018,0x6c604c],[.91,.012,0x796956],[.73,.031,0x968675],
      [.56,.036,0x806e59],[.49,.022,0x554638],[.39,.013,0x3c3024],[.22,.009,0x392e21]
    ];
    const n=27;
    let last;
    for(const [radius,y,colour] of loops){
      let first;
      for(let k=0;k<n;k++){
        const a=k*Math.PI*2/n;
        const r=radius*(1+.084*Math.sin(3*a+row)+.058*Math.sin(5*a));
        const u=w*r*Math.cos(a),v=h*r*Math.sin(a);
        const p=point(u,v,y*(1+.16*Math.cos(4*a+row)));
        const j=vertex(p,colour,.86+.18*Math.sin(7*a+.29*row),-2.7-v*.05,1.6+u*.048);
        if(!k)first=j;
        if(last!==undefined){
          const next=(k+1)%n;
          indices.push(last+k,j,last+next,last+next,j,first+next);
        }
      }
      last=first;
    }
    const core=vertex(point(0,0,.008),0x362a20,.76,-2.7,1.6);
    for(let k=0;k<n;k++)indices.push(last+k,core,last+(k+1)%n);
  }
  scar(11,.42,1.43,1.89,.28);
  scar(14,-1.36,1.02,1.18,-.29);
  scar(8,2.53,1.27,2.02,.42);
}
