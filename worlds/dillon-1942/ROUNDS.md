# Rounds

*Rounds 44 onwards are the third pass, made from `NEXT.md`. 44 to 51 were written as they were done; 52 to 59 were written up together at the end, from working notes and the pictures. The old views are `shots/v3-old-a-*`, `-b-*`, `-c-*`.*

*Rounds 60 onwards are the fourth pass, also from `NEXT.md`. Its old views are `shots/v4-old-a-*` to `-d-*`. All costs are `eyes.mjs cost` in milliseconds, compared only within
this pass: on the day it began this Mac was about 30 % slower than on the day `NEXT.md` was written.*

*The eight views, always in this order: photo / `-9,1.65,-24,-45,5` / `-8,1.65,-24,90,3` / `-9,1.65,-38,-35,-6` / `-40,1.65,-24,-60,3` / `-8,1.65,-24,-45,-55` / `-17.4,1.75,-39,-90,0` / `-5.5,1.65,-62,-150,2`.*

*Rounds 65 to 71 were written up together at the end, from working notes, measurements and the pictures.*

*Rounds 72 onwards are the fifth pass, again from `NEXT.md`. Its old views are `shots/v5-old-*`.*

*Rounds 78 onwards are the sixth pass, once more from `NEXT.md`. Its old views are `shots/v6-old-*`. By mistake eleven of them were overwritten during round 82: `v6-old-b-1` to `-4`, `v6-old-c-1` to `-5`, `v6-old-d-1` and
`-2` no longer show the world before rounds 78 and 79, but before round 82. For those two rounds only `v6-old-a-*`, `-b-5`, `-b-6`, `-c-6`, `-d-3` to `-6` and the `v5-*` pictures are left to compare with.*

*Rounds 84 onwards are the seventh pass, from `NEXT.md` again. Its old views are `shots/v7-old-*`. New for checking: `gauge.js`, a meter. A view with four more numbers per spot after its angle (place, and half the width to
measure over) makes `shoot` print the colour on the screen there and the photo's at the same spot. The numbers below are such readings, red, green and blue from 0 to 255.*

*Rounds 90 onwards are the eighth pass, from `NEXT.md`. Its old views are the `shots/v7-*` pictures, and `shots/v8-old-*` for what was photographed again before it was changed.*

*Rounds 94 onwards are the ninth pass, from `NEXT.md`. Its old views are `shots/v9-old-*`.*

*Rounds 98 onwards are the tenth pass, a short one, from `NEXT.md`. Its old views are `shots/v10-old-*` (cars), `v10-ink-old-*` and `v10-cafe-old-*` (letters), `v10-glass-old-*` (shop windows). Written up together at the end.*

## 102. The end (`shots/v10-n-*` to `v10-z-*`, `v10-s1-*` to `v10-s12-*`)

**The two rows up to the café:** to the corner `v10-n-1` to `-6`, to the red front `v10-o-1` to `-6`, to the café's window on that side `v10-p-2` to `-5`. Nothing lost by eye. In them one more double word turned up, see round 99. **The photo's own view:** `v10-z-1-compare`, as it was.
**The six pictures of `NEXT.md` again:** `v10-q-1` to `-6`, and after later changes `v10-z-2` to `-4`, and the cars in their last state `v10-y-1` to `-5`. Two test walks (`v10-z-5`, `-6`) went where they should.

**Cost,** nothing else running: 0.79 / 1.27 / 1.23 / 1.54 / 1.07 / 0.75 / 1.13 / 1.63. Nose to the café window is dearer by 0.14, for the softer reflection; the rest is within the 0.1 by which two runs differ, the street to the east cheaper. Earlier the same morning the Mac was up to a fifth slower, and the last view stood
at 2.13 then; since that run panes farther off than 14 m are read in a simpler way.

**Safari on the simulated iPhone,** no errors, ready in 2.2 to 3.0 s, 185 to 240 MB once open. **At most while loading: 641 and 620 MB for the finished world.** Seven more runs, with the same bands on finer bodies, gave 625 to 648. The ninth pass had 584 to 630, so it is some 20 MB worse on average, and over the 600 every time. How much
of that is this pass and how much the day can't be said: the old code could not be measured again.
Tried and taken out: bands with fewer steps, which leave less rubbish behind. That gave 595, 691 and 682, probably because Safari then clears up later. A lighter body mesh made no difference to be seen.

**Triangles** from the south end 883,000 (856,000), draw calls 78, textures 215 MB, shaders 36.

## 101. A thumb that comes too early (`shots/v10-thumb-a-*`)

`index.html` keeps count of what is down on the waiting photo: where it was put and where it is by now. `buildHands` in `walk.js` takes those over when the world is there: the stick from where the thumb was put down, the look from where it is. They are heard on the window now and not on the canvas, for a touch goes on
telling the element it began on. A look round during the glide is added to the view as the glide goes on, hardly at first, while it is still the photo, and wholly by the end.

Tried with two made-up thumbs, down before the world was there: the glide set off by itself, a turn of 28° made during it was kept, walking began 3.2 s after the world was ready, when the glide was over, at 1.5 m/s and in the right direction, and stopped when the thumb was lifted. The script for that is out again.
A thumb that is held quite still sets off the glide but does not walk: the stick has no direction until it is moved. **No real finger has tried any of this.**

## 100. What shop windows give back (`shots/v10-glass-a-*` to `-c-*`; before: `v10-glass-old-*`)

1. **The black fan** was the parked car beside the spot where the panorama of the street had been taken, 2.7 m off, drawn out over road and houses. Softening alone left a soft black fan (`v10-glass-a-2`). Three of the five spots are moved, so that none is within five metres of a car (`STANDS` in `plate.js`): now a road
   and a row of fronts stand in the glass (`v10-glass-c-1`).
2. **Teeth along the edges** were the picture's own points. Panes nearer than 14 m read it through a smooth curve now, at least 30 % of it as broad tone, and a thin veil of light lies over all of it, so nothing is quite black.

## 99. Letters read twice (`shots/v10-ink-a-*` to `-c-*`, `v10-cafe-a-*`; before: `v10-ink-old-*`, `v10-cafe-old-*`)

The photo gave way to the drawing spot by spot over a metre and a half. The lettered windows of the left front now change all at once, within 20 cm, when one is 6.9 m from their middle (`PANES` in `plate.js`): Lobby Bar, MOOSE, the barber's, ROOMS, and the window left of the door at the corner. The drawn letters lie on the
photo's own now, so the change moves nothing. For that some words were set right: `Bar`, not `Beer`, under MOOSE, and `24 Hour SERVICE Tables` at the corner, where red `Booths and Tables` had been made up.

From more than 7 m MOOSE still has blue writing across it: that is the photo itself, a neon `Bar` behind the letters.

## 98. The cars (`shots/v10-a-*` to `v10-e-*`, `v10-bonnet-*`, `v10-s-*` to `v10-w-*`; before: `v10-old-*`)

1. **The strip along the waist, the seams of the doors and the bonnet's lines** are bands of the paint itself, laid on the body's real facets and drawn by the shader (`band` in `cars.js`, `vLay` in `plate.js`). No dashes, and the seams are thin and soft. The waist is a pressed bead in the paint; only the pickup has a bright strip.
2. **The strip down the middle of the bonnet** went on looking like stitching: two pixels wide, it had the sky in one and the dark road in the next. Its surface now counts as nearly flat and leans forwards a little, so it is one light line (`v10-u-2`; before `v10-bonnet-1`).
3. **The black teeth under the doors:** an apron closes the gap between running board and body, and the board has one ribbed mat instead of six strips.
4. **Paint:** white is warm and duller, with a trace of sky on what faces up, road colour on what faces down, soft shade under the waist and round the wings, dust along the sills and behind the wheels. The dark cars have the same shade and dust.
5. The bodies were first built finer (60 by 48, then 48 by 44). That did nothing one could see, and they are back at 42 by 44, as before.

## 97. The end (`shots/v9-n-*` to `v9-q-*`, `v9-s1-*` to `v9-s3-*`)

**The ways up to the café again:** to the corner `v9-n-1` to `-6`, to the red front `v9-o-1` to `-6`, to the café's window on that side `v9-p-2` to `-5`. Nothing lost by eye. **The photo's own view:** `v9-p-1-compare`, as it was.

**Cost,** nothing else running: 0.72 / 1.27 / 1.39 / 1.53 / 1.00 / 0.76 / 0.99 / 1.57. The street to the east is dearer by 0.16, the others are as they were or a little cheaper.

**Safari on the simulated iPhone,** three runs of the finished world: 584, 621 and 630 MB at most while loading, 180 to 228 once open, ready in 2.2 to 2.6 s. That is what the eighth pass had (578 to 629): about 600, and not reliably under it. Textures went from 214 to 215 MB, which is
the limit.

`halt.js` is loaded by nothing and should have gone, but deleting files was not allowed in this session. It is still there, one line of comment.

## 96. Turning round at the start (`shots/v9-ka-*`, `v9-kb-*` from `-8,1.65,-24`; `v9-la-*`, `v9-lb-*` from the middle of the crossing; before: `v9-old-*`)

Two full circles of upright pictures, every 30 degrees. The five things that most said "drawn by a computer", worst first:

1. **Trees on the lot like clumps of paper.** Their crowns end in small twigs now, with softer edges, and the shaded side is lighter (`v9-m-3`; before `v9-old-t-*`). The twigs have dice of their own: on the common dice they moved everything after them.
2. **Flat slate panes upstairs.** More blinds, at different heights, and lighter ones. Nearly black, of all but the sky, in the same four views as in round 93: 23.8 / 18.8 / 19.4 / 16.7 % before, **19.2 / 16.2 / 16.8 / 14.0 %** now (`v9-q-1` to `-4`). The photo has 8.9, so it is better and still not
   the photo's.
3. **The same arch on house after house.** About two in five of the wider two-storey houses have straight heads now: some with windows in pairs under a stone lintel, some with single ones under bricks on end (`v9-y-2`, `v9-y-5`, `v9-la-3`). The first lintels had the copings' orange stone and looked like
   pine planks; they have a greyer one of their own (`M.lime`). A shadow of the turret came out as dark half-moons on red walls; that piece of the photo is cut narrower.
4. **The two plain side walls by the lot.** Stains under the sills, rust below the stovepipe, the pale outline of a shed that once leaned there, and four uneven wall anchors instead of five in a row (`v9-m-1`, `v9-m-3`).
5. **Far trees as flat grey shapes.** Lighter in the shade, with a looser edge.

## 95. A slower phone (`slow.js`; `shots/v9-slow-*`)

`index.html?slow=22` makes every picture cost 22 ms more on the graphics chip at full sharpness, and a quarter of that in the script. How to write other loads stands at the top of `slow.js`. Without the address the file is not even loaded. Everything here was seen in Safari on the simulated iPhone.

| load | what the net did | pictures a second | walking |
| --- | --- | --- | --- |
| 22 ms, the net as it was | settled at 1.35 | 55 to 58, so three or so lost every second | 1.500 m/s |
| 22 ms, mended | 1.10, up to 1.30, and stayed there | 59 to 60 | 1.500 m/s |
| 22 + 5 ms, only from second 4 to 7 | 2.00, 1.20, then 1.45, 1.70, 1.95 by second 25 | | 1.502 m/s |
| 70 + 48 ms | 0.80, the lowest step | 14 to 16 | 1.504 m/s |

1. **It stayed a step too sharp.** The net measured the cost and didn't notice single lost pictures. If more than 3 in 100 come late for three spells of 1.5 s, it goes down by 0.1 now and waits at least a minute before it tries again (`rough` in `pacing`, `main.js`).
2. **Walking** is reckoned in steps of at most 0.05 s, so slow pictures don't make slow feet. A single hiccup still can't throw the visitor forward.
3. **The lowest step** is soft, but nothing breaks up (`v9-slow-d-2`).

The first four runs had their numbers forced in the code. In a fifth the page gave itself the address `?slow=22`, and that works too: 1.00 after 3 s, 1.25 after 11 s, 58 to 60 pictures a second (`v9-slow-e-1`, `-6`).

## 94. Awnings that hang (`shots/v9-a-*` to `v9-c-*`; before: `v9-old-*`)

The invented awnings are fastened higher and are less deep, so they fall 31 to 39 degrees, sag a little and end in scallops as the café's do. No hem hangs lower than 2.0 m. How far they are let down differs from house to house, and some are rolled up (`furled` in `cloth.js`): the first roll looked like a
grey pipe and is made of the awning's own cloth now. The folds in the cloth looked like wood grain near by; they run straight down now (`v9-y-4`). The variation comes from where a house stands and not from the common dice, because one throw more builds another town.

## 93. What the last look found, and memory once more (`shots/v8-o-*` to `v8-z-*`, `v8-s11-*`, `v8-s12-*`, `v8-lose-*`; before: `v8-old-tr-*`, `v8-q-*`)

1. **The jewellers' awning** did hang before one's eyes at its end; round 92 first said otherwise. The visitor stoops under it now, by about 13 cm at the most measured, from a step before the hem to a step behind it (`stoop` in `main.js`; `v8-t-2`,
   `v8-t-3`). It holds for any awning in the photographed block that hangs that low. Seen in test walks only.
2. **Chips along the red boards' edges** (`v8-o-4`, `v8-o-6`) were greenish and came at even distances. Fewer now, and in the tone of old wood (`v8-p-1`).
3. **Black panes in the shaded fronts.** In shade a pane gives back a little more of the street before it. Nearly black, of all but the sky: 28.2 / 21.3 / 23.9 / 20.4 % before, 23.8 / 18.8 / 19.4 / 16.7 % now; the photo has 8.9
   (`v8-q-1` to `-4`, `v8-r-1` to `-4`). Better, still far from the photo.
4. **Trees:** the side away from the sun was black. Leaves there get some green light from their neighbours (`v8-old-tr-4`, `v8-tr-4`). Their outline is as it was.
5. **Memory.** Three runs in a row reached 652, 654 and 648 MB, over the limit of 600. Two things were changed: the lists for the light are made one after another and let go at once, and the leaves' own copies go when the graphics chip has them.
   Seven runs since: 578, 582, 608, 615, 594, 599, 629. **So it is about 600 and not reliably under it.** The most is reached while the patches of light are laid out: up to the finished town it was 506, up to just before the baking 581 (one
   run each). Tried and taken out, because no better: one list written over another (607, 627, 597), room for all patches from the start (626, 613, 613), prompting the browser to clear up (570, 596, 603).
6. **Losing the surface,** by the page's own test code, switched on for one run without its address: the page loaded itself anew and was ready again (`v8-lose-1` to `-6`; seven seconds lie between the first two pictures, one or two between the
   others). The checking script sets its own view, so this run says nothing about the place one comes back to; that was seen in the trials of round 90.

**The way up to the red front again:** `v8-o-1` to `-6`, and to the café's window on that side, `v8-z-2` to `-5`. Nothing lost by eye. **The photo's own view:** `v8-z-1-compare`, as it was.

**Cost,** nothing else running, after the last change: 0.77 / 1.27 / 1.23 / 1.53 / 1.07 / 0.79 / 1.08 / 1.66.

## 92. A second walk, elsewhere, and the ten worst things on it (`shots/v8-w1-*` to `v8-w10-*`, `v8-j-*`; after: `v8-b1-*` to `v8-b3-*`, `v8-f-*`, `v8-g-*`, `v8-i-*`, `v8-n-*`)

Some sixty upright pictures round the other corners, over the lot, up the right street and back, along both sides of the left one, up, down and back. At least six of them stood inside a house or a car, where nobody can go, and don't count. Worst first:

1. **The backs of all invented houses were bare boxes** (`v8-w6-6`, `v8-old-b-*`). Each has a back now: windows, some barred, some bricked up, a door with a step, a gutter with its pipe, a coping, behind some a wooden stair or a shed, bins and
   crates (`rear()` in `town.js`). They are made up; the photo shows none. Drawing them costs 1.0 to 1.2 ms.
2. **A sharp wedge straight overhead** (`v8-w6-1`): the paler side of the sky ran up to a point at the zenith. It ends well below now (`v8-b1-5`).
3. **Lilac smears down the far block** from across the street (`v8-w10-1`, `v8-old-f-*`): a few of the photo's pixels, drawn out. It hands over to the drawn houses sooner (`v8-f-3`). From the photo's own place nothing changes.
4. **Eight parked cars stood on the pavement**, the white one in front of a pole (`v8-w8-1`). They stand at the kerb now. One of them is close by in the eighth standing view, which it was not before.
5. **The invented awnings hung lower than one's eyes**, their hems at 1.54 to 1.70 m, so that one walked through the cloth. They hang at 1.95 m or more, and flatter (`v8-f-6`). The jewellers' own was left alone here: see
   round 93.
6. **Brick like corduroy on the right front, seen aslant** (`v8-old-f-2`). Drawn bricks take over sooner. That was tried in round 89 and taken out because the wall went patchy; it did so again, 154,127,109 where the photo has 180,143,118. This
   time the drawn wall was evened and lifted too: 179,136,110 at the same spot (`v8-n-1`). At others it is still up to a third lighter than the photo, whose spots there lie partly on shade.
7. **The pavement ended at the crossing in a square block** (`v8-w7-2`). Two corners are rounded, as the photographed one is.
8. **Brick in blurred squares** on the lot's wall at 4 m (`v8-s3-3`): single bricks are drawn from twice as far off (`v8-w1-1`).
9. **The shaded fronts** were looked at straight on (`v8-j-*`): their black is panes and the undersides of cornices. The panes: see round 93.
10. **The trees** near the ends of the streets have leaves like cut paper from close by (`v8-w4-5`), a little mended in round 93, and **the same arches** still repeat, which was not mended.

The backs and the pavement brought the textures to 217 MB. Faces that lie against a wall are no longer built, and light on houses beyond 40 m is worked out at points 5 % further apart: 214 MB.

**The way up to the corner again:** `v8-k-1` to `-6`; nothing changes its colour, shape or nature. The photo's own view is as it was (`v8-h-1-compare`).

**Cost,** nothing else running: 0.76 / 1.19 / 1.16 / 1.53 / 1.03 / 0.77 / 1.06 / 1.64.

## 91. Small things at arm's length (`shots/v8-s1-*` to `v8-s3-*`, before: `v8-old-s1-*`, `v8-old-s2-*`, `v7-d-1`, `v7-e-1`)

1. **Chipped paint** came evenly along every edge because one noise with one size made it. Now a second, slow one says where paint lets go at all, more so at the height of hands and near the ground, and the chips in it are of every size.
   Whole boards are bare of them.
2. **Wiping arcs:** two sweeps at most, a hand wide, gone after an arm's length, and only where light rakes over the pane.
3. **Rooms.** A room wider than its picture went on as its own mirror image; behind the lunch counter there are groceries now, and the other two run back into the dark. Light falls in through each pane, slants, widens and dies away. Five
   stools for seven, cups in uneven piles, things pushed about on the counter, a newspaper, a broom. A little sharper than before.
4. **Brick with paint left on it:** one firing for the whole wall, and what differs is what is left on it.

## 90. Memory, and coming back (no pictures; measured in Safari on the iPhone simulator)

1. **Memory.** The page's own process held 440 MB and 911 at most while loading. Finished parts of town are folded into plain lists at once (`fold.js`), light keeps its 146,000 patches in lists instead of objects, big buffers are given back as
   soon as the graphics chip has them. Now about 200 stay, and three runs reached 621, 572 and 571 (later ones up to 654: see round 93). Safari lets its heap grow to about twice what is live, so the most follows from what lives. Ready in 2.1 s for 2.7.
2. **Coming back** (`back.js`). When the page is hidden it keeps the last view as a picture and notes the place; when the surface is lost it opens anew behind that picture, in the same place, looking the same way. After more than three losses
   in a minute it waits for a touch. `?lose` in the address loses the surface once, 5 s after opening; without it nothing happens.
3. **Hands and sound.** Turning the phone, hiding the page and the last finger leaving all stop the walk; sound sleeps with the page. Second and third fingers, tried by a script, made nothing jump.
4. **Not tried:** a real iPhone, turning the phone itself, the wait for a touch, the sound by ear.

## 89. A visitor's way, and the ten worst things on it (`shots/v7-wa-*` to `v7-wl-*`, after: `v7-va-*` to `v7-vd-*`, `v7-x*-*`, `v7-y*-*`)

Thirty-six pictures from the crossing to the café, along the cream front, up the left street, back and up the right one. The ten worst things, worst first, and what became of them:

1. **A green-black patch on the brick pier by the bar.** It was the photo's awning and its shade. Away from the photo's own place the pier is its own brick now.
2. **Bricks on the right front like corduroy** from below. Not the photo's slant, as I first thought: the test for "hidden from the camera" was too tight on slanted walls, and every other strip failed it. It has more slack now. My
   first cure, drawn bricks from further off, made the wall patchy from 10 m (`v7-y2a-1`; the photo's is an even orange) and was taken out again (`v7-y4a-1`).
3. **Blotched letters on the hanging signs.** The ripples of enlarging are smoothed before the edges are drawn up, and enamel is one red and one white. `PHEASANT` is sharpened too. Better, not perfect: `on draught` under Schlitz is
   still frayed, and `Highlander BEER` was not touched.
4. **The café's corner,** `C A F` pale beside a dark `E`: the photo has the lamp post before them. That awning is drawn as soon as one leaves the photo's place, all of it at once; other cloth lets go of the photo at about 5 m, before it
   blurs. The panes of the corner and the right front also let go sooner: they had red posts and a white blotch in the glass, out of place (`v7-y4c-1`, after: `v7-y5a-1`).
5. **Trees like grey cut-outs before a wall of fog.** The haze is a little over half of what it was. The far end of a street is still pale.
6. **The plain side wall by the gap.** Its red is the photo's, its plainness was not. From the photo's own pixels it has a parapet, brick teeth between two ledges, a sunken panel, a vent, an iron arm with a lamp, and what is left of a
   painted word. The photo shows only its end, something like `URANT`; that it says `RESTAURANT` is a guess.
7. **Varnish striped like a zebra.** Bare wood comes through softly and only half way.
8. **Black hexagons round the car windows.** The rubber is a third thinner and follows the round corners.
9. **Lamp posts bare from near by.** A small iron door, two straps, on some a scrap of a bill. Their rust lay in stripes, because it is laid round a post by the way it faces and flat sides face one way; they are very slightly rounded to the
   light now. Chipped paint was tried first and made them birch trunks (`v7-x6a-1`).
10. **The same cornice again and again.** Invented fronts have five kinds of top now: the cornice, a lower one, a stepped gable, piers, or brick teeth under a coping. The arches still repeat.

**The rows again,** after the last change: `v7-za-*` to `v7-zc-*` up to the corner, `v7-zf-*`, `v7-zd-*`, `v7-ze-*` up to the red front (before: `v7-old-ap-*`, `v7-old-aq-*`). Judged by eye, nothing changes its colour, shape or nature on
either. The photo's own view is as it was (`v7-za-3-compare`).

**Cost,** after the last change, nothing else running: 0.75 / 1.25 / 1.14 / 1.30 / 0.98 / 0.73 / 1.01 / 1.53. Textures 214 MB, 36 shaders, 756,000 triangles and 77 draw calls from the south end.

## 88. Light in the other streets (`shots/v7-h1-*`, `v7-h2-*`, `v7-cl1-*` to `v7-cl4-*`, before: `v7-old-h1-*`, `v7-old-h2-*`)

1. **Shade on the far fronts:** wood and brick get about a fifth more light, and what is dark over the shops comes up from black, red wood staying red. `gauge.js` counts now how much of a picture, sky left out, is darker than .08. By
   that count the photo has 8.9 % (`NEXT.md` says 13; it was counted another way, so only before and after can be compared). Four views went 12.2 → 11.5, 9.7 → 9.0, 20.7 → 19.9 and 7.4 → 7.1. Those are small steps: what is left is
   mostly panes, which were to stay black.
2. **Cloud shadows** are half as deep (.38 for .76), soft at the edge, and come only now and then; for the first 70 seconds none within 105 m. The first setting was so seldom that seven moments in eight minutes showed none, so it was
   widened. After that one of the four moments opened had a thin shade over the near road (`v7-cl3-2`, at 170 s).

## 87. Pavement (`shots/v7-s1a-*`, `v7-s1b-*`, before: `v6-aq-4`)

Neighbouring slabs differ by a third of what they did, and of a hundred only about six are an odd one, dark or pale (it was twenty-six). The chessboard is gone; cracks, joints and stains carry it.

## 86. The panes over the shops (`shots/v7-u1a-*`, `v7-u1b-*`, `v7-u1c-*`, before: `v7-w4c-1`)

1. **Each pane is its own:** blue-black, dust thick at the foot and in the corners, some run with rain, one in five dull all over, across some a soft slanting gleam. Drawn, not taken from the photo; from across the street the left
   front still wears the photo's own panes.
2. **The figure with its arms out** was a telegraph pole bent by old glass. The poles are left out of what the windows mirror. Nothing else about the reflections changed.
3. Seen on the way and not mended yet: bricks high on the right front look woven when seen slantwise from below (`v7-u1c-2`).

## 85. Nose against the wall (`shots/v7-w1-*` to `v7-w4*-*`, before: `v7-w1-*` for glass and wood)

1. **The lines like those on a map** were two things: crooked cells drawn along the middle of a noise, which are gone, and the shaded rim of flaked paint, which reached far beyond any chip and now keeps to it.
2. **People stop 0.9 m from walls**, 0.55 m from cars and 0.42 m from posts (it was 0.28 m from everything). Whoever is set down closer can walk out but not further in; before, they could have walked through the wall.
3. **Pushing on into a wall** turns the view along it after 0.7 s, at up to 38° a second, to the side they lean to, and stops 14° short of it. Never while the other thumb is turning. The `walk:` views go through the same code: three walks
   ended 0.90 m from the wall and went on along it (`v7-w2-*`). Not tried with a thumb on a real phone.
4. **Wood** has splits two or three millimetres wide with an edge to them, where there were soft dark wedges a centimetre wide; bristle marks; and nail heads, some weeping rust.
5. **Glass** was so clean that it wasn't there. From an arm's length the street stands in it now, but for one's own shade, with wiping arcs, dried drops and finger marks. The first drops looked like flakes and the first finger marks like
   rings (`v7-w4b-*`); both were drawn again (`v7-u1a-*`).
6. **Brick** bore it already and was left alone. Not perfect: the soft edge of a shadow on a post shows a fine hatch, and the rooms behind the glass still look modelled.

## 84. Walking up to the fronts (`shots/v7-m0-*` to `v7-m4-*`, `v7-n1-*`, `v7-cr-*`, `v7-lb*-*`, `v7-inv*-*`, before: `v7-old-ap-*`, `v7-old-aq-*`)

Measured after 1 to 3, before 4 and 5: 0.75 / 1.25 / 1.22 / 1.44 / 1.00 / 0.75 / 0.88 / 1.61.

1. **Shade and sun are learnt apart** from the photo for each painted piece. Red wood in the shade of the left front was 31,19,28 from 12 m and 57,39,39 near by; now 35,24,31 and 38,26,27 (photo 35,24,30). Its sunlit foot goes
   101,66,72 → 90,65,68 → 88,64,67 (photo 101,66,73): still a little darker near by.
2. **Real profiles** (`mould.js`) for the shop cornice, the sill, tile and dado under the café's windows, the fluted posts, and the turret's ringed and ribbed underside. The cornice reads 99,69,66 at 12 m, 94,64,61 at 8 and
   90,61,58 at 6 (photo 99,71,70).
3. **The awning's side by the corner** is drawn, not smeared.
4. **Invented fronts:** their posts and rails take their colour from the piece of photo they wear, in full. A warm white post is 254,239,199 at 13 m and 252,236,201 at 2 m; it used to turn khaki. The shaded front was only looked at.
5. **The brown house:** three real windows under arches in place of a flat print (one was missing, where the lamp post hides it in the photo), its own bricks, the lantern as an object on its scroll. The bar's yellow wall ran on over a
   brick pier at its left end, and the neighbour's window was a print on brick. Its bricks behind the lamp post are 102,77,64 from 12 m and 95,71,55 from 7: steady, but darker than the photo's (130,100,77).
6. Not perfect: the letters C A F over the corner door are softer than the E. The mustard post dulls from 213,138,3 to 186,126,25 at 7 m. A green-black shadow from the photo still lies on the brick pier, seen from across the street.
   The cream front showed no jump by eye, but cars and a sign stood before the measured spots, so its numbers prove little.

## 83. Life, checked again (`shots/v6-run1-*`, `v6-run2-*`, `v6-fly-*`, `v6-lean1-*`, `v6-kerb2-*`, `v6-end1-*`, `v6-end2-*`, before: `v6-old-lean-*`, `v6-kerb1-1`)

0.69 / 1.27 / 1.29 / 1.26 / 0.98 / 0.73 / 0.83 / 1.50. Memory 214 MB. This is how the pass ends.

1. **Towards the men at a run** (4.5 m/s, with a runner put in for the test): the last was gone at 26.9, 28.7 and 23.7 m. At a walk 30.2 m.
2. **Sound** was run and measured without a loudspeaker, one sound at a time over the wind. No errors. Above 700 Hz, where the wind is thin, a screen door at 26 m did not rise over it at all; it is about twice as loud as
   the wind now and lost in it at 60 m. The flutter is a little louder too. The sparrows' twitter and the car far off were not measured, and still nobody has listened.
3. **Sparrows** do fly up when one comes near (`v6-fly-2`), and the dust shows as a pale drift over the far kerb (`v6-fly-4`).
4. **One man leans** against the front by his door instead of standing beside it (`v6-lean1-1`, ten times enlarged).
5. **The red kerb** on the right street flickered in a fine hatching: its paint lay in the very plane of the stone. An old fault, put right in `main.js`.

## 82. Corner posts, bare walls, chrome, the barber (`shots/v6-p1-*`, `v6-p2-*`, `v6-q1-*`, `v6-c1-*`, `v6-c2-*`, `v6-pole1-*`, before: `v6-old-p-*`, `v6-old-c-*`, `v6-old-d-*`, `v6-old-pole-*`)

0.70 / 1.27 / 1.25 / 1.23 / 1.01 / 0.73 / 0.81 / 1.54. Memory 214 MB, of 215 allowed: the next picture has to replace another.

1. **Corner posts** were a strip of photo drawn out over 70 cm, smooth and round. Their sides are painted matchboard now, with a joint every 11.5 cm. On the first try every window rail got joints too (`v6-p1-3`); only the
   deep side of a post is marked for it now, when it is built.
2. **Bare walls beside a gap:** the one that faces the crossing has a worn painted sign (three, in turn: flour and feed, overalls, root beer; all invented), the one opposite a stovepipe on straps. One picture, one mesh.
3. **Chrome:** the strip on the bonnet stopped short of the one down the nose; it is one piece now. Thin rods fell into dashes because each pixel mirrored either sky or road; they take the middle of the two now, and rust pits
   finer than a pixel are left out. The black louvre lines on the bonnet's side can still look dotted from 5 m.
4. **The barber's pole** is bleached, streaked and chipped. **The varnished door** has gone grey where rain and shoes reach it and dark at the height of the latch. Its grain still runs upright on the cross rails.
5. **Cloud shadows**, looked at again, could not be seen at all: the pattern hardly ever rose high enough. They are more frequent, deeper and faster now, about 5 m/s. Only seen with time run ten times as fast (`v6-cl6-1` to `-6`).
6. Not done: creeper, a billboard, patches in the brick.

## 81. Life (`shots/v6-l1-*`, `v6-l2-*`, `v6-walk-*`, `v6-bird2-*`, `v6-gust5-*`, `v6-shy2-*`, `v6-cloud-*`)

0.70 / 1.26 / 1.22 / 1.30 / 0.98 / 0.74 / 0.86 / 1.52. Memory 212 MB.

1. **Five people**, besides the photo's own three men, made of those men's pixels: cut out, dyed, given other hats and heights, lit for their side, with their own outline as shadow. The third man's hidden leg is his other one,
   turned round. They come out of real doors, stand or walk, and go in again. Whoever comes near sees them go in at the nearest door: walking up the left street, the man by the fence was gone at 23 m (`v6-shy2-2`). The
   distance at which they start is reckoned for a runner; tried in round 83.
2. **The walk** is the trousers cut down the middle, each half swung from the hip. In a row of pictures it reads as a stride (`v6-walk-1` to `-6`), so the walkers stayed.
3. **Seven sparrows** in twos and ones on kerb and gravel hop, peck and fly off at 6.5 m. At first they were orange, fat and stood in one another.
4. **Dust** is carried low across the road every half minute or so. The first version had exactly the road's colour and could not be seen.
5. **Cloud shadows** pass over the streets beyond 62 m from the crossing; as first made they could not be seen, see round 82. Trees and people there do not darken with them.
6. **Sound:** sparrows, a flutter, a screen door when somebody goes in. Made in the page, after the first touch, like the wind and the steps that were there. No test here touches the page or can hear,
   so at this point the code had never run; see round 83.
7. Broken and mended on the way: the clouds' `time` was declared twice for glass, and every pane showed bricks (`v6-gust3-*`).
8. **The last view is slower**, 1.52 against 1.21 at round 78. Switched off one at a time: the ground's big shapes 0.07, drawn boards 0.05, life 0.03, early hand-over of boards 0.03, clouds and cloth nothing. No single cause
   was found.

## 80. The ground from 5 to 60 m (`shots/v6-g1-*` to `v6-g4-*`, `v6-h1-*`, `v6-h2-*`, before: `v6-old-g-*`, `v6-old-h-*`)

1. **Big shapes first.** The picture of wear, already in memory, is read twice more at 131 and 67 m a side, turned: pale dust in sheets, dark where water or oil lay, from three to thirty metres. No repeat was seen from
   40 m up or along either street.
2. **Wheels** wear their tracks through the dust, engines drip along the middle of each lane and stand and drip by the kerb. Turning marks at the crossing show about twice as clearly.
3. **Pavements:** some slabs are old and dark, a few new and pale, with stains across the joints. Kerbs are cast in lengths of 1.83 m, each its own tone, with a joint between.
4. At first the edge of the dust was ragged at the scale of a metre and looked like camouflage close to (`v6-h1-1`). The big shapes lead now, and the raggedness is halved.
5. Not taken from the photo's own road: the shapes are drawn. Round the crossing they are held back a little, so that the photo's ground and the drawn one still meet.

## 79. Shade and brick (`shots/v6-b1-*` to `v6-b4-*`, before: `v6-old-c-*`, `v6-old-d-*`)

1. **Measured with a meter of my own**, whose scale is not that of `NEXT.md`: the photo reads .10 / .45 / 8 % on it, `v5-e-4` to `-6` .05 to .07 / .26 to .37 / 12 to 16 %. So only before and after can be compared.
   Darkest tenth / middle / share under .08: `-9,1.65,-60,60,3` .03 / .21 / 21 % became .04 / .26 / 17 %; `-9,1.65,-80,30,3` .04 / .27 / 16 % became .06 / .29 / 12 %; `-40,1.65,-25,150,3` .02 / .24 / 22 % became
   .03 / .31 / 18 %. Two of the three are still blacker than the 12 to 14 % asked for; much of that is panes and doorways, which were to stay dark.
2. **Wood and brick that never see the sun** get about 1.65 times the skylight, a little cooler. Panes, rooms, cars and the photographed block do not.
3. **Cornices in shade** were black because the photo's shadows under them were darkened a second time. Dark tones in copied pieces are lifted there, most above the shopfronts.
4. **Brick** was orange because the film's extra colour lay over a tile already short of blue. It has none now, and each wall has its own kiln: rose, yellowish or brown. A wall in shade went from 144,97,65 to 128,93,78, one in
   the sun from 140,91,58 to 140,94,75 (before a last step towards grey); the photo's has 179,123,98.

## 78. The real café and the cream front, close to (`shots/v6-a1-*` to `v6-a5-*`, `v6-b0-*`, before: `v6-old-a-*`, `v6-old-b-*`)

0.68 / 1.27 / 1.31 / 1.23 / 0.92 / 0.67 / 0.83 / 1.21, timed before the last changes to the cornice and the cloth.

1. **Drawn wood instead of the photo** on painted and wooden pieces, coming in between 9.5 and 6.5 m from the eye. Each piece takes its tone from 33 looks at the photo along its own middle, with the light of the
   photo's afternoon divided out, so a strip keeps the photo's colour and loses its shadows. The world's own soft shadow falls on it.
2. **Every piece knows its edges.** A second small map holds the distance to its four sides: light along the arris, a dark seam at the wall, dirt at the foot, chips on pieces wider than 5 cm.
3. The tone went on over bare wood too at first, which turned green under red paint; it goes on the paint before the wear now. CAFE on the post vanished between photo and drawing; it hands over with its post.
4. Both maps cover painted pieces only. Covering everything took the textures to 219 MB; it is 211 now.
5. **Striped awnings** hand over sooner, when a photo pixel is about 1.8 on the screen instead of 2.5: the stripes were smudged at 3 to 4 m.
6. The varnished door has a lettered card. A cream patch on the brown cornice is gone.
7. Left: the cream front at 8 to 10 m, seen very slantwise from the corner, is still a little smeared (`v6-a4-6`). The pole's reflection in the upper panes can still be taken for a figure (`v6-a5-6`).

## 77. Brick, canvas and small iron on the other streets (`shots/v5-n1-*` to `v5-aj3-*`, before: `v5-old-cloth-*`, `v5-t1-4`)

0.65 / 1.09 / 1.29 / 1.27 / 0.92 / 0.66 / 0.82 / 1.32, timed after everything below except the last shift of the letters of JEWELERS.

1. **Brick copied from the right front** was photographed at a slant, and its upright joints had run into streaks. On plain wall three looks at the photo, a third of a course apart, now give tone and stains without
   its courses, and bricks are laid afresh in that tone. Beside the arches the picture stays, still a little streaked. This did more for the other streets than anything else in the pass.
2. **The hoods over upstairs windows** were boxes standing on the wall, whose sides took their light from inside it: black strokes beside each arch. They are pressed out of the wall now, arched, with sloping edges.
3. **Canvas** has gathers with a light and a dark side, seams pulled open here and there, and a faded orange like the photo's instead of yellow. All drawn, no geometry. The same orange hides the yellow
   saw-teeth on the real awning, where the photo is covered.
4. **Small iron:** cellar gratings, letter slots, hinges, straps and a shoe on the downpipes, porcelain knobs with their pipe under some eaves. Gratings and downpipes were flat black at first; they are brown and grey iron now.
5. **The lens** opens a little further, to 2.7, before a front in full shade that fills the view. Any sky in the picture cancels that, or it would bleach.
6. **Life, very little:** curtains stir in some upstairs windows, and a newspaper lies by the kerb across the left street. Bent up the kerb it looked like a sign; it lies flat and askew now. No sparrows and no dust.
7. Put right: barbers' chairs buttoned in squares looked like traffic lights; tins in some windows had mirrored words; a telegraph pole in the wavy upper panes looked like a figure (the panes are calmer now, the
   pole can still be made out); the motorcycle's tyres were flat black, then too pale, now dark rubber.
8. **Right at a shop's glass** the room is lit about half as much again (`v5-ad1-1`). The lens stays shut at the café window, so the room had gone dim there. Nothing changes from 2.2 m away.
9. **Awnings on the right street** were photographed at a slant, and their letters are smeared from some 4 m. The painted ones take over there now, sooner than on the left street (`v5-ai1-2`, `v5-ah2-1`, before:
   `v5-ad1-3`). JEWELERS is laid letter by letter on the photo's like the others, measured in `look-v5-jewelers`; a first guess had stretched its J, and Safari's differently from Chrome's. Tried and taken back: handing over by distance, which left JEWELERS smeared (`v5-ag1-2`). In between, at 5 to 8 m, both show
   a little at once. Cloth now hands over by its rounded surface; by its flat pieces it had gone in steps.

## 76. Copied fronts from near by, and shade (`shots/v5-i1-*` to `v5-j2-*`, before: `v5-old-posts-*`, `v5-c1-3`)

0.65 / 1.09 / 1.29 / 1.26 / 0.87 / 0.67 / 0.78 / 1.24.

1. **Posts, rails and frames are drawn wood** as soon as the photo's few pixels would show. They are marked when they are built (`plain` in `copy.js`), and keep about the photo's lightness. The first try took too
   little of that and began too far off: cream posts looked like concrete.
2. **Upstairs windows** of copied fronts have two painted sashes, a flat arch, and each its own dark room with a blind, a curtain, drapes or nothing. Before, all wore the same few smeared panes.
3. **The lens** opens by up to a stop again in full shade (round 73 had cut it to half a stop, and shaded fronts were dull), but now with a toe that keeps blacks black, and only where nearly all lies in shade.
4. A pale blue screen door had turned lilac; its tint is nearly neutral now.
5. **On the real corner:** cloth lets go of its photograph more quickly, so that its letters are not read twice; the drawn E of CAFE has its neighbours' colour; a red smear on the sill is gone.
6. **Reflections** jumped where one panorama took over from the next, 21 m from the crossing, and drew a hard line down a pane. They cross over within 3 m now.

## 75. Enamel (`shots/v5-h1-*`, before: `v5-old-car-*`)

Dark lacquer is nearly black, with the street in it: light road, a dark row of houses with a hard edge, sky on what leans back. Dust only along the sills, and finer. Any car is darker towards its sills; the white
one is no longer cream; tyres are blacker. The chrome strip on the bonnet was half sunk in its facets and broke into dashes; it is whole on the pickup, and still breaks up a little on cars seen at a slant.

## 74. The photo keeps the light (`shots/v5-d1-*` to `v5-g1-*`)

1. **Near by, tone, stains and folds are the photo's** and only what is finer is drawn (`split_` in `plate.js`). Cloth keeps its photograph until one could touch it. Not done: folds as real geometry.
2. **Letters on the awnings** are each laid between the pixels they begin and end on, so that the photo's and mine fall on one another.
3. **By the turret:** the brick is nearer its neighbours in colour, and the grey smear was the turret's own edge in the photo, now left out. The storey over the corner door had no underside, and one saw the sky
   through it. A pane was missing at the near end of the right front's upper row; its picture lay smeared on the bare wall.
4. **Panes over the shops and upstairs** have rooms behind them, clouded with dust and run with rain, and break the street into waves.
5. **Nose to the café window** the room opens up, and what the glass gives back is faint and single.

## 73. The veil (`shots/v5-b1-*` to `v5-c2-*`, before: `v5-old-a-*`, `v5-old-b-*`)

0.6 / 1.1 / 1.3 / 1.3 / 0.9 / 0.7 / 0.8 / 1.2. This Mac was quicker that day than on the day of round 71, so these are only good for comparing within this pass.

1. **Three things greyed the other streets.** Haze began at one's feet, and at 60 m had lifted black to .14; it is next to nothing up to 90 m now. The lens opened by a whole stop where much lay in
   shade (1.92 in the lot); now by less than half a stop, and only where nearly all does. And shade on copied pieces was flattened, which doubled its blacks.
2. **Kodachrome's toe** on everything the photo didn't see: what is dark goes black, colours hold a little stronger. What has its tone from the photo is left out, and the road mostly.
3. **Black where something overhangs:** under cornices, brackets and mouldings, in window reveals, under sills. Carried by the corners of the copied pieces, so it costs nothing.
4. **Small hard contrasts** given back to copied pictures, soot run down their upper walls, bricks burnt more unevenly, some with a pale broken face; far less grey mixed into brick.
5. **Rooms** are nearly black from across the street, as in the photo, and open up as one comes to the glass.
6. Tried and taken back: colours stronger by a quarter. The varnished fronts went orange.

## 72. A chip that can't compare depths (`deep.js`, `shots/v5-a1-*`, before: `v5-old-s-*`)

One tiny depth picture is asked twice before the first shader is made. If the answers are wrong, all depth pictures are read as plain numbers and the shaders compare for themselves, four reads and a
blend. Safari on the simulated iPhone shows the photo now, the same as Chrome's upright pictures, and the shadow's edge at one's feet is soft.

## 71. Awnings, and a last look round (`shots/v4-s1-*` to `v4-z1-*`)

Final: **1.3 / 2.0 / 2.3 / 2.5 / 1.6 / 1.4 / 1.4 / 2.6.** Twice before that, without point 5: 1.3 / 2.1 / 2.4 / 2.5 / 1.7 / 1.4 / 1.7 / 2.8 and 1.2 / 2.1 / 2.2 / 2.5 / 1.5 / 1.4 / 1.7 / 2.7.

1. **Brown and green blotches inside the ochre awning's far end** (`v4-p3-6`): the photo has there whatever stood beneath it. Away from the photo's own place the inside of cloth is itself.
2. **Daylight through its seam** (`v4-u1-1`): the top stirred, the end piece sewn to it did not. First I let both stir, but each moves along its own normal, so a gust would have opened it
   again. The top lies still at the seam now. The iron rod stood in the plane of the waving cloth; it is 3.5 cm further in.
3. **Shaded brick beside sunlit pavement** is ordinary dark red brick now (`v4-s1-3`). The exact spot of `v3-e-1` was not found again; this is a wall of the same kind, facing the same way.
4. Walked along walls, round corners, past a gap and over the lot (`v4-t1-*`): nothing missing, stops where it should.
5. **The side of a copied corner post** is a narrow strip of photo drawn out wide, a pale blur. Where a piece stands more than about twice as wide as it was, it shows its own dirt and cracks, from
   any distance (`v4-x1-1`, before: `v4-s1-3`). A small gain; it is still soft.
6. **Seen and left:** the tip of the long pole's shadow breaks into dashes beside the near lamp post, which hid that bit of road from the photo (`v4-y1-1`). It did before this pass too (`v4-old-d-6`).

## 70. A lost sky, and what stands behind a house (`shots/v4-o1-*` to `v4-r5-*`)

The last view had crept up to 3.1 to 3.2. Now 1.3 / 2.1 / 2.2 / 2.5 / 1.6 / 1.5 / 1.5 / **2.7.**

1. **The sky and the hills were gone,** and with them 0.3 ms, which I first took for a gain (`v4-q2-*`; the costs `v4-q1` are false). `early.js` borrows both to get their shaders ready and
   then took them out of whatever they stood in; when all shaders were remembered from the last visit, that was already the real scene. A test aid that made every opening a first one
   had hidden it. Whoever came a second time would have had no sky.
2. **Half of that view's time is triangles.** Everything at its coarsest: 430,000 became 311,000, and 3.0 ms 2.55. So round 60's "it is not the triangles" no longer holds, now that the rest is cheap.
3. **What a house hides is not drawn.** Each has a solid box in it, from the ground to its roof. A lump with all eight corners behind one such box can't be seen. Neighbours of a row hide
   together. The hills are drawn only as far round as one sees. 323,000 triangles on a phone, 559,000 in a wide window; compared in fourteen views, nothing is missing.
4. **The photo isn't asked where it has no say:** on road it is far too coarse for, on panes that are wholly drawn. With that, the light looked up only where it is used, and the second of
   two gravels only where it can show: 0.2 to 0.3 ms.
5. **Thinning sooner** (from 9.5 m instead of 14) gave nothing that could be measured, and was thrown away.
6. One reading is off by up to 0.3 ms. For small steps the same view was measured eight times.

## 69. What gave it away (`shots/v4-k3-*` to `v4-n5-*`)

1.3 / 2.2 / 2.4 / 2.7 / 1.6 / 1.5 / 2.1 / 3.1, so all of it together cost next to nothing.

1. **Streaks on the right façade and the cream front:** where a photo pixel is drawn out to more than twice its width, and long enough to be seen, the drawn wall takes over.
2. **LOBBY twice:** the drawn letters lie on the photo's own now. The orange smear and the white card in the café's left window are gone.
3. **The road is one grey.** The film gave it a mauve cast; each spot gets back the green it lacks, except in the photo's own view.
4. **The far block** has framed sashes, sills, panels, posts and rooms behind its glass, and is less red. **The cream corner post** shows its cracks and dirt close to, and no longer burns out.
5. **Lamp posts** are eight-sided, with turned rings and old paint. **Trees** at the ends of the streets are paler and softer, with dust before them, their limbs too.
6. **Brick in shade** gets more light thrown back from sunlit ground right beside it.

## 68. The page while it waits (`shots/v4-k1-*`, `v4-k2-*`)

1. **The photo drifts inwards,** from 1 to at most 1.2 times its size in 40 s, by a CSS animation. The world begins at the size the drift has reached, so nothing jumps: laid over one another at
   half strength there is no double edge, wide or on a phone. Not for those who asked their device for less motion.
2. **"Stepping into August 1942"** appears after 2.5 s, in the hint's type. A touch or key before the world is there is remembered, and the glide begins at once.
3. **Home Screen:** opens full screen, with an icon cut from the turret.

## 67. Opening for the first time (`shots/v4-i1-*` to `v4-j8-*`)

With every shader unseen, in Chrome on this Mac: 8.0 s became 4.5 to 4.8. Safari could not be tried.

1. **All shaders are asked for before the first wall stands** (`early.js`), so the chip's side of the browser makes them while the script builds the town. Then all questions are put to them
   first, and only then is something drawn with each: a question waits for all that was asked before it. Tried the other way round: 5.2 s instead of 4.6.
2. **Reflections** are taken once, from five places, with what is there already.
3. **They left the canvas set to a small corner,** and for a while phone pictures were drawn only there. The costs of `v4-j3`, `-j5` and `-j6` (0.6 to 1.4) are therefore false. True: 1.3 / 2.1 / 2.2 /
   2.8 / 1.6 / 1.5 / 2.2 / 3.3.

## 66. Fewer shaders (`shots/v4-h1-*` to `v4-h4-*`)

1.2 / 2.0 / 2.0 / 2.6 / 1.5 / 1.5 / 2.0 / 3.1.

1. **53 programs became 31.** Kinds of surface that have much in common share one, and each corner says which kind it is.
2. **Handing that on without smoothing it between corners** (`flat varying`) made the whole picture fail on this Mac. It is rounded in the pixel instead.

## 65. The safety net (`shots/v4-g1-*`, `v4-g2-*`)

1. **Before the photo fades** a few hidden pictures are timed, looking up the street with most to draw, and the sharpness is set at once to what the device can hold in 12 ms, down to 0.8.
2. **Slow frames alone prove nothing:** a phone saving power draws 30 a second. So when frames come late a picture is timed first, and sharpness only drops if that is what is slow. A step up that
   proved too much is not tried again for twice as long. On this Mac it never had to act.

## 64. Only what is in view (`shots/v4-d4-*` to `v4-f2-*`)

1.3 / 2.2 / 2.1 / 2.4 / 1.5 / 1.6 / 2.2 / 2.9. Every view meets the aim of 3 for the first time.

1. **An upright phone sees 36° across, and got the whole town.** Everything of one kind is one mesh now, in lumps of 8 m, and for each picture only the lumps in view
   are named (`far.js`). In the slowest view 222 draw calls became 65, and 1.18 million triangles 0.75 million in a wide window, far fewer on a phone.
2. **Thinner versions for far off,** corners closer than a pixel made one. On their own they gave little: a car's triangles are 4 cm across, and at 20 m that is still
   more than a pixel. Joining corners of different pieces was tried, made it worse, and thrown away.
3. Colour is carried by the corners, so that all paint is one material. Door posts of no width in some copied fronts are gone; they had no middle and upset three.js.

## 63. Nothing worked out that can't be seen (`shots/v4-e1-*` to `v4-e3-*`)

3.2 / 3.2 / 3.4 / 3.5 / 2.6 / 2.9 / 2.6 / 3.9 became 1.8 / 2.5 / 2.3 / 2.9 / 1.9 / 1.9 / 2.5 / 3.4.

1. **Bricks were laid under the photograph.** Every pixel worked out its own paint, brick or gravel first and then covered it. It asks the photo first now, and lays its own only where
   something of it shows. The photo's own view: 3.2 to 1.9.
2. **Cracks, mended patches, slab joints, stones, loose gravel, flakes and ragged joints** are each skipped where they can't reach, by their own numbers, so not a stone moves.
3. **Sky, shadow edges and lacquer** did the same sum many times over: sines for a hash that is in the noise table anyway, a spiral turned eight times, one reflection looked up twice.

## 62. Light worked out once (`light.js`, `shots/v4-c3-*` to `v4-c5-*`)

4.6 / 6.9 / 6.8 / 8.2 / 5.1 / 6.4 / 5.0 / 8.7 became 3.6 / 3.4 / 3.8 / 3.8 / 3.3 / 3.4 / 3.2 / 3.9.

1. **Nothing here moves, yet every pixel looked forty times about itself** for sky, light thrown back, the wide shadow, and the colour beside whatever a post hides. All that is worked out
   once while the page loads, in 0.6 s: big flat pieces get a patch in one picture, small and round ones carry it at their corners, the ground has two maps.
2. **The first such picture was 3,916 points high,** too high for its own coordinates. Coarser far off: 2,553.
3. The surfaces have a shader wholly of their own, and three.js's shadow map is gone. It costs 15 MB. Compared by eye with the old pictures in ten views: the same.

## 61. Noise from a table (no pictures of its own; compared together with round 62)

5.5 / 7.9 / 7.7 / 10.8 / 5.8 / 7.2 / 6.5 / 10.6 became 4.6 / 6.9 / 6.8 / 8.2 / 5.1 / 6.4 / 5.0 / 8.7.

1. **Each smooth noise was four sines.** One read of a small table now, with the same numbers in it; it repeats after 256, so a few paint flakes and one crack lie a little differently.
2. **The photo's hidden test** is compared by the chip itself, one read where it took four.

## 60. Where the time goes, and the near shadow (`shots/v4-a1-*` to `v4-a3-*`, old: `v4-old-*`)

Before: 16.8 / 18.7 / 11.4 / 24.4 / 13.7 / 9.4 / 26.5 / 17.2. Parts switched off one at a time, what was left of the time:

| switched off | -9,-38,-35 | window | -9,-24,-45 | feet |
|---|---|---|---|---|
| nothing | 20.0 | 23.8 | 17.7 | 8.3 |
| everything but the triangles | 1.1 | 1.1 | 1.2 | 1.2 |
| near shadow | 9.6 | 6.2 | 7.8 | 7.2 |
| photo: projection, hidden test, borrowing | 12.1 | 15.5 | 12.5 | 6.6 |
| of that, only borrowing behind posts | 16.0 | | 13.7 | |
| of that, only the tone at the handover | 19.1 | | | |
| sky shade (six slanting looks) | 14.7 | 17.9 | 13.1 | 6.2 |
| noise | 15.0 | 17.4 | 13.7 | 5.5 |
| wide shadow | 17.9 | 21.1 | | 7.4 |
| ground | 14.9 | | 12.8 | 1.2 |
| glass | 18.5 | 17.4 | | |
| trees; sky, hills and dust | 19.8; 20.0 | | | |

1. **It is not the triangles.** All 1.4 million cost 1.1 ms. It is what every pixel works out.
2. **The near shadow was more than half,** though few pixels lie on a shadow's edge. For every patch of the fine shadow picture it is now known beforehand whether
   all of it is in sun or all in shade; only along an edge is there a search, by the chip's own comparison. That alone gave little: 24.4 to 19.5.
3. **The real thief was one loop,** `i < looks`, whose end the browser can't know beforehand. It guards such a loop in a way that makes the whole shader three times slower,
   even where the loop is never entered. Counted to a fixed 8 with a break: 5.5 / 7.9 / 7.7 / 10.8 / 5.8 / 7.2 / 6.5 / 10.6. Same shadows; the edge at one's feet a little smoother.

## 59. The meter was blind to awnings (`shots/r65d-*` to `r65f-*`, `r66a-*`, old: `r64a-6`)

1. **The café window stayed murky** though all of it lies in shade: the meter read no shade at all there. An awning is a sheet without
   thickness, and its looks, asking only at the end of each 45 cm step, went through it. They ask over the whole step now: 1 became 1.52.
2. **It must not touch the sunlit views.** Shade counted in thirteen of them is 0.02 to 0.38 of the picture; the lens starts at 0.56. Still exactly 1.
3. **With your nose to the café's corner window** it still reads 1: the map under it is 82 cm coarse. Left.

## 58. The café's corner (`shots/r62a-*` to `r63d-*`, old: `r61a-4`, `r62b-*`)

1. **CAF was soft photo, E crisp paint,** in one word, 3.5 m away on a coarse screen. Cloth changes by distance now, whatever the screen;
   from 5 m outwards the word is as it was, and there the E still differs a little.
2. **The two signs and the signal's box floated** beside the corner post, the box a bare black slab. Clamps, a lid, a door, a pipe down the post.
3. **The clamps sat askew.** Thrown away twice: the post leans and tapers, and they follow it now.

## 57. Over time and by thumb (`shots/r59b-*`, `r60a-*`, `r60b-*`, `r63a-*`, old: `r59a-5`)

Run for once as a visitor gets it, in a frame inside the page, with made-up touches. The frame was taken out again.

1. **The shadow of a brake lever came out in dots,** thinner than the search for shadows is fine. Six closer looks where nothing is found.
2. **The opening:** in a wide window a faint upright edge of the photo lay on the road in mid-glide. It softens at once there now; not seen again.
3. **Eyes over time,** running from the sun to the lot's shaded wall: 1, 1.09, 1.68, 1.88, 1.95 in about four seconds. Nothing to change.

## 56. Yards, lawns, far pavement (`shots/r58a-*` to `r58e-*`, `r59a-*`, old: `r58c-*`)

1. **Far pavement looked laid in brick.** I blamed the slabs and faded their tones and joints, which did not cure it. It was the pavement
   shading itself in rows; it throws no shadow now (its kerbs do), and the pattern is gone.
2. **Slabs ran over the front yards up to the porches.** Dry lawn and earth there. The yard fence, in painted lap boards, is plain wood.
3. **Pale streaks beside the far block's windows.** Its panes let go of the photo sooner; that did not cure it. Left, and in `NOTES.md`.
   Also: red scraps flickered on a green shop's edge, two faces in one place. Moved apart.

## 55. Letters and ledges (`shots/r56a-*`, `r57a-*`, `r57b-*`)

1. **AIR lay across the photo's CONDITIONED.** Spaced by eye: thrown away. Every letter's middle is measured in the photo.
2. **Ledges had a shadow like a rope** along them, from the fine shadow picture. They stand off it a little further.
3. **The barber's pole is too clean.** Left.

## 54. Gravel without a carpet, real screen doors (`shots/r54b-*`, `r55a-*`, `r55b-*`)

1. **Road and lot were quilted** in soft humps. More than half their height thrown away, and much of the blotch. Clearly nearer the photo.
2. **Shop doors were a flat copy of one photographed door.** Stiles, rails, panes with the shop behind, kick panels, a handle.
3. **Their first rails missed the photo's** by a hand. Measured. Their varnish is still rather yellow.

## 53. A phone held sideways (`shots/r53a-*` to `r53c-*`, `r54a-*`)

1. **The opening cropped away pavement and men** at 874 x 402. The crop sits lower there, for the photo and the first view alike.
2. **A 50 degree lens** made the street small and far. Thrown away: 42 there, 50 in a window, 68 upright.
3. **The hint sat on the screen's lower edge.** Clear of it and of the phone's bar.

## 52. Weight (`shots/r52a-*` to `r52d-*`)

1. **206 MB.** Back to 177: smaller pictures for roofs, shadows, leaves, wear and lettering. The fine shadows of round 45 now cover 32 m, not 40.
2. **8.4 s to start after a change,** the chip preparing everything twice for the reflections. Drawn another way: 4 to 5 s, and 1.2 s once kept.
3. **Chrome and lacquer went black** from that. The two pictures had different formats; put right.

## 51. Brick from arm's length (`shots/r51a-*`, `r51b-*`, old: `r50d-1`)

1. **A shaded brick wall at 1 m was an enlarged blur,** and its "burnt" bricks were dark boxes half a course off the real ones. From 5 m
   inwards each brick is now made afresh in the colour the photo's piece has at its middle, lined up with it: broken edges, set-back lime.
2. **First try too regular,** ruler-straight with pits like a leopard's. Courses sag now, bricks differ in length; most of the pits thrown away.
3. **Grain ran slantwise over flat boards.** Along them now. Still flat: a bricked-up window lies level with its wall.

## 50. The lot, the rows, the far roofline (`shots/r50a-*` to `r50d-*`, old: `r49old-1` to `-6`)

1. **White scraps over the far block.** Its cornice, seen nearly edge on, had only slivers in the photo. Away from the photo's place it is
   its own now, stone and dark tin; the photo keeps it in its own view.
2. **The lot was an evenly mottled sheet.** Wheel ruts, dried puddles, oil, and along the edges barrels, crates, a tank, a ladder, a farm
   wagon, bins, weeds in the back corner. The bins were blue in shade: less blue tin.
3. **The rows** have single storeys, rolled-up awnings, a fenced yard in each. HOTEL then ran across the window heads: wall lettering now
   goes only where the brick is bare, as tall as that is.

## 49. Trees (`shots/r49a-*`, `r49b-*`, `r50c-*`, old: `r49old-2` to `-6`)

1. **Round bushes of cut-out leaves.** Thrown away. Trunk, forking limbs, separate clumps, each spray's sun worked out through the crown.
2. **First try too thin and nearly white,** like blossom. Fuller, darker, dustier; far leaves melt together.
3. **A pale line round every spray,** worst far off. Not the trees' fault: their soft edges were written into the canvas's own
   transparency, and the page behind it shone through. The largest single gain of this round.

## 48. Cars and iron (`shots/r48a-*` to `r48c-*`, old: `v3-old-b-5`, `v3-old-c-4`)

1. **Clay cars.** Lacquer with the street hard in it, a spark of sun, dust low down; windows one sees through to seats and wheel; ribbed lamps.
2. **Chrome came out as brown wood** at first, all road. Greyer, more contrast. Thrown away: an even rash of rust on the lamp posts;
   chips sit at the foot now, with runs.
3. **My awning stripes doubled the photo's.** Counted in the photo: 17.7 cm, mine were 20.8. They fall on one another now.

## 47. Eyes that adapt (`shots/r47a-*`, `r50d-*`, old: `v3-old-b-4`)

1. **Shaded fronts were murky and violet.** The lens opens by up to 0.95 of a stop, slower than it closes; red in blue shade goes brown.
2. **It must not touch the sunlit views.** Read from the page: exactly 1 at the corner, down the street, and in the photo's view.
3. **It missed plain walls** (found only in round 50): from above, a plain house shows a roof and a floor and nothing between, so the meter
   looked straight through it. Fixed; the lot's shaded back wall went from 1 to 1.95.

## 46. In front of a shop (`shots/r46a-*`, `r46b-*`, `r48c-*`, old: `v3-old-a-6`, `v3-old-b-1` to `-3`)

1. **Glass was all blurred reflection.** One sees in: four kinds of shop, sixteen things for a window, blinds and curtains, no two
   neighbours alike. The copied window pictures were recognisable everywhere: thrown away, all of them.
2. **Paint at half a metre was flat purple.** Brush marks, runs, cracks, open grain, knocks, hand grease, dust on ledges, stains by the doors.
3. **The change from photo to detail came too late,** with letters doubled. Sooner within 5 m. Thrown away: inky knocks, cracks like worms,
   egg-shaped barber's chairs, boarding behind too many windows.

## 45. Shadows near by (`shots/r45a-*`, old: `v3-old-a-4`, `v3-old-c-4`)

1. **A lamp post's shadow was a smudge 40 cm wide:** one picture of the shadows covered 164 m. A second one, 40 m square, goes with the
   visitor, and its edges soften with the distance of whatever throws them. Kept: scallops of the awnings, bumpers, lamp globes are all there.
2. **Every dark spot on the pavement was the same triangle.** Rounder, rarer, each its own.
3. **Pavement a little olive** beside the photo's. Warmer.

## 44. A new road (`shots/r44a-*`, `r44b-*`, old: `v3-old-a-2` to `-6`)

Measured first. The photo's gravel in front is 215 209 204, its crossing 173 162 162, further right 144 132 137; mine was 162 153 156
everywhere, varying by 5, the photo's by 20. Thrown away, not tuned: `ground.js` lays the stones one by one while the page loads.

1. **Stones like bubbles** in the first try: only caps showed, each in a dark ring. Flat worn tops, closer packed, more colours. Kept.
2. **Drifts of gravel looked like broken plaster** in the middle of the street. They thin out stone by stone now.
3. **The photo's own road kept its mauve** next to mine. Taken out as you leave its place. Oil pools and soft blots: thrown away for good.

*Rounds 32 to 43 are the second pass, made from `NEXT.md`. Like rounds 20 to 30 they were written up together at the end, from working notes and the pictures; some gather several shoots into one.*

## 43. The six places, the walls and the ends (`shots/r43a-*` to `shots/r43e-*`)

The six places in `NOTES.md` looked at once more, `lot1-5` and `mine-c-1` laid beside `r43e-3`, new walls and all four ends walked into. Heaviest view 1,463,944 triangles, 120 calls. Worst:

1. **Weeds grew through a back doorstep.** Kept off both steps.
2. **Cloth beside the drawn E of CAFE** is greyer than the photo's burnt-out white, so its edge shows from close by. Left.
3. **The far block** still wears softened streaks of photo from the middle distance. Left; from across the road it is its own brick and paint.

## 42. Turning round (`shots/r42a-*`, `shots/r42b-*`)

1. **CAFE had lost its E** wherever the lamp post hid it from the camera: the drawn letter was painted over with plain cloth from beside it. Letters no longer borrow, and are the photo's brown-black instead of blue.
2. **The lot was a flat white sheet with walls standing straight on it.** Packed ground where cars cut across, old stains, straw and dry weeds along the walls and the fence.
3. **Single tufts in the open looked placed by hand.** Fewer, in loose groups.

## 41. Borrowed colour (`shots/r41a-*`, `shots/r41b-*`)

1. **Rows of dashes on the brown wall behind the parked cars,** where a white car roof leaked into colour borrowed from beside it. What a wall borrows is now held near its own brightness.
2. **Grey blocks on smooth car paint.** Away from the photo's place, cars keep their own colour.
3. **Wires heavier than the photo's.** Thinner and paler. The boards under the jeweller's window went from yellow to the photo's dull brown.

## 40. The far ends (`shots/r40a-*` to `shots/r40c-*`)

1. **The main block had no end wall:** from up the side street you looked into a black box. Old brick now, with windows.
2. **Shopfronts printed through that new wall,** since any surface facing away counted as seen for metres behind the front. Limited to 40 cm.
3. **The far block was streaks of white and wire** from across the road. It changes to its own material sooner, and keeps only the photo's general tone.

## 39. Walking and weight (`shots/r39a-*`)

1. **Car paint mirrored the street too sharply.** Softer, like wax under dust.
2. **Textures came to 184 MB** once added up by the page itself. The height map is smaller now: 177.
3. **Reflections in glass a little strong** close by. Dimmed.

## 38. Arm's length from the real block (`shots/r38a-*`, `shots/r38b-*`)

1. **Zigzag scraps of photo on the shop windows,** from the same borrowing. Glass borrows nothing now: it is dark, with the street in it.
2. **Sky rejection ate white lettering** low on the wall. It works only above the shops.
3. **The change from photo to glass came too late,** with blurred blocks. Sooner for glass than for walls.

## 37. Arm's length from the invented shops (`shots/r37a-*`)

1. **Shade under an awning in shade was nearly black.** More light from the sky and off the pale street.
2. **Column tops slid into the next shop's end window.** Set back at corners.
3. **Copied pieces are soft at half a metre.** Left; they hold from 2 m.

## 36. The three pairs (`shots/r36a-*` to `shots/r36c-*`)

1. **Zebra dashes in upstairs windows.** Traced to borrowed colour flickering on and off.
2. **Green scraps on a side wall** were the photo's sky, printed on brick. Rejected.
3. **Far trees sparkled blue and white.** Leaf edges now soften with distance.

## 35. Road, wires, trees (`shots/r35a-*`)

1. **One even mauve road.** Wheel tracks, oil, pools at the kerb, patches, gutter grit. The first try was too yellow and its patches too round; both redone.
2. **Far wires broke into dots.** Never under a pixel wide now, fading instead.
3. **The pole's shadow stopped at the photo's bottom edge.** A real mast now throws the rest of it. Trees rebuilt from smaller, more varied sprays.

## 34. Shops made from real ones (`shots/r34a-*` to `shots/r34c-*`)

1. **One kit of parts, evenly painted.** Fronts now wear windows, blinds, arches, cornices, posts and doors from the photo, over shapes that match, varied by combination, mirroring, tint and height.
2. **Lettering like a computer's.** Fifteen drawn signs, wobbly, rusted and flaking, none twice within 60 m.
3. **Big blank walls.** Stains, whitewash, patches, pipes, iron tie plates, bricked-up windows, a back door.

## 33. Doorway and masks (`shots/r33a-*` to `shots/r33c-*`)

1. **Nobody about.** The men are back as cut-outs, turning a little; come close or far to the side and they go indoors.
2. **Smears where posts and signs hid the wall.** Filled with the broad tone from beside them, over the wall's own wear.
3. **Awnings stiff as board.** They sag between their ribs, as the photo's do.

## 32. The photo back (`shots/r32a-*`, `shots/r32b-*`)

1. **Paint where there had been a photograph.** Everything the camera saw wears the photo again, until one of its pixels covers about seven of the view's.
2. **The change showed.** The detailed version takes its colour and dirt from the photo.
3. **The right façade let go far too early.** Measured along its length: it keeps the photo much further.

## 31. Behind the glass (`shots/places-*`, `shots/shelf1-*`)

The six places in `NOTES.md` stood on and looked at, the motorcycle and the west and north ends walked into. Worst:

1. **Stock on the back shelves was a grid of red blocks.** Now bottles and boxes of many widths and faded colours, on boards. Fixed.
2. **Café door and panels still carry soft patches of the photo.** Left.
3. **Goods in the window itself are flat shapes** if you pass slowly. Left.

## 30. All round once more (`shots/final1-*`, `shots/final2-*`, `shots/last1-*`, `shots/last2-*`)

Feet, wall, car, every street, both far ends, and back at the camera. Heaviest view 1,449,000 triangles, 110 calls. Worst:

1. **The pickup's grille was an empty hoop from behind.** It now sits in a painted shell.
2. **A woven pattern in shaded paint** at arm's length. Shade now fades in softly and turns less from pixel to pixel.
3. **The red kerb began with a jump in colour.** Its stones are the same as the plain ones; only the paint differs.

## 29. Skyline, leaks, walking (`shots/fix1-*`, `shots/walk3-*`, `shots/walk4-*`)

1. **A dotted line of sunlight inside the shadows,** through a 2 cm gap under the parapets. Closed.
2. **Scraps of photo on the far block's side windows.** They keep their own glass and stone from close by.
3. **Even, plastic-looking ochre cloth.** Sewn from widths of canvas now, each faded its own way.

Walking tested again, results in `NOTES.md`. Starting inside a car's block used to hold you there for good; now you can walk out.

## 28. Skyline and sky (`shots/sky1-*`)

1. **Flagpoles, stovepipes and the side street's wires were missing** against the sky. Added from their pixels.
2. **Sky too dark on the left.** Paler opposite the sun, as in the photo.
3. **The side door was yellow and 30 pixels off.** Moved, and varnished the photo's orange. Car wheels slimmed: 60,000 triangles saved.

## 27. Centrepiece and bay (`shots/upper2-*`)

1. **Brick too orange** beside the photo's salmon. Paler and pinker.
2. **The parapet's centrepiece was a smear.** Two piers, a balustrade and a panel now.
3. **The corner bay was a plain drum from the side.** Pilasters, rings, small blocks under its eave (first set 14 degrees out).

## 26. Upstairs rebuilt (`shots/upper1-*`)

The right street's upper storey was weak at heart: a picture seen slantwise, pulled into smears. Thrown away and built from
measurements: brick arches in three rings, shoulders on corbels, sashes, blinds, the cooler, and the iron cornice with brackets.

## 25. Signs, door, kerb (`shots/signs2-*`)

1. **Hanging signs blurred from underneath.** Their letters keep the photo's shapes, but each soft edge is drawn again as a clean
   one between its own two colours. Moose Rooms was too small for that and is lettered afresh.
2. **Screen door the wrong colour, with the wrong panels.** Russet varnish, two tin panels, a middle stile.
3. **The parking bay had no kerb stones,** so the slabs simply stopped.

## 24. Wheels and walking (`shots/walk1-*`, `shots/stand1-*`)

1. **Wheels had no discs:** they faced inwards. Turned round, with vents, hub caps and ribbed tyres.
2. **Motorcycle all chrome.** Its engine is dull steel.
3. **Noisy shade.** Evenly turned looks instead of random ones (which wove a pattern, see 30).

## 23. Small signs, lamps (`shots/near1-*`)

1. **Parking and turn signs were blurred plates.** Enamel faces, chipped, with the signal's red lens over them.
2. **Headlamps were balls.** Bowls now.
3. **Slivers of window on the sides of raised boards.** Boards end where the photo shows them end.

## 22. Shopfronts for close to (`shots/front2-*`, `shots/front3-*`; `front1` failed to load)

Café corner door, bordered transoms, screen door, blind, carved columns, lettering on one sheet. Worst: a panel over the screen
door, "CAFE" printed double, dull cream paint.

## 21. Ends of the streets (`shots/ends1-*`, `shots/ends2-*`, `shots/build24-*` to `shots/build26-*`)

Tree-lined streets of houses past the shops, grain elevator, water tank, modelled hills, shop names, bicycle. Worst: no shadows
at the street ends (the shadow picture now follows the walker), and 10 seconds to load (now shaders are prepared side by side).

## 20. Sky shade, film curve (`shots/build20-*` to `shots/build23-*`, `shots/cars3-*`)

Every surface works out how much sky it sees; everything unphotographed takes the film's own curve and haze. Worst: light
creeping along the feet of walls, the edge where the photographed ground ends, joinery too flat at arm's length.

## 19. Doorways, goods, far block (`shots/build19-*`)

The far block stands as itself, the roads have broken cracks, the lot runs into trodden earth. 871,000 triangles, 56 calls. Worst:

1. **No soft shade on anything invented.** Under cornices, awnings and cars it is as light as in the open, so things look
   pasted on. Next: how much sky each spot sees, from a height map of the town made once while loading.
2. **Toy goods in the window,** too bright and too clean, and the reflection mirrored at the horizon like a lake.
3. **Scraps under the rolled canvas and on the bar's base,** where the photo shows things my shapes don't cover.

## 18. Trees, posts, slabs (`shots/build18-*`)

Trees rebuilt from sprays of leaves; ground no longer smears anywhere. Worst:

1. **Road cracks drew closed loops,** like pencil rings. Now lines that wander, break off and start again.
2. **Mirrored filling left patterns** behind the hydrant and the awning's tip. Now an even run from one side to the other,
   never wider than a post; brick uses its own courses.
3. **The café's deep doorway was a grey slab,** and shop windows had nothing in them. Glazed sides, a door, goods on a shelf.

## 17. Rebuilt, not tuned (`shots/build17-*`)

Trees1 (`shots/trees1-*`) showed the same faults coming back each round, so the weak parts were thrown away:

1. **Smeared ground.** Where a photo pixel covers more road than a pixel of the view, the road is its own gravel under the
   same sun, with slabs and joints on the pavement.
2. **Ghosts of posts and signs on walls.** A second depth pass draws everything slim again, grown by up to 11 pixels.
3. **Flat signs, flat awnings, blank bases.** Nine signs hang square to their walls, lettered both sides from straightened
   pieces of the photo; awnings are sagging cloth with a scalloped, painted edge that stirs; the far block, the cream front
   and the bar have real openings and posts. The men the photo caught are there in its own view only.

Also: wooden houses, side windows, lamp posts down every street, iron crown, roof mast, dust, swinging wires.

## 16. Edge of town, café glass (`shots/edge1-*`)

Café glass shows a dark room and the street; the parking sign keeps its lettering. 699,000 triangles, 36 draw calls. Worst:

1. **Lollipop trees.** Smooth green balls. Now ragged crowns of smaller sprays with sky between them.
2. **Broken stripes on the corner awning** where the lamp hid it, and a ghost ring behind the parking sign. Hidden cloth
   uses its own stripes; everything keeps further clear of the rims of things in front.
3. **Red still streaking the pavement** at middle distance. Taken out of the photographed ground away from the photo's place.

Still open: the two men are flat on the wall; the wall above the café windows is one plain dark band seen from under the
awning; long smears on the road beside the parked cars.

## 15. Lot, film, leaning posts (`shots/lot1-*`)

The lot reads as a real corner of town and the lamp ghosts are nearly gone. The walk across it covered the full 12.0 m. Worst:

1. **Red kerb paint smeared across the pavement.** Now neutral where the photo is too coarse, and carried by real painted
   kerb stones.
2. **Café windows close to:** stretched photo with mirrored shapes. Glass now hands over to its own room within 8 m.
3. **Nothing past the last building.** Cottonwoods, small houses and dry grass, thinning out towards the hills.

Also: the parking sign keeps its lettering now. Still open: the two men are flat on the wall; the awning by the corner lamp
is filled with broken stripes.

## 14. Signs, stripes, sky (`shots/signs1-*`)

Signal and signs stand on their post; unseen cloth is striped. Walking at the wall stops at x -17.92, up the kerb. Worst:

1. **Blur at arm's length.** Photographed walls now take fine grit and dirt of their own where a photo pixel is too big.
2. **Slivers of lamp globe on the walls behind.** Both posts lean in the photo, 20 and 16 pixels at the top; now mine do
   too, and the parking sign has its disc.
3. **Empty lot, bare side wall.** A board fence, a shed, timber, and faded lettering of my own on the brick.

Also added: film grain and a slight fall-off to the corners. Still open: the red kerb paint smears along the pavement, the
two men are flat on the wall, mirrored shapes show in one café window.

## 13. Mirror fill (`shots/mirror1-*`)

Gaps left by posts now run on from their surroundings, in walls, windows and pavement. Worst:

1. **The corner lamp's signal box and signs had no shape,** so their picture smeared over the wall and awning behind.
2. **Sides the camera never saw are flat grey:** the corner awning's end, the back of the white post.
3. **Pale strips inside the photographed windows,** where the invented rooms are brighter than the photo's dark glass.

Also: storefront soft at arm's length; sky too violet; no film look; the lot is empty. Walking west at z -36 stops at the
motorcycle (x -12.9); the wall itself is tested next, at z -38.5.

## 12. Storefronts and wires (`shots/walk2-*`)

Stripes gone, awning lettering sharp, wires on the photo's wires. Worst, seen from 1.7 m off the storefront:

1. **Filled spots repeat one scrap of picture and break into bars.** They borrowed at fixed steps. Now the edge of the
   hidden part is found on each side and the surface mirrored across it.
2. **Soft storefront at arm's length.** One photo pixel is about 8 mm there; glass, frames and base need their own detail.
3. **Lamp post's ghost** on the bar's upper wall, and the parking sign printed on the wall behind it.

Also: sky more violet than the photo's, no film look, the lot is empty, wall behind the awnings is plain trim.

## 11. Walking, wires, kerb (`shots/walk1-*`)

Eight seconds of walking covers 12.0 m in the direction faced. Kerb and car windows are clean. Worst:

1. **Stripes across the slanted storefronts,** my own doing: keeping clear of rims mistook a wall's slope for something in
   front of it. Now a strict test at the spot itself and a looser one beside it.
2. **Wires too dark and too slack,** most of all the upper ones.
3. **Pale lines on the road** from the foot of the near lamp post, whose picture is wider than its shape.

Also: the lamp post's ghost on the bar's upper wall; sky more violet than the photo's; no film look; the lot is empty.

## 10. Holes filled, cars in their own paint (`shots/fill1-*`)

Posts no longer leave cut-outs and the parked row reads as cars. Worst:

1. **Saw-toothed car windows.** Glass and paint were sorted triangle by triangle; now by whole squares of the body's grid.
2. **Lines and bands on the ground** where it borrows from beside itself, and rims of the lamp post printed on road and
   wall. Seen parts now keep clear of the edges of things in front; borrowed ground is softer.
3. **Nobody can walk yet, and the wires are missing.** Added: glide, hands, footsteps, wind; the photo's eleven wires, which
   fit one span sagging about 20 m down the left street, so the next pole stands near x -40.

Also: kerb face fluted (its grain was laid as if it were flat), film look still to come, awning ends.

## 9. Rebuilt cars (`shots/cars1-*`, `shots/cars2-*`)

The bodies first came out inside out (triangles wound the wrong way); turned round, the one in the lot holds up. Worst:

1. **The photo slides over the parked cars** once you leave its place: the pickup carries the white sedan, the sedan a
   shopfront. Small rounded things now wear the photo only near its own viewpoint, and their own paint elsewhere.
2. **Post-shaped holes** in walls, awnings and pavement. Hidden spots now borrow from the nearest seen part of the same
   surface, sideways along it.
3. **Kerb and near pavement smear** by the motorcycle, and the kerb face is fluted.

Also: awning ends show a plain triangle of trim behind them; the lot's side walls are bare; no wires or signs yet.

## 8. Glass, paint, frame (`shots/glass1-*`)

The photo's frame is clean again and the turret falls on its edges. Worst:

1. **Milky windows.** The photo's glass is nearly black with a faint reflection; mine glowed grey and bent the pole.
   Reflection, dust and room light all cut hard.
2. **Cars, motorcycle, hydrant.** Thrown away and rebuilt as rounded bodies with wings, wheels, chrome and glass.
3. **The bare side wall by the lot,** and bare streets: no wires, no signs, one pole.

Also: the photo's red kerb paint smears across the pavement close to; people in the doorway are flat on the wall.

## 7. Corner blocks and ground (`shots/town2-*`)

Corner windows are clear, the sky is off the parapet, the hard edge of the photo's ground is gone. The page crashed once
on the way: a row of fronts could step past its own end and never stop. Worst:

1. **Invented fronts look like a video game:** flat paint, black holes for windows. Now worn paint, rooms behind the
   glass and a reflection of this street taken from the crossing.
2. **Grain still lines up with itself** at 5 to 20 m, and the lot is greyer than the photo's pale gravel beside it.
3. **The photo's own frame was disturbed:** a cornice in the left edge, a tall building past the far block, the turret
   about 8 cm too far right.

Also: cars, hydrant and motorcycle still pictures on blocks; brick where parked cars hid the bar's shopfront.

## 6. The rest of the town (`shots/town1-*`)

Streets run out to the hills all round; 139,000 triangles, 22 draw calls. Worst:

1. **Corner blocks:** each building's plain body stood exactly in the other side's front and covered its windows.
2. **The ground gives it away:** grain combing into lines from 10 m on, and a hard edge where the photo's ground ends.
3. **Big blank side walls** by the open lot, one of them flat grey. They need brick, a ghost sign, windows, a shed.

Also: the photo's sky printed on the parapet and eave; the invented shop windows are plain dark, with nothing behind.

## 5. Brick from the photo (`shots/brick1-*`)

Unseen walls are now laid from a straightened piece of the left façade, and sit well beside the real thing. Worst:

1. **No town behind the camera.** Built next, from the layout in PLAN.md.
2. **Bare brick where cars and posts hid the shopfronts,** and dark post-shaped holes in the trim and pavement.
3. **Pictures on blocks,** still: hydrant, motorcycle, cars.

Also: the grain on the pavement combs into fine lines; sky from the photo is printed on the turret's right eave.

## 4. Ground repaired (`shots/dress2-*`)

Striping gone; the road at your feet reads as gravel. A straightened road piece (`tex/road.jpg`) was no use for grain:
the camera saw it so flat that every stone came out eight times too long. The grain comes from an unstretched patch.

The three worst things now:

1. **Plain paint wherever the camera could not see:** the neighbour's front, the sides of the cars, and post-shaped
   holes in the shopfronts and pavement. Needs brick, trim and pavement from pieces of the photo, and holes filled
   from what surrounds them.
2. **Nothing behind the camera.** Bare plain to the horizon, flat sky.
3. **Pictures on blocks.** Hydrant, motorcycle and cars carry their surroundings on them; they need true shapes.

Also: the kerb face smears at close range, a hair in the gravel patch repeats, the grain combs into lines far off.

## 3. First dressing (`shots/dress1-*`)

From the photo's own place it is already close to the photograph. From the side, the three worst things:

1. **Striped ground.** The depth check was too strict for ground seen at a shallow angle. Tolerance now grows with
   distance and shallowness.
2. **Bare patches** behind the posts, the awnings, the bay and the cars, and on every side the camera never saw.
   They need brick, trim, pavement and road made from pieces of the photo.
3. **Smeared road and pavement** close to. Far photo pixels are stretched over near ground: keep the photo's broad
   colour there and take the fine grain from a straightened piece of the foreground.

Also: a scrap of sky printed beside the parapet centrepiece, the neighbours' shops printed on the car roofs, the
hydrant and motorcycle are blocks with a picture on them, the photo's wires, masts and sky are missing.

## 2. Line up, corrected (`shots/lineup2-*`)

Turret, gables, centrepiece, lamp post, car row and the crossarm's shadow fall on the photo. 257 draw calls became 16.
Left over: eave slightly heavy, motorcycle a block, far block's roofline too plain.

## 1. Line up, bare shapes (`shots/lineup1-*`)

Falls on the photo: main cornice, both rows of upper windows, sill band, shop cornice, all four awnings, end of the
right façade, crown. The camera solve stands.

Three worst things:

1. **The corner turret.** The roof flares in straight steps instead of one hollow curve, the bay is a plain drum, and
   sky shows through between it and the left wall.
2. **The cars.** The left pair must be seen from behind, nose to the kerb. The right row stands on the pavement: the
   wheels touch the road further out than the boxes do. Pickup's front wheels are 147 px apart, which for a 1.45 m
   track puts it about 48 m off, not 43.5. The eye may be nearer 1.75 m than 1.6. Measure before changing.
3. **Things on the skyline and near by.** No stepped centrepiece on the right parapet, the left gable is too low and
   wide, the near lamp post is a bottle, not a tapered eight-sided post on a flared foot.

Settled by measuring: the pickup's wheels ask for an eye at 1.78 m, the white sedan's for 1.4 m, so 1.6 m stays. The
right kerb is only 8 cm high, which puts it at x -13.8 and the cars back on the road. The left gable was right after all.

Also: shadow striping on the awnings (needs a normal bias), 257 draw calls (merge what never moves), nothing yet
behind the camera, no poles, no wires.
