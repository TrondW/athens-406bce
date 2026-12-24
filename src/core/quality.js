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
// The aim is sixty pictures a second: smooth steps matter more to a walker than
// the last pixel. A smaller drawing helps only where the graphics processor is
// what keeps us waiting. So every step down is a trial, and is taken back if the
// frames did not become shorter. A step up that did not hold makes the next one
// wait twice as long, so a place on the edge settles at one size.
export function createMotionBudget({patience=20,longest=1800,late=.0205,helps=.93}={}){
  let slow=0,fast=0,level=0,turning=0,wait=patience,since=Infinity,calm=0,barred=0,bar=300;
  // The slow stretch that led to a step down, and what came after it.
  let time=0,frames=0,before=0,trial=0;
  const down=to=>{
    // Soon after a step up, this is the same load as before.
    if(since<90)wait=Math.min(longest,wait*2);
    if(!level)before=time/Math.max(1,frames);
    level=to;slow=fast=time=frames=0;since=Infinity;trial=1;
  };
  const up=to=>{level=to;slow=fast=time=frames=trial=0};
  return {
    get level(){return level},get wait(){return wait},
    /** Frames come late: drawn smaller already, or a smaller drawing was tried and did not help, because the processor is what is slow. */
    get strained(){return level>0||barred>0},
    // A cut to another place starts afresh.
    reset(){up(0);turning=barred=calm=0;wait=patience;bar=300;since=Infinity},
    // Standing still draws the full size again, and keeps what was learnt.
    rest(){up(0);turning=0;since=Infinity;return 0},
    // `sweep` is the squared change of the view axis in this frame.
    step(dt,sweep,deep=true){
      since++;if(barred)barred--;
      // A long quick stretch at full size means the slow place is behind.
      calm=level||dt>late?Math.max(0,calm-4):calm+1;
      if(calm>900){wait=patience;bar=300}
      // Two slow frames in a row while turning over 86 degrees a second.
      turning=dt>.036&&sweep>(1.5*dt)**2?turning+1:0;
      if(turning>=2&&deep&&!barred){if(level<2){time+=dt;frames++;down(2)}slow=fast=0}
      else if(level){
        // A drawing this size needs a few frames to show in the frame times.
        if(trial&&++trial>6){
          time+=Math.min(dt,.1);frames++;
          if(trial>45){
            const now=time/frames;trial=0;
            if(now>.018&&now>helps*before){up(0);since=Infinity;barred=bar;bar=Math.min(4*longest,bar*2);return level}
          }
        }
        // Ignore single long frames, and recover one level at a time.
        fast=dt<.0195?fast+1:Math.max(0,fast-2);
        slow=dt>.028?slow+1:Math.max(0,slow-.5);
        if(fast>=wait){up(level-1);since=0}
        else if(level===1&&slow>=7&&deep)down(2);
      }else if(!barred){
        slow=dt>late?slow+(dt>.045?3:dt>.036?1.5:1):Math.max(0,slow-.4);
        if(slow){time+=Math.min(dt,.1);frames++}else time=frames=0;
        if(slow>=8)down(1);
      }
      return level;
    },
  };
}

// The last safety limit. When walking stays slow although the picture is
// already drawn smaller, or although drawing it smaller did not help, distances for small detail shrink in steps, down to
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
