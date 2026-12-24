import {
  AppstoreOutlined,
  FileSearchOutlined,
  InboxOutlined,
  LineChartOutlined,
  SettingOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Numeral } from '@/components/Numeral/Numeral';
import { repartirTareas } from '@/domain/modulos';
import { useCatalogos, useJornada } from '@/hooks/usePagos';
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
  const { usuarios } = useCatalogos();
  const mias = data ? repartirTareas(data, usuarios, usuario.id).mias : [];
  const nivel = mias.reduce<Nivel>((n, o) => (o.plazo.nivel > n ? o.plazo.nivel : n), 0);
  const late = mias.some((o) => o.plazo.nivel === 3 && !o.vista);
  const bandeja: Seccion = {
    ruta: '/bandeja',
    nombre: 'Mis tareas',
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
    { ruta: '/transacciones', nombre: 'Transacciones', icono: <SwapOutlined /> },
    { ruta: '/consultas', nombre: 'Consultas', icono: <FileSearchOutlined /> },
    usuario.puede('configurar') && {
      ruta: '/configuracion',
      nombre: 'Configuración',
      icono: <SettingOutlined />,
    },
  ];
  return secciones.filter((s) => !!s);
}

/** Los formularios pertenecen a Mis tareas; el histórico, a Consultas, y cada catálogo, a Configuración. */
export function seccionActiva(ruta: string) {
  if (ruta.startsWith('/operaciones')) return '/bandeja';
  if (ruta === '/historico' || ruta.startsWith('/consultas')) return '/consultas';
  return ruta.startsWith('/configuracion') ? '/configuracion' : ruta;
}
