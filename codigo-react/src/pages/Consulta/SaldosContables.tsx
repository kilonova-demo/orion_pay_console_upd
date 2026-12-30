import { Alert, Input, Segmented, Select, Skeleton, Table, type TableColumnsType } from 'antd';
import { useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import {
  SC_FILTROS,
  SC_NEGOCIOS,
  SC_PERIODOS,
  scCambiarVer,
  scControles,
  scCuentas,
  scElegir,
  type FilaSaldos,
  type FiltrosSaldos,
  type SaldosContables as Saldos,
  type VerSaldos,
} from '@/domain/modulos';
import { useSaldosContables } from '@/hooks/usePagos';
import './SaldosContables.css';

const opciones = (l: [string, string][]) => l.map(([value, label]) => ({ value, label }));

/** Saldos propios y consolidados de un negocio (HU-033). Solo se consolida la misma moneda. */
export function SaldosContables() {
  const [filtros, setFiltros] = useState<FiltrosSaldos>(SC_FILTROS);
  const { data } = useSaldosContables(filtros);
  const { conVer, sinPropios, porFecha, conCuenta, vistas } = scControles(filtros);
  const poner = (cambio: Partial<FiltrosSaldos>) => setFiltros((f) => ({ ...f, ...cambio }));
  return (
    <>
      <div className="saldos__filtros" role="search">
        <label className="saldos__campo" htmlFor="sc-negocio">
          Negocio
          <Select
            id="sc-negocio"
            placeholder="Seleccione"
            value={filtros.negocio || undefined}
            options={opciones(
              Object.entries(SC_NEGOCIOS).map(([id, n]) => [id, `${id} · ${n.nombre}`]),
            )}
            onChange={(negocio) => setFiltros((f) => scElegir(f, negocio))}
          />
        </label>
        {porFecha ? (
          <label className="saldos__campo" htmlFor="sc-fecha">
            Fecha
            <Input
              id="sc-fecha"
              type="date"
              value={filtros.fecha}
              min="2026-10-01"
              max="2026-12-31"
              onChange={(e) => poner({ fecha: e.target.value })}
            />
          </label>
        ) : (
          <label className="saldos__campo" htmlFor="sc-periodo">
            Período
            <Select
              id="sc-periodo"
              value={filtros.periodo}
              options={opciones(Object.entries(SC_PERIODOS))}
              onChange={(periodo) => poner({ periodo })}
            />
          </label>
        )}
        <label className="saldos__campo" htmlFor="sc-vista">
          Vista
          <Select
            id="sc-vista"
            value={filtros.vista}
            options={opciones(Object.entries(vistas))}
            onChange={(vista) => poner({ vista: vista as FiltrosSaldos['vista'] })}
          />
        </label>
        {conCuenta && (
          <label className="saldos__campo" htmlFor="sc-cuenta">
            Cuenta
            <Select
              id="sc-cuenta"
              value={filtros.cuenta}
              options={opciones([['', 'Todas'], ...scCuentas()])}
              onChange={(cuenta) => poner({ cuenta })}
            />
          </label>
        )}
      </div>
      {conVer && (
        <div className="saldos__ver">
          <span id="sc-ver">Ver saldos</span>
          <Segmented<VerSaldos>
            aria-labelledby="sc-ver"
            value={filtros.ver}
            options={[
              { value: 'propios', label: 'Propios', disabled: sinPropios },
              { value: 'consolidados', label: 'Consolidados' },
            ]}
            onChange={(ver) => setFiltros((f) => scCambiarVer(f, ver))}
          />
          {sinPropios && (
            <small className="texto-suave">Un consolidador no tiene saldos propios.</small>
          )}
        </div>
      )}
      {data ? <Resultado saldos={data} /> : <Skeleton active />}
    </>
  );
}

function Resultado({ saldos }: { saldos: Saldos }) {
  if (saldos.error) return <EstadoVacio titulo={saldos.error[0]} detalle={saldos.error[1]} />;
  const { textos, valores, filas, moneda, suma, fuera } = saldos;
  const columnas: TableColumnsType<FilaSaldos> = [
    ...textos.map((title, i) => ({
      title,
      key: title,
      render: (_: unknown, f: FilaSaldos) => (
        <span
          className={
            i === textos.length - 1 ? `saldos__nivel saldos__nivel--${f.nivel}` : undefined
          }
        >
          {f.textos[i]}
        </span>
      ),
    })),
    ...valores.map((title, i) => ({
      title,
      key: title,
      align: 'right' as const,
      render: (_: unknown, f: FilaSaldos) => (
        <span className="consulta__valor">{f.valores[i]}</span>
      ),
    })),
  ];
  return (
    <>
      <p className="saldos__moneda" role="status">
        Moneda: <strong>{moneda}</strong>
      </p>
      {suma.length > 0 && <p className="texto-suave">{`Suma los saldos de ${suma.join(', ')}.`}</p>}
      {fuera.map((t) => (
        <Alert
          key={t}
          className="saldos__fuera"
          type="info"
          showIcon
          message={t}
          description="Consúltelo por separado, en su propia moneda."
        />
      ))}
      {filas.length ? (
        <>
          <Table<FilaSaldos>
            className="saldos__tabla"
            rowKey={(f) => f.textos.join('|')}
            columns={columnas}
            dataSource={filas}
            scroll={{ x: 'max-content' }}
            pagination={false}
          />
          <p className="texto-suave saldos__pie">
            Débito positivo y crédito negativo. Solo incluye comprobantes contabilizados.
          </p>
        </>
      ) : (
        <EstadoVacio titulo="No se encuentran coincidencias" detalle="Cambie los filtros." />
      )}
    </>
  );
}
