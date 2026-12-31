(() => {
  const data = window.PHRASEBOOK;
  const catBox = document.querySelector('[data-phrase-categories]');
  const listBox = document.querySelector('[data-phrase-list]');
  if (!data || !catBox || !listBox) return;

  const searchInput = document.querySelector('[data-phrase-search]');
  const countLabel = document.querySelector('[data-phrase-count]');
  const emptyBox = document.querySelector('[data-phrase-empty]');
  const totalLabel = document.querySelector('[data-phrase-total]');

  const PAGE_SIZE = 100;
  const categories = data.categories || [];
  const phrases = (data.phrases || []).filter((p) => p && p.english && p.roman);
  const byId = Object.fromEntries(categories.map((c) => [c.id, c]));
  let active = 'all';
  let page = 1;

  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const countFor = (id) => phrases.filter((p) => p.category === id).length;
  const fmt = (n) => n.toLocaleString('en-IN');

  // Keep the table header just under the site header when that header is sticky.
  const siteHeader = document.querySelector('.site-header');
  const setStickyOffset = () => {
    let top = 0;
    if (siteHeader) {
      const pos = getComputedStyle(siteHeader).position;
      if (pos === 'sticky' || pos === 'fixed') top = Math.round(siteHeader.getBoundingClientRect().height);
    }
    document.documentElement.style.setProperty('--pb-sticky-top', top + 'px');
  };
  setStickyOffset();
  window.addEventListener('resize', setStickyOffset);

  const pager = make('nav', 'pb-pager');
  pager.setAttribute('aria-label', 'Phrasebook pages');
  pager.hidden = true;
  listBox.classList.add('pb-wrap');
  listBox.insertAdjacentElement('afterend', pager);

  if (totalLabel) {
    totalLabel.textContent = phrases.length === 1 ? '1 verified phrase' : fmt(phrases.length) + ' verified phrases';
  }

  const renderCategories = () => {
    catBox.textContent = '';
    const entries = [{ id: 'all', name: 'All phrases', blurb: 'Every category' }, ...categories];
    entries.forEach((c, i) => {
      const n = c.id === 'all' ? phrases.length : countFor(c.id);
      const btn = make('button', 'cat-tile' + (c.id === active ? ' active' : ''));
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(c.id === active));
      btn.appendChild(make('span', 'cat-tile-no', c.id === 'all' ? '★' : String(i).padStart(2, '0')));
      const body = make('span', 'cat-tile-body');
      body.appendChild(make('strong', '', c.name));
      body.appendChild(make('small', '', c.blurb || ''));
      btn.appendChild(body);
      btn.appendChild(make('span', 'cat-tile-count', n ? String(n) : 'Soon'));
      btn.addEventListener('click', () => { active = c.id; page = 1; renderCategories(); renderList(); });
      catBox.appendChild(btn);
    });
  };

  const buildTable = (slice, offset, allShown) => {
    const table = make('table', 'pb-table');
    table.appendChild(make('caption', 'pb-sr', 'Kokborok phrases with English meaning, Roman Kokborok and Yapiri script'));

    const cols = make('colgroup');
    ['pb-c-no', 'pb-c-en', 'pb-c-rm', 'pb-c-ys'].forEach((c) => cols.appendChild(make('col', c)));
    table.appendChild(cols);

    const head = make('thead');
    const hr = make('tr');
    [['#', 'pb-no'], ['English', 'pb-en'], ['Roman Kokborok', 'pb-rm'], ['Yapiri script', 'pb-ys']].forEach(([label, cls]) => {
      const th = make('th', cls, label);
      th.scope = 'col';
      hr.appendChild(th);
    });
    head.appendChild(hr);
    table.appendChild(head);

    const perCat = {};
    allShown.forEach((p) => { perCat[p.category] = (perCat[p.category] || 0) + 1; });

    const body = make('tbody');
    let lastCat = null;
    slice.forEach((p, i) => {
      if (active === 'all' && p.category !== lastCat) {
        const cat = byId[p.category];
        const g = make('tr', 'pb-group');
        const td = make('td');
        td.colSpan = 4;
        td.appendChild(document.createTextNode(cat ? cat.name : 'Phrases'));
        td.appendChild(make('span', 'pb-group-count', fmt(perCat[p.category] || 0) + ' phrases'));
        g.appendChild(td);
        body.appendChild(g);
        lastCat = p.category;
      }
      const tr = make('tr', 'pb-row');
      tr.appendChild(make('td', 'pb-no', String(offset + i + 1)));
      tr.appendChild(make('td', 'pb-en', p.english));

      const rm = make('td', 'pb-rm');
      rm.dataset.label = 'Roman Kokborok';
      const rmText = make('span', '', p.roman);
      rmText.lang = 'trp';
      if (p.alt) {
        const row = make('div', 'pb-pair');
        if (p.mainLabel) row.appendChild(make('span', 'pb-tag', p.mainLabel));
        row.appendChild(rmText);
        rm.appendChild(row);
      } else {
        rm.appendChild(rmText);
      }
      if (p.audio) {
        const play = make('button', 'play-btn', '▶');
        play.type = 'button';
        play.setAttribute('data-audio', p.audio);
        play.setAttribute('aria-label', 'Play pronunciation: ' + p.roman);
        rm.appendChild(play);
      }
      if (p.alt) {
        const row = make('div', 'pb-pair pb-alt');
        row.appendChild(make('span', 'pb-tag', p.altLabel));
        const alt = make('span', '', p.alt);
        alt.lang = 'trp';
        row.appendChild(alt);
        rm.appendChild(row);
        if (/^younger /.test(p.altLabel)) rm.appendChild(make('div', 'pb-note', 'Kokborok has no general word for ' + p.altLabel.replace('younger ', '') + '.'));
      }
      if (p.note) rm.appendChild(make('div', 'pb-note', p.note));
      tr.appendChild(rm);

      const ys = make('td', 'pb-ys');
      ys.dataset.label = 'Yapiri script';
      if (p.alt) {
        const r1 = make('div', 'pb-pair');
        if (p.mainLabel) r1.appendChild(make('span', 'pb-tag', p.mainLabel));
        r1.appendChild(make('div', 'sentence-script', p.yapiri));
        ys.appendChild(r1);
        const r2 = make('div', 'pb-pair pb-alt');
        r2.appendChild(make('span', 'pb-tag', p.altLabel));
        r2.appendChild(make('div', 'sentence-script', p.altYapiri));
        ys.appendChild(r2);
      } else if (p.yapiri) {
        ys.appendChild(make('div', 'sentence-script', p.yapiri));
      }
      tr.appendChild(ys);
      body.appendChild(tr);
    });
    table.appendChild(body);
    return table;
  };

  const pageList = (cur, last) => {
    const set = new Set([1, last, cur - 1, cur, cur + 1]);
    const nums = [...set].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
    const out = [];
    nums.forEach((n, i) => {
      if (i && n - nums[i - 1] > 1) out.push('…');
      out.push(n);
    });
    return out;
  };

  const renderPager = (pages) => {
    pager.textContent = '';
    if (pages <= 1) { pager.hidden = true; return; }
    pager.hidden = false;
    const go = (n) => {
      page = n;
      renderList();
      listBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const btn = (label, n, opts = {}) => {
      const b = make('button', 'pb-page', label);
      b.type = 'button';
      if (opts.label) b.setAttribute('aria-label', opts.label);
      if (opts.current) b.setAttribute('aria-current', 'page');
      if (opts.disabled) b.disabled = true;
      else if (!opts.current) b.addEventListener('click', () => go(n));
      return b;
    };
    pager.appendChild(btn('‹ Prev', page - 1, { disabled: page === 1, label: 'Previous page' }));
    pageList(page, pages).forEach((n) => {
      if (n === '…') pager.appendChild(make('span', 'pb-gap', '…'));
      else pager.appendChild(btn(String(n), n, { current: n === page, label: 'Page ' + n }));
    });
    pager.appendChild(btn('Next ›', page + 1, { disabled: page === pages, label: 'Next page' }));
  };

  const renderList = () => {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const shown = phrases.filter((p) => {
      if (active !== 'all' && p.category !== active) return false;
      if (!query) return true;
      return [p.english, p.roman, p.yapiri || '', p.alt || '', p.note || ''].join(' ').toLowerCase().includes(query);
    });

    const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
    if (page > pages) page = pages;
    const start = (page - 1) * PAGE_SIZE;
    const slice = shown.slice(start, start + PAGE_SIZE);

    listBox.textContent = '';
    listBox.hidden = !shown.length;
    if (shown.length) listBox.appendChild(buildTable(slice, start, shown));
    renderPager(pages);

    if (countLabel) {
      if (shown.length <= PAGE_SIZE) {
        countLabel.textContent = shown.length === 1 ? '1 phrase' : fmt(shown.length) + ' phrases';
      } else {
        countLabel.textContent = 'Showing ' + fmt(start + 1) + '–' + fmt(start + slice.length) + ' of ' + fmt(shown.length) + ' phrases';
      }
    }
    if (emptyBox) {
      const title = emptyBox.querySelector('[data-empty-title]');
      const text = emptyBox.querySelector('[data-empty-text]');
      if (shown.length) {
        emptyBox.style.display = 'none';
      } else {
        emptyBox.style.display = 'block';
        if (query) {
          title.textContent = 'No phrase matches your search.';
          text.textContent = 'Try an English word, or choose another category.';
        } else if (active === 'all') {
          title.textContent = 'The first phrases are on their way.';
          text.textContent = 'Phrases are added only after a native speaker has checked them. Greetings, food and travel come first.';
        } else {
          title.textContent = 'This category is still empty.';
          text.textContent = 'Phrases appear here once they have been checked by a native speaker.';
        }
      }
    }
  };

  if (searchInput) searchInput.addEventListener('input', () => { page = 1; renderList(); });
  renderCategories();
  renderList();
})();
