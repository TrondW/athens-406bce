// A laptop that slept may give the graphics card back empty. Everything the
// city had sent there is gone, so the page opens again where the visitor stood.
export const againKey='athens.again';
const SOON=60000,WAIT=8000;
/** `save()` stores the place and says how to go on: a choice of the title, or ''. */
export function watchPicture(canvas,{save,page=globalThis,store=page.sessionStorage,now=Date.now}){
  let lost=false,opening=false;
  const doc=page.document,remember=v=>{try{store.setItem(againKey,JSON.stringify(v))}catch{}};
  const last=()=>{try{return JSON.parse(store.getItem(againKey))?.at??0}catch{return 0}};
  const open=choice=>{if(opening)return;opening=true;remember({at:now(),choice});page.location.reload()};
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();if(lost)return;lost=true;
    let choice='';try{choice=save()??''}catch(error){console.warn('[athens] the place could not be saved',error)}
    const card=doc.createElement('div'),text=doc.createElement('p'),button=doc.createElement('button');
    card.className='lost-picture';card.setAttribute('role','alert');button.hidden=true;button.textContent='Open the city again';button.onclick=()=>open(choice);
    text.textContent='The computer let go of the picture. The city opens again where you stood.';
    card.append(text,button);doc.body.append(card);
    const offer=()=>{text.textContent='The computer let go of the picture. Your place is kept.';button.hidden=false;button.focus()};
    // Twice within a minute is no accident of sleep. Then the visitor decides.
    const often=now()-last()<SOON,timer=page.setTimeout(offer,often?0:WAIT);
    canvas.addEventListener('webglcontextrestored',()=>{if(!often){page.clearTimeout(timer);open(choice)}},{once:true});
  });
}
/** What the last page wanted to go on with. Asked once, soon after it closed. */
export function goOn(store=globalThis.sessionStorage,now=Date.now){
  try{
    const v=JSON.parse(store.getItem(againKey));if(!v?.choice)return null;
    store.setItem(againKey,JSON.stringify({at:v.at}));return now()-v.at<5*SOON?v.choice:null;
  }catch{return null}
}
