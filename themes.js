const themeGroups = {
  dark: [
    ["abyssal-trench", "Abyssal Trench"],
    ["vscode-dark-modern", "Dark Modern", "VS Code"],
    ["basalt-shore", "Basalt Shore"],
    ["cathode-amber", "Cathode Amber"],
    ["charcoal-atelier", "Charcoal Atelier"],
    ["cinder-peak", "Cinder Peak"],
    ["neovim-tokyo-night", "Tokyo Night", "Neovim"],
    ["cobalt-foundry", "Cobalt Foundry"],
    ["ember-hollow", "Ember Hollow"],
    ["heliotrope-haze", "Heliotrope Haze"],
    ["ink-meridian", "Ink Meridian"],
    ["ghostty-catppuccin-mocha", "Catppuccin Mocha", "Ghostty"],
    ["juniper-smoke", "Juniper Smoke"],
    ["merino-dark", "Merino Dark"],
    ["midnight-tundra", "Midnight Tundra"],
    ["misty-forest", "Misty Forest"],
    ["vscode-monokai", "Monokai", "VS Code"],
    ["moss-cathedral", "Moss Cathedral"],
    ["neon-arcade", "Neon Arcade"],
    ["nocturne-rose", "Nocturne Rose"],
    ["oxblood-library", "Oxblood Library"],
    ["neovim-kanagawa-wave", "Kanagawa Wave", "Neovim"],
    ["petrol-lagoon", "Petrol Lagoon"],
    ["phosphor-archive", "Phosphor Archive"],
    ["polar-aurora", "Polar Aurora"],
    ["roasted-umber", "Roasted Umber"],
    ["saffron-nightfall", "Saffron Nightfall"],
    ["ghostty-rose-pine", "Rosé Pine", "Ghostty"],
    ["silver-point-dark", "Silver Point Dark"],
    ["sonoran-dusk", "Sonoran Dusk"],
    ["static-noir", "Static Noir"],
    ["velvet-dusk", "Velvet Dusk"],
    ["whitby-bay", "Whitby Bay"],
  ],
  light: [
    ["alpine-milk", "Alpine Milk"],
    ["vscode-light-modern", "Light Modern", "VS Code"],
    ["buttercream-diner", "Buttercream Diner"],
    ["coastal-linen", "Coastal Linen"],
    ["neovim-tokyo-day", "Tokyo Night Day", "Neovim"],
    ["glacier-mint", "Glacier Mint"],
    ["ivory-gallery", "Ivory Gallery"],
    ["ghostty-catppuccin-latte", "Catppuccin Latte", "Ghostty"],
    ["lavender-postcard", "Lavender Postcard"],
    ["merino-light", "Merino Light"],
    ["vscode-quiet-light", "Quiet Light", "VS Code"],
    ["newsprint-fog", "Newsprint Fog"],
    ["orchard-breeze", "Orchard Breeze"],
    ["neovim-kanagawa-lotus", "Kanagawa Lotus", "Neovim"],
    ["peach-veranda", "Peach Veranda"],
    ["porcelain-morning", "Porcelain Morning"],
    ["ghostty-rose-pine-dawn", "Rosé Pine Dawn", "Ghostty"],
    ["silver-point-light", "Silver Point Light"],
    ["sunlit-parchment", "Sunlit Parchment"],
    ["terracotta-noon", "Terracotta Noon"],
  ],
};

const defaultTheme = 'vscode-monokai';
const themeById = new Map(Object.values(themeGroups).flat().map(theme => [theme[0], theme]));
const themePairs = new Map([
  ['vscode-dark-modern', 'vscode-light-modern'],
  ['neovim-tokyo-night', 'neovim-tokyo-day'],
  ['neovim-kanagawa-wave', 'neovim-kanagawa-lotus'],
  ['ghostty-catppuccin-mocha', 'ghostty-catppuccin-latte'],
  ['ghostty-rose-pine', 'ghostty-rose-pine-dawn'],
  ['merino-dark', 'merino-light'],
  ['silver-point-dark', 'silver-point-light'],
].flatMap(([dark, light]) => [[dark, light], [light, dark]]));
const themeIcons = {
  Rex: '/icons/themes/rex.png',
  'VS Code': '/icons/themes/vscode.svg',
  Neovim: '/icons/themes/neovim.svg',
  Ghostty: '/icons/themes/ghostty.png',
};
const rollDuration = 145;
const wheelStep = 48;
const dragStep = 24;

const root = document.documentElement;
const switcher = document.querySelector('.theme-switcher');
const status = switcher.querySelector('.theme-status');
const controls = new Map([...switcher.querySelectorAll('button')].map(button => {
  const mode = button.dataset.themeMode;
  return [mode, {
    button,
    entry: button.querySelector('.theme-picker-entry'),
    icon: button.querySelector('.theme-source-icon'),
    label: button.querySelector(`#${mode}-theme-name`),
    themes: themeGroups[mode],
    index: 0,
    wheelDelta: 0,
    lastWheel: -Infinity,
    lastRoll: -Infinity,
  }];
}));
const touch = matchMedia('(hover: none)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let hoveredButton;

switcher.addEventListener('pointermove', event => {
  if (touch.matches || event.pointerType === 'touch') return;
  const button = event.target.closest('.theme-picker');
  // Keep the current button open across the gap while moving to the other one.
  if (!button || button === hoveredButton) return;
  hoveredButton?.classList.remove('is-hovered');
  button.classList.add('is-hovered');
  hoveredButton = button;
});
switcher.addEventListener('pointerleave', () => {
  hoveredButton?.classList.remove('is-hovered');
  hoveredButton = undefined;
});

let current = defaultTheme;
let revealTimer;
let drag;
let skipClickFor;

function showTheme(control, [id, name, source = 'Rex'], direction) {
  if (control.displayedTheme === id) return;
  const { entry, icon, label } = control;
  control.roll?.cancel();
  entry.parentElement.querySelector('.is-departing')?.remove();

  if (direction && control.displayedTheme && !reducedMotion.matches) {
    const outgoing = entry.cloneNode(true);
    outgoing.querySelector('[id]').removeAttribute('id');
    outgoing.setAttribute('aria-hidden', 'true');
    outgoing.classList.add('is-departing');
    entry.after(outgoing);
    const timing = { duration: rollDuration, easing: 'cubic-bezier(.2, .73, .32, 1)' };
    const offset = amount => ({ transform: `translateY(${amount * direction}%)` });
    control.roll = entry.animate([offset(100), offset(0)], timing);
    outgoing.animate([offset(0), offset(-100)], timing).onfinish = () => outgoing.remove();
  }

  label.textContent = name;
  icon.src = themeIcons[source];
  control.displayedTheme = id;
}

function applyTheme(id, animatedControl, direction = 0) {
  current = id === 'system' || themeById.has(id) ? id : defaultTheme;
  const active = themeById.get(current);
  const counterpart = themeById.get(themePairs.get(current));
  for (const control of controls.values()) {
    const { button, themes } = control;
    const selected = themes.indexOf(active);
    if (selected !== -1) control.index = selected;
    const preview = themes.includes(counterpart) ? counterpart : themes[control.index];
    showTheme(control, preview, control === animatedControl ? direction : 0);
    button.setAttribute('aria-current', String(selected !== -1));
  }

  root.dataset.theme = current;
  status.textContent = active ? `Theme: ${active[1]} (${active[2] ?? 'Rex'})` : 'Theme: System';
}

function restoreTheme() {
  let id = root.dataset.theme;
  try {
    id = localStorage.getItem('vishay-theme') || defaultTheme;
    for (const [mode, control] of controls) {
      const saved = localStorage.getItem(`vishay-theme-${mode}`);
      const index = control.themes.findIndex(([key]) => key === saved);
      if (index !== -1) control.index = index;
    }
  } catch {}
  applyTheme(id);
}

function cycleTheme(mode, control, direction) {
  const { index, themes } = control;
  const counterpart = themeById.get(themePairs.get(current));
  const nextIndex = (index + direction + themes.length) % themes.length;
  const [next] = themes[index][0] === current ? themes[nextIndex]
    : themes.includes(counterpart) ? counterpart : themes[index];
  applyTheme(next, control, direction);
  try {
    localStorage.setItem('vishay-theme', next);
    localStorage.setItem(`vishay-theme-${mode}`, next);
  } catch {}
}

function revealBriefly(button) {
  switcher.querySelector('.is-revealed')?.classList.remove('is-revealed');
  button.classList.add('is-revealed');
  clearTimeout(revealTimer);
  revealTimer = setTimeout(() => button.classList.remove('is-revealed'), 1400);
}

window.addEventListener('pointermove', event => {
  if (drag?.pointerId !== event.pointerId) return;
  const { button } = drag.control;
  const distance = drag.anchorY - event.clientY;

  if (!drag.active) {
    if (Math.abs(distance) < 7 || Math.abs(distance) <= Math.abs(event.clientX - drag.startX)) return;
    drag.active = true;
    button.setPointerCapture(event.pointerId);
    button.classList.add('is-dragging');
  }

  const now = performance.now();
  if (Math.abs(distance) < dragStep || now - drag.lastRoll < rollDuration) return;
  drag.anchorY = event.clientY;
  drag.lastRoll = now;
  cycleTheme(drag.mode, drag.control, Math.sign(distance));
});

function finishDrag(event) {
  if (drag?.pointerId !== event.pointerId) return;
  const { active, control: { button } } = drag;
  drag = undefined;
  if (!active) return;
  button.classList.remove('is-dragging');
  if (event.type === 'pointerup') {
    skipClickFor = button;
    if (event.pointerType === 'touch') revealBriefly(button);
  }
}

window.addEventListener('pointerup', finishDrag);
window.addEventListener('pointercancel', finishDrag);

for (const [mode, control] of controls) {
  const { button } = control;
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    skipClickFor = undefined;
    drag = {
      mode, control,
      pointerId: event.pointerId,
      startX: event.clientX,
      anchorY: event.clientY,
      active: false,
      lastRoll: -Infinity,
    };
  });
  button.addEventListener('lostpointercapture', finishDrag);

  button.addEventListener('click', event => {
    if (skipClickFor === button && event.detail > 0) {
      skipClickFor = undefined;
      return;
    }
    cycleTheme(mode, control, 1);
    if (touch.matches || event.pointerType === 'touch') revealBriefly(button);
  });

  button.addEventListener('wheel', event => {
    const unit = event.deltaMode;
    const { deltaX, deltaY } = event;
    if (event.ctrlKey || !deltaY || Math.abs(deltaX) > Math.abs(deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    const direction = Math.sign(deltaY);
    if (now - control.lastWheel > 200 || Math.sign(control.wheelDelta) !== direction) {
      control.wheelDelta = 0;
    }
    control.lastWheel = now;
    const pixels = deltaY * (unit === 1 ? 16 : unit === 2 ? wheelStep : 1);
    control.wheelDelta += pixels;
    if (Math.abs(control.wheelDelta) < wheelStep || now - control.lastRoll < rollDuration) return;
    control.lastRoll = now;
    control.wheelDelta = 0;
    cycleTheme(mode, control, direction);
  }, { passive: false });

  button.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      cycleTheme(mode, control, event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (event.key !== 'Home') return;
    event.preventDefault();
    applyTheme('system');
    try {
      localStorage.setItem('vishay-theme', 'system');
    } catch {}
  });
}

restoreTheme();
switcher.hidden = false;

window.addEventListener('pageshow', event => {
  if (event.persisted) restoreTheme();
});
window.addEventListener('storage', event => {
  if (event.key === 'vishay-theme' || event.key === null) restoreTheme();
});
