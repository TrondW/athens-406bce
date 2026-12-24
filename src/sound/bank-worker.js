// Works out sounds when asked, one take at a time, most urgent first.
import {take,level} from './render.js';
import {room} from './rooms.js';
import {voices,forget} from './voices.js';
const list=[];let busy=false,idle=0;
const next=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();r()};c.port2.postMessage(0)});
async function run(){
  if(busy)return;busy=true;clearTimeout(idle);
  while(list.length){
    list.sort((a,b)=>a.rank-b.rank);const j=list.shift(),t=performance.now();
    try{
      const x=j.room?room(j.room,j.sr):j.chans?{sr:j.sr,...level(j.chans,j.sr)}:take(j.id,j.i);
      postMessage({key:j.key,sr:x.sr,chans:x.chans,loud:x.loud,ms:performance.now()-t},x.chans.map(c=>c.buffer));
    }catch(e){postMessage({key:j.key,error:String(e?.message??e)})}
    await next();                                              // let newer, nearer wishes in
  }
  busy=false;idle=setTimeout(forget,8000);
}
onmessage=e=>{list.push(...e.data);run()};
