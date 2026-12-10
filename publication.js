/* Shared publication accessibility helpers; no scientific or rendering changes. */
(function(){
 'use strict';
 const skip=document.querySelector('.publication-skip');
 if(skip)skip.addEventListener('click',event=>{event.preventDefault();document.getElementById('simulationControls')?.focus();});
 // Existing custom file labels retain their native file input and gain keyboard activation.
 for(const label of document.querySelectorAll('label.filelabel[for][tabindex]'))label.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById(label.htmlFor)?.click();}
 });
})();
