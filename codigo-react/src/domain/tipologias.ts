/**
 * Tipos de operación (tipologías). Acordado en las sesiones del 21 de diciembre:
 * un proceso tiene varios tipos; cada tipo prende o apaga secciones del formulario,
 * define su tiempo objetivo y si requiere autorización. Jefatura los cambia en
 * Configuración › Tipos de operación.
 *
 * Los tipos vigentes viven aquí y los cambia el servidor simulado con
 * `fijarTipologias`. Con una API real llegarían en la jornada (`Jornada.tipologias`).
 */
import type { EtapaAbierta, Operacion, Seccion, Tiempos, Tipologia } from '@/types/pagos';

export const SECCIONES: Record<Seccion, { nombre: string; detalle: string }> = {
  factura: { nombre: 'Factura', detalle: 'Documento, CUFE, fechas y soporte' },
  liquidacion: { nombre: 'Liquidación tributaria', detalle: 'Conceptos, IVA y retenciones' },
  contrato: { nombre: 'Contrato', detalle: 'Número de contrato u orden de pago' },
  presupuesto: { nombre: 'Presupuesto', detalle: 'Rubro y disponibilidad presupuestal' },
  anticipo: { nombre: 'Anticipo', detalle: 'Porcentaje y fecha de legalización' },
  amortizacion: {
    nombre: 'Amortización de anticipo',
    detalle: 'Qué anticipo se legaliza y cuánto',
  },
  servicio: { nombre: 'Servicio público', detalle: 'Cuenta del servicio y fecha límite' },
  autorizacion: { nombre: 'Autorización', detalle: 'Firmas según el monto' },
};
export const ORDEN_SECCIONES = Object.keys(SECCIONES) as Seccion[];

const minutos = (m: number) => ({
  registro: m,
  complemento: m,
  autorizacion: m,
  devuelta: m,
  pagar: m,
});

/** Plazos: minutos por etapa. Si un tipo no los trae, usa los de "Tiempos y alertas". */
export const TIPOLOGIAS_INICIALES: Record<string, Tipologia> = {
  PSC: {
    nombre: 'Pago sin contrato ni presupuesto',
    detalle: 'Facturas de bienes y servicios',
    secciones: ['factura', 'liquidacion', 'autorizacion'],
  },
  PCO: {
    nombre: 'Pago con contrato',
    detalle: 'Actas y cuotas de un contrato',
    secciones: ['factura', 'liquidacion', 'contrato', 'autorizacion'],
  },
  PCP: {
    nombre: 'Pago con contrato y presupuesto',
    detalle: 'Exige disponibilidad presupuestal',
    secciones: ['factura', 'liquidacion', 'contrato', 'presupuesto', 'autorizacion'],
    firmasMin: 2,
  },
  ANT: {
    nombre: 'Anticipo',
    detalle: 'Giro antes de recibir la factura',
    secciones: ['contrato', 'anticipo', 'autorizacion'],
    plazos: minutos(20),
  },
  LEG: {
    nombre: 'Legalización de anticipo',
    detalle: 'Factura que amortiza un anticipo',
    secciones: ['factura', 'liquidacion', 'contrato', 'amortizacion', 'autorizacion'],
  },
  SPU: {
    nombre: 'Servicios públicos',
    detalle: 'Agua, energía y gas. Sin autorización',
    secciones: ['factura', 'servicio'],
    plazos: minutos(10),
  },
  GIR: {
    nombre: 'Giro sin factura',
    detalle: 'Restitución de aportes y otros giros',
    secciones: ['autorizacion'],
    plazos: minutos(20),
  },
};

/** Firmas según el monto, para los tipos que piden autorización. Ejemplo para validar. */
export const REGLAS_FIRMAS = [
  { hasta: 10_000_000, firmas: 1 },
  { hasta: Infinity, firmas: 2 },
];
export const AUTORIZA_SOLA = 'lgomez';
export const AUTORIZADORES = ['emoreno', 'lgomez'];

export const RUBROS = [
  '2.1.01 Obra civil',
  '2.1.02 Equipos',
  '2.2.05 Servicios profesionales',
  '2.3.10 Mantenimiento',
];
export const ANTICIPOS = [
  { id: 'ANT-0088', texto: 'ANT-0088 · Constructora Andina S.A.S.', saldo: 20_000_000 },
  {
    id: 'ANT-0091',
    texto: 'ANT-0091 · Suministros Eléctricos del Valle S.A.S.',
    saldo: 12_500_000,
  },
];
export const PRORROGAS = [15, 30, 60];

let vigentes: Record<string, Tipologia> = structuredClone(TIPOLOGIAS_INICIALES);
export const tipologias = () => vigentes;
export const fijarTipologias = (t: Record<string, Tipologia>) => {
  vigentes = structuredClone(t);
};

export const tipoDe = (o: Pick<Operacion, 'tipo'>) => vigentes[o.tipo] ?? vigentes.PSC;
export const tiene = (o: Pick<Operacion, 'tipo'>, s: Seccion) => tipoDe(o).secciones.includes(s);

/** Cuántas firmas pide la operación: ninguna si su tipo no exige autorización. */
export function firmasRequeridas(o: Pick<Operacion, 'tipo'>, valor: number) {
  if (!tiene(o, 'autorizacion')) return 0;
  const regla =
    REGLAS_FIRMAS.find((r) => valor <= r.hasta) ?? REGLAS_FIRMAS[REGLAS_FIRMAS.length - 1];
  return Math.max(regla.firmas, tipoDe(o).firmasMin ?? 0);
}
/** Con una firma basta la autorizadora; con dos firma también jefatura. */
export const firmantes = (n: number) =>
  n === 0 ? [] : n === 1 ? [AUTORIZA_SOLA] : [...AUTORIZADORES];
export const textoFirmas = (n: number) =>
  n === 0 ? 'Sin autorización' : n === 1 ? '1 firma' : `${n} firmas`;

/** Plazo de la etapa para este tipo, sin prórroga. */
export const plazoTipo = (o: Pick<Operacion, 'tipo' | 'etapa'>, t: Tiempos) =>
  tipoDe(o).plazos?.[o.etapa as EtapaAbierta] ?? t.plazos[o.etapa as EtapaAbierta];

/** Suma de los plazos de las etapas que recorre el tipo. */
export function tiempoObjetivo(tp: Tipologia, t: Tiempos) {
  const etapas: EtapaAbierta[] = ['registro', 'complemento', 'pagar'];
  if (tp.secciones.includes('autorizacion')) etapas.splice(2, 0, 'autorizacion');
  return etapas.reduce((s, e) => s + (tp.plazos?.[e] ?? t.plazos[e]), 0);
}
