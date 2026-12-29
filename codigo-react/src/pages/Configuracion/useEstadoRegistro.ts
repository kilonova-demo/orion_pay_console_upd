import { App } from 'antd';
import { useState } from 'react';
import { CFG_TABLAS, type Registro, type Transicion } from '@/domain/configuracion';
import { useCambiarActivo, useConfiguracion, useTransitarRegistro } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { CAMBIO_PENDIENTE } from './cambioPendiente';

export interface PedidoMotivo {
  titulo: string;
  detalle: string;
  verbo: string;
  confirmar: (motivo: string) => void;
}

/** Habilitar, deshabilitar y mover un registro por su flujo. Pide el motivo cuando la regla lo exige. */
export function useEstadoRegistro(alTerminar?: () => void) {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification } = App.useApp();
  const activar = useCambiarActivo();
  const mover = useTransitarRegistro();
  const [motivo, setMotivo] = useState<PedidoMotivo | null>(null);
  const cerrar = () => {
    setMotivo(null);
    alTerminar?.();
  };

  const cambiarActivo = (tabla: string, r: Registro) => {
    const activo = !r.activo;
    const titulo = cfg?.titulo(tabla, r) ?? '';
    const hacer = (texto?: string) =>
      activar.mutate(
        { tabla, n: r.n, activo, motivo: texto, usuario },
        {
          onSuccess: (queda) => {
            cerrar();
            if (queda.activo !== activo) return notification.info(CAMBIO_PENDIENTE);
            notification.success({
              message: activo ? 'Registro activo' : 'Registro deshabilitado',
              description: `«${titulo}» ${activo ? 'vuelve a aparecer' : 'ya no aparece'} en las listas. El cambio se guardó al instante.`,
            });
          },
        },
      );
    if (!activo && CFG_TABLAS[tabla].motivo)
      setMotivo({
        titulo: `Deshabilitar ${titulo}`,
        detalle: 'Deja de aparecer en las listas, pero sigue en el historial',
        verbo: 'Deshabilitar',
        confirmar: hacer,
      });
    else hacer();
  };

  const transitar = (tabla: string, r: Registro, t: Transicion) => {
    const titulo = cfg?.titulo(tabla, r) ?? '';
    const hacer = (texto?: string) =>
      mover.mutate(
        { tabla, n: r.n, hacia: t.hacia, motivo: texto, usuario },
        {
          onSuccess: () => {
            cerrar();
            notification.success({
              message: 'Estado actualizado',
              description: `«${titulo}» quedó en ${t.hacia.toLowerCase()}.`,
            });
          },
          onError: (e) =>
            notification.warning({
              message: 'No se pudo cambiar el estado',
              description: e.message,
            }),
        },
      );
    if (t.motivo)
      setMotivo({
        titulo: `${t.texto}: ${titulo}`,
        detalle: `Pasará a ${t.hacia.toLowerCase()}`,
        verbo: t.texto,
        confirmar: hacer,
      });
    else hacer();
  };

  return {
    cambiarActivo,
    transitar,
    motivo,
    cancelarMotivo: () => setMotivo(null),
    ocupado: activar.isPending || mover.isPending,
  };
}
