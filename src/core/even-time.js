// Pictures do not come at even distances: one takes two beats of the screen,
// the next three. The length of a frame is known only when it is over, while
// its picture is still to be shown, so he would take his long steps in the short
// pictures and his short ones in the long. A walk looks even when the steps are.
// Give each frame the mean of the last ones, and pay the difference back in
// small parts, so that the play never runs away from the clock.
export function evenTime({span=8,pay=.15,stop=.12}={}){
  const last=[];let sum=0,owed=0;
  return {
    get owed(){return owed},
    reset(){last.length=0;sum=owed=0},
    /** Seconds since the last picture → seconds to play in this one. */
    step(real){
      if(!(real>0))return 0;
      const mean=last.length?sum/last.length:real;
      // A halt is no rhythm. It is played as it was, and the count begins anew.
      if(real>=stop||real>3*mean+.012){last.length=0;sum=owed=0;return real}
      last.push(real);sum+=real;if(last.length>span)sum-=last.shift();
      const m=sum/last.length;owed+=real-m;
      const back=Math.max(-pay*m,Math.min(pay*m,owed*pay));owed-=back;
      return m+back;
    },
  };
}
