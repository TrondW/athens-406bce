# Athens offline diffuse lighting

The baker traces scene geometry on the CPU without Three.js, a GPU, or an external rendering library. Compile from the project root.

```sh
mkdir -p out
c++ -std=c++17 -O3 -pthread pipeline/radiance/baker.cpp -o out/baker
python3 pipeline/radiance/test_baker.py -v
```

Run `out/baker scene.bin light.bin` on an ATI1 scene export. Optional positional arguments after the two files are samples per receiver, diffuse bounce limit and CPU thread count. Defaults are 768, 5 and the host's available hardware threads. The same sample count applies to each active texel and each volume probe. Sample points are indexed by receiver and path so varying the number of workers leaves the result unchanged for a given executable. The tests use synthetic inputs and a temporary executable.

## Data contract

All fields are little-endian. Positions are in metres with Y up. Colors are linear RGB. The 96-byte header appears in both files.

| Offset | Type | Meaning |
| --- | --- | --- |
| 0 | 4 bytes | ASCII `ATI1` for scene input, `ATO1` for lighting output |
| 4 | uint32 | Triangle count before discarding degenerate faces |
| 8 | 2 × uint32 | Lightmap width and height |
| 16 | 3 × uint32 | Probe counts along X, Y and Z |
| 28 | uint32 | Version 1 uses fixed elevations. Version 2 uses terrain-relative elevations. |
| 32 | 3 × float32 | Probe grid origin |
| 44 | 3 × float32 | Probe spacing |
| 56 | 3 × float32 | Direction toward the sun |
| 68 | 3 × float32 | Solar irradiance at normal incidence |
| 80 | 3 × float32 | Sky radiance at zenith |
| 92 | float32 | Reserved |

ATI1 payload, in order, as float32 arrays without padding

1. For each triangle, three XYZ vertices, diffuse reflectance RGB in [0, 1] and emitted radiance RGB. Faces are two-sided.
2. For each atlas pixel, position XYZ and normal XYZ. A zero normal skips a pixel and leaves its output black.
3. Version 2 only, one extra elevation per XZ column, indexed by `x + nx*z`. The probe position is `origin + step * (x,y,z) + (0,elevation,0)`. This offset affects probe paths only.

ATO1 payload, in order, as float32 arrays without padding

1. RGB irradiance divided by π, stored in the same order as the input pixels.
2. Twelve channels for each probe, indexed by `x + nx*(y + ny*z)`. Each probe contains four RGB vectors `c`, `cx`, `cy`, `cz`. Evaluate the diffuse response along unit normal `n` with `max(vec3(0), c + cx*n.x + cy*n.y + cz*n.z)`. Keep the linear coefficients signed when uploading or interpolating. Both versions have the same payload size. The client needs the terrain reference when sampling version 2.

## Lighting model

The integrator uses a 16-bin surface-area BVH, cosine-weighted surface directions and uniform-sphere probe directions. Each indirect vertex samples the solar disk with an occlusion ray. Rays that miss above the horizon see a sky gradient whose RGB multiplier is `1 + (0.65,0.45,0.20)*(1 - direction.y)^2`. Misses below the horizon contribute zero. Include ground geometry in the input for earth bounce.

Runtime materials multiply the baked diffuse response by their linear diffuse reflectance once. Direct sunlight at the receiver is a separate real-time term. Atlas texels and probes estimate the same signal, so combine them by interpolation or use the probes on surfaces without atlas coordinates. Probe coefficients approximate a cosine-convolved field to first order. They cannot resolve sharp shadows or preserve discontinuities across thin walls.

Sun and sky settings affect the bake. A change in time of day can move the direct shadow immediately. Indirect sunlight retains the direction used during the bake unless a new bake is supplied. Glossy highlights, mirror reflections, transmission, emitted light from moving objects and animated shadows belong to the live renderer.
