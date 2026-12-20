# Theropod art spec

This is the list of every drawing the game needs, with the sizes and rules the game code depends on. You draw everything; the code loads your files. Until a drawing exists, the game shows a labeled gray box of the same size in its place, so the game can be built and played before the art is done.

The sizes here are proposals. Tell me if anything doesn't suit how you draw, and I'll change the code to match. It's easiest to settle the sizes before you've drawn a lot.

## The screen

The game screen is **960 × 540 game pixels**. That's wide like a TV, and close to the size of the old mockups.

- On a big monitor, the game scales up by whole steps (2×, 3×), so every pixel stays a crisp square.
- On a smaller screen it shrinks to fit. Pixel art drawn for 960 × 540 looks a little soft when shrunk; see the open questions at the end.

## Rules for every drawing

1. **Draw at actual size.** One pixel you draw is one game pixel. Export at 100% (1×). Don't scale up before saving, because the game does the scaling.
2. **PNG with a transparent background.** Each pixel is either fully solid or fully transparent, with no soft, half-transparent edges. (Full-screen backgrounds have no transparency.)
3. **Face right.** Dinosaurs, eggs and props face right. The game mirrors them when they walk left.
4. **Feet on the bottom row.** For anything that stands on the ground, the lowest pixel of the feet (or base) sits on the image's bottom row. Leave at most 2 px of empty space around the drawing.
5. **Light from the top left**, so everything in a scene matches.
6. **No ground shadows.** The game draws a soft shadow under each dinosaur, so it can follow them as they move.
7. **Colors are up to you.** Keeping each species to a consistent palette across its stages makes the growth feel natural.

### Animations

An animation is a **strip**: all its frames side by side in one PNG, every frame the same width, left to right in playing order. Put the number of frames in the file name, for example `triceratops-adult-walk-4f.png` for a 4-frame walk.

Every animation for one dinosaur stage uses the same frame size as that stage's still picture, so the dinosaur doesn't jump around when switching from standing to walking. If a pose needs more room, make the still's canvas bigger to match.

### Names and folders

Use lowercase and hyphens, no spaces: `species-stage-pose.png`.

```
art/
  dinos/      triceratops-adult-idle.png, triceratops-adult-walk-4f.png, ...
  eggs/       triceratops-egg.png, triceratops-egg-hatching.png, ...
  plants/     horsetail-1.png, horsetail-2.png, horsetail-3.png, ...
  items/      food-fern.png, seed-ginkgo.png, ...
  scenes/     ranch.png, ranch-front.png, hatchery.png, garden.png, ...
  ui/         window.png, button.png, icon-amber.png, ...
  effects/    heart-3f.png, zzz-3f.png, ...
  reference/  your example drawings (the game doesn't load these)
```

### Getting your art into the game

Either upload the PNG files here in our chat and I'll put them in the right folder, or upload them to the matching `art/` folder on GitHub. A file shows up in the game as soon as it's in place with the right name. Nothing else needs to change.

## What to draw

**Phase 1** is the minimum to play the core loop: hatch an egg, raise a dinosaur, grow food. **Phase 2** adds life and polish. The game works with whatever exists and falls back to the still picture when an animation is missing.

### Dinosaurs

Five species, three growth stages each: **hatchling**, **juvenile**, **adult**.

| Species | Adult, about | Juvenile, about | Hatchling, about |
|---|---|---|---|
| Triceratops | 200 × 100 | 120 × 64 | 64 × 40 |
| Parasaurolophus | 200 × 110 | 120 × 72 | 64 × 44 |
| Spinosaurus | 220 × 120 | 132 × 76 | 72 × 44 |
| Dilophosaurus | 180 × 100 | 108 × 64 | 60 × 40 |
| Oviraptor | 130 × 90 | 84 × 60 | 48 × 36 |

These are rough canvas sizes (width × height in pixels) to keep the species in proportion with each other. They aren't strict, because the game reads each image's real size. Babies get big heads and eyes and short snouts and tails, as you'd expect.

Poses for **each** species and stage. Use the still's canvas size for every pose.

| File | Frames | Phase | What it is |
|---|---|---|---|
| `…-idle.png` | 1 | 1 | Standing still, relaxed. Used everywhere else when a pose is missing. |
| `…-blink-2f.png` | 2 | 2 | Eyes open, eyes closed. The game blinks now and then. |
| `…-walk-4f.png` | 4 | 2 | A walk loop for wandering around the ranch. |
| `…-eat-2f.png` | 2 | 2 | Head down eating, head up chewing. |
| `…-sleep.png` | 1 | 2 | Lying down, eyes shut. |
| `…-happy.png` | 1 | 2 | After play or a treat: head up, mouth open. |
| `…-sad.png` | 1 | 2 | Hungry, dirty, lonely or sick: head low. |

In Phase 1 that's 15 drawings (5 species × 3 stages). Example names: `parasaurolophus-juvenile-idle.png`, `oviraptor-hatchling-walk-4f.png`.

### Eggs (about 32 × 40 each; Spinosaurus and Triceratops eggs can be a little bigger)

For each of the five species:

| File | Phase | What it is |
|---|---|---|
| `species-egg.png` | 1 | The whole egg. Each species' egg should look different. |
| `species-egg-hatching.png` | 1 | The shell broken open with the baby's head poking out. Same canvas size as the egg, or taller if the head needs room. |
| `species-egg-cracked.png` | 2 | Cracks showing, shortly before hatching. |
| `species-egg-shell.png` | 2 | The empty broken shell, left behind after hatching. |

### Garden plants

Four crops, each with three growth stages: 1 sprout, 2 growing, 3 ready to harvest. They stand in a garden plot about 64 px wide.

| Plant | Stages 1 / 2 / 3, about | Phase |
|---|---|---|
| Horsetail (`horsetail-1.png`, `-2`, `-3`) | 16 × 16 / 32 × 40 / 48 × 64 | 1 |
| Tree fern (`tree-fern-…`) | 20 × 16 / 40 × 40 / 64 × 72 | 1 |
| Cycad (`cycad-…`) | 20 × 16 / 40 × 32 / 64 × 56 | 1 |
| Ginkgo (`ginkgo-…`) | 16 × 20 / 32 × 48 / 64 × 96 | 1 |

### Items (icons, 32 × 32 each)

| File | Phase | What it is |
|---|---|---|
| `seed-horsetail.png`, `seed-tree-fern.png`, `seed-cycad.png`, `seed-ginkgo.png` | 1 | Seed packets or spores, shown in the seed bag and market. |
| `food-horsetail.png`, `food-fern.png`, `food-cycad.png`, `food-ginkgo.png` | 1 | The harvested food. |
| `food-fish.png`, `food-meat.png` | 1 | Bought at the market for the meat and fish eaters. |
| `food-shellfish.png` | 2 | An extra food for Oviraptor. |
| `medicine.png`, `brush.png`, `ball.png` | 2 | Care items: medicine, a wash brush and a toy. |

What each species eats: Triceratops and Parasaurolophus eat plants; Dilophosaurus eats meat and fish; Spinosaurus mostly eats fish; Oviraptor eats a mix of plants, shellfish and the odd bit of meat.

### Scenes (backgrounds, 960 × 540 each, no transparency)

| File | Phase | What it is |
|---|---|---|
| `ranch.png` | 1 | The paddock where the dinosaurs live: grass, fence, trees, a pond, a feeding trough. Keep the lower half fairly open, because that's where the dinosaurs walk. |
| `hatchery.png` | 1 | The inside of the hatchery: room for three nests with heat lamps. |
| `garden.png` | 1 | Six garden plots in two rows of three. Send me the plots' positions, or mark them and I'll measure. |
| `market.png` | 2 | A market stall or shop counter. |
| `ranch-front.png` | 2 | Optional: things the dinosaurs can walk behind (front bushes, fence posts) on a transparent layer, same size as `ranch.png`. |

The game's windows and buttons sit on top of the scenes, mostly along the top and bottom edges, so keep important details away from the top 48 px and the bottom 120 px.

### Hatchery and ranch props

| File | Size, about | Phase | What it is |
|---|---|---|---|
| `nest.png` | 120 × 48 | 1 | A straw nest that holds an egg. |
| `heat-lamp-off.png`, `heat-lamp-on.png` | 48 × 64 | 1 | The lamp above each nest. The game adds the warm glow. |
| `dung-1.png`, `dung-2.png` | 24 × 16 | 2 | Small and large dung piles to clean up, which sell as fertilizer. |
| `trough-empty.png`, `trough-full.png` | 96 × 40 | 2 | If the trough isn't part of the ranch background. |

### Interface

| File | Size | Phase | What it is |
|---|---|---|---|
| `window.png` | 48 × 48 | 1 | A frame the game stretches to any window size. The game keeps the four 16 × 16 corners as drawn, stretches the edges between them, and fills the middle with the center. |
| `button.png`, `button-hover.png`, `button-pressed.png` | 48 × 24 | 1 | Stretched the same way, with 8 × 8 corners. |
| `icon-amber.png` | 16 × 16 | 1 | The money (amber). |
| `icon-fullness.png`, `icon-happiness.png`, `icon-cleanliness.png`, `icon-energy.png`, `icon-health.png` | 16 × 16 | 1 | The five care stats. |
| `tab-ranch.png`, `tab-hatchery.png`, `tab-garden.png`, `tab-market.png`, `tab-dex.png` | 24 × 24 | 2 | Icons for the screen tabs; until then the tabs show words. |
| `icon-feed.png`, `icon-play.png`, `icon-wash.png`, `icon-rest.png`, `icon-info.png` | 24 × 24 | 2 | Icons for the care actions. |

Text uses a pixel-style font, so you don't need to draw letters. A hand-drawn font could come later.

### Effects (small animations, Phase 2)

`heart-3f.png` (affection), `zzz-3f.png` (sleeping), `stink-3f.png` (needs a wash), `sparkle-3f.png` (clean, hatched, harvested), `water-3f.png` (watering). About 16 × 16 per frame.

## Counts

- **Phase 1:** 15 dinosaurs, 10 eggs, 12 plant stages, 10 items, 3 scenes, 4 props and 11 interface pieces. That's 65 drawings.
- **Phase 2:** the dinosaur animations and poses, the other eggs, items, scenes, props, icons and effects.

## Open questions

- **Screen size.** Is 960 × 540 right, and how much does playing on phones matter? The old pet sites were played on computers. If phones matter, the game can switch to a tall layout on a phone, which changes how the scenes are drawn.
- **Your drawing app.** If it can only export at 2× or larger, tell me the factor and the game will read your files at that size instead.
