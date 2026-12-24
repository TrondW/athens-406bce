"""Numerical, occlusion and binary-layout tests for the standalone C++17 baker."""
import math
import os
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest

HERE = Path(__file__).resolve().parent
ZERO = (0, 0, 0)
ONE = (1, 1, 1)
UP = (0, 1, 0)
DOWN = (0, -1, 0)
HEADER = struct.Struct('<8I16f')


def plane(y, albedo=ZERO, emission=ZERO, pieces=1, extent=10000):
    # A plane large enough to approximate a hemisphere. Subdivision exercises
    # traversal in the multi-bounce test without changing its analytic answer.
    faces = []
    def at(x, z):
        return (extent * (2*x/pieces-1), y, extent * (2*z/pieces-1))
    for i in range(pieces):
        for j in range(pieces):
            a, b, c, d = at(i,j), at(i+1,j), at(i+1,j+1), at(i,j+1)
            for tri in [(a,b,c), (a,c,d)]:
                faces.append((*tri[0], *tri[1], *tri[2], *albedo, *emission))
    return faces


def scene(faces=(), receivers=(), origin=ZERO, dims=ONE, spacing=ONE, sky=ZERO, beam=ZERO,
          elevations=None):
    version = 1 if elevations is None else 2
    header = HEADER.pack(0x31495441, len(faces), len(receivers), 1, *dims, version,
                         *origin, *spacing, *UP, *beam, *sky, 0)
    return (header + b''.join(struct.pack('<15f', *f) for f in faces)
            + b''.join(struct.pack('<6f', *p, *n) for p, n in receivers)
            + b''.join(struct.pack('<f', y) for y in elevations or []))


class Radiance(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.base = Path(tmp.name)
        cls.baker = cls.base / 'baker'
        subprocess.run([os.environ.get('CXX', 'c++'), '-std=c++17', '-O3', '-Wall',
                        '-Wextra', '-pedantic', '-pthread', str(HERE/'baker.cpp'),
                        '-o', str(cls.baker)], check=True)

    def bake(self, source, *args, fail=False):
        scene_file, light_file = self.base / 'scene', self.base / 'light'
        scene_file.write_bytes(source)
        run = subprocess.run([self.baker, scene_file, light_file, *map(str,args)],
                             capture_output=True, text=True, timeout=15)
        if fail:
            self.assertNotEqual(run.returncode, 0)
            self.assertIn('baker: ', run.stderr)
            return
        self.assertEqual(run.returncode, 0, run.stderr)
        out = light_file.read_bytes()
        self.assertEqual(out[:4], b'ATO1')
        self.assertEqual(out[4:96], source[4:96])
        _, _, w, h, nx, ny, nz, *_ = HEADER.unpack_from(source)
        count = w*h*3 + nx*ny*nz*12
        self.assertEqual(len(out), 96+count*4)
        floats = struct.unpack_from(f'<{count}f', out, 96)
        return floats[:w*h*3], floats[w*h*3:]

    def vector(self, got, expected, tol=.004):
        self.assertEqual(len(got), len(expected))
        for a,b in zip(got,expected):
            self.assertAlmostEqual(a,b,delta=tol)

    def test_rooms(self):
        def quad(a, b, c, d):
            return [(*a, *b, *c, *ONE, *ZERO), (*a, *c, *d, *ONE, *ZERO)]
        def wall(x0, z0, x1, z1, h=5):
            return quad((x0,0,z0), (x1,0,z1), (x1,h,z1), (x0,h,z0))
        def roof(x0, z0, x1, z1, y=5):
            return quad((x0,y,z0), (x1,y,z0), (x1,y,z1), (x0,y,z1))
        # The exporter calls it a room from 29 of 32 (closedRooms).
        def inside(faces, reach=12):
            self.bake(scene(faces, origin=(0,2,0), sky=ONE), 1, 0, 1, '--rooms', reach)
            return (self.base / 'light.rooms').read_bytes()[0] >= 29
        back, sides = wall(-3,-3,3,-3), wall(-3,-3,-3,3)+wall(3,-3,3,3)
        top = roof(-3,-3,3,3)
        # A cella with a door 1.2 m wide, then the same walls open to the sky.
        door = wall(-3,3,-.6,3)+wall(.6,3,3,3)
        self.assertTrue(inside(back+sides+top+door))
        self.assertFalse(inside(back+sides+door))
        # With a reach of 2 m only solid stone counts: a drum, but not the room.
        drum = wall(-.9,-.9,.9,-.9)+wall(-.9,.9,.9,.9)+wall(-.9,-.9,-.9,.9)+wall(.9,-.9,.9,.9)+roof(-.9,-.9,.9,.9)
        self.assertTrue(inside(drum, 2))
        self.assertFalse(inside(back+sides+top+door, 2))
        # A stoa: closed on three sides, columns of 90 cm every 3 m in front.
        columns = sum((wall(x-.45,3,x+.45,3) for x in range(-9,10,3)), [])
        self.assertFalse(inside(wall(-9,-3,9,-3)+wall(-9,-3,-9,3)+wall(9,-3,9,3)
                                +roof(-9,-3,9,3)+columns))
        # A lane 2.4 m wide, open above, and with eaves of half a metre.
        lane = wall(-.4,-40,-.4,40)+wall(2,-40,2,40)
        self.assertFalse(inside(lane))
        self.assertFalse(inside(lane+roof(-.4,-40,.1,40)+roof(1.5,-40,2,40)))

    def test_floor_contacts_use_nearest_hit_and_ignore_distant_ceilings(self):
        def visibility(faces, threads=1):
            src = scene(faces, [(ZERO, UP)], dims=ZERO)
            return self.bake(src, 768, 0, threads, '--contact')[0]
        self.vector(visibility(plane(1)), ONE)
        self.vector(visibility(plane(.01)), ZERO)
        partial = visibility(plane(.26))
        self.assertTrue(.3 < partial[0] < .7)
        self.assertEqual(partial, visibility(plane(.75) + plane(.26), 2))
        self.bake(scene(receivers=[(ZERO, UP)]), 768, 0, 1, '--contact', fail=True)

    def test_open_sky_normalization_and_no_first_sun(self):
        sky = (.35, .7, 1.1)
        tint = (.65, .45, .20)
        atlas, probe = self.bake(scene(sky=sky, beam=(900,800,700),
                                  receivers=[(ZERO,UP),(ZERO,DOWN),(ZERO,ZERO)]))
        self.vector(atlas[:3], [s*(1+k/6) for s,k in zip(sky,tint)])
        self.assertEqual(atlas[3:], ZERO*2)
        self.vector(probe[:3], [s*(.5+k/6) for s,k in zip(sky,tint)])
        self.vector(probe[3:6], ZERO)
        self.vector(probe[6:9], [s*(.5+k/12) for s,k in zip(sky,tint)])
        self.vector(probe[9:12], ZERO)

    def test_direct_light_only_after_reflection_and_occlusion(self):
        albedo = (.6,.2,.1)
        ground = plane(0,albedo)
        kwargs = dict(receivers=[(UP,DOWN)], origin=UP,
                      beam=tuple(math.pi*v for v in (2,3,4)))
        src = scene(ground, **kwargs)
        self.vector(self.bake(src,768,0)[0], ZERO)
        self.vector(self.bake(src,768,1)[0], (1.2,.6,.4))
        closed = scene(ground+plane(2), **kwargs)
        atlas, probe = self.bake(closed)
        self.vector(atlas,ZERO)
        self.vector(probe,ZERO*4)

    def test_five_indirect_diffuse_events_and_reproducibility(self):
        # Receiver sees the floor. Light arrives from the ceiling after 1, 3
        # and 5 reflections. No sky or solar power can contribute here.
        a,b,e = (.8,.4,.2), (.45,.8,.5), (4,5,.75)
        faces = plane(0,a,pieces=8) + plane(2,b,e,pieces=8)
        src = scene(faces, receivers=[((i,1,0),DOWN) for i in range(30)], origin=UP)
        for n in (1,3,5):
            atlas, _ = self.bake(src,768,n,1)
            answer = [x*z*sum((x*y)**k for k in range((n+1)//2))
                      for x,y,z in zip(a,b,e)]
            self.vector(atlas,answer*30)
        self.assertEqual(self.bake(src),self.bake(src,768,5,1))
        self.assertEqual(self.bake(src,768,5,3),self.bake(src,768,5,1))

    def test_probe_x_major_order_and_both_sides(self):
        # Rotate a two-sided unit emitter onto x = 0. The X coefficient must
        # alternate sign as probes cross the plane, with x varying fastest.
        wall = []
        for t in plane(0,emission=ONE,pieces=2):
            wall.append(tuple(t[i] for i in [1,0,2,4,3,5,7,6,8])+t[9:])
        _, probes = self.bake(scene(wall, origin=(-1,0,0), dims=(2,2,2),
                                    spacing=(2,1,1)),8192,5,2)
        for i in range(8):
            c = probes[12*i:12*(i+1)]
            self.vector(c[0:3],(.5,)*3)
            self.vector(c[3:6],(.5-i%2,)*3)
            self.vector(c[6:],ZERO*2)

    def test_terrain_relative_v2_probes(self):
        heights = [-1,0,1,-1]
        kwargs = dict(faces=plane(0,emission=ONE), receivers=[(UP,DOWN)],
                      origin=(.25,-.5,.25), dims=(2,2,2))
        v1 = self.bake(scene(**kwargs))
        self.assertEqual(v1,self.bake(scene(**kwargs,elevations=[0]*4)))
        src = scene(**kwargs,elevations=heights)
        atlas, probes = self.bake(src)
        self.assertEqual(atlas,v1[0])
        for i in range(8):
            x,y,z = i%2,(i//2)%2,i//4
            height = -.5 + y + heights[x+2*z]
            # The emitter fills the upper hemisphere below y=0 and the
            # lower one above, so its vertical coefficient changes sign.
            cy = .5 if height<0 else -.5
            self.vector(probes[12*i+6:12*i+9],(cy,)*3)
        self.bake(src[:-4],fail=True)
        self.bake(scene(**kwargs,elevations=[0,0,0,math.nan]),fail=True)

    def test_invalid_scenes_fail_before_publication(self):
        source = scene()
        for bad in (source[:-1], source+b'?', b'ABCD'+source[4:],
                    scene(receivers=[(ZERO,(math.nan,0,0))]),
                    scene(plane(2,albedo=(2,0,0)))):
            self.bake(bad,fail=True)
        for args in [(0,), (1,33), (1,1,0)]:
            self.bake(source,*args,fail=True)


if __name__ == '__main__':
    unittest.main()
