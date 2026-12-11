// Curva suave que pasa por cada punto sin inventar picos (interpolación cúbica monótona de Fritsch–Carlson).
// La usa la gráfica del Historial para dibujar "lo que quedó" de cada mes como una marea.
(function (root) {
  const f = n => String(Math.round(n * 10) / 10);

  // puntos: [[x, y], ...] con x creciente. Devuelve el atributo d de un <path> de SVG.
  function camino(puntos) {
    const p = (puntos || []).filter(q => Number.isFinite(q?.[0]) && Number.isFinite(q?.[1]));
    if (!p.length) return '';
    let d = `M${f(p[0][0])},${f(p[0][1])}`;
    if (p.length === 1) return d;
    const n = p.length;
    // Pendiente de cada tramo; si dos puntos comparten x, el tramo cuenta como plano.
    const s = [];
    for (let i = 0; i < n - 1; i++) {
      const dx = p[i + 1][0] - p[i][0];
      s.push(dx > 0 ? (p[i + 1][1] - p[i][1]) / dx : 0);
    }
    // Pendiente en cada punto: promedio de sus tramos; cero en los picos y valles para no pasarse.
    const m = p.map((_, i) => i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2);
    for (let i = 0; i < n - 1; i++) {
      if (s[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
      const a = m[i] / s[i], b = m[i + 1] / s[i], h = a * a + b * b;
      if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * s[i]; m[i + 1] = t * b * s[i]; }
    }
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = p[i], [x1, y1] = p[i + 1], dx = (x1 - x0) / 3;
      d += `C${f(x0 + dx)},${f(y0 + m[i] * dx)} ${f(x1 - dx)},${f(y1 - m[i + 1] * dx)} ${f(x1)},${f(y1)}`;
    }
    return d;
  }

  const api = {camino};
  root.Curva = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
