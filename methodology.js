/* Documentation navigation only. No simulation state, data or renderer access. */
'use strict';
const links = [...document.querySelectorAll('#methodologyNav a[href^="#"]')];
const sections = links.map(link => document.querySelector(link.getAttribute('href')));
function markCurrent(id) {
  for (const link of links) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
// Compute from all headings so a departing section cannot overwrite the new target.
// This code belongs only to the static document and never touches the simulator.
function updateCurrentSection() {
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= 125) current = section;
    else break;
  }
  markCurrent(current.id);
}
let navigationFrame = 0;
window.addEventListener('scroll', () => {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => {
    navigationFrame = 0;
    updateCurrentSection();
  });
}, {passive: true});
for (const link of links) link.addEventListener('click', () => markCurrent(link.hash.slice(1)));
window.addEventListener('hashchange', () => markCurrent(location.hash.slice(1)));
markCurrent(location.hash.slice(1) || 'objective');
document.querySelector('#printMethodology').addEventListener('click', () => window.print());
