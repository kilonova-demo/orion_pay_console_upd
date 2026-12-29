/**
 * Mis tareas reúne las operaciones de Pagos y las tareas de los otros módulos. Aquí se llevan
 * a una sola forma para filtrarlas, ordenarlas y mostrarlas juntas.
 */
import { CFG_TABLAS, type Registro } from '@/domain/configuracion';
import { cfgExige, cfgTexto } from '@/domain/configuracion/logica';
import { ETAPAS } from '@/domain/parametros';
import { esTareaDe, estaAbierta, pasoDe, porUrgencia, vencioPlazo } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import type {
  Catalogos,
  ColumnaOrden,
  Etapa,
  Jornada,
  OperacionVista,
  OrdenColumna,
  Plazo,
  Urgencia,
  UsuarioId,
} from '@/types/pagos';
import { cbTipo, MOD_MODULOS, modEtapas, modRelevos } from './datos';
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
  urgencia: Urgencia;
  /** Qué se debe corregir, si la devolvieron. En Pagos lo muestra la operación. */
  motivo: string;
  /** Solo en Pagos: permite sus acciones y el cierre en bloque. */
  operacion?: OperacionVista;
  /** Solo en los otros módulos. */
  tarea?: TareaModuloVista;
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
  urgencia: o.urgencia,
  motivo: '',
  operacion: o,
});
const deModulo = (t: TareaModuloVista, usuarios: Catalogos['usuarios']): Tarea => ({
  id: t.id,
  modulo: t.modulo,
  asunto: t.titulo,
  tercero: t.tercero,
  negocio: t.negocio,
  tipo: nombreModulo(t.modulo),
  etapa: modEtapas(t)[t.etapa],
  valor: t.valor,
  plazo: t.plazo,
  vista: t.vista,
  responsable: usuarios[t.asig].nombre,
  urgencia: t.urgencia,
  motivo: t.motivo,
  tarea: t,
});

/** Lo que la persona tiene asignado y sin terminar, en todos los módulos. */
export const tareasDe = (
  { operaciones, tareas }: Jornada,
  usuarios: Catalogos['usuarios'],
  u: UsuarioId,
): Tarea[] => [
  ...operaciones.filter((o) => esTareaDe(o, u)).map(deOperacion),
  ...tareas.filter((t) => t.asig === u && !t.cerrada).map((t) => deModulo(t, usuarios)),
];

/** Lo que las reglas necesitan saber del equipo. */
export const genteDe = (usuarios: Catalogos['usuarios']) =>
  Object.entries(usuarios).map(([id, { grupo }]) => ({ id, grupo }));

/** Vencidas de otras personas: jefatura ve todas; los demás, las de su mismo rol. */
export function vencidasDelEquipo(
  { operaciones, tareas }: Jornada,
  usuarios: Catalogos['usuarios'],
  u: UsuarioId,
  esJefe: boolean,
): Tarea[] {
  const { grupo } = usuarios[u];
  const visible = (asig: UsuarioId | null) => esJefe || (!!asig && usuarios[asig].grupo === grupo);
  return [
    ...operaciones
      .filter((o) => vencioPlazo(o) && !esTareaDe(o, u) && visible(o.asig))
      .map(deOperacion),
    ...tareas
      .filter((t) => !t.cerrada && t.plazo.nivel === 3 && t.asig !== u && visible(t.asig))
      .map((t) => deModulo(t, usuarios)),
  ];
}
/** Por qué la persona no puede tomar una tarea vencida de su equipo; vacío si puede. */
export function impideTomar(
  { operacion: o, tarea: t }: Pick<Tarea, 'operacion' | 'tarea'>,
  usuarios: Catalogos['usuarios'],
  u: UsuarioId,
) {
  if (t)
    return modRelevos(t, genteDe(usuarios)).includes(u)
      ? ''
      : 'Ya intervino en este trámite o su rol no atiende esta etapa.';
  if (!o || !estaAbierta(o)) return 'Esta operación ya no está abierta.';
  if (o.etapa === 'autorizacion') return 'La firma no se puede tomar: la da la persona asignada.';
  return pasoDe(o) === 'complemento' && o.quien.registro === u && cfgExige('registrar-complementar')
    ? 'Usted la registró: otra persona debe completarla.'
    : '';
}
/** Qué controles pide el tipo de un comprobante: «Dos niveles», «Solo autorización»… */
export function controlDe(t: TareaModuloVista) {
  const campo = CFG_TABLAS['tipos-comprobante'].campos.find((c) => c.k === 'nivel');
  return campo ? cfgTexto('tipos-comprobante', campo, { v: cbTipo(t) } as Registro) : '';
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
