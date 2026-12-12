// El idioma de la página: llena los textos marcados en index.html y avisa a las pantallas cuando cambia.
// data-t: texto fijo, se llena siempre. data-t-js: el texto inicial de algo que después escribe el código; se llena
// solo al arrancar. data-t-placeholder, data-t-aria, data-t-title y data-t-value: atributos.
// Antes de que lleguen los datos manda lo que vio este navegador (o su idioma); después, la configuración de la persona.
App.idioma = (() => {
  const CLAVE = 'mi-mes-idioma';
  const ganchos = [];
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch(e){ return null; } };
  const recordar = l => { try { localStorage.setItem(CLAVE, l); } catch(e){ /* sin localStorage: no se recuerda */ } };

  function aplicar(raiz = document, inicio = false){
    const t = Textos.t;
    for (const el of raiz.querySelectorAll('[data-t]')) el.innerHTML = t(el.dataset.t);
    if (inicio) for (const el of raiz.querySelectorAll('[data-t-js]')) el.innerHTML = t(el.dataset.tJs);
    for (const el of raiz.querySelectorAll('[data-t-placeholder]')) el.placeholder = t(el.dataset.tPlaceholder);
    for (const el of raiz.querySelectorAll('[data-t-aria]')) el.setAttribute('aria-label', t(el.dataset.tAria));
    for (const el of raiz.querySelectorAll('[data-t-title]')) el.title = t(el.dataset.tTitle);
    // Un valor que la persona no cambió (vacío o el de algún idioma) pasa al idioma nuevo.
    for (const el of raiz.querySelectorAll('[data-t-value]')){
      const k = el.dataset.tValue;
      if (!el.value || Object.values(Textos.TEXTOS).some(d => d[k] === el.value)) el.value = t(k);
    }
    document.documentElement.lang = Textos.idioma();
  }

  // Cambia el idioma de la página. true si cambió. No guarda nada en la configuración.
  function poner(l){
    const antes = Textos.idioma();
    if (Textos.ponerIdioma(l) === antes) return false;
    aplicar();
    for (const f of ganchos) try { f(); } catch(e){ /* un gancho roto no detiene a los demás */ }
    return true;
  }

  // Al llegar la configuración: su idioma manda (sin idioma, español). Sin configuración todavía, la misma regla
  // que al arrancar, para no saltar de idioma. Devuelve true si cambió; quien llama repinta.
  const sinDatos = () => Textos.elegir({guardado: leer(), navegador: navigator.language});
  function conConfig(cfg){
    const l = cfg ? (cfg.idioma === 'en' ? 'en' : 'es') : sinDatos();
    if (cfg) recordar(l);
    return poner(l);
  }

  // La persona eligió un idioma en Más. Con presupuesto se guarda en su configuración primero; si falla, no cambia.
  async function cambiar(l){
    l = l === 'en' ? 'en' : 'es';
    if (E.cfg) await App.datos.guardarConfig({idioma: l});
    recordar(l);
    if (poner(l)) App.repintar();
  }

  // Lo que el código escribe una sola vez (el título, los estados) se vuelve a escribir con un gancho.
  const alCambiar = f => { ganchos.push(f); };

  Textos.ponerIdioma(sinDatos());
  aplicar(document, true);
  return {aplicar, conConfig, cambiar, alCambiar};
})();
