import { Button } from 'antd';
import { Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { ICONO_NIVEL } from '@/components/iconos';
import { dinero } from '@/domain/formato';
import { NIVELES } from '@/domain/parametros';
import { esTareaDe } from '@/domain/reglas';
import { useJornada } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { useUsuario } from '@/providers/SesionProvider';
import type { RespuestaAsistente } from '@/types/pagos';

const EXPLICACION = [
  [3, 'Venció el plazo. Se avisa a jefatura.'],
  [2, 'Está por vencer. Se envía un recordatorio.'],
  [1, 'Conviene tenerla presente.'],
] as const;

/** Convierte **texto** en negrita, sin interpretar HTML. */
const ConNegritas = ({ texto }: { texto: string }) => (
  <p>
    {texto
      .split('**')
      .map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : <Fragment key={i}>{t}</Fragment>))}
  </p>
);

export function Sugerencias({ alElegir }: { alElegir: (pregunta: string) => void }) {
  const { esJefe, esGerencia } = useUsuario();
  const preguntas = esGerencia
    ? [
        '¿Cómo va el mes?',
        '¿Por qué se incumple?',
        '¿Qué día hay más carga?',
        '¿Qué puedo mejorar?',
      ]
    : [
        '¿Qué atiendo primero?',
        esJefe ? '¿Quién tiene más carga?' : '¿Qué está por vencer?',
        '¿Cuánto se ha pagado hoy?',
        '¿Cuánto falta para el cierre?',
      ];
  return (
    <div className="orion__sugerencias">
      {preguntas.map((p) => (
        <Button key={p} size="small" shape="round" onClick={() => alElegir(p)}>
          {p}
        </Button>
      ))}
    </div>
  );
}

interface Props {
  respuesta: RespuestaAsistente;
  alPreguntar: (p: string) => void;
  alSalir: () => void;
}

export function MensajeOrion({ respuesta: r, alPreguntar, alSalir }: Props) {
  const { verOperacion, abrirReasignar, abrirAlertas } = usePaneles();
  const { data } = useJornada();
  const navegar = useNavigate();

  const ejecutar = () => {
    const { accion } = r;
    if (!accion) return;
    alSalir();
    if (accion.tipo === 'ver' && accion.id) verOperacion(accion.id);
    if (accion.tipo === 'alertas') abrirAlertas();
    if (accion.tipo === 'nueva') navegar('/operaciones/nueva');
    if (accion.tipo === 'repartir' && accion.id) {
      const de = accion.id;
      abrirReasignar(
        de,
        (data?.operaciones ?? []).filter((o) => esTareaDe(o, de)).map((o) => o.id),
      );
    }
  };

  return (
    <div className="orion__dice">
      <ConNegritas texto={r.texto} />
      {r.operaciones && (
        <ul className="orion__operaciones">
          {r.operaciones.map((o) => (
            <li key={o.id}>
              <Button
                type="link"
                onClick={() => {
                  alSalir();
                  verOperacion(o.id);
                }}
              >
                {o.id}
              </Button>
              <span>
                {o.proveedorNombre}
                <small>
                  {dinero(o.valor)} · {o.plazo.texto}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
      {!!r.restantes && <p>Y {r.restantes} más.</p>}
      {r.explicaNiveles && (
        <ul className="orion__niveles">
          {EXPLICACION.map(([n, texto]) => {
            const Icono = ICONO_NIVEL[n];
            return (
              <li key={n}>
                <Icono className={`orion__nivel orion__nivel--${NIVELES[n].clave}`} />
                <span>
                  <strong>{NIVELES[n].nombre}.</strong> {texto}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {r.accion && (
        <Button type="primary" size="small" onClick={ejecutar}>
          {r.accion.texto}
        </Button>
      )}
      {r.sugiere && <Sugerencias alElegir={alPreguntar} />}
    </div>
  );
}
