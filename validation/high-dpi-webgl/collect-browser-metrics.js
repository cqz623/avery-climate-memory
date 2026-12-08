// Read-only: paste into DevTools on the affected page; this file is not loaded by the site.
(() => {
  const host = document.querySelector('#view');
  const canvas = host?.querySelector('canvas');
  if (!canvas) throw new Error('No Avery viewer canvas found');
  const gl =
    canvas.getContext('webgl2') ||
    canvas.getContext('webgl') ||
    canvas.getContext('experimental-webgl');
  if (!gl) throw new Error('No existing WebGL context');
  const r = canvas.getBoundingClientRect();
  const extension = gl.getExtension('WEBGL_debug_renderer_info');
  const result = {
    browser: navigator.userAgent,
    viewport: [innerWidth, innerHeight],
    devicePixelRatio,
    host: [host.clientWidth, host.clientHeight],
    canvasCSS: [r.width, r.height],
    canvasAttributes: [canvas.width, canvas.height],
    actualDrawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    viewportGL: Array.from(gl.getParameter(gl.VIEWPORT)),
    scissorGL: Array.from(gl.getParameter(gl.SCISSOR_BOX)),
    scissorEnabled: gl.isEnabled(gl.SCISSOR_TEST),
    contextLost: gl.isContextLost(),
    gpu: extension
      ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
      : gl.getParameter(gl.RENDERER),
  };
  console.log(JSON.stringify(result, null, 2));
  return result;
})();
