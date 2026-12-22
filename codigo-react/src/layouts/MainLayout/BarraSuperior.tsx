import {
  BellOutlined,
  ClockCircleOutlined,
  DownOutlined,
  GlobalOutlined,
  LogoutOutlined,
  MoonOutlined,
  PauseOutlined,
  RobotOutlined,
} from '@ant-design/icons';
import { Avatar, Dropdown, Switch, type MenuProps } from 'antd';
import { useState } from 'react';
import { EstadoConexion } from '@/components/EstadoConexion/EstadoConexion';
import { LogoCliente } from '@/components/LogoCliente/LogoCliente';
import { Numeral } from '@/components/Numeral/Numeral';
import { plural } from '@/domain/formato';
import { useSobreContenido } from '@/hooks/useSobreContenido';
import { usePaneles } from '@/providers/PanelesProvider';
import { usePreferencias } from '@/providers/PreferenciasProvider';
import { useSesion, useUsuario } from '@/providers/SesionProvider';
import type { Alerta, Nivel } from '@/types/pagos';
import './BarraSuperior.css';

/** Cliente, conexión, alertas y usuario. Sobre el contenido baja de tono para no competir con él. */
export function BarraSuperior({ alertas }: { alertas: Alerta[] }) {
  const usuario = useUsuario();
  const { abrirAlertas } = usePaneles();
  const {
    tema,
    animaciones,
    idioma,
    asistente,
    cambiarTema,
    cambiarAnimaciones,
    cambiarIdioma,
    cambiarAsistente,
  } = usePreferencias();
  const { salir } = useSesion();
  const { referencia, sobreContenido } = useSobreContenido<HTMLElement>();
  const [menuAbierto, setMenuAbierto] = useState(false);

  const nuevas = alertas.filter((a) => !a.leida);
  const criticas = nuevas.filter((a) => a.nivel === 3).length;
  const nivel = nuevas.reduce<Nivel>((n, a) => (a.nivel > n ? a.nivel : n), 0);

  const opcion = (key: string, icon: React.ReactNode, texto: string, activa: boolean) => ({
    key,
    icon,
    role: 'menuitemcheckbox',
    'aria-checked': activa,
    label: (
      <span className="barra-superior__opcion">
        {texto}
        <Switch size="small" checked={activa} tabIndex={-1} aria-hidden />
      </span>
    ),
  });
  const menu: MenuProps = {
    selectable: false,
    items: [
      {
        key: 'sesion',
        type: 'group',
        label: (
          <span className="barra-superior__sesion">
            <ClockCircleOutlined />
            Última sesión <strong>{usuario.ultimaSesion}</strong>
          </span>
        ),
      },
      { type: 'divider' },
      opcion('tema', <MoonOutlined />, 'Tema oscuro', tema === 'oscuro'),
      opcion('pausa', <PauseOutlined />, 'Pausar animaciones', !animaciones),
      opcion('idioma', <GlobalOutlined />, 'English', idioma === 'en'),
      opcion('asistente', <RobotOutlined />, 'Asistente Orión', asistente),
      { type: 'divider' },
      {
        key: 'salir',
        icon: <LogoutOutlined />,
        label: 'Cerrar sesión',
        className: 'barra-superior__salir',
      },
    ],
    onClick: ({ key }) => {
      if (key === 'tema') cambiarTema(tema !== 'oscuro');
      if (key === 'pausa') cambiarAnimaciones(!animaciones);
      if (key === 'idioma') cambiarIdioma(idioma === 'en' ? 'es' : 'en');
      if (key === 'asistente') cambiarAsistente(!asistente);
      if (key === 'salir') {
        setMenuAbierto(false);
        salir();
      }
    },
  };

  return (
    <header
      ref={referencia}
      className={`barra-superior ${sobreContenido ? 'barra-superior--sobre-contenido' : ''}`}
    >
      <div className="barra-superior__marca">
        <LogoCliente compacto />
        <EstadoConexion />
      </div>
      <div className="barra-superior__acciones">
        <button
          type="button"
          className="barra-superior__boton"
          aria-haspopup="dialog"
          aria-label={`Alertas, ${nuevas.length} sin leer${criticas ? `, ${plural(criticas, 'crítica', 'críticas')}` : ''}`}
          onClick={abrirAlertas}
        >
          <Numeral cuenta={nuevas.length} nivel={nivel} late={criticas > 0} enLinea>
            <BellOutlined className="barra-superior__campana" />
            <span className="barra-superior__texto">Alertas</span>
          </Numeral>
        </button>
        {/* El menú sigue abierto al cambiar una preferencia, para ver el resultado */}
        <Dropdown
          menu={menu}
          trigger={['click']}
          placement="bottomRight"
          overlayClassName="barra-superior__menu"
          open={menuAbierto}
          onOpenChange={(abierto, { source }) =>
            (source === 'trigger' || abierto) && setMenuAbierto(abierto)
          }
        >
          <button
            type="button"
            className="barra-superior__boton barra-superior__boton--usuario"
            aria-haspopup="menu"
            aria-expanded={menuAbierto}
          >
            <Avatar className="barra-superior__avatar" size={36}>
              {usuario.iniciales}
            </Avatar>
            <span className="barra-superior__usuario">
              <strong>{usuario.nombre}</strong>
              <small>{usuario.rol}</small>
            </span>
            <DownOutlined className="barra-superior__flecha" />
          </button>
        </Dropdown>
      </div>
    </header>
  );
}
