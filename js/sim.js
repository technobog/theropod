/* Theropod: moving time forward. advance(state, ms) runs the eggs,
   dinosaurs, garden and tips for that much game time and returns a list
   of things that happened, for messages and the "while you were away"
   summary. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var P = C.pace;

  function clamp(v) {
    return v < 0 ? 0 : v > 100 ? 100 : v;
  }

  function stageFor(growth) {
    if (growth >= P.dino.adultAt) return 'adult';
    if (growth >= P.dino.juvenileAt) return 'juvenile';
    return 'hatchling';
  }

  function eggRate(warmth) {
    if (warmth >= P.egg.fullWarmth) return 1;
    if (warmth >= P.egg.halfWarmth) return 0.5;
    return 0;
  }

  function lampOn(s, nest) {
    return s.time < nest.lampUntil;
  }

  function growthRate(d) {
    if (d.sick) return P.dino.growthSick;
    var st = d.stats;
    var low = P.dino.lowAt;
    if (st.fullness < low || st.happiness < low || st.cleanliness < low || st.health < low) return P.dino.growthLow;
    return 1;
  }

  function tipRate(d) {
    var h = d.stats.happiness;
    var base = P.tips.perHour[d.stage];
    if (h >= P.tips.fullAt) return base;
    if (h >= P.tips.halfAt) return base / 2;
    return 0;
  }

  function stepEggs(s, ms, events) {
    var hours = ms / TR.HOUR;
    s.nests.forEach(function (nest, i) {
      var e = nest.egg;
      if (!e || e.hatched) return;
      var on = lampOn(s, nest);
      e.progress += ms * eggRate(e.warmth);
      e.warmth = clamp(e.warmth + (on ? P.egg.warmUp : -P.egg.coolDown) * hours);
      if (e.progress >= P.egg.hatchTime) {
        e.progress = P.egg.hatchTime;
        e.hatched = true;
        e.hatchedAt = s.time + ms;
        events.push({ type: 'hatched', nest: i, species: e.species });
      }
    });
  }

  function stepDino(s, d, ms, events) {
    var hours = ms / TR.HOUR;
    var st = d.stats;
    var rates = d.sleeping ? P.dino.asleep : P.dino.awake;

    st.fullness = clamp(st.fullness + rates.fullness * hours);
    st.happiness = clamp(st.happiness + rates.happiness * hours);
    st.cleanliness = clamp(st.cleanliness + rates.cleanliness * hours);
    st.energy = clamp(st.energy + rates.energy * hours);

    if (st.fullness <= 0 || st.cleanliness <= 0) {
      st.health = clamp(st.health - P.dino.healthLoss * hours);
    } else if (st.fullness >= P.dino.wellAt && st.happiness >= P.dino.wellAt &&
               st.cleanliness >= P.dino.wellAt && st.energy >= P.dino.wellAt) {
      st.health = clamp(st.health + P.dino.healthGain * hours);
    }

    if (d.sleeping && st.energy >= 100) {
      d.sleeping = false;
      events.push({ type: 'woke', dino: d.id, name: d.name });
    } else if (!d.sleeping && st.energy <= 0) {
      d.sleeping = true;
      events.push({ type: 'fellAsleep', dino: d.id, name: d.name });
    }

    if (!d.sick && st.health < P.dino.sickBelow) {
      d.sick = true;
      events.push({ type: 'sick', dino: d.id, name: d.name });
    } else if (d.sick && st.health >= P.dino.recoverAt) {
      d.sick = false;
      events.push({ type: 'recovered', dino: d.id, name: d.name });
    }

    d.growth += ms * growthRate(d);
    var stage = stageFor(d.growth);
    if (stage !== d.stage) {
      d.stage = stage;
      events.push({ type: 'grew', dino: d.id, name: d.name, stage: stage, species: d.species });
    }

    var before = s.tipJar;
    s.tipJar = Math.min(P.tips.jarMax, s.tipJar + tipRate(d) * hours);
    if (s.tipJar >= P.tips.jarMax && before < P.tips.jarMax) events.push({ type: 'jarFull' });
  }

  function stepPlot(s, plot, i, ms, events) {
    if (!plot.plant) return;
    var plant = D.PLANTS[plot.plant];
    if (plot.growth >= plant.growTime) return;
    if (plot.water > 0) {
      plot.growth = Math.min(plant.growTime, plot.growth + ms);
      if (plot.growth >= plant.growTime) events.push({ type: 'ripe', plot: i, plant: plot.plant });
    }
    plot.water = clamp(plot.water - P.garden.waterUse * ms / TR.HOUR);
  }

  function step(s, ms, events) {
    stepEggs(s, ms, events);
    s.dinos.forEach(function (d) { stepDino(s, d, ms, events); });
    s.plots.forEach(function (p, i) { stepPlot(s, p, i, ms, events); });
    s.time += ms;
  }

  function advance(s, ms) {
    var events = [];
    if (!(ms > 0)) return events;
    while (ms > 0) {
      var dt = Math.min(ms, P.step);
      step(s, dt, events);
      ms -= dt;
    }
    return events;
  }

  /* Catch up on real time passed since the last tick. */
  function catchUp(s, now) {
    var real = Math.max(0, now - s.lastReal);
    var game = Math.min(real * (s.settings.speed || 1), P.maxCatchUp);
    s.lastReal = now;
    return { real: real, game: game, events: advance(s, game) };
  }

  /* Turn a list of events into short lines for the away summary. */
  function summarize(s, events) {
    var lines = [];
    var tips = 0;
    var byType = {};
    events.forEach(function (e) {
      (byType[e.type] = byType[e.type] || []).push(e);
    });
    (byType.hatched || []).forEach(function (e) {
      lines.push('A ' + D.SPECIES[e.species].name + ' egg hatched! The baby is waiting in the hatchery.');
    });
    (byType.grew || []).forEach(function (e) {
      lines.push(e.name + ' grew into a ' + D.STAGE_NAMES[e.stage].toLowerCase() + '.');
    });
    var ripe = (byType.ripe || []).length;
    if (ripe) lines.push(ripe === 1 ? 'A garden plant is ready to harvest.' : ripe + ' garden plants are ready to harvest.');
    var sickNow = {};
    (byType.sick || []).forEach(function (e) { sickNow[e.dino] = e.name; });
    (byType.recovered || []).forEach(function (e) { delete sickNow[e.dino]; });
    Object.keys(sickNow).forEach(function (id) {
      lines.push(sickNow[id] + ' is feeling sick. Medicine from the market will help.');
    });
    s.dinos.forEach(function (d) {
      if (d.stats.fullness < P.dino.lowAt) lines.push(d.name + ' is hungry.');
      else if (d.stats.cleanliness < P.dino.lowAt) lines.push(d.name + ' needs a wash.');
      else if (d.stats.happiness < P.dino.lowAt) lines.push(d.name + ' is lonely and wants to play.');
    });
    if (byType.jarFull) lines.push('The tip jar is full.');
    return lines;
  }

  TR.Sim = {
    advance: advance, catchUp: catchUp, summarize: summarize,
    stageFor: stageFor, eggRate: eggRate, lampOn: lampOn, growthRate: growthRate, tipRate: tipRate
  };
})(globalThis.TR = globalThis.TR || {});
