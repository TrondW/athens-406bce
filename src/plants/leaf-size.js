// How large a leaf may be. The greatest length or breadth of one blade, without
// its stalk, in metres: the upper end of the usual range of the living species
// on a grown plant (suckers and forced shoots can bear larger ones). These are
// ordinary botanical ranges, not measurements of ours; correct a row here and
// test/leaf-size.test.mjs holds every model and planting to it.
export const greatestLeaf={
  olive:.105,'sacred-olive':.105,plane:.20,poplar:.12,elm:.12,willow:.12,laurel:.13,almond:.13,pear:.10,quince:.11,
  fig:.25,pomegranate:.09,lentisk:.05,'kermes-oak':.05,myrtle:.05,oleander:.20,pine:.20,
  vine:.15,ivy:.10,rose:.07,honeysuckle:.08,caper:.065,mallow:.12,
  vitex:.21, // the whole hand of five to seven leaflets
  bindweed:.10,pea:.08,basil:.09,violet:.16,'bottle-gourd':.30,cucumber:.18,phaselos:.14,
  // Grown for their leaves, or long-leaved by nature.
  cabbage:.25,beet:.22,lettuce:.20,salad:.17,leek:.42,climber:.30,gourd:.30,mullein:.32,thistle:.30,chicory:.17,
};

/** The leaves of one painted twig run from the first to the second of these, times its `len`. */
export const LEAF_SPREAD=[.84,1.06];
/** The largest scale at which a tree or climber is set, across all plantings. */
export const greatestScale={plane:1.52,elm:1.21,poplar:1.09,willow:1.47,laurel:1.33,myrtle:1.49,lentisk:1.50,'kermes-oak':1.51,
  fig:1.43,almond:1.43,pear:1.43,quince:1.30,pomegranate:1.33,'stone-pine':1.71};

/** Greatest blade of a painted spray as a part of its card, from its outline. */
export function paintedLeaf(s,outline){
  if(s.form==='lance')return s.len*LEAF_SPREAD[1];
  if(s.form==='needle')return s.len*LEAF_SPREAD[1];
  // Walk the outline as the painter does, on a sheet that only notes extents.
  let lo=[9,9],hi=[-9,-9];
  const note=(x,y)=>{lo=[Math.min(lo[0],x),Math.min(lo[1],y)];hi=[Math.max(hi[0],x),Math.max(hi[1],y)]};
  outline({beginPath(){},closePath(){},moveTo:note,lineTo:note},s,1,(s.width??.24)*1.15);
  return s.len*LEAF_SPREAD[1]*Math.max(hi[0]-lo[0],hi[1]-lo[1]);
}

/** Separate green pieces of a solid model: [length, breadth] of each, longest first. */
export function solidLeaves(g,{green=(r,v,b)=>v>r*.9&&v>b*1.25,scale=1}={}){
  const P=g.attributes.position,C=g.attributes.color,I=g.index,n=I?I.count:P.count,root=new Int32Array(P.count).map((_,i)=>i),seen=new Map();
  const find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i};
  // An indexed model shares corners within a leaf only; others are joined by place.
  if(!I)for(let i=0;i<P.count;i++){const k=[P.getX(i),P.getY(i),P.getZ(i)].map(v=>Math.round(v*2e4)).join();if(seen.has(k))root[find(i)]=find(seen.get(k));else seen.set(k,i)}
  for(let i=0;i<n;i+=3){const [a,b,c]=[0,1,2].map(k=>find(I?I.getX(i+k):i+k));root[a]=root[b];root[find(b)]=find(c)}
  const parts=new Map();
  for(let i=0;i<P.count;i++){if(C&&!green(C.getX(i),C.getY(i),C.getZ(i)))continue;const k=find(i);if(!parts.has(k))parts.set(k,[]);parts.get(k).push([P.getX(i),P.getY(i),P.getZ(i)])}
  return [...parts.values()].filter(p=>p.length>2).map(p=>{
    const far=q=>p.reduce((m,v)=>{const d=Math.hypot(v[0]-q[0],v[1]-q[1],v[2]-q[2]);return d>m[0]?[d,v]:m},[0,q]);
    const a=far(p[0])[1],[len,b]=far(a),u=b.map((v,i)=>(v-a[i])/(len||1));
    // Breadth: the widest reach either side of that line.
    let lo=0,hi=0,side=null;
    for(const v of p){const d=v.map((x,i)=>x-a[i]),t=d[0]*u[0]+d[1]*u[1]+d[2]*u[2],w=d.map((x,i)=>x-t*u[i]),m=Math.hypot(...w);if(!side&&m>1e-4)side=w.map(x=>x/m);if(!side)continue;const s=w[0]*side[0]+w[1]*side[1]+w[2]*side[2];lo=Math.min(lo,s);hi=Math.max(hi,s)}
    return [len*scale,(hi-lo)*scale];
  }).sort((x,y)=>y[0]-x[0]);
}
