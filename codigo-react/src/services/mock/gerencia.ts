/**
 * Seis meses de operaciones simuladas. Todos los indicadores salen de la misma lista,
 * así que los totales de una gráfica coinciden con los de las demás.
 */
import { decimal, esHabil, nombreMes, porciento, sumarDias } from '@/domain/formato';
import { HOY, META_CUMPLIMIENTO } from '@/domain/parametros';
import type { DiaSemana, Lectura, ResumenMensual, Totales } from '@/types/gerencia';
import type { UsuarioId } from '@/types/pagos';
import { USUARIOS } from './semillas';

interface Historica {
  fecha: string;
  usuario: UsuarioId;
  valor: number;
  minutos: number;
  estado: 'aTiempo' | 'tarde' | 'rechazada';
  devuelta: boolean;
  causa: string;
}

const PRIMER_MES = '2026-07';
const CAPACIDAD = 26;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes'];
/** Llegadas habituales, por día de la semana. */
const LLEGADAS = [0, 35, 27, 22, 24, 18];
/** Parte de las operaciones que recibe cada analista y su tendencia a demorarse. */
const EQUIPO: [UsuarioId, number, number][] = [
  ['mruiz', 0.26, 1.7],
  ['mcastro', 0.2, 0.8],
  ['dpena', 0.17, 0.9],
  ['cortiz', 0.15, 1],
  ['snino', 0.12, 0.7],
  ['avelez', 0.1, 0.6],
];
const CAUSAS: [string, number][] = [
  ['Espera de la segunda firma', 0.36],
  ['Más llegadas que capacidad', 0.27],
  ['Datos o soportes incompletos', 0.19],
  ['Llegó cerca del cierre bancario', 0.12],
  ['Rechazo del banco', 0.06],
];

/** Números al azar repetibles: la demostración muestra siempre lo mismo. */
function azar(semilla: number) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const diaDe = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const mesDe = (d: string) => d.slice(0, 7);
const suma = <T>(l: T[], f: (x: T) => number) => l.reduce((s, x) => s + f(x), 0);
const razon = (a: number, b: number) => (b ? (a / b) * 100 : 0);

function simular(): Historica[] {
  const r = azar(20261215);
  /** Elige un elemento según su peso, que está en la segunda posición. */
  const elegir = <T extends readonly [string, number, ...number[]]>(l: T[]) => {
    let x = r();
    return l.find(([, peso]) => (x -= peso) < 0) ?? l[0];
  };
  const lista: Historica[] = [];
  for (let d = `${PRIMER_MES}-01`; d < HOY; d = sumarDias(d, 1)) {
    if (!esHabil(d)) continue;
    const avance = Number(d.slice(5, 7)) - 7; // el equipo mejora cada mes
    const quincena = ['14', '15', '16', '29', '30', '31'].includes(d.slice(8)) ? 1.25 : 1;
    const n = Math.round(LLEGADAS[diaDe(d)] * quincena * (0.9 + r() * 0.2) * (1 + avance * 0.015));
    const exceso = Math.max(0, n - CAPACIDAD) / CAPACIDAD;
    for (let i = 0; i < n; i++) {
      const [usuario, , demora] = elegir(EQUIPO);
      const tarde = r() < (0.085 - avance * 0.012 + exceso * 0.2) * demora;
      lista.push({
        fecha: d,
        usuario,
        valor: Math.round(Math.exp(15.9 + (r() + r() + r() - 1.5) * 1.5) / 1000) * 1000,
        minutos: tarde ? 320 + r() * 160 : 130 + r() * (150 - avance * 8),
        estado: r() < 0.02 ? 'rechazada' : tarde ? 'tarde' : 'aTiempo',
        devuelta: r() < 0.06 * demora,
        causa: elegir(CAUSAS)[0],
      });
    }
  }
  return lista;
}
const historia = simular();
export const MESES = [...new Set(historia.map((o) => mesDe(o.fecha)))];

function totales(l: Historica[]): Totales {
  const hechas = l.filter((o) => o.estado !== 'rechazada');
  const aTiempo = hechas.filter((o) => o.estado === 'aTiempo').length;
  return {
    recibidas: l.length,
    completadas: hechas.length,
    aTiempo,
    tarde: hechas.length - aTiempo,
    rechazadas: l.length - hechas.length,
    valor: suma(hechas, (o) => o.valor),
    tiempo: suma(hechas, (o) => o.minutos) / (hechas.length || 1),
    cumplimiento: razon(aTiempo, hechas.length),
  };
}
const fechasDe = (mes: string) => [
  ...new Set(historia.filter((o) => mesDe(o.fecha) === mes).map((o) => o.fecha)),
];

export function obtenerResumen(mes: string): ResumenMensual {
  const delMes = historia.filter((o) => mesDe(o.fecha) === mes);
  const fechas = fechasDe(mes);
  const enCurso = mes === mesDe(HOY);
  const indice = MESES.indexOf(mes);
  const previo = MESES[indice - 1];
  const fechasPrevias = previo ? fechasDe(previo) : [];
  const comparables = new Set(enCurso ? fechasPrevias.slice(0, fechas.length) : fechasPrevias);

  // El patrón semanal usa tres meses: con uno solo habría muy pocos días de cada uno
  const recientes = MESES.slice(Math.max(0, indice - 2), indice + 1);
  const ventana = historia.filter((o) => recientes.includes(mesDe(o.fecha)));
  const semana: DiaSemana[] = [1, 2, 3, 4, 5].map((n) => {
    const l = ventana.filter((o) => diaDe(o.fecha) === n);
    return {
      dia: DIAS[n],
      promedio: l.length / new Set(l.map((o) => o.fecha)).size,
      cumplimiento: totales(l).cumplimiento,
    };
  });

  const tardias = delMes.filter((o) => o.estado === 'tarde');
  const causas = CAUSAS.map(([nombre]) => ({
    nombre,
    cantidad: tardias.filter((o) => o.causa === nombre).length,
  })).sort((a, b) => b.cantidad - a.cantidad);

  const equipo = EQUIPO.map(([usuario]) => {
    const l = delMes.filter((o) => o.usuario === usuario);
    const t = totales(l);
    return {
      usuario,
      completadas: t.completadas,
      porDia: t.completadas / fechas.length,
      cumplimiento: t.cumplimiento,
      tiempo: t.tiempo,
      devueltas: l.filter((o) => o.devuelta).length,
    };
  }).sort((a, b) => b.completadas - a.completadas);

  const actual = totales(delMes);
  return {
    mes,
    corte: fechas[fechas.length - 1],
    enCurso,
    diasHabiles: fechas.length,
    actual,
    anterior: previo ? totales(historia.filter((o) => comparables.has(o.fecha))) : null,
    evolucion: MESES.slice(0, indice + 1).map((m) => {
      const t = totales(historia.filter((o) => mesDe(o.fecha) === m));
      return { mes: m, aTiempo: t.aTiempo, tarde: t.tarde, cumplimiento: t.cumplimiento };
    }),
    dias: fechas.map((fecha) => {
      const t = totales(delMes.filter((o) => o.fecha === fecha));
      return { fecha, recibidas: t.recibidas, cumplimiento: t.cumplimiento };
    }),
    semana,
    causas,
    equipo,
    lecturas: redactar(actual, semana, causas, equipo),
  };
}

const ACCION_POR_CAUSA: Record<string, string> = {
  'Espera de la segunda firma': 'Nombrar una persona suplente para la segunda firma.',
  'Más llegadas que capacidad': 'Sumar apoyo en los días de más llegadas.',
  'Datos o soportes incompletos': 'Pedir los soportes completos desde el portal de proveedores.',
};

/** Redacta las conclusiones a partir de los datos del mes. */
function redactar(
  actual: Totales,
  semana: DiaSemana[],
  causas: ResumenMensual['causas'],
  equipo: ResumenMensual['equipo'],
): Lectura[] {
  const porCarga = [...semana].sort((a, b) => b.promedio - a.promedio);
  const alto = porCarga[0];
  const bajo = porCarga[porCarga.length - 1];
  const mayor = equipo[0];
  const menor = equipo[equipo.length - 1];
  const nombre = (u: UsuarioId) => USUARIOS[u].nombre;
  const [causa] = causas;
  const parte = Math.round(razon(mayor.completadas, actual.completadas));
  return [
    {
      titulo: `Los ${alto.dia} concentran la carga`,
      detalle: `Llegan ${Math.round(alto.promedio)} transacciones en promedio y se cumple el ${porciento(alto.cumplimiento)}. Los ${bajo.dia} llegan ${Math.round(bajo.promedio)} y se cumple el ${porciento(bajo.cumplimiento)}.`,
      sugerencia: `Reforzar el turno los ${alto.dia} y programar los descansos los ${bajo.dia}.`,
    },
    {
      titulo: `${nombre(mayor.usuario)} recibe el ${porciento(parte)} del trabajo`,
      detalle: `Completa ${decimal(mayor.porDia)} transacciones por día; ${nombre(menor.usuario)}, ${decimal(menor.porDia)}. Su cumplimiento hay que leerlo junto con esa carga.`,
      sugerencia: 'Equilibrar las asignaciones antes de evaluar el desempeño individual.',
    },
    {
      titulo: `Primera causa de demora: ${causa.nombre.toLowerCase()}`,
      detalle: `Explica ${causa.cantidad} de las ${actual.tarde} operaciones fuera de plazo.`,
      sugerencia:
        ACCION_POR_CAUSA[causa.nombre] ?? 'Revisar esta causa con jefatura de operaciones.',
    },
  ];
}

/** Preguntas de gerencia al asistente. Devuelve null si el tema no es mensual. */
export function responderGerencia(texto: string): string | null {
  const hay = (...raices: string[]) => raices.some((x) => texto.includes(x));
  const r = obtenerResumen(mesDe(HOY));
  const [dia, persona, causa] = r.lecturas;
  const { actual, anterior } = r;
  const contar = (l: Lectura) => `**${l.titulo}.** ${l.detalle} Le sugiero: ${l.sugerencia}`;
  if (hay('por que', 'causa', 'incumpl', 'demora', 'fuera de plazo')) return contar(causa);
  if (hay('mejorar', 'recomiend', 'sugier', 'hacer', 'accion'))
    return `Según ${nombreMes(r.mes)}, tres acciones. **1.** ${dia.sugerencia} **2.** ${persona.sugerencia} **3.** ${causa.sugerencia}`;
  if (hay('equipo', 'analista', 'quien', 'desempe', 'persona')) return contar(persona);
  if (hay('que dia', 'lunes', 'martes', 'semana', 'turno', 'carga')) return contar(dia);
  if (hay('mes', 'como va', 'cumplimiento', 'meta', 'resumen', 'cuant', 'tendencia', 'pagad')) {
    const cambio = anterior ? actual.cumplimiento - anterior.cumplimiento : 0;
    return `En ${nombreMes(r.mes)} se cumple el **${porciento(actual.cumplimiento)}**; la meta es ${porciento(META_CUMPLIMIENTO)}. Son ${decimal(Math.abs(cambio))} puntos ${cambio >= 0 ? 'más' : 'menos'} que en los mismos días hábiles del mes anterior. Van ${actual.completadas} transacciones completadas de ${actual.recibidas}.`;
  }
  return null;
}
