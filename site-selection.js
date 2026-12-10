/* V7.3: deterministic exploratory monitoring design. No climate simulation or display mutation. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SiteSelection = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const VERSION = '7.3',
    DIMENSIONS = ['E', 'C', 'P', 'S'];
  const LIMITATIONS = [
    'Preliminary exploratory experimental design; all proposed locations require physical field verification unless explicitly confirmed by the user.',
    'Computational eligibility and original supplied monitoring-site status do not establish accessibility, sensor contact suitability, material properties or installation permission.',
    'Distances are original three-dimensional Euclidean centroid distances, not facade geodesics or walking routes; geometric spacing is not a validated sensor clearance.',
    'The modeled moisture index is not calibrated material moisture content, measured moisture, deterioration probability or actual parameter identifiability.',
    'Sensitivity response vectors and a regularized log determinant are design proxies without a calibrated observation model or sensor covariance.',
    'Climate-model realizations are not observed weather. Each climate experiment retains its own reference normalization. Exploratory strategy agreement is not statistical confidence.',
    'No physical sensing, field validation, material calibration, measurement ingestion or deterioration prediction has been completed by this tool.',
  ];
  const finite = Number.isFinite;
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function fail(message) {
    throw Error(message);
  }
  function array(value, n, label) {
    if (!value || value.length !== n) fail('Missing or misaligned ' + label);
    for (let i = 0; i < n; i++) if (!finite(value[i])) fail('Nonfinite ' + label + ' at Face ' + i);
    return value;
  }
  function ids(value, n, label) {
    if (!Array.isArray(value)) fail(label + ' must be an array');
    const result = [];
    for (const id of value) {
      if (!Number.isInteger(id) || id < 0 || id >= n)
        fail('Invalid Face ID in ' + label + ': ' + id);
      if (!result.includes(id)) result.push(id);
    }
    return result;
  }
  function orientation(value) {
    return value === undefined ||
      value === null ||
      typeof value === 'boolean' ||
      (typeof value === 'string' && !value.trim()) ||
      !finite(Number(value))
      ? 'unknown'
      : String(value);
  }
  function distance(ctx, a, b) {
    const c = ctx.centers;
    return Math.hypot(
      c[3 * a] - c[3 * b],
      c[3 * a + 1] - c[3 * b + 1],
      c[3 * a + 2] - c[3 * b + 2],
    );
  }
  function deriveCenters(spatial, n) {
    const g = spatial.geometry || {},
      out = new Float64Array(3 * n),
      weights = new Float64Array(n);
    if (!g.vertices || !g.triangles || !g.triangle_face_ids)
      fail('Original face centroids unavailable and original face triangles missing');
    if (g.triangles.length !== 3 * g.triangle_face_ids.length)
      fail('Original triangle alignment is invalid');
    for (let t = 0; t < g.triangle_face_ids.length; t++) {
      const face = g.triangle_face_ids[t];
      if (!Number.isInteger(face) || face < 0 || face >= n)
        fail('Invalid original triangle Face ID');
      const v = [0, 1, 2].map((k) => g.triangles[3 * t + k] * 3),
        xyz = v.map((k) => [g.vertices[k], g.vertices[k + 1], g.vertices[k + 2]]);
      if (xyz.flat().some((x) => !finite(x))) fail('Nonfinite original vertex');
      const u = xyz[1].map((x, k) => x - xyz[0][k]),
        w = xyz[2].map((x, k) => x - xyz[0][k]);
      const area =
        Math.hypot(
          u[1] * w[2] - u[2] * w[1],
          u[2] * w[0] - u[0] * w[2],
          u[0] * w[1] - u[1] * w[0],
        ) / 2;
      weights[face] += area;
      for (let k = 0; k < 3; k++)
        out[3 * face + k] += (area * (xyz[0][k] + xyz[1][k] + xyz[2][k])) / 3;
    }
    for (let i = 0; i < n; i++) {
      if (!(weights[i] > 0)) fail('Cannot derive centroid of degenerate Face ' + i);
      for (let k = 0; k < 3; k++) out[3 * i + k] /= weights[i];
    }
    return out;
  }
  function spatialAudit(spatial) {
    if (!spatial || !spatial.geometry) fail('Original spatial JSON is required');
    const n = spatial.metadata?.face_count || spatial.geometry.face_areas?.length;
    if (!Number.isInteger(n) || n < 1) fail('Original face count unavailable');
    const areas = array(spatial.geometry.face_areas, n, 'original face areas');
    for (let i = 0; i < n; i++)
      if (!(areas[i] > 0)) fail('Nonpositive original face area at Face ' + i);
    const supplied = !!spatial.geometry.face_centers;
    const centers = supplied
      ? array(spatial.geometry.face_centers, 3 * n, 'original face centroids')
      : deriveCenters(spatial, n);
    const orientations = Array.from({ length: n }, (_, i) =>
      orientation(spatial.face_data?.orientation_ids?.[i]),
    );
    if (spatial.face_data?.orientation_ids && spatial.face_data.orientation_ids.length !== n)
      fail('Misaligned original orientations');
    const minimum = [Infinity, Infinity, Infinity],
      maximum = [-Infinity, -Infinity, -Infinity];
    // Full original analysis vertices, if supplied; compact callers retain this audited box.
    const extents = spatial.geometry.vertices || centers;
    for (let i = 0; i < extents.length; i++) {
      const k = i % 3;
      if (!finite(extents[i])) fail('Nonfinite geometry extent');
      minimum[k] = Math.min(minimum[k], extents[i]);
      maximum[k] = Math.max(maximum[k], extents[i]);
    }
    if (spatial.geometry.analysis_bounds) {
      for (let k = 0; k < 3; k++) {
        minimum[k] = spatial.geometry.analysis_bounds.minimum[k];
        maximum[k] = spatial.geometry.analysis_bounds.maximum[k];
        if (!finite(minimum[k]) || !finite(maximum[k]) || maximum[k] < minimum[k])
          fail('Invalid audited original bounds');
      }
    }
    const units =
      typeof spatial.metadata?.model_units === 'string' && spatial.metadata.model_units.trim()
        ? spatial.metadata.model_units.trim()
        : 'source model units (physical units unknown)';
    const existing = new Map();
    for (const site of spatial.monitoring_sites || []) {
      if (!Number.isInteger(site.face_id) || site.face_id < 0 || site.face_id >= n)
        fail('Invalid supplied monitoring-site Face ID');
      if (existing.has(site.face_id)) fail('Duplicate supplied monitoring-site Face ID');
      existing.set(site.face_id, { ...site });
    }
    return {
      n,
      areas,
      centers,
      orientations,
      orientationGroups: [...new Set(orientations)].sort((a, b) =>
        a.localeCompare(b, undefined, { numeric: true }),
      ),
      minimum,
      maximum,
      diagonal: Math.hypot(...minimum.map((v, k) => maximum[k] - v)),
      units,
      unitsProvenance: units.startsWith('source model')
        ? 'Unknown; no unit inference'
        : 'Original spatial JSON metadata.model_units; supplied model declaration, not a physical installation survey',
      coordinateSystem: spatial.metadata?.coordinate_system || 'Unknown original coordinate system',
      centroidMethod: supplied
        ? 'Original geometry.face_centers, unchanged'
        : 'Area-weighted centroid of original face triangles',
      normalMethod: spatial.geometry.face_normals
        ? 'Original supplied face normals'
        : 'Normals unavailable in source; selection uses supplied orientation groups and does not infer a category',
      totalArea: sum(areas),
      existing,
      geometryIdentity: spatial.metadata?.mesh_id || 'unknown original geometry identity',
    };
  }
  function responseScaling(areas, sourceContext) {
    const n = areas.length,
      a = new Float64Array(n),
      b = new Float64Array(n),
      sa = new Float64Array(n),
      sb = new Float64Array(n);
    for (const key of ['alphaLower', 'alphaUpper', 'betaLower', 'betaUpper'])
      array(sourceContext?.[key], n, 'V7.1 ' + key);
    let aa = 0,
      bb = 0,
      A = 0;
    for (let i = 0; i < n; i++) {
      a[i] = (sourceContext.alphaUpper[i] - sourceContext.alphaLower[i]) / 0.1;
      b[i] = (sourceContext.betaUpper[i] - sourceContext.betaLower[i]) / 0.1;
      aa += areas[i] * a[i] * a[i];
      bb += areas[i] * b[i] * b[i];
      A += areas[i];
    }
    const scaleAlpha = Math.sqrt(aa / A),
      scaleBeta = Math.sqrt(bb / A);
    for (let i = 0; i < n; i++) {
      sa[i] = scaleAlpha > 0 ? a[i] / scaleAlpha : 0;
      sb[i] = scaleBeta > 0 ? b[i] / scaleBeta : 0;
    }
    return {
      rawAlpha: a,
      rawBeta: b,
      alpha: sa,
      beta: sb,
      scaleAlpha,
      scaleBeta,
      zeroAlpha: scaleAlpha === 0,
      zeroBeta: scaleBeta === 0,
      definition:
        'Signed central finite difference /0.10. Fixed original-area RMS over all original faces; zero RMS maps that component to zero. Threshold remains 0.40.',
    };
  }
  function overlap(areas, strategies) {
    if (!Array.isArray(strategies) || strategies.length !== 5)
      fail('Exactly five completed V7.2 priority strategies required');
    const n = areas.length,
      count = new Uint8Array(n),
      strategyArea = new Float64Array(5),
      exactArea = new Float64Array(6),
      intersection = Array.from({ length: 5 }, () => new Float64Array(5));
    for (let s = 0; s < 5; s++) array(strategies[s].classes, n, 'strategy ' + strategies[s].name);
    for (let i = 0; i < n; i++) {
      const membership = [];
      for (let s = 0; s < 5; s++)
        if (strategies[s].classes[i] === 3) {
          count[i]++;
          strategyArea[s] += areas[i];
          membership.push(s);
        }
      exactArea[count[i]] += areas[i];
      for (const a of membership) for (const b of membership) intersection[a][b] += areas[i];
    }
    const A = sum(areas),
      matrix = Array.from({ length: 5 }, (_, a) =>
        Array.from({ length: 5 }, (_, b) => {
          const union = strategyArea[a] + strategyArea[b] - intersection[a][b];
          return {
            intersectionArea: intersection[a][b],
            unionArea: union,
            jaccard: union > 0 ? intersection[a][b] / union : null,
            overlapPercent: union > 0 ? (100 * intersection[a][b]) / union : null,
          };
        }),
      );
    return {
      names: strategies.map((s) => s.name),
      count,
      strategyArea: Array.from(strategyArea),
      strategyAreaPercent: Array.from(strategyArea, (v) => (100 * v) / A),
      exactArea: Array.from(exactArea),
      exactAreaPercent: Array.from(exactArea, (v) => (100 * v) / A),
      commonAllArea: exactArea[5],
      commonAllAreaPercent: (100 * exactArea[5]) / A,
      matrix,
      definition:
        'Original-area Jaccard of unchanged V7.2 tie-safe highest-priority classes; empty union unavailable. Exploratory strategy membership, not confidence.',
    };
  }
  function buildContext(input) {
    if (input.completed !== true) fail('A completed compatible V7.2 analysis is required');
    if (typeof input.sourceSignature !== 'string' || !input.sourceSignature)
      fail('Completed V7.2 source signature required');
    const s = spatialAudit(input.spatial),
      n = s.n;
    for (const k of DIMENSIONS) {
      array(input.raw?.[k], n, 'raw ' + k);
      array(input.normalized?.[k], n, 'normalized ' + k);
    }
    array(input.priority, n, 'dynamic priority');
    array(input.classes, n, 'priority classes');
    if (
      !input.weights ||
      input.weights.length !== 4 ||
      input.weights.some((x) => !finite(x) || x < 0) ||
      Math.abs(sum(input.weights) - 1) > 1e-10
    )
      fail('Normalized V7.2 weights are required');
    const ctx = {
      ...s,
      raw: input.raw,
      normalized: input.normalized,
      sourceContext: input.sourceContext,
      priority: input.priority,
      classes: input.classes,
      weights: Array.from(input.weights),
      contributions: input.contributions || null,
      strategies: input.strategies,
      sourceSignature: input.sourceSignature,
      sourceConfig: input.sourceConfig || {},
      metric: input.metric || 'persistence',
      baselineMetrics: input.baselineMetrics || {},
      thresholdEvents: input.thresholdEvents || {},
      wdr: input.spatial.face_data?.wdr_base || null,
    };
    for (let i = 0; i < n; i++) {
      if (input.priority[i] < 0 || input.priority[i] > 1) fail('Priority outside [0,1]');
      if (!Number.isInteger(input.classes[i]) || input.classes[i] < 0 || input.classes[i] > 3)
        fail('Invalid priority class');
      for (const k of DIMENSIONS)
        if (input.raw[k][i] < 0 || input.normalized[k][i] < 0 || input.normalized[k][i] > 1)
          fail('Invalid completed source component at Face ' + i);
    }
    ctx.responses = responseScaling(ctx.areas, input.sourceContext);
    ctx.overlap = overlap(ctx.areas, input.strategies);
    ctx.positiveExposureCutoff = positiveCutoff(ctx.raw.E, ctx.areas, 0.2);
    return ctx;
  }
  function positiveCutoff(values, areas, fraction) {
    const groups = new Map();
    let A = 0;
    values.forEach((v, i) => {
      if (v > 0) {
        A += areas[i];
        groups.set(v, (groups.get(v) || 0) + areas[i]);
      }
    });
    if (!(A > 0)) return null;
    let cumulative = 0;
    for (const value of [...groups.keys()].sort((a, b) => a - b)) {
      const a = groups.get(value);
      if ((cumulative + 0.5 * a) / A > fraction) return cumulative === 0 ? null : previous;
      cumulative += a;
      var previous = value;
    }
    return previous ?? null;
  }
  function defaults(ctx) {
    return {
      budget: 6,
      minSeparation: 0.03 * ctx.diagonal,
      maxPerOrientation: 6,
      requiredOrientations: [],
      allowedOrientations: [...ctx.orientationGroups],
      elevationMin: ctx.minimum[2],
      elevationMax: ctx.maximum[2],
      minFaceArea: 0,
      priorityClasses: [0, 1, 2, 3],
      minPriority: 0,
      includeIDs: [],
      approvedIDs: [],
      approvedOnly: false,
      lockedIDs: [],
      excludedIDs: [],
      existing: 'all',
      controlCount: 1,
      controlType: 'positive',
      controlMatch: true,
      controlElevationTolerance: 0.1 * (ctx.maximum[2] - ctx.minimum[2]),
      roleCounts: { exposure: 1, climate: 1, parameter: 2, solar: 1, control: 1 },
      spatialWeights: { priority: 0.5, distance: 0.35, orientation: 0.15 },
      lambda: 1e-6,
      annotations: {},
    };
  }
  function constraints(ctx, supplied) {
    const d = defaults(ctx),
      c = {
        ...d,
        ...supplied,
        roleCounts: { ...d.roleCounts, ...supplied?.roleCounts },
        spatialWeights: { ...d.spatialWeights, ...supplied?.spatialWeights },
      };
    for (const key of ['includeIDs', 'approvedIDs', 'lockedIDs', 'excludedIDs'])
      c[key] = ids(c[key], ctx.n, key);
    for (const key of ['budget', 'maxPerOrientation', 'controlCount'])
      if (!Number.isInteger(c[key]) || c[key] < 0 || c[key] > 1000)
        fail('Invalid ' + key + ' (integer 0–1000 required)');
    for (const key of ['minSeparation', 'minFaceArea', 'controlElevationTolerance'])
      if (!finite(c[key]) || c[key] < 0) fail('Invalid ' + key);
    for (const key of ['elevationMin', 'elevationMax', 'minPriority'])
      if (!finite(c[key])) fail('Invalid ' + key);
    if (c.elevationMin > c.elevationMax) fail('Elevation minimum exceeds maximum');
    if (c.minPriority < 0 || c.minPriority > 1) fail('Minimum priority outside [0,1]');
    if (!(c.lambda > 0) || !finite(c.lambda))
      fail('Regularization lambda must be finite and positive');
    for (const k of ['allowedOrientations', 'requiredOrientations']) {
      if (!Array.isArray(c[k])) fail(k + ' must be an array');
      c[k] = [...new Set(c[k].map(orientation))];
    }
    if (
      !Array.isArray(c.priorityClasses) ||
      c.priorityClasses.some((x) => !Number.isInteger(x) || x < 0 || x > 3)
    )
      fail('Invalid priority classes');
    if (!['all', 'only', 'exclude'].includes(c.existing))
      fail('Invalid existing-site eligibility option');
    if (!['positive', 'zeroWDR'].includes(c.controlType)) fail('Invalid control type');
    for (const [k, v] of Object.entries(c.roleCounts))
      if (
        !['exposure', 'climate', 'parameter', 'solar', 'control'].includes(k) ||
        !Number.isInteger(v) ||
        v < 0 ||
        v > 1000
      )
        fail('Invalid research-role allocation');
    let w = 0;
    for (const key of ['priority', 'distance', 'orientation']) {
      if (!finite(c.spatialWeights[key]) || c.spatialWeights[key] < 0)
        fail('Invalid spatial trade-off');
      w += c.spatialWeights[key];
    }
    if (!(w > 0)) fail('Spatial trade-off weights cannot all be zero');
    for (const key of ['priority', 'distance', 'orientation']) c.spatialWeights[key] /= w;
    return c;
  }
  function filter(ctx, supplied) {
    const c = constraints(ctx, supplied),
      allowed = new Set(c.allowedOrientations),
      classes = new Set(c.priorityClasses),
      included = new Set(c.includeIDs),
      approved = new Set(c.approvedIDs),
      excluded = new Set(c.excludedIDs);
    let current = Array.from({ length: ctx.n }, (_, i) => i);
    const stages = [],
      eligible = new Uint8Array(ctx.n),
      reason = Array(ctx.n).fill('Computationally eligible; field feasibility unknown');
    const step = (name, predicate) => {
      const before = current.length;
      current = current.filter((i) => {
        if (predicate(i)) return true;
        reason[i] = name;
        return false;
      });
      stages.push({
        filter: name,
        before,
        after: current.length,
        removed: before - current.length,
      });
    };
    step('Allowed original orientation groups', (i) => allowed.has(ctx.orientations[i]));
    step(
      'Original-coordinate elevation range',
      (i) => ctx.centers[3 * i + 2] >= c.elevationMin && ctx.centers[3 * i + 2] <= c.elevationMax,
    );
    step('Minimum original face area', (i) => ctx.areas[i] >= c.minFaceArea);
    step('Selected V7.2 priority classes', (i) => classes.has(ctx.classes[i]));
    step('Minimum V7.2 priority score', (i) => ctx.priority[i] >= c.minPriority);
    step('Explicit candidate Face ID allowlist', (i) => !included.size || included.has(i));
    step('User-excluded Face IDs', (i) => !excluded.has(i));
    step(
      'Existing supplied monitoring-site status',
      (i) =>
        c.existing === 'all' ||
        (c.existing === 'only' ? ctx.existing.has(i) : !ctx.existing.has(i)),
    );
    step('Manually approved candidates only', (i) => !c.approvedOnly || approved.has(i));
    for (const i of current) {
      eligible[i] = 1;
      reason[i] = approved.has(i)
        ? 'Computationally eligible; user-approved (not automatically field-verified)'
        : 'Computationally eligible; field feasibility unknown';
    }
    return {
      constraints: c,
      ids: current,
      eligible,
      reasons: reason,
      stages,
      before: ctx.n,
      after: current.length,
      reducedCount: current.length,
      reduction: 'None; full eligible candidate pool',
      cause: current.length
        ? null
        : stages.find((s) => s.before > 0 && s.after === 0)?.filter || 'No candidates',
    };
  }
  function matrixDiagnostics(H, lambda = 1e-6) {
    if (!(lambda > 0) || !finite(lambda)) fail('Positive regularization required');
    const a = H[0][0],
      b = H[0][1],
      c = H[1][1];
    if ([a, b, c].some((x) => !finite(x))) fail('Nonfinite H matrix');
    let determinant = a * c - b * b;
    const tolerance = 1e-12 * Math.max(1, Math.abs(a * c), b * b);
    if (determinant < 0 && determinant >= -tolerance) determinant = 0;
    if (a < -tolerance || c < -tolerance || determinant < -tolerance)
      fail('H must be positive semidefinite');
    const largest = (a + c + Math.hypot(a - c, 2 * b)) / 2,
      smallest = largest > 0 ? Math.max(0, determinant / largest) : 0,
      tol = Math.max(1e-12, largest * 1e-10),
      rank = Number(largest > tol) + Number(smallest > tol);
    const regularizedDeterminant = (a + lambda) * (c + lambda) - b * b;
    // Eigenvalue form avoids loss from cancellation in the regularized product.
    const logDet = Math.log(largest + lambda) + Math.log(smallest + lambda);
    return {
      H: [
        [a, b],
        [b, c],
      ],
      determinant,
      eigenvalues: [largest, smallest],
      minimumEigenvalue: smallest,
      numericalRank: rank,
      rankTolerance: tol,
      rankDeficient: rank < 2,
      conditionNumber: rank === 2 ? largest / smallest : null,
      conditionStatus:
        rank === 2
          ? 'Finite unregularized condition number'
          : 'Singular or numerically rank deficient; unregularized condition number unavailable',
      lambda,
      regularizedDeterminant,
      regularizedLogDet: logDet,
    };
  }
  function responseMatrix(ctx, selected) {
    let a = 0,
      b = 0,
      c = 0;
    for (const i of selected) {
      const x = ctx.responses.alpha[i],
        y = ctx.responses.beta[i];
      a += x * x;
      b += x * y;
      c += y * y;
    }
    return [
      [a, b],
      [b, c],
    ];
  }
  function diagnostics(ctx, selected, lambda = 1e-6) {
    const result = matrixDiagnostics(responseMatrix(ctx, selected), lambda);
    let angle = 0,
      count = 0;
    for (let a = 0; a < selected.length; a++)
      for (let b = a + 1; b < selected.length; b++) {
        const i = selected[a],
          j = selected[b],
          x = ctx.responses.alpha,
          y = ctx.responses.beta,
          den = Math.hypot(x[i], y[i]) * Math.hypot(x[j], y[j]);
        if (den > 0) {
          angle +=
            (Math.acos(Math.max(-1, Math.min(1, (x[i] * x[j] + y[i] * y[j]) / den))) * 180) /
            Math.PI;
          count++;
        }
      }
    return {
      ...result,
      meanPairwiseSignedResponseAngleDegrees: count ? angle / count : null,
      responseAnglePairs: count,
      scaling: {
        alpha: ctx.responses.scaleAlpha,
        beta: ctx.responses.scaleBeta,
        zeroAlpha: ctx.responses.zeroAlpha,
        zeroBeta: ctx.responses.zeroBeta,
        definition: ctx.responses.definition,
      },
      regularizationDiagnostics: [1e-8, 1e-6, 1e-4].map((l) => matrixDiagnostics(result.H, l)),
    };
  }
  function canAdd(ctx, c, selected, face) {
    if (selected.includes(face)) return 'Duplicate original Face ID';
    if (selected.length >= c.budget) return 'Site budget';
    const group = ctx.orientations[face];
    if (selected.filter((i) => ctx.orientations[i] === group).length >= c.maxPerOrientation)
      return 'Maximum sites per orientation';
    for (const other of selected)
      if (distance(ctx, face, other) + 1e-12 < c.minSeparation)
        return 'Minimum three-dimensional centroid separation';
    return null;
  }
  function controlCandidate(ctx, c, i) {
    return c.controlType === 'zeroWDR'
      ? ctx.wdr?.[i] === 0
      : ctx.raw.E[i] > 0 &&
          ctx.positiveExposureCutoff !== null &&
          ctx.raw.E[i] <= ctx.positiveExposureCutoff;
  }
  function stats(ctx, selected, c, roles) {
    const n = selected.length,
      out = {
        count: n,
        ids: [...selected],
        weighting:
          'Site-weighted arithmetic summaries; each proposed location counts once, not weighted by mesh face area',
        meanPriority: n ? sum(selected.map((i) => ctx.priority[i])) / n : null,
        minPriority: n ? Math.min(...selected.map((i) => ctx.priority[i])) : null,
        orientations: {},
        orientationCoverage: [],
        minPairwiseDistance: null,
        meanPairwiseDistance: null,
        elevationBands: [0, 0, 0],
        meanRaw: {},
        meanNormalized: {},
        primaryRoles: {},
        responses: diagnostics(ctx, selected, c.lambda),
      };
    let D = 0,
      pairs = 0,
      minD = Infinity;
    for (let a = 0; a < n; a++) {
      const i = selected[a],
        o = ctx.orientations[i];
      out.orientations[o] = (out.orientations[o] || 0) + 1;
      out.primaryRoles[roles[i] || 'manual'] = (out.primaryRoles[roles[i] || 'manual'] || 0) + 1;
      const fraction =
        (ctx.centers[3 * i + 2] - ctx.minimum[2]) / (ctx.maximum[2] - ctx.minimum[2] || 1);
      out.elevationBands[Math.max(0, Math.min(2, Math.floor(3 * fraction)))]++;
      for (let b = 0; b < a; b++) {
        const d = distance(ctx, i, selected[b]);
        D += d;
        minD = Math.min(minD, d);
        pairs++;
      }
    }
    out.orientationCoverage = Object.keys(out.orientations).sort();
    out.elevationBandDefinition =
      'Three equal original bounding-box elevation intervals: low, middle, high (upper endpoint included)';
    if (pairs) {
      out.minPairwiseDistance = minD;
      out.meanPairwiseDistance = D / pairs;
    }
    for (const k of DIMENSIONS) {
      out.meanRaw[k] = n ? sum(selected.map((i) => ctx.raw[k][i])) / n : null;
      out.meanNormalized[k] = n ? sum(selected.map((i) => ctx.normalized[k][i])) / n : null;
    }
    return out;
  }
  function allocationIssues(ctx, c, selected, roles, method) {
    const out = [],
      controls = selected.filter((i) => controlCandidate(ctx, c, i)).length;
    if (controls < c.controlCount)
      out.push(
        'Unmet control allocation: ' +
          controls +
          ' of ' +
          c.controlCount +
          ' qualifying ' +
          (c.controlType === 'zeroWDR'
            ? 'zero-WDR model diagnostic'
            : 'low-positive-exposure control') +
          ' locations',
      );
    if (method === 'D')
      for (const role of ['exposure', 'climate', 'parameter', 'solar']) {
        const actual = selected.filter((i) => roles[i] === role).length;
        if (actual < c.roleCounts[role])
          out.push(
            'Unmet ' + role + ' primary allocation: ' + actual + ' of ' + c.roleCounts[role],
          );
      }
    return out;
  }
  function siteRecord(ctx, c, face, role, reason, order, gain) {
    const annotation = c.annotations?.[face] || {},
      approved = c.approvedIDs.includes(face),
      raw = {},
      normalized = {},
      weighted = {};
    for (let k = 0; k < 4; k++) {
      const key = DIMENSIONS[k];
      raw[key] = ctx.raw[key][face];
      normalized[key] = ctx.normalized[key][face];
      weighted[key] = ctx.weights[k] * normalized[key];
    }
    const secondary = [];
    for (let k = 0; k < 4; k++)
      if (normalized[DIMENSIONS[k]] >= 0.8)
        secondary.push(
          ['high-exposure', 'climate-disagreement', 'parameter-sensitivity', 'solar-sensitivity'][
            k
          ],
        );
    if (controlCandidate(ctx, c, face))
      secondary.push(
        c.controlType === 'zeroWDR' ? 'zero-WDR model diagnostic' : 'low-positive-exposure control',
      );
    const source = {};
    for (const [key, values] of Object.entries(ctx.sourceContext || {}))
      if (values?.length === ctx.n) source[key] = values[face];
    const baseline = {};
    for (const [key, values] of Object.entries(ctx.baselineMetrics || {}))
      if (values?.length === ctx.n) baseline[key] = values[face];
    return {
      faceId: face,
      originalFaceId: face,
      selectionOrder: order,
      orientation: ctx.orientations[face],
      originalCoordinates: Array.from(ctx.centers.slice(3 * face, 3 * face + 3)),
      elevation: ctx.centers[3 * face + 2],
      coordinateUnits: ctx.units,
      originalFaceArea: ctx.areas[face],
      existing: ctx.existing.has(face),
      existingSite: ctx.existing.get(face) || null,
      proposed: !ctx.existing.has(face),
      locked: c.lockedIDs.includes(face),
      userApproved: approved,
      fieldVerified: annotation.fieldVerified === true,
      fieldFeasibilityStatus:
        annotation.fieldVerified === true
          ? 'Field-verified (explicit user input)'
          : approved
            ? 'User-approved; field feasibility unverified'
            : 'Field feasibility unknown',
      primaryRole: role,
      secondaryRoles: secondary,
      raw,
      normalized,
      weightedContributions: weighted,
      priority: ctx.priority[face],
      priorityClass: ctx.classes[face],
      signedResponses: {
        alpha: ctx.responses.rawAlpha[face],
        beta: ctx.responses.rawBeta[face],
        scaledAlpha: ctx.responses.alpha[face],
        scaledBeta: ctx.responses.beta[face],
      },
      sourceContext: source,
      baselineSimulatedAnnualMetrics: baseline,
      thresholdEvents: Object.fromEntries(
        Object.entries(ctx.thresholdEvents || {})
          .filter(([, values]) => values?.length === ctx.n)
          .map(([key, values]) => [key, values[face]]),
      ),
      responseUnits:
        (ctx.metric === 'persistence'
          ? 'percentage points'
          : ctx.metric === 'longest'
            ? 'days'
            : 'index') + ' per unit alpha or beta; scaled components dimensionless',
      selectionReason: reason,
      marginalLogDetGain: gain,
      annotations: {
        accessibility: 'unknown',
        material: 'unknown',
        contactSuitability: 'unknown',
        obstructions: 'unknown',
        installationRestrictions: 'unknown',
        notes: '',
        ...annotation,
      },
      strategyMembership: ctx.strategies.map((s) => ({
        strategy: s.name,
        highestPriority: s.classes[face] === 3,
      })),
    };
  }
  function select(ctx, supplied, method = 'A', options = {}) {
    if (!['A', 'B', 'C', 'D'].includes(method)) fail('Unknown selection method');
    if (
      method === 'D' &&
      (supplied?.roleCounts?.control ?? defaults(ctx).roleCounts.control) !==
        (supplied?.controlCount ?? defaults(ctx).controlCount)
    )
      fail(
        'Research-balanced roleCounts.control must equal controlCount; neither allocation is silently overridden',
      );
    const began = clock(),
      f = filter(ctx, supplied),
      c = f.constraints,
      selected = [],
      sequence = [],
      roles = {},
      issues = [],
      warnings = [],
      H = [
        [0, 0],
        [0, 0],
      ];
    const label = {
      A: 'Priority-only baseline',
      B: 'Spatially distributed priority',
      C: 'Sensitivity-based complementary site selection',
      D: 'Research-balanced design',
    }[method];
    const add = (face, role, reason, score) => {
      const before = matrixDiagnostics(H, c.lambda).regularizedLogDet,
        x = ctx.responses.alpha[face],
        y = ctx.responses.beta[face];
      H[0][0] += x * x;
      H[0][1] += x * y;
      H[1][0] = H[0][1];
      H[1][1] += y * y;
      const gain = matrixDiagnostics(H, c.lambda).regularizedLogDet - before;
      selected.push(face);
      roles[face] = role;
      sequence.push({
        faceId: face,
        order: selected.length,
        primaryRole: role,
        reason,
        criterion: score,
        marginalGain: gain,
      });
    };
    const candidateScore = (i, role) => {
      if (role === 'control') return -ctx.raw.E[i];
      if (role === 'exposure') return ctx.normalized.E[i];
      if (role === 'climate') return ctx.normalized.C[i];
      if (role === 'solar') return ctx.normalized.S[i];
      if (role === 'parameter' || method === 'C') {
        const x = ctx.responses.alpha[i],
          y = ctx.responses.beta[i];
        return (
          matrixDiagnostics(
            [
              [H[0][0] + x * x, H[0][1] + x * y],
              [H[0][1] + x * y, H[1][1] + y * y],
            ],
            c.lambda,
          ).regularizedLogDet - matrixDiagnostics(H, c.lambda).regularizedLogDet
        );
      }
      if (method === 'B') {
        const d = selected.length
            ? Math.min(...selected.map((j) => distance(ctx, i, j))) / (ctx.diagonal || 1)
            : 1,
          o = selected.filter((j) => ctx.orientations[j] === ctx.orientations[i]).length,
          w = c.spatialWeights;
        return w.priority * ctx.priority[i] + w.distance * Math.min(1, d) + w.orientation / (1 + o);
      }
      return ctx.priority[i];
    };
    const choose = (role, predicate = () => true) => {
      let best = -1,
        bestScore = -Infinity;
      const reservedControlNeed =
        method === 'D'
          ? Math.max(
              0,
              c.controlCount -
                selected.filter(
                  (i) =>
                    (roles[i] === 'control' || roles[i] === 'locked') &&
                    controlCandidate(ctx, c, i),
                ).length,
            )
          : 0;
      const availableControls =
        reservedControlNeed && role !== 'control'
          ? f.ids.filter((i) => controlCandidate(ctx, c, i) && !canAdd(ctx, c, selected, i)).length
          : Infinity;
      for (const i of f.ids) {
        if (!predicate(i) || canAdd(ctx, c, selected, i)) continue;
        if (
          role !== 'control' &&
          reservedControlNeed &&
          availableControls <= reservedControlNeed &&
          controlCandidate(ctx, c, i)
        )
          continue;
        const score = candidateScore(i, role);
        if (score > bestScore || (score === bestScore && (best < 0 || i < best))) {
          best = i;
          bestScore = score;
        }
      }
      return { face: best, score: bestScore };
    };
    for (const face of c.lockedIDs) {
      if (!f.eligible[face]) {
        issues.push('Locked Face ' + face + ' is ineligible: ' + f.reasons[face]);
        continue;
      }
      const violation = canAdd(ctx, c, selected, face);
      if (violation) {
        issues.push('Locked Face ' + face + ' cannot be included: ' + violation);
        continue;
      }
      add(
        face,
        'locked',
        'User lock; satisfies all hard eligibility and spatial constraints',
        null,
      );
    }
    if (!f.after) issues.push('No eligible candidates: ' + f.cause);
    for (const group of c.requiredOrientations) {
      if (selected.some((i) => ctx.orientations[i] === group)) continue;
      if (!f.ids.some((i) => ctx.orientations[i] === group)) {
        issues.push('Required orientation ' + group + ' unavailable under candidate filters');
        continue;
      }
      const choice = choose(
        method === 'D' ? 'priority' : 'priority',
        (i) => ctx.orientations[i] === group,
      );
      if (choice.face < 0)
        issues.push(
          'Required orientation ' +
            group +
            ' cannot be covered under the remaining budget/separation/orientation constraints',
        );
      else
        add(
          choice.face,
          'orientation-coverage',
          'Required original orientation ' + group + '; ' + label + ' criterion',
          choice.score,
        );
    }
    // A/B/C establish one main research anchor before optional matched-control selection.
    // This makes matching operational on an initially empty plan without changing the budget.
    if (
      method !== 'D' &&
      c.controlMatch &&
      c.controlCount > 0 &&
      selected.length === 0 &&
      c.budget > c.controlCount
    ) {
      const anchor = choose('priority', (i) => !controlCandidate(ctx, c, i));
      if (anchor.face >= 0)
        add(
          anchor.face,
          'priority',
          label + ' main research anchor before optional orientation/elevation-matched control',
          anchor.score,
        );
    }
    const requestedRoles =
      method === 'D' ? { ...c.roleCounts, control: c.controlCount } : { control: c.controlCount };
    if (method === 'D' && sum(Object.values(requestedRoles)) > c.budget)
      warnings.push(
        'Requested primary role counts exceed total budget; the reproducible role sequence may leave allocations unmet',
      );
    // Exposure/climate/parameter/solar first permits optional control matching to a selected high-exposure face.
    const roleOrder =
      method === 'D' ? ['exposure', 'climate', 'parameter', 'solar', 'control'] : ['control'];
    for (const role of roleOrder) {
      let need = requestedRoles[role] || 0;
      // An explicitly locked location may fulfill a secondary control condition; it still counts only once.
      if (role === 'control')
        need = Math.max(
          0,
          need -
            selected.filter(
              (i) =>
                controlCandidate(ctx, c, i) &&
                (method !== 'D' || roles[i] === 'control' || roles[i] === 'locked'),
            ).length,
        );
      for (let j = 0; j < need; j++) {
        let predicate = role === 'control' ? (i) => controlCandidate(ctx, c, i) : () => true,
          matching = false;
        if (role === 'control' && c.controlMatch && selected.length) {
          const high = selected.reduce((a, b) => (ctx.raw.E[a] >= ctx.raw.E[b] ? a : b));
          const matched = (i) =>
            predicate(i) &&
            ctx.orientations[i] === ctx.orientations[high] &&
            Math.abs(ctx.centers[3 * i + 2] - ctx.centers[3 * high + 2]) <=
              c.controlElevationTolerance;
          const probe = choose(role, matched);
          if (probe.face >= 0) {
            matching = true;
            add(
              probe.face,
              role,
              (c.controlType === 'zeroWDR'
                ? 'Explicit zero-WDR model-assumption diagnostic (not a physically confirmed dry surface)'
                : 'Low-positive-exposure control') +
                ' matched by original orientation/elevation to Face ' +
                high,
              probe.score,
            );
            continue;
          }
        }
        const choice = choose(role, predicate);
        if (choice.face < 0) {
          issues.push(
            'Unmet ' +
              role +
              ' allocation: no remaining candidate satisfies control type, eligibility, budget, separation and orientation constraints',
          );
          break;
        }
        const controlText =
          c.controlType === 'zeroWDR'
            ? 'Explicit zero-WDR model-assumption diagnostic; not a confirmed physically dry surface'
            : 'Lowest 20% positive modeled exposure by original-area exact-tie midrank';
        add(
          choice.face,
          role,
          role === 'control'
            ? controlText +
                (matching ? '' : ' (orientation/elevation matching unavailable or disabled)')
            : label + ' · ' + role + ' primary research allocation',
          choice.score,
        );
      }
    }
    while (selected.length < c.budget) {
      const choice = choose('priority');
      if (choice.face < 0) break;
      add(
        choice.face,
        'priority',
        label + ' greedy criterion; deterministic original Face ID tie-break',
        choice.score,
      );
    }
    if (selected.length < c.budget)
      issues.push(
        'Partial feasible proposal: ' +
          selected.length +
          ' of ' +
          c.budget +
          ' sites; no remaining candidate meets all hard constraints. Greedy selection is not proof of global infeasibility.',
      );
    issues.push(...allocationIssues(ctx, c, selected, roles, method));
    const unmetOrientations = c.requiredOrientations.filter(
      (o) => !selected.some((i) => ctx.orientations[i] === o),
    );
    const sites = selected.map((i, k) =>
      siteRecord(ctx, c, i, roles[i], sequence[k].reason, k + 1, sequence[k].marginalGain),
    );
    const result = {
      applicationVersion: VERSION,
      sourceSignature: ctx.sourceSignature,
      method,
      label,
      constraints: c,
      ids: selected,
      sites,
      sequence,
      statistics: stats(ctx, selected, c, roles),
      filter: { ...f, reasons: undefined },
      issues,
      warnings,
      unmetOrientations,
      feasible: issues.length === 0,
      hardConstraintViolations: [],
      selectionDefinition:
        method === 'B'
          ? 'Greedy weighted priority + nearest-selected Euclidean distance / original bounding-box diagonal + inverse orientation count. User-normalized nonnegative trade-offs.'
          : method === 'C'
            ? 'Greedy marginal increase of log det(sum g*g^T + lambda I), fixed all-face original-area RMS scaling; no calibrated identifiability claim.'
            : 'Deterministic greedy selection under explicit hard constraints; not globally optimal.',
      controlDefinition:
        'Lowest 20% positive reference exposure by original-area exact-tie ascending midrank; model-zero WDR diagnostics only when explicitly selected',
      controlCutoff: ctx.positiveExposureCutoff,
      runtimeMs: clock() - began,
      candidateReduction: 'None; full eligible pool, no dense pairwise distance matrix',
      limitations: LIMITATIONS,
    };
    result.hardConstraintViolations = validatePlan(ctx, result);
    if ((method === 'C' || method === 'D') && !options.skipRegularizationSensitivity)
      result.regularizationSensitivity = [1e-8, 1e-6, 1e-4].map((lambda) => {
        const p =
          lambda === c.lambda
            ? result
            : select(ctx, { ...c, lambda }, method, { skipRegularizationSensitivity: true });
        return {
          lambda,
          ids: p.ids,
          numericalRank: p.statistics.responses.numericalRank,
          determinant: p.statistics.responses.determinant,
          regularizedLogDet: p.statistics.responses.regularizedLogDet,
        };
      });
    return result;
  }
  function compare(ctx, supplied) {
    const out = {};
    for (const method of ['A', 'B', 'C', 'D']) out[method] = select(ctx, supplied, method);
    return out;
  }
  function validatePlan(ctx, plan) {
    if (plan.sourceSignature !== ctx.sourceSignature)
      fail('Stale proposal: source analysis signature changed');
    const f = filter(ctx, plan.constraints),
      selected = [],
      violations = [];
    for (const face of plan.ids) {
      if (!f.eligible[face]) violations.push({ faceId: face, reason: f.reasons[face] });
      const v = canAdd(ctx, f.constraints, selected, face);
      if (v) violations.push({ faceId: face, reason: v });
      selected.push(face);
    }
    for (const face of f.constraints.lockedIDs)
      if (!selected.includes(face))
        violations.push({ faceId: face, reason: 'Required user lock is absent' });
    for (const group of f.constraints.requiredOrientations)
      if (!selected.some((i) => ctx.orientations[i] === group))
        violations.push({ orientation: group, reason: 'Required orientation is absent' });
    return violations;
  }
  function edit(ctx, plan, action) {
    if (plan.sourceSignature !== ctx.sourceSignature)
      fail('Stale proposal: source analysis signature changed');
    const c = constraints(ctx, plan.constraints),
      face = action.faceId;
    if (!Number.isInteger(face) || face < 0 || face >= ctx.n)
      fail('Invalid manual original Face ID');
    let selected = [...plan.ids],
      seq = plan.sequence.map((s) => ({ ...s }));
    if (action.type === 'lock') {
      if (!selected.includes(face)) fail('Select or add the face before locking it');
      if (!c.lockedIDs.includes(face)) c.lockedIDs.push(face);
    } else if (action.type === 'unlock') c.lockedIDs = c.lockedIDs.filter((i) => i !== face);
    else if (action.type === 'remove' || action.type === 'exclude') {
      if (c.lockedIDs.includes(face)) fail('Unlock the proposed location before removal');
      selected = selected.filter((i) => i !== face);
      seq = seq.filter((s) => s.faceId !== face);
      if (action.type === 'exclude' && !c.excludedIDs.includes(face)) c.excludedIDs.push(face);
    } else if (action.type === 'add') {
      const f = filter(ctx, c);
      if (!f.eligible[face]) fail('Manual face is ineligible: ' + f.reasons[face]);
      const v = canAdd(ctx, c, selected, face);
      if (v) fail('Manual addition violates ' + v);
      selected.push(face);
      seq.push({
        faceId: face,
        primaryRole: action.role || 'manual',
        reason: 'User-added eligible original analysis face; hard constraints checked',
        criterion: null,
      });
    } else if (action.type === 'annotate')
      c.annotations = {
        ...c.annotations,
        [face]: { ...c.annotations?.[face], ...action.annotation },
      };
    else fail('Unknown manual edit');
    const role = {};
    let H = [
      [0, 0],
      [0, 0],
    ];
    seq = seq.map((s, k) => {
      const before = matrixDiagnostics(H, c.lambda).regularizedLogDet,
        i = s.faceId,
        x = ctx.responses.alpha[i],
        y = ctx.responses.beta[i];
      H = [
        [H[0][0] + x * x, H[0][1] + x * y],
        [H[0][1] + x * y, H[1][1] + y * y],
      ];
      role[i] = s.primaryRole;
      return {
        ...s,
        order: k + 1,
        marginalGain: matrixDiagnostics(H, c.lambda).regularizedLogDet - before,
      };
    });
    const editedFilter = filter(ctx, c);
    const result = {
      ...plan,
      filter: { ...editedFilter, reasons: undefined },
      constraints: c,
      ids: selected,
      sequence: seq,
      sites: selected.map((i, k) =>
        siteRecord(ctx, c, i, role[i], seq[k].reason, k + 1, seq[k].marginalGain),
      ),
      statistics: stats(ctx, selected, c, role),
      issues: [],
      regularizationSensitivity: undefined,
    };
    result.hardConstraintViolations = validatePlan(ctx, result);
    if (result.hardConstraintViolations.length)
      fail(
        'Manual edit violates hard constraints: ' +
          result.hardConstraintViolations.map((v) => v.reason).join('; '),
      );
    result.issues = result.hardConstraintViolations.map(
      (v) =>
        'Manual plan constraint: ' +
        v.reason +
        (v.faceId !== undefined ? ' (Face ' + v.faceId + ')' : ''),
    );
    if (selected.length < c.budget)
      result.issues.push(
        'Manual partial proposal: ' +
          selected.length +
          ' of ' +
          c.budget +
          ' locations. Regenerate remaining locations after locking retained sites.',
      );
    result.issues.push(...allocationIssues(ctx, c, selected, role, plan.method));
    result.feasible = result.issues.length === 0;
    return result;
  }
  function exportPlan(ctx, plan, metadata = {}) {
    const violations = validatePlan(ctx, plan),
      planId =
        metadata.planId ||
        'avery-v73-' +
          new Date()
            .toISOString()
            .replace(/[^0-9]/g, '')
            .slice(0, 17),
      createdAt = metadata.createdAt || new Date().toISOString();
    const displayTransform = metadata.displayTransform;
    return {
      schemaVersion: 'avery-monitoring-plan/1.0',
      planId,
      createdAt,
      applicationVersion: 'V' + VERSION,
      sourceAnalysisSignature: ctx.sourceSignature,
      sourceGeometryIdentity: ctx.geometryIdentity,
      climateConfiguration: ctx.sourceConfig,
      referenceAndFuturePeriods: {
        referenceStart: ctx.sourceConfig.referenceStart,
        referenceEnd:
          ctx.sourceConfig.referenceStart !== undefined
            ? ctx.sourceConfig.referenceStart + 9
            : undefined,
        futureStart: ctx.sourceConfig.futureStart,
        futureEnd:
          ctx.sourceConfig.futureStart !== undefined ? ctx.sourceConfig.futureStart + 9 : undefined,
      },
      simulationParameters: { alpha: 0.15, beta: 0.2, threshold: 0.4 },
      annualMetric: ctx.metric,
      normalizedWeights: ctx.weights,
      weightDimensions: DIMENSIONS,
      method: plan.method,
      selectionMethod: plan.label,
      selectionConstraints: plan.constraints,
      roleAllocations: plan.constraints.roleCounts,
      coordinateUnits: ctx.units,
      coordinateUnitsProvenance: ctx.unitsProvenance,
      coordinateSystem: ctx.coordinateSystem,
      centroidMethod: ctx.centroidMethod,
      spacingDefinition:
        'Original 3D centroid Euclidean distance; default0.03 times original analysis bounding-box diagonal; exploratory, not installation clearance',
      responseScaling: {
        alpha: ctx.responses.scaleAlpha,
        beta: ctx.responses.scaleBeta,
        definition: ctx.responses.definition,
      },
      regularization: {
        lambda: plan.constraints.lambda,
        definition:
          'Positive diagonal regularization of scaled-response H; unregularized rank and singularity reported separately',
        alternatives:
          plan.regularizationSensitivity || plan.statistics.responses.regularizationDiagnostics,
      },
      selectionOrder: plan.ids,
      selectionSequence: plan.sequence,
      statistics: plan.statistics,
      constraintIssues: plan.issues,
      hardConstraintViolations: violations,
      limitations: LIMITATIONS,
      sites: plan.sites.map((s) => ({
        ...s,
        siteId: planId + '-F' + s.faceId,
        displayCoordinates:
          typeof displayTransform === 'function' ? displayTransform(s.originalCoordinates) : null,
        displayCoordinateDefinition:
          typeof displayTransform === 'function'
            ? 'Display-only existing registration; original coordinates above are used for calculations'
            : 'Unavailable in pure computational export; original coordinates remain authoritative',
        rawUnits: {
          E: ctx.metric === 'persistence' ? 'percent' : ctx.metric === 'longest' ? 'days' : 'index',
          C:
            ctx.metric === 'persistence'
              ? 'percentage points'
              : ctx.metric === 'longest'
                ? 'days'
                : 'index',
          P:
            ctx.metric === 'persistence'
              ? 'percentage points'
              : ctx.metric === 'longest'
                ? 'days'
                : 'index',
          S:
            ctx.metric === 'persistence'
              ? 'percentage points'
              : ctx.metric === 'longest'
                ? 'days'
                : 'index',
        },
      })),
      futureObservationTemplate: {
        status: 'Empty template; no field measurements supplied',
        fields: observationTemplate().trim().split(','),
        rows: [],
      },
    };
  }
  function csvCell(v) {
    const text =
      v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }
  function toCSV(plan) {
    const columns = [
      'site_id',
      'original_face_id',
      'orientation',
      'original_x',
      'original_y',
      'original_z',
      'coordinate_units',
      'display_x',
      'display_y',
      'display_z',
      'original_face_area',
      'existing',
      'proposed',
      'locked',
      'user_approved',
      'field_verified',
      'primary_role',
      'secondary_roles',
      'priority',
      'priority_class',
      'E_raw',
      'C_raw',
      'P_raw',
      'S_raw',
      'E_normalized',
      'C_normalized',
      'P_normalized',
      'S_normalized',
      'E_contribution',
      'C_contribution',
      'P_contribution',
      'S_contribution',
      'g_alpha_raw',
      'g_beta_raw',
      'g_alpha_scaled',
      'g_beta_scaled',
      'reference_exposure',
      'future_exposure',
      'baseline_metrics',
      'threshold_context',
      'selection_order',
      'selection_reason',
      'feasibility_status',
      'annotations',
      'source_analysis_signature',
      'plan_id',
      'annual_metric',
      'E_unit',
      'C_unit',
      'P_unit',
      'S_unit',
      'representative_model',
      'scenario',
      'representative_year',
      'solar_method',
      'reference_period_start',
      'future_period_start',
      'alpha',
      'beta',
      'wetness_threshold',
      'normalized_weights_E_C_P_S',
      'selection_method',
      'threshold_events',
      'signed_response_units',
      'elevation',
    ];
    return (
      [
        columns.join(','),
        ...plan.sites.map((s) =>
          [
            s.siteId,
            s.faceId,
            s.orientation,
            ...s.originalCoordinates,
            s.coordinateUnits,
            ...(s.displayCoordinates || [null, null, null]),
            s.originalFaceArea,
            s.existing,
            s.proposed,
            s.locked,
            s.userApproved,
            s.fieldVerified,
            s.primaryRole,
            s.secondaryRoles,
            s.priority,
            s.priorityClass,
            ...DIMENSIONS.map((k) => s.raw[k]),
            ...DIMENSIONS.map((k) => s.normalized[k]),
            ...DIMENSIONS.map((k) => s.weightedContributions[k]),
            s.signedResponses.alpha,
            s.signedResponses.beta,
            s.signedResponses.scaledAlpha,
            s.signedResponses.scaledBeta,
            s.raw.E,
            s.sourceContext.futureExposure,
            s.baselineSimulatedAnnualMetrics,
            {
              lower: s.sourceContext.thresholdLowValue,
              baseline: s.sourceContext.parameterBaseline,
              upper: s.sourceContext.thresholdHighValue,
            },
            s.selectionOrder,
            s.selectionReason,
            s.fieldFeasibilityStatus,
            s.annotations,
            plan.sourceAnalysisSignature,
            plan.planId,
            plan.annualMetric,
            s.rawUnits.E,
            s.rawUnits.C,
            s.rawUnits.P,
            s.rawUnits.S,
            plan.climateConfiguration.model,
            plan.climateConfiguration.scenario,
            plan.climateConfiguration.year,
            plan.climateConfiguration.method,
            plan.referenceAndFuturePeriods.referenceStart,
            plan.referenceAndFuturePeriods.futureStart,
            plan.simulationParameters.alpha,
            plan.simulationParameters.beta,
            plan.simulationParameters.threshold,
            plan.normalizedWeights,
            plan.method,
            s.thresholdEvents,
            s.responseUnits,
            s.elevation,
          ]
            .map(csvCell)
            .join(','),
        ),
      ].join('\r\n') + '\r\n'
    );
  }
  function observationTemplate() {
    return 'site_id,original_face_id,timestamp_iso8601,timezone,measurement_type,measurement_value,measurement_unit,instrument_id,quality_flag,notes\r\n';
  }
  return {
    VERSION,
    LIMITATIONS,
    spatialAudit,
    buildContext,
    responseScaling,
    overlap,
    defaults,
    constraints,
    filter,
    distance,
    matrixDiagnostics,
    responseMatrix,
    diagnostics,
    select,
    compare,
    validatePlan,
    edit,
    exportPlan,
    toCSV,
    observationTemplate,
    positiveCutoff,
  };
});
