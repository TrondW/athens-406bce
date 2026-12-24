// Following somebody through a crowd without being told how. He goes from
// point to point while he is followed, waits when he is lost, and turns round
// when somebody comes too close. Nobody can fail at it.
import {asides,people as names} from './story-text.js';
export class Trailing{
  constructor(story,step,quest='black'){this.quest=quest;
    this.story=story;this.step=step;this.left=step.path.map(p=>p.slice());this.busy=false;this.t=0;this.turning=7;
    const c=story.cast;if(!c.has(step.who))c.place(step.who,{x:step.at[0],z:step.at[1],yaw:0,clip:'idle',who:names[step.who].who});
  }
  update(dt){
    const s=this.story,c=s.cast;if(s.quests.step(this.quest)!==this.step)return void(s.trailing=null);
    if(s.holds.size||s.xp.modal)return;
    this.t+=dt;const h=c.head(this.step.who),p=s.xp.walker.worldPos,d=Math.hypot(h.x-p.x,h.z-p.z);
    // He is seen before he goes: the head turns to him, and goes with
    // him for his first steps, unless the player turns it himself.
    if(this.turning>0){
      const w=s.xp.walker,a=Math.atan2(p.x-h.x,p.z-h.z),off=Math.atan2(Math.sin(a-w.yaw),Math.cos(a-w.yaw));
      if(this.held!==undefined&&Math.abs(w.yaw-this.held)>.004)this.turning=0;
      else{w.yaw+=off*Math.min(1,dt*(this.t<1.5?4.2:2.2));this.held=w.yaw;this.turning-=dt}
      if(this.t<2.4)return;
    }else if(this.t<2.4)return;
    if(this.wait>0){this.wait-=dt;return}
    if(d<3&&this.t>5&&!this.warned){this.warned=true;this.wait=3;const o=c.people?.get(this.step.who);if(o){o.path=null;this.busy=false}c.clip(this.step.who,'idle');c.look(this.step.who,'player');s.aside(asides.looks,4);return}
    if(d>5)this.warned=false;
    // In front of the man he is following: a word, and the man goes on.
    const n=this.left[0]??this.step.path.at(-1),l=Math.hypot(n[0]-h.x,n[1]-h.z)||1,on=((p.x-h.x)*(n[0]-h.x)+(p.z-h.z)*(n[1]-h.z))/l;
    if(on>2.5&&d<20&&this.t>6&&this.t>(this.aheadAt??0)){this.aheadAt=this.t+25;s.aside(asides.ahead,5)}
    if(this.busy)return;
    if(!this.left.length){if(d<16){c.look(this.step.who,null);s.trailing=null;s.quests.did('trail',this.step.who)}return}
    if(d>20){if(!this.said){this.said=true;s.aside(asides.loses,5)}c.look(this.step.who,null);return}
    this.said=false;this.busy=true;c.look(this.step.who,null);
    c.walk(this.step.who,[this.left[0]],{pace:1.25,then:()=>{this.left.shift();this.busy=false}});
  }
}
