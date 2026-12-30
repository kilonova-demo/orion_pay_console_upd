import { ArrowLeftOutlined, EyeOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Input, Select, Skeleton } from 'antd';
import { useDeferredValue, useState } from 'react';
import { Link } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import { hora, plural } from '@/domain/formato';
import { useCatalogos, useHistorico } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import './HistoricoPage.css';

/** Auditoría del día: cada movimiento, con su autor y su hora. */
export function HistoricoPage() {
  const { usuarios, nombreDe } = useCatalogos();
  const { verOperacion } = usePaneles();
  const [q, setQ] = useState('');
  const [persona, setPersona] = useState('');
  const { data } = useHistorico(useDeferredValue(q), persona);

  return (
    <Pagina
      titulo="Histórico"
      subtitulo="Quién hizo qué, y a qué hora. Aquí solo se consulta"
      variante="corta"
    >
      <Card>
        <Link className="historico__volver" to="/consultas">
          <ArrowLeftOutlined /> Consultas
        </Link>
        <div className="historico__filtros" role="search" aria-label="Filtrar el histórico">
          <label>
            Buscar
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder="Operación, catálogo o acción"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label>
            Persona
            <Select
              value={persona}
              onChange={setPersona}
              options={[
                { value: '', label: 'Todas' },
                ...['sistema', ...Object.keys(usuarios)].map((value) => ({
                  value,
                  label: nombreDe(value),
                })),
              ]}
            />
          </label>
        </div>
        {!data && <Skeleton active />}
        {data && (
          <p className="historico__conteo" role="status">
            {plural(data.total, 'movimiento', 'movimientos')}
            {data.total > data.movimientos.length &&
              `. Se muestran los ${data.movimientos.length} más recientes`}
          </p>
        )}
        {data && !data.total && (
          <EstadoVacio titulo="Sin movimientos" detalle="Pruebe con otra persona u otro texto." />
        )}
        <ul>
          {data?.movimientos.map((m, i) => (
            <li key={`${m.op}-${m.h}-${i}`} className="historico__movimiento">
              <time>{hora(m.h)}</time>
              <div>
                <strong>{m.a}</strong>
                <small>
                  {nombreDe(m.u)}
                  {m.d && (
                    <>
                      {' · '}
                      <span>{m.d}</span>
                    </>
                  )}
                </small>
              </div>
              {m.catalogo ? (
                <span>{m.op}</span>
              ) : (
                <Button type="link" onClick={() => verOperacion(m.op)}>
                  {m.op}
                </Button>
              )}
              <span>{m.proveedorNombre}</span>
              {!m.catalogo && (
                <Button
                  size="small"
                  icon={<EyeOutlined />}
                  aria-label={`Ver ${m.op}`}
                  onClick={() => verOperacion(m.op)}
                >
                  Ver
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </Pagina>
  );
}
