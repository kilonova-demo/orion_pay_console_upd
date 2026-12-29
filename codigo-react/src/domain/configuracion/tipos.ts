/** Tipos del modelo de configuración. Los datos y las reglas están en datos.js y logica.js. */
export type TipoCampo =
  | 'texto'
  | 'area'
  | 'numero'
  | 'decimal'
  | 'fecha'
  | 'hora'
  | 'momento'
  | 'lista'
  | 'si'
  | 'varios'
  | 'estado'
  | 'grilla';
/** Un nivel o una clasificación dentro de una estructura. */
export type FilaGrilla = Record<string, string | number | boolean>;
export type Valor = string | number | boolean | string[] | FilaGrilla[] | null | undefined;
export type Valores = Record<string, Valor>;
export type Errores = Record<string, string>;

export interface Campo {
  k: string;
  t: string;
  tipo: TipoCampo;
  req?: number | boolean;
  min?: number;
  max?: number;
  ej?: string;
  ayuda?: string;
  pend?: string;
  seccion?: string;
  vacio?: string;
  sub?: string;
  ops?: string[];
  ref?: [string, string, string[]];
  dep?: [string, string];
  filtroPersona?: number;
  inicial?: Valor;
  fijo?: number;
  calculado?: number;
  enLinea?: number;
  asistente?: number;
  /** Código con guiones según los niveles. */
  mascara?: number;
  /** Se calcula para la lista; la ficha lo muestra en su grilla. */
  oculto?: number;
  /** Texto del botón que agrega una fila a la grilla. */
  agregar?: string;
  /** Por qué no se puede cambiar. */
  bloqueo?: string;
}
export interface ColumnaGrilla {
  k: string;
  t: string;
  tipo: 'lee' | 'texto' | 'numero' | 'lista' | 'si';
  max?: number;
  ops?: string[];
}
export interface Grilla {
  columnas: ColumnaGrilla[];
  filas: { v: FilaGrilla; bloqueo: Record<string, string>; quitar: string; pregunta: string }[];
  /** Por qué no se puede agregar. Vacío si se puede. */
  agregar: string;
}
export interface Opcion {
  value: string;
  label: string;
}
export interface Movimiento {
  h: number;
  u: string;
  a: string;
  d: string;
}
export interface Registro {
  n: number;
  p: number | null;
  v: Valores;
  activo: boolean;
  usado: boolean;
  hist: Movimiento[];
}
export interface Tabla {
  nombre: string;
  nuevo?: string;
  campos: Campo[];
  aviso?: string;
  pend?: string;
  estado?: number;
  motivo?: number;
  soloVer?: number;
  selector?: string;
  copiar?: string;
  hijos?: string[];
  casillas?: [string, string][];
  extra?: [ClavePrueba | AccionPropia, string, string][];
  rango?: string;
  arbol?: number;
  amplio?: number;
  irA?: [string, string, string];
}
export interface Vista {
  q: string;
  filtros: Record<string, string>;
  casillas: Record<string, boolean>;
  col: string;
  dir: 'asc' | 'desc';
  pag: number;
  por: number;
  selector: string;
  /** Códigos contraídos, en las tablas con sangría. */
  cerradas: string[];
}
export type TipoPantalla = 'general' | 'proceso' | 'terceros';
export interface Pantalla {
  id: string;
  titulo: string;
  nombre: string;
  detalle: string;
  tipo: TipoPantalla;
  grupo: string;
  tablas: string[];
  pend?: string;
  aviso?: string;
}
export interface Parametro {
  id: string;
  nombre: string;
  detalle: string;
  tipo: 'texto' | 'numero' | 'si' | 'lista';
  valor: string | number | boolean;
  pend?: string;
}
export interface GrupoParametros {
  grupo: string;
  modulo: string;
  lista: Parametro[];
}
export type AccionPropia =
  | 'corregir-valor'
  | 'crear-hija'
  | 'abrir-cuentas'
  | 'abrir-centros'
  | 'descargar-cuentas'
  | 'descargar-centros';
/** Lo que se pregunta antes de inactivar o reactivar. */
export interface PreguntaActivo {
  titulo: string;
  detalle: string;
  impide: string;
}
export type ClavePrueba = 'probar-identificacion' | 'vista-direccion' | 'probar-canal';
export interface Prueba {
  titulo: string;
  boton: string;
  nota: string;
  pend?: string;
  campos: Campo[];
}
export interface ResultadoPrueba {
  errores?: Errores;
  ok?: boolean;
  titulo?: string;
  lineas?: string[];
}
export interface Transicion {
  hacia: string;
  motivo: boolean;
  texto: string;
  impide: string;
}
export interface Contexto {
  u: string;
  nombre: string;
  h: number;
  momento: string;
}
/** A dónde lleva un resultado: pantalla, tabla, registro, tabla de detalle y texto buscado. */
export type Destino = [string, string?, (number | string)?, string?, string?];
export interface Sugerencia {
  texto: string;
  detalle?: string;
  grupo?: string;
  ir: Destino;
}
export interface Captura {
  financiera: Valores;
  direcciones: Valores[];
  contactos: Valores[];
  atributos: Valores;
}
export interface Requisito {
  k: string;
  nombre: string;
  origen: string;
  hecho: boolean;
  pend?: boolean;
}
export interface Impacto {
  antes: string;
  despues: string;
  meses: number;
  agrega: string[];
  aprobacion: boolean;
}
export interface RolPosible {
  n: number;
  nombre: string;
  linea: string;
  nivel: string;
  ya?: Registro;
}
export interface ResultadoVinculacion {
  estado: string;
  faltan: number;
}
