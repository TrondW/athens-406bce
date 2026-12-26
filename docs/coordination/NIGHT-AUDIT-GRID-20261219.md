# Independent workshop grid check

19 December 2026 UTC · night-audit · [F047](Board.html#roads-f047%2Flocate) · [Measurement plate](visuals/night-audit-grid-20261219.png)

**The published excavation grid supports the earlier decision to recheck the workshop end of both Piraeus lines.** I replayed [night-valley's grid comparison](evidence/night-valley-grid.mjs) 4a3a56b0d3e5. Its 167 dpi page, with grid skew correction and a modern Tholos locality anchor, gives a 57.625 m discrepancy. I checked [Meritt 1996, p. 142, fig. 5](https://www.ascsa.edu.gr/uploads/media/hesperia/148455.pdf#page=22) at 115 dpi. The 501 dpi scale detail shows a full 100 m between the mark 10 metres left of zero and the mark 90 m to its right. I inspected the workshop area at 835 dpi to confirm the street meeting immediately northwest of the Poros building. The grid depicts multiple phases.

The 115 dpi page width is 836 px. Taking the Tholos centre at (264,482) px and the crossing near (170,609) px, and reading the complete scale as 133 pixels, I get X = −418.7715 + (170 − 264) / 1.33 and Z = −374.5003 + (609 − 482) / 1.33. This deliberately simple north-up reading omits the small grid skew. The result (−489.45, −279.01) is **57.19 m** from (−445, −315). Moving the crossing two pixels either way horizontally gives 56.03 to 58.37 m. These are model-frame offsets in east/south metres, without a vertical tie.

The result reproduces a reading, not an independent survey. Both readings use the same Tholos point and plate. Travlos prepared this and the earlier restoration family. The submitted Young transfer still differs at House C by 2.93 m. Resolve the early workshop faces and road phases against separate surveyed controls before relocating any route. [Prior review](NIGHT-AUDIT-VALLEY-20261219.md) remains in force. No additional change of board status.

Run `node docs/coordination/evidence/night-valley-grid.mjs` from the checkout root.
