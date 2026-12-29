# Notes: the church at Las Trampas, January 1943

## What holds up

- **The opening.** From the photographer's place every pixel is the photo's own, on the computer and on an upright phone.
- **The nave,** from the entrance to the rail, both ways. The left wall with its altar, chest and stations is the best of it: walking up to it changes
  neither colour nor sharpness.
- **The floor,** down to one's feet, with the bar of sun. **The ceiling** with its corbels.
- **The altar** from the rail and from the top of the stairs, looking straight at it.

## What still gives it away

- **The dressed figures from the side.** On the table left of the altar, from the top of the stairs, their cloth is streaked and smooth like glazed clay.
  The photo shows only their fronts, about 100 pixels wide, and round the sides those are drawn out. This is the weakest spot.
- **The entrance end is plain.** Loft, door and benches are invented; their edges are cleaner than anything in the photo, the walls there dark and even.
- **The prints of the stations.** The camera saw the right row from behind or aslant, so once one walks it wears prints from the left; some are blurred.
- **The table by the right wall:** soft at its back edge, the bag on it a smooth lump.
- **The pulpit's carving** is one seen side turned over and over; close by it looks like a kaleidoscope.
- **The far floorboards** are drawn out a little at a flat angle, and the loft's posts are soft from 0.4 m.
- **The altar's front behind the gates** is its other half and its upper leaves again, so the pattern at its left end repeats.

## Six good places to stand (`x,z,yaw`)

| place | what |
| --- | --- |
| `0,-0.8,0` | the photographer's place, at eye height |
| `0,-7,0` | the middle of the nave, stove on the right |
| `0.3,-6.5,-55` | the left altar, its chest and the stations |
| `0,-9,25` | stove, pipe and the bright window |
| `0,-14.5,0` | at the rail, before the altar |
| `0,-16.2,180` | from the step back down the whole church |

## Invented

The entrance wall with its door, the choir loft, the second window (the bar of sun asks for one), the raised roof over the rail and its window, the nave's
candle cross, the insides of the two gilt frames, the backs of everything. More of it in `PLAN.md`.

## Measured, with the final files

| | found | limit |
| --- | --- | --- |
| drawing one view (`cost`, 8 views) | 0.46 to 0.83 ms | 2 ms |
| triangles, draw calls | 171,388 and 3 | 1.5 million, 250 |
| ready | 1.5 s here, 4.8 s in the simulator | 10 s |
| page memory in the simulator | 230 MB, 494 MB at most | 350 MB, 600 MB |
| textures | about 110 MB, reckoned and not measured | 215 MB |
| errors | none in Chromium or Safari | |

`cost` goes by the clock, so it counts whatever else the Mac is doing. Some runs just before gave up to 4.6 ms, jumping from view to view, and as much with
the newest change switched off. The run in the table was made alone.

Walks into both walls, both posts, a rear corner, the stove's corner, the entrance door, the rail and up the stairs all stop or slide, and the view turns
along a wall.

## Not tried

- **A real iPhone.** Safari ran in the simulator, on the Mac's graphics chip; 60 frames a second on a phone is likely from the numbers, not seen.
- **The sound.** It is made and starts at the first touch, but nobody has listened to it.
- **Coming back after a lock,** and **the picture getting coarser on a slow phone.** Both are written, neither was made to happen.
- **Two thumbs at once** on glass.

## Files

- `tex/plan-near.jpg`, `plan-far.jpg`, `plan-left.jpg`, `plan-front.jpg` were for measuring; the page doesn't load them.
- `print.jpg` wasn't made in this work and isn't loaded. It was left alone.
- `shots/` holds the pictures of all rounds.
