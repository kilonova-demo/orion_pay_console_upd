import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Descriptions,
  Form,
  Input,
  Modal,
  Switch,
  Table,
  Timeline,
  Tooltip,
  type TableColumnsType,
} from 'antd';
import { useState } from 'react';
import type { Catalogo, RegistroCatalogo } from '@/domain/configuracion';
import { hora, llano } from '@/domain/formato';
import {
  useCambiarEstadoRegistro,
  useCatalogos,
  useEliminarRegistro,
  useGuardarRegistro,
  useRegistros,
} from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { ErrorValidacion } from '@/services/pagosApi';

type Dialogo =
  { tipo: 'ver' | 'editar' | 'eliminar'; registro: RegistroCatalogo } | { tipo: 'nuevo' } | null;

/**
 * Tabla de configuración con las acciones homologadas (Iniciativas parte 2, 21-dic-2026):
 * Ver (lupa), Editar (lápiz) y Eliminar (papelera, con confirmación). Lo que ya se usó no se
 * borra: se deshabilita con el interruptor, que se guarda al instante y queda en el historial.
 */
export function TablaRegistros({ catalogo, nota }: { catalogo: Catalogo; nota: string }) {
  const { data, isPending } = useRegistros(catalogo.id);
  const usuario = useUsuario();
  const { notification } = App.useApp();
  const estado = useCambiarEstadoRegistro();
  const [q, setQ] = useState('');
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const columnas = data?.columnas ?? [];
  const titulo = (r: RegistroCatalogo) => r.valores[0] || `Registro ${r.n}`;
  const filas = (data?.registros ?? []).filter((r) =>
    llano(r.valores.join(' ')).includes(llano(q.trim())),
  );

  const cambiarEstado = (r: RegistroCatalogo, activo: boolean) =>
    estado.mutate(
      { catalogo: catalogo.id, n: r.n, activo, usuario: usuario.id },
      {
        onSuccess: () => {
          setDialogo(null);
          notification.success({
            message: activo ? 'Registro activo' : 'Registro deshabilitado',
            description: `«${titulo(r)}» ${activo ? 'vuelve a aparecer' : 'ya no aparece'} en las listas. El cambio se guardó al instante.`,
          });
        },
      },
    );

  const tabla: TableColumnsType<RegistroCatalogo> = [
    ...columnas.map((title, i) => ({
      key: title,
      title,
      render: (_: unknown, r: RegistroCatalogo) => r.valores[i],
    })),
    {
      title: 'Estado',
      key: 'estado',
      render: (_, r) => (
        <span className="registros__estado">
          <Switch
            size="small"
            checked={r.activo}
            aria-label={`${titulo(r)}: ${r.activo ? 'activo' : 'inactivo'}`}
            onChange={(v) => cambiarEstado(r, v)}
          />
          {r.activo ? 'Activo' : 'Inactivo'}
        </span>
      ),
    },
    {
      title: 'Acciones',
      key: 'acciones',
      align: 'right',
      fixed: 'right',
      render: (_, r) => (
        <span className="registros__acciones">
          <Tooltip title="Ver">
            <Button
              type="text"
              shape="circle"
              icon={<SearchOutlined />}
              aria-label={`Ver ${titulo(r)}`}
              onClick={() => setDialogo({ tipo: 'ver', registro: r })}
            />
          </Tooltip>
          <Tooltip title="Editar">
            <Button
              type="text"
              shape="circle"
              icon={<EditOutlined />}
              aria-label={`Editar ${titulo(r)}`}
              onClick={() => setDialogo({ tipo: 'editar', registro: r })}
            />
          </Tooltip>
          <Tooltip title="Eliminar">
            <Button
              type="text"
              shape="circle"
              danger
              icon={<DeleteOutlined />}
              aria-label={`Eliminar ${titulo(r)}`}
              onClick={() => setDialogo({ tipo: 'eliminar', registro: r })}
            />
          </Tooltip>
        </span>
      ),
    },
  ];

  return (
    <>
      <div className="catalogo__barra">
        <Input
          allowClear
          className="catalogo__buscar"
          prefix={<SearchOutlined />}
          aria-label={`Buscar en ${catalogo.nombre}`}
          placeholder="Buscar en la lista"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <p>{nota}</p>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setDialogo({ tipo: 'nuevo' })}
        >
          Nuevo registro
        </Button>
      </div>
      <Table<RegistroCatalogo>
        loading={isPending}
        rowKey="n"
        dataSource={filas}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={tabla}
        rowClassName={(r) => (r.activo ? '' : 'registros__fila--inactiva')}
      />
      {dialogo?.tipo === 'ver' && (
        <VerRegistro
          catalogo={catalogo}
          columnas={columnas}
          registro={dialogo.registro}
          alEditar={() => setDialogo({ tipo: 'editar', registro: dialogo.registro })}
          alCerrar={() => setDialogo(null)}
        />
      )}
      {(dialogo?.tipo === 'editar' || dialogo?.tipo === 'nuevo') && (
        <EditarRegistro
          catalogo={catalogo}
          columnas={columnas}
          registro={dialogo.tipo === 'editar' ? dialogo.registro : null}
          alCerrar={() => setDialogo(null)}
        />
      )}
      {dialogo?.tipo === 'eliminar' && (
        <EliminarRegistro
          catalogo={catalogo}
          registro={dialogo.registro}
          titulo={titulo(dialogo.registro)}
          deshabilitando={estado.isPending}
          alDeshabilitar={() => cambiarEstado(dialogo.registro, false)}
          alCerrar={() => setDialogo(null)}
        />
      )}
    </>
  );
}

function VerRegistro({
  catalogo,
  columnas,
  registro: r,
  alEditar,
  alCerrar,
}: {
  catalogo: Catalogo;
  columnas: string[];
  registro: RegistroCatalogo;
  alEditar: () => void;
  alCerrar: () => void;
}) {
  const { nombreDe } = useCatalogos();
  return (
    <Modal
      open
      title={r.valores[0]}
      onCancel={alCerrar}
      footer={[
        <Button key="cerrar" onClick={alCerrar}>
          Cerrar
        </Button>,
        <Button key="editar" type="primary" icon={<EditOutlined />} onClick={alEditar}>
          Editar
        </Button>,
      ]}
    >
      <p className="texto-suave">
        {catalogo.nombre} · {r.activo ? 'Activo' : 'Inactivo'}
        {r.usado ? ' · En uso' : ''}
      </p>
      <Descriptions
        column={1}
        size="small"
        items={columnas.map((c, i) => ({ key: c, label: c, children: r.valores[i] }))}
      />
      <h3 className="registros__subtitulo">Historial de cambios</h3>
      <Timeline
        items={[...r.hist].reverse().map((h, i) => ({
          key: i,
          color: h.u === 'sistema' ? 'gray' : 'blue',
          children: (
            <>
              <strong>{h.a}</strong> · {hora(h.h)}
              <small className="registros__quien">{nombreDe(h.u)}</small>
              {h.d && <p>{h.d}</p>}
            </>
          ),
        }))}
      />
    </Modal>
  );
}

function EditarRegistro({
  catalogo,
  columnas,
  registro: r,
  alCerrar,
}: {
  catalogo: Catalogo;
  columnas: string[];
  registro: RegistroCatalogo | null;
  alCerrar: () => void;
}) {
  const usuario = useUsuario();
  const { notification } = App.useApp();
  const guardar = useGuardarRegistro();
  const [form] = Form.useForm<Record<string, string>>();
  const iniciales = Object.fromEntries(columnas.map((_, i) => [`c${i}`, r?.valores[i] ?? '']));

  const enviar = (v: Record<string, string>) =>
    guardar.mutate(
      {
        catalogo: catalogo.id,
        n: r?.n ?? null,
        valores: columnas.map((_, i) => v[`c${i}`] ?? ''),
        usuario: usuario.id,
      },
      {
        onSuccess: (cambios) => {
          alCerrar();
          if (!r)
            return notification.success({
              message: 'Registro creado',
              description: `«${v.c0.trim()}» ya aparece en la lista.`,
            });
          if (!cambios.length)
            return notification.info({
              message: 'Sin cambios',
              description: 'El registro quedó igual.',
            });
          return notification.success({
            message: 'Cambios guardados',
            description: `${cambios.length === 1 ? 'Cambió' : 'Cambiaron'} ${cambios.join(', ').toLowerCase()}.`,
          });
        },
        onError: (e) => {
          if (e instanceof ErrorValidacion)
            form.setFields(Object.entries(e.errores).map(([name, m]) => ({ name, errors: [m] })));
        },
      },
    );

  return (
    <Modal
      open
      title={r ? `Editar ${r.valores[0]}` : 'Nuevo registro'}
      onCancel={alCerrar}
      okText={r ? 'Guardar cambios' : 'Crear registro'}
      cancelText="Descartar"
      okButtonProps={{ htmlType: 'submit', form: 'form-registro', loading: guardar.isPending }}
      destroyOnHidden
    >
      <p className="texto-suave">{catalogo.nombre}</p>
      <Form
        id="form-registro"
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={iniciales}
        onFinish={enviar}
        className="registros__campos"
      >
        {columnas.map((c, i) => (
          <Form.Item key={c} name={`c${i}`} label={c}>
            <Input maxLength={120} autoFocus={i === 0} />
          </Form.Item>
        ))}
      </Form>
    </Modal>
  );
}

function EliminarRegistro({
  catalogo,
  registro: r,
  titulo,
  deshabilitando,
  alDeshabilitar,
  alCerrar,
}: {
  catalogo: Catalogo;
  registro: RegistroCatalogo;
  titulo: string;
  deshabilitando: boolean;
  alDeshabilitar: () => void;
  alCerrar: () => void;
}) {
  const { notification } = App.useApp();
  const eliminar = useEliminarRegistro();
  if (r.usado)
    return (
      <Modal
        open
        title={`No se puede eliminar ${titulo}`}
        onCancel={alCerrar}
        cancelText="Cancelar"
        okText="Deshabilitar"
        okButtonProps={{ hidden: !r.activo, loading: deshabilitando }}
        onOk={alDeshabilitar}
      >
        <Alert
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          message="Este registro ya se usó"
          description="Hay operaciones que lo usan y deben conservarlo para su trazabilidad. Puede deshabilitarlo: deja de aparecer en las listas, pero sigue en el historial."
        />
      </Modal>
    );
  return (
    <Modal
      open
      title={`¿Eliminar ${titulo}?`}
      onCancel={alCerrar}
      cancelText="Cancelar"
      okText="Eliminar"
      okButtonProps={{ danger: true, icon: <DeleteOutlined />, loading: eliminar.isPending }}
      onOk={() =>
        eliminar.mutate(
          { catalogo: catalogo.id, n: r.n },
          {
            onSuccess: () => {
              alCerrar();
              notification.success({
                message: 'Registro eliminado',
                description: `«${titulo}» ya no está en la lista.`,
              });
            },
          },
        )
      }
    >
      <p>
        Se eliminará <strong>{titulo}</strong> de {catalogo.nombre.toLowerCase()}. Esta acción no se
        puede deshacer.
      </p>
    </Modal>
  );
}
