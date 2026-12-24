// Context diagrams for the Makrygianni excavations. The house relationships
// are schematic. Only the artefact dimensions use a shared metric scale.
const mint='#9cd7bb', gold='#efc486', quiet='#b3bdb4', white='#f8f1df';
const frame=(height,label,content)=>`<svg width="100%" viewBox="0 0 320 ${height}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  <rect width="320" height="${height}" rx="6" fill="#15211d"/>
  <g font-family="Arial, sans-serif" font-size="12" fill="${white}">${content}</g></svg>`;
const note=(x,y,content,color=white,size=12,align='start')=>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${align}">${content}</text>`;
const path=(d,color=mint,w=1.6,dash='')=>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const mid=(x,y,content,color=white,size=12)=>note(x,y,content,color,size,'middle');
const badge=(x,y,title)=>`<circle cx="${x}" cy="${y}" r="10" fill="${mint}"/>${mid(x,y+4,title,'#15211d',12)}`;

// Eleftheratou, AD 60 B1, pp. 41–42, figs. 1–3. The published restoration
// is early Hellenistic. Only the junction, room relationships and reported
// boundaries are indicated. The southern limit lies outside the trench.
const theta=frame(348,'House Theta, room relationships and surviving limestone foundations at the southern approach',`
  ${note(15,20,'ROOM RELATIONSHIPS',quiet,11)}${note(304,20,'Unscaled',quiet,11,'end')}
  <path d="M14 31H305V57H48V254H14Z" fill="#34433c"/>
  ${mid(170,48,'Road I   ·   3.5–4.5 m',white)}
  <g transform="translate(35 156) rotate(-90)">${mid(0,0,'Road II   ·   about 4 m')}</g>
  ${path('M65 91V67 M60 74L65 66L70 74',quiet,1.3)}${note(77,76,'N',quiet,11)}
  ${badge(202,81,7)}${note(218,85,'Dining room')}
  ${badge(202,119,8)}${note(218,123,'Vestibule')}
  ${path('M202 92V108 M202 130V144',mint,1.6)}
  ${mid(112,108,'Inner court',mint,13)}${mid(112,124,'1 · 2 · 3',quiet)}
  ${path('M145 252V150Q145 134 127 134H115 M145 149Q145 119 167 119H187',gold,1.9,'4 3')}
  ${path('M120 129L114 134L120 139 M182 114L188 119L182 124',gold,1.6)}
  ${path('M180 213V146H269',mint,4)}
  ${path('M269 146V235H180V213',gold,2,'5 4')}
  ${note(224,141,'1082',mint,10)}
  <g transform="translate(173 206) rotate(-90)">${note(0,0,'1136',mint,10)}</g>
  ${note(276,165,'985',gold,10)}${note(276,177,'ext.',gold,10)}
  ${badge(224,182,10)}${mid(224,208,'South room',white,11)}
  ${note(66,177,'9 · Passage',gold,12)}
  ${note(66,193,'Proposed',gold,11)}${note(66,207,'entry',gold,11)}
  ${note(156,254,'Road X ?',gold,11)}
  ${path('M15 269H305','#43544b',1)}
  ${path('M16 286H37',mint,4)}${note(44,290,'Foundation',mint)}
  ${path('M157 286H178',gold,2,'4 3')}${note(185,290,'Inferred extent',gold)}
  ${note(15,314,'Tile grave in passage 9',white,12)}
  ${note(15,332,'0.70 m long × 0.33 m maximum surviving width',quiet,11.5)}
`);

// Eleftheratou 2006 nos. 119–120, Museum NMA 1715. Dimension lines
// share one unit per mm. No body restoration or house footprint implied.
function oilMeasures(x,h,r,b){
  const y=235-h;
  return path('M'+x+' '+y+'v'+h+'m-4 0h8M'+(x-4)+' '+y+'h8',mint,1.5)+
    path('M'+(x+49-r/2)+' '+y+'h'+r+'M'+(x+49-b/2)+' 235h'+b,gold,3)+
    mid(x+49,y-11,'Rim '+r,gold,11)+mid(x+49,253,'Base '+b,gold,11)+
    mid(x+49,201,'H '+h,mint,12);
}
const kappa=frame(350,'House Kappa fragments and unplaced NMA 17 oil flasks',`
  ${note(15,22,'Κ   Classical wall fragments',mint,14)}
  ${note(15,43,'West of II, north of Μ. Entry unknown.',quiet,12)}
  ${path('M15 58H305','#43544b',1)}
  ${note(15,80,'NMA 17   ·   c. 425 BCE   ·   Road VI',white,13)}
  ${note(15,99,'Relationship to house walls uncertain.',quiet,12)}
  ${oilMeasures(34,88,28,35)}${oilMeasures(183,82,25,39)}
  ${mid(83,277,'NMA 1715')}${mid(232,277,'NMA 1716')}
  ${mid(83,296,'Museum',quiet,11)}${mid(232,296,'2006, no. 120',quiet,11)}
  ${path('M15 314H305','#43544b',1)}
  ${note(15,336,'Height and diameters in millimetres',mint,12)}
`);

export const eastDetails={
  'east-theta':{
    title:'House Θ · The southern approach',
    svg:theta,
    caption:'Wall 1082 bounds room 10 on the north, 1136 on the west. The excavator projected wall 985 east of it. The south edge lies beyond the trench. The burial may predate the house. Room numbers follow the early Hellenistic restoration in Eleftheratou, AD 60 B1 (2005), pp. 41–42, figs. 1–3. Both street widths span multiple phases (AGO 8637, fig. 20). Occupation in 406 BCE remains uncertain.',
  },
  'east-kappa':{
    title:'House Κ · Walls and a separate pit record',
    svg:kappa,
    caption:'AGO 2116 reports only fragments. Eleftheratou 2006, fig. 4, pp. 52–55 associates NMA 17 with Κ. The Museum places the pit on NMA VI. NMA 1715 body diameter 44 mm. Its 2006 no. 119 dimensions were 87 mm high, 27 mm rim, 36 mm base. NMA 1716 uses no. 120. Keep the offering unplaced and buried. The later Λ assemblage belongs to another deposit.',
  },
};
