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
