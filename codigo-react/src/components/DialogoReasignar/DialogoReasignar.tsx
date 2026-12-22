import { TeamOutlined } from '@ant-design/icons';
import { Alert, Checkbox, Form, Modal, Radio, Tag } from 'antd';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { dinero, plural } from '@/domain/formato';
import { ETAPAS } from '@/domain/parametros';
import { esTareaDe, porUrgencia } from '@/domain/reglas';
import { useCatalogos, useJornada, useReasignar } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import './DialogoReasignar.css';

/** Pasa una operación, o parte de la carga de una persona, a alguien de su mismo grupo. */
export function DialogoReasignar() {
  const { panel, cerrar } = usePaneles();
  return panel?.tipo === 'reasignar' ? (
    <Contenido key={panel.ids.join()} de={panel.de} ids={panel.ids} alCerrar={cerrar} />
  ) : null;
}

function Contenido({ de, ids, alCerrar }: { de: string; ids: string[]; alCerrar: () => void }) {
  const { id: usuario } = useUsuario();
  const { usuarios, nombreDe } = useCatalogos();
  const { data } = useJornada();
  const reasignar = useReasignar();
  const [form] = Form.useForm<{ ops: string[]; destino: string }>();

  const todas = data?.operaciones ?? [];
  const ops = todas.filter((o) => ids.includes(o.id)).sort(porUrgencia);
  const varias = ids.length > 1;
  const carga = (u: string) => todas.filter((o) => esTareaDe(o, u)).length;
  const gente = Object.keys(usuarios)
    .filter((u) => usuarios[u].grupo === usuarios[de].grupo && u !== de)
    .sort((a, b) => carga(a) - carga(b));

  return (
    <Modal
      open
      centered
      className="dialogo-reasignar"
      width="min(42rem, calc(100vw - 2rem))"
      title={varias ? `Repartir la carga de ${nombreDe(de)}` : 'Reasignar operación'}
      okText="Reasignar"
      cancelText="Cancelar"
      okButtonProps={{ icon: <TeamOutlined /> }}
      confirmLoading={reasignar.isPending}
      onOk={() => form.submit()}
      onCancel={alCerrar}
    >
      <p className="dialogo-reasignar__nota">
        {varias
          ? `Tiene ${ids.length} operaciones abiertas`
          : `${ids[0]}, hoy a cargo de ${nombreDe(de)}`}
      </p>
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{
          ops: varias ? ops.slice(0, Math.floor(ops.length / 2)).map((o) => o.id) : ids,
          destino: gente[0],
        }}
        onValuesChange={() => reasignar.reset()}
        onFinish={({ ops: elegidas, destino }) =>
          reasignar.mutate({ ids: elegidas, destino, usuario }, { onSuccess: alCerrar })
        }
      >
        <Form.Item
          name="ops"
          label={varias ? 'Qué operaciones pasan a otra persona' : 'Operación'}
          rules={[
            { required: true, type: 'array', min: 1, message: 'Elija al menos una operación.' },
          ]}
        >
          <Checkbox.Group className="dialogo-reasignar__lista">
            {ops.map((o) => (
              <Checkbox key={o.id} value={o.id} className="dialogo-reasignar__opcion">
                <span className="dialogo-reasignar__fila">
                  <span>
                    <strong>{o.proveedorNombre}</strong>
                    <small>
                      {o.id} · {ETAPAS[o.etapa].singular} · {dinero(o.valor)}
                    </small>
                  </span>
                  <IndicadorPlazo operacion={o} />
                </span>
              </Checkbox>
            ))}
          </Checkbox.Group>
        </Form.Item>
        <Form.Item name="destino" label="Quién las recibe">
          <Radio.Group className="dialogo-reasignar__lista">
            {gente.map((u, i) => (
              <Radio key={u} value={u} className="dialogo-reasignar__opcion">
                <span className="dialogo-reasignar__fila">
                  <span>
                    <strong>{nombreDe(u)}</strong>
                    <small>{plural(carga(u), 'operación abierta', 'operaciones abiertas')}</small>
                  </span>
                  {i === 0 && (
                    <Tag bordered={false} className="dialogo-reasignar__menor">
                      Menor carga
                    </Tag>
                  )}
                </span>
              </Radio>
            ))}
          </Radio.Group>
        </Form.Item>
      </Form>
      {reasignar.error && (
        <Alert type="error" showIcon message={reasignar.error.message} role="alert" />
      )}
    </Modal>
  );
}
