# Theropod art spec

All of the game's art is yours: your style and your sizes. This sheet doesn't tell you how to draw. It lists **what** the game needs drawn, and the few things the code needs from your files so it can load them and line them up. The game is built around your art: the screen size, the layout and how big things appear are set to fit what you draw.

Until a drawing exists, the game shows a labeled gray box in its place, so it can be built and played before the art is done.

If any rule here gets in the way of how you work, tell me and I'll change the code instead.

## What the code needs from your files

1. **File type.** PNG with a transparent background for anything that sits on top of a scene: dinosaurs, eggs, plants, items, props and interface pieces. Full backgrounds can be PNG or JPG.
2. **Any size and resolution.** The game reads each image's real size. For the code, the only thing that matters about size is that things look right *next to each other* (see below).
3. **Keep relative sizes consistent.** Draw related things at the same scale, so a Triceratops adult and a Triceratops hatchling are the right size compared with each other, and the eggs, plants and dinosaurs match. If some drawings come out at different scales, that's fine: tell me how big each should look on screen, and I'll set a size for each one in the code.
4. **Ground on the bottom edge.** For anything that stands on the ground (dinosaurs, eggs, plants, props), put the lowest point of the feet or base on the image's bottom edge, with little empty space around the drawing. Then the game can stand everything on the same ground line.
5. **Face one direction.** Draw dinosaurs, eggs and props all facing the same way, right or left; tell me which. The game mirrors them when they turn around.
6. **Shadows are your call.** If you leave ground shadows out of the dinosaur drawings, the game draws a shadow that follows each dinosaur as it moves. If you'd rather draw them, include them and I'll turn the game's shadows off.

### Pixel art or smooth art

Tell me which you're doing, because the game scales the two differently:

- **Pixel art:** export at actual pixel size (100%, not scaled up). The game enlarges it by whole steps so every pixel stays a crisp square.
- **Painted or smooth art:** export larger than it will appear on screen, for example twice the size, so it stays sharp on high-resolution screens. The game scales it smoothly.

### Animations

An animation is a **strip**: all its frames side by side in one PNG, every frame the same width, left to right in playing order. Put the number of frames in the file name, for example `triceratops-adult-walk-4f.png` for a 4-frame walk.

Every animation for one dinosaur stage uses the same frame size as that stage's still picture, so the dinosaur doesn't jump around when switching poses. If a pose needs more room, make the still's canvas bigger to match.

Separate numbered files (`triceratops-adult-walk-1.png`, `-2`, ...) work too, if your drawing app makes strips awkward.

### Names and folders

Use lowercase and hyphens, no spaces: `species-stage-pose.png`.

```
art/
  dinos/      triceratops-adult-idle.png, triceratops-adult-walk-4f.png, ...
  eggs/       triceratops-egg.png, triceratops-egg-hatching.png, ...
  plants/     horsetail-1.png, horsetail-2.png, horsetail-3.png, ...
  items/      food-fern.png, seed-ginkgo.png, ...
  props/      nest.png, heat-lamp-off.png, heat-lamp-on.png, ...
  scenes/     ranch.png, ranch-front.png, hatchery.png, garden.png, ...
  ui/         window.png, button.png, icon-amber.png, ...
  effects/    heart-3f.png, zzz-3f.png, ...
  reference/  example drawings (the game doesn't load these)
```

### Getting your art into the game

Either upload the files here in our chat and I'll put them in the right folder, or upload them to the matching `art/` folder on GitHub. A file shows up in the game as soon as it's in place with the right name.

## What to draw

**Phase 1** is the minimum to play the core loop: hatch an egg, raise a dinosaur, grow food. **Phase 2** adds life and polish. The game works with whatever exists and falls back to the still picture when an animation is missing.

### Dinosaurs

Five species: Triceratops, Parasaurolophus, Spinosaurus, Dilophosaurus and Oviraptor. Each has three growth stages: **hatchling**, **juvenile** and **adult**.

Poses for **each** species and stage:

| File | Frames | Phase | What it is |
|---|---|---|---|
| `…-idle.png` | 1 | 1 | Standing still, relaxed. Used whenever a pose is missing. |
| `…-blink-2f.png` | 2 | 2 | Eyes open, eyes closed. The game blinks now and then. |
| `…-walk-4f.png` | 4 (or as many as you like) | 2 | A walk loop for wandering around the ranch. |
| `…-eat-2f.png` | 2 | 2 | Head down eating, head up chewing. |
| `…-sleep.png` | 1 | 2 | Lying down, eyes shut. |
| `…-happy.png` | 1 | 2 | After play or a treat. |
| `…-sad.png` | 1 | 2 | Hungry, dirty, lonely or sick. |

Frame counts are suggestions; the number in the file name tells the game how many there are. In Phase 1 that's 15 drawings (5 species × 3 stages). Example names: `parasaurolophus-juvenile-idle.png`, `oviraptor-hatchling-walk-4f.png`.

### Eggs

For each of the five species:

| File | Phase | What it is |
|---|---|---|
| `species-egg.png` | 1 | The whole egg. Each species' egg should look different. |
| `species-egg-hatching.png` | 1 | The shell broken open with the baby's head poking out. |
| `species-egg-cracked.png` | 2 | Cracks showing, shortly before hatching. |
| `species-egg-shell.png` | 2 | The empty broken shell, left behind after hatching. |

### Garden plants

Four crops, each with three growth stages: 1 sprout, 2 growing, 3 ready to harvest. All are Phase 1:

- Horsetail: `horsetail-1.png`, `horsetail-2.png`, `horsetail-3.png`
- Tree fern: `tree-fern-1.png` …
- Cycad: `cycad-1.png` …
- Ginkgo: `ginkgo-1.png` …

### Items (icons)

| File | Phase | What it is |
|---|---|---|
| `seed-horsetail.png`, `seed-tree-fern.png`, `seed-cycad.png`, `seed-ginkgo.png` | 1 | Seed packets or spores, for the seed bag and market. |
| `food-horsetail.png`, `food-fern.png`, `food-cycad.png`, `food-ginkgo.png` | 1 | The harvested food. |
| `food-fish.png`, `food-meat.png` | 1 | Bought at the market for the meat and fish eaters. |
| `food-shellfish.png` | 2 | An extra food for Oviraptor. |
| `medicine.png`, `brush.png`, `ball.png` | 2 | Care items: medicine, a wash brush and a toy. |

Draw all the icons at the same size as each other, so they line up in lists.

What each species eats: Triceratops and Parasaurolophus eat plants; Dilophosaurus eats meat and fish; Spinosaurus mostly eats fish; Oviraptor eats a mix of plants, shellfish and the odd bit of meat.

### Scenes (full backgrounds)

| File | Phase | What it is |
|---|---|---|
| `ranch.png` | 1 | The paddock where the dinosaurs live: grass, fence, trees, a pond, a feeding trough. Leave open ground for the dinosaurs to walk on. |
| `hatchery.png` | 1 | The inside of the hatchery, with room for three nests. |
| `garden.png` | 1 | Six garden plots. |
| `market.png` | 2 | A market stall or shop counter. |
| `ranch-front.png` | 2 | Optional: things the dinosaurs can walk behind (front bushes, fence posts), on a transparent layer the same size as `ranch.png`. |

Draw all the scenes at the same size and shape as each other. **Your first background sets the game's screen size and shape.** Once I have it, I'll size the screen and lay out the windows and buttons around it, and I'll tell you which areas they'll cover. For each scene, I'll ask you where things are (the walkable ground, the nests, the plots), or you can mark them on a copy and I'll measure.

### Hatchery and ranch props

| File | Phase | What it is |
|---|---|---|
| `nest.png` | 1 | A straw nest that holds an egg. |
| `heat-lamp-off.png`, `heat-lamp-on.png` | 1 | The lamp above each nest. |
| `dung-1.png`, `dung-2.png` | 2 | Small and large dung piles to clean up, which sell as fertilizer. |
| `trough-empty.png`, `trough-full.png` | 2 | Only if the trough isn't part of the ranch background. |

If any of these are drawn into a background instead, that's fine; tell me and I'll leave them out.

### Interface

| File | Phase | What it is |
|---|---|---|
| `window.png` | 1 | A frame or panel for windows and menus. The game stretches it to any size by keeping the four corners as drawn and stretching the edges. Tell me how big the corners are, or draw a few fixed-size panels instead and I'll design the layout around them. |
| `button.png`, `button-hover.png`, `button-pressed.png` | 1 | A button in its normal, hovered and pressed states. Stretched the same way as the window. |
| `icon-amber.png` | 1 | The money (amber). |
| `icon-fullness.png`, `icon-happiness.png`, `icon-cleanliness.png`, `icon-energy.png`, `icon-health.png` | 1 | The five care stats. |
| `tab-ranch.png`, `tab-hatchery.png`, `tab-garden.png`, `tab-market.png`, `tab-dex.png` | 2 | Icons for the screen tabs; until then the tabs show words. |
| `icon-feed.png`, `icon-play.png`, `icon-wash.png`, `icon-rest.png`, `icon-info.png` | 2 | Icons for the care actions. |

For text, we'll pick a font that suits your art together. You could also draw your own letters later.

### Effects (small animations, Phase 2)

`heart-3f.png` (affection), `zzz-3f.png` (sleeping), `stink-3f.png` (needs a wash), `sparkle-3f.png` (clean, hatched, harvested), `water-3f.png` (watering).

## Counts

- **Phase 1:** 15 dinosaurs, 10 eggs, 12 plant stages, 10 items, 3 scenes, 3 props (the nest and the lamp on and off) and 10 interface pieces (the window, three button states, the amber icon and five stat icons). That's 63 drawings.
- **Phase 2:** the dinosaur animations and poses, the other eggs, items, scenes, props, icons and effects.

## Things to tell me when you start

- Pixel art or smooth art.
- Which way your dinosaurs face.
- Whether you're drawing ground shadows.
- Roughly how big things are on your canvas, or just send the first few drawings and I'll work it out from those.
