import {
  AppstoreOutlined,
  HistoryOutlined,
  InboxOutlined,
  LineChartOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Numeral } from '@/components/Numeral/Numeral';
import { esTareaDe } from '@/domain/reglas';
import { useJornada } from '@/hooks/usePagos';
import { useUsuario } from '@/providers/SesionProvider';
import type { Nivel } from '@/types/pagos';

export interface Seccion {
  ruta: string;
  nombre: string;
  icono: ReactNode;
}

/** Secciones que ve cada perfil, con sus pendientes. */
export function useSecciones(): Seccion[] {
  const usuario = useUsuario();
  const { data } = useJornada();
  const mias = data?.operaciones.filter((o) => esTareaDe(o, usuario.id)) ?? [];
  const nivel = mias.reduce<Nivel>((n, o) => (o.plazo.nivel > n ? o.plazo.nivel : n), 0);
  const late = mias.some((o) => o.plazo.nivel === 3 && !o.vista);
  const bandeja: Seccion = {
    ruta: '/bandeja',
    nombre: 'Mi bandeja',
    icono: (
      <Numeral cuenta={mias.length} nivel={nivel} late={late}>
        <InboxOutlined />
      </Numeral>
    ),
  };
  const secciones: (Seccion | false)[] = [
    usuario.esGerencia && {
      ruta: '/gerencia',
      nombre: 'Resultados',
      icono: <LineChartOutlined />,
    },
    usuario.esJefe && { ruta: '/tablero', nombre: 'Tablero', icono: <AppstoreOutlined /> },
    !usuario.esGerencia && bandeja,
    { ruta: '/historico', nombre: 'Histórico', icono: <HistoryOutlined /> },
    usuario.puede('configurar') && {
      ruta: '/configuracion',
      nombre: 'Configuración',
      icono: <SettingOutlined />,
    },
  ];
  return secciones.filter((s) => !!s);
}

/** Los formularios pertenecen a la bandeja y cada catálogo, a Configuración. */
export function seccionActiva(ruta: string) {
  if (ruta.startsWith('/operaciones')) return '/bandeja';
  return ruta.startsWith('/configuracion') ? '/configuracion' : ruta;
}
