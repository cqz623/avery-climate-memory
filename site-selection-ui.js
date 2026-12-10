/* V7.3 UI adapter. The original viewer, climate worker, registration and recurrence stay owned by index.html. */
(function (global) {
  'use strict';
  const $ = (id) => document.getElementById(id),
    D = ['E', 'C', 'P', 'S'];
  const num = (v, d = 6) =>
    Number.isFinite(v)
      ? Number(v).toLocaleString('en-US', { maximumFractionDigits: d })
      : 'Unavailable';
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const methods = {
    A: 'Priority-only baseline',
    B: 'Spatially distributed priority',
    C: 'Sensitivity-based complementary site selection',
    D: 'Research-balanced design',
  };
  const roles = {
    exposure: 'Exposure',
    climate: 'Climate',
    parameter: 'Parameter',
    solar: 'Solar',
    control: 'Control',
  };
  const roleColors = {
    exposure: '#ac5b3f',
    climate: '#587b9e',
    parameter: '#7c648e',
    solar: '#c29643',
    control: '#357e73',
    locked: '#283d52',
    priority: '#bb673e',
    manual: '#bb673e',
  };
  function init(env) {
    const panel = document.createElement('details');
    panel.id = 'siteSelectionPanel';
    const input = (id, label, value, type = 'number', extra = '') =>
      `<div class="ctl"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${value}" ${extra}></div>`;
    panel.innerHTML = `<summary style="color:var(--accent)">Monitoring Site Selection <span class="version">V7.3</span></summary>
 <p class="note">Preliminary, reproducible experimental design using completed V7.2 arrays. Proposed locations require physical field verification. Geometry does not establish accessibility, sensor contact or material suitability.</p>
 <p id="ssSource" class="note">Complete a compatible Dynamic Monitoring Priority V7.2 analysis first.</p>
 <div class="pair">${input('ssBudget', 'Total site budget · exploratory', 6, 'number', 'min="1" max="100" step="1"')}<div class="ctl"><label for="ssMethod">Selection method</label><select id="ssMethod">${Object.entries(
   methods,
 )
   .map(([v, n]) => `<option value="${v}">${v} · ${n}</option>`)
   .join('')}</select></div></div>
 <details><summary>Candidate filters & hard constraints</summary>
 <p class="note">All filters apply to locks and manual additions. Included IDs restrict the candidate pool when nonempty; approval is an explicit user input, separate from field verification.</p>
 <label>Allowed original orientations</label><div id="ssOrientations" class="ss-checks"></div>
 <div class="pair">${input('ssElevationMin', 'Minimum original Z', 0)}${input('ssElevationMax', 'Maximum original Z', 100)}</div>
 <div class="pair">${input('ssMinArea', 'Minimum original face area', 0, 'number', 'min="0" step="any"')}${input('ssMinPriority', 'Minimum priority · 0–1', 0, 'number', 'min="0" max="1" step="any"')}</div>
 <label>Allowed priority classes</label><div class="ss-checks" id="ssClasses">${['Zero', 'Lower positive', 'Elevated', 'Highest'].map((s, i) => `<label><input type="checkbox" value="${i}" checked>${s}</label>`).join('')}</div>
 <div class="ctl"><label for="ssExisting">Original supplied monitoring sites</label><select id="ssExisting"><option value="all">Eligible alongside new faces</option><option value="exclude">Exclude from candidate pool</option><option value="only">Only original seven sites</option></select></div>
 ${input('ssInclude', 'Included candidate Face IDs · optional allowlist', '', 'text')}${input('ssApproved', 'User-approved Face IDs', '', 'text')}
 <label class="note"><input id="ssApprovedOnly" type="checkbox"> Restrict to manually approved faces</label>
 ${input('ssLocked', 'Locked Face IDs · count toward budget', '', 'text')}${input('ssExcluded', 'Excluded Face IDs', '', 'text')}
 <div class="ctl"><label for="ssLockOriginal">Lock an original supplied site</label><select id="ssLockOriginal"><option value="">Select original site</option></select><button id="ssLockOriginalAdd">Add original-site lock</button></div>
 <div class="pair">${input('ssSeparation', 'Minimum centroid separation', 0, 'number', 'min="0" step="any"')}${input('ssMaxOrientation', 'Maximum sites per orientation', 6, 'number', 'min="1" step="1"')}</div>
 ${input('ssRequiredOrientations', 'Required orientation group IDs', '', 'text')}
 <p id="ssDistanceNote" class="note"></p>
 </details>
 <details><summary>Controls, research roles & design criterion</summary>
 <div class="pair">${input('ssControls', 'Control sites', 1, 'number', 'min="0" step="1"')}<div class="ctl"><label for="ssControlType">Control definition</label><select id="ssControlType"><option value="positive">Low positive exposure · bottom 20% area</option><option value="zeroWDR">Separate zero-WDR model diagnostic</option></select></div></div>
 <label class="note"><input id="ssControlMatch" type="checkbox" checked> Prefer orientation/elevation match to high-exposure selected sites</label>
 ${input('ssControlTolerance', 'Control elevation match tolerance', 0, 'number', 'min="0" step="any"')}
 <p class="note">A/B/C reserve the requested controls. D uses the explicit role counts below; its control count must agree. Zero WDR is a model assumption, not a confirmed dry physical surface. Controls are not automatically low-risk surfaces.</p>
 <div class="ss-grid3">${Object.keys(roles)
   .map((k) =>
     input(
       'ssRole' + k,
       roles[k] + ' count',
       k === 'parameter' ? 2 : 1,
       'number',
       'min="0" step="1"',
     ),
   )
   .join('')}</div>
 <div class="ss-grid3">${input('ssWeightPriority', 'B · priority weight', 0.5, 'number', 'min="0" step="any"')}${input('ssWeightDistance', 'B · distance weight', 0.35, 'number', 'min="0" step="any"')}${input('ssWeightOrientation', 'B · new orientation weight', 0.15, 'number', 'min="0" step="any"')}</div>
 ${input('ssLambda', 'C/D regularization λ', 0.000001, 'number', 'min="0" step="any"')}
 <p id="ssCriterion" class="note">A ranks priority. B uses normalized weighted priority, nearest-selected distance / original bounding-box diagonal and inverse selected-orientation count (1 / (1 + count)). C greedily maximizes incremental log det(H+λI); H=Σggᵀ. D allocates exposure/climate/parameter/solar/control roles. Every method respects the same hard constraints, uses deterministic Face ID ties and is a greedy heuristic, not a global optimum.</p>
 </details>
 <div class="ctl"><label for="ssView">Selection map</label><select id="ssView"><option value="priority">Existing dynamic priority</option><option value="agreement">Strategy agreement count · 0–5</option><option value="eligibility">Candidate eligibility</option><option value="sites">Proposed monitoring locations</option><option value="roles">Research roles</option><option value="response">Parameter-response complementarity</option></select></div>
 <button id="ssGenerate" class="primary" disabled>Generate proposal</button><button id="ssCompare" disabled>Compare methods</button><button id="ssCancel" disabled>Cancel selection</button><button id="ssClear" disabled>Clear proposal</button>
 <p id="ssStatus" class="note" role="status">Waiting for completed compatible V7.2 source arrays.</p><p id="ssPerformance" class="note"></p>
 <div id="ssFilters"></div>
 <details><summary>Five-strategy overlap · original area</summary><div id="ssOverlap"></div><p class="note">Jaccard = intersection area / union area. Empty union is unavailable. Agreement between exploratory weighting strategies is not statistical confidence.</p></details>
 <div id="ssComparison"></div><div id="ssPlanSummary"></div><div id="ssPlanTable"></div>
 <details id="ssManualPanel"><summary>Inspect, revise & annotate a face</summary>
 ${input('ssManualFace', 'Original Face ID', '', 'number', 'min="0" max="29467" step="1"')}
 <button id="ssInspect">Inspect face</button><button id="ssAdd">Add eligible face</button><button id="ssLock">Lock face</button><button id="ssUnlock">Unlock face</button><button id="ssRemove">Remove proposal face</button><button id="ssExclude">Exclude face</button><button id="ssRegenerate">Regenerate remaining</button>
 <p class="note">Locks retain selected locations during regeneration. Removing a location creates an explicitly partial plan; no hard constraint is silently relaxed. Adding a location requires available budget and valid separation, orientation and eligibility.</p>
 <div id="ssFaceDetails"></div><svg id="ssResponseChart" viewBox="0 0 300 170" role="img" aria-label="Signed scaled alpha beta response vectors"></svg>
 ${input('ssAccessibility', 'Accessibility · user annotation', '', 'text')}${input('ssMaterial', 'Surface material · user annotation', '', 'text')}${input('ssContact', 'Sensor contact suitability · user annotation', '', 'text')}${input('ssObstructions', 'Obstructions · user annotation', '', 'text')}${input('ssRestrictions', 'Installation restrictions · user annotation', '', 'text')}
 <div class="ctl"><label for="ssNotes">Field verification notes · user input</label><textarea id="ssNotes"></textarea></div>
 <label class="note"><input id="ssFieldVerified" type="checkbox"> I explicitly confirm this face was field verified</label><button id="ssSaveAnnotation">Save face annotation</button>
 </details>
 <button id="ssExportJSON" disabled>Export plan JSON</button><button id="ssExportCSV" disabled>Export plan CSV</button><button id="ssExportObservations">Empty observation template</button>
 <p class="note">Signed finite differences use α 0.10/0.20 and β 0.15/0.25 at threshold 0.40, divided by 0.10. Each axis is scaled by its original-area weighted RMS over all valid original faces, fixed for this analysis. Threshold response remains separate. Regularization does not conceal singular H; these proxies do not prove parameter identifiability without an observation model, measurement covariance and material mapping.</p>
 <p class="note">No sensor measurements, physical accessibility assessment, material calibration, completed experiment or deterioration prediction is supplied. These climate-model realizations are not observed meteorology. Original imported six-experiment Monitoring Priority and all seven supplied sites remain unchanged. JSON/CSV contain proposed locations and user statements; the separate observation template contains no invented values.</p>`;
    $('dynamicPriorityPanel').after(panel);
    const state = {
      context: null,
      source: null,
      sourceIdentity: null,
      signature: null,
      plan: null,
      comparisons: null,
      active: false,
      busy: false,
      job: 0,
      worker: null,
      workerReady: false,
      requests: 0,
      performance: [],
      annotations: {},
      lastExport: null,
      planId: null,
      createdAt: null,
      markers: null,
      markerRecords: [],
      filter: null,
      error: null,
    };
    const status = (t) => {
      $('ssStatus').textContent = t;
    };
    const ids = (id) => {
      const raw = $(id).value.trim();
      if (!raw) return [];
      const a = raw.split(/[\s,;]+/).map(Number);
      if (a.some((x) => !Number.isInteger(x) || x < 0 || x >= state.context?.n))
        throw Error('Invalid original Face ID in ' + $(id).previousElementSibling.textContent);
      return [...new Set(a)];
    };
    const finite = (id) => {
      const v = $(id).valueAsNumber;
      if (!Number.isFinite(v)) throw Error('A finite number is required: ' + id);
      return v;
    };
    const list = (id) =>
      $(id).value.trim()
        ? $(id)
            .value.trim()
            .split(/[\s,;]+/)
            .map((x) => {
              if (!/^\d+$/.test(x)) throw Error('Orientation group IDs must be integers');
              return Number(x);
            })
        : [];
    function constraints() {
      if (!state.context) throw Error('Complete a compatible V7.2 analysis first');
      return {
        ...SiteSelection.defaults(state.context),
        budget: finite('ssBudget'),
        minSeparation: finite('ssSeparation'),
        maxPerOrientation: finite('ssMaxOrientation'),
        requiredOrientations: list('ssRequiredOrientations'),
        allowedOrientations: [...$('ssOrientations').querySelectorAll('input:checked')].map((e) =>
          Number(e.value),
        ),
        elevationMin: finite('ssElevationMin'),
        elevationMax: finite('ssElevationMax'),
        minFaceArea: finite('ssMinArea'),
        minPriority: finite('ssMinPriority'),
        priorityClasses: [...$('ssClasses').querySelectorAll('input:checked')].map((e) =>
          Number(e.value),
        ),
        includeIDs: ids('ssInclude'),
        approvedIDs: ids('ssApproved'),
        approvedOnly: $('ssApprovedOnly').checked,
        lockedIDs: ids('ssLocked'),
        excludedIDs: ids('ssExcluded'),
        existing: $('ssExisting').value,
        controlCount: finite('ssControls'),
        controlType: $('ssControlType').value,
        controlMatch: $('ssControlMatch').checked,
        controlElevationTolerance: finite('ssControlTolerance'),
        roleCounts: Object.fromEntries(Object.keys(roles).map((k) => [k, finite('ssRole' + k)])),
        spatialWeights: {
          priority: finite('ssWeightPriority'),
          distance: finite('ssWeightDistance'),
          orientation: finite('ssWeightOrientation'),
        },
        lambda: finite('ssLambda'),
        annotations: structuredClone(state.annotations),
      };
    }
    function buttons() {
      for (const id of ['ssGenerate', 'ssCompare', 'ssClear'])
        $(id).disabled = !state.context || state.busy;
      for (const id of ['ssExportJSON', 'ssExportCSV']) $(id).disabled = !state.plan || state.busy;
      $('ssCancel').disabled = !state.busy;
    }
    function dropMarkers() {
      if (!state.markers) return;
      env.dispose(state.markers);
      state.markers = null;
      state.markerRecords = [];
    }
    function cancel(message = 'Selection cancelled; no partial asynchronous result applied.') {
      state.job++;
      if (state.worker) state.worker.terminate();
      state.worker = null;
      state.workerReady = false;
      state.busy = false;
      buttons();
      if (message) status(message);
    }
    function invalidate(
      message = 'V7.2 source changed or is unavailable; prior proposal invalidated.',
    ) {
      const had = !!state.context || !!state.plan;
      cancel('');
      dropMarkers();
      state.context = null;
      state.source = null;
      state.sourceIdentity = null;
      state.signature = null;
      state.plan = null;
      state.comparisons = null;
      state.active = false;
      state.filter = null;
      state.planId = null;
      state.createdAt = null;
      $('ssPlanTable').replaceChildren();
      $('ssPlanSummary').replaceChildren();
      $('ssComparison').replaceChildren();
      $('ssFilters').replaceChildren();
      $('ssOverlap').replaceChildren();
      $('ssFaceDetails').replaceChildren();
      $('ssResponseChart').replaceChildren();
      $('ssSource').textContent = 'A completed compatible V7.2 analysis is required.';
      buttons();
      if (had || message) status(message);
    }
    function synchronize() {
      const s = env.source();
      if (!s) {
        if (state.context) invalidate();
        return;
      }
      if (s.error) {
        invalidate(s.error + '; V7.3 cannot use rejected or stale controls.');
        return;
      }
      const signature = JSON.stringify({
        source: s.result.sig,
        metric: s.result.q.metric,
        weights: s.composed.weights,
        targets: s.composed.classification.targets,
        geometry: s.data.metadata.mesh_id,
      });
      if (state.signature === signature && state.sourceIdentity === s.result) return;
      invalidate('Compatible source refreshed; old proposal cleared.');
      try {
        const q = s.result.q,
          m = s.result.metrics[q.metric],
          p = s.composed;
        const strategies = Object.entries(s.presets).map(([key, w]) => ({
          name: key,
          classes: env.compose(
            m.normalized,
            s.data.geometry.face_areas,
            w,
            p.classification.targets.highest,
            p.classification.targets.elevated,
          ).classes,
        }));
        const payload = {
          completed: true,
          spatial: s.data,
          metric: q.metric,
          raw: m.raw,
          normalized: m.normalized,
          sourceContext: m.context,
          priority: p.priority,
          classes: p.classes,
          contributions: p.contributions,
          weights: p.weights,
          strategies,
          sourceSignature: signature,
          sourceConfig: {
            ...q,
            alpha: 0.15,
            beta: 0.2,
            threshold: 0.4,
            description: s.description,
            sourceSignatures: s.result.sources,
          },
          thresholdEvents: s.result.thresholdEvents,
          baselineMetrics: Object.fromEntries(
            Object.entries(s.result.metrics).map(([k, v]) => [k, v.context.parameterBaseline]),
          ),
        };
        state.context = SiteSelection.buildContext(payload);
        state.source = payload;
        state.sourceIdentity = s.result;
        state.signature = signature;
        state.active = false;
        const c = SiteSelection.defaults(state.context);
        setDefaults(c, s.data);
        $('ssSource').textContent =
          'Compatible completed V7.2 source · ' +
          s.description +
          ' · ' +
          q.metric +
          ' · normalized E/C/P/S weights ' +
          p.weights.map((v) => num(v, 4)).join(' / ') +
          '. Site-only operations use no climate simulation requests.';
        showOverlap();
        buttons();
        updateFilters();
        status(
          'Ready · generate a proposal or compare all four methods. No climate simulation is needed.',
        );
      } catch (e) {
        state.context = null;
        state.error = e.message;
        status('Site selection unavailable: ' + e.message);
        buttons();
      }
    }
    function setDefaults(c, data) {
      const fields = {
        ssBudget: c.budget,
        ssElevationMin: c.elevationMin,
        ssElevationMax: c.elevationMax,
        ssSeparation: c.minSeparation,
        ssMaxOrientation: c.maxPerOrientation,
        ssControlTolerance: c.controlElevationTolerance,
      };
      for (const [id, v] of Object.entries(fields)) $(id).value = v;
      for (const id of [
        'ssInclude',
        'ssApproved',
        'ssLocked',
        'ssExcluded',
        'ssRequiredOrientations',
      ])
        $(id).value = '';
      $('ssOrientations').innerHTML = c.allowedOrientations
        .map(
          (g) =>
            `<label><input type="checkbox" value="${esc(g)}" checked>${esc(env.orientation(g))} (${esc(g)})</label>`,
        )
        .join('');
      $('ssLockOriginal').innerHTML =
        '<option value="">Select original site</option>' +
        data.monitoring_sites
          .map((s) => `<option value="${s.face_id}">${esc(s.label)} · ${s.face_id}</option>`)
          .join('');
      const units = /feet|foot|ft/i.test(data.metadata.model_units || '')
        ? 'ft'
        : 'source model units (physical units unknown)';
      $('ssDistanceNote').textContent =
        `Original ${data.metadata.coordinate_system || 'unknown coordinate system'}; distance/elevation in ${units}; original area in ${units === 'ft' ? 'ft²' : 'source area units'}. Default spacing = 0.03 × original analysis vertex-bounding-box diagonal (${num(c.minSeparation / 0.03, 6)} ${units}). Euclidean centroid distance, not façade geodesic distance, walking route or physical sensor clearance. Orientations use supplied groups; unknown stays unknown. All seven original sites are not automatically field verified.`;
    }
    function rows(target, items) {
      const t = document.createElement('table');
      for (const [a, b] of items) {
        const tr = t.insertRow();
        tr.insertCell().textContent = a;
        tr.insertCell().textContent = String(b);
      }
      $(target).replaceChildren(t);
    }
    function showOverlap() {
      const o = state.context.overlap,
        names = o.names;
      let html =
        '<table class="ss-matrix"><caption>Original-area Jaccard overlap · %</caption><thead><tr><th>Strategy</th>' +
        names.map((n) => '<th>' + esc(n.slice(0, 5)) + '</th>').join('') +
        '</tr></thead><tbody>';
      for (let a = 0; a < 5; a++) {
        html += '<tr><th>' + esc(names[a].slice(0, 6)) + '</th>';
        for (let b = 0; b < 5; b++) {
          const v = o.matrix[a][b];
          html +=
            '<td title="Intersection ' +
            v.intersectionArea +
            '; union ' +
            v.unionArea +
            ' original area">' +
            (v.jaccard === null ? 'N/A' : num(100 * v.jaccard, 2)) +
            '</td>';
        }
        html += '</tr>';
      }
      html +=
        '</tbody></table><p class="note">Actual highest-priority original area: ' +
        names
          .map(
            (n, i) =>
              n + ' ' + num(o.strategyArea[i], 3) + ' (' + num(o.strategyAreaPercent[i], 3) + '%)',
          )
          .join('; ') +
        '.</p><p class="note">Area selected by exactly 0–5 strategies: ' +
        o.exactArea
          .map((v, i) => i + ': ' + num(v, 3) + ' / ' + num(o.exactAreaPercent[i], 3) + '%')
          .join('; ') +
        '. Common to all five: ' +
        num(o.commonAllArea, 6) +
        '.</p><details><summary>Pairwise intersection / union original areas</summary><table>' +
        o.matrix
          .flatMap((r, a) =>
            r.map(
              (v, b) =>
                '<tr><td>' +
                esc(names[a] + ' / ' + names[b]) +
                '</td><td>' +
                num(v.intersectionArea, 6) +
                ' / ' +
                num(v.unionArea, 6) +
                '</td></tr>',
            ),
          )
          .join('') +
        '</table></details>';
      $('ssOverlap').innerHTML = html;
      state.overlap = o;
    }
    function updateFilters() {
      if (!state.context) return;
      try {
        const c = constraints();
        state.filter = SiteSelection.filter(state.context, c);
        renderFilters();
        if (state.active) paint();
      } catch (e) {
        status('Constraints rejected: ' + e.message);
        state.error = e.message;
      }
    }
    function renderFilters() {
      const f = state.filter;
      if (!f) return;
      let stages = f.stages || f.counts || f.audit || [];
      if (!Array.isArray(stages))
        stages = Object.entries(stages).map(([name, count]) => ({ name, count }));
      const list = stages.map((v) =>
        Array.isArray(v)
          ? v
          : [
              v.name || v.filter || v.stage,
              v.before !== undefined
                ? `${v.before} → ${v.after} (−${v.removed})`
                : (v.after ?? v.count ?? v.remaining),
            ],
      );
      rows('ssFilters', [
        ['Candidate filter counts · every stage', 'Original face count → eligible'],
        ...list.map(([a, b]) => [a, String(b)]),
        [
          'Eligibility / field feasibility',
          'Computational eligibility does not establish field feasibility.',
        ],
      ]);
    }
    function launch(type, action) {
      try {
        if (!state.context || env.source()?.result !== state.sourceIdentity)
          throw Error('Source unavailable or stale; complete V7.2 again');
        const c = constraints();
        SiteSelection.filter(state.context, c);
        state.error = null;
        state.active = true;
        cancel('');
        state.busy = true;
        buttons();
        const id = ++state.job,
          signature = state.signature,
          started = performance.now();
        const w = new Worker('site-selection-worker.js');
        state.worker = w;
        state.requests++;
        w.onerror = (e) => {
          if (id !== state.job) return;
          state.busy = false;
          state.error = e.message;
          status('Selection failed: ' + e.message);
          w.terminate();
          state.worker = null;
          state.workerReady = false;
          buttons();
        };
        w.onmessage = (e) => {
          const m = e.data;
          if (id !== state.job || signature !== state.signature) return;
          if (m.error) {
            state.busy = false;
            state.error = m.error;
            status('Selection rejected: ' + m.error);
            buttons();
            w.terminate();
            state.worker = null;
            return;
          }
          if (m.type === 'init') {
            state.workerReady = true;
            w.postMessage({
              type,
              id,
              signature,
              constraints: c,
              method: $('ssMethod').value,
              plan: state.plan,
              action,
            });
            return;
          }
          state.busy = false;
          const elapsedMs = performance.now() - started;
          state.performance.push({
            operation: type,
            wallMs: elapsedMs,
            workerMs: m.elapsedMs,
            sourceSignature: signature,
          });
          state.performance = state.performance.slice(-30);
          if (type !== 'compare') {
            state.comparisons = null;
            $('ssComparison').replaceChildren();
          }
          if (type === 'compare') {
            state.comparisons = m.value;
            state.plan = m.value[$('ssMethod').value];
          } else state.plan = m.value;
          state.planId =
            state.planId ||
            'avery-v73-' +
              new Date().toISOString().replace(/[-:.]/g, '') +
              '-' +
              Math.random().toString(36).slice(2, 7);
          state.createdAt = state.createdAt || new Date().toISOString();
          state.filter = state.plan.filter;
          state.error = null;
          for (const [field, key] of [
            ['ssLocked', 'lockedIDs'],
            ['ssExcluded', 'excludedIDs'],
          ])
            $(field).value = state.plan.constraints[key].join(', ');
          render();
          buttons();
          $('ssPerformance').textContent =
            `Last ${type}: ${num(elapsedMs, 2)} ms wall / ${num(m.elapsedMs, 2)} ms selection worker. Full eligible candidate pool; no dense face-distance matrix, no climate or annual-history simulation requested. Worker source copy is released after each operation; source arrays remain unchanged.`;
          w.terminate();
          state.worker = null;
        };
        status('Computing deterministic selection in a separate selection-only worker…');
        w.postMessage({ type: 'init', id, source: state.source });
      } catch (e) {
        cancel('');
        state.error = e.message;
        status('Selection rejected: ' + e.message);
        buttons();
      }
    }
    function render() {
      if (!state.context) return;
      state.active = true;
      renderFilters();
      renderPlan();
      renderComparison();
      paint();
      if (env.selected() >= 0) inspect(env.selected());
    }
    function siteIDs(p = state.plan) {
      return p?.ids || p?.sites?.map((s) => s.faceId ?? s.face_id) || [];
    }
    function issueText(p) {
      return (p?.issues || [])
        .map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))
        .join(' · ');
    }
    function planStats(p) {
      return p.statistics || {};
    }
    function summaryRows(p) {
      const s = p.statistics,
        d = s.responses,
        u = state.context.units;
      const pairs = (values) =>
        Object.entries(values)
          .map(([k, v]) => k + ': ' + num(v, 6))
          .join(' / ');
      const matrix = d.H.map((r) => r.map((x) => num(x, 8)).join(', ')).join(' ; ');
      const alternatives = p.regularizationSensitivity || d.regularizationDiagnostics;
      return [
        ['Priority · site mean / minimum', num(s.meanPriority, 8) + ' / ' + num(s.minPriority, 8)],
        [
          'Orientation coverage / counts',
          s.orientationCoverage.map((x) => env.orientation(x)).join('; ') +
            ' · ' +
            pairs(s.orientations),
        ],
        [
          'Pairwise distance · minimum / mean',
          num(s.minPairwiseDistance, 6) + ' / ' + num(s.meanPairwiseDistance, 6) + ' ' + u,
        ],
        [
          'Elevation bands · low / middle / high',
          s.elevationBands.join(' / ') + ' sites · equal thirds of original bounding-box Z range',
        ],
        ['Raw component site means', pairs(s.meanRaw)],
        ['Normalized component site means', pairs(s.meanNormalized)],
        ['Primary role counts', pairs(s.primaryRoles)],
        ['Unregularized H', matrix],
        ['Unregularized determinant', num(d.determinant, 10)],
        ['Eigenvalues · largest / smallest', d.eigenvalues.map((x) => num(x, 10)).join(' / ')],
        [
          'Numerical rank / condition number',
          d.numericalRank +
            ' / ' +
            (d.conditionNumber === null
              ? 'Unavailable · singular or numerically rank deficient'
              : num(d.conditionNumber, 6)),
        ],
        [
          'Regularized log determinant',
          num(d.regularizedLogDet, 10) + ' · λ ' + p.constraints.lambda,
        ],
        [
          'Response-vector diversity',
          num(d.meanPairwiseSignedResponseAngleDegrees, 6) +
            '° mean pairwise signed angle · ' +
            d.responseAnglePairs +
            ' nonzero-vector pairs',
        ],
        [
          'Fixed all-face area RMS',
          'α ' + num(d.scaling.alpha, 8) + ' / β ' + num(d.scaling.beta, 8),
        ],
        [
          'λ alternatives',
          alternatives
            .map(
              (x) =>
                'λ ' +
                x.lambda +
                ': log det ' +
                num(x.regularizedLogDet, 8) +
                (x.ids ? ' · faces ' + x.ids.join(', ') : ' · same selected set'),
            )
            .join('; '),
        ],
        [
          'Selection sequence / marginal gains',
          p.sequence
            .map((x) => x.order + ': F' + x.faceId + ' · Δ log det ' + num(x.marginalGain, 8))
            .join('; '),
        ],
        [
          'Hard constraint violations',
          p.hardConstraintViolations?.length
            ? JSON.stringify(p.hardConstraintViolations)
            : 'None among returned locations',
        ],
        [
          'Warnings / unmet allocations',
          [...(p.warnings || []), ...(p.issues || [])].join(' · ') || 'None',
        ],
      ];
    }
    function renderPlan() {
      const p = state.plan;
      if (!p) {
        $('ssPlanTable').replaceChildren();
        $('ssPlanSummary').replaceChildren();
        return;
      }
      const selected = siteIDs(),
        s = p.statistics || {};
      rows('ssPlanSummary', [
        ['Method', methods[p.method] || p.method],
        ['Selected / requested', selected.length + ' / ' + p.constraints.budget],
        [
          'Feasibility',
          p.feasible ? 'Requested constraints satisfied' : 'Partial or infeasible: ' + issueText(p),
        ],
        ['Summaries', 'Selected locations use equal site weights, not face-area weights.'],
        ['Selected original Face IDs', selected.join(', ')],
        ...summaryRows(p),
        [
          'Field verification',
          'Every proposed location is unverified unless explicitly confirmed by user annotation.',
        ],
      ]);
      $('ssPlanTable').replaceChildren();
      for (let index = 0; index < selected.length; index++) {
        const face = selected[index],
          record =
            p.sites?.find((x) => (x.faceId ?? x.face_id ?? x.id) === face) ||
            p.sequence?.[index] ||
            {},
          xyz = state.source.spatial.geometry.face_centers.slice(face * 3, face * 3 + 3),
          orientation = state.source.spatial.face_data.orientation_ids[face],
          r = record.primaryRole || record.role || p.sequence?.[index]?.role || 'priority';
        const block = document.createElement('div');
        block.className = 'ss-card';
        const head = document.createElement('strong');
        head.textContent = `Site F${face} · selection ${index + 1}`;
        block.append(head);
        const t = document.createElement('table');
        const items = [
          [
            'Orientation / original XYZ',
            env.orientation(orientation) + ' · ' + xyz.map((x) => num(x, 4)).join(', '),
          ],
          ['Primary / secondary roles', r + ' / ' + JSON.stringify(record.secondaryRoles || [])],
          [
            'Dynamic priority / class',
            num(state.source.priority[face], 8) + ' / ' + state.source.classes[face],
          ],
          [
            'E/C/P/S · raw',
            D.map(
              (k) =>
                k +
                ' ' +
                num(state.source.raw[k][face], 6) +
                (state.source.metric === 'persistence'
                  ? k === 'E'
                    ? '%'
                    : ' pp'
                  : state.source.metric === 'longest'
                    ? ' days'
                    : ' index'),
            ).join(' / '),
          ],
          [
            'E/C/P/S · normalized',
            D.map((k) => num(state.source.normalized[k][face], 6)).join(' / '),
          ],
          [
            'Signed α / β proxies',
            response(face)
              .raw.map((x) => num(x, 6))
              .join(' / '),
          ],
          [
            'Selection reason',
            record.reason ||
              record.rationale ||
              record.selectionReason ||
              p.sequence?.[index]?.reason ||
              'Deterministic constrained ' + p.method + ' selection',
          ],
          [
            'Original / locked / approved',
            String(state.source.spatial.monitoring_sites.some((s) => s.face_id === face)) +
              ' / ' +
              p.constraints.lockedIDs.includes(face) +
              ' / ' +
              p.constraints.approvedIDs.includes(face),
          ],
          [
            'Field feasibility',
            state.annotations[face]?.fieldVerified
              ? 'Field verified · explicit user statement'
              : 'Unknown · physical field verification required',
          ],
        ];
        for (const [a, b] of items) {
          let tr = t.insertRow();
          tr.insertCell().textContent = a;
          tr.insertCell().textContent = b;
        }
        block.append(t);
        for (const [text, action] of [
          ['Inspect', 'inspect'],
          ['Lock', 'lock'],
          ['Unlock', 'unlock'],
          ['Remove', 'remove'],
          ['Exclude', 'exclude'],
        ]) {
          const b = document.createElement('button');
          b.textContent = text;
          b.dataset.face = face;
          b.dataset.action = action;
          b.onclick = () => {
            $('ssManualFace').value = face;
            if (action === 'inspect') env.inspect(face, false);
            else manual(action);
          };
          block.append(b);
        }
        $('ssPlanTable').append(block);
      }
      status(
        `${selected.length}/${p.constraints.budget} proposed locations · ${methods[p.method]}. ${issueText(p) || 'All hard constraints satisfied.'} Physical field verification remains required.`,
      );
    }
    function renderComparison() {
      if (!state.comparisons) return;
      $('ssComparison').replaceChildren();
      for (const [key, p] of Object.entries(state.comparisons)) {
        const block = document.createElement('details'),
          summary = document.createElement('summary');
        summary.textContent = key + ' · ' + methods[key] + ' · ' + siteIDs(p).length + ' sites';
        block.append(summary);
        const t = document.createElement('table');
        for (const [a, b] of [
          ['Original Face IDs', siteIDs(p).join(', ')],
          ...summaryRows(p),
          ['Unmet constraints / roles', issueText(p) || 'None'],
        ]) {
          const tr = t.insertRow();
          tr.insertCell().textContent = a;
          tr.insertCell().textContent = b;
        }
        const b = document.createElement('button');
        b.textContent = 'Display this method';
        b.dataset.method = key;
        b.onclick = () => {
          state.plan = p;
          $('ssMethod').value = key;
          render();
        };
        block.append(t, b);
        $('ssComparison').append(block);
      }
    }
    function response(face) {
      const c = state.source.sourceContext,
        ra = (c.alphaUpper[face] - c.alphaLower[face]) / 0.1,
        rb = (c.betaUpper[face] - c.betaLower[face]) / 0.1;
      return {
        raw: [ra, rb],
        scaled: [
          state.context.responses.scaleAlpha ? ra / state.context.responses.scaleAlpha : 0,
          state.context.responses.scaleBeta ? rb / state.context.responses.scaleBeta : 0,
        ],
      };
    }
    function inspect(face) {
      if (!state.context) return;
      $('ssManualFace').value = face;
      const s = state.source,
        c = s.sourceContext,
        xy = s.spatial.geometry.face_centers.slice(face * 3, face * 3 + 3),
        r = response(face),
        p = state.plan,
        eligible = state.filter?.ids?.includes(face) ?? false;
      const membership = s.strategies.filter((v) => v.classes[face] === 3).map((v) => v.name);
      rows('ssFaceDetails', [
        ['Original Face ID', face],
        [
          'Original / display XYZ',
          xy.map((x) => num(x, 6)).join(', ') +
            ' / ' +
            env
              .display(xy)
              .map((x) => num(x, 6))
              .join(', '),
        ],
        ['Original orientation', env.orientation(s.spatial.face_data.orientation_ids[face])],
        [
          'Computational / field status',
          (ids('ssExcluded').includes(face)
            ? 'User-excluded'
            : eligible
              ? 'Computationally eligible'
              : 'Unavailable under current filters') +
            ' / ' +
            (state.annotations[face]?.fieldVerified
              ? 'Field verified · explicit user input'
              : ids('ssApproved').includes(face)
                ? 'User-approved; physical feasibility unknown'
                : 'Field feasibility unknown'),
        ],
        ['Five-strategy highest membership', membership.join(', ') || 'None'],
        ['Signed gα / gβ', r.raw.map((x) => num(x, 8)).join(' / ')],
        ['Scaled gα / gβ', r.scaled.map((x) => num(x, 8)).join(' / ')],
        [
          'Reference / future exposure',
          num(s.raw.E[face], 6) + ' / ' + num(c.futureExposure[face], 6),
        ],
        [
          'Threshold 0.30 / 0.40 / 0.50',
          num(c.thresholdLowValue[face], 6) +
            ' / ' +
            num(c.parameterBaseline[face], 6) +
            ' / ' +
            num(c.thresholdHighValue[face], 6),
        ],
        [
          'Baseline all four annual metrics',
          Object.entries(s.baselineMetrics)
            .map(([k, v]) => k + ': ' + num(v[face], 6))
            .join(' · '),
        ],
        [
          'Current signed response scaling',
          'α RMS ' +
            num(state.context.responses.scaleAlpha, 8) +
            ' / β RMS ' +
            num(state.context.responses.scaleBeta, 8) +
            '; fixed over all original faces',
        ],
      ]);
      const a = state.annotations[face] || {};
      for (const [id, key] of [
        ['ssAccessibility', 'accessibility'],
        ['ssMaterial', 'material'],
        ['ssContact', 'contactSuitability'],
        ['ssObstructions', 'obstructions'],
        ['ssRestrictions', 'installationRestrictions'],
        ['ssNotes', 'notes'],
      ])
        $(id).value = a[key] || '';
      $('ssFieldVerified').checked = !!a.fieldVerified;
      drawResponse(face);
    }
    function drawResponse(face) {
      const ids = [...new Set([...siteIDs(), face])],
        vectors = ids.map((i) => ({ face: i, v: response(i).scaled })),
        bound = Math.max(1, ...vectors.flatMap((x) => x.v.map(Math.abs))),
        scale = 65 / bound;
      $('ssResponseChart').innerHTML =
        '<title>Signed scaled alpha-beta response vectors; regularization does not prove identifiability</title><path d="M15 85H285M150 10V155" stroke="#c4bfb4" fill="none"/><text x="268" y="100">gα</text><text x="154" y="14">gβ</text>' +
        vectors
          .map(
            (x) =>
              `<path data-face-id="${x.face}" data-alpha="${x.v[0]}" data-beta="${x.v[1]}" d="M150 85L${150 + x.v[0] * scale} ${85 - x.v[1] * scale}" fill="none" stroke="${x.face === face ? '#b75a37' : '#587d9c'}" stroke-width="${x.face === face ? 2 : 1}"/><circle cx="${150 + x.v[0] * scale}" cy="${85 - x.v[1] * scale}" r="3" fill="${x.face === face ? '#b75a37' : '#587d9c'}"/>`,
          )
          .join('') +
        `<text x="12" y="168">Scaled axes ±${num(bound, 2)} · selected face ${face}</text>`;
    }
    function paint() {
      if (!state.active || !state.context) return;
      const c = state.context,
        s = state.source,
        view = $('ssView').value;
      let values = s.priority,
        min = 0,
        max = 1,
        colors = ['#EBEEF1', '#B5D5EB', '#6BAED6', '#3169BE', '#0F2A64'],
        label = 'Dynamic monitoring priority',
        unit = 'score';
      if (view === 'agreement') {
        values = state.overlap.count;
        max = 5;
        colors = ['#EFECE5', '#D9D6CA', '#C3C9AA', '#99AC8B', '#6D9074', '#395F55'];
        label = 'Exploratory strategy agreement';
        unit = 'of 5';
      }
      if (view === 'eligibility') {
        values = new Uint8Array(s.priority.length);
        const filter = state.filter || SiteSelection.filter(c, constraints());
        for (const id of filter.ids || []) values[id] = 1;
        for (const id of ids('ssApproved')) if (values[id]) values[id] = 2;
        for (const id of ids('ssExcluded')) values[id] = 3;
        max = 3;
        colors = ['#B5B3AE', '#B5CCD5', '#578A77', '#9B4B43'];
        label = 'Candidate eligibility · unknown / eligible / user-approved / excluded';
        unit = 'category';
      }
      if (view === 'response') {
        const H = SiteSelection.responseMatrix(c, siteIDs()),
          lambda = constraints().lambda;
        const base = SiteSelection.matrixDiagnostics(H, lambda).regularizedLogDet,
          selected = new Set(siteIDs());
        values = Float64Array.from(c.responses.alpha, (a, i) => {
          if (selected.has(i)) return 0;
          const b = c.responses.beta[i];
          return Math.max(
            0,
            SiteSelection.matrixDiagnostics(
              [
                [H[0][0] + a * a, H[0][1] + a * b],
                [H[0][1] + a * b, H[1][1] + b * b],
              ],
              lambda,
            ).regularizedLogDet - base,
          );
        });
        max = 40;
        colors = ['#EBEEF1', '#B5D5EB', '#6BAED6', '#3169BE', '#0F2A64'];
        label = 'Marginal scaled-response log determinant gain';
        unit = 'log determinant gain';
      }
      if (view === 'sites' || view === 'roles') {
        values = new Uint8Array(s.priority.length);
        max = view === 'sites' ? 1 : 9;
        colors =
          view === 'sites'
            ? ['#D3D0C8', '#ac5b3f']
            : [
                '#D3D0C8',
                '#ac5b3f',
                '#587b9e',
                '#7c648e',
                '#c29643',
                '#357e73',
                '#bb673e',
                '#283d52',
                '#7b8b75',
                '#9b8771',
              ];
        for (const id of siteIDs())
          values[id] =
            view === 'sites'
              ? 1
              : ({
                  exposure: 1,
                  climate: 2,
                  parameter: 3,
                  solar: 4,
                  control: 5,
                  priority: 6,
                  locked: 7,
                  'orientation-coverage': 8,
                  manual: 9,
                }[siteRole(id)] ?? 9);
        label = view === 'sites' ? 'Proposed monitoring locations' : 'Primary research roles';
        unit = 'category';
      }
      env.paint(values, { label, min, max, unit, colors });
      $('resultContext').textContent =
        'Monitoring Site Selection V7.3 · ' +
        label +
        ' · ' +
        state.source.metric +
        ' · ' +
        state.source.sourceConfig.description;
      $('legendNote').textContent =
        (view === 'agreement'
          ? 'Count of exploratory strategies, not confidence. '
          : view === 'eligibility'
            ? 'Gray excluded/unavailable, pale eligible with unknown field feasibility, green user-approved, red explicitly excluded. '
            : view === 'roles'
              ? 'Categories 0 unselected / 1 exposure / 2 climate / 3 parameter / 4 solar / 5 control / 6 priority / 7 locked / 8 orientation coverage / 9 manual. '
              : view === 'response'
                ? 'Fixed 0–40 log-gain scale; selected faces are zero because duplicate sites are not allowed. Incremental gain relative to the current selected H and entered λ; not calibrated information gain or parameter identifiability. '
                : '') +
        state.source.sourceConfig.description +
        ' · ' +
        state.source.metric +
        '. Camera unchanged. All proposed locations require field verification.';
      drawMarkers();
    }
    function siteRole(face) {
      const p = state.plan;
      const r =
        p?.sites?.find((x) => (x.faceId ?? x.face_id ?? x.id) === face) ||
        p?.sequence?.find((x) => (x.faceId ?? x.face_id ?? x.id) === face);
      return r?.primaryRole || r?.role || 'priority';
    }
    function drawMarkers() {
      dropMarkers();
      const p = state.plan;
      if (!p || !state.active || !siteIDs().length) return;
      const T = global.THREE,
        g = new T.Group(),
        radius = (state.context.diagonal || 212) * 0.0075;
      const sharedGeo = new T.OctahedronGeometry(radius, 0),
        sharedRing = new T.TorusGeometry(radius * 1.6, radius * 0.16, 5, 16);
      const materials = new Map();
      function mat(color, wire = false) {
        const key = color + '|' + wire;
        if (!materials.has(key))
          materials.set(
            key,
            new T.MeshBasicMaterial({
              color,
              depthTest: false,
              wireframe: wire,
              transparent: true,
              opacity: 0.95,
            }),
          );
        return materials.get(key);
      }
      for (const face of siteIDs()) {
        const role = siteRole(face),
          locked = p.constraints.lockedIDs.includes(face),
          control = role === 'control',
          color = locked ? '#283d52' : roleColors[role] || '#bb673e';
        const marker = new T.Mesh(sharedGeo, mat(color));
        marker.position.set(
          ...env.display(state.source.spatial.geometry.face_centers.slice(face * 3, face * 3 + 3)),
        );
        marker.renderOrder = 30;
        marker.userData.face = face;
        g.add(marker);
        if (
          locked ||
          control ||
          state.source.spatial.monitoring_sites.some((x) => x.face_id === face)
        ) {
          const ring = new T.Mesh(
            sharedRing,
            mat(
              state.source.spatial.monitoring_sites.some((x) => x.face_id === face)
                ? '#8e2c48'
                : color,
            ),
          );
          ring.position.copy(marker.position);
          ring.quaternion.copy(env.camera().quaternion);
          ring.renderOrder = 31;
          ring.userData.face = face;
          g.add(ring);
        }
        state.markerRecords.push({
          faceId: face,
          color,
          radius,
          locked,
          control,
          original: state.source.spatial.monitoring_sites.some((x) => x.face_id === face),
          position: marker.position.toArray(),
          object: marker,
        });
      }
      // Shared geometries/materials are released exactly once, including when an empty plan is cleared.
      g.userData.sharedResources = {
        geometries: [sharedGeo, sharedRing],
        materials: [...materials.values()],
      };
      state.markers = g;
      g.visible = env.analysisVisible();
      env.scene().add(g);
    }
    function removeMarkerResources() {
      if (!state.markers) return;
      const g = state.markers;
      env.scene().remove(g);
      for (const x of g.userData.sharedResources.geometries) x.dispose();
      for (const x of g.userData.sharedResources.materials) x.dispose();
      state.markers = null;
      state.markerRecords = [];
    }
    // Replace generic disposal with one-time disposal for these deliberately shared resources.
    dropMarkers = removeMarkerResources;
    function hideMap() {
      state.active = false;
      dropMarkers();
    }
    function clear() {
      cancel('');
      state.plan = null;
      state.comparisons = null;
      state.planId = null;
      state.createdAt = null;
      dropMarkers();
      $('ssPlanTable').replaceChildren();
      $('ssPlanSummary').replaceChildren();
      $('ssComparison').replaceChildren();
      state.active = !!state.context;
      if (state.active) paint();
      buttons();
      status('Proposal cleared; original seven monitoring sites and V7.2 source arrays preserved.');
    }
    function appendID(field, face) {
      const a = ids(field);
      if (!a.includes(face)) a.push(face);
      $(field).value = a.join(', ');
    }
    function manual(action) {
      try {
        if (!state.context) throw Error('Complete V7.2 first');
        const face = finite('ssManualFace');
        if (!Number.isInteger(face) || face < 0 || face >= state.context.n)
          throw Error('Invalid original Face ID');
        if (action === 'lock') {
          if (state.plan && siteIDs().includes(face)) {
            launch('edit', { type: 'lock', faceId: face });
          } else {
            appendID('ssLocked', face);
            launch('select');
          }
        } else if (action === 'unlock') {
          if (state.plan && siteIDs().includes(face))
            launch('edit', { type: 'unlock', faceId: face });
          else {
            $('ssLocked').value = ids('ssLocked')
              .filter((x) => x !== face)
              .join(', ');
            updateFilters();
          }
        } else if (action === 'exclude') {
          if (state.plan) launch('edit', { type: 'exclude', faceId: face });
          else {
            appendID('ssExcluded', face);
            updateFilters();
          }
        } else if (action === 'add' || action === 'remove') {
          if (!state.plan) throw Error('Generate an initial proposal first');
          launch('edit', { type: action, faceId: face });
        } else env.inspect(face, false);
      } catch (e) {
        state.error = e.message;
        status('Manual edit rejected: ' + e.message);
      }
    }
    function annotate() {
      try {
        const face = finite('ssManualFace');
        if (!Number.isInteger(face) || face < 0 || face >= state.context.n)
          throw Error('Invalid original Face ID');
        const a = {};
        for (const [id, key] of [
          ['ssAccessibility', 'accessibility'],
          ['ssMaterial', 'material'],
          ['ssContact', 'contactSuitability'],
          ['ssObstructions', 'obstructions'],
          ['ssRestrictions', 'installationRestrictions'],
          ['ssNotes', 'notes'],
        ])
          a[key] = $(id).value;
        a.fieldVerified = $('ssFieldVerified').checked;
        state.annotations[face] = a;
        if (state.plan) launch('edit', { type: 'annotate', faceId: face, annotation: a });
        else inspect(face);
      } catch (e) {
        status('Annotation rejected: ' + e.message);
      }
    }
    function exported() {
      if (!state.plan || state.plan.sourceSignature !== state.signature)
        throw Error('A current compatible proposal is required');
      const value = SiteSelection.exportPlan(state.context, state.plan, {
        planId: state.planId,
        createdAt: state.createdAt,
        displayTransform: env.display,
      });
      state.lastExport = value;
      return value;
    }
    function download(kind) {
      try {
        let text, name, type;
        if (kind === 'observations') {
          text = SiteSelection.observationTemplate();
          name = 'avery-v73-empty-observations.csv';
          type = 'text/csv;charset=utf-8';
        } else {
          const value = exported();
          text = kind === 'json' ? JSON.stringify(value, null, 2) : SiteSelection.toCSV(value);
          name = state.planId + '.' + kind;
          type = kind === 'json' ? 'application/json' : 'text/csv;charset=utf-8';
        }
        const blob = new Blob([text], { type }),
          url = URL.createObjectURL(blob),
          a = document.createElement('a');
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch (e) {
        status('Export rejected: ' + e.message);
      }
    }
    const controlIDs = [
      'ssBudget',
      'ssMethod',
      'ssOrientations',
      'ssElevationMin',
      'ssElevationMax',
      'ssMinArea',
      'ssMinPriority',
      'ssClasses',
      'ssExisting',
      'ssInclude',
      'ssApproved',
      'ssApprovedOnly',
      'ssLocked',
      'ssExcluded',
      'ssSeparation',
      'ssMaxOrientation',
      'ssRequiredOrientations',
      'ssControls',
      'ssControlType',
      'ssControlMatch',
      'ssControlTolerance',
      'ssRoleexposure',
      'ssRoleclimate',
      'ssRoleparameter',
      'ssRolesolar',
      'ssRolecontrol',
      'ssWeightPriority',
      'ssWeightDistance',
      'ssWeightOrientation',
      'ssLambda',
    ];
    $('ssControls').addEventListener('change', () => {
      $('ssRolecontrol').value = $('ssControls').value;
    });
    $('ssRolecontrol').addEventListener('change', () => {
      $('ssControls').value = $('ssRolecontrol').value;
    });
    for (const id of controlIDs)
      $(id).addEventListener('change', () => {
        if (state.busy) cancel('Selection cancelled because constraints changed.');
        state.comparisons = null;
        if (state.plan) {
          state.plan = null;
          state.planId = null;
          state.createdAt = null;
          dropMarkers();
          $('ssPlanTable').replaceChildren();
          $('ssPlanSummary').replaceChildren();
          $('ssComparison').replaceChildren();
          status(
            'Constraints changed. Generate a new proposal; no climate simulations are required.',
          );
        }
        updateFilters();
        buttons();
      });
    $('ssGenerate').onclick = () => launch('select');
    $('ssCompare').onclick = () => launch('compare');
    $('ssCancel').onclick = () => cancel();
    $('ssClear').onclick = clear;
    $('ssView').onchange = () => {
      if (!state.context) return;
      state.active = true;
      updateFilters();
      paint();
    };
    $('ssLockOriginalAdd').onclick = () => {
      if ($('ssLockOriginal').value === '') return;
      $('ssManualFace').value = $('ssLockOriginal').value;
      manual('lock');
    };
    for (const [id, action] of [
      ['ssInspect', 'inspect'],
      ['ssAdd', 'add'],
      ['ssLock', 'lock'],
      ['ssUnlock', 'unlock'],
      ['ssRemove', 'remove'],
      ['ssExclude', 'exclude'],
    ])
      $(id).onclick = () => manual(action);
    $('ssRegenerate').onclick = () => launch('select');
    $('ssSaveAnnotation').onclick = annotate;
    $('ssExportJSON').onclick = () => download('json');
    $('ssExportCSV').onclick = () => download('csv');
    $('ssExportObservations').onclick = () => download('observations');
    let pointer = null;
    const canvas = env.canvas();
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 0) pointer = [e.clientX, e.clientY];
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!pointer) return;
      const d = Math.hypot(e.clientX - pointer[0], e.clientY - pointer[1]);
      pointer = null;
      if (d > 4 || e.button !== 0 || !state.active || !state.markers?.visible) return;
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
      const hits = ray.intersectObjects(state.markers.children, false);
      if (hits.length) env.inspect(hits[0].object.userData.face, false);
    });
    const getState = () => {
      const r = canvas.getBoundingClientRect();
      return {
        context: state.context,
        ctx: state.context,
        source: state.source,
        signature: state.signature,
        plan: state.plan,
        comparisons: state.comparisons,
        active: state.active,
        busy: state.busy,
        error: state.error,
        filter: state.filter,
        overlap: state.overlap,
        workerRequests: state.requests,
        performance: state.performance,
        lastExport: state.lastExport,
        selected: env.selected(),
        markers: state.markerRecords.map((x) => {
          const p = x.object.position.clone().project(env.camera());
          return {
            faceId: x.faceId,
            x: r.left + ((p.x + 1) * r.width) / 2,
            y: r.top + ((1 - p.y) * r.height) / 2,
            color: x.color,
            radius: x.radius,
            status: x.locked ? 'locked' : x.control ? 'control' : 'proposed',
            kind: x.locked ? 'locked' : x.control ? 'control' : 'proposed',
            radiusCss:
              (x.radius * env.canvas().getBoundingClientRect().height) /
              (2 *
                Math.tan((env.camera().fov * Math.PI) / 360) *
                x.object.position.distanceTo(env.camera().position)),
            original: x.original,
            position: x.position,
            visible: state.markers.visible && p.z >= -1 && p.z <= 1,
          };
        }),
        camera: env.camera().position.toArray(),
        target: env.target(),
        memory: env.memory(),
        sourceBuffers: state.source ? D.map((k) => state.source.normalized[k].buffer) : [],
      };
    };
    global.averySiteSelection = Object.freeze({
      getState,
      exportPlan: exported,
      constraints,
      generate: () => launch('select'),
      compare: () => launch('compare'),
    });
    return {
      synchronize,
      invalidate,
      inspect,
      hideMap,
      layers() {
        if (state.markers) state.markers.visible = state.active && env.analysisVisible();
      },
    };
  }
  global.AverySiteSelectionUI = { init };
})(globalThis);
