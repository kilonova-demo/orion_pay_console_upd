import type { Movimiento, Permiso, Plazo, UsuarioId } from '@/types/pagos';

export type Modulo = 'creditos' | 'pagos' | 'compras' | 'contratos';
export type Resolucion = 'aprobar' | 'devolver';

/** Tarea de Créditos, Compras o Contratos. Pagos tiene sus propias operaciones. */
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
  vista: boolean;
  cerrada: { como: Resolucion; u: UsuarioId; h: number } | null;
  hist: Movimiento[];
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
