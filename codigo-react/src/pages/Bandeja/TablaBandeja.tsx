import {
  BellOutlined,
  CheckOutlined,
  CloseOutlined,
  CommentOutlined,
  EyeOutlined,
  FileTextOutlined,
  FilterOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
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
  Tag,
  type TableColumnsType,
} from 'antd';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccionOperacion } from '@/components/AccionOperacion/AccionOperacion';
import { EstadoVacio } from '@/components/EstadoVacio/EstadoVacio';
import { EtiquetaEtapa } from '@/components/EtiquetaEtapa/EtiquetaEtapa';
import { IndicadorPlazo } from '@/components/IndicadorPlazo/IndicadorPlazo';
import {
  atajoDe,
  columnaOrdenable,
  opcionesOrden,
  ordenDesde,
} from '@/components/OrdenTabla/ordenTabla';
import { ChipPresencia } from '@/components/Presencia/Presencia';
import { ChipUrgencia } from '@/components/Urgencia/Urgencia';
import { CFG_URGENCIAS } from '@/domain/configuracion';
import { dinero, llano, plural } from '@/domain/formato';
import {
  impideTomar,
  MOD_VENCE,
  modNombreUrgencia,
  nombreModulo,
  ordenarTareas,
  type Tarea,
} from '@/domain/modulos';
import { NIVELES } from '@/domain/parametros';
import { cierreDe, debeJustificar, ORDEN_ATAJOS, ORDEN_INICIAL } from '@/domain/reglas';
import { tipoDe } from '@/domain/tipologias';
import { useCatalogos, useCerrarVarias, useRecordar, useTomar } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { almacen } from '@/providers/PreferenciasProvider';
import { useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import { ErrorValidacion } from '@/services/pagosApi';
import type { Cierre, OperacionVista, Orden, OrdenColumna } from '@/types/pagos';

/*
 * La lista de Mis tareas. A la vista: buscar, ordenar y vencimiento; los demás filtros y la
 * agrupación se despliegan. La casilla va a la derecha y la acción en bloque aparece abajo al
 * elegir. Se ve como lista (por defecto) o en tabla, con 10 tareas por página.
 */

interface FiltrosBandeja {
  q: string;
  proveedor: string;
  negocio: string;
  tipo: string;
  etapa: string;
  urgencia: string;
  vence: string;
}
type Agrupar = '' | 'proveedor' | 'negocio' | 'tipo' | 'etapa' | 'urgencia';
const SIN_FILTROS: FiltrosBandeja = {
  q: '',
  proveedor: '',
  negocio: '',
  tipo: '',
  etapa: '',
  urgencia: '',
  vence: '',
};

/** Valor de cada tarea según el campo por el que se agrupa o filtra. */
const CLAVE: Record<Exclude<Agrupar, ''>, (t: Tarea) => string> = {
  proveedor: (t) => t.tercero,
  negocio: (t) => t.negocio,
  tipo: (t) => t.tipo,
  etapa: (t) => t.etapa,
  urgencia: (t) => modNombreUrgencia(t.urgencia),
};
const CAMPOS = Object.keys(CLAVE) as Exclude<Agrupar, ''>[];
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
  tareas: Tarea[];
}
type Fila = Tarea | Grupo;
const esGrupo = (f: Fila): f is Grupo => 'grupo' in f;

type Vista = 'tarjetas' | 'tabla';
const POR_PAGINA = 10;

export function TablaBandeja({
  tareas,
  equipo = false,
}: {
  tareas: Tarea[];
  /** Vencidas a cargo de otras personas: se toman o se reasignan. */
  equipo?: boolean;
}) {
  const usuario = useUsuario();
  const { usuarios } = useCatalogos();
  const recordar = useRecordar();
  const tomar = useTomar();
  const { verOperacion, fijarRecorrido, abrirReasignar } = usePaneles();
  const { reciente } = useTiempoReal();
  const [filtros, setFiltros] = useState(SIN_FILTROS);
  const [agrupar, setAgrupar] = useState<Agrupar>('');
  const [orden, setOrden] = useState<OrdenColumna>(ORDEN_INICIAL);
  const [elegidas, setElegidas] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);
  const [conFiltros, setConFiltros] = useState(false);
  const [vista, setVista] = useState<Vista>(() =>
    almacen.leer('orion-vista-bandeja') === 'tabla' ? 'tabla' : 'tarjetas',
  );
  const barra = useRef<HTMLDivElement>(null);

  const puedePagar = usuario.puede('pagar');
  // Los otros módulos se resuelven una a una
  const cierre = useCallback(
    (t: Tarea) => (t.operacion ? cierreDe(t.operacion, usuario.id, puedePagar) : null),
    [usuario.id, puedePagar],
  );
  const hayFiltros = Object.values(filtros).some(Boolean);
  const masFiltros = CAMPOS.filter((c) => filtros[c]).length + Number(!!agrupar);

  const visibles = useMemo(() => {
    const q = llano(filtros.q.trim());
    const niveles = MOD_VENCE.find(([k]) => k === filtros.vence)?.[2];
    const l = tareas.filter(
      (t) =>
        CAMPOS.every((c) => !filtros[c] || CLAVE[c](t) === filtros[c]) &&
        (!niveles || (!t.plazo.cerrada && niveles.includes(t.plazo.nivel))) &&
        (!q ||
          llano(
            `${t.id} ${t.tercero} ${t.operacion ? `${t.operacion.proveedor} ${t.operacion.prefijo}-${t.operacion.numero}` : ''} ${t.asunto}`,
          ).includes(q)),
    );
    return ordenarTareas(l, orden);
  }, [tareas, filtros, orden]);

  // Agrupadas, cada grupo reúne a sus tareas aunque queden en otra página
  const grupos: Grupo[] = useMemo(() => {
    if (!agrupar) return [];
    const mapa = new Map<string, Grupo>();
    visibles.forEach((t) => {
      const titulo = CLAVE[agrupar](t);
      const g = mapa.get(titulo) ?? {
        key: `grupo:${titulo}`,
        grupo: true as const,
        titulo,
        total: 0,
        cerrables: [],
        tareas: [],
      };
      g.tareas.push(t);
      g.total += t.valor;
      if (cierre(t)) g.cerrables.push(t.id);
      mapa.set(titulo, g);
    });
    return [...mapa.values()];
  }, [visibles, agrupar, cierre]);

  // Anterior y Siguiente del detalle siguen el orden en pantalla, en todas las páginas
  const enOrden = useMemo(
    () => (agrupar ? grupos.flatMap((g) => g.tareas) : visibles),
    [agrupar, grupos, visibles],
  );
  const enPantalla = useMemo(() => enOrden.map((t) => t.id), [enOrden]);
  useEffect(() => fijarRecorrido(enPantalla), [enPantalla, fijarRecorrido]);

  // La página pertenece a un filtro y un orden: si cambian, se vuelve a la primera
  const clave = JSON.stringify([filtros, agrupar, orden]);
  const [pagina, setPagina] = useState({ clave, n: 1 });
  const paginas = Math.max(1, Math.ceil(enOrden.length / POR_PAGINA));
  const actual = pagina.clave === clave ? Math.min(pagina.n, paginas) : 1;
  const enPagina = enOrden.slice((actual - 1) * POR_PAGINA, actual * POR_PAGINA);
  const bloques: { grupo?: Grupo; lista: Tarea[] }[] = agrupar
    ? grupos
        .map((grupo) => ({ grupo, lista: grupo.tareas.filter((t) => enPagina.includes(t)) }))
        .filter((b) => b.lista.length)
    : [{ lista: enPagina }];
  const filas: Fila[] = bloques.flatMap((b) => (b.grupo ? [b.grupo, ...b.lista] : b.lista));

  const cerrables = tareas.filter(cierre);
  const vigentes = elegidas.filter((id) => cerrables.some((o) => o.id === id));
  const aCerrar = visibles.filter(cierre).map((o) => o.id);
  const marcadas = aCerrar.filter((id) => vigentes.includes(id)).length;
  const suma = cerrables.filter((o) => vigentes.includes(o.id)).reduce((s, o) => s + o.valor, 0);

  const elegir = (ids: string[], si: boolean) =>
    setElegidas(
      si ? [...new Set([...vigentes, ...ids])] : vigentes.filter((id) => !ids.includes(id)),
    );
  const alAbrir = (t: Tarea) => verOperacion(t.id, enPantalla);
  /** Va al final de la fila, a la derecha. Lo que pide datos no se elige: se abre. */
  const casilla = (t: Tarea) => {
    const c = cierre(t);
    return c ? (
      <label className="bandeja__casilla" title="Elegir">
        <Checkbox
          checked={vigentes.includes(t.id)}
          onChange={(e) => elegir([t.id], e.target.checked)}
          aria-label={`Elegir ${t.id} para ${CIERRES[c].toLowerCase()}`}
        />
      </label>
    ) : (
      <span className="bandeja__casilla" aria-hidden="true" />
    );
  };
  const boton = (texto: string, icono: ReactNode, t: Tarea, hacer: () => void) => (
    <Button size="small" icon={icono} aria-label={`${texto} ${t.id}`} onClick={hacer}>
      {texto}
    </Button>
  );
  const accion = (t: Tarea) => {
    const o = t.operacion;
    if (equipo && usuario.esJefe) {
      if (o?.etapa === 'autorizacion')
        return boton('Recordar', <BellOutlined />, t, () =>
          recordar.mutate({ id: t.id, usuario: usuario.id }),
        );
      const de = o?.asig;
      return boton('Reasignar', <TeamOutlined />, t, () =>
        de ? abrirReasignar(de, [t.id]) : alAbrir(t),
      );
    }
    if (equipo && !impideTomar(t, usuarios, usuario.id))
      return boton('Tomar', <UserOutlined />, t, () =>
        tomar.mutate({ id: t.id, usuario: usuario.id }),
      );
    if (o && !equipo) return <AccionOperacion operacion={o} />;
    return boton('Ver', <EyeOutlined />, t, () => alAbrir(t));
  };
  const etapa = (t: Tarea) => (
    <div className="bandeja__chips">
      {t.operacion ? (
        <EtiquetaEtapa etapa={t.operacion.etapa} />
      ) : (
        <Tag bordered={false} icon={<FileTextOutlined />} className="etiqueta-etapa">
          {t.etapa}
        </Tag>
      )}
      {t.urgencia !== 'medio' && <ChipUrgencia urgencia={t.urgencia} />}
      <ChipPresencia id={t.id} />
      {equipo && (
        <span className="bandeja__a-cargo">
          <UserOutlined /> {t.responsable}
        </span>
      )}
    </div>
  );
  // La casilla del grupo elige todas las del grupo que se pueden cerrar
  const cabezaGrupo = (g: Grupo) => {
    const si = g.cerrables.filter((id) => vigentes.includes(id)).length;
    return (
      <span className="bandeja__grupo">
        <strong>{g.titulo}</strong>
        <span className="bandeja__grupo-datos">
          {plural(g.tareas.length, 'tarea', 'tareas')} · {dinero(g.total)}
          {g.cerrables.length > 0 &&
            ` · ${plural(g.cerrables.length, 'lista', 'listas')} para cerrar`}
        </span>
        {g.cerrables.length > 0 && (
          <label className="bandeja__casilla">
            <Checkbox
              checked={si === g.cerrables.length}
              indeterminate={si > 0 && si < g.cerrables.length}
              onChange={(e) => elegir(g.cerrables, e.target.checked)}
              aria-label={`Elegir el grupo ${g.titulo}`}
            />
          </label>
        )}
      </span>
    );
  };

  const opciones = (campo: Exclude<Agrupar, ''>) =>
    [...new Set(tareas.map(CLAVE[campo]))]
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((value) => ({ value, label: value }));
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
      title: 'Plazo',
      ...columnaOrdenable('plazo', orden, 'Plazo'),
      width: 210,
      ...enGrupo(true),
      render: (_, t) => (esGrupo(t) ? cabezaGrupo(t) : <PlazoTarea tarea={t} />),
    },
    {
      title: 'Operación',
      ...columnaOrdenable('operacion', orden, 'Operación'),
      ...enGrupo(),
      render: (_, t) =>
        !esGrupo(t) && (
          <>
            <Button type="link" onClick={() => alAbrir(t)}>
              {t.id}
            </Button>
            <small>{t.asunto}</small>
            <small className="tipo-operacion">{t.tipo}</small>
            <Motivos tarea={t} />
          </>
        ),
    },
    {
      title: 'Tercero',
      ...columnaOrdenable('proveedor', orden, 'Tercero'),
      ...enGrupo(),
      render: (_, t) =>
        !esGrupo(t) && (
          <>
            {t.tercero}
            <small>{t.negocio}</small>
          </>
        ),
    },
    {
      title: 'Etapa',
      ...columnaOrdenable('etapa', orden, 'Etapa'),
      ...enGrupo(),
      render: (_, t) => !esGrupo(t) && etapa(t),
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
      render: (_, t) => !esGrupo(t) && accion(t),
    },
    {
      title: <span className="solo-lector">Elegir</span>,
      key: 'elegir',
      width: 60,
      ...enGrupo(),
      render: (_, t) => !esGrupo(t) && casilla(t),
    },
  ];

  return (
    <>
      <div className="bandeja__barra" role="search" aria-label="Filtrar sus tareas" ref={barra}>
        <Input
          allowClear
          className="bandeja__buscar"
          prefix={<SearchOutlined />}
          aria-label="Buscar"
          placeholder="Número, tercero o asunto"
          value={filtros.q}
          onChange={(e) => setFiltros({ ...filtros, q: e.target.value })}
        />
        {vista === 'tarjetas' && (
          <label className="bandeja__orden">
            Ordenar por
            <Select<Orden | 'columna'>
              value={atajoDe(orden) ?? 'columna'}
              onChange={(v) => v !== 'columna' && setOrden(ORDEN_ATAJOS[v])}
              popupMatchSelectWidth={false}
              options={opcionesOrden(atajoDe(orden))}
            />
          </label>
        )}
        <Button
          icon={<FilterOutlined />}
          aria-expanded={conFiltros}
          onClick={() => setConFiltros(!conFiltros)}
        >
          {masFiltros ? `Más filtros (${masFiltros})` : 'Más filtros'}
        </Button>
      </div>
      {conFiltros && (
        <div className="bandeja__filtros">
          {filtro('proveedor', 'Tercero', opciones('proveedor'))}
          {filtro('negocio', 'Negocio', opciones('negocio'))}
          {filtro('tipo', 'Tipo de operación', opciones('tipo'))}
          {filtro('etapa', 'Etapa', opciones('etapa'), 'Todas')}
          {filtro(
            'urgencia',
            'Urgencia',
            CFG_URGENCIAS.map(([, nombre]) => ({ value: nombre, label: nombre })),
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
                { value: 'proveedor', label: 'Tercero' },
                { value: 'negocio', label: 'Negocio' },
                { value: 'tipo', label: 'Tipo de operación' },
                { value: 'etapa', label: 'Etapa' },
                { value: 'urgencia', label: 'Urgencia' },
              ]}
            />
          </label>
        </div>
      )}
      <div className="bandeja__barra">
        <div className="bandeja__atajos" role="group" aria-label="Vencimiento">
          {MOD_VENCE.map(([k, nombre, niveles]) => (
            <button
              key={k}
              type="button"
              aria-pressed={filtros.vence === k}
              onClick={() => setFiltros({ ...filtros, vence: filtros.vence === k ? '' : k })}
            >
              {nombre}{' '}
              <b>
                {tareas.filter((t) => !t.plazo.cerrada && niveles.includes(t.plazo.nivel)).length}
              </b>
            </button>
          ))}
        </div>
        {(hayFiltros || agrupar) && (
          <Button
            type="text"
            size="small"
            icon={<CloseOutlined />}
            onClick={() => {
              setFiltros(SIN_FILTROS);
              setAgrupar('');
            }}
          >
            Quitar filtros
          </Button>
        )}
        <Segmented<Vista>
          className="bandeja__vista"
          size="small"
          aria-label="Ver las tareas como"
          value={vista}
          onChange={(v) => {
            almacen.guardar('orion-vista-bandeja', v);
            setVista(v);
          }}
          options={[
            { value: 'tarjetas', label: 'Lista' },
            { value: 'tabla', label: 'Tabla' },
          ]}
        />
      </div>
      <div className="bandeja__barra">
        <p className="texto-suave bandeja__conteo" role="status">
          {visibles.length === tareas.length
            ? plural(tareas.length, 'tarea', 'tareas')
            : `${visibles.length} de ${tareas.length} tareas`}
        </p>
        {aCerrar.length > 0 && (
          <label className="bandeja__todas">
            {`Elegir las ${aCerrar.length} que puede cerrar`}
            <Checkbox
              checked={marcadas === aCerrar.length}
              indeterminate={marcadas > 0 && marcadas < aCerrar.length}
              onChange={(e) => elegir(aCerrar, e.target.checked)}
            />
          </label>
        )}
      </div>

      {!visibles.length ? (
        <EstadoVacio
          titulo="Ninguna tarea coincide"
          detalle="Quite un filtro o busque con otro dato."
        />
      ) : vista === 'tarjetas' ? (
        bloques.map(({ grupo, lista }) => (
          <section key={grupo?.key ?? 'todas'} aria-label={grupo?.titulo}>
            {grupo && <div className="bandeja__cabeza-grupo">{cabezaGrupo(grupo)}</div>}
            <ul className="bandeja__cola">
              {lista.map((t) => (
                <Renglon
                  key={t.id}
                  tarea={t}
                  etapa={etapa(t)}
                  accion={accion(t)}
                  casilla={casilla(t)}
                  elegida={vigentes.includes(t.id)}
                  reciente={t.id === reciente}
                  alAbrir={() => alAbrir(t)}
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
        <nav className="bandeja__paginas" aria-label="Páginas de tareas">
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
              `${desde}–${hasta} de ${t} tareas · Página ${actual} de ${paginas}`
            }
          />
        </nav>
      )}
      {/* Aparece al elegir y se queda abajo, a la vista, mientras se recorre la lista */}
      {vigentes.length > 0 && (
        <div className="bandeja__masiva" role="region" aria-label="Cierre en bloque">
          <p className="bandeja__suma" aria-live="polite">
            <strong>{plural(vigentes.length, 'elegida', 'elegidas')}</strong>
            {' · '}
            <span>{dinero(suma)}</span>
          </p>
          <Button type="text" size="small" onClick={() => setElegidas([])}>
            Quitar selección
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<CheckOutlined />}
            onClick={() => setAbierto(true)}
          >
            {`Cerrar seleccionadas (${vigentes.length})`}
          </Button>
        </div>
      )}
      {abierto && (
        <DialogoCierre
          ops={cerrables.flatMap((t) =>
            t.operacion && vigentes.includes(t.id) ? [t.operacion] : [],
          )}
          cierre={(o) => cierreDe(o, usuario.id, puedePagar)}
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
function Motivos({ tarea: { operacion: o, motivo } }: { tarea: Tarea }) {
  if (!o)
    return motivo ? (
      <p className="bandeja__motivo">
        <RollbackOutlined /> {motivo}
      </p>
    ) : null;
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

/** Semáforo de una tarea de cualquier módulo. */
const PlazoTarea = ({ tarea: t, icono }: { tarea: Tarea; icono?: boolean }) => (
  <IndicadorPlazo
    barra={!t.plazo.cerrada}
    icono={icono}
    operacion={{
      plazo: t.plazo,
      vista: t.vista,
      etapa: t.operacion?.etapa ?? (t.plazo.texto === 'Devuelta' ? 'rechazada' : 'pagada'),
    }}
  />
);

/** Una tarea por renglón. Todo el renglón abre el detalle; la acción y la casilla van encima. */
function Renglon({
  tarea: t,
  etapa,
  accion,
  casilla,
  elegida,
  reciente,
  alAbrir,
}: {
  tarea: Tarea;
  etapa: ReactNode;
  accion: ReactNode;
  casilla: ReactNode;
  elegida: boolean;
  reciente: boolean;
  alAbrir: () => void;
}) {
  const { nivel, cerrada } = t.plazo;
  return (
    <li
      className={`bandeja__fila bandeja__fila--${NIVELES[nivel].clave} ${elegida ? 'bandeja__fila--elegida' : ''} ${reciente ? 'bandeja__fila--reciente' : ''} ${t.vista || cerrada ? '' : 'bandeja__fila--nueva'}`}
    >
      <i className={`correo__punto correo__punto--${t.modulo}`} title={nombreModulo(t.modulo)} />
      <div className="bandeja__dato">
        <button
          type="button"
          className="bandeja__abrir"
          aria-label={`Abrir ${t.id}: ${t.asunto}`}
          onClick={alAbrir}
        >
          {t.asunto}
        </button>
        <small>{t.tercero}</small>
        <small>
          <span>{t.id}</span>
          {' · '}
          <span>{t.negocio}</span>
          {' · '}
          <span>{t.tipo}</span>
        </small>
        <Motivos tarea={t} />
        {etapa}
      </div>
      <PlazoTarea tarea={t} />
      <span className="bandeja__valor">{dinero(t.valor)}</span>
      <div className="bandeja__accion">{accion}</div>
      {casilla}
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
