/** Consultas y acciones de pagos. Todo acceso a datos pasa por TanStack Query. */
import type { FiltrosSaldos } from '@/domain/modulos';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { modAbiertaPor, type Resolucion } from '@/domain/modulos';
import { pagosApi } from '@/services/pagosApi';
import type {
  Borrador,
  Catalogos,
  ConsultaOperaciones,
  Decision,
  PasoCorregible,
  Resultado,
  Tiempos,
  Tipologia,
  Urgencia,
  UsuarioId,
} from '@/types/pagos';
import { useAvisos } from './useAvisos';

/** Todas las claves empiezan por "pagos": una acción las refresca juntas. */
export const claves = {
  catalogos: ['catalogos'] as const,
  pagos: ['pagos'] as const,
  jornada: ['pagos', 'jornada'] as const,
  lista: (c: ConsultaOperaciones) => ['pagos', 'lista', c] as const,
  operacion: (id: string) => ['pagos', 'operacion', id] as const,
  alertas: (u: UsuarioId) => ['pagos', 'alertas', u] as const,
  historico: (q: string, persona: UsuarioId) => ['pagos', 'historico', q, persona] as const,
  saldos: (excepto: string) => ['pagos', 'saldos', excepto] as const,
  saldosContables: (f: FiltrosSaldos) => ['pagos', 'saldos-contables', f] as const,
  consulta: (id: string) => ['pagos', 'consulta', id] as const,
  meses: ['gerencia', 'meses'] as const,
  resumen: (mes: string) => ['gerencia', 'resumen', mes] as const,
  configuracion: ['configuracion'] as const,
  sincronizacion: (u: UsuarioId) => ['sincronizacion', u] as const,
};

export const useCatalogosQuery = () =>
  useQuery({ queryKey: claves.catalogos, queryFn: pagosApi.obtenerCatalogos, staleTime: Infinity });

/** Para componentes dentro de MainLayout, que solo se muestran con los catálogos cargados. */
export function useCatalogos(): Catalogos & { nombreDe: (u: UsuarioId | null) => string } {
  const { data } = useCatalogosQuery();
  if (!data) throw new Error('useCatalogos se usa dentro de MainLayout.');
  return {
    ...data,
    nombreDe: (u) =>
      u === 'sistema' ? 'ORION (automático)' : u ? (data.usuarios[u]?.nombre ?? u) : 'Sin asignar',
  };
}

export const useJornada = () =>
  useQuery({ queryKey: claves.jornada, queryFn: pagosApi.obtenerJornada });
export const useListaOperaciones = (consulta: ConsultaOperaciones) =>
  useQuery({
    queryKey: claves.lista(consulta),
    queryFn: () => pagosApi.listarOperaciones(consulta),
    placeholderData: keepPreviousData,
  });
export const useOperacion = (id: string | undefined) =>
  useQuery({
    queryKey: claves.operacion(id ?? ''),
    queryFn: () => pagosApi.obtenerOperacion(id ?? ''),
    enabled: !!id,
    retry: false,
  });
export const useAlertas = (usuario: UsuarioId) =>
  useQuery({ queryKey: claves.alertas(usuario), queryFn: () => pagosApi.obtenerAlertas(usuario) });
export const useHistorico = (q: string, persona: UsuarioId) =>
  useQuery({
    queryKey: claves.historico(q, persona),
    queryFn: () => pagosApi.obtenerHistorico(q, persona),
    placeholderData: keepPreviousData,
  });
export const useSaldos = (excepto: string) =>
  useQuery({ queryKey: claves.saldos(excepto), queryFn: () => pagosApi.obtenerSaldos(excepto) });

export const useConsulta = (id: string) =>
  useQuery({ queryKey: claves.consulta(id), queryFn: () => pagosApi.obtenerConsulta(id) });

export const useSaldosContables = (f: FiltrosSaldos) =>
  useQuery({
    queryKey: claves.saldosContables(f),
    queryFn: () => pagosApi.obtenerSaldosContables(f),
    placeholderData: keepPreviousData,
  });

export const useMeses = () =>
  useQuery({ queryKey: claves.meses, queryFn: pagosApi.obtenerMeses, staleTime: Infinity });
export const useResumenMensual = (mes: string) =>
  useQuery({
    queryKey: claves.resumen(mes),
    queryFn: () => pagosApi.obtenerResumen(mes),
    placeholderData: keepPreviousData,
  });
/** Lecturas de configuración. Es undefined hasta que llegan los catálogos. */
export const useConfiguracion = () =>
  useQuery({
    queryKey: claves.configuracion,
    queryFn: pagosApi.leerConfiguracion,
    staleTime: Infinity,
  }).data;

/** Máximo de favoritos y de recientes, según Parámetros generales. */
export function useLimitesInicio() {
  const cfg = useConfiguracion();
  const valor = (id: string, porDefecto: number) => Number(cfg?.parametro(id).valor ?? porDefecto);
  return { favoritos: valor('favoritos', 10), recientes: valor('recientes', 5) };
}

/**
 * Cambios de configuración: al terminar se vuelve a leer todo, porque los permisos, los plazos y
 * los recorridos salen de ahí. También si hubo error: pudo quedar un cambio por confirmar.
 */
function useCambioConfiguracion<V, R>(mutationFn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () =>
      Promise.all(
        [claves.configuracion, claves.catalogos, claves.pagos].map((queryKey) =>
          cliente.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
export const useGuardarRegistro = () => useCambioConfiguracion(pagosApi.guardarRegistro);
export const useEliminarRegistro = () => useCambioConfiguracion(pagosApi.eliminarRegistro);
export const useCambiarActivo = () => useCambioConfiguracion(pagosApi.cambiarActivo);
export const useCambiarEnLinea = () => useCambioConfiguracion(pagosApi.cambiarEnLinea);
export const useTransitarRegistro = () => useCambioConfiguracion(pagosApi.transitarRegistro);
export const useCopiarLunes = () => useCambioConfiguracion(pagosApi.copiarLunes);
export const useGuardarParametro = () => useCambioConfiguracion(pagosApi.guardarParametro);
export const useGuardarMensaje = () => useCambioConfiguracion(pagosApi.guardarMensaje);
export const useGuardarVinculacion = () => useCambioConfiguracion(pagosApi.guardarVinculacion);
/** Las pruebas no guardan nada. */
export const useProbarRegla = () => useMutation({ mutationFn: pagosApi.probarRegla });

/** Acción que, al terminar, muestra sus avisos y refresca los datos. */
function useAccion<V>(mutationFn: (variables: V) => Promise<Resultado>) {
  const cliente = useQueryClient();
  const avisar = useAvisos();
  return useMutation({
    mutationFn,
    onSuccess: ({ avisos }) => {
      avisos.forEach(avisar);
      return cliente.invalidateQueries({ queryKey: claves.pagos });
    },
  });
}

export const useGuardarOperacion = () =>
  useAccion((p: { borrador: Borrador; usuario: UsuarioId }) =>
    pagosApi.guardarOperacion(p.borrador, p.usuario),
  );
export const useEnviarOperacion = () =>
  useAccion((p: { borrador: Borrador; usuario: UsuarioId }) =>
    pagosApi.enviarOperacion(p.borrador, p.usuario),
  );
export const useDecidir = () =>
  useAccion(
    (p: {
      id: string;
      usuario: UsuarioId;
      tipo: Decision;
      texto: string;
      paso: PasoCorregible;
      retraso?: string;
    }) => pagosApi.decidir(p),
  );
export const useAutorizarVarias = () =>
  useAccion((p: { ids: string[]; usuario: UsuarioId; retraso?: string }) =>
    pagosApi.autorizarVarias(p),
  );
export const useCerrarVarias = () =>
  useAccion((p: { ids: string[]; usuario: UsuarioId; retraso?: string }) =>
    pagosApi.cerrarVarias(p),
  );
export const useResolverTarea = () =>
  useAccion((p: { id: string; usuario: UsuarioId; como: Resolucion; nota: string }) =>
    pagosApi.resolverTarea(p),
  );
export const useReasignarTarea = () =>
  useAccion((p: { id: string; destino: UsuarioId; usuario: UsuarioId }) =>
    pagosApi.reasignarTarea(p),
  );
export const useTomar = () =>
  useAccion((p: { id: string; usuario: UsuarioId }) => pagosApi.tomar(p.id, p.usuario));
export const useCambiarUrgencia = () =>
  useAccion((p: { id: string; urgencia: Urgencia; usuario: UsuarioId }) =>
    pagosApi.cambiarUrgencia(p),
  );
/** La otra persona que tiene abierto el detalle, si la hay. */
export function useAbiertaPor(id: string | undefined, usuario: UsuarioId) {
  const { data } = useJornada();
  return (id && data && modAbiertaPor(data.presencia, id, usuario, data.ahora)) || null;
}
/** Mientras el detalle está abierto, los demás ven que esta persona lo tiene. */
export function useOcupar(id: string | undefined, usuario: UsuarioId) {
  const cliente = useQueryClient();
  useEffect(() => {
    if (!id) return;
    const releer = () => cliente.invalidateQueries({ queryKey: claves.jornada });
    void pagosApi.ocupar(id, usuario).then(releer);
    return () => void pagosApi.soltar(id, usuario).then(releer);
  }, [id, usuario, cliente]);
}
export const useComentar = () =>
  useAccion(
    (p: {
      id: string;
      usuario: UsuarioId;
      clase: 'comentario' | 'prorroga';
      texto: string;
      minutos?: number;
    }) => pagosApi.comentar(p),
  );
export const useGuardarTipologias = () =>
  useAccion((p: { tipologias: Record<string, Tipologia>; usuario: UsuarioId }) =>
    pagosApi.guardarTipologias(p.tipologias, p.usuario),
  );
export const useConsultarListas = () =>
  useAccion((p: { id: string; usuario: UsuarioId }) => pagosApi.consultarListas(p.id, p.usuario));
export const useResolverListas = () =>
  useAccion((p: { id: string; usuario: UsuarioId; homonimo: boolean; texto: string }) =>
    pagosApi.resolverListas(p),
  );
export const useReasignar = () =>
  useAccion((p: { ids: string[]; destino: UsuarioId; usuario: UsuarioId }) =>
    pagosApi.reasignar(p),
  );
export const useGuardarTiempos = () =>
  useAccion((p: { tiempos: Tiempos; usuario: UsuarioId }) =>
    pagosApi.guardarTiempos(p.tiempos, p.usuario),
  );
export const useRecordar = () =>
  useAccion((p: { id: string; usuario: UsuarioId }) => pagosApi.recordar(p.id, p.usuario));
export const useMarcarVista = () =>
  useAccion((p: { id: string; usuario: UsuarioId }) => pagosApi.marcarVista(p.id, p.usuario));
export const useMarcarAlertasLeidas = () =>
  useAccion((usuario: UsuarioId) => pagosApi.marcarAlertasLeidas(usuario));
export const useMarcarAlertaLeida = () =>
  useAccion((p: { id: number; usuario: UsuarioId }) => pagosApi.marcarAlertaLeida(p.id, p.usuario));
export const useAvanzarReloj = () =>
  useAccion((p: { minutos: number; usuario: UsuarioId }) =>
    pagosApi.avanzarReloj(p.minutos, p.usuario),
  );
export const useReiniciar = () => useAccion(() => pagosApi.reiniciar());
export const useLeerFactura = () => useMutation({ mutationFn: pagosApi.leerFactura });
export const useConsultarAsistente = () =>
  useMutation({
    mutationFn: (p: { texto: string; usuario: UsuarioId }) =>
      pagosApi.consultarAsistente(p.texto, p.usuario),
  });
