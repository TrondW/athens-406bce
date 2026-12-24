import {ShapeUtils,Vector2} from 'three';

// Nominal dimensions in metres. Scale the local builder to fit the
// required letter grid on each stone before cutting the inscription.
export const pitch=.053,lead=.065;

// The old Attic letters, in public use until 403/2: gamma is a peak, lambda
// a stem with a rising foot, and there is neither eta (Η is the aspirate) nor
// omega, xi or psi. After the letter tables of IG I³ and L. H. Jeffery, The
// Local Scripts of Archaic Greece (1990); from general knowledge.
// Connected stroke endpoints on a nine-unit grid. Each stroke tapers
// towards both ends so the chisel can leave little bridges at corners.
const alphabet={
  Α:'1135597591 3575', Β:'11151969877515 75836111', Γ:'115991',
  Δ:'11599111', Ε:'8919151181 1565', Η:'111519 919599 1595',
  Θ:'143171949779391714 4555', Ι:'5159', Κ:'111519 991591', Λ:'191184',
  Μ:'1119549991', Ν:'11199199', Ο:'143171949779391714', Π:'11199991',
  Ρ:'11151969877515', Σ:'9919551191', Τ:'195999 5159',
  Υ:'195599 5551', Φ:'51535859 58171453949758', Χ:'115599 195591',
};

// The same letter forms can be brushed on a whitewashed board.
export function atticStroke(letter){return alphabet[letter]}

// Clip each stroke at the bisector of its junction with the next. Separate
// the cutouts by a sliver of stone so that even acute letters triangulate.
function grooves(glyph,point,width){
  const rays={};
  const strokes=[];
  for(const path of glyph.split(' ')){
    for(let i=2;i<path.length;i+=2){
      const a=path.slice(i-2,i),b=path.slice(i,i+2);
      const axis=point(b).sub(point(a)).normalize();
      (rays[a]??=[]).push(axis);
      (rays[b]??=[]).push(axis.clone().negate());
      strokes.push([a,b,axis]);
    }
  }
  return strokes.map(([a,b,axis])=>{
    const n=new Vector2(-axis.y,axis.x);
    const length=point(b).distanceTo(point(a));
    const w=Math.min(width,length*.34);
    function corner(key,u,side){
      let t=rays[key].length>1?.17:1.12;
      for(const v of rays[key]){
        const d=1-u.dot(v);
        if(d>.0001)t=Math.max(t,side*n.dot(v)/d);
      }
      return point(key).addScaledVector(u,Math.min(.479*length,w*t+.00014)).addScaledVector(n,side*w);
    }
    const back=axis.clone().negate();
    return [point(a).addScaledVector(axis,.00012),corner(a,axis,-1),corner(b,back,-1),
      point(b).addScaledVector(back,.00012),corner(b,back,1),corner(a,axis,1)];
  });
}

export function carveLetters(m,letters,rnd,colors=null,front=0,top=0,columns=letters.length,forms=null) {
  const gridWidth=pitch*columns;
  const x0=-gridWidth/2;
  for(let i=0;i<letters.length;i++){
    const x=x0+(i%columns)*pitch,y=top-(1+Math.floor(i/columns))*lead;
    const bounds=[[x,y],[x+pitch,y],[x+pitch,y+lead],[x,y+lead]].map(a=>new Vector2(...a));

    const sx=.0038+rnd()*.00038,sy=.00464+rnd()*.00045;
    const ox=x+pitch*.5+(rnd()-.5)*.0024,oy=y+lead*.5+(rnd()-.5)*.0028;
    const glyph=forms?.[letters[i]]??alphabet[letters[i]];
    const cuts=grooves(glyph,pair=>new Vector2(ox+(Number(pair[0])-5)*sx,
      oy+(Number(pair[1])-5)*sy),.00215+.00064*rnd());
    const tris=ShapeUtils.triangulateShape(bounds,cuts);
    const rim=[...bounds,...cuts.flat()];
    const base=m.count;
    for(const p of rim)m.v(p.x,p.y,front,0,0,1);
    for(const [a,b,c] of tris)m.t(base+a,base+b,base+c);
    // Each groove has a valley and two differently lit sides. Leave no
    // plane underneath the carving. It stays solid at grazing angles.
    for(const cut of cuts){
      const depth=.0018+rnd()*.0011;
      const a=cut[1].clone().lerp(cut[5],.5);
      const b=cut[2].clone().lerp(cut[4],.5);
      const valley=[a,a,b,b,b,a];
      const tint=.12+.14*rnd();
      for(let j=0;j<6;j++){
        const k=(j+1)%6;
        const p=cut[j],q=cut[k],u=valley[j],v=valley[k];
        const start=m.count;
        const P=[p.x,p.y,front],Q=[q.x,q.y,front],U=[u.x,u.y,front-depth];
        if(u===v)m.triP(P,Q,U,[.55,0,0,0]);
        else m.quadP(P,Q,[v.x,v.y,front-depth],U,[.55,0,0,0]);
        if(colors)for(let n=start;n<m.count;n++){
          const gain=n-start<2?tint+.23:tint*.46;
          colors[n]=[gain,gain*.79,gain*.58];
        }
      }
    }
  }
}
