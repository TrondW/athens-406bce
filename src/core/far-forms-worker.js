// Thins out index lists away from the page. The vertices stay as they are.
import {MeshoptSimplifier} from '../../node_modules/three/examples/jsm/libs/meshopt_simplifier.module.js';

// How far a lighter form may stray, as a share of its size and in metres.
export const allowed=[[.004,.01],[.015,.035],[.05,.1],[.13,.2]];

// Much of the city has three corners of its own for every face. Corners that
// agree in everything count as one, which makes the work several times shorter.
function weld(index,position,extra,stride){
  const n=position.length/3,at=new Uint32Array(position.buffer,position.byteOffset,position.length),more=new Uint32Array(extra.buffer,extra.byteOffset,extra.length);
  let size=1024;while(size<n*2)size*=2;
  const table=new Int32Array(size).fill(-1),same=new Uint32Array(n),first=new Uint32Array(n);let count=0;
  for(let i=0;i<n;i++){
    let h=0;for(let k=0;k<3;k++)h=Math.imul(h^at[3*i+k],0x9e3779b1)^h>>>15;for(let k=0;k<stride;k++)h=Math.imul(h^more[stride*i+k],0x85ebca77)^h>>>13;
    for(let s=(h^h>>>16)&size-1;;s=s+1&size-1){
      const q=table[s];if(q<0){table[s]=count;first[count]=i;same[i]=count++;break}
      const o=first[q];let equal=true;
      for(let k=0;equal&&k<3;k++)equal=at[3*i+k]===at[3*o+k];for(let k=0;equal&&k<stride;k++)equal=more[stride*i+k]===more[stride*o+k];
      if(equal){same[i]=q;break}
    }
  }
  if(count>n*.9)return {index,position,extra,first:null};
  const p=new Float32Array(3*count),e=new Float32Array(stride*count);
  for(let c=0;c<count;c++){const o=first[c];for(let k=0;k<3;k++)p[3*c+k]=position[3*o+k];for(let k=0;k<stride;k++)e[stride*c+k]=extra[stride*o+k]}
  return {index:Uint32Array.from(index,v=>same[v]),position:p,extra:e,first};
}

// `extra` holds normals, then colour and texture position where there are any.
// Each form is made from the one before, so their errors add up.
export function thin({index,position,extra,stride,weights,radius,back=null,total=position.length/3}){
  const forms=[],w=weld(index,position,extra,stride),size=MeshoptSimplifier.getScale(w.position,3);
  let last=index.length,strayed=0,at=w.index;
  const original=v=>{if(w.first)v=w.first[v];return back?back[v]:v};
  for(const [share,metres] of allowed){
    const target=Math.min(radius*share,metres)/size-strayed;if(target<=0)continue;
    const [short,error]=MeshoptSimplifier.simplifyWithAttributes(at,w.position,3,w.extra,stride,weights,null,0,target,['Permissive','Prune']);
    if(short.length>last*.72)continue;
    last=short.length;at=short;strayed+=error;
    forms.push({error:Math.max(strayed*size,1e-6),index:(total<65536?Uint16Array:Uint32Array).from(short,original)});
    if(last<60)break;
  }
  return forms.filter(f=>f.index.length);
}

const scale=new Map([[Int8Array,127],[Uint8Array,255],[Uint8ClampedArray,255],[Int16Array,32767],[Uint16Array,65535]]);
/** What `freight` sent, in the order in which `thin` wants it. */
export function unpack({lists,index,lo,total,radius}){
  let order,back=null,n=total;
  if(!index){order=new Uint32Array(total-total%3);for(let i=0;i<order.length;i++)order[i]=i}
  else if(index.length>=total*3)order=index instanceof Uint32Array?index:Uint32Array.from(index);
  else{
    // Only the corners that are used, in the order of use.
    const place=new Int32Array(lists.position.list.length/lists.position.w).fill(-1);order=new Uint32Array(index.length);back=new Uint32Array(Math.min(total,index.length));n=0;
    for(let i=0;i<order.length;i++){const v=index[i]-lo;if(place[v]<0){back[n]=index[i];place[v]=n++}order[i]=place[v]}
    back=back.slice(0,n);
  }
  const parts=['normal','color','uv'].filter(k=>lists[k]).map(k=>[k,k==='uv'?2:3]),stride=parts.reduce((s,[,k])=>s+k,0)||1,position=new Float32Array(3*n),extra=new Float32Array(stride*n);
  const fill=({list,w,normalized},k,out,step,at)=>{
    const s=normalized?scale.get(list.constructor)??1:0,signed=list instanceof Int8Array||list instanceof Int16Array;
    for(let i=0;i<n;i++){const v=w*(back?back[i]-lo:i);for(let j=0;j<k;j++){let x=list[v+j];if(s){x/=s;if(signed&&x<-1)x=-1}out[step*i+at+j]=x}}
  };
  fill(lists.position,3,position,3,0);let at=0;for(const [name,k] of parts){fill(lists[name],k,extra,stride,at);at+=k}
  return {index:order,back,total,position,extra,stride,weights:Array(stride).fill(.035),radius};
}
export const ready=MeshoptSimplifier.ready;

if(typeof WorkerGlobalScope!=='undefined'){
  await ready;
  self.onmessage=({data})=>{
    let forms=[];try{forms=thin(data.raw?unpack(data):data)}catch(error){console.warn('far form',error.message)}
    self.postMessage({id:data.id,forms},forms.map(f=>f.index.buffer));
  };
  self.postMessage('ready');
}
