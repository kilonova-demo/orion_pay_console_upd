import {
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { Button, Form, Input, Radio, Tooltip } from 'antd';
import { fecha, hora } from '@/domain/formato';
import { LISTAS_CONSULTADAS, RESULTADO_LISTAS } from '@/domain/listas';
import { HOY } from '@/domain/parametros';
import { estaAbierta } from '@/domain/reglas';
import { useCatalogos, useConsultarListas, useResolverListas } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Operacion, ResultadoListas } from '@/types/pagos';
import './ListasCautelares.css';

const ICONO: Record<ResultadoListas, typeof WarningOutlined> = {
  pendiente: ClockCircleOutlined,
  limpia: SafetyCertificateOutlined,
  posible: WarningOutlined,
  descartada: SafetyCertificateOutlined,
  confirmada: ExclamationCircleOutlined,
};

interface Props {
  operacion: Operacion;
  titulo?: 'h2' | 'h3';
  /** La coincidencia se confirmó y la operación quedó cerrada. */
  alDetener?: () => void;
}

/**
 * Resultado de buscar al proveedor en listas cautelares. Una posible coincidencia la resuelve
 * quien tiene la operación, con su justificación; mientras tanto no pasa a autorización.
 */
export function ListasCautelares({ operacion: o, titulo: Titulo = 'h3', alDetener }: Props) {
  const { id: usuario } = useUsuario();
  const { nombreDe, proveedores } = useCatalogos();
  const consultar = useConsultarListas();
  const { resultado, h, coincidencia, resolucion } = o.listas;
  const Icono = ICONO[resultado];
  const mia = estaAbierta(o) && o.asig === usuario;

  return (
    <section
      id="listas-cautelares"
      tabIndex={-1}
      className={`listas-cautelares listas-cautelares--${resultado}`}
      aria-labelledby="listas-cautelares-titulo"
    >
      <header className="listas-cautelares__cabeza">
        <Titulo id="listas-cautelares-titulo">Listas cautelares</Titulo>
        {mia && resultado !== 'pendiente' && (
          <Tooltip title="Volver a consultar">
            <Button
              type="text"
              icon={<ReloadOutlined />}
              aria-label="Volver a consultar las listas"
              loading={consultar.isPending}
              onClick={() => consultar.mutate({ id: o.id, usuario })}
            />
          </Tooltip>
        )}
      </header>
      <div className="listas-cautelares__resultado" role="status">
        <Icono />
        <p>
          <strong>{RESULTADO_LISTAS[resultado]}</strong>
          {h !== null && (
            <small>
              {LISTAS_CONSULTADAS}, {fecha(o.dia ?? HOY).slice(0, 5)}, {hora(h)}
            </small>
          )}
        </p>
      </div>
      {coincidencia && (
        <div className="listas-cautelares__coincidencia">
          <dl>
            <div>
              <dt>Proveedor</dt>
              <dd>
                {proveedores[o.proveedor].nombre}
                <small>{proveedores[o.proveedor].documento}</small>
              </dd>
            </div>
            <div>
              <dt>En la lista {coincidencia.lista}</dt>
              <dd>
                {coincidencia.nombre}
                <small>{coincidencia.documento}</small>
              </dd>
            </div>
          </dl>
          <p>
            <strong>{coincidencia.porcentaje} % de parecido.</strong> {coincidencia.motivo}
          </p>
        </div>
      )}
      {resolucion && (
        <p className="listas-cautelares__resolucion">
          {resolucion.texto}
          <small>
            {nombreDe(resolucion.u)}, {hora(resolucion.h)}
          </small>
        </p>
      )}
      {resultado === 'posible' &&
        (mia ? (
          <Resolucion id={o.id} usuario={usuario} alDetener={alDetener} />
        ) : (
          <p>La resuelve {nombreDe(o.asig)} antes de enviar a autorización.</p>
        ))}
    </section>
  );
}

function Resolucion({
  id,
  usuario,
  alDetener,
}: {
  id: string;
  usuario: string;
  alDetener?: () => void;
}) {
  const resolver = useResolverListas();
  const [form] = Form.useForm<{ homonimo: boolean; texto: string }>();
  const homonimo = Form.useWatch('homonimo', form);
  return (
    <Form
      form={form}
      name="listas"
      layout="vertical"
      requiredMark={false}
      initialValues={{ texto: '' }}
      onFinish={(v) =>
        resolver.mutate(
          { id, usuario, homonimo: v.homonimo, texto: v.texto.trim() },
          { onSuccess: () => !v.homonimo && alDetener?.() },
        )
      }
    >
      <Form.Item
        name="homonimo"
        label="¿Es la misma persona o empresa?"
        rules={[{ required: true, message: 'Elija una respuesta.' }]}
      >
        <Radio.Group
          className="listas-cautelares__opciones"
          options={[
            { value: true, label: 'No, solo se parecen' },
            { value: false, label: 'Sí, detener el pago' },
          ]}
        />
      </Form.Item>
      <Form.Item
        name="texto"
        label="Justificación"
        validateTrigger="onSubmit"
        rules={[
          {
            required: true,
            whitespace: true,
            min: 10,
            message: 'Explique qué comparó, con al menos 10 caracteres.',
          },
        ]}
      >
        <Input.TextArea rows={3} maxLength={500} placeholder="Qué comparó y qué encontró" />
      </Form.Item>
      <Button
        block
        htmlType="submit"
        type="primary"
        danger={homonimo === false}
        loading={resolver.isPending}
      >
        {homonimo === false ? 'Detener el pago' : 'Guardar resolución'}
      </Button>
    </Form>
  );
}
