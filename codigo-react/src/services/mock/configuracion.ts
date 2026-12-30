/**
 * Configuración en el servidor simulado. Las reglas viven en domain/configuracion/logica.js,
 * que comparten las dos versiones. Los cambios duran mientras la página esté abierta.
 */
import type { Captura, ClavePrueba, Contexto, Valores } from '@/domain/configuracion';
import { CFG_PARAMETROS } from '@/domain/configuracion/datos';
import * as reglas from '@/domain/configuracion/logica';
import { HOY } from '@/domain/parametros';
import type { UsuarioId } from '@/types/pagos';
import { ErrorValidacion, horaActual, obtenerCatalogos } from './servidor';

const dos = (n: number) => String(Math.floor(n)).padStart(2, '0');
/** Quién hace el cambio y a qué hora de la jornada simulada. */
function contexto(u: UsuarioId): Contexto {
  const h = horaActual();
  return {
    u,
    h,
    nombre: obtenerCatalogos().usuarios[u]?.nombre ?? u,
    momento: `${HOY} ${dos((h / 60) % 24)}:${dos(h % 60)}`,
  };
}

let revision = 0;
/**
 * Lecturas de configuración. Con un backend real, esto sería la caché de los catálogos: se pide
 * una vez y se vuelve a pedir después de cada cambio.
 */
export const leer = () => ({
  revision: ++revision,
  parametros: CFG_PARAMETROS,
  parametro: reglas.cfgParametro,
  bloqueo: reglas.cfgBloqueo,
  textoParametro: reglas.cfgTextoParametro,
  opsParametro: reglas.cfgOpsParametro,
  avisoBloqueo: reglas.cfgAvisoBloqueo,
  proponer: reglas.cfgProponer,
  grilla: reglas.cfgGrilla,
  grillaCambiar: reglas.cfgGrillaCambiar,
  grillaAgregar: reglas.cfgGrillaAgregar,
  grillaQuitar: reglas.cfgGrillaQuitar,
  resumenNiveles: reglas.cfgResumenNiveles,
  rama: reglas.cfgRama,
  conHijas: reglas.cfgConHijas,
  codigoDe: reglas.cfgCodigoDe,
  frase: reglas.cfgFrase,
  textoUso: reglas.cfgTextoUso,
  preguntaActivo: reglas.cfgPreguntaActivo,
  sinExtra: reglas.cfgSinExtra,
  excel: reglas.cfgExcel,
  estructuraDe: (tabla: string) => reglas.CFG_ARBOL[tabla]?.de,
  hijaDe: (tabla: string) => reglas.CFG_ESTRUCTURAS[tabla]?.hija,
  registro: reglas.cfgRegistro,
  registros: reglas.cfgRegistros,
  listar: reglas.cfgListar,
  columnas: reglas.cfgColumnas,
  campos: reglas.cfgCampos,
  aplica: reglas.cfgAplica,
  titulo: reglas.cfgTitulo,
  texto: reglas.cfgTexto,
  filtros: reglas.cfgFiltros,
  opcionesFiltro: reglas.cfgOpcionesFiltro,
  sugerencias: reglas.cfgSugerencias,
  buscarTodo: reglas.cfgBuscarTodo,
  vistaInicial: reglas.cfgVistaInicial,
  paginaDe: reglas.cfgPaginaDe,
  camposForm: reglas.cfgCamposForm,
  opciones: reglas.cfgOpciones,
  obligatorio: reglas.cfgObligatorio,
  nuevo: reglas.cfgNuevo,
  completar: reglas.cfgCompletar,
  validar: reglas.cfgValidar,
  errorCampo: reglas.cfgErrorCampo,
  errorContacto: reglas.cfgErrorContacto,
  enUso: reglas.cfgEnUso,
  sinNuevo: reglas.cfgSinNuevo,
  sinEditar: reglas.cfgSinEditar,
  sinEliminar: reglas.cfgSinEliminar,
  transiciones: reglas.cfgTransiciones,
  variables: reglas.cfgVariables,
  ejemploMensaje: reglas.cfgEjemploMensaje,
  armarDireccion: reglas.cfgArmarDireccion,
  opcionesAsistente: reglas.cfgOpcionesAsistente,
  buscarTercero: reglas.cfgBuscarTercero,
  nivel: reglas.cfgNivel,
  rolesDe: reglas.cfgRolesDe,
  rolesPosibles: reglas.cfgRolesPosibles,
  impacto: reglas.cfgImpacto,
  ciudadesDe: reglas.cfgCiudadesDe,
  atributosDe: reglas.cfgAtributosDe,
  requisitos: reglas.cfgRequisitos,
});
export type Configuracion = ReturnType<typeof leer>;

export function guardar(p: {
  tabla: string;
  n: number | null;
  valores: Valores;
  padre: number | null;
  usuario: UsuarioId;
}) {
  const { errores, registro, cambios, nuevo, pendiente } = reglas.cfgGuardar(
    p.tabla,
    p.n,
    p.valores,
    contexto(p.usuario),
    p.padre,
  );
  if (errores || !registro) throw new ErrorValidacion(errores ?? {});
  return { registro, cambios: cambios ?? [], nuevo: !!nuevo, pendiente: !!pendiente };
}
export function eliminar(p: { tabla: string; n: number; usuario: UsuarioId }) {
  if (!reglas.cfgEliminar(p.tabla, p.n, contexto(p.usuario)))
    throw new Error('Este registro está en uso y no se puede eliminar.');
}
export const cambiarActivo = (p: {
  tabla: string;
  n: number;
  activo: boolean;
  motivo?: string;
  usuario: UsuarioId;
}) => {
  const r = reglas.cfgRegistro(p.tabla, p.n);
  const impide = r && reglas.cfgImpideActivo(p.tabla, r, p.activo);
  if (impide) throw new Error(impide);
  if (!p.activo && !reglas.cfgMotivoValido(p.motivo ?? ''))
    throw new Error(reglas.CFG_FALTA_MOTIVO);
  return reglas.cfgCambiarActivo(p.tabla, p.n, p.activo, contexto(p.usuario), p.motivo);
};

export function cambiarEnLinea(p: {
  tabla: string;
  n: number;
  campo: string;
  valor: boolean;
  usuario: UsuarioId;
}) {
  const error = reglas.cfgCambiarEnLinea(p.tabla, p.n, p.campo, p.valor, contexto(p.usuario));
  if (error) throw new Error(error);
  return { pendiente: reglas.cfgEnEspera(p.tabla, p.n) };
}
export function transitar(p: {
  tabla: string;
  n: number;
  hacia: string;
  motivo?: string;
  usuario: UsuarioId;
}) {
  if (!reglas.cfgTransitar(p.tabla, p.n, p.hacia, contexto(p.usuario), p.motivo))
    throw new Error('Revise el registro e intente de nuevo.');
}
export function copiarLunes(p: { padre: number; usuario: UsuarioId }) {
  if (!reglas.cfgCopiarLunes(p.padre, contexto(p.usuario)))
    throw new Error('Agregue primero el horario del lunes.');
}
export function guardarParametro(p: {
  id: string;
  valor: string | number | boolean;
  motivo: string;
  usuario: UsuarioId;
}) {
  const r = reglas.cfgGuardarParametro(p.id, p.valor, p.motivo, contexto(p.usuario));
  if (r.errores) throw new ErrorValidacion(r.errores);
  return !!r.cambio;
}
export function guardarMensaje(p: {
  n: number;
  ingles: boolean;
  texto: string;
  usuario: UsuarioId;
}) {
  const error = reglas.cfgGuardarMensaje(p.n, p.ingles, p.texto, contexto(p.usuario));
  if (error) throw new ErrorValidacion({ texto: error });
}
export function probar(p: { cual: ClavePrueba; valores: Valores; n: number }) {
  const r = reglas.cfgProbar(p.cual, p.valores, p.n);
  if (r.errores) throw new ErrorValidacion(r.errores);
  return { ok: !!r.ok, titulo: r.titulo ?? '', lineas: r.lineas ?? [] };
}
export const guardarVinculacion = (p: {
  n: number;
  roles: number[];
  captura: Captura;
  usuario: UsuarioId;
}) => reglas.cfgGuardarVinculacion(p.n, p.roles, p.captura, contexto(p.usuario));
