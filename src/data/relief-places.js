// Where the carved reliefs stand, and why there. What each slab follows: relief-types.js.
// Votive slabs stood on pillars, on steps along a wall, or let into the rock (R. Neumann, Probleme des griechischen
// Weihreliefs, 1979; the slab of Xenokrateia and that of Archandros still have their pillars). That the god of each
// place received slabs of this kind is attested for Asklepios, the Nymphs and Pan, Demeter, Artemis of Brauron, Herakles
// and the heroes. Which slab stood on which spot is ours everywhere, and so are the names of the givers, unless noted.
//   [slab, x, z, yaw, stand, {…}]   yaw a looks to (sin a, cos a); with `site`, x z yaw are u v turn in that precinct (city/lost-sites.js)
//   stand   pillar, block (a low step), decree (on top of its own inscribed slab), wall (hangs, `up` metres above the ground), top (`up` = on a base that is there)
import {cityPlan} from '../city/city-plan.js';
import {sitePoint} from '../city/lost-sites.js';
import {pigments} from './relief-types.js';
import {RNG} from '../core/rng.js';

const pi=Math.PI,E=pi/2,W=-pi/2,S=0,N=pi;
const {B,D,R,O,G,P,K,S:S_,bare:_,H}=pigments;

export const reliefPlaces=[
 {id:'asklepieion',why:'the shrine of the healing god below the theatre slope, founded 420/19 (IG II2 4960); its votive slabs are the largest group we have',list:[
  ['asklepios-family',-33.44,73.05,1.54,'pillar',{text:'ΛΥΣΙΣ ΑΝΕΘΗΚΕΝ ΑΣΚΛΗΠΙΩΙ ΚΑΙ ΥΓΙΕΙΑΙ'}],
  ['asklepios-mother',-33.44,74.55,1.54,'pillar',{text:'ΝΙΚΙΠΠΗ ΑΣΚΛΗΠΙΩΙ',worn:.1}],
  ['asklepios-healing',-33.44,75.95,1.54,'pillar',{rise:.92}],
  ['demeter-kore',-33.44,77.55,1.54,'block',{rise:.62,worn:.3}],
  ['asklepios-family',-31.6,72.02,-.04,'block',{rise:.72,scale:.86,dye:[R,O,B],worn:.35}],
  ['nymphs-cave',-27.95,73.75,-1.60,'pillar',{rise:1.0}],
  ['asklepios-mother',-27.95,75.35,-1.60,'pillar',{dye:[D,_,P],worn:.4,text:'ΜΕΝΕΚΡΑΤΗΣ ΑΝΕΘΗΚΕΝ'}],
  ['asklepios-healing',-27.95,78.2,-1.60,'block',{rise:.7,scale:.9,dye:[B,S_,G],worn:.25}],
  ['asklepios-family',-56.2,81.07,3.10,'pillar',{dye:[D,_,R],scale:.8,worn:.3}],
  ['hero-feast',-52.1,81.2,3.10,'block',{rise:.55,worn:.3}],
  ['asklepios-mother',-48.4,81.3,3.10,'pillar',{dye:[B,O,_],scale:1.1,worn:.2}],
  ['asklepios-healing',-44.2,81.45,3.10,'pillar',{dye:[R,_,B],scale:.82,rise:1.12,worn:.45}],
  ['asklepios-family',-39.6,81.6,3.10,'block',{rise:.5,dye:[_,G,O],scale:.94,worn:.5}],
  ['asklepios-mother',-34.7,80.35,E,'pillar',{dye:[R,G,_],worn:.3}],
  ['asklepios-family',-27.25,80.35,W,'pillar',{dye:[B,P,_],scale:.76,rise:1.15,worn:.2,text:'ΦΑΝΟΣΤΡΑΤΗ ΑΝΕΘΗΚΕΝ'}],
 ]},
 {id:'south-slope',why:'the walk round the rock passed small shrines and the holy ground of Dionysos, whose actors gave slabs of thanks',list:[
  ['dionysos-actors',99.45,127.6,1.62,'block',{rise:.72,text:'ΔΙΟΝΥΣΩΙ ΑΝΕΘΗΚΕΝ'}],
  ['maenads',99.95,138.1,1.62,'block',{rise:.5,scale:.92}],
  ['hero-feast',105.0,131.9,-1.52,'pillar',{dye:[R,_,G],scale:.8,worn:.35}],
  ['dionysos-actors',105.55,143.8,-1.52,'pillar',{dye:[R,_,P],scale:.7,rise:1.05,worn:.4}],
  ['basket-dancers',111.8,131.5,3.04,'block',{rise:.55,scale:.9}],
  ['nike-tripod',120.7,132.4,3.04,'block',{rise:.4,text:'ΕΝΙΚΑ'}],
 ]},
 {id:'summit-way',why:'gifts and public accounts crowded the way across the Acropolis; every slab here follows one that was found on the rock or was set up there',list:[
  ['athena-family',-113.8,-29.0,-.10,'pillar',{text:'ΑΘΗΝΑΙΑΙ ΑΝΕΘΗΚΕΝ',worn:.25}],
  ['decree-treasurers',-91.1,-26.1,-.28,'decree',{lines:'account',worn:.12}],
  ['rowers',-46.8,-24.5,.09,'block',{rise:.95,worn:.25}],
  ['potter-athena',-111.5,-21.9,3.04,'pillar',{rise:1.15,worn:.4}],
  ['decree-methone',-82.9,-16.6,2.86,'decree',{lines:'methone',worn:.1}],
  ['athena-thinking',-35.7,-18.7,-3.05,'pillar',{rise:1.05,worn:.5}],
  ['decree-neapolis',-57.8,-17.3,2.98,'decree',{lines:'neapolis',worn:.08}],
  ['armed-dancers',-40.9,-41.0,-.04,'block',{rise:.75,wide:1,text:'ΕΝΙΚΑ ΠΥΡΡΙΧΙΣΤΑΙΣ'}],
  ['horse-race',10.0,-41.4,-.10,'block',{rise:.8,text:'ΑΝΕΘΗΚΕ ΝΙΚΗΣΑΣ'}],
  ['athena-family',56.4,-44.9,-1.47,'pillar',{dye:[R,_,B],scale:.86,worn:.45}],
  ['zeus-kindly',36.3,-37.4,1.68,'pillar',{dye:[B,_,O],worn:.4}],
  ['athena-thinking',12.0,-59.0,-3.05,'pillar',{dye:[R,_,G],scale:1.15,worn:.3}],
 ]},
 {id:'summit-decrees',why:'the headings of decrees and accounts showed the gods of the parties; these stones stood on the rock (IG I3 61, 101, 127, 375)',list:[
  // On the smooth band under the moulding of slabs that stand already (world/summit-votives.js, world/acropolis-decree.js).
  ['decree-samos',-101.2,-18.4,-2.96,'top',{up:1.495,out:.080,scale:.52,cast:false}],
  ['decree-crown',-95.6,-19.3,3.0,'top',{up:1.930,out:.092,scale:.60,cast:false,dye:[D,_,R]}],
  ['decree-neapolis',-68.5,-42,-.19,'top',{up:1.800,out:.089,scale:.60,cast:false,dye:[B,_,O]}],
  ['decree-samos',-46.8,-37.2,-.52,'top',{up:1.745,out:.091,scale:.60,cast:false,dye:[R,_,G]}],
  ['decree-methone',15.9,27.75,2.96,'top',{up:1.945,out:.084,scale:.55,cast:false,dye:[B,O,_]}],
 ]},
 {id:'brauronion',why:'mothers brought their small daughters to Artemis of Brauron; the slabs from her shrine show them with goat or ox before her',list:[
  ['artemis-girls',-109.2,12.1,2.84,'pillar',{text:'ΑΡΤΕΜΙΔΙ ΑΝΕΘΗΚΕΝ'}],
  ['artemis-girls',-124.1,7.5,2.84,'block',{rise:.6,dye:[R,_,O],scale:.88,worn:.35}],
  ['artemis-hunting',-123.2,-3.7,1.27,'pillar',{worn:.3}],
  ['artemis-girls',-94.0,10.3,1.27,'pillar',{dye:[G,S_,_],scale:.8,worn:.25}],
  ['artemis-hunting',-108.0,-14.5,.17,'pillar',{dye:[D,_,R],scale:1.12,worn:.4}],
 ]},
 {id:'north-slope',why:'the caves of Pan and the spring under the rock: slabs of the Nymphs are found wherever water comes out of a cliff',list:[
  ['nymphs-cave',-166.8,-72.2,.50,'block',{rise:.62,text:null}],
  ['pan-goats',-163.6,-74.0,.50,'pillar',{worn:.3}],
  ['acheloos',-160.5,-75.7,.50,'block',{rise:.7,dye:[D,_,R],worn:.35}],
  ['pan-goats',-137.68,-65.81,3.56,'top',{abs:131.66,scale:.64,out:-.06,cast:false}],
  ['nymphs-cave',-137.0,-70.9,3.56,'block',{rise:.55,scale:.85,dye:[B,_,O],worn:.5}],
  ['acheloos',-140.7,-69.3,3.56,'pillar',{scale:.86,worn:.3}],
  ['pan-goats',-136.5,-72.2,3.2,'pillar',{scale:.9,dye:[R,_,G],worn:.45}],
  ['hero-horse',149.6,-10.1,2.0,'block',{rise:.6,worn:.35}],
  ['basket-dancers',146.7,-16.5,2.0,'block',{rise:.5,dye:[R,_,O],scale:.86,worn:.4}],
 ]},
 {id:'agora-ways',why:'gifts of the winners at the Panathenaia and slabs of the state stood along the great way and before the public halls',list:[
  ['horse-race',-369.8,-515.5,2.31,'block',{rise:.72,dye:[D,_,R],text:'ΕΝΙΚΑ'}],
  ['armed-dancers',-343.5,-476.1,1.82,'block',{rise:.7,dye:[B,_,O]}],
  ['hero-chariot',-333.1,-430.5,1.91,'block',{rise:.62,text:'ΕΧΕΛΟΣ   ΒΑΣΙΛΗ'}],
  ['hero-rider',-349.1,-511.9,-.87,'pillar',{worn:.3}],
  ['athena-family',-328.0,-463.6,-1.42,'pillar',{dye:[B,_,R],scale:.9,worn:.35}],
  ['nike-tripod',-305.1,-409.4,-.97,'block',{rise:.42,dye:[R,_,B],worn:.2}],
  ['hero-feast',-347.3,-474.0,-2.84,'pillar',{dye:[G,_,O],scale:.78,worn:.4}],
  ['zeus-kindly',-351.9,-472.5,-2.84,'pillar',{worn:.3}],
  ['mother-of-gods',-395.2,-403.3,1.40,'pillar',{rise:1.05,text:'ΜΗΤΡΙ ΘΕΩΝ'}],
  ['mother-of-gods',-393.4,-414.0,1.40,'pillar',{rise:.92,scale:1.2,dye:[D,_,G],worn:.3}],
  ['decree-crown',-403.3,-417.6,2.97,'decree',{lines:'honour'}],
  ['decree-methone',-388.5,-505.0,-.38,'decree',{lines:'methone',dye:[B,_,R],worn:.2}],
  ['decree-samos',-375.9,-519.7,2.76,'decree',{lines:'honour',dye:[R,_,B],worn:.15}],
  ['potter-athena',-380.3,-521.5,2.76,'pillar',{dye:[D,_,O],worn:.35}],
 ]},
 {id:'eleusinion',site:'lost-eleusinion',why:'Demeter and Kore above the Agora; the law of Solon let the council meet here on the day after the Mysteries',list:[
  ['eleusis-three',.80,3.2,E,'block',{rise:.5}],
  ['demeter-kore',.80,6.6,E,'pillar',{text:'ΔΗΜΗΤΡΙ ΚΑΙ ΚΟΡΗΙ'}],
  ['demeter-kore',.80,12.0,E,'pillar',{dye:[R,_,G],scale:.84,worn:.35}],
  ['asklepios-family',.80,17.4,E,'pillar',{dye:[B,_,O],scale:.8,worn:.3}],
  ['demeter-kore',25.2,4.4,W,'pillar',{dye:[D,P,_],scale:1.08,worn:.25}],
  ['decree-rheitoi',25.2,9.0,W,'decree',{lines:'bridge'}],
  ['eleusis-three',25.2,15.6,W,'block',{rise:.42,dye:[R,_,O],scale:.82,worn:.4}],
  ['demeter-kore',25.2,21.0,W,'pillar',{dye:[B,O,_],scale:.76,worn:.45}],
  ['demeter-kore',9.2,41.2,N,'pillar',{dye:[R,O,_],scale:.8,worn:.35}],
 ]},
 {id:'hill-of-nymphs',why:'horos stones cut in the rock name Zeus and the Nymphs on this hill (IG I3 1055, 1065); that slabs to Zeus the Kindly stood here is a guess',list:[
  ['zeus-kindly',-629.6,-226.4,-.1,'pillar',{text:'ΔΙΙ ΜΙΛΙΧΙΩΙ',dye:[B,_,P],worn:.35}],
  ['snake-of-zeus',-632.4,-226.0,-.1,'pillar',{rise:.9,worn:.3}],
  ['snake-of-zeus',-640.2,-225.0,-.15,'pillar',{rise:1.05,scale:1.2,dye:[D,O,_],worn:.45}],
 ]},
 {id:'nymphs-demos',site:'lost-nymphs-demos',why:'rock altar of the Nymphs and the People, IG I3 1065',list:[
  ['nymphs-cave',.80,2.6,E,'block',{rise:.55,scale:.84,dye:[D,_,G],worn:.4}],
  ['pan-goats',4.20,1.4,W,'pillar',{dye:[B,_,O],worn:.35}],
 ]},
 {id:'theseion',site:'lost-theseion',why:'the shrine of Theseus, hero of the city, with a race on horseback at his feast',list:[
  ['hero-rider',.82,3.2,E,'pillar',{text:'ΘΗΣΕΙ ΑΝΕΘΗΚΕΝ'}],
  ['hero-horse',.82,6.4,E,'block',{rise:.55,dye:[B,_,O],worn:.3}],
  ['hero-feast',.82,9.8,E,'pillar',{dye:[R,_,B],scale:.86,worn:.35}],
  ['horse-race',18.16,3.4,W,'block',{rise:.66,dye:[R,_,G],scale:.9,worn:.3}],
  ['hero-horse',18.16,7.2,W,'pillar',{dye:[G,O,_],scale:.84,worn:.4}],
 ]},
 {id:'anakeion',site:'lost-anakeion',why:'the shrine of the two Lords, Kastor and Polydeukes, riders both',list:[
  ['hero-rider',.80,2.4,E,'pillar',{text:'ΑΝΑΚΟΙΝ',dye:[R,_,B]}],
  ['hero-horse',.80,5.4,E,'pillar',{dye:[D,_,R],worn:.3}],
  ['hero-horse',21.2,3.0,W,'pillar',{dye:[B,O,_],scale:.9,worn:.35}],
  ['hero-feast',21.2,8.4,W,'block',{rise:.55,dye:[D,_,O],worn:.4}],
 ]},
 {id:'hero-doctor',site:'lost-heros-iatros',why:'the nameless hero who healed, near the Theseion (Demosthenes 19.249)',list:[
  ['asklepios-healing',.86,2.4,E,'pillar',{dye:[R,O,_],scale:.72,worn:.35,text:'ΗΡΩΙ ΙΑΤΡΩΙ'}],
  ['hero-feast',5.56,5.2,W,'pillar',{dye:[B,_,G],scale:.7,worn:.4}],
 ]},
 {id:'city-hearth',site:'lost-prytaneion',why:'guests of the city dined here beside the hearth',list:[
  ['decree-crown',14.12,8.11,W,'decree',{lines:'honour',dye:[R,_,G]}],
 ]},
 {id:'aristoboule',site:'lost-artemis-aristoboule',why:'the small shrine that Themistokles gave to Artemis of Best Counsel',list:[
  ['artemis-hunting',.83,1.6,E,'pillar',{dye:[R,_,O],text:'ΑΡΤΕΜΙΔΙ'}],
  ['artemis-girls',.83,4.6,E,'pillar',{dye:[B,_,P],scale:.78,worn:.35}],
  ['artemis-hunting',10.14,3.4,W,'pillar',{dye:[D,G,_],scale:.9,worn:.45}],
 ]},
 {id:'herakles-alexikakos',site:'lost-herakles-alexikakos',why:'Herakles Averter of Ill in Melite; the slabs show the very shrine that stands here',list:[
  ['herakles-shrine',.86,1.6,E,'pillar',{text:'ΗΡΑΚΛΕΟΣ ΑΛΕΞΙΚΑΚΟ'}],
  ['herakles-shrine',.82,4.4,E,'pillar',{dye:[R,_,B],scale:.82,worn:.4}],
  ['herakles-shrine',1.6,9.12,N,'pillar',{dye:[B,O,_],scale:1.16,worn:.3}],
 ]},
 {id:'amyneion',site:'lost-amyneion',why:'the healer Amynos, whose small shrine took in Asklepios beside him',list:[
  ['asklepios-healing',18.2,2.2,W,'pillar',{dye:[B,_,R],worn:.3}],
  ['hero-feast',18.2,5.4,W,'pillar',{dye:[R,G,_],scale:.8,worn:.35}],
  ['asklepios-mother',18.2,7.9,W,'pillar',{dye:[D,_,O],worn:.4}],
  ['asklepios-family',.85,3.0,E,'pillar',{dye:[R,_,P],scale:.86,worn:.3}],
  ['snake-of-zeus',.85,5.2,E,'pillar',{dye:[B,_,_],worn:.4}],
  ['asklepios-mother',.85,8.4,E,'pillar',{dye:[G,S_,_],scale:.9,worn:.5}],
 ]},
 {id:'thesmophorion',site:'lost-thesmophorion',why:'the women\'s shrine of Demeter the Lawgiver',list:[
  ['demeter-kore',.86,3.4,E,'pillar',{dye:[R,S_,_],text:'ΔΗΜΗΤΡΙ ΚΑΙ ΚΟΡΗΙ'}],
  ['demeter-kore',.86,9.0,E,'block',{rise:.55,dye:[D,O,_],scale:.86,worn:.35}],
  ['eleusis-three',19.16,4.0,W,'block',{rise:.45,dye:[G,_,R],scale:.86,worn:.3}],
  ['demeter-kore',19.16,9.0,W,'pillar',{dye:[B,_,P],scale:.78,worn:.45}],
 ]},
 {id:'eurysakeion',site:'lost-eurysakeion',why:'the son of Aias, hero of Melite; beside him the coppersmiths and hired men waited for work',list:[
  ['hero-feast',.84,1.9,E,'pillar',{dye:[D,_,R],worn:.35}],
  ['hero-rider',10.15,7.8,W,'pillar',{dye:[G,_,O],scale:.88,worn:.4}],
 ]},
 {id:'ilissos',why:'the river outside the walls: Acheloos, the Nymphs, Pan and Artemis of the Wilds had their places on its banks (Plato, Phaedrus 229-230)',list:[
  ['artemis-hunting',769.8,431.6,-2.72,'pillar',{text:'ΑΡΤΕΜΙΔΙ ΑΓΡΟΤΕΡΑΙ',worn:.3}],
  ['artemis-girls',766.4,433.1,-2.72,'pillar',{dye:[D,_,G],scale:.86,worn:.35}],
  ['artemis-hunting',763.3,434.6,-2.72,'pillar',{dye:[B,O,_],scale:1.2,worn:.5}],
 ]},
 {id:'phaidros-spring',site:'lost-phaedrus-spring',why:'the spring under the plane tree with small images of the Nymphs and Acheloos (Plato, Phaedrus 230b)',list:[
  ['acheloos',.84,2.0,E,'block',{rise:.45,text:'ΑΧΕΛΩΙΩΙ'}],
  ['river-son',.84,4.4,E,'block',{rise:.6,text:'ΞΕΝΟΚΡΑΤΕΙΑ ΚΗΦΙΣΩΙ',worn:.2}],
  ['nymphs-cave',6.15,1.6,W,'block',{rise:.4,dye:[B,_,R],scale:.9,worn:.45}],
 ]},
 {id:'metroon-agrai',site:'lost-metroon-agrai',why:'the Mother in Agrai, where the lesser Mysteries were held',list:[
  ['mother-of-gods',.82,2.4,E,'pillar',{rise:1.0,dye:[B,_,O],scale:1.1,worn:.3}],
  ['demeter-kore',.82,6.0,E,'pillar',{dye:[D,_,R],scale:.82,worn:.35}],
  ['mother-of-gods',13.18,6.6,W,'pillar',{rise:.9,dye:[G,_,_],worn:.45}],
 ]},
 {id:'kynosarges',site:'lost-kynosarges',why:'Herakles and the wrestling ground of Kynosarges',list:[
  ['herakles-shrine',.80,3.0,E,'pillar',{dye:[D,_,O],worn:.35}],
  ['armed-dancers',.80,6.4,E,'block',{rise:.6,dye:[G,_,R],scale:.86,worn:.3}],
  ['herakles-shrine',25.2,5.0,W,'pillar',{dye:[R,O,_],scale:.9,worn:.45}],
 ]},
 {id:'asklepieion-zea',site:'lost-asklepieion-zea',why:'Asklepios at Zea; his cult came to the harbour about the time it came to the city',list:[
  ['asklepios-healing',14.16,2.6,W,'pillar',{text:'ΑΣΚΛΗΠΙΩΙ'}],
  ['asklepios-family',14.16,5.6,W,'pillar',{dye:[R,_,G],scale:.9,worn:.3}],
  ['asklepios-mother',.84,7.2,E,'pillar',{dye:[B,_,R],worn:.35}],
  ['zeus-kindly',3.6,11.13,N,'pillar',{dye:[R,_,_],worn:.4}],
 ]},
 {id:'mounichia',site:'lost-artemis-mounichia',why:'Artemis on the hill of Mounichia, served by little girls like her sister shrine at Brauron',list:[
  ['artemis-girls',.80,3.0,E,'pillar',{dye:[B,O,_],worn:.35}],
  ['artemis-hunting',29.2,4.6,W,'pillar',{dye:[G,_,R],scale:1.1,worn:.4}],
 ]},
];

// The beginnings of decrees and accounts as they stand on the stones of these types, in the letters of the state before
// 403/2: Methone IG I3 61, Neapolis 101, the bridge on the sacred way 79, the treasurers' year 410/9 375. Quoted from general
// knowledge, not checked against the edition; `honour` strings together the usual phrases. The line lengths are ours.
export const decreeTexts={
  methone:['ΜΕΘΟΝΑΙΟΝ ΕΚ ΠΙΕΡΙΑΣ','ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙΕΡΕΧΘΕΙΣΕΠΡΥΤΑΝΕΥΕΣΚΟΠΑΣΕΓΡΑΜΜΑΤΕΥΕΤΙΜΟΝΙΔΕΣΕΠΕΣΤΑΤΕΔΙΟΠΕΙΘΕΣΕΙΠΕΔΙΑΧΕΙΡΟΤΟΝΕΣΑΙΤΟΝΔΕΜΟΝΑΥΤΙΚΑΠΡΟΣΜΕΘΟΝΑΙΟΣΕΙΤΕΦΟΡΟΝΔΟΚΕΙΤΑΤΤΕΝΤΟΝΔΕΜΟΝΑΥΤΙΚΑΜΑΛΑΕΕΧΣΑΡΚΕΝΑΥΤΟΙΣΤΕΛΕΝΗΟΣΟΝΤΕΙΘΕΟΙΑΠΟΤΟΦΟΡΟΕΓΙΓΝΕΤΟ'],
  neapolis:['ΝΕΟΠΟΛΙΤΟΝ ΤΟΜ ΠΑΡΑ ΘΑΣΟΝ','ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙΛΕΟΝΤΙΣΕΠΡΥΤΑΝΕΥΕΣΙΒΥΡΤΙΑΔΕΣΕΓΡΑΜΜΑΤΕΥΕΧΑΙΡΙΜΕΝΕΣΕΠΕΣΤΑΤΕΓΛΑΥΚΙΠΠΟΣΕΡΧΕΕΠΑΙΝΕΣΑΙΤΟΙΣΝΕΟΠΟΛΙΤΑΙΣΤΟΙΣΠΑΡΑΘΑΣΟΝΠΡΟΤΟΝΜΕΝΗΟΤΙΣΥΝΔΙΕΠΟΛΕΜΕΣΑΝΤΟΝΠΟΛΕΜΟΝΜΕΤΑΑΘΕΝΑΙΟΝ'],
  bridge:['','ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙΑΙΓΕΙΣΕΠΡΥΤΑΝΕΥΕΠΡΕΠΙΣΕΓΡΑΜΜΑΤΕΥΕΠΑΤΡΟΚΛΕΣΕΠΕΣΤΑΤΕΘΕΑΙΟΣΕΙΠΕΤΟΝΡΕΤΟΝΤΟΜΠΑΡΑΤΟΑΣΤΕΟΣΓΕΦΥΡΟΣΑΙΛΙΘΟΙΣΧΡΟΜΕΝΟΣΕΛΕΥΣΙΝΟΘΕΝΤΟΝΚΑΘΕΙΡΕΜΕΝΟΝΕΚΤΟΝΕΟΤΟΑΡΧΑΙΟΗΟΣΑΝΤΑΗΙΕΡΑΦΕΡΟΣΙΝΗΑΙΗΙΕΡΕΑΙΑΣΦΑΛΕΣΤΑΤΑ'],
  account:['ΑΘΕΝΑΙΟΙ ΑΝΕΛΟΣΑΝ','ΕΠΙΓΛΑΥΚΙΠΠΟΑΡΧΟΝΤΟΣΚΑΙΕΠΙΤΕΣΒΟΛΕΣΗΕΙΚΛΕΓΕΝΕΣΗΑΛΑΙΕΥΣΠΡΟΤΟΣΕΓΡΑΜΜΑΤΕΥΕΤΑΜΙΑΙΗΙΕΡΟΝΧΡΕΜΑΤΟΝΤΕΣΑΘΕΝΑΙΑΣΚΑΛΛΙΣΤΡΑΤΟΣΜΑΡΑΘΟΝΙΟΣΚΑΙΧΣΥΝΑΡΧΟΝΤΕΣΠΑΡΕΔΟΣΑΝΕΚΤΟΝΕΠΕΤΕΙΟΝΦΣΕΦΙΣΑΜΕΝΟΤΟΔΕΜΟΕΠΙΤΕΣΑΙΑΝΤΙΔΟΣΠΡΟΤΕΣΠΡΥΤΑΝΕΥΟΣΕΣ'],
  honour:['ΘΕΟΙ','ΕΔΟΧΣΕΝΤΕΙΒΟΛΕΙΚΑΙΤΟΙΔΕΜΟΙΕΠΕΙΔΕΑΝΕΡΕΣΤΙΝΑΓΑΘΟΣΠΕΡΙΤΟΝΔΕΜΟΝΤΟΝΑΘΕΝΑΙΟΝΕΠΑΙΝΕΣΑΙΑΥΤΟΝΚΑΙΑΝΑΓΡΑΦΣΑΙΠΡΟΧΣΕΝΟΝΚΑΙΕΥΕΡΓΕΤΕΝΕΣΤΕΛΕΙΛΙΘΙΝΕΙΤΟΓΓΡΑΜΜΑΤΕΑΤΕΣΒΟΛΕΣΚΑΙΚΑΤΑΘΕΝΑΙΕΜΠΟΛΕΙΚΑΛΕΣΑΙΔΕΑΥΤΟΝΕΠΙΧΣΕΝΙΑΕΣΤΟΠΡΥΤΑΝΕΙΟΝΕΣΑΥΡΙΟΝ'],
};

let placed;
/** Every slab with its place in the world: {name,x,z,yaw,stand,group,why,…}. */
const grounds=[null,null,null,H,H,R,R,_,_,_,K,O,G,D];
export function reliefPlan(){
  if(placed)return placed;
  const sites=new Map(cityPlan().sites.map(s=>[s.id,s])),rng=new RNG('votive paint'),last=[];
  // Where no paint is written, the ground is drawn by lot, never the same as on the two slabs before; all have weathered unlike.
  const paint=()=>{let g;do g=rng.pick(grounds);while(last.includes(g??B));last.push(g??B);if(last.length>2)last.shift();return [g,null,null]};
  return placed=reliefPlaces.flatMap(g=>{
    const s=g.site&&sites.get(g.site);if(g.site&&!s)return [];
    return g.list.map(([name,x,z,yaw,stand,more={}],i)=>{
      const [a,b]=s?sitePoint(s,x,z):[x,z];
      if(more.dye){last.push(more.dye[0]??B);if(last.length>2)last.shift()}
      return {rise:1.02,scale:1,worn:rng.range(.14,.55),dye:more.dye??paint(),...more,id:g.id+'/'+i,group:g.id,name,x:a,z:b,yaw:yaw+(s?s.yaw:0),stand};
    });
  });
}
const cell=6,near=new Map();
/** Metres of ground round its middle that belong to a stand. */
export const standRadius=.55;
/** The stands whose middle is within `far` metres. Slabs on walls and on top of other stones take no ground. */
export function standsNear(x,z,far){
  if(!near.size)for(const o of reliefPlan())if(o.stand!=='top'&&o.stand!=='wall'){const k=Math.floor(o.x/cell)+','+Math.floor(o.z/cell);(near.get(k)??near.set(k,[]).get(k)).push(o)}
  const r=Math.ceil(far/cell),i=Math.floor(x/cell),j=Math.floor(z/cell),out=[];
  for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(const o of near.get((i+a)+','+(j+b))??[])if(Math.hypot(o.x-x,o.z-z)<far)out.push(o);
  return out;
}
/** A stand with a relief takes this ground. For reserved-ground.js. */
export const onReliefStand=(x,z,pad=0)=>standsNear(x,z,standRadius+pad)[0];
