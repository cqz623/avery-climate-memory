// V7.3 independent mathematical fixtures and actual Avery Hall source calculations.
// SITE_SELECTION_REPORT=validation/v7.3/scientific-results.json node --test tests/site-selection.test.cjs
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const E = require('../site-selection.js');
const near = (a, b, t = 1e-10) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
const nans = (v) => v.some((x) => !Number.isFinite(x));
function fixture(overrides = {}) {
  const n = 12,
    areas = Array.from({ length: n }, (_, i) => 1 + (i % 3)),
    centers = Array.from({ length: 3 * n }, (_, k) =>
      k % 3 === 0
        ? Math.floor(k / 3) * 3
        : k % 3 === 1
          ? Math.floor(k / 3) % 2
          : Math.floor(k / 3) % 4,
    ),
    orientations = Array.from({ length: n }, (_, i) => i % 3);
  const raw = {
      E: Float64Array.from({ length: n }, (_, i) => i / 10),
      C: Float64Array.from({ length: n }, (_, i) => (n - i) / 10),
      P: Float64Array.from({ length: n }, (_, i) => (i % 4) / 10),
      S: Float64Array.from({ length: n }, (_, i) => (i % 5) / 10),
    },
    normalized = Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, Float64Array.from(v, (x) => Math.min(1, x))]),
    );
  const context = {
    alphaLower: Float64Array.from({ length: n }, (_, i) => -i * 0.01),
    alphaUpper: Float64Array.from({ length: n }, (_, i) => i * 0.02),
    betaLower: Float64Array.from({ length: n }, (_, i) => i * 0.03),
    betaUpper: Float64Array.from({ length: n }, (_, i) => -i * 0.01 + (i % 2) * 0.03),
    parameterBaseline: Float64Array.from(raw.E),
    futureExposure: Float64Array.from(raw.E, (x) => x + 0.1),
    thresholdLowValue: Float64Array.from(raw.E, (x) => x + 0.2),
    thresholdHighValue: Float64Array.from(raw.E, (x) => Math.max(0, x - 0.2)),
  };
  const priority = Float64Array.from({ length: n }, (_, i) => i / 12),
    classes = Uint8Array.from(priority, (x) => (x > 0.75 ? 3 : x > 0.5 ? 2 : x > 0 ? 1 : 0)),
    strategies = Array.from({ length: 5 }, (_, s) => ({
      name: ['Balanced', 'Exposure', 'Climate', 'Calibration', 'Solar'][s],
      classes: Uint8Array.from({ length: n }, (_, i) => ((i + s) % 5 === 0 ? 3 : 1)),
    }));
  const spatial = {
    metadata: {
      face_count: n,
      mesh_id: 'synthetic-mathematical-fixture',
      model_units: 'Feet',
      coordinate_system: 'Rhino Z-up',
    },
    geometry: { face_centers: centers, face_areas: areas },
    face_data: {
      orientation_ids: orientations,
      wdr_base: Array.from({ length: n }, (_, i) => (i === 0 ? 0 : 1)),
    },
    monitoring_sites: [
      { face_id: 1, label: 'Synthetic existing site', position: centers.slice(3, 6) },
    ],
  };
  return E.buildContext({
    spatial,
    metric: 'persistence',
    raw,
    normalized,
    sourceContext: context,
    priority,
    classes,
    weights: [0.25, 0.25, 0.25, 0.25],
    strategies,
    completed: true,
    sourceSignature: 'synthetic-complete-source',
    sourceConfig: {
      model: 'test-fixture',
      year: 2026,
      scenario: 'test-fixture',
      referenceStart: 2022,
      futureStart: 2042,
      method: 1,
    },
    baselineMetrics: { mean: raw.E, persistence: raw.E, longest: raw.E, peak: raw.E },
    ...overrides,
  });
}
function loose(c, overrides = {}) {
  return { ...E.defaults(c), minSeparation: 0, controlCount: 0, ...overrides };
}
const report = {
  applicationVersion: 'V7.3',
  base: 'fd482bc68208863148e0614d2f921c2e4eaab281',
  fixtureTests: 'Explicit synthetic mathematical fixtures, separate from all real-building results',
  actual: {},
  validations: [],
};

test('Synthetic: overlap uses original areas, exact memberships, symmetric intersections/Jaccard and union', () => {
  const a = [1, 3, 6],
    s = [
      { name: 'a', classes: [3, 0, 0] },
      { name: 'b', classes: [3, 3, 0] },
      { name: 'c', classes: [0, 0, 3] },
      { name: 'd', classes: [0, 0, 0] },
      { name: 'e', classes: [3, 3, 3] },
    ],
    r = E.overlap(a, s);
  assert.deepEqual(r.strategyArea, [1, 4, 6, 0, 10]);
  assert.deepEqual(Array.from(r.count), [3, 2, 2]);
  assert.deepEqual(r.exactArea, [0, 0, 9, 1, 0, 0]);
  near(r.matrix[0][1].jaccard, 0.25);
  near(r.matrix[1][0].intersectionArea, 1);
  near(r.matrix[0][2].jaccard, 0);
  near(r.matrix[4][2].jaccard, 0.6);
  near(
    r.exactAreaPercent.reduce((a, b) => a + b),
    100,
  );
});
test('Synthetic: empty-union Jaccard is unavailable and no confidence claim is generated', () => {
  const r = E.overlap(
    [1, 2],
    Array.from({ length: 5 }, (_, i) => ({ name: String(i), classes: [0, 0] })),
  );
  assert.equal(r.matrix[0][1].jaccard, null);
  assert.equal(r.matrix[0][0].overlapPercent, null);
  assert.deepEqual(Array.from(r.count), [0, 0]);
  assert.equal(r.commonAllArea, 0);
});
test('Synthetic: original centroids/areas/orientations and declared Feet are preserved', () => {
  const c = fixture();
  assert.equal(c.units, 'Feet');
  assert.equal(c.centers[3], 3);
  assert.equal(c.orientations[2], '2');
  assert.equal(c.existing.get(1).label, 'Synthetic existing site');
  assert.match(c.centroidMethod, /Original/);
});
test('Synthetic: unknown coordinate units and unavailable orientation remain explicitly unknown', () => {
  const c = fixture();
  const r = E.spatialAudit({
    metadata: { face_count: 1 },
    geometry: { face_centers: [0, 1, 2], face_areas: [1] },
    face_data: {},
    monitoring_sites: [],
  });
  assert.match(r.units, /unknown/);
  assert.deepEqual(r.orientations, ['unknown']);
  assert.equal(r.coordinateSystem, 'Unknown original coordinate system');
  assert.match(r.normalMethod, /unavailable/);
});
test('Synthetic: missing centroids derive from original triangle area weighted geometry', () => {
  const r = E.spatialAudit({
    metadata: { face_count: 1 },
    geometry: {
      vertices: [0, 0, 0, 3, 0, 0, 0, 3, 0, 3, 3, 0],
      triangles: [0, 1, 2, 1, 3, 2],
      triangle_face_ids: [0, 0],
      face_areas: [9],
    },
    face_data: { orientation_ids: [7] },
  });
  near(r.centers[0], 1.5);
  near(r.centers[1], 1.5);
  near(r.centers[2], 0);
  assert.match(r.centroidMethod, /Area-weighted/);
  assert.deepEqual(r.orientations, ['7']);
});
test('Synthetic: degenerate geometry or misaligned original arrays reject instead of inventing values', () => {
  assert.throws(
    () =>
      E.spatialAudit({
        metadata: { face_count: 1 },
        geometry: {
          face_areas: [1],
          vertices: [0, 0, 0],
          triangles: [0, 0, 0],
          triangle_face_ids: [0],
        },
      }),
    /degenerate/,
  );
  const c = fixture();
  assert.throws(
    () =>
      E.responseScaling([1, 1], {
        alphaLower: [0],
        alphaUpper: [0],
        betaLower: [0],
        betaUpper: [0],
      }),
    /misaligned/,
  );
});
test('Synthetic: filters report before/after each step and all hard eligibility filters', () => {
  const c = fixture(),
    r = E.filter(
      c,
      loose(c, {
        allowedOrientations: ['1'],
        elevationMin: 0,
        elevationMax: 2,
        minFaceArea: 2,
        priorityClasses: [1, 2, 3],
        minPriority: 0.05,
        includeIDs: [1, 4, 7, 10],
        excludedIDs: [4],
        approvedOnly: true,
        approvedIDs: [1, 7, 10],
      }),
    );
  assert.equal(r.stages.length, 9);
  assert.equal(r.stages[0].before, 12);
  assert.deepEqual(r.ids, [1, 10]);
  for (let i = 1; i < r.stages.length; i++) assert.equal(r.stages[i].before, r.stages[i - 1].after);
  assert.equal(r.eligible[4], 0);
  assert.match(r.reasons[4], /excluded/);
  assert.match(r.reasons[1], /user-approved/);
});
test('Synthetic: existing monitoring status and approved-only pools are explicit', () => {
  const c = fixture();
  assert.deepEqual(E.filter(c, loose(c, { existing: 'only' })).ids, [1]);
  assert.equal(E.filter(c, loose(c, { existing: 'exclude' })).ids.includes(1), false);
  const f = E.filter(c, loose(c, { approvedOnly: true }));
  assert.equal(f.after, 0);
  assert.match(f.cause, /approved/);
});
test('Synthetic: invalid constraints/weights/IDs fail explicitly', () => {
  const c = fixture();
  for (const q of [
    { budget: -1 },
    { minSeparation: -1 },
    { elevationMin: 4, elevationMax: 2 },
    { lambda: 0 },
    { lockedIDs: [999] },
    { spatialWeights: { priority: 0, distance: 0, orientation: 0 } },
  ])
    assert.throws(() => E.filter(c, q));
  assert.throws(() => fixture({ sourceSignature: '' }), /signature/);
  assert.throws(() => fixture({ completed: false }), /completed/);
  assert.throws(() => fixture({ completed: undefined }), /completed/);
});
test('Synthetic: deterministic priority Face-ID tie-break and uniqueness', () => {
  const c = fixture();
  c.priority.fill(0.5);
  const x = E.select(c, loose(c, { budget: 4 }), 'A'),
    y = E.select(c, loose(c, { budget: 4 }), 'A');
  assert.deepEqual(x.ids, [0, 1, 2, 3]);
  assert.deepEqual(y.ids, x.ids);
  assert.equal(new Set(x.ids).size, 4);
});
test('Synthetic: minimum 3D centroid distance and orientation maxima never silently relax', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 12, minSeparation: 8, maxPerOrientation: 1 }), 'A');
  for (let i = 0; i < p.ids.length; i++)
    for (let j = 0; j < i; j++) assert.ok(E.distance(c, p.ids[i], p.ids[j]) + 1e-12 >= 8);
  for (const count of Object.values(p.statistics.orientations)) assert.ok(count <= 1);
  assert.ok(p.ids.length < 12);
  assert.match(p.issues.join(' '), /Partial feasible/);
  assert.deepEqual(p.hardConstraintViolations, []);
});
test('Synthetic: required orientations supplied when possible and impossible quotas reported', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3, requiredOrientations: ['0', '1', '2'] }), 'A');
  assert.deepEqual(p.statistics.orientationCoverage, ['0', '1', '2']);
  const q = E.select(c, loose(c, { budget: 3, requiredOrientations: ['9'] }), 'A');
  assert.match(q.issues.join(' '), /orientation 9 unavailable/);
  assert.deepEqual(q.unmetOrientations, ['9']);
});
test('Synthetic: locks count budget and excluded/conflicting locks do not bypass constraints', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3, lockedIDs: [1, 8] }), 'A');
  assert.deepEqual(p.ids.slice(0, 2), [1, 8]);
  assert.equal(p.ids.length, 3);
  const q = E.select(
    c,
    loose(c, { budget: 2, lockedIDs: [1, 2], excludedIDs: [1], minSeparation: 10 }),
    'A',
  );
  assert.equal(q.ids.includes(1), false);
  assert.match(q.issues.join(' '), /Locked Face 1 is ineligible/);
  assert.ok(q.ids.includes(2));
});
test('Synthetic: signed finite differences use individual central responses, not unsigned factorial ranges', () => {
  const c = fixture(),
    r = c.responses;
  for (let i = 0; i < c.n; i++) {
    near(r.rawAlpha[i], (c.sourceContext.alphaUpper[i] - c.sourceContext.alphaLower[i]) / 0.1);
    near(r.rawBeta[i], (c.sourceContext.betaUpper[i] - c.sourceContext.betaLower[i]) / 0.1);
  }
  assert.ok(r.rawBeta[2] < 0);
  assert.ok(r.rawAlpha[2] > 0);
});
test('Synthetic: original-area RMS scaling is fixed over full analysis when candidate filters change', () => {
  const c = fixture(),
    r = c.responses,
    A = c.areas.reduce((a, b) => a + b, 0);
  near(c.areas.reduce((a, v, i) => a + v * r.rawAlpha[i] ** 2, 0) / A, r.scaleAlpha ** 2);
  near(c.areas.reduce((a, v, i) => a + v * r.alpha[i] ** 2, 0) / A, 1);
  const before = r.scaleAlpha;
  E.select(c, loose(c, { includeIDs: [0, 1, 2] }), 'C');
  near(c.responses.scaleAlpha, before);
});
test('Synthetic: zero-scale response vectors remain exactly zero with explicit flags', () => {
  const z = new Float64Array(3),
    r = E.responseScaling([1, 2, 3], { alphaLower: z, alphaUpper: z, betaLower: z, betaUpper: z });
  assert.equal(r.scaleAlpha, 0);
  assert.equal(r.zeroAlpha, true);
  assert.deepEqual(Array.from(r.alpha), [0, 0, 0]);
  assert.equal(nans(r.beta), false);
});
test('Synthetic: H, determinant, eigenvalues, rank, regularized log determinant independently match known matrix', () => {
  const r = E.matrixDiagnostics(
    [
      [4, 2],
      [2, 3],
    ],
    1e-6,
  );
  near(r.determinant, 8);
  near(r.eigenvalues[0], (7 + Math.sqrt(17)) / 2);
  near(r.eigenvalues[1], (7 - Math.sqrt(17)) / 2);
  near(r.eigenvalues[0] * r.eigenvalues[1], 8);
  assert.equal(r.numericalRank, 2);
  near(r.regularizedLogDet, Math.log((4 + 1e-6) * (3 + 1e-6) - 4));
});
test('Synthetic: rank deficiency/singular matrix does not receive finite unregularized condition number', () => {
  const r = E.matrixDiagnostics([
    [4, 2],
    [2, 1],
  ]);
  near(r.determinant, 0);
  assert.equal(r.numericalRank, 1);
  assert.equal(r.rankDeficient, true);
  assert.equal(r.conditionNumber, null);
  assert.ok(Number.isFinite(r.regularizedLogDet));
  const z = E.matrixDiagnostics([
    [0, 0],
    [0, 0],
  ]);
  assert.equal(z.numericalRank, 0);
  assert.equal(z.conditionNumber, null);
  near(z.regularizedLogDet, 2 * Math.log(1e-6));
});
test('Synthetic: selected H is site-weighted outer products and marginal gains telescope', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 4 }), 'C'),
    x = c.responses.alpha,
    y = c.responses.beta;
  let a = 0,
    b = 0,
    d = 0;
  for (const i of p.ids) {
    a += x[i] * x[i];
    b += x[i] * y[i];
    d += y[i] * y[i];
  }
  near(p.statistics.responses.H[0][0], a);
  near(p.statistics.responses.H[0][1], b);
  near(p.statistics.responses.H[1][1], d);
  near(
    p.sequence.reduce((a, s) => a + s.marginalGain, 0),
    p.statistics.responses.regularizedLogDet - 2 * Math.log(p.constraints.lambda),
    1e-8,
  );
  assert.equal(p.regularizationSensitivity.length, 3);
});
test('Synthetic: C first greedy gain independently maximizes regularized rank-one log determinant', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 1 }), 'C'),
    r = c.responses;
  const norm = Array.from({ length: c.n }, (_, i) => r.alpha[i] ** 2 + r.beta[i] ** 2),
    best = norm.reduce((a, v, i) => (v > norm[a] ? i : a), 0);
  assert.equal(p.ids[0], best);
});
test('Synthetic: zero-component C selection remains deterministic and rank deficiency visible', () => {
  const c = fixture();
  c.responses.alpha.fill(0);
  c.responses.beta.fill(0);
  const p = E.select(c, loose(c, { budget: 3 }), 'C');
  assert.deepEqual(p.ids, [0, 1, 2]);
  assert.equal(p.statistics.responses.numericalRank, 0);
  assert.equal(p.statistics.responses.conditionNumber, null);
});
test('Synthetic: low-positive control uses area distribution and is not a zero-WDR dry-surface substitute', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3, controlCount: 1 }), 'A'),
    control = p.sites.find((s) => s.primaryRole === 'control');
  assert.ok(control.raw.E > 0);
  assert.ok(control.raw.E <= c.positiveExposureCutoff);
  assert.notEqual(control.faceId, 0);
  const q = E.select(c, loose(c, { budget: 1, controlCount: 1, includeIDs: [0] }), 'A');
  assert.match(q.issues.join(' '), /control/);
  const diagnostic = E.select(
    c,
    loose(c, { budget: 1, controlCount: 1, controlType: 'zeroWDR' }),
    'A',
  );
  assert.equal(diagnostic.ids[0], 0);
  assert.match(diagnostic.sites[0].selectionReason, /not a confirmed physically dry/);
});
test('Synthetic: A/B/C control matching uses an actual selected main anchor and never changes original coordinates', () => {
  const c = fixture();
  const d = loose(c, {
    budget: 3,
    controlCount: 1,
    controlMatch: true,
    controlElevationTolerance: 100,
  });
  for (const m of ['A', 'B', 'C']) {
    const p = E.select(c, d, m);
    assert.equal(p.sequence[0].primaryRole, 'priority');
    assert.match(p.sequence[0].reason, /anchor/);
    const control = p.sites.find((s) => s.primaryRole === 'control');
    assert.ok(control);
    assert.ok(control.raw.E > 0);
    assert.ok(control.raw.E <= c.positiveExposureCutoff);
    const anchor = p.ids[0],
      matching = E.filter(c, d).ids.some(
        (i) =>
          c.raw.E[i] > 0 &&
          c.raw.E[i] <= c.positiveExposureCutoff &&
          c.orientations[i] === c.orientations[anchor],
      );
    if (matching) assert.equal(control.orientation, c.orientations[anchor]);
  }
});
test('Synthetic: control tie groups may make lowest20% empty and must report unavailable', () => {
  const c = fixture();
  c.raw.E.fill(2);
  c.positiveExposureCutoff = E.positiveCutoff(c.raw.E, c.areas, 0.2);
  assert.equal(c.positiveExposureCutoff, null);
  const p = E.select(c, loose(c, { controlCount: 1 }), 'A');
  assert.match(p.issues.join(' '), /control/);
  assert.equal(p.sites.filter((s) => s.primaryRole === 'control').length, 0);
});
test('Synthetic: D primary role allocations are explicit, unique and unmet roles reported', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 6, controlCount: 1 }), 'D');
  assert.equal(p.ids.length, 6);
  assert.equal(p.statistics.primaryRoles.parameter, 2);
  assert.equal(p.statistics.primaryRoles.exposure, 1);
  assert.equal(p.statistics.primaryRoles.climate, 1);
  assert.equal(p.statistics.primaryRoles.solar, 1);
  assert.equal(p.statistics.primaryRoles.control, 1);
  const q = E.select(c, loose(c, { budget: 2, controlCount: 1 }), 'D');
  assert.match(q.issues.join(' '), /Unmet/);
});
test('Synthetic: D conflicting control allocations reject and alternate lambda selections are rerun', () => {
  const c = fixture();
  assert.throws(
    () =>
      E.select(
        c,
        loose(c, {
          controlCount: 1,
          roleCounts: { exposure: 1, climate: 1, parameter: 2, solar: 1, control: 2 },
        }),
        'D',
      ),
    /must equal/,
  );
  const p = E.select(c, loose(c, { controlCount: 1 }), 'D');
  assert.equal(p.regularizationSensitivity.length, 3);
  for (const r of p.regularizationSensitivity)
    assert.deepEqual(
      r.ids,
      E.select(c, { ...p.constraints, lambda: r.lambda }, 'D', {
        skipRegularizationSensitivity: true,
      }).ids,
    );
});
test('Synthetic: B spatial trade-offs are documented and changing them changes deterministic criterion', () => {
  const c = fixture(),
    p = E.select(
      c,
      loose(c, { budget: 3, spatialWeights: { priority: 0, distance: 1, orientation: 0 } }),
      'B',
    );
  assert.match(p.selectionDefinition, /distance/);
  assert.equal(p.ids[0], 0);
  assert.equal(p.ids[1], 11);
  assert.deepEqual(
    p.ids,
    E.select(
      c,
      loose(c, { budget: 3, spatialWeights: { priority: 0, distance: 1, orientation: 0 } }),
      'B',
    ).ids,
  );
});
test('Synthetic: site summaries use equal location weights and area-weighted population is not substituted', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 4 }), 'A');
  near(p.statistics.meanPriority, p.ids.reduce((a, i) => a + c.priority[i], 0) / 4);
  near(p.statistics.meanRaw.E, p.ids.reduce((a, i) => a + c.raw.E[i], 0) / 4);
  assert.match(p.statistics.weighting, /Site-weighted/);
  assert.equal(
    p.statistics.elevationBands.reduce((a, b) => a + b),
    4,
  );
});
test('Synthetic: manual lock/unlock/remove/add/exclude recalculate all statistics without climate access', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3 }), 'A'),
    face = p.ids[0];
  let q = E.edit(c, p, { type: 'lock', faceId: face });
  assert.equal(q.sites.find((s) => s.faceId === face).locked, true);
  assert.throws(() => E.edit(c, q, { type: 'remove', faceId: face }), /Unlock/);
  q = E.edit(c, q, { type: 'unlock', faceId: face });
  q = E.edit(c, q, { type: 'exclude', faceId: face });
  assert.equal(q.ids.length, 2);
  assert.ok(q.constraints.excludedIDs.includes(face));
  assert.equal(q.filter.after, p.filter.after - 1);
  assert.equal(q.filter.eligible[face], 0);
  assert.equal(q.filter.stages.find((s) => s.filter === 'User-excluded Face IDs').removed, 1);
  assert.equal(q.statistics.count, 2);
  assert.throws(() => E.edit(c, q, { type: 'add', faceId: face }), /ineligible/);
  const other = Array.from({ length: c.n }, (_, i) => i).find(
    (i) => !q.ids.includes(i) && i !== face,
  );
  q = E.edit(c, q, { type: 'add', faceId: other });
  assert.equal(q.ids.length, 3);
  near(q.statistics.meanPriority, q.ids.reduce((a, i) => a + c.priority[i], 0) / 3);
});
test('Synthetic: manual annotations are user inputs; physical field verification is false until explicit confirmation', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 1 }), 'A'),
    face = p.ids[0];
  assert.equal(p.sites[0].fieldVerified, false);
  const q = E.edit(c, p, {
    type: 'annotate',
    faceId: face,
    annotation: {
      accessibility: 'requires ladder',
      material: 'user-reported stone',
      contactSuitability: 'unknown',
      notes: 'inspection pending',
      fieldVerified: true,
    },
  });
  assert.equal(q.sites[0].fieldVerified, true);
  assert.match(q.sites[0].fieldFeasibilityStatus, /explicit user input/);
  assert.equal(q.sites[0].annotations.accessibility, 'requires ladder');
});
test('Synthetic: manual replacing control with ordinary location leaves unmet allocation explicit', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3, controlCount: 1 }), 'A'),
    control = p.sites.find((s) => s.primaryRole === 'control');
  let q = E.edit(c, p, { type: 'remove', faceId: control.faceId });
  const id = Array.from({ length: c.n }, (_, i) => i).find(
    (i) => !q.ids.includes(i) && c.raw.E[i] > c.positiveExposureCutoff,
  );
  q = E.edit(c, q, { type: 'add', faceId: id });
  assert.equal(q.ids.length, 3);
  assert.equal(q.feasible, false);
  assert.match(q.issues.join(' '), /Unmet control/);
});
test('Synthetic: manual hard-constraint violations and stale source plans reject', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 2, requiredOrientations: ['0'] }), 'A');
  const only = p.ids.find((i) => c.orientations[i] === '0');
  if (p.ids.filter((i) => c.orientations[i] === '0').length === 1)
    assert.throws(() => E.edit(c, p, { type: 'remove', faceId: only }), /hard constraints/);
  const stale = { ...p, sourceSignature: 'old' };
  assert.throws(() => E.edit(c, stale, { type: 'lock', faceId: p.ids[0] }), /Stale/);
  assert.throws(() => E.exportPlan(c, stale), /Stale/);
});
test('Synthetic: JSON export reproduces configuration, ID/order, provenance, all4 baseline values and stable plan-specific SiteIDs', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 3 }), 'C'),
    m = {
      planId: 'synthetic-plan',
      createdAt: '2026-12-09T00:00:00Z',
      displayTransform: (xyz) => xyz.map((x) => x + 1),
    },
    x = E.exportPlan(c, p, m),
    y = JSON.parse(JSON.stringify(x)),
    q = E.select(c, y.selectionConstraints, y.method);
  assert.deepEqual(q.ids, p.ids);
  assert.deepEqual(y.selectionOrder, p.ids);
  assert.equal(y.sites[0].siteId, 'synthetic-plan-F' + p.ids[0]);
  assert.deepEqual(
    y.sites[0].displayCoordinates,
    y.sites[0].originalCoordinates.map((x) => x + 1),
  );
  assert.equal(Object.keys(y.sites[0].baselineSimulatedAnnualMetrics).length, 4);
  assert.equal(y.sourceGeometryIdentity, 'synthetic-mathematical-fixture');
  assert.equal(y.sourceAnalysisSignature, c.sourceSignature);
  assert.equal(y.futureObservationTemplate.rows.length, 0);
  assert.equal(y.applicationVersion, 'V7.3');
  assert.ok(E.toCSV(y).includes('representative_model'));
  assert.ok(E.toCSV(y).includes('annual_metric'));
});
test('Synthetic: CSV quotes notes and nested fields correctly; empty observation template invents no measurement', () => {
  const c = fixture(),
    p = E.select(c, loose(c, { budget: 1 }), 'A');
  p.sites[0].annotations.notes = 'Quoted "note",\nline';
  const exported = E.exportPlan(c, p, { planId: 'quoted' }),
    csv = E.toCSV(exported);
  assert.match(csv, /original_face_id/);
  assert.match(csv, /Quoted/);
  assert.match(csv, /""note/);
  const t = E.observationTemplate();
  assert.equal(t.trim().split(/\r?\n/).length, 1);
  assert.match(t, /measurement_value/);
  assert.equal(exported.futureObservationTemplate.rows.length, 0);
});

let actualContext, sourceResult, actualWorker, actualInput;
async function realFixture() {
  if (actualContext) return actualContext;
  const root = path.join(__dirname, '..'),
    html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
    block = (id) =>
      html.match(new RegExp(`<script[^>]*id="${id}"[^>]*>([\\s\\S]*?)<\\/script>`))[1],
    code = block('workerCode'),
    spatial = JSON.parse(fs.readFileSync(path.join(root, 'avery_spatial_data.json'), 'utf8'));
  const climates = Object.fromEntries(
    Object.entries(JSON.parse(block('climateData'))).map(([key, encoded]) => {
      const b = Buffer.from(encoded, 'base64');
      return [key, new Float64Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))];
    }),
  );
  let done;
  const output = (q) => {
    if (!q.progress && q.type === 'monitoring') done(q);
  };
  actualWorker = new Function(
    'postMessage',
    `let onmessage;\n${code}\nreturn {dispatch:q=>onmessage({data:q}),monitoringCompose};`,
  )(output);
  actualWorker.dispatch({
    type: 'init',
    face: spatial.face_data,
    areas: spatial.geometry.face_areas,
    climates,
  });
  const q = {
      type: 'monitoring',
      id: 1,
      scenario: 'ssp585',
      referenceStart: 2022,
      futureStart: 2042,
      model: 'ACCESS-CM2',
      year: 2026,
      method: 1,
    },
    start = performance.now(),
    memoryBefore = process.memoryUsage();
  sourceResult = await new Promise((resolve) => {
    done = resolve;
    actualWorker.dispatch(q);
  });
  assert.equal(sourceResult.error, undefined);
  const metric = 'persistence',
    m = sourceResult.metrics[metric],
    composition = actualWorker.monitoringCompose(
      m.normalized,
      spatial.geometry.face_areas,
      [25, 25, 25, 25],
      10,
      20,
    ),
    presets = [
      ['Balanced', [25, 25, 25, 25]],
      ['Exposure', [70, 10, 10, 10]],
      ['Climate', [10, 70, 10, 10]],
      ['Calibration', [10, 10, 70, 10]],
      ['Solar', [10, 10, 10, 70]],
    ],
    strategies = presets.map(([name, weights]) => ({
      name,
      classes: actualWorker.monitoringCompose(
        m.normalized,
        spatial.geometry.face_areas,
        weights,
        10,
        20,
      ).classes,
    }));
  actualInput = {
    spatial,
    metric,
    raw: m.raw,
    normalized: m.normalized,
    sourceContext: m.context,
    thresholdEvents: sourceResult.thresholdEvents,
    priority: composition.priority,
    classes: composition.classes,
    contributions: composition.contributions,
    weights: composition.weights,
    strategies,
    completed: true,
    sourceSignature: JSON.stringify({ q, metric, weights: composition.weights, top: 10, next: 20 }),
    sourceConfig: q,
    baselineMetrics: Object.fromEntries(
      Object.entries(sourceResult.metrics).map(([key, value]) => [
        key,
        value.context.parameterBaseline,
      ]),
    ),
  };
  actualContext = E.buildContext(actualInput);
  report.actual.sourceConfiguration = q;
  report.actual.sourcePerformance = {
    elapsedMs: performance.now() - start,
    memoryBefore,
    memoryAfter: process.memoryUsage(),
    performance: sourceResult.performance,
    note: 'Node native source calculations, not browser/GPU or physical-field performance',
  };
  report.actual.integrity = {
    sourceSpatialSHA256: crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(root, 'avery_spatial_data.json')))
      .digest('hex'),
    geometryIdentity: actualContext.geometryIdentity,
    faces: actualContext.n,
    totalOriginalArea: actualContext.totalArea,
    units: actualContext.units,
    coordinateSystem: actualContext.coordinateSystem,
    bounds: {
      minimum: actualContext.minimum,
      maximum: actualContext.maximum,
      diagonal: actualContext.diagonal,
    },
    centroidMethod: actualContext.centroidMethod,
    normalMethod: actualContext.normalMethod,
    originalMonitoringSites: [...actualContext.existing.values()],
  };
  return actualContext;
}
function independentH(ctx, selected) {
  let aa = 0,
    ab = 0,
    bb = 0;
  for (const i of selected) {
    const a =
        (ctx.sourceContext.alphaUpper[i] - ctx.sourceContext.alphaLower[i]) /
        0.1 /
        ctx.responses.scaleAlpha,
      b =
        (ctx.sourceContext.betaUpper[i] - ctx.sourceContext.betaLower[i]) /
        0.1 /
        ctx.responses.scaleBeta;
    aa += a * a;
    ab += a * b;
    bb += b * b;
  }
  const det = aa * bb - ab * ab,
    trace = aa + bb,
    disc = Math.sqrt((aa - bb) ** 2 + 4 * ab * ab);
  return {
    H: [
      [aa, ab],
      [ab, bb],
    ],
    det,
    eigenvalues: [(trace + disc) / 2, (trace - disc) / 2],
  };
}
function assertHard(ctx, p) {
  assert.equal(new Set(p.ids).size, p.ids.length);
  assert.ok(p.ids.length <= p.constraints.budget);
  for (const i of p.ids) {
    assert.equal(p.filter.eligible[i], 1);
    assert.ok(!p.constraints.excludedIDs.includes(i));
  }
  for (let i = 0; i < p.ids.length; i++)
    for (let j = 0; j < i; j++)
      assert.ok(E.distance(ctx, p.ids[i], p.ids[j]) + 1e-10 >= p.constraints.minSeparation);
  for (const n of Object.values(p.statistics.orientations))
    assert.ok(n <= p.constraints.maxPerOrientation);
}
test('Actual Avery: completed V7.2 source arrays, original IDs/Feet/centroids/seven supplied sites remain aligned', async () => {
  const c = await realFixture();
  assert.equal(c.n, 29468);
  near(c.totalArea, 46502.70309410289, 1e-7);
  assert.equal(c.units, 'Feet');
  near(c.diagonal, 212.40756554996332, 1e-10);
  near(E.defaults(c).minSeparation, 6.372226966498899, 1e-10);
  assert.deepEqual([...c.existing.keys()], [27916, 10650, 15665, 2750, 15238, 9693, 13450]);
  for (const s of c.existing.values())
    for (let k = 0; k < 3; k++) near(s.position[k], c.centers[3 * s.face_id + k], 1e-10);
  report.validations.push(
    'Actual completed source, IDs, feet, supplied centroids and seven original sites',
  );
});
test('Actual Avery: all overlap matrix entries/counts independently match direct original-area intersections', async () => {
  const c = await realFixture(),
    r = c.overlap,
    A = c.totalArea;
  for (let a = 0; a < 5; a++)
    for (let b = 0; b < 5; b++) {
      let I = 0,
        U = 0;
      for (let i = 0; i < c.n; i++) {
        const aa = c.strategies[a].classes[i] === 3,
          bb = c.strategies[b].classes[i] === 3;
        if (aa && bb) I += c.areas[i];
        if (aa || bb) U += c.areas[i];
      }
      near(r.matrix[a][b].intersectionArea, I, 1e-8);
      near(r.matrix[a][b].unionArea, U, 1e-8);
      near(r.matrix[a][b].jaccard, I / U, 1e-12);
    }
  const exact = new Float64Array(6);
  for (let i = 0; i < c.n; i++) {
    const count = c.strategies.filter((s) => s.classes[i] === 3).length;
    assert.equal(r.count[i], count);
    exact[count] += c.areas[i];
  }
  near(
    exact.reduce((a, b) => a + b),
    A,
    1e-7,
  );
  report.actual.overlap = { ...r, count: undefined };
  report.validations.push('Actual strategy overlap direct all-face area oracle');
});
test('Actual Avery: signed responses and fixed original-area RMS independently verified for all faces', async () => {
  const c = await realFixture();
  let aa = 0,
    bb = 0;
  for (let i = 0; i < c.n; i++) {
    const a = (c.sourceContext.alphaUpper[i] - c.sourceContext.alphaLower[i]) / 0.1,
      b = (c.sourceContext.betaUpper[i] - c.sourceContext.betaLower[i]) / 0.1;
    near(c.responses.rawAlpha[i], a);
    near(c.responses.rawBeta[i], b);
    aa += c.areas[i] * a * a;
    bb += c.areas[i] * b * b;
  }
  near(c.responses.scaleAlpha, Math.sqrt(aa / c.totalArea));
  near(c.responses.scaleBeta, Math.sqrt(bb / c.totalArea));
  report.actual.responseScaling = { alpha: c.responses.scaleAlpha, beta: c.responses.scaleBeta };
});
test('Actual Avery: all four default six-site methods compute genuine feasible proposals and independent H/stats', async () => {
  const c = await realFixture(),
    start = performance.now(),
    memoryBefore = process.memoryUsage(),
    p = E.compare(c, E.defaults(c));
  for (const [method, plan] of Object.entries(p)) {
    assertHard(c, plan);
    assert.equal(plan.ids.length, 6, method);
    assert.equal(plan.feasible, true, method + ' ' + plan.issues.join(';'));
    const h = independentH(c, plan.ids),
      d = plan.statistics.responses;
    near(d.H[0][0], h.H[0][0]);
    near(d.H[0][1], h.H[0][1]);
    near(d.H[1][1], h.H[1][1]);
    near(d.determinant, h.det, 1e-8);
    near(d.eigenvalues[0], h.eigenvalues[0], 1e-8);
    near(d.eigenvalues[1], h.eigenvalues[1], 1e-8);
    near(plan.statistics.meanPriority, plan.ids.reduce((a, i) => a + c.priority[i], 0) / 6);
    assert.equal(plan.sites.filter((s) => s.fieldVerified).length, 0);
    assert.ok(plan.ids.some((i) => c.raw.E[i] > 0 && c.raw.E[i] <= c.positiveExposureCutoff));
  }
  report.actual.methods = p;
  report.actual.selectionPerformance = {
    elapsedMs: performance.now() - start,
    memoryBefore,
    memoryAfter: process.memoryUsage(),
    note: 'Four full-pool greedy methods, including C three-lambda selection sensitivity; Node process sample includes all fixtures and source results; no dense distance matrix or climate calls',
  };
  report.actual.comparisonToPriorityBaseline = Object.fromEntries(
    Object.entries(p).map(([m, x]) => [
      m,
      {
        meanPriorityDifference: x.statistics.meanPriority - p.A.statistics.meanPriority,
        determinantDifference:
          x.statistics.responses.determinant - p.A.statistics.responses.determinant,
        logDetDifference:
          x.statistics.responses.regularizedLogDet - p.A.statistics.responses.regularizedLogDet,
        minPairDistanceDifference:
          x.statistics.minPairwiseDistance - p.A.statistics.minPairwiseDistance,
      },
    ]),
  );
});
test('Actual Avery: methods deterministic with reversed candidate allowlist and repeated full-pool run', async () => {
  const c = await realFixture();
  for (const m of ['A', 'B', 'C', 'D']) {
    const a = E.select(c, E.defaults(c), m),
      b = E.select(
        c,
        { ...E.defaults(c), includeIDs: Array.from({ length: c.n }, (_, i) => c.n - i - 1) },
        m,
      );
    assert.deepEqual(a.ids, b.ids, m);
  }
});
test('Actual Avery: alternative budgets4/8/12, required coverage and lock/exclusion obey same constraints', async () => {
  const c = await realFixture();
  report.actual.alternativeBudgets = {};
  for (const budget of [4, 8, 12]) {
    const constraints = {
        ...E.defaults(c),
        budget,
        roleCounts: {
          exposure: 1,
          climate: 1,
          parameter: Math.max(0, budget - 4),
          solar: 1,
          control: 1,
        },
      },
      p = E.select(c, constraints, 'C');
    assertHard(c, p);
    assert.equal(p.ids.length, budget);
    report.actual.alternativeBudgets[budget] = {
      ids: p.ids,
      statistics: p.statistics,
      issues: p.issues,
    };
  }
  const p = E.select(
    c,
    {
      ...E.defaults(c),
      lockedIDs: [27916, 10650],
      excludedIDs: [23308],
      requiredOrientations: ['0', '1', '2'],
    },
    'A',
  );
  assertHard(c, p);
  assert.ok(p.ids.includes(27916));
  assert.ok(p.ids.includes(10650));
  assert.ok(!p.ids.includes(23308));
  report.actual.lockedExistingExample = { ids: p.ids, issues: p.issues };
});
test('Actual Avery: restrictive eligibility and impossible distance/orientation produce explicit partial proposals', async () => {
  const c = await realFixture(),
    p = E.select(
      c,
      {
        ...E.defaults(c),
        includeIDs: [27916, 10650],
        budget: 6,
        minSeparation: c.diagonal * 2,
        requiredOrientations: ['99'],
      },
      'C',
    );
  assertHard(c, p);
  assert.equal(p.ids.length, 1);
  assert.match(p.issues.join(' '), /orientation 99 unavailable/);
  assert.match(p.issues.join(' '), /Partial feasible/);
  report.actual.infeasibleExample = { ids: p.ids, issues: p.issues, filter: p.filter.stages };
});
test('Actual Avery: all four metric selection contexts reuse existing V7.2 arrays with no source recomputation', async () => {
  const c = await realFixture(),
    originalCalls = sourceResult.performance.simulationCalls;
  report.actual.metricExamples = {};
  for (const metric of ['mean', 'persistence', 'longest', 'peak']) {
    const m = sourceResult.metrics[metric],
      composed = actualWorker.monitoringCompose(m.normalized, c.areas, [25, 25, 25, 25], 10, 20),
      presets = [
        ['Balanced', [25, 25, 25, 25]],
        ['Exposure', [70, 10, 10, 10]],
        ['Climate', [10, 70, 10, 10]],
        ['Calibration', [10, 10, 70, 10]],
        ['Solar', [10, 10, 10, 70]],
      ],
      ctx = E.buildContext({
        ...actualInput,
        metric,
        raw: m.raw,
        normalized: m.normalized,
        sourceContext: m.context,
        priority: composed.priority,
        classes: composed.classes,
        weights: composed.weights,
        strategies: presets.map(([name, w]) => ({
          name,
          classes: actualWorker.monitoringCompose(m.normalized, c.areas, w, 10, 20).classes,
        })),
        sourceSignature: actualInput.sourceSignature + '|' + metric,
      }),
      p = E.select(ctx, E.defaults(ctx), 'C');
    assertHard(ctx, p);
    report.actual.metricExamples[metric] = {
      ids: p.ids,
      statistics: p.statistics,
      issues: p.issues,
    };
  }
  assert.equal(sourceResult.performance.simulationCalls, originalCalls);
});
test('Actual Avery: exported JSON/CSV matches all real fields, all4 baselines and reproducible selection', async () => {
  const c = await realFixture(),
    p = E.select(c, E.defaults(c), 'D'),
    x = E.exportPlan(c, p, {
      planId: 'avery-v73-default-research-balanced',
      createdAt: '2026-12-09T00:00:00Z',
    }),
    round = JSON.parse(JSON.stringify(x));
  assert.equal(x.sites.length, 6);
  for (const site of x.sites) {
    for (let k = 0; k < 3; k++) near(site.originalCoordinates[k], c.centers[3 * site.faceId + k]);
    for (const metric of ['mean', 'persistence', 'longest', 'peak'])
      near(
        site.baselineSimulatedAnnualMetrics[metric],
        sourceResult.metrics[metric].context.parameterBaseline[site.faceId],
      );
    near(
      site.weightedContributions.E +
        site.weightedContributions.C +
        site.weightedContributions.P +
        site.weightedContributions.S,
      site.priority,
    );
    assert.equal(site.fieldVerified, false);
    assert.equal(site.coordinateUnits, 'Feet');
    assert.equal(site.thresholdEvents.baseline, sourceResult.thresholdEvents.baseline[site.faceId]);
  }
  assert.deepEqual(E.select(c, round.selectionConstraints, round.method).ids, p.ids);
  assert.equal(E.toCSV(x).split('\r\n').filter(Boolean).length, 7);
  report.actual.defaultExport = x;
});
test('Actual Avery: existing seven sites receive distinct unchanged original identity and correct selection-response context', async () => {
  const c = await realFixture();
  report.actual.existingSiteComparison = [];
  for (const site of c.existing.values()) {
    const p = E.select(
        c,
        { ...E.defaults(c), budget: 1, controlCount: 0, lockedIDs: [site.face_id] },
        'A',
      ),
      s = p.sites[0];
    assert.equal(s.faceId, site.face_id);
    assert.equal(s.existingSite.label, site.label);
    assert.equal(s.proposed, false);
    assert.equal(s.locked, true);
    assert.equal(s.fieldVerified, false);
    near(s.signedResponses.alpha, c.responses.rawAlpha[site.face_id]);
    report.actual.existingSiteComparison.push(s);
  }
});

after(() => {
  if (!process.env.SITE_SELECTION_REPORT) return;
  const destination = path.resolve(process.env.SITE_SELECTION_REPORT);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, JSON.stringify(report, null, 2) + '\n');
  if (report.actual.defaultExport) {
    fs.writeFileSync(
      path.join(path.dirname(destination), 'example-monitoring-plan.json'),
      JSON.stringify(report.actual.defaultExport, null, 2) + '\n',
    );
    fs.writeFileSync(
      path.join(path.dirname(destination), 'example-monitoring-plan.csv'),
      E.toCSV(report.actual.defaultExport),
    );
    fs.writeFileSync(
      path.join(path.dirname(destination), 'empty-observation-template.csv'),
      E.observationTemplate(),
    );
  }
});
