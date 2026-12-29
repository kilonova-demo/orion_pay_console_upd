import { Avatar } from 'antd';
import { hora } from '@/domain/formato';
import { useAbiertaPor, useCatalogos } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import './Presencia.css';

/** En las listas: quién más la tiene abierta en este momento. */
export function ChipPresencia({ id }: { id: string }) {
  const { usuarios } = useCatalogos();
  const quien = useAbiertaPor(id, useUsuario().id);
  if (!quien) return null;
  const { iniciales, nombre } = usuarios[quien.u];
  return (
    <span className="presencia-chip">
      <Avatar size={22} aria-hidden="true">
        {iniciales}
      </Avatar>
      {`${nombre} la tiene abierta`}
    </span>
  );
}

/** En el detalle: avisa antes de cambiar algo que otra persona puede estar editando. */
export function BloquePresencia({ id }: { id: string }) {
  const { usuarios } = useCatalogos();
  const quien = useAbiertaPor(id, useUsuario().id);
  if (!quien) return null;
  const { iniciales, nombre } = usuarios[quien.u];
  return (
    <p className="presencia" role="status">
      <Avatar aria-hidden="true">{iniciales}</Avatar>
      <span>
        <strong>{`${nombre} la tiene abierta desde la ${hora(quien.h)}`}</strong>
        Puede consultarla. Antes de cambiarla, confirme que no la estén editando.
      </span>
    </p>
  );
}
