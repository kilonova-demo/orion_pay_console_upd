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
import './ConfiguracionPage.css';

/** Todos los catálogos en una sola vista: búsqueda, favoritos y grupos por tema. */
export function ConfiguracionPage() {
  const { puede, inicio } = useUsuario();
  const { favoritos } = usePreferencias();
  const [q, setQ] = useState('');

  if (!puede('configurar')) return <Navigate to={inicio} replace />;

  const buscado = llano(q.trim());
  const coincide = (c: Catalogo) => llano(`${c.nombre} ${c.detalle}`).includes(buscado);
  const marcados = CATALOGOS.filter((c) => favoritos.includes(c.id));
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
          <Card className="configuracion__favoritos" title={<h2>Favoritos</h2>}>
            <ul className="configuracion__accesos">
              {marcados.map((c) => (
                <li key={c.id}>
                  <Link to={c.id}>
                    <strong>
                      {c.nombre}
                      {EN_DEFINICION.includes(c.id) && (
                        <span className="en-definicion">En definición</span>
                      )}
                    </strong>
                    <small>{c.detalle}</small>
                  </Link>
                  <BotonFavorito catalogo={c} />
                </li>
              ))}
            </ul>
          </Card>
        )}
        {grupos.map((g) => (
          <Card key={g.nombre} title={<h2>{g.nombre}</h2>}>
            <ul className="configuracion__lista">
              {g.catalogos.map((c) => (
                <li key={c.id}>
                  <Link to={c.id}>
                    <strong>
                      {c.nombre}
                      {EN_DEFINICION.includes(c.id) && (
                        <span className="en-definicion">En definición</span>
                      )}
                    </strong>
                    <small>{c.detalle}</small>
                  </Link>
                  <BotonFavorito catalogo={c} />
                </li>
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
