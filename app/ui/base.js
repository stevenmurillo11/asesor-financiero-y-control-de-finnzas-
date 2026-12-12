// Ayudas comunes y el estado de la app. Los demás archivos de ui/ se cargan después de este.
window.App = window.App || {};
const C = window.Calculos;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
// Los textos salen de logica/textos.js: tx() para textContent y hx() para innerHTML (escapa los datos).
const tx = (k, d) => Textos.t(k, d), hx = (k, d) => Textos.th(k, d);
const hoyStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
// El presupuesto de ejemplo, con los nombres en el idioma de la app en el momento de usarlo.
const ejemplo = () => ({moneda:'USD', categorias:[['mercado',450],['comida',220],['transporte',200],['compras',250],['salidas',120],['cuidado',80],['otros',100]]
  .map(([id, limite]) => ({id, nombre: tx('ej.' + id), limite}))});
// El idioma va en la configuración nueva solo si es inglés: sin él, la app está en español.
const idiomaElegido = () => Textos.idioma() === 'en' ? {idioma: 'en'} : {};

const E = App.estado = {uid: null, cfg: null, movs: [], meses: {}, dias: {}, mesesFresco: false, listo: {cfg: false, movs: false, meses: false, dias: false}};
let toastT = 0;
let money = n => Dinero.formato(n, 'USD');

function setMoney(cur){ money = n => Dinero.formato(n, cur || 'USD'); }

const parseMonto = s => Dinero.leer(s, E.cfg?.moneda || 'USD');
function fechaCorta(f){ const [, m, d] = (f || '').split('-'); return m ? tx('fecha.corta', {d: +d, mes: Textos.mes(+m - 1, true)}) : ''; }
function catNombre(id){ return id === 'ingreso' ? tx('cat.ingreso') : id === 'ahorro' ? tx('cat.ahorro') : (E.cfg?.categorias.find(c => c.id === id)?.nombre || tx('cat.otros')); }
const tipoDe = cat => cat === 'ingreso' ? 'ingreso' : cat === 'ahorro' ? 'ahorro' : 'gasto';
const mesHoy = () => hoyStr().slice(0, 7);
const mesLargo = m => { const n = Textos.mes(+m.slice(5) - 1); return n[0].toUpperCase() + n.slice(1) + ' ' + m.slice(0, 4); };
// Un mes dentro de una frase («· diciembre 2026» o «· December 2026»).
const mesPeriodo = m => tx('periodo.mes', {mes: mesLargo(m)});
const conSigno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
const corto = n => { const a = Math.abs(n), s = n > 0 ? '+' : n < 0 ? '−' : ''; return s + (a >= 10000 ? '$' + (a / 1000).toFixed(0) + 'k' : money(Math.round(a)).replace(/[.,]00$/, '')); };
function aviso(el, t, mala){ const m = $(el); m.textContent = t; m.classList.toggle('bad', !!mala); }
function toast(t, conDeshacer){
  $('toastTxt').textContent = t; $('deshacer').hidden = !conDeshacer; $('toast').hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 6000);
}

function confirmar({titulo, texto, detalle, boton}){
  const d = $('conf');
  $('confTit').textContent = titulo; $('confTxt').textContent = texto || '';
  $('confDet').innerHTML = detalle || ''; $('confDet').hidden = !detalle;
  $('confSi').textContent = boton || tx('conf.borrar');
  d.returnValue = '';
  return new Promise(res => {
    d.addEventListener('close', () => res(d.returnValue === 'si'), {once: true});
    d.showModal(); $('confNo').focus();
  });
}
$('conf').addEventListener('click', e => { if (e.target === $('conf')) $('conf').close('no'); });
App.vistas = App.vistas || {};
App.repintar = () => { for (const v of Object.values(App.vistas)) v.pintar(); };
App.ui = {$, esc, pad, hoyStr, mesHoy, fechaCorta, conSigno, toast, confirmar, aviso, money: n => money(n)};
// Las cifras grandes se achican según cuántos caracteres tienen, para que un monto largo quepa en el celular (estilos.css usa --n).
document.querySelectorAll('.big').forEach(el => {
  const medir = () => el.style.setProperty('--n', Math.max(4, el.textContent.trim().length));
  medir(); new MutationObserver(medir).observe(el, {childList: true, characterData: true, subtree: true});
});
