// Where one looks from in the court. Every view has a lens or two in reserve:
// the first is taken from which the line to what matters is free of the awning
// and of its poles, and in which the head of whoever speaks lies in the
// picture. All in the frame of the court (place.js): u, height, v.
import {poles,cloth,sag} from '../../world/awning-shape.js';
export const STONE=.30,TREAD=.07;
/** Where the awning stands (a test holds it to src/city/lost-sites.js). */
export const awning=[9,11.9];
export const stand=[6.95,9.75],foe=[10.9,9.75],foot=[6.88,11.25],witness=[[8.3,9.05],[9.05,9.2],[9.8,9.05]],clerk=[9.4,13.6];
/** The two stones and the low step before each: middle, half sizes, top. */
export const treads=[-1,1].flatMap(s=>[{at:[9+s*1.9,9.8],w:.75,d:.6,h:STONE},{at:[9+s*1.9,10.6],w:.55,d:.2,h:TREAD}]);
const L=[stand[0],STONE+1.60,stand[1]],T=[foe[0],STONE+1.60,foe[1]],W=[witness[0][0],1.62,witness[0][1]],C=[clerk[0],1.15,clerk[1]];
const l=(eye,aim,fov,heads)=>({eye,aim,fov,heads});
export const lenses={
  // Timokles on the other stone, the clerk's cloth behind him.
  foe:[l([9.5,1.62,6.95],[10.6,1.35,9.75],42,[T]),l([10.2,1.6,6.9],[10.9,1.4,9.75],46,[T])],
  // He speaks: seen from the benches, the clerk and the jar behind him.
  speak:[l([8.35,1.55,6.95],[8.45,1.18,10.6],50,[L]),l([7.5,1.55,6.9],[7.0,1.35,9.75],48,[L])],
  // From under the awning: he on his stone, and all of them before him.
  jury:[l([9.9,1.78,11.75],[7.75,1.12,7.4],54,[L]),l([5.1,1.8,12.3],[6.9,1.35,8.9],52,[L]),l([6.4,1.8,12.6],[6.9,1.5,9.75],46,[L])],
  left:[l([9.9,1.9,10.6],[4.6,.9,5.2],44,[[4.6,1.2,5.6]])],
  right:[l([7.9,1.9,10.35],[13.6,.9,5.4],44,[[13.4,1.2,5.6]])],
  table:[l([6.6,1.7,11.5],[9.3,.85,13.4],40,[C]),l([7.4,1.7,11.6],[9.3,.9,13.5],46,[C])],
  witness:[0,1,2].map(i=>l([witness[i][0]-.75,1.55,6.85],[witness[i][0]+.1,1.22,9.05],50,[[witness[i][0],1.62,witness[i][1]]])),
};
/** Is the way from a to b free of the cloth, its hem and the poles? A pole counts within `room` of the line. */
export function free(a,b,room=.16){
  const [cu,cv]=awning,n=80;
  for(const [x,z,h] of poles){
    const px=cu+x,pz=cv+z,dx=b[0]-a[0],dz=b[2]-a[2],k=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[2])*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(a[0]+dx*k-px,a[2]+dz*k-pz)<room&&a[1]+(b[1]-a[1])*k<h+.05)return false;
  }
  for(let i=0,was=null;i<=n;i++){
    const k=i/n,p=[0,1,2].map(j=>a[j]+(b[j]-a[j])*k),u=(p[0]-cu)/cloth.w+.5,v=(p[2]-cv)/cloth.d+.5;
    if(u<-.02||u>1.02||v<-.04||v>1.04){was=null;continue}
    const y=sag(Math.max(0,Math.min(1,u)),Math.max(0,Math.min(1,v))),up=p[1]>y;
    if(was!==null&&was!==up)return false;was=up;
    if(Math.abs(p[1]-y)<.10||v>.97&&p[1]<y&&p[1]>y-cloth.hem-.05)return false;
  }
  return true;
}
/** Where p lies in the picture: across and up, from -1 to 1; null behind the lens. */
export function seen({eye,aim,fov},p,aspect=16/9){
  const f=aim.map((v,i)=>v-eye[i]),n=Math.hypot(...f);for(let i=0;i<3;i++)f[i]/=n;
  const h=Math.hypot(f[0],f[2]),r=[-f[2]/h,0,f[0]/h],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=p.map((v,i)=>v-eye[i]),dot=q=>q[0]*d[0]+q[1]*d[1]+q[2]*d[2],z=dot(f);
  if(z<.3)return null;const t=Math.tan(fov*Math.PI/360)*z;return [dot(r)/(t*aspect),dot(u)/t];
}
/** The words stand in the lowest third of the picture, so a head belongs above it. */
export const shows=(o,aspect,room)=>free(o.eye,o.aim,room)&&o.heads.every(p=>{const s=seen(o,p,aspect);return !!s&&Math.abs(s[0])<.86&&s[1]>-.28&&s[1]<.86&&free(o.eye,p,room)});
/** The first lens of a view that shows what it is for; in a narrow picture the head itself is looked at. */
export function lens(at,aspect=16/9,n=0){
  const all=at==='witness'?[lenses.witness[n%3]]:lenses[at];if(!all)return null;
  const good=all.find(o=>shows(o,aspect));if(good)return good;
  for(const o of all){const p=o.heads[0],near={...o,aim:[p[0],p[1]-.35,p[2]]};if(shows(near,aspect))return near}
  return all[0];
}
