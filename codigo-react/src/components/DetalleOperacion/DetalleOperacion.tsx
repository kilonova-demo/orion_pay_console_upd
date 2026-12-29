import { BellOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Alert, Button, Descriptions, Modal, Segmented, Skeleton, Tabs, Timeline } from 'antd';
import { useEffect, useState } from 'react';
import { ComprobanteContable } from '@/components/ComprobanteContable/ComprobanteContable';
import { DatosFactura, DatosInstruccion, Firmas } from '@/components/DatosOperacion/DatosOperacion';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { ListasCautelares } from '@/components/ListasCautelares/ListasCautelares';
import { BloquePresencia } from '@/components/Presencia/Presencia';
import { RecorridoOperacion } from '@/components/RecorridoOperacion/RecorridoOperacion';
import { ReporteOperacion } from '@/components/ReporteOperacion/ReporteOperacion';
import { CampoUrgencia } from '@/components/Urgencia/Urgencia';
import { VisorReporte } from '@/components/VisorReporte/VisorReporte';
import { comprobantesDe, type Comprobante } from '@/domain/contabilidad';
import { dinero, fecha, hora } from '@/domain/formato';
import { NIVELES } from '@/domain/parametros';
import { esTareaDe, estaAbierta, liquidar } from '@/domain/reglas';
import { useCatalogos, useMarcarVista, useOcupar, useOperacion } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { OperacionVista } from '@/types/pagos';
import { BloqueComentarios } from './FormularioSeguimiento';
import { PieDetalle } from './PieDetalle';
import './DetalleOperacion.css';

/** Detalle de una operación, con las acciones que permite el perfil. */
export function DetalleOperacion() {
  const { panel, cerrar, verOperacion } = usePaneles();
  const { id: usuario, esJefe } = useUsuario();
  const abierto = panel?.tipo === 'detalle';
  const recorrido = abierto && 'recorrido' in panel ? panel.recorrido : undefined;
  // Conserva la última operación mientras el diálogo termina de cerrarse
  const [id, setId] = useState<string>();
  const [reporte, setReporte] = useState(false);
  const idActual = abierto && 'id' in panel ? panel.id : id;
  const { data: o } = useOperacion(idActual);
  const { mutate: marcarVista } = useMarcarVista();
  useOcupar(abierto ? idActual : undefined, usuario);

  useEffect(() => {
    if (!abierto || !idActual) return;
    setId(idActual);
    marcarVista({ id: idActual, usuario });
  }, [abierto, idActual, usuario, marcarVista]);

  const nivel = o && !o.plazo.cerrada ? NIVELES[o.plazo.nivel].clave : 'atiempo';
  return (
    <>
      <Modal
        open={abierto}
        onCancel={cerrar}
        width="min(48rem, calc(100vw - 2rem))"
        centered
        destroyOnHidden
        className={`detalle-operacion detalle-operacion--${nivel}`}
        title={
          o && (
            <div className="detalle-operacion__cabeza">
              <div>
                {o.proveedorNombre}
                <p className="detalle-operacion__subtitulo">
                  {o.id} · {o.lineas[0].desc}
                </p>
              </div>
              <p className="detalle-operacion__valor">{dinero(o.valor)}</p>
            </div>
          )
        }
        footer={
          o && (
            <PieDetalle
              key={`${o.id}-${o.etapa}`}
              operacion={o}
              alGenerarReporte={() => setReporte(true)}
            />
          )
        }
      >
        {o ? (
          <>
            <div className="detalle-operacion__estado">
              <EtiquetaEtapa etapa={o.etapa} />
              <IndicadorPlazo operacion={o} />
              <CampoUrgencia
                id={o.id}
                urgencia={o.urgencia}
                puede={estaAbierta(o) && (esJefe || esTareaDe(o, usuario))}
              />
              {recorrido && <Recorrido id={o.id} lista={recorrido} alIr={verOperacion} />}
            </div>
            <Tabs
              key={o.id}
              className="detalle-operacion__pestanas"
              items={[
                { key: 'resumen', label: 'Resumen', children: <Resumen operacion={o} /> },
                { key: 'valor', label: 'Liquidación', children: <DesgloseValor operacion={o} /> },
                { key: 'historial', label: 'Historial', children: <Historial operacion={o} /> },
                {
                  key: 'correos',
                  label: `Avisos (${o.correos.length})`,
                  children: <Correos operacion={o} />,
                },
              ]}
            />
          </>
        ) : (
          <Skeleton active paragraph={{ rows: 8 }} />
        )}
      </Modal>
      {/* El reporte se abre encima: al cerrarlo, la persona sigue en la operación */}
      {o && (
        <VisorReporte
          abierto={reporte}
          alCerrar={() => setReporte(false)}
          titulo={`Reporte de ${o.id}`}
          archivo={`ORION_${o.pago ? `Comprobante_${o.pago.egreso}` : `Operacion_${o.id}`}`}
        >
          <ReporteOperacion operacion={o} />
        </VisorReporte>
      )}
    </>
  );
}

/**
 * Anterior y Siguiente, en el orden de la tabla desde la que se abrió: se revisan varias sin
 * cerrar el diálogo y abrir el siguiente (pedido del 22-dic-2026).
 */
export function Recorrido({
  id,
  lista,
  alIr,
}: {
  id: string;
  lista: string[];
  alIr: (id: string) => void;
}) {
  const i = lista.indexOf(id);
  if (i < 0 || lista.length < 2) return null;
  const anterior = lista[i - 1];
  const siguiente = lista[i + 1];
  return (
    <nav className="detalle-operacion__recorrido" aria-label="Recorrer las operaciones de la tabla">
      <Button
        size="small"
        icon={<LeftOutlined />}
        disabled={!anterior}
        aria-label={anterior ? `Anterior: ${anterior}` : 'Anterior'}
        onClick={() => alIr(anterior)}
      >
        Anterior
      </Button>
      <span>{`${i + 1} de ${lista.length}`}</span>
      <Button
        size="small"
        disabled={!siguiente}
        aria-label={siguiente ? `Siguiente: ${siguiente}` : 'Siguiente'}
        onClick={() => alIr(siguiente)}
      >
        Siguiente <RightOutlined />
      </Button>
    </nav>
  );
}

interface Props {
  operacion: OperacionVista;
}

function Resumen({ operacion: o }: Props) {
  const rechazada = o.etapa === 'rechazada';
  return (
    <div className="detalle-operacion__resumen">
      <BloquePresencia id={o.id} />
      {o.motivo && (
        <Alert
          className={rechazada ? '' : 'detalle-operacion__correccion'}
          type={rechazada ? 'error' : 'info'}
          showIcon
          message={rechazada ? 'Motivo del rechazo' : 'Corrección solicitada'}
          description={o.motivo}
        />
      )}
      <RecorridoOperacion operacion={o} />
      {['autorizacion', 'pagar', 'pagada'].includes(o.etapa) && (
        <section>
          <h3>Firmas</h3>
          <Firmas operacion={o} />
        </section>
      )}
      <ListasCautelares operacion={o} />
      <BloqueComentarios operacion={o} />
      <section>
        <h3>Factura</h3>
        <DatosFactura operacion={o} />
      </section>
      {o.cuentaOrigen && (
        <section>
          <h3>Instrucción de pago</h3>
          <DatosInstruccion operacion={o} />
        </section>
      )}
    </div>
  );
}

function DesgloseValor({ operacion: o }: Props) {
  const catalogos = useCatalogos();
  const [tipo, setTipo] = useState<Comprobante['tipo']>(o.pago ? 'egreso' : 'causacion');
  const r = liquidar(o, catalogos.proveedores[o.proveedor]);
  const comprobante = comprobantesDe(o, catalogos).find((c) => c.tipo === tipo);
  const filas: [string, string][] = [
    ['Base', dinero(r.base)],
    ['IVA', dinero(r.iva)],
    ['Total factura', dinero(r.total)],
    ['Retención en la fuente', `− ${dinero(r.retefuente)}`],
    ['Retención de IVA', `− ${dinero(r.reteiva)}`],
    ['Retención de ICA', `− ${dinero(r.reteica)}`],
    ['Neto a pagar', dinero(r.neto)],
  ];
  return (
    <>
      <Descriptions
        className="detalle-operacion__suma"
        bordered
        size="small"
        column={1}
        items={filas.map(([label, children]) => ({ key: label, label, children }))}
      />
      {r.notas.map((n) => (
        <p key={n} className="detalle-operacion__nota">
          {n}
        </p>
      ))}
      <section className="detalle-operacion__contable">
        <div className="detalle-operacion__contable-cabeza">
          <h3>Comprobante contable</h3>
          <Segmented
            size="small"
            aria-label="Comprobante"
            value={tipo}
            onChange={setTipo}
            options={[
              { value: 'causacion', label: 'Factura' },
              { value: 'egreso', label: 'Pago' },
            ]}
          />
        </div>
        <p>
          {tipo === 'causacion'
            ? 'Registra la deuda con el proveedor y los impuestos de la factura.'
            : 'Registra la salida de dinero del banco y deja la deuda en cero.'}
        </p>
        {comprobante && <ComprobanteContable comprobante={comprobante} />}
      </section>
    </>
  );
}

function Historial({ operacion: o }: Props) {
  const { nombreDe } = useCatalogos();
  return (
    <>
      {o.dia && <p className="detalle-operacion__dia">Movimientos del {fecha(o.dia)}</p>}
      <Timeline
        className="detalle-operacion__historial"
        items={[...o.hist].reverse().map((h, i) => ({
          key: i,
          color: h.u === 'sistema' ? 'gray' : 'blue',
          children: (
            <div className="detalle-operacion__movimiento">
              <time>{hora(h.h)}</time>
              <div>
                <strong>{h.a}</strong>
                <small>{nombreDe(h.u)}</small>
                {h.d && <p>{h.d}</p>}
              </div>
            </div>
          ),
        }))}
      />
    </>
  );
}

function Correos({ operacion: o }: Props) {
  if (!o.correos.length)
    return (
      <EstadoVacio titulo="Sin avisos todavía" detalle="Aquí queda copia de cada aviso enviado." />
    );
  return (
    <ul className="detalle-operacion__correos">
      {[...o.correos].reverse().map((c, i) => (
        <li key={i}>
          <BellOutlined />
          <div>
            <strong>{c.asunto}</strong>
            <small>
              Para {c.para} · {hora(c.h)}
            </small>
          </div>
        </li>
      ))}
    </ul>
  );
}
