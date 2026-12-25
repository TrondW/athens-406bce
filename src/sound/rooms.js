// What a place does to a sound: echoes from near walls, then a tail that
// dies sooner in the high notes. Worked out from size and material rather
// than recorded. wet: level of the room against the sound itself, in dB.
import {dice,buf,lp,hp,add,white,clamp} from './dsp.js';
export const rooms={
  // open ground: only the ground itself and something far off
  open:  {t60:.5, hf:.35,size:22, wet:-24,first:5, near:.03,text:'Open ground'},
  hill:  {t60:1.1,hf:.4, size:70, wet:-22,first:4, near:.09,text:'Open hill, cliffs across the valley'},
  square:{t60:.9, hf:.45,size:34, wet:-19,first:9, near:.02,text:'A wide square'},
  lane:  {t60:.55,hf:.55,size:3.4,wet:-12,first:16,near:.004,flutter:3.1,text:'A narrow lane between walls'},
  court: {t60:.65,hf:.5, size:7,  wet:-13,first:14,near:.008,text:'A house court'},
  room:  {t60:.42,hf:.5, size:4,  wet:-10,first:18,near:.004,text:'A plastered room'},
  stoa:  {t60:1.25,hf:.55,size:9, wet:-11,first:18,near:.008,text:'A stoa, open on one side'},
  hall:  {t60:1.1, hf:.5, size:12, wet:-10,first:19,near:.007,text:'A roofed hall, plaster and benches'},
  temple:{t60:2.7,hf:.6, size:15, wet:-7, first:20,near:.012,text:'A temple cella, marble all round'},
  cistern:{t60:3.4,hf:.7,size:6,  wet:-4, first:22,near:.005,text:'A cistern or rock-cut spring'},
};
export function room(id,sr){
  const s=rooms[id],n=Math.ceil(sr*Math.min(3.2,s.t60*1.05+s.near)),chans=[];
  for(let c=0;c<2;c++){
    const r=dice('room/'+id+c),o=buf(sr,n/sr),bands=[[lp,500,1.08],[null,0,1],[hp,3200,s.hf]],x=white(r,n),low=lp(x,sr,600),high=hp(x,sr,3000);
    // three bands, each with its own decay; the build-up takes about one crossing of the room
    const k=t=>Math.exp(-6.9*t/s.t60),kl=t=>Math.exp(-6.9*t/(s.t60*1.12)),kh=t=>Math.exp(-6.9*t/(s.t60*s.hf)),rise=s.size/343;
    for(let i=0;i<n;i++){const t=i/sr-s.near;if(t<0)continue;const b=1-Math.exp(-t/rise*2);o[i]=b*.55*(low[i]*1.6*kl(t)+(x[i]-low[i]-high[i])*k(t)+high[i]*kh(t))*Math.sqrt(rise/s.t60)*1.6}
    const e=dice('echo/'+id);                                   // the same echoes in both ears, a little apart
    for(let j=0;j<s.first;j++){const t=s.near+s.size/343*(.25+e()*2.4),g=(e()<.5?-1:1)*Math.exp(-t*4/s.t60)*.55/(1+j*.12),pan=e()*2-1,at=(t+(c?1:-1)*pan*.0003)*sr|0;if(at+2<n){o[at]+=g*(c?1+pan*.6:1-pan*.6);o[at+1]+=g*.45}}
    if(s.flutter)for(let j=1;j<14;j++){const at=j*s.flutter/343*sr|0;if(at<n)o[at]+=.42*Math.pow(.72,j)*((j+c)%2?1:.6)}
    chans.push(hp(lp(o,sr,9000),sr,120));
  }
  let e=0;for(const c of chans)for(const v of c)e+=v*v;const g=1/Math.sqrt(e/2);for(const c of chans)for(let i=0;i<n;i++)c[i]*=g;   // unit energy: `wet` alone sets the level
  return {sr,chans,loud:0};
}
