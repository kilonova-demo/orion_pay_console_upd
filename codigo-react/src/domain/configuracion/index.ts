/**
 * Configuración: una sola entrada en el menú y tres tipos (General, Flujos y automatizaciones, y Terceros).
 * Las pantallas, sus tablas y sus campos se definen en datos.js, que comparten las dos versiones.
 */
import { CFG_PANTALLAS, CFG_PRUEBAS } from './datos';
import type { AccionPropia, ClavePrueba } from './tipos';

export * from './tipos';
export {
  CFG_GRUPOS,
  CFG_NOMBRES_FLUJO,
  CFG_PANTALLAS,
  CFG_PRUEBAS,
  CFG_TABLAS,
  CFG_TIPOS,
  CFG_URGENCIAS,
  cfgDatosDeTipo,
} from './datos';

/** Las pruebas abren un formulario que calcula; las demás acciones propias hacen algo. */
export const esPrueba = (
  x: [ClavePrueba | AccionPropia, string, string],
): x is [ClavePrueba, string, string] => x[0] in CFG_PRUEBAS;

export const FAVORITOS_INICIALES = ['tipologias', 'tiempos', 'parametros', 'monedas'];
export const RECIENTES_INICIALES = ['festivos', 'mensajes', 'terceros'];

/**
 * Lo guardado con la agrupación anterior: "inicio" hoy es parte de Parámetros. Acepta la lista
 * en JSON (como la guardan las dos versiones) o separada por comas (como se guardaba antes).
 */
export function vigentes(ids: string[]) {
  const actual: Record<string, string> = { inicio: 'parametros', ubicacion: 'ciudades' };
  return [
    ...new Set(ids.map((id) => id.replace(/[[\]"]/g, '')).map((id) => actual[id] ?? id)),
  ].filter((id) => CFG_PANTALLAS.some((p) => p.id === id));
}
