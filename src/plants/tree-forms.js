// The habit, foliage and wood of each grown tree and shrub. trees.js grows the
// wood toward the crown `masses` and hangs the sprays of leaf-atlas.js on it.
// Sizes are metres at scale 1. Colours are sRGB, for late August: dusty greens,
// some yellowing on the planes, ripe fruit on the orchard trees.
//
// Habit follows the living species in Greece. The Athenian evidence, plant by
// plant, is in data/history/plant-library.psv. Individual shapes are invented.
// mass = [x, y, z, radius across, radius up, radius deep]
import {species} from './species.js';

// Sprays of the climbers and door plants (climbers.js). `wood` fills the last
// cell of the atlas with bark for their stems.
export const climbSprays={
  vine:{form:'palm',lobes:5,cut:.62,fan:1.75,broad:1.3,leaf:species.vine.leaf.slice(0,5),fresh:0x9db455,back:0x9aae78,under:.10,dry:.07,twig:0x7a6246,count:5,len:.215,stalk:.35,side:3,reach:.60,wood:0x6d563f,
    fruit:{chance:.04,size:.012,bunch:true,colours:[0x4a2f52,0x5a3a5c,0x3d2a48,0x8a9a4a]}},
  ivy:{form:'palm',lobes:5,cut:.66,fan:1.55,broad:1.2,leaf:species.ivy.leaf.slice(0,5),fresh:0x7ea04b,back:0x6f8a58,under:.05,dry:.02,twig:0x59462b,count:6,len:.185,stalk:.30,side:3,reach:.64,wood:0x59462b},
  rose:{form:'ovate',width:.30,peak:.42,teeth:7,leaf:species.rose.leaf.slice(0,5),fresh:0x8ba351,back:0x7f9566,under:.10,dry:.05,twig:0x5f6a35,count:12,len:.0683,stalk:.10,side:6,reach:.60,wood:0x6a563c,
    flower:{chance:.13,size:.054,eye:0xf0c257,colours:[0xe08ea8,0xebadbd,0xf3cfd4,0xf7ebe6]}},
  honeysuckle:{form:'ovate',width:.29,peak:.46,opposite:true,leaf:[0x3f6232,0x4e723a,0x5f8244,0x71924f],fresh:0x93a95c,back:0x8fa585,under:.12,dry:.04,twig:0x7d6a4a,count:8,len:.0911,stalk:.05,side:5,reach:.62,wood:0x7a6448,
    flower:{chance:.13,size:.044,trumpet:true,colours:[0xf4e6b8,0xf0d487,0xefc6b2]}},
  oleander:{form:'ovate',width:.10,peak:.45,leaf:species.oleander.leaf.slice(0,5),fresh:0x86a055,back:0x8aa074,under:.10,dry:.04,twig:0x64803c,count:8,len:.185,stalk:.05,side:4,reach:.56,wood:0x786047,
    flower:{chance:.24,size:.050,colours:species.oleander.flower[0]}},
  pomegranate:{form:'ovate',width:.16,peak:.45,opposite:true,leaf:species.pomegranate.leaf.slice(0,4),fresh:0xa3ae50,back:0x87a05e,under:.06,dry:.05,twig:0x7a5b43,count:9,len:.0985,stalk:.05,side:5,reach:.60,wood:0x725541,
    fruit:{chance:.021,size:.052,crown:true,colours:species.pomegranate.harvest},flower:{chance:.037,size:.036,colours:[0xd8482a,0xe05a30]}},
  caper:{form:'ovate',width:.42,peak:.5,blunt:true,leaf:[0x55783f,0x648747,0x759651,0x86a45c],fresh:0xa0b368,back:0x9ab07c,under:.10,dry:.04,twig:0x8c7a4c,count:11,len:.0743,stalk:.14,side:4,reach:.72,droop:.2,wood:0x7a6a4c,
    flower:{chance:.076,size:.046,stamens:0xb585b8,colours:[0xf6f0ea,0xf1e4e8]}},
  mallow:{form:'palm',lobes:5,cut:.78,fan:1.7,broad:1.5,leaf:species.mallow.leaf,fresh:0x8ba657,back:0x93a878,under:.08,dry:.06,twig:species.mallow.stem,count:7,len:.127,stalk:.42,side:3,reach:.52,wood:species.mallow.stem,
    flower:{chance:.27,size:.085,eye:0xe9d08a,colours:[0xd57fa8,0xe6a6c6,0xbf6794,0xf0d5df]}},
  myrtle:{form:'ovate',width:.21,peak:.38,opposite:true,leaf:species.myrtle.leaf.slice(0,4),fresh:0x7a9650,back:0x7f9462,under:.10,dry:.02,twig:0x7d5a3e,count:12,len:.0712,stalk:.05,side:6,reach:.64,wood:0x7d5a3e,
    flower:{chance:.096,size:.026,stamens:0xf3efe4,colours:[0xf6f2ea]}},
};
export const treeForms={
  'plane-a':{height:11.4,trunk:.44,fork:2.9,lean:.05,step:.42,droop:.02,card:1.12,bark:'plane',
    masses:[[0,8.6,0,3.1,2.7,3.0],[2.7,6.9,.7,2.5,1.9,2.3],[-2.6,7.1,-.9,2.5,2.0,2.4],[.5,6.6,2.8,2.4,1.8,2.2],[-.6,6.4,-2.7,2.5,1.8,2.3],[-1.9,5.4,2.0,1.9,1.3,1.8],[2.2,5.2,-1.7,1.9,1.3,1.9]],
    spray:{form:'palm',lobes:5,cut:.40,fan:1.62,leaf:[0x4c6530,0x5a7437,0x68823f,0x7a9048],fresh:0x93a255,back:0x9aa678,under:.16,dry:.13,twig:0x7a6b4c,count:17,len:.0712,stalk:.42,side:7,reach:.62,
      fruit:{chance:.017,size:.014,colours:[0x8b7a44,0x7d7a45]}}},
  'plane-b':{height:10.4,trunk:.41,fork:2.4,lean:-.08,step:.42,droop:.02,card:1.10,bark:'plane',
    masses:[[-.3,7.9,.2,2.9,2.4,2.8],[2.5,6.5,-.9,2.4,1.8,2.3],[-2.7,6.3,.7,2.4,1.8,2.2],[.2,6.0,2.4,2.4,1.7,2.2],[-.3,5.7,-2.5,2.3,1.6,2.0],[1.9,4.7,1.7,1.7,1.1,1.6]],
    spray:{form:'palm',lobes:5,cut:.42,fan:1.60,leaf:[0x435e2f,0x516d35,0x5f7b3d,0x708946],fresh:0x889a50,back:0x93a274,under:.16,dry:.09,twig:0x766748,count:16,len:.0732,stalk:.42,side:7,reach:.62,
      fruit:{chance:.018,size:.014,colours:[0x8b7a44]}}},
  'stone-pine':{height:12.2,trunk:.33,fork:6.6,lean:.10,step:.45,rise:.10,card:.98,points:1750,bark:'pine',up:.62,
    masses:[[0,10.5,0,3.2,1.5,3.1],[2.9,10.0,.8,2.4,1.15,2.3],[-2.8,10.1,-.7,2.4,1.15,2.3],[.6,9.9,2.9,2.3,1.1,2.2],[-.7,9.9,-2.9,2.4,1.1,2.2],[2.1,9.7,-2.3,1.8,.95,1.8],[-2.2,9.7,2.3,1.8,.95,1.8]],
    spray:{form:'needle',leaf:[0x3f5a2f,0x4c6a35,0x5b7a3e,0x6d8a4a],twig:0x6d5238,count:3,len:.0938,side:9,reach:.60,open:1.25}},
  fig:{height:4.4,trunk:.16,fork:.55,stems:3,lean:.1,step:.24,droop:.05,card:.66,bark:'fig',
    masses:[[0,3.1,0,1.5,1.2,1.5],[1.3,2.4,.4,1.2,.95,1.1],[-1.2,2.5,-.4,1.2,.95,1.2],[.1,2.2,1.3,1.1,.9,1.0],[.1,2.1,-1.3,1.1,.85,1.0]],
    spray:{form:'palm',lobes:5,cut:.52,fan:1.35,broad:1.35,leaf:species.fig.leaf.slice(0,4),fresh:0x84a051,back:0x92a477,under:.12,dry:.08,twig:0x8a8371,count:6,len:.1839,stalk:.32,side:4,reach:.52,
      fruit:{chance:.11,size:.030,tall:1.15,colours:[0x6b4a5e,0x57394c,0x8c9a4c]}}},
  // Its blades hang on flattened stalks and turn in every breath of wind.
  poplar:{lay:.42,height:13.6,trunk:.34,fork:3.0,lean:.04,step:.42,card:1.0,bark:'poplar',
    masses:[[0,10.9,0,1.9,2.6,1.9],[.9,8.5,.6,2.1,1.9,2.0],[-1.1,8.0,-.5,2.1,2.0,2.0],[.4,6.2,-1.3,2.0,1.6,1.8],[-.6,5.8,1.3,2.0,1.6,1.8]],
    spray:{form:'palm',lobes:5,cut:.70,fan:1.25,broad:1.5,leaf:[0x4c6640,0x5a7449,0x6a8354,0x7a9160],fresh:0x8fa46c,back:0xd3d8c6,under:.44,dry:.05,twig:0x8c8975,count:13,len:.0786,stalk:.62,side:5,reach:.62}},
  elm:{height:12.4,trunk:.38,fork:2.8,lean:.05,step:.42,droop:.03,card:1.02,bark:'rough',
    masses:[[0,9.6,0,2.7,2.5,2.6],[2.1,7.8,.9,2.2,1.9,2.0],[-2.1,7.6,-.7,2.3,1.9,2.1],[.4,6.3,2.2,2.1,1.6,1.9],[-.4,6.0,-2.2,2.1,1.6,1.9],[-1.4,4.6,1.2,1.6,1.1,1.5]],
    spray:{form:'ovate',width:.33,peak:.42,teeth:9,leaf:[0x42602f,0x4f6e35,0x5d7c3d,0x6d8a47],fresh:0x86994f,back:0x82956a,under:.12,dry:.08,twig:0x64543f,count:14,len:.0764,stalk:.10,side:7,reach:.62}},
  willow:{lay:.5,height:7.6,trunk:.27,fork:1.6,lean:.18,step:.34,droop:.16,card:.95,bark:'rough',
    masses:[[0,5.6,0,2.0,1.7,2.0],[1.9,4.6,.5,1.7,1.5,1.6],[-1.8,4.7,-.5,1.7,1.5,1.6],[.3,4.1,1.8,1.6,1.4,1.5],[0,4.0,-1.8,1.6,1.4,1.5]],
    spray:{form:'ovate',width:.095,peak:.40,leaf:[0x587046,0x688052,0x78905e,0x8a9e6b],fresh:0xa0ae72,back:0xb9c3a4,under:.30,dry:.06,twig:0x8a7a4a,count:37,len:.0675,stalk:.05,side:8,reach:.70,droop:.35,hang:.25}},
  laurel:{lay:.6,height:5.0,trunk:.11,fork:.5,stems:4,lean:.06,step:.26,rise:.14,card:.62,bark:'smooth',
    masses:[[0,3.6,0,1.05,1.3,1.05],[.7,2.6,.3,1.0,1.1,1.0],[-.7,2.5,-.2,1.0,1.1,1.0],[.1,1.7,.7,.95,.9,.9],[0,1.6,-.7,.95,.9,.9]],
    spray:{form:'ovate',width:.19,peak:.45,leaf:[0x28452a,0x33532e,0x406335,0x4f733d],fresh:0x6f8d48,back:0x829565,under:.14,dry:.02,twig:0x55452f,count:14,len:.1239,stalk:.07,side:5,reach:.62,
      fruit:{chance:.027,size:.012,tall:1.2,colours:[0x2b2a2c]}}},
  myrtle:{height:2.1,trunk:.04,fork:.12,stems:6,lean:.05,step:.16,rise:.12,card:.42,bark:'smooth',
    masses:[[0,1.35,0,.66,.7,.66],[.45,.95,.2,.55,.6,.55],[-.45,.95,-.15,.55,.6,.55],[.05,.75,.45,.5,.5,.5],[0,.75,-.45,.5,.5,.5]],
    spray:{form:'ovate',width:.21,peak:.38,opposite:true,leaf:species.myrtle.leaf.slice(0,4),fresh:0x7a9650,back:0x7f9462,under:.10,dry:.02,twig:0x7d5a3e,count:12,len:.0628,stalk:.05,side:7,reach:.64,
      flower:{chance:.056,size:.022,colour:0xf3efe4},fruit:{chance:.028,size:.012,tall:1.15,colours:[0x2c3047,0x3a3d55]}}},
  lentisk:{height:1.9,trunk:.05,fork:.12,stems:6,lean:.05,step:.18,card:.48,bark:'smooth',
    masses:[[0,1.05,0,.95,.62,.9],[.75,.8,.3,.7,.55,.65],[-.7,.8,-.3,.7,.55,.65],[.1,.7,.8,.7,.5,.6],[0,.7,-.8,.7,.5,.6]],
    spray:{form:'ovate',width:.17,peak:.50,opposite:true,blunt:true,leaf:[0x33492a,0x415a30,0x506a38,0x617a42],fresh:0x84934c,back:0x7d8d5c,under:.10,dry:.06,twig:0x6f4a38,count:13,len:.0545,stalk:.03,side:8,reach:.62,
      fruit:{chance:.041,size:.009,colours:[0x9c3a2a,0x7c2c26,0x2d2522]}}},
  'kermes-oak':{height:2.6,trunk:.07,fork:.2,stems:4,lean:.08,step:.2,card:.50,bark:'rough',
    masses:[[0,1.6,0,1.05,.85,1.0],[.8,1.1,.3,.8,.7,.75],[-.8,1.15,-.3,.8,.7,.75],[.1,.95,.85,.75,.6,.7],[0,.95,-.85,.75,.6,.7]],
    spray:{form:'ovate',width:.30,peak:.45,teeth:5,leaf:[0x2f4627,0x3b552c,0x496634,0x59763d],fresh:0x748843,back:0x6d8050,under:.08,dry:.04,twig:0x6a5b46,count:13,len:.052,stalk:.04,side:7,reach:.62,
      fruit:{chance:.021,size:.016,tall:1.25,colours:[0x8a7a3e]}}},
  almond:{height:5.6,trunk:.15,fork:1.2,lean:.1,step:.28,rise:.10,card:.72,bark:'rough',
    masses:[[0,4.1,0,1.5,1.3,1.5],[1.2,3.3,.4,1.2,1.0,1.1],[-1.2,3.4,-.3,1.2,1.0,1.1],[.1,3.0,1.2,1.1,.9,1.0],[0,2.9,-1.2,1.1,.9,1.0]],
    spray:{form:'ovate',width:.15,peak:.38,leaf:[0x55703a,0x647f42,0x748d4b,0x859a55],fresh:0x9ba659,back:0x93a274,under:.12,dry:.14,twig:0x6b4e3c,count:13,len:.0992,stalk:.18,side:5,reach:.60,
      fruit:{chance:.069,size:.020,tall:1.5,colours:[0x9a9a66,0x8c7f52,0xa99a68]}}},
  pear:{height:5.2,trunk:.14,fork:1.1,lean:.06,step:.28,rise:.14,card:.68,bark:'rough',
    masses:[[0,4.0,0,1.25,1.3,1.25],[.9,3.1,.3,1.1,1.0,1.0],[-.9,3.1,-.3,1.1,1.0,1.0],[.1,2.7,1.0,1.0,.9,.95],[0,2.6,-1.0,1.0,.9,.95]],
    spray:{form:'ovate',width:.30,peak:.40,leaf:[0x3d5f2c,0x4b6e33,0x5a7d3b,0x6c8c45],fresh:0x86a050,back:0x7d9360,under:.10,dry:.05,twig:0x5c4a38,count:11,len:.0808,stalk:.28,side:6,reach:.58,
      fruit:{chance:.062,size:.032,tall:1.25,colours:[0xb5a94c,0xa7a748,0xc09a48]}}},
  quince:{height:4.4,trunk:.12,fork:.8,stems:2,lean:.1,step:.26,card:.66,bark:'smooth',
    masses:[[0,3.2,0,1.3,1.0,1.3],[1.0,2.6,.3,1.0,.85,.95],[-1.0,2.6,-.3,1.0,.85,.95],[.1,2.3,1.0,.95,.8,.9],[0,2.3,-1.0,.95,.8,.9]],
    spray:{form:'ovate',width:.34,peak:.44,leaf:[0x4c683a,0x5b7743,0x6a864c,0x7b9457],fresh:0x92a55f,back:0xb3bd9d,under:.24,dry:.05,twig:0x66503c,count:10,len:.1007,stalk:.10,side:5,reach:.58,
      fruit:{chance:.067,size:.044,tall:1.05,colours:[0xa3a852,0xb0aa50]}}},
  pomegranate:{height:3.9,trunk:.08,fork:.4,stems:4,lean:.1,step:.24,card:.60,bark:'smooth',
    masses:[[0,2.8,0,1.1,.95,1.1],[.9,2.2,.3,.95,.85,.9],[-.9,2.2,-.3,.95,.85,.9],[.1,1.8,.9,.9,.75,.85],[0,1.8,-.9,.9,.75,.85]],
    spray:{form:'ovate',width:.16,peak:.45,opposite:true,leaf:species.pomegranate.leaf.slice(0,4),fresh:0xa3ae50,back:0x87a05e,under:.06,dry:.05,twig:0x7a5b43,count:10,len:.0886,stalk:.05,side:4,reach:.60,
      fruit:{chance:.056,size:.044,crown:true,colours:species.pomegranate.harvest},flower:{chance:.016,size:.03,colour:0xd8482a}}},
};
// Olive shoots for old-olives.js. Narrow leaves in pairs, grey-green above and
// silver below; the fruit is still green at the end of summer.
export const orchardSpray={form:'lance',leaf:species.olive.leaf.slice(1),back:species.olive.silver,twig:0x857d6c,
  // Length and half width of a leaf as parts of the card: 7 cm by 1.2 cm.
  len:.125,width:.0105,pairs:21,fruit:[...species.olive.fruit,...species.olive.fruit,0x2c2430]};
