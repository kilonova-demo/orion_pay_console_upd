import {
  AppstoreOutlined,
  BankOutlined,
  CheckOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  EyeOutlined,
  FileTextOutlined,
  LineChartOutlined,
  LockOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  SwapOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Tooltip } from 'antd';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import './Intros.css';

/**
 * Tres propuestas de entrada para el panel izquierdo (sesión del 21 de diciembre):
 * A corporativa, B escalable o modular y C un pago que recorre el flujo hasta quedar a tiempo.
 * Sin animaciones quedan en su estado final, así se entienden también en pausa.
 */
export const INTROS = ['corporativa', 'modular', 'recorrido'] as const;
export type Intro = (typeof INTROS)[number];

/** La entrada es la corporativa (23-dic-2026). Las otras se conservan: ?intro=modular o recorrido. */
export function introInicial(): Intro {
  const k = new URLSearchParams(location.search).get('intro');
  return INTROS.find((i) => i === k) ?? 'corporativa';
}

export function IntroAcceso({ tipo }: { tipo: Intro }) {
  if (tipo === 'modular') return <Modular />;
  if (tipo === 'recorrido') return <Recorrido />;
  return <Corporativa />;
}

/** Lo que explica cada concepto sale de la reunión del 23-dic-2026. */
const CONCEPTOS: [string, ReactNode, string][] = [
  [
    'Escalable',
    <LineChartOutlined />,
    'Empiece con pagos y sume créditos, compras o contratos. Cada módulo nuevo se usa de la misma forma.',
  ],
  [
    'Visibilidad',
    <EyeOutlined />,
    'Al entrar sabe qué tiene que hacer hoy, qué está por vencer y qué ya venció.',
  ],
  [
    'Control',
    <SafetyCertificateOutlined />,
    'Usted decide y no trabaja a ciegas: ve en qué paso va cada operación, quién la tiene y si cumple sus tiempos.',
  ],
  [
    'Automatización',
    <SettingOutlined />,
    'Es flexible: usted define las reglas, los pasos de cada proceso y las alertas que quiere recibir.',
  ],
  [
    'Cumplimiento regulatorio',
    <CheckOutlined />,
    'Es seguro y sigue la reglamentación. Cada movimiento queda registrado, con quién lo hizo y cuándo.',
  ],
  [
    'Integración empresarial',
    <SwapOutlined />,
    'Se conecta con las aplicaciones que su empresa ya usa, para no repetir el trabajo en cada una.',
  ],
  [
    'Enfoque en procesos',
    <AppstoreOutlined />,
    'Abra un proceso y vea sus pasos. Ahí mismo aprueba, devuelve o rechaza, sin saltar entre pantallas.',
  ],
  [
    'Confiabilidad',
    <LockOutlined />,
    'El trabajo no se queda en un correo que nadie más puede ver. Cada tarea tiene responsable y plazo.',
  ],
];
/** Un concepto con su descripción: al pasar el cursor, con Tab o al tocarlo. Escape la cierra. */
function Concepto({
  nombre,
  icono,
  detalle,
}: {
  nombre: string;
  icono: ReactNode;
  detalle: string;
}) {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('keydown', cerrar);
    return () => document.removeEventListener('keydown', cerrar);
  }, [abierto]);
  return (
    <Tooltip
      title={detalle}
      open={abierto}
      onOpenChange={setAbierto}
      trigger={['hover', 'focus']}
      placement="topLeft"
      color="#fff"
      overlayClassName="concepto__globo"
    >
      <button type="button" className="concepto">
        {icono}
        <strong>{nombre}</strong>
      </button>
    </Tooltip>
  );
}

/** A · Corporativa: sobria, pone primero a la entidad y la confianza. */
const Corporativa = () => (
  <article className="intro intro--corporativa" aria-labelledby="intro-a">
    <p className="intro__cliente">
      <img src="./img/cliente_simbolo.svg" alt="" width={56} height={56} />
      <span>
        <strong>Fiduciaria</strong>
        <span>Gestión patrimonial</span>
      </span>
    </p>
    <h2 id="intro-a">Todos sus procesos, en un solo lugar</h2>
    <p className="intro__bajada">
      Registre, apruebe y consulte desde una plataforma que se conecta con sus aplicaciones.
    </p>
    <ul className="intro__confianza">
      {CONCEPTOS.map(([nombre, icono, detalle]) => (
        <li key={nombre}>
          <Concepto nombre={nombre} icono={icono} detalle={detalle} />
        </li>
      ))}
    </ul>
  </article>
);

const MODULOS = [
  { nombre: 'Pago a proveedores', icono: <DollarOutlined />, clase: 'modulo--activo' },
  { nombre: 'Contabilidad', icono: <FileTextOutlined /> },
  { nombre: 'Tesorería', icono: <BankOutlined /> },
  { nombre: 'Fondos', icono: <LineChartOutlined /> },
  { nombre: 'Terceros', icono: <TeamOutlined /> },
  { nombre: 'Su próximo módulo', icono: <PlusOutlined />, clase: 'modulo--nuevo' },
];

/** B · Modular: un núcleo con módulos que se conectan uno a uno. */
const Modular = () => (
  <article className="intro intro--modular" aria-labelledby="intro-b">
    <div className="modulos" aria-hidden="true">
      {/* Conectores del núcleo a cada módulo: van primero para quedar detrás de los cuadros */}
      {MODULOS.map((m, i) => (
        <span
          key={`conector-${m.nombre}`}
          className="modulos__conector"
          style={{ '--a': `${i * 60}deg`, '--d': `${0.3 + i * 0.4}s` } as CSSProperties}
        />
      ))}
      <span className="modulos__nucleo">
        <img src="./img/ORION_simbolo_negativo.svg" alt="" width={70} height={70} />
      </span>
      {MODULOS.map((m, i) => (
        <span
          key={m.nombre}
          className={`modulo ${m.clase ?? ''}`}
          style={{ '--a': `${i * 60}deg`, '--d': `${0.3 + i * 0.4}s` } as CSSProperties}
        >
          {m.icono}
          {m.nombre}
        </span>
      ))}
    </div>
    <h2 id="intro-b">Un núcleo, todos sus procesos</h2>
    <p className="intro__bajada">
      Active los módulos que necesita hoy y sume los demás sin cambiar de plataforma. Los flujos,
      las reglas y los tiempos se configuran, no se programan.
    </p>
  </article>
);

const PASOS = [
  { nombre: 'Registro', marca: '1', d: '0.6s' },
  { nombre: 'Complemento', marca: '2', d: '1.8s' },
  { nombre: 'Autorización', marca: <SafetyCertificateOutlined />, d: '3s', firma: true },
  { nombre: 'Pago', marca: '3', d: '4.2s' },
];

/** C · Recorrido: un pago cruza el cinturón de Orión hasta quedar pagado a tiempo. */
const Recorrido = () => (
  <article className="intro intro--recorrido" aria-labelledby="intro-c">
    <div className="intro-recorrido" aria-hidden="true">
      <div className="intro-recorrido__ficha">
        <strong>PAG-000148</strong>
        <span>Constructora Andina S.A.S.</span>
        <b>$ 84.000.000</b>
        <span className="intro-recorrido__reloj">
          <ClockCircleOutlined />
          <span className="intro-recorrido__textos">
            <i>Quedan 1 h 40 min</i>
            <i>Quedan 55 min</i>
            <i>Quedan 20 min</i>
            <i>Pagado a tiempo</i>
          </span>
        </span>
      </div>
      <ol className="intro-recorrido__cinturon">
        {PASOS.map((p) => (
          <li
            key={p.nombre}
            className={p.firma ? 'intro-recorrido__firma' : ''}
            style={{ '--d': p.d } as CSSProperties}
          >
            <span>{p.marca}</span>
            {p.nombre}
          </li>
        ))}
      </ol>
    </div>
    <h2 id="intro-c">Cada pago, de punta a punta y a tiempo</h2>
    <p className="intro__bajada">
      Registro, complemento, autorización y pago: cada paso con su responsable y su alerta.
    </p>
  </article>
);
