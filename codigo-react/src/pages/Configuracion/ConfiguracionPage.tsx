import { SearchOutlined } from '@ant-design/icons';
import { Card, Input } from 'antd';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import {
  CATALOGOS,
  EN_DEFINICION,
  GRUPOS_CONFIGURACION,
  type Catalogo,
} from '@/domain/configuracion';
import { llano } from '@/domain/formato';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { BotonFavorito } from './BotonFavorito';
import { useLimitesInicio } from './useLimitesInicio';
import './ConfiguracionPage.css';

/** Un acceso a un catálogo, con su estrella. */
function Acceso({ c }: { c: Catalogo }) {
  return (
    <li>
      <Link to={c.id}>
        <strong>
          {c.nombre}
          {EN_DEFINICION.includes(c.id) && <span className="en-definicion">En definición</span>}
        </strong>
        <small>{c.detalle}</small>
      </Link>
      <BotonFavorito catalogo={c} />
    </li>
  );
}

/**
 * Todos los catálogos en una sola vista: primero los favoritos, luego los recientes y
 * después los grupos por tema. Los máximos salen de «Configuración de inicio».
 */
export function ConfiguracionPage() {
  const { puede, inicio } = useUsuario();
  const { favoritos, recientes } = usePreferencias();
  const limites = useLimitesInicio();
  const [q, setQ] = useState('');

  if (!puede('configurar')) return <Navigate to={inicio} replace />;

  const buscado = llano(q.trim());
  const coincide = (c: Catalogo) => llano(`${c.nombre} ${c.detalle}`).includes(buscado);
  const marcados = CATALOGOS.filter((c) => favoritos.includes(c.id));
  const ultimos = recientes
    .slice(0, limites.recientes)
    .map((id) => CATALOGOS.find((c) => c.id === id))
    .filter((c): c is Catalogo => Boolean(c));
  const grupos = GRUPOS_CONFIGURACION.map((g) => ({
    ...g,
    catalogos: g.catalogos.filter(coincide),
  })).filter((g) => g.catalogos.length);

  return (
    <Pagina
      variante="corta"
      titulo="Configuración"
      subtitulo="Marque con la estrella lo que más usa: quedará en el menú lateral"
      extra={
        <Input
          allowClear
          size="large"
          className="configuracion__buscar"
          prefix={<SearchOutlined />}
          aria-label="Buscar una configuración"
          placeholder="Buscar una configuración"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      }
    >
      <div className="configuracion">
        {!buscado && marcados.length > 0 && (
          <Card
            className="configuracion__favoritos"
            title={
              <h2>
                Favoritos{' '}
                <small>
                  {marcados.length} de {limites.favoritos}
                </small>
              </h2>
            }
          >
            <ul className="configuracion__accesos">
              {marcados.map((c) => (
                <Acceso key={c.id} c={c} />
              ))}
            </ul>
          </Card>
        )}
        {!buscado && ultimos.length > 0 && (
          <Card
            className="configuracion__favoritos configuracion__recientes"
            title={
              <h2>
                Recientes <small>Últimas {limites.recientes} que abrió</small>
              </h2>
            }
          >
            <ul className="configuracion__accesos">
              {ultimos.map((c) => (
                <Acceso key={c.id} c={c} />
              ))}
            </ul>
          </Card>
        )}
        {grupos.map((g) => (
          <Card key={g.nombre} title={<h2>{g.nombre}</h2>}>
            <ul className="configuracion__lista">
              {g.catalogos.map((c) => (
                <Acceso key={c.id} c={c} />
              ))}
            </ul>
          </Card>
        ))}
        {!grupos.length && (
          <Card className="configuracion__favoritos">
            <EstadoVacio
              titulo="Sin resultados"
              detalle="Pruebe con otra palabra, por ejemplo moneda o festivo."
            />
          </Card>
        )}
      </div>
    </Pagina>
  );
}
