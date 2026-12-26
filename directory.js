/* A family or friend invitation code stays in the URL fragment, so it never reaches the host. */
(() => {
  const invite = document.querySelector('[data-pawcradle-invite]');
  if (!invite) return;
  const code = location.hash.slice(1).toUpperCase();
  if (!/^[0-9A-F]{10}$/.test(code)) return;
  invite.querySelector('[data-invite-open]').href = 'pawcradle://invite/' + invite.dataset.pawcradleInvite + code;
  const text = invite.querySelector('[data-invite-code]');
  text.textContent = code;
  text.hidden = false;
})();

/* URL fragments preserve catalog navigation without sending searches to the static host. */
(() => {
  const catalog = document.querySelector('#catalog');
  if (!catalog) return;

  const search = catalog.querySelector('#app-search');
  const typeGroup = catalog.querySelector('#app-type');
  const typeInputs = [...typeGroup.querySelectorAll('input')];
  // The category chips are a radio group; give it the value/options shape of the selects.
  const type = {
    get value() {
      return typeInputs.find((input) => input.checked)?.value ?? '';
    },
    set value(next) {
      for (const input of typeInputs) input.checked = input.value === next;
    },
    options: typeInputs,
    addEventListener: (name, listener) => typeGroup.addEventListener(name, listener)
  };
  const filters = {
    type,
    platform: catalog.querySelector('#app-platform'),
    status: catalog.querySelector('#app-status'),
    sort: catalog.querySelector('#app-sort')
  };
  const list = catalog.querySelector('#app-list');
  const count = catalog.querySelector('#app-count');
  const reset = catalog.querySelector('#app-reset');
  const empty = catalog.querySelector('#no-results');
  const pagination = catalog.querySelector('#catalog-pagination');
  const pageLabel = catalog.querySelector('#app-page');
  const previous = catalog.querySelector('#app-previous');
  const next = catalog.querySelector('#app-next');
  const pageSize = 12;
  const normalize = (value) => value.normalize('NFKC').toLowerCase();
  const apps = [...list.querySelectorAll('[data-app]')].map((element) => ({
    element,
    name: element.querySelector('h2'),
    platforms: element.dataset.platforms.split(' '),
    types: element.dataset.types.split('|'),
    keywords: [...element.querySelectorAll('h2, p')].map((node) => node.textContent).join(' '),
    text: ''
  }));
  let page = 1;
  let order = '';
  let orderedApps = apps;

  // Korean source text, the title in every language (data-keywords) and the language on screen.
  function indexSearch() {
    for (const app of apps) {
      const { element } = app;
      const shown = [...element.querySelectorAll('h2, p')].map((node) => node.textContent);
      app.text = normalize([app.keywords, element.dataset.keywords ?? '', element.dataset.slug, element.dataset.types, ...app.platforms, ...shown].join(' '));
    }
  }

  function text(key, values) {
    const translations = window.WHITESHEEP_UI_TRANSLATIONS;
    const korean = {
      'directory.count': '{count}개 / 전체 {total}개',
      'directory.page': '{page} / {pages} 페이지'
    };
    const template = translations?.[document.documentElement.lang]?.[key] ?? korean[key];
    return template.replace(/\{(\w+)\}/g, (_, name) => values[name]);
  }

  function setOrder() {
    const locale = document.documentElement.lang;
    const orderKey = filters.sort.value ? locale : '';
    if (orderKey === order) return;
    order = orderKey;
    const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
    orderedApps = order ? [...apps].sort((left, right) => collator.compare(left.name.textContent, right.name.textContent)) : apps;
    list.append(...orderedApps.map((app) => app.element));
  }

  function render() {
    setOrder();
    const terms = normalize(search.value.trim()).split(/\s+/u).filter(Boolean);
    const results = orderedApps.filter(
      (app) =>
        terms.every((term) => app.text.includes(term)) &&
        (!filters.type.value || app.types.includes(filters.type.value)) &&
        (!filters.platform.value || app.platforms.includes(filters.platform.value)) &&
        (!filters.status.value || app.element.dataset.status === filters.status.value)
    );
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.min(page, pages);
    const visible = new Set(results.slice((page - 1) * pageSize, page * pageSize));
    for (const app of orderedApps) app.element.hidden = !visible.has(app);
    count.textContent = text('directory.count', { count: results.length, total: apps.length });
    pageLabel.textContent = text('directory.page', { page, pages });
    empty.hidden = results.length !== 0;
    pagination.hidden = pages === 1;
    previous.disabled = page === 1;
    next.disabled = page === pages;
  }

  function writeHistory(method) {
    const state = new URLSearchParams();
    if (search.value.trim()) state.set('q', search.value.trim());
    for (const [key, select] of Object.entries(filters)) {
      if (select.value) state.set(key, select.value);
    }
    if (page > 1) state.set('page', String(page));
    const fragment = state.size ? '#' + state.toString() : '';
    if (fragment !== window.location.hash) {
      window.history[method](null, '', window.location.pathname + window.location.search + fragment);
    }
  }

  function restore() {
    // The skip link's "#main" is not a catalog state.
    if (window.location.hash === '#main') return;
    const state = new URLSearchParams(window.location.hash.slice(1));
    search.value = state.get('q') ?? '';
    for (const [key, select] of Object.entries(filters)) {
      const value = state.get(key);
      select.value = [...select.options].some((option) => option.value === value) ? value : '';
    }
    const requestedPage = Number(state.get('page'));
    page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    render();
  }

  function refresh(method) {
    page = 1;
    render();
    writeHistory(method);
  }

  function turnPage(direction) {
    page += direction;
    render();
    writeHistory('pushState');
    count.focus();
  }

  search.addEventListener('input', (event) => {
    if (!event.isComposing) refresh('replaceState');
  });
  search.addEventListener('compositionend', () => refresh('replaceState'));
  Object.values(filters).forEach((select) => select.addEventListener('change', () => refresh('pushState')));
  reset.addEventListener('click', () => {
    search.value = '';
    Object.values(filters).forEach((select) => {
      select.value = '';
    });
    refresh('pushState');
    search.focus();
  });
  previous.addEventListener('click', () => turnPage(-1));
  next.addEventListener('click', () => turnPage(1));
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  document.addEventListener('whitesheep:languagechange', () => {
    indexSearch();
    render();
  });

  indexSearch();
  restore();
  catalog.querySelector('#catalog-filters').hidden = false;
  catalog.querySelector('#catalog-sort').hidden = false;
  catalog.classList.add('catalog-enhanced');
})();
