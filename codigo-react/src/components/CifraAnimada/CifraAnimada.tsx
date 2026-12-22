import { useEffect, useRef, useState } from 'react';
import { usePreferencias } from '@/providers/PreferenciasProvider';

/** Números escritos en formato colombiano: 1.234.567 o 85,1. */
const NUMERO = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;

interface Ficha {
  valor: number;
  decimales: number;
  miles: boolean;
}
const leer = (texto: string): Ficha[] =>
  (texto.match(NUMERO) ?? []).map((t) => {
    const [entero, fraccion = ''] = t.split(',');
    return {
      valor: Number(`${entero.replaceAll('.', '')}.${fraccion || 0}`),
      decimales: fraccion.length,
      miles: entero.includes('.'),
    };
  });
const escribir = (n: number, f: Ficha) =>
  n.toLocaleString('es-CO', {
    minimumFractionDigits: f.decimales,
    maximumFractionDigits: f.decimales,
    useGrouping: f.miles,
  });
/** Arranca rápido y frena al llegar: se siente como un contador. */
const frenar = (t: number) => 1 - (1 - t) ** 3;

/**
 * Cuenta desde el valor anterior (o desde cero al aparecer) hasta el texto final. Anima todas
 * las cifras del texto a la vez y respeta su formato: «$ 85,1 M», «92,4 %», «1 h 39 min».
 * El lector de pantalla solo oye el valor final. Con las animaciones en pausa, no se mueve.
 */
export function CifraAnimada({ texto, duracion = 900 }: { texto: string; duracion?: number }) {
  const { animaciones } = usePreferencias();
  // Lo que se ve en pantalla: el contador sigue desde ahí si el valor cambia a mitad de camino
  const mostrado = useRef<string | null>(null);
  const [visible, setVisible] = useState(() => (animaciones ? texto.replace(NUMERO, '0') : texto));

  useEffect(() => {
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const destino = leer(texto);
    const desde = mostrado.current === null ? [] : leer(mostrado.current);
    const fijar = (v: string) => {
      mostrado.current = v;
      setVisible(v);
    };
    if (!animaciones || reducido || !destino.length) {
      fijar(texto);
      return;
    }
    // Si cambió la forma del texto, se cuenta desde cero
    const inicio = desde.length === destino.length ? desde : destino.map(() => ({ valor: 0 }));
    if (inicio.every((f, i) => f.valor === destino[i].valor)) {
      fijar(texto);
      return;
    }
    let cuadro = 0;
    const t0 = performance.now();
    const pintar = (ahora: number) => {
      const t = Math.min(1, (ahora - t0) / duracion);
      let i = 0;
      fijar(
        t === 1
          ? texto
          : texto.replace(NUMERO, () => {
              const f = destino[i];
              const v = inicio[i].valor + (f.valor - inicio[i].valor) * frenar(t);
              i += 1;
              return escribir(v, f);
            }),
      );
      if (t < 1) cuadro = requestAnimationFrame(pintar);
    };
    cuadro = requestAnimationFrame(pintar);
    // Respaldo: si el navegador pausa los cuadros (pestaña en segundo plano, impresión),
    // la cifra final aparece igual al terminar el tiempo
    const respaldo = window.setTimeout(() => fijar(texto), duracion + 250);
    return () => {
      cancelAnimationFrame(cuadro);
      window.clearTimeout(respaldo);
    };
  }, [texto, animaciones, duracion]);

  return (
    <>
      <span className="cifra-animada" aria-hidden="true">
        {visible}
      </span>
      <span className="solo-lector">{texto}</span>
    </>
  );
}
