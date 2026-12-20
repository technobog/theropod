/* Theropod: the dinosaurs, plants, foods and prices. */
(function (TR) {
  'use strict';

  // Foods. `fullness` is how much one serving fills a dinosaur.
  var FOODS = {
    horsetail: { name: 'Horsetail', fullness: 15, icon: 'food-horsetail', sell: 2 },
    fern: { name: 'Tree fern fronds', fullness: 20, icon: 'food-fern', sell: 4 },
    cycad: { name: 'Cycad', fullness: 30, icon: 'food-cycad', sell: 8 },
    ginkgo: { name: 'Ginkgo', fullness: 25, icon: 'food-ginkgo', sell: 10 },
    fish: { name: 'Fish', fullness: 30, icon: 'food-fish', buy: 6 },
    meat: { name: 'Meat', fullness: 35, icon: 'food-meat', buy: 8 }
  };

  // Garden crops. `food` is what a harvest gives.
  var PLANTS = {
    horsetail: {
      name: 'Horsetail', latin: 'Equisetum', growTime: 20 * TR.MIN, yield: 3,
      food: 'horsetail', seedPrice: 3,
      fact: 'Horsetails belong to a family of plants more than 300 million years old. Their relatives grew as tall as trees in the coal swamps before the dinosaurs.'
    },
    'tree-fern': {
      name: 'Tree fern', latin: 'Cyatheales', growTime: 1 * TR.HOUR, yield: 3,
      food: 'fern', seedPrice: 6,
      fact: 'Tree ferns grow from spores, not seeds, and grew in Mesozoic forests. Their soft fronds were food for plant-eating dinosaurs.'
    },
    cycad: {
      name: 'Cycad', latin: 'Cycadales', growTime: 3 * TR.HOUR, yield: 2,
      food: 'cycad', seedPrice: 14,
      fact: 'Cycads look like palms but are a much older group, about 280 million years old. Their seeds are toxic to many animals today.'
    },
    ginkgo: {
      name: 'Ginkgo', latin: 'Ginkgo biloba', growTime: 6 * TR.HOUR, yield: 3,
      food: 'ginkgo', seedPrice: 20,
      fact: 'The ginkgo is the only living species of a group that was widespread in the age of dinosaurs. Its fan-shaped leaves have barely changed since.'
    }
  };

  var SPECIES = {
    triceratops: {
      name: 'Triceratops', latin: 'Triceratops horridus', meaning: 'three-horned face',
      diet: ['horsetail', 'fern', 'cycad', 'ginkgo'], favorite: 'cycad', eggPrice: 120,
      period: 'Late Cretaceous, about 68 to 66 million years ago',
      place: 'Western North America (Hell Creek and Lance formations)',
      size: 'About 8 to 9 metres long',
      facts: [
        'One of the last non-bird dinosaurs, living right up to the asteroid impact.',
        'Its frill was solid bone, unlike the frills of many relatives, which had large openings.',
        'Young Triceratops had short horns that curved backward; they straightened and turned forward as the animal grew.',
        'It sliced tough plants with rows of hundreds of stacked teeth.'
      ],
      care: 'Eats all four garden plants. Favorite: cycad.'
    },
    parasaurolophus: {
      name: 'Parasaurolophus', latin: 'Parasaurolophus walkeri', meaning: 'near crested lizard',
      diet: ['horsetail', 'fern', 'cycad', 'ginkgo'], favorite: 'horsetail', eggPrice: 120,
      period: 'Late Cretaceous, about 76.5 to 73 million years ago',
      place: 'Alberta, Canada (Dinosaur Park Formation); other species in New Mexico and Utah',
      size: 'About 9.5 metres long',
      facts: [
        'Its long crest was a hollow tube connected to the nose, and may have made low, resonant calls.',
        'A duck-billed dinosaur (hadrosaur) that could walk on two legs or four.',
        'A baby nicknamed "Joe", found in Utah and described in 2013, had only a small bump where the crest would grow.'
      ],
      care: 'Eats all four garden plants. Favorite: horsetail.'
    },
    dilophosaurus: {
      name: 'Dilophosaurus', latin: 'Dilophosaurus wetherilli', meaning: 'two-crested lizard',
      diet: ['meat', 'fish'], favorite: 'meat', eggPrice: 160,
      period: 'Early Jurassic, about 186 million years ago',
      place: 'Arizona, USA (Kayenta Formation)',
      size: 'About 7 metres long and around 400 kg',
      facts: [
        'Named for the two thin, bony crests along the top of its head.',
        'There is no evidence it had a neck frill or spat venom. Both were invented for the movies.',
        'One of the largest land predators of its time.'
      ],
      care: 'Eats meat and fish. Favorite: meat.'
    },
    oviraptor: {
      name: 'Oviraptor', latin: 'Oviraptor philoceratops', meaning: 'egg thief',
      diet: ['ginkgo', 'cycad', 'meat', 'fish'], favorite: 'ginkgo', eggPrice: 100,
      period: 'Late Cretaceous, about 75 million years ago',
      place: 'Mongolia (Djadokhta Formation)',
      size: 'About 1.6 metres long',
      facts: [
        'Named "egg thief" because it was found on a nest of eggs. Those eggs turned out to be its own kind.',
        'Its relative Citipati has been found sitting on its nest like a brooding bird.',
        'It had a toothless beak, and what it ate is still debated: perhaps plants, shellfish, eggs and small animals.',
        'It was probably feathered, like its close relatives.'
      ],
      care: 'Eats ginkgo, cycad, meat and fish. Favorite: ginkgo.'
    },
    spinosaurus: {
      name: 'Spinosaurus', latin: 'Spinosaurus aegyptiacus', meaning: 'spine lizard',
      diet: ['fish', 'meat'], favorite: 'fish', eggPrice: 250,
      period: 'Late Cretaceous, about 99 to 94 million years ago',
      place: 'North Africa (Bahariya Formation in Egypt, Kem Kem beds in Morocco)',
      size: 'About 14 metres long',
      facts: [
        'The original fossils were destroyed in a bombing raid on Munich in 1944.',
        'Fossils described in 2020 showed a deep, paddle-like tail, suited to swimming.',
        'Its long, narrow jaws and cone-shaped teeth were made for catching fish.',
        'The tall sail on its back was made of long spines growing from its backbone.'
      ],
      care: 'Mostly eats fish, and meat too. Favorite: fish.'
    }
  };

  var SPECIES_ORDER = ['triceratops', 'parasaurolophus', 'dilophosaurus', 'oviraptor', 'spinosaurus'];
  var PLANT_ORDER = ['horsetail', 'tree-fern', 'cycad', 'ginkgo'];
  var FOOD_ORDER = ['horsetail', 'fern', 'cycad', 'ginkgo', 'fish', 'meat'];

  var STAGES = ['hatchling', 'juvenile', 'adult'];
  var STAGE_NAMES = { hatchling: 'Hatchling', juvenile: 'Juvenile', adult: 'Adult' };

  var STATS = ['fullness', 'happiness', 'cleanliness', 'energy', 'health'];
  var STAT_NAMES = {
    fullness: 'Fullness', happiness: 'Happiness', cleanliness: 'Cleanliness',
    energy: 'Energy', health: 'Health'
  };

  // Everything that can sit in the inventory, with its name, icon and prices.
  var ITEMS = {};
  PLANT_ORDER.forEach(function (k) {
    var p = PLANTS[k];
    ITEMS['seed-' + k] = { name: p.name + ' seeds', icon: 'seed-' + k, buy: p.seedPrice, kind: 'seed', plant: k };
  });
  FOOD_ORDER.forEach(function (k) {
    var f = FOODS[k];
    ITEMS['food-' + k] = { name: f.name, icon: f.icon, buy: f.buy, sell: f.sell, kind: 'food', food: k };
  });
  ITEMS.medicine = { name: 'Medicine', icon: 'medicine', buy: 30, kind: 'care' };

  var NAMES = [
    'Pebble', 'Fern', 'Clover', 'Moss', 'Juniper', 'Basil', 'Pip', 'Sprout',
    'Cinder', 'Marble', 'Biscuit', 'Toffee', 'Pecan', 'Hazel', 'Rocket', 'Comet',
    'Nova', 'Echo', 'Rumble', 'Boulder', 'Flint', 'Amber', 'Jasper', 'Opal',
    'Ripple', 'Puddle', 'Willow', 'Thistle', 'Bramble', 'Chestnut', 'Nutmeg', 'Clay'
  ];

  TR.DATA = {
    FOODS: FOODS, PLANTS: PLANTS, SPECIES: SPECIES, ITEMS: ITEMS,
    SPECIES_ORDER: SPECIES_ORDER, PLANT_ORDER: PLANT_ORDER, FOOD_ORDER: FOOD_ORDER,
    STAGES: STAGES, STAGE_NAMES: STAGE_NAMES, STATS: STATS, STAT_NAMES: STAT_NAMES,
    NAMES: NAMES
  };
})(globalThis.TR = globalThis.TR || {});
