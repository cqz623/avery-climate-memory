/* V9.2: open a declared research configuration in the existing simulator.
   This adapter sets existing controls only; all calculations use their original handlers. */
(function () {
  'use strict';
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get('research') !== 'V9.2') return;
  const note = document.getElementById('researchConfigNote');
  const message = text => { note.hidden = false; note.textContent = text; };
  const fail = text => {
    document.body.dataset.researchConfig = 'rejected';
    message('Research configuration could not be applied: ' + text);
  };
  const number = (key, fallback, min, max, integer) => {
    const value = params.has(key) ? Number(params.get(key)) : fallback;
    if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) throw Error('unsupported ' + key);
    return value;
  };
  let config;
  try {
    config = {
      model: params.get('model') || 'ACCESS-CM2', scenario: params.get('scenario') || 'ssp585',
      year: number('year',2046,2026,2046,true), solar: number('solar',1,0,1,true),
      alpha: number('alpha',0.15,0,0.5), beta: number('beta',0.20,0,0.5),
      threshold: number('threshold',0.40,0.05,0.95), metric: params.get('metric') || '2',
    };
    if (!['ACCESS-CM2','MRI-ESM2-0','MIROC6'].includes(config.model)) throw Error('unsupported model');
    if (!['ssp245','ssp585'].includes(config.scenario)) throw Error('unsupported scenario');
    if (!['0','1','2','3','4','5'].includes(config.metric)) throw Error('unsupported metric');
    for (const key of ['alpha','beta','threshold']) {
      if (Math.abs(config[key]*100-Math.round(config[key]*100)) > 1e-9) throw Error(key+' must use the existing 0.01 control step');
      config[key] = Math.round(config[key]*100)/100;
    }
    const days = (Date.UTC(config.year+1,0,1)-Date.UTC(config.year,0,1))/86400000;
    config.day = number('day',276,1,days,true);
  } catch (error) { fail(error.message); return; }
  document.body.dataset.researchConfig = 'waiting';
  message('Opening the declared research configuration…');
  const started = performance.now();
  function applyWhenReady() {
    const run = document.getElementById('run');
    if (run.disabled || document.getElementById('faces').textContent !== '29,468') {
      if (performance.now()-started > 30000) { fail('spatial analysis did not finish loading; use the existing controls to retry.'); return; }
      setTimeout(applyWhenReady,100);
      return;
    }
    for (const [key,value] of Object.entries(config)) if (key !== 'day') document.getElementById(key).value = value;
    // The existing alpha input handler invalidates old comparisons and refreshes
    // calendar/parameter labels; the original Run handler clears its debounce.
    document.getElementById('alpha').dispatchEvent(new Event('input',{bubbles:true}));
    // Apply the day after the original handler has set the Gregorian-year range.
    document.getElementById('day').value = config.day;
    run.click();
    document.body.dataset.researchConfig = 'applied';
    message('Research configuration · '+config.model+' · '+config.scenario+' · '+config.year+' · '+(config.solar?'Seasonal V2.1':'Annual V1')+' · α '+config.alpha+' / β '+config.beta+' / threshold '+config.threshold+'. This is a single-year simulation; the report’s multi-year statistics are separate.');
  }
  applyWhenReady();
})();
