/** Tipos de logica.js, que se copia de la versión HTML con herramientas/sincronizar.cjs. */
import type {
  Campo,
  Captura,
  ClavePrueba,
  Contexto,
  Errores,
  FilaGrilla,
  Grilla,
  Impacto,
  Opcion,
  Pantalla,
  Parametro,
  PreguntaActivo,
  Registro,
  Requisito,
  ResultadoPrueba,
  ResultadoVinculacion,
  RolPosible,
  Sugerencia,
  Transicion,
  Valores,
  Vista,
} from './tipos';
type Padre = number | null;
export const CFG_FINANCIERA: Campo[];
export const CFG_DIRECCION_TERCERO: Campo[];
export const CFG_CONTACTO_TERCERO: Campo[];
export function cfgPlano(s: unknown): string;
export function cfgTocan(q: string, texto: string): boolean;
export function cfgPantalla(id: string | undefined): Pantalla | undefined;
export function cfgRegistros(id: string): Registro[];
export function cfgRegistro(id: string, n: number): Registro | undefined;
export function cfgColumnas(id: string, p?: Padre): Campo[];
export function cfgCampos(id: string, p?: Padre): Campo[];
export function cfgAplica(c: Campo, v: Valores): boolean;
export function cfgTitulo(id: string, r: Registro): string;
export function cfgTexto(id: string, c: Campo, r: Registro): string;
export function cfgVistaInicial(id: string): Vista;
export function cfgListar(id: string, vista: Vista, p?: Padre): Registro[];
export function cfgFiltros(id: string): [string, string][];
export function cfgOpcionesFiltro(id: string, k: string, p?: Padre): string[];
export function cfgSugerencias(
  id: string,
  q: string,
  p: Padre,
  vista: Vista,
): { texto: string; detalle: string }[];
export function cfgCamposForm(id: string, v: Valores, p?: Padre, n?: number | null): Campo[];
export function cfgAvisoBloqueo(campos: Campo[]): string;
export function cfgProponer(id: string, k: string, v: Valores, p: Padre, n: number | null): Valores;
export function cfgGrilla(id: string, k: string, v: Valores, n?: number | null): Grilla;
export function cfgGrillaCambiar(
  k: string,
  filas: FilaGrilla[],
  i: number,
  col: string,
  valor: string | boolean,
): FilaGrilla[];
export function cfgGrillaAgregar(k: string, filas: FilaGrilla[]): FilaGrilla[];
export function cfgGrillaQuitar(k: string, filas: FilaGrilla[], i: number): FilaGrilla[];
export function cfgResumenNiveles(niveles: unknown): {
  mascara: string;
  longitud: number;
  ejemplo: string;
};
export function cfgRama(id: string, r: Registro): { nivel: number; hijas: number };
export function cfgConHijas(id: string, p: Padre): string[];
export function cfgCodigoDe(r: Registro): string;
export function cfgFrase(id: string, r: Pick<Registro, 'v'>): string;
export function cfgTextoUso(id: string, r: Registro): string;
export function cfgPreguntaActivo(id: string, r: Registro, activo: boolean): PreguntaActivo;
export function cfgImpideActivo(id: string, r: Registro, activo: boolean): string;
export function cfgSinExtra(cual: string, id: string, r: Registro): string;
export function cfgExcel(id: string, n: number): { nombre: string; datos: Uint8Array<ArrayBuffer> };
export function cfgOpsParametro(x: Parametro): string[] | undefined;
export const CFG_ARBOL: Record<string, { de: string }>;
export const CFG_ESTRUCTURAS: Record<string, { hija: string }>;
export function cfgObligatorio(c: Campo, v: Valores): boolean;
export function cfgOpciones(c: Campo, v: Valores): Opcion[];
export function cfgNuevo(id: string, x?: { p?: Padre; selector?: string }): Valores;
export function cfgCompletar(id: string, v: Valores, p?: Padre): Valores;
export function cfgErrorCampo(c: Campo, x: unknown): string;
export function cfgErrorContacto(v: Valores): string;
export function cfgValidar(id: string, v: Valores, n?: number | null, p?: Padre): Errores;
export function cfgGuardar(
  id: string,
  n: number | null,
  v: Valores,
  ctx: Contexto,
  p?: Padre,
): {
  errores?: Errores;
  registro?: Registro;
  cambios?: string[];
  nuevo?: boolean;
  /** Espera la confirmación de otra persona: todavía no se aplica. */
  pendiente?: boolean;
};
/** Si la función pide que otra persona confirme. `sensible`: el caso cumple la condición. */
export function cfgExige(clave: string, sensible?: boolean): boolean;
export function cfgEnEspera(id: string, n: number): boolean;
export function cfgPermisosDe(rol: string): string[];
export function cfgPlazoEtapa(
  tipo: string,
  etapa: string,
  paso: string | null,
  plazos: Record<string, number>,
): number;
export function cfgUmbrales(
  tipo: string,
  t: { informativa: number; advertencia: number },
): { informativa: number; advertencia: number };
export function cfgComplemento(tipo: string, campo: string): 'Obligatorio' | 'Opcional' | 'No pide';
export function cfgEnUso(id: string, r: Registro): boolean;
export function cfgSinNuevo(id: string, p: Padre): string;
export function cfgSinEliminar(id: string, r: Registro): string;
export function cfgSinEditar(id: string, r?: Registro): string;
export function cfgPaginaDe(id: string, vista: Vista, p: Padre, n: number): number;
export function cfgEliminar(id: string, n: number, ctx?: Contexto): boolean;
/** Inactivaciones y reactivaciones de catálogos de esta jornada. */
export const CFG_MOVIMIENTOS: {
  h: number;
  u: string;
  a: string;
  d: string;
  registro: string;
  catalogo: string;
}[];
export const CFG_FALTA_MOTIVO: string;
export function cfgMotivoValido(motivo: string): boolean;
export function cfgCambiarActivo(
  id: string,
  n: number,
  activo: boolean,
  ctx: Contexto,
  motivo?: string,
): Registro;
export function cfgCambiarEnLinea(
  id: string,
  n: number,
  k: string,
  valor: boolean,
  ctx: Contexto,
): string;
export function cfgTransiciones(id: string, r: Registro, u: string): Transicion[];
export function cfgTransitar(
  id: string,
  n: number,
  hacia: string,
  ctx: Contexto,
  motivo?: string,
): boolean;
export function cfgCopiarLunes(p: number, ctx: Contexto): number;
export function cfgParametro(id: string): Parametro;
export function cfgTextoParametro(x: Parametro): string;
export function cfgBloqueo(x: Parametro): string;
export function cfgGuardarParametro(
  id: string,
  valor: string | number | boolean,
  motivo: string,
  ctx: Contexto,
): { errores?: Errores; cambio?: boolean };
export function cfgVariables(
  r: Registro,
): { k: string; que: string; ejemplo: string; obligatoria: boolean }[];
export function cfgEjemploMensaje(r: Registro, texto: string): string;
export function cfgGuardarMensaje(n: number, en: boolean, texto: string, ctx: Contexto): string;
export function cfgProbar(cual: ClavePrueba, v: Valores, n: number): ResultadoPrueba;
export function cfgArmarDireccion(d: Valores): string;
export function cfgOpcionesAsistente(categoria: string): string[];
export function cfgBuscarTercero(v: Valores): Registro | undefined;
export function cfgNivel(codigo: unknown): Valores;
export function cfgRolesDe(n: number): Registro[];
export function cfgRolesPosibles(n: number): RolPosible[];
export function cfgImpacto(n: number, roles: number[]): Impacto;
export function cfgCiudadesDe(pais: unknown): Opcion[];
export function cfgAtributosDe(roles: number[]): Campo[];
export function cfgCapturaVacia(): Captura;
export function cfgRequisitos(n: number, roles: number[], cap: Captura): Requisito[];
export function cfgGuardarVinculacion(
  n: number,
  roles: number[],
  cap: Captura,
  ctx: Contexto,
): ResultadoVinculacion;
export function cfgBuscarTodo(q: string, max?: number): Sugerencia[];
