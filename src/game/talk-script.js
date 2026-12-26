// A conversation as plain data, one beat at a time. No page, no city.
//
// scene: {who:[ids], beats:[beat…]}
// beat:  ['name','words',{clip, shot, look, thing}]    a line (crowd: what those who watch do at it, life/grain/play.js)
//        {pause:seconds, shot, clip}                   nobody speaks
//        {choose:'flag', options:[{say, value, then:[beats]}]}
//        {if:{flag:value}, then:[beats], else:[beats]}
//        {set:{flag:value}}                            kept, not shown (onset is told: what it puts into the picture has to be there now)
// then may be a function that makes the beats when they are wanted.
// There are no jumps, so a conversation cannot loop or strand anybody.
import {holds} from './quests.js';

export class Script{
  constructor(scene,flags={}){this.flags=flags;this.stack=[{beats:scene.beats,i:0}];this.now=null;this.past=[]}
  // The next beat, or null at the end.
  next(){
    for(;;){
      const top=this.stack.at(-1);
      if(!top)return this.now=null;
      if(top.i>=top.beats.length){this.stack.pop();continue}
      const b=top.beats[top.i++];
      if(b.set){Object.assign(this.flags,b.set);this.onset?.(b.set);continue}
      if(b.if){this.stack.push({beats:(holds(this.flags,b.if)?b.then:b.else)??[],i:0});continue}
      return this.now=Array.isArray(b)?{kind:'line',who:b[0],text:b[1],...b[2]}:b.choose?{kind:'choice',...b}:{kind:'pause',...b};
    }
  }
  choose(i){
    const b=this.now;if(b?.kind!=='choice'||!b.options[i])return null;
    const o=b.options[i];this.flags[b.choose]=o.value;this.past.push([b.choose,o.value]);
    const then=typeof o.then==='function'?o.then():o.then;
    if(then?.length)this.stack.push({beats:then,i:0});
    return this.next();
  }
  // On to the next decision, or the end.
  skip(){do this.next();while(this.now&&this.now.kind!=='choice');return this.now}
}

/** Every way through a conversation, for the tests. */
export function* walks(scene,flags={}){
  const ways=[[]];
  while(ways.length){
    const picks=ways.pop(),s=new Script(scene,{...flags}),said=[];let n=0;
    for(let b=s.next();b;){
      if(b.kind==='choice'){
        if(n>=picks.length){for(let i=1;i<b.options.length;i++)ways.push([...picks.slice(0,n),i]);picks.push(0)}
        said.push({kind:'choice',text:b.options[picks[n]].say});b=s.choose(picks[n++]);
      }else{said.push(b);b=s.next()}
    }
    yield {picks,said,flags:s.flags};
  }
}
