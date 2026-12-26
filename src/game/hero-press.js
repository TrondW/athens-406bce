// Where his things and his cloth would be in one place the cloth gives way: the picture of its net (hero-cloth-solver.js) is
// changed after the solver has made it and before it is drawn. The solver knows nothing of it, and makes a new one in the next
// picture. So nothing here can shake the cloth, and nothing here can tear it.
//
//   netOf(mesh) → {data, wide, high, picture, at} or null      the knots, four numbers each, in the space of root
//   new Press(root)
//     .net(name)                                     the net of 'chiton' or 'hero-mantle' that he wears now, or null
//     .clear(net, o, u, v, w, box, lo, face)         no knot may stand lower along w than face(a, b): a, b are its way from o along
//                                                    u and v. box: [a from, to, b from, to]. What is lower than lo is another part
//                                                    of the cloth and stays. Slopes in face() keep the cloth whole. → how many
//     .round(net, o, n, r, v, size, height, in_)     the cloth goes round a thing that hangs at his side
//     .free()                                        first of all in each picture: undoes what the last one did to a cloth that rests
//     .behind(net, id, thing, body)                  what he holds before him: the cloth stays between it and him
//   BELLIES   how thick each thing is that he holds before him: [axis x, z, [[height, radius]…]] in its own space
import {Vector3} from 'three';

export function netOf(mesh){
  if(!mesh||mesh.isSkinnedMesh||!mesh.geometry.attributes.aThread)return null;const s={uniforms:{},vertexShader:'',fragmentShader:''};mesh.customDepthMaterial?.onBeforeCompile?.(s);
  const picture=s.uniforms.uNet?.value,i=picture?.image;return i?.data?{data:i.data,wide:i.width,high:i.height,picture,at:mesh.geometry.attributes.aThread.array}:null;
}
export const BELLIES={
  hydria:[-.100,-.155,[[-.265,.074],[-.240,.062],[-.180,.116],[-.100,.160],[-.030,.182],[.020,.150],[.060,.080],[.140,.058],[.180,.092]]],
  pot:[0,0,[[-.178,.065],[-.149,.054],[-.130,.068],[-.086,.104],[-.026,.1155],[.040,.0935],[.086,.050],[.168,.068],[.206,.030]]],
  coals:[0,0,[[-.105,.068],[-.035,.106],[.015,.114],[.066,.110]]],
  lump:[0,0,[[-.080,.050],[-.060,.078],[-.030,.094],[0,.097],[.040,.086],[.082,.060]]],
  oil:[0,0,[[-.235,.058],[-.170,.080],[-.090,.120],[-.030,.145],[.070,.139],[.120,.110],[.170,.068],[.240,.056]]],
};
const o=new Vector3(),u=new Vector3(),v=new Vector3(0,1,0),w=new Vector3();
export class Press{
  constructor(root){this.root=root;this.known=new Map();this.was=new Float32Array(7*1024);this.of=[];this.n=0}
  /** A cloth at rest is not solved anew. Before anybody reads it again it is as it was: no dent stays where a thing was, none grows. */
  free(){
    const {was,of}=this;for(let k=this.n-1;k>=0;k--){const r=7*k,o=was[r],d=of[k].data;if(d[o]===was[r+4]&&d[o+1]===was[r+5]&&d[o+2]===was[r+6]){d[o]=was[r+1];d[o+1]=was[r+2];d[o+2]=was[r+3];of[k].picture.needsUpdate=true}}this.n=0;
  }
  net(name){
    let m=null;for(const c of this.root.children)if(c.name===name&&c.visible)m=c;if(!m)return null;
    let n=this.known.get(name);if(n?.mesh!==m||!n.net){n={mesh:m,net:netOf(m)};this.known.set(name,n)}return n.net;
  }
  clear(net,o,u,v,w,[a0,a1,b0,b1],lo,face){
    const {data}=net,L=data.length;let n=0;
    for(let i=0;i<L;i+=4){
      const y=data[i+1];if(y<.05)continue;const x=data[i]-o.x,Y=y-o.y,z=data[i+2]-o.z,a=x*u.x+Y*u.y+z*u.z;if(a<a0||a>a1)continue;const b=x*v.x+Y*v.y+z*v.z;if(b<b0||b>b1)continue;
      const c=x*w.x+Y*w.y+z*w.z;if(c<lo)continue;const by=face(a,b)-c;if(by<=0)continue;this.move(net,i,by*w.x,by*w.y,by*w.z);n++;
    }
    if(n)net.picture.needsUpdate=true;return n;
  }
  /**
   * Round a thing that hangs at his side: the cloth goes round it, outside and behind it. n: away from him, r: backwards, v: up;
   * [half as thick, half as wide], [from, to] in height. What lies nearer to him than `in_` runs under it and stays.
   */
  round(net,o,n,r,v,[A,C],[b0,b1],in_){
    const {data}=net,L=data.length;let m=0;A-=in_;
    for(let i=0;i<L;i+=4){
      const y=data[i+1];if(y<.05)continue;const x=data[i]-o.x,Y=y-o.y,z=data[i+2]-o.z,a=x*n.x+Y*n.y+z*n.z-in_;if(a<0||a>A)continue;const c=x*r.x+Y*r.y+z*r.z;if(c>C||c<-C)continue;const b=x*v.x+Y*v.y+z*v.z,s=1-7*Math.max(0,b0-b,b-b1);if(s<=0)continue;
      const q=Math.hypot(a/A,c/C);if(q>=s)continue;const k=q>.05?s/q-1:0,soft=Math.min(1,a/.03),ea=(k?a*k:A*s)*soft,ec=c*k*soft;this.move(net,i,ea*n.x+ec*r.x,ea*n.y+ec*r.y,ea*n.z+ec*r.z);m++;
    }
    if(m)net.picture.needsUpdate=true;return m;
  }
  move(net,i,x,y,z){
    const {data}=net,{was}=this,r=7*this.n,keep=r<was.length;if(keep){was[r]=i;was[r+1]=data[i];was[r+2]=data[i+1];was[r+3]=data[i+2]}
    data[i]+=x;data[i+1]+=y;data[i+2]+=z;if(keep){was[r+4]=data[i];was[r+5]=data[i+1];was[r+6]=data[i+2];this.of[this.n++]=net}
  }
  behind(net,id,thing,body){
    const [ax,az,wall]=BELLIES[id];o.set(ax,0,az).applyQuaternion(thing.quaternion).add(thing.position);w.set(body.x-o.x,0,body.z-o.z).normalize();u.set(w.z,0,-w.x);
    const lo=wall[0][0],hi=wall.at(-1)[0],n=wall.length-1;let most=0;for(const q of wall)most=Math.max(most,q[1]);
    return this.clear(net,o,u,v,w,[-most-.07,most+.07,lo-.07,hi+.07],-.40,(a,b)=>{
      // How wide it is at this height; above and below it the wall leans back towards nobody.
      let k=0;while(k<n-1&&b>wall[k+1][0])k++;const f=Math.min(1,Math.max(0,(b-wall[k][0])/(wall[k+1][0]-wall[k][0]))),r=wall[k][1]+(wall[k+1][1]-wall[k][1])*f+AIR,d=Math.abs(a),off=Math.max(0,b-hi,lo-b);
      return (d<r?Math.sqrt(r*r-d*d):-(d-r)*3.2)-off*3.2;
    });
  }
}
/** The cloth is drawn 8 mm nearer to the lens than it is: so much more air it needs behind a thing. */
const AIR=.014;
