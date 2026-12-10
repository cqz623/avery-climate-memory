// Selection-only worker: no climate records, recurrence, or annual-history matrices.
'use strict';
importScripts('site-selection.js');
let context = null,
  signature = null;
onmessage = (event) => {
  const q = event.data,
    started = performance.now();
  try {
    if (q.type === 'init') {
      context = SiteSelection.buildContext(q.source);
      signature = q.source.sourceSignature;
      postMessage({ id: q.id, type: q.type, signature, elapsedMs: performance.now() - started });
      return;
    }
    if (!context || signature !== q.signature)
      throw Error('Compatible completed V7.2 source required');
    const value =
      q.type === 'compare'
        ? SiteSelection.compare(context, q.constraints)
        : q.type === 'select'
          ? SiteSelection.select(context, q.constraints, q.method)
          : q.type === 'edit'
            ? SiteSelection.edit(context, q.plan, q.action)
            : null;
    if (!value) throw Error('Unknown selection operation');
    postMessage({
      id: q.id,
      type: q.type,
      signature,
      value,
      elapsedMs: performance.now() - started,
    });
  } catch (error) {
    postMessage({
      id: q.id,
      type: q.type,
      signature,
      error: String(error.message || error),
      elapsedMs: performance.now() - started,
    });
  }
};
