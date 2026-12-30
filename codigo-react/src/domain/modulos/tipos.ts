import type { Movimiento, Permiso, Plazo, Urgencia, UsuarioId } from '@/types/pagos';

export type Modulo = 'creditos' | 'pagos' | 'compras' | 'contratos' | 'comprobantes';
export type Resolucion = 'aprobar' | 'devolver' | 'rechazar';

/** Etapa de un comprobante. Las propias del cliente llevan la clave `propia-n`. */
export interface PasoComprobante {
  clave: string;
  nombre: string;
}
/** Tarea de Créditos, Compras, Contratos o Comprobantes. Pagos tiene sus propias operaciones. */
export interface TareaModulo {
  id: string;
  modulo: Exclude<Modulo, 'pagos'>;
  titulo: string;
  tercero: string;
  negocio: string;
  valor: number;
  /** Posición en las etapas de su módulo. */
  etapa: number;
  asig: UsuarioId;
  ini: number;
  plazoMin: number;
  inicia: UsuarioId;
  datos: [string, string][];
  documentos: string[];
  urgencia: Urgencia;
  /** Qué se debe corregir, si la devolvieron. */
  motivo: string;
  /** Solo en comprobantes: código del tipo, su recorrido y quiénes ya decidieron. */
  tipo?: string;
  pasos?: PasoComprobante[];
  decidieron?: UsuarioId[];
  vista: boolean;
  /** Ya se avisó que está vencida. */
  avisada: boolean;
  cerrada: { como: Resolucion | 'contabilizar'; u: UsuarioId; h: number } | null;
  hist: Movimiento[];
}
/** Quién puede atender y con qué carga: lo que las reglas necesitan saber del equipo. */
export interface ContextoTareas {
  gente: { id: UsuarioId; grupo: string }[];
  carga: (u: UsuarioId) => number;
  nombre: (u: UsuarioId) => string;
}
/** Lo que entrega la API: la tarea y su plazo calculado. */
export interface TareaModuloVista extends TareaModulo {
  plazo: Plazo;
}

/** Opción de Transacciones o de Consultas. Sin `ir` está pendiente de definición. */
export interface Opcion {
  id: string;
  nombre: string;
  detalle: string;
  ir?: [clase: 'nueva' | 'config' | 'vista' | 'consulta', id: string];
  permiso?: Permiso;
  /** Qué se dice a quien no tiene el permiso. */
  sin?: string;
}
export interface GrupoOpciones {
  id: string;
  nombre: string;
  icono: string;
  opciones: Opcion[];
}
export type VerOpciones = 'todas' | 'listas' | 'definir';

export type IdConsulta = string;
export type Columna = [titulo: string, tipo?: 'texto' | 'valor' | 'numero' | 'folio'];
export interface DatosConsulta {
  ops: {
    id: string;
    proveedor: string;
    negocio: string;
    etapa: string;
    etapaNombre: string;
    responsable: string;
    valor: number;
    egreso: string;
    ref: string;
    base: number;
    rf: number;
    riva: number;
    rica: number;
  }[];
  cuentas: {
    negocio: string;
    banco: string;
    cuenta: string;
    saldo: number;
    comprometido: number;
  }[];
  tareas: (TareaModulo & { responsable: string })[];
}

/** Saldos contables (HU-033): filtros elegidos y lo que se muestra. */
export type VerSaldos = 'propios' | 'consolidados';
export type VistaSaldos = 'cuenta' | 'tercero' | 'centro' | 'extranjera' | 'negocio';
export interface FiltrosSaldos {
  negocio: string;
  ver: VerSaldos;
  vista: VistaSaldos;
  periodo: string;
  fecha: string;
  cuenta: string;
}
export interface FilaSaldos {
  nivel: number;
  textos: string[];
  valores: string[];
}
export type SaldosContables =
  | { error: [titulo: string, detalle: string] }
  | {
      error?: undefined;
      textos: string[];
      valores: string[];
      filas: FilaSaldos[];
      moneda: string;
      /** Negocios que suma el consolidado. */
      suma: string[];
      /** Avisos de los que quedan fuera por su moneda. */
      fuera: string[];
    };
