import { ArrowRightOutlined, InfoCircleOutlined, WarningOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogoCliente } from '@/components/LogoCliente/LogoCliente';
import { llano } from '@/domain/formato';
import { useCatalogosQuery } from '@/hooks/usePagos';
import { useSesion } from '@/providers/SesionProvider';
import type { UsuarioId } from '@/types/pagos';
import { ElegirIntro, IntroAcceso, introInicial } from './Intros';
import './AccesoPage.css';

/** En la maqueta todos los usuarios usan esta contraseña. */
const CLAVE_DEMO = 'Orion2026';
const INTENTOS_MAX = 3;
/** En producción serían minutos; aquí segundos, para no frenar la demostración. */
const BLOQUEO_SEG = 30;
const DEMO: UsuarioId[] = ['psalazar', 'emoreno', 'mcastro', 'lgomez', 'jrios'];

interface Valores {
  usuario: string;
  clave: string;
}
type Aviso = { tipo: 'error' | 'info'; titulo: string; texto: string } | null;

/**
 * Acceso con usuario y contraseña (sesión del 21 de diciembre): ya no se elige el perfil.
 * Primero se valida el formato de cada campo; después las credenciales, sin decir cuál falló.
 */
export function AccesoPage() {
  const { entrar } = useSesion();
  const { data } = useCatalogosQuery();
  const navegar = useNavigate();
  const [form] = Form.useForm<Valores>();
  const [intro, setIntro] = useState(introInicial);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [mayusculas, setMayusculas] = useState(false);
  const [intentos, setIntentos] = useState(0);
  const [espera, setEspera] = useState(0);
  const resumen = useRef<HTMLDivElement>(null);

  const usuarioDe = (u: string) => llano(data?.usuarios[u]?.nombre ?? '').replace(' ', '.');

  useEffect(() => {
    if (!espera) return;
    const t = setTimeout(() => {
      setEspera(espera - 1);
      if (espera === 1) setAviso(null);
    }, 1000);
    return () => clearTimeout(t);
  }, [espera]);
  useEffect(() => {
    if (aviso) resumen.current?.focus();
  }, [aviso]);

  const iniciar = ({ usuario, clave }: Valores) => {
    if (espera) return;
    const nombre = usuario.trim().toLowerCase();
    const u = Object.keys(data?.usuarios ?? {}).find((k) => usuarioDe(k) === nombre);
    if (!u || clave !== CLAVE_DEMO) {
      const quedan = INTENTOS_MAX - intentos - 1;
      if (quedan > 0) {
        setIntentos(intentos + 1);
        return setAviso({
          tipo: 'error',
          titulo: 'No pudimos iniciar sesión',
          texto: `Usuario o contraseña incorrectos. ${quedan === 1 ? 'Le queda 1 intento' : `Le quedan ${quedan} intentos`} antes de bloquear el acceso.`,
        });
      }
      setIntentos(0);
      setEspera(BLOQUEO_SEG);
      return setAviso({
        tipo: 'error',
        titulo: 'No pudimos iniciar sesión',
        texto: `Por seguridad bloqueamos el acceso durante ${BLOQUEO_SEG} segundos. Si no recuerda su contraseña, use "¿Olvidó su contraseña?".`,
      });
    }
    entrar(u);
    navegar('/');
  };

  const verMayusculas = (e: React.KeyboardEvent) => setMayusculas(e.getModifierState('CapsLock'));

  return (
    <main className={`acceso acceso--${intro}`}>
      <div className="acceso__marca">
        <Orbitas />
        <img
          className="acceso__logo"
          src="./img/ORION_logo_negativo.svg"
          alt="ORION, by Kilonova Soft"
          width={249}
          height={140}
        />
        <IntroAcceso key={intro} tipo={intro} />
        <ElegirIntro actual={intro} alElegir={setIntro} />
      </div>
      <Card className="acceso__panel" variant="borderless">
        <Form<Valores>
          form={form}
          layout="vertical"
          className="acceso__formulario"
          requiredMark={false}
          validateTrigger="onSubmit"
          onFinish={iniciar}
          onValuesChange={() => aviso?.tipo === 'info' || setAviso(espera ? aviso : null)}
        >
          <div className="acceso__cliente">
            <LogoCliente />
          </div>
          <h1>Bienvenido</h1>
          <p className="acceso__nota">Ingrese con su usuario corporativo.</p>
          {aviso && (
            <div ref={resumen} tabIndex={-1} className="acceso__resumen">
              <Alert
                type={aviso.tipo}
                showIcon
                message={aviso.titulo}
                description={aviso.texto}
                role={aviso.tipo === 'error' ? 'alert' : 'status'}
              />
            </div>
          )}
          <Form.Item
            name="usuario"
            label="Usuario"
            rules={[
              { required: true, whitespace: true, message: 'Escriba su usuario.' },
              {
                pattern: /^\s*[a-zA-Z]+\.[a-zA-Z]+\s*$/,
                message: 'Use el formato nombre.apellido, sin espacios ni tildes.',
              },
            ]}
          >
            <Input autoComplete="username" placeholder="nombre.apellido" spellCheck={false} />
          </Form.Item>
          <Form.Item
            name="clave"
            label="Contraseña"
            extra={
              mayusculas && (
                <span className="acceso__mayusculas">
                  <WarningOutlined /> Las mayúsculas están activadas.
                </span>
              )
            }
            rules={[
              { required: true, message: 'Escriba su contraseña.' },
              { min: 8, message: 'La contraseña tiene al menos 8 caracteres.' },
            ]}
          >
            <Input.Password
              autoComplete="current-password"
              onKeyDown={verMayusculas}
              onKeyUp={verMayusculas}
            />
          </Form.Item>
          <div className="acceso__fila">
            <Button
              type="link"
              onClick={() =>
                setAviso({
                  tipo: 'info',
                  titulo: 'Recuperar contraseña',
                  texto:
                    'En producción le llegará un enlace a su correo corporativo. En esta maqueta use la contraseña de la demostración.',
                })
              }
            >
              ¿Olvidó su contraseña?
            </Button>
          </div>
          <Button
            type="primary"
            size="large"
            block
            htmlType="submit"
            disabled={espera > 0}
            icon={espera ? undefined : <ArrowRightOutlined />}
            iconPosition="end"
          >
            {espera ? `Intente de nuevo en ${espera} s` : 'Iniciar sesión'}
          </Button>
          <details className="acceso__demo">
            <summary>
              <InfoCircleOutlined /> Usuarios de la demostración
            </summary>
            <p>
              Contraseña para todos: <code>{CLAVE_DEMO}</code>. Elija uno para llenar el formulario.
            </p>
            <ul>
              {DEMO.filter((u) => data?.usuarios[u]).map((u) => (
                <li key={u}>
                  <Button
                    type="link"
                    size="small"
                    onClick={() => {
                      form.setFieldsValue({ usuario: usuarioDe(u), clave: CLAVE_DEMO });
                      form.setFields([
                        { name: 'usuario', errors: [] },
                        { name: 'clave', errors: [] },
                      ]);
                      if (!espera) setAviso(null);
                    }}
                  >
                    {usuarioDe(u)}
                  </Button>
                  <span>{data?.usuarios[u].rol}</span>
                </li>
              ))}
            </ul>
          </details>
        </Form>
      </Card>
    </main>
  );
}

/** Órbitas de fondo, tomadas del anillo del logo. */
const ESTRELLAS = [
  [90, 120, 3],
  [690, 90, 2.5],
  [730, 610, 3],
  [60, 560, 2.5],
  [300, 60, 2],
  [520, 750, 3],
  [210, 300, 2],
  [600, 250, 2],
];
const Orbitas = () => (
  <svg className="orbitas" viewBox="0 0 800 800" aria-hidden="true" focusable="false">
    <g className="orbitas__anillo">
      <circle className="orbitas__linea" cx="400" cy="400" r="250" />
      <circle className="orbitas__astro" cx="650" cy="400" r="5" />
    </g>
    <g className="orbitas__anillo orbitas__anillo--lento">
      <circle className="orbitas__linea" cx="400" cy="400" r="370" />
      <circle className="orbitas__astro orbitas__astro--naranja" cx="400" cy="30" r="7" />
      <circle className="orbitas__astro" cx="138" cy="662" r="4" />
    </g>
    <g className="orbitas__cielo">
      {ESTRELLAS.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </g>
  </svg>
);
