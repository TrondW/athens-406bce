// Quality presets. Modules must scale their density/resolution with these numbers so the
// interactive preview stays usable on an integrated GPU while offline renders go all out.
export const QUALITY = {
  preview: {
    name: 'preview', spp: 1, msaa: 4,
    shadowMapSize: 2048, cascades: 3, shadowMaxFar: 1400, softShadows: false,
    terrainRes: 0.5,      // multiplier on terrain mesh resolution
    density: 0.45,        // vegetation / city / props instance density multiplier
    detail: 0.5,          // geometric detail multiplier (segments, sculpt resolution)
    cloudSteps: 16, bloom: true, ao: false,
  },
  high: {
    name: 'high', spp: 12, msaa: 4,
    shadowMapSize: 4096, cascades: 4, shadowMaxFar: 2400, softShadows: true,
    terrainRes: 1.0, density: 1.0, detail: 1.0,
    cloudSteps: 32, bloom: true, ao: true,
  },
  ultra: {
    name: 'ultra', spp: 48, msaa: 4,
    shadowMapSize: 4096, cascades: 4, shadowMaxFar: 3200, softShadows: true,
    terrainRes: 1.0, density: 1.0, detail: 1.0,
    cloudSteps: 64, bloom: true, ao: true,
  },
};

export function getQuality(name) { return { ...(QUALITY[name] || QUALITY.preview) }; }

// How finely the city is drawn while the camera moves: 0 native, 1 at .79 of
// the width, 2 at two thirds. The finished picture keeps its full size.
// A step up that did not hold makes the next one wait twice as long, so a place
// that sits on the edge settles at one size and does not swing between two.
export function createMotionBudget({patience=20,longest=1800}={}){
  let slow=0,fast=0,level=0,turning=0,wait=patience,since=Infinity,calm=0;
  const down=to=>{
    // Soon after a step up, this is the same load as before.
    if(since<90)wait=Math.min(longest,wait*2);
    level=to;slow=fast=calm=0;since=Infinity;
  };
  return {
    get level(){return level},get wait(){return wait},
    // A cut to another place starts afresh.
    reset(){slow=fast=turning=level=0;wait=patience;since=Infinity},
    // Standing still draws the full size again, and keeps what was learnt.
    rest(){slow=fast=turning=level=0;since=Infinity;return 0},
    // `sweep` is the squared change of the view axis in this frame.
    step(dt,sweep,deep=true){
      since++;
      // A long quick stretch at full size means the slow place is behind.
      if(!level&&++calm>900)wait=patience;
      // Two slow frames in a row while turning over 86 degrees a second.
      turning=dt>.036&&sweep>(1.5*dt)**2?turning+1:0;
      if(turning>=2&&deep){if(level<2)down(2);slow=fast=0}
      else if(level){
        // Ignore single long frames, and recover one level at a time.
        fast=dt<.023?fast+1:Math.max(0,fast-2);
        slow=dt>.036?slow+1:Math.max(0,slow-.5);
        if(fast>=wait){level--;slow=fast=0;since=0}
        else if(level===1&&slow>=7&&deep)down(2);
      }else{
        slow=dt>1/30?slow+1:Math.max(0,slow-1);
        if(slow>=3)down(1);
      }
      return level;
    },
  };
}

// The last safety limit. When walking stays slow although the picture is
// already drawn smaller, distances for small detail shrink in steps, down to
// `least`. They grow again only after a long quick stretch or a jump elsewhere.
export function createDetailBudget({least=.55,step=.15,slow=1/28,quick=1/50,down=2.5,up=20}={}){
  let scale=1,bad=0,good=0,mean=1/60;
  return {
    get scale(){return scale},
    reset(){bad=good=0;scale=1;mean=1/60},
    // Seconds of play, not frames. Loading pauses and lone hitches do not count.
    update(dt,reduced=0){
      if(!(dt>0)||dt>.25)return scale;
      mean+=(Math.min(dt,.1)-mean)*Math.min(1,dt*2);
      bad=mean>slow&&reduced>0?bad+dt:Math.max(0,bad-dt);
      good=mean<quick&&!reduced?good+dt:0;
      if(bad>down&&scale>least){scale=Math.max(least,scale-step);bad=0}
      else if(good>up&&scale<1){scale=Math.min(1,scale+step);good=0}
      return scale;
    },
  };
}
