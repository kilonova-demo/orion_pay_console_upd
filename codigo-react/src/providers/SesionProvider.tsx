import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import { useCatalogos } from '@/hooks/usePagos';
import type { Permiso, UsuarioId } from '@/types/pagos';

interface Sesion {
  usuarioId: UsuarioId | null;
  entrar: (u: UsuarioId) => void;
  salir: () => void;
}
const Contexto = createContext<Sesion | null>(null);

/** Acceso directo para presentaciones: ?perfil=emoreno */
const perfilInicial = new URLSearchParams(window.location.search).get('perfil');

/** Persona que usa la aplicación. En producción vendría del inicio de sesión real. */
export function SesionProvider({ children }: PropsWithChildren) {
  const [usuarioId, setUsuarioId] = useState<UsuarioId | null>(perfilInicial);
  const valor = useMemo(
    () => ({ usuarioId, entrar: setUsuarioId, salir: () => setUsuarioId(null) }),
    [usuarioId],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

/** Página en la que empieza cada perfil. */
export function inicioDe(permisos: Permiso[]) {
  if (permisos.includes('analizar')) return '/gerencia';
  return permisos.includes('supervisar') ? '/tablero' : '/bandeja';
}

export function useSesion() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useSesion se usa dentro de SesionProvider.');
  return c;
}

/** Persona con sesión iniciada y sus permisos. Solo dentro de MainLayout. */
export function useUsuario() {
  const { usuarioId } = useSesion();
  const { usuarios } = useCatalogos();
  if (!usuarioId) throw new Error('useUsuario necesita una sesión iniciada.');
  const datos = usuarios[usuarioId];
  const puede = (p: Permiso) => datos.permisos.includes(p);
  return {
    id: usuarioId,
    ...datos,
    puede,
    esJefe: puede('supervisar'),
    esGerencia: puede('analizar'),
    inicio: inicioDe(datos.permisos),
  };
}
