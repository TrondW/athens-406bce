// Places the ancient writers name but nobody has securely found. The list and
// its sources are in data/manifests/lost_places_406bce.json. What is decided
// here is where each one could stand among the anchors of this city and how
// large it could be. Every position and plan is conjectural.
//
// `near` lets the city planner find a street front within `reach` metres and
// make room for the plot. `at` fixes a spot on open ground instead. Plans are
// drawn from the back left corner, u along the street and v towards it.
import {quarterPoint} from './agora-layout.js';
const back=0,right=1,front=2,left=3;
const gate=(W,D,s=W/2,w=1.7)=>[0,D,W,D,s,w];
const yard=(W,D,s)=>[[0,0,W,0],[W,0,W,D],[0,0,0,D],gate(W,D,s)];
const white={poros:true,socle:.6,wash:1},ochre={poros:true,socle:.6,wash:3},cream={poros:true,socle:.6,wash:2,dado:6};

export const lostSites=[
  // The archons' old halls stood together near the Prytaneion (Ath. Pol. 3.5),
  // east of the Acropolis below the cave of Aglauros. Here they share a square.
  {id:'lost-prytaneion',near:[296,-4],reach:70,size:[15,13.5],
    wings:[{rect:[0,0,15,5.2],doors:[[front,9.6,1.5]],partitions:[[6,0,6,5.2]],...cream},{rect:[0,5.2,4.8,13.5],doors:[[right,4.4,1.2]],turn:true,...cream}],
    edges:[[15,5.2,15,13.5],[4.8,13.5,15,13.5,9.9,1.9]],
    things:[['hearth',9.9,8.4],['axones',13.2,7.2],['axones',13.2,9.6],['bench',7.4,5.85]]},
  {id:'lost-boukoleion',near:[296,-4],reach:85,size:[12,10],
    wings:[{rect:[0,0,12,4.8],doors:[[front,6,1.7]],...ochre}],edges:[[0,4.8,0,10],[12,4.8,12,10],gate(12,10)],things:[['altar',8.9,7.2]]},
  {id:'lost-thesmotheteion',near:[296,-4],reach:95,size:[11,11],
    wings:[{rect:[0,0,11,4.8],doors:[[front,3,1.2],[front,8,1.2]],partitions:[[5.5,0,5.5,4.8]],...white},{rect:[7,4.8,11,11],doors:[[left,3.4,1.15]],turn:true,...white}],
    edges:[[0,4.8,0,11],[0,11,7,11,3.4,1.6]],things:[['notice',1.1,7.6,Math.PI/2],['bench',2.6,5.45]]},
  // Below the sanctuary of Aglauros on the east slope (Paus. 1.18.1-2), with
  // room for hoplites to pile their arms (Thuc. 8.93).
  {id:'lost-anakeion',at:[209,-72,Math.PI/2],level:true,margin:2.5,ease:4,size:[22,16],
    wings:[{rect:[4.5,1.4,17.5,6],doors:[[front,3.3,1.3],[front,9.7,1.3]],...cream}],edges:yard(22,16),
    things:[['altar',8.2,9.4],['altar',13.8,9.4],['shields',2.2,1.1],['shields',19.8,1.1],['bench',5,15.2],['bench',17,15.2]]},
  // A walled refuge near the old agora. The school by the Hero Physician was
  // "next to the Theseion" (Dem. 18.129, 19.249), so the two stay neighbours.
  {id:'lost-theseion',near:[276,-120],reach:120,size:[19,15],
    wings:[{rect:[6,1.4,13,6.4],doors:[[front,3.5,1.5]],...cream}],edges:yard(19,15),
    things:[['altar',9.5,9.6],['bench',2.6,1],['bench',16.4,1],['bench',2.6,14.2],['bench',16.4,14.2],['stele',14.6,7]]},
  {id:'lost-heros-iatros',beside:'lost-theseion',reach:90,size:[6.4,6.6],
    wings:[{rect:[.8,.5,5.6,3.2],doors:[[front,2.4,1.1]],...white}],edges:yard(6.4,6.6),things:[['votives',1,4.6,Math.PI/2],['basin',5.2,4.8]]},
  // The girls' shrine beside the Way at the north-west corner of the Agora.
  // It takes the place of the small walled crossroads shrine excavated there,
  // a common but disputed identification.
  {id:'lost-leokoreion',at:[-359.6,-489.5,.62],size:[3.8,3.8],things:[['parapet',1.9,1.9]]},
  {id:'lost-pherrephattion',at:[-327,-514,-.4],size:[4.6,5.4],
    wings:[{rect:[0,0,4.6,3.1],doors:[[front,2.3,1.15]],...white}],edges:[],things:[['smallAltar',2.3,4.7]]},
  // Three herms for the victory at Eion (Aeschin. 3.183-185).
  {id:'lost-stoa-of-the-herms',at:[-402,-517,2.09],level:true,ease:4,size:[11.6,4.4],things:[['hermStoa',5.8,2.2]]},
  // Clan shrine of the Salaminioi, in Melite behind Kolonos Agoraios.
  {id:'lost-eurysakeion',near:[-510,-405],reach:90,size:[11,10],
    wings:[{rect:[3,.9,8,4.6],doors:[[front,2.5,1.2]],...white}],edges:yard(11,10,3.4),
    things:[['stele',.95,3,Math.PI/2],['stele',.95,5,Math.PI/2],['stele',.95,7,Math.PI/2],['altar',7,7]]},
  // The Venerable Goddesses had a cleft at the north-east foot of the Areopagus.
  {id:'lost-semnai-theai',at:[-262,-140,.75],level:true,size:[8.4,7],edges:[[0,0,8.4,0],[0,0,0,7],[8.4,0,8.4,7]],
    things:[['smallAltar',2.2,3.4],['smallAltar',4.2,3],['smallAltar',6.2,3.4],['horos',.5,7.1],['horos',7.9,7.1]]},
  // A homicide court in the south-east, held in the open air (Ath. Pol. 57.4).
  {id:'lost-palladion',near:[420,365],reach:110,size:[15,13],
    wings:[{rect:[5.2,.9,9.8,4.4],doors:[[front,2.3,1.2]],...ochre}],edges:yard(15,13),
    things:[['court',7.5,8.6]]},
  // Women kept the Thesmophoria here for three days in autumn; in late summer
  // it is a quiet walled ground. The hill is disputed.
  {id:'lost-thesmophorion',near:[-560,70],reach:190,size:[20,16],
    wings:[{rect:[7.4,1.2,12.6,5.2],doors:[[front,2.6,1.3]],...white}],edges:yard(20,16),things:[['altar',10,8.6],['bench',3,1],['bench',17,1]]},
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
].map(s=>({wings:[],edges:[],things:[],...s,w:s.size[0]/2,d:s.size[1]/2}));

// Sites the plan already serves, or that do not belong in the summer of 406.
export const notBuilt={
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
export const siteGates=s=>s.edges.filter(e=>e.length>4).map(([,z,,,at,width])=>['gateway',at,z,0,width]);
export const sitePoint=(s,u,v)=>quarterPoint(sitePlan(s),u,v);
