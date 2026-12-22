import {RNG} from '../core/rng.js';
import {species} from '../plants/species.js';

const bladeProfile=Float32Array.from({length:257},(_,i)=>{
  const t=i/256;
  return Math.sin(Math.PI*t)**.68*(1.1-.2*t);
});

// A 2x2 atlas of sprays. Each cell covers about 52 x 80 cm of the
// scaffold. Rasterise paired leaves, a folded midrib and a tapered stem
// into colour, coverage and tangent-space normals in the same pass.
function oliveSprays(spreading,age){
  const size=256,n=size*2;
  const rgba=new Uint8ClampedArray(4*n*n),normal=new Uint8ClampedArray(rgba.length);
  const rng=new RNG('olive/'+spreading+'/'+age);
  for(let i=0;i<rgba.length;i+=4){
    rgba[i]=105;rgba[i+1]=117;rgba[i+2]=82;
    normal[i]=normal[i+1]=128;normal[i+2]=normal[i+3]=255;
  }
  for(let cell=0;cell<4;cell++){
    const left=(cell%2)*size,top=(cell>>1)*size;
    function draw(x,y,dx,dy,width,base,tone,blade){
      const length=Math.hypot(dx,dy),a=dx/length,b=dy/length;
      const x0=Math.max(4,Math.floor(x+Math.min(0,dx)-width-1));
      const y0=Math.max(4,Math.floor(y+Math.min(0,dy)-width-1));
      const x1=Math.min(251,x+Math.max(0,dx)+width+1);
      const y1=Math.min(255,y+Math.max(0,dy)+width+1);
      for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
        const t=((u-x)*a+(v-y)*b)/length;
        if(t<0||t>1)continue;
        const lateral=(v-y)*a-(u-x)*b;
        const r=width*(blade?bladeProfile[Math.round(t*256)]:1-.18*t);
        const opacity=Math.min(1,r+.56-Math.abs(lateral));
        if(opacity<=0)continue;
        const i=4*((v+top)*n+u+left);
        if(opacity*255<rgba[i+3])continue;
        const fold=lateral/(r+.5),vein=blade&&Math.abs(lateral)<.52;
        const value=tone*(.81+.27*t+.12*fold+(vein?.19:0));
        rgba[i]=base[0]*value;rgba[i+1]=base[1]*value;rgba[i+2]=base[2]*value;
        rgba[i+3]=255*opacity;
        const slope=vein?0:fold*.58;
        normal[i]=128-127*slope*b;normal[i+1]=128+127*slope*a;
        normal[i+2]=128+127*Math.sqrt(1-slope*slope);
      }
    }
    // Exposed older wood carries several unequal laterals, each with
    // its own bend. Reserve bare internodes around the inner forks.
    const branches=age==='young'?5:age==='veteran'?6:7;
    const bend=rng.range(-23,23),lean=rng.range(-48,48),sign=rng.sign();
    const [bark,silver,green]=[species.olive.bark,species.olive.silver,species.olive.leaf[2]].map(h=>[h>>16,h>>8&255,h&255]);
    const trunk=t=>[128+lean*t+bend*Math.sin(t*Math.PI),256-224*t];
    for(let j=0;j<=branches;j++){
      const side=(j%2?1:-1)*sign;
      const base=j?.13+.65*(j-1+rng.range(-.30,.30))/branches:0;
      const step=Math.floor(base*5),weight=base*5-step;
      const [px,py]=trunk(step/5),[qx,qy]=trunk((step+1)/5);
      const x=px+weight*(qx-px),y=py+weight*(qy-py);
      const dx=side*rng.range(50,97)-(x-128)*rng.range(.58,1.03);
      const dy=-Math.min(y-38,rng.range(38,143))*(j<3?(spreading?.74:.48):1);
      const arch=rng.range(-20,24),sweep=rng.range(-16,14);
      const curve=j?t=>[x+dx*t+sweep*Math.sin(t*Math.PI),y+dy*t+arch*Math.sin(t*Math.PI)]:trunk;
      // Interpolate the same drawn chords for every petiole socket.
      const at=t=>{
        const k=Math.floor(t*5),s=t*5-k;
        const [a,b]=curve(k/5),[c,d]=curve((k+1)/5);
        return [a+s*(c-a),b+s*(d-b)];
      };
      let [a,b]=at(0);
      for(let k=1;k<=5;k++){
        const [u,v]=at(k/5);
        draw(a,b,u-a,v-b,(j?1.95:3.35)*(1-.126*k),bark,1,false);
        a=u;b=v;
      }
      const pairs=j?Math.ceil(Math.hypot(dx,dy)/(spreading?10.1:9.2)):14;
      const phase=rng.range(0,Math.PI),bare=j?rng.range(.09,.36):.32;
      for(let k=0;k<pairs;k++){
        const f=bare+(.99-bare)*(k+rng.range(-.34,.34))/pairs;
        if(k>1&&k<pairs-2&&rng.chance(.09))continue;
        const [u,v]=at(f),[tx,ty]=at(f+.015);
        // Rotate the pair around its local tangent, then project to
        // the card. Some leaves turn edge-on, exposing the pale back.
        const turn=phase+k*Math.PI*.5+.68*f;
        const spread=Math.abs(Math.cos(turn));
        const angle=Math.atan2(ty-v,tx-u);
        for(const dir of [-1,1]){
          const reach=(spreading?rng.range(23,29):rng.range(17,23))*(1-.16*f**4);
          const pitch=angle+dir*(.19+1.06*spread)*rng.range(.58,1.24);
          const length=reach*(.76+.24*spread);
          const width=(spreading?rng.range(3.42,4.62):rng.range(2.59,3.53))*(.55+.45*spread);
          draw(u,v,length*Math.cos(pitch),length*Math.sin(pitch),width,
            rng.chance(.18+.13*f)?silver:green,rng.range(.86,1.19),true);
        }
      }
    }
  }
  return {rgba:new Uint8Array(rgba.buffer),normal:new Uint8Array(normal.buffer)};
}

// Bake the silhouette of the same folded sprays along three diameters
// plus a plan view. Share the four-view frame with the pine LOD cards.
function profiles({p,uv,index,frame},maps,cutoffs){
  const {cx,cy,cz,width,height,views}=frame;
  const side=128,n=2*side,resolution=512;
  const x=new Float32Array(p.length/3),y=new Float32Array(p.length/3);
  const blank=new Uint8Array(n*n*4);
  for(let i=0;i<blank.length;i+=4){blank[i]=106;blank[i+1]=117;blank[i+2]=81;}
  for(const map of maps)map.far=blank.slice();
  for(const [k,[dx,dz]] of [...views,[1,0]].entries()){
    const u0=k%2*side,v0=(k>>1)*side;
    for(let i=0;i<x.length;i++){
      const px=p[3*i]-cx,pz=p[3*i+2]-cz;
      x[i]=side*(.5+.952*(px*dx+pz*dz)/width);
      y[i]=side*(.5-.952*(k===3?pz/width:(p[3*i+1]-cy)/height));
    }
    for(let i=0;i<index.length;i+=3){
      const a=index[i],b=index[i+1],c=index[i+2];
      const x1=x[b]-x[a],x2=x[c]-x[a],y1=y[b]-y[a],y2=y[c]-y[a];
      const det=x1*y2-x2*y1;
      if(Math.abs(det)<.001)continue;
      const lo=Math.max(3,Math.ceil(Math.min(x[a],x[b],x[c])));
      const hi=Math.min(side-4,Math.max(x[a],x[b],x[c]));
      const top=Math.max(3,Math.ceil(Math.min(y[a],y[b],y[c])));
      const bottom=Math.min(side-4,Math.max(y[a],y[b],y[c]));
      for(let j=top;j<=bottom;j++)for(let h=lo;h<=hi;h++){
        const q=((h-x[a])*y2-(j-y[a])*x2)/det,r=((j-y[a])*x1-(h-x[a])*y1)/det;
        if(q<0||r<0||q+r>1)continue;
        const s=Math.floor(resolution*((1-q-r)*uv[2*a]+q*uv[2*b]+r*uv[2*c]));
        const t=Math.floor(resolution*((1-q-r)*uv[2*a+1]+q*uv[2*b+1]+r*uv[2*c+1]));
        const src=4*(t*resolution+s),dst=4*((v0+j)*n+u0+h);
        for(let m=0;m<maps.length;m++){
          const {rgba,far}=maps[m];
          if(rgba[src+3]<cutoffs[m])continue;
          far[dst]=rgba[src];far[dst+1]=rgba[src+1];far[dst+2]=rgba[src+2];far[dst+3]=255;
        }
      }
    }
  }
}

// All ages in a planting frame share projection coordinates. Rasterise
// the triangles once, sampling the different age masks at each pixel.
export function olivePixels({spreading,ages,projection}){
  const maps=ages.map(({age})=>oliveSprays(spreading,age));
  const far=maps.filter((_,i)=>ages[i].distant);
  // The sparsest young form occupies only about 14% of a shoot cell.
  // Keep its antialiased edge at the same cutoff as the close material
  // when projecting to the 128 px silhouettes. Denser forms overlap.
  const cutoffs=ages.filter(a=>a.distant).map(a=>!spreading&&a.age==='young'?37:116);
  if(far.length)profiles(projection,far,cutoffs);
  return maps;
}
