/** Formatos de texto, moneda, fecha y hora. */
import { FESTIVOS } from './parametros';

const NBSP = ' ';

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
export const dinero = (n: number) => `$${NBSP}${Math.round(n || 0).toLocaleString('es-CO')}`;
export const millones = (n: number) =>
  `$${NBSP}${(n / 1e6).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}${NBSP}M`;
export const fecha = (d: string) => (d ? d.split('-').reverse().join('/') : 'Sin fecha');

/** Minutos desde la medianoche a "1:20 p. m." */
export function hora(m: number) {
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
export function duracion(m: number) {
  const t = Math.abs(Math.round(m));
  const h = Math.floor(t / 60);
  const r = t % 60;
  if (!h) return `${r} min`;
  return r ? `${h} h ${r} min` : `${h} h`;
}

export function sumarDias(d: string, n: number) {
  const x = new Date(`${d}T12:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export function esHabil(d: string) {
  const dia = new Date(`${d}T12:00:00Z`).getUTCDay();
  return dia !== 0 && dia !== 6 && !(d in FESTIVOS);
}
export function siguienteHabil(d: string) {
  let x = d;
  while (!esHabil(x)) x = sumarDias(x, 1);
  return x;
}
/** Días hábiles entre dos fechas, sin contar ninguna de las dos. */
export function diasHabilesEntre(desde: string, hasta: string) {
  let n = 0;
  for (let d = sumarDias(desde, 1); d < hasta; d = sumarDias(d, 1)) if (esHabil(d)) n++;
  return n;
}

const conFormato = (d: string, opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-CO', { timeZone: 'UTC', ...opciones }).format(
    new Date(`${d}T12:00:00Z`),
  );
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Martes 15 de diciembre de 2026" */
export const fechaLarga = (d: string) =>
  mayuscula(
    conFormato(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  ).replace(',', '');
/** "25 dic" */
export const fechaCorta = (d: string) =>
  `${Number(d.slice(8))} ${conFormato(d, { month: 'long' }).slice(0, 3)}`;
/** "2026-12" a "diciembre" */
export const nombreMes = (mes: string) => conFormato(`${mes}-15`, { month: 'long' });
export const decimal = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 });
export const porciento = (n: number) => `${decimal(n)}${NBSP}%`;

const UNIDADES =
  'cero un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiún veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(
    ' ',
  );
const DECENAS = 'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const CENTENAS =
  'ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'.split(
    ' ',
  );
/** Número en palabras, delante de un sustantivo masculino: "veintiún mil uno" es "veintiún mil un". */
export function enLetras(n: number): string {
  if (n < 30) return UNIDADES[n];
  if (n < 100) return DECENAS[Math.floor(n / 10) - 3] + (n % 10 ? ` y ${UNIDADES[n % 10]}` : '');
  if (n === 100) return 'cien';
  if (n < 1000) return CENTENAS[Math.floor(n / 100) - 1] + (n % 100 ? ` ${enLetras(n % 100)}` : '');
  const [divisor, nombre] = n < 1e6 ? [1000, 'mil'] : [1e6, n < 2e6 ? 'millón' : 'millones'];
  const alto = Math.floor(n / Number(divisor));
  const resto = n % Number(divisor);
  const inicio = divisor === 1000 && alto === 1 ? 'mil' : `${enLetras(alto)} ${nombre}`;
  return inicio + (resto ? ` ${enLetras(resto)}` : '');
}
/** "doce millones de pesos", "tres mil pesos" */
export const pesosEnLetras = (n: number) =>
  `${enLetras(Math.round(n))}${n >= 1e6 && Math.round(n) % 1e6 === 0 ? ' de' : ''} pesos`;

/** Minúsculas y sin tildes, para comparar textos. */
export const llano = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
