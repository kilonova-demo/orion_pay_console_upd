import { FlagOutlined } from '@ant-design/icons';
import { Select } from 'antd';
import { CFG_URGENCIAS } from '@/domain/configuracion';
import { modNombreUrgencia } from '@/domain/modulos';
import { useCambiarUrgencia } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Urgencia } from '@/types/pagos';
import './Urgencia.css';

export const OPCIONES_URGENCIA = CFG_URGENCIAS.map(([value, label]) => ({ value, label }));

/** Urgencia a criterio de la persona. No usa rojo ni ámbar: esos colores son del plazo. */
export const ChipUrgencia = ({ urgencia }: { urgencia: Urgencia }) => (
  <span className={`urgencia urgencia--${urgencia}`}>
    <FlagOutlined /> {modNombreUrgencia(urgencia)}
  </span>
);

/** Lista para cambiarla desde el detalle; quien no puede, solo la ve. */
export function CampoUrgencia({
  id,
  urgencia,
  puede,
}: {
  id: string;
  urgencia: Urgencia;
  puede: boolean;
}) {
  const { id: usuario } = useUsuario();
  const cambiar = useCambiarUrgencia();
  if (!puede) return <ChipUrgencia urgencia={urgencia} />;
  return (
    <label className="urgencia-campo">
      <FlagOutlined /> Urgencia
      <Select<Urgencia>
        value={urgencia}
        loading={cambiar.isPending}
        popupMatchSelectWidth={false}
        options={OPCIONES_URGENCIA}
        onChange={(v) => cambiar.mutate({ id, urgencia: v, usuario })}
      />
    </label>
  );
}
