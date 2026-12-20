// Evidence drawings in local units only. These are never joined to the scene
// or used as build footprints. Text and shapes come from this module alone.
const mint='#9cd7bb', gold='#efc486', muted='#b3bdb4', white='#f8f1df';
const path=(d,stroke=mint,width=3,fill='none',dash='')=>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-dasharray="${dash||'none'}"/>`;
const guide=d=>path(d,gold,1.5,'none','5 4');
const label=(x,y,s,c=white,a='middle',size=12)=>
  `<text x="${x}" y="${y}" text-anchor="${a}" font-size="${size}" fill="${c}">${s}</text>`;
const h=(x,y,w,s)=>path(`M${x} ${y-5}v10m0 -5h${w}m0 -5v10`,muted,1)+label(x+w/2,y-8,s);
const v=(x,y,d,s)=>`<g transform="translate(${x} ${y+d}) rotate(-90)">${h(0,0,d,s)}</g>`;
const scale=(x,y,px,m)=>path(`M${x} ${y}h${m*px}`,white,4)+
  path(`M${x} ${y}h${m*px/2}`,mint,4)+path(`M${x} ${y-5}v10m${m*px/2} -10v10m${m*px/2} -10v10`,white,1)+
  label(x+px*m+8,y+4,m+' m',muted,'start',11);
function plate(title,height,caption,...drawing){
  return {title,caption,svg:`<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" width="100%" viewBox="0 0 320 ${height}" font-family="system-ui, sans-serif">${drawing.join('')}</svg>`};
}

// Shear 1973, pp. 147, 150–151. Fig. 4 supplies orientation only.
// The fourth-century room arrangement must not fill these fifth-century plots.
const east=plate('Eastern terrace · outer limits',293,
  'Straightened outer dimensions, north up. All four walls were found. The heavy lines identify the two sides with polygonal blue limestone. Entrances and internal divisions are unresolved.',
  label(160,19,'Street along the north side',muted),
  h(65,48,189,'≈ 12.60 m'),v(52,61,181.5,'≈ 12.10 m'),
  path('M65 61V242.5H254',mint,2),path('M65 61H254V242.5',mint,5),
  label(160,139,'Central court'),label(160,157,'Extent uncertain',gold),
  label(160,202,'Partition fragments',muted),label(160,218,'omitted',muted),
  scale(65,270,15,5));
const west=plate('Western terrace · east room',246,
  'The room opens west into the court. The arrow gives the side and offset of the door only. The hearth belongs to the lowest floor. Its orientation here is illustrative and continued use in 406 BCE is uncertain.',
  h(81,32,193.5,'4.30 m'),v(295,53,121.5,'2.70 m'),
  path('M81 119V53H274.5V174.5H81V166'),
  guide('M81 119V166M41 143H98m-8 -6l8 6-8 6'),
  label(42,131,'Court',gold),
  path('M159.3 101h36.9v25.65h-36.9Z',gold,1.6,'#644b31','4 2'),
  label(178,86,'Mudbrick hearth'),label(178,147,'0.82 × 0.57 m',gold),
  label(172,199,'Hearth rises 0.095 m above the clay floor',muted),
  scale(81,226,45,2));

// Young 1951, pp. 188–201. No restored threshold, south edge or roofing.
const a=plate('House A · northern entrance',234,
  'The north wall falls just short of 6 m. The diagram takes the 1.50 m offset to the east jamb. The sill is missing. The dashed east wall follows its earlier bedding. The southern extent is open.',
  label(162,19,'Lane ends at the north façade',muted),
  h(170,50,50,'1.25 m'),h(220,50,60,'1.50 m'),
  path('M42 68H170M220 68H280V86',mint,5),
  guide('M280 86V178'),path('M42 68V176',muted,3),
  label(26,119,'B',muted),
  path('M195 59V94m-6 -7l6 7 6 -7',gold,1.6),
  label(160,119,'East room · 3.90 m wide'),label(160,137,'Tamped red clay',muted),
  label(160,173,'South limit unknown',gold),
  scale(42,209,40,2));
const b=plate('House B · section through east wall',256,
  'Vertical levels are relative to the lane. The 0.50 m stone top carried sun-dried brick. The buried face widens by about 0.20 m. Foundation depth, upper wall height and horizontal floor extents are open.',
  h(132,28,50,'0.50 m'),
  guide('M132 38V85M182 38V85'),label(194,60,'Mudbrick',gold,'start'),
  path('M112 225V120H132V85H182V225',mint,2),
  path('M112 225V120H132V85H182V225Z','none',0,'#9cd7bb28'),
  path('M22 115H132M182 205H300',white,2),
  label(68,103,'Floor +0.90 m'),label(244,192,'Lane 0 m'),
  label(61,150,'Interior',muted),label(61,166,'fill',muted),
  v(212,85,120,'1.20 m'),label(242,90,'+1.20 m',mint),
  scale(22,233,100,0.5));
const e=plate('House E · walls and beddings',299,
  'The rectangle gives reported outer dimensions. The south bedding survives only in part, so its full line is dashed. The two floor remnants do not locate partitions. Workshop F may have belonged to this property.',
  label(160,20,'Shared north wall with F',muted),h(92,47,132,'5.50 m'),
  v(65,62,187.2,'7.80 m'),path('M92 249.2V62H224V249.2'),guide('M92 249.2H224'),
  label(158,142,'Floor remnants'),label(158,160,'at two levels',muted),
  label(158,205,'Plan unresolved',gold),
  label(269,121,'Earlier',muted),label(269,137,'gutter',muted),
  label(33,115,'Street',muted),
  label(224,273,'Square to south',muted),scale(65,275,24,2));

// Young, pp. 238–240, figs. 16–17. Cell boundaries indicate only the
// communication sequence. Distances between the doors were not transcribed.
const k=plate('House K · approach and room connections',308,
  'The outer spans and 3 m north strip use one scale. Gold partitions and arrows show room connections only. The two western rooms had no direct link. The eastern closure and much of the south wall are lost.',
  label(159,18,'Northern passage from the lane',muted),
  h(64,45,184.8,'≈ 8.40 m to scarp'),v(48,63,189.2,'8.60 m'),
  path('M82 63H64V252.2H92M82 63H215.8M64 129H115'),
  guide('M92 252.2H248.8M149 63V252.2M115 129H248.8'),
  label(283,165,'Scarp',muted),
  path('M249 60V113m0 13V222',muted,1,'none','1 4'),
  v(271,63,66,'3.00 m'),
  label(107,88,'NW'),label(194,90,'Court?',gold),
  label(107,198,'SW'),label(196,198,'SE'),
  path('M231 50V78m-5 -6l5 6 5 -6M131 105h36m-6 -5l6 5-6 5M131 105l6 -5m-6 5 6 5M131 174h36m-6 -5l6 5-6 5M131 174l6 -5m-6 5 6 5M197 110v38m-5 -6l5 6 5 -6M197 110l-5 6m5 -6 5 6',gold,1.8),
  scale(64,281,22,2),label(221,285,'Entry ≈ 1.50 m',muted));
const l=plate('House L · west frontage',284,
  'Only the northwest corner and portions of two walls remain. The four pits held flat bedding stones. Their count is given without assigning spacing, post heights or a balcony. The possible eastern return is omitted.',
  label(163,20,'House K to north',muted),
  path('M154 47H111V237'),v(92,47,190,'7.60 m preserved'),
  guide('M154 47H213M111 237V256'),
  label(44,112,'Lane',muted),label(44,138,'Four pits',mint),label(44,154,'in rock',mint),
  label(208,116,'Polygonal limestone'),label(208,135,'against cut rock',muted),
  label(207,225,'South end lost',gold),scale(164,259,25,2));
const corner=plate('Corner house · street levels',218,
  'Only the east wall ties the house to the north–south route. The two fifth-century street surfaces indicate nearly a metre of rise. Horizontal distances, the transition and the house floor level are unknown.',
  label(155,23,'Relative heights · schematic',gold),
  path('M180 76H300M20 160H129',mint,3),label(241,62,'Piraeus Street'),
  label(75,131,'North–south'),label(75,146,'route'),
  guide('M129 160H186M128 76H180'),v(159,76,84,'≈ 1 m'),
  label(162,194,'No stair flight survives',muted));

// Shear 1969, fig. 2. Use the preserved band, not later orthostates.
// No attempt to turn the 19.75 m corner span into a rectangular plan.
const mikion=plate('Marble workshop · first phase',316,
  'Parallel walls drawn separately at the same scale. The partition northwest of rooms 2 and 3 survives as rubble, then as a footing trench running northeast. Their lateral spacing remains open. The corner span uses a smaller scale. See Shear pp. 385–386.',
  label(160,19,'Southeast wall · trimmed inner face',muted),h(32,46,256,'8 m preserved'),
  path('M32 59H288V76.6H32Z',mint,1.6,'#314d3e'),
  scale(32,96,32,2),label(220,100,'0.55 m high',mint),
  label(160,133,'Interior partition · 0.50 m high',muted),
  h(32,166,92.8,'2.90 m'),h(124.8,166,155.2,'4.85 m'),
  path('M32 178h92.8v16H32Z',mint,1.6,'#314d3e'),guide('M124.8 194H280'),
  label(78,214,'Rubble',mint),label(202,214,'Trench only',gold),
  path('M22 233H298',muted,.5),h(32,269,256,'19.75 m between corners'),
  scale(32,293,256/19.75,5));
export const agoraDetails={
  'agora-ne-east':east,'agora-ne-west':west,'agora-industrial-a':a,'agora-industrial-b':b,
  'agora-industrial-e':e,'agora-industrial-k':k,'agora-industrial-l':l,
  'agora-corner-house':corner,'agora-mikion':mikion,
};
