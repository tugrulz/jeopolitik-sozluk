(() => {
  'use strict';
  const ATLAS = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json';
  const UI = {
    tr: {
      tagline: 'Jeopolitik terimlerin kısa, tarafsız ve haritalı sözlüğü.',
      placeholder: 'Terim ara…  ( / )', qlabel: 'Terim ara', random: 'Rastgele terim',
      skip: 'İçeriğe geç', filter: 'Kategori', letters: 'Harf',
      cats: { all: 'Tümü', treaty: 'Antlaşma ve rejimler', concept: 'Kavramlar', place: 'Yerler ve koridorlar', org: 'Kuruluşlar' },
      catShort: { treaty: 'Antlaşma', concept: 'Kavram', place: 'Yer', org: 'Kuruluş' },
      count: (n, t) => n === t ? `${t} madde` : `${n} / ${t} madde`,
      none: 'Sonuç bulunamadı.', back: '← Tüm maddeler', def: 'Tanım', related: 'İlgili terimler', sources: 'Kaynaklar',
      contested: 'Tartışmalı konu', contestedNote: 'Bu konu ilgili taraflarca tartışmalıdır. Metin, tarafların iddialarını belirtmeyi ve hiçbirinin görüşünü benimsememeyi amaçlar.',
      mapCap: 'Harita gösterim amaçlıdır; vurgulanan alanlar yaklaşıktır ve hiçbir hukuki ya da siyasi görüşü ifade etmez.',
      maplegend: 'Koyu: konuyla doğrudan ilgili ülkeler · açık: bağlam · nokta: örnek yerler',
      mapLoad: 'Harita yükleniyor…', mapFail: 'Harita yüklenemedi (ağ bağlantısı gerekir).', mapLabel: 'Mini harita',
      notFound: 'Madde bulunamadı.', toggleLabel: 'Switch to English', toggle: 'EN',
      fsrc: 'Kaynaklar her madde sayfasının sonunda listelenir. Metinler Vikipedi kaynaklı bilgilere dayanır ve CC BY-SA 4.0 ile paylaşılır.',
      fmap: 'Haritalar gösterim amaçlıdır; vurgulanan alanlar yaklaşıktır ve hiçbir hukuki ya da siyasi görüşü ifade etmez.',
      fmade: 'Claude ile yapıldı', loadErr: 'Veri yüklenemedi.'
    },
    en: {
      tagline: 'A short, neutral, mapped glossary of geopolitics terms.',
      placeholder: 'Search terms…  ( / )', qlabel: 'Search terms', random: 'Random term',
      skip: 'Skip to content', filter: 'Category', letters: 'Letter',
      cats: { all: 'All', treaty: 'Treaties & regimes', concept: 'Concepts', place: 'Places & corridors', org: 'Organisations' },
      catShort: { treaty: 'Treaty', concept: 'Concept', place: 'Place', org: 'Organisation' },
      count: (n, t) => n === t ? `${t} entries` : `${n} of ${t} entries`,
      none: 'No results.', back: '← All entries', def: 'Definition', related: 'Related terms', sources: 'Sources',
      contested: 'Contested topic', contestedNote: 'This topic is disputed between the parties concerned. The text aims to state who claims what without adopting any side\'s view.',
      mapCap: 'The map is illustrative; highlighted areas are approximate and express no legal or political position.',
      maplegend: 'Dark: countries directly concerned · light: context · dot: example places',
      mapLoad: 'Loading map…', mapFail: 'Map could not be loaded (network required).', mapLabel: 'Mini-map',
      notFound: 'Entry not found.', toggleLabel: 'Türkçe\'ye geç', toggle: 'TR',
      fsrc: 'Sources are listed at the end of each entry. Texts draw on Wikipedia-derived information and are shared under CC BY-SA 4.0.',
      fmap: 'Maps are illustrative; highlighted areas are approximate and express no legal or political position.',
      fmade: 'Made with Claude', loadErr: 'Could not load data.'
    }
  };

  const $ = (s) => document.querySelector(s);
  let lang = (() => { try { return localStorage.getItem('lang') === 'en' ? 'en' : 'tr'; } catch { return 'tr'; } })();
  let terms = [], bySlug = new Map(), cat = 'all', query = '';
  let atlasPromise = null;

  // ---- text helpers ----
  const norm = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const colTr = new Intl.Collator('tr', { sensitivity: 'base' });
  const colEn = new Intl.Collator('en', { sensitivity: 'base' });
  const collator = () => (lang === 'tr' ? colTr : colEn);
  const name = (t) => t.term[lang];
  const alt = (t) => t.term[lang === 'tr' ? 'en' : 'tr'];
  const letterOf = (s) => { const c = [...s.trim()][0] || '#'; return c.toLocaleUpperCase(lang === 'tr' ? 'tr' : 'en'); };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (k === 'text') n.textContent = v; else n.setAttribute(k, v); }
    for (const k of kids) n.append(k);
    return n;
  };

  // ---- static UI ----
  function applyStatic() {
    const u = UI[lang];
    document.documentElement.lang = lang;
    $('#tagline').textContent = u.tagline;
    $('#q').placeholder = u.placeholder;
    $('#q-label').textContent = u.qlabel;
    $('#random').textContent = u.random;
    $('#skip').textContent = u.skip;
    $('#filters').setAttribute('aria-label', u.filter);
    $('#letters').setAttribute('aria-label', u.letters);
    const b = $('#lang'); b.textContent = u.toggle; b.setAttribute('aria-label', u.toggleLabel); b.setAttribute('lang', lang === 'tr' ? 'en' : 'tr');
    $('#foot-sources').textContent = u.fsrc; $('#foot-map').textContent = u.fmap; $('#foot-made').textContent = u.fmade;
  }

  // ---- index ----
  function buildFilters() {
    const box = $('#filters'); box.textContent = '';
    for (const c of ['all', 'treaty', 'concept', 'place', 'org']) {
      const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': String(cat === c), 'data-cat': c, text: UI[lang].cats[c] });
      b.addEventListener('click', () => { cat = c; buildFilters(); renderList(); });
      box.append(b);
    }
  }

  function matches(t, q) {
    if (cat !== 'all' && t.category !== cat) return false;
    if (!q) return true;
    return q.split(' ').every((w) => t._k.includes(w));
  }

  function renderList() {
    const u = UI[lang], q = norm(query);
    const items = terms.filter((t) => matches(t, q)).sort((a, b) => collator().compare(name(a), name(b)));
    $('#count').textContent = items.length ? u.count(items.length, terms.length) : u.none;
    const list = $('#list'); list.textContent = '';
    const letters = $('#letters'); letters.textContent = '';
    const groups = new Map();
    for (const t of items) { const L = letterOf(name(t)); if (!groups.has(L)) groups.set(L, []); groups.get(L).push(t); }
    for (const [L, arr] of groups) {
      letters.append(el('a', { href: '#/', 'data-l': L, text: L }));
      const id = 'L-' + L;
      const ul = el('ul');
      for (const t of arr) {
        ul.append(el('li', {}, el('a', { href: '#/' + t.slug },
          el('span', { class: 't-main', text: name(t) }),
          el('span', { class: 't-alt', lang: lang === 'tr' ? 'en' : 'tr', text: alt(t) }),
          el('span', { class: 'badge', text: u.catShort[t.category] }))));
      }
      list.append(el('section', { class: 'group' }, el('h2', { id, text: L }), ul));
    }
    letters.querySelectorAll('a').forEach((a) => a.addEventListener('click', (ev) => {
      ev.preventDefault(); const h = document.getElementById('L-' + a.dataset.l); if (h) { h.scrollIntoView(); }
    }));
    letters.hidden = !items.length;
  }

  // ---- term page ----
  function renderTerm(t) {
    const u = UI[lang], v = $('#view-term'); v.textContent = '';
    v.className = 'term';
    const h1 = el('h1', { tabindex: '-1', text: name(t) });
    v.append(el('a', { class: 'back', href: '#/', text: u.back }), h1,
      el('p', { class: 'alt', lang: lang === 'tr' ? 'en' : 'tr', text: alt(t) }));
    const meta = el('div', { class: 'meta' }, el('span', { class: 'tag', text: u.cats[t.category] }));
    if (t.contested) meta.append(el('span', { class: 'tag warn', text: u.contested }));
    v.append(meta);
    const fig = el('figure', { class: 'mapbox' }, el('div', { class: 'map-load', text: u.mapLoad }),
      el('figcaption', {}, u.maplegend + '. ' + u.mapCap));
    v.append(fig);
    drawMap(t, fig);
    if (t.contested) v.append(el('p', { class: 'note', text: u.contestedNote }));
    v.append(el('h2', { text: u.def }), el('p', { class: 'def', text: t.definition[lang] }));
    const rel = t.related.map((s) => bySlug.get(s)).filter(Boolean);
    if (rel.length) {
      const ul = el('ul', { class: 'rel' });
      rel.forEach((r) => ul.append(el('li', {}, el('a', { href: '#/' + r.slug, text: name(r) }))));
      v.append(el('h2', { text: u.related }), ul);
    }
    const ol = el('ol', { class: 'src' });
    t.sources.forEach((s) => ol.append(el('li', {}, el('a', { href: s.url, rel: 'noopener', text: s.label }))));
    v.append(el('h2', { text: u.sources }), ol);
    return h1;
  }

  // ---- map ----
  function loadAtlas() {
    if (!atlasPromise) {
      atlasPromise = fetch(ATLAS).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((topo) => {
        const fc = topojson.feature(topo, topo.objects.countries);
        return fc.features;
      });
      atlasPromise.catch(() => { atlasPromise = null; });
    }
    return atlasPromise;
  }

  function waitLibs() {
    return new Promise((res, rej) => {
      let n = 0; const iv = setInterval(() => {
        if (window.d3 && window.topojson) { clearInterval(iv); res(); }
        else if (++n > 100) { clearInterval(iv); rej(new Error('libs')); }
      }, 100);
    });
  }

  async function drawMap(t, fig) {
    const u = UI[lang], holder = fig.firstChild;
    try {
      await waitLibs();
      const feats = await loadAtlas();
      if (fig.isConnected === false || !fig.parentNode) return;
      const m = t.map || {}, hl = new Set(m.highlight || []), cx = new Set(m.context || []);
      const W = 800;
      const pts = m.points || [];
      let fitGeo;
      if (m.bbox) { const [w, s, e, n] = m.bbox; fitGeo = { type: 'MultiPoint', coordinates: [[w, s], [e, s], [e, n], [w, n]] }; }
      else { const f = feats.filter((x) => hl.has(x.properties.name)); fitGeo = f.length ? { type: 'FeatureCollection', features: f } : { sphere: true, type: 'Sphere' }; }
      const proj = d3.geoEquirectangular();
      proj.fitWidth(W, fitGeo);
      let path = d3.geoPath(proj);
      let H = Math.round(Math.min(480, Math.max(150, path.bounds(fitGeo)[1][1] + path.bounds(fitGeo)[0][1])));
      proj.fitExtent([[6, 6], [W - 6, H - 6]], fitGeo).clipExtent([[0, 0], [W, H]]);
      path = d3.geoPath(proj);
      const svg = d3.create('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
        .attr('aria-label', `${u.mapLabel}: ${name(t)}` + (pts.length ? ' (' + pts.map((p) => p.label).join(', ') + ')' : ''));
      const g = svg.append('g');
      const order = (f) => (hl.has(f.properties.name) ? 2 : cx.has(f.properties.name) ? 1 : 0);
      g.selectAll('path').data(feats.slice().sort((a, b) => order(a) - order(b))).join('path')
        .attr('class', (f) => (hl.has(f.properties.name) ? 'hl' : cx.has(f.properties.name) ? 'ctx' : 'land'))
        .attr('d', path);
      const pg = svg.append('g');
      for (const p of pts) {
        const xy = proj([p.lon, p.lat]); if (!xy || xy[0] < 0 || xy[0] > W || xy[1] < 0 || xy[1] > H) continue;
        pg.append('circle').attr('class', 'pt').attr('cx', xy[0]).attr('cy', xy[1]).attr('r', 4);
        const right = xy[0] < W - 130;
        pg.append('text').attr('class', 'lbl').attr('x', xy[0] + (right ? 7 : -7)).attr('y', xy[1] + 4)
          .attr('text-anchor', right ? 'start' : 'end').text(p.label);
      }
      holder.replaceWith(svg.node());
    } catch (err) {
      holder.textContent = u.mapFail;
    }
  }

  // ---- routing ----
  function route() {
    const h = decodeURIComponent(location.hash || '');
    const m = h.match(/^#\/(.+)$/);
    const vi = $('#view-index'), vt = $('#view-term');
    if (m && bySlug.has(m[1])) {
      const t = bySlug.get(m[1]);
      vi.hidden = true; vt.hidden = false;
      const h1 = renderTerm(t);
      document.title = `${name(t)} · Jeopolitik Sözlük`;
      window.scrollTo(0, 0); h1.focus({ preventScroll: true });
    } else {
      vt.hidden = true; vi.hidden = false;
      document.title = lang === 'tr' ? 'Jeopolitik Sözlük' : 'Jeopolitik Sözlük · Geopolitics Glossary';
      if (m) { $('#count').textContent = UI[lang].notFound; }
    }
  }

  function setLang(l) {
    lang = l; try { localStorage.setItem('lang', l); } catch { /* ignore */ }
    applyStatic(); buildFilters(); renderList(); route();
  }

  function init(data) {
    terms = data.terms; terms.forEach((t) => {
      bySlug.set(t.slug, t);
      t._k = norm([t.term.tr, t.term.en, t.definition.tr, t.definition.en, t.slug.replace(/-/g, ' ')].join(' '));
    });
    applyStatic(); buildFilters(); renderList(); route();
    $('#q').addEventListener('input', (e) => { query = e.target.value; renderList(); });
    $('#lang').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));
    $('#random').addEventListener('click', () => {
      const cur = (location.hash.match(/^#\/(.+)$/) || [])[1];
      const pool = terms.filter((t) => t.slug !== cur);
      location.hash = '#/' + pool[Math.floor(Math.random() * pool.length)].slug;
    });
    addEventListener('hashchange', route);
    addEventListener('keydown', (e) => {
      if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); if (location.hash && location.hash !== '#/') location.hash = '#/';
        setTimeout(() => $('#q').focus(), 0);
      }
    });
  }

  applyStatic();
  fetch('data/terms.json').then((r) => r.json()).then(init).catch(() => { $('#count').textContent = UI[lang].loadErr; });
})();
