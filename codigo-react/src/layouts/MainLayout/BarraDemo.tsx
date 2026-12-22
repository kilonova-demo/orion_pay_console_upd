import { Button, ConfigProvider, Select, theme } from 'antd';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { hora } from '@/domain/formato';
import { useAvanzarReloj, useCatalogos, useJornada, useReiniciar } from '@/hooks/usePagos';
import { usePaneles } from '@/providers/PanelesProvider';
import { inicioDe, useSesion, useUsuario } from '@/providers/SesionProvider';
import { useTiempoReal } from '@/providers/TiempoRealProvider';
import './BarraDemo.css';

/** Controles de la demostración. Al pasar a producción, quite este componente de MainLayout. */
export function BarraDemo() {
  const usuario = useUsuario();
  const { usuarios } = useCatalogos();
  const { entrar } = useSesion();
  const { cerrar } = usePaneles();
  const { conectado, conectar } = useTiempoReal();
  const { data } = useJornada();
  const navegar = useNavigate();
  const cliente = useQueryClient();
  const avanzar = useAvanzarReloj();
  const reiniciar = useReiniciar();

  const cambiarUsuario = (u: string) => {
    cerrar();
    navegar(inicioDe(usuarios[u].permisos));
    entrar(u);
  };
  const empezarDeNuevo = () => {
    cerrar();
    navegar(usuario.inicio);
    reiniciar.mutate(undefined, { onSuccess: () => cliente.invalidateQueries() });
  };

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          controlHeightSM: 30,
          fontSize: 12,
          colorBorder: '#7f92be',
          colorBgContainer: '#1a2542',
          colorBgElevated: '#1a2542',
          colorText: '#ffffff',
        },
      }}
    >
      <section className="barra-demo" aria-label="Controles de la demostración">
        <p className="barra-demo__etiqueta">Demo</p>
        <label className="barra-demo__control">
          <span>Ver como</span>
          <Select
            className="barra-demo__selector"
            size="small"
            value={usuario.id}
            onChange={cambiarUsuario}
            options={Object.entries(usuarios).map(([value, u]) => ({
              value,
              label: `${u.nombre} · ${u.rol}`,
            }))}
          />
        </label>
        <p className="barra-demo__hora">
          Hora simulada <strong>{data ? hora(data.ahora) : '…'}</strong>
        </p>
        <div className="barra-demo__botones">
          <Button size="small" onClick={() => avanzar.mutate({ minutos: 10, usuario: usuario.id })}>
            +10 min
          </Button>
          <Button size="small" onClick={() => avanzar.mutate({ minutos: 30, usuario: usuario.id })}>
            +30 min
          </Button>
          <Button
            size="small"
            aria-pressed={!conectado}
            type={conectado ? 'default' : 'primary'}
            onClick={() => conectar(!conectado)}
          >
            Sin conexión
          </Button>
          <Button size="small" onClick={empezarDeNuevo}>
            Reiniciar
          </Button>
        </div>
      </section>
    </ConfigProvider>
  );
}
