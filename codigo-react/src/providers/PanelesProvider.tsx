import {
  createContext,
  useContext,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import type { UsuarioId } from '@/types/pagos';

/**
 * Panel abierto sobre la página. Solo hay uno a la vez. El detalle guarda el recorrido: las
 * operaciones de la tabla desde la que se abrió, en su orden, para Anterior y Siguiente.
 */
export type Panel =
  | { tipo: 'detalle' | 'tarea'; id: string; recorrido?: string[] }
  | { tipo: 'reasignar'; de: UsuarioId; ids: string[] }
  | { tipo: 'alertas' };

interface Paneles {
  panel: Panel | null;
  /** Abre una operación de pago o una tarea de otro módulo. Con `recorrido`, el detalle ofrece Anterior y Siguiente en ese orden. */
  verOperacion: (id: string, recorrido?: string[]) => void;
  /** Con una operación la reasigna; con varias, reparte la carga de la persona. */
  abrirReasignar: (de: UsuarioId, ids: string[]) => void;
  abrirAlertas: () => void;
  cerrar: () => void;
  /** Cada tabla avisa su orden actual; el detalle lo usa si la operación está en ella. */
  fijarRecorrido: (ids: string[]) => void;
}
const Contexto = createContext<Paneles | null>(null);

export function PanelesProvider({ children }: PropsWithChildren) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const ultimaTabla = useRef<string[]>([]);
  const valor = useMemo<Paneles>(
    () => ({
      panel,
      verOperacion: (id, recorrido) =>
        setPanel((antes) => ({
          tipo: id.startsWith('PAG-') ? 'detalle' : 'tarea',
          id,
          // Al pasar a la siguiente se conserva el recorrido de la tabla
          recorrido:
            recorrido ??
            (antes && 'recorrido' in antes && antes.recorrido?.includes(id)
              ? antes.recorrido
              : ultimaTabla.current.includes(id)
                ? ultimaTabla.current
                : undefined),
        })),
      abrirReasignar: (de, ids) => setPanel({ tipo: 'reasignar', de, ids }),
      abrirAlertas: () => setPanel({ tipo: 'alertas' }),
      cerrar: () => setPanel(null),
      fijarRecorrido: (ids) => {
        ultimaTabla.current = ids;
      },
    }),
    [panel],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePaneles() {
  const c = useContext(Contexto);
  if (!c) throw new Error('usePaneles se usa dentro de PanelesProvider.');
  return c;
}
