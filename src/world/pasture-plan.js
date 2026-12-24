// Grazing land east of the wall, with a sheepfold, a well and a threshing
// floor: the open slope between the road to the Lyceum and the Ilissos.
// This file says where everything stands; pasture-land.js builds it.
//
// Read in translation: a yard of heavy stones crowned with thorn and ringed
// with split oak stakes (Odyssey 14.5-16); threshing on a well-rounded floor
// in a windy place, winnowing, chaff and straw carried in afterwards (Hesiod,
// Works and Days 597-608; Iliad 5.499-502, 13.588-590). Solon lets people dig
// their own well where no public one lies within four furlongs (Plutarch, Solon
// 23). Conjectural: this land, its fold, well and floor. Flocks are kept close
// to the wall because enemy riders from Dekeleia hold the plain.
import {distToPolylineWithTangent} from '../city/athens_master_plan.js';
import {RNG} from '../core/rng.js';

export const middle=[662,-132],half=[106,63],turn=.22;
export const fold={at:[640,-112],a:9.6,b:7.0,gate:.55},well=[672,-98],camp=[655.5,-97],threshing={at:[708,-48],r:6.3};
/** Worn ground: carts and herds on the first four, single files of animals on the rest. */
export const tracks=[
  {w:3.0,pts:[[592,-374],[597,-318],[606,-250],[620,-180],[644,-128],[649.5,-117]]},
  {w:3.2,pts:[[648,-117],[659,-106],[670.5,-101.5]]},
  {w:2.6,pts:[[676,-97],[694,-74],[703,-57]]},
  {w:2.4,pts:[[713,-44],[742,-34],[786,-38]]},
  {w:.75,pts:[[650,-119],[672,-137],[706,-147],[748,-143]]},
  {w:.6,pts:[[650,-121],[664,-150],[696,-168],[728,-171]]},
  {w:.65,pts:[[646,-124],[622,-146],[592,-155],[570,-148]]},
  {w:.7,pts:[[677,-101],[704,-113],[744,-112]]},
  {w:.55,pts:[[674,-104],[690,-124],[722,-133],[756,-131]]},
  {w:.6,pts:[[634,-101],[612,-106],[584,-120],[566,-138]]},
];
export const onTrack=(x,z,pad=0)=>tracks.some(t=>distToPolylineWithTangent(x,z,t.pts).dist<t.w/2+pad);
const local=(x,z)=>{const a=x-middle[0],b=z-middle[1],c=Math.cos(turn),s=Math.sin(turn);return [a*c+b*s,b*c-a*s]};
/** 1 in the middle of the pasture, 0 at its wavering edge. */
export function grazed(x,z,pad=0){
  const [u,v]=local(x,z),a=Math.atan2(v/half[1],u/half[0]);
  return 1-Math.hypot(u/(half[0]+pad),v/(half[1]+pad))/(1+.05*Math.sin(3*a+1)+.04*Math.sin(5*a));
}
export const atFold=(x,z,pad=0)=>Math.hypot((x-fold.at[0])/(fold.a+pad),(z-fold.at[1])/(fold.b+pad))<1;
export const atFloor=(x,z,pad=0)=>Math.hypot(x-threshing.at[0],z-threshing.at[1])<threshing.r+pad;
export const STUBBLE=46;
export function inPasture(x,z,pad=0){
  if(x<540||x>810||z<-390||z>15)return false;
  return grazed(x,z,pad)>0||atFloor(x,z,14+pad)||onTrack(x,z,.4+pad*.4);
}
const wave=(x,z)=>.5+.25*Math.sin(x*.21+z*.13)+.25*Math.sin(x*.093-z*.17+2);
/** How much dry grass still stands: 0 worn bare, 1 full stubble, undefined elsewhere. */
export function pastureSward(x,z){
  if(x<540||x>810||z<-390||z>15)return;
  if(atFold(x,z,.4)||atFloor(x,z,1.2)||onTrack(x,z,.05)||Math.hypot(x-well[0],z-well[1])<4.5||Math.hypot(x-camp[0],z-camp[1])<2.2)return 0;
  const g=grazed(x,z);
  if(g>0){
    // Bitten shorter and barer the nearer it is to fold and well.
    const d=Math.min(Math.hypot(x-fold.at[0],z-fold.at[1]),Math.hypot(x-well[0],z-well[1])),n=wave(x,z);
    if(n<.5*Math.max(0,1-d/38))return 0;
    return Math.min(.75,(.16+.34*n+.25*Math.min(1,d/90))*(onTrack(x,z,.5)?.5:1)+.5*Math.max(0,.10-g)*10*.5);
  }
  const d=Math.hypot(x-threshing.at[0],z-threshing.at[1]);
  if(d<STUBBLE)return d<11?.35:.95;
  return onTrack(x,z,.6)?.4:undefined;
}

let made;
/** Thorn bushes in thickets, tall weeds nobody eats, droppings and loose stones. */
export function growth(){
  if(made)return made;
  const free=(x,z,p)=>!onTrack(x,z,p)&&!atFold(x,z,2+p)&&!atFloor(x,z,9)&&Math.hypot(x-well[0],z-well[1])>6+p&&Math.hypot(x-camp[0],z-camp[1])>3+p;
  const spread=(name,n,f)=>{const r=new RNG('pasture/'+name),out=[];for(let i=0;i<n;i++){const [a,b]=r.disk(),c=Math.cos(turn),s=Math.sin(turn),u=a*half[0]*1.04,v=b*half[1]*1.04;f(r,middle[0]+u*c-v*s,middle[1]+u*s+v*c,out)}return out};
  made={
    thorns:spread('thorns',150,(r,x,z,out)=>{
      const many=r.int(3,12),long=r.range(1.8,6),a=r.range(0,6.283);
      for(let i=0;i<many;i++){const [p,q]=r.disk(),X=x+Math.cos(a)*p*long-Math.sin(a)*q*1.7,Z=z+Math.sin(a)*p*long+Math.cos(a)*q*1.7,s=r.range(.8,2.5)*(1.1-.45*Math.hypot(p,q)),yaw=r.range(0,6.283),h=r.range(.7,1.25),tone=r.range(.8,1.15),dry=r.random(),form=r.int(0,2);
        if(free(X,Z,.35+.55*s)&&grazed(X,Z,4)>0)out.push({x:X,z:Z,scale:s,yaw,h,tone,dry,form})}
    }),
    weeds:spread('weeds',1500,(r,x,z,out)=>{const kind=r.pick(['thistle','thistle','asphodel','asphodel','asphodel','mullein']),yaw=r.range(0,6.283),scale=r.range(.7,1.3);if(free(x,z,.3)&&wave(x*1.7,z*1.7)>.45)out.push({kind,x,z,yaw,scale})}),
    dung:(()=>{
      const r=new RNG('pasture/dung'),out=[],near=[[fold.at,11,260],[well,8,170],[camp,6,40]];
      for(const [[x,z],d,n] of near)for(let i=0;i<n;i++){const [a,b]=r.disk();out.push([x+a*d,z+b*d,r.range(0,6.283),r.range(.7,1.3)])}
      for(const t of tracks.slice(1))for(let i=0;i<70;i++){const k=r.int(0,t.pts.length-2),e=r.random(),[a,b]=t.pts[k],[c,d]=t.pts[k+1];out.push([a+(c-a)*e+r.range(-.8,.8),b+(d-b)*e+r.range(-.8,.8),r.range(0,6.283),r.range(.7,1.3)])}
      return out;
    })(),
    stones:spread('stones',420,(r,x,z,out)=>{const s=.05+.20*r.random()**3,yaw=r.range(0,6.283),tone=r.range(.75,1.15);if(free(x,z,.1))out.push({x,z,s,yaw,tone})}),
  };
  return made;
}
/** A few trees left for shade, set by athens_flora.js. */
export const pastureTrees=()=>[[657,-92.5,'pear',1.05],[690,-140,'pear',.9],[606,-138,'kermes-oak',1.0],[724,-120,'almond',.9],[636,-160,'pear',.8],[719,-60,'fig',.95]].map(([x,z,kind,scale])=>({x,z,kind,scale}));

/** Where animals and people belong. Heading in radians, 0 toward +x, turning toward +z. */
export const flock=(()=>{
  const r=new RNG('pasture/flock'),out=[],g=growth(),clear=(x,z)=>g.thorns.every(t=>Math.hypot(t.x-x,t.z-z)>.9*t.scale+.35)&&out.every(o=>Math.hypot(o.x-x,o.z-z)>1.15);
  const herd=(kind,[x,z],d,n,heading,act)=>{for(let i=0,k=0;i<n&&k<400;k++){const [a,b]=r.disk(),X=x+a*d,Z=z+b*d*.6;if(clear(X,Z)&&!atFold(X,Z,1)){out.push({kind,act:act??(r.chance(.75)?'graze':'stand'),x:X,z:Z,heading:heading+r.range(-.6,.6)});i++}}};
  herd('sheep',[700,-130],13,26,2.6);herd('goat',[612,-152],11,14,-2.2);herd('sheep',[676.5,-91],3.2,5,-1.9,'drink');
  for(let i=0;i<7;i++){const a=i*2.4,d=3.6*Math.sqrt((i+.5)/7);out.push({kind:i%3?'sheep':'goat',act:'lie',x:fold.at[0]-1.5+d*Math.cos(a),z:fold.at[1]+.8+d*.7*Math.sin(a),heading:a})}
  return out;
})();
export const herders=[{role:'shepherd leaning on his staff',x:688,z:-121},{role:'boy with a sling',x:621,z:-143},{role:'dog',x:690.5,z:-119},{role:'draws water for the trough',x:671,z:-96.4},{role:'winnower with shovel',x:705.5,z:-50},{role:'sweeps the last grain',x:710,z:-46.5},{role:'loads straw into a net',x:716,z:-55}];
