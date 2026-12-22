import {
  CheckOutlined,
  CloseOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { Steps } from 'antd';
import { useCatalogos } from '@/hooks/usePagos';
import type { Operacion } from '@/types/pagos';
import './RecorridoOperacion.css';

const POSICION: Partial<Record<Operacion['etapa'], number>> = {
  registro: 0,
  complemento: 1,
  autorizacion: 2,
  rechazada: 2,
  pagar: 3,
  pagada: 4,
};

/** Registro, complemento, firmas (según tipo y monto) y pago, con quién hace cada paso. */
export function RecorridoOperacion({ operacion: o }: { operacion: Operacion }) {
  const { nombreDe } = useCatalogos();
  const actual = POSICION[o.etapa] ?? (o.paso === 'registro' ? 0 : 1);
  const total = o.firmas.length;
  const firmas = actual > 2 ? total : o.firmas.filter((f) => f.h).length;
  let textoFirmas = total
    ? `${firmas} de ${total} ${total === 1 ? 'firma' : 'firmas'}`
    : 'No aplica';
  if (!total && actual < 2) textoFirmas = 'Según tipo y monto';
  const registro = o.quien.registro ?? (actual === 0 ? o.asig : null);
  const complemento = actual === 1 ? o.asig : o.quien.complemento;
  const pasos = [
    { title: 'Registro', description: registro ? nombreDe(registro) : 'Analista' },
    { title: 'Complemento', description: complemento ? nombreDe(complemento) : 'Otra persona' },
    {
      title: 'Autorización',
      description: textoFirmas,
      icono: <SafetyCertificateOutlined />,
    },
    { title: 'Pago', description: actual >= 3 ? nombreDe(o.asig) : 'Tesorería' },
  ];

  return (
    <Steps
      className={`recorrido recorrido--${o.etapa}`}
      size="small"
      labelPlacement="vertical"
      responsive={false}
      current={actual}
      items={pasos.map(({ icono, ...paso }, i) => {
        let marca = icono ?? <span>{i === 3 ? 3 : i + 1}</span>;
        if (i < actual) marca = <CheckOutlined />;
        if (i === actual && o.etapa === 'devuelta') marca = <RollbackOutlined />;
        if (i === actual && o.etapa === 'rechazada') marca = <CloseOutlined />;
        return { ...paso, icon: <span className="recorrido__marca">{marca}</span> };
      })}
    />
  );
}
