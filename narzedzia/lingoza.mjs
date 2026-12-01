#!/usr/bin/env node
// Narzędzie do treści Lingozy.
//   node narzedzia/lingoza.mjs sprawdz            — poprawność pakietów i artykułów (braki w słowniczkach)
//   node narzedzia/lingoza.mjs katalog            — przebudowa tresci/en/katalog.json
//   node narzedzia/lingoza.mjs nagraj             — ile znaków kosztują brakujące nagrania (nic nie wysyła)
//   node narzedzia/lingoza.mjs nagraj --tak       — generuje brakujące nagrania w ElevenLabs
//   node narzedzia/lingoza.mjs nagraj --tak --limit 5000   — z limitem znaków
//   node narzedzia/lingoza.mjs nagraj --tak --tylko <id-pakietu>,filmy   — tylko wskazane pakiety / filmy
// Klucz ElevenLabs: zmienna ELEVENLABS_API_KEY albo plik .env Wojtka na iCloud (nigdy nie wypisywany).

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { MODEL, GLOSY, nagraniaPozycji, nagraniaArtykulu, nazwaPliku } from '../js/glosy.js';
import { FILMY, nagraniaFilmow } from '../js/filmy.js';

const KORZEN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JEZYK = 'en';
const TRESCI = path.join(KORZEN, 'tresci', JEZYK);
const AUDIO = path.join(KORZEN, 'audio', JEZYK);
const ENV = path.join(os.homedir(), 'Library/Mobile Documents/com~apple~CloudDocs/Audio - do nauki /lekcje-audio/.env');

const czytaj = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const pliki = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(dir, f)) : []);

function wczytajWszystko() {
  const kategorie = czytaj(path.join(TRESCI, 'kategorie.json'));
  const pakiety = pliki(path.join(TRESCI, 'pakiety')).map((p) => ({ plik: path.relative(TRESCI, p), ...czytaj(p) }));
  const artykuly = pliki(path.join(TRESCI, 'artykuly')).map((p) => ({ plik: path.relative(TRESCI, p), ...czytaj(p) }));
  return { kategorie, pakiety, artykuly };
}

const TYPY = new Set(['slowo', 'zwrot', 'kolokacja', 'idiom', 'phrasal', 'zdanie', 'gramatyka']);
const TYPY_FRAZ = new Set(['idiom', 'phrasal', 'kolokacja', 'konstrukcja', 'zwrot']);
// kartkówki: ćwiczenia, które same sprawdzają odpowiedź (bez fiszek i mówienia), profile dzieci/dorosłych z rodziny
const CW_KARTKOWKI = new Set(['plen', 'wpisz', 'enpl', 'enpl-wpisz', 'sluchaj', 'sluchaj-wpisz', 'obrazek', 'obrazek-wpisz', 'dyktando', 'uloz', 'luka', 'gram-wybor', 'gram-wpisz']);
const PROFILE = new Set(['wojtek', 'magda', 'aniela', 'julian']);

function sprawdzKartkowke(pk, bledy, uwagi) {
  for (const p of pk.profile || []) if (!PROFILE.has(p)) bledy.push(`${pk.id}: nieznany profil ${p}`);
  if (!(pk.profile || []).length) bledy.push(`${pk.id}: kartkówka bez pola profile (dla kogo?)`);
  if (pk.termin && !/^\d{4}-\d{2}-\d{2}$/.test(pk.termin)) bledy.push(`${pk.id}: termin w formacie RRRR-MM-DD`);
  if (!(pk.bloki || []).length) { bledy.push(`${pk.id}: kartkówka bez bloków`); return; }
  const poz = new Map((pk.pozycje || []).map((p) => [p.id, p]));
  const uzyte = new Set(); const bid = new Set();
  for (const b of pk.bloki) {
    const gdzie = `${pk.id}/blok ${b.id}`;
    if (!b.id || bid.has(b.id)) bledy.push(`${gdzie}: brak albo powtórzony id bloku`);
    bid.add(b.id);
    if (!b.tytul) bledy.push(`${gdzie}: brak tytułu`);
    const cw = b.cwiczenia || ['plen', 'wpisz'];
    for (const c of cw) if (!CW_KARTKOWKI.has(c)) bledy.push(`${gdzie}: nieznane ćwiczenie ${c}`);
    if (!(b.pozycje || []).length) bledy.push(`${gdzie}: blok bez pozycji`);
    if (b.ile && b.ile > b.pozycje.length) bledy.push(`${gdzie}: ile=${b.ile}, a pozycji jest ${b.pozycje.length}`);
    if (b.film && !FILMY[b.film]) bledy.push(`${gdzie}: nie ma filmu ${b.film} w js/filmy.js`);
    for (const id of b.zawsze || []) if (!(b.pozycje || []).includes(id)) bledy.push(`${gdzie}: „zawsze” zawiera ${id}, którego nie ma w pozycjach bloku`);
    for (const id of b.pozycje || []) {
      const p = poz.get(id);
      if (!p) { bledy.push(`${gdzie}: nie ma pozycji ${id}`); continue; }
      uzyte.add(id);
      const gram = p.typ === 'gramatyka';
      const pasujace = cw.filter((c) => c.startsWith('gram-') === gram);
      if (!pasujace.length) bledy.push(`${gdzie}: pozycja ${id} (${p.typ}) nie ma pasującego ćwiczenia w ${cw.join(', ')}`);
      if (pasujace.includes('obrazek') && !p.obraz) bledy.push(`${gdzie}: ${id} — ćwiczenie „obrazek” wymaga pola obraz`);
      if (pasujace.includes('obrazek-wpisz') && !p.ilustracja && !p.obraz) bledy.push(`${gdzie}: ${id} — „obrazek-wpisz” wymaga pola ilustracja albo obraz`);
      if (p.ilustracja && !fs.existsSync(path.join(KORZEN, p.ilustracja))) bledy.push(`${gdzie}: ${id} — brak pliku ${p.ilustracja}`);
      if (pasujace.includes('luka') && !(p.przyklady || []).some((x) => x.luka || x.en.toLowerCase().includes(p.en.toLowerCase()))) uwagi.push(`${gdzie}: ${id} — „luka” bez przykładu z hasłem (zamieni się na „wpisz”)`);
      if (gram && !p.wyjasnienie) bledy.push(`${gdzie}: ${id} — zdanie gramatyczne w kartkówce musi mieć wyjasnienie (pokazywane po błędzie)`);
    }
  }
  for (const id of poz.keys()) if (!uzyte.has(id)) uwagi.push(`${pk.id}: pozycja ${id} nie jest w żadnym bloku`);
}

function tokeny(tekst) { return tekst.match(/\p{L}+(?:['’]\p{L}+)*/gu) || []; }

function znajdzSlowo(slowa, token) {
  const t = token.toLowerCase().replace(/[’]/g, "'");
  if (slowa[t]) return t;
  const proby = [t.replace(/'s$/, ''), t.replace(/s$/, ''), t.replace(/es$/, ''), t.replace(/ed$/, ''), t.replace(/d$/, ''), t.replace(/ing$/, ''), t.replace(/ing$/, 'e'), t.replace(/ies$/, 'y'), t.replace(/ied$/, 'y')];
  return proby.find((p) => slowa[p]) || null;
}

function sprawdz({ kategorie, pakiety, artykuly }) {
  const bledy = []; const uwagi = [];
  const dzialy = new Map(kategorie.flatMap((k) => k.dzialy.map((d) => [`${k.id}/${d.id}`, d])));
  const ids = new Set();
  for (const pk of pakiety) {
    if (ids.has(pk.id)) bledy.push(`powtórzony id pakietu ${pk.id}`);
    ids.add(pk.id);
    if (pk.rodzaj !== 'gramatyka' && !dzialy.has(`${pk.kategoria}/${pk.dzial}`)) bledy.push(`${pk.id}: nieznany dział ${pk.kategoria}/${pk.dzial}`);
    if (pk.rodzaj === 'kartkowka') sprawdzKartkowke(pk, bledy, uwagi);
    for (const k of ['id', 'tytul', 'emoji', 'kolor', 'pozycje']) if (!pk[k]) bledy.push(`${pk.id}: brak pola ${k}`);
    const pid = new Set(); const en = new Set();
    for (const p of pk.pozycje || []) {
      const gdzie = `${pk.id}/${p.id}`;
      if (pid.has(p.id)) bledy.push(`${gdzie}: powtórzony id`);
      pid.add(p.id);
      if (!TYPY.has(p.typ)) bledy.push(`${gdzie}: nieznany typ ${p.typ}`);
      if (!p.en || !p.pl) bledy.push(`${gdzie}: brak en/pl`);
      if (en.has(p.en?.toLowerCase())) uwagi.push(`${gdzie}: powtórzone „${p.en}”`);
      en.add(p.en?.toLowerCase());
      if (p.ilustracja && !fs.existsSync(path.join(KORZEN, p.ilustracja))) bledy.push(`${gdzie}: brak pliku ilustracji ${p.ilustracja}`);
      if (p.typ === 'gramatyka') {
        if (!/_{2,}/.test(p.en)) bledy.push(`${gdzie}: zdanie gramatyczne bez ___`);
        if (!p.opcje?.includes(p.odp)) bledy.push(`${gdzie}: odp nie ma w opcjach`);
      } else if (!(p.przyklady || []).length) uwagi.push(`${gdzie}: brak przykładu`);
      for (const x of p.przyklady || []) if (x.luka && !x.en.includes(x.luka)) bledy.push(`${gdzie}: luka „${x.luka}” nie występuje w przykładzie`);
    }
  }
  for (const a of artykuly) {
    if (!dzialy.has(`${a.kategoria}/${a.dzial}`)) bledy.push(`${a.id}: nieznany dział ${a.kategoria}/${a.dzial}`);
    if (a.akapity_pl && a.akapity_pl.length !== a.akapity.length) bledy.push(`${a.id}: liczba akapitów PL ≠ EN`);
    const tekst = a.akapity.join(' ');
    for (const f of a.frazy || []) {
      if (!TYPY_FRAZ.has(f.typ)) bledy.push(`${a.id}: fraza „${f.en}” ma nieznany typ ${f.typ}`);
      const formy = [f.en, ...(f.formy || [])];
      if (!formy.some((x) => tekst.toLowerCase().includes(x.toLowerCase()))) bledy.push(`${a.id}: fraza „${f.en}” nie występuje w tekście`);
    }
    for (const [n, q] of (a.pytania || []).entries()) {
      const gdzie = `${a.id}: pytanie ${n + 1}`;
      if (!['wybor', 'prawda'].includes(q.typ)) bledy.push(`${gdzie}: nieznany typ ${q.typ}`);
      if (!q.pytanie) bledy.push(`${gdzie}: brak treści pytania`);
      if (q.typ === 'wybor' && !(q.opcje || []).includes(q.odp)) bledy.push(`${gdzie}: odp nie ma w opcjach`);
      if (q.typ === 'prawda' && typeof q.odp !== 'boolean') bledy.push(`${gdzie}: odp musi być true/false`);
    }
    if (!(a.pytania || []).length) uwagi.push(`${a.id}: brak pytań sprawdzających`);
    const brak = new Set();
    for (const t of tokeny(tekst)) if (!znajdzSlowo(a.slowa || {}, t)) brak.add(t.toLowerCase());
    if (brak.size) uwagi.push(`${a.id}: słowa bez tłumaczenia (${brak.size}): ${[...brak].join(', ')}`);
  }
  return { bledy, uwagi };
}

function katalog(dane) {
  const dzialy = new Map(dane.kategorie.flatMap((c) => c.dzialy.map((d) => [`${c.id}/${d.id}`, d])));
  const ikona = (x) => x.ikona || dzialy.get(`${x.kategoria}/${x.dzial}`)?.ikona || null;
  const k = {
    jezyk: JEZYK,
    kategorie: dane.kategorie,
    pakiety: dane.pakiety.map((p) => ({
      id: p.id, plik: p.plik, rodzaj: p.rodzaj || 'slowka', kategoria: p.kategoria || 'gramatyka', dzial: p.dzial || null,
      tytul: p.tytul, opis: p.opis, emoji: p.emoji, kolor: p.kolor, poziom: p.poziom, dla: p.dla || ['dorosli', 'dzieci'],
      start: !!p.start, liczba: p.pozycje.length, ikona: ikona(p), ...(p.ikona ? { wlasnaIkona: p.ikona } : {}),
      ...(p.kurs ? { kurs: p.kurs } : {}), ...(p.profile ? { profile: p.profile } : {}), ...(p.przypiety ? { przypiety: true } : {}),
      ...(p.rodzaj === 'kartkowka' ? {
        profile: p.profile, termin: p.termin || null, dodano: p.dodano || null, bloki: p.bloki.length, ...(p.nazwa ? { nazwa: p.nazwa } : {}),
        zadan: p.bloki.reduce((n, b) => n + Math.max(b.ile || b.pozycje.length, (b.zawsze || []).length), 0),
      } : {}),
    })),
    artykuly: dane.artykuly.map((a) => ({
      id: a.id, plik: a.plik, kategoria: a.kategoria, dzial: a.dzial, tytul: a.tytul, tytul_pl: a.tytul_pl, emoji: a.emoji,
      kolor: a.kolor, poziom: a.poziom, dla: a.dla || ['dorosli', 'dzieci'], slow: tokeny(a.akapity.join(' ')).length,
      obraz: fs.existsSync(path.join(KORZEN, 'grafiki', 'artykuly', `${a.id}.webp`)) ? `grafiki/artykuly/${a.id}.webp` : null,
      ...(a.kurs ? { kurs: a.kurs, profile: a.profile || null, pytan: (a.pytania || []).length } : {}),
    })),
  };
  fs.writeFileSync(path.join(TRESCI, 'katalog.json'), JSON.stringify(k, null, 1) + '\n');
  return k;
}

async function potrzebneNagrania(dane) {
  const lista = [];
  for (const pk of dane.pakiety) for (const p of pk.pozycje) lista.push(...nagraniaPozycji(JEZYK, pk.id, p).map((n) => ({ ...n, zrodlo: pk.id })));
  for (const a of dane.artykuly) lista.push(...nagraniaArtykulu(a));
  for (const pk of dane.pakiety) for (const x of pk.lekcja?.przyklady || []) lista.push({ tekst: x.en, glos: 'alice', rola: 'gram-przyklad' });
  for (const pk of dane.pakiety) for (const k of pk.lekcja?.kroki || []) for (const x of k.przyklady || []) lista.push({ tekst: x.en, glos: 'alice', rola: 'gram-krok' });
  // lekcje gramatyki przy blokach kartkówek
  for (const pk of dane.pakiety) for (const b of pk.bloki || []) {
    for (const x of b.lekcja?.przyklady || []) lista.push({ tekst: x.en, glos: 'alice', rola: 'gram-przyklad' });
    for (const k of b.lekcja?.kroki || []) for (const x of k.przyklady || []) lista.push({ tekst: x.en, glos: 'alice', rola: 'gram-krok' });
  }
  // filmy z wyjaśnieniem (js/filmy.js): polska lektorka i zdania angielskie
  lista.push(...nagraniaFilmow().map((n) => ({ ...n, zrodlo: 'filmy' })));
  const unik = new Map();
  for (const n of lista) {
    const plik = await nazwaPliku(JEZYK, n.glos, n.tekst);
    if (!unik.has(plik)) unik.set(plik, { ...n, plik, zrodla: new Set() });
    if (n.zrodlo) unik.get(plik).zrodla.add(n.zrodlo);
  }
  return [...unik.values()];
}

function kluczEL() {
  if (process.env.ELEVENLABS_API_KEY) return process.env.ELEVENLABS_API_KEY;
  if (fs.existsSync(ENV)) {
    const m = fs.readFileSync(ENV, 'utf8').match(/^ELEVENLABS_API_KEY=(.+)$/m);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('Brak klucza ElevenLabs (ELEVENLABS_API_KEY albo .env na iCloud)');
}

async function tts(klucz, glos, tekst) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${GLOSY[JEZYK][glos].id}?output_format=mp3_44100_64`;
  const body = { text: tekst, model_id: MODEL, language_code: GLOSY[JEZYK][glos].jezyk || JEZYK };
  for (let proba = 0; proba < 4; proba++) {
    const r = await fetch(url, { method: 'POST', headers: { 'xi-api-key': klucz, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body) });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    const txt = await r.text();
    if (r.status === 400 && /language/i.test(txt) && body.language_code) { delete body.language_code; continue; }
    if (r.status === 429 || r.status >= 500) { await new Promise((s) => setTimeout(s, 2000 * (proba + 1))); continue; }
    throw new Error(`ElevenLabs ${r.status}: ${txt.slice(0, 200)}`);
  }
  throw new Error('ElevenLabs: zbyt wiele nieudanych prób');
}

function zapiszIndeks() {
  const lista = fs.readdirSync(AUDIO).filter((f) => /^[0-9a-f]{16}\.mp3$/.test(f)).sort();
  fs.writeFileSync(path.join(AUDIO, 'indeks.json'), JSON.stringify(lista) + '\n');
  return lista.length;
}

// tylko: lista id pakietów (i/lub „filmy”) — nagrywa wyłącznie ich brakujące nagrania
async function nagraj(dane, { tak, limit, tylko }) {
  fs.mkdirSync(AUDIO, { recursive: true });
  const wszystkie = await potrzebneNagrania(dane);
  const brak = wszystkie.filter((n) => !fs.existsSync(path.join(AUDIO, n.plik)) && (!tylko || [...n.zrodla].some((z) => tylko.includes(z))));
  const znaki = brak.reduce((s, n) => s + n.tekst.length, 0);
  console.log(`Nagrań potrzebnych: ${wszystkie.length}, brakuje: ${brak.length}, znaków do wygenerowania: ${znaki}`);
  if (!tak) { console.log('Nic nie wysłano. Dodaj --tak, żeby wygenerować.'); return; }
  const klucz = kluczEL();
  let wydane = 0; let zrobione = 0; let i = 0;
  const kolejka = brak.filter((n) => { if (limit && wydane + n.tekst.length > limit) return false; wydane += n.tekst.length; return true; });
  const pracownik = async () => {
    while (i < kolejka.length) {
      const n = kolejka[i++];
      const dane2 = await tts(klucz, n.glos, n.tekst);
      fs.writeFileSync(path.join(AUDIO, n.plik), dane2);
      zrobione += 1;
      if (zrobione % 20 === 0) { console.log(`  ${zrobione}/${kolejka.length}`); zapiszIndeks(); }
    }
  };
  try { await Promise.all([pracownik(), pracownik(), pracownik()]); } finally { console.log(`Wygenerowano ${zrobione} nagrań, indeks: ${zapiszIndeks()} plików.`); }
}

const [, , cmd, ...arg] = process.argv;
const dane = wczytajWszystko();
if (cmd === 'sprawdz' || cmd === 'katalog' || cmd === 'wszystko') {
  const { bledy, uwagi } = sprawdz(dane);
  uwagi.forEach((u) => console.log('uwaga: ' + u));
  bledy.forEach((b) => console.log('BŁĄD: ' + b));
  if (bledy.length) process.exit(1);
  if (cmd !== 'sprawdz') {
    const k = katalog(dane);
    console.log(`katalog.json: ${k.pakiety.length} pakietów (${k.pakiety.reduce((s, p) => s + p.liczba, 0)} pozycji), ${k.artykuly.length} artykułów`);
  } else console.log('OK');
} else if (cmd === 'nagraj') {
  const li = arg.indexOf('--limit');
  const ti = arg.indexOf('--tylko');
  await nagraj(dane, { tak: arg.includes('--tak'), limit: li >= 0 ? Number(arg[li + 1]) : 0, tylko: ti >= 0 ? arg[ti + 1].split(',') : null });
} else {
  console.log('Użycie: node narzedzia/lingoza.mjs sprawdz | katalog | nagraj [--tak] [--limit N]');
}
