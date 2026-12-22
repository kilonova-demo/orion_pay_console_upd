import { App, Button } from 'antd';
import { useCallback } from 'react';
import { usePaneles } from '@/providers/PanelesProvider';
import type { Aviso } from '@/types/pagos';

const METODO = {
  exito: 'success',
  info: 'info',
  advertencia: 'warning',
  critica: 'error',
} as const;

/** Muestra un aviso en la esquina. Los críticos no desaparecen solos. */
export function useAvisos() {
  const { notification } = App.useApp();
  const { verOperacion } = usePaneles();
  return useCallback(
    (aviso: Aviso) => {
      const key = `aviso-${Date.now()}-${Math.random()}`;
      const { op } = aviso;
      notification[METODO[aviso.tipo]]({
        key,
        message: aviso.titulo,
        description: aviso.msg,
        duration: aviso.tipo === 'critica' ? 0 : 8,
        role: aviso.tipo === 'critica' ? 'alert' : 'status',
        actions: op ? (
          <Button
            type="link"
            size="small"
            onClick={() => {
              notification.destroy(key);
              verOperacion(op);
            }}
          >
            Ver operación
          </Button>
        ) : undefined,
      });
    },
    [notification, verOperacion],
  );
}
