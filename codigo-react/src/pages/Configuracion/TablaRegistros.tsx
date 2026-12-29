import {
  CheckOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  InfoCircleOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  AutoComplete,
  Button,
  Checkbox,
  Input,
  Select,
  Skeleton,
  Switch,
  Table,
  Tooltip,
  type TableColumnsType,
} from 'antd';
import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import '@/components/OrdenTabla/filaPlazo.css';
import {
  CFG_NOMBRES_FLUJO,
  CFG_TABLAS,
  type Campo,
  type ClavePrueba,
  type Registro,
  type Vista,
} from '@/domain/configuracion';
import { useCambiarEnLinea, useConfiguracion, useCopiarLunes } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import {
  DialogoEditar,
  DialogoEliminar,
  DialogoMotivo,
  DialogoPrueba,
  DialogoVer,
} from './DialogosRegistro';
import { CAMBIO_PENDIENTE } from './cambioPendiente';
import { EstadoFlujo } from './FichaRegistro';
import { AvisoPendiente } from './Pendiente';
import { useEstadoRegistro } from './useEstadoRegistro';
import './TablaRegistros.css';

type Dialogo =
  | { tipo: 'ver' | 'editar' | 'eliminar'; n: number }
  | { tipo: 'probar'; n: number; cual: ClavePrueba }
  | { tipo: 'nuevo' }
  | null;

/** Búsqueda, filtros y orden de cada tabla: se conservan al ir a un detalle y volver. */
const VISTAS = new Map<string, Vista>();

interface Props {
  tabla: string;
  padre?: number | null;
  /** Texto con el que se abre la búsqueda. */
  buscado?: string;
  /** Registro que se abre al entrar. */
  abierto?: number;
}

/**
 * Tabla de configuración. Todas usan las mismas piezas: búsqueda con sugerencias, filtros,
 * orden por columna y las acciones Ver, Editar y Eliminar. Lo que no se permite se muestra
 * apagado y explica por qué. Lo que está en uso no se borra: se deshabilita.
 */
export function TablaRegistros({ tabla: id, padre = null, buscado, abierto }: Props) {
  const cfg = useConfiguracion();
  const usuario = useUsuario();
  const navegar = useNavigate();
  const { notification } = App.useApp();
  const enLinea = useCambiarEnLinea();
  const copiar = useCopiarLunes();
  const [dialogo, setDialogo] = useState<Dialogo>(abierto ? { tipo: 'ver', n: abierto } : null);
  const estado = useEstadoRegistro(() => setDialogo(null));
  const clave = `${id}:${padre ?? ''}`;
  const [guardada, setGuardada] = useState<Partial<Vista>>(() => ({
    ...VISTAS.get(clave),
    ...(buscado === undefined ? {} : { q: buscado, pag: 1 }),
  }));
  if (!cfg) return <Skeleton active />;

  const t = CFG_TABLAS[id];
  const v: Vista = { ...cfg.vistaInicial(id), ...guardada };
  const cambiar = (x: Partial<Vista>) => {
    const nueva = { ...v, pag: 1, ...x };
    VISTAS.set(clave, nueva);
    setGuardada(nueva);
  };
  const filas = cfg.listar(id, v, padre);
  const sinNuevo = cfg.sinNuevo(id, padre);
  const elegido = dialogo && 'n' in dialogo ? cfg.registro(id, dialogo.n) : undefined;
  const hayFiltros = !!v.q || Object.values(v.filtros).some(Boolean);
  const cerrar = () => setDialogo(null);

  const celda = (c: Campo, r: Registro): ReactNode => {
    const texto = cfg.texto(id, c, r);
    if (c.enLinea && !cfg.aplica(c, r.v)) return <span className="texto-suave">No aplica</span>;
    if (c.enLinea)
      return (
        <Switch
          size="small"
          checked={!!r.v[c.k]}
          aria-label={`${cfg.titulo(id, r)}, ${c.t}`}
          onChange={(valor) =>
            enLinea.mutate(
              { tabla: id, n: r.n, campo: c.k, valor, usuario: usuario.id },
              {
                onSuccess: ({ pendiente }) =>
                  pendiente
                    ? notification.info(CAMBIO_PENDIENTE)
                    : notification.success({
                        message: 'Cambio guardado',
                        description: `«${cfg.titulo(id, r)}» se actualizó al instante.`,
                      }),
                onError: (e) =>
                  notification.warning({
                    message: 'No se guardó el cambio',
                    description: e.message,
                  }),
              },
            )
          }
        />
      );
    if (c.tipo === 'si')
      return r.v[c.k] ? (
        <span className="registros__si">
          <CheckOutlined /> Sí
        </span>
      ) : (
        <span className="texto-suave">No</span>
      );
    if (c.tipo === 'estado') return <EstadoFlujo estado={String(r.v[c.k])} />;
    if (c.sub)
      return (
        <>
          {texto}
          <small className="registros__sub">{String(r.v[c.sub])}</small>
        </>
      );
    return texto;
  };
  const orden = (k: string, nombre: string) => ({
    key: k,
    title: nombre,
    sorter: true,
    sortDirections: ['ascend' as const, 'descend' as const, 'ascend' as const],
    sortOrder: v.col === k ? (v.dir === 'asc' ? ('ascend' as const) : ('descend' as const)) : null,
    showSorterTooltip: { title: `Ordenar por ${nombre.toLowerCase()}` },
  });
  const accion = (
    dice: string,
    icono: ReactNode,
    r: Registro,
    hacer: () => void,
    motivo = '',
    peligro = false,
  ) => (
    <Tooltip title={motivo || dice}>
      <Button
        type="text"
        shape="circle"
        danger={peligro && !motivo}
        icon={icono}
        className={motivo ? 'apagado' : undefined}
        aria-disabled={!!motivo}
        aria-label={`${dice} ${cfg.titulo(id, r)}${motivo ? `. ${motivo}` : ''}`}
        onClick={() => !motivo && hacer()}
      />
    </Tooltip>
  );
  const columnas: TableColumnsType<Registro> = [
    ...cfg.columnas(id, padre).map((c) => ({
      ...orden(c.k, c.t),
      className: ['numero', 'decimal'].includes(c.tipo) ? 'registros__cifra' : undefined,
      render: (_: unknown, r: Registro) => celda(c, r),
    })),
    ...(t.estado
      ? [
          {
            ...orden('activo', 'Estado'),
            render: (_: unknown, r: Registro) => (
              <span className="registros__estado">
                <Switch
                  size="small"
                  checked={r.activo}
                  aria-label={`${cfg.titulo(id, r)}: ${r.activo ? 'activo' : 'inactivo'}`}
                  onChange={() => estado.cambiarActivo(id, r)}
                />
                {r.activo ? 'Activo' : 'Inactivo'}
              </span>
            ),
          },
        ]
      : []),
    {
      title: 'Acciones',
      key: 'acciones',
      align: 'right',
      fixed: 'right',
      render: (_, r) => (
        <span className="registros__acciones">
          {t.extra?.map(([cual, dice]) => (
            <span key={cual}>
              {accion(
                dice,
                cual === 'vista-direccion' ? <EyeOutlined /> : <PlayCircleOutlined />,
                r,
                () => setDialogo({ tipo: 'probar', n: r.n, cual }),
              )}
            </span>
          ))}
          {accion('Ver', <SearchOutlined />, r, () =>
            t.hijos ? navegar(`/configuracion/${id}/${r.n}`) : setDialogo({ tipo: 'ver', n: r.n }),
          )}
          {accion(
            'Editar',
            <EditOutlined />,
            r,
            () => setDialogo({ tipo: 'editar', n: r.n }),
            cfg.sinEditar(id),
          )}
          {accion(
            'Eliminar',
            <DeleteOutlined />,
            r,
            () => setDialogo({ tipo: 'eliminar', n: r.n }),
            cfg.sinEliminar(id, r),
            true,
          )}
        </span>
      ),
    },
  ];
  const nota = sinNuevo || t.irA?.[2];

  return (
    <>
      <AvisoPendiente texto={t.pend} />
      {t.aviso && (
        <Alert
          className="registros__aviso"
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={t.aviso}
        />
      )}
      <div className="registros__barra">
        <AutoComplete
          className="registros__buscar"
          value={v.q}
          onChange={(q: string) => cambiar({ q: q ?? '' })}
          options={cfg.sugerencias(id, v.q, padre, v).map((x) => ({
            value: x.texto,
            label: (
              <span className="sugerencia">
                {x.texto}
                <small>{x.detalle}</small>
              </span>
            ),
          }))}
        >
          <Input
            allowClear
            prefix={<SearchOutlined />}
            aria-label={`Buscar en ${t.nombre}`}
            placeholder="Buscar en la lista"
          />
        </AutoComplete>
        {t.selector && (
          <label className="registros__filtro">
            {t.campos.find((c) => c.k === t.selector)?.t}
            <Select
              showSearch
              value={v.selector}
              options={CFG_NOMBRES_FLUJO.map((x) => ({ value: x, label: x }))}
              onChange={(selector) => cambiar({ selector, filtros: {} })}
            />
          </label>
        )}
        {cfg.filtros(id).map(([k, nombre]) => (
          <label key={k} className="registros__filtro">
            {nombre}
            <Select
              showSearch
              value={v.filtros[k] ?? ''}
              options={[
                { value: '', label: 'Todos' },
                ...cfg.opcionesFiltro(id, k, padre).map((x) => ({ value: x, label: x })),
              ]}
              onChange={(x) => cambiar({ filtros: { ...v.filtros, [k]: x } })}
            />
          </label>
        ))}
        {t.casillas?.map(([k, nombre]) => (
          <Checkbox
            key={k}
            checked={!!v.casillas[k]}
            onChange={(e) => cambiar({ casillas: { ...v.casillas, [k]: e.target.checked } })}
          >
            {nombre}
          </Checkbox>
        ))}
        <span className="registros__botones">
          <Button
            type="link"
            onClick={() => cambiar({ q: '', filtros: {}, casillas: cfg.vistaInicial(id).casillas })}
          >
            Limpiar
          </Button>
          {t.copiar && padre !== null && (
            <Button
              icon={<CopyOutlined />}
              loading={copiar.isPending}
              onClick={() =>
                copiar.mutate(
                  { padre, usuario: usuario.id },
                  {
                    onSuccess: () =>
                      notification.success({
                        message: 'Horario copiado',
                        description: 'Martes a viernes quedaron con las franjas del lunes.',
                      }),
                    onError: (e) =>
                      notification.warning({
                        message: 'El lunes no tiene franjas',
                        description: e.message,
                      }),
                  },
                )
              }
            >
              {t.copiar}
            </Button>
          )}
          {t.nuevo && !sinNuevo && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() =>
                t.irA ? navegar(`/configuracion/${t.irA[0]}`) : setDialogo({ tipo: 'nuevo' })
              }
            >
              {t.nuevo}
            </Button>
          )}
        </span>
      </div>
      {nota && <p className="texto-suave registros__nota">{nota}</p>}
      <Table<Registro>
        rowKey="n"
        dataSource={filas}
        columns={columnas}
        scroll={{ x: 'max-content' }}
        rowClassName={(r) => (t.estado && !r.activo ? 'registros__fila--inactiva' : '')}
        onChange={(pag, _, s, { action }) => {
          const x = Array.isArray(s) ? s[0] : s;
          if (action === 'sort')
            cambiar({ col: String(x.columnKey), dir: x.order === 'descend' ? 'desc' : 'asc' });
          else
            cambiar({
              pag: pag.pageSize === v.por ? (pag.current ?? 1) : 1,
              por: pag.pageSize ?? v.por,
            });
        }}
        pagination={{
          current: v.pag,
          pageSize: v.por,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 30, 40, 50, 100],
          showTotal: (total, [a, b]) => `${a}–${b} de ${total} registros`,
        }}
        locale={{
          emptyText: hayFiltros ? (
            <EstadoVacio
              titulo="Sin resultados"
              detalle="Pruebe con otra palabra o quite un filtro."
            />
          ) : (
            <EstadoVacio
              titulo="Todavía no hay registros"
              detalle={
                t.nuevo && !sinNuevo
                  ? `Use «${t.nuevo}» para agregar el primero.`
                  : 'Aparecerán aquí cuando existan.'
              }
            />
          ),
        }}
      />
      {dialogo?.tipo === 'ver' && elegido && (
        <DialogoVer
          tabla={id}
          registro={elegido}
          alCerrar={cerrar}
          alEditar={() => setDialogo({ tipo: 'editar', n: elegido.n })}
          alMover={(x) => estado.transitar(id, elegido, x)}
        />
      )}
      {(dialogo?.tipo === 'nuevo' || (dialogo?.tipo === 'editar' && elegido)) && (
        <DialogoEditar
          tabla={id}
          registro={elegido ?? null}
          padre={padre}
          selector={v.selector}
          alCerrar={cerrar}
          alGuardar={(r, nuevo) => nuevo && cambiar({ pag: cfg.paginaDe(id, v, padre, r.n) })}
        />
      )}
      {dialogo?.tipo === 'eliminar' && elegido && (
        <DialogoEliminar
          tabla={id}
          registro={elegido}
          alCerrar={cerrar}
          alDeshabilitar={() => estado.cambiarActivo(id, elegido)}
        />
      )}
      {dialogo?.tipo === 'probar' && elegido && (
        <DialogoPrueba tabla={id} registro={elegido} cual={dialogo.cual} alCerrar={cerrar} />
      )}
      {estado.motivo && (
        <DialogoMotivo
          pedido={estado.motivo}
          ocupado={estado.ocupado}
          alCerrar={estado.cancelarMotivo}
        />
      )}
    </>
  );
}
