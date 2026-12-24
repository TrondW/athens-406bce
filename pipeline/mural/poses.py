"""Pose library. Directions in the picture: (a, d) = degrees counter-clockwise from
the right, degrees towards the viewer. Trunk and head: (yaw, pitch, roll).
Names ending in _l look left with the shield arm towards us, as a man who carries
his shield on the left must; the others look right and may be turned over whole
when nothing in their hands forbids it.
"""


def turned(p):
    """The same pose seen in a mirror, left limbs for right."""
    o = {}
    for k, v in p.items():
        q = k[:-1] + {'L': 'R', 'R': 'L'}[k[-1]] if k[-1] in 'LR' else k
        if k in ('pelvis', 'chest', 'head'): v = (-v[0], v[1], -v[2])
        elif isinstance(v, tuple): v = (180 - v[0], *v[1:])
        o[q] = v
    return o


P = {
    # ---- battle, to the right
    'strike': dict(pelvis=(62, 8, 0), chest=(38, 15, 0), head=(90, 4, 0), uaR=(158, 18), faR=(72, 22), gripR=(174, 0), over=1, uaL=(-28, 5), faL=(35, 10), thL=(-25, 15), caL=(-96, 0), thR=(-116, -5), caR=(-140, -8), ftL=(-5, 0), ftR=(-34, 5)),
    'thrust': dict(pelvis=(66, 14, 0), chest=(48, 22, 0), head=(92, -4, 0), uaR=(-160, 25), faR=(-25, 30), gripR=(6, 4), uaL=(-10, 0), faL=(30, 5), thL=(-20, 12), caL=(-100, 0), thR=(-128, -5), caR=(-148, -8), ftL=(-5, 0), ftR=(-42, 5)),
    'slash': dict(pelvis=(70, 4, 0), chest=(20, 6, -4), head=(88, 6, 0), uaR=(128, 12), faR=(62, 0), gripR=(150, 10), uaL=(-20, 10), faL=(25, 10), thL=(-32, 12), caL=(-98, 0), thR=(-112, 0), caR=(-128, -8), ftL=(-4, 0), ftR=(-24, 5)),
    'march': dict(pelvis=(78, 3, 0), chest=(66, 4, 0), head=(90, 0, 0), uaR=(-112, 15), faR=(-40, 30), gripR=(80, 6), uaL=(-70, 0), faL=(10, 10), thL=(-66, 6), caL=(-88, 0), thR=(-104, 0), caR=(-122, -4), ftL=(6, 0), ftR=(-30, 5)),
    'charge': dict(pelvis=(76, 16, 0), chest=(56, 22, 0), head=(90, -8, 0), uaR=(-168, 18), faR=(-40, 24), gripR=(8, 5), uaL=(-20, 0), faL=(38, 0), thL=(-8, 12), caL=(-84, 0), thR=(-128, -5), caR=(-172, -4), ftL=(4, 0), ftR=(-96, 5)),
    'bowman': dict(pelvis=(60, -2, 0), chest=(20, -3, 0), head=(90, 0, 0), uaL=(3, 6), faL=(2, 4), gripL=(92, 0), uaR=(176, 14), faR=(6, 26), fingersR='pinch', thL=(-70, 14), caL=(-92, 0), thR=(-104, 0), caR=(-110, -6), ftL=(-4, 10), ftR=(-30, 40)),
    'bow-kneel': dict(pelvis=(66, 2, 0), chest=(24, 2, 0), head=(90, 0, 0), uaL=(8, 6), faL=(6, 4), gripL=(96, 0), uaR=(174, 14), faR=(10, 26), fingersR='pinch', thL=(-14, 14), caL=(-96, 0), thR=(-98, 0), caR=(176, -6), ftL=(-2, 0), ftR=(-110, 0)),
    'kneel': dict(pelvis=(64, 6, 0), chest=(40, 14, 4), head=(96, -14, 0), uaR=(-140, 20), faR=(-60, 24), gripR=(24, 6), uaL=(20, 0), faL=(50, 5), thL=(-8, 14), caL=(-96, 0), thR=(-112, 0), caR=(178, -6), ftL=(0, 0), ftR=(-120, 0)),
    'club': dict(pelvis=(64, 6, 0), chest=(24, 10, -6), head=(86, 8, 0), uaR=(120, 8), faR=(48, -8), gripR=(140, 0), uaL=(-12, 14), faL=(4, 10), fingersL='spread', palmL=(-60, 40), thL=(-30, 14), caL=(-100, 0), thR=(-114, 0), caR=(-136, -8), ftL=(-5, 0), ftR=(-30, 5)),
    # ---- battle, to the left: the shield comes in front of the body
    'strike_l': dict(pelvis=(-56, 8, 0), chest=(-34, 14, 0), head=(-90, 4, 0), uaR=(118, -6), faR=(66, 6), gripR=(6, -2), over=1, uaL=(-128, 34), faL=(130, 30), thL=(-154, 12), caL=(-86, 0), thR=(-60, -4), caR=(-38, -8), ftL=(186, 0), ftR=(-150, 5)),
    'thrust_l': dict(pelvis=(-62, 14, 0), chest=(-50, 20, 0), head=(-92, -4, 0), uaR=(-36, -4), faR=(-148, 12), gripR=(176, 5), uaL=(-150, 34), faL=(140, 30), thL=(-158, 12), caL=(-82, 0), thR=(-52, -4), caR=(-32, -8), ftL=(186, 0), ftR=(-138, 5)),
    'slash_l': dict(pelvis=(-60, 4, 0), chest=(-24, 6, 4), head=(-88, 6, 0), uaR=(72, 4), faR=(116, 12), gripR=(38, 6), uaL=(-140, 32), faL=(140, 30), thL=(-148, 12), caL=(-84, 0), thR=(-66, 0), caR=(-50, -8), ftL=(184, 0), ftR=(-156, 5)),
    'march_l': dict(pelvis=(-74, 3, 0), chest=(-62, 4, 0), head=(-90, 0, 0), uaR=(-84, -8), faR=(-160, 0), gripR=(96, 6), uaL=(-102, 26), faL=(178, 26), thL=(-114, 6), caL=(-92, 0), thR=(-78, 0), caR=(-58, -4), ftL=(174, 0), ftR=(-150, 5)),
    'charge_l': dict(pelvis=(-72, 16, 0), chest=(-54, 22, 0), head=(-90, -8, 0), uaR=(-20, -4), faR=(-150, 8), gripR=(174, 5), uaL=(-140, 30), faL=(140, 26), thL=(-172, 12), caL=(-98, 0), thR=(-52, -5), caR=(-8, -4), ftL=(176, 0), ftR=(-84, 5)),
    'bowman_l': dict(pelvis=(-120, -2, 0), chest=(-160, -3, 0), head=(-90, 0, 0), uaL=(177, -6), faL=(178, -4), gripL=(88, 0), uaR=(4, -10), faR=(174, 10), fingersR='pinch', thL=(-110, 4), caL=(-88, 0), thR=(-76, 6), caR=(-70, -6), ftL=(184, 0), ftR=(-150, 30)),
    'bow-kneel_l': dict(pelvis=(-66, 2, 0), chest=(-10, 2, 0), head=(-90, 0, 0), uaL=(176, 24), faL=(176, 10), gripL=(84, 0), uaR=(160, 0), faR=(8, 26), fingersR='pinch', thL=(-164, 14), caL=(-84, 0), thR=(-82, 0), caR=(4, -6), ftL=(182, 0), ftR=(-70, 0)),
    # ---- the beaten
    'flee': dict(pelvis=(84, 18, 0), chest=(56, 14, 0), head=(-60, 4, 0), uaR=(172, 14), faR=(120, 24), fingersR='spread', uaL=(16, 10), faL=(58, 18), fingersL='spread', thL=(-10, 10), caL=(-80, 0), thR=(-132, -5), caR=(-176, -4), ftL=(8, 0), ftR=(-98, 5)),
    'fall-back': dict(pelvis=(50, -24, 8), chest=(30, -26, 10), head=(80, -12, 0), uaR=(-140, 6), faR=(-104, 10), fingersR='spread', uaL=(26, 20), faL=(72, 18), fingersL='spread', thL=(-12, 20), caL=(-88, 6), thR=(-36, 34), caR=(-128, 0), ftL=(16, 10), ftR=(-10, 24)),
    'sink': dict(pelvis=(70, 4, 0), chest=(46, 20, 12), head=(74, 34, 14), uaR=(-126, 14), faR=(-84, 22), fingersR='easy', uaL=(-84, 10), faL=(-110, 20), thL=(-20, 20), caL=(-112, 0), thR=(-104, 6), caR=(180, -4), ftL=(-6, 6), ftR=(-120, 0)),
    'plead': dict(pelvis=(70, 0, 0), chest=(54, -6, 0), head=(84, -20, 0), uaR=(-24, 18), faR=(22, 16), palmR=(20, 40), fingersR='flat', uaL=(4, 4), faL=(34, 6), palmL=(30, 30), fingersL='flat', thL=(-96, 6), caL=(178, 0), thR=(-98, 0), caR=(176, -8), ftL=(-124, 0), ftR=(-122, 0)),
    'lie-dead': dict(pelvis=(86, -86, 0), chest=(78, -80, 4), head=(74, -62, 12), uaR=(196, 16), faR=(186, 10), fingersR='easy', uaL=(-66, 12), faL=(-24, 14), fingersL='easy', thL=(4, 6), caL=(-6, 0), thR=(30, 14), caR=(-44, 4), ftL=(58, 10), ftR=(-6, 12)),
    'lie-prone': dict(pelvis=(86, 86, 0), chest=(80, 82, 0), head=(84, 58, 8), uaR=(22, 16), faR=(48, 14), fingersR='easy', uaL=(-26, 2), faL=(8, 12), fingersL='easy', thL=(181, 6), caL=(178, 0), thR=(188, 10), caR=(168, 4), ftL=(200, 0), ftR=(194, 0)),
    'lie-elbow': dict(pelvis=(62, -58, 0), chest=(40, -40, 0), head=(84, -10, 0), uaR=(-100, 4), faR=(176, 16), fingersR='easy', uaL=(-10, 24), faL=(48, 14), fingersL='spread', thL=(28, 16), caL=(-64, 4), thR=(-2, 20), caR=(-10, 6), ftL=(-2, 6), ftR=(54, 20)),
    # ---- standing, talking, serving
    'stand': dict(pelvis=(38, 0, 3), chest=(28, -2, -4), head=(80, 6, 0), uaR=(-100, 8), faR=(-86, 18), uaL=(-74, 14), faL=(-60, 22), thL=(-88, 4), caL=(-91, -3), thR=(-82, 22), caR=(-100, -14), ftL=(-32, 58), ftR=(-16, 34)),
    'stand-front': dict(pelvis=(8, 0, 4), chest=(-4, -2, -5), head=(-36, 6, 2), uaR=(-104, 6), faR=(-90, 16), uaL=(-74, 8), faL=(-88, 18), thL=(-86, 3), caL=(-90, -3), thR=(-98, 18), caR=(-96, -16), ftL=(-66, 62), ftR=(-112, 52)),
    'staff': dict(pelvis=(48, 0, 3), chest=(36, 4, -5), head=(84, 8, 0), uaR=(-60, 26), faR=(24, 20), gripR=(88, 4), uaL=(-98, -6), faL=(-150, -16), fingersL='easy', thL=(-88, 4), caL=(-91, -3), thR=(-80, 20), caR=(-102, -12), ftL=(-24, 44), ftR=(-10, 26)),
    'lean': dict(pelvis=(64, 8, 5), chest=(54, 20, -4), head=(84, 6, 0), uaL=(-64, 6), faL=(8, 8), fingersL='easy', uaR=(-66, 30), faR=(-6, 22), fingersR='easy', thL=(-96, 4), caL=(-98, -2), thR=(-74, 14), caR=(-116, -10), ftL=(-14, 24), ftR=(-34, 16)),
    'speak': dict(pelvis=(50, 0, 2), chest=(38, 0, -3), head=(86, 2, 0), uaR=(-40, 34), faR=(26, 24), palmR=(96, 40), fingersR='easy', uaL=(-92, 0), faL=(-30, 14), fingersL='easy', thL=(-86, 4), caL=(-91, -3), thR=(-82, 18), caR=(-102, -12), ftL=(-22, 44), ftR=(-10, 26)),
    'point': dict(pelvis=(54, 0, 2), chest=(40, 0, -3), head=(88, -2, 0), uaR=(-8, 26), faR=(6, 12), palmR=(-90, 0), fingersR='point', uaL=(-96, 0), faL=(-140, 0), fingersL='easy', thL=(-80, 6), caL=(-90, -3), thR=(-94, 12), caR=(-108, -10), ftL=(-8, 24), ftR=(-20, 26)),
    'offer': dict(pelvis=(66, 0, 2), chest=(54, 4, 0), head=(88, 12, 0), uaR=(-54, 24), faR=(4, 18), palmR=(88, 10), fingersR='cup', uaL=(-76, 4), faL=(8, 6), palmL=(88, 10), fingersL='cup', thL=(-86, 4), caL=(-91, -3), thR=(-92, 8), caR=(-104, -8), ftL=(-10, 24), ftR=(-16, 20)),
    'pour': dict(pelvis=(64, 0, 2), chest=(50, 4, 0), head=(88, 14, 0), uaR=(-34, 24), faR=(-2, 18), gripR=(110, 0), uaL=(-84, 4), faL=(-8, 8), palmL=(88, 10), fingersL='cup', thL=(-88, 4), caL=(-91, -3), thR=(-84, 14), caR=(-102, -10), ftL=(-10, 24), ftR=(-10, 22)),
    'wreathe': dict(pelvis=(66, 0, 2), chest=(52, -2, 0), head=(88, -6, 0), uaR=(20, 20), faR=(48, 14), fingersR='pinch', uaL=(10, 2), faL=(44, 4), fingersL='pinch', thL=(-84, 4), caL=(-91, -3), thR=(-94, 8), caR=(-110, -8), ftL=(-8, 20), ftR=(-34, 16)),
    'grieve': dict(pelvis=(58, 2, 2), chest=(48, 10, 0), head=(78, 30, 6), uaR=(-70, 24), faR=(72, 34), palmR=(120, -30), fingersR='easy', uaL=(-88, 0), faL=(2, 14), fingersL='easy', thL=(-88, 4), caL=(-91, -3), thR=(-86, 12), caR=(-100, -10), ftL=(-14, 30), ftR=(-14, 28)),
    'veil': dict(pelvis=(44, 0, 3), chest=(32, 0, -4), head=(82, 12, 0), uaR=(-98, 6), faR=(-66, 20), uaL=(-36, 6), faL=(70, 8), fingersL='pinch', thL=(-88, 4), caL=(-91, -3), thR=(-84, 18), caR=(-100, -12), ftL=(-24, 48), ftR=(-14, 30)),
    'jar-head': dict(pelvis=(72, 0, 0), chest=(60, -2, 0), head=(88, 0, 0), uaR=(-96, 8), faR=(-70, 16), uaL=(66, 2), faL=(112, 2), fingersL='easy', thL=(-80, 5), caL=(-90, 0), thR=(-98, 0), caR=(-110, -4), ftL=(-2, 8), ftR=(-28, 8)),
    'walk': dict(pelvis=(76, 3, 0), chest=(64, 3, 0), head=(88, 4, 0), uaR=(-108, 12), faR=(-66, 22), uaL=(-72, 2), faL=(-20, 10), thL=(-70, 5), caL=(-86, 0), thR=(-102, 0), caR=(-122, -4), ftL=(6, 6), ftR=(-34, 8)),
    'look-back': dict(pelvis=(72, 0, 0), chest=(48, 0, 0), head=(-64, 8, 0), uaR=(-130, 14), faR=(-168, 18), fingersR='spread', uaL=(-66, 2), faL=(-10, 10), thL=(-72, 5), caL=(-88, 0), thR=(-100, 0), caR=(-118, -4), ftL=(4, 6), ftR=(-32, 8)),
    # ---- gods, revellers, dancers
    'maenad': dict(pelvis=(58, 4, 4), chest=(26, -14, -8), head=(60, -42, -6), uaR=(152, 14), faR=(106, 20), gripR=(140, 6), uaL=(-6, 12), faL=(-28, 16), fingersL='spread', thL=(-52, 12), caL=(-98, 0), thR=(-110, 0), caR=(-142, -4), ftL=(-24, 6), ftR=(-70, 6)),
    'dance': dict(pelvis=(66, 6, 0), chest=(34, 0, 6), head=(-52, 14, 0), uaR=(178, 18), faR=(146, 22), fingersR='flat', uaL=(24, 10), faL=(-20, 16), fingersL='flat', thL=(-40, 14), caL=(-112, 4), thR=(-98, 0), caR=(-108, -4), ftL=(-50, 6), ftR=(-36, 14)),
    'revel': dict(pelvis=(70, -6, 0), chest=(44, -14, 4), head=(86, -20, 0), uaR=(-150, 16), faR=(-96, 24), fingersR='easy', uaL=(20, 8), faL=(54, 10), gripL=(94, 6), thL=(-50, 10), caL=(-112, 0), thR=(-92, 0), caR=(-108, -4), ftL=(-30, 6), ftR=(-10, 14)),
    'pipes': dict(pelvis=(70, 0, 0), chest=(58, 0, 0), head=(88, 2, 0), uaR=(-64, 28), faR=(20, 20), gripR=(40, 0), fingersR='easy', uaL=(-56, 6), faL=(24, 4), gripL=(40, 0), fingersL='easy', thL=(-80, 5), caL=(-90, 0), thR=(-96, 0), caR=(-108, -4), ftL=(-4, 10), ftR=(-26, 14)),
    'lyre': dict(pelvis=(44, 0, 3), chest=(30, -2, -4), head=(76, 10, 0), uaL=(-72, 4), faL=(56, 10), gripL=(110, -10), fingersL='spread', uaR=(-72, 28), faR=(16, 38), fingersR='easy', thL=(-88, 4), caL=(-91, -3), thR=(-82, 20), caR=(-100, -12), ftL=(-26, 48), ftR=(-14, 30)),
    'run-arms': dict(pelvis=(74, 8, 0), chest=(46, 4, 0), head=(-66, -4, 0), uaR=(166, 16), faR=(132, 22), fingersR='spread', uaL=(18, 8), faL=(46, 14), fingersL='spread', thL=(-34, 10), caL=(-94, 0), thR=(-116, 0), caR=(-150, -4), ftL=(-12, 6), ftR=(-74, 6)),
    'fly': dict(pelvis=(76, 26, 0), chest=(62, 18, 0), head=(88, -4, 0), uaR=(-6, 24), faR=(8, 18), fingersR='easy', uaL=(-4, 2), faL=(14, 6), fingersL='easy', thL=(-128, 6), caL=(-150, 0), thR=(-140, 0), caR=(-168, -4), ftL=(-150, 6), ftR=(-168, 6)),
    # ---- sitting and lying at table: the seat is drawn separately
    'sit': dict(pelvis=(78, 0, 0), chest=(62, 6, 0), head=(88, 6, 0), uaR=(-82, 18), faR=(-14, 26), fingersR='easy', uaL=(-70, 2), faL=(-6, 6), fingersL='easy', thL=(-4, 6), caL=(-92, 0), thR=(-8, 12), caR=(-112, -2), ftL=(-2, 6), ftR=(-28, 8), seat=1),
    'sit-staff': dict(pelvis=(70, -4, 0), chest=(48, 0, 0), head=(84, 6, 0), uaR=(-88, 16), faR=(-20, 26), fingersR='easy', uaL=(10, 10), faL=(64, 10), gripL=(88, 4), thL=(-4, 8), caL=(-88, 0), thR=(-8, 22), caR=(-104, -2), ftL=(-2, 8), ftR=(-16, 14), seat=1),
    'sit-back': dict(pelvis=(74, 2, 0), chest=(52, 2, 0), head=(-62, 10, 0), uaR=(-120, 14), faR=(-150, 16), fingersR='easy', uaL=(-74, 2), faL=(-10, 8), fingersL='easy', thL=(-4, 6), caL=(-90, 0), thR=(-8, 14), caR=(-108, -2), ftL=(-2, 6), ftR=(-20, 10), seat=1),
    'sit-grieve': dict(pelvis=(78, 6, 0), chest=(66, 24, 0), head=(84, 40, 4), uaR=(-44, 18), faR=(104, 26), palmR=(150, -20), fingersR='easy', uaL=(-52, 2), faL=(-20, 8), fingersL='easy', thL=(-4, 6), caL=(-94, 0), thR=(-6, 12), caR=(-104, -2), ftL=(-4, 6), ftR=(-18, 10), seat=1),
    'sit-lyre': dict(pelvis=(70, 0, 0), chest=(50, 6, 0), head=(80, 14, 0), uaL=(-70, 2), faL=(58, 6), gripL=(112, -8), fingersL='spread', uaR=(-74, 26), faR=(10, 34), fingersR='easy', thL=(-2, 6), caL=(-90, 0), thR=(-8, 14), caR=(-106, -2), ftL=(-2, 6), ftR=(-20, 10), seat=1),
    'recline': dict(pelvis=(52, -64, 0), chest=(30, -30, 0), head=(84, 4, 0), uaL=(-104, 4), faL=(8, 24), fingersL='cup', palmL=(90, 0), uaR=(-30, 34), faR=(-14, 18), fingersR='easy', thL=(2, 8), caL=(-6, 2), thR=(34, 18), caR=(-50, 6), ftL=(4, 30), ftR=(-16, 10), seat=2),
    'recline-cup': dict(pelvis=(52, -64, 0), chest=(28, -30, 0), head=(82, 0, 0), uaL=(-104, 4), faL=(8, 24), fingersL='easy', uaR=(6, 30), faR=(64, 22), gripR=(94, 4), thL=(2, 8), caL=(-6, 2), thR=(34, 18), caR=(-50, 6), ftL=(4, 30), ftR=(-16, 10), seat=2),
    'recline-back': dict(pelvis=(52, -64, 0), chest=(24, -34, 0), head=(-58, 0, 0), uaL=(-104, 4), faL=(8, 24), fingersL='easy', uaR=(150, 26), faR=(110, 24), fingersR='easy', thL=(2, 8), caL=(-6, 2), thR=(34, 18), caR=(-50, 6), ftL=(4, 30), ftR=(-16, 10), seat=2),
    'recline-sing': dict(pelvis=(52, -64, 0), chest=(28, -36, 0), head=(80, -40, 0), uaL=(-104, 4), faL=(8, 24), fingersL='easy', uaR=(138, 26), faR=(24, 18), palmR=(-90, 0), fingersR='easy', thL=(2, 8), caL=(-6, 2), thR=(34, 18), caR=(-50, 6), ftL=(4, 30), ftR=(-16, 10), seat=2),
    'sleep': dict(pelvis=(50, -66, 0), chest=(30, -46, 4), head=(50, -10, 24), uaL=(-98, 6), faL=(20, 20), fingersL='easy', uaR=(118, 20), faR=(-30, 14), fingersR='easy', thL=(2, 8), caL=(-8, 2), thR=(22, 18), caR=(-36, 6), ftL=(2, 30), ftR=(-12, 10), seat=2),
    # ---- riding, driving, working
    'ride': dict(pelvis=(80, -2, 0), chest=(66, 2, 0), head=(88, 4, 0), uaR=(-104, 14), faR=(-6, 22), gripR=(80, 0), uaL=(-66, 0), faL=(-2, 6), gripL=(80, 0), thL=(-36, -20), caL=(-104, -6), thR=(-36, 24), caR=(-104, 6), ftL=(-26, 0), ftR=(-26, 6)),
    'ride-spear': dict(pelvis=(80, 2, 0), chest=(44, 8, 0), head=(90, 10, 0), uaR=(154, 16), faR=(76, 20), gripR=(156, 0), over=1, uaL=(-60, 0), faL=(0, 6), gripL=(80, 0), thL=(-36, -20), caL=(-108, -6), thR=(-36, 24), caR=(-108, 6), ftL=(-26, 0), ftR=(-26, 6)),
    'drive': dict(pelvis=(78, 10, 0), chest=(64, 16, 0), head=(90, 0, 0), uaR=(-34, 20), faR=(2, 16), gripR=(80, 0), uaL=(-30, 0), faL=(6, 2), gripL=(80, 0), thL=(-74, 6), caL=(-98, 0), thR=(-82, 4), caR=(-108, -4), ftL=(-4, 8), ftR=(-6, 8)),
    'plough': dict(pelvis=(70, 12, 0), chest=(30, 18, -6), head=(88, 10, 0), uaR=(140, 6), faR=(58, 6), gripR=(118, 0), uaL=(72, 14), faL=(110, 10), gripL=(118, 0), thL=(-28, 14), caL=(-98, 0), thR=(-118, 0), caR=(-140, -8), ftL=(-4, 0), ftR=(-36, 5)),
    'wrestle': dict(pelvis=(76, 24, 0), chest=(60, 40, 0), head=(88, 4, 0), uaR=(-8, 26), faR=(10, 18), fingersR='grip', uaL=(-2, 0), faL=(16, 4), fingersL='grip', thL=(-40, 10), caL=(-108, 0), thR=(-112, 0), caR=(-134, -4), ftL=(-6, 6), ftR=(-34, 8)),
    'box': dict(pelvis=(64, 4, 0), chest=(44, 6, 0), head=(88, 4, 0), uaR=(-150, 20), faR=(40, 26), fingersR='fist', uaL=(6, 8), faL=(16, 6), fingersL='fist', thL=(-46, 12), caL=(-100, 0), thR=(-108, 0), caR=(-126, -4), ftL=(-6, 6), ftR=(-30, 8)),
    'climb': dict(pelvis=(80, 8, 0), chest=(62, 4, 0), head=(88, -22, 0), uaR=(52, 20), faR=(78, 16), fingersR='grip', uaL=(44, 4), faL=(72, 4), fingersL='grip', thL=(4, 10), caL=(-98, 0), thR=(-104, 0), caR=(-122, -4), ftL=(-4, 6), ftR=(-60, 8)),
    'discus': dict(pelvis=(76, 30, 0), chest=(4, 34, 20), head=(20, 30, 10), uaR=(156, 10), faR=(136, 0), fingersR='flat', palmR=(-120, 0), uaL=(-70, 20), faL=(-100, 10), fingersL='easy', thL=(-104, 0), caL=(-150, -4), thR=(-56, 14), caR=(-112, 0), ftL=(-64, 5), ftR=(-6, 8)),
    'jump': dict(pelvis=(80, 22, 0), chest=(72, 20, 0), head=(88, -6, 0), uaR=(-6, 16), faR=(2, 14), gripR=(80, 0), uaL=(0, 0), faL=(6, 2), gripL=(80, 0), thL=(-18, 6), caL=(-50, 0), thR=(-24, 10), caR=(-60, 0), ftL=(20, 6), ftR=(14, 6)),
    'scrape': dict(pelvis=(46, 2, 4), chest=(34, 8, -4), head=(70, 24, 0), uaL=(-40, 14), faL=(-24, 14), fingersL='easy', uaR=(-80, 34), faR=(-20, 34), gripR=(40, 20), thL=(-88, 4), caL=(-91, -3), thR=(-80, 22), caR=(-102, -14), ftL=(-24, 48), ftR=(-12, 30)),
}
