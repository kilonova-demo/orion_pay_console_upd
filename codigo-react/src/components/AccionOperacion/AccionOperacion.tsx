import { DollarOutlined, EditOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { OperacionVista } from '@/types/pagos';

/**
 * Acción homologada para quien tiene la operación en su bandeja (sesión del 21 de diciembre):
 * quien registra o complementa edita, quien autoriza revisa y solo tesorería paga.
 */
export function AccionOperacion({ operacion: o }: { operacion: OperacionVista }) {
  const usuario = useUsuario();
  const { verOperacion } = usePaneles();
  const navegar = useNavigate();
  if (o.etapa === 'autorizacion')
    return (
      <Button
        type="primary"
        size="small"
        icon={<SafetyCertificateOutlined />}
        aria-label={`Revisar y autorizar ${o.id}`}
        onClick={() => verOperacion(o.id)}
      >
        Revisar
      </Button>
    );
  if (o.etapa === 'pagar')
    return usuario.puede('pagar') ? (
      <Button
        type="primary"
        size="small"
        icon={<DollarOutlined />}
        aria-label={`Confirmar el pago de ${o.id}`}
        onClick={() => navegar(`/operaciones/${o.id}`)}
      >
        Pagar
      </Button>
    ) : (
      <Button size="small" aria-label={`Ver ${o.id}`} onClick={() => verOperacion(o.id)}>
        Ver
      </Button>
    );
  return (
    <Button
      type="primary"
      size="small"
      icon={<EditOutlined />}
      aria-label={`Editar ${o.id}`}
      onClick={() => navegar(`/operaciones/${o.id}`)}
    >
      Editar
    </Button>
  );
}
