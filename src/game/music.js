// Music, and mostly none. Silence is the rule: a few notes when an act opens
// or a promise is kept, and once in a long while a phrase from nobody in
// particular while the visitor walks. It never plays under talk, never loops,
// and has its own volume. The notes are in src/sound/music-voices.js.
import {on,off} from './bus.js';

// What a moment asks for: [piece, seconds to wait]
export const acts={1:['theme-sea',7],2:['theme-lykos',5],3:['card',.4],4:['theme-sea-lyre',4],5:['card',.4],6:['promise',6]};
const rand=(a,b)=>a+Math.random()*(b-a);
export class Music{
  constructor(audio){
    this.audio=audio;this.due=null;this.talking=false;this.playing=null;this.scene=false;this.quietUntil=0;this.rare=null;this.done=0;
    this.ears={
      act:d=>{this.scene=true;const m=acts[d?.n];if(m)this.cue(...m)},
      talk:d=>{this.talking=!!d?.on;if(this.talking)this.stop(1.2)},
      // The end of one of the errands. The first few seconds belong to the people in it.
      quest:d=>{if(d?.state==='done')this.cue(this.done++%2?'theme-lykos-pipe':'theme-lykos',3.5)},
    };
    for(const [n,f] of Object.entries(this.ears))on(n,f);
  }
  cue(id,wait=0,db=-27){const t=this.audio.ctx?.currentTime??0;this.due={id,at:t+wait,until:t+wait+25,db};this.audio.bank?.ask(id,0,1)}
  stop(seconds=.6){
    const p=this.playing;this.due=null;if(!p)return;const t=this.audio.ctx.currentTime;p.g.gain.setTargetAtTime(0,t,seconds/3);try{p.n.stop(t+seconds*2)}catch{}this.playing=null;
  }
  update(t){
    // One rare phrase in 14 to 26 minutes, the first no sooner than 7.
    this.rare??=t+rand(420,900);
    if(!this.due&&!this.playing&&t>this.rare){this.rare=t+rand(840,1560);if(!this.talking)this.cue('wander',.2,-33)}
    const d=this.due;if(!d||t<d.at)return;
    if(t>d.until||this.talking){this.due=null;return}
    const b=this.audio.bank?.get(d.id,1);if(!b)return;this.due=null;this.stop();
    const c=this.audio.ctx,n=c.createBufferSource(),g=c.createGain();n.buffer=b.buffer;g.gain.value=10**((d.db-b.loud)/20);n.connect(g);g.connect(this.audio._bus('music'));
    b.playing=(b.playing??0)+1;const p=this.playing={n,g,id:d.id};n.onended=()=>{b.playing--;n.disconnect();g.disconnect();if(this.playing===p)this.playing=null};n.start(t+.05);
    this.rare=Math.max(this.rare,t+600);
  }
  close(){for(const [n,f] of Object.entries(this.ears))off(n,f);this.stop(.1)}
}
