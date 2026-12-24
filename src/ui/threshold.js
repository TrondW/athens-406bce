// The way in. The title and its choices are shown at once, over a picture
// taken from the place where the title camera will stand. A choice made while
// the city is still being built is kept, and the opening words are read over
// the still. Experience.start() then goes straight on. Loaded before the city
// and independent of it: if this fails, the ordinary loading screen remains.
import {isVisit,loadVisit,loadSettings} from './settings.js';
import {load as loadGame} from '../game/save.js';
export const openingWords=['Late summer, 406 BCE. The war with Sparta is in its twenty-sixth year, and the temples on the rock are only just finished.',
  'You come in by the road from the north-west, past the tombs, with everyone else.'];
// The first card of the story, read here while the city is built.
const storyWords=['Late summer, 406 BCE. Athens has beaten the Spartans at sea, off the islands called Arginousai. Then a storm came.'];
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(Boolean));return e};
const small=t=>el('small','',t);
const time=x=>{const m=Math.round(x*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};

function build(){
  const loading=document.getElementById('loading'),wait=loading.querySelector('.loading-wait'),settings=loadSettings(),at=loadVisit().at;
  const root=el('div','xp early'),status=el('p','early-status');status.setAttribute('role','status');
  const state={choice:null,said:0,root,shownAt:performance.now(),
    remove(){root.remove();wait.remove();loading.classList.remove('early')}};
  document.body.style.setProperty('--words',settings.text);
  document.body.classList.toggle('still',settings.motion==='off');
  document.body.classList.toggle('strong',settings.contrast);
  const button=(text,note,run,primary)=>{const b=el('button',primary?'primary':'',text,note&&small(note));b.onclick=run;return b};
  const choose=(choice,...words)=>{
    state.choice=choice;state.said=performance.now();
    root.replaceChildren(el('div','opening early-words',...words.map((w,i)=>el('p',i?'later':'',w))));
  };
  const actions=el('div','title-actions');
  const front=()=>{
    const game=loadGame(),acts=['','One. Ashore','Two. Four things in a bag','Three','Four','Five','Six'];
    actions.replaceChildren(...[
      game.begun&&button(...(game.done?.includes('bier')?['Walk on in the city','The story is told. Myrto’s door is open']:['Continue the story','Act '+acts[game.act||1]]),()=>choose('story:continue','Back to where you were.'),true),
      game.begun?button('Story','Choose an act, or begin again',()=>later('story:acts')):button('Story','The Meal Tub. A rower comes home from the battle',()=>{choose('story',...storyWords);root.classList.add('dark')},true),
      at?button('Free roam',(at.place?'Near '+at.place:'Where you left off')+' · '+time(at.hour),()=>choose('resume','Back to where you were.')):
        button('Free roam','Go where you like, from the Dipylon Gate',()=>choose('begin',...openingWords)),
      el('div','title-row',button('Guided walks','',list),button('Photo','',()=>choose('photo','The city, to photograph.'))),
      el('div','title-row minor',button('Settings','',()=>later('settings')),button('What is known, what is invented','',()=>later('about'))),
    ].filter(Boolean));
  };
  // These pages need the city's own code, so they open with it.
  const later=page=>{state.choice=page;status.textContent='That page opens as soon as the city does.'};
  const list=async()=>{
    state.choice=null;status.textContent='';
    let walks;try{({walks}=await import('../data/places.js'))}catch{return later('walks')}
    if(!root.isConnected)return;
    actions.replaceChildren(...walks.map(w=>button(w.name,'',()=>choose('walk:'+w.id,w.name+'.',w.stops[0][1]))),button('Back','',front));
    actions.querySelector('button').focus({preventScroll:true});
  };
  front();
  root.append(el('section','title',actions,status));
  document.body.append(root);loading.append(wait);loading.classList.add('early');
  actions.querySelector('button').focus({preventScroll:true});
  performance.mark('athens-title');
  return state;
}
if(typeof document!=='undefined'&&isVisit(new URLSearchParams(location.search)))try{window.__THRESHOLD=build()}catch(e){console.warn('The early title could not be shown',e)}
