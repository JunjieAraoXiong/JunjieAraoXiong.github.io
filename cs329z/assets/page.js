// Page zoom, shared by every page. All sizes are in rem, so scaling the root scales text, maths and figures together.
// It runs in the head so that a saved size applies before the first paint.
(() => {
  const root = document.documentElement, levels = [70, 80, 90, 100, 115, 130, 150, 175, 200], key = 'cs329z-zoom';
  let size = 100;
  try { const saved = Number(localStorage.getItem(key)); if (levels.includes(saved)) size = saved; } catch { /* storage can be blocked */ }
  const apply = () => { root.style.fontSize = size === 100 ? '' : size + '%'; root.style.setProperty('--zoom', size / 100); };
  apply();
  // A table or an unbreakable piece of maths wider than its column shrinks just enough to fit.
  const refit = () => {
    const items = [...document.querySelectorAll('main .katex, main table')].filter((e) => !e.closest('.eq, .scroll, svg'));
    items.forEach((e) => { e.style.fontSize = ''; });
    const small = items.map((e) => {
      const room = e.parentElement.closest('p, li, td, th, dd, figcaption, summary, div, figure, main').clientWidth;
      const wide = e.tagName === 'TABLE' ? e.offsetWidth : Math.max(0, ...[...e.querySelectorAll('.katex-html > *')].map((x) => x.getBoundingClientRect().width));
      return room && wide > room + 1 ? parseFloat(getComputedStyle(e).fontSize) * room / wide * 0.97 : 0;
    });
    items.forEach((e, i) => { if (small[i]) e.style.fontSize = small[i] + 'px'; });
  };
  addEventListener('resize', refit);
  document.addEventListener('click', () => { if (size > 100) requestAnimationFrame(refit); }); // a figure step can reveal new maths
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.className = 'zoom'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Page zoom');
    bar.innerHTML = '<button type="button" aria-label="Zoom out">−</button><button type="button" class="level" title="Back to 100%"></button><button type="button" aria-label="Zoom in">+</button>';
    const [out, level, into] = bar.children;
    const label = () => {
      level.textContent = size + '%'; level.setAttribute('aria-label', 'Zoom ' + size + '%, reset to 100%');
      out.setAttribute('aria-disabled', size === levels[0]); into.setAttribute('aria-disabled', size === levels.at(-1));
    };
    const set = (next) => {
      if (!next || next === size) return;
      // Keep the line being read where it is.
      const line = scrollY > 0 && [...document.querySelectorAll('h1, h2, h3, p, li, figure, .eq')].find((e) => e.getBoundingClientRect().bottom > 1);
      const was = line && line.getBoundingClientRect();
      size = next; apply(); label();
      try { localStorage.setItem(key, size); } catch { /* the size still applies to this page */ }
      dispatchEvent(new Event('resize')); // refit equations, tables and long formulas
      if (!line) return;
      const now = line.getBoundingClientRect();
      scrollBy({ top: now.top - (was.top < 0 ? was.top * now.height / was.height : was.top), behavior: 'instant' });
    };
    out.addEventListener('click', () => set(levels[levels.indexOf(size) - 1]));
    into.addEventListener('click', () => set(levels[levels.indexOf(size) + 1]));
    level.addEventListener('click', () => set(100));
    label(); document.body.append(bar);
    document.fonts.ready.then(refit);
  });
})();
// Contents sidebar and reading place, shared by every page. It runs in the head so that an open sidebar is there from the first paint.
(() => {
  const root = document.documentElement, wide = matchMedia('(min-width: 64rem)');
  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage can be blocked */ } };
  const isOpen = () => root.classList.contains('contents-open');
  root.classList.add('js');
  root.classList.toggle('contents-open', wide.matches && load('cs329z-contents') !== false);

  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('nav[data-page]'), page = nav.dataset.page, main = document.querySelector('main');
    const links = [...nav.querySelectorAll('ol a')], heads = links.map((a) => document.getElementById(a.hash.slice(1)));
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'contents-button';
    button.setAttribute('aria-controls', nav.id); button.setAttribute('aria-label', 'Contents');
    button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 5h16M2 10h16M2 15h16"/></svg>';
    document.body.prepend(button);

    // The place is the first block still on screen, counted from its section heading, so it survives a new width, zoom or edit elsewhere.
    const place = () => {
      const blocks = [...main.children], i = blocks.findIndex((b) => b.getBoundingClientRect().bottom > 1);
      if (i < 0) return null;
      const box = blocks[i].getBoundingClientRect();
      if (i === 0 && box.top > 0) return null; // still above the text
      let h = i; while (h > 0 && !heads.includes(blocks[h])) h--;
      const section = heads.includes(blocks[h]) ? blocks[h].id : '';
      return { section, block: i - (section ? h : 0), part: box.top < 0 ? -box.top / box.height : 0, gap: Math.max(0, box.top) };
    };
    const goTo = (to) => {
      if (!to) return;
      const blocks = [...main.children], start = to.section ? blocks.indexOf(document.getElementById(to.section)) : 0;
      const block = start >= 0 && (blocks[start + to.block] || blocks[start]);
      if (!block) return;
      const box = block.getBoundingClientRect();
      scrollTo({ top: scrollY + box.top + box.height * (to.part || 0) - Math.min(to.gap || 0, innerHeight / 2), behavior: 'instant' });
    };

    const name = (a) => { const copy = a.cloneNode(true); copy.querySelectorAll('.katex-mathml').forEach((e) => e.remove()); return copy.textContent.trim().replace(/\s+/g, ' '); };
    let ready = false, timer;
    const remember = () => {
      if (!ready) return;
      const all = load('cs329z-read') || {}, at = place(), pages = { ...all.pages };
      if (at) pages[page] = at; else delete pages[page];
      const here = links[heads.findIndex((h) => h?.id === at?.section)];
      save('cs329z-read', { pages, last: at ? { page, title: nav.querySelector('.top').textContent, section: here ? name(here) : '' } : all.last?.page === page ? null : all.last });
    };
    const mark = () => {
      const end = innerHeight + scrollY >= root.scrollHeight - 2;
      const now = end && scrollY > 0 ? links.length - 1 : heads.findLastIndex((h) => h && h.getBoundingClientRect().top <= innerHeight * 0.3);
      if (links[now]?.hasAttribute('aria-current')) return;
      links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
      const box = links[now]?.getBoundingClientRect(), side = nav.getBoundingClientRect();
      if (box?.height && (box.top < side.top || box.bottom > side.bottom)) nav.scrollTop += box.top - side.top - side.height / 2;
    };

    const set = (open, keep) => {
      const at = place();
      root.classList.toggle('contents-open', open); button.setAttribute('aria-expanded', open);
      if (keep) save('cs329z-contents', open);
      if (!wide.matches) return; // the panel lies over the page, so nothing moves
      dispatchEvent(new Event('resize')); // refit equations and tables
      if (at) goTo(at);
    };
    button.setAttribute('aria-expanded', isOpen());
    button.addEventListener('click', () => set(!isOpen(), wide.matches));
    nav.addEventListener('click', (e) => { if (!wide.matches && e.target.closest('a')) set(false); });
    document.addEventListener('click', (e) => { if (!wide.matches && isOpen() && !nav.contains(e.target) && !button.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !wide.matches && isOpen()) { set(false); button.focus(); } });
    wide.addEventListener('change', () => set(wide.matches && load('cs329z-contents') !== false));

    addEventListener('scroll', () => { mark(); clearTimeout(timer); timer = setTimeout(remember, 200); }, { passive: true });
    addEventListener('resize', mark);
    addEventListener('pagehide', remember);

    const old = /^#section-(\d+)$/.exec(location.hash); // links from before the short addresses
    if (old) location.replace('#' + old[1]);
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      const fresh = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
      if (fresh && !location.hash && scrollY === 0) goTo(load('cs329z-read')?.pages?.[page]);
      ready = true; mark();
    }));
  });
})();
