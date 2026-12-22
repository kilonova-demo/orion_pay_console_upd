import { StarFilled, StarOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import type { Catalogo } from '@/domain/configuracion';
import { useAvisos } from '@/hooks/useAvisos';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useLimitesInicio } from './useLimitesInicio';
import './BotonFavorito.css';

/** Marca o quita un catálogo de los accesos directos, sin pasar del máximo configurado. */
export function BotonFavorito({ catalogo: c }: { catalogo: Catalogo }) {
  const { favoritos, alternarFavorito } = usePreferencias();
  const maximo = useLimitesInicio().favoritos;
  const avisar = useAvisos();
  const marcado = favoritos.includes(c.id);
  const alternar = () => {
    if (!marcado && favoritos.length >= maximo) {
      avisar({
        tipo: 'advertencia',
        titulo: 'Llegó al máximo de favoritos',
        msg: `Puede marcar hasta ${maximo}. Quite uno o cambie el límite en Configuración de inicio.`,
      });
      return;
    }
    alternarFavorito(c.id);
  };
  return (
    <Button
      type="text"
      shape="circle"
      className={`boton-favorito ${marcado ? 'boton-favorito--marcado' : ''}`}
      icon={marcado ? <StarFilled /> : <StarOutlined />}
      aria-pressed={marcado}
      aria-label={`${c.nombre}: favorito`}
      title={marcado ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      onClick={alternar}
    />
  );
}
