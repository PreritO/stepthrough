# Stepthrough

Walk into a photograph.

[![A photo of a Paris courtyard from 1922 opens up, and the camera walks past the car and up the stairs](docs/walk.gif)](docs/stepthrough.mp4)

*Filmed in the real thing, picture by picture ([the whole film, with sound](docs/stepthrough.mp4)). It runs like this in a phone's browser.*

**[Walk in it yourself](https://prerito.github.io/stepthrough/)**, on a phone or a computer. Left thumb walks, right thumb
looks. On a computer it's WASD or the arrows, and drag to look.

Give it one photo, and Claude rebuilds the place as a 3D world: it works out where the camera stood, builds everything in
real metres, lays the photo over it, and makes up what the photo doesn't show, like the rest of the yard or the wall behind
you. The result is a plain web page. No game engine, no app.

| | |
|---|---|
| **Dillon, Montana, 1942** | a street corner, with the shops along both streets |
| **Las Trampas, New Mexico, 1943** | inside an old adobe church |
| **Rue de Valence, Paris, 1922** | a mechanic's yard, with stairs you can climb and a garage you can enter |

## Walk around at home

You need [Node](https://nodejs.org) 24 or newer (made with 26).

```bash
git clone https://github.com/PreritO/stepthrough && cd stepthrough
bin/serve
```

Then open http://localhost:8042. `bin/serve --wifi` also opens it to phones on your Wi-Fi.

## Step into your own photo

You need a Mac with Apple silicon, and [Claude Code](https://claude.com/claude-code), signed in. Once:

```bash
xcode-select --install                                  # Apple's command line tools
npm install                                             # playwright-core, so that Claude can look at what it builds
npx playwright-core install chromium-headless-shell     # and the browser it looks with, about 100 MB
```

Run `bin/serve`, then `bin/key` to open the wall as its owner, and drop a photo on the empty print. From a phone: start with
`bin/serve --wifi`, tap "Upload a photo", and press Allow on the Mac.

- **It takes one to two hours a photo**, and a good piece of your Claude plan. Claude Opus builds, looks at pictures of its
  world beside the photo, and corrects, over and over. One world is built at a time, and you can walk around in it meanwhile.
- **Good photos:** outdoors or a whole room, large, sharp, with few people in it. Street corners, courtyards, churches,
  shops, old family places.
- **The photo is sent to Anthropic**, through your own Claude Code. Nothing else leaves your Mac. Your photos and worlds are
  called `my-…`, and git ignores them.
- It runs on your own plan, so it's for you. To build worlds for other people, use an API key.
- Optional: put Apple's [Depth Anything V2](https://huggingface.co/apple/coreml-depth-anything-v2-small)
  (`DepthAnythingV2SmallF16.mlpackage`, 50 MB) in `tools/`. It gives Claude a rough idea of what is near and what is far.

## How it works

```
photo ──> Claude Code ──> a world: Three.js, in metres ──> any browser
              ^                        │
              └──── pictures of it ────┘
```

- **[`guide/BUILD.md`](guide/BUILD.md) is the heart of it:** what Claude is told. Find the camera, build exact shapes, put the
  photo on them, continue it where nobody could see, then walk through it and mend the five worst things. Again and again.
  It also holds everything that went wrong in the worlds so far. Change it, and every new world changes.
- **`bin/eyes.mjs` is how Claude sees:** it takes pictures of the running world from any spot, compares them with the photo,
  measures how long a picture takes to draw on a phone, and how loud the footsteps are.
- **Kept in its own folder.** While it builds, Claude can only change files in that world's folder, and only run `eyes.mjs`
  for it. Worlds also run on their own port, away from the key that lets you add photos.
- **Nothing is downloaded for a world.** Every surface comes from the photo itself.

## Build on it

| | |
|---|---|
| `bin/serve` | the wall, the uploads, and builds, one after the other |
| `bin/build <world> ["what to do"]` | one build, or another round with your own wish: `bin/build dillon-1942 "Let it rain"` |
| `node bin/eyes.mjs` | look at a world the way Claude does |
| `bin/site` | writes the wall and its worlds as plain files, for any web host |
| `node film/film.mjs` | films the worlds (after `bin/site`, needs `ffmpeg`) |
| `bin/pull-logs` | how the last visits went: loading time, frame rate, sound |

Each world explains itself: `PLAN.md` has the measurements, `ROUNDS.md` what was wrong and how it was mended, `NOTES.md` where
to stand and what still gives it away.

**To show a world of yours to others,** give its folder in `worlds/` and its card in `cards/` a name that doesn't begin with
`my-`, set `"shown": true` in the card, and push to your own copy on GitHub. With Settings > Pages > Source on "GitHub Actions",
it has its own address a minute later.

Things worth trying: a rough world in a minute instead of an hour, people who move, weather and night, panoramas, two photos of
the same place, VR glasses.

## Known limits

- What the photo doesn't show is made up. It fits the place, but it isn't history.
- People in a photo become flat figures or are left out. Trees and leaves are the hardest to get right.
- Up close, a small photo looks soft.
- Tried on an iPhone and in Chrome on a Mac. Older phones get a coarser picture.

## The photos

- **Dillon:** Russell Lee, August 1942, for the US Farm Security Administration / Office of War Information. Public domain.
  [Library of Congress, fsac.1a35017](https://commons.wikimedia.org/wiki/File:Russell_Lee_street_corner_Dillon_Montana.jpg)
- **Las Trampas:** John Collier Jr., January 1943, for the same office. Public domain.
  [Library of Congress, fsac.1a34494](https://commons.wikimedia.org/wiki/File:Church_of_Trampas,_Taos_Co.,_N(ew)_M(exico)_LCCN2017878741.tif).
  It's still a place of worship.
- **Rue de Valence:** Eugène Atget, June 1922. CC0.
  [The Metropolitan Museum of Art, DP124608](https://commons.wikimedia.org/wiki/File:Cour,_7_rue_de_Valence_MET_DP124608.jpg)

The code is [MIT](LICENSE). [Three.js](https://threejs.org) is included, also MIT.
