// What is tied round his waist: a ship's cord in two turns, a strap of hide with a ring, or a woven belt with tassels.
// The loop goes with the hips (skinned); the ends lie on the skirt and ride on its net (hero-loom.js), so they swing
// with the cloth and never through it.
//
//   beltShape(cloth, make) → {loop: BufferGeometry in the stance of the drape, ends: vertices for cloth.graft()}
//   beltLook(make, net?) → material; net: the uniforms of the cloth, for the ends
import * as T from 'three';
import {NET} from './hero-loom.js';

/** Round tube or flat strap along `path` (points), `flat(i)` the direction out of the cloth there. */
class Mesh{
  constructor(){this.p=[];this.n=[];this.uv=[];this.ix=[]}
  sweep(path,out,{wide,thick,turn=0,round=false,closed=false,from=0,taper=0}){
    const k=round?7:8,start=this.p.length/3,m=path.length,sec=[];
    for(let j=0;j<k;j++){if(round){const a=j/k*2*Math.PI;sec.push([Math.cos(a)*wide/2,Math.sin(a)*thick/2,Math.cos(a),Math.sin(a),j/k])}}
    if(!round){const w=wide/2,h=thick/2,b=Math.min(h,.0011);for(const [x,y,nx,ny,v] of [[-w+b,h,-.2,1,.04],[w-b,h,.2,1,.96],[w,h-b,1,.3,1],[w,-h+b,1,-.3,1],[w-b,-h,.2,-1,.96],[-w+b,-h,-.2,-1,.04],[-w,-h+b,-1,-.3,0],[-w,h-b,-1,.3,0]])sec.push([x,y,nx,ny,v])}
    let run=from;const t=new T.Vector3(),o=new T.Vector3(),s=new T.Vector3();
    for(let i=0;i<=m-(closed?0:1);i++){
      const q=i%m,a=path[closed?(q+m-1)%m:Math.max(0,q-1)],b=path[closed?(q+1)%m:Math.min(m-1,q+1)];if(i)run+=path[q].distanceTo(path[(i-1)%m]);t.copy(b).sub(a).normalize();o.copy(out[q]).addScaledVector(t,-out[q].dot(t)).normalize();s.crossVectors(o,t).normalize();
      const c=Math.cos(turn),z=Math.sin(turn),sx=s.x*c+o.x*z,sy=s.y*c+o.y*z,sz=s.z*c+o.z*z,ox=o.x*c-s.x*z,oy=o.y*c-s.y*z,oz=o.z*c-s.z*z,f=taper&&i>m-1-taper?.4+.6*(m-1-i)/taper:1;
      for(const [x,y,nx,ny,v] of sec){const l=1/Math.hypot(nx,ny);this.p.push(path[q].x+(sx*x+ox*y)*f,path[q].y+(sy*x+oy*y)*f,path[q].z+(sz*x+oz*y)*f);this.n.push((sx*nx+ox*ny)*l,(sy*nx+oy*ny)*l,(sz*nx+oz*ny)*l);this.uv.push(run,v)}
    }
    // A flat section runs the other way round than a round one: its faces are turned, or one sees the inner side of the band, lit from behind.
    const rings=closed?m:m-1;for(let i=0;i<rings;i++)for(let j=0;j<k;j++){const a=start+i*k+j,b=start+i*k+(j+1)%k,c=a+k,d=b+k;round?this.ix.push(a,b,c,b,d,c):this.ix.push(a,c,b,b,c,d)}
    if(!closed)for(const [r,f] of [[0,1],[m-1,0]])for(let j=1;j<k-1;j++){const a=start+r*k;!f===round?this.ix.push(a,a+j,a+j+1):this.ix.push(a,a+j+1,a+j)}
    return this;
  }
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.ix);return g}
}
/** Outline of the waist over the gathered cloth: angle → distance from the middle, and height. */
function waist(cloth,wide=.01){
  const g=cloth.g,[R,C]=g.grid,row=g.stops[0][0],p=[],v=new T.Vector3(),more=Math.max(1,Math.round(wide*.45/g.step));
  // The pleats that stand out just above and below are held by it too.
  for(let s=0;s<g.sheets.length;s++)for(let q=-more;q<=more;q++)for(let c=0;c<C;c++){cloth.point(s*R*C+(row+q)*C+c,v);p.push([v.x,v.y,v.z])}
  const mx=0,mz=(Math.max(...p.map(q=>q[2]))+Math.min(...p.map(q=>q[2])))/2,h=p.map(q=>[q[0]-mx,q[2]-mz]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const o=[];for(const q of l){while(o.length>1&&cross(o.at(-2),o.at(-1),q)<=0)o.pop();o.push(q)}o.pop();return o};
  const hull=[...half(h),...half([...h].reverse())],y=p.reduce((a,q)=>a+q[1],0)/p.length;
  // Distance along a ray from the middle to the hull; a = 0 is his front, a quarter his left.
  const far=a=>{const dx=Math.sin(a),dz=Math.cos(a);let best=.1;for(let i=0;i<hull.length;i++){const [ax,az]=hull[i],[bx,bz]=hull[(i+1)%hull.length],ex=bx-ax,ez=bz-az,det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;const t=(ax*ez-az*ex)/det,u=(ax*dz-az*dx)/det;if(t>0&&u>=-1e-6&&u<=1+1e-6)best=Math.max(best,t)}return best};
  return {at:(a,out,up)=>{const r=far(a)+out;return new T.Vector3(mx+Math.sin(a)*r,y+up,mz+Math.cos(a)*r)},dir:a=>new T.Vector3(Math.sin(a),0,Math.cos(a))};
}
const KIND={
  cord:{knot:.10,ends:[[-.010,.125,.02],[.012,.105,-.03]],thick:.0092},
  strap:{knot:.16,ends:[[.004,.165,.015]],thick:.0032},
  woven:{knot:.42,ends:[[-.012,.235,.02],[.016,.205,-.035]],thick:.0026},
};
export function beltShape(cloth,make){
  const kind=KIND[make.kind]??KIND.cord,w=waist(cloth,make.width),M=new Mesh(),n=72,loop=(out,up,lean=0)=>[Array.from({length:n},(_,i)=>{const a=i/n*2*Math.PI;return w.at(a,out,up+lean*Math.sin(a-kind.knot))}),Array.from({length:n},(_,i)=>w.dir(i/n*2*Math.PI))];
  const wide=make.width,k=kind.knot,at=(a,out,up)=>w.at(k+a,out,up),dirs=l=>Array.from(l,()=>w.dir(k));
  if(make.kind==='cord'){
    const t=kind.thick;for(const [o,u,l] of [[t*.45,.0052,.0012],[t*.45,-.0052,-.0016]])M.sweep(...loop(o,u,l),{wide:t,thick:t,round:true,closed:true});
    // Reef knot: two bights drawn through each other.
    const bow=(s,z)=>[[-1.5*s,-.3,0],[-.6*s,.55,.6],[.5*s,.62,1.0],[1.05*s,0,.75],[.5*s,-.62,.2],[-.6*s,-.5,1.05*z],[-1.4*s,-.1,.4]].map(([x,y,o])=>at(x*.085,t*(.55+o),y*.0125)),smooth=l=>new T.CatmullRomCurve3(l).getPoints(20);
    for(const [s,z] of [[1,1],[-1,.6]]){const l=smooth(bow(s,z));M.sweep(l,dirs(l),{wide:t*.98,thick:t*.98,round:true})}
  }else{
    const t=kind.thick;M.sweep(...loop(t*.6,0),{wide,thick:t,closed:true});
    if(make.kind==='woven'){
      const lump=[at(-.05,t*1.2,.010),at(-.02,t*3.2,.006),at(.03,t*3.4,-.004),at(.06,t*1.6,-.012)];M.sweep(new T.CatmullRomCurve3(lump).getPoints(8),dirs(Array(9)),{wide:wide*.82,thick:t*2.2});
      const over=[at(.0,t*2.4,.020),at(.006,t*5.0,.012),at(.008,t*5.4,-.008),at(.004,t*2.6,-.021)];M.sweep(new T.CatmullRomCurve3(over).getPoints(8),dirs(Array(9)),{wide:wide*.62,thick:t*1.6});
    }else{
      // A ring of bronze, the strap drawn through and turned under itself.
      const ring=Array.from({length:18},(_,i)=>{const a=i/18*2*Math.PI;return at(Math.cos(a)*.115,t*2.1,Math.sin(a)*.0195)}),from=M.ix.length;M.sweep(ring,ring.map(()=>w.dir(k)),{wide:.0052,thick:.0052,round:true,closed:true,from:-9});void from;
      const over=[at(-.02,t*1.5,.001),at(.05,t*3.3,.001),at(.13,t*3.1,0),at(.25,t*1.7,0)];M.sweep(new T.CatmullRomCurve3(over).getPoints(9),dirs(Array(10)),{wide:wide*.96,thick:t});
    }
  }
  return {loop:M.geometry(),ends:ends(cloth,make,kind,w)};
}
/** The ends on the skirt: points with a place on the net and an offset in its frame. */
function ends(cloth,make,kind,w){
  const g=cloth.g,[R,C]=g.grid,row=g.stops[0][0],de=g.detail,thr=g.at,V=new T.Vector3(),aim=w.at(kind.knot,0,0),fine=g.scale/32767,out={at:[],detail:[],normal:[],ix:[]};let best=0,near=9;
  for(let c=2;c<C-2;c++){cloth.point(row*C+c,V);const d=V.distanceTo(aim);if(d<near){near=d;best=c}}
  const round=make.kind==='cord',th=kind.thick,wide=round?th:make.kind==='woven'?make.width*.92:make.width*.9,step=g.step;
  for(const [dx,long,lean] of kind.ends){
    const n=round?16:20,start=out.at.length/4,tassel=make.kind==='woven'?.07:0,total=long+tassel,sec=round?Array.from({length:7},(_,j)=>{const a=j/7*2*Math.PI;return [Math.cos(a),Math.sin(a),Math.cos(a),Math.sin(a),j/7]}):[[-1,.6,-.3,1,.02],[-.34,1,0,1,.33],[.34,1,0,1,.66],[1,.6,.3,1,.98],[1,-1,.4,-1,.98],[-1,-1,-.4,-1,.02]],k=sec.length;
    for(let i=0;i<=n;i++){
      const u=i/n,l=u*total,r=Math.max(1,Math.min(row,row-l/step)),c=Math.max(3,Math.min(C-4,best+(dx+lean*u+.004*Math.sin(u*7+dx*300))/step)),r0=Math.floor(r),c0=Math.floor(c),i0=r0*C+c0,fr=r-r0,fc=c-c0,mix=(a,s,o)=>(a[s*i0+o]*(1-fc)+a[s*(i0+1)+o]*fc)*(1-fr)+(a[s*(i0+C)+o]*(1-fc)+a[s*(i0+C+1)+o]*fc)*fr;
      // Rests on the outermost cloth within its own width.
      let lift=-9;for(let q=-2;q<=2;q++){const j=i0+Math.round(q*wide/step/3.2);lift=Math.max(lift,de[4*j+2]*fine)}
      const in_=l>long,puff=in_?1+1.0*Math.sin(Math.min(1,(l-long)/tassel)*2.1):1,knot=round&&i===n-1?1.5:1,half=wide/2*(in_?.5*puff:1)*knot,h=(in_?.0042*puff:th/2)*knot,base=Math.min(.040,lift+h+.0014+.004*Math.max(0,1-u*6));
      for(const [x,y,nx,ny,v] of sec){const m=1/Math.hypot(nx,ny);out.at.push(Math.round(mix(thr,4,0)),Math.round(mix(thr,4,1)),Math.round(Math.min(2,l+(in_?.5:0))*32000),Math.round(v*32000));out.detail.push((mix(de,4,0)*fine*0+x*half)/fine,0,(base+y*h)/fine,2+4*110+512*30);out.normal.push(nx*m*127,0,ny*m*127,0)}
    }
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=start+i*k+j,b=start+i*k+(j+1)%k;round?out.ix.push(a,b,a+k,b,b+k,a+k):out.ix.push(a,a+k,b,b,a+k,b+k)}
    for(let j=1;j<k-1;j++)round?out.ix.push(start+n*k,start+n*k+j,start+n*k+j+1):out.ix.push(start+n*k,start+n*k+j+1,start+n*k+j);
  }
  return out;
}

const PATTERN={cord:0,strap:1,woven:2};
export function beltLook(make,net=null){
  const c=new T.Color(make.colour),light=.21*c.r+.72*c.g+.07*c.b;
  const m=new T.MeshStandardMaterial({color:make.colour,roughness:make.kind==='strap'?.62:.9}),under=new Float32Array(24),own={bUnder:{value:under},bSecond:{value:new T.Color(make.second??make.colour)},bKind:{value:PATTERN[make.kind]??0},bWide:{value:make.width},bDeep:{value:light>.2?new T.Vector3(.34,.55,.56):new T.Vector3(.62,.40,.74)}};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,own);if(net)Object.assign(s.uniforms,net);
    s.vertexShader=net?s.vertexShader.replace('#include <common>','#include <common>\n'+NET+'\nvarying vec2 vBelt;').replace('#include <beginnormal_vertex>','net();vec3 objectNormal=normalize(netU*normal.x+netB*normal.y+netN*normal.z);').replace('#include <begin_vertex>','vec3 transformed=netAt;vWarp=netU;vBelt=vLoom;')
      :s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 uv;\nvarying vec2 vBelt;'.replace('attribute vec2 uv;\n','')).replace('#include <common>','#include <common>\nattribute float aWay;uniform float bUnder[24];varying float vHid;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBelt=uv;{float q=aWay*24.;int i=int(q);vHid=mix(bUnder[i%24],bUnder[(i+1)%24],q-float(i));}');
    // Under the mantle it is drawn farther in, as the tunic is; before the tunic a little farther out, so that no pleat cuts it.
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 deeper=projectionMatrix*(mvPosition-vec4(0.,0.,.024*clamp(vHid,0.,1.)-.012,0.));gl_Position.z=deeper.z*gl_Position.w/deeper.w;}');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vBelt;varying float vHid;uniform vec3 bSecond;uniform float bKind,bWide;uniform vec3 bDeep;float bDark,bMetal;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        if(vHid>1.5)discard;
        {vec2 q=vBelt;float px=max(fwidth(q.x),1e-5);bDark=1.;bMetal=0.;
        if(bKind<.5){float t=fract(q.x/.0125*1.+q.y),v=abs(t-.5)*2.,far=smoothstep(.0016,.006,px);bDark=mix(.45+.62*sqrt(max(0.,1.-v*v)),.85,far);float fib=fract((q.x/.0125+q.y)*7.);bDark*=mix(.90+.2*abs(fib-.5)*2.,1.,far);}
        else if(bKind<1.5){if(q.x<-4.){bMetal=1.;diffuseColor.rgb=vec3(.42,.27,.10);}else{float e=min(q.y,1.-q.y)*bWide,n=fract(sin(dot(floor(q*vec2(900.,40.)),vec2(12.9,78.2)))*43758.5);bDark=.88+.16*n;bDark*=1.-.35*smoothstep(.0022,.0008,e);float st=step(.45,fract(q.x/.0052))*smoothstep(.0006,.0002,abs(e-.0036));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.22,.11),st*(1.-smoothstep(.0006,.002,px)));}}
        else{
          if(net_tassel){float s=fract(q.y*9.+sin(q.x*90.)*.2);bDark=.7+.45*abs(s-.5)*2.;diffuseColor.rgb=mix(diffuseColor.rgb*bDeep.x*mix(vec3(1.),vec3(1.12,.88,.92),step(.5,bDeep.y)),bSecond*bDeep.z,step(.66,fract(q.y*4.5))*.7);}
          else{float cell=bWide*.62,ex=abs(fract(q.x/cell)-.5)*2.,ey=abs(q.y-.5)*2./.72,d=ex+ey,pd=px*2.6/cell,far=smoothstep(.25,.8,pd);
          float ring=clamp((.17-abs(d-.80))/pd+.5,0.,1.),dt=clamp((.28-d)/pd+.5,0.,1.),e=min(q.y,1.-q.y),line=smoothstep(.115,.095,e)*smoothstep(.03,.05,e);
          // The band is of the first colour, as it is drawn on the page and as in the owner's picture; the lozenges are of the second, dulled by it.
          vec3 a=diffuseColor.rgb*bDeep.x*mix(vec3(1.),vec3(1.12,.88,.92),step(.5,bDeep.y)),b=mix(bSecond,diffuseColor.rgb,bDeep.y)*bDeep.z;diffuseColor.rgb=mix(a,b,max(max(ring,dt)*mix(1.,.0,far),mix(line,.0,far*.4)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(a,b,.30),far*step(.12,e));
          bDark=mix(.80+.3*abs(fract(q.x/.0016)-.5)*2.,.95,smoothstep(.0004,.0012,px));}
        }
        diffuseColor.rgb*=bDark;}`.replaceAll('net_tassel',net?'q.x>.5':'false'))
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,bMetal);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,bMetal);')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=vec3(1.06,.96,.80)*mix(1.,bDark,.5);reflectedLight.indirectSpecular*=.5;');
  };
  m.userData.under=under;m.customProgramCacheKey=()=>'hero-belt-3'+(net?'-net':'');return m;
}
