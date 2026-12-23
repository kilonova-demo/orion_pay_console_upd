import { App, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import esES from 'antd/locale/es_ES';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { FAVORITOS_INICIALES, RECIENTES_INICIALES, vigentes } from '@/domain/configuracion';
import { aplicarIdioma, idiomaInicial, type Idioma } from '@/i18n/idioma';
import { crearTemaAntd } from '@/theme/antdTheme';
import { aplicarTokens, type Tema } from '@/theme/tokens';

interface Preferencias {
  tema: Tema;
  animaciones: boolean;
  cambiarTema: (oscuro: boolean) => void;
  cambiarAnimaciones: (activas: boolean) => void;
  /** Español o inglés: toda la maqueta se traduce al vuelo. */
  idioma: Idioma;
  cambiarIdioma: (l: Idioma) => void;
  /** El asistente Orión puede apagarse desde el menú del usuario. */
  asistente: boolean;
  cambiarAsistente: (activo: boolean) => void;
  /** Catálogos de configuración con acceso directo. */
  favoritos: string[];
  alternarFavorito: (id: string) => void;
  /** Últimos catálogos abiertos; el primero es el más reciente. */
  recientes: string[];
  anotarReciente: (id: string, maximo: number) => void;
}
const Contexto = createContext<Preferencias | null>(null);

/** El almacenamiento puede estar bloqueado: en ese caso dura lo que dure la página. */
export const almacen = {
  leer: (clave: string) => {
    try {
      return localStorage.getItem(clave);
    } catch {
      return null;
    }
  },
  guardar: (clave: string, valor: string) => {
    try {
      localStorage.setItem(clave, valor);
    } catch {
      /* sin almacenamiento */
    }
  },
};

/** Tema, animaciones, idioma y asistente. También configura Ant Design. */
export function PreferenciasProvider({ children }: PropsWithChildren) {
  const [tema, setTema] = useState<Tema>(() =>
    almacen.leer('orion-tema') === 'oscuro' ? 'oscuro' : 'claro',
  );
  const [animaciones, setAnimaciones] = useState(() => almacen.leer('orion-animaciones') !== 'no');
  const [idioma, setIdioma] = useState<Idioma>(() => idiomaInicial(almacen.leer('orion-idioma')));
  const [asistente, setAsistente] = useState(() => almacen.leer('orion-asistente') !== 'no');

  const [favoritos, setFavoritos] = useState(() =>
    vigentes(almacen.leer('orion-favoritos')?.split(',') ?? FAVORITOS_INICIALES),
  );

  const [recientes, setRecientes] = useState(() =>
    vigentes(almacen.leer('orion-recientes')?.split(',') ?? RECIENTES_INICIALES),
  );

  useLayoutEffect(() => aplicarTokens(tema), [tema]);
  useLayoutEffect(() => {
    document.body.classList.toggle('sin-animaciones', !animaciones);
  }, [animaciones]);
  useLayoutEffect(() => aplicarIdioma(idioma), [idioma]);

  const valor = useMemo<Preferencias>(
    () => ({
      tema,
      animaciones,
      cambiarTema: (oscuro) => {
        setTema(oscuro ? 'oscuro' : 'claro');
        almacen.guardar('orion-tema', oscuro ? 'oscuro' : 'claro');
      },
      cambiarAnimaciones: (activas) => {
        setAnimaciones(activas);
        almacen.guardar('orion-animaciones', activas ? 'si' : 'no');
      },
      idioma,
      cambiarIdioma: (l) => {
        setIdioma(l);
        almacen.guardar('orion-idioma', l);
      },
      asistente,
      cambiarAsistente: (activo) => {
        setAsistente(activo);
        almacen.guardar('orion-asistente', activo ? 'si' : 'no');
      },
      favoritos,
      alternarFavorito: (id) => {
        const lista = favoritos.includes(id)
          ? favoritos.filter((f) => f !== id)
          : [...favoritos, id];
        setFavoritos(lista);
        almacen.guardar('orion-favoritos', JSON.stringify(lista));
      },
      recientes,
      anotarReciente: (id, maximo) => {
        setRecientes((antes) => {
          const lista = [id, ...antes.filter((r) => r !== id)].slice(0, maximo);
          almacen.guardar('orion-recientes', JSON.stringify(lista));
          return lista;
        });
      },
    }),
    [tema, animaciones, idioma, asistente, favoritos, recientes],
  );

  return (
    <Contexto.Provider value={valor}>
      <ConfigProvider
        locale={idioma === 'en' ? enUS : esES}
        virtual={false}
        theme={crearTemaAntd(tema, animaciones)}
      >
        <App notification={{ placement: 'bottomLeft', maxCount: 3 }}>{children}</App>
      </ConfigProvider>
    </Contexto.Provider>
  );
}

export function usePreferencias() {
  const c = useContext(Contexto);
  if (!c) throw new Error('usePreferencias se usa dentro de PreferenciasProvider.');
  return c;
}
