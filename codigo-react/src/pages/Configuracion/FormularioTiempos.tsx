import { Button, Form, InputNumber, Select, Skeleton } from 'antd';
import { duracion, hora } from '@/domain/formato';
import { ETAPAS, ETAPAS_ABIERTAS, TIEMPOS_INICIALES } from '@/domain/parametros';
import { useGuardarTiempos, useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Tiempos } from '@/types/pagos';
import './FormularioTiempos.css';

const HORAS_CIERRE = [14, 14.5, 15, 15.5, 16, 16.5, 17].map((h) => ({
  value: h * 60,
  label: hora(h * 60),
}));
const EJEMPLO = 9 * 60;

export function FormularioTiempos() {
  const { data } = useJornada();
  return data ? <Formulario tiempos={data.tiempos} /> : <Skeleton active />;
}

/** Plazos y alertas. Al guardar, el tablero, las bandejas y las alertas se recalculan. */
function Formulario({ tiempos }: { tiempos: Tiempos }) {
  const { id: usuario } = useUsuario();
  const guardar = useGuardarTiempos();
  const [form] = Form.useForm<Tiempos>();
  const v = Form.useWatch([], form) as Tiempos | undefined;

  const minutos = (nombre: string | string[], label: string, ayuda: string) => (
    <Form.Item
      name={nombre}
      label={label}
      extra={ayuda}
      rules={[{ required: true, message: 'Indique los minutos.' }]}
    >
      <InputNumber min={5} max={1440} step={5} precision={0} suffix="min" />
    </Form.Item>
  );
  const plazo = v?.plazos?.autorizacion;

  return (
    <Form
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={tiempos}
      onFinish={() => guardar.mutate({ tiempos: form.getFieldsValue(true) as Tiempos, usuario })}
    >
      <section className="tiempos__grupo">
        <h2>Plazo de cada etapa</h2>
        <div className="tiempos__campos">
          {ETAPAS_ABIERTAS.map((e) => (
            <div key={e}>
              {minutos(
                ['plazos', e],
                ETAPAS[e].singular,
                v?.plazos?.[e] ? `Equivale a ${duracion(v.plazos[e])}` : ' ',
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="tiempos__grupo">
        <h2>Cuándo avisar</h2>
        <div className="tiempos__campos">
          {minutos('informativa', 'Alerta informativa', 'Antes de vencer')}
          <Form.Item
            name="advertencia"
            label="Alerta de advertencia"
            extra="Antes de vencer, con recordatorio"
            dependencies={['informativa']}
            rules={[
              { required: true, message: 'Indique los minutos.' },
              ({ getFieldValue }) => ({
                validator: (_, n: number) =>
                  !n || n < getFieldValue('informativa')
                    ? Promise.resolve()
                    : Promise.reject(new Error('Debe ser menor que la informativa.')),
              }),
            ]}
          >
            <InputNumber min={5} max={1440} step={5} precision={0} suffix="min" />
          </Form.Item>
          {minutos('recordatorioCada', 'Repetir recordatorio', 'Mientras falte una firma')}
          <Form.Item name="cierreBanco" label="Cierre bancario" extra="Último momento para pagar">
            <Select options={HORAS_CIERRE} />
          </Form.Item>
          {minutos('avisoCierre', 'Aviso de cierre', 'Antes del cierre bancario')}
        </div>
      </section>
      {!!plazo && !!v?.informativa && !!v.advertencia && (
        <p className="tiempos__ejemplo">
          Ejemplo: una autorización que llega a las {hora(EJEMPLO)} avisa a las{' '}
          <strong>{hora(EJEMPLO + plazo - v.informativa)}</strong>, pasa a advertencia a las{' '}
          <strong>{hora(EJEMPLO + plazo - v.advertencia)}</strong> y al vencer avisa a jefatura para
          reasignar, a las <strong>{hora(EJEMPLO + plazo)}</strong>
        </p>
      )}
      <div className="tiempos__acciones">
        <Button onClick={() => form.setFieldsValue(TIEMPOS_INICIALES)}>
          Volver a los valores iniciales
        </Button>
        <Button type="primary" htmlType="submit" loading={guardar.isPending}>
          Guardar tiempos
        </Button>
      </div>
    </Form>
  );
}
