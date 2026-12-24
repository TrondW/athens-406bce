// The gamepad for the works of the hands: buttons and the stick can be held,
// not only pressed. One reader for all of them, asked once in a frame; it
// makes nothing new while it is asked.
export const WAYS=['up','down','left','right','act','alt'];
const at=(p,i)=>!!p.buttons[i]?.pressed;
export class PadHeld{
  constructor(){this.now={};this.was={};this.x=0;this.y=0;this.polled=false;for(const n of WAYS)this.now[n]=this.was[n]=false}
  /** down(name) and up(name) for what changed. Returns false without a gamepad. */
  read(down,up){
    let p=null;const all=globalThis.navigator?.getGamepads?.();if(all)for(let i=0;i<all.length;i++)if(all[i]){p=all[i];break}
    const n=this.now;if(!p){if(this.polled)for(const k of WAYS)if(n[k]){n[k]=false;up(k)}this.polled=false;return false}
    const x=p.axes[0]??0,y=p.axes[1]??0,first=!this.polled;this.x=Math.abs(x)>.2?x:0;this.y=Math.abs(y)>.2?y:0;this.polled=true;
    const w=this.was;for(const k of WAYS)w[k]=n[k];
    n.up=at(p,12)||y<(w.up?-.35:-.5);n.down=at(p,13)||y>(w.down?.35:.5);n.left=at(p,14)||x<(w.left?-.35:-.5);n.right=at(p,15)||x>(w.right?.35:.5);n.act=at(p,0);n.alt=at(p,2)||at(p,3);
    // What was already held when the work opened belongs to what came before it.
    if(first){for(const k of WAYS)w[k]=n[k];return true}
    for(const k of WAYS)if(n[k]&&!w[k])down(k);else if(!n[k]&&w[k])up(k);
    return true;
  }
}
const pads={Esc:'B',E:'A',Q:'X',up:'▲',down:'▼',left:'◀',right:'▶',act:'A',alt:'X'},keys={up:'↑',down:'↓',left:'←',right:'→',act:'E',alt:'Q'};
/** The mark of a key or of the button that does the same. On a touch screen the style sheet leaves it out. */
export const capText=(host,n)=>(host.device?.()==='gamepad'?pads[n]:keys[n])??n;
export const keycap=(host,n)=>host.h('kbd',null,capText(host,n));
/** What a line about keys says to somebody who holds a gamepad. */
export const forPad=text=>text.replace(/\b[Ss]pace\b/g,'A').replace(/\bthe four arrow keys\b|\bthe arrows\b/g,'the stick').replace(/\bArrows\b/g,'The stick,').replace(/\bthe up key\b/g,'the stick, up');
