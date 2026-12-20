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

// Eleftheratou (ed.) 2006, pp. 54–55, nos. 119 and 123. One viewBox
// unit per millimetre on the profiles. Body contours are illustrative.
const kappa=frame(336,'House Kappa, west of Road II, and two measured vessels from foundation deposit NMA 17',`
  ${note(15,20,'WEST OF ROAD II',quiet,11)}${note(304,20,'Unscaled',quiet,11,'end')}
  <path d="M194 31H235L226 111H185Z" fill="#34433c"/>
  ${mid(210,76,'II')}${note(241,74,'≈ 4 m',quiet)}
  ${path('M26 64V38 M21 45L26 37L31 45',quiet,1.3)}${note(22,81,'N',quiet)}
  ${note(49,49,'Κ   Wall fragments',mint,13)}${note(49,67,'Deposit NMA 17',quiet,11)}
  ${note(49,101,'Μ   House to south',quiet)}
  ${path('M15 119H305','#43544b',1)}
  ${note(15,139,'FOUNDATION OFFERING',quiet,11)}${note(304,139,'c. 425 BCE',mint,11,'end')}
  ${path('M21 254H300','#43544b',1)}
  ${path('M71.5 167L75 173L80 176V194Q80 199 68 204C52 211 55 238 71 248L67 254H103L99 248C115 238 118 211 102 204Q90 199 90 194V176L95 173L98.5 167 M90 178C114 170 108 204 100 203',gold,1.6,'3 2')}
  ${path('M71.5 167H98.5 M67 254H103',mint,3)}
  ${mid(85,159,'Ø 27 mm',mint,11)}
  ${path('M51 167H41V254H51 M41 167H46',mint,1.2)}
  <g transform="translate(32 211) rotate(-90)">${mid(0,0,'87 mm',mint)}</g>
  ${path('M193 191L198 198C161 220 192 254 205 254H231C244 254 275 220 238 198L243 191',gold,1.6,'3 2')}
  ${path('M193 191H243 M260 191H270V254H260',mint,2)}
  ${mid(218,182,'Ø 50 mm',mint,11)}
  <g transform="translate(287 222) rotate(-90)">${mid(0,0,'63 mm',mint)}</g>
  ${mid(85,274,'Oil flask')}${mid(218,274,'Miniature pot')}
  ${mid(85,290,'NMA 1715',quiet,11)}${mid(218,290,'NMA 409 / 401',quiet,11)}
  ${path('M15 301H305','#43544b',1)}
  ${path('M17 319H38',mint,3)}${note(44,323,'Measured',mint)}
  ${path('M152 319H173',gold,1.6,'3 2')}${note(179,323,'Inferred profile',gold)}
`);

export const eastDetails={
  'east-theta':{
    title:'House Θ · The southern approach',
    svg:theta,
    caption:'Wall 1082 bounds room 10 on the north, 1136 on the west. The excavator projected wall 985 east of it. The south edge lies beyond the trench. The burial may predate the house. Room numbers follow the early Hellenistic restoration in Eleftheratou, AD 60 B1 (2005), pp. 41–42, figs. 1–3. Both street widths span multiple phases (AGO 8637, fig. 20). Occupation in 406 BCE remains uncertain.',
  },
  'east-kappa':{
    title:'House Κ · The foundation offering',
    svg:kappa,
    caption:'Only fragments of the walls survive. The street width is a multi-period observation (AGO 8637, fig. 20). The two vessel types share a scale. The museum catalogue assigns both miniature cooking pots the same height and rim diameter. The offering dates activity here, leaving the room plan open. See Eleftheratou (ed.), 2006, fig. 4, pp. 54–55, nos. 119 and 123.',
  },
};
