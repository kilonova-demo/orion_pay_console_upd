import { ArrowLeftOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { Alert, Card, Skeleton, Tabs } from 'antd';
import { useEffect } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Pagina } from '@/components/Pagina/Pagina';
import { CFG_PANTALLAS, CFG_TABLAS, CFG_TIPOS, type Pantalla } from '@/domain/configuracion';
import { useConfiguracion, useLimitesInicio } from '@/hooks/usePagos';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { BotonFavorito } from './BotonFavorito';
import { BuscadorConfiguracion } from './BuscadorConfiguracion';
import { DetalleRegistro } from './DetalleRegistro';
import { Festivos } from './Festivos';
import { FormularioTiempos } from './FormularioTiempos';
import { FormularioTipologias } from './FormularioTipologias';
import { Parametros } from './Parametros';
import { AvisoPendiente } from './Pendiente';
import { TablaRegistros } from './TablaRegistros';
import { VincularTercero } from './VincularTercero';
import './CatalogoPage.css';

/** Contenido de una pestaña: un formulario propio o la tabla de registros. */
function Contenido({ pantalla, tabla }: { pantalla: Pantalla; tabla: string }) {
  const cfg = useConfiguracion();
  const [params] = useSearchParams();
  const { key } = useLocation();
  if (!cfg) return <Skeleton active />;
  if (pantalla.id === 'tiempos') return <FormularioTiempos />;
  if (pantalla.id === 'tipologias') return <FormularioTipologias />;
  if (pantalla.id === 'vincular') return <VincularTercero />;
  if (tabla === 'parametros') {
    const id = params.get('parametro');
    return <Parametros key={id && key} buscado={id ? cfg.parametro(id)?.nombre : ''} />;
  }
  const ver = Number(params.get('ver')) || undefined;
  if (tabla === 'festivos') return <Festivos key={ver && key} abierto={ver} />;
  return <TablaRegistros key={`${tabla}:${ver ? key : ''}`} tabla={tabla} abierto={ver} />;
}

/** Una pantalla de configuración o, con /:n, el detalle de uno de sus registros. */
export function CatalogoPage() {
  const { id, n } = useParams();
  const cfg = useConfiguracion();
  const [params, setParams] = useSearchParams();
  const { puede, inicio } = useUsuario();
  const pantalla = CFG_PANTALLAS.find((c) => c.id === id);
  const { anotarReciente } = usePreferencias();
  const maxRecientes = useLimitesInicio().recientes;
  // Cada pantalla abierta pasa al primer lugar de «Recientes»
  useEffect(() => {
    if (pantalla) anotarReciente(pantalla.id, maxRecientes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pantalla?.id, maxRecientes]);

  if (!puede('configurar')) return <Navigate to={inicio} replace />;
  if (!pantalla) return <Navigate to="/configuracion" replace />;

  const tabla = params.get('tabla') ?? pantalla.tablas[0];
  const registro =
    n && CFG_TABLAS[pantalla.id]?.hijos ? cfg?.registro(pantalla.id, Number(n)) : undefined;
  if (n && cfg && !registro) return <Navigate to={`/configuracion/${pantalla.id}`} replace />;

  return (
    <Pagina
      variante="corta"
      titulo={pantalla.titulo}
      subtitulo={pantalla.detalle}
      extra={<BuscadorConfiguracion />}
    >
      <Card
        title={
          <span className="catalogo__migas">
            <Link to={n ? `/configuracion/${pantalla.id}` : '/configuracion'}>
              <ArrowLeftOutlined /> {n ? pantalla.titulo : 'Configuración'}
            </Link>
            <small>
              {CFG_TIPOS.find((t) => t.id === pantalla.tipo)?.nombre} · {pantalla.grupo}
            </small>
          </span>
        }
        extra={<BotonFavorito catalogo={pantalla} />}
      >
        {registro ? (
          <DetalleRegistro key={registro.n} tabla={pantalla.id} registro={registro} />
        ) : (
          <>
            <AvisoPendiente texto={pantalla.pend} />
            {pantalla.aviso && (
              <Alert
                className="catalogo__aviso"
                type="info"
                showIcon
                icon={<InfoCircleOutlined />}
                message={pantalla.aviso}
              />
            )}
            {pantalla.tablas.length > 1 && (
              <Tabs
                activeKey={tabla}
                onChange={(k) => setParams({ tabla: k }, { replace: true })}
                items={pantalla.tablas.map((t) => ({
                  key: t,
                  label: t === 'parametros' ? 'Parámetros' : CFG_TABLAS[t].nombre,
                }))}
              />
            )}
            <Contenido pantalla={pantalla} tabla={tabla} />
          </>
        )}
      </Card>
    </Pagina>
  );
}
