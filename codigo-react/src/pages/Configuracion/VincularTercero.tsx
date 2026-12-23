import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Checkbox, Descriptions, Form, Result, Skeleton, Steps } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CFG_TABLAS,
  type Campo,
  type Captura,
  type Opcion,
  type ResultadoVinculacion,
  type Valores,
} from '@/domain/configuracion';
import {
  CFG_CONTACTO_TERCERO,
  CFG_DIRECCION_TERCERO,
  CFG_FINANCIERA,
  cfgCapturaVacia,
} from '@/domain/configuracion/logica';
import { useConfiguracion, useGuardarVinculacion } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import { CamposFormulario, limpiarDependientes, mostrarErrores } from './CamposFormulario';
import { DialogoEditar, paisConAsistente } from './DialogosRegistro';
import { EstadoFlujo } from './FichaRegistro';
import { EtiquetaPendiente } from './Pendiente';
import './VincularTercero.css';

type Cfg = NonNullable<ReturnType<typeof useConfiguracion>>;
const CLAVES_BUSQUEDA = ['pais', 'persona', 'tipoDoc', 'documento'];
const EXPLICACION: Record<string, string> = {
  'Pendiente de aprobación': 'El nivel de exigencia pide que otra persona apruebe la vinculación.',
  Activo: 'Los roles ya se pueden usar.',
};
const ERROR_ROL = 'Elija al menos un rol.';

/** Asistente de cuatro pasos: identificar, elegir roles, completar datos y revisar. */
export function VincularTercero() {
  const cfg = useConfiguracion();
  const { id: usuario } = useUsuario();
  const { notification } = App.useApp();
  const navegar = useNavigate();
  const guardar = useGuardarVinculacion();
  const [paso, setPaso] = useState(0);
  const [n, setN] = useState<number | null>(null);
  const [roles, setRoles] = useState<number[]>([]);
  const [captura, setCaptura] = useState<Captura>(cfgCapturaVacia);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState<ResultadoVinculacion | null>(null);
  const validar = useRef<() => boolean>(() => true);
  if (!cfg) return <Skeleton active />;

  const tercero = n ? cfg.registro('terceros', n) : undefined;
  const empezar = () => {
    setPaso(0);
    setN(null);
    setRoles([]);
    setCaptura(cfgCapturaVacia());
    setHecho(null);
  };
  const avanzar = () => {
    if (paso === 1 && !roles.length) return setError(ERROR_ROL);
    if (paso === 2 && !validar.current()) return;
    setError('');
    setPaso(paso + 1);
  };

  if (hecho && tercero) {
    const incompleto = hecho.estado === 'Incompleto';
    return (
      <Result
        status={incompleto ? 'info' : 'success'}
        title={incompleto ? 'Los roles quedaron incompletos' : 'Tercero vinculado'}
        subTitle={
          <>
            <p>
              {cfg.titulo('terceros', tercero)} · <EstadoFlujo estado={hecho.estado} />
            </p>
            <p>
              {incompleto
                ? `${hecho.faltan === 1 ? 'Falta 1 requisito' : `Faltan ${hecho.faltan} requisitos`}. Puede completarlos después desde esta misma pantalla.`
                : EXPLICACION[hecho.estado]}
            </p>
          </>
        }
        extra={[
          <Button key="otro" onClick={empezar}>
            Vincular otro
          </Button>,
          <Button
            key="ver"
            type="primary"
            onClick={() => navegar(`/configuracion/terceros/${n}?pestana=tercero-roles`)}
          >
            Ver tercero
          </Button>,
        ]}
      />
    );
  }

  return (
    <div className="vincular">
      <Steps
        current={paso}
        items={['Identificar', 'Elegir roles', 'Completar datos', 'Revisar'].map((title) => ({
          title,
        }))}
      />
      {paso === 0 && <PasoIdentificar cfg={cfg} n={n} alElegir={setN} alSeguir={avanzar} />}
      {paso === 1 && n && (
        <PasoRoles
          cfg={cfg}
          n={n}
          roles={roles}
          error={error}
          alCambiar={(l) => {
            setRoles(l);
            setError('');
          }}
        />
      )}
      {paso === 2 && n && (
        <PasoDatos
          cfg={cfg}
          n={n}
          roles={roles}
          captura={captura}
          alCambiar={setCaptura}
          validar={validar}
        />
      )}
      {paso === 3 && n && <PasoRevisar cfg={cfg} n={n} roles={roles} captura={captura} />}
      {paso > 0 && (
        <div className="vincular__acciones">
          <Button onClick={() => setPaso(paso - 1)}>Atrás</Button>
          {paso < 3 ? (
            <Button type="primary" onClick={avanzar}>
              Continuar
            </Button>
          ) : (
            <Button
              type="primary"
              loading={guardar.isPending}
              onClick={() =>
                n &&
                guardar.mutate(
                  { n, roles, captura, usuario },
                  {
                    onSuccess: (r) => {
                      setHecho(r);
                      notification.success({
                        message: 'Vinculación guardada',
                        description: 'Los roles ya aparecen en el tercero.',
                      });
                    },
                  },
                )
              }
            >
              Guardar vinculación
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function PasoIdentificar({
  cfg,
  n,
  alElegir,
  alSeguir,
}: {
  cfg: Cfg;
  n: number | null;
  alElegir: (n: number | null) => void;
  alSeguir: () => void;
}) {
  const [form] = Form.useForm<Valores>();
  const [buscado, setBuscado] = useState(n !== null);
  const [creando, setCreando] = useState(false);
  const r = n ? cfg.registro('terceros', n) : undefined;
  const partida: Valores = r
    ? Object.fromEntries(CLAVES_BUSQUEDA.map((k) => [k, r.v[k]]))
    : { pais: 'Colombia', persona: '', tipoDoc: '', documento: '' };
  const valores = { ...partida, ...(Form.useWatch([], form) as Valores | undefined) };
  const campos = CLAVES_BUSQUEDA.map((k) =>
    CFG_TABLAS.terceros.campos.find((c) => c.k === k),
  ).filter((c): c is Campo => Boolean(c));
  const suyos = r ? cfg.rolesDe(r.n) : [];
  const documento = campos.find((c) => c.k === 'documento');

  const buscar = () => {
    const v = form.getFieldsValue(true) as Valores;
    const todos = cfg.validar('terceros', cfg.completar('terceros', v));
    const propios = Object.fromEntries(
      Object.entries(todos).filter(
        ([k, m]) => CLAVES_BUSQUEDA.includes(k) && m !== 'Ya existe un registro con este valor.',
      ),
    );
    if (Object.keys(propios).length) return mostrarErrores(form, propios);
    setBuscado(true);
    alElegir(cfg.buscarTercero(v)?.n ?? null);
  };
  return (
    <>
      <div>
        <h2>¿A quién va a vincular?</h2>
        <p className="texto-suave">
          Busque primero por documento. Si el tercero ya existe, se reutiliza y solo se pedirá lo
          que falte.
        </p>
      </div>
      <Form
        name="vincular"
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={partida}
        onValuesChange={(c) => {
          limpiarDependientes(form, campos, c);
          setBuscado(false);
          alElegir(null);
        }}
        onFinish={buscar}
      >
        <CamposFormulario form={form} campos={campos} valores={valores} />
        <div className="vincular__acciones">
          <Button
            htmlType="submit"
            type={buscado ? 'default' : 'primary'}
            icon={<SearchOutlined />}
          >
            Buscar
          </Button>
        </div>
      </Form>
      {buscado && r && documento && (
        <>
          <Alert
            type="info"
            showIcon
            icon={<InfoCircleOutlined />}
            message={cfg.titulo('terceros', r)}
            description={`${cfg.texto('terceros', documento, r)} · Nivel ${r.v.nivel} · ${
              suyos.length
                ? `Roles: ${suyos.map((x) => `${x.v.rol} (${String(x.v.estado).toLowerCase()})`).join(', ')}`
                : 'Sin roles asignados'
            }`}
          />
          {r.activo ? (
            <div className="vincular__acciones">
              <Button type="primary" onClick={alSeguir}>
                Continuar
              </Button>
            </div>
          ) : (
            <p className="texto-suave">
              Este tercero está inactivo. Actívelo en Terceros para asignarle roles.
            </p>
          )}
        </>
      )}
      {buscado && !r && (
        <>
          <Alert
            type="info"
            showIcon
            icon={<InfoCircleOutlined />}
            message="No existe un tercero con este documento"
            description="Créelo primero; luego podrá asignarle producto y rol."
          />
          <div className="vincular__acciones">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreando(true)}>
              Crear tercero
            </Button>
          </div>
        </>
      )}
      {creando && (
        <DialogoEditar
          tabla="terceros"
          registro={null}
          padre={null}
          iniciales={valores}
          alCerrar={() => setCreando(false)}
          alGuardar={(nuevo) => alElegir(nuevo.n)}
        />
      )}
    </>
  );
}

function PasoRoles({
  cfg,
  n,
  roles,
  error,
  alCambiar,
}: {
  cfg: Cfg;
  n: number;
  roles: number[];
  error: string;
  alCambiar: (roles: number[]) => void;
}) {
  const posibles = cfg.rolesPosibles(n);
  const imp = roles.length ? cfg.impacto(n, roles) : null;
  return (
    <>
      <div>
        <h2>¿En qué productos va a participar el tercero?</h2>
        <p className="texto-suave">
          Puede elegir varios roles a la vez. Lo que se pida en el siguiente paso depende de esta
          elección.
        </p>
      </div>
      <div className="vincular__lineas">
        {[...new Set(posibles.map((x) => x.linea))].map((linea) => (
          <fieldset key={linea}>
            <legend>{linea}</legend>
            {posibles
              .filter((x) => x.linea === linea)
              .map((x) => {
                const listo = !!x.ya && x.ya.v.estado !== 'Incompleto';
                return (
                  <Checkbox
                    key={x.n}
                    checked={roles.includes(x.n)}
                    disabled={listo}
                    onChange={(e) =>
                      alCambiar(e.target.checked ? [...roles, x.n] : roles.filter((y) => y !== x.n))
                    }
                  >
                    {x.nombre}
                    <small>
                      Nivel {x.nivel}
                      {x.ya ? ` · ${listo ? 'Ya asignado' : 'Por completar'}` : ''}
                    </small>
                  </Checkbox>
                );
              })}
          </fieldset>
        ))}
      </div>
      {imp && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message={
            imp.antes === imp.despues
              ? `Conserva el nivel ${imp.antes}`
              : `El nivel pasa de ${imp.antes} a ${imp.despues}`
          }
          description={`${imp.agrega.length ? `Agrega: ${imp.agrega.join(', ').toLowerCase()}. ` : ''}Se actualiza cada ${imp.meses} meses.${imp.aprobacion ? ' Requiere aprobación.' : ''}`}
        />
      )}
      {error && (
        <p className="vincular__error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function PasoDatos({
  cfg,
  n,
  roles,
  captura,
  alCambiar,
  validar,
}: {
  cfg: Cfg;
  n: number;
  roles: number[];
  captura: Captura;
  alCambiar: (c: Captura) => void;
  validar: React.MutableRefObject<() => boolean>;
}) {
  const [financiera] = Form.useForm<Valores>();
  const [atributos] = Form.useForm<Valores>();
  const nivel = cfg.nivel(cfg.impacto(n, roles).despues);
  const camposAtributos = cfg.atributosDe(roles);
  const requisitos = cfg.requisitos(n, roles, captura);

  // Al continuar, lo escrito debe ser válido aunque falten datos
  useEffect(() => {
    validar.current = () => {
      const revisar = (form: typeof financiera, campos: Campo[], v: Valores) => {
        const errores = Object.fromEntries(
          campos
            .filter((c) => v[c.k] !== '' && v[c.k] !== undefined && v[c.k] !== null)
            .map((c) => [c.k, cfg.errorCampo(c, v[c.k])])
            .filter(([, e]) => e),
        );
        if (Object.keys(errores).length) mostrarErrores(form, errores);
        return !Object.keys(errores).length;
      };
      return (
        (!nivel.financiera || revisar(financiera, CFG_FINANCIERA, captura.financiera)) &&
        revisar(atributos, camposAtributos, captura.atributos)
      );
    };
    return () => {
      validar.current = () => true;
    };
  });

  return (
    <>
      <h2>Complete lo que falta</h2>
      <div className="vincular__datos">
        <div>
          {!!nivel.financiera && (
            <section>
              <h3>Información financiera</h3>
              <Form
                name="financiera"
                form={financiera}
                layout="vertical"
                requiredMark={false}
                initialValues={captura.financiera}
                onValuesChange={(_, v) =>
                  alCambiar({ ...captura, financiera: { ...captura.financiera, ...v } })
                }
              >
                <CamposFormulario
                  form={financiera}
                  campos={CFG_FINANCIERA}
                  valores={captura.financiera}
                />
              </Form>
            </section>
          )}
          {!!nivel.direcciones && (
            <Agregables
              cfg={cfg}
              nombre="direccion"
              titulo="Direcciones"
              boton="Agregar dirección"
              campos={CFG_DIRECCION_TERCERO}
              lista={captura.direcciones}
              texto={(x) => `${x.linea1}${x.linea2 ? `, ${x.linea2}` : ''}. ${x.ciudad}, ${x.pais}`}
              opciones={(c, v) => (c.k === 'ciudad' ? cfg.ciudadesDe(v.pais) : undefined)}
              alCambiar={(direcciones) => alCambiar({ ...captura, direcciones })}
            />
          )}
          {!!nivel.contacto && (
            <Agregables
              cfg={cfg}
              nombre="contacto"
              titulo="Información de contacto"
              boton="Agregar contacto"
              campos={CFG_CONTACTO_TERCERO}
              lista={captura.contactos}
              texto={(x) => `${x.tipo}: ${x.valor}`}
              revisar={(v): Record<string, string> => {
                const e = cfg.errorContacto(v);
                return e ? { valor: e } : {};
              }}
              alCambiar={(contactos) => alCambiar({ ...captura, contactos })}
            />
          )}
          {camposAtributos.length > 0 && (
            <section>
              <h3>Atributos del rol</h3>
              <Form
                name="atributos"
                form={atributos}
                layout="vertical"
                requiredMark={false}
                initialValues={captura.atributos}
                onValuesChange={(_, v) =>
                  alCambiar({ ...captura, atributos: { ...captura.atributos, ...v } })
                }
              >
                <CamposFormulario
                  form={atributos}
                  campos={camposAtributos}
                  valores={captura.atributos}
                />
              </Form>
            </section>
          )}
        </div>
        <aside>
          <h3>
            Requisitos{' '}
            <small>
              {requisitos.filter((x) => x.hecho).length} de {requisitos.length}
            </small>
          </h3>
          <ul>
            {requisitos.map((x) => (
              <li key={x.k} className={x.hecho ? 'vincular__requisito--hecho' : undefined}>
                {x.hecho ? <CheckCircleOutlined /> : <ClockCircleOutlined />}
                <span>
                  {x.nombre}
                  <small>
                    {x.origen}
                    {x.hecho ? '' : ' · Falta'}
                  </small>
                  {x.pend && <EtiquetaPendiente />}
                </span>
              </li>
            ))}
          </ul>
          <p className="texto-suave">
            Puede seguir aunque falten datos: los roles quedan incompletos.
          </p>
        </aside>
      </div>
    </>
  );
}

/** Lista de direcciones o contactos con su formulario para agregar. */
function Agregables({
  cfg,
  nombre,
  titulo,
  boton,
  campos,
  lista,
  texto,
  opciones,
  revisar,
  alCambiar,
}: {
  cfg: Cfg;
  nombre: string;
  titulo: string;
  boton: string;
  campos: Campo[];
  lista: Valores[];
  texto: (x: Valores) => string;
  opciones?: (c: Campo, v: Valores) => Opcion[] | undefined;
  revisar?: (v: Valores) => Record<string, string>;
  alCambiar: (l: Valores[]) => void;
}) {
  const [form] = Form.useForm<Valores>();
  const partida: Valores = Object.fromEntries(campos.map((c) => [c.k, c.inicial ?? '']));
  const valores = { ...partida, ...(Form.useWatch([], form) as Valores | undefined) };
  const agregar = () => {
    const v = { ...partida, ...(form.getFieldsValue(true) as Valores) };
    const errores = Object.fromEntries(
      campos
        .filter((c) => c.req || v[c.k])
        .map((c) => [c.k, cfg.errorCampo(c, v[c.k])])
        .filter(([, e]) => e),
    ) as Record<string, string>;
    const todos = Object.keys(errores).length ? errores : { ...revisar?.(v) };
    if (Object.keys(todos).length) return mostrarErrores(form, todos);
    alCambiar([...lista, v]);
    form.resetFields();
  };
  return (
    <section>
      <h3>{titulo}</h3>
      {lista.length > 0 && (
        <ul className="vincular__lista">
          {lista.map((x, i) => (
            <li key={`${texto(x)}-${i}`}>
              {texto(x)}
              <Button
                type="text"
                shape="circle"
                icon={<DeleteOutlined />}
                aria-label={`Quitar ${texto(x)}`}
                title="Quitar"
                onClick={() => alCambiar(lista.filter((_, j) => j !== i))}
              />
            </li>
          ))}
        </ul>
      )}
      <Form
        name={nombre}
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={partida}
        onValuesChange={(c) => 'pais' in c && form.setFieldValue('ciudad', '')}
        onFinish={agregar}
      >
        <CamposFormulario
          form={form}
          campos={campos}
          valores={valores}
          paisAsistente={paisConAsistente(cfg, valores.pais)}
          opciones={(c) => opciones?.(c, valores)}
        />
        <div className="vincular__acciones">
          <Button htmlType="submit" icon={<PlusOutlined />}>
            {boton}
          </Button>
        </div>
      </Form>
    </section>
  );
}

function PasoRevisar({
  cfg,
  n,
  roles,
  captura,
}: {
  cfg: Cfg;
  n: number;
  roles: number[];
  captura: Captura;
}) {
  const imp = cfg.impacto(n, roles);
  const faltan = cfg.requisitos(n, roles, captura).filter((x) => !x.hecho);
  const tercero = cfg.registro('terceros', n);
  const estado = faltan.length
    ? 'Incompleto'
    : imp.aprobacion
      ? 'Pendiente de aprobación'
      : 'Activo';
  const items: [string, React.ReactNode][] = [
    ['Tercero', tercero && cfg.titulo('terceros', tercero)],
    ['Roles', roles.map((x) => cfg.registro('roles-vinculados', x)?.v.nombre).join(', ')],
    ['Nivel de exigencia', imp.despues],
    ['Próxima actualización', `En ${imp.meses} meses`],
    ['Direcciones', captura.direcciones.length],
    ['Contactos', captura.contactos.length],
    ['Quedará en estado', <EstadoFlujo key="e" estado={estado} />],
  ];
  return (
    <>
      <div>
        <h2>Revise antes de guardar</h2>
        <p className="texto-suave">
          Puede guardar aunque falten datos: el rol queda pendiente hasta completarlo.
        </p>
      </div>
      <Descriptions
        layout="vertical"
        colon={false}
        column={{ xs: 1, sm: 2, md: 4 }}
        items={items.map(([label, children]) => ({ key: label, label, children }))}
      />
      {faltan.length > 0 && (
        <Alert
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          message="Falta por completar"
          description={`${faltan.map((x) => x.nombre).join(', ')}.`}
        />
      )}
    </>
  );
}
