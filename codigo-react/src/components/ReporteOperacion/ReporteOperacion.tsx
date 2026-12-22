import { ArrowRightOutlined, CheckCircleFilled, ClockCircleOutlined } from '@ant-design/icons';
import { ComprobanteContable } from '@/components/ComprobanteContable/ComprobanteContable';
import { HojaReporte } from '@/components/VisorReporte/HojaReporte';
import { comprobantesDe } from '@/domain/contabilidad';
import { dinero, fecha, hora, mayuscula, nombreMes, pesosEnLetras } from '@/domain/formato';
import { RESULTADO_LISTAS } from '@/domain/listas';
import { ETAPAS, HOY, MEDIOS, TIPOS_DOC } from '@/domain/parametros';
import { liquidar } from '@/domain/reglas';
import { useCatalogos } from '@/hooks/usePagos';
import type { OperacionVista } from '@/types/pagos';
import './ReporteOperacion.css';

/**
 * Reporte para entregar o archivar. La primera hoja se lee de un vistazo: quién pagó, a quién,
 * cuánto y por qué. La segunda es el comprobante de egreso y la tercera, la causación.
 */
export function ReporteOperacion({ operacion: o }: { operacion: OperacionVista }) {
  const catalogos = useCatalogos();
  const { negocios, proveedores, nombreDe } = catalogos;
  const proveedor = proveedores[o.proveedor];
  const negocio = negocios[o.negocio];
  const r = liquidar(o, proveedor);
  const pagada = !!o.pago;
  const [causacion, egreso] = comprobantesDe(o, catalogos);
  const dia = o.dia ?? HOY;
  const origen = negocio.cuentas.find((c) => c.id === o.cuentaOrigen);
  const destino = proveedor.cuentas.find((c) => c.id === o.cuentaBen);
  const numero = o.pago?.egreso ?? o.id;
  const cabeza = {
    tipo: pagada ? 'Comprobante de egreso' : 'Reporte de operación en curso',
    titulo: numero,
    de: 3,
    dato: (
      <>
        {pagada ? 'Pagado' : `Neto a pagar · ${ETAPAS[o.etapa].singular}`}
        <strong>{dinero(r.neto)}</strong>
      </>
    ),
  };

  const ultima = (...acciones: string[]) =>
    [...o.hist].reverse().find((h) => acciones.includes(h.a));
  const registro = ultima('Registró la factura', 'Corrigió el registro');
  const complemento = ultima('Completó la instrucción de pago', 'Corrigió la instrucción de pago');
  const pago = ultima('Confirmó el pago');
  const pasos = [
    { nombre: 'Registró', quien: registro?.u, h: registro?.h },
    { nombre: 'Completó', quien: complemento?.u, h: complemento?.h },
    ...o.firmas.map((f, i) => ({ nombre: `Firma ${i + 1}`, quien: f.u, h: f.h ?? undefined })),
    { nombre: 'Pagó', quien: pago?.u, h: pago?.h },
  ];
  const contables: [string, string][] = [
    ['Fecha contable', fecha(dia)],
    ['Periodo', `${mayuscula(nombreMes(dia.slice(0, 7)))} ${dia.slice(0, 4)}`],
    ['Unidad contable', `${o.negocio} ${negocio.nombre}`],
    ['Moneda', 'COP, tasa 1,00'],
    ['Origen', 'Automático, desde Pago a proveedores'],
    ['Respuesta del banco', pagada ? 'Transacción exitosa' : 'Al confirmar el pago'],
    ['Referencia bancaria', o.pago?.ref ?? 'Al confirmar el pago'],
    ['Tercero principal', `${proveedor.nombre}, ${proveedor.documento}`],
  ];
  const datos: [string, string][] = [
    ['Documento', o.numero ? `${TIPOS_DOC[o.tipoDoc]} ${o.prefijo}-${o.numero}` : 'Por registrar'],
    ['Emisión', fecha(o.fEmision)],
    ['Vencimiento', fecha(o.fVenc)],
    ['Contrato', o.contrato || 'No aplica'],
    ['Medio de pago', MEDIOS[o.medio]],
    ['Operación', o.id],
    [
      'Listas cautelares',
      `${RESULTADO_LISTAS[o.listas.resultado]}${o.listas.resolucion ? `, ${nombreDe(o.listas.resolucion.u)}` : ''}`,
    ],
    ['Fecha de pago', fecha(o.pago?.fecha ?? o.fecha)],
    ['Referencia bancaria', o.pago?.ref ?? 'Al confirmar el pago'],
  ];

  return (
    <>
      <HojaReporte {...cabeza} pagina={1}>
        <p className="reporte-operacion__frase">
          <strong>{negocio.nombre}</strong> {pagada ? 'pagó' : 'pagará'}{' '}
          <strong>{dinero(r.neto)}</strong> a <strong>{proveedor.nombre}</strong> por{' '}
          {o.lineas.map((l) => l.desc).join(', ')}.
        </p>
        <section className="reporte-operacion__cuentas">
          <div>
            <small>Sale de</small>
            <strong>{negocio.nombre}</strong>
            {negocio.nit}
            <br />
            {origen ? `${origen.banco} ${origen.tipo} ${origen.num}` : 'Cuenta por definir'}
          </div>
          <ArrowRightOutlined />
          <div>
            <small>Llega a</small>
            <strong>{proveedor.nombre}</strong>
            {proveedor.documento}
            <br />
            {destino ? `${destino.banco} ${destino.tipo} ${destino.num}` : 'Cuenta por definir'}
          </div>
        </section>
        <section>
          <h3>Quién participó</h3>
          <ol className="reporte-operacion__pasos">
            {pasos.map((p) => (
              <li key={p.nombre} className={p.h ? 'reporte-operacion__paso--hecho' : ''}>
                {p.h ? <CheckCircleFilled /> : <ClockCircleOutlined />}
                <strong>{p.nombre}</strong>
                {p.quien && <span>{nombreDe(p.quien)}</span>}
                <small>{p.h ? hora(p.h) : 'Pendiente'}</small>
              </li>
            ))}
          </ol>
        </section>
        <div className="reporte-operacion__columnas">
          <section>
            <h3>Cómo se calculó el valor</h3>
            <table className="reporte-operacion__cuenta">
              <tbody>
                <Fila nombre="Base" valor={r.base} />
                <Fila nombre="IVA" valor={r.iva} />
                <Fila nombre="Total factura" valor={r.total} fuerte />
                <Fila nombre="Retención en la fuente" valor={-r.retefuente} />
                <Fila nombre="Retención de IVA" valor={-r.reteiva} />
                <Fila nombre="Retención de ICA" valor={-r.reteica} />
                <Fila nombre="Neto a pagar" valor={r.neto} fuerte />
              </tbody>
            </table>
          </section>
          <section>
            <h3>Datos del pago</h3>
            <Datos lista={datos} />
          </section>
        </div>
      </HojaReporte>
      <HojaReporte {...cabeza} pagina={2}>
        <section>
          <h3>Comprobante contable de egreso</h3>
          <p>Registra la salida de dinero del banco y deja en cero la deuda con el proveedor.</p>
        </section>
        <Datos lista={contables} columnas={4} />
        <ComprobanteContable comprobante={egreso} />
        <p>
          <strong>Son:</strong> {pesosEnLetras(egreso.total)} moneda corriente.
        </p>
        <section className="reporte-operacion__notas">
          <h3>Para leerlo</h3>
          <ul>
            <li>
              Del banco sale un valor mayor al neto porque incluye el gravamen de 4 por mil. Aplica
              según la exención de cada negocio.
            </li>
            <li>Un comprobante contabilizado no se edita: se corrige con uno de reverso.</li>
            <li>Las cuentas son un ejemplo; cada entidad usa su plan de cuentas.</li>
          </ul>
        </section>
      </HojaReporte>
      <HojaReporte {...cabeza} pagina={3}>
        <section>
          <h3>Anexo: causación de la factura</h3>
          <p>Registra la deuda con el proveedor. El egreso de la hoja anterior la cancela.</p>
        </section>
        <ComprobanteContable comprobante={causacion} />
        {o.cufe && (
          <p className="reporte-operacion__cufe">
            <strong>Código de la factura electrónica (CUFE):</strong> {o.cufe}
          </p>
        )}
      </HojaReporte>
    </>
  );
}

const Datos = ({ lista, columnas = 2 }: { lista: [string, string][]; columnas?: 2 | 4 }) => (
  <dl className={`reporte-operacion__datos reporte-operacion__datos--${columnas}`}>
    {lista.map(([k, v]) => (
      <div key={k}>
        <dt>{k}</dt>
        <dd>{v}</dd>
      </div>
    ))}
  </dl>
);

const Fila = ({ nombre, valor, fuerte }: { nombre: string; valor: number; fuerte?: boolean }) => (
  <tr className={fuerte ? 'reporte-operacion__suma' : ''}>
    <th scope="row">{nombre}</th>
    <td>{valor < 0 ? `− ${dinero(-valor)}` : dinero(valor)}</td>
  </tr>
);
