import {BufferGeometry,Float32BufferAttribute} from 'three';

// Sculptural repair for the specific Hebe mesh packed by
// pipeline/parthenon-cast.py. The two cut vessels left a flat bridge
// to the skirt and a doubled rim at the wrist. The new pleats and the
// curl of the thumb are interpretations of the substitute cast.
export function fitVictory(source){
  const {position:p,finish:f,index:idx}=source;
  // Check both the quantised positions and the topology before attaching
  // hand-fitted points. A replacement cast must keep its own hands.
  const first=30527,end=36820;
  if(p.length<3*end || p.length/3+27>65535)return source;
  let hash=0;
  for(let i=first*3;i<end*3;i++)hash=(Math.imul(31,hash)+Math.round(p[i]*3000))|0;
  for(const i of idx)if(i>=first&&i<end)hash=(Math.imul(31,hash)+i)|0;
  if(hash!==-1307968790)return source;

  // The old patches have 12 and 7 triangles. Keep the entire boundary
  // of each cut, in winding order, and reuse the three inner wrist points.
  const A=30527,B=35299,C=35120,D=34621,E=33592,F=34725,G=33084,H=36392,I=33577,J=36698,K=33164,L=34787,M=33627,N=34913;
  const boundary=new Set([A,B,C,D,E,F,G,H,I,J,K,L,M,N]);
  const thumb=new Set([34530,33299,34531,31653,35677,36809]);
  const next=new Uint16Array(idx.length+54*3);
  let m=0;
  for(let i=0;i<idx.length;i+=3){
    if(thumb.has(idx[i])&&thumb.has(idx[i+1])&&thumb.has(idx[i+2]))continue;
    if(boundary.has(idx[i])&&boundary.has(idx[i+1])&&boundary.has(idx[i+2]))continue;
    next[m++]=idx[i];next[m++]=idx[i+1];next[m++]=idx[i+2];
  }
  if(idx.length-m!==19*3)return source;

  // Use the local Hebe scan axes, with the same scale and turn as small()
  // in the packer. Height follows the third coordinate in these arrays.
  const position=new Float32Array(p.length+27*3),finish=new Float32Array(f.length+27*2);
  position.set(p);
  finish.set(f);
  const co=Math.cos(1.017),si=Math.sin(1.017),s=1.048544;
  function place(i,x,y,z){
    position[3*i]=s*(-2.73+.191*(x*co-(y-.57)*si));
    position[3*i+1]=s*(5.55145+.191*(z-.397));
    position[3*i+2]=s*(.937-.191*(x*si+(y-.57)*co));
  }
  let count=p.length/3;
  function v(x,y,z,ao){
    place(count,x,y,z);
    finish[2*count+1]=ao;
    return count++;
  }
  // Regather the cloth at the fingertips. Each transverse row follows
  // the adjacent scan down to the narrower pleats below the lost vessel.
  const rows=[
  [A,B,C,D,E],
  [N,v(-1.074,-.379,4.115,.48),v(-1.179,-.411,4.064,.84),v(-1.083,-.247,4.162,.42),v(-1.155,-.141,4.123,.81),v(-1.152,.064,4.158,.93)],
  [M,v(-1.068,-.347,3.953,.52),v(-1.194,-.311,3.924,.95),v(-1.109,-.191,3.992,.46),v(-1.176,-.117,3.951,.85),v(-1.213,.029,3.949,.97),F],
  [L,v(-1.071,-.247,3.753,.51),v(-1.203,-.253,3.732,.98),v(-1.109,-.126,3.736,.45),v(-1.188,-.069,3.746,.91),v(-1.25,.02,3.735,.96),G],
  [v(-1.032,-.161,3.422,.48),v(-1.109,-.149,3.476,.43),v(-1.19,-.206,3.459,.97),v(-1.106,-.084,3.437,.42),v(-1.193,-.042,3.423,.9),v(-1.264,.031,3.431,.98),H],
  [K,v(-1.111,-.117,3.26,.36),J,v(-1.135,-.084,3.244,.41),I,v(-1.229,.02,3.265,.91)]
  ];
  // The hand closes on a very narrow pinch of the fold above a deep return.
  const lip=v(-1.101,-.524,4.139,.25),under=v(-1.132,-.468,4.092,.40);
  const seam=v(-1.159,-.28,4.182,.36);
  const tri=(i,j,k)=>{next[m++]=i;next[m++]=j;next[m++]=k};
  for(let r=1;r<rows.length;r++){
    const a=rows[r-1],b=rows[r];const len=Math.min(a.length,b.length);
    if(r===1){
      tri(A,B,seam);tri(A,seam,lip);tri(A,lip,N);tri(lip,under,N);tri(under,b[1],N);
      tri(under,b[2],b[1]);tri(under,lip,b[2]);tri(lip,seam,b[2]);
      tri(B,b[3],seam);tri(b[3],b[2],seam);tri(B,C,b[3]);
      for(let i=2;i<a.length-1;i++){tri(a[i],a[i+1],b[i+2]);tri(a[i],b[i+2],b[i+1])}
      continue;
    }
    for(let i=1;i<len;i++){tri(a[i-1],a[i],b[i]);tri(a[i-1],b[i],b[i-1])}
    if(a.length>b.length)tri(a[len-1],a[len],b[len-1]);
    if(b.length>a.length)tri(a[len-1],b[len],b[len-1]);
  }
  tri(J,rows[5][3],I);tri(E,F,rows[1][5]);tri(L,rows[4][0],K);tri(K,rows[5][1],J);tri(rows[5][5],H,I);
  const [u,t,w]=[34530,33299,35677];
  tri(u,t,34531);tri(t,w,31653);tri(w,u,36809);
  tri(34531,t,31653);tri(31653,w,36809);tri(36809,u,34531);tri(34531,31653,36809);

  // Curl the high wrist edge toward the wreath. Its contact on the palm
  // stays where the cast placed it.
  for(const [i,x,y,z] of [
      [30539,1.52,-1.204,7.622],[34133,1.46,-1.154,7.579],[35677,1.564,-1.132,7.619],
      [30805,1.452,-.972,7.688],[35496,1.378,-1.010,7.597],[30806,1.304,-.882,7.632],
      [31653,1.556,-.955,7.648],[33299,1.488,-.843,7.614],[35165,1.42,-.770,7.632],
      [34531,1.536,-.913,7.592],[36809,1.55,-1.001,7.587],[34530,1.493,-.964,7.56],
  ]){
    place(i,x,y,z);
    finish[2*i]=1;
  }
  finish[2*36809+1]=.91;
  for(const tuple of [
      [33853,-1.156,-.76,4.371],[33854,-1.145,-.759,4.329],[34185,-1.086,-.751,4.287],
      [31244,-1.092,-.734,4.358],[34280,-1.039,-.705,4.363],
      [33194,-1.052,-.748,4.266],[31249,-1.048,-.683,4.24],
      [30529,-1.038,-.63,4.205],[30527,-1.044,-.626,4.191],[31508,-1.09,-.627,4.267],
  ])place(...tuple);
  // Keep the ivory on the hand, clear of the folded fabric behind it.
  for(let i=first;i<end;i++){
    const u=(position[3*i]/s+2.73)/.191,w=(-position[3*i+2]/s+.937)/.191;
    const x=u*co+w*si,y=.57-u*si+w*co,h=(position[3*i+1]/s-5.55145)/.191+.397;
    if(h>3.6&&h<5.88&&x<-.89&&x>-1.31&&y>-.203)finish[i*2]=0;
    if(h>4.0&&h<4.51&&x<-.98&&y<-.57){
        const k=Math.max(0,Math.min(1,(4.51-h)/.28));
        const weight=k*k*(3-2*k);
        const advance=(-.57-y)*.55*weight;
        position[3*i]-=.191*advance*s*si;position[3*i+2]-=.191*advance*s*co;
        finish[i*2+1]*=1-.63*weight;
    }
  }
  finish[2*B+1]=.43;finish[2*C+1]=.52;finish[2*D+1]=.67;
  return {position,finish,index:next};
}

// A shallow gilt bedding fitted inside the scanned palm. Its circular
// shape and depth are conjectural. Nike's level sole otherwise clears
// the hollow of the cast by 11–89 mm. This piece lies above the hand.
export function victorySeat(){
  const points=[],normals=[],finish=[],indices=[];
  function point(r,y,a,ny,shade){
    const x=Math.sin(a),z=Math.cos(a),radial=Math.sqrt(1-ny*ny);
    points.push(-2.89+x*r,y,1+z*r);
    normals.push(x*radial,ny,z*radial);
    finish.push(0,shade);
  }
  point(0,5.824,0,1,.58);
  point(0,5.717,0,-1,.36);
  const n=14;
  for(let j=0;j<n;j++){
    const angle=j*Math.PI*2/n;
    point(.278,5.824,angle,.993,.86);
    point(.285,5.817,angle,.32,.90);
    point(.262,5.717,angle,-.29,.45);
    const a=2+j*3,b=2+((j+1)%n)*3;
    indices.push(0,a,b,1,b+2,a+2);
    for(let k=0;k<2;k++)indices.push(a+k+1,b+k+1,b+k,a+k+1,b+k,a+k);
  }
  const g=new BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position',new Float32BufferAttribute(points,3));
  g.setAttribute('normal',new Float32BufferAttribute(normals,3));
  g.setAttribute('finish',new Float32BufferAttribute(finish,2));
  return g;
}

// Victory looked past the visitor to the goddess's own breast. She is turned on
// her seat toward the hall, as on the gem of Aspasios, where she faces outward
// and offers the wreath. The angle is conjectural. Her pieces (body, wings,
// wreath) are the ones that stand wholly above the palm.
export function turnVictory(geometry,angle=-.72){
  const p=geometry.attributes.position,n=geometry.attributes.normal,ix=geometry.index.array,up=new Int32Array(p.count);
  for(let i=0;i<p.count;i++)up[i]=i;
  const root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=0;i<ix.length;i+=3){up[root(ix[i])]=root(ix[i+1]);up[root(ix[i+1])]=root(ix[i+2])}
  const low=new Float32Array(p.count).fill(99),east=new Float32Array(p.count).fill(-99);
  for(const i of ix){const k=root(i);low[k]=Math.min(low[k],p.getY(i));east[k]=Math.max(east[k],p.getX(i))}
  const c=Math.cos(angle),s=Math.sin(angle),seen=new Uint8Array(p.count);
  for(const i of ix){
    if(seen[i])continue;seen[i]=1;const k=root(i);if(low[k]<5.80||east[k]>-1.9)continue;
    const x=p.getX(i)+2.80,z=p.getZ(i)-1.0;p.setXYZ(i,-2.80+c*x+s*z,p.getY(i),1.0-s*x+c*z);
    if(n){const a=n.getX(i),b=n.getZ(i);n.setXYZ(i,c*a+s*b,n.getY(i),-s*a+c*b)}
  }
  return geometry;
}
