import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import type { UsuarioId } from '@/types/pagos';

/** Panel abierto sobre la página. Solo hay uno a la vez. */
export type Panel =
  | { tipo: 'detalle'; id: string }
  | { tipo: 'reasignar'; de: UsuarioId; ids: string[] }
  | { tipo: 'alertas' };

interface Paneles {
  panel: Panel | null;
  verOperacion: (id: string) => void;
  /** Con una operación la reasigna; con varias, reparte la carga de la persona. */
  abrirReasignar: (de: UsuarioId, ids: string[]) => void;
  abrirAlertas: () => void;
  cerrar: () => void;
}
const Contexto = createContext<Paneles | null>(null);

export function PanelesProvider({ children }: PropsWithChildren) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const valor = useMemo<Paneles>(
    () => ({
      panel,
      verOperacion: (id) => setPanel({ tipo: 'detalle', id }),
      abrirReasignar: (de, ids) => setPanel({ tipo: 'reasignar', de, ids }),
      abrirAlertas: () => setPanel({ tipo: 'alertas' }),
      cerrar: () => setPanel(null),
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
