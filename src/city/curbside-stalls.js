// Street vendors on the Way, Marble Workers, Tripods and Peripatos.
// Keep frame, awning, stock and collision posts together. A few pitches
// move to the opposite verge where the terraces crowd the carriageway.
// The key is the original metre station. Values give the new centre,
// optional change of angle and fraction of the original footprint.
// At the eastern elbow the path turns from (100,60) to (13.5,45).
// Pair the two exposed uphill counters on the gentler outer shoulder
// and face both across the new bearing. Their approach stays clear
// of the pottery and the long cross-slope below the Acropolis.
const elbow=Math.atan2(60,100)-Math.atan2(45,13.5);
// Leave the full width of approach paths between adjacent counters.
// Changes here carry the cloth, wares, support posts and collision together.
export const meliteCounter=[-444.13,-299.10];
const pitches=new Map([
  ['-645,-757',[-642.85,-755.03]],
  ['-463,-261',[-462.99,-260.43]],
  ['-907,-322',[-905.89,-321.4]],
  ['238,-107',[237.1,-108.05]],
  ['131,-240',[132.61,-238.98]],
  ['89,-251',[86.48,-252.21]],
  ['2,-304',[0.54,-304.25]],
  ['-934,-337',[-933.49,-337.15]],
  ['-858,-273',[-864.99,-278.79,0.16,0.91]],
  ['-750,-153',null], // No street-facing pitch clear of the uphill landing.
  ['-683,-114',[-675.54,-107.82,-0.16]],
  ['-673,-764',[-675.15,-764.92,0,0.91]],
  ['-662,-87',[-661.5,-88.13,-0.16]],
  ['-635,-88',[-641.85,-88.14,0.16,0.91]],
  ['-631,-719',[-631.99,-718.34]],
  ['-600,-709',[-598.07,-706.77]],
  ['-598,-88',[-592.23,-90.48]],
  ['-588,-672',[-587.39,-672.03]],
  ['-557,-664',[-553.62,-660.24]],
  ['-546,-631',[-534.49,-642.53,Math.PI]],
  ['-513,-622',[-515.32,-624.23]],
  ['-505,-592',[-509.97,-598.38,0,0.9]],
  ['-816,-229',null], // The yard walls leave no room.
  ['-481,-190',[-480,-192.67]],
  ['-445,-296',meliteCounter],
  ['-274,-335',[-273.03,-332.96]],
  ['-242,-311',[-237.85,-308.63,Math.PI/2,0.91]],
  // Face the foot pass from the outer slope, clear of the Way.
  ['-237,-70',[-241.14,-82.52]],
  ['-222,-133',[-211.12,-141.04,0,0.82,0.918]],
  ['-220,42',[-221.06,45.73,0.16,0.91]],
  ['-219,-196',[-189.34,-201.16,0,0.91,1.794]],
  ['-218,-27',null],
  ['-216,16',[-213.04,14.61]],
  ['-213,-246',[-203.36,-243.63,0,1,1.989]],
  ['-205,-39',null], // The bank of the ramp forecourt.
  ['-204,-174',[-187.88,-173.57,0,0.91,1.381]],
  ['-199,58',null],
  ['-189,92',[-192.3,94.2]],
  ['-183,-58',null], // The way in to the Klepsydra and its court.
  ['-169,-326',[-168.53,-325.52]],
  // Keep the F086 junction open. Stay on the north verge of Tripods.
  ['-126,-329',[-121.25,-328.01]],
  ['-94,-312',[-100.32,-312.35,-0.16,0.91]],
  ['-65,-317',[-66.27,-319.32]],
  ['-28,-299',[-26.11,-309.45,Math.PI]],
  ['15,180',[10.56,176.59]],
  ['29,-284',[34.62,-293.04,Math.PI]],
  ['39,195',[41.57,195.87]],
  ['72,-272',[79.63,-269.58,0,0.91]],
  ['111,187',[105.05,188.26,-0.16]],
  ['139,-77',[192.52,-55.93,elbow-Math.PI,.92]],
  ['160,132',null],
  ['165,-73',[194,-50.5,elbow,.90]],
  ['173,102',null],
  ['174,149',[173.56,155.29]],
  ['206,-158',[199.11,-168.8,0.16,0.9]],
  ['233,-39',[230.67,-39.47]],
  ['248,-70',[247.69,-68.77]],
]);

// Retain each station's scale draws and textile colour even when the
// slope is too steep for a stall or the Odeion occupies the site.
export function fitStreetCounter(a,index,random){
  const scaleX=.9+random()*.25,scaleZ=.9+random()*.20;
  const pitch=pitches.get(Math.round(a.x)+','+Math.round(a.z));
  if(pitch===null)return null;
  const [x,z,turn=0,scale=1,face]=pitch??[a.x,a.z];
  // `face` turns a stall towards the Way where that has left the old frontage.
  return {x,z,ry:face??a.ry+turn,scaleX:scaleX*scale,scaleZ:scaleZ*scale,workshop:a.workshop,index};
}
