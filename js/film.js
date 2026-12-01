// Filmy z wyjaśnieniem: animacja rysowana kodem (HTML + SVG) zsynchronizowana z lektorem (Wojtek 2026-12-01:
// „zrób coś interaktywnego, animacje w postaci filmu rysowanego kodem, wytłumaczenie po kolei, nie za dużo”).
// Scenariusze w js/filmy.js. Scena = kroki { rob(s), mow, en, pauza }: rusza animacja (rob), równolegle polska lektorka
// czyta `mow`, potem angielskie zdania `en` (Alice), krótka pauza i następny krok. Napisy pod ekranem.
// Pauza zatrzymuje lektora; „Wznów” odtwarza bieżącą scenę od początku (sceny są krótkie).

import { h, wyczysc } from './dom.js';
import { graj, stop } from './audio.js';
import { ik } from './grafiki.js';
import { dzwiek } from './dzwieki.js';
import { FILMY, GLOS_FILMU, GLOS_EN, TEMPO_FILMU, czasFilmu } from './filmy.js';

export const W = 400;
export const H = 300;
const NS = 'http://www.w3.org/2000/svg';
const EASE = 'cubic-bezier(.3,.75,.25,1)';

// ---------- narzędzia rysowania (jedna instancja na odtworzenie sceny) ----------
function narzedzia(plotno, svg) {
  let zywy = true;
  const s = { W, H };
  s.zamknij = () => { zywy = false; };
  // pauza wewnątrz animacji; po zmianie sceny nigdy się nie kończy (stara animacja po prostu zamiera)
  s.czekaj = (ms) => new Promise((r) => setTimeout(() => { if (zywy) r(); }, ms));

  const anim = (el, kf, o = {}) => el.animate(kf, { duration: o.ms ?? 450, delay: o.delay ?? 0, easing: o.easing || EASE, fill: 'both' });
  const BAZA = 'translate(-50%, -50%)';
  const poloz = (el, x, y) => { el._x = x; el._y = y; el.style.left = `${x}px`; el.style.top = `${y}px`; };

  function wejdz(el, { delay = 0, ms = 420, wejscie = 'pop' } = {}) {
    const od = { pop: `${BAZA} scale(.6)`, gora: `${BAZA} translateY(14px)`, dol: `${BAZA} translateY(-14px)`, fade: BAZA, lewo: `${BAZA} translateX(-24px)` }[wejscie] || BAZA;
    anim(el, [{ opacity: 0, transform: od }, { opacity: 1, transform: BAZA }], { delay, ms, easing: wejscie === 'pop' ? 'cubic-bezier(.3,1.5,.5,1)' : EASE });
    return el;
  }

  // dowolny element na płótnie (środek w x, y); tresc może być listą części: 'tekst' albo { t, klasa, id } —
  // części z id są potem w el.czesci[id] (do zaznaczania pojedynczych słów)
  s.el = (tag, klasa, tresc, o = {}) => {
    if (!zywy) return h('div'); // scena już zamknięta — rysunek idzie w próżnię
    const czesci = {};
    const zawartosc = Array.isArray(tresc) ? tresc.map((c) => {
      if (typeof c === 'string') return c;
      const sp = h('span', { class: `f-cz ${c.klasa || ''}` }, c.t);
      if (c.id) czesci[c.id] = sp;
      return sp;
    }) : tresc;
    const el = h(tag, { class: `f-el ${klasa || ''}` }, zawartosc);
    el.czesci = czesci;
    if (o.styl) Object.assign(el.style, o.styl);
    poloz(el, o.x ?? W / 2, o.y ?? H / 2);
    plotno.append(el);
    if (o.wejscie !== false) wejdz(el, o);
    return el;
  };
  // napis: r — wielkość, serif, kolor, waga, szer — maks. szerokość (zawija)
  s.tekst = (t, o = {}) => s.el('div', `f-tekst${o.serif ? ' serif' : ''}${o.klasa ? ' ' + o.klasa : ''}`, t, {
    ...o, styl: { fontSize: `${o.r || 18}px`, color: o.kolor || '', fontWeight: o.waga || '', maxWidth: o.szer ? `${o.szer}px` : '', ...(o.styl || {}) },
  });
  // kafelek słowa (jak w zdaniu do ułożenia)
  s.kafel = (t, o = {}) => s.el('div', `f-kafel${o.klasa ? ' ' + o.klasa : ''}`, t, { ...o, styl: { background: o.tlo ? `var(--${o.tlo})` : '', fontSize: o.r ? `${o.r}px` : '', ...(o.styl || {}) } });
  // dymek rozmowy (strona: lewa | prawa — z której strony ogonek)
  s.dymek = (t, o = {}) => s.el('div', `f-dymek ${o.strona === 'prawa' ? 'prawa' : 'lewa'}`, t, { ...o, styl: { maxWidth: `${o.szer || 230}px` } });
  // obrazek (ilustracja ubrania itp.), w — szerokość
  s.obraz = (src, o = {}) => {
    const el = s.el('img', `f-obraz${o.klasa ? ' ' + o.klasa : ''}`, null, { ...o, styl: { width: `${o.w || 80}px` } });
    el.src = src; el.alt = '';
    return el;
  };

  const ZNAKI = new Set(['.', '?', '!', ',', '–']);
  const szer = (el) => el.offsetWidth || 40;
  // pozycje kafelków ułożonych w rzędzie, wyśrodkowanych wokół x
  function rzad(kafle, x = W / 2, odstep = 7) {
    const sz = kafle.map(szer);
    const odst = (i) => (i && ZNAKI.has(kafle[i].textContent) ? 1 : i ? odstep : 0);
    const razem = sz.reduce((a, b) => a + b, 0) + kafle.reduce((a, _, i) => a + odst(i), 0);
    let lewy = x - razem / 2;
    return kafle.map((k, i) => { lewy += odst(i); const srodek = lewy + sz[i] / 2; lewy += sz[i]; return srodek; });
  }
  // zdanie z kafelków: [‘They’, ‘are’, ‘brothers’, ‘?’]; znaki interpunkcyjne bez tła
  s.zdanie = (slowa, o = {}) => {
    const y = o.y ?? H / 2;
    const kafle = slowa.map((t) => {
      const k = h('div', { class: `f-el ${ZNAKI.has(t) ? 'f-znak' : t.startsWith('_') ? 'f-kafel f-luka' : 'f-kafel'}` }, t);
      if (o.r) k.style.fontSize = `${o.r}px`;
      if (o.tlo && !ZNAKI.has(t)) k.style.background = `var(--${o.tlo})`;
      k.style.opacity = '0';
      plotno.append(k);
      return k;
    });
    const xs = rzad(kafle, o.x ?? W / 2, o.odstep);
    kafle.forEach((k, i) => { poloz(k, xs[i], y); k.style.opacity = ''; wejdz(k, { delay: (o.delay || 0) + i * (o.krok ?? 110), wejscie: o.wejscie || 'gora' }); });
    return kafle;
  };
  // przesunięcie; luk — skok łukiem w górę (ujemny) albo w dół
  s.przesun = (el, x, y, o = {}) => {
    const x0 = el._x; const y0 = el._y;
    const kf = o.luk
      ? [{ left: `${x0}px`, top: `${y0}px` }, { left: `${(x0 + x) / 2}px`, top: `${Math.min(y0, y) + o.luk}px`, offset: 0.5 }, { left: `${x}px`, top: `${y}px` }]
      : [{ left: `${x0}px`, top: `${y0}px` }, { left: `${x}px`, top: `${y}px` }];
    poloz(el, x, y);
    return anim(el, kf, { ms: o.ms ?? 700, delay: o.delay || 0, easing: o.luk ? 'ease-in-out' : EASE }).finished.catch(() => {});
  };
  // nowy porządek kafelków w rzędzie (np. pytanie: „are” wskakuje na początek); skok: kafle, które idą łukiem
  s.uloz = (kafle, o = {}) => {
    const xs = rzad(kafle, o.x ?? W / 2, o.odstep);
    const y = o.y ?? kafle[0]._y;
    return Promise.all(kafle.map((k, i) => s.przesun(k, xs[i], y, { ms: o.ms, delay: o.delay, luk: (o.skok || []).includes(k) ? (o.luk ?? -46) : 0 })));
  };
  // podmiana tekstu kafelka (krótkie „mrugnięcie”)
  s.zmien = (el, t, o = {}) => {
    const a = el.animate([{ transform: BAZA }, { transform: `${BAZA} scaleY(.1)`, offset: 0.5 }, { transform: BAZA }], { duration: 320, delay: o.delay || 0 });
    setTimeout(() => {
      if (!zywy) return;
      el.textContent = t; el.classList.remove('f-luka');
      if (o.klasa) el.classList.add(o.klasa);
      if (o.tlo) el.style.background = `var(--${o.tlo})`;
    }, (o.delay || 0) + 160);
    return a.finished.catch(() => {});
  };
  // wyróżnienie (żółte tło + puls) — klasa: swieci | rozowe | blisko | daleko
  s.zaznacz = (el, o = {}) => {
    if (!el) return el;
    const kl = o.klasa || 'swieci';
    const b = el.classList.contains('f-el') ? BAZA : '';
    setTimeout(() => {
      if (!zywy) return;
      el.classList.add(kl);
      el.animate([{ transform: b || 'none' }, { transform: `${b} scale(1.14)` }, { transform: b || 'none' }], { duration: 420, easing: 'ease-out' });
    }, o.delay || 0);
    return el;
  };
  s.odznacz = (el, kl = 'swieci') => { el.classList.remove(kl); return el; };
  s.zniknij = (els, o = {}) => {
    for (const el of [].concat(els)) {
      if (!el) continue;
      if (el instanceof SVGElement) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: o.ms ?? 300, delay: o.delay || 0, fill: 'forwards' });
      else anim(el, [{ opacity: 1, transform: BAZA }, { opacity: 0, transform: `${BAZA} scale(.85)` }], { ms: o.ms ?? 300, delay: o.delay || 0 });
    }
  };
  // skreślenie elementu (czerwona kreska)
  s.skresl = (el, o = {}) => {
    const w = szer(el) + 8;
    const k = h('div', { class: 'f-el f-skresl', style: { width: `${w}px` } });
    poloz(k, el._x, el._y);
    plotno.append(k);
    anim(k, [{ transform: `${BAZA} rotate(-8deg) scaleX(0)` }, { transform: `${BAZA} rotate(-8deg) scaleX(1)` }], { delay: o.delay || 0, ms: 380 });
    return k;
  };

  // ---------- SVG: linie i strzałki rysowane „ręką” ----------
  const sciezka = (d, o = {}) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', o.wypelnienie || 'none');
    p.setAttribute('stroke', o.kolor || 'var(--tusz)');
    p.setAttribute('stroke-width', o.grubosc ?? 3);
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    if (o.przerywana) p.setAttribute('stroke-dasharray', '2 9');
    svg.append(p);
    if (o.przerywana || o.wypelnienie) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: o.ms ?? 500, delay: o.delay || 0, fill: 'both' }); return p; }
    const dl = p.getTotalLength() + 2;
    p.style.strokeDasharray = `${dl}`;
    p.animate([{ strokeDashoffset: dl }, { strokeDashoffset: 0 }], { duration: o.ms ?? 600, delay: o.delay || 0, easing: 'ease-in-out', fill: 'both' });
    return p;
  };
  s.linia = sciezka;
  // strzałka z grotem; dł. ruchu zależna od długości strzałki
  s.strzalka = (x1, y1, x2, y2, o = {}) => {
    const dl = Math.hypot(x2 - x1, y2 - y1);
    const ms = o.ms ?? Math.max(300, dl * 3.2);
    const a = Math.atan2(y2 - y1, x2 - x1); const g = o.grot ?? 11;
    const l = [x2 - g * Math.cos(a - 0.5), y2 - g * Math.sin(a - 0.5)]; const p = [x2 - g * Math.cos(a + 0.5), y2 - g * Math.sin(a + 0.5)];
    const kreska = sciezka(`M${x1} ${y1} L${x2} ${y2}`, { ...o, ms });
    const grot = sciezka(`M${l[0]} ${l[1]} L${x2} ${y2} L${p[0]} ${p[1]}`, { ...o, ms: 220, delay: (o.delay || 0) + ms - 60 });
    return [kreska, grot];
  };
  s.okrag = (cx, cy, r, o = {}) => sciezka(`M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`, o);
  s.prostokat = (x, y, w, hh, o = {}) => { const r = o.r ?? 12; return sciezka(`M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + hh - r} Q${x + w} ${y + hh} ${x + w - r} ${y + hh} H${x + r} Q${x} ${y + hh} ${x} ${y + hh - r} V${y + r} Q${x} ${y} ${x + r} ${y}`, o); };
  // sylwetka „ty” (głowa i ramiona, bez twarzy — jak ikona osoby)
  s.ty = (x, y, o = {}) => {
    const d = o.delay || 0;
    const glowa = s.okrag(x, y - 26, 11, { kolor: 'var(--tusz)', grubosc: 2.6, delay: d, ms: 500 });
    const ramiona = sciezka(`M${x - 20} ${y + 14} Q${x - 20} ${y - 9} ${x} ${y - 9} Q${x + 20} ${y - 9} ${x + 20} ${y + 14}`, { grubosc: 2.6, delay: d + 300, ms: 500 });
    const podpis = o.podpis === false ? null : s.tekst(o.podpis || 'ty', { x, y: y + 30, r: 14, kolor: 'var(--szary)', delay: d + 500 });
    return [glowa, ramiona, podpis];
  };

  // litery słowa w kratkach (pisownia); wyroznij — indeksy liter do zaznaczenia
  s.litery = (slowo, o = {}) => {
    const kr = o.kratka ?? 30; const y = o.y ?? H / 2;
    const n = slowo.length;
    const x0 = (o.x ?? W / 2) - ((n - 1) * kr) / 2;
    return [...slowo].map((c, i) => {
      const el = s.el('div', 'f-litera' + (c === '-' ? ' f-lacznik' : ''), c, { x: x0 + i * kr, y, delay: (o.delay || 0) + i * (o.krok ?? 170), wejscie: 'dol', ms: 300 });
      el.style.width = `${kr - 3}px`;
      if ((o.wyroznij || []).includes(i)) s.zaznacz(el, { delay: (o.delay || 0) + n * (o.krok ?? 170) + 300, klasa: o.klasa || 'swieci' });
      return el;
    });
  };

  // tabelka: wiersze = [[komórka…]…], komórka: tekst albo { t, klasa }; wiersze pojawiają się po kolei
  s.tabela = (wiersze, o = {}) => {
    const t = h('div', { class: 'f-el f-tabela' + (o.klasa ? ' ' + o.klasa : ''), style: { gridTemplateColumns: o.kolumny || `repeat(${wiersze[0].length}, auto)`, fontSize: o.r ? `${o.r}px` : '' } });
    const komorki = [];
    wiersze.forEach((w, i) => w.forEach((c) => {
      const kom = h('div', { class: 'f-kom ' + (c?.klasa || '') }, c?.t ?? c);
      kom.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: (o.delay || 0) + i * (o.krok ?? 380), fill: 'both', easing: EASE });
      t.append(kom); komorki.push(kom);
    }));
    poloz(t, o.x ?? W / 2, o.y ?? H / 2);
    plotno.append(t);
    t.komorki = komorki;
    return t;
  };

  return s;
}

// ---------- odtwarzacz ----------
const minuty = (s) => (s < 75 ? 'ok. 1 min' : `ok. ${Math.round(s / 60)} min`);

/**
 * Odtwarzacz filmu. Zwraca element z metodą zatrzymaj(). Start po dotknięciu (iPhone pozwala grać dźwięk tylko po geście).
 * poKoncu — wywoływane po ostatniej scenie (np. podświetla „Ćwiczymy”).
 */
export function odtwarzacz(id, { poKoncu } = {}) {
  const f = FILMY[id];
  if (!f) return null;
  const plotno = h('div', { class: 'f-plotno' });
  const ekranEl = h('div', { class: 'f-ekran' }, plotno);
  const napis = h('div', { class: 'f-napis', 'aria-live': 'polite' });
  const kropki = h('div', { class: 'f-kropki' }, f.sceny.map((sc, i) => h('button', { class: 'f-kropka', type: 'button', 'aria-label': `Scena ${i + 1}: ${sc.tytul || ''}`, onclick: () => { dzwiek('przycisk'); grajScene(i); } })));
  const btnGraj = h('button', { class: 'f-btn f-btn-graj', type: 'button', 'aria-label': 'Odtwórz' }, ik('graj'));
  const btnPoprz = h('button', { class: 'f-btn', type: 'button', 'aria-label': 'Poprzednia scena', onclick: () => { dzwiek('przycisk'); grajScene(Math.max(0, nr - 1)); } }, ik('poprzednia'));
  const btnNast = h('button', { class: 'f-btn', type: 'button', 'aria-label': 'Następna scena', onclick: () => { dzwiek('przycisk'); if (nr + 1 < f.sceny.length) grajScene(nr + 1); } }, ik('nastepna'));
  const btnPowt = h('button', { class: 'f-btn', type: 'button', 'aria-label': 'Powtórz scenę', onclick: () => { dzwiek('przycisk'); grajScene(nr); } }, ik('powtorz'));
  const sterowanie = h('div', { class: 'f-sterowanie' }, btnPoprz, btnGraj, btnNast, kropki, btnPowt);
  const nakladka = h('button', { class: 'f-nakladka', type: 'button' },
    h('span', { class: 'f-duzy-graj' }, ik('graj')),
    h('span', { class: 'f-nakl-txt' }, h('b', { class: 'serif' }, f.tytul), h('small', {}, `Film z wyjaśnieniem · ${minuty(czasFilmu(f))}`)));
  ekranEl.append(nakladka);
  const kontener = h('div', { class: 'film' }, ekranEl, napis, sterowanie);

  // skala płótna 400×300 do szerokości ekranu
  const skaluj = () => { const w = ekranEl.clientWidth; if (w) plotno.style.transform = `scale(${w / W})`; };
  const ro = new ResizeObserver(skaluj);
  ro.observe(ekranEl);

  let nr = 0; let token = 0; let gra = false; let narz = null; let obejrzany = false;
  const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));
  const ustawGraj = (g) => { gra = g; btnGraj.replaceChildren(ik(g ? 'pauza' : 'graj')); btnGraj.setAttribute('aria-label', g ? 'Pauza' : 'Odtwórz'); kontener.classList.toggle('gra', g); };
  const odswiezKropki = () => [...kropki.children].forEach((k, i) => { k.classList.toggle('akt', i === nr); k.classList.toggle('byla', i < nr); });
  const pokazNapis = (pl, en) => {
    pl = (pl || '').replace(/\[[^\]]*\]\s*/g, ''); // znaczniki nastroju lektora ([excited]) tylko w nagraniu
    napis.replaceChildren(...(pl ? [h('span', { class: 'f-napis-pl' }, pl)] : []), ...(en ? [h('span', { class: 'f-napis-en serif' }, en)] : []));
  };

  function przygotuj() {
    narz?.zamknij();
    wyczysc(plotno);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'f-svg');
    plotno.append(svg);
    narz = narzedzia(plotno, svg);
    return narz;
  }

  async function grajScene(n) {
    const moj = ++token;
    if (klatka) { cancelAnimationFrame(klatka); klatka = 0; }
    stop();
    nakladka.classList.add('ukryta');
    nr = n; odswiezKropki(); ustawGraj(true);
    const s = przygotuj();
    const sc = f.sceny[n];
    pokazNapis('', '');
    await czekaj(250);
    // film zdjęty z ekranu (wyjście z kartkówki) — przestajemy grać
    const koniecGry = () => { if (moj === token && !kontener.isConnected) { token += 1; stop(); } return moj !== token; };
    for (const k of sc.kroki) {
      if (koniecGry()) return;
      const ruch = Promise.resolve().then(() => k.rob?.(s)).catch(() => {});
      if (k.mow) { pokazNapis(k.mow, ''); await Promise.all([graj(k.mow, GLOS_FILMU, TEMPO_FILMU), czekaj(k.min || 400)]); }
      else if (k.min) await czekaj(k.min);
      if (koniecGry()) return;
      for (const e of [].concat(k.en || [])) {
        const t = typeof e === 'string' ? e : e.t;
        if (typeof e === 'object') Promise.resolve().then(() => e.rob?.(s)).catch(() => {});
        pokazNapis(k.mow || '', t);
        await Promise.all([graj(t, GLOS_EN, 1), czekaj(500)]);
        if (koniecGry()) return;
        await czekaj(300);
      }
      if (k.czekajNaRuch) await Promise.race([ruch, czekaj(6000)]);
      if (koniecGry()) return;
      await czekaj(k.pauza ?? 500);
    }
    if (koniecGry()) return;
    if (n + 1 < f.sceny.length) { await czekaj(400); if (moj === token) grajScene(n + 1); return; }
    // koniec filmu: ostatnia scena zostaje na ekranie (ściąga), napis zachęca do ćwiczeń
    ustawGraj(false);
    pokazNapis('Koniec filmu. Możesz obejrzeć dowolną scenę jeszcze raz — kropki pod spodem.', '');
    kontener.classList.add('obejrzany');
    if (!obejrzany) { obejrzany = true; poKoncu?.(); }
  }

  function pauza() {
    token += 1; stop(); ustawGraj(false);
    nakladka.classList.remove('ukryta');
    nakladka.querySelector('.f-nakl-txt small').textContent = 'Pauza · dotknij, aby wznowić scenę';
  }

  btnGraj.onclick = () => { dzwiek('przycisk'); if (gra) pauza(); else grajScene(kontener.classList.contains('obejrzany') && nr === f.sceny.length - 1 ? 0 : nr); };
  nakladka.onclick = () => { dzwiek('przycisk'); grajScene(nr); };

  kontener.zatrzymaj = () => { token += 1; stop(); narz?.zamknij(); ro.disconnect(); ustawGraj(false); };
  // podgląd pierwszej klatki pod nakładką: pierwsza scena bez dźwięku, żeby ekran nie był pusty
  let klatka = requestAnimationFrame(() => { klatka = 0; skaluj(); const s = przygotuj(); f.poster?.(s); });
  return kontener;
}

export const maFilm = (id) => !!FILMY[id];
