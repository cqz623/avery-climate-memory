/* V8.1 worker cache is isolated from every original climate key/cache. */
'use strict';
importScripts('observed-weather.js');
let spatial = null,
  generation = 0,
  activeId = null;
const runs = new Map();
function buffers(value, out = [], seen = new Set()) {
  if (!value || typeof value !== 'object') return out;
  if (ArrayBuffer.isView(value)) {
    if (!seen.has(value.buffer)) {
      seen.add(value.buffer);
      out.push(value.buffer);
    }
    return out;
  }
  for (const x of Object.values(value)) buffers(x, out, seen);
  return out;
}
function post(value) {
  const copy = structuredClone(value);
  postMessage(copy, buffers(copy));
}
function current(signature) {
  const result = runs.get(signature);
  if (!result)
    throw Error(
      'Observed run unavailable or evicted; run the compatible weather configuration again',
    );
  runs.delete(signature);
  runs.set(signature, result);
  return result;
}
onmessage = async ({ data: q }) => {
  try {
    if (q.type === 'init') {
      generation++;
      activeId = null;
      runs.clear();
      spatial = ObservedWeather.prepareSpatial(q.spatial);
      post({
        type: 'init',
        id: q.id,
        geometryIdentity: spatial.geometryIdentity,
        faceCount: spatial.n,
      });
      return;
    }
    if (q.type === 'cancel') {
      generation++;
      activeId = null;
      post({ type: 'cancel', id: q.id, cancelled: true });
      return;
    }
    if (!spatial) throw Error('Original spatial data must initialize observed worker');
    if (q.type === 'run') {
      const version = ++generation;
      activeId = q.id;
      const dataset = ObservedWeather.requireDataset(q.dataset),
        profile = ObservedWeather.validateProfile(q.profile),
        config = ObservedWeather.validateConfig(dataset, profile, q.config),
        signature = ObservedWeather.signature(spatial, dataset, profile, config);
      let result = runs.get(signature),
        cached = !!result;
      if (!result)
        result = await ObservedWeather.simulate(spatial, dataset, profile, config, {
          siteIds: q.sites,
          isCancelled: () => version !== generation,
          onProgress: (progress) => {
            if (version === generation) post({ type: 'run', id: q.id, signature, progress });
          },
        });
      if (version !== generation) {
        post({ type: 'run', id: q.id, signature, cancelled: true });
        return;
      }
      result.siteHistories = {};
      for (const face of [...new Set(q.sites || spatial.sites.map((s) => s.face_id))].slice(0, 32))
        result.siteHistories[face] = ObservedWeather.historyForFace(result, face);
      runs.delete(signature);
      runs.set(signature, result);
      while (runs.size > 2) runs.delete(runs.keys().next().value);
      const output = ObservedWeather.publicResult(result),
        values = ObservedWeather.mapAt(result, result.dates[0]);
      output.performance = {
        ...output.performance,
        cached,
        runCacheEntries: runs.size,
        dayCacheEntries: result._mapCache.size,
        historyCacheEntries: result._historyCache.size,
        checkpointBytes: result._checkpoints.reduce((s, x) => s + x.state.byteLength, 0),
      };
      output.performance.resultBytes = buffers(output).reduce((s, b) => s + b.byteLength, 0);
      post({ type: 'run', id: q.id, signature, result: output, values });
      if (activeId === q.id) activeId = null;
      return;
    }
    const result = current(q.signature);
    if (q.type === 'map') {
      const values = ObservedWeather.mapAt(result, q.date);
      post({
        type: 'map',
        id: q.id,
        signature: q.signature,
        date: q.date,
        values,
        cache: {
          runs: runs.size,
          days: result._mapCache.size,
          histories: result._historyCache.size,
        },
      });
      return;
    }
    if (q.type === 'history') {
      post({
        type: 'history',
        id: q.id,
        signature: q.signature,
        history: ObservedWeather.historyForFace(result, q.face),
      });
      return;
    }
    if (q.type === 'export') {
      const prediction = ObservedWeather.exportPredictions(
        result,
        result._dataset,
        result._profile,
        q.sites,
        q.plan || null,
        { runId: q.runId },
      );
      post({
        type: 'export',
        id: q.id,
        signature: q.signature,
        prediction,
        csv: ObservedWeather.predictionCSV(prediction),
      });
      return;
    }
    throw Error('Unknown observed-weather worker command');
  } catch (error) {
    if (q.type === 'run' && activeId !== q.id) {
      post({ type: 'run', id: q.id, cancelled: true });
      return;
    }
    if (activeId === q.id) activeId = null;
    post({ type: q.type, id: q.id, signature: q.signature, error: String(error.message || error) });
  }
};
