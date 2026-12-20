/* Theropod: small building blocks for the interface. */
(function (TR) {
  'use strict';

  /* h('div', {class: 'x', text: 'hi', onclick: fn}, child, child...) */
  function h(tag, props) {
    var el = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'style') Object.assign(el.style, v);
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { append(el, x); });
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }

  function clear(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
    return el;
  }

  /* A button. opts: { disabled, title, small, primary, icon: element } */
  function button(label, onClick, opts) {
    opts = opts || {};
    var b = h('button', {
      type: 'button',
      class: 'btn' + (opts.small ? ' small' : '') + (opts.primary ? ' primary' : '') + (opts.className ? ' ' + opts.className : ''),
      title: opts.title,
      disabled: !!opts.disabled
    }, opts.icon || null, h('span', { text: label }));
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!b.disabled) onClick(e);
    });
    return b;
  }

  /* A bar from 0 to 100. Returns an element with .set(value). */
  function bar(kind, value) {
    var fill = h('div', { class: 'bar-fill' });
    var el = h('div', { class: 'bar bar-' + kind, role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
    el.set = function (v) {
      v = Math.max(0, Math.min(100, v));
      fill.style.width = v + '%';
      el.setAttribute('aria-valuenow', Math.round(v));
      el.classList.toggle('low', v < TR.CONFIG.pace.dino.lowAt);
    };
    el.set(value || 0);
    return el;
  }

  // ---- Windows on top of everything ----

  var modalLayer = null;
  var openModals = [];

  function setModalLayer(el) { modalLayer = el; }

  /* modal({ title, body: element|string, buttons: [{label, onClick, primary}], onClose, wide })
     A button's onClick may return false to keep the window open. */
  function modal(opts) {
    var win = h('div', { class: 'window modal' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title || '' });
    var shade = h('div', { class: 'shade' }, win);
    if (opts.title) win.appendChild(h('h2', { text: opts.title }));
    if (opts.body) win.appendChild(typeof opts.body === 'string' ? h('p', { text: opts.body }) : opts.body);
    var row = h('div', { class: 'modal-buttons' });
    var api = {
      el: win,
      close: function () {
        if (!shade.parentNode) return;
        shade.parentNode.removeChild(shade);
        openModals.splice(openModals.indexOf(api), 1);
        document.removeEventListener('keydown', onKey);
        if (opts.onClose) opts.onClose();
      }
    };
    (opts.buttons || [{ label: 'OK', primary: true }]).forEach(function (bt) {
      row.appendChild(button(bt.label, function () {
        var keep = bt.onClick ? bt.onClick(api) === false : false;
        if (!keep) api.close();
      }, { primary: bt.primary, disabled: bt.disabled }));
    });
    win.appendChild(row);
    function onKey(e) {
      if (e.key === 'Escape' && opts.closable !== false && openModals[openModals.length - 1] === api) api.close();
    }
    document.addEventListener('keydown', onKey);
    modalLayer.appendChild(shade);
    openModals.push(api);
    var focus = win.querySelector('input, .btn.primary, .btn');
    if (focus) setTimeout(function () { focus.focus(); }, 0);
    return api;
  }

  function anyModal() { return openModals.length > 0; }

  function confirm(title, text, yes, no) {
    return new Promise(function (resolve) {
      var answered = false;
      modal({
        title: title, body: text,
        buttons: [
          { label: no || 'Cancel', onClick: function () { answered = true; resolve(false); } },
          { label: yes || 'OK', primary: true, onClick: function () { answered = true; resolve(true); } }
        ],
        onClose: function () { if (!answered) resolve(false); }
      });
    });
  }

  function randomName() {
    var n = TR.DATA.NAMES;
    return n[Math.floor(Math.random() * n.length)];
  }

  /* Ask for a name. Resolves to the name, or null if cancelled. */
  function askName(opts) {
    return new Promise(function (resolve) {
      var input = h('input', { type: 'text', maxlength: opts.max || 20, value: opts.initial || '', 'aria-label': opts.title });
      var err = h('p', { class: 'error' });
      var body = h('div', { class: 'ask-name' },
        opts.text ? h('p', { text: opts.text }) : null,
        h('div', { class: 'name-row' }, input,
          opts.suggest !== false ? button('Random', function () { input.value = randomName(); input.focus(); }, { small: true }) : null),
        err);
      var done = false;
      function submit(api) {
        var v = input.value.trim();
        if (!v) { err.textContent = 'Please type a name.'; input.focus(); return false; }
        done = true;
        resolve(v);
        api.close();
        return false;
      }
      var api = modal({
        title: opts.title, body: body,
        buttons: [
          opts.cancel === false ? null : { label: 'Cancel' },
          { label: opts.ok || 'OK', primary: true, onClick: submit }
        ].filter(Boolean),
        closable: opts.cancel !== false,
        onClose: function () { if (!done) resolve(null); }
      });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(api); });
    });
  }

  // ---- Little messages ----

  var toastBox = null;
  function setToastBox(el) { toastBox = el; }

  function toast(text, kind) {
    if (!toastBox || !text) return;
    var t = h('div', { class: 'toast' + (kind ? ' ' + kind : ''), role: 'status', text: text });
    toastBox.appendChild(t);
    while (toastBox.children.length > 4) toastBox.removeChild(toastBox.firstChild);
    setTimeout(function () { t.classList.add('fade'); }, 3200);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3800);
  }

  // ---- Formatting ----

  function duration(ms) {
    var m = Math.ceil(ms / TR.MIN);
    if (m < 1) return 'under a minute';
    if (m < 60) return m + ' min';
    var hr = Math.floor(m / 60), mm = m % 60;
    if (hr < 24) return hr + ' h' + (mm ? ' ' + mm + ' min' : '');
    var d = Math.floor(hr / 24), hh = hr % 24;
    return d + ' day' + (d > 1 ? 's' : '') + (hh ? ' ' + hh + ' h' : '');
  }

  function statIcon(stat) {
    return TR.Art.icon('ui', 'icon-' + stat, TR.CONFIG.placeholder.statIcon, '', true); // the stat's name shows beside it
  }

  function amberIcon() {
    return TR.Art.icon('ui', 'icon-amber', TR.CONFIG.placeholder.statIcon, 'A');
  }

  function itemIcon(key) {
    var item = TR.DATA.ITEMS[key];
    return TR.Art.icon('items', item ? item.icon : key, TR.CONFIG.placeholder.icon, ' ');
  }

  TR.UI = {
    h: h, clear: clear, button: button, bar: bar,
    setModalLayer: setModalLayer, modal: modal, anyModal: anyModal, confirm: confirm, askName: askName,
    randomName: randomName, setToastBox: setToastBox, toast: toast, duration: duration,
    statIcon: statIcon, amberIcon: amberIcon, itemIcon: itemIcon
  };
})(globalThis.TR = globalThis.TR || {});
