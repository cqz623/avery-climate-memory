/* Shared publication accessibility helpers; no scientific or rendering changes. */
(function(){
 'use strict';
 function openTarget(){const id=decodeURIComponent(location.hash.slice(1));const target=id&&document.getElementById(id);let opened=false;if(target){for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS'&&!n.open){n.open=true;opened=true;}if(opened)requestAnimationFrame(()=>target.scrollIntoView());}if(new URLSearchParams(location.search).get('archive')==='V9.2'){const a=document.getElementById('v92Archive');if(a)a.open=true;}}
 openTarget();addEventListener('hashchange',openTarget);
 const v10Links=[...document.querySelectorAll('#v10FindingsNav a[href^="#v10-"]')];
 function markV10(){for(const link of v10Links){if(link.hash===location.hash)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
 markV10();addEventListener('hashchange',markV10);
 const skip=document.querySelector('.publication-skip');
 if(skip)skip.addEventListener('click',event=>{event.preventDefault();const target=document.getElementById(skip.getAttribute('href').slice(1));if(target){if(!target.hasAttribute('tabindex'))target.tabIndex=-1;target.focus();}});
 // Relocate existing optional research controls after their original adapter initializes.
 // Moving the same nodes preserves listeners, mode state and the original hiding ranges.
 const advanced=document.getElementById('advancedDataControls');
 if(advanced)for(const id of ['owModeControl','observedWeatherPanel']){
  const control=document.getElementById(id);if(control)advanced.append(control);
 }
 // Existing custom file labels retain their native file input and gain keyboard activation.
 for(const label of document.querySelectorAll('label.filelabel[for][tabindex]'))label.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById(label.htmlFor)?.click();}
 });
})();
