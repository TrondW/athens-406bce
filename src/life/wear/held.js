// The garment in his hands is the garment itself: the same threads out of the same loom as the one that he wears (game/hero-loom.js),
// with its neck, its sleeves, its hem, its band, its mends and its wool. Only what moves it is another: not the net of his body but
// a sheet that hangs from two fists (sheet.js). A mantle is a plain piece of the same wool, doubled, with its border round it.
//   pattern(id)                 a promise of the cut, made once and kept
//   new Held(id,state,cut,keep) {id,sheet,mesh,draw(),dispose()}; keep: the sieve that his body goes through near the lens
//   numbersOf(id,state,g)       what the loom's shader wants to know; the same as on him (test/wear-held.test.mjs)
import * as T from 'three';
import {garment,Cloth} from '../../game/hero-loom.js';
import {look,weave,shadow} from '../../game/hero-weave.js';
import {clothOf as cutOf,OWN as TUNICS} from '../../game/hero-cloth.js';
import {OWN as MANTLES} from '../../game/hero-mantle.js';
import {thin} from '../../game/hero-parts.js';
import {declareRole} from '../../core/roles.js';
import {START,byId,numbers} from './catalogue.js';
import {Sheet} from './sheet.js';
/** Of a mantle as it hangs doubled from two hands: width, length. */
const WRAP={rectangle:[1.18,1.16],chlamys:[1.04,.98]},SCALE=.955;
/** What the loom knows better than the catalogue: held up it is the same cloth as on him, for it is the same table. */
const OWN={...TUNICS,...MANTLES};
export const placeOf=id=>byId.get(id)?.place;
export const canHold=id=>['sack','chiton','exomis','rectangle','chlamys'].includes(byId.get(id)?.make.cut);
const border=make=>make.border?{from:make.border.from/SCALE,width:make.border.width/SCALE,pattern:'lines',...make.border}:null;
export function numbersOf(id,state,g){
  const place=placeOf(id),make=numbers({...START,[place]:id},{[id]:state??{}})[place];
  if(place==='mantle'){const own={slub:.08,mottle:.08,fuzz:.7,relief:1.2,threads:[1000,950],...OWN[make.id]};return {make,numbers:look({...own,colour:own.colour??make.colour,threads:own.threads.map(n=>n*SCALE),size:g.size,belt:0,slot:-1,neck:[0,0],band:own.band??border(make),all:true,salt:0,dust:(make.dust??0)*.5})}}
  const own={...cutOf(make),...OWN[make.id]},stop=g.stops,step=g.step;
  return {make,numbers:look({...own,colour:own.colour??make.colour,threads:own.threads.map(n=>n*SCALE),size:g.size,belt:stop[0][0]*step,slot:stop[0][1]*step,neck:stop[1].map(c=>c*step),band:own.band??border(make),salt:make.salt*.55,dust:make.dust*.6})};
}

const cuts=new Map(),keyOf=id=>{const m=byId.get(id).make;return WRAP[m.cut]?m.cut:cutOf(m).file};
export function pattern(id,breath=async()=>{}){
  const key=keyOf(id);let p=cuts.get(key);if(!p)cuts.set(key,p=cut(key,byId.get(id).make,breath).catch(e=>{cuts.delete(key);throw e}));return p;
}
/** The folds that the belt and his body have left in the cloth: held up it has almost lost them. */
const CREASE=.20;
async function cut(key,make,breath){
  const wrap=WRAP[key];let g;
  if(wrap){
    const [W,H]=wrap,R=93,C=95,n=R*C,at=new Uint16Array(4*n),detail=new Int16Array(4*n),normal=new Int8Array(4*n),loom=32000;
    for(let r=0;r<R;r++)for(let c=0;c<C;c++){const o=4*(r*C+c);at[o+2]=Math.round(c/(C-1)*W*loom);at[o+3]=Math.round(r/(R-1)*H*loom);normal[o+2]=127}
    g={grid:[R,C],step:H/(R-1),stops:[[],[]],sheets:[{row:0,rows:0,cols:0,flip:false}],rim:new Uint32Array(0),at,detail,normal,scale:1,loom,size:wrap,sewn:false};
  }else{
    const from=await garment(key);g={grid:from.grid,step:from.step,stops:from.stops,sheets:from.sheets,rim:from.rim,at:from.at.slice(),detail:from.detail.slice(),normal:from.normal.slice(),scale:from.scale,loom:from.loom??32000,size:[(from.grid[1]-1)*from.step,(from.grid[0]-1)*from.step],sewn:true};
  }
  await breath();
  const [W,H]=g.size,sheet=()=>new Sheet({wide:W,high:H,sewn:g.sewn,...(g.sewn?{neck:(g.stops[1][1]-g.stops[1][0])*g.step/2,slot:H-g.stops[0][1]*g.step}:{})}),s=sheet(),{C,R}=s,sky=open(s),n=g.at.length/4;
  for(let i=0;i<n;i++){
    const o=4*i,x=g.at[o+2]/g.loom,y=g.at[o+3]/g.loom,back=g.detail[o+3]&1,u=Math.max(0,Math.min(C-1-1/256,x/W*(C-1))),v=Math.max(0,Math.min(R-1-1/256,y/H*(R-1)));
    g.at[o]=Math.round(512*u);g.at[o+1]=Math.round(512*(v+back*(R+2)));const k=g.sewn?CREASE*Math.min(1,Math.max(0,(Math.abs(y-g.stops[0][0]*g.step)-.05)/.16)):CREASE;for(let c=0;c<3;c++)g.detail[o+c]=Math.round(g.detail[o+c]*k);
    // Laid smooth, every thread of it looks outward: in the folds of the belt some had looked inward, and stood there as dark specks.
    const nx=g.normal[o]*k,ny=g.normal[o+1]*k;g.normal[o]=Math.round(nx);g.normal[o+1]=Math.round(ny);g.normal[o+2]=Math.round(Math.sqrt(Math.max(1,127*127-nx*nx-ny*ny)));
    // How much of the sky each fold sees, outside and inside: into a sewn one little light comes.
    const f=sky(back,u,R-1-v),out=back?.70:.55+.45*f,in_=g.sewn?.46:.55+.45*(1-f);g.detail[o+3]=4*(Math.round(127*out)+128*Math.round(63*in_))+(g.detail[o+3]&3);
  }
  Object.assign(g,{wide:s.across,high:s.along,direct:[],ghost:[],rest:[]});await breath();const cloth=new Cloth(g);await cloth.finish(breath);return {key,g,cloth,sheet};
}
/** From how it hangs: what stands out of its surroundings lies in the light. */
function open(s){
  const {C,R,m,layers}=s,z=new Float64Array(m*layers),to=[0,0,0];for(let k=0;k<m*layers;k++){s.hang(k,to);z[k]=to[2]}
  const o=z.map((_,k)=>{const l=k>=m?1:0,q=k-l*m,j=(q/C)|0,i=q-j*C;let sum=0,n=0;for(let d=-3;d<=3;d++){const c=i+d;if(c<0||c>=C)continue;sum+=z[l*m+j*C+c];n++}return Math.max(0,Math.min(1,.62+(z[k]-sum/n)/.040))});
  return (l,u,v)=>{const i=Math.min(C-2,u|0),j=Math.min(R-2,v|0),a=u-i,b=v-j,q=l*m+j*C+i;return (o[q]*(1-a)+o[q+1]*a)*(1-b)+(o[q+C]*(1-a)+o[q+C+1]*a)*b};
}

export const NAME='hero-cloth-held';
export class Held{
  constructor(id,state,cut,keep=null){
    const {numbers:n,make}=numbersOf(id,state,cut.g);this.id=id;this.make=make;this.numbers=n;this.cut=cut;this.sheet=cut.sheet();this.sheet.heavy=make.gsm>500?1.5:make.gsm<200?.75:1;
    const {cloth}=cut,q=weave(cloth,n,{base:make.colour}),m=this.mesh=new T.Mesh(cloth.geometry,[q]);q.userData.keepShader=true;if(keep)thin(q,keep);cloth.detail(0);
    m.name=NAME;m.customDepthMaterial=shadow(cloth);cloth.simple(m);m.castShadow=m.userData.castShadow=m.receiveShadow=true;m.userData.livingShadow=true;m.frustumCulled=false;m.visible=false;m.add(new T.Object3D());
    // No lighter form of it for far away (core/gl-far-forms.js): one made of the folded cloth was drawn for the open one, all points and holes.
    declareRole(m,{whole:true});m.getVertexPosition=(i,v)=>cloth.point(i,v);
  }
  draw(){const {cloth}=this.cut;this.sheet.net(cloth.net);cloth.picture.needsUpdate=true}
  /** Its threads stay for the next time, on this side; what the card has of them goes. */
  dispose(){const m=this.mesh;m.removeFromParent();m.visible=false;for(const q of m.material)q.dispose();m.customDepthMaterial.dispose();this.cut.cloth.geometry.dispose();this.cut.cloth.picture.dispose()}
}
