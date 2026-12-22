import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react';
import { almacen } from '@/providers/PreferenciasProvider';

/** Primera letra: s superior, i inferior. Segunda: i izquierda, d derecha. */
export type Esquina = 'si' | 'sd' | 'ii' | 'id';
const CLAVE = 'orion-esquina';
const esEsquina = (v: string | null): v is Esquina => !!v && ['si', 'sd', 'ii', 'id'].includes(v);
const masCercana = (r: DOMRect) =>
  `${r.top + r.height / 2 < window.innerHeight / 2 ? 's' : 'i'}${r.left + r.width / 2 < window.innerWidth / 2 ? 'i' : 'd'}` as Esquina;

/**
 * Arrastre con imán a las esquinas. La posición durante el arrastre se escribe en el
 * elemento, no en el estado: así React no vuelve a pintar con cada movimiento.
 */
export function useEsquina(raiz: RefObject<HTMLElement>, alArrastrar: () => void) {
  const [esquina, setEsquina] = useState<Esquina>(() => {
    const guardada = almacen.leer(CLAVE);
    return esEsquina(guardada) ? guardada : 'id';
  });
  const [destino, setDestino] = useState<Esquina | null>(null);
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const movido = useRef(false);
  const desde = useRef<DOMRect | null>(null);

  const mudar = (e: Esquina) => {
    desde.current = raiz.current?.getBoundingClientRect() ?? null;
    almacen.guardar(CLAVE, e);
    setDestino(null);
    setEsquina(e);
    // Si vuelve a la misma esquina no hay cambio de estado: se suelta aquí
    if (e === esquina) raiz.current?.style.removeProperty('translate');
  };

  // Anima desde donde estaba hasta la esquina nueva
  useLayoutEffect(() => {
    const el = raiz.current;
    const antes = desde.current;
    if (!el || !antes) return;
    desde.current = null;
    el.style.transition = 'none';
    el.style.translate = '0 0';
    const ahora = el.getBoundingClientRect();
    el.style.translate = `${antes.left - ahora.left}px ${antes.top - ahora.top}px`;
    void el.offsetWidth; // aplica el punto de partida antes de animar
    el.style.removeProperty('transition');
    el.style.translate = '0 0';
  }, [esquina, raiz]);

  const soltar = () => {
    if (!inicio.current) return;
    inicio.current = null;
    raiz.current?.style.removeProperty('transition');
    if (movido.current && raiz.current) mudar(masCercana(raiz.current.getBoundingClientRect()));
  };

  const eventos = {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      movido.current = false;
      if (e.button) return;
      inicio.current = { x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent) => {
      const el = raiz.current;
      if (!inicio.current || !el) return;
      const dx = e.clientX - inicio.current.x;
      const dy = e.clientY - inicio.current.y;
      if (!movido.current && Math.hypot(dx, dy) < 8) return;
      if (!movido.current) alArrastrar();
      movido.current = true;
      el.style.transition = 'none';
      el.style.translate = `${dx}px ${dy}px`;
      setDestino(masCercana(el.getBoundingClientRect()));
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
    onKeyDown: (e: KeyboardEvent) => {
      const [v, h] = esquina;
      const nueva = {
        ArrowUp: `s${h}`,
        ArrowDown: `i${h}`,
        ArrowLeft: `${v}i`,
        ArrowRight: `${v}d`,
      }[e.key] as Esquina | undefined;
      if (!nueva) return;
      e.preventDefault();
      mudar(nueva);
    },
  };

  /** El clic que sigue a un arrastre no abre el panel. */
  const fueArrastre = () => {
    const si = movido.current;
    movido.current = false;
    return si;
  };
  return { esquina, destino, arrastrando: destino !== null, eventos, fueArrastre };
}
