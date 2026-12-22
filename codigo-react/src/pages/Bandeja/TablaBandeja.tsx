import {
  CheckOutlined,
  CloseOutlined,
  CommentOutlined,
  InfoCircleOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Button, Checkbox, Input, Modal, Select, Table, type TableColumnsType } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { AccionOperacion } from '@/components/AccionOperacion/AccionOperacion';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { columnaOrdenable, ordenDesde } from '@/components/OrdenTabla/ordenTabla';
import { dinero, llano, plural } from '@/domain/formato';
import { ETAPAS, NIVELES } from '@/domain/parametros';
import { cierreDe, debeJustificar, ORDEN_INICIAL, ordenarPor } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import { useCerrarVarias } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import type { Cierre, OperacionVista, OrdenColumna } from '@/types/pagos';

/*
 * La cola de la persona (pedido del 22-dic-2026). Son muchas operaciones, así que:
 * filtros por proveedor, negocio, tipo, etapa y alerta; agrupación con total por grupo;
 * cierre en bloque (una a una, por grupo o todas) y flechas de orden en los encabezados.
 */

interface FiltrosBandeja {
  q: string;
  proveedor: string;
  negocio: string;
  tipo: string;
  etapa: string;
  alerta: string;
}
type Agrupar = '' | 'proveedor' | 'negocio' | 'tipo' | 'etapa';
const SIN_FILTROS: FiltrosBandeja = {
  q: '',
  proveedor: '',
  negocio: '',
  tipo: '',
  etapa: '',
  alerta: '',
};

/** Clave y nombre de cada operación según el campo por el que se agrupa o filtra. */
const CLAVE: Record<Exclude<Agrupar, ''>, (o: OperacionVista) => [string, string]> = {
  proveedor: (o) => [o.proveedor, o.proveedorNombre],
  negocio: (o) => [o.negocio, o.negocioNombre],
  tipo: (o) => [o.tipo, tipoDe(o).nombre],
  etapa: (o) => [o.etapa, ETAPAS[o.etapa].singular],
};
const ALERTAS: [string, string][] = [
  ['vencida', 'Vencidas'],
  ...([3, 2, 1, 0] as const).map((n): [string, string] => [String(n), NIVELES[n].nombre]),
];
const CIERRES: Record<Cierre, string> = {
  autorizar: 'Autorizar',
  enviar: 'Enviar a la siguiente etapa',
  pagar: 'Confirmar el pago',
};

interface Grupo {
  key: string;
  grupo: true;
  titulo: string;
  total: number;
  cerrables: number;
  children: OperacionVista[];
}
type Fila = OperacionVista | Grupo;
const esGrupo = (f: Fila): f is Grupo => 'grupo' in f;

export function TablaBandeja({ cola }: { cola: OperacionVista[] }) {
  const usuario = useUsuario();
  const { verOperacion, fijarRecorrido } = usePaneles();
  const { reciente } = useTiempoReal();
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [agrupar, setAgrupar] = useState<Agrupar>('');
  const [orden, setOrden] = useState<OrdenColumna>(ORDEN_INICIAL);
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);

  const puedePagar = usuario.puede('pagar');
  const cierre = (o: OperacionVista) => cierreDe(o, usuario.id, puedePagar);
  const hayFiltros = Object.values(filtros).some(Boolean);

  const visibles = useMemo(() => {
    const q = llano(filtros.q.trim());
    const f = filtros;
    const l = cola.filter(
      (o) =>
        (!f.proveedor || o.proveedor === f.proveedor) &&
        (!f.negocio || o.negocio === f.negocio) &&
        (!f.tipo || o.tipo === f.tipo) &&
        (!f.etapa || o.etapa === f.etapa) &&
        (!f.alerta ||
          (f.alerta === 'vencida' ? debeJustificar(o) : o.plazo.nivel === Number(f.alerta))) &&
        (!q ||
          llano(
            `${o.id} ${o.proveedorNombre} ${o.prefijo}-${o.numero} ${o.lineas[0].desc}`,
          ).includes(q)),
    );
    return ordenarPor(l, orden);
  }, [cola, filtros, orden]);

  // Agrupadas, cada grupo es una fila que contiene a sus operaciones
  const filas: Fila[] = useMemo(() => {
    if (!agrupar) return visibles;
    const grupos = new Map<string, Grupo>();
    visibles.forEach((o) => {
      const [k, titulo] = CLAVE[agrupar](o);
      const g = grupos.get(k) ?? {
        key: `grupo:${k}`,
        grupo: true as const,
        titulo,
        total: 0,
        cerrables: 0,
        children: [],
      };
      g.children.push(o);
      g.total += o.valor;
      if (cierreDe(o, usuario.id, puedePagar)) g.cerrables += 1;
      grupos.set(k, g);
    });
    return [...grupos.values()];
  }, [visibles, agrupar, usuario.id, puedePagar]);

  // Anterior y Siguiente del detalle siguen el orden en pantalla
  const enPantalla = useMemo(
    () => filas.flatMap((f) => (esGrupo(f) ? f.children : [f])).map((o) => o.id),
    [filas],
  );
  useEffect(() => fijarRecorrido(enPantalla), [enPantalla, fijarRecorrido]);

  const cerrables = cola.filter(cierre);
  const vigentes = elegidas.filter((id) => cerrables.some((o) => o.id === id));
  const aCerrar = visibles.filter(cierre).map((o) => o.id);
  const marcadas = aCerrar.filter((id) => vigentes.includes(id)).length;
  const suma = cerrables.filter((o) => vigentes.includes(o.id)).reduce((s, o) => s + o.valor, 0);

  const opciones = (campo: Exclude<Agrupar, ''>) =>
    [...new Map(cola.map(CLAVE[campo])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1], 'es'))
      .map(([value, label]) => ({ value, label }));
  const filtro = (
    campo: keyof FiltrosBandeja,
    etiqueta: string,
    ops: { value: string; label: string }[],
    todos = 'Todos',
  ) => (
    <label className="bandeja__filtro">
      {etiqueta}
      <Select
        value={filtros[campo]}
        onChange={(v) => setFiltros({ ...filtros, [campo]: v })}
        popupMatchSelectWidth={false}
        options={[{ value: '', label: todos }, ...ops]}
      />
    </label>
  );

  // La primera columna ocupa toda la fila de grupo; las demás se ocultan en esa fila
  const enGrupo = (primera = false) => ({
    onCell: (f: Fila) => (esGrupo(f) ? { colSpan: primera ? 6 : 0 } : {}),
  });
  const columnas: TableColumnsType<Fila> = [
    {
      title: 'Plazo',
      ...columnaOrdenable('plazo', orden, 'Plazo'),
      width: 180,
      ...enGrupo(true),
      render: (_, f) =>
        esGrupo(f) ? (
          <span className="bandeja__grupo">
            <strong>{f.titulo}</strong>
            <span>
              {plural(f.children.length, 'operación', 'operaciones')} · {dinero(f.total)}
              {f.cerrables > 0 && ` · ${plural(f.cerrables, 'lista', 'listas')} para cerrar`}
            </span>
          </span>
        ) : (
          <IndicadorPlazo operacion={f} barra />
        ),
    },
    {
      title: 'Operación',
      ...columnaOrdenable('operacion', orden, 'Operación'),
      ...enGrupo(),
      render: (_, o) =>
        !esGrupo(o) && (
          <>
            <Button type="link" onClick={() => verOperacion(o.id, enPantalla)}>
              {o.id}
            </Button>
            <small>{o.lineas[0].desc}</small>
            <small className="tipo-operacion">{tipoDe(o).nombre}</small>
            {debeJustificar(o) && (
              <p className="bandeja__motivo bandeja__motivo--vencida">
                <CommentOutlined /> Vencida: explique el motivo al continuar
              </p>
            )}
            {o.listas.resultado === 'posible' && (
              <p className="bandeja__motivo bandeja__motivo--listas">
                <SafetyCertificateOutlined /> Posible coincidencia en listas cautelares
              </p>
            )}
            {o.etapa === 'devuelta' && (
              <p className="bandeja__motivo">
                <RollbackOutlined /> {o.motivo}
              </p>
            )}
          </>
        ),
    },
    {
      title: 'Proveedor',
      ...columnaOrdenable('proveedor', orden, 'Proveedor'),
      ...enGrupo(),
      render: (_, o) =>
        !esGrupo(o) && (
          <>
            {o.proveedorNombre}
            <small>{o.negocioNombre}</small>
          </>
        ),
    },
    {
      title: 'Etapa',
      ...columnaOrdenable('etapa', orden, 'Etapa'),
      ...enGrupo(),
      render: (_, o) => !esGrupo(o) && <EtiquetaEtapa etapa={o.etapa} />,
    },
    {
      title: 'Valor neto',
      ...columnaOrdenable('valor', orden, 'Valor neto'),
      ...enGrupo(),
      align: 'right',
      render: (_, o) => !esGrupo(o) && <span className="bandeja__valor">{dinero(o.valor)}</span>,
    },
    {
      title: 'Acciones',
      key: 'acciones',
      align: 'right',
      ...enGrupo(),
      render: (_, o) => !esGrupo(o) && <AccionOperacion operacion={o} />,
    },
  ];

  return (
    <>
      <div className="bandeja__filtros" role="search" aria-label="Filtrar su bandeja">
        <label className="bandeja__filtro bandeja__filtro--buscar">
          Buscar
          <Input
            allowClear
            prefix={<SearchOutlined />}
            placeholder="Número, proveedor, NIT o factura"
            value={filtros.q}
            onChange={(e) => setFiltros({ ...filtros, q: e.target.value })}
          />
        </label>
        {filtro('proveedor', 'Proveedor', opciones('proveedor'))}
        {filtro('negocio', 'Negocio', opciones('negocio'))}
        {filtro('tipo', 'Tipo de operación', opciones('tipo'))}
        {filtro('etapa', 'Etapa', opciones('etapa'), 'Todas')}
        {filtro(
          'alerta',
          'Alerta',
          ALERTAS.map(([value, label]) => ({ value, label })),
          'Todas',
        )}
        <label className="bandeja__filtro">
          Agrupar por
          <Select<Agrupar>
            value={agrupar}
            onChange={setAgrupar}
            popupMatchSelectWidth={false}
            options={[
              { value: '', label: 'Sin agrupar' },
              { value: 'proveedor', label: 'Proveedor' },
              { value: 'negocio', label: 'Negocio' },
              { value: 'tipo', label: 'Tipo de operación' },
              { value: 'etapa', label: 'Etapa' },
            ]}
          />
        </label>
        {(hayFiltros || agrupar) && (
          <Button
            type="text"
            icon={<CloseOutlined />}
            onClick={() => {
              setFiltros(SIN_FILTROS);
              setAgrupar('');
            }}
          >
            Quitar filtros
          </Button>
        )}
      </div>

      {aCerrar.length > 0 ? (
        <div className="bandeja__masiva" role="region" aria-label="Cierre en bloque">
          <Checkbox
            checked={marcadas === aCerrar.length}
            indeterminate={marcadas > 0 && marcadas < aCerrar.length}
            onChange={(e) =>
              setElegidas(
                e.target.checked
                  ? [...new Set([...vigentes, ...aCerrar])]
                  : vigentes.filter((id) => !aCerrar.includes(id)),
              )
            }
          >
            Elegir las {aCerrar.length} que puede cerrar{hayFiltros && ' con estos filtros'}
          </Checkbox>
          <span className="bandeja__suma" aria-live="polite">
            {vigentes.length
              ? `${plural(vigentes.length, 'elegida', 'elegidas')} · ${dinero(suma)}`
              : 'Elija una a una, por grupo o todas'}
          </span>
          <Button
            type="primary"
            size="small"
            icon={<CheckOutlined />}
            disabled={!vigentes.length}
            onClick={() => setAbierto(true)}
          >
            Cerrar seleccionadas ({vigentes.length})
          </Button>
        </div>
      ) : (
        visibles.length > 0 && (
          <p className="bandeja__masiva bandeja__masiva--nota">
            <InfoCircleOutlined /> Estas operaciones todavía piden datos: ábralas una a una con
            Editar.
          </p>
        )
      )}
      <p className="texto-suave bandeja__conteo" role="status">
        {visibles.length === cola.length
          ? plural(cola.length, 'operación', 'operaciones')
          : `${visibles.length} de ${cola.length} operaciones`}
      </p>

      <Table<Fila>
        rowKey={(f) => (esGrupo(f) ? f.key : f.id)}
        columns={columnas}
        dataSource={filas}
        pagination={false}
        scroll={{ x: 860 }}
        onChange={(_p, _f, s) => setOrden(ordenDesde(s))}
        expandable={{
          expandedRowKeys: filas.filter(esGrupo).map((g) => g.key),
          expandIcon: () => null,
          indentSize: 0,
        }}
        locale={{
          emptyText: (
            <EstadoVacio
              titulo="Ninguna operación coincide"
              detalle="Quite un filtro o busque con otro dato."
            />
          ),
        }}
        rowClassName={(f) =>
          esGrupo(f)
            ? 'bandeja__fila-grupo'
            : `bandeja__fila--${NIVELES[f.plazo.nivel].clave} ${f.id === reciente ? 'bandeja__fila--reciente' : ''}`
        }
        rowSelection={{
          // La casilla del grupo elige todas las del grupo que se pueden cerrar
          checkStrictly: false,
          selectedRowKeys: vigentes,
          onChange: (k) => setElegidas((k as string[]).filter((x) => !x.startsWith('grupo:'))),
          getCheckboxProps: (f) => {
            const c = esGrupo(f) ? null : cierre(f);
            return {
              disabled: esGrupo(f) ? !f.cerrables : !c,
              'aria-label': esGrupo(f)
                ? `Elegir el grupo ${f.titulo}`
                : c
                  ? `Elegir ${f.id} para ${CIERRES[c].toLowerCase()}`
                  : `${f.id}: ábrala para completar sus datos`,
            };
          },
          hideSelectAll: true,
        }}
      />
      {abierto && (
        <DialogoCierre
          ops={cerrables.filter((o) => vigentes.includes(o.id))}
          cierre={cierre}
          alCerrar={(hecho) => {
            setAbierto(false);
            if (hecho) setElegidas([]);
          }}
        />
      )}
    </>
  );
}

function DialogoCierre({
  ops,
  cierre,
  alCerrar,
}: {
  ops: OperacionVista[];
  cierre: (o: OperacionVista) => Cierre | null;
  alCerrar: (hecho: boolean) => void;
}) {
  const usuario = useUsuario();
  const cerrar = useCerrarVarias();
  const [retraso, setRetraso] = useState('');
  const [error, setError] = useState('');
  const vencidas = ops.filter(debeJustificar);
  const total = ops.reduce((s, o) => s + o.valor, 0);
  const porTipo = (Object.keys(CIERRES) as Cierre[])
    .map((k) => [k, ops.filter((o) => cierre(o) === k)] as const)
    .filter(([, l]) => l.length);

  const confirmar = () => {
    if (vencidas.length && retraso.trim().length < 10)
      return setError('Explique por qué se vencieron, con al menos 10 caracteres.');
    cerrar.mutate(
      { ids: ops.map((o) => o.id), usuario: usuario.id, retraso },
      {
        onSuccess: () => alCerrar(true),
        onError: (e) =>
          setError(e instanceof ErrorValidacion ? Object.values(e.errores)[0] : e.message),
      },
    );
  };
  return (
    <Modal
      open
      title={`Cerrar ${plural(ops.length, 'operación', 'operaciones')}`}
      okText={`Cerrar ${ops.length}`}
      cancelText="Cancelar"
      okButtonProps={{ icon: <CheckOutlined />, loading: cerrar.isPending }}
      onOk={confirmar}
      onCancel={() => alCerrar(false)}
    >
      <p>Suman {dinero(total)}</p>
      {porTipo.map(([k, l]) => (
        <section key={k}>
          <h3 className="bandeja__tipo-cierre">
            {CIERRES[k]} · {l.length}
          </h3>
          <ul className="bandeja__lista-masiva">
            {l.map((o) => (
              <li key={o.id}>
                <span>
                  <strong>{o.id}</strong>
                  <small>
                    {o.proveedorNombre} · {tipoDe(o).nombre}
                  </small>
                </span>
                <span className="bandeja__valor">{dinero(o.valor)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {vencidas.length > 0 && (
        <label className="bandeja__retraso">
          Por qué se vencieron {vencidas.map((o) => o.id).join(', ')}
          <Input.TextArea
            rows={2}
            maxLength={500}
            value={retraso}
            status={error ? 'error' : undefined}
            onChange={(e) => {
              setRetraso(e.target.value);
              setError('');
            }}
          />
        </label>
      )}
      {error && (
        <p className="campo-error" role="alert">
          {error}
        </p>
      )}
      <p className="texto-suave">
        Cada operación queda con su propio registro en el historial. Las que necesitan otra firma
        siguen esperándola.
      </p>
    </Modal>
  );
}
