# Rocketbox amendment to the resident reference

21 December 2026 · people-reference · people76 · Local study only

**Two inventories coexist.** [The earlier audit](people76-models.md) still describes the 35 citizen GLBs in the original loader. Their 24 distinct file hashes, zero clips and two conflicting promotion paths are unchanged. [ATTRIBUTIONS.md](../../ATTRIBUTIONS.md) moved from `bd4f11a48150` to `d133589ef484`. Its new Rocketbox paragraph identifies a separate experiment in the same checkout. The [original role ledger](people76.md) and [six-action register](evidence/people76-motion.json) remain valid. This addendum supersedes their attribution fingerprint only.

![Available motion clips in the local Rocketbox study](visuals/people76-study.png)

## Reproduce without acquisition

Run `node docs/coordination/evidence/people76-study.mjs` at the repository root and compare with [people76-study.json](evidence/people76-study.json). The [reader](evidence/people76-study.mjs) repeats the original audit and permits precisely the credits hash to differ. It then checks the locally listed avatar source files, GLB headers, animation names, report entries and corresponding FBX filenames. The hashes identify this snapshot. No model binaries, textures or motion data accompany the evidence. No asset acquisition, conversion or browser session was required.

- Four FBX avatars, Sports_Male_01, 03, 04 and Sports_Female_01, map to man_a, man_b, man_c and woman_a. Each body GLB has one mesh and one skin. Twelve animation FBXs map to four additional GLBs, each with a skeleton and no mesh. The men’s pair contains two walking clips and five other actions. The women’s pair contains one walking clip and four other actions.
- [The converter](../../pipeline/build_people.py), lines 9–19, 48–85 and 89–147, remaps materials, transfers bone rotations and pelvis translation, and bakes walks in place. The function named dress connects modern textures. It does not construct a period garment. [The study page](../../pipeline/people-study.html), lines 13–26, plays nine combinations from those four bodies. Three visible copies of the female body would still represent one model.
- At this revision `rg -in 'people-web|rocketbox|people-study' index.html src pipeline/people-study.html` matched only the study. This checks explicit path references. No claim about dynamic paths, a future build, animation quality or a complete walk follows. The old aliases and the new study must be judged separately.

## Licence and publication boundaries

The local `external_assets/rocketbox/LICENSE.md` bears Microsoft’s 2020 copyright and the MIT grant. [Upstream project](https://github.com/microsoft/Microsoft-Rocketbox), [licence](https://github.com/microsoft/Microsoft-Rocketbox/blob/master/LICENSE.md) and [recorded source revision](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9) identify provenance. The revision is taken from project credits. No remote binaries were compared. The README identifies avatars under MIT and separately lists the April 2022 animation release. [Issue 24](https://github.com/microsoft/Microsoft-Rocketbox/issues/24) asks about converted animation redistribution. A user comment is not a separate permission or restriction. The repository-level MIT notice is the licence evidence here. No separate animation-specific assurance was established.

Keep the full copyright, permission and warranty notice with any authorised copies or substantial portions, including conversions. A local package notice exists under rocketbox. The inspected people-web output directory contained GLBs and the JSON report alone. Verify notice inclusion in the actual delivery bundle and per-file exceptions before distributing. Existing project exclusions and owner approval for acquisition remain in force. This record neither grants hosting approval nor adds this study as a required dependency of the motion shortlist.

## D13 handoff to the slice-people owner

| Need | Local coverage | Conjectural completion for summer 406 BCE |
| --- | --- | --- |
| Walk | Two neutral walks at 1.012 and 1.214 m/s, one slower stroll at 0.693 m/s in the conversion report | Match route travel to the selected clip. Check toe lock after replacing modern shoes with strapped footwear and refitting hems. |
| Talk | Both sets have talk, listen and idle | Give Damon one free hand while the other holds the roll. Author lip closure and listener eye targets. |
| Carry | Each set has a stationary bag hold | Replace the bag grip with the actual vessel or basket, author the loaded gait, and check both hands. |
| Sit | One male chair idle only | Fit a stool or bench, pin hips to the seat, provide entry and rise and arrange the garment over the knees. No forced seated posture without support. |
| Trade | No exchange clip | Hand the garland across the stall with a shared interval of contact before release. |
| Draw water | No draw clip | Distinguish a steady fountain fill and two-handle lift from a tethered jar hauled from a well. |

Do not use sports clothing, shoes, textures, modern hair conventions or these four builds as the historical cast. Retain the age and garment distinctions in [the role ledger](people76.md). Restore role-specific wraps, short work tunics and bound hair where appropriate, with individual conjectures documented. The D13 seated sanctuary bronze at (−56, −26) is distinct from the seated crowd alias. The auditor owns its fitted diphros or thronos, draped chiton and restored forearm under [D13](DECISIONS.md). A phiale or a hand resting at the knee is conjectural. A chair idle cannot repair sculpture geometry. No scene, reservation or historical measurement changed.
