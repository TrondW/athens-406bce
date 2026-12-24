"""Stances for the painters' models. Directions are [azimuth, elevation(, roll)]: 0 forward, 90 to the
figure's own left, 180 back; elevation 90 up. Poses follow the common stock of the fifth century: the
striding thunderer, the lunge behind the shield, the giant sinking on one knee, the archer, the runner
who looks back. In profile to the right (yaw 90) the figure's left side is the far one."""
short = {'hem': .60, 'flare': .085, 'amp': .018, 'pleats': 31}
long = {'dress': 'peplos'}
poses = {
    # Left leg bent forward, right leg stretched back, spear arm drawn back over the shoulder.
    'lunge': {'cut': short, 'pelvis': -38, 'spine': (13, 0, -12), 'head': (44, 4, 0), 'run': 1.6, 'hold': 14,
              'L Thigh': (6, -28), 'L Calf': (4, -96), 'L Foot': (0, -14), 'R Thigh': (196, -58), 'R Calf': (186, -40), 'R Foot': (-14, -42),
              'L UpperArm': (12, -8), 'L Forearm': (-6, 6), 'L curl': 62, 'R UpperArm': (196, 26), 'R Forearm': (20, 52), 'R Hand': (0, 30), 'R curl': 66,
              'wind': (180, 5, 60)},
    # Zeus: chest to the painter, far arm out before him, the bolt swung up behind the head.
    'thunder': {'cut': short, 'pelvis': -62, 'spine': (4, 6, -16), 'head': (72, 2, 0), 'run': 1.3, 'hold': 16,
                'L Thigh': (4, -42), 'L Calf': (0, -84), 'L Foot': (0, -10), 'R Thigh': (190, -64), 'R Calf': (184, -46), 'R Foot': (-40, -30),
                'L UpperArm': (6, 4), 'L Forearm': (2, 2), 'L curl': 20, 'R UpperArm': (184, 38), 'R Forearm': (150, 84), 'R Hand': (20, 60), 'R curl': 66,
                'wind': (180, 5, 50)},
    # Athena: long robe, long stride, spear levelled at the hip, the aegis arm thrown forward.
    'goddess': {**long, 'pelvis': -30, 'spine': (12, 0, -16), 'head': (40, 8, 0), 'run': 1.9, 'hold': 18,
                'L Thigh': (4, -46), 'L Calf': (2, -92), 'L Foot': (0, -8), 'R Thigh': (190, -62), 'R Calf': (184, -44), 'R Foot': (-10, -38),
                'L UpperArm': (8, 2), 'L Forearm': (0, 10), 'L curl': 30, 'R UpperArm': (186, 10), 'R Forearm': (10, 34), 'R Hand': (0, 10), 'R curl': 66,
                'wind': (180, 6, 90)},
    # Artemis, Demeter: both hands to a torch pushed forward and down.
    'torches': {**long, 'pelvis': -20, 'spine': (18, 0, -10), 'head': (26, 14, 0), 'run': 1.6, 'hold': 18,
                'L Thigh': (4, -44), 'L Calf': (0, -96), 'L Foot': (0, -6), 'R Thigh': (186, -66), 'R Calf': (182, -48), 'R Foot': (-8, -40),
                'L UpperArm': (6, -30), 'L Forearm': (-8, -6), 'L curl': 64, 'R UpperArm': (192, -40), 'R Forearm': (24, -24), 'R curl': 66,
                'wind': (180, 5, 80)},
    # The archer, bow arm straight, string hand at the ear.
    'archer': {'cut': short, 'pelvis': -70, 'spine': (0, 0, -14), 'head': (82, 0, 0), 'hold': 20,
               'L Thigh': (14, -58), 'L Calf': (8, -88), 'L Foot': (4, -10), 'R Thigh': (190, -70), 'R Calf': (186, -62), 'R Foot': (-60, -16),
               'L UpperArm': (4, 2), 'L Forearm': (2, 2), 'L Hand': (0, 0), 'L curl': 62, 'R UpperArm': (186, 6), 'R Forearm': (12, 12), 'R curl': 58,
               'wind': (180, 5, 40)},
    # A giant sinks: far knee up, near knee down, trunk thrown back, sword arm slack behind, the other up in defence.
    'sinking': {'cut': short, 'pelvis': -34, 'tilt': -18, 'spine': (-22, 8, -18), 'head': (30, -16, 8), 'hold': 24,
                'L Thigh': (10, -4), 'L Calf': (6, -88), 'L Foot': (4, -10), 'R Thigh': (8, -66), 'R Calf': (186, -8), 'R Foot': (180, -50),
                'L UpperArm': (10, 34), 'L Forearm': (150, 72), 'L curl': 50, 'R UpperArm': (196, -46), 'R Forearm': (206, -62), 'R curl': 60},
    # Fallen: sits, one hand propped on the ground behind him, the other raised to beg or ward off.
    'fallen': {'cut': short, 'pelvis': -40, 'tilt': -34, 'spine': (4, 10, -20), 'head': (34, -20, 10), 'hold': 24,
               'L Thigh': (14, 34), 'L Calf': (6, -58), 'L Foot': (4, -20), 'R Thigh': (-8, 2), 'R Calf': (-4, -12), 'R Foot': (0, 40),
               'L UpperArm': (16, 24), 'L Forearm': (8, 56), 'L curl': 14, 'R UpperArm': (190, -58), 'R Forearm': (196, -74), 'R Hand': (150, -20), 'R curl': 10},
    # A giant heaves a rock over his head with both arms.
    'rock': {'cut': short, 'pelvis': -28, 'spine': (-14, 0, -10), 'head': (30, 2, 0), 'hold': 18,
             'L Thigh': (8, -30), 'L Calf': (4, -98), 'L Foot': (0, -10), 'R Thigh': (190, -66), 'R Calf': (184, -52), 'R Foot': (-14, -34),
             'L UpperArm': (30, 60), 'L Forearm': (170, 70), 'L curl': 24, 'R UpperArm': (210, 58), 'R Forearm': (10, 74), 'R curl': 24},
    # Runs away and looks back over the shoulder, shield arm behind.
    'flight': {'cut': short, 'pelvis': -16, 'spine': (22, 0, 34), 'head': (96, 0, 0), 'run': 1.8, 'hold': 14,
               'L Thigh': (4, -24), 'L Calf': (4, -104), 'L Foot': (0, -14), 'R Thigh': (186, -58), 'R Calf': (182, -14), 'R Foot': (180, -40),
               'L UpperArm': (160, 4), 'L Forearm': (178, 24), 'L curl': 56, 'R UpperArm': (12, -28), 'R Forearm': (6, 18), 'R curl': 62,
               'wind': (180, 5, 60)},
    # Stands in a chariot, leaning on the reins.
    'driver': {**long, 'pelvis': -8, 'spine': (24, 0, -4), 'head': (8, -8, 0), 'run': 1.6, 'hold': 18,
               'L Thigh': (4, -66), 'L Calf': (182, -78), 'L Foot': (0, -6), 'R Thigh': (4, -82), 'R Calf': (182, -84), 'R Foot': (0, -4),
               'L UpperArm': (6, -26), 'L Forearm': (0, 6), 'L curl': 62, 'R UpperArm': (6, -34), 'R Forearm': (0, -2), 'R curl': 62,
               'wind': (180, 4, 80)},
}
