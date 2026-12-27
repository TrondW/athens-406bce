# Loading and hosting

The page runs straight from the source files (`node tools/serve.mjs`). The hosted copy is written to `dist/` by a tool. An upload always needs the owner's yes.

Online since the evening of 26 December 2026 is the code of `eefd1fa` (tag `version-2026-12-26`); before it, `8d14d6c`. Anyone with the address can open it; search engines are asked to stay away (`noindex`). This repository is public, so the address, the version and the way back stand in the README of the workshop folder beside it (`athens-work`), not here. Change this paragraph and that one with every release.

## After a change in `src/`

```bash
node tools/bake-city.mjs && node tools/preload.mjs
node tools/bake-shaders.mjs      # about 15 minutes, with a browser. --check only looks
node tools/preload.mjs
```

The first writes the long calculations, the second the list of files the page asks for early, the third the finished shaders. A program that does not link stops the third. Without these steps the page still works, only slower.

When a floor, kerb, step, wall or rock was built or moved, run `node tools/bake-solids.mjs` before these (ten minutes, no browser; `--at x,z` does one spot in two). It writes the outlines of everything solid, and no grass comes up there. `test/solid-ground.test.mjs` names the place that was forgotten. New plants of the ground ask `solidWithin()` in [solid-ground.js](../src/world/solid-ground.js).

## Builders rest in between

The city is built in stretches of about 25 ms, so that the title goes on answering. A builder is a generator (`…Steps`) and rests at each `yield`. `whole()` runs one in a single go, for tests and tools.

Whatever a builder loads must come through `patient(new GLTFLoader())` or `delivered(promise)` ([in-steps.js](../src/core/in-steps.js)). They hand it over when the build is done. Without them a model that is already in the browser's store is set up from a list that is still being cleared. That once planted a thousand plane trees too many, and no test outside the page saw it: `tools/city-fingerprint.mjs` plants only 4,200 of the 10,800 trees. Compare the line `[flora] … trees` and the counts of `… spatial tiles` in the page's console before and after.

## Version numbers

`node tools/dist.mjs` serves every file at `/v/FINGERPRINT/path`. A browser keeps such a file for a year and never asks again. Addresses written in the code are replaced by the tool. An address the code puts together from parts has to go through `at()` from [address.js](../src/core/address.js). The tool also packs the pictures inside the models (`tools/web-models.py`, needs Pillow and python3.11).

## Going online

Two uploads. Before the second, ask the public address for every new file and wait until all of them answer 200; a minute was not always enough. In one go a visitor could get the new page from one machine and "not found" from another, and the browser would keep that answer.

```bash
node tools/dist.mjs --after OLD_DIST --first   # the new files, still the old page. Upload.
node tools/dist.mjs --after OLD_DIST           # the new page. Upload, look at the preview, then deploy.
```

`OLD_DIST` is the build that is online now. Its files stay for pages that are open.

## Phones and small computers

The whole city fills about 12 GB of memory, the light version about 8 (measured on 24 December 2026: 11.5 and 7.9). [fit.js](../src/ui/fit.js) decides who is told so. On phones, and after a tab that fell over, nothing large is loaded until the visitor has chosen. The light version (`?light=1`, or "City: Light" in the settings) has pictures of at most 1024 pixels, no animals and half the passers-by.
