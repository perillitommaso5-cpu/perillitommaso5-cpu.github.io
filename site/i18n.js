// Language switch. The pages are written in English; it.js holds the Italian texts.
// Without JavaScript the site stays in English.
(() => {
  const asked = new URLSearchParams(location.search).get('lang');
  let lang = 'en';
  try {
    if (asked === 'it' || asked === 'en') localStorage.setItem('lang', asked);
    lang = localStorage.getItem('lang') === 'it' ? 'it' : 'en';
  } catch {
    lang = asked === 'it' ? 'it' : 'en';
  }

  const choice = document.createElement('span');
  choice.className = 'lang';
  choice.setAttribute('role', 'group');
  choice.setAttribute('aria-label', 'Language / Lingua');
  choice.setAttribute('translate', 'no');
  for (const [code, name] of [['it', 'Italiano'], ['en', 'English']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.lang = code;
    button.textContent = code.toUpperCase();
    button.setAttribute('aria-label', `${code.toUpperCase()}: ${name}`);
    button.setAttribute('aria-pressed', String(code === lang));
    button.addEventListener('click', () => {
      try { localStorage.setItem('lang', code); } catch { /* the address keeps the choice */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', code);
      location.replace(url);
    });
    choice.append(button);
  }
  document.querySelector('.menu')?.append(choice);

  if (lang !== 'it') return;
  // The CV follows the language of the page. This runs before the other scripts read the link.
  document.querySelectorAll('a[href="cv/tommaso-perilli-cv.pdf"]').forEach((link) => link.setAttribute('href', 'cv/tommaso-perilli-cv-it.pdf'));
  document.querySelectorAll('a[href$="sicurezza/REPORT.en.md"]').forEach((link) => { link.href = link.href.replace('REPORT.en.md', 'REPORT.md'); });
  import(new URL('it.js', document.currentScript.src).href).then(({ texts, patterns, keep }) => translate(texts, patterns, keep));

  function translate(texts, patterns, keep) {
    const missing = (window.i18nMissing = new Set());
    const done = new Set(Object.values(texts));
    const inline = new Set(['a', 'strong', 'em', 'span', 'code', 'br', 'b', 'i', 'small']);
    const tidy = (text) => text.replace(/\s+/g, ' ').trim();
    const skipped = 'pre, script, style, [translate="no"]';

    function italian(source) {
      const key = tidy(source);
      if (!/\p{L}{2}|\d\.\d/u.test(key.replace(/<[^>]*>/g, ''))) return null;
      if (Object.hasOwn(texts, key)) return texts[key];
      if (done.has(key) || keep.includes(key)) return null;
      const match = patterns.find(([pattern]) => pattern.test(key));
      if (match) {
        const result = key.replace(match[0], match[1]);
        done.add(result);
        return result;
      }
      missing.add(key);
      return null;
    }

    const isUnit = (element) =>
      [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()) &&
      [...element.querySelectorAll('*')].every((child) => inline.has(child.localName));

    function walk(element) {
      if (element.closest(skipped)) return;
      for (const name of ['aria-label', 'alt', 'title']) {
        const value = element.getAttribute(name);
        const next = value && italian(value);
        if (next && next !== value) element.setAttribute(name, next);
      }
      if (isUnit(element)) {
        const next = italian(element.innerHTML);
        if (next !== null && next !== tidy(element.innerHTML)) element.innerHTML = next;
        element.querySelectorAll('[aria-label], [alt]').forEach(walk);
      } else {
        [...element.children].forEach(walk);
      }
    }

    document.documentElement.lang = 'it';
    document.title = italian(document.title) ?? document.title;
    document.querySelectorAll('meta[name="description"]').forEach((meta) => { meta.content = italian(meta.content) ?? meta.content; });
    walk(document.body);

    // Texts written by the other scripts after the page has loaded.
    new MutationObserver((changes) => {
      for (const { target, addedNodes, type } of changes) {
        let element = target.nodeType === 3 ? target.parentElement : target;
        if (!element?.isConnected) continue;
        if (type === 'childList') addedNodes.forEach((node) => { if (node.nodeType === 1) walk(node); });
        while (element.parentElement && inline.has(element.localName) && isUnit(element.parentElement)) element = element.parentElement;
        if (element.closest(skipped)) continue;
        if (type === 'attributes' || isUnit(element)) walk(element);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'alt'] });
    document.documentElement.dataset.translated = 'it';
  }
})();
