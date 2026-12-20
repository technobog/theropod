/* Theropod: everything the player can do. Each action changes the state
   and returns { ok: true, msg } or { ok: false, msg } with the reason. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var P = C.pace;
  var S = TR.State;

  function ok(msg, extra) { return Object.assign({ ok: true, msg: msg || '' }, extra || {}); }
  function no(msg) { return { ok: false, msg: msg }; }
  function clamp(v) { return v < 0 ? 0 : v > 100 ? 100 : v; }

  function findDino(s, id) {
    for (var i = 0; i < s.dinos.length; i++) if (s.dinos[i].id === id) return s.dinos[i];
    return null;
  }

  function count(s, key) { return s.inventory[key] || 0; }

  function give(s, key, n) {
    s.inventory[key] = count(s, key) + n;
    if (s.inventory[key] <= 0) delete s.inventory[key];
  }

  function cleanName(name) {
    return String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
  }

  /* Eggs and dinosaurs on the ranch, counting eggs not yet hatched. */
  function headcount(s) {
    var eggs = s.basket.length;
    s.nests.forEach(function (n) { if (n.egg) eggs++; });
    return s.dinos.length + eggs;
  }

  // ---- Hatchery ----

  function placeEgg(s, eggId, nestIndex) {
    var nest = s.nests[nestIndex];
    if (!nest) return no('There is no nest there.');
    if (nest.egg) return no('That nest already has an egg.');
    var i = s.basket.findIndex(function (e) { return e.id === eggId; });
    if (i < 0) return no('That egg is not in your basket.');
    var b = s.basket.splice(i, 1)[0];
    var egg = S.makeEgg(b.species);
    egg.id = b.id;
    nest.egg = egg;
    return ok('You settle the ' + D.SPECIES[b.species].name + ' egg into the nest.');
  }

  function lightLamp(s, nestIndex) {
    var nest = s.nests[nestIndex];
    if (!nest) return no('There is no nest there.');
    if (!nest.egg || nest.egg.hatched) return no('There is no egg to warm.');
    nest.lampUntil = s.time + P.egg.lampTime;
    return ok('The heat lamp glows warm.');
  }

  function welcome(s, nestIndex, name) {
    var nest = s.nests[nestIndex];
    if (!nest || !nest.egg || !nest.egg.hatched) return no('Nothing has hatched here yet.');
    if (s.dinos.length >= C.layout.ranch.capacity) return no('The ranch is full.');
    name = cleanName(name);
    if (!name) return no('Give your dinosaur a name.');
    var d = S.makeDino(nest.egg.species, name);
    s.dinos.push(d);
    s.dex.hatched[d.species] = true;
    s.dex.seen[d.species] = true;
    nest.egg = null;
    nest.lampUntil = 0;
    S.addLog(s, name + ' the ' + D.SPECIES[d.species].name + ' joined the ranch.');
    return ok(name + ' joins the ranch!', { dino: d });
  }

  // ---- Care ----

  function needAwake(d) {
    return d.sleeping ? no(d.name + ' is asleep.') : null;
  }

  function feed(s, dinoId, food) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    var f = D.FOODS[food];
    if (!f) return no('That is not food.');
    var sp = D.SPECIES[d.species];
    var asleep = needAwake(d);
    if (asleep) return asleep;
    if (sp.diet.indexOf(food) < 0) return no(d.name + ' won\'t eat ' + f.name.toLowerCase() + '. ' + sp.care);
    if (count(s, 'food-' + food) < 1) return no('You have no ' + f.name.toLowerCase() + '.');
    if (d.stats.fullness >= 95) return no(d.name + ' is full.');
    give(s, 'food-' + food, -1);
    d.stats.fullness = clamp(d.stats.fullness + f.fullness);
    var fav = sp.favorite === food;
    if (fav) d.stats.happiness = clamp(d.stats.happiness + P.care.favoriteBonus);
    return ok(fav ? d.name + ' loves ' + f.name.toLowerCase() + '!' : d.name + ' eats the ' + f.name.toLowerCase() + '.', { favorite: fav });
  }

  function play(s, dinoId) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    var asleep = needAwake(d);
    if (asleep) return asleep;
    var p = P.care.play;
    if (d.stats.energy < p.minEnergy) return no(d.name + ' is too tired to play.');
    d.stats.happiness = clamp(d.stats.happiness + p.happiness);
    d.stats.energy = clamp(d.stats.energy + p.energy);
    d.stats.cleanliness = clamp(d.stats.cleanliness + p.cleanliness);
    return ok(d.name + ' had fun playing!');
  }

  function wash(s, dinoId) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    if (d.stats.cleanliness >= 99) return no(d.name + ' is already clean.');
    d.stats.cleanliness = 100;
    d.stats.happiness = clamp(d.stats.happiness + P.care.wash.happiness);
    return ok(d.name + ' is squeaky clean.');
  }

  function rest(s, dinoId) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    if (d.sleeping) {
      d.sleeping = false;
      return ok(d.name + ' wakes up.');
    }
    if (d.stats.energy >= 95) return no(d.name + ' isn\'t sleepy.');
    d.sleeping = true;
    return ok(d.name + ' curls up for a nap.');
  }

  function medicine(s, dinoId) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    if (count(s, 'medicine') < 1) return no('You have no medicine. The market sells it.');
    if (!d.sick && d.stats.health >= 100) return no(d.name + ' is perfectly healthy.');
    give(s, 'medicine', -1);
    d.stats.health = clamp(d.stats.health + P.care.medicine);
    var wasSick = d.sick;
    d.sick = false;
    if (wasSick) S.addLog(s, d.name + ' took medicine and feels better.');
    return ok(wasSick ? d.name + ' feels better.' : d.name + ' takes the medicine.');
  }

  function rename(s, dinoId, name) {
    var d = findDino(s, dinoId);
    if (!d) return no('That dinosaur is not here.');
    name = cleanName(name);
    if (!name) return no('Give your dinosaur a name.');
    var old = d.name;
    d.name = name;
    return ok(old + ' is now called ' + name + '.');
  }

  function collectTips(s) {
    var n = Math.floor(s.tipJar);
    if (n < 1) return no('The tip jar is empty. Happy dinosaurs earn tips from visitors.');
    s.tipJar -= n;
    s.amber += n;
    return ok('You collect ' + n + ' amber from the tip jar.', { amount: n });
  }

  // ---- Garden ----

  function plant(s, plotIndex, plantKey) {
    var plot = s.plots[plotIndex];
    if (!plot) return no('There is no plot there.');
    if (plot.plant) return no('Something is already growing here.');
    var p = D.PLANTS[plantKey];
    if (!p) return no('Unknown plant.');
    if (count(s, 'seed-' + plantKey) < 1) return no('You have no ' + p.name.toLowerCase() + ' seeds.');
    give(s, 'seed-' + plantKey, -1);
    plot.plant = plantKey;
    plot.growth = 0;
    plot.water = 100;
    return ok('You plant ' + p.name.toLowerCase() + ' and water it.');
  }

  function water(s, plotIndex) {
    var plot = s.plots[plotIndex];
    if (!plot || !plot.plant) return no('Nothing is planted here.');
    if (plot.growth >= D.PLANTS[plot.plant].growTime) return no('It\'s ready to harvest.');
    if (plot.water >= 95) return no('The soil is already wet.');
    plot.water = 100;
    return ok('You water the ' + D.PLANTS[plot.plant].name.toLowerCase() + '.');
  }

  function harvest(s, plotIndex) {
    var plot = s.plots[plotIndex];
    if (!plot || !plot.plant) return no('Nothing is planted here.');
    var p = D.PLANTS[plot.plant];
    if (plot.growth < p.growTime) return no('It isn\'t ready yet.');
    give(s, 'food-' + p.food, p.yield);
    plot.plant = null;
    plot.growth = 0;
    plot.water = 0;
    return ok('You harvest ' + p.yield + ' ' + D.FOODS[p.food].name.toLowerCase() + '.', { food: p.food, amount: p.yield });
  }

  // ---- Market ----

  function buy(s, key, n) {
    n = Math.max(1, Math.floor(n || 1));
    var item = D.ITEMS[key];
    if (!item || !item.buy) return no('That isn\'t for sale.');
    var cost = item.buy * n;
    if (s.amber < cost) return no('You need ' + cost + ' amber.');
    s.amber -= cost;
    give(s, key, n);
    return ok('Bought ' + (n > 1 ? n + ' × ' : '') + item.name.toLowerCase() + '.');
  }

  function sell(s, key, n) {
    n = Math.max(1, Math.floor(n || 1));
    var item = D.ITEMS[key];
    if (!item || !item.sell) return no('The market doesn\'t buy that.');
    if (count(s, key) < n) return no('You don\'t have that many.');
    give(s, key, -n);
    s.amber += item.sell * n;
    return ok('Sold ' + (n > 1 ? n + ' × ' : '') + item.name.toLowerCase() + ' for ' + item.sell * n + ' amber.');
  }

  function buyEgg(s, species) {
    var sp = D.SPECIES[species];
    if (!sp) return no('Unknown egg.');
    if (headcount(s) >= C.layout.ranch.capacity) return no('Your ranch has no room for another dinosaur.');
    if (s.amber < sp.eggPrice) return no('You need ' + sp.eggPrice + ' amber.');
    s.amber -= sp.eggPrice;
    var egg = { id: S.uid('e'), species: species };
    s.basket.push(egg);
    s.dex.seen[species] = true;
    S.addLog(s, 'Bought a ' + sp.name + ' egg.');
    return ok('A ' + sp.name + ' egg is in your basket. Take it to the hatchery.', { egg: egg });
  }

  TR.Actions = {
    placeEgg: placeEgg, lightLamp: lightLamp, welcome: welcome,
    feed: feed, play: play, wash: wash, rest: rest, medicine: medicine, rename: rename,
    collectTips: collectTips,
    plant: plant, water: water, harvest: harvest,
    buy: buy, sell: sell, buyEgg: buyEgg,
    findDino: findDino, count: count, headcount: headcount
  };
})(globalThis.TR = globalThis.TR || {});
