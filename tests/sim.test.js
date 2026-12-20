/* Tests for the game rules. Run with: node --test tests/ */
'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');

require('../js/config.js');
require('../js/data.js');
require('../js/state.js');
require('../js/sim.js');
require('../js/actions.js');

var TR = globalThis.TR;
var C = TR.CONFIG;
var A = TR.Actions;
var MIN = TR.MIN, HOUR = TR.HOUR, DAY = TR.DAY;

function fresh(species) {
  return TR.State.create({ ranchName: 'Test Ranch', species: species || 'triceratops', now: 1000 });
}

function withDino(species) {
  var s = fresh(species);
  s.nests[0].egg = null;
  var d = TR.State.makeDino(species || 'triceratops', 'Rex');
  s.dinos.push(d);
  return { s: s, d: d };
}

test('new game: first egg in a warm nest, starting amber and food', function () {
  var s = fresh('spinosaurus');
  assert.equal(s.ranchName, 'Test Ranch');
  assert.equal(s.amber, C.start.amber);
  assert.equal(s.nests[0].egg.species, 'spinosaurus');
  assert.ok(TR.Sim.lampOn(s, s.nests[0]));
  assert.equal(s.plots.length, 6);
  assert.equal(s.dex.seen.spinosaurus, true);
});

test('the first egg hatches in about half an hour with one lamp lighting', function () {
  var s = fresh();
  var ev = TR.Sim.advance(s, 29 * MIN);
  assert.equal(s.nests[0].egg.hatched, false);
  ev = TR.Sim.advance(s, 2 * MIN);
  assert.equal(s.nests[0].egg.hatched, true);
  assert.equal(ev.filter(function (e) { return e.type === 'hatched'; }).length, 1);
});

test('a cold egg pauses but never spoils', function () {
  var s = fresh();
  s.nests[0].lampUntil = 0;
  s.nests[0].egg.warmth = 0;
  TR.Sim.advance(s, 10 * DAY);
  assert.equal(s.nests[0].egg.progress, 0);
  assert.equal(s.nests[0].egg.hatched, false);
  assert.ok(A.lightLamp(s, 0).ok);
  TR.Sim.advance(s, 2 * HOUR);
  assert.equal(s.nests[0].egg.hatched, true);
});

test('welcome a hatchling: named, moved to the ranch, nest emptied', function () {
  var s = fresh('oviraptor');
  TR.Sim.advance(s, HOUR);
  assert.equal(A.welcome(s, 0, '   ').ok, false);
  var r = A.welcome(s, 0, 'Pip');
  assert.ok(r.ok, r.msg);
  assert.equal(s.dinos.length, 1);
  assert.equal(s.dinos[0].name, 'Pip');
  assert.equal(s.dinos[0].stage, 'hatchling');
  assert.equal(s.nests[0].egg, null);
  assert.equal(s.dex.hatched.oviraptor, true);
});

test('needs fall over time; sleeping slows hunger and restores energy', function () {
  var t = withDino();
  TR.Sim.advance(t.s, HOUR);
  assert.ok(Math.abs(t.d.stats.fullness - 62) < 0.01);
  assert.ok(Math.abs(t.d.stats.energy - 84) < 0.01);
  assert.ok(A.rest(t.s, t.d.id).ok);
  TR.Sim.advance(t.s, 30 * MIN);
  assert.ok(Math.abs(t.d.stats.fullness - 60) < 0.01);
  assert.ok(Math.abs(t.d.stats.energy - 96.5) < 0.01);
});

test('a dinosaur wakes on its own when rested, and falls asleep when worn out', function () {
  var t = withDino();
  t.d.sleeping = true;
  t.d.stats.energy = 50;
  TR.Sim.advance(t.s, 3 * HOUR);
  assert.equal(t.d.sleeping, false);
  t.d.stats.energy = 1;
  TR.Sim.advance(t.s, 20 * MIN);
  assert.equal(t.d.sleeping, true);
});

test('neglect makes a dinosaur sick but never kills it', function () {
  var t = withDino();
  var ev = TR.Sim.advance(t.s, 30 * DAY);
  assert.equal(t.s.dinos.length, 1);
  assert.equal(t.d.sick, true);
  assert.equal(t.d.stats.health, 0);
  assert.ok(ev.some(function (e) { return e.type === 'sick'; }));
});

test('medicine cures sickness', function () {
  var t = withDino();
  t.d.sick = true;
  t.d.stats.health = 10;
  assert.equal(A.medicine(t.s, t.d.id).ok, false); // none in the bag
  t.s.inventory.medicine = 1;
  assert.ok(A.medicine(t.s, t.d.id).ok);
  assert.equal(t.d.sick, false);
  assert.equal(t.d.stats.health, 50);
  assert.equal(A.count(t.s, 'medicine'), 0);
});

test('feeding follows each species\' diet and favorite', function () {
  var t = withDino('dilophosaurus');
  t.d.stats.fullness = 20;
  t.d.stats.happiness = 50;
  var r = A.feed(t.s, t.d.id, 'horsetail');
  assert.equal(r.ok, false);
  r = A.feed(t.s, t.d.id, 'meat');
  assert.ok(r.ok);
  assert.equal(r.favorite, true);
  assert.equal(t.d.stats.fullness, 55);
  assert.equal(t.d.stats.happiness, 60);
  assert.equal(A.count(t.s, 'food-meat'), C.start.inventory['food-meat'] - 1);
  t.d.stats.fullness = 99;
  assert.equal(A.feed(t.s, t.d.id, 'fish').ok, false);
});

test('every species can eat something it is likely to have', function () {
  TR.DATA.SPECIES_ORDER.forEach(function (sp) {
    var diet = TR.DATA.SPECIES[sp].diet;
    var canEat = diet.some(function (f) { return C.start.inventory['food-' + f] > 0; });
    assert.ok(canEat, sp + ' has nothing to eat at the start');
    assert.ok(diet.indexOf(TR.DATA.SPECIES[sp].favorite) >= 0, sp + ' favorite not in diet');
  });
});

test('play, wash and rest', function () {
  var t = withDino();
  t.d.stats.happiness = 40;
  t.d.stats.energy = 50;
  t.d.stats.cleanliness = 50;
  assert.ok(A.play(t.s, t.d.id).ok);
  assert.equal(t.d.stats.happiness, 60);
  assert.equal(t.d.stats.energy, 40);
  assert.equal(t.d.stats.cleanliness, 45);
  assert.ok(A.wash(t.s, t.d.id).ok);
  assert.equal(t.d.stats.cleanliness, 100);
  t.d.stats.energy = 10;
  assert.equal(A.play(t.s, t.d.id).ok, false);
  assert.ok(A.rest(t.s, t.d.id).ok);
  assert.equal(A.play(t.s, t.d.id).ok, false); // asleep
});

test('a well-kept dinosaur grows up in four days', function () {
  var t = withDino();
  var grew = [];
  for (var h = 0; h < 4 * 24 + 1; h++) {
    var ev = TR.Sim.advance(t.s, HOUR);
    ev.forEach(function (e) { if (e.type === 'grew') grew.push(e.stage); });
    // keep it happy, fed and clean
    t.d.stats.fullness = t.d.stats.happiness = t.d.stats.cleanliness = 90;
    if (t.d.stats.energy < 30) t.d.stats.energy = 90;
  }
  assert.deepEqual(grew, ['juvenile', 'adult']);
  assert.equal(t.d.stage, 'adult');
});

test('a neglected dinosaur grows more slowly', function () {
  var t = withDino();
  t.d.stats.fullness = 10;
  assert.equal(TR.Sim.growthRate(t.d), C.pace.dino.growthLow);
  t.d.sick = true;
  assert.equal(TR.Sim.growthRate(t.d), C.pace.dino.growthSick);
});

test('happy dinosaurs fill the tip jar, up to its limit', function () {
  var t = withDino();
  t.d.stats.happiness = 100;
  t.d.stats.fullness = 100;
  TR.Sim.advance(t.s, HOUR);
  assert.ok(Math.abs(t.s.tipJar - 2) < 0.01);
  var r = A.collectTips(t.s);
  assert.ok(r.ok);
  assert.equal(r.amount, 2);
  assert.equal(t.s.amber, C.start.amber + 2);
  TR.Sim.advance(t.s, 365 * DAY);
  assert.ok(t.s.tipJar <= C.pace.tips.jarMax);
});

test('garden: plant, grow only while watered, harvest', function () {
  var s = fresh();
  assert.ok(A.plant(s, 0, 'horsetail').ok);
  assert.equal(A.count(s, 'seed-horsetail'), 3);
  assert.equal(A.plant(s, 0, 'horsetail').ok, false);
  assert.equal(A.harvest(s, 0).ok, false);
  TR.Sim.advance(s, 10 * MIN);
  assert.ok(s.plots[0].growth > 0);
  // dry soil: growth stops
  s.plots[0].water = 0;
  var g = s.plots[0].growth;
  TR.Sim.advance(s, HOUR);
  assert.equal(s.plots[0].growth, g);
  assert.ok(A.water(s, 0).ok);
  var ev = TR.Sim.advance(s, 15 * MIN);
  assert.ok(ev.some(function (e) { return e.type === 'ripe'; }));
  var before = A.count(s, 'food-horsetail');
  var r = A.harvest(s, 0);
  assert.ok(r.ok);
  assert.equal(A.count(s, 'food-horsetail'), before + 3);
  assert.equal(s.plots[0].plant, null);
});

test('a full watering lasts two hours', function () {
  var s = fresh();
  s.inventory['seed-cycad'] = 1;
  assert.ok(A.plant(s, 1, 'cycad').ok);
  TR.Sim.advance(s, 2 * HOUR - MIN);
  assert.ok(s.plots[1].water > 0);
  TR.Sim.advance(s, 2 * MIN);
  assert.equal(s.plots[1].water, 0);
});

test('market: buy and sell with amber, eggs go to the basket', function () {
  var s = fresh();
  assert.ok(A.buy(s, 'seed-cycad', 2).ok);
  assert.equal(s.amber, 100 - 28);
  assert.equal(A.buy(s, 'food-horsetail').ok, false); // the market doesn't sell crops
  assert.ok(A.sell(s, 'food-horsetail', 2).ok);
  assert.equal(s.amber, 100 - 28 + 4);
  assert.equal(A.sell(s, 'food-meat').ok, false);
  assert.equal(A.buyEgg(s, 'spinosaurus').ok, false); // too expensive
  s.amber = 1000;
  var r = A.buyEgg(s, 'spinosaurus');
  assert.ok(r.ok);
  assert.equal(s.basket.length, 1);
  assert.equal(s.amber, 750);
  assert.equal(A.placeEgg(s, r.egg.id, 0).ok, false); // nest 0 is taken
  assert.ok(A.placeEgg(s, r.egg.id, 1).ok);
  assert.equal(s.basket.length, 0);
  assert.equal(s.nests[1].egg.species, 'spinosaurus');
});

test('the ranch has room for eight', function () {
  var s = fresh();
  s.amber = 10000;
  var bought = 0;
  while (A.buyEgg(s, 'oviraptor').ok) bought++;
  assert.equal(bought, C.layout.ranch.capacity - 1); // the first egg counts
});

test('saves survive a round trip and bad saves are refused', function () {
  var t = withDino();
  A.plant(t.s, 2, 'cycad');
  TR.Sim.advance(t.s, 3 * HOUR);
  var copy = TR.State.parse(TR.State.serialize(t.s));
  assert.deepEqual(copy, t.s);
  assert.throws(function () { TR.State.parse('not json'); });
  assert.throws(function () { TR.State.parse('{"version":99}'); });
  assert.throws(function () { TR.State.parse('{"hello":1}'); });
});

test('a damaged save is repaired where it can be', function () {
  var s = fresh();
  var raw = JSON.parse(TR.State.serialize(s));
  raw.amber = -50;
  raw.inventory = { 'food-meat': 3, 'gold-bar': 9 };
  raw.dinos = [{ species: 'velociraptor', name: 'X' }, { species: 'triceratops', name: '<b>Tri</b>', stats: { fullness: 500 } }];
  var fixed = TR.State.normalize(raw);
  assert.equal(fixed.amber, 0);
  assert.deepEqual(fixed.inventory, { 'food-meat': 3 });
  assert.equal(fixed.dinos.length, 1);
  assert.equal(fixed.dinos[0].stats.fullness, 100);
});

test('catching up after time away is capped', function () {
  var s = fresh();
  var r = TR.Sim.catchUp(s, 1000 + 90 * DAY);
  assert.equal(r.game, C.pace.maxCatchUp);
  assert.equal(s.time, C.pace.maxCatchUp);
  assert.equal(s.lastReal, 1000 + 90 * DAY);
});

test('the away summary mentions what matters', function () {
  var s = fresh();
  var r = TR.Sim.catchUp(s, 1000 + 2 * HOUR);
  var lines = TR.Sim.summarize(s, r.events);
  assert.ok(lines.some(function (l) { return /hatched/.test(l); }));
});
