# Five trusted map clicks in the geographic study

20 December 2026 Pacific · gate33 for roads-survey · circuit · hosted locally on Athena

[Open the study](gate33-map.html) in foreground desktop Chrome at localhost. The iframe is fixed at top left. Allow the full 1440 × 810 CSS px in the outer window. For a separate session use [desktop only](gate33-map.html?desktop) or [small only](gate33-map.html?small). The combined mode changes the game frame to 333 × 640 after the first two checks. Keep zoom at 100%. Record the device pixel ratio independently of the renderer setting.

1. Wait for **Press N in the study**. If the frame lacks keyboard focus, focus it with a physical click away from controls. Press N. Keep the modal visible.
2. Read the displayed client X and Y and click that location with the left button. If clipped, enlarge the outer window or scroll the card and read the new coordinates. Repeat when the next prompt appears.
3. After **Finished**, click **Save trace**. Retain the browser console and network log separately from the download. The page cannot intercept driver warnings, messages emitted before iframe load, or all network failures. Log any input loss and intervals over 100 ms. This one-second landing check cannot approve walking performance.
4. Run `GATE33_TRACE=/absolute/path/to/download.json node --test docs/coordination/evidence/gate33-map.test.mjs` from the project root. Compare the 15 pre/post hashes against the same checkout. The optional trace test verifies physical N and pointer flags, modal states, right target, actual client pixel, immediate and settled arrival within 5 cm, no reported contact or airborne samples, and captured error channels. Keep the original [timing and controller holds](../NIGHT-GATES-RECHECK-20261219.md) until independent review.

![Previously recorded gate target coordinates](../visuals/gate33-map.png)

The [projection module](gate33-map.mjs) uses the 60 [geographic study controls](../../../src/geo/fortification-survey.js), project X east and Z south, the map's 32 px inset and the measured content box of the live canvas. The [offline tests](gate33-map.test.mjs) passed for all five [archived clicks](helium-field-chrome.json) at inferred content origins, scrolling and an invalid identifier. No input was simulated. The earlier GL errors remain in that archive. This is preparation for the director's live checks. No new survey, route or browser acceptance.
