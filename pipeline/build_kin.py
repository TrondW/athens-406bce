"""The faces of the crowd, and of the named people: one family on one mesh.

Run: python3.11 pipeline/build_kin.py            (about two minutes)
Source: MakeHuman base mesh, shapes, skins, brows, lashes and teeth (CC0, in
external_assets/mpfb2), read by build_cast.py. Only the head is used.

Every head has the same points in the same order. The graphics card holds the
places of all of them in one picture and builds a person's face from two of
its rows, so two dozen faces cost no more draws than one, and the children of
any two of them are new faces.

All faces are inventions. Who lived and worked here: citizens, resident
foreigners and slaves. The sales lists of 414 BCE (IG I3 421-430; W. K.
Pritchett, "The Attic Stelai II", Hesperia 25, 1956, 276-281) name Thracians,
Carians, Syrians, Scythians, Illyrians, Colchians, Lydians and a Macedonian;
archers from Scythia kept order in the assembly; Phoenicians traded at the
port. People from beyond Egypt stand on vases as neighbours among others.
Xenophanes (fr. 16) gives the Thracians blue eyes and red hair. How strongly a
feature is drawn is conjectural, and no people is drawn as one type.
"""
import os
import numpy as np
import build_cast as B

both, cheek, ears = B.both, B.cheek, B.ears
low = lambda name, k: {f'asym/asym-{name}-l': k} if k > 0 else {f'asym/asym-{name}-r': -k}

# age in years; weight and muscle 0..1; blood: shares of MakeHuman's three groups of shapes;
# skin: shares of MakeHuman's skins; tan: how brown, 0 (indoors) to 1; brow: which brows;
# size: of the head against the body; shape: MakeHuman's face shapes; eyes: colours of the iris.
BROWN, HAZEL, GREY, BLUE, DARK = 0x4a2a12, 0x5f4a22, 0x5d6460, 0x4d6a80, 0x2e180b
YM, YM2, MM, OM = 'young_caucasian_male', 'young_caucasian_male2', 'middleage_caucasian_male', 'old_caucasian_male'
YF, YF2, MF, OF = 'young_caucasian_female', 'young_caucasian_female2', 'middleage_caucasian_female', 'old_caucasian_female'
KIN = {
 # ---------------------------------------------------------------- men
 # Oval, straight from brow to nose, short upper lip: what the sculptors liked.
 'straight': dict(sex='male', age=29, weight=.45, muscle=.62, skin={YM: 1}, brow='eyebrow012', eyes=BROWN, shape={'head/head-oval': .45, 'nose/nose-greek-incr': .75, 'nose/nose-scale-vert-incr': .15, 'nose/nose-point-width-decr': .25, 'mouth/mouth-lowerlip-volume-incr': .45, 'mouth/mouth-scale-horiz-decr': .15, 'chin/chin-prominent-incr': .25, **cheek('cheek-volume-incr', .15), **low('nose-1', .25), **low('brown-1', .3)}),
 # Square and heavy, thick neck, a brow like a lintel.
 'square': dict(sex='male', age=44, weight=.72, muscle=.8, skin={MM: 1}, brow='eyebrow009', eyes=DARK, shape={'head/head-square': .7, 'chin/chin-width-incr': .5, 'chin/chin-cleft-incr': .5, 'nose/nose-width2-incr': .5, 'nose/nose-width3-incr': .45, 'nose/nose-scale-vert-decr': .2, 'eyebrows/eyebrows-trans-forward': .45, 'eyebrows/eyebrows-trans-down': .35, 'neck/neck-double-incr': .25, 'mouth/mouth-scale-horiz-incr': .4, 'mouth/mouth-upperlip-volume-decr': .3, **ears('ear-scale-decr', .3), **low('jaw-2', -.4), **low('eye-3', .3)}),
 # Long and narrow, eagle's nose, deep eyes.
 'eagle': dict(sex='male', age=36, weight=.28, muscle=.55, skin={YM2: .6, MM: .4}, brow='eyebrow010', eyes=HAZEL, shape={'head/head-rectangular': .5, 'head/head-scale-horiz-decr': .45, 'nose/nose-hump-incr': .75, 'nose/nose-scale-depth-incr': .45, 'nose/nose-scale-vert-incr': .35, 'nose/nose-width2-decr': .4, 'nose/nose-point-down': .35, **both('eye-push1-in', .4), **cheek('cheek-volume-decr', .45), **cheek('cheek-bones-incr', .35), 'mouth/mouth-lowerlip-volume-decr': .2, 'chin/chin-height-incr': .25, **ears('ear-wing-incr', .35), **low('nose-3', -.35), **low('cheek-1', .4)}),
 # Round, short nose turned up, quick to laugh.
 'round': dict(sex='male', age=39, weight=.78, muscle=.45, skin={MM: .7, YM: .3}, brow='eyebrow002', eyes=BROWN, shape={'head/head-round': .7, **cheek('cheek-volume-incr', .55), 'nose/nose-point-up': .55, 'nose/nose-scale-vert-decr': .4, 'nose/nose-width3-incr': .5, 'nose/nose-curve-concave': .4, 'mouth/mouth-scale-horiz-incr': .45, 'mouth/mouth-laugh-lines-in': .5, 'chin/chin-height-decr': .25, 'neck/neck-double-incr': .45, **both('eye-bag-incr', .25), **low('mouth-1', .3), **low('brown-2', -.3)}),
 # Lean and weathered: hollow cheeks, cheekbones, a nose once broken.
 'broken': dict(sex='male', age=53, weight=.15, muscle=.7, skin={OM: .55, MM: .45}, brow='eyebrow011', eyes=HAZEL, shape={'head/head-diamond': .35, 'head/head-oval': .3, **cheek('cheek-volume-decr', .75), **cheek('cheek-bones-incr', .55), **cheek('cheek-inner-decr', .4), 'nose/nose-hump-incr': .35, 'nose/nose-width1-incr': .45, 'nose/nose-point-width-incr': .3, 'mouth/mouth-upperlip-volume-decr': .4, 'mouth/mouth-lowerlip-volume-decr': .3, 'mouth/mouth-scale-horiz-incr': .25, **both('eye-bag-incr', .5), **ears('ear-scale-incr', .4), **low('nose-1', -.9), **low('nose-4', -.6), **low('eye-1', .4)}),
 # Seventy: sunken lips, long ears, heavy lids.
 'aged': dict(sex='male', age=74, weight=.25, muscle=.3, skin={OM: 1}, brow='eyebrow005', eyes=GREY, shape={'head/head-oval': .35, **cheek('cheek-volume-decr', .5), 'nose/nose-scale-vert-incr': .5, 'nose/nose-point-down': .5, 'nose/nose-volume-incr': .35, 'mouth/mouth-upperlip-volume-decr': .6, 'mouth/mouth-lowerlip-volume-decr': .45, 'mouth/mouth-trans-backward': .35, 'chin/chin-prominent-incr': .4, 'chin/chin-height-decr': .3, **both('eye-bag-incr', .8), **both('eye-eyefold-down', .5), **ears('ear-scale-vert-incr', .6), **ears('ear-lobe-incr', .8), 'neck/neck-double-incr': .3, **low('cheek-2', .4), **low('mouth-2', -.35)}),
 # Nineteen, slender, the first down on his lip.
 'youth': dict(sex='male', age=18.5, weight=.35, muscle=.5, skin={YM: .8, YF: .2}, brow='eyebrow004', eyes=BROWN, shape={'head/head-oval': .5, 'head/head-scale-horiz-decr': .15, 'nose/nose-greek-incr': .5, 'nose/nose-width3-decr': .2, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-cupidsbow-incr': .4, 'chin/chin-width-decr': .25, **both('eye-scale-incr', .25), **ears('ear-wing-incr', .4), **low('brown-1', -.3), **low('jaw-1', .25)}),
 # Broad brow and jaw, hooded eyes, a wide straight mouth.
 'hooded': dict(sex='male', age=33, weight=.55, muscle=.72, skin={YM2: .5, MM: .5}, brow='eyebrow008', eyes=DARK, shape={'head/head-rectangular': .35, 'head/head-square': .3, **both('eye-eyefold-down', .8), **both('eye-height2-decr', .35), 'forehead/forehead-scale-vert-decr': .3, 'nose/nose-width1-incr': .3, 'nose/nose-scale-depth-incr': .25, 'nose/nose-nostrils-width-incr': .35, 'mouth/mouth-scale-horiz-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .25, 'mouth/mouth-philtrum-volume-incr': .3, 'chin/chin-prognathism-incr': .2, **ears('ear-rot-backward', .4), **low('eye-5', -.4), **low('jaw-3', .5)}),
 # From Thrace: broad cheekbones, long upper lip, light eyes, freckles.
 'thracian': dict(sex='male', age=34, weight=.5, muscle=.75, skin={YM: .6, 'toigo_light_skin_female_freckles': .4}, brow='eyebrow001', eyes=BLUE, shape={'head/head-diamond': .4, 'head/head-scale-horiz-incr': .25, **cheek('cheek-bones-incr', .7), 'nose/nose-width1-decr': .2, 'nose/nose-scale-vert-incr': .25, 'nose/nose-point-width-incr': .4, 'mouth/mouth-philtrum-volume-decr': .3, 'mouth/mouth-trans-down': .3, 'mouth/mouth-upperlip-volume-decr': .3, 'chin/chin-prominent-incr': .35, 'chin/chin-width-incr': .3, **both('eye-push1-in', .25), **low('brown-2', .4), **low('nose-2', .4)}),
 # From the steppe.
 'scythian': dict(sex='male', age=31, weight=.48, muscle=.68, blood=dict(caucasian=.5, asian=.5), skin={'young_asian_male': .5, 'middleage_asian_male': .5}, brow='eyebrow007', eyes=DARK, shape={**cheek('cheek-bones-incr', .5), 'head/head-round': .2, 'head/head-scale-horiz-incr': .2, 'nose/nose-width1-incr': .2, 'nose/nose-scale-depth-incr': .3, **both('eye-eyefold-angle-down', .2), 'mouth/mouth-upperlip-volume-decr': .15, 'chin/chin-triangle': .2, **low('eye-2', .35), **low('cheek-1', -.35)}),
 # From the cities of Phoenicia: an arched nose, full lips, warm heavy lids.
 'levantine': dict(sex='male', age=43, weight=.58, muscle=.5, blood=dict(caucasian=.88, african=.12), skin={MM: .8, 'old_asian_male': .2}, brow='eyebrow012', eyes=DARK, shape={'head/head-oval': .35, 'nose/nose-hump-incr': .55, 'nose/nose-curve-convex': .4, 'nose/nose-scale-depth-incr': .3, 'nose/nose-nostrils-width-incr': .4, 'nose/nose-point-down': .25, 'mouth/mouth-lowerlip-volume-incr': .55, 'mouth/mouth-upperlip-volume-incr': .3, **both('eye-scale-incr', .3), **both('eye-eyefold-down', .25), **both('eye-bag-incr', .35), 'neck/neck-double-incr': .2, **low('nose-3', .3), **low('brown-1', .35)}),
 # From Egypt or Caria's southern shore.
 'southern': dict(sex='male', age=48, weight=.4, muscle=.6, blood=dict(caucasian=.62, african=.38), skin={'middleage_african_male': .35, MM: .65}, brow='eyebrow003', eyes=DARK, shape={'head/head-rectangular': .3, 'nose/nose-scale-vert-incr': .3, 'nose/nose-hump-incr': .2, **cheek('cheek-bones-incr', .3), **cheek('cheek-volume-decr', .35), 'mouth/mouth-laugh-lines-in': .35, 'chin/chin-prominent-incr': .25, 'forehead/forehead-scale-vert-incr': .15, **ears('ear-scale-decr', .2), **low('cheek-2', -.4), **low('eye-4', .3)}),
 # From beyond Egypt.
 'aithiops': dict(sex='male', age=35, weight=.45, muscle=.72, blood=dict(african=1), skin={'young_african_male': .6, 'middleage_african_male': .4}, brow='eyebrow001', eyes=DARK, shape={'head/head-oval': .4, 'head/head-scale-vert-incr': .15, **cheek('cheek-bones-incr', .45), 'nose/nose-scale-depth-incr': .25, 'nose/nose-width3-decr': .15, 'chin/chin-prominent-incr': .3, 'mouth/mouth-angles-up': .2, **ears('ear-scale-decr', .3), **low('nose-1', .3), **low('brown-1', -.3)}),
 # ---------------------------------------------------------------- women
 # Oval, straight nose, small full mouth.
 'oval': dict(sex='female', age=24, weight=.42, muscle=.4, skin={YF: 1}, brow='eyebrow004', eyes=BROWN, size=.985, shape={'head/head-oval': .55, 'nose/nose-greek-incr': .7, 'nose/nose-scale-horiz-decr': .2, 'nose/nose-point-width-decr': .2, 'mouth/mouth-scale-horiz-decr': .2, 'mouth/mouth-lowerlip-volume-incr': .35, 'chin/chin-width-decr': .15, **low('brown-1', .3), **low('mouth-1', -.25)}),
 # Round and soft, a dimpled chin.
 'soft': dict(sex='female', age=33, weight=.72, muscle=.35, skin={YF2: .6, MF: .4}, brow='eyebrow002', eyes=HAZEL, size=.985, shape={'head/head-round': .65, **cheek('cheek-volume-incr', .5), 'nose/nose-point-up': .35, 'nose/nose-scale-vert-decr': .3, 'nose/nose-width3-incr': .3, 'chin/chin-cleft-incr': .6, 'chin/chin-height-decr': .2, 'mouth/mouth-dimples-in': .4, 'mouth/mouth-lowerlip-volume-incr': .4, 'neck/neck-double-incr': .25, **low('eye-1', -.3), **low('cheek-2', .3)}),
 # Long face, long strong nose, a level look.
 'long': dict(sex='female', age=41, weight=.3, muscle=.5, skin={MF: 1}, brow='eyebrow010', eyes=DARK, size=.99, shape={'head/head-rectangular': .45, 'head/head-scale-horiz-decr': .4, 'nose/nose-scale-vert-incr': .5, 'nose/nose-hump-incr': .35, 'nose/nose-scale-depth-incr': .3, **cheek('cheek-volume-decr', .4), **cheek('cheek-bones-incr', .25), 'mouth/mouth-upperlip-volume-decr': .2, 'chin/chin-height-incr': .25, **both('eye-bag-incr', .3), **low('nose-2', -.4), **low('jaw-1', -.35)}),
 # A matron nearing sixty: full cheeks, laughter round the eyes.
 'matron': dict(sex='female', age=57, weight=.78, muscle=.45, skin={MF: .4, OF: .6}, brow='eyebrow005', eyes=BROWN, size=.99, shape={'head/head-round': .4, 'head/head-square': .2, **cheek('cheek-volume-incr', .35), 'nose/nose-width3-incr': .4, 'nose/nose-volume-incr': .25, 'mouth/mouth-laugh-lines-in': .6, 'mouth/mouth-scale-horiz-incr': .3, 'neck/neck-double-incr': .6, **both('eye-bag-incr', .5), **ears('ear-lobe-incr', .5), **low('brown-2', .35), **low('mouth-2', .3)}),
 # Seventy and thin.
 'crone': dict(sex='female', age=76, weight=.12, muscle=.35, skin={OF: 1}, brow='eyebrow011', eyes=GREY, size=.975, shape={'head/head-oval': .3, 'head/head-triangular': .2, **cheek('cheek-volume-decr', .65), **cheek('cheek-bones-incr', .45), 'nose/nose-scale-vert-incr': .4, 'nose/nose-point-down': .45, 'nose/nose-hump-incr': .25, 'mouth/mouth-trans-backward': .4, 'mouth/mouth-upperlip-volume-decr': .5, 'mouth/mouth-lowerlip-volume-decr': .35, 'chin/chin-prominent-incr': .45, 'chin/chin-height-decr': .25, **both('eye-bag-incr', .7), **both('eye-eyefold-down', .4), **ears('ear-scale-vert-incr', .4), **low('cheek-1', .4), **low('eye-3', -.35)}),
 # Seventeen, wide-eyed, a short nose.
 'girl': dict(sex='female', age=17, weight=.38, muscle=.35, skin={YF: .7, YF2: .3}, brow='eyebrow007', eyes=HAZEL, size=.98, shape={'head/head-triangular': .25, 'head/head-oval': .3, **both('eye-scale-incr', .3), 'nose/nose-scale-vert-decr': .25, 'nose/nose-point-up': .25, 'mouth/mouth-upperlip-volume-incr': .4, 'mouth/mouth-cupidsbow-incr': .35, 'chin/chin-triangle': .3, **cheek('cheek-volume-incr', .2), **low('eye-2', .3), **low('nose-1', -.25)}),
 # From Thrace: broad cheekbones, light eyes, reddish lashes.
 'thratta': dict(sex='female', age=36, weight=.5, muscle=.62, skin={'toigo_light_skin_female_freckles': .6, MF: .4}, brow='eyebrow001', eyes=GREY, size=.99, shape={'head/head-diamond': .4, 'head/head-square': .2, **cheek('cheek-bones-incr', .6), 'nose/nose-point-width-incr': .35, 'nose/nose-width2-incr': .2, 'mouth/mouth-scale-horiz-incr': .35, 'mouth/mouth-upperlip-volume-decr': .25, 'chin/chin-width-incr': .3, 'chin/chin-prominent-incr': .2, **low('brown-1', -.35), **low('jaw-2', .35)}),
 # From Syria: arched nose, large dark eyes.
 'syra': dict(sex='female', age=29, weight=.45, muscle=.42, blood=dict(caucasian=.85, african=.15), skin={'onlytheghosts_young_eurasian_female': .7, MF: .3}, brow='eyebrow008', eyes=DARK, size=.985, shape={'head/head-oval': .5, 'nose/nose-hump-incr': .4, 'nose/nose-curve-convex': .3, 'nose/nose-scale-depth-incr': .2, **both('eye-scale-incr', .4), 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .3, 'chin/chin-prominent-incr': .15, **low('nose-3', -.3), **low('mouth-1', .3)}),
 # From beyond Egypt.
 'aithiopis': dict(sex='female', age=27, weight=.45, muscle=.5, blood=dict(african=1), skin={'young_african_female': .5, 'middleage_african_female': .5}, brow='eyebrow004', eyes=DARK, size=.985, shape={'head/head-oval': .5, **cheek('cheek-bones-incr', .3), 'nose/nose-scale-depth-incr': .2, 'nose/nose-width3-decr': .2, 'mouth/mouth-angles-up': .15, 'chin/chin-prominent-incr': .25, **ears('ear-scale-decr', .3), **low('brown-1', .3), **low('nose-2', .3)}),
 # ---------------------------------------------------------------- children
 'boy': dict(sex='male', age=8.5, weight=.35, muscle=.5, skin={YM: .5, YF: .5}, brow='eyebrow004', eyes=BROWN, size=.965, shape={'head/head-round': .3, **cheek('cheek-volume-incr', .3), 'nose/nose-point-up': .35, 'nose/nose-scale-vert-decr': .3, **ears('ear-wing-incr', .6), 'mouth/mouth-upperlip-volume-incr': .3, **low('brown-1', .3), **low('nose-1', .3)}),
 'maid': dict(sex='female', age=9.5, weight=.4, muscle=.45, skin={YF: .8, 'toigo_light_skin_female_freckles': .2}, brow='eyebrow007', eyes=HAZEL, size=.96, shape={'head/head-oval': .3, **cheek('cheek-volume-incr', .25), 'nose/nose-point-up': .4, 'nose/nose-scale-vert-decr': .25, 'mouth/mouth-cupidsbow-incr': .3, 'chin/chin-triangle': .25, **both('eye-scale-incr', .1), **low('mouth-1', .3), **low('eye-1', -.25)}),
}
FIRST_NAMED = len(KIN)


def macro(c):
    """MakeHuman's own rule for age, weight, muscle and descent."""
    g, a = c['sex'], c['age']
    W = {'baby': (10 - a) / 9, 'child': 1 - (10 - a) / 9} if a < 10 else {'child': (25 - a) / 15, 'young': (a - 10) / 15} if a < 25 else {'young': 1 - (a - 25) / 65, 'old': (a - 25) / 65}
    v = np.zeros((B.NV, 3)); w, m = c.get('weight', .5), c.get('muscle', .5)
    wl = {'minweight': max(0, 1 - 2 * w), 'averageweight': 1 - abs(2 * w - 1), 'maxweight': max(0, 2 * w - 1)}; ml = {'minmuscle': max(0, 1 - 2 * m), 'averagemuscle': 1 - abs(2 * m - 1), 'maxmuscle': max(0, 2 * m - 1)}
    for k, s in W.items():
        for race, r in c.get('blood', {'caucasian': 1}).items(): v += s * r * target(f'macrodetails/{race}-{g}-{k}')
        for wn, ws in wl.items():
            for mn, ms in ml.items():
                if s * ws * ms > 0: v += s * ws * ms * target(f'macrodetails/universal-{g}-{k}-{mn}-{wn}')
    return v


_seen = {}
def target(name):
    if name not in _seen: _seen[name] = B.target(name).astype(np.float32)
    return _seen[name]


# Every face starts awake: MakeHuman's brows and lids fall towards the temples, which reads as grief.
AWAKE = {'eyebrows/eyebrows-angle-up': .55, **both('eye-corner1-up', .30), 'mouth/mouth-angles-up': .30, 'head/head-back-scale-depth-incr': .15}


def shape(c, seed):
    """All points of MakeHuman's mesh for one person, eyes at the origin, in metres."""
    P = B.BASE + macro(c)
    mix = dict(AWAKE)
    for k, s in c['shape'].items(): mix[k] = mix.get(k, 0) + s
    for k, s in mix.items(): P = P + s * target(k)
    e = [P[B.joint[f'{s}-eye']].mean(0) for s in 'lr']; H = P[B.head_ids]
    front = H[(np.abs(H[:, 0]) < .12) & (H[:, 2] > e[0][2])]; chin = front[front[:, 1] > e[0][1] - 1.6][:, 1].min(); crown = H[:, 1].max()
    scale = c.get('size', 1) * .228 / (crown - chin); woman = c['sex'] == 'female'
    # MakeHuman's lips stand a millimetre apart: closed until they touch.
    P = (P - (e[0] + e[1]) / 2 - (.060 if woman else .052) * B.morph['open']) * scale
    # Heavy lids are shape, not sleep: they are raised until the eye looks awake.
    want = c.get('lids', (.245 if woman else .205) - .0012 * max(0, c['age'] - 30)); at = [P[B.joint[f'{q}-eye']].mean(0) for q in 'lr']; r = np.mean([np.ptp(P[B.eyeball[q]][:, 0]) / 2 for q in 'lr']); sk = np.where(B.KIND == 0)[0]
    top = lambda Q: np.mean([opening(full(Q), q, r, sk)[0][0] for q in at]); t0 = top(P); t1 = top(P - .2 * scale * B.morph['blink'])
    if t0 < want and t1 > t0 + .005: P = P - np.clip(.2 * (want - t0) / (t1 - t0), 0, .5) * scale * B.morph['blink']
    return P, scale


# ------------------------------------------------------------ landmarks on the shared mesh
# Measured on the mean of all adults, eyes at the origin. Around the head by the angle from the
# front about an upright axis 7 cm behind the eyes; heights in metres.
AXIS = -.070
MAN_LINE = [(0, .066), (18, .0665), (32, .0700), (40, .0640), (47, .0510), (56, .0330), (64, .0150), (71, -.004), (77, -.024), (81, -.024), (83.5, .004), (88, .0095), (98, .0095), (106, .000), (113, -.015), (121, -.036), (135, -.058), (155, -.070), (180, -.073)]
WOMAN_LINE = [(0, .0645), (18, .0650), (32, .0660), (40, .0620), (47, .0535), (56, .0340), (64, .0130), (71, -.006), (77, -.015), (81, -.015), (83.5, .004), (88, .0095), (98, .0095), (106, .000), (113, -.015), (121, -.034), (135, -.054), (155, -.066), (180, -.069)]
BEARD_TOP = [(0, -.0515), (8, -.0510), (14, -.0535), (20, -.0590), (27, -.0650), (36, -.0640), (50, -.0575), (62, -.0470), (72, -.0310), (78, -.0220), (84, -.0220), (90, -.0600), (180, -.0600)]
BEARD_LOW = [(0, -.128), (30, -.126), (50, -.112), (66, -.094), (80, -.074), (86, -.060), (90, -.0600), (180, -.0600)]
def round_head(p):
    return np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - AXIS)), p[:, 1]
def edge(p, line):
    """Signed metres above a line round the head; the line's own slope is taken into account."""
    a, y = round_head(p); X, Y = np.array(line).T; r = np.hypot(p[:, 0], p[:, 2] - AXIS)
    slope = (np.interp(a + 1, X, Y) - np.interp(a - 1, X, Y)) / (np.radians(2) * np.maximum(r, .03))
    return (y - np.interp(a, X, Y)) / np.sqrt(1 + np.clip(slope, -3, 3) ** 2)
def scalp(p, woman=False):
    """Metres inside the hair, less than nothing on bare skin."""
    return edge(p, WOMAN_LINE if woman else MAN_LINE)
def beard(p):
    a, y = round_head(p); d = np.minimum(-edge(p, BEARD_TOP), edge(p, BEARD_LOW))
    lips = 1 - np.hypot(p[:, 0] / .0300, (y + .0700) / np.where(y > -.0700, .0088, .0125)); d = np.minimum(d, np.where((p[:, 2] > -.02) & (y < -.05), -lips * .010, 1))
    return np.where(p[:, 2] > -.085, d, -.02)


# ------------------------------------------------------------ one head on the neck of its body
def seat(P, sex):
    """The neck of a head joins the body's own, a hair outside it, so any movement fits."""
    R = B.RB['woman_a' if sex == 'female' else 'man_a']; neck, top = R['rest']['Neck'] - R['eye'], R['rest']['Head'] - R['eye']
    H = P[B.head_ids].copy(); h = H[:, 1] - neck[1] - .061 + .55 * (H[:, 2] - neck[2]); near = np.where(h < .040)[0]
    k = np.clip((H[near, 1] - neck[1]) / (top[1] - neck[1]), -.6, 1.2)[:, None]; axis = neck + (top - neck) * k
    way = H[near] - axis; way[:, 1] = 0; way /= np.linalg.norm(way, axis=1, keepdims=True); d, _, _ = B.cast_rays(axis, way, R['p'] - R['eye'], R['t'])
    d = np.where(np.isnan(d) | (d > .16), np.linalg.norm((H[near] - axis)[:, [0, 2]], axis=1), d); s = 1 - B.smooth(.004, .040, h[near]); goal = axis + way * (d + .0007)[:, None]
    H[near] += (goal - H[near]) * s[:, None]; Q = P.copy(); Q[B.head_ids] = H; return Q


# ------------------------------------------------------------ how much sky a point sees
def openness(p, n, t, points, count=240, size=720, wide=.36):
    """Share of the sky a point sees, weighted by the cosine, and the middle of what it sees.
    Taken from depth pictures of the head from all round: half a millimetre to the texel."""
    import torch
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; f = lambda a: torch.tensor(np.asarray(a, np.float32), device=dev); texel = wide / size
    A, E, F = p[t[:, 0]], p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]; g = np.ceil(np.maximum.reduce([np.linalg.norm(x, axis=1) for x in (E, F, E - F)]) / (texel * .8)).astype(int).clip(1, 200); S = []
    for k in np.unique(g):  # points on every triangle, closer together than the texels
        u = np.array([(i / k, j / k) for i in range(k + 1) for j in range(k + 1 - i)]); w = g == k; S.append((A[w, None] + E[w, None] * u[None, :, :1] + F[w, None] * u[None, :, 1:]).reshape(-1, 3))
    middle = (p[t].reshape(-1, 3).min(0) + p[t].reshape(-1, 3).max(0)) / 2; S = f(np.concatenate(S) - middle); N = f(n[points]); Q = f(p[points] + n[points] * .0006 - middle); seen, total, bent = 0, 0, 0
    k = np.arange(count) + .5; z = 1 - 2 * k / count; a = k * 2.399963; r = np.sqrt(1 - z * z)
    for d in np.stack([r * np.cos(a), r * np.sin(a), z], 1):
        side = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); side /= np.linalg.norm(side); M = f(np.stack([side, np.cross(d, side), d], 1)); q = S @ M; ij = ((q[:, :2] / texel) + size / 2).long().clamp(0, size - 1)
        deep = torch.full((size * size,), -9., device=dev).scatter_reduce(0, ij[:, 1] * size + ij[:, 0], q[:, 2], 'amax'); c = N @ f(d); v = Q @ M; x = v[:, :2] / texel + size / 2 - .5; i = x.floor().long(); e = x - i; free = 0
        bias = .0005 + .8 * texel * (torch.sqrt((1 - c * c).clamp(min=0)) / c.clamp(min=.12))
        for ox in (0, 1):
            for oy in (0, 1): w = (e[:, 0] if ox else 1 - e[:, 0]) * (e[:, 1] if oy else 1 - e[:, 1]); free = free + w * (deep[(i[:, 1] + oy).clamp(0, size - 1) * size + (i[:, 0] + ox).clamp(0, size - 1)] <= v[:, 2] + bias).float()
        c = c.clamp(min=0); seen = seen + c * free; total = total + c; bent = bent + (c * free)[:, None] * f(d)[None]
    o = (seen / total.clamp(min=1e-6)).cpu().numpy(); b = bent.cpu().numpy(); return o, b / np.maximum(np.linalg.norm(b, axis=1, keepdims=True), 1e-9)


def thickness(p, n, t, points):
    """How deep the flesh is under a point, straight in and a little aslant: metres, the smallest of five."""
    import torch
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'; f = lambda a: torch.tensor(np.asarray(a, np.float32), device=dev)
    a, e, g = f(p[t[:, 0]]), f(p[t[:, 1]] - p[t[:, 0]]), f(p[t[:, 2]] - p[t[:, 0]]); N = n[points]; side = np.cross(N, [[0, 1, .01]]); side /= np.linalg.norm(side, axis=1, keepdims=True); up = np.cross(N, side); best = np.full(len(points), 1.)
    for u, v in ((0, 0), (.4, 0), (-.4, 0), (0, .4), (0, -.4)):
        w = -(N + u * side + v * up); w /= np.linalg.norm(w, axis=1, keepdims=True); W, O = f(w), f(p[points] - N * .0004)
        for i in range(0, len(points), 400):
            d, s = W[i:i + 400, None], O[i:i + 400, None] - a[None]; h = torch.linalg.cross(d.expand(-1, len(a), 3), g[None].expand(len(d), -1, 3)); k = 1 / (e[None] * h).sum(2); q = torch.linalg.cross(s, e[None].expand(len(d), -1, 3)); x, y, r = k * (s * h).sum(2), k * (d * q).sum(2), k * (g[None] * q).sum(2)
            r = torch.where((x >= 0) & (y >= 0) & (x + y <= 1) & (r > 1e-5), r, torch.full_like(r, 1.)).min(1).values.cpu().numpy(); best[i:i + 400] = np.minimum(best[i:i + 400], r)
    return best


def opening(P, Q, R, skin):
    """Edges of the lids round one eye, each a parabola: height at its middle, bend, middle. Radians, outward to the temple."""
    v = P[skin] - Q; front = (v[:, 2] > 0) & (np.linalg.norm(v, axis=1) < R * 1.25); v = v[front]; v[:, 0] *= np.sign(Q[0]); az, el = np.arctan2(v[:, 0], v[:, 2]), np.arctan2(v[:, 1], v[:, 2]); T, L = [], []
    for a in np.radians(np.arange(-50, 56, 5)):
        s = np.sort(el[(np.abs(az - a) < np.radians(7)) & (np.abs(el) < np.radians(48))])
        if len(s) > 2:
            g = np.diff(s); i = g.argmax()
            if g[i] > np.radians(8): T.append((a, s[i + 1])); L.append((a, s[i]))
    def fit(l):
        c, b, a = np.polyfit(*np.array(l).T, 2); m = np.clip(-b / (2 * c), -.6, .6) if abs(c) > .02 else 0; return [a + b * m + c * m * m, c, m]
    return fit(T), fit(L)


# ------------------------------------------------------------ skin pictures
# One layer for each person: face, ears and jaw. The scalp and the neck take one plain tone and
# get their grain in the shader. Cheeks are brought to one grey, so a person's own colour can be
# laid over any picture. The fourth channel says where brows grow.
WIDE, HIGH = 512, 1024
WIN = (.40, 1., .13, .87)  # the part of the head's rectangle that is kept: across, and from below
METRES = (.21, .459)       # one unit of the layer, across and up
MID = .30                  # what the cheek measures in the file, linear
def layer_uv():
    k = (B.SKIN_UV - B.lo) / (B.hi - B.lo); return np.stack([(k[:, 0] - WIN[0]) / (WIN[1] - WIN[0]), (k[:, 1] - WIN[2]) / (WIN[3] - WIN[2])], 1)
_pic = {}
def picture(name):
    if name not in _pic:
        f = [q for q in B.glob.glob(f'{B.MH}data/skins/{name}/*.png') if 'thumb' not in q][0]
        _pic[name] = B.linear(np.asarray(B.Image.open(f).convert('RGB').resize((2048, 2048), B.Image.LANCZOS), np.float32) / 255)
    return _pic[name]
def window(img):
    """The layer's part of the 2048 atlas, first row at the top."""
    import cv2
    u0, u1 = (B.lo[0] + k * (B.hi[0] - B.lo[0]) for k in WIN[:2]); v0, v1 = (B.lo[1] + k * (B.hi[1] - B.lo[1]) for k in WIN[2:])
    x = (u0 + (np.arange(WIDE) + .5) / WIDE * (u1 - u0)) * 2048 - .5; y = (1 - (v1 - (np.arange(HIGH) + .5) / HIGH * (v1 - v0))) * 2048 - .5
    X, Y = np.meshgrid(x.astype(np.float32), y.astype(np.float32)); return cv2.remap(img, X, Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
def painted(values, uv, keep):
    """A number on each point of the skin, spread over the layer."""
    from scipy.interpolate import LinearNDInterpolator, NearestNDInterpolator
    q = uv[keep] * [WIDE, HIGH]; X, Y = np.meshgrid(np.arange(WIDE) + .5, HIGH - np.arange(HIGH) - .5); a = LinearNDInterpolator(q, values[keep])(X, Y); b = NearestNDInterpolator(q, values[keep])(X, Y); return np.where(np.isnan(a), b, a).astype(np.float32)

def skin_layer(c, P, scale, uv, bare, lips, seed):
    """RGB: skin with the cheek at MID. A: brows."""
    import cv2
    img = 0; dark = 0
    for s, k in c['skin'].items():
        p = picture(s); q = c_points = p[np.clip(((1 - B.SKIN_UV[:, 1]) * 2048).astype(int), 0, 2047), np.clip((B.SKIN_UV[:, 0] * 2048).astype(int), 0, 2047)]
        e = REF; sel = B.is_skin & (np.abs(np.abs(e[:, 0]) - .040) < .014) & (np.abs(e[:, 1] + .035) < .016) & (e[:, 2] > -.02); img = img + k * window(p) / q[sel].mean(0); dark += k * ('african' in s)
    L = img @ np.array([.3, .6, .1], np.float32)
    # Painted shadow is taken out: the city casts its own. Lines and spots stay.
    m = 1 - bare; soft = cv2.GaussianBlur(L * m, (0, 0), 26) / np.maximum(cv2.GaussianBlur(m, (0, 0), 26), 1e-3); img = np.maximum(img, .004) / np.clip(soft, .3, 2)[..., None] ** (.55 * m[..., None]); L = img @ np.array([.3, .6, .1], np.float32)
    # Paint keeps the hue of flesh: less rouge on lips and lids, less blue on dark skin.
    tint = img / np.maximum(L, 1e-3)[..., None]; keep = (.86 - .62 * dark) * np.ones_like(L); keep = keep * (1 - .28 * lips * (c['sex'] == 'female')); img = L[..., None] * tint ** keep[..., None]
    if dark > .3: img = img * (1 + lips[..., None] * np.array([.10, -.08, -.04], np.float32) * dark)
    # The plain tone: what forehead and temple show on the average.
    band = (bare > .02) & (bare < .6); plain = np.median(img[band], 0); rng = np.random.default_rng(seed); cloud = cv2.GaussianBlur(rng.standard_normal((HIGH, WIDE)).astype(np.float32), (0, 0), 9); cloud /= cloud.std()
    img = img * (1 - bare[..., None]) + plain * (1 + .025 * cloud[..., None]) * bare[..., None]
    # Brows: the cards of MakeHuman pressed onto the skin.
    place, buv, bt, png = B.fitted('eyebrows', c['brow']); a = np.asarray(B.Image.open(png).convert('RGBA').getchannel('A'), float) / 255; v = place(P / scale) * scale; n = 90000
    A, E, F = v[bt[:, 0]], v[bt[:, 1]] - v[bt[:, 0]], v[bt[:, 2]] - v[bt[:, 0]]; area = np.linalg.norm(np.cross(E, F), axis=1); f = rng.choice(len(bt), n, p=area / area.sum()); r = rng.random((n, 2)); over = r.sum(1) > 1; r[over] = 1 - r[over]
    q = A[f] + E[f] * r[:, :1] + F[f] * r[:, 1:]; w = buv[bt[f]]; w = w[:, 0] * (1 - r.sum(1))[:, None] + w[:, 1] * r[:, :1] + w[:, 2] * r[:, 1:]; cover = a[np.clip(((1 - w[:, 1]) * a.shape[0]).astype(int), 0, a.shape[0] - 1), np.clip((w[:, 0] * a.shape[1]).astype(int), 0, a.shape[1] - 1)]
    H = (B.SUB @ P[B.head_ids])[B.AT]; near = B.TRIS[(B.is_skin[B.TRIS]).all(1) & (np.abs(H[B.TRIS][:, :, 1] - .022) < .030).all(1) & (H[B.TRIS][:, :, 2] > -.030).all(1)]
    g = 24; ij = np.array([(i / g, j / g) for i in range(g + 1) for j in range(g + 1 - i)]); W = np.stack([1 - ij.sum(1), ij[:, 0], ij[:, 1]], 1); S = np.einsum('ka,tad->tkd', W, H[near]).reshape(-1, 3); U = np.einsum('ka,tad->tkd', W, uv[near]).reshape(-1, 2)
    from scipy.spatial import cKDTree
    d, i = cKDTree(S).query(q, workers=2); x, y = np.clip((U[i, 0] * WIDE).astype(int), 0, WIDE - 1), np.clip(((1 - U[i, 1]) * HIGH).astype(int), 0, HIGH - 1); s, t = np.zeros((HIGH, WIDE)), np.zeros((HIGH, WIDE)); np.add.at(s, (y, x), cover); np.add.at(t, (y, x), 1)
    brow = np.clip(cv2.GaussianBlur(s, (0, 0), .75) / np.maximum(cv2.GaussianBlur(t, (0, 0), .75), .25), 0, 1)
    rgb = np.clip(img * MID, 0, 1); rgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055); return np.uint8(np.round(np.dstack([rgb, brow]) * 255)), plain


# ------------------------------------------------------------ all together
def full(P): return (B.SUB @ P[B.head_ids])[B.AT]
REF = None
def build(people=None, tmp='/Volumes/Loadstar/Code/athens-work/tmp/figures/kin/', out=os.environ.get('OUT', B.ROOT + '/generated/people/'), skins=True):
    global REF
    import json, os, subprocess, time
    os.makedirs(tmp, exist_ok=True); people = people or {**KIN, **NAMED}; t0 = time.time(); say = lambda *a: print(f'{time.time() - t0:6.1f}s', *a, flush=True)
    heads = {}
    for i, (n, c) in enumerate(people.items()):
        P, s = shape(c, i); heads[n] = (seat(P, c['sex']), s)
    V = {n: full(P) for n, (P, _) in heads.items()}; grown = [n for n, c in KIN.items() if 16 < c['age'] < 62]; REF = np.mean([V[n] for n in grown], 0); refP = np.mean([heads[n][0] for n in grown], 0); refN = B.normals(REF, B.TRIS, B.AT, B.SUB.shape[0]); say('heads', len(V))
    ref_eye = [refP[B.joint[f'{s}-eye']].mean(0) for s in 'lr']; ref_r = np.mean([np.ptp(refP[B.eyeball[s]][:, 0]) / 2 for s in 'lr'])
    # Which triangles are ever seen: no sockets behind the eyes, nothing below the collar.
    T, K = B.TRIS, B.KIND; above = REF[:, 1] + .55 * REF[:, 2]; t = T[(above[T] > -.185).all(1)]; inner = (K[t] == 1).any(1); mid = REF[t].mean(1); by_eye = np.min([np.linalg.norm(mid - e, axis=1) for e in ref_eye], 0)
    socket = inner & (by_eye < .026); front = np.min([np.where(mid[:, 0] * e[0] > 0, (mid[:, 2] - e[2]), 9) for e in ref_eye], 0) > ref_r * .45; skin_t = t[~inner | (socket & front)]; mouth_t = t[inner & ~socket & (mid[:, 2] > -.045)]
    e = REF; keep = np.zeros(len(REF), np.uint8)
    for q in ref_eye: keep |= ((e[:, 2] > q[2]) & (np.sqrt((e[:, 0] - q[0]) ** 2 + ((e[:, 1] - q[1]) * 1.35) ** 2 + (e[:, 2] - q[2]) ** 2) < ref_r * 1.16)).astype(np.uint8)
    lip = np.linalg.norm(sum(target('mouth/mouth-' + k) for k in ('upperlip-volume-incr', 'lowerlip-volume-incr')), axis=1); lip = full(np.repeat(lip[:, None], 3, 1))[:, 0]; lip = np.clip(lip / np.percentile(lip[lip > 1e-4], 90), 0, 1) * (K == 0)
    keep |= ((np.abs(above + .1735) < .010)).astype(np.uint8)
    # Seams between the pieces of the map stay whole, and so does the line of the lips.
    keep |= ((lip > .05) & (np.abs(e[:, 1] + .068) < .004)).astype(np.uint8)
    B_ = lambda a, f, k: np.asarray(a).astype(k).tofile(tmp + f); uv = layer_uv(); B_(REF, 'p', '<f4'); B_(keep, 'keep', 'u1')
    # Farther off only the very edges of the lids and the collar are held.
    rim = np.min([np.abs(np.linalg.norm(e - q, axis=1) - ref_r) + np.where(e[:, 2] > q[2], 0, 1) for q in ref_eye], 0) < .0011; B_(rim | (np.abs(above + .1735) < .010), 'edge', 'u1')
    # The neck is a piece of its own: it is laid out beside the layer, at the same scale.
    ang, _ = round_head(REF); neck = K == 2; uv[neck] = np.stack([-2 - REF[neck, 1] / METRES[0], np.sign(REF[neck, 0]) * np.radians(ang[neck]) * .07 / METRES[1]], 1); uv[K == 1] = (-4, .5); B_(uv * [METRES[0], METRES[1]], 'uv', '<f4')
    B_(skin_t, 'skin', '<u4'); B_(mouth_t, 'mouth', '<u4')
    tv = B.teeth_place(refP); tuv = B.teeth_uv; tt = B.teeth_t
    jobs = [dict(index=tmp + 'skin', share=k / len(skin_t), out=tmp + f'skin.{i}', keep=[tmp + 'keep', tmp + 'edge', None][i]) for i, k in enumerate((8800, 2300, 330))] + [dict(index=tmp + 'mouth', share=360 / len(mouth_t), out=tmp + 'mouth.0', keep=None)]
    json.dump(dict(points=tmp + 'p', uv=tmp + 'uv', jobs=jobs), open(tmp + 'job.json', 'w')); print(subprocess.run(['node', B.ROOT + '/pipeline/kin_lod.mjs', tmp + 'job.json'], capture_output=True, text=True).stdout.strip())
    lod = [np.fromfile(tmp + f'skin.{i}', '<u4').reshape(-1, 3) for i in range(3)]; mouth = np.fromfile(tmp + 'mouth.0', '<u4').reshape(-1, 3)
    used = np.unique(np.concatenate([x.ravel() for x in (*lod, mouth)])); new = np.full(len(REF), -1); new[used] = np.arange(len(used)); say('points kept', len(used), 'skin', [len(x) for x in lod], 'mouth', len(mouth))
    G = dict(people=people, heads=heads, V=V, refP=refP, refN=refN, ref_eye=ref_eye, ref_r=ref_r, uv=uv, lip=lip, lod=lod, mouth=mouth, used=used, new=new, say=say, tmp=tmp, out=out, keep=keep, skin_t=skin_t, skins=skins)
    return finish(G)


def lashes(G):
    """Strips along the lids, held by the points of the lids themselves. The shader draws the hairs."""
    P, V, I = REF, [], []; used = set(G['used'].tolist()); rim_ids = np.array([i for i in G['used'] if G['keep'][i] and B.KIND[i] == 0])
    for side, Q in enumerate(G['ref_eye']):
        v = P[rim_ids] - Q; r = np.linalg.norm(v, axis=1); ok = (v[:, 2] > 0) & (np.abs(r - G['ref_r']) < .0016); ids, v, r = rim_ids[ok], v[ok], r[ok]; s = np.sign(Q[0]); az, el = np.arctan2(v[:, 0] * s, v[:, 2]), np.arctan2(v[:, 1], np.hypot(v[:, 0], v[:, 2]))
        for up in (1, 0):
            pts = []
            for a in np.linspace(np.radians(-34), np.radians(44), 27):
                near = np.where((np.abs(az - a) < .11) & ((el > -.02) if up else (el < -.05)))[0]
                if not len(near): continue
                k = near[np.argmin(np.abs(az[near] - a) * .9 + (el[near] if up else -el[near]))]; pts.append((a, el[k], r[k], ids[k]))
            pts = np.array(pts); m = np.poly1d(np.polyfit(pts[:, 0], pts[:, 1], 3)); base = len(V); steps = 3 if up else 2; n = len(pts)
            for j, (a, _, rr, i) in enumerate(pts):
                t = j / (n - 1); long = (.0088 if up else .0034) * (.55 + .45 * np.sin(np.pi * min(1, t * .72 + .16))) * (.45 + .55 * min(1, min(t, 1 - t) * 7)); h = m(a); d = np.array([np.sin(a) * s * np.cos(h), np.sin(h), np.cos(a) * np.cos(h)]); tip = np.array([np.sin(a) * .75 * s + s * .22 * (t - .35), 0, np.cos(a)])
                for k in range(steps + 1):
                    u = k / steps; q = Q + d * (G['ref_r'] + .0004) + tip * long * u * (1 - .18 * u) + [0, ((-.12 * u + .62 * u * u) if up else (-.55 * u + .18 * u * u)) * long, 0]; V.append((*q, 2 + t * .98, u if up else -u, int(i)))
                if j:
                    for k in range(steps): b = base + j * (steps + 1) + k; a_ = b - steps - 1; I += [[a_, b, a_ + 1], [a_ + 1, b, b + 1]]
    return np.array(V), np.array(I)


# ------------------------------------------------------------ what is not skin
# Hair, beards, cloths and hats are cut for the mean head. A coarse, smooth grid says how far each
# person's head departs from it at any place, and carries them along.
GRID, LOW, HIGH_ = (14, 20, 16), np.array([-.125, -.260, -.215]), np.array([.125, .165, .085])
def carrier(points):
    """Solves for the grid that repeats given moves at given points, and is smooth elsewhere."""
    from scipy.sparse import coo_matrix, vstack
    from scipy.sparse.linalg import splu
    nx, ny, nz = GRID; m = nx * ny * nz; q = np.clip((points - LOW) / (HIGH_ - LOW), 0, 1) * (np.array(GRID) - 1); i = np.minimum(q.astype(int), np.array(GRID) - 2); f = q - i; r, c, w = [], [], []
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1): r.append(np.arange(len(q))); c.append((i[:, 0] + a) + nx * ((i[:, 1] + b) + ny * (i[:, 2] + d))); w.append(np.where(a, f[:, 0], 1 - f[:, 0]) * np.where(b, f[:, 1], 1 - f[:, 1]) * np.where(d, f[:, 2], 1 - f[:, 2]))
    S = coo_matrix((np.concatenate(w), (np.concatenate(r), np.concatenate(c))), (len(q), m)).tocsr(); X, Y, Z = np.meshgrid(*(np.arange(k) for k in GRID), indexing='ij'); at = lambda x, y, z: x + nx * (y + ny * z); rows, n = [], 0
    for d in np.eye(3, dtype=int):
        ok = (X - d[0] >= 0) & (Y - d[1] >= 0) & (Z - d[2] >= 0) & (X + d[0] < nx) & (Y + d[1] < ny) & (Z + d[2] < nz); x, y, z = X[ok], Y[ok], Z[ok]; k = len(x); rr = np.tile(np.arange(k), 3)
        rows.append(coo_matrix((np.concatenate([np.ones(k), -2 * np.ones(k), np.ones(k)]), (rr, np.concatenate([at(x - d[0], y - d[1], z - d[2]), at(x, y, z), at(x + d[0], y + d[1], z + d[2])]))), (k, m)))
    L = vstack(rows); lu = splu((S.T @ S + .10 * (L.T @ L) + 1e-7 * coo_matrix((np.ones(m), (np.arange(m), np.arange(m))), (m, m))).tocsc()); return S, lambda v: lu.solve(S.T @ v)


def below(P, sex):
    """The body under the points of a head's neck: the nearest triangle and the shares of its corners."""
    from scipy.spatial import cKDTree
    R = B.RB['woman_a' if sex == 'female' else 'man_a']; q = R['head']; v = q['p'] - R['eye']; t = q['t']; t = t[(v[t][:, :, 1] < .0).any(1)]; A, E, F = v[t[:, 0]], v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]
    near = cKDTree(v[t].mean(1)).query(P, k=48)[1]; best = np.full(len(P), 9.); tri = np.zeros(len(P), int); share = np.zeros((len(P), 3))
    for k in range(near.shape[1]):
        i = near[:, k]; e, f, d = E[i], F[i], P - A[i]; a, b, c = (e * e).sum(1), (e * f).sum(1), (f * f).sum(1); x, y = (d * e).sum(1), (d * f).sum(1); det = np.maximum(a * c - b * b, 1e-14); u, w = (c * x - b * y) / det, (a * y - b * x) / det
        u, w = np.clip(u, 0, 1), np.clip(w, 0, 1); over = np.maximum(u + w, 1); u, w = u / over, w / over; off = np.linalg.norm(d - e * u[:, None] - f * w[:, None], axis=1); ok = off < best
        best[ok], tri[ok], share[ok] = off[ok], i[ok], np.stack([1 - u - w, u, w], 1)[ok]
    return q, t[tri], share, v


def joints(P, sex):
    """Neck, breast and head: how much each carries a point, exactly as the body below has it."""
    R = B.RB['woman_a' if sex == 'female' else 'man_a']; neck = R['rest']['Neck'] - R['eye']; q, t, share, _ = below(P, sex); mixed = np.zeros((len(P), 3)); kinds = {'Neck': 0, 'Spine2': 1, 'Spine1': 1, 'L_Clavicle': 1, 'R_Clavicle': 1}; which = np.array([kinds.get(x, 2) for x in R['names']])
    for c in range(3):
        for a in range(4): mixed[np.arange(len(P)), which[q['j'][t[:, c], a]]] += q['w'][t[:, c], a] * share[:, c]
    h = P[:, 1] - neck[1] - .061 + .55 * (P[:, 2] - neck[2]); up = B.smooth(.012, .050, h)[:, None]; mixed = mixed * (1 - up) + np.array([0, 0, 1]) * up; return np.round(mixed / mixed.sum(1, keepdims=True) * 255).astype('u1')


def collar(P, N, sex):
    """At the collar a head takes over the body's own way of facing the light."""
    R = B.RB['woman_a' if sex == 'female' else 'man_a']; neck = R['rest']['Neck'] - R['eye']; h = P[:, 1] - neck[1] - .061 + .55 * (P[:, 2] - neck[2]); k = np.where(h < .034)[0]; q, t, share, v = below(P[k], sex)
    n = np.zeros_like(v); f = np.cross(v[q['t'][:, 1]] - v[q['t'][:, 0]], v[q['t'][:, 2]] - v[q['t'][:, 0]]); key = np.unique(np.round(v, 5), axis=0, return_inverse=True)[1].ravel(); total = np.zeros((key.max() + 1, 3))
    for c in range(3): np.add.at(total, key[q['t'][:, c]], f)
    n = total[key]; m = (n[t] * share[:, :, None]).sum(1); m /= np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9); m *= np.sign((m * N[k]).sum(1, keepdims=True) + 1e-9); w = 1 - B.smooth(.002, .034, h[k])[:, None]; out = N.copy(); out[k] = N[k] * (1 - w) + m * w; return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def finish(G):
    import subprocess, os
    V, uv, used, new, say, out, tmp = (G[k] for k in ('V', 'uv', 'used', 'new', 'say', 'out', 'tmp')); names = list(G['people']); n = len(used); t_near = np.concatenate([G['lod'][0], G['mouth']])
    # Shared by all: how open, how bent, how thin the flesh is on the mean head.
    ball = []; sphere_v, sphere_t = balls(G['ref_eye'], G['ref_r'], 9, 14)
    occ_p, occ_t = np.vstack([REF, sphere_v]), np.vstack([t_near, sphere_t + len(REF)]); _, bent = openness(occ_p, np.vstack([G['refN'], np.zeros_like(sphere_v)]), occ_t, used)
    thin = np.clip(1 - thickness(REF, G['refN'], G['skin_t'], used) / .012, 0, 1); say('mean head lit')
    lap = np.zeros(len(REF)); cnt = np.zeros(len(REF)); N0 = G['refN']
    for a, b in ((0, 1), (1, 2), (2, 0)):  # curvature: how fast the normal turns along the edges
        i, j = B.TRIS[:, a], B.TRIS[:, b]; dp, dn = REF[j] - REF[i], N0[j] - N0[i]; k = (dp * dn).sum(1) / np.maximum((dp ** 2).sum(1), 1e-10); np.add.at(lap, B.AT[i], k); np.add.at(cnt, B.AT[i], 1); np.add.at(lap, B.AT[j], k); np.add.at(cnt, B.AT[j], 1)
    curve = (lap / np.maximum(cnt, 1))[B.AT]; bend = np.clip(np.sqrt(np.maximum(curve, 0) * .003), 0, 1)
    import json; fresh = False; place, normal, facts, layers = [], [], [], []; plains = json.load(open(tmp + 'plain.json')) if os.path.exists(tmp + 'plain.json') else {}
    bare = None; keep_uv = B.is_skin
    seam = np.zeros(len(REF)); low_neck = REF[B.KIND == 2]
    from scipy.spatial import cKDTree
    d_seam = cKDTree(low_neck).query(REF)[0]
    for i, name in enumerate(names):
        c = G['people'][name]; v = V[name]; P, scale = G['heads'][name]; N = B.normals(v, B.TRIS, B.AT, B.SUB.shape[0]); eyes = [P[B.joint[f'{s}-eye']].mean(0) for s in 'lr']; r = float(np.mean([np.ptp(P[B.eyeball[s]][:, 0]) / 2 for s in 'lr']))
        sv, st = balls(eyes, r, 9, 14); o, _ = openness(np.vstack([v, sv]), np.vstack([N, np.zeros_like(sv)]), occ_t, used)
        move = v[used] - REF[used]; assert np.abs(move).max() < .1, name
        place.append(np.concatenate([np.round(move / .1 * 32767), np.round(o * 32767)[:, None]], 1).astype('<i2')); normal.append(np.concatenate([np.round(collar(v[used], N[used], c['sex']) * 127), np.zeros((n, 1))], 1).astype('i1'))
        # How far the shared blink has to go on this face.
        m = full(B.morph['blink'] * .1); sk = np.where(B.KIND == 0)[0]; gap = lambda q, e: (lambda a, b: a[0] - b[0])(*opening(q, e, r, sk)); g0 = np.mean([gap(v, e) for e in eyes]); g1 = np.mean([gap(v + .35 * m, e) for e in eyes]); shut = float(np.clip(g0 / max(g0 - g1, .02) * .35, .4, 1.6))
        lids = [opening(v, e, r, sk) for e in eyes]; top, bottom = (np.mean([l[k] for l in lids], 0) for k in (0, 1))
        facts.append(dict(id=name, sex=c['sex'], age=c['age'], eyes=[[*np.round(e, 5).tolist(), round(r, 5)] for e in eyes], top=np.round(top, 4).tolist(), low=np.round(bottom, 4).tolist(), shut=round(shut, 3), iris=c['eyes'], dark=round(c.get('blood', {}).get('african', 0), 2)))
        if G['skins']:
            if bare is None:
                s_ = np.maximum(scalp(REF), scalp(REF, True)); b_ = np.maximum(B.smooth(-.006, .010, s_), 1 - B.smooth(.002, .016, d_seam)); bare = painted(b_, uv, keep_uv); lipmap = painted(G['lip'], uv, keep_uv)
            f = tmp + f'layer-{name}.png'; layers.append(f)
            if not (KEEP and os.path.exists(f) and name in plains): fresh = True; a, tone = skin_layer(c, P, scale, uv, bare, lipmap, 100 + i); plains[name] = np.round(tone, 3).tolist(); B.Image.fromarray(a, 'RGBA').save(f)
            facts[-1]['plain'] = plains[name]
        say(name, 'open', o.mean().round(3), 'shut', round(shut, 2), 'lids', top.round(2).tolist(), bottom.round(2).tolist(), 'far', np.abs(move).max().round(3))
    lv, li = lashes(G); say('lashes', len(lv), len(li))
    # Teeth: the set of the mean head, thinned; the upper ones hang from the skull, the lower from the jaw.
    tv = B.teeth_place(G['refP']); front = tv[:, 2] > -.022; tt = B.teeth_t[front[B.teeth_t].all(1)]; np.asarray(tv, '<f4').tofile(tmp + 'tp'); np.asarray(tv[:, :2], '<f4').tofile(tmp + 'tuv'); np.asarray(tt, '<u4').tofile(tmp + 'tt')
    import json; json.dump(dict(points=tmp + 'tp', uv=tmp + 'tuv', jobs=[dict(index=tmp + 'tt', share=min(1, 420 / len(tt)), out=tmp + 'teeth', keep=None)]), open(tmp + 'job2.json', 'w')); print(subprocess.run(['node', B.ROOT + '/pipeline/kin_lod.mjs', tmp + 'job2.json'], capture_output=True, text=True).stdout.strip())
    tt = np.fromfile(tmp + 'teeth', '<u4').reshape(-1, 3); keep_t = np.unique(tt); renew = np.full(len(tv), -1); renew[keep_t] = np.arange(len(keep_t)); tt = renew[tt]; tv = tv[keep_t]
    lips = [int(np.argmin(np.where((np.abs(REF[used][:, 0]) < .003) & (REF[used][:, 2] > .02), np.abs(REF[used][:, 1] - y), 9))) for y in (-.058, -.079)]; bite = tv[:, 1].mean(); tooth_at = np.where(tv[:, 1] > bite, lips[0], lips[1])
    # The grid for hair and cloth. Ears and lips have small shapes of their own that hair must not copy.
    ear = np.linalg.norm(target('ears/l-ear-scale-incr') + target('ears/r-ear-scale-incr'), axis=1); ear = full(np.repeat(ear[:, None], 3, 1))[used, 0]; fit = (B.KIND[used] != 1) & (ear < .045) & (G['lip'][used] < .05); S, solve = carrier(REF[used][fit]); moves = np.array([V[k][used] - REF[used] for k in names]); field = np.array([solve(m[fit]) for m in moves])
    grown_ = scalp(REF[used][fit]) > -.004; wrong = np.array([np.linalg.norm((S @ g - m[fit])[grown_], axis=1) for g, m in zip(field, moves)]) * 1000; say('hair carried to within', wrong.mean().round(2), 'mm, one in a hundred', np.percentile(wrong, 99).round(2)); field = np.concatenate([field, np.zeros((*field.shape[:2], 1))], 2)
    # Colours for the light head seen from afar, eyes and brows included: the mean of all pictures.
    far = np.unique(new[G['lod'][2]]); tone = np.ones((len(REF), 3)) * np.mean([f.get('plain', [1, 1, 1]) for f in facts], 0)
    if layers:
        k = np.clip(uv, 0, 1); x, y = np.minimum((k[:, 0] * WIDE).astype(int), WIDE - 1), np.minimum(((1 - k[:, 1]) * HIGH).astype(int), HIGH - 1); sum_ = 0
        for f in layers: a = np.asarray(B.Image.open(f), float) / 255; c_ = B.linear(a[..., :3]) / MID; c_ = c_ * (1 - .75 * a[..., 3:]); sum_ = sum_ + c_[y, x]
        tone = np.where((B.KIND == 0)[:, None], sum_ / len(layers), tone)
    tone[B.KIND == 1] = .16; near_far = cKDTree(REF[used][far]).query(REF)[1]; seen_ = (B.KIND != 1) | (REF[:, 2] > -.02); far_tone = np.stack([np.bincount(near_far[seen_], tone[seen_, k], len(far)) / np.maximum(np.bincount(near_far[seen_], minlength=len(far)), 1) for k in range(3)], 1)
    np.savez(tmp + 'kin.npz', ref=REF[used], refn=N0[used], used=used, near=new[G['lod'][0]], mouth=new[G['mouth']], uv=uv[used], names=names, place=np.array(place), kind=B.KIND[used])
    morph = {}; scale_ = {}
    for k, d in B.morph.items():
        m = full(d * .1)[used]; s = float(np.abs(m).max() * 1.02); scale_[k] = s; morph[k] = np.concatenate([np.round(m / s * 32767), np.zeros((n, 1))], 1).astype('<i2')
    arrays = dict(ref=REF[used].astype('<f4'), refNormal=np.round(N0[used] * 32767).astype('<i2'), uv=uv[used].astype('<f4'), kind=B.KIND[used].astype('u1'), scalp=np.round(np.clip(scalp(REF[used]) / .1, -1, 1) * 32767).astype('<i2'), scalpW=np.round(np.clip(scalp(REF[used], True) / .1, -1, 1) * 32767).astype('<i2'), beard=np.round(np.clip(beard(REF[used]) / .1, -1, 1) * 32767).astype('<i2'),
        lip=np.round(G['lip'][used] * 255).astype('u1'), thin=np.round(thin * 255).astype('u1'), bend=np.round(bend[used] * 255).astype('u1'), bent=np.round(bent * 127).astype('i1'), near=new[G['lod'][0]].astype('<u2'), mid=new[G['lod'][1]].astype('<u2'), far=new[G['lod'][2]].astype('<u2'), mouth=new[G['mouth']].astype('<u2'),
        teeth=tv.astype('<f4'), toothAt=tooth_at.astype('<u2'), teethIndex=tt.astype('<u2'), field=field.astype('<f2'), farAt=far.astype('<u2'), farTone=np.round(np.clip(far_tone / 2, 0, 1) * 255).astype('u1'),
        jointsM=joints(np.mean([V[k][used] for k in names if G['people'][k]['sex'] == 'male'], 0), 'male'), jointsW=joints(np.mean([V[k][used] for k in names if G['people'][k]['sex'] == 'female'], 0), 'female'),
        lash=lv[:, :5].astype('<f4'), lashAt=new[lv[:, 5].astype(int)].astype('<u2'), lashIndex=li.astype('<u2'), place=np.concatenate(place), normal=np.concatenate(normal), morph=np.concatenate([morph[k] for k in B.MORPHS]))
    assert (new[lv[:, 5].astype(int)] >= 0).all()
    B.pack(out + 'kin.bin', dict(points=n, people=facts, scale=[scale_[k] for k in B.MORPHS], eyes=[[*e.tolist(), float(G['ref_r'])] for e in G['ref_eye']], metres=METRES, mid=MID, axis=AXIS, grid=GRID, low=LOW.tolist(), high=HIGH_.tolist()), arrays); say('kin.bin', os.path.getsize(out + 'kin.bin') // 1024, 'KB')
    json.dump(plains, open(tmp + 'plain.json', 'w'))
    if layers and (not KEEP or fresh):
        r = subprocess.run(['basisu', '-ktx2', '-tex_type', '2darray', '-q', '200', '-comp_level', '3', '-mipmap', '-mip_clamp', '-output_file', out + 'kin-skin.ktx2', *layers], capture_output=True, text=True); print(r.stdout[-400:], r.stderr[-400:]); say('kin-skin.ktx2', os.path.getsize(out + 'kin-skin.ktx2') // 1024, 'KB')
    return G


def balls(eyes, r, rows, cols):
    v, t = [], []
    for e in eyes:
        o = len(v)
        for i in range(rows + 1):
            for j in range(cols + 1): a, b = 2.05 * i / rows, j / cols * 2 * np.pi; v.append(e + r * .985 * np.array([np.sin(a) * np.cos(b), np.sin(a) * np.sin(b), np.cos(a)]))
        for i in range(rows):
            for j in range(cols): q = o + i * (cols + 1) + j; t += [[q, q + cols + 1, q + 1], [q + 1, q + cols + 1, q + cols + 2]]
    return np.array(v), np.array(t)


# The people of the story, after what the story says of them. Every one but the parts taken from the vases and
# portraits named beside them is invented.
NAMED = {
 # Nine, thin and quick: a pointed chin, ears that stand out, eyes everywhere.
 'mikon': dict(sex='male', age=9.5, weight=.18, muscle=.45, skin={YM: .55, YF: .25, 'toigo_light_skin_female_freckles': .20}, brow='eyebrow004', eyes=0x5a3a1a, size=.965, shape={'head/head-triangular': .35, 'head/head-oval': .2, **ears('ear-wing-incr', .8), **ears('ear-scale-incr', .15), **cheek('cheek-volume-decr', .25), 'nose/nose-point-up': .45, 'nose/nose-scale-vert-decr': .2, 'chin/chin-triangle': .45, 'mouth/mouth-scale-horiz-incr': .35, 'mouth/mouth-dimples-in': .3, **both('eye-scale-incr', .15), **low('brown-1', .4), **low('mouth-1', .35)}),
 # Forty-seven, two nights without sleep: fine bones that the grief has laid bare.
 'zea-woman': dict(sex='female', age=47, weight=.14, muscle=.45, skin={MF: .7, OF: .3}, brow='eyebrow010', eyes=0x3a2412, size=.985, shape={'head/head-oval': .45, 'head/head-scale-horiz-decr': .2, **cheek('cheek-volume-decr', .65), **cheek('cheek-bones-incr', .5), **both('eye-bag-incr', .65), **both('eye-eyefold-down', .2), 'nose/nose-scale-vert-incr': .3, 'nose/nose-greek-incr': .45, 'mouth/mouth-lowerlip-volume-incr': .2, 'mouth/mouth-laugh-lines-in': .3, 'chin/chin-prominent-incr': .15, 'eyebrows/eyebrows-angle-up': -.15, **low('eye-1', .3), **low('cheek-1', .3)}),
 # A careful man with a paunch: small mouth, long nose over it, pouches under the eyes.
 'clerk': dict(sex='male', age=51, weight=.80, muscle=.35, skin={MM: .75, OM: .25}, brow='eyebrow011', eyes=0x38240f, shape={'head/head-fat-incr': .35, 'head/head-oval': .3, 'nose/nose-point-down': .5, 'nose/nose-scale-vert-incr': .35, 'nose/nose-volume-incr': .25, **both('eye-bag-incr', .55), **both('eye-scale-decr', .2), 'mouth/mouth-scale-horiz-decr': .35, 'mouth/mouth-upperlip-volume-decr': .3, 'chin/chin-prominent-decr': .35, 'neck/neck-double-incr': .6, **ears('ear-lobe-incr', .4), **low('brown-2', -.4), **low('nose-3', .3)}),
 # Runs a potter's workshop by herself: broad cheekbones, a straight look, a mouth that has given orders and laughed.
 'myrto': dict(sex='female', age=36, weight=.44, muscle=.62, skin={MF: .55, YF: .45}, brow='eyebrow008', eyes=0x4b3115, size=.99, shape={'head/head-oval': .35, 'head/head-square': .25, **cheek('cheek-bones-incr', .55), 'nose/nose-greek-incr': .55, 'nose/nose-point-width-incr': .15, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .2, 'mouth/mouth-scale-horiz-incr': .3, 'chin/chin-prominent-incr': .25, 'chin/chin-width-incr': .15, **both('eye-scale-incr', .2), **low('brown-1', -.35), **low('mouth-2', .3)}),
 # An old knight, straight as his spear: the long skull, high-bridged nose and thin lips of the portraits of strategoi.
 'pamphilos': dict(sex='male', age=64, weight=.20, muscle=.55, skin={OM: .75, MM: .25}, brow='eyebrow009', eyes=0x49402c, size=1.01, shape={'head/head-rectangular': .5, 'head/head-scale-horiz-decr': .35, 'nose/nose-hump-incr': .65, 'nose/nose-scale-vert-incr': .35, 'nose/nose-scale-depth-incr': .35, 'nose/nose-width2-decr': .4, **cheek('cheek-bones-incr', .5), **cheek('cheek-volume-decr', .5), 'mouth/mouth-upperlip-volume-decr': .35, 'chin/chin-prominent-incr': .35, **both('eye-push1-in', .35), 'eyebrows/eyebrows-trans-forward': .3, **low('nose-2', .35), **low('brown-1', .45)}),
 # Round, small and never still: a snub nose, laughter in every line.
 'philinna': dict(sex='female', age=52, weight=.86, muscle=.4, skin={MF: .6, OF: .4}, brow='eyebrow002', eyes=0x4a3012, size=.985, shape={'head/head-round': .75, **cheek('cheek-volume-incr', .6), 'nose/nose-width3-incr': .5, 'nose/nose-point-up': .55, 'nose/nose-scale-vert-decr': .4, 'mouth/mouth-scale-horiz-incr': .55, 'mouth/mouth-laugh-lines-in': .7, 'mouth/mouth-dimples-in': .4, 'mouth/mouth-angles-up': .25, 'chin/chin-height-decr': .3, 'neck/neck-double-incr': .5, 'eyebrows/eyebrows-trans-up': .3, **both('eye-bag-incr', .3), **low('mouth-1', -.4), **low('cheek-2', .35)}),
 # A block among blocks: flat broad nose, jaw like masonry, small eyes under a ledge.
 'simias': dict(sex='male', age=46, weight=.78, muscle=.9, skin={MM: .85, OM: .15}, brow='eyebrow012', eyes=0x2f1c0c, size=1.02, shape={'head/head-square': .8, 'nose/nose-width2-incr': .6, 'nose/nose-width3-incr': .65, 'nose/nose-width1-incr': .5, 'nose/nose-compression-compress': .3, 'forehead/forehead-scale-vert-decr': .35, 'eyebrows/eyebrows-trans-down': .45, 'eyebrows/eyebrows-trans-forward': .55, **both('eye-scale-decr', .25), 'mouth/mouth-scale-horiz-incr': .45, 'chin/chin-width-incr': .7, 'neck/neck-double-incr': .3, **ears('ear-scale-decr', .3), **low('nose-1', -.7), **low('jaw-2', .4)}),
 # Thirty, lean, clear-eyed, about to grin; cheekbones white with marble dust.
 'kerdon': dict(sex='male', age=30, weight=.18, muscle=.78, skin={YM: .5, YM2: .3, MM: .2}, brow='eyebrow001', eyes=0x5b4520, size=.985, shape={'head/head-triangular': .3, 'head/head-oval': .25, **cheek('cheek-volume-decr', .5), **cheek('cheek-bones-incr', .45), 'nose/nose-scale-depth-incr': .3, 'nose/nose-hump-incr': .2, 'nose/nose-point-width-decr': .25, 'mouth/mouth-lowerlip-volume-incr': .3, 'mouth/mouth-scale-horiz-incr': .4, 'mouth/mouth-dimples-in': .3, 'chin/chin-prominent-incr': .3, 'chin/chin-cleft-incr': .4, **ears('ear-wing-incr', .3), **low('mouth-1', .4), **low('brown-2', .4), **low('nose-3', -.3)}),
 # Lykos, twenty: rowed since he was sixteen, half drowned a month ago. Sunburnt, a straight nose with a dent in it,
 # full lower lip, a beard that has only begun.
 'lykos': dict(sex='male', age=21, weight=.30, muscle=.80, skin={YM: .7, YM2: .3}, brow='eyebrow012', eyes=0x4a3216, size=.99, shape={'head/head-oval': .45, 'head/head-square': .15, **cheek('cheek-bones-incr', .35), **cheek('cheek-volume-decr', .30), 'nose/nose-greek-incr': .45, 'nose/nose-hump-incr': .15, 'nose/nose-width3-decr': .1, 'mouth/mouth-lowerlip-volume-incr': .45, 'mouth/mouth-upperlip-volume-incr': .15, 'chin/chin-prominent-incr': .3, 'chin/chin-width-incr': .15, **both('eye-scale-incr', .15), **low('nose-1', .45), **low('brown-1', .35), **low('mouth-1', .2)}),
}
# KEEP=1: only shapes have changed, the finished skin pictures serve again.
import os; KEEP = os.environ.get('KEEP') == '1'
if __name__ == "__main__":
    import sys
    build({k: KIN[k] for k in sys.argv[1:]} if sys.argv[1:] else None)
