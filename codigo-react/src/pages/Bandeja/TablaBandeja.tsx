import {
  CheckOutlined,
  CloseOutlined,
  CommentOutlined,
  InfoCircleOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import {
  Button,
  Checkbox,
  Input,
  Modal,
  Pagination,
  Segmented,
  Select,
  Table,
  type TableColumnsType,
} from 'antd';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccionOperacion } from '@/components/AccionOperacion/AccionOperacion';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import { ICONO_NIVEL } from '@/components/iconos';
import {
  atajoDe,
  columnaOrdenable,
  opcionesOrden,
  ordenDesde,
} from '@/components/OrdenTabla/ordenTabla';
import { dinero, llano, plural } from '@/domain/formato';
import { ETAPAS, NIVELES } from '@/domain/parametros';
import { cierreDe, debeJustificar, ORDEN_ATAJOS, ORDEN_INICIAL, ordenarPor } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import { useCerrarVarias } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { almacen } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import type { Cierre, OperacionVista, Orden, OrdenColumna } from '@/types/pagos';

/*
 * La cola de la persona (pedido del 22-dic-2026). Son muchas operaciones, así que:
 * filtros por proveedor, negocio, tipo, etapa y alerta; agrupación con total por grupo;
 * cierre en bloque (una a una, por grupo o todas) y flechas de orden en los encabezados.
 * Se ve en tarjetas (por defecto) o en tabla, con 10 operaciones por página.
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
  /** Las que se pueden cerrar en bloque, estén o no en esta página. */
  cerrables: string[];
  ops: OperacionVista[];
}
type Fila = OperacionVista | Grupo;
const esGrupo = (f: Fila): f is Grupo => 'grupo' in f;

type Vista = 'tarjetas' | 'tabla';
const POR_PAGINA = 10;

export function TablaBandeja({ cola }: { cola: OperacionVista[] }) {
  const usuario = useUsuario();
  const { verOperacion, fijarRecorrido } = usePaneles();
  const { reciente } = useTiempoReal();
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [agrupar, setAgrupar] = useState<Agrupar>('');
  const [orden, setOrden] = useState<OrdenColumna>(ORDEN_INICIAL);
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [vista, setVista] = useState<Vista>(() =>
    almacen.leer('orion-vista-bandeja') === 'tabla' ? 'tabla' : 'tarjetas',
  );
  const barra = useRef<HTMLDivElement>(null);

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

  // Agrupadas, cada grupo reúne a sus operaciones aunque queden en otra página
  const grupos: Grupo[] = useMemo(() => {
    if (!agrupar) return [];
    const mapa = new Map<string, Grupo>();
    visibles.forEach((o) => {
      const [k, titulo] = CLAVE[agrupar](o);
      const g = mapa.get(k) ?? {
        key: `grupo:${k}`,
        grupo: true as const,
        titulo,
        total: 0,
        cerrables: [],
        ops: [],
      };
      g.ops.push(o);
      g.total += o.valor;
      if (cierreDe(o, usuario.id, puedePagar)) g.cerrables.push(o.id);
      mapa.set(k, g);
    });
    return [...mapa.values()];
  }, [visibles, agrupar, usuario.id, puedePagar]);

  // Anterior y Siguiente del detalle siguen el orden en pantalla, en todas las páginas
  const enOrden = useMemo(
    () => (agrupar ? grupos.flatMap((g) => g.ops) : visibles),
    [agrupar, grupos, visibles],
  );
  const enPantalla = useMemo(() => enOrden.map((o) => o.id), [enOrden]);
  useEffect(() => fijarRecorrido(enPantalla), [enPantalla, fijarRecorrido]);

  // La página pertenece a un filtro y un orden: si cambian, se vuelve a la primera
  const clave = JSON.stringify([filtros, agrupar, orden]);
  const [pagina, setPagina] = useState({ clave, n: 1 });
  const paginas = Math.max(1, Math.ceil(enOrden.length / POR_PAGINA));
  const actual = pagina.clave === clave ? Math.min(pagina.n, paginas) : 1;
  const enPagina = enOrden.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const bloques: { grupo?: Grupo; ops: OperacionVista[] }[] = agrupar
    ? grupos
        .map((grupo) => ({ grupo, ops: grupo.ops.filter((o) => enPagina.includes(o)) }))
        .filter((b) => b.ops.length)
    : [{ ops: enPagina }];
  const filas: Fila[] = bloques.flatMap((b) => (b.grupo ? [b.grupo, ...b.ops] : b.ops));

  const cerrables = cola.filter(cierre);
  const vigentes = elegidas.filter((id) => cerrables.some((o) => o.id === id));
  const aCerrar = visibles.filter(cierre).map((o) => o.id);
  const marcadas = aCerrar.filter((id) => vigentes.includes(id)).length;
  const suma = cerrables.filter((o) => vigentes.includes(o.id)).reduce((s, o) => s + o.valor, 0);

  const elegir = (ids: string[], si: boolean) =>
    setElegidas(
      si ? [...new Set([...vigentes, ...ids])] : vigentes.filter((id) => !ids.includes(id)),
    );
  const casilla = (o: OperacionVista) => {
    const c = cierre(o);
    return c ? (
      <Checkbox
        checked={vigentes.includes(o.id)}
        onChange={(e) => elegir([o.id], e.target.checked)}
        aria-label={`Elegir ${o.id} para ${CIERRES[c].toLowerCase()}`}
      />
    ) : (
      <span className="texto-suave" title="Ábrala para completar sus datos">
        —
      </span>
    );
  };
  // La casilla del grupo elige todas las del grupo que se pueden cerrar
  const cabezaGrupo = (g: Grupo) => {
    const si = g.cerrables.filter((id) => vigentes.includes(id)).length;
    return (
      <span className="bandeja__grupo">
        {g.cerrables.length > 0 && (
          <Checkbox
            checked={si === g.cerrables.length}
            indeterminate={si > 0 && si < g.cerrables.length}
            onChange={(e) => elegir(g.cerrables, e.target.checked)}
            aria-label={`Elegir el grupo ${g.titulo}`}
          />
        )}
        <strong>{g.titulo}</strong>
        <span className="bandeja__grupo-datos">
          {plural(g.ops.length, 'operación', 'operaciones')} · {dinero(g.total)}
          {g.cerrables.length > 0 &&
            ` · ${plural(g.cerrables.length, 'lista', 'listas')} para cerrar`}
        </span>
      </span>
    );
  };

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
    onCell: (f: Fila) => (esGrupo(f) ? { colSpan: primera ? 7 : 0 } : {}),
  });
  const columnas: TableColumnsType<Fila> = [
    {
      title: <span className="solo-lector">Elegir</span>,
      key: 'elegir',
      width: 48,
      ...enGrupo(true),
      render: (_, f) => (esGrupo(f) ? cabezaGrupo(f) : casilla(f)),
    },
    {
      title: 'Plazo',
      ...columnaOrdenable('plazo', orden, 'Plazo'),
      width: 210,
      ...enGrupo(),
      render: (_, o) => !esGrupo(o) && <IndicadorPlazo operacion={o} barra />,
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
            <Motivos operacion={o} />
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
            onChange={(e) => elegir(aCerrar, e.target.checked)}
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
      <div className="bandeja__barra" ref={barra}>
        <p className="texto-suave bandeja__conteo" role="status">
          {visibles.length === cola.length
            ? plural(cola.length, 'operación', 'operaciones')
            : `${visibles.length} de ${cola.length} operaciones`}
        </p>
        {vista === 'tarjetas' && (
          <label className="bandeja__orden">
            Ordenar por
            <Select<Orden | 'columna'>
              size="small"
              value={atajoDe(orden) ?? 'columna'}
              onChange={(v) => v !== 'columna' && setOrden(ORDEN_ATAJOS[v])}
              popupMatchSelectWidth={false}
              options={opcionesOrden(atajoDe(orden))}
            />
          </label>
        )}
        <Segmented<Vista>
          size="small"
          aria-label="Ver la bandeja como"
          value={vista}
          onChange={(v) => {
            almacen.guardar('orion-vista-bandeja', v);
            setVista(v);
          }}
          options={[
            { value: 'tarjetas', label: 'Tarjetas' },
            { value: 'tabla', label: 'Tabla' },
          ]}
        />
      </div>

      {!visibles.length ? (
        <EstadoVacio
          titulo="Ninguna operación coincide"
          detalle="Quite un filtro o busque con otro dato."
        />
      ) : vista === 'tarjetas' ? (
        bloques.map(({ grupo, ops }) => (
          <section key={grupo?.key ?? 'todas'} aria-label={grupo?.titulo}>
            {grupo && <div className="bandeja__cabeza-grupo">{cabezaGrupo(grupo)}</div>}
            <ul className="bandeja__cola">
              {ops.map((o) => (
                <Tarjeta
                  key={o.id}
                  operacion={o}
                  casilla={casilla(o)}
                  elegida={vigentes.includes(o.id)}
                  reciente={o.id === reciente}
                  alVer={() => verOperacion(o.id, enPantalla)}
                />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <Table<Fila>
          rowKey={(f) => (esGrupo(f) ? f.key : f.id)}
          columns={columnas}
          dataSource={filas}
          pagination={false}
          scroll={{ x: 960 }}
          onChange={(_p, _f, s) => setOrden(ordenDesde(s))}
          rowClassName={(f) =>
            esGrupo(f)
              ? 'bandeja__fila-grupo'
              : `fila-plazo fila-plazo--${NIVELES[f.plazo.nivel].clave} ${vigentes.includes(f.id) ? 'fila-plazo--elegida' : ''} ${f.id === reciente ? 'bandeja__fila--reciente' : ''}`
          }
        />
      )}
      {enOrden.length > POR_PAGINA && (
        <nav className="bandeja__paginas" aria-label="Páginas de operaciones">
          <Pagination
            current={actual}
            pageSize={POR_PAGINA}
            total={enOrden.length}
            showSizeChanger={false}
            onChange={(n) => {
              setPagina({ clave, n });
              barra.current?.scrollIntoView({ block: 'start' });
            }}
            showTotal={(t, [desde, hasta]) =>
              `${desde}–${hasta} de ${t} operaciones · Página ${actual} de ${paginas}`
            }
          />
        </nav>
      )}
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

/** Lo que pide atención: vencida, listas cautelares o el motivo de la devolución. */
function Motivos({ operacion: o }: { operacion: OperacionVista }) {
  return (
    <>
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
  );
}

/** Una operación por renglón, con el degradado de su urgencia. */
function Tarjeta({
  operacion: o,
  casilla,
  elegida,
  reciente,
  alVer,
}: {
  operacion: OperacionVista;
  casilla: ReactNode;
  elegida: boolean;
  reciente: boolean;
  alVer: () => void;
}) {
  const { nivel } = o.plazo;
  const Icono = ICONO_NIVEL[nivel];
  return (
    <li
      className={`bandeja__fila bandeja__fila--${NIVELES[nivel].clave} ${elegida ? 'bandeja__fila--elegida' : ''} ${reciente ? 'bandeja__fila--reciente' : ''}`}
    >
      <span className="bandeja__casilla">{casilla}</span>
      <span className={`bandeja__icono ${nivel === 3 && !o.vista ? 'bandeja__icono--late' : ''}`}>
        <Icono />
      </span>
      <div className="bandeja__dato">
        <strong>{o.proveedorNombre}</strong>
        <small>
          <Button type="link" onClick={alVer}>
            {o.id}
          </Button>
          {' · '}
          <span>{o.lineas[0].desc}</span>
        </small>
        <small>
          <span>{o.negocioNombre}</span>
          {' · '}
          <span>{tipoDe(o).nombre}</span>
        </small>
        <Motivos operacion={o} />
        <EtiquetaEtapa etapa={o.etapa} />
      </div>
      <IndicadorPlazo operacion={o} barra icono={false} />
      <span className="bandeja__valor">{dinero(o.valor)}</span>
      <div className="bandeja__accion">
        <AccionOperacion operacion={o} />
      </div>
    </li>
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
