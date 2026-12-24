// Places the ancient writers name but nobody has securely found. The list and
// its sources are in data/manifests/lost_places_406bce.json. What is decided
// here is where each one could stand among the anchors of this city and how
// large it could be. Every position and plan is conjectural.
//
// `near` lets the city planner find a street front within `reach` metres and
// make room for the plot. `at` fixes a spot on open ground instead. Plans are
// drawn from the back left corner, u along the street and v towards it.
import {quarterPoint} from './agora-layout.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {rockAt} from '../world/areopagus-rock.js';
import {lyceumFrame,lyceumPoint,lyceumSiteTrees,track} from './lyceum-plan.js';
import {courtGrade} from '../arch/civic-courts.js';
const back=0,right=1,front=2,left=3;
const gate=(W,D,s=W/2,w=1.7)=>[0,D,W,D,s,w];
const yard=(W,D,s)=>[[0,0,W,0],[W,0,W,D],[0,0,0,D],gate(W,D,s)];
const white={poros:true,socle:.6,wash:1},ochre={poros:true,socle:.6,wash:3},cream={poros:true,socle:.6,wash:2,dado:6};

// Stone walls round a precinct, as pieces of furniture that need no roof. A
// gap [side, distance along it, width] takes an open gate. On a slope the wall
// goes down in short steps. A wall that holds back a bank may stand higher.
function precinct(W,D,height,...gaps){
  const {H,step=99,frontH=H}=typeof height==='number'?{H:height}:height;
  const out=[],n=v=>+v.toFixed(2);
  for(const [side,L,at,turn] of [[back,W,s=>[s,.25],0],[front,W,s=>[s,D-.25],0],[left,D,s=>[.25,s],Math.PI/2],[right,D,s=>[W-.25,s],Math.PI/2]]){
    let from=0;
    const tall=side===front?frontH:H,run=to=>{
      const parts=Math.ceil((to-from)/step),l=(to-from)/parts;
      if(to-from>.4)for(let i=0;i<parts;i++)out.push(['wall'+n(l)+'x'+tall,...at(from+(i+.5)*l),turn]);
    };
    for(const [g,s,w] of gaps.filter(g=>g[0]===side).sort((a,b)=>a[1]-b[1])){
      run(s-w/2-.2);out.push(['gateway',...at(s),side===left?-Math.PI/2:side===right?Math.PI/2:side===back?Math.PI:0,w]);from=s+w/2+.2;
    }
    run(L);
  }
  return out;
}
// A running track in short lengths, so that it lies on the ground.
const lanes=(u,v,n)=>Array.from({length:n},(_,i)=>['trackLane',u,v+4.96*i]);
// Trees in a loose grid, for the shaded grounds outside the walls.
const grove=(u0,v0,nu,nv,step,kinds)=>Array.from({length:nu*nv},(_,i)=>[u0+(i%nu)*step+1.3*Math.sin(i*2.4),v0+Math.floor(i/nu)*step+1.3*Math.cos(i*1.7),kinds[(i*7)%kinds.length]]);
// A shrine with its image: the name of the statue, and what is laid before it.
const housed=(size,u,v,image,lift=.62)=>{const D=+size.split('x')[1];return [['shrine'+size,u,v],['statueBase',u,v-D/2+.95],['image:'+image,u,v-D/2+.95,0,lift]]};
// Seats on a slope, bending round a level floor.
const seats=(u,v,first,rows,reach)=>Array.from({length:rows},(_,r)=>{
  const q=first+r*1.15,n=Math.floor(2*reach*q/4.15);
  return Array.from({length:n},(_,i)=>{const a=(i-(n-1)/2)*4.15/q;return ['stand',u+q*Math.sin(a),v-q*Math.cos(a),-a]});
}).flat();

// The Lyceum. Places are written in the frame of lyceum-plan.js, whose corner
// lies 38 m in front of the back wall of the site.
function lyceumThings(){
  const W=30,D=26,u0=7,v0=-36,E=Math.PI/2,at=(u,v,...r)=>[u,v+38,...r];
  return [
    // The sanctuary: a low wall, the gate towards the gymnasium, a temple that
    // looks east to its altar, gifts along the wall and beside the way in.
    ...precinct(W,D,{H:1.15,step:7.6},[front,14,2.3]).map(([what,u,v,...r])=>[what,...at(u+u0,v+v0),...r]),
    ['shrine5.2x7.6x3.5',...at(13.4,-25,E)],['statueBase',...at(10.9,-25,E)],['image:apollo',...at(10.9,-25,E),.62],
    ['marbleAltar',...at(24.6,-25,-E)],['tripodRow',...at(22.6,-34.9)],['lykeiosImage',...at(18.9,-29.6,E)],['image:heroBronze',...at(18.9,-29.6,E),.95],
    ['offeringTable',...at(18.6,-20.6,E)],['worshippers',...at(27.6,-28.9,-E)],['votives',...at(35.9,-29.4,-E)],['plaques',...at(35.7,-25.4,-E)],
    ['victorStele',...at(24,-13.6)],['stele',...at(25.8,-13.4)],['stele',...at(27.6,-13.6)],['victorStele',...at(17.4,-13.4)],['sacredBasin',...at(18.6,-11.6)],
    ['bench',...at(35.8,-17,-E)],['bench',...at(9.8,-11.4,Math.PI)],['vases:gift0',...at(24.5,-26.9)],['vases:gift1',...at(17.7,-22.6)],
    // The end of the road: boundary stone and herm, a fountain, a rail for horses.
    ['lykeionHoros',...at(-22.8,-23.6,-1.9)],['hermPlinth',...at(-17,-29.2,-1.2)],['image:herm',...at(-17,-29.2,-1.2),.22],
    ['krene',...at(-.7,-15.6)],['tetherRail',...at(-8,5.4)],
    // The forecourt: a seller of oil under an awning, bread and fruit beside him.
    ['awning',...at(12.4,9.2,Math.PI)],['perfume',...at(12.4,9.4,Math.PI)],['figs',...at(17.2,9.7,Math.PI)],['bench',...at(24.6,11.4,Math.PI)],
    ['tallBase',...at(25.6,-2.6,-.5)],['image:heroBronze',...at(25.6,-2.6,-.5),1.16],['hermPlinth',...at(28.6,1.9,-E)],['image:herm',...at(28.6,1.9,-E),.22],['hermPlinth',...at(28.6,7.6,-E)],['image:herm',...at(28.6,7.6,-E),.22],
    // The gymnasium: undressing room, covered track, sand, wash place.
    ['apodyterion',...at(36.5,4.6)],['xystosWest',...at(50.5,4.9)],['xystosPicture',...at(65.5,4.9)],['xystosMid',...at(80.5,4.9)],['xystosEast',...at(95.5,4.9)],
    ['skamma',...at(57,-9.6)],['washPlace',...at(44.6,-15.6)],['training',...at(67,-8.6,E)],['training',...at(67,-13,E)],['groveBench',...at(57,-16.6)],['groveBench',...at(69.6,-10.8,-E)],
    ['heraklesShrine',...at(80,-10.4)],['smallAltar',...at(80,-7.4)],['oilSkins',...at(74.4,-6.4)],
    // Gifts of the winners, between the columns and the track.
    ['groveBench',...at(48.4,-1.0,Math.PI)],['groveBench',...at(66,-1.0,Math.PI)],['groveBench',...at(90,-1.0,Math.PI)],
    ['victorColumn',...at(47.4,9.7)],['tallBase',...at(58,9.95)],['image:hero',...at(58,9.95,0),1.16],['victorStele',...at(62.4,9.7)],['victorColumn',...at(73,9.7)],['tallBase',...at(88,9.95)],['image:heroBronze',...at(88,9.95,0),1.16],['victorStele',...at(83.6,9.7)],['victorColumn',...at(103,9.7)],
    // The open track, a stade long: sill, turning posts, the turf bank with its shade.
    ['trackStart',...at(track.start,track.v,E)],['trackStart',...at(track.end,track.v,-E)],['turningPost',...at(track.end+3.4,track.v-2.1)],['turningPost',...at(track.end+3.4,track.v+2.1)],['turningPost',...at(track.start-3.4,track.v)],
    ['bankShade',...at(64,28.3,Math.PI)],['bankShade',...at(88,28.3,Math.PI)],['bankShade',...at(112,28.3,Math.PI)],
    // The drill ground: arms along the edge, posts to cut at, a mark for javelins.
    ['armsRack',...at(-6.4,28.4)],['armsRack',...at(3.4,28.4)],['shields',...at(-1.5,28.3)],...[-24,-20,-16,-12].map(u=>['pell',...at(u,41)]),['javelinMark',...at(23.6,36,-E)],['javelinMark',...at(23.6,41,-E)],['groveBench',...at(12,28.6)],
    // Seats along the walks.
    ...[[56,-28.4],[74,-28.8],[94,-28.7],[64,-32.9,Math.PI],[84,-33.1,Math.PI],[120.8,-9.4,E],[125.8,-2,-E],[119,6.4,E],[41.6,-29.2,.6],[132,6.2],[150,6.6],[168,6.6],[39,43.6,-2.4]].map(q=>['groveBench',...at(...q)]),
  ];
}
export const lostSites=[
  // The archons' old halls stood together near the Prytaneion (Ath. Pol. 3.5),
  // east of the Acropolis below the cave of Aglauros. Here they share a square.
  {id:'lost-prytaneion',near:[296,-4],reach:70,size:[15,13.5],
    wings:[{rect:[0,0,15,5.2],doors:[[front,9.6,1.5]],partitions:[[6,0,6,5.2]],...cream},{rect:[0,5.2,4.8,13.5],doors:[[right,4.4,1.2]],turn:true,...cream}],
    edges:[[15,5.2,15,13.5],[4.8,13.5,15,13.5,9.9,1.9]],
    things:[['hearth',9.9,8.4],['axones',13.2,7.2],['axones',13.2,9.6],['bench',7.4,5.85],['throneBase',12.6,12.3,Math.PI],['image:hestia',12.6,12.2,Math.PI,.42],['offeringTable',6.6,10.4,Math.PI/2],['vases:gift0',6.2,12.4]]},
  {id:'lost-boukoleion',near:[296,-4],reach:85,size:[12,10],
    wings:[{rect:[0,0,12,4.8],doors:[[front,6,1.7]],...ochre}],edges:[[0,4.8,0,10],[12,4.8,12,10],gate(12,10)],things:[['altar',8.9,7.2],['worshippers',.5,8.1,Math.PI/2],['offeringTable',10.4,5.5],['marriagePicture',3.05,5.04]]},
  {id:'lost-thesmotheteion',near:[296,-4],reach:95,size:[11,11],
    wings:[{rect:[0,0,11,4.8],doors:[[front,3,1.2],[front,8,1.2]],partitions:[[5.5,0,5.5,4.8]],...white},{rect:[7,4.8,11,11],doors:[[left,3.4,1.15]],turn:true,...white}],
    edges:[[0,4.8,0,11],[0,11,7,11,3.4,1.6]],things:[['notice',1.1,7.6,Math.PI/2],['bench',2.6,5.45]]},
  // Below the sanctuary of Aglauros on the east slope (Paus. 1.18.1-2), with
  // room for hoplites to pile their arms (Thuc. 8.93).
  {id:'lost-anakeion',at:[209,-72,Math.PI/2],level:true,margin:2.5,ease:4,size:[22,16],
    // Polygnotos painted the wedding of the daughters of Leukippos here, and
    // Mikon the Argonauts. The Dioskouroi stood before it. Paus. 1.18.1.
    edges:yard(22,16),things:[['hall13x4.8x3.4:leukippos+argonauts',11,3.8],['tallBase',4.1,8.4],['image:hero',4.1,8.4,.2,1.16],['tallBase',17.9,8.4],['image:hero',17.9,8.4,-.2,1.16],
      ['altar',8.2,10.4],['altar',13.8,10.4],['shields',2.2,1.1],['shields',19.8,1.1],['bench',5,15.2],['bench',17,15.2],['offeringTable',11,8.1],['worshippers',20.6,14.9,Math.PI],['plaques',1.1,11.5,Math.PI/2],['vases:gift1',9.6,7.4]]},
  // A walled refuge near the old agora. The school by the Hero Physician was
  // "next to the Theseion" (Dem. 18.129, 19.249), so the two stay neighbours.
  {id:'lost-theseion',near:[276,-120],reach:120,size:[19,15],
    // Three walls were painted, one by Mikon: Amazons, Centaurs, and the ring
    // of Minos (Paus. 1.17.2-3). Slaves in fear for their lives sat here.
    things:[...precinct(19,15,{H:2,step:7},[front,9.5,2.2]),['hall8.6x5.2x3.5:theseus-amazons+centaurs+ring',9.5,4],['tallBase',9.5,8.2],['image:heroBronze',9.5,8.2,0,1.16],['altar',9.5,11.3],
      ['bench',2.6,1.2],['bench',16.4,1.2],['bench',2.6,13.9,Math.PI],['bench',16.4,13.9,Math.PI],['stele',14.9,7.6,-.3],['offeringTable',6.3,8.6],['worshippers',1.4,5.6,Math.PI/2],['worshippers',17.6,10.6,-Math.PI/2],['plaques',.95,9.6,Math.PI/2],['vases:gift0',11.2,8.7],['awning',3.2,12]]},
  {id:'lost-heros-iatros',beside:'lost-theseion',reach:90,size:[6.4,6.6],
    edges:yard(6.4,6.6),things:[...housed('2.9x2.9x2.2',3.2,1.95,'lykos'),['shrineApron',3.2,4.45],['votives',.75,4.6,Math.PI/2],['basin',5.6,4.8],['plaques',5.55,2.4,-Math.PI/2]]},
  // The girls' shrine beside the Way at the north-west corner of the Agora.
  // It takes the place of the small walled crossroads shrine excavated there,
  // a common but disputed identification.
  {id:'lost-leokoreion',at:[-359.6,-489.5,.62],size:[3.8,3.8],things:[['parapet',1.9,1.9],['vases:gift1',.55,3.75],['vases:gift0',3.2,3.72]]},
  {id:'lost-pherrephattion',at:[-327,-514,-.4],size:[4.6,5.4],
    things:[...housed('3.4x3.4x2.4',2.3,1.95,'persephone'),['smallAltar',2.3,4.9],['vases:gift1',.7,4.3]]},
  // Three herms for the victory at Eion (Aeschin. 3.183-185).
  {id:'lost-stoa-of-the-herms',at:[-402,-517,2.09],level:true,ease:4,size:[11.6,4.4],things:[['hermStoa',5.8,2.2],...[-2.2,0,2.2].map(u=>['image:herm',5.8+u,1.3,0,.54])]},
  // Clan shrine of the Salaminioi, in Melite behind Kolonos Agoraios.
  {id:'lost-eurysakeion',near:[-510,-405],reach:90,size:[11,10],
    things:[...precinct(11,10,{H:1.9,step:5.5},[front,3.4,1.7]),...housed('3.6x3.8x2.6',6.4,2.7,'hero'),['stele',.95,3,Math.PI/2],['stele',.95,5,Math.PI/2],['stele',.95,7,Math.PI/2],
      ['altar',6.6,7],['shields',10.05,2.6,-Math.PI/2],['offeringTable',9.6,5.3,-Math.PI/2],['worshippers',9.4,9.1,Math.PI],['vases:gift0',8.6,4.3]]},
  // The Venerable Goddesses had a cleft at the north-east foot of the Areopagus.
  {id:'lost-semnai-theai',at:[-262,-140,.75],level:true,size:[8.4,7],edges:[[0,0,0,7],[8.4,0,8.4,7]],
    things:[['semnaiCleft',4.2,.9],...[1.9,4.2,6.5].flatMap(u=>[['statueBase',u,2.35],['image:robed',u,2.35,(4.2-u)*.12,.62]]),['smallAltar',2.6,4.6],['altar',4.6,4.9],['horos',.5,7.1],['horos',7.9,7.1],['vases:gift1',6.6,3.4],['worshippers',7,5.9,-Math.PI/2]]},
  // The bare rock where the old council judged murder: stair, beds, the altar of
  // Athena Areia and the two stones (Paus. 1.28.5, a later witness). The rock is
  // one mesh and one walkable floor, world/areopagus-rock.js.
  {id:'lost-areopagus',at:[rockAt[0],rockAt[1],0],size:[29,22],trees:[]},
  // A homicide court in the south-east, held in the open air (Ath. Pol. 57.4).
  {id:'lost-palladion',near:[420,365],reach:110,size:[15,13],
    // The old image of Athena brought from Troy, and the judges' yard.
    things:[...precinct(15,13,{H:2,step:5},[front,7.5,2]),...housed('3.8x3.7x2.7',7.5,2.35,'athena'),['smallAltar',10.6,4.6],['shields',2.6,.9],['court',7.5,8.9],['vases:gift0',5.1,4.4]]},
  // Women kept the Thesmophoria here for three days in autumn; in late summer
  // it is a quiet walled ground. The hill is disputed.
  {id:'lost-thesmophorion',near:[-560,70],reach:190,size:[20,16],
    things:[...precinct(20,16,{H:2.1,step:5},[front,10,2]),['shrine5x4.4x2.9',10,3],['throneBase',9.2,1.75],['image:demeterSeated',9.2,1.85,0,.42],['statueBase',10.75,1.75],['image:persephone',10.75,1.75,0,.62],
      ['altar',10,9],['bench',3,1.2],['bench',17,1.2],['torches',18.85,8,-Math.PI/2],['offeringTable',7,7.4],['greenAltar',14.6,6.4],['plaques',.95,7,Math.PI/2],['worshippers',2.4,14.9,Math.PI],['awning',15.6,11.6],['vases:gift0',12.9,5.6],['vases:gift1',6.9,5.6]]},
  // Herakles' shaded ground outside the south-east gates, on the Ilissos.
  {id:'lost-kynosarges',at:[620,540,Math.PI],level:true,size:[26,20],edges:[],
    things:[['shadedWalk',13,3.4],['wrestling',13,11.4],['altar',21,15],['training',4,15],['horos',.4,19.6],['horos',25.6,19.6]]},
  // Exiles pleaded from a boat while the judges sat on the beach (Ath. Pol.
  // 57.3). The name lived on at the shore west of the mouth of Zea.
  {id:'lost-phreatto',at:[-6968,4225,0],size:[14,10],things:[['court',7,5],['skiff',8.5,20]]},
  // From here on the office or the custom is attested, but no building is.
  // These are furniture in the street, never landmarks.
  {id:'hyp-poletai-yard',at:[-390.5,-410,1.38],size:[6.4,1.4],things:[['stele',.8,.6],['stele',2.4,.6],['stele',4,.6],['stele',5.6,.6]]},
  {id:'hyp-metronomoi-pavilion',at:[-377.6,-372,1.55],size:[3.4,2.6],things:[['measures',1.7,1.3]]},
  {id:'hyp-agoranomeion',at:[-364,-431,1.35],size:[4.4,3],things:[['notice',.6,.5],['measures',2.8,1.4]]},
  {id:'hyp-melite-hekataion',near:[-560,-300],reach:120,size:[2.2,1.7],things:[['hekate',1.1,.85]]},
  // Clay for the potters' quarter, settled in tanks one below the other.
  {id:'hyp-kerameikos-clay-yard',near:[-600,-640],reach:170,size:[13,9],wings:[],edges:[[0,0,13,0],[0,0,0,9],[13,0,13,9]],things:[['tanks',6.5,3.6],['rack',3,7.6],['rack',9.6,7.6]]},
  // Places known from excavation, boundary stones or a firm text, which the
  // city lacked. Each brief gives the position, its error, and what of the
  // plan is measured: docs/coordination/MISSING-SANCTUARIES-406.md and
  // MISSING-SUBURBS-PIRAEUS-406.md.
  // The City Eleusinion. The temple, 11.0 by 17.7 m, stands separately
  // (src/arch/eleusinion.js). The precinct opens near the west end of its south wall.
  {id:'lost-eleusinion',at:[-157.5,-227,0],level:true,margin:6.7,ease:4,size:[26,42],
    things:[...precinct(26,42,{H:2.3,frontH:3.4},[front,3.4,2.6]),['solid11.6x18.3',12.5,16],['eleusinionAltar',21.4,21],['atticStelai',11.1,39.9,Math.PI],['atticStelai',20.65,39.9,Math.PI],
      ['ritesBlocks',5.4,34],['torches',24.85,30,-Math.PI/2],['bench',20,33.2,Math.PI],['bench',1.2,33,Math.PI/2],
      // Demeter and her daughter, either side of the way to the temple. Paus. 1.14.
      ['throneBase',9.1,28.4,.1],['image:demeterSeated',9.1,28.5,.1,.42],['tallBase',15.9,28.4],['image:persephone',15.9,28.4,-.1,1.16],['offeringTable',12.5,30.6],['offeringTable',22.6,25.6,-Math.PI/2],['plaques',.95,22,Math.PI/2],['plaques',.95,26,Math.PI/2],
      ['worshippers',2.0,37.6,Math.PI/2],['worshippers',22.2,37.8,Math.PI],['awning',18.2,36],['tripodRow',12.5,1.6],['vases:gift0',7.4,29.1],['vases:gift1',17.5,29],['vases:gift0',20.1,23.4],['vases:gift1',4.1,35]]},
  {id:'lost-eleusinion-base',at:[-135.5,-228.2,-.3],level:true,pad:'lost-eleusinion',margin:6.7,ease:4,size:[16,3.4],things:[['longBase',8,1.6]]},
  {id:'lost-eleusinion-north',at:[-151,-254.2,0],level:true,margin:6.7,ease:4,size:[7,3.6],things:[['openBases',3.5,1.5]]},
  // Artemis of the Best Counsel, founded by Themistocles near his house. The
  // site is excavated. The building of his day is not, so this one is a guess.
  {id:'lost-artemis-aristoboule',at:[-685.3,-393.4,-1.998],level:true,margin:4.4,ease:5,size:[11,10.8],
    things:[...precinct(11,10.8,1.2,[front,5.5,1.8]),['shrine4x4.2x2.7',5.5,2.9],['aristobouleImage',5.5,1.75],['image:artemis',5.5,1.72,0,.62],['krateriskoi',2,9.9,Math.PI],['offeringTable',8.4,5.6],['vases:gift0',7.9,4.9],['porosAltar',5.5,8],['stele',9.6,6.4,-Math.PI/2],['votives',1.1,6.4,Math.PI/2]]},
  {id:'lost-eros-aphrodite',at:[28,-95,Math.PI],level:true,margin:4.4,ease:5,size:[10.6,6.4],things:[['loveNiches',5.3,1.5],['loveAltar',5.6,4.7]]},
  {id:'lost-nymphe',at:[-202,155,-Math.PI/2],level:true,margin:4.4,ease:5,size:[10.6,9.4],things:[['nymphe',5.3,4.3],['nympheHoros',7,8.9]]},
  {id:'lost-amyneion',at:[-446,13,-.835],level:true,margin:4.4,ease:5,size:[19,13],
    things:[...precinct(19,13,1.9,[front,4.2,1.5]),['amynosWell',9.5,7],...housed('3.3x3.5x2.4',14.4,3.2,'lykos'),['worshippers',11.6,11.9,Math.PI],['awning',5.2,9.4],['snakeTable',14.4,7.4],['healing',4,1.1],['healing',9.6,1.1],['bench',15.4,12]]},
  {id:'lost-aphrodite-pandemos',at:[-197.3,31.8,-1.9],level:true,margin:4.4,ease:5,size:[8,5],things:[['pandemosAltar',3.4,2.6],['statueBase',6.6,1.3],['image:aphrodite',6.6,1.3,-.3,.62],['horos',.6,4.6],['vases:gift1',5.4,3.2]]},
  {id:'lost-ge-kourotrophos',at:[-195.8,43,-1.75],level:true,margin:4.4,ease:5,size:[5,4],things:[['greenAltar',2.6,1.8],['geHoros',.5,3.6]]},
  // The altar lies on the compass points and the priest faced east.
  {id:'lost-aphrodite-ourania',at:[-439,-499,-Math.PI/2],level:true,margin:4.4,ease:5,size:[5.4,2.8],things:[['ouraniaAltar',2.7,1.4]]},
  {id:'lost-tritopatreion',at:[-812.4,-785,-.4125],size:[19,8],
    things:[...precinct(9,8,1.5),['ancestors',4.5,4],['tritoHoros',.4,8.4],['tritoHoros',9.3,-.4,Math.PI],['tritoHoros',18.4,6.8,.6]]},
  {id:'lost-pythion',at:[487,441,Math.PI],level:true,margin:6.7,ease:7,size:[21,13],
    things:[...precinct(21,13,1.1,[front,10.5,2.6]),['pythionAltar',5.4,6.6],['tripodRow',14,2.2],['zeusHearth',18.6,9.6],['bench',14,11.6,Math.PI]],trees:[[2.2,2,'oliveA'],[19,4.6,'oliveB']]},
  {id:'lost-herakles-alexikakos',near:[-560,-200],reach:150,size:[10,10],things:[...precinct(10,10,1.7,[front,5,1.7]),['heraklesShrine',5,3],['marbleAltar',5,7],['offeringTable',8.4,4.6,-Math.PI/2],['worshippers',1.3,8.2,Math.PI/2],['vases:gift0',7.4,3.6]]},
  {id:'lost-metroon-agrai',at:[674,451,-2.74],size:[14,9],things:[['motherRock',5.4,2],...housed('3.4x3.6x2.4',11.6,3,'mother'),['marbleAltar',7.4,6.6]]},
  {id:'lost-nymphs-demos',at:[-765,-190,-Math.PI/2],size:[5,4.4],things:[['demosRock',2.5,1.2]]},
  // The shady place where Socrates and Phaedrus lay down. Plato, Phdr. 230.
  {id:'lost-phaedrus-spring',at:[720,462,2.8],size:[7,6],things:[['spring',3.5,3]],trees:[[3.2,-2.2,'plane'],[9.6,1,'oliveB']]},
  // The city's own graves, beside the road to the Academy. Thuc. 2.34.
  {id:'lost-demosion-graves',at:[-939,-1064,-.772],size:[24,14],
    things:[['warGrave',6,2],['warGrave',18,2],['warGrave',6,6.2],['warGrave',18,6.2],['warLists',6,11],['warLists',18,11],['demosHoros',.4,13.4],['demosHoros',23.6,13.4]]},
  {id:'lost-barathron',at:[-1010,-345,2.2],size:[10,11],things:[['quarryCleft',5,5.4]]},
  // Two open courts of about 415-400 under the later Square Peristyle.
  {id:'lost-lawcourt',near:[-236,-434],reach:80,size:[18,15.5],edges:yard(18,15.5),things:[['jury',9,8.2],['notice',2.4,14.6],['lykosShrine',16.4,13.6,-2.3],['image:lykos',16.4,13.6,-2.3,.5],['awning',9,11.9],['worshippers',15.7,1.1],['worshippers',2.3,1.1]]},
  // Kimon's watered grove with its running tracks. Plut. Cim. 13.8. Plato's
  // school and every building found there are later.
  {id:'lost-academy',at:[-1680,-2225,.6],size:[90,64],
    things:[['prometheusAltar',20,40],['loveAltar',28,44],['akademosHoros',.6,63],['akademosHoros',89.4,63],['trackStart',45,2],...lanes(45,5.3,11),...[4,15,26,37].map(v=>['channel',36,v,Math.PI/2]),
      ['shadedWalk',68,8],['wrestling',68,17],['training',78,17],['bench',56,30,-Math.PI/2],['bench',56,40,-Math.PI/2]],
    trees:[...grove(3,5,4,6,9,['plane','oliveA','plane','oliveB']),...grove(60,28,4,4,9,['plane','oliveB','oliveA'])]},
  // Apollo Lykeios: the open ground where Socrates walked. The wrestling
  // school excavated there is about a century later.
  // The plan of the ground, its levels and its reasons are in lyceum-plan.js.
  {id:'lost-lyceum',at:[...lyceumPoint(55,-4),lyceumFrame.yaw],size:[110,68],things:lyceumThings(),trees:lyceumSiteTrees().map(t=>[t.u,t.v+38,t.kind])},
  {id:'lost-hippodrome-west',at:[-3327,3052,0],size:[2,2],things:[['turningPost',1,1]]},
  {id:'lost-hippodrome-east',at:[-2947,3052,0],size:[2,2],things:[['turningPost',1,1]]},
  // Piraeus. The square that Hippodamos planned, named in 404 (Xen. Hell.
  // 2.4.11), and the road's end by Bendis and Artemis above Mounichia.
  {id:'lost-hippodamian-agora',at:[-6962.66,3283.68,.4645],size:[62,40],
    // The portico of geo/port-places.js stands along the upper side. Stalls
    // keep in rings, each round its own plane tree.
    things:[['shadedWalk',3.4,8,Math.PI/2],['shadedWalk',3.4,20,Math.PI/2],
      ['marbleAltar',31,13],['stele',26,9],['stele',36,9],['notice',14,2],['measures',44,6],['hermStoa',56.5,14,-Math.PI/2],['bench',20,6],['bench',42,15],
      ...[[.5,39.4],[61.4,39.4],[.5,.6],[61.4,6],[21,39.6],[41,39.6]].map(p=>['piraeusHoros',...p]),['amynosWell',12,11],['basin',50,21],
      ...[[13,27,['butcher','sausages','wineShop','lamps']],[31,28,['perfume','figurines','books','barber']],[49,29.5,['lamps','butcher','figurines','sausages']]]
        .flatMap(([u,v,goods],j)=>goods.map((t,i)=>{const a=.5+j*.35+i*1.5708;return [t,u+3.5*Math.sin(a),v+3.5*Math.cos(a),a]}))],
    trees:[[13,27,'plane'],[31,34,'plane'],[49,35.5,'plane'],[20,24,'plane'],[42,25.5,'plane'],[6,40,'plane'],[57,42,'plane'],[8,7,'plane']]},
  {id:'lost-artemis-mounichia',at:[-5930,3985,Math.PI],size:[30,21],
    things:[...precinct(30,21,{H:1.6,step:5},[front,15,3]),['shrine6x8x3.6',15,6.2],['aristobouleImage',15,3.6],['image:artemis',15,3.57,0,.62],['offeringTable',11,11],['worshippers',26,19.6,Math.PI],['vases:gift1',18.8,10.8],['marbleAltar',15,15],['krateriskoi',7,13],['krateriskoi',23,13],['sacredBasin',21,18.6]],trees:[[4,4,'oliveA'],[26.5,4,'oliveB']]},
  {id:'lost-asklepieion-zea',at:[-6620,3930,-1.9],size:[15,12],
    things:[...precinct(15,12,{H:1.7,step:4},[front,7.5,1.8]),...housed('4x4.4x2.7',7.5,3,'hero'),['porosAltar',7.5,8.4],['plaques',.95,5.4,Math.PI/2],['snakeTable',11.8,5.6],['healing',3,1.1],['sacredBasin',3.2,9]],trees:[[13,9.6,'plane']]},
  {id:'lost-bendideion',at:[-6300,3550,Math.PI/2],size:[25,18],
    things:[...precinct(25,18,{H:1.8,step:5},[front,12.5,2.4]),['shrine4.6x5x3',12.5,3.6],['bendisImage',12.5,2.3],['image:bendis',12.5,2.27,0,.7],['offeringTable',9.4,8],['worshippers',22.6,16.7,Math.PI],['vases:gift0',10,6.6],['marbleAltar',12.5,11],['bendisDecree',15.8,7.6],['torches',5,2]],trees:[[20,12,'plane'],[4,13,'oliveA']]},
  // Earth floor, plank seats on the hillside, a wooden stage. The stone
  // theatre by Zea is Hellenistic. Thuc. 8.93.
  {id:'lost-theatre-mounichia',at:[-6450,3500,-Math.PI/2],size:[44,34],things:[['scene',22,31.5],['smallAltar',22,22],...seats(22,22,9,11,1.45)]},
].map(s=>({wings:[],edges:[],things:[],...s,w:s.size[0]/2,d:s.size[1]/2}));

// Sites the plan already serves, or that do not belong in the summer of 406.
export const notBuilt={
  'lost-lyceum-road-pasture':'Built as open land, not as a plot: world/pasture-plan.js.',
  'lost-melite-kallias':'Built among the larger houses, not as a plot: grand-plots.js.',
  'lost-melite-orchard':'Built as open land, not as a plot: world/fruit-plan.js.',
  'lost-kerameikos-gardens':'Built as beds, not as a plot: world/garden-plan.js.',
  'lost-piraeus-road-vineyard':'Built as open land, not as a plot: world/vintage-plan.js.',
  'lost-moriai-orchard':'Built as open land, not as a plot: world/great-grove-plan.js.',
  'lost-kodros-neleus-basile':'Already the olive precinct at x 228, z 433, with its stele.',
  'lost-delphinion':'Already standing south of the Olympieion, on its excavated foundations.',
  'lost-epilykeion':'The same writer places it at the Lykeion (Ath. Pol. 3.5); no separate building.',
  'hyp-piraeus-deigma':'The portico on the central wharf of the Emporion already serves as the exchange.',
  'hyp-piraeus-dekateuterion':'Duty was farmed and collected at the Emporion. No separate building is attested.',
  'hyp-sitophylakes-sheds':'Grain lay in the porticoes of the Emporion (Thuc. 8.90), which already stand.',
  'hyp-perischoinisma':'Put up only for an ostracism. The last was about ten years before.',
  'hyp-archaic-ikria':'The wooden stands had gone some ninety years before.',
  'hyp-basileion':'Known from late dictionaries only; most likely the Boukoleion or the Royal Stoa.',
  'hyp-archaia-agora':'The market square at x 305, z -15, with the archons\' halls around it.',
  'hyp-kydathenaion-krene':'Kydathenaion has fountain houses on its squares.',
  'hyp-kuklos-ring':'Late dictionaries only. The stalls of the Agora serve the trade.',
  'hyp-gynaikeia-agora':'Fourth-century and later mentions. Cloth and scent are sold in the local markets.',
  'hyp-hieropoioi-court':'The Pompeion by the Dipylon did this work.',
};

// Give a placed site the frame the building generator expects.
export function sitePlan(s){
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw);
  return {id:s.id,origin:[s.x-c*s.w-n*s.d,s.z+n*s.w-c*s.d],rotY:s.yaw,wings:s.wings,edges:s.edges.flatMap(open),note:'conjectural position and plan'};
}
// These gates stand open by day. The wall stops on either side of the way in.
function open([x,z,u,v,at,width]){
  if(at===undefined)return [[x,z,u,v]];
  return [[x,z,at-width/2,v],[at+width/2,z,u,v]];
}
// Things in a court that is built elsewhere. The Aiakeion was an open yard for
// the hero of Aegina (Hdt. 5.89). Coming lawsuits were posted at it (P. Oxy.
// 2087). Its altar and gifts are conjectural. The floor is that of the court.
export function yardThings(ground){
  const site=MONUMENTS_406BCE.aiakeion,{c,s,floor}=courtGrade(site,ground),[x,z]=site.enu,a=Math.atan2(s,c);
  return [['aiakosAltar',0,-2.6],['tallBase',0,-8.6],['hero',0,-8.6,0,1.16],['offeringTable',3.6,-6.4,-.3],['notice',-9.6,8.6,.5],['notice',-7.2,9.6,.3],['notice',8.4,9.2,-.4],
    ['stele',-13.6,-3,Math.PI/2],['stele',-13.6,0,Math.PI/2],['stele',-13.6,3,Math.PI/2],['siteBench',13.7,-5,-Math.PI/2],['siteBench',13.7,0,-Math.PI/2],['siteBench',13.7,5,-Math.PI/2],['plaques',-6,-11.8],['plaques',6,-11.8],['shields',10,-11.7],['shields',-10,-11.7],
    ['sacredBasin',7.4,3.2],['worshippers',10.8,-11.0+22.6,Math.PI],['awning',-9.4,3.6],['yardPaving',0,5.4],['waitingShade',12.75,0,-Math.PI/2]].map(([name,u,v,turn=0,lift=0])=>({...name==='hero'?{statue:name}:{trade:name},x:x+c*u+s*v,z:z-s*u+c*v,yaw:a+turn,y:floor,lift,seed:0,near:170,site:'aiakeion',u,v,turn}));
}
export const siteGates=s=>s.edges.filter(e=>e.length>4).map(([,z,,,at,width])=>['gateway',at,z,0,width]);
export const sitePoint=(s,u,v)=>quarterPoint(sitePlan(s),u,v);
// The trees of the fixed sites. Those in the city are planted with its squares.
export const siteTrees=()=>lostSites.filter(s=>s.at).flatMap(s=>{
  const [x,z,yaw]=s.at,c=Math.cos(yaw),n=Math.sin(yaw);
  return (s.trees??[]).map(([u,v,kind])=>({x:x+c*(u-s.w)+n*(v-s.d),z:z-n*(u-s.w)+c*(v-s.d),kind,site:s.id}));
});
