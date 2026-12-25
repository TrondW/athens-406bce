// A pair of pipes, a boy's voice, a stamp and a clap. The tunes are ours; the
// instruments are in src/sound.
const kinds={pipe:['pipe-note',-29],voice:['sung-note',-29],stamp:['stamp',-26],clap:['clap',-28],drink:['drink',-31],trumpet:['salpinx',-24]};
/** kind: pipe, voice, stamp, clap, drink, trumpet. hz and long for those that sing; gain as a factor; at in seconds. */
export function sound(audio,kind,{hz=220,long=.25,gain=1,at=0}={}){
  const k=Object.hasOwn(kinds,kind)?kinds[kind]:null;if(!k||!(gain>0))return;
  audio?.thing?.(k[0],{db:k[1]+20*Math.log10(gain),delay:at,group:'things',...(/pipe|voice|trumpet/.test(kind)?{hz,long}:{})});
}
