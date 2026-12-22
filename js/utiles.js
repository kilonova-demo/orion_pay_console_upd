/* ==========================================================================
   ORION · Utilidades: selección, texto, moneda y fechas
   ========================================================================== */
'use strict';

const $ = (s, raiz = document) => raiz.querySelector(s);
const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n, clase = '') => `<svg class="ico ${clase}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const num = v => parseFloat(v) || 0;
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const dinero = n => '$\u00a0' + Math.round(+n || 0).toLocaleString('es-CO');
const millones = n => '$\u00a0' + (n / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' M';
const fecha = d => d ? d.split('-').reverse().join('/') : 'Sin fecha';
const hora = m => {
  const h = Math.floor(m / 60) % 24, mm = String(Math.floor(m % 60)).padStart(2, '0');
  return `${h % 12 || 12}:${mm} ${h < 12 ? 'a. m.' : 'p. m.'}`;
};
const duracion = m => {
  m = Math.abs(Math.round(m));
  const h = Math.floor(m / 60), r = m % 60;
  return h ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`;
};
const sumarDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const esHabil = d => { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !(d in FESTIVOS); };
const siguienteHabil = d => { while (!esHabil(d)) d = sumarDias(d, 1); return d; };
const hexadecimal = n => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
const nombre = u => u === 'sistema' ? 'ORION (automático)' : USUARIOS[u]?.nombre || 'Sin asignar';

/** Días hábiles entre dos fechas, sin contar ninguna de las dos. */
function diasHabilesEntre(desde, hasta) {
  let n = 0;
  for (let d = sumarDias(desde, 1); d < hasta; d = sumarDias(d, 1))
    if (esHabil(d))
      n++;
  return n;
}
const conFormato = (d, opciones) => new Intl.DateTimeFormat('es-CO', { timeZone: 'UTC', ...opciones }).format(new Date(`${d}T12:00:00Z`));
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Martes 15 de diciembre de 2026" */
const fechaLarga = (d) => mayuscula(conFormato(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })).replace(',', '');
/** "25 dic" */
const fechaCorta = (d) => `${Number(d.slice(8))} ${conFormato(d, { month: 'long' }).slice(0, 3)}`;
/** "2026-12" a "diciembre" */
const nombreMes = (mes) => conFormato(`${mes}-15`, { month: 'long' });
const decimal = (n) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });
const porciento = (n) => `${decimal(n)}\u00a0%`;
const UNIDADES = 'cero un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const DECENAS = 'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const CENTENAS = 'ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(' ');
/** Número en palabras, delante de un sustantivo masculino: "veintiún mil uno" es "veintiún mil un". */
function enLetras(n) {
  if (n < 30)
    return UNIDADES[n];
  if (n < 100)
    return DECENAS[Math.floor(n / 10) - 3] + (n % 10 ? ` y ${UNIDADES[n % 10]}` : '');
  if (n === 100)
    return 'cien';
  if (n < 1000)
    return CENTENAS[Math.floor(n / 100) - 1] + (n % 100 ? ` ${enLetras(n % 100)}` : '');
  const [divisor, nombre] = n < 1e6 ? [1000, 'mil'] : [1e6, n < 2e6 ? 'millón' : 'millones'];
  const alto = Math.floor(n / Number(divisor));
  const resto = n % Number(divisor);
  const inicio = divisor === 1000 && alto === 1 ? 'mil' : `${enLetras(alto)} ${nombre}`;
  return inicio + (resto ? ` ${enLetras(resto)}` : '');
}
/** "doce millones de pesos", "tres mil pesos" */
const pesosEnLetras = (n) => `${enLetras(Math.round(n))}${n >= 1e6 && Math.round(n) % 1e6 === 0 ? ' de' : ''} pesos`;
/** Minúsculas y sin tildes, para comparar textos. */
const llano = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
