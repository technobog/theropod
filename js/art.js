/* Theropod: loading the artist's drawings.
   The game asks for a drawing by its spec name ('dinos', 'triceratops-adult-idle').
   If the file exists, it is shown at its real size times the scale set in
   config.js. If not, a labeled gray box stands in. All the art is stills:
   any movement is done by the code. */
(function (TR) {
  'use strict';

  var A = TR.CONFIG.art;
  var cache = {}; // url -> Promise<{ok, img, w, h}>
  var found = {}; // folder/name -> Promise<{url, w, h}|null>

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

  /* A picture by name. Resolves to { url, w, h } or null if there's no file. */
  function still(folder, name, exts) {
    var key = folder + '/' + name;
    if (!found[key]) {
      exts = exts || ['png'];
      found[key] = exts.reduce(function (prev, ext) {
        return prev.then(function (hit) {
          if (hit) return hit;
          return probe(url(folder, name + '.' + ext)).then(function (r) {
            return r.ok ? { url: r.url, w: r.w, h: r.h } : null;
          });
        });
      }, Promise.resolve(null));
    }
    return found[key];
  }

  /* A drawing on screen.
     new Sprite({ folder, fallback: {w, h}, label })
     sprite.show([ {name: '...-sleep'}, {name: '...-idle'} ])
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
    this.key = '';
    this.w = this.fallback.w;
    this.h = this.fallback.h;
  }

  Sprite.prototype.show = function (choices) {
    var key = choices.map(function (c) { return c.name; }).join('|');
    if (key === this.key) return; // already showing this
    this.key = key;
    var self = this;
    var token = ++this.token;
    var folder = this.folder;
    var i = 0;
    function tryNext() {
      if (i >= choices.length) return Promise.resolve(null);
      var c = choices[i++];
      return still(folder, c.name, c.exts).then(function (hit) { return hit ? { choice: c, art: hit } : tryNext(); });
    }
    tryNext().then(function (res) {
      if (token !== self.token) return; // something newer was asked for
      if (res) self._draw(res.choice, res.art);
      else self._placeholder(choices[choices.length - 1].name);
    });
  };

  Sprite.prototype.setFallback = function (size, label) {
    this.fallback = size;
    if (label != null) this.label = label;
    this.key = ''; // redraw on the next show()
  };

  Sprite.prototype._draw = function (choice, art) {
    var s = scaleFor(this.folder, choice.name);
    var w = Math.round(art.w * s), h = Math.round(art.h * s);
    var el = this.el;
    el.classList.remove('ph');
    el.style.display = '';
    el.textContent = '';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    el.style.backgroundImage = 'url("' + art.url + '")';
    el.style.backgroundSize = w + 'px ' + h + 'px';
    el.removeAttribute('title');
    this.w = w;
    this.h = h;
  };

  Sprite.prototype._placeholder = function (name) {
    var el = this.el;
    el.classList.add('ph');
    el.style.backgroundImage = '';
    el.style.width = this.fallback.w + 'px';
    el.style.height = this.fallback.h + 'px';
    el.textContent = this.hideMissing ? '' : (this.label || name);
    el.title = this.folder + '/' + name + '.png';
    if (this.hideMissing) el.style.display = 'none';
    this.w = this.fallback.w;
    this.h = this.fallback.h;
  };

  Sprite.prototype.destroy = function () {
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
    still('scenes', name, ['png', 'jpg']).then(function (hit) {
      if (!hit || el.getAttribute('data-label') !== 'scenes/' + name + '.png') return;
      el.className = 'scene-bg' + (A.pixel ? ' pixel' : '');
      el.style.backgroundImage = 'url("' + hit.url + '")';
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

  TR.Art = { probe: probe, still: still, Sprite: Sprite, icon: icon, scene: scene, loadInterface: loadInterface };
})(globalThis.TR = globalThis.TR || {});
