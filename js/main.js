/* Theropod: starting the game, the clock, the top bar and moving
   between screens. */
(function (TR) {
  'use strict';

  var C = TR.CONFIG;
  var D = TR.DATA;
  var h = TR.UI.h;
  var UI = TR.UI;

  var Game = TR.Game = {
    state: null,
    screens: {},
    current: null,
    debug: /[?&]debug\b/.test(location.search),
    els: {}
  };

  var TABS = [
    { id: 'ranch', label: 'Ranch' },
    { id: 'hatchery', label: 'Hatchery' },
    { id: 'garden', label: 'Garden' },
    { id: 'market', label: 'Market' },
    { id: 'dex', label: 'Dinodex' }
  ];

  Game.register = function (screen) {
    Game.screens[screen.id] = screen;
  };

  // ---- Doing things ----

  /* Run an action by name, show its message, save and redraw. */
  Game.act = function (name) {
    var args = [Game.state].concat([].slice.call(arguments, 1));
    var r = TR.Actions[name].apply(null, args);
    UI.toast(r.msg, r.ok ? '' : 'warn');
    if (r.ok) {
      save();
      Game.refresh();
    }
    return r;
  };

  Game.refresh = function () {
    updateHud();
    if (Game.current && Game.current.refresh) Game.current.refresh();
  };

  Game.go = function (id, opts) {
    var next = Game.screens[id];
    if (!next) return;
    if (Game.current && Game.current.leave) Game.current.leave();
    Game.current = next;
    var els = Game.els;
    UI.clear(els.entities);
    UI.clear(els.panel);
    UI.clear(els.overlay);
    els.stage.setAttribute('data-screen', id);
    els.panel.hidden = next.panel === false;
    TR.Art.scene(els.bg, next.scene || id);
    next.enter({ entities: els.entities, panel: els.panel, overlay: els.overlay }, opts || {});
    updateHud();
    els.tabs.forEach(function (t) {
      var on = t.getAttribute('data-id') === id;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };

  // ---- Saving ----

  var lastSave = 0;
  function save() {
    if (!Game.state) return;
    Game.state.lastReal = Date.now();
    var ok = TR.State.save(Game.state);
    lastSave = Date.now();
    if (!ok && !Game.warnedSave) {
      Game.warnedSave = true;
      UI.toast('This browser isn\'t letting the game save. Use Menu > Download a backup to keep your ranch.', 'warn');
    }
  }
  Game.save = save;

  // ---- Time ----

  function eventText(e) {
    switch (e.type) {
      case 'hatched': return 'A ' + D.SPECIES[e.species].name + ' egg hatched!';
      case 'grew': return e.name + ' grew into a ' + D.STAGE_NAMES[e.stage].toLowerCase() + '!';
      case 'sick': return e.name + ' is feeling sick.';
      case 'recovered': return e.name + ' is feeling better.';
      case 'ripe': return 'The ' + D.PLANTS[e.plant].name.toLowerCase() + ' is ready to harvest.';
      case 'jarFull': return 'The tip jar is full.';
      default: return '';
    }
  }

  var LOGGED = { hatched: 1, grew: 1, sick: 1, recovered: 1 };
  var TOASTED = { hatched: 1, grew: 1, sick: 1, ripe: 1, jarFull: 1 };

  function handleEvents(events, quiet) {
    events.forEach(function (e) {
      var text = eventText(e);
      if (!text) return;
      if (LOGGED[e.type]) TR.State.addLog(Game.state, text);
      if (!quiet && TOASTED[e.type]) UI.toast(text, 'news');
    });
  }

  function tick() {
    var s = Game.state;
    if (!s) return;
    var r = TR.Sim.catchUp(s, Date.now());
    handleEvents(r.events, false);
    if (r.events.length) Game.refresh();
    updateHud();
    if (Game.current && Game.current.update) Game.current.update();
    if (Date.now() - lastSave > C.autosaveEvery) save();
  }

  function frame() {
    var last = performance.now();
    function loop(t) {
      var dt = Math.min(100, t - last) / 1000;
      last = t;
      if (Game.current && Game.current.frame) Game.current.frame(dt);
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  // ---- The top bar ----

  function day(s) {
    return Math.floor(s.time / TR.DAY) + 1;
  }

  /* Which tabs have something waiting. */
  function alerts(s) {
    var a = {};
    s.nests.forEach(function (n) {
      if (n.egg && (n.egg.hatched || (!TR.Sim.lampOn(s, n) && n.egg.warmth < C.pace.egg.fullWarmth))) a.hatchery = true;
    });
    if (s.basket.length && s.nests.some(function (n) { return !n.egg; })) a.hatchery = true;
    s.plots.forEach(function (p) {
      if (!p.plant) return;
      if (p.growth >= D.PLANTS[p.plant].growTime || p.water <= 0) a.garden = true;
    });
    s.dinos.forEach(function (d) {
      var st = d.stats;
      if (d.sick || st.fullness < 25 || st.cleanliness < 25 || st.happiness < 25) a.ranch = true;
    });
    return a;
  }

  function updateHud() {
    var s = Game.state;
    if (!s) return;
    var els = Game.els;
    els.ranchName.textContent = s.ranchName;
    els.day.textContent = 'Day ' + day(s);
    els.amber.textContent = s.amber;
    var a = alerts(s);
    els.tabs.forEach(function (t) {
      t.classList.toggle('alert', !!a[t.getAttribute('data-id')]);
    });
  }

  function buildHud() {
    var els = Game.els;
    els.ranchName = h('div', { class: 'ranch-name' });
    els.day = h('div', { class: 'day' });
    els.amber = h('span', { class: 'amber-count' });
    els.tabs = TABS.map(function (t) {
      var b = h('button', { type: 'button', class: 'tab', role: 'tab', 'data-id': t.id, onclick: function () { Game.go(t.id); } },
        TR.Art.icon('ui', 'tab-' + t.id, { w: 0, h: 0 }, ''), h('span', { text: t.label }), h('i', { class: 'dot', 'aria-hidden': 'true' }));
      return b;
    });
    var hud = h('div', { class: 'hud window' },
      h('div', { class: 'hud-left' }, els.ranchName, els.day),
      h('nav', { class: 'tabs', role: 'tablist' }, els.tabs),
      h('div', { class: 'hud-right' },
        h('div', { class: 'amber', title: 'Amber' }, UI.amberIcon(), els.amber),
        UI.button('Menu', openMenu, { small: true })));
    return hud;
  }

  // ---- Menu ----

  function openMenu() {
    var s = Game.state;
    var log = h('ul', { class: 'log' });
    s.log.slice().reverse().forEach(function (l) {
      log.appendChild(h('li', {}, h('span', { class: 'log-day', text: 'Day ' + (Math.floor(l.t / TR.DAY) + 1) }), ' ' + l.text));
    });
    if (!s.log.length) log.appendChild(h('li', { text: 'Nothing yet.' }));
    var file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
    file.addEventListener('change', function () {
      var f = file.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var loaded = TR.State.parse(String(reader.result));
          UI.confirm('Load this backup?', 'Your ranch "' + loaded.ranchName + '" (day ' + day(loaded) + ') will replace the one you have now.', 'Load it').then(function (yes) {
            if (!yes) return;
            menu.close();
            start(loaded, false);
            UI.toast('Backup loaded.');
          });
        } catch (err) {
          UI.toast(err.message, 'warn');
        }
      };
      reader.readAsText(f);
    });
    var body = h('div', { class: 'menu' },
      h('h3', { text: 'Ranch news' }), log,
      h('h3', { text: 'Your save' }),
      h('p', { class: 'small', text: 'The game saves by itself in this browser. Download a backup to keep it safe or move it to another computer.' }),
      h('div', { class: 'menu-row' },
        UI.button('Download a backup', downloadBackup),
        UI.button('Load a backup', function () { file.click(); }),
        UI.button('Start over', resetGame),
        file));
    var menu = UI.modal({ title: s.ranchName, body: body, wide: true, buttons: [{ label: 'Close', primary: true }] });
  }

  function downloadBackup() {
    save();
    var blob = new Blob([TR.State.serialize(Game.state)], { type: 'application/json' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'theropod-' + Game.state.ranchName.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-day-' + day(Game.state) + '.json' });
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function resetGame() {
    UI.confirm('Start over?', 'This deletes your ranch, dinosaurs and everything else. Download a backup first if you might want it back.', 'Delete and start over').then(function (yes) {
      if (!yes) return;
      TR.State.erase();
      location.reload();
    });
  }

  // ---- New game ----

  function newGame() {
    var chosen = 'triceratops';
    var nameInput = h('input', { type: 'text', maxlength: 30, value: '', placeholder: 'e.g. Fernhollow Ranch', 'aria-label': 'Ranch name' });
    var err = h('p', { class: 'error' });
    var picks = h('div', { class: 'egg-picks', role: 'radiogroup', 'aria-label': 'First egg' });
    D.SPECIES_ORDER.forEach(function (sp) {
      var egg = new TR.Art.Sprite({ folder: 'eggs', fallback: C.placeholder.egg, label: 'egg' });
      egg.show([{ name: sp + '-egg' }]);
      var b = h('button', { type: 'button', class: 'egg-pick' + (sp === chosen ? ' on' : ''), role: 'radio', 'aria-checked': sp === chosen ? 'true' : 'false' },
        egg.el, h('b', { text: D.SPECIES[sp].name }), h('small', { text: D.SPECIES[sp].care.split('.')[0] }));
      b.addEventListener('click', function () {
        chosen = sp;
        [].forEach.call(picks.children, function (c) { c.classList.remove('on'); c.setAttribute('aria-checked', 'false'); });
        b.classList.add('on');
        b.setAttribute('aria-checked', 'true');
      });
      picks.appendChild(b);
    });
    var body = h('div', { class: 'new-game' },
      h('p', { text: 'Raise real dinosaurs on your own ranch. Keep their eggs warm, grow their food and look after them as they grow up.' }),
      h('label', { class: 'field' }, h('span', { text: 'Name your ranch' }), nameInput),
      h('p', { class: 'field-label', text: 'Choose your first egg' }),
      picks, err);
    UI.modal({
      title: 'Welcome to Theropod', body: body, wide: true, closable: false,
      buttons: [{
        label: 'Start my ranch', primary: true, onClick: function () {
          var name = nameInput.value.trim();
          if (!name) { err.textContent = 'Please name your ranch.'; nameInput.focus(); return false; }
          start(TR.State.create({ ranchName: name, species: chosen }), false);
          Game.go('hatchery');
          UI.toast('Your first egg is in the hatchery. Keep the lamp lit!');
        }
      }]
    });
  }

  // ---- Starting ----

  function start(state, showAway) {
    Game.state = state;
    if (Game.debug && state.settings.speed !== 1) UI.toast('Debug speed ×' + state.settings.speed);
    var r = TR.Sim.catchUp(state, Date.now());
    handleEvents(r.events, true);
    save();
    if (showAway && r.real >= C.pace.awaySummaryAfter) {
      var lines = TR.Sim.summarize(state, r.events);
      var list = h('ul', { class: 'away' });
      lines.forEach(function (l) { list.appendChild(h('li', { text: l })); });
      if (!lines.length) list.appendChild(h('li', { text: 'All was quiet on the ranch.' }));
      UI.modal({
        title: 'While you were away',
        body: h('div', {}, h('p', { class: 'small', text: 'You were gone ' + UI.duration(r.real) + (r.real * state.settings.speed > C.pace.maxCatchUp ? ' (only the first 30 days count)' : '') + '.' }), list),
        buttons: [{ label: 'Back to the ranch', primary: true }]
      });
    }
    if (!Game.current) Game.go('ranch');
    else Game.go(Game.current.id);
    if (Game.debug) buildDebug();
  }

  function buildDebug() {
    if (Game.els.debug) Game.els.debug.remove();
    var s = Game.state;
    var sel = h('select', { 'aria-label': 'Speed' });
    [1, 10, 60, 600].forEach(function (n) {
      var o = h('option', { value: n, text: n + '×' });
      if (s.settings.speed === n) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener('change', function () { Game.state.settings.speed = Number(sel.value); save(); });
    Game.els.debug = h('div', { class: 'debug' }, 'Debug ', sel,
      UI.button('+1 h', function () { handleEvents(TR.Sim.advance(Game.state, TR.HOUR), false); Game.refresh(); }, { small: true }),
      UI.button('+1 day', function () { handleEvents(TR.Sim.advance(Game.state, TR.DAY), false); Game.refresh(); }, { small: true }),
      UI.button('+100 amber', function () { Game.state.amber += 100; Game.refresh(); }, { small: true }));
    document.body.appendChild(Game.els.debug);
  }

  // ---- Fitting the screen to the window ----

  function fit() {
    var W = C.stage.w, H = C.stage.h;
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    if (C.art.pixel && s >= 1) s = Math.floor(s);
    var st = Game.els.stage;
    st.style.transform = 'scale(' + s + ')';
    st.style.left = Math.round((window.innerWidth - W * s) / 2) + 'px';
    st.style.top = Math.round((window.innerHeight - H * s) / 2) + 'px';
  }

  function boot() {
    var els = Game.els;
    els.stage = document.getElementById('stage');
    els.stage.style.width = C.stage.w + 'px';
    els.stage.style.height = C.stage.h + 'px';
    els.stage.style.setProperty('--hud-h', C.hudHeight + 'px');
    els.stage.style.setProperty('--panel-h', C.panelHeight + 'px');
    els.bg = h('div', { class: 'scene-bg' });
    els.entities = h('div', { class: 'entities' });
    els.overlay = h('div', { class: 'overlay' });
    els.panel = h('div', { class: 'panel window' });
    els.modals = h('div', { class: 'modals' });
    els.toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
    els.stage.appendChild(h('div', { class: 'scene' }, els.bg, els.entities));
    els.stage.appendChild(els.overlay);
    els.stage.appendChild(buildHud());
    els.stage.appendChild(els.panel);
    els.stage.appendChild(els.toasts);
    els.stage.appendChild(els.modals);
    UI.setModalLayer(els.modals);
    UI.setToastBox(els.toasts);
    TR.Art.loadInterface(els.stage);
    fit();
    window.addEventListener('resize', fit);

    var loaded = TR.State.load();
    if (loaded.state) {
      start(loaded.state, true);
    } else {
      if (loaded.error) {
        UI.toast(loaded.error, 'warn');
        if (loaded.raw) {
          // keep the unreadable save so it isn't lost
          try { localStorage.setItem(C.saveKey + '-unreadable-' + Date.now(), loaded.raw); } catch (err) { /* ignore */ }
        }
      }
      newGame();
    }

    setInterval(tick, 250);
    frame();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) save();
      else tick();
    });
    window.addEventListener('pagehide', save);
    window.addEventListener('beforeunload', save);
  }

  document.addEventListener('DOMContentLoaded', boot);
})(globalThis.TR = globalThis.TR || {});
