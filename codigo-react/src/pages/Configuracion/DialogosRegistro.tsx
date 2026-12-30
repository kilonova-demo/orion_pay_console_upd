import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Form, Input, Modal } from 'antd';
import {
  CFG_PRUEBAS,
  CFG_TABLAS,
  type ClavePrueba,
  type Registro,
  type Transicion,
  type Valores,
} from '@/domain/configuracion';
import {
  useConfiguracion,
  useEliminarRegistro,
  useGuardarRegistro,
  useProbarRegla,
} from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import { CAMBIO_PENDIENTE } from './cambioPendiente';
import { CamposFormulario, limpiarDependientes, mostrarErrores } from './CamposFormulario';
import { BotonesFlujo, FichaRegistro } from './FichaRegistro';
import { AvisoPendiente } from './Pendiente';
import type { PedidoMotivo } from './useEstadoRegistro';
import './DialogosRegistro.css';

interface Base {
  tabla: string;
  registro: Registro;
  alCerrar: () => void;
}
const ANCHO = '48rem';

/** Tabla · Activo · En uso */
export function useSubtitulo() {
  const cfg = useConfiguracion();
  return (tabla: string, r: Registro) => {
    const t = CFG_TABLAS[tabla];
    return [
      t.nombre,
      t.estado && (r.activo ? 'Activo' : 'Inactivo'),
      t.estado && cfg?.enUso(tabla, r) && 'En uso',
    ]
      .filter(Boolean)
      .join(' · ');
  };
}

export function DialogoVer({
  tabla,
  registro,
  alCerrar,
  alEditar,
  alMover,
}: Base & { alEditar: () => void; alMover: (t: Transicion) => void }) {
  const cfg = useConfiguracion();
  const subtitulo = useSubtitulo();
  if (!cfg) return null;
  return (
    <Modal
      open
      width={ANCHO}
      title={cfg.titulo(tabla, registro)}
      onCancel={alCerrar}
      footer={
        <>
          <Button onClick={alCerrar}>Cerrar</Button>
          <BotonesFlujo tabla={tabla} registro={registro} alMover={alMover} />
          {!cfg.sinEditar(tabla, registro) && (
            <Button type="primary" icon={<EditOutlined />} onClick={alEditar}>
              Editar
            </Button>
          )}
        </>
      }
    >
      <p className="texto-suave dialogo-registro__sub">{subtitulo(tabla, registro)}</p>
      <FichaRegistro tabla={tabla} registro={registro} />
    </Modal>
  );
}

/** Nuevo y Editar usan el mismo formulario. */
export function DialogoEditar({
  tabla,
  registro: r,
  padre,
  selector,
  iniciales,
  alCerrar,
  alGuardar,
}: {
  tabla: string;
  registro: Registro | null;
  padre: number | null;
  selector?: string;
  iniciales?: Valores;
  alCerrar: () => void;
  alGuardar?: (r: Registro, nuevo: boolean) => void;
}) {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification, modal } = App.useApp();
  const guardar = useGuardarRegistro();
  const [form] = Form.useForm<Valores>();
  const observados = Form.useWatch([], { form, preserve: true }) as Valores | undefined;
  if (!cfg) return null;
  const t = CFG_TABLAS[tabla];
  const partida = r ? r.v : { ...cfg.nuevo(tabla, { p: padre, selector }), ...iniciales };
  const valores = { ...partida, ...observados };
  const campos = cfg.camposForm(tabla, valores, padre, r?.n ?? null);
  const corrige = !r && !!partida.corrige;
  const salir = () => {
    const ahora = { ...partida, ...form.getFieldsValue(true) };
    if (JSON.stringify(ahora) === JSON.stringify(partida)) return alCerrar();
    modal.confirm({
      title: '¿Desea salir sin guardar los cambios?',
      okText: 'Salir sin guardar',
      cancelText: 'Seguir editando',
      okButtonProps: { danger: true },
      onOk: alCerrar,
    });
  };
  const enviar = () =>
    guardar.mutate(
      {
        tabla,
        n: r?.n ?? null,
        valores: { ...partida, ...form.getFieldsValue(true) },
        padre,
        usuario,
      },
      {
        onSuccess: ({ registro, cambios, nuevo, pendiente }) => {
          const titulo = cfg.titulo(tabla, registro);
          alCerrar();
          if (pendiente) return notification.info(CAMBIO_PENDIENTE);
          alGuardar?.(registro, nuevo);
          if (nuevo)
            notification.success({
              message: 'Proceso Exitoso.',
              description: `«${titulo}» ya aparece en la lista.`,
            });
          else if (!cambios.length)
            notification.info({ message: 'Sin cambios', description: 'El registro quedó igual.' });
          else
            notification.success({
              message: 'Proceso Exitoso.',
              description: `${cambios.length === 1 ? 'Cambió' : 'Cambiaron'} ${cambios.join(', ').toLowerCase()}.`,
            });
        },
        onError: (e) => e instanceof ErrorValidacion && mostrarErrores(form, e.errores),
      },
    );
  return (
    <Modal
      open
      width={t.amplio ? '64rem' : ANCHO}
      title={
        r
          ? `Editar ${cfg.titulo(tabla, r)}`
          : corrige
            ? `Corregir ${cfg.frase(tabla, { v: partida })}`
            : t.nuevo
      }
      onCancel={salir}
      cancelText="Descartar"
      okText={r ? 'Guardar cambios' : t.irA ? 'Crear tercero' : 'Guardar'}
      okButtonProps={{ htmlType: 'submit', form: 'registro', loading: guardar.isPending }}
      destroyOnHidden
    >
      <p className="texto-suave dialogo-registro__sub">{t.nombre}</p>
      <Form
        id="registro"
        name="registro"
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={partida}
        onValuesChange={(cambios: Valores) => {
          limpiarDependientes(form, campos, cambios);
          const [k] = Object.keys(cambios);
          const v = { ...partida, ...(form.getFieldsValue(true) as Valores) };
          form.setFieldsValue(cfg.proponer(tabla, k, v, padre, r?.n ?? null));
        }}
        onFinish={enviar}
      >
        <CamposFormulario
          form={form}
          campos={campos}
          valores={valores}
          editando={!!r}
          tabla={tabla}
          n={r?.n ?? null}
          calculado={cfg.completar(tabla, valores, padre)}
        />
      </Form>
    </Modal>
  );
}

export function DialogoEliminar({
  tabla,
  registro: r,
  alCerrar,
  alDeshabilitar,
}: Base & { alDeshabilitar: () => void }) {
  const cfg = useConfiguracion();
  const { notification } = App.useApp();
  const eliminar = useEliminarRegistro();
  const { id: usuario } = useUsuario();
  if (!cfg) return null;
  const titulo = cfg.titulo(tabla, r);
  const t = CFG_TABLAS[tabla];
  if (cfg.enUso(tabla, r))
    return (
      <Modal
        open
        title={`No se puede eliminar ${titulo}`}
        onCancel={alCerrar}
        cancelText="Cancelar"
        okText="Inactivar"
        footer={(_, { OkBtn, CancelBtn }) => (
          <>
            <CancelBtn />
            {!!t.estado && r.activo && <OkBtn />}
          </>
        )}
        onOk={alDeshabilitar}
      >
        <Alert
          type="info"
          showIcon
          icon={<WarningOutlined />}
          message={cfg.textoUso(tabla, r)}
          description={
            t.estado
              ? 'Inactívelo si ya no debe usarse: deja de aparecer en las listas y se conserva en el historial.'
              : 'Otros registros lo usan. Cámbielos antes de eliminarlo.'
          }
        />
      </Modal>
    );
  return (
    <Modal
      open
      title={`¿Desea eliminar ${cfg.frase(tabla, r)}?`}
      onCancel={alCerrar}
      cancelText="Cancelar"
      okText="Eliminar"
      okButtonProps={{ danger: true, icon: <DeleteOutlined />, loading: eliminar.isPending }}
      onOk={() =>
        eliminar.mutate(
          { tabla, n: r.n, usuario },
          {
            onSuccess: () => {
              alCerrar();
              notification.success({
                message: 'Proceso Exitoso.',
                description: `«${titulo}» ya no está en la lista.`,
              });
            },
          },
        )
      }
    >
      <p>
        Se eliminará <strong>{titulo}</strong> de {t.nombre.toLowerCase()}. Esta acción no se puede
        deshacer.
      </p>
    </Modal>
  );
}

export function DialogoMotivo({
  pedido,
  ocupado,
  alCerrar,
}: {
  pedido: PedidoMotivo;
  ocupado: boolean;
  alCerrar: () => void;
}) {
  const [form] = Form.useForm<{ motivo: string }>();
  return (
    <Modal
      open
      title={pedido.titulo}
      onCancel={alCerrar}
      cancelText="Cancelar"
      okText={pedido.verbo}
      okButtonProps={{ htmlType: 'submit', form: 'motivo', loading: ocupado }}
    >
      <p className="texto-suave dialogo-registro__sub">{pedido.detalle}</p>
      <Form
        id="motivo"
        name="motivo"
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={({ motivo }) => pedido.confirmar(motivo.trim())}
      >
        <Form.Item
          name="motivo"
          label={pedido.etiqueta ?? 'Motivo'}
          extra={pedido.ayuda ?? 'De 5 a 500 caracteres. Queda en el historial.'}
          rules={[
            {
              required: true,
              whitespace: true,
              min: 5,
              max: 500,
              message: 'Escriba el motivo, de 5 a 500 caracteres.',
            },
          ]}
        >
          <Input.TextArea rows={3} maxLength={500} autoFocus />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/** Prueba una regla con datos sueltos. No guarda nada. */
export function DialogoPrueba({
  cual,
  tabla,
  registro: r,
  alCerrar,
}: Base & { cual: ClavePrueba }) {
  const cfg = useConfiguracion();
  const probar = useProbarRegla();
  const prueba = CFG_PRUEBAS[cual];
  const [form] = Form.useForm<Valores>();
  const partida = Object.fromEntries(prueba.campos.map((c) => [c.k, c.inicial ?? '']));
  const valores = {
    ...partida,
    ...(Form.useWatch([], form) as Valores | undefined),
  };
  if (!cfg) return null;
  const res = probar.data;
  return (
    <Modal
      open
      width={ANCHO}
      title={prueba.titulo}
      onCancel={alCerrar}
      cancelText="Cerrar"
      okText={prueba.boton}
      okButtonProps={{ htmlType: 'submit', form: 'prueba', loading: probar.isPending }}
    >
      <p className="texto-suave dialogo-registro__sub">{cfg.titulo(tabla, r)}</p>
      <AvisoPendiente texto={prueba.pend} />
      <p className="texto-suave dialogo-registro__sub">{prueba.nota}</p>
      <Form
        id="prueba"
        name="prueba"
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={partida}
        onFinish={() => {
          form.setFields(prueba.campos.map((c) => ({ name: c.k, errors: [] })));
          probar.mutate(
            { cual, n: r.n, valores: form.getFieldsValue(true) as Valores },
            { onError: (e) => e instanceof ErrorValidacion && mostrarErrores(form, e.errores) },
          );
        }}
      >
        <CamposFormulario
          form={form}
          campos={prueba.campos}
          valores={valores}
          paisAsistente={paisConAsistente(cfg, r.v.pais)}
          opciones={(c) =>
            cual === 'vista-direccion' && c.k === 'ciudad' ? cfg.ciudadesDe(r.v.pais) : undefined
          }
        />
      </Form>
      {res && (
        <Alert
          role="status"
          type={res.ok ? 'success' : 'error'}
          showIcon
          icon={res.ok ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
          message={res.titulo}
          description={res.lineas.map((l) => (
            <p key={l}>{l}</p>
          ))}
        />
      )}
    </Modal>
  );
}

/** El asistente existe hoy solo para Colombia y se apaga en Parámetros generales. */
export const paisConAsistente = (
  cfg: NonNullable<ReturnType<typeof useConfiguracion>>,
  pais: unknown,
) =>
  cfg.parametro('asistenteDir').valor &&
  cfg
    .registros('direccion')
    .some((x) => x.activo && x.v.pais === pais && x.v.asistente === 'Colombia (DIAN)')
    ? String(pais)
    : undefined;
