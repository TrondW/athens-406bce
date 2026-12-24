// What may stand on the screen together. The one place where it is decided;
// everything that speaks to the player asks here first.
//
//   story   a scene, a page, a line that is told: whoever plays listens
//   danger  the gates are closing, a debt is due today, somebody runs away
//   prompt  what E does here
//   note    money, news, the name of a place, a voice in the street
//   lesson  how something is done
//
// One thing asks and one thing tells, never more. A prompt asks, so it may
// stand beside a line or a note; a lesson asks as well, so it waits for the
// prompt, unless it is about that prompt. Among those that tell, the higher
// comes first and the lower waits. A page or a scene has the screen to itself.
export const RANK=Object.freeze({story:5,danger:4,prompt:3,note:2,lesson:1});
/** While he looks about him: the hour keeps its place, people go before places,
 *  and whatever has no room of its own is not shown. */
export const LOOK=Object.freeze({hour:3,person:2,place:1});
/** Do two boxes {u,y,w,t} (middle, width, height) touch, with some air between? */
export const touch=(a,b,air=4)=>Math.abs(a.u-b.u)<(a.w+b.w)/2+air&&Math.abs(a.y-b.y)<(a.t+b.t)/2+air;
/** What is on the screen now. One object, filled again each time. */
export const screen={whole:false,line:false,chase:false,prompt:false,note:null,lull:false,arrival:false,voice:false,lesson:false};
export const LULL=3;const from={on:false,x:0,z:0,until:-1};
export function survey(xp,on=screen){
  const g=xp.game?.on?xp.game:null,v=xp.street;
  on.whole=!!(xp.modal||xp.map?.isOpen||xp.story?.open||xp.walker?.active===false||xp.visible===false||g?.life?.busy||g?.holds?.size||g?.talk?.open||g?.film);
  // Somewhere new after a scene or a page: three seconds of nothing but the view.
  const p=xp.walker?.worldPos,t=xp.t??0;
  if(p){if(on.whole){if(!from.on){from.on=true;from.x=p.x;from.z=p.z}}else if(from.on){from.on=false;if(Math.hypot(p.x-from.x,p.z-from.z)>25)from.until=t+LULL}
    on.lull=t<from.until&&from.until-t<=LULL}
  on.line=g?.asideFor>0;on.chase=!!g?.chase;on.prompt=!!xp.moments?.near;
  on.arrival=!!xp.arrival&&!xp.arrival.hidden&&!xp.arrival.classList?.contains('out');
  on.voice=!!v&&v.until!=null;on.lesson=!!xp.coach?.now;return on;
}
/** May something of this kind begin? about: a lesson on the very prompt that is shown. */
export function may(kind,on=screen,about=false){
  if(on.whole||on.lull&&kind!=='story'&&kind!=='danger')return false;
  const told=on.note?RANK[on.note]:on.arrival||on.voice?RANK.note:0;
  switch(kind){
    case 'story':case 'prompt':return true;
    case 'danger':return !on.line&&told<RANK.danger;
    case 'note':return !on.line&&!on.chase&&!told;
    case 'lesson':return !on.line&&!on.chase&&!told&&!on.lesson&&(about||!on.prompt);
  }
  return false;
}
/** May it stay, now that this is on the screen? The same rule, not counting itself. */
export function stays(kind,on=screen){
  if(on.whole||on.line)return false;
  return kind==='danger'||!on.chase&&on.note!=='danger';
}
/** At most one title in so many seconds. */
export const AIR=60;
/** Which title belongs here. In the great square the square comes first; what stands in it
 *  is named only where he stands at it. since: seconds since the square was named. */
export function titleHere(best,square,x,z,here,since){
  const far=p=>Math.hypot(p.at[0]-x,p.at[1]-z);
  if(best===square||far(square)>square.r)return best;
  return since>=1e3||since<AIR||far(best)>=Math.min(best.r,13)&&here!==best?square:best;
}
