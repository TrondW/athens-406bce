// The way in. The title and its choices are shown at once, over a picture
// taken from the place where the title camera will stand. A choice made while
// the city is still being built is kept, and the opening words are read over
// the still. Experience.start() then goes straight on. Loaded before the city
// and independent of it: if this fails, the ordinary loading screen remains.
import {bring} from '../core/again.js';
import {isVisit,loadVisit,loadSettings,saveSettings} from './settings.js';
import {load as loadGame} from '../game/save.js';
import {where,yearOf} from './saves.js';
import {advice,card,fell,light,thisDevice,trying} from './fit.js';
export const openingWords=['Late summer, 406 BCE. The war with Sparta is in its twenty-sixth year, and the temples on the rock are only just finished.',
  'You come in by the road from the north-west, past the tombs, with everyone else.'];
export const seasons={summer:'Late summer, 406 BCE',autumn:'Late autumn, 406 BCE',winter:'Midwinter, 405 BCE',spring:'Early spring, 405 BCE'};
/** The same words for another time of year, when the visitor has chosen one. */
export const opening=year=>[openingWords[0].replace(seasons.summer,seasons[year]??seasons.summer),openingWords[1]];
// The first card of the story, read here while the city is built.
export const storyWords=['Late summer, 406 BCE. Athens has beaten the Spartans at sea, off the islands called Arginousai. Then a storm came.',
  'His name is Lykos. He had an oar on one of the ships, and he has come home on another.',
  'He has a bag with four things in it. None of them is his.',
  'Four men told him where to take them, by the street, the door, the sound of a hinge.'];
/** The dark before the first card: one sentence after another, and a line that moves. It is drawn without the page's own clock, so it goes on while the city is built. */
export function tale(){
  const line=el('i','tale-line',el('b'));line.setAttribute('role','progressbar');line.setAttribute('aria-label','The city is being built');
  return el('div','early-tale',...storyWords.map((w,i)=>{const p=el('p',i===storyWords.length-1?'last':'',w);p.style.setProperty('--n',i);return p}),line);
}
const el=(tag,cls,...kids)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.append(...kids.filter(Boolean));return e};
const small=t=>el('small','',t);
/** A sentence whose hyphened words stay on one line. */
export const unbroken=text=>text.split(/(\S+-\S+)/).filter(Boolean).map(t=>/\S-\S/.test(t)?el('span','whole',t):t);

/** What there is to say about this device, and what can be done about it. The city waits when it is a phone, and after a fall. */
function noteFor(button,actions,front){
  let gl='';try{gl=card()}catch{}
  const say=advice({kind:thisDevice(),gl,fallen:fell(),light:light()});
  if(!say)return null;
  const [first,then]=say.words,note=el('div',say.held?'fit':'fit aside',el('p','',first),el('p','',then)),row=el('div','fit-row');
  let go=null;
  if(say.held)window.__HOLD=new Promise(done=>go=done);
  const start=whole=>{
    const settings=loadSettings(),was=light();settings.light=!whole;saveSettings(settings);
    // What has been asked for already was asked for in the other size.
    if(was===whole&&(!say.held||/[?&]light=/.test(location.search))){const to=new URL(location.href);to.searchParams.delete('light');return location.replace(to)}
    delete window.__HOLD;document.body.classList.remove('undecided');note.remove();actions.classList.remove('held');front();trying();window.__askForCity?.();go?.();
    actions.querySelector('button')?.focus({preventScroll:true});
  };
  const address=location.origin+location.pathname,told=t=>e=>{e.textContent=t;setTimeout(()=>e.textContent=send,2600)},send=navigator.share&&say.touch?'Send the address to a computer':'Copy the address';
  const share=button(send,'',async()=>{
    try{if(navigator.share&&say.touch)await navigator.share({title:'Athens, 406 BCE',url:address});else{await navigator.clipboard.writeText(address);told('Copied')(share)}}
    catch(e){if(e.name!=='AbortError'){share.replaceWith(el('p','fit-address',address))}}
  },say.touch);
  if(say.key==='none')row.append(share);
  else{
    if(say.touch)row.append(share);
    if(!(say.key==='slow'&&light())&&say.key!=='light')row.append(button('Open the light version',say.held?'Fewer people, no animals, softer pictures. It sends some 100 MB':'',()=>start(false),say.held&&!say.touch));
    if(say.held)row.append(button(say.key==='light'?'Try again':'Open the whole city',say.touch?'At your own risk':'',()=>start(say.key!=='light')));
  }
  note.append(row);
  if(say.held){actions.classList.add('held');document.body.classList.add('undecided')}
  return note;
}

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
    root.replaceChildren(el('div','opening early-words',...words.map((w,i)=>el('p',i?'later':'',...unbroken(w)))));
  };
  const actions=el('div','title-actions');
  const front=()=>{
    const game=loadGame(),sub=loading.querySelector('.loading-sub'),when=yearOf(game);if(sub&&when)sub.textContent=when;
    const story=()=>{choose('story');root.replaceChildren(tale());root.classList.add('dark')};
    actions.replaceChildren(...[
      game.begun&&button('Continue',where(game),()=>choose('story:continue','Back to where he was.'),true),
      button('New story','The Meal Tub. A rower comes home from the battle',story,!game.begun),
      button('Walk freely','Free roam. '+(at?(at.place?'Near '+at.place:'Where you left off'):'The whole city, and nobody waiting'),()=>at?choose('resume','Back to where you were.'):choose('begin',...opening(settings.year))),
      button('Settings','',()=>later('settings')),
      el('div','title-row minor',game.begun&&button('Saved stories','',()=>later('saves')),button('Guided walks','',list),button('Photographs','',()=>choose('photo','The city, to photograph.')),button('What is known','',()=>later('about'))),
    ].filter(Boolean));
  };
  // These pages need the city's own code, so they open with it.
  const later=page=>{state.choice=page;status.textContent='That page opens as soon as the city does.'};
  const list=async()=>{
    state.choice=null;status.textContent='';
    let walks;try{({walks}=await bring(()=>import('../data/places.js')))}catch{return later('walks')}
    if(!root.isConnected)return;
    actions.replaceChildren(...walks.map(w=>button(w.name,'',()=>choose('walk:'+w.id,w.name+'.',w.stops[0][1]))),button('Back','',front));
    actions.querySelector('button').focus({preventScroll:true});
  };
  front();
  // First of all, whether this device can carry it.
  const note=noteFor(button,actions,front);
  if(!window.__HOLD)trying();
  root.append(el('section','title',note,actions,status));
  document.body.append(root);loading.append(wait);loading.classList.add('early');
  (window.__HOLD?note:actions).querySelector('button')?.focus({preventScroll:true});
  performance.mark('athens-title');
  return state;
}
if(typeof document!=='undefined'&&isVisit(new URLSearchParams(location.search)))try{window.__THRESHOLD=build()}catch(e){console.warn('The early title could not be shown',e)}
