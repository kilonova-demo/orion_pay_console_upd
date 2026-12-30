import { App } from 'antd';
import { useState } from 'react';
import type { Registro, Transicion } from '@/domain/configuracion';
import { useCambiarActivo, useConfiguracion, useTransitarRegistro } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { CAMBIO_PENDIENTE } from './cambioPendiente';

export interface PedidoMotivo {
  titulo: string;
  detalle: string;
  verbo: string;
  etiqueta?: string;
  ayuda?: string;
  confirmar: (motivo: string) => void;
}

/** Reactivar, inactivar y mover un registro por su flujo. Inactivar siempre pide el motivo. */
export function useEstadoRegistro(alTerminar?: () => void) {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification, modal } = App.useApp();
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
              message: 'Proceso Exitoso.',
              description: activo
                ? `«${titulo}» quedó activo.`
                : `«${titulo}» quedó inactivo. El motivo está en la bitácora.`,
            });
          },
          onError: (e) =>
            notification.warning({
              message: 'No se pudo cambiar el estado',
              description: e.message,
            }),
        },
      );
    const p = cfg?.preguntaActivo(tabla, r, activo);
    if (!activo && p && !p.impide)
      setMotivo({
        titulo: p.titulo,
        detalle: p.detalle,
        verbo: 'Inactivar',
        etiqueta: 'Motivo de inactivación',
        ayuda: 'De 5 a 500 caracteres. Queda en la bitácora de cambios.',
        confirmar: hacer,
      });
    else {
      const verbo = activo ? 'Reactivar' : 'Inactivar';
      if (p?.impide)
        modal.error({
          title: `No se puede ${verbo.toLowerCase()}`,
          content: p.impide,
          okText: 'Cerrar',
        });
      else
        modal.confirm({
          title: p?.titulo,
          content: p?.detalle,
          okText: verbo,
          cancelText: 'Cancelar',
          onOk: () => hacer(),
        });
    }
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
