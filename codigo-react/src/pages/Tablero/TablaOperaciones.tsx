import { CloseOutlined, SearchOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Grid,
  Input,
  Pagination,
  Progress,
  Select,
  Table,
  type TableColumnsType,
} from 'antd';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { columnaOrdenable, ordenDesde } from '@/components/OrdenTabla/ordenTabla';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { dinero } from '@/domain/formato';
import { ALTO_VALOR, ETAPAS, NIVELES } from '@/domain/parametros';
import { ORDEN_ATAJOS, ORDEN_INICIAL } from '@/domain/reglas';
import { tipoDe, tipologias } from '@/domain/tipologias';
import { useCatalogos, useListaOperaciones } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import type { Etapa, Filtros, OperacionVista, Orden, OrdenColumna } from '@/types/pagos';
import { AccionJefatura } from './AccionJefatura';
import './TablaOperaciones.css';

export const FILTROS_VACIOS: Filtros = {
  q: '',
  etapa: '',
  dia: '',
  nivel: '',
  asig: '',
  negocio: '',
  tipo: '',
  clase: '',
};
const TAMANOS = [10, 25, 50];

interface Props {
  filtros: Filtros;
  alFiltrar: (f: Filtros) => void;
}

/** Todas las operaciones, con filtros, orden y páginas. El servidor filtra y pagina. */
export function TablaOperaciones({ filtros, alFiltrar }: Props) {
  const { negocios, usuarios, nombreDe } = useCatalogos();
  const { verOperacion, fijarRecorrido } = usePaneles();
  const { reciente } = useTiempoReal();
  const esAncha = Grid.useBreakpoint().lg;
  const titulo = useRef<HTMLHeadingElement>(null);
  // Las flechas de los encabezados y el selector «Ordenar por» manejan el mismo orden
  const [orden, setOrden] = useState<OrdenColumna>(ORDEN_INICIAL);
  const atajo = (Object.keys(ORDEN_ATAJOS) as Orden[]).find(
    (k) => ORDEN_ATAJOS[k].col === orden.col && ORDEN_ATAJOS[k].dir === orden.dir,
  );
  const [porPagina, setPorPagina] = useState(10);
  // La página pertenece a un filtro: si este cambia, se vuelve a la primera
  const clave = JSON.stringify([filtros, orden]);
  const [pagina, setPagina] = useState({ clave, n: 1 });
  if (pagina.clave !== clave) setPagina({ clave, n: 1 });
  const actual = pagina.clave === clave ? pagina.n : 1;

  const q = useDeferredValue(filtros.q);
  const { data, isPending } = useListaOperaciones({
    filtros: { ...filtros, q },
    orden,
    pagina: actual,
    porPagina,
  });
  const { filas = [], total = 0, universo = 0, ids } = data ?? {};
  // Anterior y Siguiente del detalle recorren todas las que coinciden, en este orden
  useEffect(() => {
    if (ids) fijarRecorrido(ids);
  }, [ids, fijarRecorrido]);
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const maximo = Math.max(1, ...filas.map((o) => o.valor));

  const cambiar = (f: Partial<Filtros>) => alFiltrar({ ...filtros, ...f });
  const irA = (n: number, tamano: number) => {
    setPorPagina(tamano);
    setPagina({ clave, n: tamano === porPagina ? n : 1 });
    titulo.current?.scrollIntoView({ block: 'start' });
    titulo.current?.focus({ preventScroll: true });
  };

  const columnas: TableColumnsType<OperacionVista> = [
    {
      title: 'Plazo',
      ...columnaOrdenable('plazo', orden, 'Plazo'),
      width: 190,
      render: (_, o) => <IndicadorPlazo operacion={o} barra />,
    },
    {
      title: 'Operación',
      ...columnaOrdenable('operacion', orden, 'Operación'),
      render: (_, o) => (
        <>
          <Button type="link" onClick={() => verOperacion(o.id)}>
            {o.id}
          </Button>
          <small>{o.lineas[0].desc}</small>
          <small className="tipo-operacion">{tipoDe(o).nombre}</small>
        </>
      ),
    },
    {
      title: 'Proveedor',
      ...columnaOrdenable('proveedor', orden, 'Proveedor'),
      render: (_, o) => (
        <>
          {o.proveedorNombre}
          <small>{o.negocioNombre}</small>
        </>
      ),
    },
    {
      title: 'Etapa',
      ...columnaOrdenable('etapa', orden, 'Etapa'),
      render: (_, o) => <EtiquetaEtapa etapa={o.etapa} />,
    },
    {
      title: 'Responsable',
      dataIndex: 'responsable',
      ...columnaOrdenable('responsable', orden, 'Responsable'),
    },
    {
      title: 'Valor neto',
      ...columnaOrdenable('valor', orden, 'Valor neto'),
      align: 'right',
      render: (_, o) => (
        <>
          <span className="tabla-operaciones__valor">{dinero(o.valor)}</span>
          <Progress
            status="normal"
            aria-hidden
            className="tabla-operaciones__peso"
            percent={(o.valor / maximo) * 100}
            showInfo={false}
            size={['100%', 3]}
            trailColor="transparent"
          />
          {o.valor >= ALTO_VALOR && <small>Alto valor</small>}
        </>
      ),
    },
    { title: 'Acciones', key: 'acciones', render: (_, o) => <AccionJefatura operacion={o} /> },
  ];
  const claseFila = (o: OperacionVista) =>
    `tabla-operaciones__fila tabla-operaciones__fila--${o.plazo.cerrada ? 'cerrada' : NIVELES[o.plazo.nivel].clave} ${o.id === reciente ? 'tabla-operaciones__fila--reciente' : ''}`;

  const filtro = <K extends keyof Filtros>(
    campo: K,
    etiqueta: string,
    opciones: [Filtros[K] & string, string][],
  ) => (
    <label className="tabla-operaciones__filtro">
      {etiqueta}
      <Select<string>
        value={filtros[campo]}
        onChange={(v) => cambiar({ [campo]: v })}
        popupMatchSelectWidth={false}
        options={[
          { value: '', label: 'Todas' },
          ...opciones.map(([value, label]) => ({ value, label })),
        ]}
      />
    </label>
  );

  return (
    <Card
      className="tabla-operaciones"
      title={
        <h2 ref={titulo} tabIndex={-1}>
          Todas las operaciones
        </h2>
      }
      extra={
        <span role="status">
          {total === universo ? `${universo} operaciones` : `${total} de ${universo} operaciones`}
        </span>
      }
    >
      <div className="tabla-operaciones__filtros" role="search" aria-label="Filtrar operaciones">
        <label className="tabla-operaciones__filtro tabla-operaciones__filtro--buscar">
          Buscar
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Número, proveedor o NIT"
            value={filtros.q}
            onChange={(e) => cambiar({ q: e.target.value })}
          />
        </label>
        {filtro(
          'etapa',
          'Etapa',
          (Object.keys(ETAPAS) as Etapa[]).map((e) => [e, ETAPAS[e].singular]),
        )}
        {filtro('dia', 'Fecha', [
          ['hoy', 'Hoy'],
          ['antes', 'Días anteriores'],
        ])}
        {filtro('nivel', 'Alerta', [
          ['2+', 'Advertencia o crítica'],
          ['3', 'Crítica'],
          ['2', 'Advertencia'],
          ['1', 'Informativa'],
          ['0', 'A tiempo'],
        ])}
        {filtro(
          'asig',
          'Responsable',
          Object.keys(usuarios).map((u) => [u, nombreDe(u)]),
        )}
        {filtro(
          'negocio',
          'Negocio',
          Object.entries(negocios).map(([k, n]) => [k, n.nombre]),
        )}
        {filtro(
          'clase',
          'Tipo de operación',
          Object.entries(tipologias()).map(([k, t]) => [k, t.nombre]),
        )}
        <label className="tabla-operaciones__filtro">
          Ordenar por
          <Select<Orden | 'columna'>
            value={atajo ?? 'columna'}
            onChange={(v) => v !== 'columna' && setOrden(ORDEN_ATAJOS[v])}
            popupMatchSelectWidth={false}
            options={[
              { value: 'urgencia', label: 'Urgencia' },
              { value: 'valor', label: 'Mayor valor' },
              { value: 'recientes', label: 'Más recientes' },
              ...(atajo
                ? []
                : [{ value: 'columna', label: 'Columna del encabezado', disabled: true }]),
            ]}
          />
        </label>
        {Object.values(filtros).some(Boolean) && (
          <Button type="text" icon={<CloseOutlined />} onClick={() => alFiltrar(FILTROS_VACIOS)}>
            Quitar filtros
          </Button>
        )}
      </div>

      {esAncha ? (
        <Table<OperacionVista>
          rowKey="id"
          columns={columnas}
          dataSource={filas}
          loading={isPending}
          pagination={false}
          onChange={(_p, _f, s) => setOrden(ordenDesde(s))}
          rowClassName={claseFila}
          locale={{
            emptyText: (
              <EstadoVacio
                titulo="Ninguna operación coincide"
                detalle="Quite un filtro o busque con otro dato."
              />
            ),
          }}
        />
      ) : (
        <ul className="tabla-operaciones__tarjetas">
          {filas.map((o) => (
            <li key={o.id} className={claseFila(o)}>
              <div className="tabla-operaciones__linea">
                <IndicadorPlazo operacion={o} />
                <span className="tabla-operaciones__valor">{dinero(o.valor)}</span>
              </div>
              <div>
                <strong>{o.proveedorNombre}</strong>
                <small>
                  {o.negocioNombre} · {o.lineas[0].desc}
                </small>
              </div>
              <div className="tabla-operaciones__linea">
                <EtiquetaEtapa etapa={o.etapa} />
                <span>{o.responsable}</span>
              </div>
              <div className="tabla-operaciones__linea">
                <Button type="link" onClick={() => verOperacion(o.id)}>
                  {o.id}
                </Button>
                <AccionJefatura operacion={o} />
              </div>
            </li>
          ))}
          {!filas.length && !isPending && (
            <EstadoVacio
              titulo="Ninguna operación coincide"
              detalle="Quite un filtro o busque con otro dato."
            />
          )}
        </ul>
      )}

      {total > 0 && (
        <nav className="tabla-operaciones__paginas" aria-label="Páginas de operaciones">
          <Pagination
            current={actual}
            pageSize={porPagina}
            total={total}
            onChange={irA}
            showSizeChanger
            pageSizeOptions={TAMANOS}
            showLessItems={!esAncha}
            showTotal={(t, [desde, hasta]) =>
              `${desde}–${hasta} de ${t} operaciones · Página ${actual} de ${paginas}`
            }
          />
        </nav>
      )}
    </Card>
  );
}
