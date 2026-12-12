// Los textos de la app en español e inglés. El español es el idioma por defecto y el respaldo de cualquier clave.
// Un texto es una cadena con huecos {x} o una función que recibe los datos (para plurales y frases que cambian).
// t() es para textContent; th() es para innerHTML: escapa cada dato, salvo los que vienen como {html: '...'}.
// Sin dependencias: lo usan la página y las pruebas de Node.
(function (root) {
  const MESES = {
    es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };
  const DIAS = {
    es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  };
  const plural = (uno, varios) => ({n}) => (+n === 1 ? uno : varios).replace('{n}', n);

  const ES = {
    'comun.meses': plural('1 mes', '{n} meses'),
  };

  const EN = {
    'comun.meses': plural('1 month', '{n} months'),
  };

  const TEXTOS = {es: ES, en: EN};
  let actual = 'es';
  const valido = l => l === 'es' || l === 'en';
  const idioma = () => actual;
  const ponerIdioma = l => (actual = l === 'en' ? 'en' : 'es');

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  function armar(clave, datos, escapar) {
    const v = clave in TEXTOS[actual] ? TEXTOS[actual][clave] : TEXTOS.es[clave];
    if (v === undefined) return clave;
    const d = {};
    for (const [k, x] of Object.entries(datos || {})) d[k] = x && typeof x === 'object' && 'html' in x ? x.html : escapar ? esc(x) : String(x ?? '');
    if (typeof v === 'function') return v(d);
    return v.replace(/\{(\w+)\}/g, (m, k) => (k in d ? d[k] : m));
  }
  const t = (clave, datos) => armar(clave, datos, false);
  const th = (clave, datos) => armar(clave, datos, true);

  // El idioma de la persona: el de su configuración; si no hay, el que vio por última vez este navegador;
  // si tampoco, el del navegador (en… es inglés); si no, español.
  function elegir({config, guardado, navegador} = {}) {
    if (valido(config)) return config;
    if (valido(guardado)) return guardado;
    return /^en\b/i.test(String(navegador || '')) ? 'en' : 'es';
  }

  const mes = (i, corto) => { const n = MESES[actual][i] || ''; return corto ? n.slice(0, 3) : n; };
  const dia = i => DIAS[actual][i] || '';

  const api = {TEXTOS, MESES, DIAS, idioma, ponerIdioma, t, th, elegir, mes, dia, esc};
  root.Textos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
