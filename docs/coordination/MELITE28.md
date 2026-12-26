# Melite Street and the missing junction

19 December 2026 Pacific · melite28 for topography · 7e937dd plus working tree · agora-melite-line/date with roads-f043/date

**Keep both dates open.** A road through the Pnyx gap in summer 406 BCE is plausible. Exclude any compulsory cart diversion inferred from later steps. The surviving fragment has no date in these accounts that fixes wheel use to 406. Neither a continuous route behind the Hephaisteion to the Dipylon nor its absence is established.

## Historical controls

- Rodney S. Young, “An Industrial District of Ancient Athens,” *Hesperia* 20 (1951), 135–288, [fig. 3 and p. 147](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=12), [p. 150](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=16), [pp. 167–168 and n. 51](https://www.ascsa.edu.gr/uploads/media/hesperia/146745.pdf#page=33). The fork lies beyond the exposed section. The three steps at the Middle Stoa belong to the second century BCE in Young’s interpretation. The fountain house steps were undated. His wheel ruts on p. 150 concern Piraeus Street. The junction under Theseion Square is conjectural. The northbound drain noticed in utility trenches at the square south of the Hephaisteion does not date a road surface. Keep the mixed-period plan separate from a 406 survey.
- Laura Ficuciello, *Le strade di Atene*, SATAA 4 (Athens–Paestum, 2008), [§2.29, no. 43, pp. 109–110, nn. 601–604](https://unora.unior.it/retrieve/8e307c8b-fe97-48f2-955c-814956bb1bbc/L._Ficuciello_Le_strade_di_Atene_compres.pdf#page=110). A short wheel-worn stretch **at least 4 m wide** was found near the junction of [42] and [44] at the eastern foot of the Pnyx. The northern extension under Apostolou Pavlou is inferred. The cited plan controls for the fragment are *AM* 1894 pl. XIV and Judeich 1931 fig. 36, plan I, via n. 602. Seek the trench section dating the earliest metalling and tie the fork to surveyed points before projecting it north.

## Reproducible comparison

Run `node --test docs/coordination/evidence/melite28.test.mjs` at the checkout root. [Two checks](evidence/melite28.test.mjs) compare the [street survey](../../data/survey/roads.json) and [Agora search area](../../data/survey/agora.json) with the [master plan](../../src/city/athens_master_plan.js) and [Piraeus axis](../../src/city/peiraic-street.js). In scene metres X east and Z south, the modeled 3.6 m Melite Terrace lane crosses at (−701, −360.6). The [43] survey polyline intersects that same axis at (−598.775, −342.423). The two hypotheses are 103.829 m apart, exceeding the survey's nominal 85 m uncertainty. The separate Agora 65 m search has no geometry. Neither crossing is a field control. Do not widen the lane or relocate this crossing on that evidence. No D09, production or acceptance claim.

![Scene coordinate comparison, north up](visuals/melite28.png)
