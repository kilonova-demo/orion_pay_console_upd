import { Select, Table } from 'antd';
import { forwardRef } from 'react';
import { cfgDatosDeTipo } from '@/domain/configuracion';
import { SECCIONES } from '@/domain/tipologias';
import type { Tipologia } from '@/types/pagos';
import './DatosTipo.css';

interface Props {
  tipos: Record<string, Tipologia>;
  elegido: string;
  alElegir: (id: string) => void;
}
/** Qué se llena al registrar el tipo elegido, según las secciones marcadas en la matriz. */
export const DatosTipo = forwardRef<HTMLElement, Props>(function DatosTipo(
  { tipos, elegido, alElegir },
  ref,
) {
  const filas = cfgDatosDeTipo(elegido, tipos[elegido].secciones).flatMap((g) =>
    g.datos.map((d, i) => ({
      ...d,
      clave: `${g.seccion}-${d.dato}`,
      seccion: g.seccion === 'siempre' ? 'Siempre' : SECCIONES[g.seccion].nombre,
      alto: i ? 0 : g.datos.length,
    })),
  );
  return (
    <section ref={ref} className="datos-tipo" aria-label="Datos que pide cada tipo">
      <h2>Datos que pide cada tipo</h2>
      <p className="texto-suave">
        Se llenan en Nueva operación y cambian con las casillas. Los datos para pagar están en
        Complemento por tipo.
      </p>
      <label className="datos-tipo__elegir">
        <span>Tipo de operación</span>
        <Select
          value={elegido}
          onChange={alElegir}
          options={Object.entries(tipos).map(([value, t]) => ({ value, label: t.nombre }))}
        />
      </label>
      <Table
        rowKey="clave"
        pagination={false}
        scroll={{ x: 'max-content' }}
        dataSource={filas}
        columns={[
          {
            title: 'Sección',
            dataIndex: 'seccion',
            onCell: (f) => ({ rowSpan: f.alto }),
            render: (s: string) => <strong>{s}</strong>,
          },
          { title: 'Dato', dataIndex: 'dato' },
          { title: 'Tipo de dato', dataIndex: 'tipo' },
          {
            title: 'Obligatorio',
            dataIndex: 'opcional',
            render: (opcional: boolean) => (opcional ? 'No' : 'Sí'),
          },
          { title: 'Regla', dataIndex: 'regla', render: (r: string) => r || '—' },
        ]}
      />
    </section>
  );
});
