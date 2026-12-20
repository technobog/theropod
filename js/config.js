/* Theropod: settings in one place.
   Everything here is meant to be changed once the artist's drawings arrive:
   screen size, where things stand in each scene, how big the gray
   placeholder boxes are, and how fast time runs. */
(function (TR) {
  'use strict';

  var MIN = 60 * 1000;
  var HOUR = 60 * MIN;
  var DAY = 24 * HOUR;

  TR.MIN = MIN;
  TR.HOUR = HOUR;
  TR.DAY = DAY;

  TR.CONFIG = {
    // Logical screen size. Provisional: the first background the artist
    // draws sets the real size and shape.
    stage: { w: 960, h: 540 },
    hudHeight: 48,
    panelHeight: 132,

    art: {
      base: 'art/',
      // true = pixel art: crisp pixels, enlarged by whole steps only.
      pixel: false,
      // Overall size of drawings on screen, then per folder.
      scale: { all: 1, dinos: 1, eggs: 1, plants: 1, items: 1, props: 1, ui: 1, effects: 1 },
      // Per-file sizes, for drawings made at a different scale.
      // Example: 'triceratops-adult-idle': 0.5
      fileScale: {},
      // Which way the drawings face. The game mirrors them to turn round.
      facing: 'right',
      // Draw a soft ground shadow under dinosaurs.
      shadows: true,
      // Corner sizes for window.png and button*.png (9-slice).
      windowCorner: 16,
      buttonCorner: 8,
      // Animation speed in frames per second.
      fps: 6,
      // Frame counts tried for each animation. The spec suggests these;
      // the number in the file name is what counts.
      frames: { blink: [2, 3], walk: [4, 6, 8, 3], eat: [2, 3, 4], effect: [3, 4] }
    },

    // Size of the gray box shown until a drawing exists, in screen units.
    placeholder: {
      dino: {
        hatchling: { w: 76, h: 56 },
        juvenile: { w: 120, h: 88 },
        adult: { w: 180, h: 130 }
      },
      // Bigger and smaller species, relative to the sizes above.
      speciesSize: {
        triceratops: 1.0,
        parasaurolophus: 1.0,
        dilophosaurus: 0.85,
        oviraptor: 0.75,
        spinosaurus: 1.25
      },
      egg: { w: 40, h: 52 },
      nest: { w: 120, h: 44 },
      lamp: { w: 60, h: 90 },
      plant: { 1: { w: 44, h: 36 }, 2: { w: 64, h: 70 }, 3: { w: 84, h: 100 } },
      icon: { w: 28, h: 28 },
      statIcon: { w: 18, h: 18 }
    },

    // Where things stand, in screen units (feet / base position).
    layout: {
      ranch: {
        walk: { x1: 70, x2: 890, y1: 250, y2: 396 },
        capacity: 8
      },
      hatchery: {
        nests: [{ x: 210, y: 360 }, { x: 480, y: 360 }, { x: 750, y: 360 }],
        lampHeight: 150
      },
      garden: {
        plots: [
          { x: 230, y: 255 }, { x: 480, y: 255 }, { x: 730, y: 255 },
          { x: 210, y: 380 }, { x: 480, y: 380 }, { x: 750, y: 380 }
        ]
      }
    },

    // Walking speed in screen units per second.
    walkSpeed: { hatchling: 28, juvenile: 42, adult: 52 },

    // How fast things happen. "Quick" pace.
    pace: {
      step: MIN, // the simulation moves in steps of at most this long
      maxCatchUp: 30 * DAY, // time away beyond this is not simulated
      awaySummaryAfter: 5 * MIN,

      egg: {
        hatchTime: 30 * MIN, // time at full warmth
        lampTime: 20 * MIN, // how long one lighting of the lamp lasts
        warmUp: 600, // warmth per hour while the lamp is on
        coolDown: 120, // warmth per hour while it's off
        fullWarmth: 60, // at or above: full speed
        halfWarmth: 30, // at or above: half speed; below: paused
        startWarmth: 40, // a newly placed egg
        crackedAt: 0.8 // show the cracked egg from this far along
      },

      dino: {
        // Change per hour while awake.
        awake: { fullness: -8, happiness: -4, cleanliness: -3, energy: -6 },
        // Change per hour while asleep.
        asleep: { fullness: -4, happiness: -2, cleanliness: -1.5, energy: 25 },
        healthLoss: 6, // per hour while starving or filthy
        healthGain: 3, // per hour while every need is at least `wellAt`
        wellAt: 40,
        sickBelow: 25,
        recoverAt: 60,
        lowAt: 20, // a need below this slows growth
        juvenileAt: 1 * DAY, // growth time
        adultAt: 4 * DAY,
        growthSick: 0.25,
        growthLow: 0.5
      },

      tips: {
        perHour: { hatchling: 2, juvenile: 4, adult: 8 },
        fullAt: 50, // happiness for full tips
        halfAt: 25, // happiness for half tips
        jarMax: 300 // the tip jar stops filling here
      },

      garden: {
        waterUse: 50 // per hour; a full can lasts two hours
      },

      care: {
        play: { happiness: 20, energy: -10, cleanliness: -5, minEnergy: 15 },
        wash: { happiness: 5 },
        favoriteBonus: 10,
        medicine: 40
      }
    },

    start: {
      amber: 100,
      inventory: {
        'seed-horsetail': 4,
        'seed-tree-fern': 2,
        'food-horsetail': 6,
        'food-fish': 4,
        'food-meat': 4
      }
    },

    saveKey: 'theropod-save-v1',
    autosaveEvery: 10 * 1000,
    logLength: 50
  };
})(globalThis.TR = globalThis.TR || {});
