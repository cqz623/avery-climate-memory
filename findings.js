/* Navigation only. Research results are precomputed static artifacts, not a new engine. */
'use strict';
const researchLinks = [...document.querySelectorAll('#findingsNav a[href^="#"]')];
const researchSections = researchLinks.map(link => document.querySelector(link.hash));
function showCurrentResearch() {
  let current = researchSections[0];
  for (const section of researchSections) {
    if (section.getBoundingClientRect().top <= 125) current = section;
    else break;
  }
  for (const link of researchLinks) {
    if (link.hash === '#'+current.id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
let researchFrame = 0;
window.addEventListener('scroll',()=>{
  if (researchFrame) return;
  researchFrame=requestAnimationFrame(()=>{researchFrame=0;showCurrentResearch();});
},{passive:true});
window.addEventListener('hashchange',showCurrentResearch);
showCurrentResearch();
document.getElementById('printFindings').addEventListener('click',()=>window.print());
