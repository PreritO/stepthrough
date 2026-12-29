# Plan: the church at Las Trampas, January 1943

Pixels are in `reference.jpg` (4096 x 3206). Metres: x to the right, y up, z = -d, where d is the distance into the nave.
The camera stands at x 0, z 0.

## Camera

- **Nave lines** (floor strips, corbel feet, dado, station feet) meet near x 2235, y 1815. Left and right were taken together,
  since each wall alone leans.
- **Horizon 1815** is confirmed by the left chest: its near end and its far end both come out 1.13 m high (0.318 and 0.326 m under the eye).
- **Roll:** level things rise to the right and upright things lean by the same 0.0095, so the camera hung half a degree askew.
- **No tilt:** uprights don't converge. The vanishing point is off the middle (187 px right, 212 px down), taken as lens shift.
- **Focal length 4100 px.** The two round boards over the side altars are ellipses in the photo; they are true circles at f = 4050 to 4250
  (left) and about 3850 (right). At 4100 the station frames come out 0.60 x 0.80 m, one after the other.
- **Eye height 1.45 m** from the stove pipe (7 inch), the bottle (0.2 m) and the chest. Floor strips then lie 1.00 m apart, the bays
  1.7 to 2.0 m long: the 3 x 6 foot burial plots under mission floors.

`p = f / d` pixels a metre. Pixel to world is `at`, `onX`, `onY` in `measure.js`.

## The place

| what | where |
| --- | --- |
| left wall | x -3.60 at the foot, -3.82 at the corbels; -4.15 in the far corner |
| right wall | x 3.22; 3.68 at the rail, 3.83 in the far corner |
| floor strips | x -2.71, -1.71, -0.70, 0.30, 1.32, 2.33 |
| cross joints | d 5.0, 6.75, 8.5, 10.4, 12.4, 14.5 |
| corbels | d 10.4 to 16.9, about 0.65 m apart; feet 5.72 m up; lower ones stick out 0.65 m, upper ones 1.35 m |
| vigas | underside 6.19 m, 0.27 m thick; boards at 6.45 m |
| left altar and its chest | d 7.8 to 9.4, front at x -3.45, chest to x -2.71, 1.13 m high |
| right altar and its chest | d 7.9 to 9.4, front at x 3.05; chest d 8.2 to 9.9 to x 2.50 |
| table | d 6.5 to 7.7 at the aisle, 8.05 at the wall; x 2.13 to the wall, 0.95 m high |
| window | d 10.3 to 11.1, 2.33 to 4.77 m up |
| stove | x 2.07, d 12.5; pipe up to 2.61 m, then into the wall by the window |
| rail and step | d 16.7, step 0.195 m, rail to 1.29 m, opening x -0.92 to 0.69 |
| steps | d 17.55, 17.9, 18.25, 18.6 up to 0.93 m |
| front wall with side altars | d 18.06, opening x -2.25 to 2.0, carved board over it |
| main altarpiece | d 20.8 |
| stations | six on the left, four on the right, 2.26 m up, leaning out 22 degrees |

## Light

- **Sun:** the far reveal of the window is lit, so the sun is behind and to the right. The bar at d 8.4 to 9.5 leads back to the right wall at d 6.1,
  the one at d 13.7 to the seen window. Both agree with a sun 53 degrees off the axis and 33 degrees high: noon in January at 36 degrees north.
- **So there is a second window** in the right wall at d 5.3 to 6.1, out of the picture, shuttered, with one gap.
- **The altar end is bright from above:** behind the last viga the roof steps up, with a long window looking at the altar, as these churches have.
- **Shadows on the left wall** go towards the camera and up: they come from the seen window. They stay where the photo has them.
- **Unseen surfaces** get their light from what the photo shows: its own brightness on wall, floor and ceiling is taken as the source, thrown round the
  room once at the start, and stored.

## Invented

- **Nave behind the camera** to an entrance wall at z 2.6: same walls, strips, bays, vigas, corbels.
- **Choir loft** over the entrance with a carved beam, posts and a plain rail, as Las Trampas has. Under it the double door, shut, light at its edges.
- **Second window** as above. **A second candle cross** over the nave: the rope tied to the left altar runs up to a pulley at d 8, above the picture.
- **Over the altar rail** the raised roof and its window.
- Nothing hangs on the invented walls that isn't usual there. No people.

## How it is made

- Every surface has its own photo pixels where the camera saw it (a picture of who is seen where decides), else a copy of a seen piece, relit.
- `measure.js` camera, `shape.js` shapes, `plate.js` photo and shader, `light.js` light and fill, `shell.js` walls, floor, ceiling, `things.js` what stands
  and hangs in it, `rear.js` the invented half, `air.js` dust, beams and glare, `main.js` walking and the frame loop, `hands.js` thumbs, keys, sound,
  `back.js` coming back after a lock.
- Things are told apart by one byte in that picture, so there can be 255 of them; `main.js` warns when there are more.
