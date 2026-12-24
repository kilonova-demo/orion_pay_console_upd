/** Tipos de datos.js, que se copia de la versión HTML con herramientas/sincronizar.cjs. */
import type { Plazo, Tiempos, UsuarioId } from '@/types/pagos';
import type {
  Columna,
  DatosConsulta,
  GrupoOpciones,
  IdConsulta,
  Modulo,
  Opcion,
  Resolucion,
  TareaModulo,
  VerOpciones,
} from './tipos';

export const MOD_MODULOS: { id: Modulo; nombre: string }[];
export const MOD_ETAPAS: Record<Exclude<Modulo, 'pagos'>, string[]>;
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
export function modResolver(
  t: TareaModulo,
  como: Resolucion,
  nota: string,
  u: UsuarioId,
  h: number,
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
