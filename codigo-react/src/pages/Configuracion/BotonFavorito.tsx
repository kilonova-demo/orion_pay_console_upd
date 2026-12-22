import { StarFilled, StarOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import type { Catalogo } from '@/domain/configuracion';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import './BotonFavorito.css';

/** Marca o quita un catálogo de los accesos directos del menú. */
export function BotonFavorito({ catalogo: c }: { catalogo: Catalogo }) {
  const { favoritos, alternarFavorito } = usePreferencias();
  const marcado = favoritos.includes(c.id);
  return (
    <Button
      type="text"
      shape="circle"
      className={`boton-favorito ${marcado ? 'boton-favorito--marcado' : ''}`}
      icon={marcado ? <StarFilled /> : <StarOutlined />}
      aria-pressed={marcado}
      aria-label={`${c.nombre}: favorito`}
      title={marcado ? 'Quitar de favoritos' : 'Agregar a favoritos'}
      onClick={() => alternarFavorito(c.id)}
    />
  );
}
