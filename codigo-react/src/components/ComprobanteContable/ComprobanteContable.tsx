import { CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import type { Comprobante } from '@/domain/contabilidad';
import { dinero } from '@/domain/formato';
import './ComprobanteContable.css';

/** Asiento contable: a qué cuentas entra y de cuáles sale el dinero. Lo usan el detalle y el reporte. */
export const ComprobanteContable = ({ comprobante: c }: { comprobante: Comprobante }) => (
  <section className="comprobante">
    <header className="comprobante__cabeza">
      <div>
        <h4>{c.titulo}</h4>
        <small>{c.numero}</small>
      </div>
      <span
        className={`comprobante__estado ${c.contabilizado ? 'comprobante__estado--listo' : ''}`}
      >
        {c.contabilizado ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
        {c.contabilizado ? 'Contabilizado' : 'Vista previa'}
      </span>
    </header>
    <table className="comprobante__tabla">
      <thead>
        <tr>
          <th scope="col">Cuenta</th>
          <th scope="col">Débito</th>
          <th scope="col">Crédito</th>
        </tr>
      </thead>
      <tbody>
        {c.asientos.map((a) => (
          <tr key={`${a.cuenta}-${a.centro}-${a.debito}-${a.credito}`}>
            <th scope="row">
              {a.nombre}
              <small>
                {[a.cuenta, `${a.tercero} ${a.nit}`.trim(), a.centro && `Centro ${a.centro}`]
                  .filter(Boolean)
                  .join(' · ')}
                {a.detalle && <span className="comprobante__detalle">{a.detalle}</span>}
              </small>
            </th>
            <td>{a.debito ? dinero(a.debito) : ''}</td>
            <td>{a.credito ? dinero(a.credito) : ''}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Sumas iguales</th>
          <td>{dinero(c.total)}</td>
          <td>{dinero(c.total)}</td>
        </tr>
      </tfoot>
    </table>
  </section>
);
