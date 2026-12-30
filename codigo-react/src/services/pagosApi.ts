/**
 * Única puerta de la interfaz hacia los datos. Hoy responde el servidor simulado;
 * para conectar el backend, cambie el cuerpo de cada función por su llamada HTTP.
 */
import type { FiltrosSaldos } from '@/domain/modulos';
import type { Resolucion } from '@/domain/modulos';
import type {
  Borrador,
  ConsultaOperaciones,
  Decision,
  PasoCorregible,
  Tiempos,
  Tipologia,
  Urgencia,
  UsuarioId,
} from '@/types/pagos';
import { responder } from './mock/asistente';
import * as configuracion from './mock/configuracion';
import { MESES, obtenerResumen } from './mock/gerencia';
import * as servidor from './mock/servidor';

export type { Configuracion } from './mock/configuracion';
export { ErrorValidacion } from './mock/servidor';

/** Imita la espera de la red. */
function responderEn<T>(ms: number, accion: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(accion());
      } catch (error) {
        reject(error);
      }
    }, ms);
  });
}
const LECTURA = 120;
const ESCRITURA = 250;

export const pagosApi = {
  obtenerCatalogos: () => responderEn(LECTURA, servidor.obtenerCatalogos),
  obtenerJornada: () => responderEn(LECTURA, servidor.obtenerJornada),
  listarOperaciones: (consulta: ConsultaOperaciones) =>
    responderEn(LECTURA, () => servidor.listarOperaciones(consulta)),
  obtenerOperacion: (id: string) => responderEn(LECTURA, () => servidor.obtenerOperacion(id)),
  obtenerAlertas: (usuario: UsuarioId) =>
    responderEn(LECTURA, () => servidor.obtenerAlertas(usuario)),
  obtenerHistorico: (q: string, persona: UsuarioId) =>
    responderEn(LECTURA, () => servidor.obtenerHistorico(q, persona)),
  obtenerSaldos: (excepto: string) => responderEn(LECTURA, () => servidor.obtenerSaldos(excepto)),
  obtenerSaldosContables: (f: FiltrosSaldos) =>
    responderEn(LECTURA, () => servidor.obtenerSaldosContables(f)),
  obtenerConsulta: (id: string) => responderEn(LECTURA, () => servidor.obtenerConsulta(id)),
  sincronizar: (usuario: UsuarioId, conActividad: boolean) =>
    responderEn(LECTURA, () => servidor.sincronizar(usuario, conActividad)),

  obtenerMeses: () => responderEn(LECTURA, () => MESES),
  obtenerResumen: (mes: string) => responderEn(LECTURA, () => obtenerResumen(mes)),
  leerConfiguracion: () => responderEn(LECTURA, configuracion.leer),
  guardarRegistro: (p: Parameters<typeof configuracion.guardar>[0]) =>
    responderEn(ESCRITURA, () => configuracion.guardar(p)),
  eliminarRegistro: (p: Parameters<typeof configuracion.eliminar>[0]) =>
    responderEn(ESCRITURA, () => configuracion.eliminar(p)),
  cambiarActivo: (p: Parameters<typeof configuracion.cambiarActivo>[0]) =>
    responderEn(ESCRITURA, () => configuracion.cambiarActivo(p)),
  cambiarEnLinea: (p: Parameters<typeof configuracion.cambiarEnLinea>[0]) =>
    responderEn(ESCRITURA, () => configuracion.cambiarEnLinea(p)),
  transitarRegistro: (p: Parameters<typeof configuracion.transitar>[0]) =>
    responderEn(ESCRITURA, () => configuracion.transitar(p)),
  copiarLunes: (p: Parameters<typeof configuracion.copiarLunes>[0]) =>
    responderEn(ESCRITURA, () => configuracion.copiarLunes(p)),
  guardarParametro: (p: Parameters<typeof configuracion.guardarParametro>[0]) =>
    responderEn(ESCRITURA, () => configuracion.guardarParametro(p)),
  guardarMensaje: (p: Parameters<typeof configuracion.guardarMensaje>[0]) =>
    responderEn(ESCRITURA, () => configuracion.guardarMensaje(p)),
  probarRegla: (p: Parameters<typeof configuracion.probar>[0]) =>
    responderEn(ESCRITURA, () => configuracion.probar(p)),
  guardarVinculacion: (p: Parameters<typeof configuracion.guardarVinculacion>[0]) =>
    responderEn(ESCRITURA, () => configuracion.guardarVinculacion(p)),

  guardarTiempos: (tiempos: Tiempos, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.guardarTiempos(tiempos, usuario)),
  leerFactura: (proveedor: string) => responderEn(ESCRITURA, () => servidor.leerFactura(proveedor)),
  guardarOperacion: (d: Borrador, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.guardarOperacion(d, usuario)),
  enviarOperacion: (d: Borrador, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.enviarOperacion(d, usuario)),
  decidir: (p: {
    id: string;
    usuario: UsuarioId;
    tipo: Decision;
    texto: string;
    paso: PasoCorregible;
    retraso?: string;
  }) =>
    responderEn(ESCRITURA, () =>
      servidor.decidir(p.id, p.usuario, p.tipo, p.texto, p.paso, p.retraso),
    ),
  autorizarVarias: (p: { ids: string[]; usuario: UsuarioId; retraso?: string }) =>
    responderEn(ESCRITURA, () => servidor.autorizarVarias(p.ids, p.usuario, p.retraso)),
  /** Cierre en bloque: autoriza, envía o paga cada una según el perfil. */
  cerrarVarias: (p: { ids: string[]; usuario: UsuarioId; retraso?: string }) =>
    responderEn(ESCRITURA, () => servidor.cerrarVarias(p.ids, p.usuario, p.retraso)),
  /** Tareas de Créditos, Compras, Contratos y Comprobantes. */
  resolverTarea: (p: { id: string; usuario: UsuarioId; como: Resolucion; nota: string }) =>
    responderEn(ESCRITURA, () => servidor.resolverTarea(p.id, p.usuario, p.como, p.nota)),
  reasignarTarea: (p: { id: string; destino: UsuarioId; usuario: UsuarioId }) =>
    responderEn(ESCRITURA, () => servidor.reasignarTarea(p.id, p.destino, p.usuario)),
  tomar: (id: string, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.tomar(id, usuario)),
  cambiarUrgencia: (p: { id: string; urgencia: Urgencia; usuario: UsuarioId }) =>
    responderEn(ESCRITURA, () => servidor.cambiarUrgencia(p.id, p.urgencia, p.usuario)),
  /** Presencia: con un backend real sería un canal en vivo que se libera al desconectarse. */
  ocupar: (id: string, usuario: UsuarioId) => responderEn(0, () => servidor.ocupar(id, usuario)),
  soltar: (id: string, usuario: UsuarioId) => responderEn(0, () => servidor.soltar(id, usuario)),
  comentar: (p: {
    id: string;
    usuario: UsuarioId;
    clase: 'comentario' | 'prorroga';
    texto: string;
    minutos?: number;
  }) =>
    responderEn(ESCRITURA, () => servidor.comentar(p.id, p.usuario, p.clase, p.texto, p.minutos)),
  guardarTipologias: (t: Record<string, Tipologia>, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.guardarTipologias(t, usuario)),
  consultarListas: (id: string, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.consultarListas(id, usuario)),
  resolverListas: (p: { id: string; usuario: UsuarioId; homonimo: boolean; texto: string }) =>
    responderEn(ESCRITURA, () => servidor.resolverListas(p.id, p.usuario, p.homonimo, p.texto)),
  reasignar: (p: { ids: string[]; destino: UsuarioId; usuario: UsuarioId }) =>
    responderEn(ESCRITURA, () => servidor.reasignar(p.ids, p.destino, p.usuario)),
  recordar: (id: string, usuario: UsuarioId) =>
    responderEn(ESCRITURA, () => servidor.recordar(id, usuario)),
  marcarVista: (id: string, usuario: UsuarioId) =>
    responderEn(0, () => servidor.marcarVista(id, usuario)),
  marcarAlertasLeidas: (usuario: UsuarioId) =>
    responderEn(0, () => servidor.marcarAlertasLeidas(usuario)),
  marcarAlertaLeida: (id: number, usuario: UsuarioId) =>
    responderEn(0, () => servidor.marcarAlertaLeida(id, usuario)),
  consultarAsistente: (texto: string, usuario: UsuarioId) =>
    responderEn(700, () => responder(texto, usuario)),

  // Controles de la demostración: no existen en producción
  avanzarReloj: (minutos: number, usuario: UsuarioId) =>
    responderEn(0, () => servidor.avanzarReloj(minutos, usuario)),
  reiniciar: () => responderEn(0, servidor.reiniciar),
};
