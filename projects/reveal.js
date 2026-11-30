const projects = document.querySelector('.projects');
let previewedRow;
let expandedButton;
let pointerX;
let pointerY;

function previewProject(row) {
  if (row === previewedRow) return;
  previewedRow?.classList.remove('is-previewed');
  row?.classList.add('is-previewed');
  previewedRow = row;
}

function setExpanded(button, expanded) {
  button.setAttribute('aria-expanded', String(expanded));
  button.closest('.project').classList.toggle('is-expanded', expanded);
}

projects.querySelectorAll('.project').forEach((row, index) => {
  const title = row.querySelector('h2').textContent.trim();
  const details = row.querySelector('.project-details');
  details.id = `project-details-${index + 1}`;

  const toggle = document.createElement('button');
  toggle.className = 'project-toggle';
  toggle.type = 'button';
  toggle.setAttribute('aria-label', `${title} details`);
  toggle.setAttribute('aria-controls', details.id);
  toggle.setAttribute('aria-expanded', 'false');

  toggle.addEventListener('click', () => {
    previewProject(null);
    const next = expandedButton === toggle ? null : toggle;
    if (expandedButton) setExpanded(expandedButton, false);
    if (next) setExpanded(next, true);
    expandedButton = next;
  });

  row.append(toggle);
});

projects.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || (event.clientX === pointerX && event.clientY === pointerY)) return;
  pointerX = event.clientX;
  pointerY = event.clientY;
  // Track pointer motion so a moving row boundary alone cannot trigger a new preview.
  previewProject(event.target.closest('.project'));
});

projects.addEventListener('pointerleave', () => {
  pointerX = pointerY = undefined;
  previewProject(null);
});
projects.classList.add('has-reveal');
