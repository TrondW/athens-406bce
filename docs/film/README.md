# Highlight film

Made from the live city, not a separate model.

1. `node tools/film.mjs docs/film/highlights.json SHOTS_DIR` renders each shot in 4K at 30 frames a second. Four exposures are averaged for each frame, so movement blurs as it does in a film camera. Finished shots are kept, so a stopped run can be started again. To redo the night shot, render another shot from elsewhere in the city in the same run just before it: the street lamps stay dark otherwise.
2. `python3 tools/film-edit.py SHOTS_DIR film.mp4 2160` adds colour, captions, dissolves and sound.

`highlights.json` holds the camera paths, times of day and haze. `captions.json` holds the words on screen.

## What differs from the ordinary city

The page is opened with `crowd=film`, which nothing else uses.

- About 1,200 more people stand and walk in public places (`src/living/film-crowd.js`). Their numbers and positions are invented.
- The city's circling strollers get straight walks across open ground, and about as many people cross the squares as stand in them. A walk that would pass through something solid is dropped.
- The 220 people nearest the camera are the dressed Rocketbox people from the people study (`src/living/film-people.js`). They step by the ground they cover, turn at a human rate, look at whoever they are with and differ in face, arm swing and posture. Walking clothes are recordings and cannot follow a bent back, so walkers move only head, neck and arms. The distant crowd keeps the older figures.
- The plain wears late-summer colours in small field plots, with groves of olives, scrub on the slopes, and stones, straw and dry grass near the camera (`src/world/film-growth.js`). All of it is interpretation; none of these trees or plots has a source.
- House walls near the camera are dressed (`src/world/house-fronts.js`). It reads the drawn walls, finds the clear stretches between doors and windows, and gives each house a trade: goods at the foot, gear on pegs, fallen plaster over mudbrick, rain streaks, putlog holes, beam ends and drainpipes. The 40 kinds of object are in `house-front-kit.js`. The kinds are plausible for the date; every placement, trade and patch of wear is invented.
- People carry things (`src/living/film-loads.js`): water jars, baskets and firewood on the head, everyday things in the hand, and a stick for some men. Who carries what is invented.
- `src/world/film-detail.js` enlarges the horses by 24%, because the scanned model stood about 1.1 m at the shoulder, and gives them duller, varied coats. It also hangs grapes in the vineyard and sets out harvest baskets.
- The rock is greyer and bedded, bare ribs break through the slopes, and the summit no longer shines (`filmGround` in `src/core/gl-engine.js`).
- `punch` in the picture settings gives sunlit marble the full brightness range, deepens shadows and restores colour. It is off everywhere else. The sun is 20% stronger and the sky's fill light 20% weaker.
- Haze is set for each shot, and the crowd's detailed figures reach further from the camera.

## Sound

`tools/film-score.py` makes the score by calculation. It is new music on a plucked string in a Greek Dorian scale, with wind and cicadas. It does not quote an ancient tune, and it uses no recordings.

## The teaser of 26 December 2026

A second film, 60 seconds, shot in the game page as well as in the film page. How it is made and where its numbers come from: [tools/teaser](../../tools/teaser/README.md).
