// Running mouldings with real relief: lotus and palmette, egg and dart,
// Lesbian leaf, plait with glass beads, bead and reel, and the painted
// Doric leaf, key and sima ornament. One baked sheet (pipeline/ornament_bands.py)
// serves every monument, so each needs a single draw. Strips have a curved
// section and mitred corners. Motifs: Paton et al., The Erechtheum (1927);
// Penrose, Principles of Athenian Architecture (1888). Paint: conjectural.
// Hollows that the sheet cannot know of (the depth of a coffer, the shade
// under an abacus) are held in the corner colours.
import {at as addressOf} from '../core/address.js';
import {BufferGeometry,Float32BufferAttribute,Matrix3,Mesh,MeshStandardMaterial,RepeatWrapping,
  SRGBColorSpace,TextureLoader,Uint8BufferAttribute,Vector2,Vector3} from 'three';

const N=2048,TALL=2560;
// name: first pixel row from the top, height, repeats across the sheet
export const bandRows=Object.freeze({
  anthemion:[0,512,3], sima:[524,288,6], egg:[824,256,12], star:[1092,256,8],
  kyma:[1360,160,16], guilloche:[1532,160,8], leaf:[1704,112,32], key:[1828,112,16], bead:[1952,80,16],
  eggblue:[2044,256,12], heaven:[2312,128,8], plain:[2452,96,1],
});
// The flat colours in the last row.
const swatches=['marble','red','blue','green','gold','dark','ochre','bronze'];
/** Natural length of one repeat for a band of this height. */
export const bandPitch=(kind,height)=>height*(N/bandRows[kind][2])/bandRows[kind][1];

// Sections from the lower edge to the upper one, as [projection, rise] of 1.
const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
export const sections={
  flat:[[0,0],[0,1]],
  ovolo:arc(6,t=>[Math.sin(t*Math.PI/2)**.9,t**1.12]),
  cyma:arc(8,t=>[t-Math.sin(2*Math.PI*t)/(2*Math.PI)*.9,t]),
  sima:arc(8,t=>[t+Math.sin(2*Math.PI*t)/(2*Math.PI)*.7,t]),
  beak:[[0,0],[.62,.05],[.86,.18],[1,.42],[1,1]],
  torus:arc(8,t=>[Math.sin(t*Math.PI),.5-.5*Math.cos(t*Math.PI)]),
  // The same for a small moulding overhead, with fewer facets.
  egg:arc(4,t=>[Math.sin(t*Math.PI/2)**.9,t**1.12]),
  pearl:arc(4,t=>[Math.sin(t*Math.PI),.5-.5*Math.cos(t*Math.PI)]),
};

let shared;
export function ornamentMaterial(){
  if(shared)return shared;
  const m=shared=new MeshStandardMaterial({color:0xffffff,roughness:.62,vertexColors:true});
  m.name='ornament-bands';
  if(!globalThis.document?.createElementNS)return m;
  const loader=new TextureLoader();
  const load=(key,srgb)=>{
    const t=loader.load(addressOf(new URL('../data/finishes/ornament-'+key+'.webp',import.meta.url).href));
    t.wrapS=RepeatWrapping;t.anisotropy=8;
    if(srgb)t.colorSpace=SRGBColorSpace;
    return t;
  };
  m.map=load('colour',true);
  m.normalMap=load('normal');
  m.normalScale=new Vector2(1,1);
  m.roughnessMap=m.metalnessMap=load('arm');
  m.roughness=1;m.metalness=1;
  return m;
}

export class Bands{
  /** view: 'near' has every section and flower in relief; 'mid' keeps the steps, but gives each moulding a
   *  single fold, with its relief in the light alone; 'far' has the ornament on plain shapes. */
  constructor({view='near'}={}){
    this.p=[];this.n=[];this.uv=[];this.index=[];this.open=[];
    this.coarse=view==='far';this.light=view!=='near';
  }
  /** Rows of [x,y,z] with normals; u runs along, v up the section. ao: how open the lower and the upper edge lie. */
  sheet(rows,ao=[1,1]){
    const first=this.p.length/3,w=rows[0].length;
    for(const [j,row] of rows.entries())for(const [p,n,u,v] of row){
      this.p.push(...p);this.n.push(...n);this.uv.push(u,v);
      this.open.push(ao[0]+(ao[1]-ao[0])*j/(rows.length-1));
    }
    for(let j=1;j<rows.length;j++)for(let i=1;i<w;i++){
      const a=first+(j-1)*w+i-1,b=a+1,c=a+w,d=c+1;
      this.index.push(a,b,d,a,d,c);
    }
  }
  section(kind,name,height,depth){
    const drawn=sections[name],[from,to]=[drawn[0],drawn.at(-1)];
    // From afar a round string stands before its bed as a flat strip.
    const lift=from[0]===to[0]&&drawn.length>2?1:0;
    const few=!this.coarse&&drawn.length>3?[from,drawn[drawn.length>>1],to]:[[from[0]+lift,from[1]],[to[0]+lift,to[1]]];
    const points=(this.light?few:drawn).map(([o,y])=>[o*depth,y*height]);
    const [top,px]=bandRows[kind],run=[0];
    for(let i=1;i<points.length;i++)run.push(run[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
    const total=run.at(-1),inset=.6;
    return points.map(([o,y],i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
      return {o,y,no:(b[1]-a[1])/l,ny:-(b[0]-a[0])/l,
        v:1-(top+px-inset-(px-2*inset)*run[i]/total)/TALL,total};
    });
  }
  /** A straight strip. at: middle of its lower edge. t: along, up: across, out: facing (unit vectors,
   *  t x up = out). start/end: extra length per metre of projection, 1 for an outer mitre, -1 inner.
   *  skew: extra length per metre of height at both ends, for door frames mitred in their own plane. */
  strip(kind,at,t,up,out,length,height,{shape='flat',depth=0,start=0,end=0,skew=0,pitch=0,ao}={}){
    const s=this.section(kind,shape,height,depth);
    const count=Math.max(1,Math.round(length/(pitch||bandPitch(kind,s[0].total))));
    this.sheet(s.map(({o,y,no,ny,v})=>[[-1,start],[1,end]].map(([side,k])=>{
      const l=side*(length/2+k*o+skew*y);
      return [at.map((q,i)=>q+l*t[i]+y*up[i]+o*out[i]),out.map((q,i)=>q*no+up[i]*ny),
        l/length*count/bandRows[kind][2],v];
    })),ao);
  }
  /** A level strip. (x,z) is its middle at the lower edge, facing outwards at yaw (0 = +Z). */
  run(kind,x,y,z,yaw,length,height,o={}){
    const c=Math.cos(yaw),q=Math.sin(yaw);
    this.strip(kind,[x,y,z],[c,0,-q],[0,1,0],[q,0,c],length,height,o);
  }
  /** Three sides of a door or window frame. Its opening is 2*half by top, in the plane facing +Z.
   *  gap: distance of the band from the opening. */
  frame(kind,half,top,z,gap,height,o={}){
    const h=top+gap;
    this.strip(kind,[half+gap,h/2,z],[0,-1,0],[1,0,0],[0,0,1],h,height,{...o,skew:0});
    this.strip(kind,[-half-gap,h/2,z],[0,1,0],[-1,0,0],[0,0,1],h,height,{...o,skew:0});
    this.strip(kind,[0,h,z],[1,0,0],[0,1,0],[0,0,1],2*(half+gap),height,{...o,skew:1});
  }
  /** Move everything added by fn into another frame. */
  within(matrix,fn){
    const from=this.p.length;
    fn(this);
    const v=new Vector3(),q=new Matrix3().getNormalMatrix(matrix);
    for(let i=from;i<this.p.length;i+=3){
      v.fromArray(this.p,i).applyMatrix4(matrix).toArray(this.p,i);
      v.fromArray(this.n,i).applyMatrix3(q).normalize().toArray(this.n,i);
    }
  }
  /** Round a rectangle, with mitred corners. sides: any of 'e','w' (±x), 'n','s' (±z). */
  around(kind,x,y,z,w,d,height,o={}){
    const has=k=>!o.sides||o.sides.includes(k);
    const at=(k,a,b,...r)=>{if(has(k))this.run(kind,...r,height,{...o,start:has(a)?1:0,end:has(b)?1:0});};
    at('n','w','e',x,y,z+d/2,0,w);
    at('s','e','w',x,y,z-d/2,Math.PI,w);
    at('e','n','s',x+w/2,y,z,Math.PI/2,d);
    at('w','s','n',x-w/2,y,z,-Math.PI/2,d);
  }
  /** Round a drum. radius is that of the lower edge. */
  drum(kind,x,y,z,radius,height,{shape='flat',depth=0,taper=0,segments=40,count=0,phase=0,ao}={}){
    if(this.light)segments=this.coarse?12:Math.min(segments,20);
    const s=this.section(kind,shape,height,depth);
    const n=count||Math.max(3,Math.round(2*Math.PI*radius/bandPitch(kind,s[0].total)));
    this.sheet(s.map(({o,y:h,no,ny,v})=>Array.from({length:segments+1},(_,i)=>{
      const a=phase+i/segments*Math.PI*2,r=radius+o+taper*h/height,sa=Math.sin(a),ca=Math.cos(a);
      return [[x+r*sa,y+h,z+r*ca],[no*sa,ny,no*ca],i/segments*n/bandRows[kind][2],v];
    })),ao);
  }
  /** Along a curve. f(u), u from 0 to 1, gives a point of the lower edge, up and out (unit vectors, t x up = out). */
  along(kind,f,n,height,{shape='flat',depth=0,count=1,ao}={}){
    const s=this.section(kind,shape,height,depth);
    if(this.coarse)n=Math.max(4,Math.round(n/3));
    const frames=Array.from({length:n+1},(_,i)=>f(i/n));
    this.sheet(s.map(({o,y,no,ny,v})=>frames.map(({at,up,out},i)=>[at.map((q,k)=>q+y*up[k]+o*out[k]),
      out.map((q,k)=>q*no+up[k]*ny),i/n*count/bandRows[kind][2],v])),ao);
  }
  /** Round a level polygon of [x,z] in the order of a clock seen from above; the path is the foot of
   *  the section. The ornament runs on over soft bends and starts afresh at every corner. */
  girdle(kind,path,y,height,{shape='flat',depth=0,ao}={}){
    const n=path.length,s=this.section(kind,shape,height,depth);
    // Outward normal and length of the side that begins at each point.
    const side=path.map((p,i)=>{const q=path[(i+1)%n],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,(p[0]-q[0])/l,l];});
    const turn=i=>{const a=side[(i+n-1)%n],b=side[i%n];return a[0]*b[0]+a[1]*b[1];};
    const corners=[...side.keys()].filter(i=>turn(i)<.8);
    corners.forEach((from,k)=>{
      // Seen from outside the strip runs against the clock.
      const row=[];let length=0;
      for(let i=corners[k+1]??corners[0]+n,last=i;i>=from;i--){
        const a=side[(i+n-1)%n],b=side[i%n],f=1/(1+turn(i)),m=[(a[0]+b[0])*f,(a[1]+b[1])*f];
        row.push({at:path[i%n],m,face:i===last?a:i===from?b:m,l:length});
        length+=i>from?a[2]:0;
      }
      const count=Math.max(1,Math.round(length/bandPitch(kind,s[0].total)))/bandRows[kind][2];
      this.sheet(s.map(({o,y:h,no,ny,v})=>row.map(({at,m,face,l})=>
        [[at[0]+m[0]*o,y+h,at[1]+m[1]*o],[face[0]*no,ny,face[1]*no],l/length*count,v])),ao);
    });
  }
  /** One square panel facing down (coffer lid) at height y. sky: the star or flower of a deep coffer. */
  lid(x,y,z,w,d,cell=0,{sky=false,ao=1}={}){
    const [top,px,rows]=bandRows[sky?'heaven':'star'],rep=sky?2*rows:rows;
    const u0=cell/rep,u1=(cell+1)/rep,v0=1-(top+px-.6)/TALL,v1=1-(top+.6)/TALL;
    const k=this.p.length/3;
    for(const [a,b,u,v] of [[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]]){
      this.p.push(x+a*w/2,y,z+b*d/2);this.n.push(0,-1,0);this.uv.push(u,v);this.open.push(ao);
    }
    this.index.push(k,k+1,k+2,k,k+2,k+3);
  }
  /** Where a colour of the last row lies on the sheet, a and b metres into it. */
  tone(name,a=0,b=0){
    const i=swatches.indexOf(name),[top,px]=bandRows.plain,m=.36;
    return [(i+.08+.84*Math.min(1,Math.abs(a)*m))/8,1-(top+px-6-(px-12)*Math.min(1,Math.abs(b)*4*m))/TALL];
  }
  /** One flat face of a single colour. Corners run anticlockwise for its viewer; ao for each. */
  flat(name,corners,ao=1){
    const [a,b]=corners,d=corners.at(-1),e=[0,1,2].map(i=>b[i]-a[i]),f=[0,1,2].map(i=>d[i]-a[i]);
    const n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1,k=this.p.length/3;
    const el=Math.hypot(...e)||1;
    corners.forEach((c,i)=>{
      const r=[0,1,2].map(j=>c[j]-a[j]),along=(r[0]*e[0]+r[1]*e[1]+r[2]*e[2])/el;
      const across=Math.sqrt(Math.max(0,r[0]**2+r[1]**2+r[2]**2-along**2));
      this.p.push(...c);this.n.push(...n.map(v=>v/l));this.uv.push(...this.tone(name,along,across));
      this.open.push(typeof ao==='number'?ao:ao[i]);
    });
    for(let i=2;i<corners.length;i++)this.index.push(k,k+i-1,k+i);
  }
  /** A curved face of a single colour. f(u,v) gives its points for u and v from 0 to 1, u x v pointing outwards. */
  patch(name,f,nu,nv,ao=()=>1){
    const first=this.p.length/3,e=1e-3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const u=i/nu,v=j/nv,slope=(u,v)=>{
        const [a,b,c,d]=[f(Math.max(0,u-e),v),f(Math.min(1,u+e),v),f(u,Math.max(0,v-e)),f(u,Math.min(1,v+e))];
        const x=[0,1,2].map(k=>b[k]-a[k]),y=[0,1,2].map(k=>d[k]-c[k]);
        return [x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
      };
      // Where an edge runs together in a point, the slope a little further in.
      let n=slope(u,v),l=Math.hypot(...n);
      if(l<1e-10){n=slope(.98*u+.01,.96*v+.02);l=Math.hypot(...n)||1;}
      this.p.push(...f(u,v));this.n.push(...n.map(q=>q/l));this.uv.push(...this.tone(name,u*.2,v*.2));this.open.push(ao(u,v));
    }
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=first+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;
      this.index.push(a,b,d,a,d,c);
    }
  }
  /** Carved work built elsewhere, in one colour. Its aux.x tells how deep a point lies in a hollow. */
  add(carving,name){
    const {position:p,normal:n,aux}=carving.attributes,first=this.p.length/3,uv=this.tone(name,.05,.02);
    for(let i=0;i<p.count;i++){
      this.p.push(p.getX(i),p.getY(i),p.getZ(i));this.n.push(n.getX(i),n.getY(i),n.getZ(i));
      this.uv.push(...uv);this.open.push(1-.6*(aux?.getX(i)??0));
    }
    for(let i=0;i<carving.index.count;i++)this.index.push(first+carving.index.getX(i));
  }
  geometry(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new Float32BufferAttribute(this.n,3));
    g.setAttribute('uv',new Float32BufferAttribute(this.uv,2));
    // Light that has touched marble on its way into a hollow comes back warmer.
    g.setAttribute('color',new Uint8BufferAttribute(this.open.flatMap(a=>[a**.88,a,a**1.12].map(v=>Math.round(255*Math.min(1,v)))),3,true));
    g.setIndex(this.index);
    return g;
  }
  mesh(name){
    const m=new Mesh(this.geometry(),ornamentMaterial());
    m.name=name+':ornament-bands';
    m.castShadow=false;m.receiveShadow=true;
    Object.assign(m.userData,{noMerge:true,castShadow:false});
    return m;
  }
}
