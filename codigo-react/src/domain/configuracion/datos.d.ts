/** Tipos de datos.js, que se copia de la versión HTML con herramientas/sincronizar.cjs. */
import type { Urgencia } from '@/types/pagos';
import type {
  Campo,
  ClavePrueba,
  GrupoParametros,
  Pantalla,
  Prueba,
  Tabla,
  TipoCampo,
  TipoPantalla,
} from './tipos';
export function cfgCampo(k: string, t: string, tipo?: TipoCampo, x?: Partial<Campo>): Campo;
export const CFG_TIPOS: { id: TipoPantalla; nombre: string; detalle: string }[];
export const CFG_GRUPOS: [TipoPantalla, string, unknown[]][];
export const CFG_PANTALLAS: Pantalla[];
export const CFG_ROLES: [string, string][];
export const CFG_URGENCIAS: [Urgencia, string][];
export const CFG_NOMBRES_FLUJO: string[];
export const CFG_TABLAS: Record<string, Tabla>;
export const CFG_PARAMETROS: GrupoParametros[];
export const CFG_PRUEBAS: Record<ClavePrueba, Prueba>;
