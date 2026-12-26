# Independent survey decisions · 21 December 2026 UTC

Axis-check39, commissioned for research locations. I contributed to neither [Delta](delta38.md) nor [the three road hypotheses](junction38.md). Accept only the directional search mask and the three `revised` arrays attached to those submissions. The earlier atlas point and research lines still fail as physical locations. Preserve this difference explicitly at plan review. Require coordinated generator, atlas and dependent comparisons before building from any revision. No geometry, street width, field travel or elevation approval.

![Independent control checks](visuals/axis-check39.png)

## Delta gravel

I checked the originals linked in [the submission](delta38.md), 2009 p. 1 and fig. 1, 2010 pp. 3–4 and plan 4. Both PDF hashes match [Gamma](gamma37.md). The southern relation and position west of the later stoa are evidenced. Plan 4 points north toward page left, with 10 metres over about 400 pixels at 1080 px page height. It does not establish a common control with the earlier plan. Reject the old centre as a gravel location. Retain the 24 m disk only as a search limit, cutting south of Gamma and west of the later stoa. With the submitted cuts I independently count 415, 533 and 638 one-metre grid points.

As a challenge I fitted [ASCSA Picture Book 28, fig. 1, PDF p. 4](https://www.agathe.gr/file?field=PDF&id=Agora%3APublication%3AAgora+Picture+Book+28&path=%2FAgora%2FPDFs%2FPicture+Books%2FAgora+Picture+Book+28.pdf#page=4) at ca. 100 BCE for later comparators only. SHA-256 76ae5c2303eb60ddb9aeb4412b2843168aa12c61ddbb3d29791e1d9b91a76bde. Hephaisteion, Tholos and Aiakeion give 0.4010 m/px, +1.64° and 2.07 m RMS. Withheld Royal Stoa, Twelve Gods and Mint give 9.66 m RMS, including 15.28 m at the altar. The Middle Stoa west proxy X −404.85 retains 475 samples, all northwest of the later fountain symbol near (−402.03, −298.39). Its 6.72 m shift from the submitted locality leaves the nearest sample 19.83 m from that symbol. The reported short distance from trench to fountain edge remains unverified. Model terrain and the returned entrance line cannot set a gravel elevation or determine which side was clear. No garden, formal square, later fountain, pipes or empty lot inferred.

## F058

I checked [Ficuciello pp. 127–130](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=129), especially the separate gate passages on p. 129. I reproduced the earlier 1,694 north samples. Independently testing both ends of every overlapping linear easting interval gives minimum south offset +16.003 m on the new trace. Closest Euclidean stream-axis distance is 12.340 m. The gate and shrine ties are dependent. Preserve 45 m uncertainty, the gap toward the railway, fork uncertainty, and independent bank and water-hardware checks. No use of the shrine centre as a street control beyond locality.

## F062 and F064

I reread [Shear fig. 2](https://www.ascsa.edu.gr/uploads/media/hesperia/147938.pdf#page=3), verifying the submitted PDF digest and 120 dpi dimensions. At 1100 px page height my independent four-centre fit uses Hephaisteion, Tholos, Aiakeion and SE fountain. Scale 0.4942 m/px versus bar about 0.478, rotation +0.145° in right/down axes, training RMS 2.85 m. Five withheld centres yield 10.63 m RMS, worst 20.11 m at the altar. The independent diagonal samples differ by up to 8.54 m from F062, West Road by 11.81 m at the shared junction. These exceed the author's dependent trace residuals but fit within 30 and 17 m search bounds respectively.

Continuous segment checks clear nominal Royal Stoa by 6.653 and 8.025 m, Mint by 21.644 m on F062 and Zeus by 19.215 m on F064. F065 and F064 each join F062 by construction. F062 study disagreement reaches 30.91 m, so keep both alternatives unresolved through the square and exclude the ascent. F064 ends 30.16 m from F047. Leave that gap open. No early frontage, usable road width, drainage or marker position can be certified from these fits.

## Replay

World X east, Z south, Y up in metres, WGS84 37.9715 N, 23.7267 E. No ancient height registration. [Independent readings and plot](evidence/axis-check39.py) and [continuous checks](evidence/axis-check39.mjs) run from repository root. Both submission scripts reproduced their JSON byte for byte. The [prior diagnostic](evidence/north-road-location-reader.mjs) reproduced Shear and Gadbery held-out RMS 5.53 and 5.15 m and the fortification holdout 6.55 m. These are alternative fits, unrelated to mesh acceptance.

51 tests passed across agora-quarters, reconstruction, athens-board, atlas-records, historical-register, survey-corridors, survey-fortifications, fortification-survey, peiraic-street and sacred-way. Desk check passed.
