import { CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { Descriptions } from 'antd';
import { cfgComplemento } from '@/domain/configuracion/logica';
import { fecha, hora } from '@/domain/formato';
import { MEDIOS, TIPOS_DOC } from '@/domain/parametros';
import { useCatalogos } from '@/hooks/usePagos';
import type { Operacion } from '@/types/pagos';
import './DatosOperacion.css';

const COLUMNAS = { xs: 1, sm: 2, md: 3 };

const ConNota = ({ texto, nota }: { texto: string; nota: string }) => (
  <span>
    {texto}
    <small className="datos-operacion__nota">{nota}</small>
  </span>
);

export function DatosFactura({ operacion: o }: { operacion: Operacion }) {
  const { negocios, proveedores } = useCatalogos();
  const p = proveedores[o.proveedor];
  return (
    <Descriptions
      className="datos-operacion"
      layout="vertical"
      colon={false}
      size="small"
      column={COLUMNAS}
      items={[
        { key: 'negocio', label: 'Fideicomiso', children: negocios[o.negocio].nombre },
        {
          key: 'proveedor',
          label: 'Proveedor',
          children: <ConNota texto={p.nombre} nota={p.documento} />,
        },
        {
          key: 'doc',
          label: 'Documento',
          children: o.numero ? `${TIPOS_DOC[o.tipoDoc]} ${o.prefijo}-${o.numero}` : 'Por registrar',
        },
        { key: 'concepto', label: 'Concepto', children: o.lineas.map((l) => l.desc).join(', ') },
        { key: 'venc', label: 'Vencimiento', children: fecha(o.fVenc) },
        { key: 'contrato', label: 'Contrato', children: o.contrato || 'No aplica' },
        { key: 'soporte', label: 'Soporte', children: o.soporte || 'Sin adjuntos' },
      ]}
    />
  );
}

export function DatosInstruccion({ operacion: o }: { operacion: Operacion }) {
  const { negocios, proveedores } = useCatalogos();
  const origen = negocios[o.negocio].cuentas.find((c) => c.id === o.cuentaOrigen);
  const destino = proveedores[o.proveedor].cuentas.find((c) => c.id === o.cuentaBen);
  if (!origen) return null;
  return (
    <Descriptions
      className="datos-operacion"
      layout="vertical"
      colon={false}
      size="small"
      column={COLUMNAS}
      items={[
        {
          key: 'origen',
          label: 'Sale de',
          children: <ConNota texto={`${origen.banco} ${origen.num}`} nota={origen.tipo} />,
        },
        ...(destino
          ? [
              {
                key: 'destino',
                label: 'Llega a',
                children: (
                  <ConNota
                    texto={`${destino.banco} ${destino.num}`}
                    nota={`${destino.tipo}, cuenta validada`}
                  />
                ),
              },
            ]
          : []),
        ...(cfgComplemento(o.tipo, 'medio') === 'No pide'
          ? []
          : [{ key: 'medio', label: 'Medio', children: MEDIOS[o.medio] }]),
        { key: 'fecha', label: 'Fecha de pago', children: fecha(o.fecha) },
        ...(
          [
            ['ref', 'Referencia', o.ref],
            ['soporteComp', 'Soporte del pago', o.soporteComp],
            ['notaTes', 'Nota para tesorería', o.notaTes],
          ] as const
        ).flatMap(([key, label, children]) => (children ? [{ key, label, children }] : [])),
        ...(o.pago
          ? [
              {
                key: 'pago',
                label: 'Confirmación',
                children: <ConNota texto={o.pago.ref} nota={`Egreso ${o.pago.egreso}`} />,
              },
            ]
          : []),
      ]}
    />
  );
}

export function Firmas({ operacion }: { operacion: Operacion }) {
  const { nombreDe } = useCatalogos();
  return (
    <ul className="firmas">
      {operacion.firmas.map((f) => (
        <li key={f.u} className={`firmas__firma ${f.h ? 'firmas__firma--hecha' : ''}`}>
          {f.h ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
          <span>
            <strong>{nombreDe(f.u)}</strong>
            <small>{f.h ? `Autorizó a las ${hora(f.h)}` : 'Pendiente'}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}
