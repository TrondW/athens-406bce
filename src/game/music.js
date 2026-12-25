// Music, and mostly none. Silence is the rule: a few notes when something
// begins or is kept or is lost, and once in a long while a phrase from nobody
// in particular while the visitor walks. It never plays under talk, never
// loops, and has its own volume. The notes are in src/sound/music-voices.js.
import {on,off} from './bus.js';

// What a moment asks for: [piece, seconds to wait]
export const acts={1:['theme-sea',7],2:['theme-lykos',5],3:['card',.4],4:['theme-sea-lyre',4],5:['card',.4],6:['promise',6]};
// Errands that begin or end in sorrow: the last vote on the hill, the brother
// who did not come home, the black clothes, the empty bier.
const sad={begin:['bier'],done:['black','oarsman','hill']};
const rand=(a,b)=>a+Math.random()*(b-a);
export class Music{
  constructor(audio){
    this.audio=audio;this.due=null;this.talking=false;this.playing=null;this.scene=false;this.rare=null;this.done=0;this.last=-1e9;this.nightAt=-1e9;this.hour=null;
    this.ears={
      act:d=>{this.scene=true;const m=acts[d?.n];if(m)this.cue(...m)},
      talk:d=>{this.talking=!!d?.on;if(this.talking)this.stop(1.2)},
      // The end of one of the errands. The first few seconds belong to the people in it.
      quest:d=>{
        if(sad[d?.state]?.includes(d.id))return this.cue('sorrow',d.state==='begin'?9:4);
        // The ground beside Myrto’s is his.
        if(d?.id==='h-ruin'&&d.state==='done')return this.cue('house',3);
        if(d?.state==='done')this.cue(this.done++%2?'theme-lykos-pipe':'theme-lykos',3.5);
      },
      // A part of the house that stands; the last obol paid.
      'life:home':d=>{if(d?.kind==='stands')this.cue('house',2.5);else if(d?.kind==='paid')this.cue('promise',3)},
    };
    for(const [n,f] of Object.entries(this.ears))on(n,f);
  }
  cue(id,wait=0,db=-27){const t=this.audio.ctx?.currentTime??0;this.due={id,at:t+wait,until:t+wait+25,db};this.audio.bank?.ask(id,0,1)}
  stop(seconds=.6){
    const p=this.playing;this.due=null;if(!p)return;const t=this.audio.ctx.currentTime;for(const g of p.gains)g.gain.setTargetAtTime(0,t,seconds/3);try{p.n.stop(t+seconds*2)}catch{}this.playing=null;this.audio.desk?.duck('music',false);
  }
  update(t,{hour}={}){
    // The first phrase comes after four to seven minutes, then one in eight to fifteen.
    this.rare??=t+rand(240,420);
    // Nightfall, when he is out and about as it comes; not when the clock is only set.
    if(hour!==undefined){const h=this.hour;this.hour=hour;if(h!==null&&h<20.6&&hour>=20.6&&hour-h<.2&&t>this.nightAt+900&&t>this.last+60&&!this.due&&!this.playing){this.nightAt=t;this.cue('night',rand(4,14),-29)}}
    if(!this.due&&!this.playing&&t>this.rare){this.rare=t+rand(480,900);if(!this.talking)this.cue('wander',.2,-32)}
    const d=this.due;if(!d||t<d.at)return;
    if(t>d.until||this.talking){this.due=null;return}
    const b=this.audio.bank?.get(d.id,1);if(!b)return;this.due=null;this.stop();
    const a=this.audio,c=a.ctx,n=c.createBufferSource(),g=c.createGain(),w=c.createGain();n.buffer=b.buffer;g.gain.value=10**((d.db-b.loud)/20);w.gain.value=g.gain.value*.55;n.connect(g);n.connect(w);g.connect(a._bus('music'));if(a._send)w.connect(a._send('music'));
    b.playing=(b.playing??0)+1;const p=this.playing={n,gains:[g,w],id:d.id};a.desk?.duck('music',true);
    n.onended=()=>{b.playing--;n.disconnect();g.disconnect();w.disconnect();if(this.playing===p){this.playing=null;a.desk?.duck('music',false)}};n.start(t+.05);
    this.last=t;this.rare=Math.max(this.rare,t+420);
  }
  close(){for(const [n,f] of Object.entries(this.ears))off(n,f);this.stop(.1)}
}
