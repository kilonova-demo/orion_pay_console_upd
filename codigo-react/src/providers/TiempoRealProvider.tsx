import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { useAvisos } from '@/hooks/useAvisos';
import { claves } from '@/hooks/usePagos';
import { pagosApi } from '@/services/pagosApi';
import { usePaneles } from './PanelesProvider';
import { useUsuario } from './SesionProvider';

const CADA = 20_000;
const DURA_NOTICIA = 9_000;

interface TiempoReal {
  conectado: boolean;
  /** Último cambio hecho por otra persona, visible unos segundos. */
  noticia: string;
  /** Operación que acaba de cambiar, para resaltarla. */
  reciente: string;
  actualizado: number;
  conectar: (si: boolean) => void;
}
const Contexto = createContext<TiempoReal | null>(null);

/** Pregunta por cambios cada 20 s y refresca las consultas solo cuando hay algo nuevo. */
export function TiempoRealProvider({ children }: PropsWithChildren) {
  const { id: usuario } = useUsuario();
  const { panel } = usePaneles();
  const avisar = useAvisos();
  const cliente = useQueryClient();
  const [conectado, setConectado] = useState(navigator.onLine);
  const [novedad, setNovedad] = useState({ noticia: '', reciente: '' });
  // Sin simular cambios mientras la persona lee un panel o escribe
  const ocupado = useRef(false);
  ocupado.current = !!panel;

  const { data, dataUpdatedAt } = useQuery({
    queryKey: claves.sincronizacion(usuario),
    queryFn: () =>
      pagosApi.sincronizar(
        usuario,
        !ocupado.current && !document.activeElement?.matches('input, textarea'),
      ),
    enabled: conectado,
    refetchInterval: CADA,
    staleTime: 0,
    gcTime: 0,
    structuralSharing: false,
  });

  useEffect(() => {
    if (!data) return undefined;
    data.avisos.forEach(avisar);
    void cliente.invalidateQueries({ queryKey: claves.pagos });
    if (!data.noticia) return undefined;
    setNovedad({ noticia: data.noticia, reciente: data.reciente });
    const reloj = setTimeout(() => setNovedad({ noticia: '', reciente: '' }), DURA_NOTICIA);
    return () => clearTimeout(reloj);
    // `avisar` no entra: repetiría los avisos si cambiara su referencia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, cliente]);

  const conectar = useCallback(
    (si: boolean) => {
      setConectado(si);
      avisar(
        si
          ? {
              tipo: 'exito',
              titulo: 'Conexión restablecida',
              msg: 'Las alertas vuelven a llegar en tiempo real.',
            }
          : {
              tipo: 'advertencia',
              titulo: 'Se perdió la conexión',
              msg: 'Las alertas se actualizarán al reconectar.',
            },
      );
    },
    [avisar],
  );

  useEffect(() => {
    const alConectar = () => conectar(true);
    const alPerder = () => conectar(false);
    window.addEventListener('online', alConectar);
    window.addEventListener('offline', alPerder);
    return () => {
      window.removeEventListener('online', alConectar);
      window.removeEventListener('offline', alPerder);
    };
  }, [conectar]);

  const valor = useMemo(
    () => ({ conectado, ...novedad, actualizado: dataUpdatedAt || Date.now(), conectar }),
    [conectado, novedad, dataUpdatedAt, conectar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTiempoReal() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useTiempoReal se usa dentro de TiempoRealProvider.');
  return c;
}
