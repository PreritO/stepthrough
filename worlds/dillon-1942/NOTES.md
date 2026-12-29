# Notes: Dillon, Montana, August 1942

**What it is:** the street corner of `reference.jpg` as a place to walk about in. The block in the photo carries the photo's own pixels on real shapes; the other three corners and the ends of the streets are invented to match.

**How to open it:** `index.html` through a web server, not as a file. Left thumb walks, right thumb looks; on a computer WASD or arrows, and drag to look.

**Not tested:** a real iPhone, a real finger, the sound. Memory while loading is 620 to 650 MB for a moment, a little over the 600 it should have. The rest is under "Not tested" below.

This is the state after the tenth pass. What was tried and thrown away is in `ROUNDS.md`; this pass is 98 to 102.

## What a picture costs

`node bin/eyes.mjs cost`, milliseconds for one picture of an upright phone's size (402 x 874 at 2x) on this Mac, with nothing else running. The limit was 2.

| view | after the ninth pass | now |
| --- | --- | --- |
| `photo` | 0.72 | **0.79** |
| `-9,1.65,-24,-45,5` the corner from the crossing | 1.27 | **1.27** |
| `-8,1.65,-24,90,3` up the street to the east | 1.39 | **1.23** |
| `-9,1.65,-38,-35,-6` cars and shopfronts | 1.53 | **1.54** |
| `-40,1.65,-24,-60,3` the invented street | 1.00 | **1.07** |
| `-8,1.65,-24,-45,-55` the road at one's feet | 0.76 | **0.75** |
| `-17.4,1.75,-39,-90,0` nose to the café window | 0.99 | **1.13** |
| `-5.5,1.65,-62,-150,2` back towards the corner | 1.57 | **1.63** |

**Nose to the café window is slower,** for the softer reflection. Two runs of the same code differ by up to 0.1, and on the same morning this Mac was up to a fifth slower for a while. These are a Mac's milliseconds; they don't say how fast an iPhone draws it.

## On a slower phone

If a phone can't keep 60 pictures a second, the world gets less sharp in steps until it can (`pacing` in `main.js`), and sharper again when there is room. **To try it:** `index.html?slow=22` makes every picture 22 ms dearer and shows seconds, sharpness, pictures a second and milliseconds at the top;
other loads are explained in `slow.js`. Without `?slow` that file isn't loaded. In Safari on the simulated iPhone it settled at 1.30 with 59 to 60 pictures a second, got over a hiccup of three seconds within about 20, and walking kept its 1.5 m a second even at 14 pictures.

## Coming back

A phone that is locked or shows another app may take the drawing surface away. Then the page loads itself anew and opens where the visitor stood, behind the last picture they saw (`back.js`). More than three losses in a minute, and it waits for a touch.
While the page is hidden, sound and walking stop. **To try it:** `index.html?lose` loses the surface once, five seconds after opening; without `?lose` that code does nothing.

`fold.js` keeps memory low while the town is built: finished parts become plain lists at once.

## Seven good places to stand

As `x,z,yaw`:

| place | what you see |
| --- | --- |
| `-5.8,-10.5,-29` | the photo's own view from nearer, both men in their doorway |
| `-9,-24,-45` | the corner bay and both façades from the crossing; from here walk straight up to the café's door |
| `-20,-31.5,-75` | along the cream front, its signs overhead |
| `-29,-31.5,-75` | the Lobby Bar, the lantern and the brown house |
| `-15.8,-43,-10` | along the right street under the jewellers' orange awning |
| `-15.8,-58,-20` | the gap, and the side wall with its faded word |
| `-60,-28,120` | the invented side of the left street, with its different rooflines |

## What holds up

- **The photo's own view,** compared again after the last change: as it was.
- **Walking up** to the café's corner (13 m to under 1 m) and to the red front (10 m to the glass). Colour, shape and material stay the same in both rows of pictures, judged by eye and, for the wood, by a meter.
- **Wood, brick and glass at 0.9 m,** which is as near as one can get.
- **Pavement,** no longer a chessboard, and the ground from 5 to 60 m.
- **The invented streets.** Brick with real joints, posts that keep their colour, five kinds of top to a house.
- **The side wall by the gap,** built from the photo's own pixels.
- **Behind the houses.** The invented ones have backs now, with windows, doors, stairs and sheds. They are made up; the photo shows none.
- **The awnings.** The invented ones fall 31 to 39 degrees like the café's, let down differently far, some rolled up, no hem under 2.0 m. Under the jewellers', which hangs at eye height in the photo too, the visitor stoops a little (`stoop` in `main.js`).

## Walking against things

People stop 0.9 m from walls, 0.55 m from cars and 0.42 m from posts. Whoever is set down nearer can step out but not further in. Pushing on into a wall turns the view along it after 0.7 s, up to 38° a second, and stops 14° short of it.
All of it is in `main.js`: `room`, `step` and `along`.

## What still gives it away

- **Shaded fronts** are still blacker than the photo's. Four of them have 19.2, 16.2, 16.8 and 14.0 % nearly black (23.8, 18.8, 19.4 and 16.7 after the eighth pass), the photo 8.9 %. What is left is panes and the undersides of cornices.
- **Drawn bricks on the right front** are at some spots up to a third lighter than the photo, whose spots there lie partly in shade.
- **The cream front's door** has lost the chips near its foot that it had before. Not put back.
- **The brown house's bricks,** over the bar, are the photo's and blur from right below. The drawn ones are redder, so changing over would change the colour.
- **Red wood in the sun** is still a little darker near by than from across the street.
- **Small letters on signs:** `on draught` is frayed, `Highlander BEER` is soft, and `DR.`'s lines in the turret's windows can't be read; the photo has no more.
- **Awnings at about 5 m:** photo and drawing change over there. Their folds are drawn, not real geometry.
- **Rooms behind the glass** are fuller and lit from the street, but still look modelled when one's nose is at the pane.
- **Invented fronts repeat their source.** Some houses have straight window heads now, but on the others the same arches come back in another colour, and smear a little from right below. The three painted signs come round again.
- **The HARDWARE sign** runs across a bricked-up window, and from the crossing its first letter seems to stand in a dark box (`v9-la-6`).
- **The far end of each street** is pale. Crowns end in loose twigs now, but from close by the leaves are still like cut paper, and at the south end a branch runs through a downpipe (`v9-p-6`).
- **Soft shadow edges on posts** show a fine hatch from under a metre.
- **Cars:** their paint is dull and dusty now and their lines hold, but the shapes are still simple and smooth. Very much enlarged, the short bright strips on a bonnet's side have a toothed lower edge.
- **The MOOSE window from more than 7 m** has blue writing across the letters. That is the photo itself, a neon `Bar` behind them. Nearer than that the drawn letters take over at once.
- **The far people are flat** and always turned to the visitor. Neither they nor the trees darken when a cloud's shadow passes over them. The photo's own men go indoors within 7 m.
- **Guessed:** the word on the side wall. The photo shows only its end.
- **Not worked on:** the iron crown's pattern is not the photo's; a few wires lie some pixels off; trees seen from beneath; the tip of the long pole's shadow breaks into dashes.

## Checks

Run with `bin/eyes.mjs` on a Mac, in Chrome without a window, and in Safari on a simulated iPhone (six views). No errors in the final runs.

| what | after the ninth pass | now | limit |
| --- | --- | --- | --- |
| triangles, whole town from the south end, wide window | 856,000 | 883,000 | 1,500,000 |
| draw calls, same view | 77 to 78 | 78 | 250 |
| shaders | 36 | 36 | |
| ready, every shader unseen | not measured | **not measured** | 10 s |
| ready, opened before | 1.4 to 1.8 s | 1.5 to 2.1 s | 10 s |
| ready, Safari on the simulated iPhone | 2.2 to 2.6 s | 2.2 to 3.0 s | 10 s |
| frames a second | 120 | 120 | 60 |
| textures, worked out by the page from their sizes | 215 MB | **215 MB** | 215 MB |
| Safari, the page's memory once it is open | 180 to 228 MB | 185 to 240 MB | 350 MB |
| Safari, the page's memory at most while loading | 584, 621 and 630 MB, in 2 of 3 runs over the limit | **641 and 620 MB, both over the limit** (nearly the same code: 625 to 648 in seven runs) | 600 MB |

The triangles were counted from `-5,1.65,160,0,0`. **The textures are full:** the next picture has to replace another. The graphics process holds about 217 MB more, 316 at most.

**The most while loading** depends a good deal on when Safari clears up, so one run says little: take several. It is reached while the patches of light are laid out (`chart()` in `light.js`). Whoever wants it lower has to begin there, or build less town.

**The first opening** was last measured in the fourth pass, at 4.5 to 4.8 s. There are more and longer shaders now, so it may be slower.

`gauge.js` is a meter for checking and nothing a visitor sees: four numbers per spot after a view (the angle's `wide`, 0 if not wanted, must stand before them) print the colour there and the photo's. `mould.js` makes the real mouldings.

## Not tested

These could not be tried with the tools here, so try them first on the phone:

- **Locking the phone and coming back,** on a real one. In the simulator a lost surface and a hidden page were set off by script. Not tried at all: turning the phone, the address with `?lose` typed in, the wait for a touch after three losses.
- **Whether a real iPhone keeps the page open** at some 620 to 650 MB while loading.
- **How stooping under the jewellers' awning feels.** Start at `-17,-43.4` and walk straight ahead.
- **How turning along a wall feels.** In test walks it works (`v7-t1-1` to `v7-t3-1`: slantwise and head on, always 0.90 m from the wall and on along it). Nobody has done it with a thumb, so whether it helps or feels like being steered is
  open. If it is a nuisance, `along` in `main.js` is the place.
- **A real iPhone.** The simulator shows that Safari draws the right picture, not how fast. Look first at the corner from the crossing, then up the right street from `-5.5,-62`, then nose to the café window.
- **Things in motion:** the change from photo to drawing as one walks up, above all the awnings at 5 m and the café's awning in the first steps away from the photo's place; the men's stride, the dust, the lens opening in shade. All of it was
  judged from rows of still pictures.
- **Sound.** Nobody has heard it. It was run and measured without a loudspeaker. The numbers to turn are in `buildEars` in `walk.js`.
- **The people as one steps out of the photo.** They appear during the opening glide, which was not looked at.
- **Cloud shadows passing.** One thin one was seen, in a still picture.
- **The slower way of comparing depths** on a real chip: it never had to act here.
- **The safety net on a phone that really is slow.** It was tried with a made-up load only (`?slow`), and not with a phone that gets hot and slows down by and by.
- **A real finger** on the waiting photo. Try it first: put the left thumb down before the world is there, push it up a little and hold it; the glide should set off by itself and go over into walking. The right thumb may look round meanwhile. So far only made-up fingers have done it, in Chrome (round 101). Also the fade out of the drifting photo, and **the Home Screen** (full screen, icon).

`halt.js` was a probe of the eighth pass; it is one line of comment now, nothing loads it, and it can be deleted (the ninth pass was not allowed to delete files). `probe.js`, `tex/gravel.jpg` and `tex/road.jpg` were found to be unused in the fifth pass and can probably be deleted. `build.log` is the working session's own log and no part of the world: keep it out of anything that is
published.
