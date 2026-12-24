/**
 * Mis tareas reúne las operaciones de Pagos y las tareas de los otros módulos. Aquí se llevan
 * a una sola forma para filtrarlas, ordenarlas y mostrarlas juntas.
 */
import { ETAPAS } from '@/domain/parametros';
import { esTareaDe, estaAbierta, firmasFaltantes, porUrgencia } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import type {
  Catalogos,
  ColumnaOrden,
  Etapa,
  Jornada,
  OperacionVista,
  OrdenColumna,
  Plazo,
  UsuarioId,
} from '@/types/pagos';
import { MOD_ETAPAS, MOD_MODULOS } from './datos';
import type { Modulo, TareaModuloVista } from './tipos';

export * from './tipos';
export * from './datos';

export const nombreModulo = (m: Modulo) => MOD_MODULOS.find((x) => x.id === m)?.nombre ?? '';

/** Un renglón de Mis tareas. */
export interface Tarea {
  id: string;
  modulo: Modulo;
  asunto: string;
  tercero: string;
  negocio: string;
  tipo: string;
  etapa: string;
  valor: number;
  plazo: Plazo;
  vista: boolean;
  responsable: string;
  /** Solo en Pagos: permite sus acciones y el cierre en bloque. */
  operacion?: OperacionVista;
}
const deOperacion = (o: OperacionVista): Tarea => ({
  id: o.id,
  modulo: 'pagos',
  asunto: o.lineas[0].desc,
  tercero: o.proveedorNombre,
  negocio: o.negocioNombre,
  tipo: tipoDe(o).nombre,
  etapa: ETAPAS[o.etapa].singular,
  valor: o.valor,
  plazo: o.plazo,
  vista: o.vista,
  responsable: o.responsable,
  operacion: o,
});
const deModulo = (t: TareaModuloVista, usuarios: Catalogos['usuarios']): Tarea => ({
  id: t.id,
  modulo: t.modulo,
  asunto: t.titulo,
  tercero: t.tercero,
  negocio: t.negocio,
  tipo: nombreModulo(t.modulo),
  etapa: MOD_ETAPAS[t.modulo][t.etapa],
  valor: t.valor,
  plazo: t.plazo,
  vista: t.vista,
  responsable: usuarios[t.asig].nombre,
});

export type PestanaTareas = 'mias' | 'grupo' | 'hechas';

/** Lo asignado, lo que tiene el resto del grupo y lo que la persona ya finalizó. */
export function repartirTareas(
  { operaciones, tareas }: Jornada,
  usuarios: Catalogos['usuarios'],
  u: UsuarioId,
): Record<PestanaTareas, Tarea[]> {
  // Jefatura ve lo de todo el equipo; los demás, lo de quienes tienen su mismo perfil
  const jefe = usuarios[u].permisos.includes('supervisar');
  const delGrupo = (x: UsuarioId | null) =>
    !!x && x !== u && (jefe || usuarios[x].grupo === usuarios[u].grupo);
  const reunir = (ops: OperacionVista[], otras: TareaModuloVista[]) => [
    ...ops.map(deOperacion),
    ...otras.map((t) => deModulo(t, usuarios)),
  ];
  const ajenas = operaciones.filter((o) => !esTareaDe(o, u));
  return {
    mias: reunir(
      operaciones.filter((o) => esTareaDe(o, u)),
      tareas.filter((t) => t.asig === u && !t.cerrada),
    ),
    grupo: reunir(
      ajenas.filter(
        (o) => estaAbierta(o) && (o.asig ? delGrupo(o.asig) : firmasFaltantes(o).some(delGrupo)),
      ),
      tareas.filter((t) => !t.cerrada && delGrupo(t.asig)),
    ),
    hechas: reunir(
      ajenas.filter(
        (o) =>
          o.quien.registro === u ||
          o.quien.complemento === u ||
          o.firmas.some((f) => f.u === u && f.h) ||
          (o.etapa === 'pagada' && o.asig === u),
      ),
      tareas.filter((t) => t.cerrada?.u === u),
    ),
  };
}

const ORDEN_ETAPAS = Object.keys(ETAPAS) as Etapa[];
const posicion = (t: Tarea) => (t.operacion ? ORDEN_ETAPAS.indexOf(t.operacion.etapa) : -1);
const porPlazo = (a: Tarea, b: Tarea) =>
  Number(a.plazo.cerrada) - Number(b.plazo.cerrada) ||
  (a.plazo.cerrada ? b.id.localeCompare(a.id) : porUrgencia(a, b));
const COMPARAR: Record<ColumnaOrden, (a: Tarea, b: Tarea) => number> = {
  plazo: porPlazo,
  operacion: (a, b) => a.id.localeCompare(b.id),
  proveedor: (a, b) => a.tercero.localeCompare(b.tercero, 'es'),
  etapa: (a, b) => posicion(a) - posicion(b) || a.etapa.localeCompare(b.etapa, 'es'),
  responsable: (a, b) => a.responsable.localeCompare(b.responsable, 'es'),
  valor: (a, b) => a.valor - b.valor,
};
export function ordenarTareas(l: Tarea[], { col, dir }: OrdenColumna) {
  const s = dir === 'desc' ? -1 : 1;
  return [...l].sort((a, b) => s * COMPARAR[col](a, b) || porPlazo(a, b));
}
