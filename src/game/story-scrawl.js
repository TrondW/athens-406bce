// Two words in charcoal on the plaster beside the gate. He reads them from
// close by, and wipes them off with his sleeve.
import {Hands} from './story-hands.js';
import {homeAt,homeYaw} from '../world/home-site.js';
import {words} from '../life/sets/things.js';
import {play} from './story-sounds.js';
export class Scrawl extends Hands{
  constructor(story,done){
    super(story,done);this.stage='read';this.at=homeAt(words.x,words.z);this.y=story.cast.ground(...homeAt(words.x,.9))+words.y;this.wiped=0;
    this.group=()=>story.life?.byId?.get('sets')?.things?.up.get('scrawl')?.children[0];
    // He is set down before the wall while he can still be seen: nobody moves a man who is hidden.
    const o=story.hero,[x,z]=homeAt(words.x-.28,.52),yaw=homeYaw(Math.PI)-.12;
    if(o){this.T._stand(x,z,yaw);const w=this.xp.walker,p=w.worldPos;if(Math.hypot(p.x-x,p.z-z)<.3){o.motion?.place?.(p.x,w._feetY,p.z,yaw,(a,b)=>w._groundYAt(a,b));o.heading=o.face=yaw}o.away=true}
    const e=homeAt(words.x-.22,1.35);this.eye=[e[0],this.y+.10,e[1]];this.aim=[this.at[0],this.y-.02,this.at[1]];this.fov=44;this.pos=this.eye.slice();this.look=this.aim.slice();
    this.say('Charcoal, in a good hand. “Lykos. Whose?”');this.keys(['E','A','Wipe it off',()=>this.wipe()]);
  }
  wipe(){
    if(this.stage==='wiped'&&this.t-this.since>2.6)return this.end();if(this.stage!=='read'||this.t<.7)return;
    this.stage='wipe';this.since=this.t;if(this.story.hero)this.story.hero.away=false;
    const e=homeAt(words.x+1.35,1.75);this.eye=[e[0],this.y+.12,e[1]];const a=homeAt(words.x-.05,.25);this.aim=[a[0],this.y+.02,a[1]];
    this.pos=this.eye.slice();this.look=this.aim.slice(); // a cut, so that he is not walked through
    this.story.hero?.play?.('wipe');play(this.xp.audio,'hand');this.say('');this.T.foot.classList.add('off');
  }
  update(dt){
    this.t+=dt;
    if(this.stage==='wipe'){
      const u=Math.min(1,(this.t-this.since)/2.7),g=this.group();if(u>.5&&!this.second){this.second=true;play(this.xp.audio,'hand')}
      if(g){const [a,b]=[g.getObjectByName('letters'),g.getObjectByName('smear')];if(a)a.material.opacity=.92-.84*Math.max(0,(u-.2)/.8);if(b)b.material.opacity=.62*Math.max(0,(u-.2)/.8)}
      if(u>=1){this.stage='wiped';this.since=this.t;this.say('He wiped it off with his sleeve. It was still on the sleeve in spring.');this.keys(['E','A','Go on',()=>this.end()])}
    }else if(this.stage==='wiped'&&this.t-this.since>9)return this.end();
    // A slow push towards what is written.
    const k=this.xp.settings.motion==='off'||this.stage!=='read'?0:Math.min(1,this.t/9)*.14;
    this.xp._place(this.pos.map((v,i)=>v+(this.look[i]-v)*k),this.look,this.fov);
  }
  key(e){if(e.repeat)return;if(['KeyE','Space','Enter'].includes(e.code))this.stage==='wiped'?this.t-this.since>.4&&this.end():this.wipe();else if(e.code==='Escape')this.end()}
  pad(act){if(act==='map_confirm')this.stage==='wiped'?this.end():this.wipe();else if(act==='close_modal')this.end()}
  close(){if(this.story.hero)this.story.hero.away=false}
}
