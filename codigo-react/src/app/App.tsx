import { RouterProvider } from 'react-router-dom';
import { PreferenciasProvider } from '@/providers/PreferenciasProvider';
import { QueryProvider } from '@/providers/QueryProvider';
import { SesionProvider } from '@/providers/SesionProvider';
import { router } from './router';

export const App = () => (
  <QueryProvider>
    <PreferenciasProvider>
      <SesionProvider>
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
      </SesionProvider>
    </PreferenciasProvider>
  </QueryProvider>
);
