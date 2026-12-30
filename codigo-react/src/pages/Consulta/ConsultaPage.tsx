import { ArrowLeftOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Input, Skeleton, Table, type TableColumnsType } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { Pagina } from '@/components/Pagina/Pagina';
import { dinero, llano, plural } from '@/domain/formato';
import { modColumnas, modConsulta, type Columna } from '@/domain/modulos';
import { useConsulta } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { SaldosContables } from './SaldosContables';
import './ConsultaPage.css';

type Fila = (string | number)[];
const comparar = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'es');

/** Una consulta: tabla con búsqueda y flechas de orden. Solo se mira, no se cambia nada. */
export function ConsultaPage() {
  const { id = '' } = useParams();
  const consulta = modConsulta(id);
  if (!consulta) return <Navigate to="/consultas" replace />;
  return (
    <Pagina key={id} variante="corta" titulo={consulta.nombre} subtitulo={consulta.detalle}>
      <Card>
        <Link className="consulta__volver" to="/consultas">
          <ArrowLeftOutlined /> <span>Consultas</span>
        </Link>
        {id === 'saldos-contables' ? <SaldosContables /> : <TablaConsulta id={id} />}
      </Card>
    </Pagina>
  );
}

function TablaConsulta({ id }: { id: string }) {
  const { data } = useConsulta(id);
  const { verOperacion, fijarRecorrido } = usePaneles();
  const [q, setQ] = useState('');
  const [ordenadas, setOrdenadas] = useState<readonly Fila[]>();
  const columnas = modColumnas(id);
  const folio = columnas.findIndex(([, tipo]) => tipo === 'folio');

  const filas = useMemo(() => {
    const buscado = llano(q.trim());
    return (data ?? []).filter(
      (f) => !buscado || f.some((x) => llano(String(x)).includes(buscado)),
    );
  }, [data, q]);
  // Anterior y Siguiente del detalle siguen el orden en pantalla
  useEffect(() => {
    const vigentes = ordenadas?.every((f) => filas.includes(f as Fila)) ? ordenadas : filas;
    fijarRecorrido(folio < 0 ? [] : vigentes.map((f) => String(f[folio])));
  }, [ordenadas, filas, folio, fijarRecorrido]);

  if (!data) return <Skeleton active />;
  const celda = (x: string | number, tipo: Columna[1]) => {
    if (tipo === 'folio')
      return (
        <Button type="link" onClick={() => verOperacion(String(x))}>
          {x}
        </Button>
      );
    return tipo === 'valor' ? <span className="consulta__valor">{dinero(Number(x))}</span> : x;
  };
  const cols: TableColumnsType<Fila> = columnas.map(([titulo, tipo], i) => ({
    title: titulo,
    key: i,
    align: tipo === 'valor' || tipo === 'numero' ? 'right' : undefined,
    sorter: (a, b) => comparar(a[i], b[i]),
    showSorterTooltip: { title: `Ordenar por ${titulo.toLowerCase()}` },
    render: (_, f) => celda(f[i], tipo),
  }));
  return (
    <>
      <Input
        allowClear
        className="consulta__buscar"
        prefix={<SearchOutlined />}
        aria-label="Buscar"
        placeholder="Cualquier dato de la tabla"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {filas.length ? (
        <>
          <p className="texto-suave" role="status">
            {plural(filas.length, 'registro', 'registros')}
          </p>
          <Table<Fila>
            rowKey={(f) => f.join('|')}
            columns={cols}
            dataSource={filas}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
            onChange={(_p, _f, _s, extra) => setOrdenadas(extra.currentDataSource)}
          />
        </>
      ) : (
        <EstadoVacio titulo="Sin resultados" detalle="Busque con otro dato." />
      )}
    </>
  );
}
