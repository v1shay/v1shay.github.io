(() => {
  const root = document.documentElement;

  function moveFallbackIndicator() {
    if (!root.classList.contains('page-enter') ||
        !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const priorPath = new URL(document.referrer).pathname;
    const nav = document.querySelector('.section-nav');
    const active = nav.querySelector('[aria-current="page"]');
    const prior = [...nav.querySelectorAll('a')].find(link => link.pathname === priorPath);
    const line = active.querySelector('.section-indicator');
    if (!prior || prior === active || !line.animate) return;

    const to = active.getBoundingClientRect();
    const from = prior.getBoundingClientRect();
    const scale = Math.abs(from.top - to.top) < 1 ? from.width / to.width : 1;
    const shift = `translate(${from.left - to.left}px, ${from.top - to.top}px) scaleX(${scale})`;
    line.animate([{ transform: shift }, { transform: 'none' }],
      { duration: 295, easing: 'cubic-bezier(.24, .75, .32, 1)' });
  }

  function jumbleHeading() {
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const previous = window.navigation?.activation?.from?.url || document.referrer;
    if (!previous) return;
    const from = new URL(previous);
    const routes = ['/', '/projects/'];
    if (from.origin !== location.origin || from.pathname === location.pathname ||
        !routes.includes(from.pathname) || !routes.includes(location.pathname)) return;

    const heading = document.querySelector('.site-name');
    const text = heading.querySelector('[data-copy]').textContent;
    const priorTitle = heading.dataset.previousHeading;
    if (!text || text === priorTitle) return;
    const overlay = document.createElement('span');
    overlay.className = 'heading-jumble';
    overlay.setAttribute('aria-hidden', 'true');
    heading.append(overlay);
    heading.classList.add('is-jumbling');

    const oldLetters = Array.from(priorTitle);
    const newLetters = Array.from(text);
    const letterCount = Math.max(oldLetters.length, newLetters.length);
    const duration = 320;
    const started = performance.now();
    let frame;
    let lastDraw = -Infinity;

    function finish() {
      cancelAnimationFrame(frame);
      overlay.remove();
      heading.classList.remove('is-jumbling');
      window.removeEventListener('pagehide', finish);
    }

    function draw(now) {
      const elapsed = now - started;
      if (elapsed >= duration) {
        finish();
        return;
      }
      if (elapsed - lastDraw >= 34) {
        overlay.textContent = Array.from({ length: letterCount }, (_, index) => {
          const before = oldLetters[index] || '';
          const after = newLetters[index] || '';
          const change = elapsed - 48 - 116 * index / Math.max(1, letterCount - 1);
          if (change <= 0 || before === after) return before;
          if (change >= 114) return after;
          if ((!before && change < 32) || (!after && change >= 60)) return '';
          const character = (change < 57 ? before : after) || before || after;
          if (!/[A-Za-z0-9]/.test(character)) return character;
          const base = character === character.toLowerCase() ? 97 : 65;
          return String.fromCharCode(base + Math.floor(Math.random() * 26));
        }).join('');
        lastDraw = elapsed;
      }
      frame = requestAnimationFrame(draw);
    }

    window.addEventListener('pagehide', finish, { once: true });
    draw(started);
  }

  moveFallbackIndicator();
  jumbleHeading();
  window.addEventListener('pageshow', event => {
    if (event.persisted) jumbleHeading();
  });
})();
