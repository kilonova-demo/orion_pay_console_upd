import { useEffect, useRef, useState } from 'react';

/** Marca del elemento donde termina el encabezado y empieza el contenido. */
export const MARCA_CONTENIDO = 'data-inicio-contenido';

/** Indica si el elemento fijo ya pasó del encabezado y está sobre el contenido. */
export function useSobreContenido<T extends HTMLElement>() {
  const referencia = useRef<T>(null);
  const [sobreContenido, setSobreContenido] = useState(false);

  useEffect(() => {
    const medir = () => {
      const inicio = document.querySelector(`[${MARCA_CONTENIDO}]`);
      const fijo = referencia.current;
      setSobreContenido(
        !!inicio &&
          !!fijo &&
          inicio.getBoundingClientRect().top < fijo.getBoundingClientRect().bottom,
      );
    };
    // El alto de la página cambia al navegar y al cargar datos
    const observador = new ResizeObserver(medir);
    observador.observe(document.body);
    window.addEventListener('scroll', medir, { passive: true });
    return () => {
      observador.disconnect();
      window.removeEventListener('scroll', medir);
    };
  }, []);

  return { referencia, sobreContenido };
}
