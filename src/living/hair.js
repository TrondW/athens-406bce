// Hair and beards of the crowd, grown by pipeline/build_hair.py on the mean head
// of kin.js. A ribbon of hair is a chain of pieces with four points each; all
// ribbons of all styles lie in one picture of numbers. One plain mesh of numbered
// corners serves every style: a person's row says which one, so heads with ten
// different kinds of hair are still one draw. kinDrift() fits it to each skull.
import * as T from 'three';

export const HAIR=0,BEARD=1;
export async function loadHair(){
  const r=await fetch('/generated/people/hair.bin');if(!r.ok)throw Error('Cannot load hair.bin');
  return readHair(await r.arrayBuffer());
}
export function readHair(buffer){
  const n=new Uint32Array(buffer,0,1)[0],meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,n))),[at,length]=meta.arrays.pieces;
  const [skin,points]=meta.arrays.cover,cover=new Uint8Array(buffer,4+n+skin,points),shell={...meta.shell,at:Float32Array.from(new Int16Array(buffer,4+n+meta.arrays.shell[0],meta.arrays.shell[1]),v=>v*meta.reach/32767)},pieces=new Int16Array(buffer,4+n+at,length),FROM=128,wide=1024,texels=FROM+length/4,all=new Int16Array(4*wide*Math.ceil(texels/wide)),most=[[0,0],[0,0]];
  all.set(pieces,4*FROM);
  for(const s of Object.values(meta.styles))for(const [level,[start,count]] of [s.near,s.far].entries()){
    all.set([start>>8,start&255,count,0],4*(2*s.number+level));const b=s.number<32?HAIR:BEARD;most[b][level]=Math.max(most[b][level],count);
  }
  const t=new T.DataTexture(all,wide,all.length/4/wide,T.RGBAIntegerFormat,T.ShortType);t.internalFormat='RGBA16I';t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
  return {styles:meta.styles,cover,shell,most,uniforms:{hairPieces:{value:t}},defines:{HAIR_FROM:FROM,HAIR_REACH:meta.reach.toFixed(5)}};
}
/** Numbered corners for the longest list of one kind: piece, point along it, side, level. */
export function hairMesh(H,kind,level){
  const n=H.most[kind][level],c=new Uint16Array(32*n),index=new Uint32Array(18*n);
  for(let i=0;i<n;i++){
    for(let k=0;k<4;k++)for(let s=0;s<2;s++)c.set([i,k,s,level],4*(8*i+2*k+s));
    for(let k=0;k<3;k++){const o=8*i+2*k;index.set([o,o+1,o+2,o+2,o+1,o+3],18*i+6*k)}
  }
  const g=new T.BufferGeometry();g.setAttribute('strand',new T.BufferAttribute(c,4));
  // Without normals three would shade it flat; the true ones come with the points.
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(32*n),4,true));g.setIndex(new T.BufferAttribute(index,1));
  g.boundingSphere=new T.Sphere(new T.Vector3(),1e5);return g;
}

/** Vertex code for the strands and for the lump that stands for them far off (kin.js): which joints hanging hair goes with. */
export const hairShares=/* glsl */`
  #if defined(FOLK_HAIR)||defined(FOLK_MERGED)
    // Shares of head, neck, upper and lower back for hair at a. Down the neck it goes over from head to spine as the skin beneath
    // it does, or it would sink into the back; what hangs free before the shoulders does so a little more slowly. On breast
    // and back it goes with the dress beneath it.
    vec4 hairShares(vec3 a){
      float free=smoothstep(-.115,-.060,a.z),fall=smoothstep(-.050,mix(-.125,-.150,free),a.y),low=smoothstep(-.085,mix(-.140,-.170,free),a.y),
        chest=smoothstep(-.02,.05,a.z),waist=smoothstep(mix(-.19,-.15,chest),mix(-.42,-.35,chest),a.y);
      return vec4(1.-fall,fall-low,low*(1.-waist),low*waist);
    }
  #endif
`;
/** Vertex code for folkPose. Hair brings no joints of its own: long hair passes from the head to the shoulders by its height. */
export const hairVertex=/* glsl */`
  #ifdef FOLK_HAIR
    attribute vec4 strand;
    uniform highp isampler2D hairPieces;
    vec4 bi=vec4(0.),bw=vec4(1.,0.,0.,0.);vec2 turn=vec2(1.),hairUv=vec2(0.),hairShade=vec2(0.);float hairOut=1.;
    ivec4 hairRow(int i){return texelFetch(hairPieces,ivec2(i&1023,i>>10),0);}
    vec2 hairTwo(int v){return vec2(float((v>>8)&255),float(v&255));}
    vec3 hairAt(int piece,int k){return vec3(hairRow(HAIR_FROM+piece*5+1+k).xyz)*(HAIR_REACH/32767.);}
    // Knots, plaits and tails were tied for the mean head, whose back stands 1 to 2 cm farther out than most: they
    // are drawn in to the hair. The high knot (lampadion) sits on the crown, where it shows from in front as well.
    vec3 hairTied(vec3 a,int s){
      if(s==10&&a.y<-.012&&a.z<-.1625)a.z+=.008;
      return a;
    }
    void hairPose(inout vec3 p,inout vec3 n,out vec3 t){
      int s=int(folk(19).w+.5),style=FOLK_HAIR==1?32+(s>>6):s&63,piece=int(strand.x+.5),k=int(strand.y+.5);
      ivec4 table=hairRow(2*style+int(strand.w+.5));
      p=vec3(0.);n=vec3(0.,0.,1.);t=vec3(1.,0.,0.);
      if(piece>=table.z)return;
      piece+=table.x*256+table.y;
      ivec4 info=hairRow(HAIR_FROM+piece*5),here=hairRow(HAIR_FROM+piece*5+1+k);int flags=info.w>>8;
      vec3 a=vec3(here.xyz)*(HAIR_REACH/32767.);
      vec3 before=k>0?hairAt(piece,k-1):(flags&1)!=0?hairAt(piece-1,2):a,after=k<3?hairAt(piece,k+1):(flags&2)!=0?hairAt(piece+1,1):a;
      a=hairTied(a,style);before=hairTied(before,style);after=hairTied(after,style);
      t=normalize(after-before+vec3(1e-7,0.,0.));
      vec2 o=(hairTwo(here.w)-128.)/127.;n=vec3(o,1.-abs(o.x)-abs(o.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);
      n=normalize(n);vec3 b=normalize(cross(n,t));
      float f=float(k)/3.;
      // How far from the skin, in lengths over which the hairs of a lock come out one by one.
      hairOut=(flags&1)!=0||k>1?9.:k==1?length(a-before)/min(.007,.6*length(a-before)):0.;float side=strand.z*2.-1.;vec2 w=hairTwo(info.x),v=hairTwo(info.y),open=hairTwo(info.z);
      // Kind 8 is no hair but a woven ribbon laid round it: told apart by a tone above 2.
      int kind=(flags>>2)&15;bool band=kind>7;
      hairUv=vec2(((band?0.:float(kind))+.5+side*.485)/8.,mix(v.x,v.y,f)/255.);hairShade=vec2(max(mix(open.x,open.y,f)/255.,.01),float(info.w&255)/255.+(band?2.:0.));
      // Skulls differ, shoulders do not: what lies on the dress is not moved with the head's shape.
      p=vec3(0.,EYE_Y,EYE_Z)+a+b*(side*mix(w.x,w.y,f)*.000075)+kinDrift(a)*(FOLK_HAIR==1?1.:1.-smoothstep(-.050,-.135,a.y));
      // A lock is round: its flanks turn away from the light.
      n=normalize(n+b*side*.55);
      bi=HAIR_JOINTS;bw=FOLK_HAIR==1?vec4(1.,0.,0.,0.):hairShares(a);turn=vec2(bw.x+.42*bw.y,1.);
      // In a walk the wool swings out a little, and the hair on it.
      p.z+=.013*folk(2).w*smoothstep(-.02,.05,a.z)*(bw.z+bw.w);
    }
  #endif
`;
