/* Theropod: loading the artist's drawings.
   The game asks for a drawing by its spec name ('dinos', 'triceratops-adult-idle').
   If the file exists, it is shown at its real size times the scale set in
   config.js. If not, a labeled gray box stands in. Animations are strips
   named like 'triceratops-adult-walk-4f.png', or numbered files
   'triceratops-adult-walk-1.png', '-2', ... */
(function (TR) {
  'use strict';

  var A = TR.CONFIG.art;
  var cache = {}; // url -> Promise<{ok, img, w, h}>
  var animCache = {}; // folder/name -> Promise<anim|null>

  function probe(url) {
    if (!cache[url]) {
      cache[url] = new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () { resolve({ ok: true, url: url, img: img, w: img.naturalWidth, h: img.naturalHeight }); };
        img.onerror = function () { resolve({ ok: false, url: url }); };
        img.src = url;
      });
    }
    return cache[url];
  }

  function url(folder, file) {
    return A.base + folder + '/' + file;
  }

  function scaleFor(folder, name) {
    var s = (A.scale.all || 1) * (A.scale[folder] || 1);
    if (A.fileScale[name]) s *= A.fileScale[name];
    return s;
  }

  /* A still picture. Resolves to { frames: 1, urls: [url], w, h } or null. */
  function still(folder, name, exts) {
    var key = folder + '/' + name + '#still';
    if (!animCache[key]) {
      exts = exts || ['png'];
      animCache[key] = exts.reduce(function (prev, ext) {
        return prev.then(function (found) {
          if (found) return found;
          return probe(url(folder, name + '.' + ext)).then(function (r) {
            return r.ok ? { strip: false, frames: 1, urls: [r.url], w: r.w, h: r.h } : null;
          });
        });
      }, Promise.resolve(null));
    }
    return animCache[key];
  }

  /* An animation: a strip with -Nf in its name, or numbered files. */
  function anim(folder, name, kind) {
    var key = folder + '/' + name + '#anim';
    if (!animCache[key]) {
      var counts = A.frames[kind] || [2, 3, 4];
      var chain = counts.reduce(function (prev, n) {
        return prev.then(function (found) {
          if (found) return found;
          return probe(url(folder, name + '-' + n + 'f.png')).then(function (r) {
            return r.ok ? { strip: true, frames: n, urls: [r.url], w: r.w / n, h: r.h } : null;
          });
        });
      }, Promise.resolve(null));
      animCache[key] = chain.then(function (found) {
        if (found) return found;
        // numbered separate files
        var urls = [];
        function next(i) {
          return probe(url(folder, name + '-' + i + '.png')).then(function (r) {
            if (!r.ok || i > 24) return urls.length ? { strip: false, frames: urls.length, urls: urls, w: first.w, h: first.h } : null;
            if (i === 1) first = r;
            urls.push(r.url);
            return next(i + 1);
          });
        }
        var first = null;
        return next(1);
      });
    }
    return animCache[key];
  }

  // ---- The animation clock ----

  var playing = new Set();
  var clockStarted = false;

  function startClock() {
    if (clockStarted || typeof requestAnimationFrame === 'undefined') return;
    clockStarted = true;
    function tick(t) {
      playing.forEach(function (sp) { sp._tick(t); });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* A drawing on screen.
     new Sprite({ folder, fallback: {w, h}, label })
     sprite.show([ {name, anim: 'walk', loop: true}, {name: '...-idle'} ], onEnd)
     The first choice that exists is shown; if none do, the gray box. */
  function Sprite(opts) {
    this.folder = opts.folder;
    this.fallback = opts.fallback || { w: 48, h: 48 };
    this.label = opts.label || '';
    // hideMissing: show nothing (not a gray box) until the drawing exists
    this.hideMissing = !!opts.hideMissing || this.fallback.w === 0;
    this.el = document.createElement('div');
    this.el.className = 'sprite' + (opts.className ? ' ' + opts.className : '');
    if (A.pixel) this.el.classList.add('pixel');
    this.token = 0;
    this.current = null;
    this.key = '';
    this.w = this.fallback.w;
    this.h = this.fallback.h;
    startClock();
  }

  Sprite.prototype.show = function (choices, onEnd) {
    var key = choices.map(function (c) { return c.name + (c.anim ? '~' + c.anim : ''); }).join('|');
    if (key === this.key && !onEnd) return; // already showing this
    this.key = key;
    var self = this;
    var token = ++this.token;
    var folder = this.folder;
    var i = 0;
    function tryNext() {
      if (i >= choices.length) return Promise.resolve(null);
      var c = choices[i++];
      var p = c.anim ? anim(folder, c.name, c.anim) : still(folder, c.name, c.exts);
      return p.then(function (found) { return found ? { choice: c, art: found } : tryNext(); });
    }
    tryNext().then(function (res) {
      if (token !== self.token) return; // something newer was asked for
      if (res) self._draw(res.choice, res.art, onEnd);
      else self._placeholder(choices[choices.length - 1].name, onEnd);
    });
  };

  Sprite.prototype.setFallback = function (size, label) {
    this.fallback = size;
    if (label != null) this.label = label;
    this.key = ''; // redraw on the next show()
  };

  Sprite.prototype._draw = function (choice, art, onEnd) {
    var s = scaleFor(this.folder, choice.name);
    var w = Math.round(art.w * s), h = Math.round(art.h * s);
    var el = this.el;
    el.classList.remove('ph');
    el.style.display = '';
    el.textContent = '';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.backgroundImage = 'url("' + art.urls[0] + '")';
    el.style.backgroundSize = art.strip ? (w * art.frames) + 'px ' + h + 'px' : w + 'px ' + h + 'px';
    el.style.backgroundPosition = '0 0';
    this.w = w;
    this.h = h;
    this.current = { art: art, loop: choice.loop !== false, start: null, frame: 0, onEnd: onEnd, w: w };
    if (art.frames > 1) playing.add(this);
    else {
      playing.delete(this);
      if (onEnd) setTimeout(onEnd, choice.hold || 1000);
    }
  };

  Sprite.prototype._placeholder = function (name, onEnd) {
    var el = this.el;
    playing.delete(this);
    this.current = null;
    el.classList.add('ph');
    el.style.backgroundImage = '';
    el.style.width = this.fallback.w + 'px';
    el.style.height = this.fallback.h + 'px';
    el.textContent = this.hideMissing ? '' : (this.label || name);
    el.title = this.folder + '/' + name + '.png';
    if (this.hideMissing) el.style.display = 'none';
    this.w = this.fallback.w;
    this.h = this.fallback.h;
    if (onEnd) setTimeout(onEnd, 1000);
  };

  Sprite.prototype._tick = function (t) {
    var c = this.current;
    if (!c) return;
    if (c.start == null) c.start = t;
    var f = Math.floor((t - c.start) * A.fps / 1000);
    if (!c.loop && f >= c.art.frames) {
      playing.delete(this);
      var end = c.onEnd;
      c.onEnd = null;
      if (end) end();
      return;
    }
    f = f % c.art.frames;
    if (f === c.frame) return;
    c.frame = f;
    if (c.art.strip) this.el.style.backgroundPosition = (-f * c.w) + 'px 0';
    else this.el.style.backgroundImage = 'url("' + c.art.urls[f] + '")';
  };

  Sprite.prototype.destroy = function () {
    playing.delete(this);
    this.token++;
    if (this.el.parentNode) this.el.parentNode.removeChild(this.el);
  };

  /* A small icon from items/ or ui/, with a tiny labeled box until drawn. */
  function icon(folder, name, size, label, hideMissing) {
    var sp = new Sprite({ folder: folder, fallback: size || TR.CONFIG.placeholder.icon, label: label || '', className: 'icon', hideMissing: hideMissing });
    sp.show([{ name: name }]);
    return sp.el;
  }

  /* A full background: a gray stand-in until the scene is drawn. */
  function scene(el, name) {
    el.className = 'scene-bg ph-scene';
    el.style.backgroundImage = '';
    el.setAttribute('data-label', 'scenes/' + name + '.png');
    still('scenes', name, ['png', 'jpg']).then(function (found) {
      if (!found || el.getAttribute('data-label') !== 'scenes/' + name + '.png') return;
      el.className = 'scene-bg' + (A.pixel ? ' pixel' : '');
      el.style.backgroundImage = 'url("' + found.urls[0] + '")';
    });
  }

  /* Interface frames: if window.png / button.png exist, switch the CSS to use them. */
  function loadInterface(root) {
    var wc = A.windowCorner, bc = A.buttonCorner;
    root.style.setProperty('--win-corner', wc + 'px');
    root.style.setProperty('--btn-corner', bc + 'px');
    root.style.setProperty('--win-slice', String(wc));
    root.style.setProperty('--btn-slice', String(bc));
    probe(url('ui', 'window.png')).then(function (r) {
      if (!r.ok) return;
      root.style.setProperty('--win-image', 'url("' + r.url + '")');
      root.classList.add('art-window');
    });
    probe(url('ui', 'button.png')).then(function (r) {
      if (!r.ok) return;
      root.style.setProperty('--btn-image', 'url("' + r.url + '")');
      root.classList.add('art-button');
      ['hover', 'pressed'].forEach(function (st) {
        probe(url('ui', 'button-' + st + '.png')).then(function (r2) {
          root.style.setProperty('--btn-' + st + '-image', 'url("' + (r2.ok ? r2.url : r.url) + '")');
        });
      });
    });
    if (A.pixel) root.classList.add('pixel-ui');
  }

  TR.Art = { probe: probe, still: still, anim: anim, Sprite: Sprite, icon: icon, scene: scene, loadInterface: loadInterface };
})(globalThis.TR = globalThis.TR || {});
