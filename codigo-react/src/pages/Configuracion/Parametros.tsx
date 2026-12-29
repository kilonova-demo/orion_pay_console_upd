import { LockOutlined, SearchOutlined } from '@ant-design/icons';
import {
  App,
  AutoComplete,
  Button,
  Checkbox,
  Collapse,
  Form,
  Input,
  Modal,
  Skeleton,
  Tooltip,
} from 'antd';
import { useState } from 'react';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import type { Parametro, Valores } from '@/domain/configuracion';
import { llano, plural } from '@/domain/formato';
import { useConfiguracion, useGuardarParametro } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import { CamposFormulario, mostrarErrores } from './CamposFormulario';
import { EtiquetaPendiente } from './Pendiente';
import './Parametros.css';

/** Parámetros por grupo. Los que dependen de otro se bloquean mientras ese otro esté apagado. */
export function Parametros({ buscado = '' }: { buscado?: string }) {
  const cfg = useConfiguracion();
  const textoDe = (x: Parametro) => cfg?.textoParametro(x) ?? '';
  const [q, setQ] = useState(buscado);
  const [solo, setSolo] = useState(false);
  const [cerrados, setCerrados] = useState<string[]>([]);
  const [editando, setEditando] = useState<Parametro | null>(null);
  if (!cfg) return <Skeleton active />;

  const coincide = (x: Parametro) => llano(`${x.nombre} ${x.detalle}`).includes(llano(q.trim()));
  const grupos = cfg.parametros
    .map((g) => ({ ...g, lista: g.lista.filter((x) => coincide(x) && (!solo || !cfg.bloqueo(x))) }))
    .filter((g) => g.lista.length);
  const nombres = cfg.parametros.map((g) => g.grupo);

  return (
    <>
      <div className="registros__barra">
        <AutoComplete
          className="registros__buscar"
          value={q}
          onChange={(v: string) => setQ(v ?? '')}
          options={
            q.trim()
              ? grupos.flatMap((g) =>
                  g.lista.map((x) => ({
                    value: x.nombre,
                    label: (
                      <span className="sugerencia">
                        {x.nombre}
                        <small>{textoDe(x)}</small>
                      </span>
                    ),
                  })),
                )
              : []
          }
        >
          <Input
            allowClear
            prefix={<SearchOutlined />}
            aria-label="Buscar un parámetro"
            placeholder="Buscar un parámetro"
          />
        </AutoComplete>
        <Checkbox checked={solo} onChange={(e) => setSolo(e.target.checked)}>
          Solo modificables
        </Checkbox>
        <span className="registros__botones">
          <Button type="link" onClick={() => setCerrados([])}>
            Expandir todo
          </Button>
          <Button type="link" onClick={() => setCerrados(nombres)}>
            Contraer todo
          </Button>
        </span>
      </div>
      {grupos.length ? (
        <Collapse
          className="parametros"
          activeKey={q ? nombres : nombres.filter((n) => !cerrados.includes(n))}
          onChange={(abiertos) => setCerrados(nombres.filter((n) => !abiertos.includes(n)))}
          items={grupos.map((g) => ({
            key: g.grupo,
            label: <strong>{g.grupo}</strong>,
            extra: (
              <small className="texto-suave">
                {g.modulo} · {plural(g.lista.length, 'parámetro', 'parámetros')}
              </small>
            ),
            children: (
              <ul>
                {g.lista.map((x) => {
                  const bloqueo = cfg.bloqueo(x);
                  return (
                    <li key={x.id}>
                      <div>
                        <strong>{x.nombre}</strong> {x.pend && <EtiquetaPendiente />}
                        <p>{x.detalle}</p>
                        {bloqueo && (
                          <small>
                            <LockOutlined /> {bloqueo}
                          </small>
                        )}
                      </div>
                      <span className="parametros__valor">{textoDe(x)}</span>
                      <Tooltip title={bloqueo}>
                        <Button
                          aria-disabled={!!bloqueo}
                          aria-label={`Modificar ${x.nombre}`}
                          className={bloqueo ? 'apagado' : undefined}
                          onClick={() => !bloqueo && setEditando(x)}
                        >
                          Modificar
                        </Button>
                      </Tooltip>
                    </li>
                  );
                })}
              </ul>
            ),
          }))}
        />
      ) : (
        <EstadoVacio titulo="Sin resultados" detalle="Pruebe con otra palabra o quite un filtro." />
      )}
      {editando && <EditarParametro parametro={editando} alCerrar={() => setEditando(null)} />}
    </>
  );
}

function EditarParametro({
  parametro: x,
  alCerrar,
}: {
  parametro: Parametro;
  alCerrar: () => void;
}) {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification } = App.useApp();
  const guardar = useGuardarParametro();
  const [form] = Form.useForm<Valores>();
  const enviar = () => {
    const v = form.getFieldsValue(true) as Valores;
    guardar.mutate(
      {
        id: x.id,
        valor: v.valor as string | number | boolean,
        motivo: String(v.motivo ?? ''),
        usuario,
      },
      {
        onSuccess: (cambio) => {
          alCerrar();
          if (cambio)
            notification.success({
              message: 'Proceso Exitoso.',
              description: 'El cambio quedó en la bitácora.',
            });
          else
            notification.info({ message: 'Sin cambios', description: 'El parámetro quedó igual.' });
        },
        onError: (e) => e instanceof ErrorValidacion && mostrarErrores(form, e.errores),
      },
    );
  };
  return (
    <Modal
      open
      title="Modificar parámetro"
      onCancel={alCerrar}
      cancelText="Cancelar"
      okText="Guardar"
      okButtonProps={{ htmlType: 'submit', form: 'parametro', loading: guardar.isPending }}
    >
      <p className="texto-suave dialogo-registro__sub">{x.nombre}</p>
      <Form
        id="parametro"
        name="parametro"
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ valor: x.valor, motivo: '' }}
        onFinish={enviar}
      >
        <CamposFormulario
          form={form}
          valores={{}}
          campos={[
            {
              k: 'valor',
              t: x.tipo === 'si' ? 'Activado' : 'Valor',
              tipo: x.tipo,
              req: 1,
              ops: cfg?.opsParametro(x),
              ayuda: x.detalle,
              pend: x.pend,
            },
            {
              k: 'motivo',
              t: 'Motivo',
              tipo: 'area',
              req: 1,
              max: 500,
              ayuda: 'De 5 a 500 caracteres. Queda en la bitácora de cambios.',
            },
          ]}
        />
      </Form>
    </Modal>
  );
}
