import { ArrowLeftOutlined } from '@ant-design/icons';
import { Card } from 'antd';
import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Pagina } from '@/components/Pagina/Pagina';
import { CATALOGOS, EN_DEFINICION } from '@/domain/configuracion';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { BotonFavorito } from './BotonFavorito';
import { FormularioTiempos } from './FormularioTiempos';
import { FormularioTipologias } from './FormularioTipologias';
import { TablaRegistros } from './TablaRegistros';
import { useLimitesInicio } from './useLimitesInicio';
import './CatalogoPage.css';

/**
 * Un catálogo. Tiempos y Tipos de operación son formularios; los demás son tablas con
 * Ver, Editar y Eliminar (Iniciativas parte 2). Los cambios duran mientras la página esté abierta.
 */
export function CatalogoPage() {
  const { id } = useParams();
  const { puede, inicio } = useUsuario();
  const catalogo = CATALOGOS.find((c) => c.id === id);
  const { anotarReciente } = usePreferencias();
  const maxRecientes = useLimitesInicio().recientes;
  // Cada catálogo abierto pasa al primer lugar de «Recientes»
  useEffect(() => {
    if (catalogo) anotarReciente(catalogo.id, maxRecientes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogo?.id, maxRecientes]);

  if (!puede('configurar')) return <Navigate to={inicio} replace />;
  if (!catalogo) return <Navigate to="/configuracion" replace />;
  const enDefinicion = EN_DEFINICION.includes(catalogo.id);
  let cuerpo = (
    <TablaRegistros
      key={catalogo.id}
      catalogo={catalogo}
      nota={
        enDefinicion
          ? 'Propuesta para validar con negocio. Depende del modelo de flujo que se está definiendo.'
          : 'Datos de ejemplo. Los cambios duran mientras la página esté abierta.'
      }
    />
  );
  if (catalogo.id === 'tiempos') cuerpo = <FormularioTiempos />;
  if (catalogo.id === 'tipologias') cuerpo = <FormularioTipologias />;
  return (
    <Pagina variante="corta" titulo={catalogo.nombre} subtitulo={catalogo.detalle}>
      <Card
        title={
          <Link to="/configuracion">
            <ArrowLeftOutlined /> Configuración
          </Link>
        }
        extra={<BotonFavorito catalogo={catalogo} />}
      >
        {cuerpo}
      </Card>
    </Pagina>
  );
}
