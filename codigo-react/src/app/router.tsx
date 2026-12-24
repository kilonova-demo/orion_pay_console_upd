import { createHashRouter, Navigate } from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout/MainLayout';
import { BandejaPage } from '@/pages/Bandeja/BandejaPage';
import { CatalogoPage } from '@/pages/Configuracion/CatalogoPage';
import { ConfiguracionPage } from '@/pages/Configuracion/ConfiguracionPage';
import { ConsultaPage } from '@/pages/Consulta/ConsultaPage';
import { CuadriculaPage } from '@/pages/Cuadricula/CuadriculaPage';
import { ErrorPage } from '@/pages/Error/ErrorPage';
import { GerenciaPage } from '@/pages/Gerencia/GerenciaPage';
import { HistoricoPage } from '@/pages/Historico/HistoricoPage';
import { OperacionPage } from '@/pages/Operacion/OperacionPage';
import { TableroPage } from '@/pages/Tablero/TableroPage';
import { useUsuario } from '@/providers/SesionProvider';

/** Cada perfil empieza en su página. */
const Inicio = () => <Navigate to={useUsuario().inicio} replace />;

/**
 * Rutas con # para publicar en GitHub Pages sin configurar el servidor.
 * En un servidor propio basta con cambiar a createBrowserRouter.
 */
export const router = createHashRouter(
  [
    {
      path: '/',
      element: <MainLayout />,
      errorElement: <ErrorPage />,
      children: [
        { index: true, element: <Inicio /> },
        { path: 'gerencia', element: <GerenciaPage /> },
        { path: 'tablero', element: <TableroPage /> },
        { path: 'bandeja', element: <BandejaPage /> },
        {
          path: 'transacciones',
          element: <CuadriculaPage key="transacciones" vista="transacciones" />,
        },
        { path: 'consultas', element: <CuadriculaPage key="consultas" vista="consultas" /> },
        { path: 'consultas/:id', element: <ConsultaPage /> },
        { path: 'historico', element: <HistoricoPage /> },
        { path: 'configuracion', element: <ConfiguracionPage /> },
        { path: 'configuracion/:id/:n?', element: <CatalogoPage /> },
        { path: 'operaciones/nueva', element: <OperacionPage key="nueva" /> },
        { path: 'operaciones/:id', element: <OperacionPage key="existente" /> },
        { path: '*', element: <Inicio /> },
      ],
    },
  ],
  {
    future: {
      v7_relativeSplatPath: true,
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
);
