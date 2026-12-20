/* Theropod: the save. Creating a new game, checking a loaded save,
   and storing it in the browser. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var SAVE_VERSION = 1;

  function uid(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : v > hi ? hi : v;
  }

  function makeEgg(species) {
    return { id: uid('e'), species: species, warmth: C.pace.egg.startWarmth, progress: 0, hatched: false, hatchedAt: null };
  }

  function makeDino(species, name) {
    return {
      id: uid('d'),
      name: name,
      species: species,
      growth: 0,
      stage: 'hatchling',
      stats: { fullness: 70, happiness: 80, cleanliness: 100, energy: 90, health: 100 },
      sick: false,
      sleeping: false
    };
  }

  function emptyNest() {
    return { egg: null, lampUntil: 0 };
  }

  function emptyPlot() {
    return { plant: null, growth: 0, water: 0 };
  }

  /* A new game. options: { ranchName, species, now } */
  function create(options) {
    options = options || {};
    var now = options.now != null ? options.now : Date.now();
    var species = D.SPECIES[options.species] ? options.species : 'triceratops';
    var s = {
      version: SAVE_VERSION,
      created: now,
      time: 0,
      lastReal: now,
      amber: C.start.amber,
      ranchName: (options.ranchName || 'My Ranch').slice(0, 30),
      inventory: Object.assign({}, C.start.inventory),
      basket: [],
      nests: [emptyNest(), emptyNest(), emptyNest()],
      dinos: [],
      plots: [],
      dex: { seen: {}, hatched: {} },
      log: [],
      tipJar: 0,
      settings: { speed: 1 }
    };
    for (var i = 0; i < C.layout.garden.plots.length; i++) s.plots.push(emptyPlot());
    // The first egg goes straight into a warm nest.
    var egg = makeEgg(species);
    egg.warmth = C.pace.egg.fullWarmth;
    s.nests[0].egg = egg;
    s.nests[0].lampUntil = C.pace.egg.lampTime;
    s.dex.seen[species] = true;
    addLog(s, 'Welcome to ' + s.ranchName + '! Your first ' + D.SPECIES[species].name + ' egg is warming in the hatchery.');
    return s;
  }

  function addLog(s, text) {
    s.log.push({ t: s.time, text: text });
    if (s.log.length > C.logLength) s.log.splice(0, s.log.length - C.logLength);
  }

  /* Take any parsed object and return a complete, valid save, or throw. */
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Not a Theropod save.');
    if (raw.version !== SAVE_VERSION) throw new Error('This save is from a different version of the game.');
    if (!Array.isArray(raw.nests) || !Array.isArray(raw.dinos)) throw new Error('Not a Theropod save.');

    var s = create({ ranchName: raw.ranchName, now: raw.created || Date.now() });
    s.log = [];
    s.dex = { seen: {}, hatched: {} };
    s.nests = [emptyNest(), emptyNest(), emptyNest()];

    s.created = Number(raw.created) || Date.now();
    s.time = Math.max(0, Number(raw.time) || 0);
    s.lastReal = Number(raw.lastReal) || Date.now();
    s.amber = Math.max(0, Math.floor(Number(raw.amber) || 0));
    s.tipJar = clamp(raw.tipJar, 0, C.pace.tips.jarMax);

    s.inventory = {};
    if (raw.inventory && typeof raw.inventory === 'object') {
      Object.keys(raw.inventory).forEach(function (k) {
        var n = Math.floor(Number(raw.inventory[k]) || 0);
        if (D.ITEMS[k] && n > 0) s.inventory[k] = n;
      });
    }

    s.basket = (Array.isArray(raw.basket) ? raw.basket : []).filter(function (e) {
      return e && D.SPECIES[e.species];
    }).map(function (e) { return { id: e.id || uid('e'), species: e.species }; });

    raw.nests.slice(0, 3).forEach(function (n, i) {
      if (!n) return;
      s.nests[i].lampUntil = Number(n.lampUntil) || 0;
      var e = n.egg;
      if (e && D.SPECIES[e.species]) {
        s.nests[i].egg = {
          id: e.id || uid('e'), species: e.species,
          warmth: clamp(e.warmth, 0, 100),
          progress: Math.max(0, Number(e.progress) || 0),
          hatched: !!e.hatched,
          hatchedAt: e.hatchedAt != null ? Number(e.hatchedAt) : null
        };
      }
    });

    s.dinos = raw.dinos.filter(function (d) { return d && D.SPECIES[d.species]; }).map(function (d) {
      var dino = makeDino(d.species, String(d.name || 'Dino').slice(0, 20));
      dino.id = d.id || dino.id;
      dino.growth = Math.max(0, Number(d.growth) || 0);
      dino.stage = D.STAGES.indexOf(d.stage) >= 0 ? d.stage : 'hatchling';
      D.STATS.forEach(function (k) {
        if (d.stats && d.stats[k] != null) dino.stats[k] = clamp(d.stats[k], 0, 100);
      });
      dino.sick = !!d.sick;
      dino.sleeping = !!d.sleeping;
      return dino;
    });

    s.plots = [];
    for (var i = 0; i < C.layout.garden.plots.length; i++) {
      var p = Array.isArray(raw.plots) ? raw.plots[i] : null;
      if (p && D.PLANTS[p.plant]) {
        s.plots.push({ plant: p.plant, growth: Math.max(0, Number(p.growth) || 0), water: clamp(p.water, 0, 100) });
      } else {
        s.plots.push(emptyPlot());
      }
    }

    if (raw.dex) {
      ['seen', 'hatched'].forEach(function (k) {
        var src = raw.dex[k] || {};
        Object.keys(src).forEach(function (sp) { if (D.SPECIES[sp] && src[sp]) s.dex[k][sp] = true; });
      });
    }

    if (Array.isArray(raw.log)) {
      s.log = raw.log.filter(function (l) { return l && typeof l.text === 'string'; })
        .slice(-C.logLength)
        .map(function (l) { return { t: Number(l.t) || 0, text: l.text.slice(0, 300) }; });
    }

    var speed = raw.settings && Number(raw.settings.speed);
    s.settings = { speed: speed > 0 ? speed : 1 };
    return s;
  }

  function serialize(s) {
    return JSON.stringify(s);
  }

  function parse(json) {
    var raw;
    try {
      raw = JSON.parse(json);
    } catch (err) {
      throw new Error('That file is not a Theropod save.');
    }
    return normalize(raw);
  }

  function storage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (err) {
      return null; // some browsers block storage for files opened from disk
    }
  }

  function save(s) {
    var st = storage();
    if (!st) return false;
    try {
      st.setItem(C.saveKey, serialize(s));
      return true;
    } catch (err) {
      return false;
    }
  }

  /* Returns { state } , { state: null } when there is no save,
     or { state: null, error } when the save could not be read. */
  function load() {
    var st = storage();
    if (!st) return { state: null, error: 'This browser is not letting the game save.' };
    var json = st.getItem(C.saveKey);
    if (!json) return { state: null };
    try {
      return { state: parse(json) };
    } catch (err) {
      return { state: null, error: err.message, raw: json };
    }
  }

  function erase() {
    var st = storage();
    if (st) st.removeItem(C.saveKey);
  }

  TR.State = {
    VERSION: SAVE_VERSION,
    create: create, normalize: normalize, serialize: serialize, parse: parse,
    save: save, load: load, erase: erase,
    makeEgg: makeEgg, makeDino: makeDino, addLog: addLog, uid: uid, clamp: clamp
  };
})(globalThis.TR = globalThis.TR || {});
