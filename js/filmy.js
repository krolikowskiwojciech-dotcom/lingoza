// Scenariusze filmów z wyjaśnieniem (odtwarzacz: js/film.js). Plik bez DOM na górnym poziomie — czyta go też
// narzedzia/lingoza.mjs (nagrania lektorki i zdań angielskich).
//
// Film: { tytul, poster(s), sceny: [{ tytul, kroki: [krok…] }] }
// Krok: { rob(s) — animacja (może być async, s.czekaj), mow — polska lektorka, en — zdanie/zdania EN (Alice),
//         en może być { t, rob } (animacja w chwili czytania), min — najkrótszy czas kroku (ms), pauza, czekajNaRuch }.
// W `mow` unikamy angielskich słów (czyta je polska lektorka) — angielskie zawsze w `en`.

export const GLOS_FILMU = 'kinga';
export const GLOS_EN = 'alice';

const U = 'grafiki/slowa/szkola-a2-ubrania/';
const SZARY = 'var(--szary)';
const nag = (s, t) => s.tekst(t, { y: 24, r: 17, serif: true, wejscie: 'fade', kolor: SZARY });

// ---------------------------------------------------------------------------------------------------------
// 1. Ubrania — pisownia
// ---------------------------------------------------------------------------------------------------------
const CZTERY = [['trousers', 62, 'spodnie'], ['skirt', 154, 'spódnica'], ['trainers', 246, 'buty sportowe'], ['jacket', 338, 'kurtka']];

const scenaObrazka = (plik, pl) => (s) => { nag(s, pl); s.obraz(U + plik, { x: 200, y: 104, w: 104, delay: 150 }); };

const ubrania = {
  tytul: 'Ubrania: jak to się pisze',
  poster: (s) => CZTERY.forEach(([w, x]) => s.obraz(`${U}${w}.webp`, { x, y: 150, w: 76, wejscie: false })),
  sceny: [
    { tytul: 'Cztery trudne słowa', kroki: [
      { rob: (s) => { nag(s, 'Cztery trudne słowa'); CZTERY.forEach(([w, x], i) => s.obraz(`${U}${w}.webp`, { x, y: 140, w: 76, delay: 300 + i * 350 })); },
        mow: 'Na sprawdzianie trzeba było dopisać brakujące litery w nazwach ubrań. Zobaczmy cztery słowa, które sprawiły najwięcej kłopotu.' },
      { rob: (s) => CZTERY.forEach(([, x, pl], i) => s.tekst(pl, { x, y: 206, r: 13, kolor: SZARY, delay: i * 500 })),
        mow: 'Spodnie, spódnica, buty sportowe i kurtka. Po kolei.' },
    ] },
    { tytul: 'spodnie', kroki: [
      { rob: scenaObrazka('trousers.webp', 'spodnie'), mow: 'Spodnie to po angielsku:', en: 'trousers' },
      { rob: (s) => { s.l = s.litery('trousers', { y: 212, kratka: 36, wyroznij: [2, 3] }); }, mow: 'Osiem liter. W środku stoją obok siebie dwie samogłoski: o i u.', min: 2400 },
      { rob: (s) => { s.zaznacz(s.l[7], { klasa: 'rozowe' }); s.tekst('na końcu zawsze s', { y: 262, r: 14, kolor: SZARY, delay: 300 }); },
        mow: 'Na końcu jest s, bo spodnie mają dwie nogawki. Po angielsku to zawsze liczba mnoga.', en: 'trousers' },
    ] },
    { tytul: 'spódnica', kroki: [
      { rob: scenaObrazka('skirt.webp', 'spódnica'), mow: 'Spódnica to:', en: 'skirt' },
      { rob: (s) => { s.litery('skirt', { y: 212, kratka: 40, wyroznij: [2, 3] }); }, mow: 'Słyszysz coś jak skert, ale piszesz i oraz r. Pięć liter: s, k, i, r, t.', min: 2000 },
    ] },
    { tytul: 'buty sportowe', kroki: [
      { rob: scenaObrazka('trainers.webp', 'buty sportowe'), mow: 'Buty sportowe to:', en: 'trainers' },
      { rob: (s) => { s.l = s.litery('trainers', { y: 212, kratka: 36, wyroznij: [2, 3] }); }, mow: 'Po t i r stoją obok siebie a oraz i. Tak samo jak w słowie pociąg:', en: 'train', min: 2400 },
      { rob: (s) => { s.zaznacz(s.l[7], { klasa: 'rozowe' }); s.tekst('na końcu s — to para butów', { y: 262, r: 14, kolor: SZARY, delay: 300 }); },
        mow: 'Na końcu znowu s, bo butów zawsze jest para.', en: 'trainers' },
    ] },
    { tytul: 'kurtka', kroki: [
      { rob: scenaObrazka('jacket.webp', 'kurtka'), mow: 'Kurtka to:', en: 'jacket' },
      { rob: (s) => { s.litery('jacket', { y: 212, kratka: 38, wyroznij: [2, 3] }); }, mow: 'Uważaj na środek słowa. Dźwięk k zapisujesz tu dwiema literami: c i k.', min: 2200 },
      { rob: (s) => s.tekst('c + k', { y: 262, r: 16, kolor: SZARY }), mow: 'Sześć liter: j, a, c, k, e, t.', en: 'jacket' },
    ] },
    { tytul: 'Zawsze z s', kroki: [
      { rob: (s) => {
        nag(s, 'Zawsze z s na końcu');
        [['trousers', 80], ['shoes', 200], ['trainers', 320]].forEach(([w, x], i) => {
          s.obraz(`${U}${w}.webp`, { x, y: 94, w: 78, delay: i * 350 });
          s.tekst([w.slice(0, -1), { t: 's', klasa: 'f-wyr' }], { x, y: 160, r: 21, serif: true, delay: 200 + i * 350 });
        });
      }, mow: 'Spodnie, zwykłe buty i buty sportowe zawsze kończą się na s. Tak samo dżinsy. Zawsze jest ich jakby para.' },
      { rob: async (s) => { const z = s.zdanie(['These', 'trainers', 'are', 'new', '.'], { y: 230, r: 19 }); await s.czekaj(1600); s.zaznacz(z[0]); s.zaznacz(z[2], { delay: 250 }); },
        mow: 'Dlatego mówisz o nich jak o kilku rzeczach. Na przykład:', en: 'These trainers are new.' },
    ] },
  ],
};

// ---------------------------------------------------------------------------------------------------------
// 2. this, that, these, those
// ---------------------------------------------------------------------------------------------------------
const Y = 172; // wysokość rzeczy na „podłodze”
const baza = (s, d = 0) => {
  s.ty(50, 170, { delay: d });
  s.linia('M22 212 H380', { kolor: 'var(--linia)', grubosc: 2, delay: d, ms: 500 });
  s.tekst('blisko', { x: 140, y: 238, r: 14, klasa: 'f-chip blisko', delay: d + 150 });
  s.tekst('daleko', { x: 312, y: 238, r: 14, klasa: 'f-chip daleko', delay: d + 250 });
};
const krotka = (s, d = 0) => s.strzalka(78, Y, 100, Y, { delay: d, kolor: 'var(--zielony)' });
const dluga = (s, d = 0) => s.strzalka(78, Y, 268, Y, { delay: d, kolor: '#3D7FB0' });
// słowo-kafelek nad rzeczą i polskie znaczenie
const slowoNad = (s, t, x, pl, tlo) => { s.kafel(t, { x, y: 98, r: 22, tlo }); s.tekst(pl, { x, y: 66, r: 13, kolor: SZARY, delay: 300 }); };

const thisThat = {
  tytul: 'This, that, these, those',
  poster: (s) => { s.kafel('this', { x: 140, y: 110, r: 22, tlo: 'mietowy', wejscie: false }); s.kafel('those', { x: 312, y: 110, r: 22, tlo: 'niebieski', wejscie: false }); s.obraz(`${U}t-shirt.webp`, { x: 140, y: Y, w: 64, wejscie: false }); s.obraz(`${U}boots.webp`, { x: 312, y: Y, w: 64, wejscie: false }); },
  sceny: [
    { tytul: 'Blisko i daleko', kroki: [
      { rob: (s) => { nag(s, 'Blisko czy daleko?'); baza(s, 300); }, mow: 'To jesteś ty. To, co leży obok ciebie, jest blisko. To, co dalej, jest daleko.' },
      { rob: (s) => s.tekst('jedna rzecz czy kilka?', { y: 80, r: 16, klasa: 'f-chip' }),
        mow: 'Po angielsku wybierasz słowo zależnie od dwóch rzeczy: czy coś jest blisko, czy daleko. I czy to jedna rzecz, czy kilka.' },
    ] },
    { tytul: 'jedna blisko', kroki: [
      { rob: (s) => { baza(s); s.obraz(`${U}t-shirt.webp`, { x: 140, y: Y, w: 64, delay: 300 }); krotka(s, 700); }, mow: 'Jedna rzecz, blisko ciebie. Mówisz:', en: { t: 'this', rob: (s) => slowoNad(s, 'this', 140, 'ten, ta, to', 'mietowy') } },
      { mow: 'Po polsku to znaczy: ten, ta albo to.' },
      { en: { t: 'This is my T-shirt.', rob: (s) => s.zdanie(['This', 'is', 'my', 'T-shirt', '.'], { y: 30, r: 16 }) } },
    ] },
    { tytul: 'jedna daleko', kroki: [
      { rob: (s) => { baza(s); s.obraz(`${U}cap.webp`, { x: 312, y: Y, w: 64, delay: 300 }); dluga(s, 700); }, mow: 'Jedna rzecz, daleko od ciebie:', en: { t: 'that', rob: (s) => slowoNad(s, 'that', 312, 'tamten, tamta, tamto', 'niebieski') } },
      { mow: 'Po polsku: tamten, tamta albo tamto.' },
      { en: { t: "That is Tom's cap.", rob: (s) => s.zdanie(['That', 'is', "Tom's", 'cap', '.'], { y: 30, r: 16 }) } },
    ] },
    { tytul: 'kilka blisko', kroki: [
      { rob: (s) => { baza(s); s.obraz(`${U}trainers.webp`, { x: 124, y: Y - 4, w: 56, delay: 300 }); s.obraz(`${U}trainers.webp`, { x: 160, y: Y + 6, w: 56, delay: 550 }); krotka(s, 900); },
        mow: 'Kilka rzeczy, blisko ciebie:', en: { t: 'these', rob: (s) => slowoNad(s, 'these', 140, 'te', 'mietowy') } },
      { mow: 'Po polsku: te.' },
      { en: { t: 'These are my trainers.', rob: (s) => s.zdanie(['These', 'are', 'my', 'trainers', '.'], { y: 30, r: 16 }) } },
    ] },
    { tytul: 'kilka daleko', kroki: [
      { rob: (s) => { baza(s); s.obraz(`${U}boots.webp`, { x: 296, y: Y - 4, w: 56, delay: 300 }); s.obraz(`${U}boots.webp`, { x: 332, y: Y + 6, w: 56, delay: 550 }); dluga(s, 900); },
        mow: 'Kilka rzeczy, daleko od ciebie:', en: { t: 'those', rob: (s) => slowoNad(s, 'those', 312, 'tamte', 'niebieski') } },
      { mow: 'Po polsku: tamte.' },
      { en: { t: "Those boots are Mum's.", rob: (s) => s.zdanie(['Those', 'boots', 'are', "Mum's", '.'], { y: 30, r: 16 }) } },
    ] },
    { tytul: 'Tabelka', kroki: [
      { rob: (s) => {
        nag(s, 'Zapamiętaj');
        s.t = s.tabela([
          [{ t: '', klasa: 'pusta' }, { t: 'blisko', klasa: 'nagl blisko' }, { t: 'daleko', klasa: 'nagl daleko' }],
          [{ t: 'jedna', klasa: 'nagl' }, { t: 'this', klasa: 'en' }, { t: 'that', klasa: 'en' }],
          [{ t: 'kilka', klasa: 'nagl' }, { t: 'these', klasa: 'en' }, { t: 'those', klasa: 'en' }],
        ], { y: 128, r: 22, kolumny: '84px 118px 118px' });
      }, mow: 'Cała zasada mieści się w jednej tabelce.' },
      { en: [4, 5, 7, 8].map((i) => ({ t: { 4: 'this', 5: 'that', 7: 'these', 8: 'those' }[i], rob: (s) => s.zaznacz(s.t.komorki[i], { klasa: i % 3 === 1 ? 'blisko' : 'daleko' }) })) },
      { rob: (s) => {
        s.strzalka(118, 228, 146, 228, { kolor: 'var(--zielony)' }); s.tekst('krótka = blisko', { x: 132, y: 256, r: 13, kolor: SZARY, delay: 300 });
        s.strzalka(214, 228, 330, 228, { kolor: '#3D7FB0', delay: 900 }); s.tekst('długa = daleko', { x: 272, y: 256, r: 13, kolor: SZARY, delay: 1300 });
      }, mow: 'Na sprawdzianie krótka strzałka oznacza blisko, a długa strzałka oznacza daleko.' },
    ] },
    { tytul: 'Zadanie: daleko', kroki: [
      { rob: (s) => { nag(s, 'Zadanie ze sprawdzianu'); s.z = s.zdanie(['____', 'jeans', "aren't", 'blue', '.'], { y: 110, r: 21 }); s.strzalka(120, 162, 290, 162, { delay: 1100, kolor: '#3D7FB0' }); },
        mow: 'Spójrz na takie zadanie. Pod zdaniem jest długa strzałka, czyli daleko.' },
      { rob: (s) => { s.zaznacz(s.z[1]); s.zaznacz(s.z[2], { delay: 1800 }); }, mow: 'Dżinsy to zawsze kilka rzeczy. Czasownik też to podpowiada:', en: "aren't" },
      { mow: 'Daleko i kilka, więc wpisujesz:',
        en: { t: "Those jeans aren't blue.", rob: async (s) => { s.zmien(s.z[0], 'Those', { tlo: 'niebieski', klasa: 'f-wpisane' }); await s.czekaj(350); s.uloz(s.z); } } },
    ] },
    { tytul: 'Zadanie: blisko', kroki: [
      { rob: (s) => { nag(s, 'Jeszcze jedno'); s.z = s.zdanie(['____', 'T-shirt', 'is', "Dad's", '.'], { y: 110, r: 21 }); s.strzalka(186, 162, 214, 162, { delay: 1100, kolor: 'var(--zielony)' }); },
        mow: 'A tutaj krótka strzałka, czyli blisko. Koszulka jest jedna, a czasownik też jest dla jednej rzeczy.' },
      { mow: 'Więc wpisujesz:',
        en: { t: "This T-shirt is Dad's.", rob: async (s) => { s.zmien(s.z[0], 'This', { tlo: 'mietowy', klasa: 'f-wpisane' }); await s.czekaj(350); s.uloz(s.z); } } },
    ] },
  ],
};

// ---------------------------------------------------------------------------------------------------------
// 3. Pytania z am, is, are
// ---------------------------------------------------------------------------------------------------------
// zamiana zdania w pytanie: czasownik (indeks c) wskakuje na początek, podmiot małą literą, kropka → znak zapytania
async function wPytanie(s, z, c, { podmiot = 0 } = {}) {
  const czas = z[c]; const pierwszy = z[podmiot];
  s.zmien(czas, czas.textContent[0].toUpperCase() + czas.textContent.slice(1));
  if (pierwszy.textContent !== 'I') s.zmien(pierwszy, pierwszy.textContent[0].toLowerCase() + pierwszy.textContent.slice(1));
  s.zmien(z[z.length - 1], '?');
  await s.czekaj(380);
  const nowe = [czas, ...z.filter((k) => k !== czas)];
  await s.uloz(nowe, { skok: [czas], ms: 950 });
  return nowe;
}

const pytania = {
  tytul: 'Pytania z am, is, are',
  poster: (s) => { s.zdanie(['They', 'are', 'brothers', '.'], { y: 110, r: 24, wejscie: false }); s.zdanie(['Are', 'they', 'brothers', '?'], { y: 190, r: 24, wejscie: false }); },
  sceny: [
    { tytul: 'Zwykłe zdanie', kroki: [
      { rob: (s) => { nag(s, 'Zwykłe zdanie'); s.z = s.zdanie(['They', 'are', 'brothers', '.'], { y: 140, r: 26 }); }, mow: 'Najpierw zwykłe zdanie. Oni są braćmi:', en: 'They are brothers.' },
      { rob: (s) => { s.zaznacz(s.z[1]); s.tekst('są', { x: s.z[1]._x, y: 190, r: 16, kolor: SZARY, delay: 300 }); }, mow: 'To słowo znaczy: są. To czasownik być.' },
    ] },
    { tytul: 'Pytanie', kroki: [
      { rob: (s) => { nag(s, 'Pytanie'); s.z = s.zdanie(['They', 'are', 'brothers', '.'], { y: 140, r: 26, krok: 0 }); s.zaznacz(s.z[1], { delay: 500 }); },
        mow: 'Jak zrobić z tego pytanie? Czasownik wskakuje na sam początek.' },
      { rob: async (s) => { s.z = await wPytanie(s, s.z, 1); }, czekajNaRuch: true, min: 1400, en: 'Are they brothers?' },
      { rob: (s) => { s.zaznacz(s.z[0]); s.zaznacz(s.z[3], { klasa: 'rozowe', delay: 1300 }); }, mow: 'Na początku duża litera, a na końcu znak zapytania.' },
    ] },
    { tytul: 'Tak samo z is', kroki: [
      { rob: (s) => { nag(s, 'Tak samo z drugim czasownikiem'); s.z = s.zdanie(['He', 'is', "Tom's", 'cousin', '.'], { y: 100, r: 22 }); }, mow: 'Tak samo z innymi zdaniami. On jest kuzynem Toma:', en: "He is Tom's cousin." },
      { rob: async (s) => { await wPytanie(s, s.z, 1); }, czekajNaRuch: true, min: 1400, en: "Is he Tom's cousin?" },
      { rob: async (s) => { const z = s.zdanie(['My', 'T-shirt', 'is', 'cool', '.'], { y: 200, r: 21 }); await s.czekaj(2600); await wPytanie(s, z, 2); },
        mow: 'Nawet gdy na początku stoją dwa słowa, czasownik idzie przed nie.', czekajNaRuch: true, en: 'Is my T-shirt cool?' },
    ] },
    { tytul: 'Trzy możliwości', kroki: [
      { rob: (s) => {
        nag(s, 'Tylko trzy możliwości');
        s.t = s.tabela([
          [{ t: 'ja', klasa: 'nagl' }, { t: 'I', klasa: 'en' }, { t: 'Am I …?', klasa: 'en wyn' }],
          [{ t: 'on, ona, ono', klasa: 'nagl' }, { t: 'he, she, it', klasa: 'en' }, { t: 'Is he …?', klasa: 'en wyn' }],
          [{ t: 'ty, my, oni', klasa: 'nagl' }, { t: 'you, we, they', klasa: 'en' }, { t: 'Are you …?', klasa: 'en wyn' }],
        ], { y: 150, r: 17, kolumny: '82px 142px 122px', krok: 1300 });
      }, mow: 'Są tylko trzy możliwości. Ja, potem on, ona i ono, a na końcu ty, my i oni.' },
      { en: [['Am I your friend?', 2], ['Is she Spanish?', 5], ['Are we at school?', 8]].map(([t, i]) => ({ t, rob: (s) => s.zaznacz(s.t.komorki[i]) })) },
    ] },
    { tytul: 'Na sprawdzianie', kroki: [
      { rob: (s) => { nag(s, 'Na sprawdzianie'); s.z = s.zdanie(['______', '(they)', 'sisters', '?'], { y: 105, r: 21 }); s.zaznacz(s.z[1], { delay: 1800 }); },
        mow: 'Na sprawdzianie osoba stoi w nawiasie. W lukę wpisujesz dwa słowa.' },
      { mow: 'Najpierw czasownik, potem osoba:',
        en: { t: 'Are they sisters?', rob: async (s) => { s.zmien(s.z[0], 'Are they', { tlo: 'zolty', klasa: 'f-wpisane' }); s.zniknij(s.z[1]); await s.czekaj(350); s.uloz([s.z[0], s.z[2], s.z[3]]); } } },
      { rob: (s) => { s.w = s.zdanie(['What', '______', '(it)', '?'], { y: 205, r: 21 }); }, mow: 'A gdy na początku stoi słowo pytające, czasownik idzie zaraz po nim, a osoba za nim.' },
      { en: { t: 'What is it?', rob: async (s) => { s.zmien(s.w[1], 'is it', { tlo: 'zolty', klasa: 'f-wpisane' }); s.zniknij(s.w[2]); await s.czekaj(350); s.uloz([s.w[0], s.w[1], s.w[3]]); } } },
    ] },
  ],
};

// ---------------------------------------------------------------------------------------------------------
// 4. Krótkie odpowiedzi
// ---------------------------------------------------------------------------------------------------------
const SLOTY = [110, 200, 290];
const sloty = (s, y = 198, d = 0) => SLOTY.forEach((x, i) => s.prostokat(x - 44, y - 21, 88, 42, { przerywana: true, kolor: SZARY, grubosc: 2, delay: d + i * 220 }));
// kafelek wylatuje ze słowa w pytaniu i ląduje w okienku
async function doSlotu(s, zrodlo, t, nr, y = 198) {
  s.zaznacz(zrodlo);
  const k = s.kafel(t, { x: zrodlo._x, y: zrodlo._y, r: 19, wejscie: 'fade' });
  await s.przesun(k, SLOTY[nr], y, { ms: 850, luk: 30 });
  return k;
}

const odpowiedzi = {
  tytul: 'Krótkie odpowiedzi',
  poster: (s) => { s.zdanie(['Is', 'Adam', 'in', 'the', 'kitchen', '?'], { y: 100, r: 20, wejscie: false }); s.zdanie(['No', ',', 'he', "isn't", '.'], { y: 190, r: 24, wejscie: false }); },
  sceny: [
    { tytul: 'Pytanie', kroki: [
      { rob: (s) => { nag(s, 'Krótka odpowiedź'); s.zdanie(['Is', 'Adam', 'in', 'the', 'kitchen', '?'], { y: 90, r: 20 }); }, mow: 'Ktoś pyta: czy Adam jest w kuchni?', en: 'Is Adam in the kitchen?' },
      { rob: (s) => sloty(s, 198, 200), mow: 'Nie odpowiadasz całym zdaniem. Wystarczą trzy krótkie słowa.' },
    ] },
    { tytul: 'Trzy kroki', kroki: [
      { rob: (s) => { nag(s, 'Trzy kroki'); s.q = s.zdanie(['Is', 'Adam', 'in', 'the', 'kitchen', '?'], { y: 78, r: 19, krok: 0 }); sloty(s); },
        mow: 'Krok pierwszy: tak albo nie. Adama nie ma w kuchni, więc:',
        en: { t: 'No', rob: (s) => s.kafel('No,', { x: SLOTY[0], y: 198, r: 19, tlo: 'rozowy' }) } },
      { rob: async (s) => { await s.czekaj(1300); const k = await doSlotu(s, s.q[1], 'Adam', 1); s.zmien(k, 'he', { tlo: 'zolty' }); },
        mow: 'Krok drugi: imię zamieniasz na zaimek. Adam to on, czyli:', czekajNaRuch: true, en: 'he' },
      { rob: async (s) => { await s.czekaj(1200); s.k = await doSlotu(s, s.q[0], 'is', 2); },
        mow: 'Krok trzeci: czasownik z pytania.', czekajNaRuch: true },
      { rob: (s) => s.zmien(s.k, "isn't", { tlo: 'rozowy' }), mow: 'Gdy odpowiadasz nie, doklejasz do niego końcówkę, która też znaczy nie.', en: ["isn't", "No, he isn't."] },
    ] },
    { tytul: 'Odpowiedź na tak', kroki: [
      { rob: (s) => { nag(s, 'Odpowiedź na tak'); s.q = s.zdanie(['Is', 'this', 'cap', 'new', '?'], { y: 78, r: 20 }); s.obraz(`${U}cap.webp`, { x: 340, y: 150, w: 58, delay: 500 }); },
        mow: 'Teraz inne pytanie. Czy ta czapka jest nowa?', en: 'Is this cap new?' },
      { rob: async (s) => { s.zaznacz(s.q[1]); s.zaznacz(s.q[2], { delay: 200 }); await s.czekaj(2200); s.zdanie(['Yes', ',', 'it', 'is', '.'], { y: 168, r: 24 }); },
        mow: 'Ta czapka to jedna rzecz, więc mówisz o niej: ono. A przy tak nie skracasz czasownika.', en: 'Yes, it is.' },
      { rob: (s) => { const k = s.kafel("Yes, it's.", { x: 200, y: 240, r: 17 }); s.skresl(k, { delay: 600 }); }, mow: 'Skrótu nigdy nie stawiasz na końcu. Zawsze pełne słowo.' },
    ] },
    { tytul: 'Pułapka', kroki: [
      { rob: (s) => { nag(s, 'Uwaga, pułapka'); s.q = s.zdanie(['Are', 'you', 'and', 'your', 'sister', 'hungry', '?'], { y: 82, r: 15, odstep: 5 }); },
        mow: 'Uwaga, pułapka. Ktoś pyta o ciebie i o twoją siostrę.', en: 'Are you and your sister hungry?' },
      { rob: async (s) => { [1, 2, 3, 4].forEach((i) => s.zaznacz(s.q[i], { delay: i * 150 })); await s.czekaj(1500); s.tekst('ty + siostra = my', { y: 128, r: 14, kolor: SZARY }); s.kafel('we', { x: 200, y: 160, r: 22, tlo: 'zolty', delay: 500 }); },
        mow: 'Ty i siostra to razem my. Mówisz więc:', en: 'we' },
      { en: { t: "No, we aren't.", rob: (s) => s.zdanie(['No', ',', 'we', "aren't", '.'], { y: 230, r: 22 }) } },
    ] },
    { tytul: 'Ściąga', kroki: [
      { rob: (s) => {
        nag(s, 'Ściąga');
        s.t = s.tabela([
          [{ t: '', klasa: 'pusta' }, { t: 'tak', klasa: 'nagl' }, { t: 'nie', klasa: 'nagl' }],
          [{ t: 'ja', klasa: 'nagl' }, { t: 'Yes, I am.', klasa: 'en' }, { t: "No, I'm not.", klasa: 'en' }],
          [{ t: 'on, ona, ono', klasa: 'nagl' }, { t: 'Yes, he is.', klasa: 'en' }, { t: "No, he isn't.", klasa: 'en' }],
          [{ t: 'my, wy, oni', klasa: 'nagl' }, { t: 'Yes, they are.', klasa: 'en' }, { t: "No, they aren't.", klasa: 'en' }],
        ], { y: 150, r: 15, kolumny: '92px 122px 132px' });
      }, mow: 'Cała ściąga. Odpowiedź ma zawsze trzy części: tak albo nie, osobę i czasownik.' },
      { en: [['Yes, I am.', 4], ["No, he isn't.", 8], ['Yes, they are.', 10]].map(([t, i]) => ({ t, rob: (s) => s.zaznacz(s.t.komorki[i]) })) },
    ] },
  ],
};

// ---------------------------------------------------------------------------------------------------------
// 5. Pytania o ciebie: What, Where, Who, How old
// ---------------------------------------------------------------------------------------------------------
const KARTY = [['What', 'co? jaki?', 110, 92], ['Where', 'gdzie? skąd?', 290, 92], ['How old', 'ile lat?', 110, 196], ['Who', 'kto?', 290, 196]];
const karta = (s, [en, pl, x, y]) => { s.kafel(en, { x, y, r: 26 }); s.tekst(pl, { x, y: y + 40, r: 14, kolor: SZARY, delay: 250 }); };

const oSobie = {
  tytul: 'Pytania o ciebie',
  poster: (s) => KARTY.forEach(([en, , x, y]) => s.kafel(en, { x, y, r: 26, wejscie: false })),
  sceny: [
    { tytul: 'Słowa pytające', kroki: [
      { rob: (s) => nag(s, 'Słowa pytające'), mow: 'Pytanie zaczyna się od słówka, które mówi, o co pytasz. Poznaj cztery takie słówka.' },
      ...KARTY.flatMap((k) => [{ rob: (s) => karta(s, k), en: k[0], pauza: 200 }, { mow: { What: 'Co albo jaki.', Where: 'Gdzie albo skąd.', 'How old': 'Ile masz lat.', Who: 'Kto.' }[k[0]] }]),
    ] },
    { tytul: 'Imię', kroki: [
      { rob: (s) => { nag(s, 'Jak masz na imię?'); s.d1 = s.dymek(["What's your ", { t: 'name', id: 'n' }, '?'], { x: 150, y: 96 }); }, mow: 'Pytasz o imię:', en: "What's your name?" },
      { rob: (s) => { s.d2 = s.dymek(['My ', { t: 'name', id: 'n' }, "'s Ola."], { x: 250, y: 180, strona: 'prawa' }); }, mow: 'Odpowiadasz:', en: "My name's Ola." },
      { rob: (s) => { s.zaznacz(s.d1.czesci.n); s.zaznacz(s.d2.czesci.n, { delay: 400 }); }, mow: 'W pytaniu i w odpowiedzi jest to samo słowo: imię.' },
    ] },
    { tytul: 'Skąd jesteś', kroki: [
      { rob: (s) => { nag(s, 'Skąd jesteś?'); s.d1 = s.dymek([{ t: 'Where', id: 'w' }, ' are you from?'], { x: 150, y: 96 }); s.zaznacz(s.d1.czesci.w, { delay: 1500 }); }, mow: 'Skąd jesteś? Pytasz słowem gdzie:', en: 'Where are you from?' },
      { rob: (s) => s.dymek("I'm from Warsaw.", { x: 250, y: 180, strona: 'prawa' }), en: "I'm from Warsaw." },
    ] },
    { tytul: 'Ile masz lat', kroki: [
      { rob: (s) => { nag(s, 'Ile masz lat?'); s.d1 = s.dymek([{ t: 'How', id: 'how' }, ' ', { t: 'old', id: 'old' }, ' are you?'], { x: 150, y: 90 }); },
        mow: 'Pytanie o wiek ma dwa słowa: jak i stary. Dosłownie: jak stary jesteś?', en: 'How old are you?' },
      { rob: (s) => { s.d2 = s.dymek(["I'm eleven ", { t: 'years', id: 'years' }, ' ', { t: 'old', id: 'old' }, '.'], { x: 250, y: 176, strona: 'prawa' }); },
        mow: 'W odpowiedzi mówisz liczbę, a potem jeszcze dwa słowa: lata i stary.', en: "I'm eleven years old." },
      { rob: async (s) => { s.zaznacz(s.d1.czesci.old); s.zaznacz(s.d2.czesci.old, { delay: 300 }); await s.czekaj(2600); s.zaznacz(s.d2.czesci.years, { klasa: 'rozowe' }); },
        mow: 'Słowo stary jest i w pytaniu, i w odpowiedzi. A słowo lata dopisujesz tylko w odpowiedzi.', en: ['old', 'years old'] },
    ] },
    { tytul: 'Kto czy co', kroki: [
      { rob: (s) => { nag(s, 'Kto czy co?'); s.ty(52, 112, { podpis: false }); const d = s.dymek([{ t: 'Who', id: 'w' }, "'s your favourite actor?"], { x: 236, y: 96 }); s.zaznacz(d.czesci.w, { delay: 1600 }); },
        mow: 'Gdy pytasz o osobę, używasz słowa kto:', en: "Who's your favourite actor?" },
      { rob: (s) => {
        s.prostokat(30, 186, 44, 32, { grubosc: 2.6, r: 6 }); s.linia('M47 194 L47 210 L60 202 Z', { grubosc: 2.2, delay: 400 });
        const d = s.dymek([{ t: 'What', id: 'w' }, "'s your favourite film?"], { x: 236, y: 202 }); s.zaznacz(d.czesci.w, { delay: 2600 });
      }, mow: 'Gdy pytasz o rzecz, na przykład o film albo piosenkę, używasz słowa co:', en: "What's your favourite film?" },
    ] },
    { tytul: 'Ściąga', kroki: [
      { rob: (s) => {
        nag(s, 'Ściąga');
        s.tabela([
          [{ t: 'What', klasa: 'en' }, { t: 'co? jaki?', klasa: 'nagl' }, { t: "What's your name?", klasa: 'en maly' }],
          [{ t: 'Where', klasa: 'en' }, { t: 'gdzie? skąd?', klasa: 'nagl' }, { t: 'Where are you from?', klasa: 'en maly' }],
          [{ t: 'How old', klasa: 'en' }, { t: 'ile lat?', klasa: 'nagl' }, { t: 'How old are you?', klasa: 'en maly' }],
          [{ t: 'Who', klasa: 'en' }, { t: 'kto?', klasa: 'nagl' }, { t: "Who's your favourite actor?", klasa: 'en maly' }],
        ], { y: 152, r: 15, kolumny: '78px 96px 186px', krok: 500 });
      }, mow: 'Cała ściąga: cztery słowa pytające. Wróć do niej, gdy coś ci się pomyli.' },
    ] },
  ],
};

export const FILMY = { 'u2-ubrania': ubrania, 'u2-this-that': thisThat, 'u2-pytania': pytania, 'u2-odpowiedzi': odpowiedzi, 'u2-o-sobie': oSobie };

const enKroku = (k) => [].concat(k.en || []).map((e) => (typeof e === 'string' ? e : e.t));

// szacowany czas filmu w sekundach (do etykiety „ok. 2 min”)
export function czasFilmu(f) {
  let s = 0;
  for (const sc of f.sceny) {
    s += 0.65;
    for (const k of sc.kroki) {
      s += Math.max(k.mow ? k.mow.length / 14 : 0, (k.min || 0) / 1000);
      for (const e of enKroku(k)) s += 0.9 + e.split(/\s+/).length * 0.38;
      s += (k.pauza ?? 500) / 1000;
    }
  }
  return s;
}

// wszystkie nagrania filmów: [{ tekst, glos, rola }]
export function nagraniaFilmow() {
  const out = [];
  for (const f of Object.values(FILMY)) for (const sc of f.sceny) for (const k of sc.kroki) {
    if (k.mow) out.push({ tekst: k.mow, glos: GLOS_FILMU, rola: 'film-lektor' });
    for (const e of enKroku(k)) out.push({ tekst: e, glos: GLOS_EN, rola: 'film-en' });
  }
  return out;
}
