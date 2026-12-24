// Marble ceilings of the Acropolis porches: beams, sunk coffers in steps, each
// step with its carved pearl string and egg and dart, a blue ground and gilt.
//
// What is known. Erechtheion: a coffer from the north porch and a piece of one
// from the east porch are in London (Smith, Catalogue of Sculpture I, 1892,
// nos. 416 and 417); pearls and eggs are carved in full relief, and the coffers
// of the north porch have holes for hanging metal flowers (Penrose 1888, p. 56).
// The accounts pay for coffer lids, wax models for their ornament, painting of
// the mouldings in encaustic and leaves of gold (IG I3 474-476). Propylaia:
// stars and flowers on a strong blue, a narrow green line at the margin, eggs on
// blue, the small soffits red and the upright faces blank (Penrose, same page).
// What is ours: the number of steps and of coffers, their widths, and the
// colours of the Erechtheion and of Athena Nike, taken over from the Propylaia.

import {bandRows} from './ornament-bands.js';

/** Steps of a coffer from below: upright face, pearls, eggs, their projection, red ledge (metres). */
export const steps=Object.freeze({
  north:[{rise:.052,bead:.022,egg:.058,out:.042,ledge:.044},{rise:.046,bead:.020,egg:.050,out:.036,ledge:.036},
    {rise:.040,bead:.018,egg:.042,out:.030,ledge:.026}],
  east:[{rise:.046,bead:.020,egg:.052,out:.038,ledge:.040},{rise:.040,bead:.018,egg:.044,out:.032,ledge:.028}],
  maidens:[{rise:.044,bead:.018,egg:.046,out:.034,ledge:.036},{rise:.036,bead:.016,egg:.038,out:.028,ledge:.024}],
  nike:[{rise:.030,bead:.014,egg:.034,out:.025,ledge:.020}],
  cella:[{rise:.030,bead:.014,egg:.038,out:.028,ledge:.030},{rise:.022,bead:.012,egg:.030,out:.022,ledge:.018}],
  // The three kinds of the Parthenon, after the fragments (Dinsmoor Jr., Hesperia 43, 1974, pp. 137-142, 152-154).
  flank:[{rise:.070,bead:0,egg:.045,out:.041,ledge:.072},{rise:.054,bead:0,egg:.038,out:.033,ledge:0}],
  end:[{rise:.053,bead:0,egg:.039,out:.0335,ledge:.060},{rise:.041,bead:0,egg:.0325,out:.027,ledge:0}],
  porch:[{rise:.037,bead:0,egg:.0245,out:.020,ledge:.040},{rise:.030,bead:0,egg:.020,out:.0155,ledge:0}],
  gate:[{rise:.040,bead:.016,egg:.040,out:.030,ledge:.030},{rise:.032,bead:0,egg:.034,out:.026,ledge:0}],
});
export const openBlock=.30;
export const depthOf=list=>list.reduce((t,s)=>t+s.rise+s.bead+s.egg,.018);

/** How much of the porch a point sees from depth t inside an opening of this half width. */
const seen=(t,half)=>1/(1+1.15*(t/half)**2);

/** A gilded or marble flower. at: its centre; t, up, out: its axes (t x up = out); phase: turn in petals;
 *  round: broad petals with blunt tips. */
export function rosette(b,{at,t,up,out,r,depth=.2*r,petals=8,colour='gold',nu=4,nv=5,ao=1,boss=.24,hollow=.35,phase=0,round=false}){
  const place=(x,y,z)=>at.map((q,i)=>q+x*t[i]+y*up[i]+z*out[i]);
  const pitch=2*Math.PI/petals,end=nv<3?.93:1;
  // Broad petals, hollowed along the middle, their tips turned back to the ground.
  const wide=round?k=>Math.sqrt(1-Math.max(0,(k-.70)/.301)**2):k=>Math.sin(Math.PI*Math.min(1,.06+.94*k)**.78)**.62;
  for(let i=0;i<petals;i++){
    const c=Math.cos((i+phase)*pitch),s=Math.sin((i+phase)*pitch);
    b.patch(colour,(u,v)=>{
      v*=end;
      const k=2*u-1,rad=r*(.14+.86*v),half=Math.min(rad*Math.tan(pitch/2)*.97,r*.46)*wide(v);
      const w=k*half,z=depth*(.30+.70*Math.sin(Math.PI*Math.min(1,.12+.80*v)))*(1-hollow*(1-k*k)*Math.sin(Math.PI*v))*(1-.55*k*k*k*k)-(Math.abs(k)>.999?.4*depth:0);
      return place(rad*s+w*c,rad*c-w*s,z);
    },nu,nv,(u,v)=>ao*(.62+.38*Math.sin(Math.PI*Math.min(1,.2+.7*v))*(1-.35*(2*u-1)**4)));
  }
  b.patch(colour,(u,v)=>{
    const a=-2*Math.PI*u,q=v*Math.PI/2;
    return place(r*boss*Math.cos(q)*Math.sin(a),r*boss*Math.cos(q)*Math.cos(a),depth*(.42+.78*Math.sin(q)));
  },2*nu,Math.max(2,nv-2),()=>ao);
}

/** The domed lid of a coffer of the Parthenon, half sizes a and c: four palmettes to its sides and four lotus
 *  flowers to its corners, round a star. One such dome survives in part (Hesperia 43, 1974, pp. 140 and 154, pl. 21, D1:
 *  sagitta .007 m on a chord of .163 m). Its painted ground is gone; blue as in the other ceilings. */
function dome(b,x,y,z,a,c,ao){
  const n=b.coarse?8:16,rise=.18*Math.min(a,c),[from,px,times]=bandRows.anthemion;
  const ring=(r,at)=>Array.from({length:n+1},(_,i)=>{
    const t=-2*Math.PI*i/n,q=Math.cos(t),s=Math.sin(t),k=typeof r==='number'?r:r(i);
    const o=k*(1+(1/Math.max(Math.abs(q),Math.abs(s))-1)*k*k),e=2*rise*k,l=Math.hypot(e*q/a,1,e*s/c);
    return [[x+a*q*o,y+rise*(1-k*k)-(at?.lift??0),z+c*s*o],[-e*q/a/l,-1/l,-e*s/c/l],
      ...(at?.tone?b.tone(at.tone,k*.2,.02):[i/n*4/times,1-(from+px*(.93-.875*(k-.17)/.83))/2560])];
  });
  b.sheet((b.coarse?[.17,1]:[.17,.52,1]).map(k=>ring(k)),[ao,ao*.72]);
  b.flat('blue',ring(.17).slice(1).reverse().map(([p])=>p),ao);
  if(b.coarse)return;
  b.sheet([ring(0,{tone:'gold',lift:.010}),ring(i=>i%2?.06:.165,{tone:'gold',lift:.004})],[ao,ao]);
}

/** A carved pearl string on the under face, round an opening of w by d. */
export function pearls(b,x,y,z,w,d,h,pitch,ao=.92){
  const o={shape:'pearl',depth:.4*h,skew:1,pitch,ao:[ao,ao]},down=[0,-1,0];
  b.strip('bead',[x,y,z+d/2],[1,0,0],[0,0,1],down,w,h,o);b.strip('bead',[x,y,z-d/2],[-1,0,0],[0,0,-1],down,w,h,o);
  b.strip('bead',[x+w/2,y,z],[0,0,-1],[1,0,0],down,d,h,o);b.strip('bead',[x-w/2,y,z],[0,0,1],[-1,0,0],down,d,h,o);
}

/** One coffer. (x,y,z): middle of its cell on the under face; cell: size of the block's face; opening: of the sinking.
 *  tone: colour of its upright faces; without rim the under face is somebody else's. */
export function coffer(b,x,y,z,cell,opening,{list,lid='sky',turn=0,shade=[.93,.95],tone='marble',rim=true}){
  const quad=(a0,c0,h0,a1,c1,h1,tone,ao)=>{
    // Four trapezoids between two rectangles, seen from inside and below.
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]],at=(k,a,c,h)=>[x+p[k][0]*a,h,z+p[k][1]*c];
    for(let k=0;k<4;k++){const n=(k+1)%4;b.flat(tone,[at(k,a0,c0,h0),at(n,a0,c0,h0),at(n,a1,c1,h1),at(k,a1,c1,h1)],[ao[0],ao[0],ao[1],ao[1]]);}
  };
  let a=opening[0]/2,c=opening[1]/2,h=y;
  if(rim)quad(cell[0]/2,cell[1]/2,y,a,c,y,tone,shade);
  if(lid==='open'){
    // The block that was left out: smooth sides up to the slab that carries the casing.
    quad(a,c,y,a,c,y+openBlock,tone,[.88,.60]);
    return;
  }
  const deep=depthOf(list),tight=Math.min(a,c),dim=hh=>seen(hh-y,tight)**.62;
  if(b.coarse&&lid==='dome'){
    // From afar the same colours in the same places, so that nothing changes on the way in: a white step, the red
    // ledge, a second step, white flowers on blue.
    const [s]=list,mid=y+s.rise+s.bead+s.egg,top=y+deep,r=s.out+s.ledge,k=list.reduce((t,q)=>t+q.out+q.ledge,.013);
    quad(a,c,y,a-s.out,c-s.out,mid,tone,[.90,dim(mid)*.70]);
    quad(a-s.out,c-s.out,mid,a-r,c-r,mid,'red',[dim(mid)*.74,dim(mid)]);
    quad(a-r,c-r,mid,a-k,c-k,top,tone,[dim(mid)*.80,dim(top)*.66]);
    dome(b,x,top,z,a-k,c-k,dim(top)*.95);
    return;
  }
  if(b.coarse){
    const k=list.reduce((t,s)=>t+s.out+s.ledge,0);
    quad(a,c,y,a-k,c-k,y+deep,tone,[.85,.55]);
    b.lid(x,y+deep,z,2*(a-k),2*(c-k),turn%16,{sky:true,ao:.66});
    return;
  }
  for(const s of list){
    const top=h+s.rise+s.bead+s.egg;
    quad(a,c,h,a,c,h+s.rise,tone,[dim(h)*.97,dim(h+s.rise)*.84]);
    const run=(kind,yy,hh,depth,ao)=>{
      const o={shape:kind==='bead'?'pearl':'egg',depth,start:-1,end:-1,ao};
      b.run(kind,x,yy,z-c,0,2*a,hh,o);b.run(kind,x,yy,z+c,Math.PI,2*a,hh,o);
      b.run(kind,x-a,yy,z,Math.PI/2,2*c,hh,o);b.run(kind,x+a,yy,z,-Math.PI/2,2*c,hh,o);
    };
    if(s.bead)run('bead',h+s.rise,s.bead,s.bead*.42,[dim(h+s.rise)*.86,dim(h+s.rise)*.80]);
    run('eggblue',h+s.rise+s.bead,s.egg,s.out,[dim(top)*.80,dim(top)*.98]);
    if(s.ledge)quad(a-s.out,c-s.out,top,a-s.out-s.ledge,c-s.out-s.ledge,top,'red',[dim(top)*.74,dim(top)]);
    a-=s.out+s.ledge;c-=s.out+s.ledge;h=top;
  }
  const top=y+deep,near=dim(top);
  quad(a,c,h,a,c,top,tone,[near*.96,near*.74]);
  if(lid==='sky'){b.lid(x,top,z,2*a,2*c,turn%16,{sky:true,ao:near*.9});return;}
  // A thin green line, the blue ground, darker towards its corners, and a flower of gilt bronze on its pin.
  quad(a,c,top,a-.013,c-.013,top,'green',[near*.66,near*.72]);
  a-=.013;c-=.013;
  if(lid==='dome'){dome(b,x,top,z,a,c,near*.95);return;}
  const p=[[-a,-c],[a,-c],[a,c],[-a,c]].map(([u,v])=>[x+u,top,z+v]);
  for(let k=0;k<4;k++)b.flat('blue',[p[k],p[(k+1)%4],[x,top,z]],[near*.62,near*.62,near*.98]);
  const g=Math.min(a,c)*.66,s=Math.sin(turn),q=Math.cos(turn);
  rosette(b,{at:[x,top-.012,z],t:[q,0,s],up:[-s,0,q],out:[0,-1,0],r:g,depth:g*.30,ao:.55+.45*near,nu:2,nv:b.light?2:5});
}

/** Coffers as a list of cells {x,y,z,w,d}, all sunk alike. */
export function coffers(b,cells,list,margin=.10){
  cells.forEach(({x,y,z,w,d},i)=>{
    const s=Math.min(w,d)-margin;
    coffer(b,x,y,z,[w,d],[s,s],{list,turn:(i*5+(i>>3))%16});
  });
}

/** A field of coffers filling a rectangle of the ceiling. skip(i,j) leaves a block out. */
export function field(b,{x0,x1,z0,z1,y,nx,nz,opening,list,lid,skip,shade}){
  const w=(x1-x0)/nx,d=(z1-z0)/nz;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    if(skip?.(i,j))continue;
    coffer(b,x0+(i+.5)*w,y,z0+(j+.5)*d,[w,d],opening,{list,lid,shade,turn:lid==='sky'?(i+j)%2+2*((3*i+5*j)%8):0});
  }
}

/** A marble beam under the ceiling with its crowning eggs. along: 'x' or 'z'; (x,z): its middle. */
export function beam(b,along,x,z,length,width,y0,y1,{crown=.055,cut=.007}={}){
  const h=y1-crown,w=width/2,l=length/2;
  const p=(s,t,y)=>along==='x'?[x+s,y,z+t]:[x+t,y,z+s];
  const face=(tone,q,ao)=>b.flat(tone,along==='x'?q:q.slice().reverse(),along==='x'?ao:ao.slice().reverse());
  face('marble',[p(-l,-w+cut,y0),p(l,-w+cut,y0),p(l,w-cut,y0),p(-l,w-cut,y0)],[1,1,1,1]);
  for(const s of [-1,1]){
    const q=(a,y,o)=>p(s*a,s*(w-o),y);
    if(!b.light)face('marble',[q(-l,y0,cut),q(l,y0,cut),q(l,y0+cut,0),q(-l,y0+cut,0)],[1,1,1,1]);
    face('marble',[q(-l,b.light?y0:y0+cut,0),q(l,b.light?y0:y0+cut,0),q(l,h,0),q(-l,h,0)],[.97,.97,.80,.80]);
    const yaw=along==='x'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);
    if(crown)b.run('eggblue',along==='x'?x:x+s*w,h,along==='x'?z+s*w:z,yaw,length,crown,{shape:'egg',depth:crown*.6,ao:[.72,.86]});
  }
}

/** Upright faces round a rectangle, seen from inside it, with a crowning moulding. sides: of 'e','w' (the walls at +x, -x), 'n','s' (+z, -z). */
export function lining(b,{x0,x1,z0,z1,y0,y1,tone='marble',crown=0,kind='egg',ao=[.95,.75],sides='nsew'}){
  const h=y1-crown,x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
  const wall=(p,q)=>b.flat(tone,[[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],h,q[1]],[p[0],h,p[1]]],[ao[0],ao[0],ao[1],ao[1]]);
  const o={shape:'egg',depth:crown*.62,start:-1,end:-1,ao:[ao[1]*.95,ao[1]*1.08]};
  if(sides.includes('s')){wall([x0,z0],[x1,z0]);if(crown)b.run(kind,x,h,z0,0,w,crown,o);}
  if(sides.includes('n')){wall([x1,z1],[x0,z1]);if(crown)b.run(kind,x,h,z1,Math.PI,w,crown,o);}
  if(sides.includes('w')){wall([x0,z1],[x0,z0]);if(crown)b.run(kind,x0,h,z,Math.PI/2,d,crown,o);}
  if(sides.includes('e')){wall([x1,z0],[x1,z1]);if(crown)b.run(kind,x1,h,z,-Math.PI/2,d,crown,o);}
}
