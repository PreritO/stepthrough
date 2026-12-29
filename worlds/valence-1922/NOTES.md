# Notes: a mechanic's yard, rue de Valence, Paris, June 1922

How the place was measured is in `PLAN.md`, what was found and mended in `ROUNDS.md`.

## Six good places to stand

As `x,z,yaw`:

- `0,3.5,8`: the whole yard from behind the photographer's place
- `0.6,-1.2,6`: car, stairs and garage
- `-1,-2.5,-10`: the motorcycles before the shed
- `-3.4,-6,150`: back towards the street: lean-to, street house, passage
- `2.4,13,0`: out of the passage into the yard
- `-0.4,-12.4,-20`: inside the garage

The stairs can be climbed too: from `5.6,-8.2,-39` straight ahead, up to the landing over the tiles.

## What holds up

- **The photo's own view.** Compared after the last change. The only differences are the print's faults: the white blob low at the left and two marks at the upper edge.
- **Walking up** to the car (5 m to arm's length) and to the shed's whitewashed wall: colour, brightness and sharpness stay the same, judged by eye.
- **The ground,** from one's feet to the far wall.
- **Upright phone views,** in Safari on the iPhone simulator too.
- **Behind the photographer.** Street house, passage, lean-to and workshop are invented, but made of the photo's own plaster, stone, boards and tiles.

## What still gives it away

- **The car from close by.** Its sheet metal is the photo's, enlarged. Bright and dark shapes on scuttle and bonnet are reflections of 1922 and stay where they are when one moves. Edges of seats and hood are
  smeared when seen from the garage's side.
- **The invented part of the right wall** is evenly stained. Next to the real part one can tell where the photo ends.
- **The engine with the flywheel** has a plain back.
- **Tiles left of the photo** are drawn out into short dashes.
- **The ground before the shed's door** keeps a few drawn-out stripes, seen from the left (`shots/r31-4.png`).
- **The passage and the garage** have simple things in them: tins, barrels, tyres.
- **Far houses** are plain; the big one at the left ends in a dark side.
- **Letters** on the crate and the number plates are as soft as in the photo.

## The limits

| what | limit | measured |
| --- | --- | --- |
| ready | 10 s | 1.6 to 3.4 s in Chrome, 4.5 to 5.6 s in Safari on the simulator |
| page's memory | 600 MB loading, 350 MB after | 498 MB and 301 MB |
| triangles, draw calls | 1.5 million, 250 | at most 352,000 and 180 in the views looked at |
| textures | 215 MB | about 72 MB, reckoned from their sizes, not measured |
| errors | none | none, in both |
| `cost` | 2 ms | **not settled**, see below |

**Drawing time.** `cost` gives two different answers for one and the same view, in turn, without anything having changed: the view from `0.6,-1.2,6` eight times in a row took 6.5, 1.7, 6.5, 1.9, 1.7, 6.9,
1.7, 7.7 ms. In the low state the views take 0.5 to 1.9 ms, except the whole yard from `0,3.5,8` with 2.05 and 2.33 ms, a little over the limit. In the high state they take 3 to 16 ms, even the bare sky up to
4.5. Before these last rounds a run gave 1.4 ms at worst. Cheaper texture filtering didn't change either state, so it doesn't look like the shader, but the cause was not found. Leaving the simulator on a bare
sky didn't help. To do: measure again after a restart, and on a real phone. The world lowers its pixel ratio by itself when pictures take too long.

## Not tested

- **A real iPhone:** speed, thumbs, turning along a wall, locking it and coming back.

## Changed after the build

- **The light is worked out beforehand** (`tex/light.json`, see `light.js`). After a change to any shape, open the page with `?bake` and save `window.world.baked` there, or every visit works it out anew.
- **The garage** can be entered from the left of the car too: one steps over the low block with the vice.
- **The dash** no longer shows its board as dark teeth through the metal.
- **Footsteps** began with a click: a gain is 1 until it is told otherwise. Now they peak at about -17 dB, and the yard stands at -42 dB.
