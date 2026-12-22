import { Link, useLocation } from 'react-router-dom';
import { seccionActiva, useSecciones } from './navegacion';
import './NavegacionMovil.css';

/** En pantallas pequeñas el menú pasa abajo, con etiquetas: no hay cursor para verlas. */
export function NavegacionMovil() {
  const secciones = useSecciones();
  const { pathname } = useLocation();
  return (
    <nav className="navegacion-movil" aria-label="Principal">
      {secciones.map((s) => (
        <Link
          key={s.ruta}
          to={s.ruta}
          className="navegacion-movil__enlace"
          aria-current={seccionActiva(pathname) === s.ruta ? 'page' : undefined}
        >
          <span className="navegacion-movil__icono">{s.icono}</span>
          {s.nombre}
        </Link>
      ))}
    </nav>
  );
}
