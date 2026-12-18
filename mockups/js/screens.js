/* Theropod — the 12 mockup screens (4 styles × 3 screens).
 * Each template returns the HTML for a fixed 960×600 frame. Canvases are
 * marked with data-art and painted afterwards by SCREENS.paint(). */
(function () {
  'use strict';

  /* ---------- sample content (shared by every style) ---------- */
  const C = {
    ranch: 'Fernhollow Ranch', amber: '1,240', day: 12, time: '4:12 pm',
    nav: ['Ranch', 'Hatchery', 'Garden', 'Market', 'Dinodex'],
    sel: {
      name: 'Biscuit', sp: 'Oviraptor', latin: 'Oviraptor philoceratops', stage: 'Hatchling', age: '2 days old',
      trait: 'Curious', diet: 'Omnivore', mood: 'Biscuit is chirping happily and pecking at your boots!',
      stats: [['Fullness', 72], ['Happiness', 91], ['Cleanliness', 38], ['Energy', 63], ['Health', 100]],
    },
    roster: [
      ['Clover', 'Triceratops', 'Adult'], ['Honk', 'Parasaurolophus', 'Adult'], ['Marlin', 'Spinosaurus', 'Adult'],
      ['Ziggy', 'Dilophosaurus', 'Juvenile'], ['Biscuit', 'Oviraptor', 'Hatchling'],
    ],
    news: ['Clover left a fresh pile of fertilizer by the trough.', 'The Parasaurolophus egg is getting cold!', 'Your horsetails are ready to harvest.'],
    incs: [
      { sp: 'triceratops', name: 'Triceratops egg', warmth: 82, prog: 40, state: 'Developing', cls: 'ok' },
      { sp: 'parasaurolophus', name: 'Parasaurolophus egg', warmth: 22, prog: 65, state: 'Too cold!', cls: 'bad' },
      { sp: 'spinosaurus', name: 'Spinosaurus egg', warmth: 90, prog: 100, state: 'Hatching!', cls: 'hot', hatching: true },
    ],
    basket: [['dilophosaurus', 'Dilophosaurus egg'], ['oviraptor', 'Oviraptor egg']],
    beds: [
      ['Horsetail', 'Ready to harvest', 'ok'], ['Tree fern', 'Growing · 6 min', ''], ['Cycad', 'Sprouting · 18 min', ''],
      ['Ginkgo', 'Ready to harvest', 'ok'], ['Empty bed', 'Plant something', 'dim'], ['Horsetail', 'Sprouting · fertilized', ''],
    ],
    seeds: [['horsetail', 'Horsetail spores', 6], ['fern', 'Tree fern spores', 4], ['cycad', 'Cycad seeds', 2], ['ginkgo', 'Ginkgo nuts', 3]],
    food: [['horsetail', 'Horsetail', 12], ['fern', 'Fern frond', 8], ['ginkgo', 'Ginkgo nuts', 5], ['fish', 'Fish', 3]],
  };

  /* ---------- small helpers ---------- */
  const cv = (art, w, cls = '') => `<canvas data-art="${art}" data-w="${w}" class="${cls}"></canvas>`;
  const lvl = (v) => (v < 35 ? 'lo' : v < 65 ? 'mid' : 'hi');
  const bar = (v) => `<span class="bar ${lvl(v)}" style="--v:${v}%"><i></i></span>`;
  const stats = (rows = C.sel.stats) => rows.map(([n, v]) => `<div class="st"><span class="sl">${n}</span>${bar(v)}<span class="sv">${v}</span></div>`).join('');
  const up = (s) => s.toUpperCase();

  /* ---------- art registry: name → [units w, units h, draw, opts] ---------- */
  function artFor(name) {
    const [kind, a, b] = name.split(':');
    switch (kind) {
      case 'ranch': return [480, 270, ART.ranchScene];
      case 'ranchcrop': return [480, 200, (c, S) => { c.translate(0, -70); ART.ranchScene(c, S); }];
      case 'garden': return [480, 270, ART.gardenScene];
      case 'gardencrop': return [480, 200, (c, S) => { c.translate(0, -66); ART.gardenScene(c, S); }];
      case 'portrait': return [140, 110, (c, S) => ART.portrait(c, S, 'biscuit', 'hatchling', { scale: 1.55, dx: -9 })];
      case 'inc': {
        const o = C.incs[+a];
        return [120, 110, (c, S) => ART.incubator(c, S, { ...o, dino: ART.DINOS.pip, tilt: o.warmth < 30 ? -0.08 : 0 })];
      }
      case 'egg': return [60, 70, (c, S) => ART.basketEgg(c, S, a), { sprite: true }];
      case 'icon': return [40, 40, (c, S) => ART.icon(c, S, a), { sprite: true }];
      case 'packet': return [40, 40, (c, S) => ART.packet(c, S, a), { sprite: true }];
      // handheld: hand-pixeled sprites placed on the finished pixel canvas
      case 'hhranch': return [480, 168, (c, S) => { c.translate(0, -98); ART.ranchScene(c, S, { bare: true }); }, { after: ART.pix.ranch }];
      case 'hhport': return [140, 110, (c, S) => ART.portrait(c, S, 'biscuit', 'hatchling', { bare: true }), { after: ART.pix.portrait('oviraptor', 'hatchling') }];
      case 'hhinc': {
        const o = C.incs[+a];
        return [120, 110, (c, S) => ART.incubator(c, S, { ...o, dino: null, tilt: o.warmth < 30 ? -0.08 : 0 }), o.hatching ? { after: ART.pix.hatch(o.sp) } : {}];
      }
      case 'dino': return [120, 100, (c, S) => ART.drawDino(c, S, ART.DINOS[a], ART.STAGE[b].k), { sprite: true }];
      case 'horsetail': return [60, 100, (c, S) => ART.horsetail(c, S, 2), { sprite: true }];
    }
    throw new Error('unknown art ' + name);
  }

  function paint(root, style) {
    root.querySelectorAll('canvas[data-art]').forEach((cvs) => {
      const [uw, uh, fn, opt] = artFor(cvs.dataset.art);
      ART.paint(cvs, style, uw, uh, +cvs.dataset.w, fn, opt || {});
    });
  }

  /* =========================================================
   * RETRO DOS — text menus under a picture, 16 colors
   * ========================================================= */
  const retroBar = () => `<div class="r-bar"><span>${up(C.ranch)}</span><span>DAY ${C.day}</span><span>${up(C.time)}</span><span>AMBER: 1240</span></div>`;
  const retroPrompt = (opts) => `<p class="r-menu">YOU MAY: ${opts.map((o, i) => `<b>${i + 1}</b> ${o}`).join('&nbsp;&nbsp;')}</p><p class="r-ask">WHAT IS YOUR CHOICE? <span class="cur">&#9608;</span></p>`;
  const retro = {
    ranch: () => `
      ${retroBar()}
      <div class="r-pic">${cv('ranchcrop', 924)}</div>
      <div class="r-low">
        <div class="r-port">${cv('portrait', 140)}</div>
        <div class="r-txt">
          <p class="r-hi">BISCUIT THE OVIRAPTOR <span class="r-c">HATCHLING &middot; CURIOUS</span></p>
          <div class="r-stats">${stats()}</div>
          ${retroPrompt(['FEED', 'PLAY', 'WASH', 'HATCHERY', 'GARDEN', 'MARKET'])}
        </div>
      </div>`,
    hatchery: () => `
      ${retroBar()}
      <h2 class="r-title">&#9552;&#9552;&#9552; THE HATCHERY &#9552;&#9552;&#9552;</h2>
      <div class="r-incs">${C.incs.map((o, i) => `
        <div class="r-inc">${cv('inc:' + i, 272)}
          <p class="r-hi">#${i + 1} ${up(o.name)}</p>
          <div class="st"><span class="sl">WARMTH</span>${bar(o.warmth)}<span class="sv">${o.warmth}%</span></div>
          <div class="st"><span class="sl">GROWTH</span>${bar(o.prog)}<span class="sv">${o.prog}%</span></div>
          <p class="r-state ${o.cls}">${up(o.state)}</p>
        </div>`).join('')}
      </div>
      <div class="r-low r-low2">
        <div class="r-basket"><span class="r-c">EGG BASKET:</span>${C.basket.map(([sp, n]) => `<span class="r-egg">${cv('egg:' + sp, 30)}${up(n)}</span>`).join('')}</div>
        ${retroPrompt(['WARM EGG #2', 'HATCH EGG #3', 'PLACE AN EGG', 'BACK TO RANCH'])}
      </div>`,
    garden: () => `
      ${retroBar()}
      <div class="r-pic">${cv('gardencrop', 924)}</div>
      <div class="r-low r-low3">
        <div class="r-beds">${C.beds.map(([n, s, c], i) => `<p><b>${i + 1}</b> ${up(n).padEnd(10, '.')}<span class="r-state ${c}">${up(s)}</span></p>`).join('')}</div>
        <p class="r-seeds"><span class="r-c">SEEDS:</span> ${C.seeds.map(([, n, q]) => `${up(n.replace(/ (spores|seeds|nuts)$/, ''))} ${q}`).join('&nbsp;&nbsp; ')}</p>
        ${retroPrompt(['HARVEST', 'PLANT', 'FERTILIZE', 'RANCH'])}
      </div>`,
  };

  /* =========================================================
   * HANDHELD PIXEL — HUD, windows, dialog box and command menu
   * ========================================================= */
  const hhHud = (active) => `
    <div class="hh-hud win">
      <span class="hh-amber">${cv('icon:amber', 28)}<b>${C.amber}</b></span>
      <span class="hh-time">DAY ${C.day} &middot; ${up(C.time)}</span>
      <nav>${['RANCH', 'HATCH', 'GARDEN', 'SHOP', 'DEX'].map((n) => `<span class="${n === active ? 'on' : ''}">${n}</span>`).join('')}</nav>
    </div>`;
  const hhCmd = (opts) => `<div class="hh-cmd win">${opts.map((o, i) => `<span>${i === 0 ? '<i>&#9654;</i>' : ''}${o}</span>`).join('')}</div>`;
  const hand = {
    ranch: () => `
      ${hhHud('RANCH')}
      <div class="hh-scene hh-wide win">${cv('hhranch', 916)}</div>
      <div class="hh-bottom hh-low">
        <div class="hh-port win">${cv('hhport', 132)}</div>
        <div class="hh-info win">
          <p class="hh-name">BISCUIT <span class="hh-sub">OVIRAPTOR &middot; HATCHLING &middot; ${up(C.sel.trait)}</span></p>
          <p class="hh-mood">${C.sel.mood}</p>
          <div class="hh-stats hh-two">${stats()}</div>
        </div>
        ${hhCmd(['FEED', 'PLAY', 'WASH', 'INFO'])}
      </div>`,
    hatchery: () => `
      ${hhHud('HATCH')}
      <div class="hh-main hh-incs">${C.incs.map((o, i) => `
        <div class="hh-inc win ${i === 1 ? 'sel' : ''}">${cv('hhinc:' + i, 268)}
          <p class="hh-name">${up(o.name)}</p>
          <div class="st"><span class="sl">WARM</span>${bar(o.warmth)}</div>
          <div class="st"><span class="sl">GROW</span>${bar(o.prog)}</div>
        </div>`).join('')}
      </div>
      <div class="hh-bottom">
        <div class="hh-dlg win"><p>Brrr! The Parasaurolophus egg is getting cold. Warm it up?</p><span class="hh-more">&#9660;</span></div>
        <div class="hh-basket win"><p class="hh-sub">EGG BASKET</p><div>${C.basket.map(([sp]) => cv('egg:' + sp, 54)).join('')}</div></div>
        ${hhCmd(['YES', 'NO'])}
      </div>`,
    garden: () => `
      ${hhHud('GARDEN')}
      <div class="hh-main">
        <div class="hh-scene win">${cv('garden', 604)}</div>
        <div class="hh-side win">
          <p class="hh-name">SEED BAG</p>
          ${C.seeds.map(([k, n, q], i) => `<div class="hh-row ${i === 0 ? 'on' : ''}">${cv('packet:' + k, 40)}<span>${up(n)}</span><b>x${q}</b></div>`).join('')}
          <p class="hh-sub hh-tip">HORSETAILS GROW FAST. FERTILIZE TO DOUBLE SPEED!</p>
        </div>
      </div>
      <div class="hh-bottom">
        <div class="hh-dlg win"><p>Your horsetails are ready! Harvest them now?</p><span class="hh-more">&#9660;</span></div>
        ${hhCmd(['HARVEST', 'PLANT', 'FERTILIZE', 'BACK'])}
      </div>`,
  };

  /* =========================================================
   * 2000s PET SITE — banner, tabs, sidebar boxes, glossy buttons
   * ========================================================= */
  const psTop = (active) => `
    <header class="ps-ban">
      <div class="ps-logo">Theropod<small>dino ranch</small></div>
      <div class="ps-user"><b>Welcome back, rancher!</b><span>${cv('icon:amber', 20)} ${C.amber} amber</span><span>${C.ranch} &middot; Day ${C.day}</span></div>
    </header>
    <nav class="ps-nav">${C.nav.map((n) => `<span class="${n === active ? 'on' : ''}">${n}</span>`).join('')}<span>Ranch News</span></nav>`;
  const psBox = (title, body, cls = '') => `<section class="ps-box ${cls}"><h3>${title}</h3><div class="ps-in">${body}</div></section>`;
  const psFoot = () => `<footer class="ps-foot">Ranch time: ${C.time} &middot; Help &middot; Settings &middot; A fan-made dino ranch sim</footer>`;
  const pet = {
    ranch: () => `
      ${psTop('Ranch')}
      <div class="ps-body">
        <aside class="ps-left">
          ${psBox('My Dinos', C.roster.map(([n, sp, st]) => `<p class="ps-dino ${n === 'Biscuit' ? 'on' : ''}"><b>${n}</b><span>${sp} &middot; ${st}</span></p>`).join(''))}
          ${psBox('Ranch News', C.news.slice(0, 2).map((n) => `<p class="ps-news">${n}</p>`).join(''))}
        </aside>
        <main class="ps-mid">
          ${psBox('Pen 1 &middot; The Big Paddock', `${cv('ranch', 448)}<p class="ps-hint">Click a dinosaur to care for it! <a>Scoop dung (1)</a> <a>Fill trough</a></p>`)}
          ${psBox('Food Pantry', `<div class="ps-pantry">${C.food.map(([k, n, q]) => `<span>${cv('icon:' + k, 40)}<b>${n}</b><i>x${q}</i></span>`).join('')}</div>`)}
        </main>
        <aside class="ps-right">
          ${psBox('Biscuit', `<div class="ps-port">${cv('portrait', 216)}</div>
            <p class="ps-sub">Oviraptor &middot; Hatchling &middot; <i>Curious</i></p>
            <div class="ps-stats">${stats()}</div>
            <div class="ps-btns"><button>Feed</button><button>Play</button><button>Wash</button><button>Pet</button></div>`, 'ps-care')}
        </aside>
      </div>
      ${psFoot()}`,
    hatchery: () => `
      ${psTop('Hatchery')}
      <div class="ps-body">
        <aside class="ps-left">
          ${psBox('Egg Basket', C.basket.map(([sp, n]) => `<div class="ps-egg">${cv('egg:' + sp, 48)}<p><b>${n}</b><a>Place in incubator</a></p></div>`).join(''))}
          ${psBox('Hatchery Tip', '<p class="ps-news">Eggs stop growing when they get cold. Buy a heat lamp in the Market to keep them toasty longer!</p>')}
        </aside>
        <main class="ps-mid ps-wide">
          ${psBox('The Hatchery', `<div class="ps-incs">${C.incs.map((o, i) => `
            <div class="ps-inc">${cv('inc:' + i, 192)}
              <p class="ps-iname">${o.name}</p>
              <div class="st"><span class="sl">Warmth</span>${bar(o.warmth)}</div>
              <div class="st"><span class="sl">Growth</span>${bar(o.prog)}</div>
              <button class="${o.cls}">${o.hatching ? 'Hatch!' : o.warmth < 30 ? 'Warm it up!' : 'Turn egg'}</button>
            </div>`).join('')}</div>`)}
          ${psBox('Did you know?', `<div class="ps-fact">${cv('egg:oviraptor', 40)}<p>Scientists studying fossil eggs found pigments showing that oviraptorid eggs were probably <b>blue-green</b>, a lot like a robin's egg!</p></div>`)}
        </main>
      </div>
      ${psFoot()}`,
    garden: () => `
      ${psTop('Garden')}
      <div class="ps-body">
        <aside class="ps-left">
          ${psBox('Garden Beds', C.beds.map(([n, s, c]) => `<p class="ps-dino ${c}"><b>${n}</b><span>${s}</span></p>`).join(''))}
        </aside>
        <main class="ps-mid">
          ${psBox('The Kitchen Garden', `${cv('garden', 448)}<p class="ps-hint">Click a bed to plant, fertilize or harvest. <a>Harvest all (2)</a></p>`)}
          ${psBox('Harvest Basket', `<div class="ps-pantry">${[['horsetail', 'Horsetail', 12], ['fern', 'Fern frond', 8], ['ginkgo', 'Ginkgo nuts', 5], ['dung', 'Fertilizer', 4]].map(([k, n, q]) => `<span>${cv('icon:' + k, 40)}<b>${n}</b><i>x${q}</i></span>`).join('')}</div>`)}
        </main>
        <aside class="ps-right">
          ${psBox('Seed Bag', C.seeds.map(([k, n, q]) => `<div class="ps-seed">${cv('packet:' + k, 34)}<span>${n}</span><b>${q}</b></div>`).join(''))}
          ${psBox('Plant Guide', `<div class="ps-fact">${cv('icon:horsetail', 40)}<p><b>Horsetail</b> is a real "living fossil." Its family was growing long before the dinosaurs, and plant-eaters probably munched it by the mouthful.</p></div>`)}
        </aside>
      </div>
      ${psFoot()}`,
  };

  /* =========================================================
   * FIELD GUIDE — a rancher's journal spread
   * ========================================================= */
  const fgTabs = (active) => `<nav class="fg-tabs">${['Paddock', 'Hatchery', 'Garden', 'Market', 'Journal'].map((n) => `<span class="${n === active ? 'on' : ''}">${n}</span>`).join('')}</nav>`;
  const fgBook = (active, left, right) => `
    <div class="fg-book">${fgTabs(active)}
      <div class="fg-page fg-l">${left}<span class="fg-num">${C.day * 2}</span></div>
      <div class="fg-page fg-r">${right}<span class="fg-num">${C.day * 2 + 1}</span></div>
    </div>`;
  const gauge = ([n, v]) => `<div class="st"><span class="sl">${n}</span>${bar(v)}<span class="sv">${v < 35 ? 'poor' : v < 65 ? 'fair' : 'good'}</span></div>`;
  const field = {
    ranch: () => fgBook('Paddock', `
        <p class="fg-run">${C.ranch} &mdash; the ${C.day}th day</p>
        <h2>Plate I. <em>The Paddock</em></h2>
        <figure>${cv('ranch', 410)}<figcaption>Fig. 1. Clover, Honk and Marlin by the watering hole; young Ziggy keeps his distance.</figcaption></figure>
        <h4>Residents</h4>
        <ul class="fg-list">${C.roster.map(([n, sp, st]) => `<li><b>${n}</b><span class="dots"></span><span><i>${sp}</i>, ${st.toLowerCase()}</span></li>`).join('')}</ul>`, `
        <p class="fg-run fg-purse">${cv('icon:amber', 22)} Purse: ${C.amber} amber</p>
        <h2>Field Notes: <em>Biscuit</em></h2>
        <div class="fg-id">${cv('portrait', 168)}
          <div><p class="fg-latin">${C.sel.latin}</p><p>${C.sel.stage}, ${C.sel.age}</p><p>Temperament: curious</p><p>Diet: omnivore</p></div>
        </div>
        <p class="fg-hand">Pecks at my boots every morning. Hums whenever the lamp is on. Needs a wash!</p>
        <div class="fg-gauges">${C.sel.stats.map(gauge).join('')}</div>
        <h4>Pantry</h4>
        <div class="fg-seeds">${C.food.map(([k, n, q]) => `<span>${cv('icon:' + k, 30)}${n} &times; ${q}</span>`).join('')}</div>
        <div class="fg-stamps"><span>Feed</span><span>Play</span><span>Wash</span><span>Pet</span></div>`),
    hatchery: () => fgBook('Hatchery', `
        <p class="fg-run">${C.ranch} &mdash; the ${C.day}th day</p>
        <h2>Plate II. <em>The Hatchery</em></h2>
        <figure class="fg-hatch">${cv('inc:2', 270)}<figcaption>Fig. 2. Pip, a young Spinosaurus, breaking free under the heat lamp. Keep the lamp warm until the shell is fully off.</figcaption></figure>
        <p class="fg-hand">Hatched at 4 o'clock. Already trying to swim in the water dish.</p>`, `
        <h2>Incubation Log</h2>
        <table class="fg-log">
          <tr><th></th><th>Egg</th><th>Warmth</th><th>Growth</th></tr>
          ${C.incs.map((o) => `<tr><td>${cv('egg:' + o.sp, 44)}</td><td><b>${o.name.replace(' egg', '')}</b><span class="fg-rem ${o.cls}">${o.state}</span></td><td>${bar(o.warmth)}</td><td>${bar(o.prog)}</td></tr>`).join('')}
        </table>
        <h4>Egg Basket</h4>
        <div class="fg-basket">${C.basket.map(([sp, n]) => `<figure>${cv('egg:' + sp, 54)}<figcaption>${n}</figcaption></figure>`).join('')}</div>
        <p class="fg-hand">Oviraptorid eggs were likely blue-green, like a robin's. Mine certainly is!</p>
        <div class="fg-stamps"><span>Warm</span><span>Turn</span><span>Hatch</span></div>`),
    garden: () => fgBook('Garden', `
        <p class="fg-run">${C.ranch} &mdash; the ${C.day}th day</p>
        <h2>Plate III. <em>The Kitchen Garden</em></h2>
        <figure>${cv('garden', 410)}<figcaption>Fig. 3. Beds of horsetail, tree fern, cycad and ginkgo beneath the old ginkgo tree.</figcaption></figure>
        <ul class="fg-list">${C.beds.map(([n, s]) => `<li><b>${n}</b><span class="dots"></span><span class="fg-handi">${s}</span></li>`).join('')}</ul>`, `
        <h2>Botanical Study: <em>Horsetail</em></h2>
        <div class="fg-bot">
          <div class="fg-plant">${cv('horsetail', 150)}
            <span class="lab l1">strobilus (cone)</span><span class="lab l2">whorl of branches</span><span class="lab l3">jointed stem</span>
          </div>
          <div><p class="fg-latin">Equisetum</p><p>A true "living fossil." The horsetail family was growing before the first dinosaurs, and its tough, jointed stems may have been a staple for plant-eaters.</p><p>Ready in 2 minutes. Feeds herbivores well.</p></div>
        </div>
        <h4>Seed Tin</h4>
        <div class="fg-seeds">${C.seeds.map(([k, n, q]) => `<span>${cv('packet:' + k, 36)}${n} &times; ${q}</span>`).join('')}</div>
        <div class="fg-stamps"><span>Plant</span><span>Fertilize</span><span>Harvest</span></div>`),
  };

  const TEMPLATES = { retro, handheld: hand, petsite: pet, field };

  window.SCREENS = {
    STYLES: [
      { id: 'retro', name: 'Retro DOS', blurb: '16 colors, dithered skies and numbered text menus, like 80s and 90s computer games.' },
      { id: 'petsite', name: '2000s pet site', blurb: 'Glossy cartoon art, bold outlines and a portal layout with tabs and sidebar boxes.' },
      { id: 'field', name: 'Field guide', blurb: 'Natural colors, ink lines and hatching, presented as a rancher\u2019s illustrated journal.' },
      { id: 'handheld', name: 'Handheld pixel', blurb: 'Brighter, cleaner pixel art with dialog boxes and a command menu, like late-90s handheld games.' },
    ],
    LIST: [
      { id: 'ranch', name: 'Ranch' },
      { id: 'hatchery', name: 'Hatchery' },
      { id: 'garden', name: 'Garden' },
    ],
    /** Build one 960×600 mockup frame and paint its art. */
    build(style, screen) {
      const el = document.createElement('div');
      el.className = 'm ' + style;
      el.innerHTML = TEMPLATES[style][screen]();
      return el;
    },
    paint,
  };
})();
