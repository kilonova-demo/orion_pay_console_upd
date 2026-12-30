/** Tipos de datos.js, que se copia de la versión HTML con herramientas/sincronizar.cjs. */
import type { Plazo, Presencia, Tiempos, Urgencia, UsuarioId } from '@/types/pagos';
import type { Valores } from '../configuracion/tipos';
import type {
  Columna,
  ContextoTareas,
  DatosConsulta,
  GrupoOpciones,
  IdConsulta,
  Modulo,
  Opcion,
  Resolucion,
  TareaModulo,
  VerOpciones,
  FiltrosSaldos,
  SaldosContables,
  VerSaldos,
} from './tipos';

export const MOD_MODULOS: { id: Modulo; nombre: string }[];
export const MOD_ETAPAS: Record<Exclude<Modulo, 'pagos' | 'comprobantes'>, string[]>;
export const MOD_PENDIENTE: string;
export const MOD_VENCE: [string, string, number[]][];
export const MOD_CONSULTAS: GrupoOpciones[];
export function modSembrar(inicio: number): TareaModulo[];
export function modPlazo(
  t: TareaModulo,
  ahora: number,
  tiempos: Tiempos,
  duracion: (minutos: number) => string,
): Plazo;
export function modVerbo(t: TareaModulo): string;
export function cbTipo(t: TareaModulo): Valores;
export function cbNombreTipo(t: TareaModulo): string;
/** Etapas de una tarea: las de su módulo o las de su propio recorrido. */
export function modEtapas(t: TareaModulo): string[];
/** Qué más puede hacer quien la tiene, además de aprobar. */
export function modAcciones(t: TareaModulo): Resolucion[];
/** A quién se le puede pasar una tarea. */
export function modRelevos(t: TareaModulo, gente: ContextoTareas['gente']): UsuarioId[];
export function modReasignar(
  t: TareaModulo,
  a: UsuarioId,
  u: UsuarioId,
  h: number,
  nombre: ContextoTareas['nombre'],
): void;
/** Lo que se acaba de vencer. `a` vacío: solo se avisó para reasignar. */
export function modVencidas(
  tareas: TareaModulo[],
  ahora: number,
  ctx: ContextoTareas,
): { t: TareaModulo; de: UsuarioId; a: UsuarioId }[];
export function modResultado(
  t: TareaModulo,
  como: Resolucion,
  nombre: ContextoTareas['nombre'],
): [titulo: string, detalle: string];
export function modUrgencia(o: { urgencia?: Urgencia }): Urgencia;
export function modPesoUrgencia(o: { urgencia?: Urgencia }): number;
export function modNombreUrgencia(u: Urgencia): string;
export function modPresencia(inicio: number): Presencia;
/** La otra persona que lo tiene abierto, si la hay. */
export function modAbiertaPor(
  presencia: Presencia,
  id: string,
  u: UsuarioId,
  ahora: number,
): Presencia[string] | null | undefined;
export function modResolver(
  t: TareaModulo,
  como: Resolucion,
  nota: string,
  u: UsuarioId,
  h: number,
  ctx: ContextoTareas,
): string;
export function modFiltrar(
  grupos: GrupoOpciones[],
  q: string,
  ver: VerOpciones,
  llano: (t: string) => string,
): GrupoOpciones[];
export function modTransacciones(
  tipologias: Record<string, { nombre: string; detalle: string }>,
): GrupoOpciones[];
export function modConsulta(id: string): Opcion | undefined;
export function modColumnas(id: IdConsulta): Columna[];
export function modFilas(id: IdConsulta, datos: DatosConsulta): (string | number)[][];

export const SC_NEGOCIOS: Record<
  string,
  { nombre: string; moneda: string; cierre?: string; padre?: string; consolidador?: boolean }
>;
export const SC_PERIODOS: Record<string, string>;
export const SC_FILTROS: FiltrosSaldos;
export function scElegir(f: FiltrosSaldos, negocio: string): FiltrosSaldos;
export function scCambiarVer(f: FiltrosSaldos, ver: VerSaldos): FiltrosSaldos;
export function scControles(f: FiltrosSaldos): {
  conVer: boolean;
  sinPropios: boolean;
  porFecha: boolean;
  conCuenta: boolean;
  vistas: Record<string, string>;
};
export function scSaldos(f: FiltrosSaldos): SaldosContables;
export function scCuentas(): [cuenta: string, titulo: string][];
