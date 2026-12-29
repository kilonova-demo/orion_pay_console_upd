import { Avatar, Card, Col, Collapse, Form, Input, Row, Select } from 'antd';
import type { ReactNode } from 'react';
import { DatosFactura } from '@/components/DatosOperacion/DatosOperacion';
import { cfgComplemento } from '@/domain/configuracion/logica';
import { dinero, plural } from '@/domain/formato';
import { HOY, MEDIOS, TIPOS_DOC } from '@/domain/parametros';
import { liquidar } from '@/domain/reglas';
import { firmantes, firmasRequeridas, tipoDe } from '@/domain/tipologias';
import { useCatalogos } from '@/hooks/usePagos';
import type { Borrador } from '@/types/pagos';
import { CampoFecha, CampoSoporte } from './campos';

const vacioComoNada = (value: string) => ({ value: value || undefined });

export function SeccionComplemento({
  borrador: d,
  saldos,
}: {
  borrador: Borrador;
  saldos: Record<string, number>;
}) {
  const { negocios, proveedores, usuarios } = useCatalogos();
  const negocio = negocios[d.negocio];
  const proveedor = proveedores[d.proveedor];
  const saldo = saldos[d.cuentaOrigen] ?? 0;
  const { neto } = liquidar(d, proveedor);
  const alcanza = saldo >= neto;
  const firmas = firmasRequeridas(d, neto);
  /** Qué pide cada tipo: Configuración › Complemento por tipo. */
  const pide = (campo: string, dibujar: (obligatorio: boolean) => ReactNode) => {
    const regla = cfgComplemento(d.tipo, campo);
    return regla === 'No pide' ? null : dibujar(regla === 'Obligatorio');
  };

  return (
    <>
      <Collapse
        items={[
          {
            key: 'registro',
            label: `Paso 1, registro: ${TIPOS_DOC[d.tipoDoc]} ${d.prefijo}-${d.numero}`,
            children: <DatosFactura operacion={d} />,
          },
        ]}
      />
      <Card title={<h2>De dónde sale y a dónde llega</h2>}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="cuentaOrigen"
              label="Cuenta de origen"
              required
              getValueProps={vacioComoNada}
              extra={
                d.cuentaOrigen &&
                `Disponible: ${dinero(saldo)}. ${alcanza ? 'Alcanza' : 'No alcanza'} para este pago.`
              }
            >
              <Select
                placeholder="Seleccione"
                options={negocio.cuentas.map((c) => ({
                  value: c.id,
                  label: `${c.banco} ${c.tipo} ${c.num}`,
                }))}
              />
            </Form.Item>
          </Col>
          {pide('cuentaBen', (required) => (
            <Col xs={24} md={12}>
              <Form.Item
                name="cuentaBen"
                label="Cuenta del proveedor"
                required={required}
                getValueProps={vacioComoNada}
                extra={`Solo cuentas validadas a nombre de ${proveedor.nombre}`}
              >
                <Select
                  placeholder="Seleccione"
                  options={proveedor.cuentas.map((c) => {
                    const validada = c.estado === 'Validada';
                    return {
                      value: c.id,
                      disabled: !validada,
                      label: `${c.banco} ${c.tipo} ${c.num}${validada ? '' : ` (${c.estado.toLowerCase()})`}`,
                    };
                  })}
                />
              </Form.Item>
            </Col>
          ))}
          {pide('medio', (required) => (
            <Col xs={24} md={12}>
              <Form.Item
                name="medio"
                label="Medio de pago"
                required={required}
                extra="Se sugiere según los bancos."
              >
                <Select
                  options={Object.entries(MEDIOS).map(([value, label]) => ({ value, label }))}
                />
              </Form.Item>
            </Col>
          ))}
          <Col xs={24} md={12}>
            <Form.Item
              name="fecha"
              label="Fecha de pago"
              required
              extra="Día hábil. Para hoy, antes de las 3:00 p. m."
            >
              <CampoFecha min={HOY} />
            </Form.Item>
          </Col>
          {pide('ref', (required) => (
            <Col span={24}>
              <Form.Item
                name="ref"
                label="Referencia para el proveedor"
                required={required}
                extra="Aparece en el extracto del proveedor."
              >
                <Input maxLength={80} />
              </Form.Item>
            </Col>
          ))}
          {pide('soporteComp', (required) => (
            <Col xs={24} md={12}>
              <Form.Item
                name="soporteComp"
                label="Soporte del pago"
                required={required}
                extra={d.soporteComp ? `Adjunto: ${d.soporteComp}` : 'Sin archivos adjuntos.'}
              >
                <CampoSoporte tipos=".pdf" />
              </Form.Item>
            </Col>
          ))}
          {pide('notaTes', (required) => (
            <Col span={24}>
              <Form.Item name="notaTes" label="Nota para tesorería" required={required}>
                <Input.TextArea rows={2} maxLength={300} />
              </Form.Item>
            </Col>
          ))}
        </Row>
      </Card>
      <Card title={<h2>{firmas ? 'Quiénes autorizan' : 'Sin autorización'}</h2>}>
        <p>
          {firmas
            ? `${tipoDe(d).nombre} por ${dinero(neto)}: ${plural(firmas, 'firma', 'firmas')}. ${firmas === 1 ? 'Recibe' : 'Reciben'} un aviso al enviar.`
            : `${tipoDe(d).nombre} pasa directo a tesorería.`}
        </p>
        <ul className="formulario-operacion__firmantes">
          {firmantes(firmas).map((u) => (
            <li key={u}>
              <Avatar>{usuarios[u].iniciales}</Avatar>
              <span>
                <strong>{usuarios[u].nombre}</strong>
                <small>{usuarios[u].rol}</small>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
