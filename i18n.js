/* WhiteSheep Game Studio: client-side i18n without external dependencies.
   Page text lives in locales/<language>.json. build.py writes one small dictionary per page and language,
   and only the one a visitor asks for is downloaded. Korean is the authored source and needs none. */
(() => {
  'use strict';
  const ui = {
    ko: {
      'lang.label': '언어 변경',
      'directory.count': '{count}개 / 전체 {total}개',
      'directory.page': '{page} / {pages} 페이지',
      'legal.original': '번역과 다르면 한국어 원문이 우선합니다.'
    },
    en: {
      'lang.label': 'Change language',
      'directory.count': '{count} / {total} total',
      'directory.page': 'Page {page} of {pages}',
      'legal.original': 'This is a translation. If it differs from the Korean original, the Korean text prevails.'
    },
    ja: {
      'lang.label': '言語を変更',
      'directory.count': '全{total}件中{count}件',
      'directory.page': '{page} / {pages} ページ',
      'legal.original': 'これは翻訳版です。韓国語の原文と異なる場合は、韓国語の原文が優先します。'
    },
    es: {
      'lang.label': 'Cambiar idioma',
      'directory.count': '{count} de {total}',
      'directory.page': 'Página {page} de {pages}',
      'legal.original': 'Esta es una traducción. Si difiere del original en coreano, prevalece el texto en coreano.'
    },
    hi: {
      'lang.label': 'भाषा बदलें',
      'directory.count': 'कुल {total} में से {count}',
      'directory.page': 'पृष्ठ {page} / {pages}',
      'legal.original': 'यह अनुवाद है। कोरियाई मूल से अंतर होने पर कोरियाई पाठ मान्य होगा।'
    },
    'zh-Hans': {
      'lang.label': '更改语言',
      'directory.count': '{count} 个 / 共 {total} 个',
      'directory.page': '第 {page} / {pages} 页',
      'legal.original': '本页为译文。如与韩语原文不一致，以韩语原文为准。'
    },
    'zh-Hant': {
      'lang.label': '變更語言',
      'directory.count': '{count} 個 / 共 {total} 個',
      'directory.page': '第 {page} / {pages} 頁',
      'legal.original': '本頁為譯文。如與韓語原文不一致，以韓語原文為準。'
    },
    'pt-BR': {
      'lang.label': 'Mudar idioma',
      'directory.count': '{count} de {total}',
      'directory.page': 'Página {page} de {pages}',
      'legal.original': 'Esta é uma tradução. Em caso de diferença em relação ao original em coreano, prevalece o texto em coreano.'
    }
  };
  window.WHITESHEEP_UI_TRANSLATIONS = ui;
  const picker = document.querySelector('.language-picker');
  const trigger = document.getElementById('language-trigger');
  const menu = document.getElementById('language-menu');
  if (!picker || !trigger || !menu) return;

  const stored = () => {
    try {
      return localStorage.getItem('whitesheep-language');
    } catch {
      return null;
    }
  };
  const preferred = () => {
    const tag = (navigator.language || 'ko').toLowerCase();
    const base = tag.split('-')[0];
    if (base === 'zh') return /hant|tw|hk|mo/.test(tag) ? 'zh-Hant' : 'zh-Hans';
    if (base === 'pt') return 'pt-BR';
    return ui[base] ? base : 'ko';
  };
  const selected = stored();
  let lang = Object.hasOwn(ui, selected) ? selected : preferred();

  const digest = document.querySelector('meta[name="whitesheep-dictionary"]')?.content;
  const dictionaries = { ko: {} };
  async function load(language) {
    if (dictionaries[language]) return dictionaries[language];
    const response = await fetch(`/i18n/${language}/${digest}.json`);
    if (!response.ok) throw new Error(`Dictionary ${response.status}`);
    dictionaries[language] = await response.json();
    return dictionaries[language];
  }

  const textOriginals = new WeakMap();
  const originalTitle = document.title;
  const metadata = [...document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"]')].map((element) => ({
    element,
    content: element.content
  }));

  function translate(dictionary) {
    const lookup = (value) => (Object.hasOwn(dictionary, value) ? dictionary[value] : value);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement.closest('script,style,svg,.language-picker,[data-i18n],[translate="no"]')) continue;
      if (!textOriginals.has(node)) textOriginals.set(node, node.nodeValue);
      const [, before, value, after] = textOriginals.get(node).match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (value) node.nodeValue = before + lookup(value) + after;
    }
    for (const element of document.querySelectorAll('[placeholder],[aria-label],[alt]')) {
      for (const attribute of ['placeholder', 'aria-label', 'alt']) {
        if (!element.hasAttribute(attribute)) continue;
        const key = 'data-i18n-original-' + attribute;
        if (!element.hasAttribute(key)) element.setAttribute(key, element.getAttribute(attribute));
        element.setAttribute(attribute, lookup(element.getAttribute(key)));
      }
    }
    document.title = lookup(originalTitle);
    for (const { element, content } of metadata) element.content = lookup(content);
  }

  let shown = 'ko';
  const remember = (language) => {
    try {
      localStorage.setItem('whitesheep-language', language);
    } catch {
      /* Language preference is optional when storage is unavailable. */
    }
  };
  async function apply() {
    const language = lang;
    let dictionary;
    try {
      dictionary = await load(language);
    } catch {
      // Keep the language on screen, and remember that one, when a dictionary cannot be downloaded.
      if (language === lang) {
        lang = shown;
        if (stored() === language) remember(shown);
      }
      return;
    }
    if (language !== lang) return;
    shown = language;
    document.documentElement.lang = language;
    translate(dictionary);
    for (const element of document.querySelectorAll('[data-i18n]')) {
      element.textContent = ui[language][element.dataset.i18n];
      if (element.classList.contains('legal-notice')) element.hidden = language === 'ko';
    }
    for (const button of menu.querySelectorAll('[data-language]')) {
      const active = button.dataset.language === language;
      button.setAttribute('aria-checked', String(active));
      button.querySelector('.language-check').textContent = active ? '✓' : '';
      if (active) picker.querySelector('.current-language').textContent = button.firstChild.textContent;
    }
    // App Store storefronts exist for Japanese and English; other languages use the English one.
    for (const link of document.querySelectorAll('a[data-href-ko]')) {
      const target = language === 'ko' ? 'ko' : link.hasAttribute(`data-href-${language}`) ? language : 'en';
      link.setAttribute('href', link.getAttribute(`data-href-${target}`));
    }
    document.dispatchEvent(new CustomEvent('whitesheep:languagechange'));
  }

  function close() {
    menu.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  trigger.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector(`[data-language="${lang}"]`).focus();
  });
  menu.addEventListener('click', (event) => {
    const button = event.target.closest('[data-language]');
    if (!button) return;
    lang = button.dataset.language;
    remember(lang);
    close();
    trigger.focus();
    apply();
  });
  menu.addEventListener('keydown', (event) => {
    const items = [...menu.querySelectorAll('[data-language]')];
    const at = items.indexOf(document.activeElement);
    const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[(next + items.length) % items.length].focus();
  });
  picker.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget)) close();
  });
  document.addEventListener('click', (event) => {
    if (!picker.contains(event.target)) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      close();
      trigger.focus();
    }
  });
  apply().finally(() => {
    trigger.disabled = false;
  });
})();
