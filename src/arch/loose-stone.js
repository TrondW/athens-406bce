// Partly buried flakes and larger stones with a fractured shoulder.
// Supply the local height at each foot so all five corners intersect
// the same surface, including across bends in the ground triangulation.
export function looseStone(m,x,z,ground,r,rise,tone,rng){
  const turn=rng()*Math.PI*2,c=Math.cos(turn),s=Math.sin(turn),ratio=.49+.42*rng();
  const p=(u,v,h)=>{
    const px=x+r*(u*c-v*s*ratio),pz=z+r*(u*s+v*c*ratio);
    return [px,ground(px,pz)+h,pz];
  };
  const y=-Math.min(.022,r*.18);
  const base=[p(-1,.4+.28*rng(),y),p(.31+.34*rng(),1,y),p(1,.1-.38*rng(),y),
    p(.4+.37*rng(),-.88,y),p(-.59,-.69-.33*rng(),y)];
  const a=p(-.64,.35,rise),b=p(.37+.19*rng(),.39,rise*(.38+.55*rng()));
  const d=p(.21-.58*rng(),-.51,rise*(.68+.22*rng()));
  // The split leaves one lower, tapering end and a broad exposed face.
  const tint=k=>tone.map(v=>v*k);
  m.quadP(base[0],base[1],b,a,tint(.76));
  m.triP(base[1],base[2],b,tint(.66));
  m.quadP(base[2],base[3],d,b,tint(.83));
  m.triP(base[3],base[4],d,tint(.7));
  m.quadP(base[4],base[0],a,d,tint(.72));
  m.triP(a,b,d,tone);
}
