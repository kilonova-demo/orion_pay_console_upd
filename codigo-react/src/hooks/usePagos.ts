/** Consultas y acciones de pagos. Todo acceso a datos pasa por TanStack Query. */
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  meses: ['gerencia', 'meses'] as const,
  resumen: (mes: string) => ['gerencia', 'resumen', mes] as const,
  tabla: (id: string) => ['configuracion', id] as const,
  registros: (id: string) => ['configuracion', 'registros', id] as const,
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

export const useMeses = () =>
  useQuery({ queryKey: claves.meses, queryFn: pagosApi.obtenerMeses, staleTime: Infinity });
export const useResumenMensual = (mes: string) =>
  useQuery({
    queryKey: claves.resumen(mes),
    queryFn: () => pagosApi.obtenerResumen(mes),
    placeholderData: keepPreviousData,
  });
export const useTablaCatalogo = (id: string) =>
  useQuery({ queryKey: claves.tabla(id), queryFn: () => pagosApi.obtenerTabla(id) });
export const useRegistros = (id: string) =>
  useQuery({ queryKey: claves.registros(id), queryFn: () => pagosApi.listarRegistros(id) });

/** Cambios de una tabla de configuración: al terminar refrescan esa tabla. */
function useCambioRegistro<V extends { catalogo: string }, R>(mutationFn: (v: V) => Promise<R>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (_, v) => cliente.invalidateQueries({ queryKey: claves.registros(v.catalogo) }),
  });
}
export const useGuardarRegistro = () => useCambioRegistro(pagosApi.guardarRegistro);
export const useEliminarRegistro = () => useCambioRegistro(pagosApi.eliminarRegistro);
export const useCambiarEstadoRegistro = () => useCambioRegistro(pagosApi.cambiarEstadoRegistro);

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
