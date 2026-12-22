import {
  BankOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  FileTextOutlined,
  HistoryOutlined,
  LineChartOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { CSSProperties } from 'react';
import { almacen } from '@/providers/PreferenciasProvider';
import './Intros.css';

/**
 * Tres propuestas de entrada para el panel izquierdo (sesión del 21 de diciembre):
 * A corporativa, B escalable o modular y C un pago que recorre el flujo hasta quedar a tiempo.
 * Sin animaciones quedan en su estado final, así se entienden también en pausa.
 */
export const INTROS = ['corporativa', 'modular', 'recorrido'] as const;
export type Intro = (typeof INTROS)[number];

export function introInicial(): Intro {
  const k = new URLSearchParams(location.search).get('intro') ?? almacen.leer('orion-intro');
  return INTROS.find((i) => i === k) ?? 'corporativa';
}

const NOMBRES: Record<Intro, string> = {
  corporativa: 'Corporativa',
  modular: 'Modular',
  recorrido: 'Recorrido',
};

export function ElegirIntro({ actual, alElegir }: { actual: Intro; alElegir: (k: Intro) => void }) {
  return (
    <div className="intro__elegir" role="group" aria-label="Propuesta de entrada">
      <span>Propuesta de entrada</span>
      {INTROS.map((k) => (
        <button
          key={k}
          type="button"
          aria-pressed={actual === k}
          onClick={() => {
            almacen.guardar('orion-intro', k);
            alElegir(k);
          }}
        >
          {NOMBRES[k]}
        </button>
      ))}
    </div>
  );
}

export function IntroAcceso({ tipo }: { tipo: Intro }) {
  if (tipo === 'modular') return <Modular />;
  if (tipo === 'recorrido') return <Recorrido />;
  return <Corporativa />;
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
    <h2 id="intro-a">Pagos a proveedores con control de punta a punta</h2>
    <p className="intro__bajada">
      Cada operación con su responsable, su plazo y su soporte, en una sola plataforma.
    </p>
    <ul className="intro__confianza">
      <li>
        <SafetyCertificateOutlined />
        <span>
          <strong>Autorizaciones por monto</strong>
          Las reglas de la entidad deciden quién firma.
        </span>
      </li>
      <li>
        <HistoryOutlined />
        <span>
          <strong>Trazabilidad completa</strong>
          Quién hizo qué, a qué hora y por qué.
        </span>
      </li>
      <li>
        <ClockCircleOutlined />
        <span>
          <strong>Tiempos de servicio</strong>
          Alertas antes de que un pago se venza.
        </span>
      </li>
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
