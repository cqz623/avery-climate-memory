/* V8.1: actual-date weather UI; no legacy climate record/cache is written here. */
(function (global) {
  'use strict';
  const W = () => global.ObservedWeather,
    $ = (id) => document.getElementById(id),
    DAY = 86400000;
  const f = (x, d = 6) =>
    Number.isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: d }) : 'Unavailable';
  const sourceLabels = {
    station_observed: 'Station-observed weather',
    on_site_measured: 'On-site measured weather · user provenance',
    reanalysis: 'Gridded reanalysis weather',
    satellite_or_modeled_solar: 'Satellite-derived or modeled solar',
    observation_based_hybrid: 'Observation-based hybrid weather forcing',
    climate_model_realization: 'Climate-model realization · software parity/control input',
    synthetic_test_fixture: 'Synthetic software test data · NOT observations',
  };
  const esc = (x) =>
    String(x ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  function init(env) {
    const field = (id, label, type = 'date', value = '', more = '') =>
      `<div class="ctl"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${value}" ${more}></div>`;
    const sourceControl = document.createElement('div');
    sourceControl.id = 'owModeControl';
    sourceControl.innerHTML =
      '<label for="owMode">Simulation data mode</label><select id="owMode"><option value="legacy">Climate Projection Mode — Legacy</option><option value="observed">Observed Weather Mode — V8.1</option></select><p id="owActiveSource" role="status">Active: original Climate Projection Mode — Legacy.</p>';
    const panel = document.createElement('details');
    panel.id = 'observedWeatherPanel';
    panel.innerHTML = `<summary style="color:var(--accent)">Observed Weather Simulation <span class="version">V8.1</span></summary>
 <p class="note">Actual calendar dates with explicit weather provenance and a frozen normalization profile. The original six CMIP6 experiments remain separate. Simulation → Sensing → Correction → Updated Prediction: V8.1 establishes weather-forcing infrastructure only, not moisture sensing, calibration or improved physical predictive accuracy.</p>
 <div class="ow-section"><b>A / Weather dataset</b>
 <div class="ctl"><label for="owWeatherJSON">Import canonical weather JSON · metadata + records</label><input id="owWeatherJSON" type="file" accept=".json,application/json"></div>
 <details><summary>CSV import with separate metadata</summary><div class="ctl"><label for="owMetadataJSON">Import weather metadata JSON</label><input id="owMetadataJSON" type="file" accept=".json,application/json"></div><label for="owMetadata">Explicit metadata for the next CSV import</label><textarea id="owMetadata" spellcheck="false"></textarea><div class="ctl"><label for="owWeatherCSV">Import canonical daily CSV</label><input id="owWeatherCSV" type="file" accept=".csv,text/csv"></div></details>
 <button id="owDemo">Load 2023–2024 historical-date example</button><button id="owSynthetic">Load labeled synthetic test fixture</button>
 <p class="note">Historical example: NASA POWER gridded reanalysis with satellite/model-derived solar, UTC days. It is not a station or direct Avery Hall observation. The synthetic fixture is explicitly separate.</p>
 <button id="owWeatherTemplate">Empty weather CSV</button><button id="owMetadataTemplate">Empty metadata JSON</button><p id="owSource" class="note"></p><div id="owQuality"></div>
 <label for="owIntervals">Available complete contiguous intervals</label><select id="owIntervals"></select><button id="owUseInterval">Use selected complete interval</button></div>
 <div class="ow-section"><b>B / Fixed normalization profile</b>
 <div class="ctl"><label for="owReferenceMethod">Explicit reference method</label><select id="owReferenceMethod"><option value="weather">Selected weather/reference dataset and period</option><option value="legacy">Explicit frozen legacy climate reference · parity/control</option></select></div>
 <div id="owWeatherReference"><div class="ctl"><label for="owReferenceJSON">Optional separate reference weather JSON</label><input id="owReferenceJSON" type="file" accept=".json,application/json"></div><button id="owUseWeatherReference">Use current weather as reference input</button><p id="owReferenceSource" class="note">Reference: currently imported weather dataset.</p><div class="pair">${field('owReferenceStart', 'Reference start')}${field('owReferenceEnd', 'Reference end')}</div></div>
 <div id="owLegacyReference" hidden><label for="owLegacyExperiment">Select a legacy experiment explicitly</label><select id="owLegacyExperiment"><option value="">Choose an experiment — no default</option></select><p class="note">Exact original 2021–2031 reference means. This is climate-model-derived normalization, not observed climatology.</p></div>
 <button id="owFreeze">Compute & freeze profile</button><div class="ctl"><label for="owProfileJSON">Import frozen normalization profile JSON</label><input id="owProfileJSON" type="file" accept=".json,application/json"></div><button id="owExportProfile" disabled>Export frozen profile</button><p id="owProfileStatus" class="note">A validated immutable profile is required. Changing an analysis window or selected face never recomputes its denominators.</p><div id="owDenominators"></div></div>
 <div class="ow-section"><b>C / Analysis & initialization</b>
 <div class="pair">${field('owStart', 'Analysis start')}${field('owEnd', 'Analysis end')}</div>
 <div class="ctl"><label for="owWarmup">Explicit initial-condition / warm-up policy</label><select id="owWarmup"><option value="">Choose a policy before Run</option><option value="preceding_year">Full preceding calendar year · Jan 1 analysis start</option><option value="custom">Custom preceding weather · event study</option><option value="none">No warm-up · exploratory initial index</option></select></div>
 <div class="pair">${field('owWarmupStart', 'Custom warm-up start')}${field('owInitial', 'Initial index at warm-up / analysis start', 'number', '0', 'min="0" max="1" step="any"')}</div>
 <p class="note">The initial index is an exploratory assumption, not measured moisture or an established material state. Warm-up is excluded from period statistics. Alternative initial states 0, 0.5 and 1 are simulated under identical forcing; convergence does not prove physical equilibrium.</p>
 <div class="ctl"><label for="owSolar">Solar transfer method</label><select id="owSolar"><option value="0">Annual V1</option><option value="1" selected>Seasonal V2.1</option></select></div>
 <div class="ow-triple">${field('owAlpha', 'Wetting α', 'number', '.15', 'min="0" max="1" step="any"')}${field('owBeta', 'Drying β', 'number', '.20', 'min="0" max="1" step="any"')}${field('owThreshold', 'Wetness threshold', 'number', '.40', 'min="0" max="1" step="any"')}</div>
 <p id="owInitialization" class="note"></p></div>
 <div class="ow-section"><b>D / Simulation & actual-date playback</b><div class="ctl"><label for="owMetric">Observed-weather output</label><select id="owMetric"><option value="daily">Daily end-of-day moisture index</option><option value="mean">Period mean moisture index</option><option value="persistence">Period wetness persistence · % of days</option><option value="longest">Longest wet period · days</option><option value="peak">Period peak moisture index</option><option value="events">Wetting events</option></select></div>
 <button id="owRun" class="primary">Run observed-weather simulation</button><button id="owCancel" disabled>Cancel observed calculation</button><p id="owStatus" class="note" role="status">Import weather and freeze an explicit reference profile.</p>
 ${field('owDate', 'Displayed actual analysis date')}
 <p class="note">Use the existing timeline inside the 3D viewer for Play / Pause / Restart, date scrubbing and 1 / 5 / 10 days per second. Playback is disabled for period summaries. Daily values are end-of-day modeled states, not instantaneous hourly sensor readings.</p>
 <div id="owPeriodStats"></div><p id="owPerformance" class="note"></p><label class="note"><input id="owShowFullWarmup" type="checkbox"> Show full warm-up for short-event charts</label><p id="owChartWindow" class="note"></p><svg id="owBuildingChart" viewBox="0 0 340 155" role="img" aria-label="Area-weighted daily modeled moisture and initialization spread"></svg><p class="note">Building history uses original face areas. Gray interval = warm-up; blue = modeled area mean; ochre = remaining spread from initial states 0 / 0.5 / 1. Warm-up does not contribute to analysis metrics.</p></div>
 <div class="ow-section"><b>E / Monitoring sites & prediction export</b><div class="ctl"><label for="owPlanJSON">Import V7.3 monitoring plan · avery-monitoring-plan/1.0</label><input id="owPlanJSON" type="file" accept=".json,application/json"></div><p id="owPlanStatus" class="note">All seven original supplied sites are preserved. Proposed locations are not confirmed sensor installations.</p><div class="ctl"><label for="owSite">Inspect original or proposed site</label><select id="owSite"><option value="">Select a monitoring site</option></select></div><div class="ctl"><label for="owExportSites">Sites included in prediction export · multiple selection</label><select id="owExportSites" multiple></select></div><button id="owExportJSON" disabled>Export predictions JSON</button><button id="owExportCSV" disabled>Export predictions CSV</button><p class="note">Exports contain modeled site/day predictions, forcing, boundaries, frozen profile and initialization provenance. No sensor values, observation matching or parameter calibration are created. The plan's climate provenance documents site selection and never replaces the selected weather forcing.</p></div>
 <p class="note">The original GH WDR coefficients stay fixed; wind direction is contextual only. Daily wetting uses daily precipitation × daily mean scalar wind speed. EPW-derived transfer remains a geometric approximation, not actual-date measured façade irradiation. A modeled threshold crossing is not a measured wetness observation.</p>`;
    const firstLegacy = [...document.querySelector('aside').children].find(
      (e) => e.tagName === 'H2' && e.textContent.startsWith('02'),
    );
    firstLegacy.before(sourceControl, panel);
    const s = {
      active: false,
      dataset: null,
      reference: null,
      profile: null,
      plan: null,
      result: null,
      signature: null,
      runId: null,
      worker: null,
      pending: new Map(),
      sequence: 0,
      revision: 0,
      busy: false,
      mapBusy: false,
      wantedIndex: 0,
      index: 0,
      mapValues: null,
      histories: new Map(),
      history: null,
      error: null,
      playing: false,
      lastTime: 0,
      carry: 0,
      markerGroup: null,
      markers: [],
      workerRequests: [],
      lastExport: null,
      quality: null,
    };
    const savedHidden = new Map(),
      historyHeading = $('moistureHistory').querySelector('h3').innerHTML,
      historyExplanation = $('historyExplanation').textContent;
    let n = firstLegacy;
    while (n && !n.textContent.startsWith('04 / Results')) {
      if (!['legend', 'fixedNote'].includes(n.id)) savedHidden.set(n, n.hidden);
      n = n.nextElementSibling;
    }
    const climateHeading = [...document.querySelectorAll('aside > h2')].find((x) =>
      x.textContent.startsWith('06'),
    );
    const originalClimateHeading = climateHeading.textContent;
    let foot = [...document.querySelectorAll('aside > h2')].find((x) =>
      x.textContent.startsWith('07'),
    );
    while (foot) {
      savedHidden.set(foot, foot.hidden);
      foot = foot.nextElementSibling;
    }
    $('owMetadata').value = JSON.stringify(W().metadataTemplate(), null, 2);
    for (const key of env.legacyKeys())
      $('owLegacyExperiment').append(new Option(key.replace('|', ' · '), key));
    const text = (id, value) => ($(id).textContent = value);
    const status = (value) => text('owStatus', value);
    function rows(id, items) {
      const t = document.createElement('table');
      for (const [a, b] of items) {
        const tr = t.insertRow();
        tr.insertCell().textContent = a;
        tr.insertCell().textContent = typeof b === 'string' ? b : JSON.stringify(b);
      }
      $(id).replaceChildren(t);
    }
    function buttons() {
      $('owCancel').disabled = !s.busy && !s.mapBusy;
      $('owRun').disabled = !env.data() || !s.dataset || !s.profile || s.busy;
      for (const id of ['owExportJSON', 'owExportCSV']) $(id).disabled = !s.result || s.busy;
      $('owExportProfile').disabled = !s.profile;
    }
    function sourceText() {
      if (!s.dataset) return 'No observed-weather dataset imported.';
      const m = s.dataset.metadata;
      return `${sourceLabels[m.source_type]} · ${m.forcing_label ? m.forcing_label + ' · ' : ''}${m.source_name} · ${m.dataset_id} · ${m.timezone_or_day_boundary} daily boundary · ${m.coverage_start} to ${m.coverage_end}. ${m.source_type === 'reanalysis' ? 'Not direct station or Avery Hall observations. ' : ''}${m.source_type === 'synthetic_test_fixture' ? 'Software fixture only; no observations. ' : ''}`;
    }
    function activeSource() {
      text(
        'owActiveSource',
        s.active
          ? 'Active: Observed Weather Mode — V8.1 · ' + sourceText()
          : 'Active: original Climate Projection Mode — Legacy. Imported weather settings are separate.',
      );
    }
    function setActive(active) {
      if (s.active === active) {
        if (active && s.result) paint();
        return;
      }
      pause();
      if (active) {
        env.enter();
        s.active = true;
        $('owMode').value = 'observed';
        panel.open = true;
        for (const [el] of savedHidden) el.hidden = true;
        climateHeading.textContent = '06 / Actual-date weather forcing';
        if (s.result) {
          paint();
          drawMarkers();
        } else {
          env.neutral();
          clearWeatherDisplay();
        }
      } else {
        s.revision++;
        if (s.busy || s.mapBusy || s.pending.size) {
          invalidate(
            'Left observed mode; incomplete requests rejected. Run again before using observed predictions.',
          );
        }
        s.active = false;
        $('owMode').value = 'legacy';
        for (const [el, hidden] of savedHidden) el.hidden = hidden;
        climateHeading.textContent = originalClimateHeading;
        clearMarkers();
        $('moistureHistory').querySelector('h3').innerHTML = historyHeading;
        text('historyExplanation', historyExplanation);
        $('moistureHistory').hidden = true;
        $('moistureChart').setAttribute('hidden', '');
        $('moistureChart').replaceChildren();
        $('historyStats').tBodies[0].replaceChildren();
        $('historyStats').hidden = true;
        text('historyContext', '');
        text('historyStatus', '');
        $('moistureChart').setAttribute('role', 'slider');
        env.neutral();
        text('resultContext', 'Climate Projection Mode — preparing the selected legacy map.');
        env.exit();
      }
      activeSource();
      syncTimeline();
    }
    function clearWeatherDisplay() {
      text('timelineDate', '—');
      $('owDate').value = '';
      $('timelineDay').min = 1;
      $('timelineDay').max = 1;
      $('timelineDay').value = 1;
      text('climateDate', 'Observed Weather Mode — no current simulation · ' + sourceText());
      $('climateTable').replaceChildren();
      $('chart').replaceChildren();
      $('moistureHistory').hidden = true;
    }
    function terminate(reason) {
      s.sequence++;
      if (s.worker) s.worker.terminate();
      s.worker = null;
      for (const p of s.pending.values()) p.reject(Error(reason || 'Observed operation cancelled'));
      s.pending.clear();
      s.busy = false;
      s.mapBusy = false;
      pause();
      buttons();
    }
    function invalidate(
      message = 'Observed inputs changed. Run again using the frozen profile; no stale prediction is displayed.',
    ) {
      s.revision++;
      pause();
      if (s.busy || s.mapBusy || s.pending.size) terminate(message);
      s.result = null;
      s.signature = null;
      s.runId = null;
      s.mapValues = null;
      s.history = null;
      s.histories.clear();
      $('owBuildingChart').replaceChildren();
      $('owPeriodStats').replaceChildren();
      $('owPerformance').textContent = '';
      if (s.active) {
        env.neutral();
        clearWeatherDisplay();
      }
      status(message);
      buttons();
      syncTimeline();
    }
    async function ensureWorker() {
      if (s.worker) return;
      const w = new Worker('observed-weather-worker.js');
      s.worker = w;
      w.onmessage = (event) => {
        if (w !== s.worker) return;
        const m = event.data,
          p = s.pending.get(m.id);
        if (!p) return;
        if (m.progress) {
          status(m.progress.message || JSON.stringify(m.progress));
          return;
        }
        s.pending.delete(m.id);
        if (m.error) p.reject(Error(m.error));
        else if (m.cancelled) p.reject(Error('Observed calculation cancelled'));
        else p.resolve(m);
      };
      w.onerror = (e) => {
        if (w !== s.worker) return;
        s.error = e.message;
        terminate('Observed worker failed: ' + e.message);
        status('Observed worker failed: ' + e.message);
      };
      await send('init', { spatial: env.data() });
    }
    function send(type, fields = {}) {
      if (!s.worker) return Promise.reject(Error('Observed worker unavailable'));
      const id = ++s.sequence;
      return new Promise((resolve, reject) => {
        s.pending.set(id, { resolve, reject, type });
        s.workerRequests.push({ type, id });
        if (s.workerRequests.length > 200) s.workerRequests.shift();
        try {
          s.worker.postMessage({ type, id, ...fields });
        } catch (e) {
          s.pending.delete(id);
          reject(e);
        }
      });
    }
    function config() {
      const c = {
        analysisStart: $('owStart').value,
        analysisEnd: $('owEnd').value,
        warmupPolicy: $('owWarmup').value,
        warmupStart: $('owWarmupStart').value,
        initialState: $('owInitial').valueAsNumber,
        method: +$('owSolar').value,
        a: $('owAlpha').valueAsNumber,
        b: $('owBeta').valueAsNumber,
        th: $('owThreshold').valueAsNumber,
      };
      return W().validateConfig(s.dataset, s.profile, c);
    }
    async function loadDataset(dataset) {
      invalidate(
        'Weather dataset imported; inspect quality and explicitly choose initialization before Run.',
      );
      s.dataset = dataset;
      s.quality = dataset.quality;
      s.error = null;
      renderQuality();
      const periods = dataset.quality.contiguousPeriods;
      $('owIntervals').replaceChildren(
        ...periods.map((p, i) => new Option(`${p.start} to ${p.end} · ${p.days} complete days`, i)),
      );
      if (periods.length) {
        const p = periods.reduce((a, b) => (a.days >= b.days ? a : b));
        $('owIntervals').value = periods.indexOf(p);
        $('owStart').value = p.start;
        $('owEnd').value = p.end;
        if (p.start <= '2023-01-01' && p.end >= '2024-12-31') {
          $('owStart').value = '2024-01-01';
          $('owEnd').value = '2024-12-31';
        }
        $('owWarmupStart').value = p.start;
        if (!s.reference) {
          $('owReferenceStart').value = p.start;
          $('owReferenceEnd').value = p.end;
          if (p.start <= '2023-01-01' && p.end >= '2023-12-31') {
            $('owReferenceStart').value = '2023-01-01';
            $('owReferenceEnd').value = '2023-12-31';
          }
        }
      }
      $('owWarmup').value = '';
      activeSource();
      buttons();
      if (s.active) clearWeatherDisplay();
    }
    function renderQuality() {
      const d = s.dataset,
        q = d.quality,
        m = d.metadata;
      text('owSource', sourceText());
      rows('owQuality', [
        ['Dataset checksum · SHA-256', d.checksum],
        ['Imported / valid / rejected records', `${q.imported} / ${q.valid} / ${q.rejected}`],
        [
          'Missing/unresolved dates',
          `${q.missingDates.length} · ${q.missingIntervals.map((p) => p.start + ' to ' + p.end).join('; ') || 'None'}`,
        ],
        [
          'Numerically valid coverage by variable · QC separate',
          Object.entries(q.coverageByVariable)
            .map(([k, v]) => `${k}: ${v}`)
            .join('; '),
        ],
        ['Fatal errors', q.fatalErrors.join('; ') || 'None'],
        ['Rejected rows / quality reasons', q.errors.slice(0, 30).join('; ') || 'None'],
        ['Variable-level source provenance', m.variable_provenance],
        [
          'Aggregation / QC policy',
          (typeof m.aggregation_method === 'string'
            ? m.aggregation_method
            : JSON.stringify(m.aggregation_method)) +
            ' · ' +
            JSON.stringify(m.quality_control_policy),
        ],
        [
          'Source coverage / daily boundary',
          m.coverage_start + ' to ' + m.coverage_end + ' · ' + m.timezone_or_day_boundary,
        ],
        [
          'Missing data policy',
          'No automatic zeros, interpolation, precipitation gap filling or CMIP6 substitution. Select an actual complete contiguous interval.',
        ],
        ['Source limitations', m.limitations || []],
      ]);
    }
    function profileChanged(profile) {
      invalidate('Frozen profile selected; choose the analysis/initialization policy and Run.');
      s.profile = profile;
      text(
        'owProfileStatus',
        `${profile.profile_id} · ${profile.profile_type} · SHA-256 ${profile.checksum}. Frozen until explicitly replaced; window, date and face changes do not recompute it. ${profile.limitations.join(' ')}`,
      );
      rows('owDenominators', [
        [
          'Reference dataset / checksum',
          profile.reference_dataset_id + ' / ' + profile.source_dataset_checksum,
        ],
        [
          'Reference period / valid days',
          profile.reference_start +
            ' to ' +
            profile.reference_end +
            ' / ' +
            profile.valid_reference_day_count,
        ],
        ['Rain × daily mean wind reference', f(profile.denominators.rain_wind, 12) + ' mm·m/s'],
        ['Daily GHI reference', f(profile.denominators.solar, 12) + ' kWh/m²/day'],
        ['Daily VPD reference', f(profile.denominators.vpd, 12) + ' kPa'],
        ['Mean convention', profile.mean_convention],
        ['Reference provenance', profile.provenance],
      ]);
      buttons();
    }
    function sites() {
      const all = new Map();
      for (const v of env.data()?.monitoring_sites || [])
        all.set(v.face_id, {
          siteId: 'original-F' + v.face_id,
          faceId: v.face_id,
          label: v.label,
          existing: true,
          proposed: false,
          fieldVerified: false,
          userApproved: false,
        });
      for (const v of s.plan?.sites || [])
        all.set(v.faceId, {
          ...v,
          existing: all.has(v.faceId) || v.existing,
          label: all.get(v.faceId)?.label || v.existingSite?.label || 'Plan ' + v.siteId,
        });
      return [...all.values()];
    }
    function renderSites() {
      const available = sites(),
        prior = $('owSite').value,
        exported = new Set([...$('owExportSites').selectedOptions].map((x) => x.value));
      $('owSite').replaceChildren(new Option('Select original or proposed site', ''));
      $('owExportSites').replaceChildren();
      for (const site of available) {
        const label = `${site.existing ? 'Original' : 'Proposed'} · ${site.label} · face ${site.faceId}${site.fieldVerified ? ' · field verified (user statement)' : site.userApproved ? ' · user-approved, unverified' : ''}`;
        $('owSite').append(new Option(label, String(site.faceId)));
        const op = new Option(label, String(site.faceId));
        op.selected = exported.size ? exported.has(op.value) : site.existing;
        $('owExportSites').append(op);
      }
      $('owSite').value = prior;
    }
    async function run() {
      let revision;
      try {
        if (!env.data()) throw Error('Load original spatial data first');
        if (!s.dataset || !s.profile)
          throw Error('Import weather and freeze an explicit normalization profile first');
        const c = config();
        revision = ++s.revision;
        pause();
        setActive(true);
        s.busy = true;
        s.error = null;
        buttons();
        status('Preparing isolated observed-weather worker…');
        await ensureWorker();
        const chosen = [
          ...new Set([
            ...sites()
              .slice(0, 31)
              .map((v) => v.faceId),
            ...(env.selected() >= 0 ? [env.selected()] : []),
          ]),
        ];
        const m = await send('run', {
          dataset: s.dataset,
          profile: s.profile,
          config: c,
          sites: chosen,
        });
        if (revision !== s.revision || !s.active) return;
        s.result = m.result;
        s.signature = m.signature;
        s.runId = 'avery-weather-' + new Date().toISOString().replace(/[-:.]/g, '');
        s.index = s.wantedIndex = 0;
        s.mapValues = m.values;
        s.histories = new Map(
          Object.entries(m.result.siteHistories || {}).map(([k, v]) => [+k, v]),
        );
        s.history = null;
        s.busy = false;
        renderRun();
        paint();
        buttons();
        if (env.selected() >= 0) selectedFace(env.selected());
        status('Observed-weather result ready · ' + sourceText());
      } catch (e) {
        if (revision !== undefined && revision !== s.revision) return;
        if (revision !== undefined) s.busy = false;
        s.error = e.message;
        pause();
        status('Observed simulation rejected: ' + e.message);
        buttons();
      }
    }
    function renderRun() {
      const r = s.result,
        c = r.config;
      rows('owPeriodStats', [
        [
          'Analysis interval',
          `${c.analysisStart} to ${c.analysisEnd} · ${r.dates.length} actual days`,
        ],
        [
          'Applied warm-up',
          `${c.warmupDays} days · ${r.warmupDates[0] || 'None'} to ${r.warmupDates.at(-1) || 'None'} · initial ${c.initialState}`,
        ],
        [
          'Remaining initialization spread',
          `End of warm-up ${f(r.initialization.endWarmupSpread, 12)}; maximum during analysis ${f(r.initialization.maxAnalysisSpread, 12)}; end of analysis ${f(r.initialization.endAnalysisSpread, 12)} index`,
        ],
        [
          'Initialization diagnostic',
          r.initialization.warning
            ? 'Substantial remaining initial-condition sensitivity; exploratory predictions depend on initial state.'
            : 'Reported spread is descriptive; convergence does not prove physical equilibrium.',
        ],
        [
          'Period conventions',
          r.provenance.longestConvention + '; ' + r.provenance.eventConvention,
        ],
        [
          'Daily boundary / state',
          s.dataset.metadata.timezone_or_day_boundary + ' · ' + r.provenance.dailyStateConvention,
        ],
        [
          'Parameters / fixed profile',
          `${c.method ? 'Seasonal V2.1' : 'Annual V1'} · α ${c.a} / β ${c.b} / threshold ${c.th} · ${s.profile.profile_id}`,
        ],
        ...Object.entries(r.metrics).map(([key, v]) => [
          'Building area-weighted ' +
            {
              mean: 'period mean index',
              peak: 'mean of face peak indices',
              persistence: 'wetness persistence (% of analysis days)',
              longest: 'longest wet period (days per face)',
              events: 'wetting events (events per face)',
              wetDays: 'wet days (days per face)',
            }[key],
          f(weighted(v), 9),
        ]),
      ]);
      $('owInitialization').classList.toggle('ow-warning', !!r.initialization.warning);
      text(
        'owInitialization',
        `Applied initial index ${c.initialState}; warm-up ${c.warmupDays} days. Diagnostic initial states 0 / 0.5 / 1: end-warm-up area-weighted spread ${f(r.initialization.endWarmupSpread, 9)}, maximum during analysis ${f(r.initialization.maxAnalysisSpread, 9)}, final ${f(r.initialization.endAnalysisSpread, 9)}. ${r.initialization.warning ? 'Warning: remaining spread exceeds ' + r.initialization.warningThreshold + ' index.' : ''} No physical equilibrium or measurement validation is implied.`,
      );
      text('owPerformance', JSON.stringify(r.performance));
      drawBuilding();
    }
    function weighted(v) {
      const a = env.data().geometry.face_areas;
      let sum = 0,
        total = 0;
      for (let i = 0; i < a.length; i++) {
        sum += v[i] * a[i];
        total += a[i];
      }
      return sum / total;
    }
    function chartWindow(r = s.result) {
      if (!r) return null;
      const full = r.warmupDates.length;
      const hiddenWarmupDays =
        !$('owShowFullWarmup').checked && full > Math.max(30, r.dates.length) ? full - 30 : 0;
      const visibleWarmupDays = full - hiddenWarmupDays;
      return {
        hiddenWarmupDays,
        visibleWarmupDays,
        totalDays: visibleWarmupDays + r.dates.length,
        startDate: r.warmupDates[hiddenWarmupDays] || r.dates[0],
        endDate: r.dates.at(-1),
      };
    }
    function chartPath(series, offset, total, y = 126, scale = 110) {
      return Array.from(
        series,
        (v, i) =>
          `${i ? 'L' : 'M'}${(28 + ((offset + i) / Math.max(1, total - 1)) * 304).toFixed(3)} ${(y - v * scale).toFixed(3)}`,
      ).join(' ');
    }
    function chartBase(total, warm) {
      const cut = 28 + (Math.max(0, warm - 0.5) / Math.max(1, total - 1)) * 304;
      return `<path d="M28 14V126H332" stroke="#D6D2C9" fill="none"/><rect x="28" y="14" width="${Math.max(0, cut - 28)}" height="112" fill="#ded9cd" opacity=".3"/><text x="18" y="20">1</text><text x="18" y="128">0</text>`;
    }
    function drawBuilding() {
      if (!s.result) return;
      const r = s.result,
        span = chartWindow(r),
        start = span.hiddenWarmupDays,
        w = span.visibleWarmupDays,
        total = span.totalDays;
      text(
        'owChartWindow',
        `Charts show ${span.startDate} to ${span.endDate}. ${start ? start + ' earlier simulated warm-up days are omitted from this view. ' : ''}All ${r.warmupDates.length} warm-up days were applied and remain excluded from period metrics. ${start ? 'Use Show full warm-up to inspect the entire initialization.' : 'Full warm-up is shown.'}`,
      );
      $('owBuildingChart').innerHTML =
        `<title>Actual-date area-weighted modeled index and initialization sensitivity; warm-up excluded from period metrics</title>${chartBase(total, w)}<path id="owBuildingWarmupPath" d="${chartPath(r.warmupBuilding.subarray(start), 0, total)}" fill="none" stroke="#969184"/><path id="owBuildingPath" d="${chartPath(r.buildingDaily, w, total)}" fill="none" stroke="#3A6E94" stroke-width="1.4"/><path id="owInitializationSpreadPath" d="${chartPath(r.initialization.areaWeightedSpread.subarray(start), 0, total)}" fill="none" stroke="#A07943" stroke-width="1"/><path id="owBuildingDateMarker" d="M${28 + ((w + s.index) / Math.max(1, total - 1)) * 304} 14V126" stroke="#b55d3a"/><circle id="owBuildingMoistureDot" data-date="${r.dates[s.index]}" data-value="${r.buildingDaily[s.index]}" cx="${28 + ((w + s.index) / Math.max(1, total - 1)) * 304}" cy="${126 - r.buildingDaily[s.index] * 110}" r="2.5" fill="#3A6E94"/><text x="28" y="146">${span.startDate}</text><text x="332" y="146" text-anchor="end">${r.dates.at(-1)}</text>`;
    }
    function paint() {
      if (!s.active || !s.result) return;
      const r = s.result,
        metric = $('owMetric').value,
        c = {
          daily: ['Daily end-of-day moisture', 0, 1, 'index'],
          mean: ['Period mean moisture', 0, 1, 'index'],
          peak: ['Period peak moisture', 0, 1, 'index'],
          persistence: ['Period wetness persistence', 0, 100, '% of days'],
          longest: ['Longest wet period', 0, r.dates.length, 'days'],
          events: ['Wetting events', 0, Math.max(1, r.dates.length - 1), 'events'],
        }[metric];
      const v = metric === 'daily' ? s.mapValues : r.metrics[metric];
      if (!v) return;
      env.paint(v, { label: c[0], min: c[1], max: c[2], unit: c[3] });
      text(
        'resultContext',
        `Observed Weather V8.1 · ${c[0]} · ${metric === 'daily' ? r.dates[s.index] : r.config.analysisStart + ' to ' + r.config.analysisEnd + ' · inspector ' + r.dates[s.index]} · ${sourceText()} · fixed profile ${s.profile.profile_id} · ${r.config.method ? 'Seasonal V2.1' : 'Annual V1'} / α${r.config.a} / β${r.config.b} / threshold${r.config.th}`,
      );
      text(
        'fixedNote',
        'Observed-weather modeled prediction; no physical moisture observations or calibration. Original imported priority remains fixed in Legacy mode.',
      );
      $('fixedNote').hidden = false;
      text(
        'legendNote',
        metric === 'longest'
          ? `Fixed 0–${r.dates.length} days, the maximum possible duration in this analysis window. Wet runs are truncated at analysis boundaries.`
          : 'Fixed display range. Persistence is percent of analysis days; area statistics describe original building area, not percent of days.',
      );
      updateClock();
      drawBuilding();
      if (env.selected() >= 0) selectedFace(env.selected());
      drawMarkers();
    }
    function updateClock() {
      if (!s.active) return;
      if (!s.result) {
        clearWeatherDisplay();
        syncTimeline();
        return;
      }
      const r = s.result,
        index = s.index,
        w = r.weather[index],
        date = r.dates[index];
      $('timelineDay').min = 1;
      $('timelineDay').max = r.dates.length;
      $('timelineDay').value = index + 1;
      $('timelineDay').setAttribute('aria-valuetext', date + ' · end-of-day modeled state');
      text('timelineDate', date);
      $('owDate').min = r.dates[0];
      $('owDate').max = r.dates.at(-1);
      $('owDate').value = date;
      text('climateDate', date + ' · ' + sourceText());
      const vals = [
        ['Precipitation', f(w.precipitation_mm) + ' mm/day'],
        ['Daily mean wind', f(w.wind_speed_m_s) + ' m/s'],
        ['Daily horizontal irradiation', f(w.ghi_kwh_m2_day) + ' kWh/m²/day'],
        ['Daily mean temperature', f(w.air_temperature_c) + ' °C'],
        ['Daily mean RH', f(w.relative_humidity_pct) + '%'],
        ['VPD · original formula', f(w.vpd_kpa, 9) + ' kPa'],
        ['Normalized rain × wind', f(w.normalized_rain_wind, 9)],
        ['Normalized solar / VPD', f(w.normalized_solar, 9) + ' / ' + f(w.normalized_vpd, 9)],
        ['Quality flag', w.quality_flag || 'Explicit source accepted empty flag'],
        [
          'Daily interval',
          JSON.stringify(W().timezoneInterval(date, s.dataset.metadata.timezone_or_day_boundary)),
        ],
      ];
      const body = $('climateTable');
      body.replaceChildren();
      for (const [a, b] of vals) {
        const tr = body.insertRow();
        tr.insertCell().textContent = a;
        tr.insertCell().textContent = b;
      }
      const span = chartWindow(r),
        all = [...r.warmupWeather.slice(span.hiddenWarmupDays), ...r.weather],
        max = Math.max(1, ...all.map((x) => x.precipitation_mm)),
        warm = span.visibleWarmupDays,
        total = all.length,
        x = 28 + ((warm + index) / Math.max(1, total - 1)) * 304;
      $('chart').innerHTML =
        `<title>Actual-date daily precipitation; gray warm-up excluded from metrics</title><rect x="28" y="12" width="${Math.max(0, ((warm - 0.5) / Math.max(1, total - 1)) * 304)}" height="60" fill="#ded9cd" opacity=".3"/><path d="M28 72H332" stroke="#D6D2C9"/><path id="owRainPath" d="${all.map((v, j) => `M${28 + (j / Math.max(1, total - 1)) * 304} 72V${72 - (v.precipitation_mm / max) * 60}`).join(' ')}" stroke="#7397B2" fill="none"/><path id="owRainMarker" d="M${x} 12V72" stroke="#b55d3a"/><text x="28" y="10">${f(max, 2)} mm/day</text><text x="28" y="87">${all[0].date}</text><text x="332" y="87" text-anchor="end">${all.at(-1).date}</text>`;
      syncTimeline();
    }
    function syncTimeline() {
      if (!s.active) return;
      const enabled = !!s.result && $('owMetric').value === 'daily' && !s.busy;
      for (const id of ['timelineDay', 'speed', 'restart']) $(id).disabled = !enabled;
      $('play').disabled = !enabled || s.playing;
      $('pause').disabled = !s.playing;
      text(
        'timelineNote',
        !s.result
          ? 'Observed Weather V8.1 · run a validated forcing interval with an explicit frozen profile.'
          : !enabled
            ? 'Observed-weather period summary · playback disabled. Choose Daily end-of-day moisture.'
            : s.playing
              ? 'Playing actual-date weather forcing · checkpoint/day cache reused; end-of-day modeled states.'
              : 'Paused · actual dates, frozen profile, end-of-day modeled states.',
      );
    }
    function pause() {
      s.playing = false;
      s.lastTime = 0;
      s.carry = 0;
      if (s.active) syncTimeline();
    }
    function playback(action) {
      if (action === 'pause') {
        pause();
        return;
      }
      if (!s.result || $('owMetric').value !== 'daily') return;
      if (action === 'restart') {
        pause();
        choose(0, false);
        return;
      }
      if (action === 'play') {
        if (s.index >= s.result.dates.length - 1) choose(0, false);
        s.playing = true;
        s.lastTime = 0;
        s.carry = 0;
        syncTimeline();
      }
    }
    function advance(time) {
      if (!s.active || !s.playing || !s.result) return;
      if (!s.lastTime) {
        s.lastTime = time;
        return;
      }
      s.carry += Math.min(0.25, (time - s.lastTime) / 1000);
      s.lastTime = time;
      if (s.mapBusy || s.busy) {
        s.carry = 0;
        return;
      }
      const count = Math.floor(s.carry * +$('speed').value);
      if (!count) return;
      s.carry -= count / +$('speed').value;
      choose(Math.min(s.result.dates.length - 1, s.index + count), false);
    }
    function choose(index, manual = true) {
      if (!s.result || !s.active) return;
      if (manual) pause();
      s.wantedIndex = Math.max(0, Math.min(s.result.dates.length - 1, Math.round(index)));
      pumpMap();
    }
    async function pumpMap() {
      if (s.mapBusy || !s.result) return;
      const index = s.wantedIndex,
        signature = s.signature,
        revision = s.revision;
      s.mapBusy = true;
      try {
        const m = await send('map', { signature, date: s.result.dates[index] });
        if (signature !== s.signature || revision !== s.revision || !s.active) return;
        if (index === s.wantedIndex) {
          s.index = index;
          s.mapValues = m.values;
          paint();
          if (index === s.result.dates.length - 1) pause();
        }
      } catch (e) {
        if (s.active && signature === s.signature && revision === s.revision) {
          s.error = e.message;
          pause();
          status('Date map unavailable: ' + e.message);
        }
      } finally {
        if (revision === s.revision && signature === s.signature) {
          s.mapBusy = false;
          if (s.active && s.result && s.index !== s.wantedIndex) pumpMap();
          buttons();
        }
      }
    }
    async function selectedFace(face) {
      if (!s.active) return;
      const d = env.data();
      if (!d || face < 0) return;
      const r = s.result,
        c = r?.config,
        history = s.histories.get(face);
      rowsFace(face, history);
      if (!r) {
        $('moistureHistory').hidden = true;
        return;
      }
      if (history) {
        s.history = history;
        renderHistory(history);
        return;
      }
      const signature = s.signature,
        revision = s.revision,
        key = 'history:' + face;
      if ([...s.pending.values()].some((v) => v.key === key)) return;
      try {
        const promise = send('history', { signature, face });
        const p = s.pending.get(s.sequence);
        if (p) p.key = key;
        const m = await promise;
        if (!s.active || signature !== s.signature || revision !== s.revision) return;
        s.histories.set(face, m.history);
        while (s.histories.size > 32) s.histories.delete(s.histories.keys().next().value);
        if (env.selected() === face) {
          s.history = m.history;
          rowsFace(face, m.history);
          renderHistory(m.history);
        }
      } catch (e) {
        if (s.active && signature === s.signature && revision === s.revision)
          text('historyStatus', 'Observed face history unavailable: ' + e.message);
      }
    }
    function rowsFace(face, h) {
      const d = env.data(),
        r = s.result,
        c = r?.config,
        metric = $('owMetric').value,
        own = sites().find((v) => v.faceId === face);
      rows('faceInfo', [
        ['Original face ID', face],
        ['Original orientation', env.orientation(d.face_data.orientation_ids[face])],
        [
          'Original face area',
          f(d.geometry.face_areas[face], 9) + ' ' + d.metadata.model_units + '²',
        ],
        ['Original WDR proxy', f(d.face_data.wdr_base[face], 9)],
        [
          'Monitoring-site status',
          own
            ? `${own.existing ? 'Original supplied site' : 'Proposed plan site'} · ${own.siteId} · ${own.fieldVerified ? 'field verified (explicit user statement)' : own.userApproved ? 'user-approved; physical verification unknown' : 'physical verification unknown'}`
            : 'Original analysis face; no physical feasibility inferred',
        ],
        ['Active weather dataset', sourceText()],
        [
          'Fixed normalization',
          s.profile ? s.profile.profile_id + ' / ' + s.profile.checksum : 'No frozen profile',
        ],
        [
          'Selected date / daily moisture',
          r
            ? r.dates[s.index] + ' / ' + f(s.mapValues?.[face], 9) + ' index'
            : 'No observed simulation',
        ],
        [
          'Selected output metric',
          r
            ? metric + ' / ' + f((metric === 'daily' ? s.mapValues : r.metrics[metric])?.[face], 9)
            : 'Unavailable',
        ],
        [
          'Period statistics',
          h
            ? JSON.stringify(h.statistics)
            : r
              ? Object.entries(r.metrics)
                  .map(([k, v]) => k + ': ' + f(v[face], 9))
                  .join('; ')
              : 'Unavailable',
        ],
        [
          'Solar / parameters',
          c
            ? `${c.method ? 'Seasonal V2.1' : 'Annual V1'} · α${c.a} / β${c.b} / threshold${c.th}`
            : 'Not run',
        ],
        [
          'Initialization provenance',
          c
            ? `${c.warmupPolicy}, ${c.warmupDays} warm-up days, initial index${c.initialState}`
            : 'Explicit policy required',
        ],
        [
          'Imported fixed Monitoring Priority · unchanged',
          f(d.face_data.monitoring_priority[face], 9) + ' /100',
        ],
      ]);
    }
    function renderHistory(h) {
      if (!s.active || !s.result || h.face !== env.selected()) return;
      const r = s.result,
        span = chartWindow(r),
        start = span.hiddenWarmupDays,
        fullWarm = h.warmupDates.length,
        w = span.visibleWarmupDays,
        total = span.totalDays,
        x = 28 + ((w + s.index) / Math.max(1, total - 1)) * 304,
        y = 126 - h.series[s.index] * 110;
      $('moistureHistory').hidden = false;
      $('moistureHistory').querySelector('h3').innerHTML =
        'Actual-date modeled moisture <span class="version">V8.1</span>';
      text(
        'historyContext',
        `Original face ${h.face} · ${sourceText()} · profile${s.profile.profile_id} · α${r.config.a}/β${r.config.b}/threshold${r.config.th}`,
      );
      text(
        'historyStatus',
        `End-of-day modeled index ${f(h.series[s.index], 9)} on ${r.dates[s.index]}; initial${r.config.initialState}, ${fullWarm} applied warm-up days. Gray warm-up excluded from period metrics. No moisture measurements are plotted.`,
      );
      text(
        'historyExplanation',
        'Actual dates aligned with the precipitation timeline; gray warm-up is excluded. Click or use arrow keys within the analysis interval. The modeled wetness threshold is not a measured surface-wetness observation.',
      );
      const svg = $('moistureChart');
      svg.removeAttribute('hidden');
      svg.setAttribute('role', 'slider');
      svg.setAttribute(
        'aria-label',
        'Actual-date end-of-day modeled moisture; click or arrow keys changes analysis date',
      );
      svg.setAttribute('aria-valuemin', '1');
      svg.setAttribute('aria-valuemax', h.dates.length);
      svg.setAttribute('aria-valuenow', s.index + 1);
      svg.setAttribute('aria-valuetext', r.dates[s.index] + '; ' + h.series[s.index]);
      svg.innerHTML = `<title>Face${h.face}: actual-date modeled moisture; no sensor data</title>${chartBase(total, w)}<path d="M28 ${126 - r.config.th * 110}H332" stroke="#A58A64" stroke-dasharray="4 3"/><path id="owWarmupPath" d="${chartPath(h.warmupSeries.subarray(start), 0, total)}" fill="none" stroke="#969184"/><path id="owMoisturePath" d="${chartPath(h.series, w, total)}" fill="none" stroke="#3A6E94" stroke-width="1.4"/><path id="owDateMarker" d="M${x} 14V126" stroke="#b55d3a"/><circle id="owMoistureDot" data-date="${r.dates[s.index]}" data-value="${h.series[s.index]}" cx="${x}" cy="${y}" r="3" fill="#b55d3a"/><text x="28" y="146">${span.startDate}</text><text x="332" y="146" text-anchor="end">${h.dates.at(-1)}</text>`;
      $('historyStats').hidden = false;
      const body = $('historyStats').tBodies[0];
      body.replaceChildren();
      for (const [a, b] of [
        ['Original Face ID', h.face],
        ['Daily modeled moisture', f(h.series[s.index], 9)],
        ['Period mean / peak', f(h.statistics.mean, 9) + ' / ' + f(h.statistics.peak, 9)],
        [
          'Wetness days / persistence',
          h.statistics.wetDays +
            ' / ' +
            f(h.statistics.persistence, 6) +
            '% of ' +
            h.dates.length +
            'days',
        ],
        ['Longest wet period', h.statistics.longest + 'days · truncated at analysis boundaries'],
        ['Wetting events', h.statistics.events],
        [
          'Selected-face initialization spread · warm-up end / maximum analysis / final',
          h.initializationSummary
            ? [
                h.initializationSummary.endWarmupSpread,
                h.initializationSummary.maxAnalysisSpread,
                h.initializationSummary.endAnalysisSpread,
              ]
                .map((v) => f(v, 12))
                .join(' / ')
            : 'Unavailable',
        ],
        [
          'Initial-state0/0.5/1 spread at selected date',
          h.initializationSeries
            ? f(
                h.initializationSeries[2][fullWarm + s.index] -
                  h.initializationSeries[0][fullWarm + s.index],
                12,
              )
            : 'Unavailable',
        ],
      ]) {
        const tr = body.insertRow();
        tr.insertCell().textContent = a;
        tr.insertCell().textContent = b;
      }
    }
    function chartClick(e) {
      if (!s.result) return;
      const rect = $('moistureChart').getBoundingClientRect(),
        slot = (((e.clientX - rect.left) / rect.width) * 340 - 28) / 304;
      const span = chartWindow();
      choose(
        Math.round(Math.max(0, Math.min(1, slot)) * (span.totalDays - 1)) - span.visibleWarmupDays,
      );
    }
    function chartKey(e) {
      if (!s.result) return;
      let index = s.index;
      if (['ArrowLeft', 'ArrowDown'].includes(e.key)) index--;
      else if (['ArrowRight', 'ArrowUp'].includes(e.key)) index++;
      else if (e.key === 'Home') index = 0;
      else if (e.key === 'End') index = s.result.dates.length - 1;
      else return;
      e.preventDefault();
      choose(index);
    }
    function clearMarkers() {
      if (!s.markerGroup) return;
      env.scene().remove(s.markerGroup);
      const resources = s.markerGroup.userData.resources;
      resources.geometry.dispose();
      for (const m of resources.materials) m.dispose();
      s.markerGroup = null;
      s.markerPlan = null;
      s.markers = [];
    }
    function drawMarkers() {
      if (s.active && s.markerGroup && s.markerPlan === s.plan) {
        s.markerGroup.visible = env.analysisVisible();
        return;
      }
      clearMarkers();
      if (!s.active || !s.plan) return;
      const T = global.THREE,
        g = new T.Group(),
        geometry = new T.OctahedronGeometry(1.5, 0),
        materials = new Map();
      for (const site of s.plan.sites) {
        const original = (env.data()?.monitoring_sites || []).some(
          (x) => x.face_id === site.faceId,
        );
        const color = site.fieldVerified
          ? '#3b8064'
          : site.userApproved
            ? '#386e9a'
            : site.locked
              ? '#293e54'
              : '#bd7047';
        const materialKey = color + '|' + original;
        if (!materials.has(materialKey))
          materials.set(
            materialKey,
            new T.MeshBasicMaterial({ color, depthTest: false, wireframe: original }),
          );
        const marker = new T.Mesh(geometry, materials.get(materialKey));
        marker.position.set(...env.display(site.originalCoordinates));
        marker.renderOrder = 35;
        marker.userData.face = site.faceId;
        g.add(marker);
        s.markers.push({ faceId: site.faceId, siteId: site.siteId, color, object: marker });
      }
      g.userData.resources = { geometry, materials: [...materials.values()] };
      g.visible = env.analysisVisible();
      s.markerGroup = g;
      s.markerPlan = s.plan;
      env.scene().add(g);
    }
    async function prediction() {
      if (!s.result || !s.signature)
        throw Error('Run a current observed-weather configuration first');
      const requested = new Set([...$('owExportSites').selectedOptions].map((x) => +x.value));
      const selected = sites().filter((v) => requested.has(v.faceId));
      if (!selected.length) throw Error('Select at least one monitoring site for export');
      const revision = s.revision,
        m = await send('export', {
          signature: s.signature,
          sites: selected,
          plan: s.plan,
          runId: s.runId,
        });
      if (revision !== s.revision || m.signature !== s.signature)
        throw Error('Prediction export rejected because inputs changed');
      s.lastExport = m.prediction;
      return m;
    }
    function download(content, name, type = 'application/json') {
      const blob = new Blob([content], { type }),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    const guarded = (fn) => async () => {
      try {
        await fn();
      } catch (e) {
        s.error = e.message;
        status(e.message);
        buttons();
      }
    };
    const importTokens = new Map();
    const file = (id, fn) =>
      ($(id).onchange = guarded(async () => {
        const f = $(id).files[0];
        if (!f) return;
        const group = ['owWeatherJSON', 'owWeatherCSV'].includes(id) ? 'weather' : id;
        const token = (importTokens.get(group) || 0) + 1;
        importTokens.set(group, token);
        try {
          const content = await f.text();
          if (importTokens.get(group) !== token) return;
          await fn(content);
        } finally {
          $(id).value = '';
        }
      }));
    file('owWeatherJSON', (text) => loadDataset(W().importJSON(text)));
    file('owMetadataJSON', (text) => {
      $('owMetadata').value = JSON.stringify(JSON.parse(text), null, 2);
      status('Metadata loaded for the next CSV import. Existing weather records are unchanged.');
    });
    file('owWeatherCSV', (text) => loadDataset(W().importCSV(text, $('owMetadata').value)));
    file('owReferenceJSON', (text) => {
      const d = W().importJSON(text);
      s.reference = d;
      $('owReferenceStart').value = d.metadata.coverage_start;
      $('owReferenceEnd').value = d.metadata.coverage_end;
      textReference();
    });
    function textReference() {
      const d = s.reference || s.dataset;
      text(
        'owReferenceSource',
        d
          ? `${s.reference ? 'Separate reference' : 'Current forcing dataset as reference input'}: ${d.metadata.dataset_id} · ${sourceLabels[d.metadata.source_type]} · ${d.metadata.coverage_start} to ${d.metadata.coverage_end}; valid/rejected ${d.quality.valid}/${d.quality.rejected}, unresolved dates ${d.quality.missingDates.length}. ${d.quality.fatalErrors.join('; ')} Existing frozen denominators stay fixed until explicitly replaced.`
          : 'Reference: import weather or a separate reference dataset first.',
      );
    }
    file('owProfileJSON', (text) => profileChanged(W().validateProfile(text)));
    file('owPlanJSON', (input) => {
      if (!env.data()) throw Error('Load original spatial data first');
      const prepared = W().prepareSpatial(env.data()),
        plan = W().validatePlan(input, prepared);
      s.plan = plan;
      renderSites();
      text(
        'owPlanStatus',
        `Plan${plan.planId} · ${plan.sites.length} proposed/retained locations. Selection provenance: ${JSON.stringify(plan.climateConfiguration)}. This does not replace weather forcing or normalization. Installations are not confirmed.`,
      );
      drawMarkers();
    });
    $('owDemo').onclick = guarded(async () => {
      const token = (importTokens.get('weather') || 0) + 1;
      importTokens.set('weather', token);
      const response = await fetch('data/observed-weather/nasa-power-avery-2023-2024.json');
      if (!response.ok)
        throw Error('Historical example unavailable. Local CSV/JSON imports work independently.');
      const content = await response.text();
      if (importTokens.get('weather') !== token) return;
      await loadDataset(W().importJSON(content));
    });
    $('owSynthetic').onclick = guarded(async () => {
      const token = (importTokens.get('weather') || 0) + 1;
      importTokens.set('weather', token);
      const response = await fetch('data/observed-weather/synthetic-weather-test-fixture.json');
      if (!response.ok) throw Error('Synthetic fixture unavailable');
      const content = await response.text();
      if (importTokens.get('weather') !== token) return;
      await loadDataset(W().importJSON(content));
    });
    $('owWeatherTemplate').onclick = () =>
      download(W().weatherTemplate(), 'avery-empty-weather.csv', 'text/csv;charset=utf-8');
    $('owMetadataTemplate').onclick = () =>
      download(
        JSON.stringify(W().metadataTemplate(), null, 2),
        'avery-weather-metadata-template.json',
      );
    $('owMode').onchange = () => setActive($('owMode').value === 'observed');
    $('owReferenceMethod').onchange = () => {
      $('owLegacyReference').hidden = $('owReferenceMethod').value !== 'legacy';
      $('owWeatherReference').hidden = $('owReferenceMethod').value !== 'weather';
      text(
        'owProfileStatus',
        s.profile
          ? 'Existing frozen profile remains in use until explicitly replaced: ' +
              s.profile.profile_id
          : 'Choose an explicit reference and freeze it.',
      );
    };
    $('owFreeze').onclick = guarded(() => {
      let p;
      if ($('owReferenceMethod').value === 'legacy') {
        if (!$('owLegacyExperiment').value)
          throw Error('Explicitly select a legacy experiment; no reference is selected silently');
        p = env.legacyProfile($('owLegacyExperiment').value);
      } else {
        const d = s.reference || s.dataset;
        if (!d) throw Error('Import a complete weather/reference dataset first');
        p = W().createProfile(d, {
          start: $('owReferenceStart').value,
          end: $('owReferenceEnd').value,
          profile_id:
            'weather-reference-' +
            d.metadata.dataset_id +
            '-' +
            $('owReferenceStart').value +
            '-' +
            $('owReferenceEnd').value,
        });
      }
      profileChanged(p);
    });
    $('owUseWeatherReference').onclick = () => {
      s.reference = null;
      if (s.dataset) {
        $('owReferenceStart').value = s.dataset.metadata.coverage_start;
        $('owReferenceEnd').value = s.dataset.metadata.coverage_end;
      }
      textReference();
      status(
        'Current weather chosen as the next reference input. Existing frozen denominators stay fixed until Compute & freeze is used.',
      );
    };
    $('owExportProfile').onclick = guarded(() => {
      if (!s.profile) throw Error('No frozen profile');
      download(
        JSON.stringify(s.profile, null, 2),
        s.profile.profile_id.replace(/[^a-zA-Z0-9._-]/g, '_') + '.json',
      );
    });
    $('owUseInterval').onclick = () => {
      if (!s.dataset) return;
      const p = s.dataset.quality.contiguousPeriods[+$('owIntervals').value];
      if (!p) return;
      $('owStart').value = p.start;
      $('owEnd').value = p.end;
      invalidate(
        'Complete interval selected. Explicitly choose initialization; frozen profile is unchanged.',
      );
    };
    for (const id of [
      'owStart',
      'owEnd',
      'owWarmup',
      'owWarmupStart',
      'owInitial',
      'owSolar',
      'owAlpha',
      'owBeta',
      'owThreshold',
    ])
      $(id).addEventListener('change', () => invalidate());
    $('owRun').onclick = run;
    $('owCancel').onclick = () => {
      terminate('Observed operation cancelled');
      invalidate('Observed calculation cancelled; no incomplete result applied.');
    };
    $('owShowFullWarmup').onchange = () => {
      if (!s.active || !s.result) return;
      updateClock();
      drawBuilding();
      const h = s.histories.get(env.selected());
      if (h) renderHistory(h);
    };
    $('owMetric').onchange = () => {
      pause();
      paint();
    };
    $('owDate').onchange = () => {
      if (!s.result) return;
      const i = s.result.dates.indexOf($('owDate').value);
      if (i < 0) {
        status('Date outside available analysis interval');
        return;
      }
      choose(i);
    };
    $('owSite').onchange = () => {
      if ($('owSite').value !== '') env.inspect(+$('owSite').value, false);
    };
    $('owExportJSON').onclick = guarded(async () => {
      const m = await prediction();
      download(JSON.stringify(m.prediction, null, 2), s.runId + '-predictions.json');
    });
    $('owExportCSV').onclick = guarded(async () => {
      const m = await prediction();
      download(m.csv, s.runId + '-predictions.csv', 'text/csv;charset=utf-8');
    });
    const canvas = env.canvas();
    let down = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) down = [e.clientX, e.clientY];
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
      down = null;
      if (moved > 4 || e.button !== 0 || !s.active || !s.markerGroup?.visible) return;
      const T = global.THREE,
        r = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          1 - ((e.clientY - r.top) / r.height) * 2,
        ),
        env.camera(),
      );
      const hits = ray.intersectObjects(s.markerGroup.children, false);
      if (hits.length) env.inspect(hits[0].object.userData.face, false);
    });
    const getState = () => ({
      active: s.active,
      dataset: s.dataset,
      reference: s.reference,
      profile: s.profile,
      plan: s.plan,
      result: s.result,
      run: s.result,
      signature: s.signature,
      dateIndex: s.index,
      chartRange: chartWindow(),
      requestedIndex: s.wantedIndex,
      selected: env.selected(),
      history: s.history,
      busy: s.busy,
      mapBusy: s.mapBusy,
      playing: s.playing,
      error: s.error,
      workerRequests: s.workerRequests,
      mapValues: s.mapValues,
      lastExport: s.lastExport,
      markers: s.markers.map((m) => {
        const p = m.object.position.clone().project(env.camera()),
          r = canvas.getBoundingClientRect();
        return {
          faceId: m.faceId,
          siteId: m.siteId,
          color: m.color,
          x: r.x + ((p.x + 1) * r.width) / 2,
          y: r.y + ((1 - p.y) * r.height) / 2,
          position: m.object.position.toArray(),
          visible: s.markerGroup.visible,
        };
      }),
      camera: env.camera().position.toArray(),
      target: env.target(),
      memory: env.memory(),
    });
    global.averyObservedWeather = Object.freeze({
      getState,
      exportPredictions: prediction,
      importJSON: async (value) => loadDataset(W().importJSON(value)),
      setActive,
      run,
      chooseDay: choose,
    });
    buttons();
    return {
      isActive: () => s.active,
      updateClock,
      syncTimeline,
      advance,
      pause,
      playback,
      speedChanged() {
        s.lastTime = 0;
        s.carry = 0;
      },
      choose,
      selectedFace,
      chartClick,
      chartKey,
      spatialChanged() {
        invalidate('Original spatial data reloaded; compatible weather run must be repeated.');
        clearMarkers();
        renderSites();
        buttons();
      },
      layers() {
        if (s.markerGroup) s.markerGroup.visible = s.active && env.analysisVisible();
      },
      stop() {
        setActive(false);
      },
    };
  }
  global.AveryObservedWeatherUI = { init };
})(globalThis);
