// Moneda de cada país: cómo se escribe y de a cuánto se redondea. Sin dependencias.
(function (root) {
  const TABLA = {
    COP: ['es-CO', 1000, 'CO'], MXN: ['es-MX', 10, 'MX'], EUR: ['es-ES', 1, 'ES'],
    ARS: ['es-AR', 1000, 'AR'], CLP: ['es-CL', 1000, 'CL'], PEN: ['es-PE', 1, 'PE'],
    USD: ['es-US', 1, 'US'], PAB: ['es-PA', 1, 'PA'], CRC: ['es-CR', 1, 'CR'],
    GTQ: ['es-GT', 1, 'GT'], DOP: ['es-DO', 10, 'DO'], UYU: ['es-UY', 10, 'UY']
  };

  function infoMoneda(moneda) {
    const t = TABLA[moneda];
    return t ? {moneda, locale: t[0], unidad: t[1], pais: t[2]} : {moneda, locale: 'es', unidad: 1, pais: null};
  }

  const cache = {};
  function formato(monto, moneda) {
    if (!cache[moneda]) {
      const i = infoMoneda(moneda), d = i.unidad >= 10 ? 0 : 2;
      try {
        const f = new Intl.NumberFormat(i.locale, {style: 'currency', currency: moneda, currencyDisplay: 'narrowSymbol', minimumFractionDigits: d, maximumFractionDigits: d});
        cache[moneda] = n => f.format(n);
      } catch (e) {
        cache[moneda] = n => '$' + Number(n).toFixed(d);
      }
    }
    return cache[moneda](monto);
  }

  const api = {infoMoneda, formato};
  root.Dinero = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
