import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Card, Col, Form, Input, Radio, Row, Select } from 'antd';
import { DatosInstruccion, Firmas } from '@/components/DatosOperacion/DatosOperacion';
import { HOY, MOTIVOS_BANCO } from '@/domain/parametros';
import type { Borrador } from '@/types/pagos';
import { CampoFecha } from './campos';

export function SeccionPago({ borrador: d }: { borrador: Borrador }) {
  return (
    <>
      <Card title={<h2>Instrucción autorizada</h2>}>
        <DatosInstruccion operacion={d} />
        <Firmas operacion={d} />
      </Card>
      <Card title={<h2>Respuesta del banco</h2>}>
        <Form.Item name="resultado" label="Resultado" required>
          <Radio.Group className="formulario-operacion__resultado">
            <Radio value="si">
              <CheckOutlined /> Pagado
            </Radio>
            <Radio value="no">
              <CloseOutlined /> Rechazado por el banco
            </Radio>
          </Radio.Group>
        </Form.Item>
        {d.resultado === 'no' ? (
          <Form.Item
            name="motivoBanco"
            label="Motivo"
            required
            extra="La operación vuelve a quien completó la instrucción."
            getValueProps={(value: string) => ({ value: value || undefined })}
          >
            <Select
              placeholder="Seleccione"
              options={MOTIVOS_BANCO.map((value) => ({ value, label: value }))}
            />
          </Form.Item>
        ) : (
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="refBanco" label="Referencia bancaria" required>
                <Input maxLength={30} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="fechaPago" label="Fecha efectiva" required>
                <CampoFecha max={HOY} />
              </Form.Item>
            </Col>
          </Row>
        )}
      </Card>
    </>
  );
}
