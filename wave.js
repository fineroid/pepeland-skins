(() => {
  'use strict';
  const canvas = document.querySelector('.catalog-wave-motion');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const host = canvas.parentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const period = 2048;

  function makePattern() {
    const tableSize = 4096;
    const cdf = new Float64Array(tableSize + 1);
    const step = 8 / tableSize;
    const density = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
    for (let i = 1; i <= tableSize; i++) {
      cdf[i] = cdf[i - 1] + step * (density((i - 1) * step) + density(i * step)) / 2;
    }
    function normal(x) {
      const position = Math.min(Math.abs(x) / step, tableSize);
      const index = Math.floor(position);
      const area = cdf[index] + (index < tableSize ? (cdf[index + 1] - cdf[index]) * (position - index) : 0);
      return 0.5 + (x < 0 ? -area : area);
    }
    const centers = new Float64Array(period);
    for (let i = 0; i < period; i++) {
      const theta = 2 * Math.PI * (i + 0.375) / period;
      centers[i] = 0.5 + 0.055 * Math.sin(2 * theta + 0.45)
        + (0.15 + 0.035 * Math.sin(3 * theta - 0.8)) * Math.sin(10 * theta + 0.55 * Math.sin(4 * theta))
        + 0.055 * Math.sin(23 * theta + 1.15) + 0.022 * Math.sin(28 * theta - 0.6);
    }
    const pattern = document.createElement('canvas');
    pattern.width = period * 2;
    pattern.height = 64;
    const paint = pattern.getContext('2d');
    const image = paint.createImageData(period, 64);
    const bands = [[56, 44, 0.42], [33, 22, 0.58], [17, 10, 0.30]];
    for (let i = 0; i < period; i++) {
      const slope = (centers[(i + 1) % period] - centers[(i + period - 1) % period]) * 32;
      const scale = Math.hypot(1, slope);
      for (let j = 0; j < 64; j++) {
        const distance = Math.abs((j + 0.375) * 4 - centers[i] * 256) / scale;
        let transparency = 1;
        for (const [width, sigma, opacity] of bands) {
          const alpha = opacity * (normal((distance + width) / sigma) - normal((distance - width) / sigma));
          transparency *= 1 - alpha;
        }
        const offset = (j * period + i) * 4;
        image.data[offset] = 82;
        image.data[offset + 1] = 82;
        image.data[offset + 2] = 91;
        image.data[offset + 3] = Math.round(255 * (1 - transparency));
      }
    }
    paint.putImageData(image, 0, 0);
    paint.putImageData(image, period, 0);
    return pattern;
  }

  const pattern = makePattern();
  let frame = 0;
  let lastTime = null;
  let elapsed = 0;
  let sourceWidth = 0;
  function resize() {
    const width = Math.round(host.getBoundingClientRect().width / 2);
    if (canvas.width !== width || canvas.height !== 100) {
      canvas.width = width;
      canvas.height = 100;
    }
    sourceWidth = width * 0.0001875 * period;
  }
  function draw() {
    if (!canvas.width || !sourceWidth) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.globalAlpha = 0.46 * (1 + 0.28 * Math.sin(2 * Math.PI * elapsed / 4.5));
    let start = (elapsed / 40 * period) % period;
    let remaining = sourceWidth;
    let destination = 0;
    while (remaining > 0) {
      const span = Math.min(remaining, pattern.width - start);
      const width = canvas.width * span / sourceWidth;
      context.drawImage(pattern, start, 19.2, span, 25.6, destination, 0, width, 100);
      destination += width;
      remaining -= span;
      start = 0;
    }
    context.globalAlpha = 1;
  }
  function visible() {
    return !document.hidden && document.body.classList.contains('show-catalog-wave');
  }
  function tick(time) {
    frame = 0;
    if (!visible() || reduced.matches) {
      lastTime = null;
      return;
    }
    if (lastTime !== null) elapsed += (time - lastTime) / 1000;
    lastTime = time;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = null;
    if (!visible()) return;
    resize();
    draw();
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  new MutationObserver(refresh).observe(document.body, {attributes: true, attributeFilter: ['class']});
  if ('ResizeObserver' in window) new ResizeObserver(refresh).observe(host);
  else window.addEventListener('resize', refresh);
  document.addEventListener('visibilitychange', refresh);
  reduced.addEventListener('change', refresh);
  refresh();
})();
