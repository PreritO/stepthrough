# Plan: Dillon, Montana, August 1942

All pixel figures are in `reference.jpg` (4096 x 3072). Worked by hand from the enlargements, so
everything here is a first solve until the compare picture confirms it.

## Camera

Lines used (x,y to x,y):

| line | left façade | right façade |
| --- | --- | --- |
| foot of main cornice | 624,1397 to 1795,1265 | 2284,1294 to 3349,1696 |
| upper sill band | 624,1865 to 1914,1787 | 2284,1808 to 3158,1966 |
| top of shop cornice | 604,1910 to 1888,1853 | 2400,1874 to 3333,2068 |
| top of kerb | 1200,2589 to 2186,2614 | 2400,2625 to 3054,2565 |

- Left lines cross the kerb line at x -7640, -7900, -8920, y 2333 to 2365. Taken as (-8000, 2360).
- Right lines cross the kerb line at x 5320, 5140, 4910, y 2357 to 2395. Taken as (5140, 2365).
- Horizon: y = 2362. Uprights stay upright, so the back was vertical and the lens was shifted up:
  the picture centre is y 1536, the shift is 826 px.
- The façades meet at a right angle: f = sqrt((2048 + 8000) * (5140 - 2048)) = 5574 px.
  Across 40.4 degrees, up and down 30.8 degrees (before shift).
- Left street runs 61 degrees left of the view, right street 29 degrees right of it.
- Kerb corner at (2220, 2630) is 268 px under the horizon. With the eye at 1.6 m it is 33.3 m away,
  the shop cornice is about 4.6 m up and the foot of the main cornice about 8.1 m. Both fit a
  two-storey block of 1890, so 1.6 m stands.

## World axes

Metres, camera at x 0, z 0, eye 1.6. Yaw 0 looks along -z, 90 along +x.

- Camera yaw -29. The right façade runs along -z, the left façade along -x.
- Ground point from a pixel: depth = 8918 / (y - 2362), side = (x - 2048) / 5574 * depth.
  World = depth * (-0.485, -0.875) + side * (0.875, -0.485).
- Kerb corner: x -15.2, z -29.6.

## Sun

- Pole shadow, foot (4080, 2985) to crossarm (2290, 2730): 10.8 m on the ground, 23 degrees left of the view.
- Near lamp post, foot (535, 2750), top (555, 1755): 4.1 m tall. Its globe, 3.75 m up, throws its shadow
  at (290, 2690), 4.8 m away, 29 degrees left of the view.
- Shadows therefore fall towards yaw -52 to -58. Start with the sun at yaw 126, 38 degrees high, and settle it
  against both shadows in the compare picture.

## What the photo shows

| thing | pixels |
| --- | --- |
| near lamp post, white, on a broken concrete island | x 480 to 610, y 1755 to 2750 |
| dark sedan, rear, spare wheel | x 15 to 270, y 2355 to 2580 |
| brown sedan, rear | x 365 to 610, y 2365 to 2590 |
| two men in the doorway | x 895 to 1010, y 2335 to 2545 |
| yellow parking sign | x 1140 to 1185, y 2420 to 2580 |
| hydrant | x 1300 to 1345, y 2490 to 2585 |
| left striped awning | x 1245 to 1895, y 2145 to 2335 |
| corner awning | x 1925 to 2305, y 2145 to 2315 |
| corner lamp post with signal and turn sign | x 2175 to 2265, y 1975 to 2615 |
| right striped awning | x 2250 to 2840, y 2150 to 2335 |
| white post on the pavement | x 2455 to 2480, y 2350 to 2585 |
| motorcycle | x 2690 to 2795, y 2475 to 2610 |
| bicycle | x 2860 to 2915, y 2460 to 2535 |
| ochre awning | x 2730 to 3235, y 2175 to 2350 |
| pickup | x 3065 to 3375, y 2380 to 2570 |
| white sedan | x 3310 to 3540, y 2385 to 2555 |
| dark sedan, front | x 3530 to 3765, y 2385 to 2535 |
| pale sedan, far | x 3770 to 3985, y 2390 to 2510 |
| turret: iron crown, flared roof, round bay | x 1850 to 2350, y 670 to 1950 |
| end of the right façade | x 3335 to 3385 |

## Colour, by eye

Road warm grey with a violet cast in shade. Brick orange on the right façade, redder on the left with a repainted
band under the cornice. Trim a dull oxblood. Sky pale blue, lighter towards the horizon, with thin cloud.

## What will be invented

- **Behind the camera and the two unseen corners:** two-storey brick blocks of the same years, cut from this
  photo's brick, cornice and window pieces, reordered so that no run repeats. Own shop names, plainly lettered.
- **Both streets onward:** at least 150 m each way, falling to one-storey fronts, sheds, trees and dry hills.
- **The utility poles and wires:** the photo shows their shadows and the wires overhead, so the poles stand to the
  right of and behind the camera, where the shadows say.
- **The building that shades the right street:** its shadow edge crosses the road from about (3400, 2590).
- **Inside the shop windows:** shallow rooms with counters, stools, blinds and stock.
- **People:** the men the photo caught are cut out of it and stand where they stood, turning a little to the visitor. A flat figure
  can't be walked round, so whoever comes close, or far to one side, sees them go indoors.
- **Past the shops:** houses under cottonwoods and poplars, a grain elevator, a water tank, a ring of dry hills.

## The other corners

Taking 60 ft (18.3 m) from façade to façade on both streets, which is an assumption, the unseen corners come out at:

- **South-west:** worked out at x -18.2, z -15.5, pixel x -42, just outside the left edge; built at z -14.6 to keep it out of the
  frame. The near lamp post stands on its kerb.
- **North-east:** x 0.1, z -33.8, far outside the right edge. The shadow edge at (3400, 2590) lies at x -10.7, z -38.8; an
  8 to 10 m building at this corner throws its shadow there with the sun as measured.
- **South-east:** the camera itself stands at x 0, z 0, so nothing is built here. The pale gravel in the foreground is an
  open lot, with the utility pole at its corner.

## How it will be made

- Only `eyes.mjs` can be run here, so pieces of the photo come from `cut`, and all masking, hole filling and
  texture variation happens in the page while it loads, inside the 10 seconds.
- Order: bare shapes lined up in the compare picture, then photo surfaces, then the unseen sides, then close-up
  detail, light, film look, life and sound. `ROUNDS.md` records the three worst things each round.
- Surfaces wear the photo from its own place. Where a walker comes nearer than the photo can bear, or sees a wall from a side it
  only glimpsed, each hands over to its own paint, brick, glass or gravel, in the photo's colour. The words in `wearPhoto`
  (`plate.js`) say which.
- Invented shops wear pieces of the real ones: each point carries the place on the real wall it is copied from, and is relit
  for where it stands. Plain bodies behind them throw the shadows.
- The page opens on the photo itself, laid where the world's first view will be, and fades into the world when that is ready.

| file | what it holds |
| --- | --- |
| `measure.js` | the solved camera, pixel to world |
| `plate.js` | the photo on surfaces, every material, the shadow picture close by, film curve, haze, reflections |
| `light.js` | all light that never changes, worked out once while the page loads: shade from the sky, light thrown back, the wide shadow |
| `early.js` | asks for all shaders before the first wall stands, so that the first opening is short |
| `far.js` | what is drawn: only the lumps in view and not behind a house, in thinner versions far off |
| `ground.js` | road, lot, pavement and yards: stones laid one by one while the page loads, ruts, cracks, slabs, joints, stains |
| `rooms.js` | what one sees through a shop window: four kinds of shop, things on the sill, blinds, curtains |
| `adapt.js` | the light meter: how much of the view lies in shade, and how far the lens opens |
| `index.html`, `manifest.json` | the photo as first picture, drifting, then the world; name and icon for the Home Screen |
| `main.js` | the block, ground, posts, light, wires, walking, sharpness, the frame loop |
| `frontage.js`, `upstairs.js` | the photographed shopfronts; the storey, cornice and corner bay above them |
| `copy.js` | invented fronts put together from pieces of the photographed ones |
| `signs.js`, `shops.js`, `cloth.js` | hanging signs and the men; invented shop signs; awnings |
| `cars.js` | cars, motorcycle, bicycle, hydrant |
| `town.js`, `trees.js` | everything the photo doesn't show, sky and hills; trees: trunk, forking limbs, clumps of leaves |
| `life.js`, `walk.js` | dust and swinging wires; thumbs, keys, mouse and sound |
