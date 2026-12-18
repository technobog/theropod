# Theropod

A browser pet sim about hatching, raising and caring for real dinosaurs on your own ranch. It's inspired by the early-to-mid-2000s virtual pet sites.

## Style mockups

`mockups/` holds the art-style exploration: four candidate styles, each shown on the Ranch, Hatchery and Garden screens.

| Style | Feel |
|---|---|
| Retro DOS | 16-color EGA palette, dithering, numbered text menus |
| 2000s pet site | Glossy cartoon art, bold outlines, portal layout with tabs and sidebar boxes |
| Field guide | Muted natural color, ink lines and hatching, laid out as a rancher's journal |
| Handheld pixel | 34-color pixel art, dialog box and command menu |

To view them, open `mockups/index.html` in a browser. There's no build step or install, and fonts load from Google Fonts when you're online.

### How the art works

Every dinosaur, egg, plant and scene is drawn **once**, as vector shapes in `mockups/js/art.js`. The style decides how those shapes become pixels:

- **Pixel styles** render at low resolution, snap colors to a fixed palette (with ordered dithering for retro) and add pixel outlines.
- **Smooth styles** render at full resolution with either bold cartoon outlines or thin ink lines, hatching and paper grain.

So whichever style gets picked, the drawings carry over. Hand-drawn art can also replace any drawing later.

### Roster in the mockups

- **Dinosaurs:** Triceratops, Parasaurolophus, Dilophosaurus, Oviraptor and Spinosaurus, drawn "cute but accurate":
  - Dilophosaurus has no movie frill.
  - Oviraptor is feathered and lays blue-green eggs.
  - Spinosaurus has its paddle tail.
- **Plants:** horsetail, tree fern, cycad, ginkgo, monkey puzzle and magnolia.

## Files

```
mockups/
  index.html      viewer: compare one screen across styles, or flip through one style
  css/shell.css   viewer styles
  css/skins.css   the four style skins (each mockup is a fixed 960×600 frame)
  js/art.js       drawing engine: dinosaurs, eggs, plants, scenes, and the four renderers
  js/screens.js   the 12 screen templates and sample content
  js/app.js       viewer behavior
```
