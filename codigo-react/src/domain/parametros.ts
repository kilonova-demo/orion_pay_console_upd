/** Parámetros del proceso. Las tarifas de impuestos son ejemplos. */
import type { Etapa, EtapaAbierta, Nivel, Tiempos } from '@/types/pagos';

export const HOY = '2026-12-15';
/** La demo arranca a la 1:20 p. m. */
export const HORA_INICIO = 13 * 60 + 20;
/** Festivos de Colombia, en orden. */
export const FESTIVOS: Record<string, string> = {
  '2026-07-20': 'Día de la Independencia',
  '2026-08-07': 'Batalla de Boyacá',
  '2026-08-17': 'Asunción de la Virgen',
  '2026-10-12': 'Día de la Raza',
  '2026-11-02': 'Todos los Santos',
  '2026-11-16': 'Independencia de Cartagena',
  '2026-12-08': 'Inmaculada Concepción',
  '2026-12-25': 'Navidad',
  '2027-01-01': 'Año Nuevo',
  '2027-01-11': 'Día de los Reyes Magos',
};
export const RETEIVA_PCT = 15;
export const ALTO_VALOR = 50_000_000;
/** A partir de aquí se sugiere repartir la carga. */
export const CARGA_ALTA = 4;

/** Tiempos de servicio iniciales, en minutos. Jefatura los cambia en Configuración. */
export const TIEMPOS_INICIALES: Tiempos = {
  plazos: { registro: 120, complemento: 120, autorizacion: 120, devuelta: 120, pagar: 120 },
  informativa: 30, // faltan 30 min: aviso dentro de la plataforma
  advertencia: 20, // faltan 20 min: primer correo, recordatorio
  recordatorioCada: 20, // recordatorio periódico de aprobación después del primero
  cierreBanco: 15 * 60, // 3:00 p. m.
  avisoCierre: 30, // media hora antes del cierre, todo lo abierto es advertencia
};

export const ETAPAS: Record<Etapa, { nombre: string; singular: string }> = {
  registro: { nombre: 'Registro', singular: 'Registro' },
  complemento: { nombre: 'Complemento', singular: 'Complemento' },
  autorizacion: { nombre: 'Autorización', singular: 'Autorización' },
  devuelta: { nombre: 'Devueltas', singular: 'Devuelta' },
  pagar: { nombre: 'Por pagar', singular: 'Por pagar' },
  pagada: { nombre: 'Pagadas', singular: 'Pagada' },
  rechazada: { nombre: 'Rechazadas', singular: 'Rechazada' },
};
export const ETAPAS_ABIERTAS: EtapaAbierta[] = [
  'registro',
  'complemento',
  'autorizacion',
  'devuelta',
  'pagar',
];
export const ETAPAS_TABLERO: Etapa[] = [...ETAPAS_ABIERTAS, 'pagada'];

export type ClaveNivel = 'atiempo' | 'informativa' | 'advertencia' | 'critica';
export const NIVELES: Record<Nivel, { clave: ClaveNivel; nombre: string }> = {
  0: { clave: 'atiempo', nombre: 'A tiempo' },
  1: { clave: 'informativa', nombre: 'Informativa' },
  2: { clave: 'advertencia', nombre: 'Advertencia' },
  3: { clave: 'critica', nombre: 'Crítica' },
};

export const CONCEPTOS: Record<
  string,
  { nombre: string; retefuente: number; baseMinima: number; ica: number }
> = {
  SERV: { nombre: 'Servicios generales', retefuente: 4, baseMinima: 199_000, ica: 9.66 },
  HON: { nombre: 'Honorarios y consultoría', retefuente: 11, baseMinima: 0, ica: 9.66 },
  OBRA: { nombre: 'Obra civil y construcción', retefuente: 2, baseMinima: 199_000, ica: 6.9 },
  VIG: { nombre: 'Vigilancia y seguridad', retefuente: 2, baseMinima: 199_000, ica: 9.66 },
  COMP: { nombre: 'Compra de bienes', retefuente: 2.5, baseMinima: 1_271_000, ica: 11.04 },
  ARR: { nombre: 'Arrendamiento de inmuebles', retefuente: 3.5, baseMinima: 1_271_000, ica: 9.66 },
};

/** Meta de operaciones cumplidas a tiempo, en porcentaje. */
export const META_CUMPLIMIENTO = 95;
/** Gravamen a los movimientos financieros: 4 por mil. */
export const GMF_POR_MIL = 4;

export const TIPOS_DOC: Record<string, string> = {
  FE: 'Factura electrónica',
  DS: 'Documento soporte',
  CC: 'Cuenta de cobro',
};
export const MEDIOS: Record<string, string> = {
  ACH: 'Transferencia electrónica (ACH)',
  MB: 'Transferencia al mismo banco',
};
export const MOTIVOS_BANCO = [
  'Cuenta inexistente',
  'Cuenta cerrada o embargada',
  'La identificación del titular no coincide',
  'Fondos insuficientes en la cuenta origen',
  'Otro',
];
