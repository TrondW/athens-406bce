"""Which pictures share a sheet, and how finely each is painted.

  python3.11 pipeline/mural/sheets.py              paint and pack everything
  python3.11 pipeline/mural/sheets.py stoa gate    only these groups
  python3.11 pipeline/mural/sheets.py marathon     one great board
  python3.11 pipeline/mural/sheets.py small        only the sheet that holds all of them small

Painted figures are kept in the cache, so a second run takes a minute or two.
"""
import os, sys, time
import board, halls, stoa
from pack import keep_small, note, shelf, small, strips

PX = dict(stoa=700, halls=600)


def finished(b, **age):
    """The picture; with LOOK set, a copy as png in that folder for judging."""
    t = time.time(); b.compose(**age); look = os.environ.get('LOOK')
    if look: b.save(f'{look}/{b.name}.png')
    keep_small(b.name, b.im, (b.w, b.h))
    print(f'{b.name} {b.im.shape[1]} x {b.im.shape[0]} in {time.time() - t:.0f} s', flush=True); return b.im


def great(boards):
    """Boards large enough for sheets of their own."""
    board.paint_all(boards)
    for b in boards: s, p = strips(b.name, finished(b), (b.w, b.h)); note(s, p)


def shared(name, boards, width=2048):
    board.paint_all(boards); s, p = shelf(name, {b.name: (finished(b), (b.w, b.h)) for b in boards}, width); note(s, p)


H = lambda *n: [halls.ALL[k](PX['halls']) for k in n]
GROUPS = dict(
    stoa=lambda: great([f(PX['stoa']) for f in stoa.ALL.values()]),
    theseion=lambda: great(H('centaurs', 'theseus-amazons', 'ring')),
    dioskouroi=lambda: great(H('leukippos', 'argonauts')),
    gate=lambda: (shared('gate-hall-1', H('diomedes', 'philoktetes', 'orestes', 'pylades', 'polyxena', 'perseus'), 2432), shared('gate-hall-2', H('skyros', 'nausikaa', 'alkibiades', 'boy-jars', 'wrestler', 'mousaios'), 2944)),
    dionysos=lambda: shared('dionysos', H('hephaistos-return', 'pentheus', 'lykourgos', 'ariadne', 'queen-wedding'), 2560))

if __name__ == '__main__':
    for g in sys.argv[1:] or GROUPS:
        if g in GROUPS: GROUPS[g]()
        elif g in stoa.ALL: great([stoa.ALL[g](PX['stoa'])])
        elif g != 'small': sys.exit('no group ' + g)
    small()
