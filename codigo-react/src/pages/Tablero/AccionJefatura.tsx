import { Button } from 'antd';
import { AccionOperacion } from '@/components/AccionOperacion/AccionOperacion';
import { esTareaDe, estaAbierta } from '@/domain/reglas';
import { useRecordar } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { OperacionVista } from '@/types/pagos';

/** Si es tarea suya, la acción homologada; si no, lo útil para jefatura: recordar, reasignar o ver. */
export function AccionJefatura({ operacion: o }: { operacion: OperacionVista }) {
  const { id: usuario } = useUsuario();
  const { verOperacion, abrirReasignar } = usePaneles();
  const recordar = useRecordar();
  const { asig } = o;

  if (esTareaDe(o, usuario)) return <AccionOperacion operacion={o} />;
  if (o.etapa === 'autorizacion') {
    return (
      <Button
        size="small"
        loading={recordar.isPending}
        aria-label={`Enviar recordatorio de ${o.id}`}
        onClick={() => recordar.mutate({ id: o.id, usuario })}
      >
        Recordar
      </Button>
    );
  }
  if (asig && estaAbierta(o)) {
    return (
      <Button
        size="small"
        aria-label={`Reasignar ${o.id}`}
        onClick={() => abrirReasignar(asig, [o.id])}
      >
        Reasignar
      </Button>
    );
  }
  return (
    <Button size="small" aria-label={`Ver ${o.id}`} onClick={() => verOperacion(o.id)}>
      Ver
    </Button>
  );
}
