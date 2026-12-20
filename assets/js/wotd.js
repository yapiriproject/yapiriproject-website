/* Kokborok word of the day (homepage).
 *
 * Three words per day, taken from assets/data/wotd.json (built from the dictionary by
 * tools/build_wotd.py). The whole word list is shuffled once, and each day takes the
 * next three words of that shuffle, so a word is not shown again until every word in
 * the list has been shown. When the list is used up it is reshuffled for a new cycle.
 *
 * Nothing is stored and no server is involved: the words depend only on the date, so
 * every visitor sees the same three words on the same day. The date is the Indian
 * (IST) calendar date, so the words change at midnight in Tripura.
 */
(() => {
  'use strict';

  const PER_DAY = 3;
  const DATA_URL = 'assets/data/wotd.json';
  const IST_MS = 5.5 * 60 * 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;
  const FIRST_DAY = Date.UTC(2026, 11, 20) / DAY_MS;   // 20 Dec 2026 = day 0 of the first cycle

  // ---- the rotation (pure functions, no DOM) ------------------------------------------

  const mulberry32 = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // A seeded shuffle of 0..n-1: the same cycle number always gives the same order.
  const rawShuffle = (n, cycle) => {
    const a = Array.from({ length: n }, (_, i) => i);
    const rnd = mulberry32(Math.imul(cycle + 1, 2654435761) ^ 0x5bd1e995);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // The order for one cycle. When the list size is not a multiple of three, the last day of
  // a cycle borrows words from the start of the next one; the first words of the new cycle
  // are swapped if needed so that day never shows the same word twice.
  const cycleOrder = (n, cycle) => {
    const p = rawShuffle(n, cycle);
    const r = n % PER_DAY;
    if (cycle === 0 || r === 0 || n < PER_DAY * 4) return p;
    const tail = new Set(rawShuffle(n, cycle - 1).slice(n - r));
    const span = n - 2 * PER_DAY;
    for (let i = 0; i < PER_DAY - r; i++) {
      if (!tail.has(p[i])) continue;
      let j = PER_DAY + ((i * 7919 + cycle * 104729) % span);
      while (tail.has(p[j])) j = PER_DAY + ((j - PER_DAY + 1) % span);
      [p[i], p[j]] = [p[j], p[i]];
    }
    return p;
  };

  // Positions (indexes into the word list) for a given day number, counted from FIRST_DAY.
  const indexesForDay = (n, day) => {
    if (n <= 0) return [];
    if (n <= PER_DAY) return Array.from({ length: n }, (_, i) => i);
    const start = day * PER_DAY;
    const cycle = Math.floor(start / n);
    const pos = start - cycle * n;
    let here = cycleOrder(n, cycle);
    let next = null;
    const out = [];
    for (let q = pos; q < pos + PER_DAY; q++) {
      if (q < n) out.push(here[q]);
      else out.push((next = next || cycleOrder(n, cycle + 1))[q - n]);
    }
    return out;
  };

  const todayNumber = () => Math.max(0, Math.floor((Date.now() + IST_MS) / DAY_MS) - FIRST_DAY);

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { indexesForDay, cycleOrder, rawShuffle, PER_DAY };
  }
  if (typeof document === 'undefined') return;

  // ---- the card ------------------------------------------------------------------------

  const card = document.querySelector('[data-wotd-card]');
  const nextButton = document.querySelector('[data-wotd-next]');
  if (!card || !nextButton) return;

  const el = (name) => document.querySelector('[data-wotd-' + name + ']');
  const script = el('script'), roman = el('roman'), pos = el('pos'), meaning = el('meaning');
  const exampleBox = el('example-box'), example = el('example'), exampleEn = el('example-en');
  const link = el('link'), dots = el('dots');

  let words = [];
  let current = 0;

  // Keep the homepage entry count in step with the dictionary page.
  const showTotal = (total) => {
    if (!(total > 0)) return;
    document.querySelectorAll('[data-dict-count]').forEach((n) => { n.textContent = total.toLocaleString('en-IN'); });
  };

  const render = () => {
    const w = words[current];
    if (!w) return;
    script.textContent = w.y || '';
    script.hidden = !w.y;
    roman.textContent = w.r;
    if (w.n) {
      const sup = document.createElement('sup');
      sup.textContent = w.n;
      roman.appendChild(sup);
    }
    pos.textContent = w.p || '';
    meaning.textContent = w.m;
    exampleBox.hidden = !w.e;
    example.textContent = w.e || '';
    exampleEn.textContent = w.x || '';
    link.href = 'dictionary.html#e-' + w.i;
    link.setAttribute('aria-label', 'View ' + w.r + ' in the dictionary');
    [...dots.children].forEach((d, i) => d.classList.toggle('active', i === current));
    card.classList.remove('is-loading');
  };

  fetch(DATA_URL)
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      const pool = data.words || [];
      showTotal(data.total);
      words = indexesForDay(pool.length, todayNumber()).map((i) => pool[i]);
      if (!words.length) return;
      dots.innerHTML = '';
      words.forEach(() => dots.appendChild(document.createElement('span')));
      nextButton.hidden = words.length < 2;
      nextButton.addEventListener('click', () => {
        current = (current + 1) % words.length;
        render();
      });
      render();
    })
    .catch(() => {
      // Leave the built-in word in place and hide the controls that need the data.
      nextButton.hidden = true;
      dots.hidden = true;
      link.href = 'dictionary.html';
      card.classList.remove('is-loading');
    });
})();
