// Relative sections for unregistered finds. Coordinates below are page units.
// Reported dimensions are labelled independently of schematic contours.
const paper='#15211d', chalk='#f8f1df', mint='#9cd7bb', gold='#efc486', muted='#b3bdb4';
const line=(d,c=mint,w=1.6,dash='')=>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const area=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const text=(x,y,s,c=chalk,size=12,a='start')=>
  `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${a}">${s}</text>`;
const mid=(x,y,s,c,size)=>text(x,y,s,c,size,'middle');
const end=(x,y,s,c,size)=>text(x,y,s,c,size,'end');
const rule=y=>line(`M15 ${y}H305`,'#43544b',1);
const heading=(y,s,t)=>text(15,y,s,muted,11)+end(305,y,t,muted,11);
const sherd=(x,y)=>`<g transform="translate(${x} ${y})">${area('M0 0L13 -3L16 1L9 7L2 5Z',gold)}${line('M2 2L13 0',paper,1)}</g>`;
const rubble=(x,y)=>`<g transform="translate(${x} ${y})">${area('M0 0L4 -14L17 -19L24 -8L21 0ZM24 0L27 -9L39 -15L49 -9L52 0ZM18 -19L41 -24L38 -17L25 -10Z',mint)}</g>`;
const plate=(title,h,body,caption,sources=[])=>({
  title,caption,sources,
  svg:`<svg width="100%" viewBox="0 0 320 ${h}" role="img" aria-label="${title}" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="${h}" rx="6" fill="${paper}"/><g font-family="Arial, sans-serif">${body}</g></svg>`
});

// Only two archaeological levels share an elevation here if a source
// actually relates them. Independent contexts occupy separate panels.
const y1=plate('Building Y1 · Beneath the later halls',313,
  heading(21,'SECTION  ·  KERAMEIKOS','Unscaled')+
  text(15,48,'Second half of the fifth century BCE',mint,13)+
  rubble(34,94)+line('M18 94H145',chalk,2)+
  text(161,81,'Low rubble remains',mint)+text(161,98,'Floor horizon')+
  sherd(55,109)+sherd(95,118)+text(161,120,'Pottery below',gold)+
  area('M18 143Q72 132 145 143V168H18Z','#665337')+
  line('M18 143Q72 132 145 143',gold)+
  text(161,149,'Abandoned riverbed',gold)+text(161,165,'Sand to south and west',muted,11)+
  rule(183)+heading(203,'SEPARATE CONTEXT','Y1')+
  area('M30 223Q30 265 72 265T114 223Z','#3b4034')+
  line('M18 222H30Q30 265 72 265T114 222H126',chalk,3)+
  sherd(55,245)+sherd(82,237)+text(145,233,'Lime-coated pit')+
  text(145,250,'Cooking pottery',gold)+text(145,267,'Late fifth century BCE',muted,11)+
  text(15,297,'The positions of rooms remain unresolved.',muted,12),
  'The 1990–92 campaigns found low walls and disconnected foundations. The fragments here illustrate materials and relative sequence only. A lime-coated pit yielded evidence for the end of Y1 by the close of the fifth century. Its status in 406 BCE is uncertain. The formal rooms and peristyle belong to later buildings. See AGO 16547 §3, 16551 and 16391.');

const well=plate('Building Y1 · The construction cut',296,
  heading(21,'PLAN OF CUT','Unscaled')+
  '<circle cx="98" cy="111" r="67" fill="#333b30" stroke="#9cd7bb" stroke-width="2"/>'+
  line('M31 111H165M31 105V117M165 105V117',mint,1.4)+
  mid(98,101,'Almost 3 m',mint,13)+mid(98,129,'across the cut',chalk,11)+
  text(185,72,'Well mouth',gold)+text(185,89,'Diameter unknown',muted,11)+
  text(185,120,'Curb and lining',gold)+text(185,137,'Form unresolved',muted,11)+
  rule(193)+heading(212,'DATING EVIDENCE','AGO 16551')+
  line('M24 230V271',muted,1.4,'3 3')+
  '<circle cx="24" cy="233" r="4" fill="#9cd7bb"/><circle cx="24" cy="271" r="4" fill="#b3bdb4"/>'+
  text(38,237,'Cut fill  ·  Second half of fifth century BCE',mint)+
  text(38,275,'Destruction  ·  Sixth century CE',muted),
  'Knigge’s 1991 campaign, reported in BCH 116.2 (1992), pp. 836–839, gives the diameter of the construction trench. The cut and pottery below the floor date Y1. The blank centre leaves the shaft unmeasured. Long survival across rebuilding episodes cannot establish uninterrupted use or the form of a curb in 406 BCE.');

const bathSource={
  title:'J. Stroszeck, Athen, Griechenland. Kerameikos, e-Forschungsberichte des DAI 2014/2',
  url:'https://publications.dainst.org/journals/efb/article/download/1749/4657#page=5',
  locator:'pp. 48–49, figs. 3–7, Round Bath phase 1, plan and measured chamber levels'
};

// Vertical elevation of the floors only, 100 drawing units per metre.
// The upper section is unfolded along the passages. The plan below
// restores the U-turn, which would disappear in a straight section.
const floors=[['Z18',53,41.52],['Z21',143,41.67],['Z19',233,41.89]];
const fy=z=>Math.round(185-(z-41.52)*100);
const bath=plate('Round Bath · The three cisterns',462,
  heading(21,'UNFOLDED SECTION','Schematic')+
  text(15,41,'Second half of the fifth century BCE',mint)+
  area('M15 76H263V191H15Z','#594632')+
  floors.map(([id,x,z],i)=>{
    const b=fy(z),top=76;
    const d=`M${x-11} ${top}Q${x-20} 109 ${x-22} ${b-3}Q${x} ${b+3} ${x+22} ${b-3}Q${x+20} 109 ${x+11} ${top}`;
    return area(d+'Z',paper)+line(d,mint,2.5)+mid(x,66,id,chalk,13)+
      mid(x,207,z.toFixed(2)+' m',mint,11.5)+
      (i===2?'':line(`M${x+20} ${b-14}L${x+70} ${fy(floors[i+1][2])-14}`,paper,17)+
        line(`M${x+20} ${b-6}L${x+70} ${fy(floors[i+1][2])-6}`,mint,2));
  }).join('')+
  line('M53 185H279M233 148H279',gold,1,'3 3')+
  line('M271 148H279V185H271',gold,1.4)+
  '<g transform="translate(296 167) rotate(-90)">'+mid(0,0,'+0.37 m',gold,12)+'</g>'+
  text(15,225,'Floor levels in the excavation datum',muted,11)+rule(237)+
  heading(255,'PASSAGE ROUTE','Unscaled')+
  line('M20 294H54M45 289L54 294L45 299',gold,2)+
  text(15,282,'Feed',gold,11)+
  line('M68 294Q84 281 108 281H160H216Q254 281 254 305T216 329H160',mint,3)+
  [[68,294,'Z18'],[160,281,'Z21'],[160,329,'Z19']].map(([x,y,s])=>
    `<circle cx="${x}" cy="${y}" r="17" fill="${paper}" stroke="${mint}" stroke-width="2"/>`+mid(x,y+4,s)).join('')+
  mid(219,309,'U-turn',chalk,11)+text(266,309,'East',muted,11)+
  text(15,332,'Lined with mortar',muted,11)+rule(356)+
  heading(376,'MEASURED RANGE','Capacity 11.3 m³')+
  text(15,397,'Mouth Ø 0.75–0.87 m    ·    Base Ø ≈ 1.45 m')+
  text(15,415,'Depth 2.50–2.57 m')+
  text(15,433,'Passages 0.70–0.80 m wide at the foot')+
  text(15,451,'Height 1.00–1.10 m under pointed ceilings'),
  'The water line beneath the road fed Z18. Waterproof mortar covered the clay cuts and the passages with shallow central grooves. The Z21–Z19 passage doubles back about 2.50 m east of the chambers. The floor levels differ by 0.37 m overall. Stroszeck’s detailed 2014 account identifies Z19 for drawing water, while the preliminary AGO 2976 names Z21. Settling is a proposed function. Destruction came late in the fifth century BCE. The precise year remains open.',[bathSource]);

const roadbed=plate('Sacred Way · Beneath the carriageway',303,
  heading(21,'NORTHWEST OF THE SACRED GATE','Unscaled')+
  text(15,45,'Later road surface',muted)+line('M15 55H305',muted,2,'6 4')+
  text(15,84,'First road  ·  479/478 BCE',mint,13)+
  area('M15 95H305V145H15Z','#364a43')+line('M15 95H305',mint,3)+
  [22,76,130].map(x=>rubble(x,132)).join('')+
  line('M196 96H202V145H196',chalk)+text(211,116,'0.30 m')+text(211,133,'Stone bed')+
  area('M15 146H305V221H15Z','#7d4734')+
  area('M28 169L86 158L90 185L32 197ZM110 161L151 164L149 197L109 194Z','#cfb99a')+
  sherd(52,207)+sherd(124,208)+text(168,170,'Red levelling clay')+
  text(168,189,'Reused blocks')+text(168,208,'Pottery',gold)+
  line('M15 228L66 225L95 231L147 226L246 229L305 225',gold,2)+
  text(15,248,'Fire traces  ·  Persian destruction',gold)+
  rule(263)+text(15,285,'Seven blocks included five funerary pieces.',muted),
  'Niemeier and Mattern, 2005, AGO 86 §1. The excavators found the first surface beneath a later one. The sherds in the clay span the late eighth to early fifth centuries BCE. The stone bed alone has a reported thickness. The symbols show types of material and do not plot the individual blocks. These levels cannot fix the visible road edges of 406 BCE.');

const underA=plate('House Α · Earlier activity below room 9',292,
  heading(21,'MAKRYGIANNI  ·  SECTOR 1','Unscaled')+
  text(15,49,'Roman House Α',muted,13)+end(305,49,'2nd–6th centuries CE',muted,11)+
  line('M19 65H301M36 65V53M284 65V53',muted,4)+
  mid(160,83,'Room 9 in the eastern range',muted,11)+
  area('M18 101L107 104L149 98L209 101L302 98V153H18Z','#3d3930')+
  [25,55,85].map(x=>`<g transform="translate(${x} 113)">`+
    area('M0 7L8 1L19 9L6 12ZM9 23L21 17L25 25L12 26Z','#d7c8a9')+'</g>').join('')+
  text(130,123,'Marble chips and dust',gold)+text(130,141,'Later stoneworking',gold)+
  line('M23 165H297',muted,1.2,'2 5')+
  line('M31 201H91M54 201V180M207 201H272M246 201V187',mint,4)+
  mid(160,223,'Walls  ·  Late fifth century BCE',mint,13)+
  rule(238)+text(15,260,'Wall directions, room divisions and use',muted)+
  text(15,277,'remain unknown for the earlier occupation.',muted),
  'The 2000 campaign distinguished the walls below marble debris under room 9 (AGO 1705, fig. 2). Its workshop estimate spans the second to first centuries BCE. The 2004 report places activity in the wider workshop from the first century BCE into the first century CE (AGO 2116, fig. 6). Neither dates the earlier walls to a specific year.');

const masonry=plate('Makrygianni · From room to courtyard',307,
  heading(21,'MATERIAL SECTION','Unscaled')+
  mid(80,52,'Room',mint,13)+mid(240,52,'Open court',mint,13)+
  area('M129 56H191V150H129Z','#a87956')+
  line('M129 79H191M129 104H191M129 129H191M155 56V79M170 79V104M155 104V129M170 129V150',paper,2)+
  text(14,99,'Unfired brick',gold)+line('M94 94H139',gold,1.4)+
  area('M120 151H199V225H120Z','#5b6c61')+
  line('M120 179L149 174L161 180L199 171M120 199L136 208L174 197L199 203M146 151L149 174M178 176L174 197M136 208L139 225',paper,2)+
  text(224,126,'Stone base',mint)+line('M218 122L178 159',mint)+
  area('M15 197H120V225H15ZM199 197H305V225H199Z','#73583e')+
  line('M15 196H120',gold,3)+
  Array.from({length:7},(_,j)=>`<ellipse cx="${207+15*j}" cy="194" rx="6.8" ry="${3+j%2}" fill="${mint}"/>`).join('')+
  mid(68,162,'Pressed earth')+mid(68,178,'or clay')+
  mid(253,176,'Pebbles')+rule(240)+
  text(15,261,'Some courts used terracotta chips.',chalk)+
  text(15,281,'Classical and Hellenistic evidence',muted)+
  text(15,297,'No course sizes or level offsets assumed.',muted,11),
  'The catalogue describes a group of houses across several centuries. A narrow passage usually led to a small court. A workshop could have separate access from the street. This comparative section illustrates material choices only. The reports used here do not resolve brick sizes, joints or individual floor levels in 406 BCE. Eleftheratou (ed.), 2006, pp. 12–15, fig. 4.');

// 0.4 viewBox units per millimetre. No bore, spigot or wall gauge is implied.
const pipe=plate('METRO-I · A terracotta supply pipe',289,
  heading(21,'ONE PIPE SECTION','Scaled outline')+
  text(15,46,'Second half of the fifth century BCE',mint,13)+
  line('M34 87V76H262V87',mint,1.4)+mid(148,68,'570 mm',mint)+
  '<rect x="34" y="95" width="228" height="43.2" fill="#955937" stroke="#efc486" stroke-width="1.4"/>'+
  line('M34 116.6H262',gold,1,'6 4')+
  line('M268 95H275V138.2H268',mint,1.4)+
  '<g transform="translate(292 116.6) rotate(-90)">'+mid(0,0,'Ø 108 mm',mint,11)+'</g>'+
  line('M34 158H74M34 153V163M74 153V163',chalk,2)+text(81,162,'100 mm',muted,11)+
  end(300,162,'Side view',muted,11)+rule(178)+
  text(15,199,'M 2564 Α–Γ  ·  M 2565 Α–Β',gold,13)+
  text(15,218,'Museum catalogue, no. 22',muted,11)+
  line('M19 247H99M123 247H158',gold,6)+line('M100 247H120',muted,1.6,'3 3')+
  text(172,251,'Route uncertain',muted)+
  text(15,274,'The gap is schematic.',muted,11),
  'The length and diameter follow Eleftheratou (ed.), 2006, pp. 26–27, no. 22. Bore, wall thickness and joint form remain open. The 2000 report (AGO 1705, southeast extension) also describes fragments south of Road I and a longer section in the Metro excavations. The separate 17.5 m measurement concerns a drain.');

const roadNetwork=plate('Road I · Two uphill routes',308,
  heading(21,'STREET RELATIONSHIPS','Unscaled')+
  mid(160,48,'Dionysos precinct',mint,13)+line('M65 55H255',mint,2)+
  line('M79 151L88 117L156 70L207 119L218 151',gold,2,'5 4')+
  line('M79 151L64 254M218 151L245 254M32 204H279','#536c5e',12)+
  line('M79 151L64 254M218 151L245 254M32 204H279',mint)+
  text(15,134,'NMA-II')+text(231,134,'METRO-I')+
  mid(148,190,'NMA-I')+mid(150,226,'3.5–4.5 m',muted,11)+
  line('M116 150V118M110 126L116 118L122 126',chalk)+text(125,141,'Uphill',muted,11)+
  rule(267)+line('M15 287H39',mint,3)+text(47,291,'Reported links',mint,11)+
  line('M157 287H181',gold,2,'5 4')+text(188,291,'Inferred alignment',gold,11),
  'The late fifth-century section of Road I crosses the climbing network. The excavated width range spans multiple phases. Neither the bends nor the precise convergence above the site are fixed by this diagram. Eleftheratou (ed.), 2006, pp. 12–13, fig. 4, AGO 8637, fig. 20 and AGO 2116, fig. 1.');

const mesogaia=plate('Syntagma · Road north of the Eridanos',278,
  heading(21,'CLASSICAL EXPOSURE','Unscaled')+
  text(15,48,'From Diochares Gate',gold)+end(305,48,'To Mesogaia',gold)+
  area('M67 74H252V144H67Z','#414d3c')+
  line('M67 74H252M67 144H252',mint,2.5)+
  line('M16 74H67M252 74H304M16 144H67M252 144H304',gold,1.5,'4 4')+
  line('M92 74V144M86 80L92 74L98 80M86 138L92 144L98 138',mint)+
  mid(168,105,'7 m across',mint,15)+mid(168,123,'at this section',muted,11)+
  line('M16 182Q59 165 113 179T213 182T304 174','#8bbdce',3)+
  mid(160,201,'Eridanos',chalk)+
  line('M285 128V92M279 99L285 92L291 99',chalk)+end(278,115,'N')+
  rule(217)+text(15,238,'Repeated road levels complicate the date',muted)+
  text(15,255,'of the paving and the exact alignment.',muted),
  'The Syntagma campaign places the road north of the river. Only the Classical width is transferred. The margins, route beyond the trench and distance from the water remain schematic. The three nearby bronze workshops have a collective date range from the fifth century BCE into the first century CE. See Pariente, BCH 118.2 (1994), p. 702, AGO 13677 §1.');

export const easternDetails={
  'east-under-a':underA,
  'east-nma-blocks':masonry,
  'east-metro-pipe':pipe,
  'east-nma-i':roadNetwork,
  'east-mesogaia':mesogaia,
  'east-y':y1,
  'east-y-well':well,
  'east-bath-cisterns':bath,
  'east-gate-roadbed':roadbed,
};
