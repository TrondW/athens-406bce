// What a life needs from the city and the page, joined to the story.
import {h} from '../ui/h.js';
export function storyHost(story){
  const xp=story.xp;
  return {
    h,story,xp,root:xp.root,
    get state(){return story.state},get quests(){return story.quests},get cast(){return story.cast},get hero(){return story.hero},
    get engine(){return xp.engine},get world(){return xp.engine?.worldRoot},get collision(){return xp.collision},get folk(){return globalThis.__FOLK?.life?.people??[]},
    at(){const p=xp.walker.worldPos;return {x:p.x,z:p.z,y:xp.walker._feetY??p.y-1.62,yaw:xp.walker.yaw}},
    look(){const d=xp.walker.lookDir;return {x:d.x,y:d.y,z:d.z}},
    ground:(x,z)=>xp.walker._groundYAt(x,z),
    hour:()=>xp.getHour(),setHour(v){xp.hourGoal=null;xp.setTime(((v%24)+24)%24)},
    hold:why=>story.busy(why),free:why=>story.free(why),
    talk:(scene,done)=>story._talk(scene,done),aside:(text,sec)=>story.aside(text,sec),toast:(text,sec)=>xp.toast(text,sec),
    card(cards,done,dark){story.busy('card');story.cards(cards,done,dark)},
    /** Nothing is being told, and nothing is waiting to be. */
    idle:()=>!story.holds.size&&!story.leapTo&&!story.chapters?.length&&!story.closing&&!story.talk?.open,
    /** The first night belongs to the story, wherever he spends it. True if it has been told. */
    night:w=>story._firstNight(w),
    sound:kind=>story.sound(kind),audio:xp.audio,travel:v=>xp.travel(v),place:(...a)=>xp._place(...a),
    device:()=>xp.touch.on?'touch':xp.walker.activeInputDevice==='gamepad'?'gamepad':'keyboard',
    still:()=>xp.settings.motion==='off',settings:xp.settings,
    save:()=>story.save(),wayTo:(at,line)=>story.wayTo(at,line),
    weather:kind=>xp.weather?.setWeather?.(kind),
    // The day has changed: its sun, its moon and its land come as soon as nothing of the city can be seen (story-mode.js).
    season:d=>story.newDay(d),
  };
}
