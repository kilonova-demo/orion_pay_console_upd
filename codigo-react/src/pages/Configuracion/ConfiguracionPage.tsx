import { Card, Tabs } from 'antd';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import {
  CFG_GRUPOS,
  CFG_PANTALLAS,
  CFG_TIPOS,
  type Pantalla,
  type TipoPantalla,
} from '@/domain/configuracion';
import { llano } from '@/domain/formato';
import { useLimitesInicio } from '@/hooks/usePagos';
import { almacen, usePreferencias } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { BotonFavorito } from './BotonFavorito';
import { BuscadorConfiguracion } from './BuscadorConfiguracion';
import { EtiquetaPendiente } from './Pendiente';
import './ConfiguracionPage.css';

/** Un acceso a una pantalla, con su estrella. En los atajos solo va el nombre. */
function Acceso({ c, corto = false }: { c: Pantalla; corto?: boolean }) {
  return (
    <li>
      <Link to={`/configuracion/${c.id}`}>
        <strong>{c.titulo}</strong>
        {!corto && (
          <>
            {c.pend && <EtiquetaPendiente />}
            <small>{c.detalle}</small>
          </>
        )}
      </Link>
      <BotonFavorito catalogo={c} />
    </li>
  );
}

/** Grupos de un tipo de configuración, con las pantallas que coinciden con la búsqueda. */
const gruposDe = (tipo: TipoPantalla, q = '') =>
  CFG_GRUPOS.filter(([t]) => t === tipo)
    .map(([, grupo]) => ({
      grupo,
      pantallas: CFG_PANTALLAS.filter(
        (p) =>
          p.tipo === tipo &&
          p.grupo === grupo &&
          llano(q)
            .split(/\s+/)
            .every((x) => llano(`${p.titulo} ${p.detalle} ${grupo}`).includes(x)),
      ),
    }))
    .filter((g) => g.pantallas.length);

const Paneles = ({ grupos }: { grupos: ReturnType<typeof gruposDe> }) =>
  grupos.map((g) => (
    <Card key={g.grupo} title={<h2>{g.grupo}</h2>}>
      <ul className="configuracion__lista">
        {g.pantallas.map((c) => (
          <Acceso key={c.id} c={c} />
        ))}
      </ul>
    </Card>
  ));

/**
 * Entrada única de Configuración. Arriba, favoritos y recientes; debajo, los tres tipos:
 * General, Flujos y automatizaciones, y Terceros. Al buscar se ven los tres a la vez.
 */
export function ConfiguracionPage() {
  const { puede, inicio } = useUsuario();
  const { favoritos, recientes } = usePreferencias();
  const limites = useLimitesInicio();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState<TipoPantalla>(
    () => CFG_TIPOS.find((t) => t.id === almacen.leer('orion-tipo-configuracion'))?.id ?? 'general',
  );

  if (!puede('configurar')) return <Navigate to={inicio} replace />;

  const buscado = q.trim();
  const marcados = CFG_PANTALLAS.filter((c) => favoritos.includes(c.id));
  const ultimos = recientes
    .slice(0, limites.recientes)
    .map((id) => CFG_PANTALLAS.find((c) => c.id === id))
    .filter((c): c is Pantalla => Boolean(c));
  const hallados = CFG_TIPOS.map((t) => ({ ...t, grupos: gruposDe(t.id, buscado) })).filter(
    (t) => t.grupos.length,
  );

  return (
    <Pagina
      variante="corta"
      titulo="Configuración"
      subtitulo="Busque lo que necesita o elija un tipo. Con la estrella queda en el menú lateral"
      extra={<BuscadorConfiguracion alEscribir={setQ} />}
    >
      <div className="configuracion">
        {buscado ? (
          <>
            {hallados.map((t) => (
              <div key={t.id} className="configuracion__hallados">
                <h2 className="configuracion__tipo">{t.nombre}</h2>
                <Paneles grupos={t.grupos} />
              </div>
            ))}
            {!hallados.length && (
              <Card className="configuracion__ancho">
                <EstadoVacio
                  titulo="Ninguna configuración con ese nombre"
                  detalle="Revise las sugerencias del buscador: también incluyen parámetros y registros."
                />
              </Card>
            )}
          </>
        ) : (
          <>
            <Card className="configuracion__ancho">
              <div className="configuracion__atajos">
                <div>
                  <h2>
                    Favoritos <small>{`${marcados.length} de ${limites.favoritos}`}</small>
                  </h2>
                  {marcados.length ? (
                    <ul className="configuracion__accesos">
                      {marcados.map((c) => (
                        <Acceso key={c.id} c={c} corto />
                      ))}
                    </ul>
                  ) : (
                    <p className="texto-suave">
                      Marque una configuración con la estrella para tenerla aquí.
                    </p>
                  )}
                </div>
                {ultimos.length > 0 && (
                  <div className="configuracion__recientes">
                    <h2>
                      Recientes <small>{`Últimas ${limites.recientes} que abrió`}</small>
                    </h2>
                    <ul className="configuracion__accesos">
                      {ultimos.map((c) => (
                        <Acceso key={c.id} c={c} corto />
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Card>
            <Card className="configuracion__ancho configuracion__tipos">
              <Tabs
                size="large"
                activeKey={tipo}
                onChange={(k) => {
                  setTipo(k as TipoPantalla);
                  almacen.guardar('orion-tipo-configuracion', k);
                }}
                items={CFG_TIPOS.map((t) => ({
                  key: t.id,
                  label: (
                    <>
                      {t.nombre}{' '}
                      <small>{CFG_PANTALLAS.filter((p) => p.tipo === t.id).length}</small>
                    </>
                  ),
                  children: <p className="texto-suave">{t.detalle}</p>,
                }))}
              />
            </Card>
            <Paneles grupos={gruposDe(tipo)} />
          </>
        )}
      </div>
    </Pagina>
  );
}
