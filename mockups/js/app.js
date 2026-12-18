/* Theropod — mockup viewer: compare one screen across styles, or flip through one style. */
{
  const S = window.SCREENS;
  const $ = (id) => document.getElementById(id);
  const grid = $('grid'), lb = $('lb'), stage = $('lb-stage');
  const view = { mode: 'screen', screen: 'ranch', style: 'retro' };
  let items = [], lbIndex = -1, queue = [], timer = 0;

  const styleOf = (id) => S.STYLES.find((s) => s.id === id);
  const screenOf = (id) => S.LIST.find((s) => s.id === id);

  function seg(el, list, cur, set) {
    el.innerHTML = list.map((i) => `<button type="button" data-id="${i.id}" aria-pressed="${i.id === cur}">${i.name}</button>`).join('');
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { set(b.dataset.id); render(); } };
  }

  function fit(box, m) { m.style.transform = `scale(${box.clientWidth / 960})`; }

  function pump() {
    clearTimeout(timer);
    const job = queue.shift();
    if (!job) return;
    job();
    timer = setTimeout(pump, 16);
  }

  function render() {
    seg($('mode'), [{ id: 'screen', name: 'Compare one screen' }, { id: 'style', name: 'Flip through a style' }], view.mode, (v) => (view.mode = v));
    if (view.mode === 'screen') seg($('pick'), S.LIST, view.screen, (v) => (view.screen = v));
    else seg($('pick'), S.STYLES, view.style, (v) => (view.style = v));

    items = view.mode === 'screen'
      ? S.STYLES.map((st) => ({ style: st.id, screen: view.screen, title: st.name, blurb: st.blurb }))
      : S.LIST.map((sc) => ({ style: view.style, screen: sc.id, title: sc.name + ' screen', blurb: styleOf(view.style).name + ': ' + styleOf(view.style).blurb }));

    grid.className = view.mode;
    grid.innerHTML = items.map((it, i) => `
      <article>
        <h2>${it.title}</h2><p>${it.blurb}</p>
        <button type="button" class="view" data-i="${i}" aria-label="View ${it.title} full size"><div class="fit"><span class="loading">Drawing…</span></div></button>
      </article>`).join('');
    queue = items.map((it, i) => () => {
      const box = grid.querySelector(`[data-i="${i}"] .fit`);
      const m = S.build(it.style, it.screen);
      box.textContent = '';
      box.appendChild(m);
      fit(box, m);
      S.paint(m, it.style);
    });
    pump();
  }

  grid.addEventListener('click', (e) => { const b = e.target.closest('.view'); if (b) openLb(+b.dataset.i); });

  const ro = new ResizeObserver(() => grid.querySelectorAll('.fit').forEach((box) => { const m = box.querySelector('.m'); if (m) fit(box, m); }));
  ro.observe(grid);

  function sizeLb() {
    const m = stage.querySelector('.m');
    if (!m) return;
    const k = Math.min((innerWidth - 24) / 960, (innerHeight - 90) / 600);
    stage.style.width = 960 * k + 'px'; stage.style.height = 600 * k + 'px';
    m.style.transform = `scale(${k})`;
  }
  function openLb(i) {
    lbIndex = (i + items.length) % items.length;
    const it = items[lbIndex];
    $('lb-title').textContent = `${styleOf(it.style).name} · ${screenOf(it.screen).name}`;
    stage.textContent = '';
    const m = S.build(it.style, it.screen);
    stage.appendChild(m);
    lb.hidden = false;
    sizeLb();
    S.paint(m, it.style);
    $('lb-close').focus();
  }
  function closeLb() {
    lb.hidden = true; stage.textContent = '';
    grid.querySelector(`[data-i="${lbIndex}"]`)?.focus();
  }
  $('lb-prev').onclick = () => openLb(lbIndex - 1);
  $('lb-next').onclick = () => openLb(lbIndex + 1);
  $('lb-close').onclick = closeLb;
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') openLb(lbIndex - 1);
    if (e.key === 'ArrowRight') openLb(lbIndex + 1);
  });
  addEventListener('resize', sizeLb);

  render();
}
