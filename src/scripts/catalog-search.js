(() => {
  const catalog = document.querySelector('[data-catalog]');
  if (!catalog) return;
  const controls = catalog.querySelector('[data-catalog-controls]');
  const search = catalog.querySelector('[data-search]');
  const stock = catalog.querySelector('[data-stock-filter]');
  const origin = catalog.querySelector('[data-origin-filter]');
  const count = catalog.querySelector('[data-result-count]');
  const list = catalog.querySelector('.catalog-list');
  const items = [];
  const pageSize = 50;
  let page = 0;
  let matches = [];
  let timeout;
  const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-AR').replace(/\s+/g, ' ').trim();
  let visible = [];
  let words = [];
  let complete = false;
  function include(item) {
    const match = words.every(word => item.dataset.searchText.includes(word))
      && (!stock.checked || item.dataset.stock === 'listed')
      && (origin.value === 'all' || item.dataset.origin === origin.value);
    if (match) matches.push(item);
    item.hidden = !match || matches.length > pageSize;
    if (!item.hidden) visible.push(item);
  }
  function filter() {
    words = normalize(search.value).split(' ').filter(Boolean);
    matches = [];
    visible = [];
    page = 0;
    items.forEach(include);
    if (complete) showPage();
  }
  // Process only new rows while the HTML is streaming.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const item of record.addedNodes) {
        if (item.nodeName !== 'LI') continue;
        items.push(item);
        include(item);
      }
    }
  });
  observer.observe(list, { childList: true });
  controls.hidden = false;
  count.textContent = 'Cargando catálogo…';
  controls.addEventListener('submit', event => { event.preventDefault(); filter(); });
  search.addEventListener('input', () => { clearTimeout(timeout); timeout = setTimeout(filter, 100); });
  stock.addEventListener('change', filter);
  origin.addEventListener('change', filter);
  filter();

  function showPage() {
    const empty = catalog.querySelector('[data-empty]');
    const pagination = catalog.querySelector('[data-pagination]');
    const previous = catalog.querySelector('[data-page-previous]');
    const next = catalog.querySelector('[data-page-next]');
    const pageStatus = catalog.querySelector('[data-page-status]');
    const pages = Math.ceil(matches.length / pageSize);
    page = Math.min(page, Math.max(0, pages - 1));
    const start = page * pageSize;
    const rows = matches.slice(start, start + pageSize);
    for (const item of visible) if (!rows.includes(item)) item.hidden = true;
    for (const item of rows) item.hidden = false;
    visible = rows;
    count.textContent = `${matches.length} ${matches.length === 1 ? 'título' : 'títulos'}`;
    empty.hidden = matches.length !== 0;
    pagination.hidden = pages <= 1;
    previous.disabled = page === 0;
    next.disabled = page >= pages - 1;
    pageStatus.textContent = `Página ${page + 1} de ${Math.max(1, pages)} · ${start + 1}–${Math.min(start + pageSize, matches.length)} de ${matches.length}`;
  }
  function turnPage(delta) {
    page += delta;
    showPage();
    controls.scrollIntoView({ block: 'start', behavior: 'instant' });
    search.focus({ preventScroll: true });
  }
  function revealLinkedItem() {
    const target = items.find(item => item.id === location.hash.slice(1));
    if (!target) return;
    if (!matches.includes(target)) {
      search.value = '';
      stock.checked = false;
      origin.value = 'all';
      filter();
    }
    page = Math.floor(matches.indexOf(target) / pageSize);
    showPage();
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  catalog.addEventListener('catalog-ready', () => {
    observer.disconnect();
    complete = true;
    catalog.querySelector('[data-page-previous]').addEventListener('click', () => turnPage(-1));
    catalog.querySelector('[data-page-next]').addEventListener('click', () => turnPage(1));
    clearTimeout(timeout);
    filter();
    revealLinkedItem();
    window.addEventListener('pageshow', event => {
      if (event.persisted) { filter(); revealLinkedItem(); }
    });
    window.addEventListener('hashchange', revealLinkedItem);
  }, { once: true });
})();
