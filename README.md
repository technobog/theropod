# Theropod

A browser pet sim about hatching, raising and caring for real dinosaurs on your own ranch, inspired by the early-to-mid-2000s virtual pet sites.

All of the game's art is hand-drawn by the project's artist. `docs/art-spec.md` lists every drawing the game needs, with file names, folders and the few rules the code depends on. Art files go in `art/`.

## Direction

- **Real species, current science:** the starting roster is Triceratops, Parasaurolophus, Dilophosaurus, Oviraptor and Spinosaurus.
- **Real plants** in the garden: horsetail, tree fern, cycad and ginkgo.
- **The artist's own style and sizes:** the game is built around the art, not the other way round.
- **Real time, gentle:** eggs, plants and needs keep changing while you're away, but neglected dinosaurs never die.
- **Saved in the browser:** progress lives on the player's device, with no accounts for now.
- **Home and farm first:** the ranch, hatchery, garden, market and dinosaur guide come first; places beyond the farm come later.

## Playing it

Open `index.html` in a web browser: double-clicking the file works, and so does any static web host such as GitHub Pages. There is nothing to install or build.

Until the drawings exist, gray boxes labeled with what goes there stand in for them. Each drawing appears as soon as its file is in `art/` with the name from the art spec.

Add `?debug` to the address (for example `index.html?debug`) for testing tools: speed up time, skip ahead an hour or a day, and add amber.

The game saves by itself in the browser. The Menu has the ranch news, backup download and load, and starting over.

## How it plays (quick pace)

- **Hatchery:** an egg hatches after about 30 minutes in a warm nest. One lighting of the heat lamp lasts 20 minutes; a cold egg just waits, it never spoils. When it hatches, name the baby to bring it to the ranch.
- **Ranch:** feed, play, wash, rest and medicine. Needs drop slowly over real time. A neglected dinosaur gets hungry, dirty, lonely or sick and grows more slowly, but never dies. A well-kept dinosaur is a juvenile after a day and an adult after four. Happy dinosaurs earn visitor tips in the tip jar.
- **Garden:** six plots. Plants grow while the soil is wet (one watering lasts two hours) and wait for you when it dries. Horsetail takes 20 minutes, tree fern an hour, cycad 3 hours, ginkgo 6.
- **Market:** buy eggs, seeds, fish, meat and medicine; sell your harvest. The ranch holds eight dinosaurs.
- **Dinodex:** facts about each species and plant.

All the numbers live in `js/config.js` and `js/data.js` and are easy to change.

## Files

- `index.html`, `css/game.css`: the page and its placeholder styling.
- `js/config.js`: screen size, art settings (pixel or smooth, facing, scale, shadows), where things stand in each scene, placeholder sizes and the game's pace.
- `js/data.js`: species, plants, foods, prices and Dinodex facts.
- `js/state.js`: new game, saving, loading and checking saves.
- `js/sim.js`: time passing: eggs, needs, growth, garden and tips.
- `js/actions.js`: everything the player can do.
- `js/art.js`: finds the drawings by name and shows stand-ins until they exist.
- `js/ui.js`, `js/main.js`, `js/screens/`: the interface and the five screens.
- `tests/`: tests for the game rules. Run them with `node --test` (Node 18 or newer).
