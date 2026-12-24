import { Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AsistenteOrion } from '@/components/AsistenteOrion/AsistenteOrion';
import { DetalleOperacion } from '@/components/DetalleOperacion/DetalleOperacion';
import { DetalleTarea } from '@/components/DetalleTarea/DetalleTarea';
import { DialogoReasignar } from '@/components/DialogoReasignar/DialogoReasignar';
import { PanelAlertas } from '@/components/PanelAlertas/PanelAlertas';
import { useAlertas, useCatalogosQuery } from '@/hooks/usePagos';
import { AccesoPage } from '@/pages/Acceso/AccesoPage';
import { PanelesProvider } from '@/providers/PanelesProvider';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useSesion, useUsuario } from '@/providers/SesionProvider';
import { TiempoRealProvider } from '@/providers/TiempoRealProvider';
import { plural } from '@/domain/formato';
import { BarraDemo } from './BarraDemo';
import { BarraSuperior } from './BarraSuperior';
import { MenuLateral } from './MenuLateral';
import { NavegacionMovil } from './NavegacionMovil';
import './MainLayout.css';

const TITULO = 'ORION · Pago a proveedores';

/** Marco de toda la aplicación. Sin sesión muestra el acceso; las rutas solo existen dentro. */
export function MainLayout() {
  const { usuarioId } = useSesion();
  const { data, isPending } = useCatalogosQuery();

  useEffect(() => {
    if (!usuarioId) document.title = TITULO;
  }, [usuarioId]);

  if (isPending || !data) return <Spin fullscreen tip="Cargando ORION" />;
  if (!usuarioId || !data.usuarios[usuarioId]) return <AccesoPage />;
  return (
    <PanelesProvider>
      <TiempoRealProvider>
        <Marco />
      </TiempoRealProvider>
    </PanelesProvider>
  );
}

function Marco() {
  const usuario = useUsuario();
  const { asistente } = usePreferencias();
  const { pathname } = useLocation();
  const { data: alertas = [] } = useAlertas(usuario.id);
  const [menuFijo, setMenuFijo] = useState(false);
  const contenido = useRef<HTMLElement>(null);

  const criticas = alertas.filter((a) => !a.leida && a.nivel === 3).length;
  useEffect(() => {
    document.title = criticas ? `(${plural(criticas, 'crítica', 'críticas')}) ${TITULO}` : TITULO;
  }, [criticas]);

  // Al cambiar de página se empieza arriba y el lector de pantalla entra al contenido
  useEffect(() => {
    window.scrollTo(0, 0);
    contenido.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className={`main-layout ${menuFijo ? 'main-layout--menu-fijo' : ''}`}>
      <a
        className="main-layout__salto"
        href="#contenido"
        onClick={(e) => {
          e.preventDefault();
          contenido.current?.focus();
        }}
      >
        Saltar al contenido
      </a>
      <BarraDemo />
      <MenuLateral fijo={menuFijo} alFijar={setMenuFijo} />
      <div className="main-layout__cuerpo">
        <BarraSuperior alertas={alertas} />
        <main className="main-layout__contenido" id="contenido" ref={contenido} tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <NavegacionMovil />
      {asistente && <AsistenteOrion key={usuario.id} />}
      <DetalleOperacion />
      <DetalleTarea />
      <DialogoReasignar />
      <PanelAlertas alertas={alertas} />
    </div>
  );
}
