// Ayudas comunes y el estado de la app. Los demás archivos de ui/ se cargan después de este.
window.App = window.App || {};
const C = window.Calculos;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const hoyStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const EJEMPLO = {moneda:'USD', categorias:[
  {id:'mercado',nombre:'Mercado',limite:450},{id:'comida',nombre:'Comida fuera',limite:220},
  {id:'transporte',nombre:'Transporte',limite:200},{id:'compras',nombre:'Compras y gustos',limite:250},
  {id:'salidas',nombre:'Salidas',limite:120},{id:'cuidado',nombre:'Cuidado personal',limite:80},
  {id:'otros',nombre:'Otros',limite:100}]};

const E = App.estado = {uid: null, cfg: null, movs: [], meses: {}, dias: {}, mesesFresco: false, listo: {cfg: false, movs: false, meses: false, dias: false}};
let toastT = 0;
let money = n => '$' + n.toFixed(2);

function setMoney(cur){
  let f0, f2;
  try { f0 = new Intl.NumberFormat('es-US',{style:'currency',currency:cur,maximumFractionDigits:0}); f2 = new Intl.NumberFormat('es-US',{style:'currency',currency:cur,minimumFractionDigits:2,maximumFractionDigits:2}); }
  catch(e){ f0 = f2 = {format: n => '$' + n.toFixed(2)}; }
  money = n => (Math.abs(n - Math.round(n)) < .005 ? f0 : f2).format(n);
}
setMoney('USD');

function parseMonto(s){
  s = String(s).replace(/[^\d.,]/g, '');
  if (s.includes(',') && !s.includes('.') && /,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else s = s.replace(/,/g, '');
  const n = Number(s); return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
}
function fechaCorta(f){ const [, m, d] = (f || '').split('-'); return m ? `${+d} ${MESES[+m-1].slice(0,3)}` : ''; }
function catNombre(id){ return id === 'ingreso' ? 'Ingreso' : id === 'ahorro' ? 'A mi ahorro' : (E.cfg?.categorias.find(c => c.id === id)?.nombre || 'Otros'); }
const tipoDe = cat => cat === 'ingreso' ? 'ingreso' : cat === 'ahorro' ? 'ahorro' : 'gasto';
const mesHoy = () => hoyStr().slice(0, 7);
const mesLargo = m => { const i = +m.slice(5) - 1; return MESES[i][0].toUpperCase() + MESES[i].slice(1) + ' ' + m.slice(0, 4); };
const conSigno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n));
const corto = n => { const a = Math.abs(n), s = n > 0 ? '+' : n < 0 ? '−' : ''; return s + (a >= 10000 ? '$' + (a / 1000).toFixed(0) + 'k' : money(Math.round(a))); };
function aviso(el, t, mala){ const m = $(el); m.textContent = t; m.classList.toggle('bad', !!mala); }
function toast(t, conDeshacer){
  $('toastTxt').textContent = t; $('deshacer').hidden = !conDeshacer; $('toast').hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 6000);
}

function confirmar({titulo, texto, detalle, boton}){
  const d = $('conf');
  $('confTit').textContent = titulo; $('confTxt').textContent = texto || '';
  $('confDet').innerHTML = detalle || ''; $('confDet').hidden = !detalle;
  $('confSi').textContent = boton || 'Sí, borrar';
  d.returnValue = '';
  return new Promise(res => {
    d.addEventListener('close', () => res(d.returnValue === 'si'), {once: true});
    d.showModal(); $('confNo').focus();
  });
}
$('conf').addEventListener('click', e => { if (e.target === $('conf')) $('conf').close('no'); });
App.vistas = App.vistas || {};
App.repintar = () => { for (const v of Object.values(App.vistas)) v.pintar(); };
App.ui = {$, esc, pad, hoyStr, mesHoy, MESES, fechaCorta, conSigno, toast, confirmar, aviso, money: n => money(n)};
